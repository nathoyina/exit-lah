import test from 'node:test';
import assert from 'node:assert/strict';
import { along, dist, pathLength } from '../src/station/plan.js';
import { plan } from '../src/dhoby/map.js';
import { goals } from '../src/dhoby/scene.js';
import { tapOutHall } from '../src/dhoby/walk.js';

const lines = Object.keys(plan.starts);

test('every Dhoby Ghaut exit is reached from all three lines, on the floor and through a gate', () => {
  assert.deepEqual(lines, ['NS24', 'NE6', 'CC1']);
  assert.deepEqual(Object.keys(goals).sort(), ['A', 'B', 'C', 'D', 'E', 'F']);
  for (const line of lines) for (const [code, goal] of Object.entries(goals)) {
    const path = plan.findPath(plan.starts[line], goal), total = pathLength(path), name = `${line} to Exit ${code}`;
    assert.ok(path.length > 1 && dist(path.at(-1), goal) < 0.01, `${name} has no route`);
    let crossings = 0, was = true;
    for (let d = 0; d < total; d += 0.1) {
      const at = along(path, d), paid = plan.isPaid(at);
      assert.ok(plan.onFloor(at), `${name} leaves the floor at ${d} m`);
      if (paid !== was) {
        crossings++;
        assert.ok(plan.gates.some(g => dist(g.at, at) < 1.3), `${name} skips the gates at ${at}`);
      }
      was = paid;
    }
    assert.equal(crossings, 1, `${name} crosses the gate line ${crossings} times`);
  }
});

test('walks end close to the exit positions published by LTA', () => {
  for (const [code, goal] of Object.entries(goals)) assert.ok(dist(goal, plan.exits[code]) < 13, `Exit ${code}: ${dist(goal, plan.exits[code])} m`);
});

test('riders cross the transfer link inside the gates when that is the short way', () => {
  const hall = (line, code) => tapOutHall(plan.findPath(plan.starts[line], goals[code]));
  assert.equal(hall('NE6', 'A'), 'nsl');
  assert.equal(hall('NS24', 'D'), 'nel');
  assert.equal(hall('NS24', 'A'), 'nsl');
  assert.equal(hall('NE6', 'D'), 'nel');
});
