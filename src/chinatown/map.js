// Chinatown's two B1 ticket halls at true scale, in metres. +x is east, +z is north.
//
// Measured: the station outline and Exit H (OpenStreetMap), and exits A to G (LTA).
// Compared with SBS Transit's locality map.
// Placed from SBS Transit's floor diagrams, which are not to scale: gates, service
// offices and the extent of each paid area.
// Assumed: how much of the outline is public, the walls around the link between the
// halls, escalators, columns, and one floor level. The Downtown Line hall is really
// one storey above the North East Line hall.
import clip from 'polygon-clipping';
import { createPlan, gateLines, local, metresFrom } from '../station/plan.js';
import osm from './osm.json' with { type: 'json' };

const toMetres = metresFrom([103.8440, 1.2847]);
const outline = osm.outline.map(toMetres);
const exits = Object.fromEntries(osm.exits.map(e => [e.code, toMetres(e.at)]));

// The North East hall lies along New Bridge Road, the Downtown hall along Upper Cross Street.
export const NEL = { at: [-42.9, -30.7], turn: 0.69 }, DTL = { at: [73.6, -20], turn: 2.084 };
export const nel = (x, z) => local(NEL.at, NEL.turn, x, z), dtl = (x, z) => local(DTL.at, DTL.turn, x, z);
const box = (at, x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => at(x, z));

// Parts of the outline that nothing published shows as public.
const closed = [
  [box(nel, -90, 90, -400, -76)],        // beyond the ticket office, past Exit A
  [box(nel, -60, 60, 117, 180)],         // beyond Exit E
  [box(dtl, -8, 60, -400, -112.5)],      // beside the passage to Exit D
  [box(dtl, -90, 60, -400, -172)],       // beyond Exit D
  [box(dtl, 0.6, 30, -49, -40)],         // between Platform D's gates and the Downtown hall
  [box(dtl, 0.3, 0.9, -66, -48)],        // wall between Platform D's gates and the link
  [box(dtl, -40, 40, 108, 260)],         // around the passage to Exit H
];
const halls = clip.difference([outline], ...closed);

const { side, block, obstacles, gates, rails, counters } = gateLines();
// Gate lines run slightly into the walls so that no gap is left beside them.
// North East Line. The long south-east side is the hall wall.
const NE = [nel(16.4, -25), nel(-15.5, -25), nel(-15.5, 25), nel(17, 25)];
side(NE[0], NE[1], 'NE4', [{ x: 4.5, counter: 5.6 }, { x: 12, n: 6 }]);
side(NE[1], NE[2], 'NE4', [{ x: 19, n: 4 }, { x: 33, n: 4 }]);
side(NE[2], NE[3], 'NE4', [{ x: 23, n: 6 }]);
// Downtown Line. The gates reach from wall to wall, so there is no public way past.
const DT = [dtl(14, -26.5), dtl(-14, -26.5), dtl(-14, 26), dtl(14, 26)];
side(DT[0], DT[1], 'DT19', [{ x: 16.5, n: 5 }]);
side(DT[2], DT[3], 'DT19', [{ x: 13, counter: 7 }, { x: 21.5, n: 6 }]);
// Platform D has its own gates, straight into the North East Line hall.
const PD = [dtl(14, -64), dtl(0.7, -64), dtl(0.7, -48.8), dtl(14, -48.8)];
side(PD[0], PD[1], 'PD', [{ x: 7.2, n: 6 }]);

const paidAreas = { NE4: { ring: NE }, DT19: { ring: DT }, PD: { ring: PD } };

const escalators = [
  { at: nel(-2, -12), turn: NEL.turn, w: 4.5, d: 12 }, { at: nel(-2, 12), turn: NEL.turn, w: 4.5, d: 12 },
  { at: dtl(-7, -8), turn: DTL.turn, w: 3, d: 11 }, { at: dtl(7, -8), turn: DTL.turn, w: 3, d: 11 }, { at: dtl(-7, 9), turn: DTL.turn, w: 3, d: 11 },
];
for (const e of escalators) block(e.at, e.w, e.d, e.turn, 1.1);

const passages = [{ zone: 'dtl', width: 7, line: [[157, -65], [173, -74], exits.H], assumed: true }];

export const plan = createPlan({
  exits, passages, base: [halls], paidAreas, obstacles, gates, rails, counters, escalators,
  columns: [
    [NEL.at, NEL.turn, [-22, -9, 9], [-66, -54, -42, -18, 0, 18, 36, 48, 60, 74, 88, 102]],
    [DTL.at, DTL.turn, [-7, 7], [0, 38, 50, 62, 74, 86, 98]],
  ],
  starts: { NE4: nel(6, 2), DT19: dtl(0, 0), PD: dtl(6, -55) },
  zones(take) {
    take('dtl', clip.intersection(halls, [box(dtl, -60, 60, -44, 300)]));
    take('nel', halls);
  },
  otherZone: 'dtl',
});
