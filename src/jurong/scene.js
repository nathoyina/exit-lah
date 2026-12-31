// Jurong East's exits, signs and finishes: a wide open-sided hall under the platforms.
// The shared builder is in ../station/scene.js.
import { local, oriented } from '../station/plan.js';
import { createScene, findGoals, rad } from '../station/scene.js';
import * as tex from '../station/textures.js';
import { glow, surface } from '../render/surface.js';
import { AXIS, JEM, WESTGATE, hall, plan } from './map.js';

const paid = plan.paidAreas.hall, end = side => local(paid.at, AXIS, 0, side * (paid.d / 2 - 2.6));

export const EXIT_NAMES = { A: 'Jurong Gateway Road', B: 'Bus Interchange', C: 'JEM', D: 'Westgate' };
// Compass bearing from each exit to the opening it leads through.
const OPENINGS = [
  { code: 'A', bearing: AXIS, kind: 'down' }, { code: 'B', bearing: AXIS + Math.PI, kind: 'down' },
  { code: 'C', bearing: rad(101), kind: 'mall', from: JEM[1] }, { code: 'D', bearing: rad(61), kind: 'mall', from: WESTGATE[1] },
];
export const goals = findGoals(plan, OPENINGS);

// Where a commuter has to choose, and the way they are facing.
const DECISIONS = [
  { at: end(1), face: AXIS, ahead: 4.5 }, { at: end(-1), face: AXIS + Math.PI, ahead: 4.5 },
  { at: hall(-6, 50), face: AXIS }, { at: hall(-6, -50), face: AXIS + Math.PI },
  { at: hall(12.5, 40), face: AXIS }, { at: hall(12.5, -44), face: AXIS + Math.PI }, { at: hall(-13, 74), face: AXIS },
];

function zones() {
  const open = glow({ map: tex.openSide(), strength: 0.95 });
  return {
    hall: { height: 3.6, posters: false, floor: surface({ map: tex.floors.beige(), roughness: 0.5, gloss: 0.5 }), wall: open, ceiling: surface({ color: '#dcdfe0', roughness: 0.75 }) },
    west: { height: 3.4, floor: surface({ map: tex.floors.stone(), roughness: 0.55, gloss: 0.42 }), wall: surface({ map: tex.panels(tex.WHITE), roughness: 0.28 }), ceiling: surface({ color: '#e9e9e5', roughness: 0.75 }) },
    deck: { height: 3.35, posters: false, floor: surface({ map: tex.floors.stone(), roughness: 0.5, gloss: 0.5 }), wall: open, ceiling: surface({ color: '#e6e8e6', roughness: 0.75 }) },
  };
}

export const createJurong = () => createScene(plan, {
  zones, exitNames: EXIT_NAMES, openings: OPENINGS, decisions: DECISIONS, goals,
  gateLight: { hall: '#25b34b' },
  band: { name: 'Jurong East', bg: '#16323d', chip: { text: 'NS1 EW24', color: '#d42e12' } },
  paidFloor: { rings: [oriented(paid.at, paid.w - 0.1, paid.d + 5, AXIS)], material: surface({ map: tex.floors.dark(), roughness: 0.3, gloss: 0.9 }) },
  lights: { grids: [['hall', paid.at, AXIS, 4, 3.6, 0.15, 2.9, 28, 82.8], ['west', hall(-13, 94), AXIS, 4, 3.6, 0.15, 2.9, 12, 21.6]], runs: [] },
  tactile: [
    [hall(-12, 41.5), hall(-12, 52), hall(-13, 113)], [hall(-12, -41.5), hall(-12, -65)],
    [hall(-12, 52), hall(12.5, 52), hall(12.5, -57), hall(-12, -57)],
  ],
  crowd: [['A', hall(-12, 42)], ['A', hall(-8, 42)], ['D', hall(-10, 42)], ['D', hall(-14, 42)], ['B', hall(-12, -42)], ['B', hall(-15, -42)],
    ['C', hall(-10, -42)], ['C', hall(-8, -42)], ['C', hall(12.5, 45)], ['D', hall(12.5, -50)], ['A', hall(12, 20)], ['B', hall(12, -20)]],
  standing: [[hall(4, 47), 0.6], [hall(4.8, 47.8), -2.3], [hall(-24, 50), 1.4], [hall(4, -48), 2.4], [hall(-22, -52), 0.4], [hall(15.5, 8), -1.2]],
});
