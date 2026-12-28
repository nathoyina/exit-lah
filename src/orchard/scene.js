// What makes Orchard look like Orchard. The shared builder is in ../station/scene.js.
import { local, oriented } from '../station/plan.js';
import { createScene, findGoals, rad } from '../station/scene.js';
import * as tex from '../station/textures.js';
import { surface } from '../render/surface.js';
import { NSL_TURN, plan, SHAW } from './map.js';

export const EXIT_NAMES = {
  1: 'Tang Plaza', 2: 'Orchard Road', 3: 'Wisma Atria', 4: 'ION Orchard', 5: 'ION Orchard', 6: 'ION Orchard',
  7: 'Orchard Turn', 8: 'ION Orchard', 9: 'ION Orchard', 10: 'Paterson Road', 11: 'Orchard Boulevard',
  12: 'Paterson Road', 13: 'Orchard Boulevard',
};
// Compass bearing from each exit's position to the opening it leads through.
const OPENINGS = [
  { code: '1', bearing: rad(72), kind: 'street' }, { code: '2', bearing: rad(43), kind: 'street' },
  { code: '3', bearing: rad(52), kind: 'mall' }, { code: '4', bearing: rad(-5), kind: 'mall' },
  { code: '5', bearing: rad(-94), kind: 'mall' }, { code: '6', bearing: rad(86), kind: 'mall' },
  { code: '7', bearing: rad(176), kind: 'street' }, { code: '8', bearing: rad(37), kind: 'mall' },
  { code: '9', bearing: rad(37), kind: 'mall' }, { code: '10', bearing: rad(42), kind: 'street' },
  { code: '11', bearing: rad(-64), kind: 'street' }, { code: '12', bearing: rad(218), kind: 'street' },
  { code: '13', bearing: rad(49), kind: 'street' },
  { label: 'Shaw House', from: [10, 182], bearing: -0.42, kind: 'mall', w: 6.5 },
  { label: 'Landmark Orchard', from: [-67, 101], bearing: rad(-125), kind: 'mall' },
  { label: 'TANGS', from: [71.5, 122], bearing: rad(73), kind: 'mall' },
];
export const goals = { ...findGoals(plan, OPENINGS), shaw: SHAW };

const { NS22, TE14 } = plan.paidAreas;
// Where a commuter has to choose, and the way they are facing.
const DECISIONS = [
  { at: local(NS22.at, NS22.turn, 0, NS22.d / 2 - 2.6), face: NS22.turn, ahead: 4.5 },
  { at: local(NS22.at, NS22.turn, 0, -NS22.d / 2 + 2.6), face: NS22.turn + Math.PI, ahead: 4.5 },
  { at: local(NS22.at, NS22.turn, 3.6, NS22.d / 2 + 6), face: NS22.turn },
  { at: [58.8, 30], face: 0, extra: ['shaw'] },
  { at: [71, 84], face: rad(29), extra: ['shaw'] },
  { at: [75.5, 106], face: rad(-18), extra: ['shaw'], width: 4.6 },
  { at: [57, 149], face: rad(-61), extra: ['shaw'] },
  { at: [57.5, 17], face: rad(105) },
  { at: [21, 22.8], face: rad(-94) },
  { at: [41, -52], face: Math.PI + NS22.turn },
  { at: [44, -60], face: NS22.turn },
  { at: local(TE14.at, TE14.turn, 0, TE14.d / 2 - 2.6), face: TE14.turn, ahead: 4.5 },
  { at: local(TE14.at, TE14.turn, 0, -TE14.d / 2 + 2.6), face: TE14.turn + Math.PI, ahead: 4.5 },
  { at: local(TE14.at, TE14.turn, 2, TE14.d / 2 + 12), face: TE14.turn },
  { at: [-41, -40], face: rad(-55) },
  { at: [-76, -14], face: rad(-64) },
  { at: [20, -88], face: rad(48) },
];

function zones() {
  const white = tex.panels(tex.WHITE);
  const cream = tex.panels(tex.CREAM);
  return {
    nsl: {
      height: 3.5, strip: 'black', ceilingTile: 2.4,
      floor: surface({ map: tex.floors.stone(), roughness: 0.5, gloss: 0.52 }),
      wall: surface({ map: cream, roughness: 0.38 }),
      ceiling: surface({ map: tex.perforated(), roughness: 0.6, metalness: 0.35 }),
    },
    tel: {
      height: 4.3, strip: 'light', tile: 4, posters: 11,
      floor: surface({ map: tex.floors.beige(), roughness: 0.45, gloss: 0.62 }),
      wall: surface({ map: tex.panels({ base: '#8a1420', seam: '#3c070d', cols: 5, rows: 3, shine: 0.16 }), roughness: 0.22, metalness: 0.25 }),
      ceiling: surface({ map: tex.slats(), roughness: 0.6 }),
    },
    link: {
      height: 3,
      floor: surface({ map: tex.floors.beige(), roughness: 0.5, gloss: 0.5 }),
      wall: surface({ map: white, roughness: 0.25 }),
      ceiling: surface({ color: '#ecebe6', roughness: 0.7 }),
    },
    mall: {
      height: 3.2, shops: true, downlights: true, warm: true,
      floor: surface({ map: tex.floors.cream(), roughness: 0.35, gloss: 0.8 }),
      wall: surface({ map: cream, roughness: 0.3 }),
      ceiling: surface({ color: '#eee6d8', roughness: 0.8 }),
    },
    underpass: {
      height: 2.9,
      floor: surface({ map: tex.floors.stone(), roughness: 0.55, gloss: 0.42 }),
      wall: surface({ map: white, roughness: 0.28 }),
      ceiling: surface({ color: '#e9e9e5', roughness: 0.7 }),
    },
    shaw: {
      height: 3.7, warm: true,
      floor: surface({ map: tex.floors.cream(), roughness: 0.3, gloss: 0.85 }),
      wall: surface({ map: tex.panels({ base: '#7a5638', seam: '#3d2818', cols: 6, rows: 1, shine: 0.12, speck: 6000 }), roughness: 0.4 }),
      ceiling: surface({ map: tex.slats('#b98b5d', '#3c2a1c'), roughness: 0.6 }),
    },
  };
}

export const createOrchard = () => createScene(plan, {
  zones, exitNames: EXIT_NAMES, openings: OPENINGS, decisions: DECISIONS, goals,
  labels: { shaw: 'Shaw House' },
  gateLight: { NS22: '#ee2a45', TE14: '#13b5ad' },
  band: { name: 'Orchard', bg: '#16323d', chip: { text: 'NS22 TE14', color: '#c8202f' } },
  paidFloor: {
    material: surface({ map: tex.floors.dark(), roughness: 0.3, gloss: 0.9 }),
    rings: [NS22, TE14].map(p => oriented(p.at, p.w - 0.1, p.d + 5, p.turn)),
  },
  lights: {
    grids: [
      ['nsl', NS22.at, NSL_TURN, 3.6, 3.3, 0.15, 2.7, 25.2, 99],
      ['tel', TE14.at, TE14.turn, 4.4, 5.2, 0.13, 4.2, 132, 104],
      ['shaw', [9, 182], -0.42, 2.6, 2.6, 0.5, 0.5, 7.8, 5.2],
    ],
    runs: [{ zone: 'link', line: [[-38, -44], [-62, -27], [-100, -9], [-141, 22]] }],
  },
  tactile: [
    [local(NS22.at, NS22.turn, 0, 20.5), [57.3, 27.5], [57.3, 60], [68.5, 81.5], [76.8, 97.5], [61.3, 145.5], [11, 172.5]],
    [local(TE14.at, TE14.turn, 0, 13.5), [-35.5, -47.5], [-81, -9.5], [-139, 21]],
  ],
  crowd: [['1', [44, 24]], ['shaw', [44, 24]], ['1', [38, 26]], ['6', [40, -30]], ['4', [30, 26]], ['3', [46, 24]], ['5', [35, 24]], ['shaw', [68, 82]],
    ['1', [20, 160]], ['9', [-28, -92]], ['11', [-24, -90]], ['8', [-20, -95]], ['12', [-58, -98]], ['13', [-10, -128]], ['7', [0, -98]], ['10', [-36, -60]]],
  standing: [[local(NS22.at, NS22.turn, 6.6, 12.5), 0.4], [local(NS22.at, NS22.turn, -7, 12), 2.6], [[34.5, 30.5], 1.4], [[35.4, 30.9], -1.9],
    [[52, 33.5], 3.4], [[63, 141], -2.2], [[14, 180], 2.6], [[5, 178.5], 1], [local(TE14.at, TE14.turn, -6, 15), 1], [local(TE14.at, TE14.turn, 12, 20), -1.4]],
});
