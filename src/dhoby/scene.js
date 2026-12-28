// What makes Dhoby Ghaut look like Dhoby Ghaut, after photos of both ticket halls:
// orange walls and pale granite on the North South side, perforated ceiling panels
// on the North East side. The shared builder is in ../station/scene.js.
import { local } from '../station/plan.js';
import { createScene, findGoals, rad } from '../station/scene.js';
import * as tex from '../station/textures.js';
import { surface } from '../render/surface.js';
import { NEL, NSL, plan, TURN } from './map.js';

const nel = (x, z) => local(NEL, TURN, x, z), nsl = (x, z) => local(NSL, TURN, x, z);

export const EXIT_NAMES = {
  A: 'Handy Road', B: 'Penang Road', C: 'Istana Park', D: 'Plaza Singapura', E: 'The Atrium@Orchard', F: 'The Atrium@Orchard',
};
// Compass bearing from each exit's position to the opening it leads through.
const OPENINGS = [
  { code: 'A', bearing: TURN + Math.PI, kind: 'street', reach: true }, { code: 'B', bearing: rad(-74), kind: 'street' },
  { code: 'C', bearing: rad(-68), kind: 'mall' }, { code: 'D', bearing: rad(-74), kind: 'mall' },
  { code: 'E', bearing: rad(70), kind: 'street', reach: true }, { code: 'F', bearing: TURN, kind: 'street', reach: true },
];
export const goals = findGoals(plan, OPENINGS);

const LINK = rad(-41);        // along the transfer link, towards the North East hall
// Where a commuter has to choose, and the way they are facing.
const DECISIONS = [
  { at: nel(-12, 9), face: TURN, ahead: 5 },
  { at: nel(-31, 0), face: TURN - Math.PI / 2, ahead: 5 },
  { at: nel(-12, 18), face: TURN },
  { at: nel(-39, -4), face: TURN - Math.PI / 2 },
  { at: [-27, -7], face: rad(142), width: 5 },
  { at: [-1, -39], face: LINK, width: 5 },
  { at: [1, -45], face: rad(160) },
  { at: [24, -31], face: LINK },
  { at: [18, -24], face: LINK + Math.PI },
  { at: nsl(11, 4), face: TURN + Math.PI, ahead: 5 },
  { at: nsl(-7, 4), face: TURN + Math.PI, ahead: 5 },
  { at: nsl(20, -6), face: TURN + Math.PI / 2 },
  { at: nsl(-32, -2), face: TURN - Math.PI / 2 },
  { at: nsl(-62, 4), face: TURN - Math.PI / 2 },
];

function zones() {
  const pale = { color: '#e9e7e1', roughness: 0.75 };
  return {
    nsl: {
      height: 3.4, posters: 12,
      floor: surface({ map: tex.floors.stone(), roughness: 0.45, gloss: 0.6 }),
      wall: surface({ map: tex.panels({ base: '#e2581b', seam: '#a93d0e', cols: 3, rows: 1, shine: 0.1 }), roughness: 0.4 }),
      ceiling: surface(pale),
    },
    nel: {
      height: 3.8, ceilingTile: 2.4,
      floor: surface({ map: tex.floors.stone(), roughness: 0.4, gloss: 0.7 }),
      wall: surface({ map: tex.panels(tex.WHITE), roughness: 0.28 }),
      ceiling: surface({ map: tex.perforated(), roughness: 0.6, metalness: 0.35 }),
    },
    link: {
      height: 3.2,
      floor: surface({ map: tex.floors.stone(), roughness: 0.45, gloss: 0.6 }),
      wall: surface({ map: tex.panels(tex.WHITE), roughness: 0.25 }),
      ceiling: surface(pale),
    },
    mall: {
      height: 3, shops: true, downlights: true, warm: true,
      floor: surface({ map: tex.floors.cream(), roughness: 0.35, gloss: 0.8 }),
      wall: surface({ map: tex.panels(tex.CREAM), roughness: 0.3 }),
      ceiling: surface({ color: '#eee6d8', roughness: 0.8 }),
    },
  };
}

export const createDhoby = () => createScene(plan, {
  zones, exitNames: EXIT_NAMES, openings: OPENINGS, decisions: DECISIONS, goals,
  gateLight: { NS24: '#ee2a45', NE6: '#25b34b' },
  band: { name: 'Dhoby Ghaut', bg: '#16323d', chip: { text: 'NS24 NE6 CC1', color: '#c8202f' } },
  lights: {
    grids: [
      ['nsl', NSL, TURN, 4, 3.4, 0.15, 2.8, 132, 34],
      ['nel', NEL, TURN, 4.2, 4.4, 0.45, 0.45, 84, 70.4],
    ],
    runs: [
      { zone: 'link', line: [[9, -14], [47, -59]] }, { zone: 'link', line: [[14, -12], [52, -57]] },
      { zone: 'mall', line: [[-31, -2], [-3, -37], [9, -44], [24, -53]] }, { zone: 'mall', line: [[-24, -5], [-10, -25]] },
    ],
  },
  tactile: [
    [nel(-12.5, 13.8), nel(-13, 24), [-54, 59], [-63.4, 58.6]],
    [nel(-36, -0.5), nel(-41, -0.5), [-94.6, 27.6]],
    [nsl(11.5, -1), nsl(12, -4), nsl(82, -4)],
    [nsl(-7, -1), nsl(-7, -4), nsl(-78, -1)],
  ],
  crowd: [['D', nel(-10, 15)], ['C', nel(-38, 0)], ['F', nel(-8, 16)], ['E', nel(-14, 16)], ['A', nsl(12, -4)], ['B', nsl(-8, -4)],
    ['A', [-27, -7]], ['D', [2, -44]], ['A', nel(-8, 4)], ['D', nsl(-2, 6)], ['F', [29, -37]], ['B', [-20, -14]], ['C', nel(-12, 18)], ['A', nsl(30, -8)]],
  standing: [[nel(2, 15.5), 2.8], [nel(-4, 17), 0.6], [nel(-37, 5), 1.9], [[-48, 52], 2.2], [nsl(3, -4.5), 0.3], [nsl(24, -7), -2.4],
    [nsl(-26, -6), 1.2], [[-14, -21], 2.4], [nsl(58, 6), 3.2]],
});
