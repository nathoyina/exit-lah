// Turns the measured Orchard plan into a lit 3D interior.
import * as THREE from 'three';
import * as plan from './map.js';
import * as tex from './textures.js';
import { Builder, canvasTexture, dispose, glow, surface, world } from '../render/surface.js';
import { person } from '../render/people.js';
import { createRibbon } from '../render/ribbon.js';

const { dist, local, oriented } = plan;
const HEIGHT = { nsl: 3.5, tel: 4.3, link: 3, mall: 3.2, underpass: 2.9, shaw: 3.7 };
const TOP = 4.6;
const PX = 5;

export const EXIT_NAMES = {
  1: 'Tang Plaza', 2: 'Orchard Road', 3: 'Wisma Atria', 4: 'ION Orchard', 5: 'ION Orchard', 6: 'ION Orchard',
  7: 'Orchard Turn', 8: 'ION Orchard', 9: 'ION Orchard', 10: 'Paterson Road', 11: 'Orchard Boulevard',
  12: 'Paterson Road', 13: 'Orchard Boulevard',
};
// Compass bearing from each exit's position to the opening it leads through.
const rad = d => d * Math.PI / 180;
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
export const goals = {};
for (const o of OPENINGS) {
  const from = o.code ? plan.nearestWalkable(plan.exits[o.code]) : o.from;
  o.hit = plan.castToWall(from, o.bearing);
  if (o.code) goals[o.code] = plan.nearestWalkable(from);
}
goals.shaw = plan.SHAW;

function materials() {
  const metal = { map: tex.brushed(), metalness: 0.9, roughness: 0.33 };
  const white = tex.panels({ base: '#e4e3de', seam: '#8f8f8a', cols: 4, rows: 2, shine: 0.12 });
  const cream = tex.panels({ base: '#cfc3ae', seam: '#8c806c', cols: 2, rows: 3, shine: 0.13, speck: 9000 });
  return {
    floor: {
      nsl: surface({ map: tex.floors.stone(), roughness: 0.5, gloss: 0.52 }),
      tel: surface({ map: tex.floors.beige(), roughness: 0.45, gloss: 0.62 }),
      link: surface({ map: tex.floors.beige(), roughness: 0.5, gloss: 0.5 }),
      mall: surface({ map: tex.floors.cream(), roughness: 0.35, gloss: 0.8 }),
      underpass: surface({ map: tex.floors.stone(), roughness: 0.55, gloss: 0.42 }),
      shaw: surface({ map: tex.floors.cream(), roughness: 0.3, gloss: 0.85 }),
      paid: surface({ map: tex.floors.dark(), roughness: 0.3, gloss: 0.9 }),
    },
    wall: {
      nsl: surface({ map: cream, roughness: 0.38 }),
      tel: surface({ map: tex.panels({ base: '#8a1420', seam: '#3c070d', cols: 5, rows: 3, shine: 0.16 }), roughness: 0.22, metalness: 0.25 }),
      link: surface({ map: white, roughness: 0.25 }),
      mall: surface({ map: cream, roughness: 0.3 }),
      underpass: surface({ map: white, roughness: 0.28 }),
      shaw: surface({ map: tex.panels({ base: '#7a5638', seam: '#3d2818', cols: 6, rows: 1, shine: 0.12, speck: 6000 }), roughness: 0.4 }),
    },
    ceiling: {
      nsl: surface({ map: tex.perforated(), roughness: 0.6, metalness: 0.35 }),
      tel: surface({ map: tex.slats(), roughness: 0.6 }),
      link: surface({ color: '#ecebe6', roughness: 0.7 }),
      mall: surface({ color: '#eee6d8', roughness: 0.8 }),
      underpass: surface({ color: '#e9e9e5', roughness: 0.7 }),
      shaw: surface({ map: tex.slats('#b98b5d', '#3c2a1c'), roughness: 0.6 }),
    },
    metal: surface({ ...metal, baked: false }), steel: surface(metal),
    dark: surface({ color: '#202326', roughness: 0.45, metalness: 0.4 }),
    black: surface({ color: '#0e1012', roughness: 0.3, metalness: 0.2 }),
    trim: surface({ color: '#54575a', roughness: 0.4, metalness: 0.6 }),
    glass: surface({ color: '#a9c4c6', roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.24, depthWrite: false }),
    tactile: surface({ map: tex.tactile(), roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 }),
    treads: surface({ map: tex.treads(), roughness: 0.5, metalness: 0.5, baked: false }),
    rubber: surface({ color: '#121314', roughness: 0.55 }),
    yellow: glow({ color: '#ffcb05', strength: 0.95 }),
    lamp: glow({ color: '#fff7e6', strength: 1.9 }), warm: glow({ color: '#ffe3b0', strength: 1.7 }),
    daylight: glow({ color: '#e9f4ff', strength: 1.5 }),
  };
}

// Fixtures: [centre, bearing, width, length, zone]
function layLights() {
  const list = [];
  const fits = (at, turn, w, l, zone) => oriented(at, w + 0.5, l + 0.5, turn).every(p => plan.zoneAt(p) === zone)
    && !plan.columns.some(c => dist(c, at) < 0.8);
  const grid = (zone, origin, turn, dx, dz, w, l, X, Z) => {
    for (let x = -X; x <= X; x += dx) for (let z = -Z; z <= Z; z += dz) {
      const at = local(origin, turn, x, z);
      if (fits(at, turn, w, l, zone)) list.push([at, turn, w, l, zone]);
    }
  };
  grid('nsl', plan.paidAreas.NS22.at, plan.NSL_TURN, 3.6, 3.3, 0.15, 2.7, 25.2, 99);
  const te = plan.paidAreas.TE14;
  grid('tel', te.at, te.turn, 4.4, 5.2, 0.13, 4.2, 132, 104);
  grid('shaw', [9, 182], -0.42, 2.6, 2.6, 0.5, 0.5, 7.8, 5.2);
  const runs = [...plan.PASSAGES, { zone: 'link', line: [[-38, -44], [-62, -27], [-100, -9], [-141, 22]] }];
  for (const { zone, line } of runs) for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], len = dist(a, b), turn = Math.atan2(b[0] - a[0], b[1] - a[1]);
    const mall = zone === 'mall', step = mall ? 2.5 : 3;
    for (let d = step / 2; d < len; d += step) {
      const c = plan.along([a, b], d);
      for (const x of mall ? [-1.6, 1.6] : [0]) {
        const at = local(c, turn, x, 0), [w, l] = mall ? [0.3, 0.3] : [0.16, 2.5];
        if (fits(at, turn, w, l, zone) && !list.some(q => q[4] === zone && dist(q[0], at) < (mall ? 1.5 : 2))) list.push([at, turn, w, l, zone]);
      }
    }
  }
  return list;
}

// Red channel: contact shadow. Green channel: light pooled under fixtures.
function bakeLight(lights) {
  const pts = plan.floor.flat(2), xs = pts.map(p => p[0]), zs = pts.map(p => p[1]);
  const x0 = Math.min(...xs) - 9, z0 = Math.min(...zs) - 9, w = Math.max(...xs) + 9 - x0, h = Math.max(...zs) + 9 - z0;
  const layer = draw => {
    const c = document.createElement('canvas'); c.width = Math.ceil(w * PX); c.height = Math.ceil(h * PX);
    const g = c.getContext('2d', { willReadFrequently: true });
    g.scale(c.width / w, c.height / h); g.translate(-x0, -z0); draw(g);
    return g.getImageData(0, 0, c.width, c.height);
  };
  const trace = (g, ring) => { g.beginPath(); ring.forEach(p => g.lineTo(p[0], p[1])); g.closePath(); };
  const contact = layer(g => {
    g.fillStyle = '#fff'; g.fillRect(x0, z0, w, h); g.lineCap = g.lineJoin = 'round';
    for (const [width, a] of [[3.6, 0.09], [2.2, 0.11], [1.2, 0.13], [0.5, 0.17]]) {
      g.strokeStyle = `rgba(0,0,0,${a})`; g.lineWidth = width; g.beginPath();
      for (const [p, q] of plan.walls) { g.moveTo(...p); g.lineTo(...q); }
      g.stroke();
    }
    for (const o of plan.obstacles) {
      const tall = Math.min(1, o.h / 1.4);
      for (const [width, a] of [[1.5, 0.1], [0.9, 0.14], [0.4, 0.2]]) { g.strokeStyle = `rgba(0,0,0,${a * tall})`; g.lineWidth = width; trace(g, o.ring); g.stroke(); }
    }
  });
  const pools = layer(g => {
    g.fillStyle = '#404040'; g.fillRect(x0, z0, w, h); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (const [at, turn, , l, zone] of lights) {
      const e = Math.max(0, l / 2), a = local(at, turn, 0, -e), b = local(at, turn, 0, e), k = zone === 'mall' ? 0.7 : 1;
      for (const [width, s] of [[6.5, 0.035], [4.2, 0.05], [2.4, 0.06], [1.2, 0.05]]) {
        g.strokeStyle = `rgba(255,255,255,${s * k})`; g.lineWidth = width;
        g.beginPath(); g.moveTo(...a); g.lineTo(b[0], b[1] + 0.001); g.stroke();
      }
    }
  });
  const out = new Uint8Array(contact.data.length);
  for (let i = 0; i < out.length; i += 4) { out[i] = contact.data[i]; out[i + 1] = pools.data[i]; out[i + 3] = 255; }
  const map = new THREE.DataTexture(out, contact.width, contact.height);
  map.minFilter = map.magFilter = THREE.LinearFilter; map.needsUpdate = true;
  return { map, bounds: [x0, z0, w, h] };
}

function wallUv(a, b, y, Y, tile, along = 0) {
  const l = dist(a, b);
  return [[along / tile, y / tile], [(along + l) / tile, y / tile], [(along + l) / tile, Y / tile], [along / tile, Y / tile]];
}

function buildWalls(b, m, shops) {
  plan.walls.forEach(([a, c], index) => {
    const len = dist(a, c), at = d => [a[0] + (c[0] - a[0]) * d / len, a[1] + (c[1] - a[1]) * d / len];
    const n = [-(c[1] - a[1]) / len, (c[0] - a[0]) / len];      // into the hall
    const off = (p, d) => [p[0] + n[0] * d, p[1] + n[1] * d];
    const zone = plan.zoneAt(off(at(len / 2), 0.3)) || 'mall', wall = m.wall[zone], roof = HEIGHT[zone];
    const holes = OPENINGS.filter(o => o.hit?.wall === index).map(o => {
      const w = Math.min(o.w || 5, len - 0.5), mid = Math.max(w / 2 + 0.2, Math.min(len - w / 2 - 0.2, dist(a, o.hit.at)));
      return { o, from: mid - w / 2, to: mid + w / 2 };
    });
    if (zone === 'mall' && len > 9) {
      for (let d = 1.4; d + 4.6 < len; d += 6.2) {
        const from = d, to = d + 4.6;
        const clash = holes.some(h => from < h.to + 1 && to > h.from - 1);
        const blocked = [at(from), at(to), at(d + 2.3)].some(p => [-0.5, -1.4, -2.7].some(q => plan.onFloor(off(p, q))));
        if (!clash && !blocked) holes.push({ shop: shops.length, from, to }), shops.push(1);
      }
    }
    holes.sort((p, q) => p.from - q.from);

    const face = (from, to, y, Y) => to - from > 0.02 && b.panel(wall, at(from), at(to), y, Y, wallUv(at(from), at(to), y, Y, zone === 'tel' ? 4 : 3.6, from));
    let d = 0;
    for (const h of [...holes, { from: len, to: len }]) {
      face(d, h.from, 0, TOP);
      if (h.from - d > 0.1) {
        b.panel(m.steel, off(at(d), 0.02), off(at(h.from), 0.02), 0, 0.16);
        if (zone === 'nsl') b.panel(m.black, off(at(d), 0.012), off(at(h.from), 0.012), roof - 0.34, roof - 0.2);
        if (zone === 'tel') b.panel(m.warm, off(at(d), 0.014), off(at(h.from), 0.014), roof - 0.16, roof - 0.11);
      }
      if (h.to > h.from) face(h.from, h.to, 2.65, TOP);
      d = h.to;
    }
    for (const h of holes) {
      const [p, q] = [at(h.from), at(h.to)];
      if (h.o) opening(b, m, h.o, p, q, off); else shop(b, m, h.shop, p, q, off);
    }
    // Lit posters on long blank walls.
    if (zone !== 'mall' || len > 60) for (let d = 5; d < len - 4; d += zone === 'tel' ? 11 : 13) {
      if (holes.some(h => d + 1.3 > h.from - 0.8 && d - 1.3 < h.to + 0.8)) continue;
      const i = index * 3 + Math.round(d), [p, q] = [at(d - 0.62), at(d + 0.62)];
      b.panel(m.dark, off(at(d - 0.7), 0.05), off(at(d + 0.7), 0.05), 0.62, 2.58);
      b.panel(m.posters[i % 5], off(p, 0.065), off(q, 0.065), 0.7, 2.5, [[1, 0], [0, 0], [0, 1], [1, 1]]);
    }
  });
}

function frame(b, m, p, q, off) {
  const along = [(q[0] - p[0]) / dist(p, q), (q[1] - p[1]) / dist(p, q)];
  for (const [e, s] of [[p, 1], [q, -1]]) {
    const f = [e[0] + along[0] * 0.14 * s, e[1] + along[1] * 0.14 * s];
    b.box(m.steel, [off(e, 0.06), off(f, 0.06), off(f, -0.2), off(e, -0.2)], 0, 2.65);
  }
  b.panel(m.steel, off(p, 0.06), off(q, 0.06), 2.6, 2.72);
}

const reversed = [[1, 0], [0, 0], [0, 1], [1, 1]];
function shop(b, m, i, p, q, off) {
  const deep = 2.6, [P, Q] = [off(p, -deep), off(q, -deep)], look = m.shops[i % m.shops.length];
  b.panel(look, P, Q, 0, 2.65, reversed);
  b.panel(look, p, P, 0, 2.65, [[0, 0], [0.22, 0], [0.22, 0.8], [0, 0.8]]);
  b.panel(look, Q, q, 0, 2.65, [[0.78, 0], [1, 0], [1, 0.8], [0.78, 0.8]]);
  b.quad(m.shopFloor, [p[0], 0.005, p[1]], [q[0], 0.005, q[1]], [Q[0], 0.005, Q[1]], [P[0], 0.005, P[1]], [[0, 0], [2, 0], [2, 1], [0, 1]]);
  b.quad(m.warm, [p[0], 2.64, p[1]], [q[0], 2.64, q[1]], [Q[0], 2.64, Q[1]], [P[0], 2.64, P[1]]);
  frame(b, m, p, q, off);
  b.panel(m.glass, p, q, 0.05, 2.62);
}

function opening(b, m, o, p, q, off) {
  const deep = o.kind === 'street' ? 7.5 : 4.5, [P, Q] = [off(p, -deep), off(q, -deep)];
  const w = dist(p, q), along = [(q[0] - p[0]) / w, (q[1] - p[1]) / w], at = (x, z) => [p[0] + along[0] * x, p[1] + along[1] * x].map((v, i) => v + (off([0, 0], -z))[i]);
  const side = o.kind === 'street' ? m.wall.link : m.wall.mall, roof = o.kind === 'street' ? 6.5 : 2.9;
  b.panel(side, p, P, 0, roof, [[0, 0], [1.6, 0], [1.6, 1], [0, 1]]);
  b.panel(side, Q, q, 0, roof, [[0, 0], [1.6, 0], [1.6, 1], [0, 1]]);
  b.quad(m.shopFloor, [p[0], 0.004, p[1]], [q[0], 0.004, q[1]], [Q[0], 0.004, Q[1]], [P[0], 0.004, P[1]], [[0, 0], [2, 0], [2, 2], [0, 2]]);
  frame(b, m, p, q, off);
  if (o.kind === 'street') {
    b.panel(m.daylight, P, Q, 0, roof);
    // Two flights of escalator with stairs between, rising towards daylight.
    const n = 20, run = (deep - 1.2) / n, rise = 0.22;
    for (let i = 0; i < n; i++) {
      const z = 1.2 + i * run, y = (i + 1) * rise;
      for (const [x, X, mat] of [[0.3, 1.45, m.treads], [1.7, w - 1.7, m.wall.link], [w - 1.45, w - 0.3, m.treads]]) {
        if (X - x < 0.3) continue;
        const [a, c, d, e] = [at(x, z), at(X, z), at(X, z + run), at(x, z + run)];
        b.panel(mat, a, c, y - rise, y, [[0, 0], [1, 0], [1, 0.16], [0, 0.16]]);
        b.quad(mat, [a[0], y, a[1]], [c[0], y, c[1]], [d[0], y, d[1]], [e[0], y, e[1]], [[0, 1], [1, 1], [1, 0.2], [0, 0.2]]);
      }
    }
    for (const x of [0.22, 1.57, w - 1.57, w - 0.22]) {
      const s = [0.7, 1.4, deep].map(z => at(x, z)), top = (deep - 1.2) / run * rise;
      const t = along.map(v => v * 0.06);
      const rail = (a, b2, y, Y) => b.quad(m.rubber, [a[0] - t[0], y, a[1] - t[1]], [a[0] + t[0], y, a[1] + t[1]], [b2[0] + t[0], Y, b2[1] + t[1]], [b2[0] - t[0], Y, b2[1] - t[1]]);
      rail(s[0], s[1], 0.95, 1.02); rail(s[1], s[2], 1.02, 1 + top);
      b.quad(m.glass, [s[0][0], 0, s[0][1]], [s[2][0], top, s[2][1]], [s[2][0], 1 + top, s[2][1]], [s[0][0], 0.95, s[0][1]]);
    }
  } else {
    b.quad(m.warm, [p[0], 2.88, p[1]], [q[0], 2.88, q[1]], [Q[0], 2.88, Q[1]], [P[0], 2.88, P[1]]);
    b.panel(m.lobby, P, Q, 0, 2.9, reversed);
  }
  const title = o.label || EXIT_NAMES[o.code];
  const band = glow({ map: tex.banner(title, { bg: o.label ? '#1d1712' : '#0c0f12', ink: o.label ? '#ffe9c2' : '#fff', w: 900, h: 110 }) });
  b.panel(band, off(p, 0.09), off(q, 0.09), 2.72, 2.72 + w * 110 / 900, reversed);
  o.side = off(at(-0.75, 0), 0.07); o.along = along; o.normal = off([0, 0], 1);
}

const FLIP = [[0, 0], [1, 0], [1, 1], [0, 1]];
function hangingSign(b, m, at, heading, map, w, h, y) {
  const ring = oriented(at, w, 0.14, heading), [p, q] = [local(at, heading, -w / 2, -0.08), local(at, heading, w / 2, -0.08)];
  b.box(m.dark, ring, y, y + h);
  b.panel(glow({ map }), p, q, y + 0.015, y + h - 0.015, FLIP);
  for (const x of [-w * 0.38, w * 0.38]) b.box(m.dark, oriented(local(at, heading, x, 0), 0.05, 0.05, heading), y + h, TOP);
}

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
const LABEL = { shaw: 'Shaw House' };
const fields = {};
const field = key => (fields[key] ||= plan.routeField(goals[key]));

function signGroups({ at, face, ahead = 0, extra = [] }) {
  const from = plan.nearestWalkable(local(at, face, 0, ahead));
  const seen = [];
  for (const key of [...Object.keys(EXIT_NAMES), ...extra]) {
    const path = from && field(key)(from);
    if (!path) continue;
    const length = plan.pathLength(path), look = plan.along(path, Math.min(length, 9));
    let turn = Math.atan2(look[0] - from[0], look[1] - from[1]) - face;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    if (Math.abs(turn) > 2.1 || length > 190 || length < 2.5) continue;
    seen.push({ key, length, turn: Math.round(turn / (Math.PI / 4)) * Math.PI / 4 });
  }
  const near = seen.sort((a, b) => a.length - b.length).slice(0, 7), groups = new Map();
  for (const s of near) { if (!groups.has(s.turn)) groups.set(s.turn, []); groups.get(s.turn).push(s.key); }
  return [...groups].sort((a, b) => a[0] - b[0]).map(([turn, keys]) => {
    const codes = keys.filter(k => EXIT_NAMES[k]).sort((a, b) => a - b);
    const names = [...new Set([...keys.filter(k => LABEL[k]).map(k => LABEL[k]), ...codes.map(c => EXIT_NAMES[c])])];
    return { turn, codes, text: names.slice(0, codes.length > 3 ? 1 : 2).join(' · ') };
  });
}

function fittings(b, m) {
  for (const g of plan.gates) {
    const ring = (w, d, z = 0) => oriented(local(g.at, g.turn, 0, z), w, d, g.turn), lit = g.line === 'NS22' ? m.gateRed : m.gateTeal;
    b.box(m.black, ring(0.26, 1.62), 0, 0.1);
    b.box(m.metal, ring(0.24, 1.6), 0.1, 0.86);
    b.box(m.black, ring(0.28, 1.68), 0.86, 0.97);
    b.box(lit, ring(0.285, 0.34, 0.55), 0.972, 1.0); b.box(lit, ring(0.285, 0.34, -0.55), 0.972, 1.0);
    for (const s of [-1, 1]) {
      const z = s * 0.815, [p, q] = [local(g.at, g.turn, -0.115 * -s, z), local(g.at, g.turn, 0.115 * -s, z)];
      b.panel(lit, p, q, 0.12, 0.85);
      b.quad(m.glass, ...[[0.12, -0.1, 0.35], [0.42, -0.1, 0.35], [0.42, -0.1, 0.92], [0.12, -0.1, 0.92]].map(([x, zz, y]) => { const c = local(g.at, g.turn, x * s, zz); return [c[0], y, c[1]]; }));
    }
  }
  for (const r of plan.rails) {
    const [p, q] = [local(r.at, r.turn, -r.w / 2, 0), local(r.at, r.turn, r.w / 2, 0)];
    b.panel(m.glass, p, q, 0.08, 1.04);
    b.box(m.metal, oriented(r.at, r.w, 0.07, r.turn), 1.04, 1.1);
    for (let x = -r.w / 2; x <= r.w / 2 + 0.01; x += r.w / Math.max(1, Math.round(r.w / 1.5))) b.box(m.metal, oriented(local(r.at, r.turn, x, 0), 0.05, 0.05, r.turn), 0, 1.06);
  }
  for (const c of plan.counters) {
    const ring = (w, d) => oriented(c.at, w, d, c.turn);
    b.box(m.metal, ring(c.w, c.d), 0, 1.02); b.box(m.black, ring(c.w + 0.14, c.d + 0.14), 1.02, 1.08);
    b.box(m.booth, ring(c.w - 0.5, c.d - 0.5), 1.08, 2.4); b.box(m.glass, ring(c.w - 0.04, c.d - 0.04), 1.08, 2.4);
    b.box(m.dark, ring(c.w + 0.1, c.d + 0.1), 2.4, 2.9);
    for (const s of [0, Math.PI]) {
      const z = c.d / 2 + 0.07, w = Math.min(c.w + 0.06, 3.6);
      b.panel(m.service, local(c.at, c.turn + s, w / 2, z), local(c.at, c.turn + s, -w / 2, z), 2.43, 2.87);
    }
  }
  for (const c of plan.columns) {
    b.cylinder(m.steel, c, 0.42, 0, TOP, 2); b.cylinder(m.black, c, 0.45, 0, 0.18);
    b.cylinder(m.columnBand, c, 0.432, 1.75, 2.15, 2);
  }
  for (const e of plan.escalators) {
    b.box(m.black, oriented(e.at, e.w, e.d, e.turn), 0, 0.03);
    for (const x of [-1.5, 0, 1.5]) b.box(m.treads, oriented(local(e.at, e.turn, x, 0), 1, e.d - 1, e.turn), 0.03, 0.05, { uv: FLIP });
    for (const x of [-2.05, -0.75, 0.75, 2.05]) {
      const [p, q] = [local(e.at, e.turn, x, -e.d / 2), local(e.at, e.turn, x, e.d / 2)];
      b.panel(m.glass, p, q, 0, 0.98); b.box(m.rubber, oriented(local(e.at, e.turn, x, 0), 0.09, e.d, e.turn), 0.98, 1.06);
    }
  }
}

function tactileTrail(b, m) {
  const lines = [
    [local(NS22.at, NS22.turn, 0, 20.5), [57.3, 27.5], [57.3, 60], [68.5, 81.5], [76.8, 97.5], [61.3, 145.5], [11, 172.5]],
    [local(TE14.at, TE14.turn, 0, 13.5), [-35.5, -47.5], [-81, -9.5], [-139, 21]],
  ];
  for (const line of lines) for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]], l = dist(p, q), turn = Math.atan2(q[0] - p[0], q[1] - p[1]);
    const ring = oriented([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], 0.3, l, turn);
    b.quad(m.tactile, ...ring.map(c => [c[0], 0.006, c[1]]), [[0, 0], [1, 0], [1, l / 0.3], [0, l / 0.3]]);
  }
}

export function createOrchard() {
  tex.reseed(7);
  const m = materials(), b = new Builder(), root = new THREE.Group();
  Object.assign(m, {
    posters: [0, 1, 2, 3, 4].map(i => glow({ map: tex.poster(i), strength: 0.95 })),
    shops: [0, 1, 2, 3, 4, 5, 6].map(i => glow({ map: tex.shopfront(i), strength: 0.92 })),
    shopFloor: surface({ map: tex.floors.cream(), roughness: 0.4, baked: false, gloss: 0.5 }),
    gateRed: glow({ map: tex.readerFace('#ee2a45') }), gateTeal: glow({ map: tex.readerFace('#13b5ad') }),
    lobby: glow({ map: tex.lobby(), strength: 0.95 }),
    booth: glow({ map: tex.boothInside(), strength: 0.8 }),
    service: glow({ map: tex.banner('Passenger Service', { bg: '#1c3f63', w: 1024, h: 125 }) }),
    columnBand: glow({ map: tex.banner('Orchard', { bg: '#16323d', w: 1024, h: 150, chip: { text: 'NS22 TE14', color: '#c8202f' } }), strength: 0.9 }),
  });
  const lights = layLights(), bake = bakeLight(lights);

  for (const { zone, polys } of plan.zones) for (const poly of polys) {
    b.polygon(m.floor[zone], poly, 0, 2.4);
    b.polygon(m.ceiling[zone], poly, HEIGHT[zone], zone === 'nsl' ? 2.4 : 1.6, false);
    // Drop the ceiling line where a low passage meets a taller hall.
    for (const ring of poly) for (let i = 1; i < ring.length; i++) {
      const [p, q] = [ring[i - 1], ring[i]], l = dist(p, q);
      if (l < 0.3) continue;
      const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], n = [-(q[1] - p[1]) / l * 0.15, (q[0] - p[0]) / l * 0.15];
      if (plan.onFloor([mid[0] + n[0], mid[1] + n[1]]) && plan.onFloor([mid[0] - n[0], mid[1] - n[1]])) b.panel(m.trim, p, q, HEIGHT[zone], TOP);
    }
  }
  for (const p of Object.values(plan.paidAreas)) {
    const ring = oriented(p.at, p.w - 0.1, p.d + 5, p.turn);
    b.quad(m.floor.paid, ...ring.map(c => [c[0], 0.004, c[1]]), ring.map(c => [c[0] / 2.4, c[1] / 2.4]));
  }
  buildWalls(b, m, []);
  fittings(b, m);
  tactileTrail(b, m);
  root.add(b.build());

  const lampShape = new THREE.PlaneGeometry(1, 1).rotateX(Math.PI / 2);
  const housing = new THREE.BoxGeometry(1, 1, 1);
  for (const zone of new Set(lights.map(l => l[4]))) {
    const set = lights.filter(l => l[4] === zone), warm = zone === 'mall' || zone === 'shaw';
    const lamps = new THREE.InstancedMesh(lampShape, warm ? m.warm : m.lamp, set.length);
    const cases = new THREE.InstancedMesh(housing, m.trim, set.length);
    const o = new THREE.Object3D();
    set.forEach(([at, turn, w, l], i) => {
      o.position.set(at[0], HEIGHT[zone] - 0.035, -at[1]); o.rotation.y = -turn; o.scale.set(w, 1, l); o.updateMatrix(); lamps.setMatrixAt(i, o.matrix);
      o.position.y = HEIGHT[zone]; o.scale.set(w + 0.09, 0.05, l + 0.09); o.updateMatrix(); cases.setMatrixAt(i, o.matrix);
    });
    lamps.frustumCulled = cases.frustumCulled = false;
    root.add(lamps, cases);
  }

  const groupsAt = DECISIONS.map(signGroups);
  let signs = null;
  function setTarget(code) {
    if (signs) { root.remove(signs); dispose(signs); }
    const s = new Builder();
    // Sign frames reuse the shared dark metal, which must survive a rebuild.
    m.dark.userData.shared = true;
    DECISIONS.forEach((d, i) => {
      if (!groupsAt[i].length) return;
      const { map, aspect } = tex.directionSign(groupsAt[i], code);
      const zone = plan.zoneAt(d.at) || 'mall', w = Math.min(d.width || 6.2, aspect * 0.46), h = w / aspect;
      hangingSign(s, m, d.at, d.face, map, w, h, Math.min(2.42, HEIGHT[zone] - h - 0.12));
    });
    for (const o of OPENINGS) if (o.code && o.side) {
      const e = o.side, k = 0.55, p = [e[0] - o.along[0] * k, e[1] - o.along[1] * k], q = [e[0] + o.along[0] * k, e[1] + o.along[1] * k];
      s.panel(glow({ map: tex.exitBoard(o.code, EXIT_NAMES[o.code], o.code === code) }), q, p, 0.75, 2.4);
    }
    signs = s.build();
    root.add(signs);
  }

  const ribbon = createRibbon();
  root.add(ribbon.mesh);

  const crowd = createCrowd(root);
  return {
    root, fog: '#8d8a84', setTarget, setRoute: ribbon.set, groupsAt, decisions: DECISIONS,
    enter() { world.uLight.value = bake.map; world.uBounds.value.set(...bake.bounds); },
    update(now, dt, cam) { ribbon.flow(now); crowd(now, dt, cam); },
  };
}

// Commuters stroll real routes, keeping left; a few stand and check their phones.
function createCrowd(root) {
  tex.reseed(41);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const shadow = new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4,
    map: canvasTexture(64, 64, g => {
      const r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.62)'); r.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    }),
  });
  const disc = new THREE.PlaneGeometry(1.05, 0.8).rotateX(-Math.PI / 2);
  const people = [];
  const add = extra => {
    const p = person(tex.rnd), s = new THREE.Mesh(disc, shadow);
    s.position.y = 0.012; s.userData.noMirror = true;
    p.root.add(s); root.add(p.root); people.push({ ...p, ...extra, phase: tex.rnd() * 6 });
  };
  const lines = [['1', [44, 24]], ['shaw', [44, 24]], ['1', [38, 26]], ['6', [40, -30]], ['4', [30, 26]], ['3', [46, 24]], ['5', [35, 24]], ['shaw', [68, 82]],
    ['1', [20, 160]], ['9', [-28, -92]], ['11', [-24, -90]], ['8', [-20, -95]], ['12', [-58, -98]], ['13', [-10, -128]], ['7', [0, -98]], ['10', [-36, -60]]];
  for (const [i, [key, from]] of lines.entries()) for (const back of [false, true, i % 2 > 0]) {
    const base = field(key)(plan.nearestWalkable(from));
    if (!base) continue;
    const length = plan.pathLength(base), lane = 0.5 + tex.rnd() * 1.5;
    add({ path: back ? [...base].reverse() : base, length, lane, speed: 0.95 + tex.rnd() * 0.55, at: tex.rnd() * length });
  }
  for (const [at, face] of [[local(NS22.at, NS22.turn, 6.6, 12.5), 0.4], [local(NS22.at, NS22.turn, -7, 12), 2.6], [[34.5, 30.5], 1.4], [[35.4, 30.9], -1.9],
    [[52, 33.5], 3.4], [[63, 141], -2.2], [[14, 180], 2.6], [[5, 178.5], 1], [local(TE14.at, TE14.turn, -6, 15), 1], [local(TE14.at, TE14.turn, 12, 20), -1.4]]) {
    const p = plan.nearestWalkable(at);
    if (p) add({ stand: p, face });
  }
  return (now, dt, cam) => {
    for (const p of people) {
      let at = p.stand, face = p.face;
      if (p.path) {
        if (!still) p.at = (p.at + p.speed * dt) % p.length;
        const c = plan.along(p.path, p.at), next = plan.along(p.path, Math.min(p.length, p.at + 1.4)), before = plan.along(p.path, Math.max(0, p.at - 0.6));
        face = Math.atan2(next[0] - before[0], next[1] - before[1]);
        // Drift back to the centreline wherever a lane would clip a wall or gate.
        const want = local(c, face, -p.lane, 0), room = plan.walkable(want) ? p.lane : 0;
        p.shift = (p.shift ?? room) + (room - (p.shift ?? room)) * Math.min(1, dt * 3);
        at = local(c, face, -p.shift, 0);
      }
      const far = Math.hypot(at[0] - cam.x, at[1] - cam.z);
      p.root.visible = far > 0.95 && far < 62;
      if (!p.root.visible) continue;
      p.root.position.set(at[0], 0, -at[1]);
      const turn = -face, was = p.turn ?? turn;
      p.turn = was + Math.atan2(Math.sin(turn - was), Math.cos(turn - was)) * Math.min(1, dt * 6);
      p.root.rotation.y = p.turn;
      if (p.path && !still) p.phase += p.speed * dt * 4.3;
      p.pose(p.phase, p.path ? 1 : 0);
    }
  };
}
