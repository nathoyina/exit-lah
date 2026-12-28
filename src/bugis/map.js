// Bugis at true scale, in metres. +x is east, +z is north.
//
// Measured: the station outline (OpenStreetMap) and exit positions (LTA). The shape
// and exits were compared with SBS Transit's locality map.
// Assumed: how far the public halls reach inside the outline, all gates, counters,
// escalators and columns, the short passages to B, C, D, F and G, and one floor level.
import clip from 'polygon-clipping';
import { createPlan, fitGates, local, metresFrom, oriented } from '../station/plan.js';
import osm from './osm.json' with { type: 'json' };

const toMetres = metresFrom([103.8566, 1.2999]);
const outline = osm.outline.map(toMetres);
// LTA already lists Exit H, to Bugis Junction Towers. It is left out until it opens.
const exits = Object.fromEntries(osm.exits.filter(e => e.code !== 'H').map(e => [e.code, toMetres(e.at)]));

// The East West hall lies along Victoria Street, the Downtown hall along Rochor Road.
export const EWL = { at: [-68, 102], turn: 0.71 }, DTL = { at: [40, -57], turn: 2.44 };
const ewl = (x, z) => local(EWL.at, EWL.turn, x, z), dtl = (x, z) => local(DTL.at, DTL.turn, x, z);
const box = (at, x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => at(x, z));

// Both ends of the outline run on past the last exit. They are closed off here, as
// nothing published shows them as public.
// Exit A's stairs are mapped as a block standing in the hall.
const stairsA = [[-93.7, 129.7], [-86.1, 123.2], [-69.4, 142.4], [-72, 152], [-95.4, 139.1], [-98.8, 135.2]];
const halls = clip.difference([outline], [stairsA], [box(ewl, -80, 80, -230, -78)], [box(dtl, -60, 60, 48, 140)]);

const paidAreas = {
  EW12: { ...EWL, w: 18, d: 40, gates: [{ side: 1, n: 7 }, { side: -1, n: 7 }] },
  DT14: { ...DTL, w: 18, d: 30, gates: [{ side: 1, n: 7 }, { side: -1, n: 7 }] },
};
const { obstacles, gates, rails, counters, block } = fitGates(paidAreas);

const escalators = [
  { at: ewl(-4.6, -3), turn: EWL.turn, w: 3, d: 12 }, { at: ewl(4.6, -3), turn: EWL.turn, w: 3, d: 12 },
  { at: dtl(-4.6, -1), turn: DTL.turn, w: 3, d: 11 }, { at: dtl(4.6, -1), turn: DTL.turn, w: 3, d: 11 },
];
for (const e of escalators) block(e.at, e.w, e.d, e.turn, 1.1);

const passages = [
  { zone: 'mall', width: 8, line: [[-46, 50], [-28, 28], [-10, 6], [8, -16], [24, -35]] },
  { zone: 'ewl', width: 6, line: [[-50, 71.5], exits.B], assumed: true },
  { zone: 'ewl', width: 6, line: [[-87, 40], exits.C], assumed: true },
  { zone: 'dtl', width: 5, line: [[58, -80], exits.D], assumed: true },
  { zone: 'dtl', width: 5, line: [[66, -82], exits.G], assumed: true },
  { zone: 'dtl', width: 6, line: [[45, -43.7], exits.F], assumed: true },
];
const walkway = oriented([-11, 3], 50, 98, DTL.turn);

export const plan = createPlan({
  exits, passages, base: [halls], paidAreas, obstacles, gates, rails, counters, escalators,
  columns: [
    [EWL.at, EWL.turn, [-38, -26, -13, 13], [-64, -52, -40, -28, 0, 14, 28, 40]],
    [DTL.at, DTL.turn, [-13, 13], [-20, -8, 4, 20, 32]],
  ],
  starts: { EW12: ewl(0, 6), DT14: dtl(0, 7.5) },
  zones(take) {
    take('mall', clip.intersection(halls, [walkway]));
    take('dtl', clip.intersection(halls, [box(dtl, -60, 60, -30, 60)]));
    take('ewl', halls);
  },
});
