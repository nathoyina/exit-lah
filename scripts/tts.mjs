// Gemini TTS stays on the server so the API key never ships to the browser.
const MODELS = ['gemini-3.8-flash-lite-tts', 'gemini-3.1-flash-tts-preview', 'gemini-2.5-flash-preview-tts'];
export const VOICE = 'Charon';
export const STYLE = 'Read the transcript exactly, in standard English, with a natural Singapore accent and tone. Clear walking directions. Do not add slang or extra words.';
const MAX_CHARS = 280;
const CACHE_LIMIT = 80;

const cache = new Map();
let workingModel = null;

export function cleanText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, MAX_CHARS);
}

export function pcmToWav(pcm, sampleRate = 24000) {
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

function asWav(bytes, mime = '') {
  if (bytes.subarray(0, 4).toString() === 'RIFF') return bytes;
  const rate = Number(/rate=(\d+)/i.exec(mime)?.[1]) || 24000;
  return pcmToWav(bytes, rate);
}

function remember(key, wav) {
  cache.set(key, wav);
  if (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value);
}

async function generate(apiKey, model, text) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      contents: [{ parts: [{ text, speechMetadata: { style: STYLE } }] }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } },
      },
    }),
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(json.error?.message || `Gemini TTS failed (${response.status})`);
    error.status = response.status;
    throw error;
  }
  const part = json.candidates?.[0]?.content?.parts?.find(p => p.inlineData?.data);
  if (!part) throw new Error('Gemini TTS returned no audio');
  return asWav(Buffer.from(part.inlineData.data, 'base64'), part.inlineData.mimeType);
}

export async function synthesize(apiKey, text) {
  const spoken = cleanText(text);
  if (!apiKey) {
    const error = new Error('GEMINI_API_KEY is missing');
    error.status = 503;
    throw error;
  }
  if (!spoken) {
    const error = new Error('Nothing to speak');
    error.status = 400;
    throw error;
  }
  if (cache.has(spoken)) return cache.get(spoken);

  const models = workingModel ? [workingModel, ...MODELS.filter(m => m !== workingModel)] : MODELS;
  let lastError;
  for (const model of models) {
    try {
      const wav = await generate(apiKey, model, spoken);
      workingModel = model;
      remember(spoken, wav);
      return wav;
    } catch (error) {
      lastError = error;
      if (error.status !== 404) break;
    }
  }
  throw lastError;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', chunk => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

export function ttsMiddleware(apiKey) {
  return async (req, res, next) => {
    if (req.method === 'GET') {
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ ready: Boolean(apiKey) }));
      return;
    }
    if (req.method !== 'POST') return next();
    try {
      const body = JSON.parse(await readBody(req) || '{}');
      const wav = await synthesize(apiKey, body.text);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'no-store');
      res.end(wav);
    } catch (error) {
      res.statusCode = error.status || 502;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: error.status === 503 ? 'Voice is not configured' : 'Could not generate speech' }));
    }
  };
}
