// Physically based materials that also read a baked light map laid over the floor
// plan, plus a planar reflection for polished floors. No dynamic lights are
// needed, which keeps a whole interchange affordable on a phone.
import * as THREE from 'three';

export const world = {
  uLight: { value: null },
  uBounds: { value: new THREE.Vector4(0, 0, 1, 1) },
  uMirror: { value: null },
  uScreen: { value: new THREE.Vector2(1, 1) },
  uMirrorOn: { value: 0 },
};

export const white = new THREE.DataTexture(new Uint8Array([255, 190, 255, 255]), 1, 1);
white.needsUpdate = true;
export function clearLight() {
  world.uLight.value = white;
  world.uBounds.value.set(-1e4, -1e4, 2e4, 2e4);
}
clearLight();

// gloss: 0 matte … 1 mirror. ceiling: height used to darken wall/ceiling joints.
export function surface({ gloss = 0, baked = true, ...options }) {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0, side: THREE.DoubleSide, ...options });
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, world, { uGloss: { value: gloss } });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPlace; varying vec3 vFacing;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 place = vec4(transformed, 1.); vec3 facing = objectNormal;
        #ifdef USE_INSTANCING
          place = instanceMatrix * place; facing = mat3(instanceMatrix) * facing;
        #endif
        vPlace = (modelMatrix * place).xyz; vFacing = normalize(mat3(modelMatrix) * facing);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vPlace; varying vec3 vFacing;
        uniform sampler2D uLight, uMirror; uniform vec4 uBounds; uniform vec2 uScreen;
        uniform float uGloss, uMirrorOn;`)
      .replace('#include <opaque_fragment>', `
        // The mirror camera looks up from below, so the floor must not block it.
        if (uMirrorOn < .5 && vPlace.y < .06 && abs(vFacing.y) > .5) discard;
        vec3 face = gl_FrontFacing ? vFacing : -vFacing;
        vec2 plan = vec2(vPlace.x, -vPlace.z) + vec2(face.x, -face.z) * .6;
        vec4 bake = texture2D(uLight, (plan - uBounds.xy) / uBounds.zw);
        float upright = 1. - abs(face.y);
        float joint = mix(1., mix(.58, 1., smoothstep(-.05, .8, vPlace.y)), upright);
        float shade = ${baked ? 'bake.r * joint * (.38 + .98 * bake.g)' : '1.'};
        outgoingLight = (outgoingLight - totalEmissiveRadiance) * shade + totalEmissiveRadiance;
        if (uGloss > 0. && uMirrorOn > 0. && face.y > .5) {
          vec2 at = gl_FragCoord.xy / uScreen; at.y = 1. - at.y;
          float grain = dot(diffuseColor.rgb, vec3(.33)) - .4;
          at += grain * vec2(.004, .010);
          vec3 eye = normalize(cameraPosition - vPlace);
          float away = length(cameraPosition - vPlace);
          float fresnel = mix(.16, 1., pow(1. - clamp(eye.y, 0., 1.), 4.));
          float blur = 1.3 + 1.6 * (1. - uGloss) + clamp(away * .04, 0., 1.);
          vec3 mirrored = textureLod(uMirror, at, blur).rgb;
          float amount = clamp(fresnel * uGloss, 0., .8);
          outgoingLight = mix(outgoingLight, mirrored, amount);
        }
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => `surface-${baked}`;
  return material;
}

export function glow(options) {
  const { color = '#fff', map = null, strength = 1, ...rest } = options;
  const c = new THREE.Color(color).multiplyScalar(strength);
  return new THREE.MeshBasicMaterial({ color: c, map, side: THREE.DoubleSide, ...rest });
}

export function canvasTexture(w, h, draw, { repeat = true, data = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(canvas);
  if (!data) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

// Collects quads and polygons per material. Input uses the app's convention
// (+x east, +z north); Three.js is right-handed, so north becomes -z.
export class Builder {
  constructor() { this.parts = new Map(); }
  part(material) {
    if (!this.parts.has(material)) this.parts.set(material, { pos: [], nor: [], uv: [] });
    return this.parts.get(material);
  }
  tri(material, a, b, c, uv) {
    const p = this.part(material);
    const u = [b[0] - a[0], b[1] - a[1], a[2] - b[2]], v = [c[0] - a[0], c[1] - a[1], a[2] - c[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n) || 1;
    [a, b, c].forEach((q, i) => {
      p.pos.push(q[0], q[1], -q[2]);
      p.nor.push(n[0] / l, n[1] / l, n[2] / l);
      p.uv.push(uv[i][0], uv[i][1]);
    });
  }
  quad(material, a, b, c, d, uv = [[0, 0], [1, 0], [1, 1], [0, 1]]) {
    this.tri(material, a, b, c, [uv[0], uv[1], uv[2]]);
    this.tri(material, a, c, d, [uv[0], uv[2], uv[3]]);
  }
  // Upright panel from plan point a to b.
  panel(material, a, b, y, Y, uv) {
    this.quad(material, [a[0], y, a[1]], [b[0], y, b[1]], [b[0], Y, b[1]], [a[0], Y, a[1]], uv);
  }
  flat(material, ring, y, tile = 1) {
    const [a, b, c, d] = ring;
    this.quad(material, ...[a, b, c, d].map(p => [p[0], y, p[1]]), [a, b, c, d].map(p => [p[0] / tile, p[1] / tile]));
  }
  polygon(material, rings, y, tile = 1, up = true) {
    const open = rings.map(r => r.slice(0, -1).map(p => new THREE.Vector2(p[0], p[1])));
    const all = open.flat();
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(open[0], open.slice(1))) {
      let t = [all[i], all[j], all[k]];
      const turn = (t[1].x - t[0].x) * (t[2].y - t[0].y) - (t[1].y - t[0].y) * (t[2].x - t[0].x);
      if ((turn > 0) !== up) t = [t[0], t[2], t[1]];
      this.tri(material, ...t.map(p => [p.x, y, p.y]), t.map(p => [p.x / tile, p.y / tile]));
    }
  }
  box(material, ring, y, Y, { top = material, uv } = {}) {
    for (let i = 0; i < 4; i++) this.panel(material, ring[i], ring[(i + 1) % 4], y, Y, uv);
    this.quad(top, ...ring.map(p => [p[0], Y, p[1]]));
    if (y > 0.3) this.quad(material, ...ring.map(p => [p[0], y, p[1]]));
  }
  cylinder(material, [x, z], r, y, Y, turns = 1, sides = 28) {
    const p = this.part(material);
    for (let i = 0; i < sides; i++) {
      const [s, t] = [i, i + 1].map(k => k / sides * Math.PI * 2);
      const corner = [[s, y, 0], [t, y, 0], [t, Y, 1], [s, y, 0], [t, Y, 1], [s, Y, 1]];
      for (const [q, h, v] of corner) {
        p.pos.push(x + Math.cos(q) * r, h, -z + Math.sin(q) * r);
        p.nor.push(Math.cos(q), 0, Math.sin(q));
        p.uv.push(1 - q / Math.PI / 2 * turns, v);
      }
    }
  }
  build() {
    const group = new THREE.Group();
    for (const [material, { pos, nor, uv }] of this.parts) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      group.add(new THREE.Mesh(g, material));
    }
    return group;
  }
}

export function dispose(root) {
  root.traverse(o => {
    if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
    for (const m of [o.material].flat()) if (m && !m.userData.shared) {
      m.map?.dispose(); m.dispose();
    }
  });
}
