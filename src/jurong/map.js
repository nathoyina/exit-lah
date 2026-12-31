// Jurong East's Level 2 hall at true scale, in metres. +x is east, +z is north.
//
// Measured: the station outline and the J-Walk decks to Westgate and JEM
// (OpenStreetMap), and exit positions (LTA).
// By eye, from Satvik Sinh's 3D walk of the station: everything between the north-west
// gates and Exits A and D, which is the gate line, ticket office, notices and pink wall.
// Assumed: the south-east gates, escalators, the other columns, how far the public hall
// reaches inside the outline, and one floor level.
import clip from 'polygon-clipping';
import { createPlan, gateLines, local, metresFrom, oriented } from '../station/plan.js';
import osm from './osm.json' with { type: 'json' };

const toMetres = metresFrom([103.7424, 1.3332]);
export const [outline, JEM, WESTGATE] = [osm.outline, osm.jem, osm.westgate].map(l => l.map(toMetres));
const exits = Object.fromEntries(osm.exits.map(e => [e.code, toMetres(e.at)]));

// +z runs north-west along the mapped walls, towards Exit A.
export const AXIS = -0.511;
export const hall = (x, z) => local([0, -10], AXIS, x, z);
export const toHall = ([x, z]) => local([0, 0], -AXIS, x, z + 10);
const box = (x, X, z, Z) => [hall(x, z), hall(X, z), hall(X, Z), hall(x, Z)];

// Rooms either side of the passage to Exit A. The pink one runs on to the Westgate deck.
// The last is behind Passenger Service: signs send Exit B riders right, so no way round it.
export const PINK = { x: -11, z: 51 }, OFFICE = { x: -20.4, z: 46 };
const rooms = [[box(PINK.x, 19, PINK.z, 69.8)], [box(-39, OFFICE.x, OFFICE.z, 73)], [box(-39, -26, -40, OFFICE.z + 1)]];
// The strip beside the western tracks is left out as a staff area.
const halls = clip.difference([outline], [box(-60, -31, -100, 73)], ...rooms);

// Both lines share one paid concourse, with gates at each end.
const [x, X, z, Z] = [-26, 2, -40, 34];
const at = hall((x + X) / 2, (z + Z) / 2);
const paidAreas = { hall: { at, turn: AXIS, w: X - x, d: Z - z, ring: oriented(at, X - x, Z - z, AXIS) } };
const { side, block, obstacles, gates, rails, counters } = gateLines();
side(hall(x, Z), hall(X, Z), 'hall', [{ x: 2.5, counter: 5 }, { x: 12.7, n: 14 }]);
side(hall(X, z), hall(x, z), 'hall', [{ x: 14, n: 14 }]);
side(hall(x, z), hall(x, Z), 'hall', []);
side(hall(X, Z), hall(X, z), 'hall', []);

const bank = to => [-9, 0, 9].map(dx => ({ at: hall(-12 + dx, to), turn: to > 0 ? AXIS : AXIS + Math.PI, w: 4.2, d: 13, up: true }));
const escalators = [...bank(16), ...bank(-16)];
for (const e of escalators) block(e.at, e.w, e.d, e.turn, 1.1);

// Freestanding notices that split the ways to Exits A and D.
export const NOTICES = { at: hall(-17.1, 50.5), w: 1.9, d: 0.4 };
block(NOTICES.at, NOTICES.w, NOTICES.d, AXIS, 2.5);

export const plan = createPlan({
  exits, base: [halls], paidAreas, obstacles, gates, rails, counters, escalators, otherZone: 'deck',
  passages: [
    { zone: 'deck', width: 6, line: [hall(13, 47.9), ...WESTGATE] },
    { zone: 'deck', width: 6, line: [hall(13, -57), ...JEM] },
  ],
  columns: [
    [hall(0, 0), AXIS, [2.5], [41.8]],
    [hall(0, 0), AXIS, [9], [-48, -36, -24, -12, 0, 12, 24]], [hall(0, 0), AXIS, [-24, -12, 0], [-58]],
    [hall(0, 0), AXIS, [-21, -5.5], [80, 92, 104]],
  ],
  starts: { NS1: hall(-16.5, 0), EW24: hall(-7.5, 0) },
  zones(take) {
    take('west', clip.intersection(halls, [box(-40, 5, 69.8, 125)]));
    take('hall', halls);
  },
});
