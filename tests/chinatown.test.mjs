import test from 'node:test';
import assert from 'node:assert/strict';
import { along, dist, pathLength } from '../src/station/plan.js';
import { plan } from '../src/chinatown/map.js';
import { goals } from '../src/chinatown/scene.js';
import { startFor, transfer } from '../src/chinatown/walk.js';

const ARRIVALS = [['NE4', ''], ['DT19', ''], ['DT19', 'C'], ['DT19', 'D']];

test('every Chinatown exit is reached from every train, on the floor and through a gate', () => {
  assert.equal(Object.keys(goals).sort().join(''), 'ACDEFGH');
  for (const [line, train] of ARRIVALS) for (const [code, goal] of Object.entries(goals)) {
    const path = plan.findPath(plan.starts[startFor(line, code, train)], goal), total = pathLength(path), at = `${line}${train} to ${code}`;
    assert.ok(path.length > 1 && dist(path.at(-1), goal) < 0.01, `${at} has no route`);
    let crossings = 0, was = true;
    for (let d = 0; d < total; d += 0.1) {
      const p = along(path, d), paid = plan.isPaid(p);
      assert.ok(plan.onFloor(p), `${at} leaves the floor at ${d} m`);
      if (paid !== was) { crossings++; assert.ok(plan.gates.some(g => dist(g.at, p) < 1.3), `${at} skips the gates`); }
      was = paid;
    }
    assert.equal(crossings, 1, `${at} crosses the gate line ${crossings} times`);
  }
});

test('walks end close to the published exit positions', () => {
  for (const [code, p] of Object.entries(plan.exits)) assert.ok(dist(goals[code], p) < 9, `Exit ${code}: ${dist(goals[code], p)} m`);
});

test('the Downtown Line gates leave no public way to F and H', () => {
  for (const start of ['NE4', 'PD']) for (const code of 'FH') assert.equal(plan.findPath(plan.starts[start], goals[code]).length, 1, `${start} to ${code}`);
});

test('the train decides which gates a walk starts from', () => {
  const starts = (line, train) => [...'ACDEFGH'].map(c => startFor(line, c, train)).join(' ');
  assert.equal(starts('NE4', ''), 'NE4 NE4 NE4 NE4 DT19 NE4 DT19');
  assert.equal(starts('DT19', 'C'), 'DT19 DT19 DT19 DT19 DT19 DT19 DT19');
  assert.equal(starts('DT19', 'D'), 'PD PD PD PD DT19 DT19 DT19');
});

test('only walks that change halls mention the link', () => {
  const link = (line, train) => [...'ACDEFGH'].filter(c => transfer(plan.findPath(plan.starts[startFor(line, c, train)], goals[c]))).join('');
  assert.equal(link('NE4', ''), 'G');
  assert.equal(link('DT19', 'C'), 'ACDE');
  assert.equal(link('DT19', 'D'), '');
});
