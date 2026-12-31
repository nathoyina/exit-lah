import test from 'node:test';
import assert from 'node:assert/strict';
import { along, dist, local, pathLength } from '../src/station/plan.js';
import { plan as bugis } from '../src/bugis/map.js';
import { goals as bugisGoals } from '../src/bugis/scene.js';
import { transfer } from '../src/bugis/walk.js';
import { plan as bayfront } from '../src/bayfront/map.js';
import { goals as bayfrontGoals } from '../src/bayfront/scene.js';
import { plan as buona } from '../src/buona/map.js';
import { goals as buonaGoals } from '../src/buona/scene.js';
import { startFor, transfer as buonaTransfer } from '../src/buona/walk.js';
import { AXIS, plan as jurong, toHall } from '../src/jurong/map.js';
import { goals as jurongGoals } from '../src/jurong/scene.js';

for (const [name, plan, goals, lines, keys] of [
  ['Bugis', bugis, bugisGoals, ['EW12', 'DT14'], 'A B C D E F G'],
  ['Bayfront', bayfront, bayfrontGoals, ['DT16', 'CC34'], 'A B C D E gardens'],
  ['Buona Vista', buona, buonaGoals, ['EW21', 'CC22'], 'A B C D'],
  ['Jurong East', jurong, jurongGoals, ['NS1', 'EW24'], 'A B C D'],
]) {
  test(`every ${name} exit is reached from both lines, on the floor and through a gate`, () => {
    assert.deepEqual(Object.keys(plan.starts), lines);
    assert.deepEqual(Object.keys(goals).sort(), keys.split(' '));
    for (const line of lines) for (const [code, goal] of Object.entries(goals)) {
      const path = plan.findPath(plan.starts[line], goal), total = pathLength(path), at = `${line} to ${code}`;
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
    // LTA puts Bugis F inside DUO, Bayfront D in mid-hall and Jurong East C part-way along its deck. Those walks end at the way out.
    const far = { 'Bugis F': 21, 'Bayfront D': 21, 'Jurong East C': 22 };
    for (const [code, p] of Object.entries(plan.exits)) assert.ok(dist(goals[code], p) < (far[`${name} ${code}`] || 17), `Exit ${code}: ${dist(goals[code], p)} m`);
  });
}

test('at Bugis the arrival line decides which exits need the walkway', () => {
  const needs = line => Object.keys(bugisGoals).filter(c => transfer(bugis.findPath(bugis.starts[line], bugisGoals[c]))).join('');
  assert.equal(needs('EW12'), 'DEFG');
  assert.equal(needs('DT14'), 'ABC');
});

test('at Bayfront both lines share one hall', () => {
  assert.deepEqual(bayfront.starts.DT16, bayfront.starts.CC34);
});

test('at Buona Vista East West Line riders reach the Circle Line side without tapping out first', () => {
  const cue = (line, code) => buonaTransfer(buona.findPath(buona.starts[startFor(line, code)], buonaGoals[code]), line)?.cue || '';
  assert.deepEqual([...'ABCD'].map(code => startFor('EW21', code)), ['EW21', 'EW21', 'CC22', 'CC22']);
  for (const code of 'CD') { assert.match(cue('EW21', code), /transfer signs/); assert.equal(cue('CC22', code), ''); }
  for (const code of 'AB') { assert.match(cue('CC22', code), /East West Line side/); assert.equal(cue('EW21', code), ''); }
});

test('every Jurong East platform escalator is inside the gates', () => {
  for (const e of jurong.escalators) assert.ok(jurong.isPaid(e.at));
});

test('at Jurong East, Exit D is a right turn after the gates and Exit A is straight on', () => {
  for (const line of ['NS1', 'EW24']) {
    const spots = code => {
      const path = jurong.findPath(jurong.starts[line], jurongGoals[code]), total = pathLength(path);
      return Array.from({ length: Math.floor(total) }, (_, d) => toHall(along(path, d)));
    };
    // The pink wall fills the corner, so nobody reaches D past z = 51 or A outside the passage.
    assert.ok(spots('D').every(([, z]) => z < 51), `${line} to D cuts through the pink wall`);
    assert.ok(spots('A').filter(([, z]) => z > 51 && z < 69).every(([x]) => x > -20.4 && x < -11), `${line} to A misses the passage`);
  }
  // Signs at these gates point right for B, C and D.
  const gatesOut = local([0, -10], AXIS, -16.5, 36.5);
  for (const code of 'BCD') assert.ok(toHall(along(jurong.findPath(gatesOut, jurongGoals[code]), 9))[0] > -10, `Exit ${code} is not to the right`);
  const [counter] = jurong.counters, bank = jurong.gates.filter(g => Math.abs(g.turn - AXIS) < 0.01);
  assert.ok(bank.length > 8 && bank.every(g => toHall(g.at)[0] > toHall(counter.at)[0]), 'Passenger Service is left of the gates');
});
