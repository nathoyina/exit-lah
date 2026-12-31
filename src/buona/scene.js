// Buona Vista's exits, signs and finishes: an open-sided hall above the road and an
// enclosed one below it. The shared builder is in ../station/scene.js.
import { local, oriented } from '../station/plan.js';
import { createScene, findGoals } from '../station/scene.js';
import * as tex from '../station/textures.js';
import { glow, surface } from '../render/surface.js';
import { BRIDGE, CCL, EWL, ccl, ewl, plan } from './map.js';

const { EW21, CC22 } = plan.paidAreas;

export const EXIT_NAMES = { A: 'Commonwealth Avenue West', B: 'North Buona Vista Road', C: 'Rochester Park', D: 'The Metropolis' };
// Compass bearing from each exit to the opening it leads through.
const OPENINGS = [
  { code: 'A', bearing: EWL - Math.PI / 2, kind: 'down' }, { code: 'B', bearing: EWL, kind: 'down', from: BRIDGE },
  { code: 'C', bearing: CCL - Math.PI / 2, kind: 'street' }, { code: 'D', bearing: CCL + Math.PI / 2, kind: 'street' },
];
export const goals = findGoals(plan, OPENINGS);

// Where a commuter has to choose, and the way they are facing.
const DECISIONS = [
  { at: local(EW21.at, EWL, 0, EW21.d / 2 - 2.6), face: EWL, ahead: 4.5 }, { at: ewl(0, 36), face: EWL }, { at: [21, 32.5], face: EWL, width: 4 },
  { at: local(CC22.at, CCL, 0, CC22.d / 2 - 2.6), face: CCL, ahead: 4.5 }, { at: ccl(-14, 11), face: CCL },
  { at: ccl(2, 10), face: CCL + Math.PI / 2 }, { at: ccl(28, 8), face: CCL + Math.PI }, { at: ccl(10, 10), face: CCL - Math.PI / 2 },
];

function zones() {
  const open = glow({ map: tex.openSide(), strength: 0.95 }), paving = surface({ map: tex.floors.stone(), roughness: 0.6, gloss: 0.3 });
  return {
    ewl: { height: 3.6, posters: false, floor: surface({ map: tex.floors.beige(), roughness: 0.5, gloss: 0.5 }), wall: open, ceiling: surface({ color: '#dfe5de', roughness: 0.75 }) },
    bridge: { height: 3.35, posters: false, floor: paving, wall: open, ceiling: surface({ color: '#e6e8e6', roughness: 0.75 }) },
    walkway: { height: 3.35, floor: paving, wall: surface({ map: tex.panels(tex.WHITE), roughness: 0.28 }), ceiling: surface({ color: '#e9e9e5', roughness: 0.75 }) },
    ccl: {
      height: 4, strip: 'light', posters: 11,
      floor: surface({ map: tex.floors.stone(), roughness: 0.4, gloss: 0.68 }),
      wall: surface({ map: tex.panels(tex.WHITE), roughness: 0.25 }), ceiling: surface({ map: tex.slats(), roughness: 0.6 }),
    },
  };
}

export const createBuona = () => createScene(plan, {
  zones, exitNames: EXIT_NAMES, openings: OPENINGS, decisions: DECISIONS, goals,
  gateLight: { EW21: '#25b34b', CC22: '#25b34b' },
  band: { name: 'Buona Vista', bg: '#16323d', chip: { text: 'EW21 CC22', color: '#038153' } },
  paidFloor: {
    rings: [EW21, CC22].map(p => oriented(p.at, p.w - 0.1, p.d + 5, p.turn)),
    material: surface({ map: tex.floors.dark(), roughness: 0.3, gloss: 0.9 }),
  },
  lights: { grids: [['ewl', EW21.at, EWL, 3.8, 3.3, 0.15, 2.7, 9.5, 99], ['ccl', CC22.at, CCL, 4.4, 5.2, 0.13, 4.2, 57.2, 41.6]], runs: [] },
  tactile: [
    [ewl(0, 20.5), ewl(0, 47), [24, 32], [76, 27.6]],
    [ccl(-14, 3.5), ccl(-14, 11), ccl(28, 11), ccl(28, -18)],
    [ccl(-14, 11), [12, 0]],
  ],
  crowd: [['A', ewl(0, 21)], ['B', ewl(1, 21)], ['A', ewl(-2, 21)], ['C', ccl(-14, 4)], ['D', ccl(-13, 4)], ['D', ccl(-16, 4)], ['D', ccl(-20, 12)],
    ['C', ccl(28, -10)], ['A', ccl(-20, 14)], ['B', [-5, 38]]],
  standing: [[ewl(-7, 26), 1.2], [ewl(7, 34), 2.6], [ccl(-4, 9), 0.6], [ccl(-4.8, 9.7), -2.2], [ccl(24, 4), 3.4], [ccl(-24, 7), 1]],
});
