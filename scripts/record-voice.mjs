// Records the walking directions with Gemini TTS and saves them in public/voice, so
// visitors play files instead of using the Gemini quota. Only missing lines are recorded.
//   node --env-file=.env scripts/record-voice.mjs
// Needs ffmpeg, or macOS for afconvert. Many lines share one request, because the free tier
// allows few requests a day. Each clip is transcribed and compared before it is kept.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { STYLE, VOICE, pcmToWav } from './tts.mjs';
import { walkLines } from './voice-lines.mjs';

const TTS = process.env.TTS_MODEL || 'gemini-3.8-flash-tts', LISTENERS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.5-flash', 'gemini-2.5-flash'];
const BATCH = Number(process.env.BATCH) || 25, RATE = 24000, FRAME = RATE / 100;
const path = p => fileURLToPath(new URL(`../${p}`, import.meta.url));
const OUT = path('public/voice'), RAW = path('node_modules/.cache/voice'), INDEX = path('src/voice-files.json');
const key = process.env.GEMINI_API_KEY;

// Same format either way: AAC at 40 kbps.
const encode = (from, to) => (process.platform === 'darwin'
  ? execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '40000', from, to])
  : execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', from, '-c:a', 'aac', '-b:a', '40k', '-movflags', '+faststart', to]));

const slug = text => text.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Spellings that would be misread aloud.
const sayAs = text => text.replace(/\bSt\./, 'Street.').replace(/@/g, ' at ').replace(/\bDUO\b/g, 'Duo').replace(/\bJEM\b/g, 'Jem').replace(/\bB1\b/, 'B one');

async function gemini(model, body) {
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body), signal: AbortSignal.timeout(model.includes('tts') ? 280000 : 90000),
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`${model} ${response.status}: ${json.error?.message}`);
  return json.candidates?.[0]?.content?.parts || [];
}

// The raw audio is kept until its clips are checked, so a failure there never costs
// another request.
async function speak(lines) {
  const parts = await gemini(TTS, {
    contents: [{ parts: [{ text: lines.map(sayAs).join('\n\n[long pause]\n\n'), speechMetadata: { style: `${STYLE} This is a list of separate announcements. Leave two full seconds of silence between them, and keep the same pace, volume and tone throughout.` } }] }],
    generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } } },
  });
  const part = parts.find(p => p.inlineData?.data);
  if (!part) throw new Error('No audio returned');
  let pcm = Buffer.from(part.inlineData.data, 'base64');
  if (pcm.subarray(0, 4).toString() === 'RIFF') {
    // Gemini adds a C2PA label after the audio. Read past the end and it plays as static.
    const data = pcm.indexOf('data');
    pcm = pcm.subarray(data + 8, data + 8 + pcm.readUInt32LE(data + 4));
  }
  const name = `${RAW}/${Date.now()}`;
  writeFileSync(`${name}.pcm`, pcm);
  writeFileSync(`${name}.json`, JSON.stringify(lines));
  return name;
}

const samples = pcm => new Int16Array(pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + (pcm.length & ~1)));
const rms = (s, from, to) => { let sum = 0; for (let i = from; i < to; i++) sum += s[i] * s[i]; return Math.sqrt(sum / Math.max(1, to - from)); };

// Cut at the longest silences, one fewer than there are lines.
function split(pcm, count) {
  const s = samples(pcm), quiet = [];
  for (let i = 0; i + FRAME <= s.length; i += FRAME) quiet.push(rms(s, i, i + FRAME) < 180);
  const first = quiet.indexOf(false), last = quiet.lastIndexOf(false), gaps = [];
  for (let i = first, from = -1; i <= last; i++) {
    if (quiet[i]) { if (from < 0) from = i; } else if (from >= 0) { gaps.push([from, i]); from = -1; }
  }
  gaps.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]));
  const cuts = gaps.slice(0, count - 1).sort((a, b) => a[0] - b[0]), size = g => (g ? (g[1] - g[0]) / 100 : 0);
  console.log(`  ${(s.length / RATE).toFixed(0)} s, shortest cut ${size(gaps[count - 2])} s, longest pause kept ${size(gaps[count - 1])} s`);
  const edges = [first, ...cuts.flat(), last + 1], clips = [];
  for (let i = 0; i < edges.length; i += 2) clips.push(level(s.slice(Math.max(0, edges[i] - 6) * FRAME, Math.min(quiet.length, edges[i + 1] + 14) * FRAME)));
  return clips;
}

// Bring every clip to the same loudness, so batches do not jump in volume.
function level(clip) {
  const peak = clip.reduce((m, v) => Math.max(m, Math.abs(v)), 1);
  const gain = Math.min(2900 / rms(clip, 0, clip.length), 31000 / peak);
  return clip.map(v => Math.round(v * gain));
}
const wav = clip => pcmToWav(Buffer.from(clip.buffer, clip.byteOffset, clip.byteLength), RATE);

// The listener is not told what to expect.
async function listen(clips, models = LISTENERS) {
  const parts = clips.flatMap((clip, i) => [{ text: `Clip ${i + 1}:` }, { inlineData: { mimeType: 'audio/wav', data: wav(clip).toString('base64') } }]);
  parts.push({ text: `Transcribe each of the ${clips.length} clips exactly as heard, including anything cut off. They are directions in Singapore train stations. Return a JSON array of ${clips.length} strings, in order.` });
  let failure;
  for (const model of [...models, ...models]) {
    try {
      const reply = await gemini(model, { contents: [{ parts }], generationConfig: { responseMimeType: 'application/json', temperature: 0 } });
      const heard = JSON.parse(reply.map(p => p.text || '').join(''));
      if (heard.length === clips.length) return heard;
      failure = new Error(`${model} returned ${heard.length} transcripts`);
    } catch (error) { failure = error; }
    console.log(`  ${failure.message.slice(0, 120)}`);
  }
  throw failure;
}

const NUMBERS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13 };
// Spellings that sound the same count as a match.
const plain = text => sayAs(text).toLowerCase().replace(/[’']/g, '').replace(/\byouve\b/g, 'you').replace(/patterson/g, 'paterson').replace(/\bgem\b/g, 'jem').replace(/\bshops\b/g, 'shoppes').replace(/\bst\b/g, 'street').replace(/@/g, ' at ')
  .replace(/[a-z]+/g, w => NUMBERS[w] ?? w).replace(/[^a-z0-9]+/g, '');

async function main() {
  if (!key) throw new Error('GEMINI_API_KEY is missing');
  mkdirSync(OUT, { recursive: true }); mkdirSync(RAW, { recursive: true });
  const all = await walkLines(), index = existsSync(INDEX) ? JSON.parse(readFileSync(INDEX, 'utf8')) : {};
  for (const text of Object.keys(index)) if (!all.includes(text)) delete index[text];
  const save = () => writeFileSync(INDEX, `${JSON.stringify(Object.fromEntries(Object.entries(index).sort()), null, 1)}\n`);
  const missing = all.filter(text => !index[text] || !existsSync(`${OUT}/${index[text]}`));
  console.log(`${all.length} lines, ${missing.length} to record`);
  const keep = (text, clip) => {
    const name = `${slug(text)}.m4a`, temp = `${RAW}/clip.wav`;
    writeFileSync(temp, wav(clip));
    encode(temp, `${OUT}/${name}`);
    index[text] = name;
  };
  async function check(raw) {
    const lines = JSON.parse(readFileSync(`${raw}.json`, 'utf8')), clips = split(readFileSync(`${raw}.pcm`), lines.length);
    let todo = lines.map((text, n) => ({ text, clip: clips[n] })).filter(c => c.clip && missing.includes(c.text) && !index[c.text]);
    // Anything doubtful gets a second opinion from the other models.
    for (const models of [LISTENERS, LISTENERS.slice(1)]) {
      if (!todo.length) break;
      const heard = await listen(todo.map(c => c.clip), models);
      todo = todo.filter((c, n) => {
        if (plain(String(heard[n])) === plain(c.text)) { keep(c.text, c.clip); return false; }
        console.log(`  ✗ ${c.text}\n    heard: ${heard[n]}`);
        return true;
      });
    }
    save();
    rmSync(`${raw}.json`); rmSync(`${raw}.pcm`);
  }
  for (const file of readdirSync(RAW)) if (file.endsWith('.json')) { console.log(`Saved audio ${file}`); await check(`${RAW}/${file.slice(0, -5)}`); }
  const left = missing.filter(text => !index[text]);
  for (let i = 0; i < left.length; i += BATCH) {
    console.log(`Recording ${i + 1} to ${Math.min(left.length, i + BATCH)} of ${left.length}`);
    await check(await speak(left.slice(i, i + BATCH)));
  }
  const used = new Set(Object.values(index));
  for (const file of readdirSync(OUT)) if (file.endsWith('.m4a') && !used.has(file)) rmSync(`${OUT}/${file}`);
  save();
  console.log(`${Object.keys(index).length} of ${all.length} recorded${Object.keys(index).length < all.length ? ". Run again to retry the rest" : ""}`);
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
