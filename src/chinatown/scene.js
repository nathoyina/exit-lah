// What makes Chinatown look like Chinatown, after photos of both ticket halls: brown
// granite, a dark open-grid ceiling, white panels in the North East Line hall and pale
// yellow ones in the Downtown Line hall. The shared builder is in ../station/scene.js.
/* global emblem, symbols */
import { createScene, findGoals, rad } from '../station/scene.js';
import * as tex from '../station/textures.js';
import { canvasTexture, surface } from '../render/surface.js';
import { DTL, dtl, NEL, nel, plan } from './map.js';

export const EXIT_NAMES = {
  A: 'Pagoda Street', C: 'People’s Park Complex', D: 'People’s Park Centre', E: 'Chinatown Point', F: 'Hong Lim Complex', G: 'Chinatown Point B1', H: 'ICON Link',
};
// Compass bearing from each exit to the opening it leads through.
const OPENINGS = [
  { code: 'A', bearing: rad(120), kind: 'street' }, { code: 'C', bearing: rad(-50), kind: 'street' },
  { code: 'D', bearing: rad(45), kind: 'street' }, { code: 'E', bearing: rad(128), kind: 'street' },
  { code: 'F', bearing: rad(29), kind: 'street' }, { code: 'G', bearing: rad(29), kind: 'mall' }, { code: 'H', bearing: rad(121), kind: 'mall' },
];
export const goals = findGoals(plan, OPENINGS);

// Where a commuter has to choose, and the way they are facing.
const DECISIONS = [
  { at: nel(7, 22), face: NEL.turn, ahead: 5 }, { at: nel(4, -22), face: NEL.turn + Math.PI, ahead: 5 }, { at: nel(-12.5, 1), face: NEL.turn - Math.PI / 2, ahead: 5 },
  { at: nel(-21, 6), face: NEL.turn }, { at: nel(-21, -8), face: NEL.turn + Math.PI }, { at: nel(-4, -38), face: NEL.turn + Math.PI },
  { at: nel(0, 42), face: NEL.turn }, { at: nel(-2, 60), face: NEL.turn + Math.PI }, { at: nel(4, 70), face: NEL.turn + Math.PI / 2 },
  { at: dtl(6, -61), face: DTL.turn + Math.PI, ahead: 5 },
  { at: dtl(-2, -23), face: DTL.turn + Math.PI, ahead: 5 }, { at: dtl(6, 22.5), face: DTL.turn, ahead: 5 },
  { at: dtl(-6, -36), face: DTL.turn + Math.PI }, { at: dtl(0, 48), face: DTL.turn }, { at: dtl(-2, 74), face: DTL.turn },
];

const brown = () => tex.granite('#9a7c5c', ['#c9ac8855', '#5d452f55', '#e2cba844', '#3d2c2044'], '#6e563f');
// Dark metal lattice, open to the services above.
const lattice = () => canvasTexture(512, 512, (g, w, h) => {
  g.fillStyle = '#17181a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) {
    g.fillStyle = '#6a6c6d'; g.fillRect(i * w / 4, 0, 13, h); g.fillRect(0, i * h / 4, w, 13);
    g.fillStyle = '#96989a'; g.fillRect(i * w / 4, 0, 4, h); g.fillRect(0, i * h / 4, w, 4);
  }
});

function zones() {
  const downtown = {
    height: 3.6, strip: 'light',
    floor: surface({ map: brown(), roughness: 0.4, gloss: 0.7 }),
    wall: surface({ map: tex.panels({ base: '#d8d0a2', seam: '#8f895f', cols: 3, rows: 2, shine: 0.14 }), roughness: 0.25 }),
    ceiling: surface({ color: '#d9d7d0', roughness: 0.7 }),
  };
  return {
    nel: {
      height: 3.5, strip: 'black', ceilingTile: 2.4,
      floor: surface({ map: brown(), roughness: 0.35, gloss: 0.8 }),
      wall: surface({ map: tex.panels(tex.WHITE), roughness: 0.28 }),
      ceiling: surface({ map: lattice(), roughness: 0.7, metalness: 0.3 }),
    },
    dtl: downtown, mall: downtown,
  };
}

// SBS Transit's floor markers: a coloured arrow with the exit and its picture.
const marker = code => canvasTexture(256, 512, g => {
  const ink = code === 'F' ? '#101010' : '#fff';
  g.fillStyle = symbols[code][1]; g.beginPath();
  for (const [x, y] of [[128, 0], [254, 147], [206, 147], [206, 409], [50, 409], [50, 147], [2, 147]]) g.lineTo(x, y);
  g.fill();
  g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '700 39px Arial, sans-serif'; g.fillText('EXIT', 128, 165);
  g.font = '700 117px Arial, sans-serif'; g.fillText(code, 128, 244);
  emblem(g, code, 128, 397, 111);
}, { repeat: false });

export const createChinatown = () => createScene(plan, {
  zones, exitNames: EXIT_NAMES, openings: OPENINGS, decisions: DECISIONS, goals,
  gateLight: { NE4: '#25b34b', DT19: '#25b34b', PD: '#25b34b' },
  band: { name: 'Chinatown', bg: '#16323d', chip: { text: 'NE4 DT19', color: '#80319e' } },
  lights: {
    grids: [
      ['nel', NEL.at, NEL.turn, 4.5, 4, 0.2, 2.6, 45, 118], ['dtl', DTL.at, DTL.turn, 4, 3.4, 0.15, 2.8, 12, 108.8],
    ],
    runs: [{ zone: 'nel', line: [[-85, -33], [-124, 0]] }, { zone: 'nel', line: [[-60, -86], [-30, -104]] }, { zone: 'nel', line: [[-26, 42], [-58, 72]] }],
  },
  tactile: [
    [nel(-7.5, 29), nel(-7.5, 60)], [nel(-21, -26), nel(-21, 40)], [nel(4, -29), nel(4, -60)], [dtl(-6, -31), dtl(-6, -45)], [dtl(7, 30), dtl(7, 100)],
  ],
  // Picture markers inside the gates and where the halls split.
  floorSigns: ['ACDE', 'FG'].flatMap((codes, hall) => [...codes].flatMap((code, i) => {
    const at = hall ? [[dtl(1.5 + i * 2, 16)], [dtl(-3.5 + i * 2, -18)]] : [[nel(5 + i * 1.7, 18)], [nel(5 + i * 1.7, -14)], [nel(-20 + i * 1.7, 34)]];
    return at.map(([p]) => ({ at: p, code }));
  })),
  marker,
  crowd: [['A', nel(6, 2)], ['C', nel(-8, 4)], ['D', nel(6, 20)], ['E', nel(-10, 30)], ['G', nel(0, 40)], ['A', nel(-20, 30)], ['C', dtl(-6, -34)], ['E', dtl(6, -55)],
    ['F', dtl(6, 20)], ['H', dtl(5, 32)], ['F', dtl(-4, 40)], ['G', dtl(0, -20)], ['H', dtl(0, 80)]],
  standing: [[nel(-24, 14), 1], [nel(-6, -40), 2.6], [nel(2, 50), -1.4], [nel(-14, 62), 0.4], [dtl(-9, 42), 1.8], [dtl(8, 60), -0.8], [dtl(-9, -34), 2.2]],
});
