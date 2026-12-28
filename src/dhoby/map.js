// Dhoby Ghaut's B1 and B2 halls at true scale, in metres. +x is east, +z is north.
//
// Measured: the station outline, the B1 linkway, the B2 hall with its transfer
// link, and the escalators (OpenStreetMap), plus exit positions (LTA). They were
// compared with the outline and exits on SBS Transit's locality map.
// Assumed: the extent of the North South Line hall inside the outline, all gate,
// counter and column positions, and a single floor level.
import clip from 'polygon-clipping';
import { createPlan, gateLines, local, metresFrom, strip } from '../station/plan.js';
import osm from './osm.json' with { type: 'json' };

const toMetres = metresFrom([103.8456, 1.2994]);
const outline = osm.outline.map(toMetres), b1 = osm.b1.map(toMetres), b2 = osm.b2.map(toMetres);
const exits = Object.fromEntries(osm.exits.map(e => [e.code, toMetres(e.at)]));

// Both halls share the bearing of the North South Line box.
export const TURN = 0.2847;
export const NEL = [-27, 15], NSL = [55, -80];
const nel = (x, z) => local(NEL, TURN, x, z), nsl = (x, z) => local(NSL, TURN, x, z);
const box = (at, x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => at(x, z));

// The paid transfer link: the diagonal arm of the B2 outline.
const link = [[16.3, -10.4], [62.4, -64.5], [35.3, -56], [2.4, -17.5]];
// B1 runs beside the transfer link. Keep a wall between the two.
const divider = strip([[-3, -11.2], [2.2, -17.7], nsl(-26, 17)], 0.7);
const nslHall = clip.difference(clip.intersection([outline], [box(nsl, -130, 160, -90, 18)]), divider);
const linkway = clip.difference([b1], divider);

const { side, block, obstacles, gates, rails, counters } = gateLines();

// North East Line hall. The east end of the gate line meets the hall wall.
side(nel(-34, 12), nel(50.5, 12), 'NE6', [{ x: 22, n: 7 }, { x: 29, counter: 5 }]);
side(nel(-34, -12), nel(-34, 12), 'NE6', [{ x: 12, n: 6 }]);
side(nel(18, -12), nel(-34, -12), 'NE6', []);
side(nel(18, -26), nel(18, -12), 'NE6', []);
// North South Line hall: two banks either side of the passenger service counter.
side(nsl(24, 1), nsl(-26, 1), 'NS24', [{ x: 13, n: 7 }, { x: 22, counter: 7 }, { x: 31, n: 7 }]);
side(nsl(24, 20), nsl(24, 1), 'NS24', []);
side(nsl(-26, 1), nsl(-26, 20), 'NS24', []);

// All three lines share one paid area, joined by the transfer link.
const paid = clip.union([box(nel, -34, 52, -12, 12)], [box(nel, 18, 52, -26, -12)], [link], [box(nsl, -26, 24, 1, 22)]);
const paidAreas = { paid: { ring: paid[0][0].slice(0, -1) } };

// OSM maps each escalator as a line, down towards B3.
const escalators = osm.escalators.map(line => {
  const [a, b] = line.map(toMetres);
  return { at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], turn: Math.atan2(b[0] - a[0], b[1] - a[1]), w: 1.5, d: Math.hypot(b[0] - a[0], b[1] - a[1]) };
});
for (const e of escalators) block(e.at, e.w, e.d, e.turn, 1.1);
// Platform escalators of the North South hall are not in OSM, so these are placed by eye.
for (const x of [-13, 17]) {
  const e = { at: nsl(x, 11), turn: TURN + Math.PI / 2, w: 3, d: 9 };
  escalators.push(e);
  block(e.at, e.w, e.d, e.turn, 1.1);
}

// The outline stops short of Exit B. This joins its LTA position to the hall.
const passages = [{ zone: 'nsl', width: 6, line: [[-26, -42], exits.B], assumed: true }];

export const plan = createPlan({
  exits, passages, base: [nslHall, linkway, [b2]], paidAreas, obstacles, gates, rails, counters, escalators,
  columns: [
    [NEL, TURN, [-40, -26, -12, 2, 16, 30, 42], [-15, -3, 18, 33]],
    [NSL, TURN, [-72, -58, -44, -30, 32, 46, 60, 74, 88, 102], [-9, 9]],
    [NSL, TURN, [-16, -2, 12], [-9]],
  ],
  // Where each line's passengers reach the gates.
  starts: { NS24: nsl(2, 6), NE6: nel(-20, 7), CC1: [29, -37] },
  zones(take) {
    take('link', [link]);
    take('nsl', nslHall);
    take('mall', linkway);
    take('nel', [b2]);
  },
  otherZone: 'link',
});
export const transferLink = link;
