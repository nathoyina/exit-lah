// Jurong East's Level 2 hall at true scale, in metres. +x is east, +z is north.
//
// Measured: the station outline and the J-Walk decks to Westgate and JEM
// (OpenStreetMap), and exit positions (LTA).
// Assumed: how far the public hall reaches inside the outline, all gates, counters,
// escalators and columns, and one floor level.
import clip from 'polygon-clipping';
import { createPlan, fitGates, local, metresFrom } from '../station/plan.js';
import osm from './osm.json' with { type: 'json' };

const toMetres = metresFrom([103.7424, 1.3332]);
export const [outline, JEM, WESTGATE] = [osm.outline, osm.jem, osm.westgate].map(l => l.map(toMetres));
const exits = Object.fromEntries(osm.exits.map(e => [e.code, toMetres(e.at)]));

// +z runs north-west along the mapped walls, towards Exit A.
export const AXIS = -0.511;
export const hall = (x, z) => local([0, -10], AXIS, x, z);
const box = (x, X, z, Z) => [hall(x, z), hall(X, z), hall(X, Z), hall(x, Z)];

// The strip beside the western tracks is left out as a staff area.
const halls = clip.difference([outline], [box(-60, -31, -100, 73)]);

// Both lines share one paid concourse, with gates at each end.
const paidAreas = { hall: { at: hall(-12, 0), turn: AXIS, w: 28, d: 80, gates: [{ side: 1, n: 14 }, { side: -1, n: 14 }] } };
const { obstacles, gates, rails, counters, block } = fitGates(paidAreas);

const bank = z => [-9, 0, 9].map(x => ({ at: hall(-12 + x, z), turn: z > 0 ? AXIS : AXIS + Math.PI, w: 4.2, d: 13, up: true }));
const escalators = [...bank(16), ...bank(-16)];
for (const e of escalators) block(e.at, e.w, e.d, e.turn, 1.1);

export const plan = createPlan({
  exits, base: [halls], paidAreas, obstacles, gates, rails, counters, escalators, otherZone: 'deck',
  passages: [
    { zone: 'deck', width: 6, line: [hall(13, 50.7), ...WESTGATE] },
    { zone: 'deck', width: 6, line: [hall(13, -57), ...JEM] },
  ],
  columns: [
    [hall(0, 0), AXIS, [9], [-48, -36, -24, -12, 0, 12, 24, 36]], [hall(0, 0), AXIS, [-24, -12, 0], [-58, 55]],
    [hall(0, 0), AXIS, [-21, -5.5], [80, 92, 104]],
  ],
  starts: { NS1: hall(-16.5, 0), EW24: hall(-7.5, 0) },
  zones(take) {
    take('west', clip.intersection(halls, [box(-40, 5, 69.8, 125)]));
    take('hall', halls);
  },
});
