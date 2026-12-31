// Jurong East's exits, signs and finishes: a hall under the platforms with bare services
// overhead. Finishes near Exits A and D follow Satvik Sinh's 3D walk of the station.
// The shared builder is in ../station/scene.js.
import { local, oriented } from '../station/plan.js';
import { createScene, findGoals, rad } from '../station/scene.js';
import * as tex from '../station/textures.js';
import { canvasTexture, glow, surface } from '../render/surface.js';
import { AXIS, JEM, NOTICES, OFFICE, PINK, WESTGATE, hall, plan, toHall } from './map.js';

const paid = plan.paidAreas.hall, EAST = AXIS + Math.PI / 2;

export const EXIT_NAMES = { A: 'Jurong Gateway Road', B: 'JTC Summit', C: 'JEM', D: 'Westgate' };
// Compass bearing from each exit to the opening it leads through.
const OPENINGS = [
  { code: 'A', bearing: AXIS, kind: 'down' }, { code: 'B', bearing: AXIS + Math.PI, kind: 'down' },
  { code: 'C', bearing: rad(101), kind: 'mall', from: JEM[1] }, { code: 'D', bearing: rad(61), kind: 'mall', from: WESTGATE[1] },
];
export const goals = findGoals(plan, OPENINGS);

// Where a commuter has to choose, and the way they are facing.
const DECISIONS = [
  { at: hall(-16.5, 41), face: AXIS, ahead: -4.5 }, { at: local(paid.at, AXIS, 0, 2.6 - paid.d / 2), face: AXIS + Math.PI, ahead: 4.5 },
  { at: hall(-3, 47.6), face: EAST, ahead: 3 }, { at: hall(-6, -50), face: AXIS + Math.PI },
  { at: hall(12.5, 40), face: AXIS }, { at: hall(12.5, -44), face: AXIS + Math.PI }, { at: hall(-13, 74), face: AXIS },
];

function zones() {
  const open = glow({ map: tex.openSide(), strength: 0.95 });
  const pink = surface({ map: tex.panels({ base: '#c79391', seam: '#8f6766', cols: 2, rows: 1, shine: 0.08 }), roughness: 0.5 });
  const cream = surface({ map: tex.panels(tex.CREAM), roughness: 0.4 });
  const wallAt = p => {
    const [x, z] = toHall(p);
    if (z > PINK.z - 0.2 && x > PINK.x - 0.2) return pink;
    if (x < -25.8 && z > -40.2 && z < OFFICE.z) return cream;
    return z > OFFICE.z - 0.2 && x < OFFICE.x + 0.2 && (z > OFFICE.z + 0.2 ? cream : pink);
  };
  return {
    hall: { height: 3.6, posters: false, floor: surface({ map: tex.floors.stone(), roughness: 0.45, gloss: 0.6 }), wall: open, wallAt, ceiling: surface({ color: '#2f2b28', roughness: 0.9 }) },
    west: { height: 3.4, floor: surface({ map: tex.floors.stone(), roughness: 0.55, gloss: 0.42 }), wall: surface({ map: tex.panels(tex.WHITE), roughness: 0.28 }), ceiling: surface({ color: '#e9e9e5', roughness: 0.75 }) },
    deck: { height: 3.35, posters: false, floor: surface({ map: tex.floors.stone(), roughness: 0.5, gloss: 0.5 }), wall: open, ceiling: surface({ color: '#e6e8e6', roughness: 0.75 }) },
  };
}

// Pipes and trays under the dark ceiling, the ticket office front, and the notices.
function props(b, m) {
  const paint = color => surface({ color, roughness: 0.55 });
  const [orange, yellow, grey] = ['#d8752b', '#d9a427', '#83868a'].map(paint);
  const run = (material, x, z, w, d, y) => b.box(material, oriented(hall(x, z), w, d, AXIS), y, y + 0.09);
  for (let z = -60; z < 46; z += 9) { run(orange, -6.4, z, 48.8, 0.1, 3.42); run(yellow, -6.4, z + 0.28, 48.8, 0.1, 3.42); run(grey, -6.4, z + 2.4, 48.8, 0.3, 3.46); }
  for (const x of [-22.5, 5.8]) { run(orange, x, -8, 0.1, 106, 3.3); run(yellow, x + 0.25, -8, 0.1, 106, 3.3); }
  run(orange, 3.6, 48.6, 28, 0.1, 3.3); run(grey, 3.6, 49, 28, 0.25, 3.3);
  for (const z of [55, 62]) run(orange, -15.7, z, 9.2, 0.1, 3.42);

  // Panels facing someone who has just tapped out.
  const facing = (material, x, X, z, y, Y) => b.panel(material, hall(x, z), hall(X, z), y, Y);
  const front = OFFICE.z - 0.06;
  facing(glow({ map: tex.banner('Ticket Office', { bg: '#1d2b30', w: 1024, h: 150 }) }), -25.6, -21.2, front, 2.2, 2.85);
  facing(m.booth, -25.6, -21.4, front, 1.05, 2.05);
  facing(m.steel, -25.8, -21.2, front - 0.02, 0.95, 1.05);
  for (let z = OFFICE.z + 1.5; z < 66; z += 3.2) b.panel(m.booth, hall(OFFICE.x + 0.06, z), hall(OFFICE.x + 0.06, z + 2.4), 1.05, 2.1);

  b.box(m.black, oriented(NOTICES.at, NOTICES.w, 0.14, AXIS), 0.12, 2.5);
  const list = glow({ strength: 0.95, map: canvasTexture(384, 512, (g, w, h) => {
    g.fillStyle = '#f5f5f1'; g.fillRect(0, 0, w, h); g.fillStyle = '#16323d'; g.fillRect(0, 0, w, 84);
    g.fillStyle = '#fff'; g.font = '600 38px Arial, sans-serif'; g.fillText('Station exits', 28, 56, w - 56);
    g.fillStyle = '#1b2226'; g.font = '400 34px Arial, sans-serif';
    Object.entries({ A: 'Street level', B: 'Pick-up point', C: 'JEM', D: 'Westgate' }).forEach(([code, name], i) => { g.fillText(code, 30, 160 + i * 80); g.fillText(name, 92, 160 + i * 80); });
  }, { repeat: false }) });
  const [x, z] = toHall(NOTICES.at);
  for (const dx of [-0.47, 0.47]) facing(list, x + dx - 0.36, x + dx + 0.36, z - 0.09, 0.95, 1.91);
}

export const createJurong = () => createScene(plan, {
  zones, exitNames: EXIT_NAMES, openings: OPENINGS, decisions: DECISIONS, goals,
  gateLight: { hall: '#25b34b' }, flap: surface({ color: '#a3202c', roughness: 0.4 }), column: { material: surface({ color: '#3a2f55', roughness: 0.4 }), r: 0.6 }, props,
  band: { name: 'Jurong East', bg: '#16323d', chip: { text: 'NS1 EW24', color: '#d42e12' } },
  paidFloor: { rings: [oriented(paid.at, paid.w - 0.1, paid.d + 5, AXIS)], material: surface({ map: tex.floors.dark(), roughness: 0.3, gloss: 0.9 }) },
  lights: { grids: [['hall', hall(-12, 0), AXIS, 4, 5.4, 1.2, 0.6, 28, 81], ['west', hall(-13, 94), AXIS, 4, 3.6, 0.15, 2.9, 12, 21.6]], runs: [] },
  tactile: [
    [hall(-18.2, 36), hall(-18.2, 47.6), hall(-14.4, 52), hall(-14.4, 74), hall(-13, 113)], [hall(-12, -41.5), hall(-12, -65)],
    [hall(-18.2, 47.6), hall(18, 47.6)], [hall(12.5, 47.6), hall(12.5, -57), hall(-12, -57)],
  ],
  crowd: [['A', hall(-12, 42)], ['A', hall(-8, 42)], ['D', hall(-10, 42)], ['D', hall(-14, 42)], ['B', hall(-12, -42)], ['B', hall(-15, -42)],
    ['C', hall(-10, -42)], ['C', hall(-8, -42)], ['C', hall(12.5, 45)], ['D', hall(12.5, -50)], ['A', hall(12, 20)], ['B', hall(12, -20)]],
  standing: [[hall(4, 47), 0.6], [hall(4.8, 47.8), -2.3], [hall(-13, 60), 1.4], [hall(4, -48), 2.4], [hall(-22, -52), 0.4], [hall(15.5, 8), -1.2]],
});
