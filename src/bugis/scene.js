// Bugis's exits, signs and finishes. No photos were available, so the colours are
// neutral stand-ins. The shared builder is in ../station/scene.js.
import { local, oriented } from '../station/plan.js';
import { createScene, findGoals } from '../station/scene.js';
import * as tex from '../station/textures.js';
import { surface } from '../render/surface.js';
import { DTL, EWL, dtl, ewl, plan } from './map.js';

const { EW12, DT14 } = plan.paidAreas;

export const EXIT_NAMES = {
  A: 'Bugis Street', B: 'Raffles Hospital', C: 'Bugis Junction', D: 'Tan Quee Lan St', E: 'DUO Galleria', F: 'DUO Tower', G: 'Guoco Midtown',
};
// Compass bearing from each exit to the opening it leads through.
const OPENINGS = [
  { code: 'A', bearing: EWL, kind: 'street' }, { code: 'B', bearing: EWL, kind: 'street' },
  { code: 'C', bearing: EWL + Math.PI / 2, kind: 'mall' }, { code: 'D', bearing: DTL - Math.PI / 2, kind: 'street' },
  { code: 'E', bearing: DTL + Math.PI / 2, kind: 'mall' }, { code: 'F', bearing: DTL + Math.PI / 2, kind: 'mall', from: [56.5, -31] },
  { code: 'G', bearing: 3.5, kind: 'mall' },
];
export const goals = findGoals(plan, OPENINGS);

// Where a commuter has to choose, and the way they are facing.
const DECISIONS = [
  { at: local(EW12.at, EWL, 0, EW12.d / 2 - 2.6), face: EWL, ahead: 4.5 }, { at: local(EW12.at, EWL, 0, -EW12.d / 2 + 2.6), face: EWL + Math.PI, ahead: 4.5 },
  { at: local(EW12.at, EWL, 2, EW12.d / 2 + 6), face: EWL }, { at: ewl(9, 14), face: EWL + Math.PI / 2 },
  { at: ewl(28, 15.5), face: DTL + Math.PI }, { at: ewl(-30, 38), face: EWL - 0.5 },
  { at: dtl(0, 66), face: DTL + Math.PI }, { at: dtl(0, 62), face: DTL }, { at: dtl(0, 30), face: DTL + Math.PI },
  { at: dtl(0, -22.6), face: DTL, ahead: 4.5 }, { at: dtl(0, -12), face: DTL }, { at: dtl(0, 12), face: DTL },
];

function zones() {
  return {
    ewl: {
      height: 3.5, strip: 'black', ceilingTile: 2.4,
      floor: surface({ map: tex.floors.beige(), roughness: 0.45, gloss: 0.6 }),
      wall: surface({ map: tex.panels(tex.CREAM), roughness: 0.38 }),
      ceiling: surface({ map: tex.perforated(), roughness: 0.6, metalness: 0.35 }),
    },
    dtl: {
      height: 4.1, strip: 'light', posters: 11,
      floor: surface({ map: tex.floors.stone(), roughness: 0.4, gloss: 0.68 }),
      wall: surface({ map: tex.panels(tex.WHITE), roughness: 0.25 }), ceiling: surface({ map: tex.slats(), roughness: 0.6 }),
    },
    mall: {
      height: 3.2, shops: true, downlights: true, warm: true,
      floor: surface({ map: tex.floors.cream(), roughness: 0.35, gloss: 0.8 }),
      wall: surface({ map: tex.panels(tex.CREAM), roughness: 0.3 }), ceiling: surface({ color: '#eee6d8', roughness: 0.75 }),
    },
  };
}

export const createBugis = () => createScene(plan, {
  zones, exitNames: EXIT_NAMES, openings: OPENINGS, decisions: DECISIONS, goals,
  signReach: 260,   // the two halls are far apart, and signs name exits in both
  gateLight: { EW12: '#25b34b', DT14: '#25b34b' },
  band: { name: 'Bugis', bg: '#16323d', chip: { text: 'EW12 DT14', color: '#038153' } },
  paidFloor: {
    rings: [EW12, DT14].map(p => oriented(p.at, p.w - 0.1, p.d + 5, p.turn)),
    material: surface({ map: tex.floors.dark(), roughness: 0.3, gloss: 0.9 }),
  },
  lights: {
    grids: [
      ['ewl', EW12.at, EWL, 3.6, 3.3, 0.15, 2.7, 57.6, 99], ['dtl', DT14.at, DTL, 4.4, 5.2, 0.13, 4.2, 44, 104],
      ['mall', dtl(0, 90), DTL, 3.6, 2.6, 0.3, 0.3, 10.8, 60],
    ],
    runs: [],
  },
  tactile: [
    [local(EW12.at, EWL, 0, 21.5), ewl(-6, 30), ewl(-43.5, 42), ewl(-43.5, 64)],
    [ewl(-6, 20), ewl(27, 15.5), dtl(2, 100), dtl(2, 10), dtl(0, -18)],
  ],
  crowd: [['A', ewl(-6, 20)], ['B', ewl(-4, 20)], ['C', ewl(-6, -28)], ['D', ewl(27, 15)], ['E', dtl(0, -16)], ['F', dtl(0, -16)],
    ['G', dtl(1, -16)], ['D', dtl(-1, -16)], ['A', dtl(2, 100)], ['C', dtl(1, 90)], ['E', ewl(20, 14)]],
  standing: [[ewl(4.8, 20), 0.6], [ewl(-14, 24), 2.4], [ewl(8, -33), 1.2], [dtl(-12, 20), 2.2], [dtl(-12.8, 20.8), -0.9], [dtl(6, 34), 3], [dtl(5, 74), -0.4]],
});
