// Shows the original hand-built stations (Chinatown, Bugis, Bayfront, Dhoby Ghaut) through the
// new renderer: same quads, now with reflections and 3D people instead of cut-outs.
/* global faces, props, art, cp, pi, china, symbols, leg, entryIndex */
import * as THREE from 'three';
import { Builder, clearLight, dispose, glow, surface } from './surface.js';
import { person } from './people.js';
import { createRibbon } from './ribbon.js';

const textures = new WeakMap();
function textureOf(levels) {
  if (!textures.has(levels)) {
    const { w, h, d } = levels[0];
    const t = new THREE.DataTexture(new Uint8Array(d.buffer, d.byteOffset, d.byteLength), w, h);
    Object.assign(t, {
      colorSpace: THREE.SRGBColorSpace, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8,
      generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, needsUpdate: true,
    });
    textures.set(levels, t);
  }
  return textures.get(levels);
}

function materialFor(m, isFloor) {
  if (typeof m === 'number') {
    const color = '#' + [m, m >> 8, m >> 16].map(v => (v & 255).toString(16).padStart(2, '0')).join('');
    return color === '#fffef1' || color === '#ffffff' ? glow({ color, strength: 1.5 }) : surface({ color, roughness: 0.6, baked: false });
  }
  const map = textureOf(m);
  if (m === cp.light) return glow({ map, strength: 1.5 });
  if ([art.land, art.poster, cp.skyline, cp.pattern].includes(m)) return glow({ map, strength: 0.92 });
  const metal = m === art.silver || m === cp.brush;
  return surface({ map, baked: false, alphaTest: 0.5, roughness: metal ? 0.35 : 0.6, metalness: metal ? 0.6 : 0, gloss: isFloor ? 0.6 : 0 });
}

export function createClassic() {
  const root = new THREE.Group(), ribbon = createRibbon();
  root.add(ribbon.mesh);
  let source = null, last = null, mesh = null, crowd = [], routed = null;

  function rebuild() {
    if (mesh) { root.remove(mesh); dispose(mesh); }
    crowd.forEach(p => root.remove(p.root));
    const b = new Builder(), cache = new Map();
    for (const { p, m, rep, rows } of faces) {
      const isFloor = p.every(q => q[1] === 0) && Math.abs(p[0][0] - p[1][0]) > 20, key = isFloor ? 'floor' : m;
      if (!cache.has(key)) cache.set(key, materialFor(m, isFloor));
      b.quad(cache.get(key), ...p, [[0, 0], [rep, 0], [rep, rows], [0, rows]]);
    }
    mesh = b.build();
    root.add(mesh);
    let seed = 91;
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    crowd = props.map(([x, z]) => {
      const p = person(random);
      p.root.position.set(x, 0, -z); p.root.rotation.y = random() * pi * 2;
      p.pose(random() * 6, 0.12);
      root.add(p.root);
      return p;
    });
    source = faces; last = faces[faces.length - 1];
  }

  return {
    root, enter: clearLight,
    setRoute(path) { routed = path; },
    update(now, dt, cam) {
      if (faces !== source || faces[faces.length - 1] !== last) rebuild();
      if (routed) { ribbon.set(routed, china() ? symbols[leg][1] : undefined); routed = null; }
      ribbon.flow(now);
      for (const p of crowd) p.root.visible = Math.hypot(p.root.position.x - cam.x, p.root.position.z + cam.z) > 0.8;
    },
  };
}
