// Procedural commuters: smooth, jointed figures with a walk cycle.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { surface } from './surface.js';

const SKIN = ['#e8b890', '#d79f75', '#b97a50', '#8d5a3b', '#f0c8a4'];
const HAIR = ['#17120f', '#221a17', '#2d211b', '#0f0d0d', '#4b4643'];
const TOPS = ['#e9e6df', '#27364d', '#7d8f9b', '#b0473f', '#3c5a4a', '#d8b46a', '#1e1f23', '#a9c0d2', '#c98f8a', '#5a4b6b'];
const LEGS = ['#23262d', '#39465c', '#5b5a55', '#17181b', '#8a7d68', '#2f3d55'];
const BAGS = ['#22262c', '#5a3d2b', '#2e4a5f', '#8c2f2f', '#c9b28c'];

const material = surface({ vertexColors: true, roughness: 0.82, side: THREE.FrontSide });
material.userData.shared = true;

function tint(geometry, color) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
}
const ball = (rx, ry, rz, x, y, z, color, d = 14) =>
  tint(new THREE.SphereGeometry(1, d, d - 3).scale(rx, ry, rz).translate(x, y, z), color);
const lathe = (points, depth, color) =>
  tint(new THREE.LatheGeometry(new THREE.CatmullRomCurve3(points.map(([r, y]) => new THREE.Vector3(r, y, 0)))
    .getPoints(18).map(p => new THREE.Vector2(Math.max(p.x, 0.001), p.y)), 20).scale(1, 1, depth), color);
const rounded = (w, h, d, x, y, z, color) => tint(new RoundedBoxGeometry(w, h, d, 3, 0.055).translate(x, y, z), color);
function limb(r1, r2, length, color, x = 0, z = 0) {
  return tint(new THREE.CylinderGeometry(r1, r2, length, 12, 3).translate(x, -length / 2, z), color);
}

function mesh(...parts) {
  return new THREE.Mesh(mergeGeometries(parts), material);
}

export function person(random) {
  const pick = list => list[Math.floor(random() * list.length)];
  const skin = pick(SKIN), hair = pick(HAIR), top = pick(TOPS), pants = pick(LEGS);
  const woman = random() < 0.5, shorts = random() < 0.28, dress = woman && random() < 0.3, wide = woman ? 0.93 : 1.04;
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);

  const hip = 0.86, parts = [
    lathe([[0.002, hip - 0.08], [0.118, hip - 0.06], [0.148 * wide, hip], [0.14 * wide, hip + 0.1]], 0.72, dress ? top : pants),
    lathe([[0.146 * wide, hip + 0.03], [woman ? 0.122 : 0.142, hip + 0.2], [0.166 * wide, hip + 0.4],
      [0.186 * wide, hip + 0.48], [0.15, hip + 0.545], [0.08, hip + 0.585], [0.055, hip + 0.6]], 0.64, top),
    tint(new THREE.CylinderGeometry(0.047, 0.055, 0.11, 12).translate(0, 1.475, 0.004), skin),
    ball(0.077, 0.108, 0.093, 0, 1.6, -0.006, skin, 18),
    ball(0.017, 0.02, 0.018, 0, 1.592, -0.098, skin, 8),
    ball(0.085, 0.094, 0.1, 0, 1.637, 0.017, hair, 18),
    ball(0.012, 0.026, 0.018, -0.08, 1.6, 0, skin, 8), ball(0.012, 0.026, 0.018, 0.08, 1.6, 0, skin, 8),
  ];
  if (woman && random() < 0.7) parts.push(ball(0.08, 0.15, 0.055, 0, 1.52, 0.062, hair));
  if (dress) parts.push(lathe([[0.146, hip + 0.08], [0.18, hip - 0.12], [0.215, hip - 0.36]], 0.78, top));
  const bag = random();
  if (bag < 0.38) {
    const c = pick(BAGS);
    parts.push(rounded(0.27, 0.4, 0.15, 0, 1.19, 0.18, c), rounded(0.21, 0.17, 0.06, 0, 1.1, 0.275, c));
    for (const s of [-1, 1]) parts.push(tint(new THREE.TorusGeometry(0.12, 0.014, 6, 16, Math.PI).rotateY(Math.PI / 2).rotateX(-0.1).translate(s * 0.098, 1.26, 0), c));
  } else if (bag < 0.6) {
    const c = pick(BAGS);
    parts.push(tint(new THREE.BoxGeometry(0.08, 0.24, 0.3).translate(0.235, 0.86, 0.02), c),
      tint(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 6).translate(0.205, 1.2, 0.02), c));
  }
  body.add(mesh(...parts));

  const legs = [-1, 1].map(s => {
    const thigh = new THREE.Group(), shin = new THREE.Group();
    thigh.position.set(s * 0.078, hip - 0.02, 0);
    const cover = dress ? skin : pants;
    thigh.add(mesh(limb(0.084, 0.06, 0.42, cover), ball(0.06, 0.06, 0.062, 0, -0.42, 0, shorts ? skin : cover)));
    shin.position.y = -0.42;
    shin.add(mesh(limb(0.057, 0.04, 0.38, shorts ? skin : cover),
      ball(0.046, 0.042, 0.115, 0, -0.383, -0.045, random() < 0.5 ? '#e8e6e1' : '#1d1d20')));
    thigh.add(shin);
    body.add(thigh);
    return { thigh, shin };
  });
  const arms = [-1, 1].map(s => {
    const arm = new THREE.Group(), fore = new THREE.Group();
    arm.position.set(s * 0.182 * wide, 1.345, 0);
    arm.rotation.z = s * 0.075;
    const sleeve = random() < 0.65 ? skin : top;
    arm.add(mesh(ball(0.047, 0.05, 0.048, 0, -0.004, 0, top), limb(0.047, 0.042, 0.16, top), limb(0.039, 0.034, 0.28, sleeve)));
    fore.position.y = -0.27;
    fore.add(mesh(limb(0.034, 0.026, 0.24, sleeve), ball(0.03, 0.046, 0.026, 0, -0.265, 0, skin, 10)));
    arm.add(fore);
    body.add(arm);
    return { arm, fore };
  });
  const onPhone = random() < 0.35;
  root.scale.setScalar((woman ? 0.95 : 1.01) + random() * 0.08);

  return {
    root,
    pose(phase, stride) {
      legs.forEach(({ thigh, shin }, i) => {
        const p = phase + i * Math.PI;
        thigh.rotation.x = Math.sin(p) * 0.46 * stride;
        shin.rotation.x = -Math.max(0, Math.cos(p)) * 0.85 * stride - 0.03;
      });
      arms.forEach(({ arm, fore }, i) => {
        const p = phase + (1 - i) * Math.PI;
        if (onPhone && i) { arm.rotation.x = 0.5; fore.rotation.x = 1.35; return; }
        arm.rotation.x = Math.sin(p) * 0.4 * stride;
        fore.rotation.x = 0.16 + 0.22 * stride;
      });
      body.position.y = Math.abs(Math.cos(phase)) * 0.028 * stride - 0.012 * stride;
    },
  };
}
