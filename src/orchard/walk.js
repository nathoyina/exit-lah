// Orchard's rules for the shared walking UI: routing, guidance, map and directions.
/* global $, cam, station, dest, start, route:writable, walk:writable, paused:writable, arrived:writable, dirty:writable,
   wasPaid:writable, action, badge, openBox, modal, beep, steps, choose, setLines, label, dot, needsRestart */
import * as plan from './map.js';
import { goals, EXIT_NAMES } from './scene.js';

const { along, dist, pathLength } = plan;
const WALK = 1.25, AUTO = 3.1;           // metres per second: real pace, and guided pace
const LINES = [['NS22', 'North South', '#d42e12'], ['TE14', 'Thomson', '#9d5b25']];
const PLATFORMS = { NS22: 'From Platform A or B, go up to the North South Line ticket concourse at B2.', TE14: 'From Platform C or D, go up to the Thomson–East Coast Line ticket concourse at B2.' };
const DATASET = 'https://data.gov.sg/datasets/d_b39d3a0871985372d7e1637193335da5/view';

let line = 'NS22', total = 1, planned = null, onRoute = () => {}, onTarget = () => {};
try { line = sessionStorage.getItem('orchard-line') === 'TE14' ? 'TE14' : 'NS22'; } catch { /* storage is optional */ }

const extra = () => dest[4] || {};
export const exitFor = (place, from = line) => (from === 'TE14' && place[4]?.te) || place[1];
const goalKey = () => extra().goal || exitFor(dest);
const goal = () => goals[goalKey()];
const here = () => [cam.x, cam.z];
const fields = {};
const fieldFor = key => (fields[key] ||= plan.routeField(goals[key]));
const minutes = m => Math.max(1, Math.round(m / WALK / 60));
const tens = m => Math.max(10, Math.round(m / 10) * 10);
const compass = (x, z) => ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(Math.atan2(x, z) / (Math.PI / 4) + 8) % 8];

function setRoute(next) { route = next; planned = here(); onRoute(next); }
function reroute() {
  setRoute((plan.isPaid(here()) ? null : fieldFor(goalKey())(here())) || plan.findPath(here(), goal()));
}

function streetLeg() {
  const at = extra().at, from = plan.exits[exitFor(dest)];
  if (!at) return '';
  const d = dist(at, from);
  return d < 40 ? '' : ` It is about ${tens(d)} m ${compass(at[0] - from[0], at[1] - from[1])} of the exit in a straight line.`;
}

function guidance() {
  const code = exitFor(dest), left = pathLength(route);
  if (arrived) return extra().goal ? 'You reached Shaw House.' : `You reached Exit ${code}.`;
  if (route.length < 2) return 'No walking route from here. Restart the walk.';
  if (plan.isPaid(here())) return `Tap out, then follow signs for Exit ${code}, ${EXIT_NAMES[code]}.`;
  const more = `${tens(left)} m to go.`;
  if (extra().goal) {
    return plan.zoneAt(here()) === 'underpass' && cam.z > 88
      ? `Stay underground in the Scotts underpass to Shaw House. ${more}`
      : `Follow Exit ${code}, but do not go up to the street. ${more}`;
  }
  return `Follow signs for Exit ${code}, ${EXIT_NAMES[code]}. ${more}`;
}

function references() {
  const shaw = extra().goal ? ' · <a target="_blank" rel="noopener" href="https://www.isetan.com.sg/store-information/">Isetan’s route to Shaw House</a>' : '';
  return `<p class="small">Sources: <a target="_blank" rel="noopener" href="${station.info}">Orchard exit directory</a>${shaw} · <a target="_blank" rel="noopener" href="${DATASET}">LTA exit positions</a> · Underground map © <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a></p>`;
}

function drawPlan(canvas, big = canvas.width > 500) {
  const g = canvas.getContext('2d'), S = canvas.width / 450;
  const k = big ? 0.98 : 2.6, cx = big ? -12 : cam.x, cz = big ? -12 : cam.z;
  const X = x => 225 + (x - cx) * k, Y = z => (big ? 225 : 250) - (z - cz) * k;
  g.save(); g.scale(S, S);
  g.fillStyle = '#dfe6ed'; g.fillRect(0, 0, 450, 450);
  const trace = rings => { g.beginPath(); for (const r of rings) { r.forEach(([x, z], i) => (i ? g.lineTo(X(x), Y(z)) : g.moveTo(X(x), Y(z)))); g.closePath(); } };
  for (const p of plan.floor) { trace(p); g.fillStyle = '#fff'; g.strokeStyle = '#a9bac9'; g.lineWidth = big ? 1.5 : 3; g.stroke(); g.fill('evenodd'); }
  for (const [key, p] of Object.entries(plan.paidAreas)) { trace([p.ring]); g.fillStyle = key === 'NS22' ? '#fbdcd7' : '#efdfd2'; g.fill(); }
  if (!big) for (const o of plan.obstacles) { trace([o.ring]); g.fillStyle = '#9db0c0'; g.fill(); }
  g.lineJoin = g.lineCap = 'round'; g.beginPath(); route.forEach(([x, z]) => g.lineTo(X(x), Y(z)));
  g.strokeStyle = '#fff'; g.lineWidth = big ? 7 : 17; g.stroke(); g.strokeStyle = '#1463f0'; g.lineWidth = big ? 3.6 : 10; g.stroke();
  const pin = (text, x, y, on) => {
    const s = big ? 19 : 42, w = text.length > 2 ? s * 3.6 : s;
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x - w / 2 - 2, y - s / 2 - 2, w + 4, s + 4, s * 0.3); g.fill();
    g.fillStyle = on ? '#ffce19' : '#122b40'; g.beginPath(); g.roundRect(x - w / 2, y - s / 2, w, s, s * 0.26); g.fill();
    label(g, text, x, y + 1, s * (text.length > 2 ? 0.56 : 0.66), on ? '#122b40' : '#fff');
  };
  for (const [c, [x, z]] of Object.entries(plan.exits)) if (c !== exitFor(dest)) pin(c, X(x), Y(z), false);
  if (extra().goal || big) pin('Shaw House', X(goals.shaw[0]), Y(goals.shaw[1]) - (big ? 12 : 0), !!extra().goal);
  const code = exitFor(dest); pin(code, X(plan.exits[code][0]), Y(plan.exits[code][1]), true);
  if (big) for (const [t, x, z] of [['NS22', 72, -20], ['TE14', -60, -150]]) label(g, t, X(x) + 8, Y(z), 13, t === 'NS22' ? '#d42e12' : '#8a4d1d');
  g.translate(X(cam.x), Y(cam.z)); g.rotate(cam.a);
  const s = big ? 8 : 17; dot(g, '#fff', 0, 0, s * 1.25); dot(g, '#1463f0', 0, 0, s);
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -s * 0.72); g.lineTo(s * 0.55, s * 0.5); g.lineTo(0, s * 0.25); g.lineTo(-s * 0.55, s * 0.5); g.fill();
  g.restore();
  if (!big) { g.save(); g.scale(S, S); label(g, 'N ↑', 30, 30, 24, '#48606f', 'center'); g.restore(); }
}

export function orchardWalk() {
  return {
    note: 'Mapped passages · Approximate interiors',
    exit: () => exitFor(dest),
    connect(hooks) { onRoute = hooks.route; onTarget = hooks.target; },
    allowed: (x, z) => plan.walkable([x, z]),
    line(code) {
      if (code === line) return;
      line = code;
      try { sessionStorage.setItem('orchard-line', code); } catch { /* storage is optional */ }
      start(station, dest);
    },
    start() {
      setLines(LINES, line);
      $('#platform').hidden = true;
      [cam.x, cam.z] = plan.starts[line];
      setRoute(plan.findPath(here(), goal()));
      total = pathLength(route) || 1;
      cam.a = this.bearing();
      onTarget(exitFor(dest));
    },
    plan() {
      if (route.length > 1 && dist(here(), route[0]) < 0.001) return;
      if (planned && dist(planned, here()) < 0.7 && route.length > 1) { route = [here(), ...route.slice(1)]; onRoute(route); } else reroute();
    },
    bearing() {
      const t = along(route, 3);
      return t ? Math.atan2(t[0] - cam.x, t[1] - cam.z) : cam.a;
    },
    step(dt) {
      const off = this.bearing() - cam.a, turn = Math.atan2(Math.sin(off), Math.cos(off));
      cam.a += turn * Math.min(1, dt * 3.2);
      cam.p *= Math.max(0, 1 - dt * 5);
      const go = Math.min(pathLength(route), dt * AUTO * Math.max(0.12, 1 - Math.abs(turn) * 1.1));
      let left = go;
      while (route.length > 1 && left > 0) {
        const d = dist(route[0], route[1]);
        if (d <= left) { left -= d; route = route.slice(1); } else { route = [along(route, left), ...route.slice(1)]; left = 0; }
      }
      [cam.x, cam.z] = route[0];
      onRoute(route);
      return go;
    },
    refresh() {
      const left = pathLength(route), paid = plan.isPaid(here());
      if (wasPaid && !paid) { beep(970); beep(1310, 0.11, 0.04, 0.1); }
      wasPaid = paid;
      if (!arrived && dist(here(), goal()) < 1.2) {
        arrived = true; walk = paused = false; action(); beep(670); beep(895, 0.18, 0.06, 0.12); steps(true);
      }
      const text = guidance();
      if ($('#guide').textContent !== text) $('#guide').textContent = text;
      $('#progress').style.width = (arrived ? 100 : Math.max(2, Math.min(99, 100 - left / total * 100))) + '%';
      drawPlan($('#mini'));
    },
    map: canvas => drawPlan(canvas),
    // Without WebGL there is no 3D view, so the plan itself fills the screen.
    flat(canvas, g) {
      const ratio = Math.min(2, devicePixelRatio || 1), w = canvas.width = Math.round(canvas.clientWidth * ratio), h = canvas.height = Math.round(canvas.clientHeight * ratio);
      const sheet = document.createElement('canvas');
      sheet.width = sheet.height = Math.max(w, h);
      drawPlan(sheet, false);
      g.drawImage(sheet, (w - sheet.width) / 2, (h - sheet.height) / 2);
      $('#note').textContent = '3D needs WebGL · Showing the map';
    },
    overview() {
      openBox('Orchard · Underground', '<canvas id="large" width="900" height="900"></canvas><p class="small">North is up. Passages and exits are at true scale. Tap an exit to walk there.</p>' +
        Object.keys(EXIT_NAMES).map(c => `<button class="opt" data-e="${c}">${station.exits[c]}${badge(c)}</button>`).join('') + references());
      drawPlan($('#large'));
      document.querySelectorAll('[data-e]').forEach(b => { b.onclick = () => this.walkTo(b.dataset.e); });
    },
    walkTo(code, name) {
      const known = !name && station.places.find(p => p[1] === code && !p[4]);
      modal.close();
      start(station, known || [name || `Exit ${code}`, code, `Exit ${code} leads to ${station.exits[code]}.`, '']);
    },
    steps(done) {
      const code = exitFor(dest), length = pathLength(plan.findPath(plan.starts[line], goal()));
      const last = dest[2] + streetLeg();
      openBox(done ? (extra().goal ? 'You reached Shaw House' : `You reached Exit ${code}`) : 'Directions from Orchard',
        `<div class="row">${badge(code)} <strong>${dest[0]}</strong></div>` +
        (done ? `<p>${extra().goal === 'shaw' && /Lido/.test(dest[0]) ? 'Take the lift or escalators to Lido on Levels 5 and 6.' : last}</p>`
          : `<div class="arrivalInfo">Arriving on ${line === 'TE14' ? 'Thomson–East Coast' : 'North South'} Line · ${line}<br>About ${tens(length)} m from the gates, ${minutes(length)} min at walking pace</div>` +
            `<ol><li>${PLATFORMS[line]}</li><li>Tap out and look for <b>Exit ${code}</b>, ${station.exits[code]}.</li><li>${last}</li></ol>` +
            (extra().also ? `<p><b>Another way.</b> ${extra().also}</p>` : '')) +
        `<button class="primary" id="next">${done ? 'Choose another destination' : paused ? 'Resume walk' : 'Start auto-walk'}</button>` +
        `<p class="small">${station.note}</p>${references()}`);
      $('#next').onclick = () => { if (done) choose(station); else { modal.close(); $('#play').click(); } };
    },
    help() {
      openBox('How to use Exit Lah!', '<p>Tap the destination to search any place in Singapore. Exit Lah! shows the exit to use. Bayfront, Bugis, Chinatown and Orchard also have a 3D walk.</p><p>Use <b>Auto-walk</b>, or move with the joystick, WASD or arrow keys. Drag to look around.</p><p><b>How real is Orchard?</b></p><p>Exit positions come from LTA. Passages come from OpenStreetMap and are at true scale and direction, including the underpass to Shaw House. Passage widths, fare gates, columns, shops and finishes are our estimate from photos. The short passage to Exit 2 is inferred. All levels are drawn on one floor.</p><p>The map does not track you. Follow the signs in the station.</p>' + `<p>${station.note}</p>` + references());
    },
  };
}
