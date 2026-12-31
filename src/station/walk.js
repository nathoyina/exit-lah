// The walking UI for stations drawn from real geometry: routing, guidance, map and
// directions. Each station passes in its plan, wording and map view.
/* global $, cam, station, stations, dest, start, route:writable, walk:writable, paused:writable, arrived:writable, dirty:writable,
   wasPaid:writable, action, badge, openBox, modal, beep, steps, choose, setLines, label, dot, needsRestart, voice, codes */
import { spokenCue } from '../voice.js';
import { along, dist, pathLength } from './plan.js';

const WALK = 1.25, AUTO = 3.1;           // metres per second: real pace, and guided pace
const DATASET = 'https://data.gov.sg/datasets/d_b39d3a0871985372d7e1637193335da5/view';
const minutes = m => Math.max(1, Math.round(m / WALK / 60));
const tens = m => Math.max(10, Math.round(m / 10) * 10);
const compass = (x, z) => ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(Math.atan2(x, z) / (Math.PI / 4) + 8) % 8];

// spec: plan, goals, exitNames, store (session key), lines ([code, label, colour]),
// lineNames, platforms (first step per line), startsAt, overview (map view), landmarks
// (walks that end past an exit), transfer (wording when the route changes halls inside
// the gates; also told the arrival line), level (title of the map), startFor (which start a walk uses, if not the line's own), firstStep, trains
// (platform choice per line), startNames, picture, drawPicture and tag (picture signs),
// sources and accuracy (what is measured and what is estimated).
export function createWalk(spec) {
  const { plan, goals, exitNames, store, lines, lineNames, platforms, startsAt = 'gates', overview, landmarks = {}, transfer, startFor, firstStep, trains = {}, startNames = {}, level = 'Underground', picture, drawPicture, tag, sources = '', accuracy } = spec;

  let line = lines[0][0], train = '', total = 1, planned = null, onRoute = () => {}, onTarget = () => {};
  try { const saved = sessionStorage.getItem(store); if (lines.some(l => l[0] === saved)) line = saved; train = sessionStorage.getItem(`${store}-train`) || ''; } catch { /* storage is optional */ }

  const extra = () => dest[4] || {};
  const exitFor = place => place[4]?.from?.[line] || place[1];
  const landmark = () => landmarks[extra().goal];
  const goalKey = () => extra().goal || exitFor(dest);
  const goal = () => goals[goalKey()];
  const startKey = () => startFor?.(line, exitFor(dest), train) || line;
  const signsFor = code => (picture?.(code) ? `the ${picture(code)} signs to` : 'signs for');
  const here = () => [cam.x, cam.z];
  const fields = {};
  const fieldFor = key => (fields[key] ||= plan.routeField(goals[key]));

  function setRoute(next) { route = next; planned = here(); onRoute(next); }
  function reroute() {
    setRoute((plan.isPaid(here()) ? null : fieldFor(goalKey())(here())) || plan.findPath(here(), goal()));
  }

  function advance(metres) {
    let left = metres;
    while (route.length > 1 && left > 0) {
      const d = dist(route[0], route[1]);
      if (d <= left) { left -= d; route = route.slice(1); } else { route = [along(route, left), ...route.slice(1)]; left = 0; }
    }
    [cam.x, cam.z] = route[0];
  }

  function streetLeg() {
    const at = extra().at, from = plan.exits[exitFor(dest)];
    if (!at) return '';
    const d = dist(at, from);
    return d < 40 ? '' : ` It is about ${tens(d)} m ${compass(at[0] - from[0], at[1] - from[1])} of the exit in a straight line.`;
  }

  function guidance() {
    const code = exitFor(dest), left = pathLength(route);
    if (arrived) return `You reached ${landmark()?.name || `Exit ${code}`}.`;
    if (route.length < 2) return 'No walking route from here. Restart the walk.';
    if (plan.isPaid(here())) return `${transfer?.(route, line) ? transfer(route, line).cue : `Tap out, then follow ${signsFor(code)}`} Exit ${code}, ${exitNames[code]}.`;
    const more = `${tens(left)} m to go.`;
    if (landmark()) return `${landmark().guide(here(), code)} ${more}`;
    return `Follow ${signsFor(code)} Exit ${code}, ${exitNames[code]}. ${more}`;
  }

  function references() {
    return `<p class="small">Sources: <a target="_blank" rel="noopener" href="${station.info}">${station.name} exit directory</a>${landmark()?.source || ''}${sources} · <a target="_blank" rel="noopener" href="${DATASET}">LTA exit positions</a> · Station map © <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a></p>`;
  }

  function drawPlan(canvas, big = canvas.width > 500) {
    const g = canvas.getContext('2d'), S = canvas.width / 450;
    const k = big ? overview.scale : 2.6, [cx, cz] = big ? overview.centre : here();
    const X = x => 225 + (x - cx) * k, Y = z => (big ? 225 : 250) - (z - cz) * k;
    g.save(); g.scale(S, S);
    g.fillStyle = '#dfe6ed'; g.fillRect(0, 0, 450, 450);
    const trace = rings => { g.beginPath(); for (const r of rings) { r.forEach(([x, z], i) => (i ? g.lineTo(X(x), Y(z)) : g.moveTo(X(x), Y(z)))); g.closePath(); } };
    for (const p of plan.floor) { trace(p); g.fillStyle = '#fff'; g.strokeStyle = '#a9bac9'; g.lineWidth = big ? 1.5 : 3; g.stroke(); g.fill('evenodd'); }
    for (const [key, p] of Object.entries(plan.paidAreas)) { trace([p.ring]); g.fillStyle = overview.paid[key]; g.save(); g.clip(); for (const f of plan.floor) { trace(f); g.fill('evenodd'); } g.restore(); }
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
    for (const [key, l] of Object.entries(landmarks)) if (big || extra().goal === key) pin(l.pin || l.name, X(goals[key][0]), Y(goals[key][1]) - (big ? 12 : 0), extra().goal === key);
    const code = exitFor(dest); pin(code, X(plan.exits[code][0]), Y(plan.exits[code][1]), true);
    if (big) for (const [text, x, z, color] of overview.labels) {
      g.fillStyle = color; g.beginPath(); g.roundRect(X(x) - 18, Y(z) - 8, 36, 16, 4); g.fill();
      label(g, text, X(x), Y(z) + 0.5, 11, text.startsWith('CC') ? '#171919' : '#fff');
    }
    g.translate(X(cam.x), Y(cam.z)); g.rotate(cam.a);
    const s = big ? 8 : 17; dot(g, '#fff', 0, 0, s * 1.25); dot(g, '#1463f0', 0, 0, s);
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -s * 0.72); g.lineTo(s * 0.55, s * 0.5); g.lineTo(0, s * 0.25); g.lineTo(-s * 0.55, s * 0.5); g.fill();
    g.restore();
    if (!big) { g.save(); g.scale(S, S); label(g, 'N ↑', 30, 30, 24, '#48606f', 'center'); g.restore(); }
  }

  return {
    note: 'Mapped passages · Approximate interiors',
    exitFor,
    exit: () => exitFor(dest),
    tag,
    connect(hooks) { onRoute = hooks.route; onTarget = hooks.target; },
    allowed: (x, z) => plan.walkable([x, z]),
    line(code) {
      if (code === line) return;
      line = code;
      try { sessionStorage.setItem(store, code); } catch { /* storage is optional */ }
      start(station, dest);
    },
    start() {
      setLines(lines, line);
      $('#platform').hidden = !trains[line];
      if (trains[line]) $('#platformLabel').textContent = train ? `Platform ${train}` : 'Choose platform';
      const code = exitFor(dest), symbol = $('#symbol');
      symbol.hidden = !picture?.(code);
      if (!symbol.hidden) {
        const g = symbol.getContext('2d');
        g.clearRect(0, 0, 120, 120); drawPicture(g, code, 60, 60, 58); symbol.setAttribute('aria-label', picture(code));
      }
      [cam.x, cam.z] = plan.starts[startKey()];
      setRoute(plan.findPath(here(), goal()));
      total = pathLength(route) || 1;
      cam.a = this.bearing();
      onTarget(exitFor(dest));
    },
    chooseTrain() {
      const { intro, options, note } = trains[line];
      openBox('Which train did you take?', `<p>${intro}</p>` +
        options.map(([key, name, hint]) => `<button data-train="${key}" class="opt ${key === train ? 'selected' : ''}"><span>${name}<small>${hint}</small></span>${key === train ? 'Selected' : ''}</button>`).join('') +
        `<p class="small">${note}</p>${references()}`);
      document.querySelectorAll('[data-train]').forEach(b => {
        b.onclick = () => {
          train = b.dataset.train;
          try { sessionStorage.setItem(`${store}-train`, train); } catch { /* storage is optional */ }
          modal.close();
          start(station, dest);
        };
      });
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
      advance(go);
      onRoute(route);
      return go;
    },
    // Skip ahead to where the spoken direction changes, or to the end of the walk.
    next() {
      this.plan();
      const now = spokenCue(guidance());
      while (pathLength(route) >= 1.2 && spokenCue(guidance()) === now) advance(0.5);
      cam.a = this.bearing(); cam.p = 0;
      onRoute(route);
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
      window.voice?.cue(text);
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
      openBox(`${station.name} · ${level}`, '<canvas id="large" width="900" height="900"></canvas><p class="small">North is up. Passages and exits are at true scale. Tap an exit to walk there.</p>' +
        Object.keys(exitNames).map(c => `<button class="opt" data-e="${c}">${tag ? `<span>${station.exits[c]}<small>${tag(c)}</small></span>` : station.exits[c]}${badge(c)}</button>`).join('') + references());
      drawPlan($('#large'));
      document.querySelectorAll('[data-e]').forEach(b => { b.onclick = () => this.walkTo(b.dataset.e); });
    },
    walkTo(code, name) {
      const known = !name && station.places.find(p => p[1] === code && !p[4]);
      modal.close();
      start(station, known || [name || `Exit ${code}`, code, `Exit ${code} leads to ${station.exits[code]}.`, '']);
    },
    steps(done) {
      const code = exitFor(dest), path = plan.findPath(plan.starts[startKey()], goal()), length = pathLength(path);
      const last = dest[2] + streetLeg();
      openBox(done ? `You reached ${landmark()?.name || `Exit ${code}`}` : `Directions from ${station.name}`,
        `<div class="row">${badge(code)} <strong>${dest[0]}</strong></div>` +
        (done ? `<p>${landmark()?.arrived?.(dest[0]) || last}</p>`
          : `<div class="arrivalInfo">Arriving on ${lineNames[line]} Line · ${line}<br>About ${tens(length)} m from the ${startNames[startKey()] || startsAt}, ${minutes(length)} min at walking pace</div>` +
            `<ol><li>${firstStep?.(line, code, train) || platforms[line]}</li><li>${transfer?.(path, line)?.step || (picture?.(code) ? `Tap out and follow the ${picture(code)} signs to` : 'Tap out and look for')} <b>Exit ${code}</b>, ${station.exits[code]}.</li><li>${last}</li></ol>` +
            (extra().also ? `<p><b>Another way.</b> ${extra().also}</p>` : '')) +
        `<button class="primary" id="next">${done ? 'Choose another destination' : paused ? 'Resume walk' : 'Start auto-walk'}</button>` +
        `<p class="small">${station.note}</p>${references()}`);
      $('#next').onclick = () => { if (done) choose(station); else { modal.close(); $('#play').click(); } };
    },
    help() {
      const walks = stations.filter(s => s.ext).map(s => s.name).sort(), last = walks.pop();
      openBox('How to use Exit Lah!', '<p>Tap the destination to search any place in Singapore. Exit Lah! shows the exit to use. ' + `${walks.join(', ')} and ${last}` + ' also have a 3D walk.</p><p>Use <b>Auto-walk</b>, or move with the joystick, WASD or arrow keys. Drag to look around. Auto-walk also reads the directions aloud. Tap <b>Next</b> to skip to the next direction at your own pace. Tap the speaker to turn sound on or off.</p><p><b>How real is ' + station.name + '?</b></p><p>' + accuracy + '</p><p>The map does not track you. Follow the signs in the station.</p>' + `<p>${station.note}</p>` + references());
    },
  };
}
