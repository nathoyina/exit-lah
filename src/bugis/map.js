// Bugis at true scale, in metres. +x is east, +z is north.
//
// Measured: the station outline, which covers both halls and the link between them, and
// the buildings over Exits A and B (OpenStreetMap), and exit positions (LTA).
// Assumed: how far the public halls reach inside the outline, all gates, counters,
// escalators and columns, the short passage to Exit G, and one floor level.
import clip from 'polygon-clipping';
import { createPlan, fitGates, local, metresFrom } from '../station/plan.js';
import osm from './osm.json' with { type: 'json' };

const toMetres = metresFrom([103.8565, 1.2998]);
const [outline, stairsA, stairsB] = [osm.outline, osm.stairsA, osm.stairsB].map(l => l.map(toMetres));
// LTA already lists Exit H, to Bugis Junction Towers. It is left out until it opens.
const exits = Object.fromEntries(osm.exits.filter(e => e.code !== 'H').map(e => [e.code, toMetres(e.at)]));

// +z runs north-east along the East West hall, and north-west along the Downtown hall.
export const EWL = 0.71, DTL = -0.701;
export const ewl = (x, z) => local([-75, 75], EWL, x, z), dtl = (x, z) => local([81.4, -70.7], DTL, x, z);
const box = (at, x, X, z, Z) => [at(x, z), at(X, z), at(X, Z), at(x, Z)];

// Plant rooms and track ends inside the outline, estimated from its shape.
const halls = clip.difference([outline],
  [box(ewl, -38.4, 15.9, 48, 120)], [box(ewl, -120, 40, 70.4, 120)], [box(ewl, -120, -48.5, 0, 120)],
  [box(ewl, -60, 60, -140, -54)], [box(dtl, -40, 40, -140, -61)]);

const paidAreas = {
  EW12: { at: ewl(-6, -4), turn: EWL, w: 18, d: 40, gates: [{ side: 1, n: 8 }, { side: -1, n: 8 }] },
  DT14: { at: dtl(0, -40), turn: DTL, w: 18.4, d: 40, gates: [{ side: 1, n: 8 }] },
};
const { obstacles, gates, rails, counters, block } = fitGates(paidAreas);

const escalators = [
  { at: ewl(-10.4, -6), turn: EWL, w: 4.2, d: 13 }, { at: ewl(-1.6, -6), turn: EWL, w: 4.2, d: 13 },
  { at: dtl(-4.4, -44), turn: DTL, w: 4.2, d: 12 }, { at: dtl(4.4, -44), turn: DTL, w: 4.2, d: 12 },
];
for (const e of escalators) block(e.at, e.w, e.d, e.turn, 1.1);

export const plan = createPlan({
  exits, base: [halls, [stairsA], [stairsB]], paidAreas, obstacles, gates, rails, counters, escalators,
  // OpenStreetMap has no passage to Exit G. This joins LTA's position to the hall.
  passages: [{ zone: 'dtl', width: 6, line: [[71, -72], exits.G], assumed: true }],
  columns: [
    [ewl(0, 0), EWL, [-18, 9], [-46, -34, 22, 32, 42]], [ewl(0, 0), EWL, [-34, -26], [18, 30, 42]],
    [dtl(0, 0), DTL, [-13, 0], [14, 26, 38, 50, 64, 78, 92, 106, 120, 134]],
  ],
  starts: { EW12: ewl(-6, 6), DT14: dtl(0, -33) },
  zones(take) {
    take('ewl', [[stairsA], [stairsB]]);
    take('ewl', clip.intersection(halls, [box(ewl, -60, 24, -60, 75)]));
    take('dtl', clip.intersection(halls, [box(dtl, -45, 45, -70, 60)]));
    take('mall', halls);
  },
});
