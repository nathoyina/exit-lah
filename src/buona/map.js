// Buona Vista at true scale, in metres. +x is east, +z is north. The East West hall is
// raised above the road and the Circle Line hall is underground.
//
// Measured: the outline of both halls, the covered walkway to Exit C and the footbridge
// to Exit B (OpenStreetMap), and exit positions (LTA).
// Assumed: how far the public halls reach inside the outline, all gates, counters,
// escalators and columns, the stairs from the Circle Line hall to Exit C, and one floor level.
import clip from 'polygon-clipping';
import { createPlan, fitGates, local, metresFrom } from '../station/plan.js';
import osm from './osm.json' with { type: 'json' };

const toMetres = metresFrom([103.7905, 1.3069]);
const [outline, walkway, bridge] = [osm.outline, osm.walkway, osm.bridge].map(l => l.map(toMetres));
// LTA puts Exit B at the station end of the footbridge. OpenStreetMap has the way down
// to the street at the far end, so the walk goes there.
export const exits = { ...Object.fromEntries(osm.exits.map(e => [e.code, toMetres(e.at)])), B: toMetres(osm.bridgeEnd) };
export const BRIDGE = bridge[1];

// +z runs east along the East West hall, and north-east along the Circle Line hall.
export const EWL = 1.669, CCL = 0.51;
export const ewl = (x, z) => local([-55, 40.2], EWL, x, z), ccl = (x, z) => local([30, -35], CCL, x, z);
const box = (at, x, X, z, Z) => [at(x, z), at(X, z), at(X, Z), at(x, Z)];

const halls = clip.difference([outline],
  [[[-130, 0], [-77, 0], [-77, 70], [-130, 70]]],                       // platforms west of the East West hall
  // Shops under the viaduct, then plant rooms around the Circle Line hall.
  [[ccl(-75, -30), ccl(-31, -30), ccl(-31, 6), ccl(-28, 6), ccl(-28, 42), [45, 19.5], [-20.1, 25.8], [-60, 20]]],
  [box(ccl, -28, 60, 20, 80)], [box(ccl, -75, 22.4, -110, -37)], [box(ccl, 6, 19, -40, 0)], [box(ccl, 15, 60, -60, -33)]);

const paidAreas = {
  EW21: { at: [-55, 40.2], turn: EWL, w: 19, d: 38, gates: [{ side: 1, n: 7 }] },
  CC22: { at: ccl(-14, -15), turn: CCL, w: 24, d: 34, gates: [{ side: 1, n: 9 }] },
};
const { obstacles, gates, rails, counters, block } = fitGates(paidAreas);

const escalators = [
  { at: ewl(-4.4, -5), turn: EWL, w: 4.2, d: 13, up: true }, { at: ewl(4.4, -5), turn: EWL, w: 4.2, d: 13, up: true },
  { at: ccl(-19.5, -18), turn: CCL, w: 4.2, d: 13 }, { at: ccl(-8.5, -18), turn: CCL, w: 4.2, d: 13 },
];
for (const e of escalators) block(e.at, e.w, e.d, e.turn, 1.1);

export const plan = createPlan({
  exits, base: [halls], paidAreas, obstacles, gates, rails, counters, escalators, otherZone: 'walkway',
  passages: [
    { zone: 'bridge', width: 4.5, line: [[22, 32], ...bridge] },
    { zone: 'walkway', width: 5, line: [walkway[2], walkway[1], exits.C] },
    { zone: 'walkway', width: 6, line: [ccl(-18, 13), exits.C], assumed: true },
  ],
  columns: [
    [ewl(0, 0), EWL, [-6.5, 6.5], [28, 40, 52, 64, 76]],
    [ccl(0, 0), CCL, [-20, -10, 0, 10, 22, 33], [12, -4, -14, -26]],
  ],
  starts: { EW21: ewl(0, 7), CC22: ccl(-14, -6) },
  zones(take) {
    take('ewl', clip.intersection(halls, [[[-90, 19], [45, 19], [45, 70], [-90, 70]]]));
    take('ccl', halls);
  },
});
