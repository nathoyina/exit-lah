// Spoken walking cues. Audio comes from /api/tts so the Gemini key stays on the server.

const cache = new Map();
let ctx = null, source = null, pending = null, lastCue = '', queued = '', speaking = false, warned = false, ready = null, finishPlay = null;

export function spokenCue(text) {
  return String(text || '')
    .replace(/\s+\d+\s*m to go\.?/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function soundOn() {
  return typeof window.soundEnabled === 'function' ? window.soundEnabled() : false;
}

function toast(message) {
  if (typeof window.toast === 'function') window.toast(message);
}

function unlock() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx ||= new AC();
  if (ctx.state === 'suspended') ctx.resume();
}

async function configured() {
  if (ready !== null) return ready;
  try {
    const response = await fetch('/api/tts');
    ready = response.ok && (await response.json()).ready;
  } catch {
    ready = false;
  }
  return ready;
}

function haltPlayback() {
  if (source) {
    source.onended = null;
    try { source.stop(); } catch { /* already stopped */ }
    source.disconnect();
    source = null;
  }
  if (finishPlay) {
    const done = finishPlay;
    finishPlay = null;
    done();
  }
}

function stop() {
  pending?.abort();
  pending = null;
  queued = '';
  speaking = false;
  haltPlayback();
}

async function clip(text, signal) {
  if (cache.has(text)) return cache.get(text);
  const response = await fetch('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
    signal,
  });
  if (!response.ok) throw new Error(response.status);
  const buffer = await response.arrayBuffer();
  cache.set(text, buffer);
  return buffer;
}

function playBuffer(buffer) {
  return new Promise(async (resolve, reject) => {
    try {
      unlock();
      if (!ctx) throw new Error('Audio unavailable');
      const audio = await ctx.decodeAudioData(buffer.slice(0));
      if (!soundOn()) return resolve();
      haltPlayback();
      source = ctx.createBufferSource();
      source.buffer = audio;
      source.connect(ctx.destination);
      finishPlay = resolve;
      source.onended = () => { source = null; finishPlay = null; resolve(); };
      source.start();
    } catch (error) {
      reject(error);
    }
  });
}

async function say(text) {
  const spoken = spokenCue(text);
  if (!spoken || !soundOn()) return;
  if (speaking) { queued = spoken; return; }
  speaking = true;
  if (!(await configured())) {
    speaking = false;
    if (!warned) { warned = true; toast('Add GEMINI_API_KEY to enable voice'); }
    return;
  }
  const controller = new AbortController();
  pending = controller;
  try {
    const buffer = await clip(spoken, controller.signal);
    if (pending !== controller || !soundOn()) return;
    await playBuffer(buffer);
  } catch (error) {
    if (error.name === 'AbortError') return;
    if (!warned) { warned = true; toast('Voice unavailable'); }
  } finally {
    if (pending === controller) pending = null;
    speaking = false;
    if (queued && soundOn()) {
      const next = queued;
      queued = '';
      say(next);
    }
  }
}

function cue(text) {
  const spoken = spokenCue(text);
  if (!spoken || spoken === lastCue) return;
  lastCue = spoken;
  say(spoken);
}

function reset() {
  lastCue = '';
  stop();
}

export const voice = { say, cue, reset, stop, unlock, spokenCue };
