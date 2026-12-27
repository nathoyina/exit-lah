import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { exitCode, metres, stationName } from '../scripts/finder-data.mjs';

const data = JSON.parse(await readFile(new URL('../public/data/finder.json', import.meta.url)));

test('the island data is complete and consistent', () => {
  assert.ok(data.stations.length > 170 && data.places.length > 3000);
  for (const s of data.stations) {
    assert.ok(s.exits.length, s.name);
    assert.equal(new Set(s.exits.map(e => e[0])).size, s.exits.length, `${s.name} repeats an exit`);
  }
  for (const [name, kind, lon, lat, at] of data.places) {
    const near = Math.min(...data.stations[at].exits.map(e => metres(e[1], [lon, lat])));
    assert.ok(name && kind && near <= 701, `${name}: ${near} m`);
  }
});

test('each place belongs to the station with its nearest exit', () => {
  for (const [name, , lon, lat, at] of data.places.filter((_, i) => i % 40 === 0)) {
    const best = s => Math.min(...s.exits.map(e => metres(e[1], [lon, lat])));
    assert.ok(best(data.stations[at]) - Math.min(...data.stations.map(best)) < 1, name);
  }
});

test('no station is named by its code', () => {
  for (const s of data.stations) assert.doesNotMatch(s.name, /^[A-Z]{2}\d+$/);
});

test('metres is accurate at Singapore latitudes', () => {
  assert.ok(Math.abs(metres([103.8, 1.3], [103.81, 1.3]) - 1113) < 3);
});

test('LTA names and codes are tidied', () => {
  assert.equal(stationName('DT18 MRT STATION'), 'Telok Ayer');
  assert.equal(stationName('DHOBY GHAUT MRT STATION'), 'Dhoby Ghaut');
  assert.equal(exitCode('Exit 10'), '10');
});
