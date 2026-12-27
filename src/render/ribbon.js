// The guide line on the floor: soft-edged, flowing chevrons that fade with distance.
import * as THREE from 'three';
import { canvasTexture } from './surface.js';

const REACH = 58, HALF = 0.31;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

const looks = new Map();
function look(color) {
  if (!looks.has(color)) looks.set(color, canvasTexture(128, 256, (g, w, h) => {
    const a = g.createLinearGradient(0, 0, w, 0);
    for (const [at, alpha] of [[0, '00'], [0.16, 'dd'], [0.5, 'c4'], [0.84, 'dd'], [1, '00']]) a.addColorStop(at, color + alpha);
    g.fillStyle = a; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffffffee'; g.lineWidth = 15; g.lineCap = g.lineJoin = 'round';
    g.beginPath(); g.moveTo(38, 146); g.lineTo(64, 112); g.lineTo(90, 146); g.stroke();
  }));
  return looks.get(color);
}

function resample(path, step) {
  const out = [path[0]];
  let need = step, total = 0;
  for (let i = 1; i < path.length && total < REACH; i++) {
    const [a, b] = [path[i - 1], path[i]], l = dist(a, b);
    let at = need;
    for (; at <= l && total < REACH; at += step, total += step) out.push([a[0] + (b[0] - a[0]) * at / l, a[1] + (b[1] - a[1]) * at / l]);
    need = at - l;
  }
  return out;
}

export function createRibbon() {
  const material = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, vertexColors: true, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
  mesh.userData.noMirror = true; mesh.frustumCulled = false; mesh.renderOrder = 2;
  return {
    mesh,
    set(path, color = '#1f6bf5') {
      material.map = look(color); material.needsUpdate = true;
      const raw = path.length > 1 ? resample(path, 0.35) : [];
      const line = raw.map((p, i) => {
        if (i < 2 || i > raw.length - 3) return p;
        const near = raw.slice(Math.max(0, i - 3), i + 4);
        return [0, 1].map(k => near.reduce((s, q) => s + q[k], 0) / near.length);
      });
      const pos = [], uv = [], rgba = [];
      let run = 0, last;
      line.forEach((p, i) => {
        const a = line[Math.max(0, i - 1)], c = line[Math.min(line.length - 1, i + 1)], l = dist(a, c) || 1;
        const n = [-(c[1] - a[1]) / l * HALF, (c[0] - a[0]) / l * HALF];
        if (i) run += dist(line[i - 1], p);
        const row = { side: [[p[0] + n[0], p[1] + n[1]], [p[0] - n[0], p[1] - n[1]]], v: run / 0.95, fade: Math.min(1, run / 0.8) * Math.max(0, 1 - run / REACH) };
        if (last) for (const [r, k] of [[last, 0], [last, 1], [row, 1], [last, 0], [row, 1], [row, 0]]) {
          pos.push(r.side[k][0], 0.016, -r.side[k][1]); uv.push(k, r.v); rgba.push(1, 1, 1, r.fade);
        }
        last = row;
      });
      mesh.geometry.dispose();
      const g = mesh.geometry = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(rgba, 4));
    },
    flow(now) { if (material.map) material.map.offset.y = -(now / 1000 * 0.7) % 1; },
  };
}
