import test from 'node:test';
import assert from 'node:assert/strict';
import { spokenCue } from '../src/voice.js';
import { cleanText, synthesize } from '../scripts/tts.mjs';

test('spoken cues drop changing distance so the same instruction is not repeated', () => {
  assert.equal(spokenCue('Follow signs for Exit 1, Tang Plaza. 80 m to go.'), 'Follow signs for Exit 1, Tang Plaza.');
  assert.equal(spokenCue('Stay underground in the Scotts underpass to Shaw House. 50 m to go.'), 'Stay underground in the Scotts underpass to Shaw House.');
  assert.equal(spokenCue('You reached Exit 4.'), 'You reached Exit 4.');
});

test('tts text is trimmed and capped', () => {
  assert.equal(cleanText('  Follow   Exit 1.  '), 'Follow Exit 1.');
  assert.equal(cleanText('x'.repeat(400)).length, 280);
});

test('tts refuses to run without a key', async () => {
  await assert.rejects(() => synthesize('', 'Follow Exit 1.'), /GEMINI_API_KEY/);
});
