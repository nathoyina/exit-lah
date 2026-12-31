// Procedural finishes modelled on photos of Orchard station: perforated metal
// ceilings, polished granite, red enamel panels, and yellow exit markers.
import { canvasTexture } from '../render/surface.js';

let seed = 7;
export const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
export const reseed = n => { seed = n; };

export function granite(base, flecks, joint, tiles = 2) {
  return canvasTexture(1024, 1024, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const step = w / tiles;
    for (let i = 0; i < tiles; i++) for (let j = 0; j < tiles; j++) {
      g.fillStyle = `rgba(${rnd() > 0.5 ? '255,250,240' : '20,18,16'},${rnd() * 0.055})`;
      g.fillRect(i * step, j * step, step, step);
    }
    for (let i = 0; i < 52000; i++) {
      g.fillStyle = flecks[i % flecks.length];
      const r = rnd() * 1.7 + 0.5;
      g.fillRect(rnd() * w, rnd() * h, r, r);
    }
    g.fillStyle = joint;
    for (let i = 0; i < tiles; i++) { g.fillRect(i * step, 0, 2, h); g.fillRect(0, i * step, w, 2); }
  });
}
export const floors = {
  beige: () => granite('#b9ab96', ['#d9cdb955', '#7d705e44', '#efe6d655', '#5b514433'], '#73695b'),
  stone: () => granite('#a9a49b', ['#cfcac044', '#6d696344', '#e4e0d844', '#4b484433'], '#66625c'),
  cream: () => granite('#cdbd9f', ['#e8dcc455', '#9b8b6e33', '#f5ecd966'], '#96886c', 1),
  dark: () => granite('#2d2e31', ['#4e505533', '#0e0e1033', '#7577801f'], '#17181a'),
};

export function panels({ base, seam, cols = 3, rows = 2, shine = 0.1, speck = 0 }) {
  return canvasTexture(1024, 1024, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const x = i * w / cols, y = j * h / rows, a = g.createLinearGradient(x, y, x + w / cols, y + h / rows);
      a.addColorStop(0, `rgba(255,255,255,${shine * (0.4 + rnd() * 0.6)})`);
      a.addColorStop(1, `rgba(0,0,0,${shine * 0.5 * rnd()})`);
      g.fillStyle = a; g.fillRect(x, y, w / cols, h / rows);
    }
    for (let i = 0; i < speck; i++) { g.fillStyle = i % 2 ? '#ffffff14' : '#00000012'; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
    for (let i = 0; i < cols; i++) { g.fillStyle = seam; g.fillRect(i * w / cols, 0, 4, h); g.fillStyle = '#ffffff33'; g.fillRect(i * w / cols + 4, 0, 2, h); }
    for (let j = 0; j < rows; j++) { g.fillStyle = seam; g.fillRect(0, j * h / rows, w, 4); }
  });
}
export const perforated = () => canvasTexture(1024, 1024, (g, w, h) => {
  g.fillStyle = '#b2b2ae'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#676868';
  for (let y = 6; y < h; y += 16) for (let x = (y / 16 | 0) % 2 ? 6 : 14; x < w; x += 16) { g.beginPath(); g.arc(x, y, 3.3, 0, 7); g.fill(); }
  g.fillStyle = '#5d5e5e';
  for (let x = 0; x < w; x += 512) g.fillRect(x, 0, 9, h);
  g.fillStyle = '#737474'; g.fillRect(0, 0, w, 7);
});
export const slats = (light = '#e2dccd', dark = '#6e695f') => canvasTexture(512, 512, (g, w, h) => {
  g.fillStyle = dark; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 64) {
    const a = g.createLinearGradient(x, 0, x + 56, 0);
    a.addColorStop(0, '#fff8ea'); a.addColorStop(0.12, light); a.addColorStop(1, '#c9c2b3');
    g.fillStyle = a; g.fillRect(x, 0, 55, h);
  }
  g.fillStyle = '#00000018'; g.fillRect(0, 0, w, 3);
});
export const brushed = () => canvasTexture(256, 256, (g, w, h) => {
  g.fillStyle = '#c3c7ca'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? '#ffffff22' : '#00000014'; g.fillRect(0, rnd() * h, w, 1); }
});
export const tactile = () => canvasTexture(256, 256, (g, w, h) => {
  g.fillStyle = '#4a4742'; g.fillRect(0, 0, w, h);
  for (let x = 14; x < w; x += 64) {
    g.fillStyle = '#1e1d1b'; g.fillRect(x + 4, 6, 34, h - 10);
    g.fillStyle = '#d7d2c6'; g.fillRect(x, 4, 34, h - 12);
  }
});
export const treads = () => canvasTexture(256, 256, (g, w, h) => {
  g.fillStyle = '#3b3f43'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 8) { g.fillStyle = '#7e858a'; g.fillRect(x, 0, 4, h); }
  g.fillStyle = '#e4bd2b'; g.fillRect(0, 0, w, 12);
  g.fillStyle = '#17191b'; g.fillRect(0, h - 30, w, 30);
});

const SHOPS = [
  ['BUTTER & BUN', '#5b3a24', '#f4d9ae'], ['OPTIK', '#e9eef2', '#28323c'], ['KOPI CORNER', '#7a2d22', '#ffe9c4'],
  ['FOLIO BOOKS', '#22403a', '#efe6cd'], ['PETAL', '#efe0dc', '#7c3547'], ['NORTH & CO', '#1b1c20', '#e8e4da'], ['TEA ATELIER', '#dfe5d5', '#34503a'],
];
export const shopfront = i => canvasTexture(1024, 640, (g, w, h) => {
  const [name, wall, ink] = SHOPS[i % SHOPS.length];
  const a = g.createLinearGradient(0, 0, 0, h);
  a.addColorStop(0, '#fff3da'); a.addColorStop(0.75, '#e6cfa8'); a.addColorStop(1, '#a98f6c');
  g.fillStyle = a; g.fillRect(0, 0, w, h);
  g.fillStyle = wall; g.fillRect(0, 0, w, 120);
  g.fillStyle = ink; g.font = '600 62px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.letterSpacing = '8px'; g.fillText(name, w / 2, 62);
  for (let bay = 0; bay < 4; bay++) for (let s = 0; s < 4; s++) {
    const x = 26 + bay * 250, y = 230 + s * 98;
    g.fillStyle = '#00000022'; g.fillRect(x, y + 12, 222, 14);
    g.fillStyle = '#8d6d49'; g.fillRect(x, y, 222, 12);
    for (let k = 0; k < 9; k++) {
      const t = 24 + rnd() * 44, hue = [18, 32, 205, 350, 150][(bay + i) % 5] + rnd() * 26;
      g.fillStyle = `hsl(${hue} ${30 + rnd() * 34}% ${36 + rnd() * 40}%)`;
      g.fillRect(x + 6 + k * 24, y - t, 18, t);
    }
  }
  for (let k = 0; k < 6; k++) {
    const x = 90 + k * 170, r = g.createRadialGradient(x, 140, 0, x, 140, 130);
    r.addColorStop(0, '#fffdf0cc'); r.addColorStop(1, '#fffdf000');
    g.fillStyle = r; g.fillRect(x - 130, 122, 260, 190);
  }
}, { repeat: false });

export const poster = i => canvasTexture(512, 768, (g, w, h) => {
  const [a, b, c, title, line] = [
    ['#0b5f73', '#f3c969', '#e4572e', 'Weekend, sorted.', 'Late trains on festive eves'],
    ['#f1e3d3', '#c44536', '#283d3b', 'Eat first, talk later', 'New at the food hall'],
    ['#22223b', '#c9ada7', '#f2e9e4', 'Now showing', 'Big screens. Bigger popcorn.'],
    ['#2d6a4f', '#d8f3dc', '#ffb703', 'Greener by the stop', 'Park connectors near you'],
    ['#ffd6a5', '#3a86ff', '#fb5607', 'Mind the gap', 'Let others alight first'],
  ][i % 5];
  g.fillStyle = a; g.fillRect(0, 0, w, h);
  g.fillStyle = b; g.beginPath(); g.arc(w * (0.35 + (i % 3) * 0.16), h * 0.42, 150, 0, 7); g.fill();
  g.fillStyle = c;
  for (let k = 0; k < 7; k++) { g.beginPath(); g.ellipse(40 + k * 74, h * 0.66 - (k % 3) * 36, 34, 118, k * 0.35, 0, 7); g.fill(); }
  g.fillStyle = a; g.fillRect(0, h * 0.74, w, h * 0.26);
  g.fillStyle = ['#ffffff', '#283d3b', '#f2e9e4', '#ffffff', '#1d2a44'][i % 5];
  g.font = '700 46px Arial, sans-serif'; g.fillText(title, 34, h * 0.83, w - 68);
  g.font = '400 27px Arial, sans-serif'; g.fillText(line, 34, h * 0.9, w - 68);
}, { repeat: false });

const YELLOW = '#ffcb05', INK = '#101418';
export function bracket(g, code, x, y, size, { filled = false, color = YELLOW, on = INK } = {}) {
  g.save(); g.translate(x, y);
  const w = size * (code.length > 1 ? 1.2 : 1), r = size * 0.17, t = size * 0.115;
  if (filled) { g.fillStyle = color; g.beginPath(); g.roundRect(-w / 2, -size / 2, w, size, r); g.fill(); } else {
    g.strokeStyle = color; g.lineWidth = t; g.beginPath();
    g.moveTo(-w / 2 + t * 1.9, size / 2 - t / 2); g.lineTo(-w / 2 + t / 2, size / 2 - t / 2);
    g.arcTo(-w / 2 + t / 2, -size / 2 + t / 2, 0, -size / 2 + t / 2, r);
    g.arcTo(w / 2 - t / 2, -size / 2 + t / 2, w / 2 - t / 2, 0, r);
    g.lineTo(w / 2 - t / 2, size / 2 - t / 2); g.lineTo(w / 2 - t * 1.9, size / 2 - t / 2); g.stroke();
  }
  g.fillStyle = filled ? on : color; g.font = `700 ${size * 0.66}px Arial, "Liberation Sans", sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(code, 0, size * 0.05);
  g.restore();
  return w;
}
function arrow(g, x, y, size, turn) {
  g.save(); g.translate(x, y); g.rotate(turn); g.strokeStyle = '#fff'; g.lineWidth = size * 0.13; g.lineJoin = 'miter';
  g.beginPath(); g.moveTo(0, size * 0.46); g.lineTo(0, -size * 0.38); g.moveTo(-size * 0.34, -size * 0.06); g.lineTo(0, -size * 0.42); g.lineTo(size * 0.34, -size * 0.06); g.stroke();
  g.restore();
}
// groups: [{ turn, codes, text }], read left to right. Returns the panel's aspect.
export function directionSign(groups, target) {
  const H = 150, pad = 34, measure = document.createElement('canvas').getContext('2d');
  measure.font = '600 58px Arial, "Liberation Sans", sans-serif';
  const widths = groups.map(q => 96 + q.codes.reduce((s, c) => s + (c.length > 1 ? 112 : 95) + 12, 0) + (q.text ? measure.measureText(q.text).width + 26 : 0) + pad * 2);
  const W = Math.ceil(widths.reduce((s, w) => s + w, 0));
  const map = canvasTexture(W, H, g => {
    g.fillStyle = '#0c0f12'; g.fillRect(0, 0, W, H);
    let x = 0;
    groups.forEach((q, i) => {
      if (i) { g.fillStyle = '#5b6167'; g.fillRect(x - 2, 28, 4, H - 56); }
      const right = q.turn > 0.6 && i === groups.length - 1;
      let at = x + pad;
      if (!right) { arrow(g, at + 34, H / 2, 86, q.turn); at += 96; }
      for (const c of q.codes) { const w = c.length > 1 ? 112 : 95; bracket(g, c, at + w / 2, H / 2, 94, { filled: c === target }); at += w + 12; }
      g.font = measure.font; g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'left';
      if (q.text) { g.fillText(q.text, at + 12, H / 2 + 3); at += g.measureText(q.text).width + 26; }
      if (right) arrow(g, at + 44, H / 2, 86, q.turn);
      x += widths[i];
    });
  }, { repeat: false });
  return { map, aspect: W / H };
}
export const exitBoard = (code, name, on) => canvasTexture(512, 768, (g, w, h) => {
  g.fillStyle = YELLOW; g.fillRect(0, 0, w, h);
  g.fillStyle = INK; g.textAlign = 'center'; g.font = '600 74px Arial, sans-serif'; g.fillText('Exit', w / 2, 118);
  bracket(g, code, w / 2, 330, 300, { color: INK, filled: on, on: YELLOW });
  g.font = '600 50px Arial, sans-serif';
  name.split(' · ').forEach((s, i) => g.fillText(s, w / 2, 590 + i * 62, w - 40));
}, { repeat: false });
export const banner = (text, { bg = '#0c0f12', ink = '#fff', w = 1024, h = 160, chip } = {}) => canvasTexture(w, h, g => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.font = `600 ${h * 0.46}px Arial, "Liberation Sans", sans-serif`; g.textBaseline = 'middle';
  let width = g.measureText(text).width, x = (w - width) / 2;
  if (chip) {
    const cw = g.measureText(chip.text).width + 36; x = (w - width - cw - 24) / 2;
    g.fillStyle = chip.color; g.beginPath(); g.roundRect(x, h * 0.2, cw, h * 0.6, 14); g.fill();
    g.fillStyle = '#fff'; g.fillText(chip.text, x + 18, h * 0.53); x += cw + 24;
  }
  g.fillStyle = ink; g.fillText(text, x, h * 0.53);
}, { repeat: false });
export const readerFace = color => canvasTexture(128, 256, (g, w, h) => {
  g.fillStyle = '#101519'; g.fillRect(0, 0, w, h);
  g.fillStyle = color; g.fillRect(0, 0, w, 26);
  g.shadowColor = '#2bff9a'; g.shadowBlur = 18; g.fillStyle = '#35f59a';
  g.beginPath(); g.moveTo(64, 80); g.lineTo(100, 122); g.lineTo(77, 122); g.lineTo(77, 168); g.lineTo(51, 168); g.lineTo(51, 122); g.lineTo(28, 122); g.fill();
}, { repeat: false });
// Glazed doors looking into a lit mall lobby with escalators going up.
export const lobby = () => canvasTexture(1024, 512, (g, w, h) => {
  const a = g.createLinearGradient(0, 0, 0, h);
  a.addColorStop(0, '#fff4dc'); a.addColorStop(0.7, '#d9c29b'); a.addColorStop(1, '#8c7455');
  g.fillStyle = a; g.fillRect(0, 0, w, h);
  g.fillStyle = '#e9ddc6'; g.fillRect(260, 60, 504, 300);
  g.fillStyle = '#a98a63'; for (let x = 260; x < 764; x += 28) g.fillRect(x, 60, 5, 300);
  for (let k = 0; k < 7; k++) {
    const x = 80 + k * 144, r = g.createRadialGradient(x, 26, 0, x, 26, 70);
    r.addColorStop(0, '#ffffff'); r.addColorStop(1, '#ffffff00'); g.fillStyle = r; g.fillRect(x - 70, 0, 140, 100);
  }
  for (const x of [330, 540]) {
    g.fillStyle = '#5b6064'; g.beginPath(); g.moveTo(x, 430); g.lineTo(x + 150, 430); g.lineTo(x + 122, 130); g.lineTo(x + 28, 130); g.fill();
    for (let k = 0; k < 22; k++) { const t = k / 22; g.fillStyle = k % 2 ? '#8f979c' : '#474c50'; g.fillRect(x + 28 * t + 12, 430 - 300 * t - 12, 126 - 56 * t, 10 - 4 * t); }
    g.strokeStyle = '#1b1d1f'; g.lineWidth = 10; g.beginPath(); g.moveTo(x, 400); g.lineTo(x + 28, 104); g.moveTo(x + 150, 400); g.lineTo(x + 122, 104); g.stroke();
  }
  g.fillStyle = '#3a3d40';
  for (let k = 0; k <= 4; k++) g.fillRect(k * (w - 12) / 4, 0, 12, h);
  g.fillRect(0, 0, w, 12); g.fillRect(0, h - 26, w, 26);
  g.fillStyle = '#d5dade'; for (const x of [232, 268, 744, 780]) g.fillRect(x, 220, 9, 130);
  g.fillStyle = '#ffffff1c'; g.beginPath(); g.moveTo(60, 0); g.lineTo(210, 0); g.lineTo(40, h); g.lineTo(0, h); g.lineTo(0, 200); g.fill();
}, { repeat: false });
export const boothInside = () => canvasTexture(768, 256, (g, w, h) => {
  const a = g.createLinearGradient(0, 0, 0, h);
  a.addColorStop(0, '#e9e4d6'); a.addColorStop(1, '#8f8a7e'); g.fillStyle = a; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) {
    const x = 40 + i * 185;
    g.fillStyle = '#5d6a74'; g.fillRect(x, 40, 130, 84);
    g.fillStyle = ['#1d4e6b', '#2a6b52', '#1d4e6b', '#6b3c1d'][i]; g.fillRect(x + 7, 47, 116, 70);
    for (let k = 0; k < 5; k++) { g.fillStyle = '#ffffff66'; g.fillRect(x + 14, 55 + k * 12, 40 + rnd() * 60, 5); }
    g.fillStyle = '#23292e'; g.fillRect(x + 20, 158, 92, 60); g.fillStyle = '#7fb4c9'; g.fillRect(x + 26, 164, 80, 46);
  }
  g.fillStyle = '#43484c'; g.fillRect(0, 226, w, 30);
}, { repeat: false });

// Side of an elevated station: a solid parapet with sky and trees above it.
export const openSide = () => canvasTexture(1024, 1024, (g, w, h) => {
  const sky = g.createLinearGradient(0, 0, 0, h * 0.7);
  sky.addColorStop(0, '#a9cbe6'); sky.addColorStop(1, '#e8f1f5'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) {
    const x = i * w / 9, top = h * (0.34 + rnd() * 0.2);
    g.fillStyle = ['#c3ccd2', '#b6c1c9', '#ced4d6'][i % 3]; g.fillRect(x + 8, top, w / 9 - 20, h);
    g.fillStyle = '#93a3af'; for (let y = top + 16; y < h * 0.7; y += 22) g.fillRect(x + 16, y, w / 9 - 36, 8);
  }
  for (let i = 0; i < 260; i++) { g.fillStyle = ['#5f8a5a', '#6f9a62', '#4f7a52'][i % 3]; g.beginPath(); g.arc(rnd() * w, h * (0.61 + rnd() * 0.12), 12 + rnd() * 22, 0, 7); g.fill(); }
  g.fillStyle = '#c9c6be'; g.fillRect(0, h * 0.7, w, h * 0.3);
  g.fillStyle = '#aaa79f'; for (let x = 0; x < w; x += 256) g.fillRect(x, h * 0.7, 4, h * 0.3);
  g.fillStyle = '#8b9196'; g.fillRect(0, h * 0.685, w, 18);
  g.fillStyle = '#d8dadb'; for (let x = 0; x < w; x += 512) g.fillRect(x, 0, 26, h * 0.7);
});

// Wall panel looks shared by several halls.
export const WHITE = { base: '#e4e3de', seam: '#8f8f8a', cols: 4, rows: 2, shine: 0.12 };
export const CREAM = { base: '#cfc3ae', seam: '#8c806c', cols: 2, rows: 3, shine: 0.13, speck: 9000 };
