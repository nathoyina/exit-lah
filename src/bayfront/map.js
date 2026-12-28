// Bayfront at true scale, in metres. +x is east, +z is north.
//
// Measured: the station outline with the underpass to Gardens by the Bay
// (OpenStreetMap), and exit positions (LTA). Compared with SBS Transit's map.
// From photos: one ticket hall for both lines, gates at each end and a walkway
// outside the glass rail. Their exact positions are assumed, as are the counters,
// escalators, columns, where the hall ends to the north, and one floor level.
import clip from 'polygon-clipping';
import { createPlan, fitGates, local, metresFrom } from '../station/plan.js';
import osm from './osm.json' with { type: 'json' };

const toMetres = metresFrom([103.8592, 1.2821]);
const outline = osm.outline.map(toMetres);
const exits = Object.fromEntries(osm.exits.map(e => [e.code, toMetres(e.at)]));

export const HALL = { at: [-9.8, -6.8], turn: 0.5616 };
const hall = (x, z) => local(HALL.at, HALL.turn, x, z);
const box = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => hall(x, z));

// North of the exits the outline covers the tunnels.
const halls = clip.difference([outline], [box(-60, 90, 117, 330)]);

const paidAreas = {
  hall: { ...HALL, at: hall(0, -8), w: 17, d: 96, gates: [{ side: 1, n: 9 }, { side: -1, n: 7 }] },
};
const { obstacles, gates, rails, counters, block } = fitGates(paidAreas);

const escalators = [-34, -14, 6, 26].map(z => ({ at: hall(0, z), turn: HALL.turn, w: 3, d: 11 }));
for (const e of escalators) block(e.at, e.w, e.d, e.turn, 1.1);

export const GARDENS = [192, -38];
const passages = [{ zone: 'underpass', width: 8, line: [[42, 38], [72, 22.5], [102, 7.5], [132, -7.5], [162, -22.5], GARDENS] }];
export const plan = createPlan({
  exits, passages, base: [halls], paidAreas, obstacles, gates, rails, counters, escalators,
  columns: [[HALL.at, HALL.turn, [-6.5, 6.5, 17], [-112, -100, -88, -76, 54, 66, 78, 90, 102]]],
  // Both lines share the same platforms and escalators, so both arrive here.
  starts: { DT16: hall(4, 16), CC34: hall(4, 16) },
  zones(take) {
    take('underpass', clip.intersection(halls, [box(16.5, 260, -120, 150)]));
    take('hall', halls);
  },
});
