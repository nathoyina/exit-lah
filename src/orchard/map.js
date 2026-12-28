// Orchard station at true scale, in metres. +x is east, +z is north, so a
// camera heading of 0 faces north and matches the app's existing convention.
//
// Measured: passage centrelines and the station outline (OpenStreetMap) and exit
// positions (LTA). Assumed: passage widths, gate and column positions, and a
// single floor level. The help sheet tells the user the same thing.
import clip from 'polygon-clipping';
import { createPlan, fitGates, local, metresFrom, oriented } from '../station/plan.js';
import osm from './osm.json' with { type: 'json' };

const ORIGIN = [103.8318, 1.304];
const toMetres = metresFrom(ORIGIN);

const way = id => osm.ways.find(w => w.id === id).line.map(toMetres);

const outline = way(298087585);
const mainWalk = way(46518820);        // concourse → Exit 1 → Shaw House → Landmark Orchard
const landmarkWalk = way(171989236);   // Landmark Orchard → ION
const wismaWalk = way(733865195);      // concourse → Exit 3 → Wisma Atria
const ionWalk = way(1110837834);       // ION → Exit 5 → concourse
const exit4Walk = way(877372628);
const exit1Stairs = way(733865198);

// The outline also covers track beds and plant rooms at the far south-east end.
const TEL_AXIS = Math.atan2(0.657, -0.754);
const backOfHouse = oriented(local([0, 0], TEL_AXIS, 114, 222), 120, 100, TEL_AXIS);

const exits = Object.fromEntries(osm.exits.map(e => [e.code, toMetres(e.at)]));

const PASSAGES = [
  { zone: 'underpass', width: 7, line: mainWalk.slice(4, 13) },
  { zone: 'underpass', width: 7, line: [mainWalk[12], mainWalk[13], mainWalk[14], mainWalk[15], mainWalk[16]] },
  { zone: 'mall', width: 7, line: mainWalk.slice(0, 5) },
  { zone: 'mall', width: 7, line: landmarkWalk },
  { zone: 'mall', width: 7, line: ionWalk.slice(0, 5) },
  { zone: 'mall', width: 6, line: exit4Walk },
  { zone: 'mall', width: 6, line: wismaWalk.slice(2) },
  { zone: 'underpass', width: 6, line: [exit1Stairs.at(-1), exit1Stairs[1]] },
  // OSM has no underground line to Exit 2. This joins its LTA position to the hall.
  { zone: 'mall', width: 6, line: [[68, 15], exits['2']], assumed: true },
];

const shawLobby = oriented([9, 182], 18, 15, -0.42);
const stationBox = clip.difference([outline], [backOfHouse]);

export const NSL_TURN = Math.atan2(21.9 - 25.6, 42.2 + 4.8);
const paidAreas = {
  NS22: { at: [40, -3], turn: NSL_TURN, w: 19, d: 36, gates: [{ side: 1, n: 9 }, { side: -1, n: 6 }] },
  TE14: {
    at: local([0, 0], TEL_AXIS, 114, 68), turn: TEL_AXIS + Math.PI / 2 * -1, w: 34, d: 22,
    gates: [{ side: 1, n: 9 }, { side: -1, n: 5 }],
  },
};
// The local x axis of TEL_AXIS points south-west, so the concourse sits at +114.

const { obstacles, gates, rails, counters, block } = fitGates(paidAreas);

const escalators = [
  { at: local(paidAreas.NS22.at, NSL_TURN, -4.6, -4), turn: NSL_TURN, w: 4.2, d: 13 },
  { at: local(paidAreas.NS22.at, NSL_TURN, 4.6, -4), turn: NSL_TURN, w: 4.2, d: 13 },
  { at: local(paidAreas.TE14.at, paidAreas.TE14.turn, -8, -2), turn: paidAreas.TE14.turn, w: 4.2, d: 10 },
  { at: local(paidAreas.TE14.at, paidAreas.TE14.turn, 8, -2), turn: paidAreas.TE14.turn, w: 4.2, d: 10 },
];
for (const e of escalators) block(e.at, e.w, e.d, e.turn, 1.1);

const columns = [
  [paidAreas.NS22.at, NSL_TURN, [-7.6, 7.6], [-88, -77, -66, -55, -44, -33, -15, 8, 25, 36]],
  [paidAreas.TE14.at, paidAreas.TE14.turn, [-42, -31, -20, 0, 20, 31, 42, 53], [-15, 0, 18, 30, 42, 54]],
];

const starts = {
  NS22: local(paidAreas.NS22.at, NSL_TURN, 0, 6),
  TE14: local(paidAreas.TE14.at, paidAreas.TE14.turn, 0, 1),
};

// Split the floor into finish zones; each has its own materials and ceiling.
const nslHalf = [[20, -84], [24.7, -83.4], [30.1, -95.3], [38, -110], [70, -110], [70, 60], [16, 60]];
const linkHalf = [[-36.5, -46], [-30, -36], [-60, -8], [-62, 24], [-160, 50], [-160, 0], [-60, -36]];

export const plan = createPlan({
  exits, passages: PASSAGES, base: [stationBox, [shawLobby]], paidAreas, obstacles, gates, rails, counters, escalators, columns, starts,
  zones(take) {
    take('shaw', [shawLobby]);
    take('nsl', clip.intersection(stationBox, [nslHalf]));
    take('link', clip.intersection(stationBox, [linkHalf]));
    take('tel', stationBox);
  },
});
export const SHAW = plan.nearestWalkable([10, 181]);
