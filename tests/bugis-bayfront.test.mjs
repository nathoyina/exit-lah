import test from 'node:test';
import assert from 'node:assert/strict';
import { along, dist, pathLength } from '../src/station/plan.js';
import { plan as bugis } from '../src/bugis/map.js';
import { goals as bugisGoals } from '../src/bugis/scene.js';
import { transfer } from '../src/bugis/walk.js';
import { plan as bayfront } from '../src/bayfront/map.js';
import { goals as bayfrontGoals } from '../src/bayfront/scene.js';

for (const [name, plan, goals, lines, keys] of [
  ['Bugis', bugis, bugisGoals, ['EW12', 'DT14'], 'A B C D E F G'],
  ['Bayfront', bayfront, bayfrontGoals, ['DT16', 'CC34'], 'A B C D E gardens'],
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
    // Bugis A is published at the top of its stairs, and Bayfront D in mid-hall. Both walks end at the way out.
    const far = { 'Bugis A': 27, 'Bayfront D': 21 };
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
