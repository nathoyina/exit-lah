// Bugis's exits, signs and finishes. No photos were available, so the colours are
// neutral stand-ins. The shared builder is in ../station/scene.js.
import { local } from '../station/plan.js';
import { createScene, findGoals, rad } from '../station/scene.js';
import * as tex from '../station/textures.js';
import { surface } from '../render/surface.js';
import { DTL, EWL, plan } from './map.js';

const ewl = (x, z) => local(EWL.at, EWL.turn, x, z), dtl = (x, z) => local(DTL.at, DTL.turn, x, z);

export const EXIT_NAMES = {
  A: 'Bugis Street', B: 'Raffles Hospital', C: 'Bugis Junction', D: 'Tan Quee Lan St', E: 'DUO Galleria', F: 'DUO Tower', G: 'Guoco Midtown',
};
// Compass bearing from each exit to the opening it leads through.
const OPENINGS = [
  { code: 'A', from: [-94, 121.5], bearing: rad(41), kind: 'street', reach: true },
  { code: 'B', bearing: rad(39), kind: 'street' }, { code: 'C', bearing: rad(-153), kind: 'mall' },
  { code: 'D', bearing: rad(-113), kind: 'street' }, { code: 'E', bearing: rad(45), kind: 'mall' },
  { code: 'F', bearing: rad(47), kind: 'mall' }, { code: 'G', bearing: rad(-148), kind: 'mall' },
];
export const goals = findGoals(plan, OPENINGS);

// Where a commuter has to choose, and the way they are facing.
const DECISIONS = [
  { at: ewl(0, 17), face: EWL.turn, ahead: 5 }, { at: ewl(0, -17), face: EWL.turn + Math.PI, ahead: 5 },
  { at: ewl(-3, -28), face: EWL.turn + Math.PI }, { at: ewl(-8, 27), face: EWL.turn - Math.PI / 2 },
  { at: [-50, 55], face: DTL.turn }, { at: [-12, 8], face: DTL.turn }, { at: [10, -19], face: DTL.turn + Math.PI },
  { at: [-36, 38], face: DTL.turn + Math.PI },
  { at: dtl(0, -12.4), face: DTL.turn + Math.PI, ahead: 5 }, { at: dtl(0, 12.4), face: DTL.turn, ahead: 5 },
  { at: dtl(0, -24), face: DTL.turn }, { at: dtl(2, 21), face: DTL.turn },
];

function zones() {
  const pale = () => surface({ color: '#e9e7e1', roughness: 0.75 });
  return {
    ewl: {
      height: 3.4, strip: 'black',
      floor: surface({ map: tex.floors.stone(), roughness: 0.45, gloss: 0.6 }),
      wall: surface({ map: tex.panels(tex.CREAM), roughness: 0.35 }), ceiling: pale(),
    },
    dtl: {
      height: 3.9, strip: 'light', ceilingTile: 2.4,
      floor: surface({ map: tex.floors.stone(), roughness: 0.4, gloss: 0.7 }),
      wall: surface({ map: tex.panels(tex.WHITE), roughness: 0.28 }),
      ceiling: surface({ map: tex.perforated(), roughness: 0.6, metalness: 0.35 }),
    },
    mall: {
      height: 3.1, shops: true, downlights: true, warm: true,
      floor: surface({ map: tex.floors.cream(), roughness: 0.35, gloss: 0.8 }),
      wall: surface({ map: tex.panels(tex.CREAM), roughness: 0.3 }), ceiling: surface({ color: '#eee6d8', roughness: 0.8 }),
    },
  };
}

export const createBugis = () => createScene(plan, {
  zones, exitNames: EXIT_NAMES, openings: OPENINGS, decisions: DECISIONS, goals,
  gateLight: { EW12: '#25b34b', DT14: '#25b34b' },
  band: { name: 'Bugis', bg: '#16323d', chip: { text: 'EW12 DT14', color: '#038153' } },
  lights: {
    grids: [
      ['ewl', EWL.at, EWL.turn, 4, 3.4, 0.15, 2.8, 60, 78.2],
      ['dtl', DTL.at, DTL.turn, 4, 3.4, 0.15, 2.8, 40, 51],
    ],
    runs: [],
  },
  tactile: [
    [ewl(0, -21.5), ewl(0, -28), [-50, 55], [24, -35], dtl(0, -16.5)],
    [ewl(0, 21.5), ewl(0, 26), [-93, 122]],
    [dtl(0, 16.5), dtl(0, 21), [88, -66]],
  ],
  crowd: [['A', ewl(-3, 24)], ['B', ewl(2, -24)], ['C', ewl(-2, -25)], ['D', [-46, 50]], ['E', [-28, 28]], ['F', [-10, 6]], ['G', dtl(0, 19)],
    ['A', [8, -16]], ['C', [20, -31]], ['E', dtl(2, 19)], ['D', dtl(-2, 19)], ['A', ewl(0, 6)], ['F', dtl(0, -19)]],
  standing: [[ewl(5, -25), 2.4], [ewl(-14, 20), 0.6], [ewl(-20, -30), 1.4], [[-20, 14], 2.9], [[14, -20], -0.6], [dtl(-12, -14), 1.1], [dtl(6, 23), -2.2]],
});
