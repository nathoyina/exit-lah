// Three.js view that replaces the original canvas renderer when WebGL 2 works.
// Projection matches the classic engine exactly: pitch and the raised horizon
// on phones are a vertical shear, so verticals always stay vertical.
import * as THREE from 'three';
import { white, world } from './surface.js';

export function createView(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1a1d21');
  scene.environment = studio(renderer);
  scene.environmentIntensity = 1.05;
  scene.add(new THREE.HemisphereLight('#fffaf0', '#c4b9ac', 1.75));

  const camera = new THREE.PerspectiveCamera();
  camera.matrixAutoUpdate = false;
  const mirrorCamera = camera.clone();
  const mirror = new THREE.WebGLRenderTarget(4, 4, {
    type: THREE.HalfFloatType, generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
  });
  world.uMirror.value = mirror.texture;

  let W = 0, H = 0, quality = matchMedia('(pointer:coarse)').matches ? 1.5 : 1.75;
  let slow = 0, content = null;

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight, ratio = Math.min(devicePixelRatio || 1, quality);
    if (w === W && h === H && renderer.getPixelRatio() === ratio) return;
    W = w; H = h;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    const px = renderer.getDrawingBufferSize(new THREE.Vector2());
    world.uScreen.value.copy(px);
    mirror.setSize(Math.max(2, px.x >> 1), Math.max(2, px.y >> 1));
  }

  function aim(cam3, cam, y, flip) {
    const near = 0.08, far = 420;
    const f = Math.min(W * 0.96, Math.max(W * 0.61, H * 0.91));
    const horizon = (W / H < 0.87 ? 0.385 : 0.495) + cam.p;
    const shear = (1 - 2 * horizon) * (flip ? -1 : 1);
    cam3.projectionMatrix.set(
      2 * f / W, 0, 0, 0,
      0, 2 * f / H, -shear, 0,
      0, 0, -(far + near) / (far - near), -2 * far * near / (far - near),
      0, 0, -1, 0);
    cam3.projectionMatrixInverse.copy(cam3.projectionMatrix).invert();
    cam3.matrix.makeRotationY(-cam.a).setPosition(cam.x, y, -cam.z);
    cam3.updateMatrixWorld(true);
  }

  const uprightOnly = [];
  return {
    scene, renderer,
    show(next) {
      if (content) scene.remove(content.root);
      content = next;
      scene.add(next.root);
      uprightOnly.length = 0;
      next.root.traverse(o => { if (o.userData.noMirror) uprightOnly.push(o); });
      scene.fog = next.fog ? new THREE.Fog(next.fog, 45, 210) : null;
    },
    get content() { return content; },
    frame(cam, now, dt) {
      resize();
      if (dt > 0.045) slow++; else slow = Math.max(0, slow - 0.5);
      // Trade resolution for smoothness on slower phones.
      if (slow > 40 && quality > 0.75) { quality -= 0.25; slow = 0; }
      content?.update?.(now, dt, cam);

      aim(mirrorCamera, cam, -cam.y, true);
      world.uMirrorOn.value = 0;
      world.uMirror.value = white;       // a target cannot be read while it is being drawn
      for (const o of uprightOnly) o.visible = false;
      renderer.setRenderTarget(mirror);
      renderer.render(scene, mirrorCamera);
      renderer.setRenderTarget(null);
      for (const o of uprightOnly) o.visible = true;
      world.uMirrorOn.value = 1;
      world.uMirror.value = mirror.texture;

      aim(camera, cam, cam.y, false);
      renderer.render(scene, camera);
    },
  };
}

// A long room of fluorescent strips, so metal and glass reflect station light.
function studio(renderer) {
  const room = new THREE.Scene();
  const add = (w, h, d, x, y, z, color, strength = 1) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    room.add(m);
  };
  add(24, 0.1, 24, 0, -1.6, 0, '#77736c', 0.75);
  add(24, 0.1, 24, 0, 2.4, 0, '#8f908f', 0.6);
  for (const s of [-1, 1]) {
    add(0.1, 4, 24, s * 12, 0.4, 0, '#c8c4bb', 0.62);
    add(24, 4, 0.1, 0, 0.4, s * 12, '#b5b2ab', 0.55);
  }
  for (let x = -9; x <= 9; x += 3) add(0.32, 0.05, 21, x, 2.3, 0, '#fff8ea', 7);
  for (let i = -2; i <= 2; i++) add(1.1, 2.4, 0.1, i * 4.4, 0.2, -11.8, '#25282c', 0.6);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const out = pmrem.fromScene(room, 0.02).texture;
  pmrem.dispose();
  return out;
}
