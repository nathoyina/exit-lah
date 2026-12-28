import test from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../src/station/plan.js';
import { plan as orchard, SHAW } from '../src/orchard/map.js';

const plan = { ...engine, ...orchard, SHAW };

const length = (from, to) => {
  const path = plan.findPath(from, to);
  return path && plan.pathLength(path);
};

test('every Orchard exit can be reached from both lines', () => {
  for (const line of ['NS22', 'TE14']) for (const [code, at] of Object.entries(plan.exits)) {
    assert.ok(length(plan.starts[line], plan.nearestWalkable(at)) > 0, `${line} to Exit ${code}`);
  }
});

test('the walk to Lido passes Exit 1 underground', () => {
  const path = plan.findPath(plan.starts.NS22, plan.SHAW), total = plan.pathLength(path);
  assert.ok(total > 200 && total < 240, `${total} m`);
  let closest = Infinity;
  for (let d = 0; d < total; d += 1) closest = Math.min(closest, plan.dist(plan.along(path, d), plan.exits[1]));
  assert.ok(closest < 15, `closest to Exit 1: ${closest} m`);
});

test('routes stay on the mapped floor and never re-enter the gates', () => {
  for (const line of ['NS22', 'TE14']) {
    const path = plan.findPath(plan.starts[line], plan.SHAW), total = plan.pathLength(path);
    let out = false;
    for (let d = 0; d < total; d += 0.5) {
      const at = plan.along(path, d);
      assert.ok(plan.onFloor(at), `${line} leaves the floor at ${d} m`);
      if (!plan.isPaid(at)) out = true;
      else assert.ok(!out, `${line} goes back into a paid area at ${d} m`);
    }
  }
});
