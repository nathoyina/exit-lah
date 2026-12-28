// What makes Bayfront look like Bayfront, after photos of its ticket hall: silver
// wall panels, pale speckled floor and one hall signed for both lines. The shared
// builder is in ../station/scene.js.
import { local } from '../station/plan.js';
import { createScene, findGoals, rad } from '../station/scene.js';
import * as tex from '../station/textures.js';
import { surface } from '../render/surface.js';
import { GARDENS, HALL, plan } from './map.js';

const hall = (x, z) => local(HALL.at, HALL.turn, x, z), { turn } = HALL;

export const EXIT_NAMES = { A: 'Bayfront Avenue', B: 'Gardens by the Bay', C: 'The Shoppes', D: 'Sands Expo', E: 'Temporarily closed' };
// Compass bearing from each exit to the opening it leads through.
const OPENINGS = [
  { code: 'A', bearing: turn, kind: 'street' }, { code: 'B', bearing: rad(122), kind: 'street', reach: true },
  { code: 'C', bearing: turn, kind: 'mall', reach: true }, { code: 'D', bearing: rad(-45), kind: 'mall', reach: true },
  { code: 'E', bearing: rad(-58), kind: 'mall', reach: true },
  { label: 'Gardens by the Bay', from: GARDENS, bearing: rad(117), kind: 'street', w: 7 },
];
export const goals = { ...findGoals(plan, OPENINGS), gardens: plan.nearestWalkable(GARDENS) };

// Where a commuter has to choose, and the way they are facing.
const DECISIONS = [
  { at: hall(0, 37.2), face: turn, ahead: 5.5, extra: ['gardens'] }, { at: hall(0, -53.2), face: turn + Math.PI, ahead: 5.5 },
  { at: hall(1, 50), face: turn, extra: ['gardens'] }, { at: hall(-1, 70), face: turn },
  { at: hall(0, -72), face: turn + Math.PI }, { at: hall(0, -92), face: turn + Math.PI },
  { at: hall(11.4, -20), face: turn, extra: ['gardens'], width: 4.4 }, { at: hall(-11.4, -20), face: turn + Math.PI, width: 4.4 },
  { at: [60, 28.5], face: rad(117), extra: ['gardens'] },
];

function zones() {
  return {
    hall: {
      height: 3.6, ceilingTile: 2.4,
      floor: surface({ map: tex.floors.stone(), roughness: 0.35, gloss: 0.8 }),
      wall: surface({ map: tex.panels({ base: '#a9aaa6', seam: '#5c5d5b', cols: 2, rows: 2, shine: 0.16 }), roughness: 0.32, metalness: 0.35 }),
      ceiling: surface({ color: '#d6d3cd', roughness: 0.5, metalness: 0.2 }),
    },
    underpass: {
      height: 3.1,
      floor: surface({ map: tex.floors.stone(), roughness: 0.45, gloss: 0.6 }),
      wall: surface({ map: tex.panels(tex.WHITE), roughness: 0.28 }), ceiling: surface({ color: '#e9e9e5', roughness: 0.7 }),
    },
  };
}

export const createBayfront = () => createScene(plan, {
  zones, exitNames: EXIT_NAMES, openings: OPENINGS, decisions: DECISIONS, goals,
  labels: { gardens: 'Gardens by the Bay' },
  gateLight: { hall: '#25b34b' },
  band: { name: 'Bayfront', bg: '#16323d', chip: { text: 'DT16 CC34', color: '#0052bf' } },
  lights: { grids: [['hall', HALL.at, turn, 4, 3.4, 0.15, 2.8, 36, 136]], runs: [] },
  tactile: [
    [hall(0, 41.5), hall(0, 52), hall(0, 88)], [hall(0, 52), [42, 38], GARDENS],
    [hall(0, -57.5), hall(0, -96), [-56, -123]], [hall(11.6, -58), hall(11.6, 40)],
  ],
  crowd: [['C', hall(1, 44)], ['D', hall(-2, 45)], ['B', hall(3, 46)], ['gardens', hall(4, 44)], ['gardens', [60, 28]], ['A', hall(0, -60)], ['E', hall(-2, -60)],
    ['C', hall(11.6, -40)], ['A', hall(11.6, 30)], ['D', hall(4, 16)], ['A', hall(4, -40)], ['B', [150, -16]]],
  standing: [[hall(-7, 47), 0.4], [hall(6, 56), -2], [hall(-10, 62), 1.2], [[90, 14], 2.2], [hall(5, -66), 3], [hall(-6, -80), 0.8]],
});
