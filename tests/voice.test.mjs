import test from 'node:test';
import assert from 'node:assert/strict';
import { spokenCue } from '../src/voice.js';
import { cleanText, synthesize } from '../scripts/tts.mjs';
import { GET, POST } from '../api/tts.js';
import { existsSync } from 'node:fs';
import files from '../src/voice-files.json' with { type: 'json' };
import { eachWalk, walkLines } from '../scripts/voice-lines.mjs';

test('spoken cues drop changing distance so the same instruction is not repeated', () => {
  assert.equal(spokenCue('Follow signs for Exit 1, Tang Plaza. 80 m to go.'), 'Follow signs for Exit 1, Tang Plaza.');
  assert.equal(spokenCue('Stay underground in the Scotts underpass to Shaw House. 50 m to go.'), 'Stay underground in the Scotts underpass to Shaw House.');
  assert.equal(spokenCue('You reached Exit 4.'), 'You reached Exit 4.');
});

test('tts text is trimmed and capped', () => {
  assert.equal(cleanText('  Follow   Exit 1.  '), 'Follow Exit 1.');
  assert.equal(cleanText('x'.repeat(400)).length, 280);
});

test('the deployed endpoint reports whether the key is set', async t => {
  const saved = process.env.GEMINI_API_KEY;
  t.after(() => { if (saved === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = saved; });
  const post = text => POST(new Request('http://localhost/api/tts', { method: 'POST', body: JSON.stringify({ text }) }));

  delete process.env.GEMINI_API_KEY;
  assert.deepEqual(await GET().json(), { ready: false });
  assert.equal((await post('Follow Exit 1.')).status, 503);

  process.env.GEMINI_API_KEY = 'test';
  assert.deepEqual(await GET().json(), { ready: true });
  assert.equal((await post('  ')).status, 400);
});

test('tts refuses to run without a key', async () => {
  await assert.rejects(() => synthesize('', 'Follow Exit 1.'), /GEMINI_API_KEY/);
});

test('every line the 3D walks can speak has a recording', async () => {
  const lines = await walkLines();
  assert.deepEqual(lines.filter(text => !files[text]), [], 'run scripts/record-voice.mjs');
  for (const file of Object.values(files)) assert.ok(existsSync(new URL(`../public/voice/${file}`, import.meta.url)), file);
});

test('Next gives the same directions as walking, in the same order', async () => {
  await eachWalk(({ ext, name }) => {
    const said = move => {
      const cues = [];
      window.voice = { cue: text => { const line = spokenCue(text); if (line !== cues.at(-1)) cues.push(line); } };
      arrived = false; ext.start(); ext.refresh();
      for (let i = 0; i < 20000 && !arrived; i++) { move(); ext.refresh(); }
      ext.refresh();
      return cues;
    };
    const walked = said(() => ext.step(0.15));
    let clicks = 0;
    const skipped = said(() => { clicks++; ext.next(); });
    assert.deepEqual(skipped, walked, name);
    assert.equal(new Set(walked).size, walked.length, `${name} repeats a direction`);
    assert.equal(clicks, walked.length - 1, `${name}: every click moves on one direction`);
  });
});
