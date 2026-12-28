// "Which exit for this place?" Curated answers first, then every named place in
// Singapore matched to its nearest exit by straight-line distance.
/* global $, station, stations, dest, openBox, badge, codes, norm, pick, label, dot */
import { metres } from '../scripts/finder-data.mjs';

const LIMIT = 40;
let data = null, failed = false, loading = null;
function load() {
  return (loading ||= fetch('/data/finder.json')
    .then(r => { if (!r.ok) throw Error(r.status); return r.json(); })
    .then(d => { data = d; failed = false; })
    .catch(() => { failed = true; loading = null; }));
}

const safe = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const about = m => (m < 100 ? Math.max(10, Math.round(m / 10) * 10) : Math.round(m / 50) * 50) + ' m';
const curatedExit = (s, p) => (s.ext ? s.ext.exitFor(p) : p[1]);
const has3d = name => stations.find(s => s.name === name);

// Bayfront Exit E is temporarily closed from 24 October 2026. Remove it here when it reopens.
const CLOSED = { Bayfront: ['E'] };

export function nearestExits(place, list) {
  return list.exits.filter(([code]) => !CLOSED[list.name]?.includes(code)).map(([code, at]) => ({ code, at, d: metres(at, [place[2], place[3]]) })).sort((a, b) => a.d - b.d);
}

function rank(name, q) {
  const n = norm(name);
  return n === q ? 0 : n.startsWith(q) ? 1 : name.toLowerCase().split(/[^a-z0-9]+/).some(w => w.startsWith(q)) ? 2 : 3;
}

export function find(q, first) {
  const exact = /^(exit)?([a-h]|1[0-3]|[1-9])$/.exec(q)?.[2];
  const curated = [];
  for (const s of [first, ...stations.filter(s => s !== first)]) for (const p of s.places) {
    const code = curatedExit(s, p).toLowerCase();
    if (exact ? code === exact : norm(`${p[0]} ${p[3] || ''} ${s.name}`).includes(q)) curated.push([s, p]);
  }
  if (exact || !data) return { curated, places: [], stops: [] };
  const known = new Set(curated.map(([, p]) => norm(p[0])));
  const places = data.places.filter(p => !known.has(norm(p[0])) && norm(p[0]).includes(q))
    .sort((a, b) => rank(a[0], q) - rank(b[0], q) || a[0].length - b[0].length);
  const stops = data.stations.filter(s => norm(s.name).includes(q) && !has3d(s.name)).sort((a, b) => rank(a.name, q) - rank(b.name, q)).slice(0, 5);
  return { curated, places, stops };
}

function curatedRow([s, p]) {
  const tag = s.ext?.tag ? `<small>${s.ext.tag(curatedExit(s, p))}</small>` : '';
  return `<button class="opt ${p === dest ? 'selected' : ''}" data-s="${stations.indexOf(s)}" data-p="${s.places.indexOf(p)}"><span>${p[0]}${tag}</span>${badge(curatedExit(s, p))}</button>`;
}
function placeRow(p) {
  const s = data.stations[p[4]], [best] = nearestExits(p, s);
  return `<button class="opt" data-place="${data.places.indexOf(p)}"><span>${safe(p[0])}<small>${s.name} · ${p[1]} · ${about(best.d)}</small></span>${badge(best.code)}</button>`;
}

function search(from) {
  openBox('Where are you going?', '<input type="search" placeholder="Try Lido, VivoCity or a station" aria-label="Search places, stations or an exit"><div id="options"></div>');
  const box = $('#options'), input = document.querySelector('section input');
  const draw = () => {
    const q = norm(input.value);
    let html = '';
    if (!q) html = `<p class="small">${from.name} · 3D walk</p>` + from.places.map(p => curatedRow([from, p])).join('') + '<button class="opt" id="every">Browse all stations</button>';
    else {
      const { curated, places, stops } = find(q, from);
      let last;
      for (const c of curated) { if (c[0] !== last) html += `<p class="small">${c[0].name} · Checked exits, 3D walk</p>`; last = c[0]; html += curatedRow(c); }
      if (stops.length) html += '<p class="small">Stations</p>' + stops.map(s => `<button class="opt" data-stop="${s.name}"><span>${s.name}</span><small>${s.exits.length} exits</small></button>`).join('');
      if (places.length) html += '<p class="small">Nearest exit by distance</p>' + places.slice(0, LIMIT).map(placeRow).join('');
      if (places.length > LIMIT) html += `<p class="small">Showing ${LIMIT} of ${places.length}. Type more to narrow it down.</p>`;
      if (!data && !failed) html += '<p class="small" role="status">Loading places across Singapore…</p>';
      if (failed) html += '<p class="small" role="alert">Could not load places across Singapore.</p><button class="opt" id="retry">Try again</button>';
      if (!html) html = '<p>No match. Check the spelling, or try a nearby mall or station. We only list places within 700 m of an exit.</p>';
    }
    box.innerHTML = html;
    wire(box);
    if ($('#retry')) $('#retry').onclick = () => { failed = false; draw(); load().then(redraw); };
  };
  const redraw = () => { if (box.isConnected) draw(); };
  input.oninput = draw;
  input.onkeydown = e => { if (e.key === 'Enter') box.querySelector('.opt')?.click(); };
  draw();
  if (!data) load().then(redraw);
}

function wire(box) {
  box.querySelectorAll('[data-p]').forEach(b => { b.onclick = () => { const s = stations[b.dataset.s]; pick(s, s.places[b.dataset.p]); }; });
  box.querySelectorAll('[data-place]').forEach(b => { b.onclick = () => showPlace(data.places[b.dataset.place]); });
  box.querySelectorAll('[data-stop]').forEach(b => { b.onclick = () => showStation(b.dataset.stop); });
  if ($('#every')) $('#every').onclick = listStations;
}

function drawArea(canvas, stop, place, best) {
  const g = canvas.getContext('2d'), all = [...stop.exits.map(e => e[1]), ...(place ? [[place[2], place[3]]] : [])];
  const mid = [0, 1].map(i => (Math.min(...all.map(p => p[i])) + Math.max(...all.map(p => p[i]))) / 2);
  const flat = p => [(p[0] - mid[0]) * 111320 * Math.cos(mid[1] * Math.PI / 180), (p[1] - mid[1]) * 110574];
  const reach = Math.max(60, ...all.map(p => Math.max(Math.abs(flat(p)[0]) / 1.7, Math.abs(flat(p)[1]))));
  const k = 170 / reach, XY = p => { const [x, y] = flat(p); return [450 + x * k, 230 - y * k]; };
  g.fillStyle = '#e8eef4'; g.fillRect(0, 0, 900, 460);
  const unit = [20, 50, 100, 200, 400].find(u => u * k > 90) || 400;
  g.strokeStyle = '#d3dde6'; g.lineWidth = 2; g.beginPath();
  for (let x = 450 % (unit * k); x < 900; x += unit * k) { g.moveTo(x, 0); g.lineTo(x, 460); }
  for (let y = 230 % (unit * k); y < 460; y += unit * k) { g.moveTo(0, y); g.lineTo(900, y); }
  g.stroke();
  if (place) {
    const [a, b] = [XY(best.at), XY([place[2], place[3]])];
    g.strokeStyle = '#1463f0'; g.lineWidth = 7; g.setLineDash([14, 12]); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.setLineDash([]);
    dot(g, '#fff', ...b, 20); dot(g, '#e0413a', ...b, 14);
  }
  for (const [code, at] of [...stop.exits].sort((a, b) => (a[0] === best?.code) - (b[0] === best?.code))) {
    const [x, y] = XY(at), on = code === best?.code, s = on ? 58 : 44;
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x - s / 2 - 3, y - s / 2 - 3, s + 6, s + 6, 14); g.fill();
    g.fillStyle = on ? '#ffce19' : '#122b40'; g.beginPath(); g.roundRect(x - s / 2, y - s / 2, s, s, 12); g.fill();
    label(g, code, x, y + 2, s * 0.6, on ? '#122b40' : '#fff');
  }
  label(g, 'N ↑', 850, 36, 26, '#48606f');
  g.fillStyle = '#48606f'; g.fillRect(30, 428, unit * k, 5); label(g, unit + ' m', 30, 408, 24, '#48606f', 'left');
}

const CREDIT = '<p class="small">Exit positions: LTA, <a target="_blank" rel="noopener" href="https://data.gov.sg/datasets/d_b39d3a0871985372d7e1637193335da5/view">data.gov.sg</a>. Places © <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>.</p>';

function showPlace(p) {
  const stop = data.stations[p[4]], near = nearestExits(p, stop), best = near[0], walkable = has3d(stop.name);
  const url = `https://www.google.com/maps/dir/?api=1&travelmode=walking&origin=${best.at[1]},${best.at[0]}&destination=${p[3]},${p[2]}`;
  openBox(p[0], `<div class="row">${badge(best.code)} <strong>${stop.name} MRT/LRT</strong></div>
    <p>About ${about(best.d)} from Exit ${best.code} in a straight line.${near[1] && near[1].d - best.d < 60 ? ` Exit ${near[1].code} is almost as close.` : ''}</p>
    <canvas id="area" width="900" height="460" role="img" aria-label="Map of ${stop.name} exits and ${safe(p[0])}"></canvas>
    ${walkable?.ext ? `<button class="primary" id="go3d">Walk to Exit ${best.code} in 3D</button>` : ''}
    <a class="primary ${walkable?.ext ? 'quiet' : ''}" target="_blank" rel="noopener" href="${url}">Street directions in Google Maps</a>
    <p class="small">This is the nearest exit on the map, not a checked route. Roads, walls or an underpass can make another exit better.</p>
    <button class="opt" id="back">Search again</button>${CREDIT}`);
  drawArea($('#area'), stop, p, best);
  window.voice?.say(`For ${p[0]}, use Exit ${best.code} at ${stop.name}.`);
  $('#back').onclick = () => search(station);
  if ($('#go3d')) $('#go3d').onclick = () => {
    if (station !== walkable) pick(walkable, walkable.places[0]);
    walkable.ext.walkTo(best.code, p[0]);
  };
}

function showStation(name) {
  const stop = data.stations.find(s => s.name === name), index = data.stations.indexOf(stop), groups = new Map(stop.exits.map(([c]) => [c, []]));
  for (const p of data.places) if (p[4] === index) { const [b] = nearestExits(p, stop); groups.get(b.code).push([b.d, p]); }
  openBox(name, `<canvas id="area" width="900" height="460" role="img" aria-label="Map of ${name} exits"></canvas>` +
    [...groups].map(([code, list]) => `<div class="group"><div>${badge(code)}</div>${list.length ? list.sort((a, b) => a[0] - b[0]).slice(0, 12).map(([d, p]) => `<button class="opt" data-place="${data.places.indexOf(p)}"><span>${safe(p[0])}</span><small>${about(d)}</small></button>`).join('') : '<p class="small">No listed place is closest to this exit.</p>'}</div>`).join('') +
    '<p class="small">Grouped by nearest exit in a straight line, not by checked walking route.</p>' + CREDIT);
  drawArea($('#area'), stop);
  wire(document.querySelector('section'));
}

async function listStations() {
  const walks = [stations[3], ...stations.filter(s => s !== stations[3])];
  openBox('Choose a station', '<p class="small">With a 3D walk</p>' + walks.map(s => `<button class="opt ${station === s ? 'selected' : ''}" data-walk="${stations.indexOf(s)}"><span>${s.name}<small>${s.places.length} checked destinations</small></span><span class="codes">${codes(s)}</span></button>`).join('') + '<div id="rest"><p class="small" role="status">Loading all stations…</p></div>');
  document.querySelectorAll('[data-walk]').forEach(b => { b.onclick = () => search(stations[b.dataset.walk]); });
  const rest = $('#rest');
  if (!data) await load();
  if (!rest.isConnected) return;
  rest.innerHTML = data ? '<p class="small">All stations · Exits and nearby places</p>' + data.stations.filter(s => !has3d(s.name)).map(s => `<button class="opt" data-stop="${s.name}"><span>${s.name}</span><small>${s.exits.length} exits</small></button>`).join('')
    : '<p class="small" role="alert">Could not load the other stations.</p><button class="opt" id="again">Try again</button>';
  wire(rest);
  if ($('#again')) $('#again').onclick = listStations;
}

export const finder = { search, stations: listStations, load };
