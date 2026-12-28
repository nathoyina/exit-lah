// Shared engine for stations drawn from real geometry: walls, collision and
// routing over a floor plan in metres. +x is east, +z is north, so a camera
// heading of 0 faces north and matches the app's existing convention.
import clip from 'polygon-clipping';

// Fare gates: walking lane between two gate posts.
export const LANE = 0.76, POST = 0.3;

const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// Longitude and latitude to metres east and north of an origin.
export const metresFrom = origin => ([lon, lat]) => [
  (lon - origin[0]) * 111320 * Math.cos(origin[1] * Math.PI / 180),
  (lat - origin[1]) * 110574,
];

export function strip(line, width) {
  const r = width / 2, parts = [];
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], d = dist(a, b);
    if (d < 0.01) continue;
    const nx = -(b[1] - a[1]) / d * r, nz = (b[0] - a[0]) / d * r;
    parts.push([[[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]]]);
    if (i > 1) {
      parts.push([[...Array(14)].map((_, k) => {
        const t = k / 14 * Math.PI * 2;
        return [a[0] + Math.cos(t) * r, a[1] + Math.sin(t) * r];
      })]);
    }
  }
  return clip.union(...parts);
}

// Rectangle centred on c, rotated so its local +z faces compass bearing `turn`.
export function oriented([cx, cz], w, d, turn) {
  const s = Math.sin(turn), c = Math.cos(turn);
  return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]
    .map(([x, z]) => [cx + x * c + z * s, cz - x * s + z * c]);
}
export const local = ([cx, cz], turn, x, z) =>
  [cx + x * Math.cos(turn) + z * Math.sin(turn), cz - x * Math.sin(turn) + z * Math.cos(turn)];

const area = ring => Math.abs(ring.reduce((s, p, i) => {
  const q = ring[(i + 1) % ring.length];
  return s + p[0] * q[1] - q[0] * p[1];
}, 0) / 2);

export function inside([x, z], ring) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[j];
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) hit = !hit;
  }
  return hit;
}
function pointToSegment(p, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(p[0] - a[0] - dx * k, p[1] - a[1] - dz * k);
}
const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const crosses = (a, b, c, d) => cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0;
function gap(a, b, c, d) {
  if (crosses(a, b, c, d)) return 0;
  return Math.min(pointToSegment(a, c, d), pointToSegment(b, c, d), pointToSegment(c, a, b), pointToSegment(d, a, b));
}

export const pathLength = p => p.slice(1).reduce((s, q, i) => s + dist(p[i], q), 0);

export function along(path, d) {
  for (let i = 1; i < path.length; i++) {
    const l = dist(path[i - 1], path[i]);
    if (d <= l && l > 0) return lerp(path[i - 1], path[i], d / l);
    d -= l;
  }
  return path.at(-1);
}

// Builds gate lines one side at a time, for paid areas that are not plain rectangles.
export function gateLines() {
  const obstacles = [], gates = [], rails = [], counters = [];
  const block = (c, w, d, turn, h) => obstacles.push({ ring: oriented(c, w, d, turn), h });
  const rail = (at, w, turn) => { rails.push({ at, w, turn }); block(at, w, 0.1, turn, 1.1); };

  // One side of a gate line. `items` sit at x along it, seen facing out: a bank of
  // n gates, a counter, or an opening. Glass rails fill the rest.
  function side(from, to, line, items) {
    const length = dist(from, to), turn = Math.atan2(-(to[1] - from[1]), to[0] - from[0]);
    const at = (x, z = 0) => local(from, turn, x, z);
    let done = 0;
    const fill = x => { if (x - done > 0.1) rail(at((done + x) / 2), x - done, turn); };
    for (const { x, n, counter, open } of items) {
      const w = n ? n * (LANE + POST) + POST : counter || open;
      fill(x - w / 2);
      if (n) for (let i = 0; i <= n; i++) {
        const post = at(x - w / 2 + POST / 2 + i * (LANE + POST));
        gates.push({ at: post, turn, line });
        block(post, POST, 1.7, turn, 1);
      }
      if (counter) {
        counters.push({ at: at(x), turn, w: counter - 0.2, d: 3, line });
        block(at(x), counter - 0.1, 3, turn, 3);
      }
      done = x + w / 2;
    }
    fill(length);
  }
  return { side, block, obstacles, gates, rails, counters };
}

// Rings each rectangular paid area ({ at, turn, w, d, gates: [{ side, n }] }) with
// gate banks, a service counter and glass rails. Fills in each area's `ring`.
export function fitGates(paidAreas) {
  const obstacles = [], gates = [], rails = [], counters = [];
  const block = (c, w, d, turn, h) => obstacles.push({ ring: oriented(c, w, d, turn), h });

  for (const [line, p] of Object.entries(paidAreas)) {
    p.ring = oriented(p.at, p.w, p.d, p.turn);
    for (const { side, n } of p.gates) {
      const span = n * (LANE + POST) + POST, z = side * p.d / 2;
      for (let i = 0; i <= n; i++) {
        const at = local(p.at, p.turn, -span / 2 + POST / 2 + i * (LANE + POST), z);
        gates.push({ at, turn: p.turn + (side < 0 ? Math.PI : 0), line });
        block(at, POST, 1.7, p.turn, 1);
      }
      const rest = (p.w - span) / 2;
      for (const s of [-1, 1]) {
        const office = side > 0 && s > 0, x = s * (span / 2 + rest / 2);
        if (office) {
          const at = local(p.at, p.turn, x, z);
          counters.push({ at, turn: p.turn, w: rest - 0.2, d: 3, line });
          block(at, rest - 0.1, 3, p.turn, 3);
        } else rails.push({ at: local(p.at, p.turn, x, z), w: rest, turn: p.turn });
      }
    }
    for (const s of [-1, 1]) rails.push({ at: local(p.at, p.turn, s * p.w / 2, 0), w: p.d, turn: p.turn + Math.PI / 2 });
  }
  for (const r of rails) block(r.at, r.w, 0.1, r.turn, 1.1);
  return { obstacles, gates, rails, counters, block };
}

// spec: exits, passages, base (polygons besides the passages), paidAreas, obstacles,
// gates, columns (grids of candidate positions) and zones (a function that cuts the
// floor into finishes, first match wins).
export function createPlan(spec) {
  const { exits, passages, paidAreas, obstacles, gates } = spec;
  const strips = passages.map(p => strip(p.line, p.width));
  const union = clip.union(...spec.base, ...strips);
  // Slivers smaller than a person are union artefacts, not rooms.
  const floor = union.filter(p => area(p[0]) > 20).map(p => p.filter((r, i) => !i || area(r) > 6));

  const onFloor = p => floor.some(poly => inside(p, poly[0]) && !poly.slice(1).some(h => inside(p, h)));

  // Wall runs with the open floor on their left when walking a → b.
  const walls = floor.flatMap(poly => poly.flatMap((ring, k) => {
    const pts = dist(ring[0], ring.at(-1)) < 0.01 ? ring.slice(0, -1) : ring;
    const ccw = pts.reduce((s, p, i) => s + p[0] * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * p[1], 0) > 0;
    const run = ccw === (k === 0) ? pts : [...pts].reverse();
    return run.map((a, i) => [a, run[(i + 1) % run.length]]).filter(([a, b]) => dist(a, b) > 0.05);
  }));

  const columns = [];
  // Freestanding columns, kept clear of walls, gates and the mapped walking lines.
  function addColumns(origin, turn, xs, zs) {
    for (const x of xs) for (const z of zs) {
      const at = local(origin, turn, x, z);
      if (!onFloor(at)) continue;
      if (walls.some(([a, b]) => pointToSegment(at, a, b) < 1.6)) continue;
      if (obstacles.some(o => inside(at, o.ring) || o.ring.some((p, i) => pointToSegment(at, p, o.ring[(i + 1) % 4]) < 1.7))) continue;
      if (passages.some(p => p.line.some((b, i) => i && pointToSegment(at, p.line[i - 1], b) < 1.8))) continue;
      if (Object.values(exits).some(e => dist(e, at) < 3)) continue;
      columns.push(at);
    }
  }
  for (const grid of spec.columns) addColumns(...grid);
  for (const c of columns) obstacles.push({ ring: oriented(c, 0.95, 0.95, 0.78), h: 3.4 });

  const RADIUS = 0.3;
  const segments = [
    ...walls,
    ...obstacles.flatMap(o => o.ring.map((p, i) => [p, o.ring[(i + 1) % o.ring.length]])),
  ];
  const walkable = p => onFloor(p)
    && !obstacles.some(o => inside(p, o.ring))
    && segments.every(([a, b]) => pointToSegment(p, a, b) >= RADIUS - 0.02);
  const wallDistance = p => Math.min(...walls.map(([a, b]) => pointToSegment(p, a, b)));

  function clearance(a, b) {
    let min = Infinity;
    for (const [c, d] of segments) {
      if (Math.min(c[0], d[0]) - 2 > Math.max(a[0], b[0]) || Math.max(c[0], d[0]) + 2 < Math.min(a[0], b[0])) continue;
      if (Math.min(c[1], d[1]) - 2 > Math.max(a[1], b[1]) || Math.max(c[1], d[1]) + 2 < Math.min(a[1], b[1])) continue;
      min = Math.min(min, gap(a, b, c, d));
      if (min < RADIUS - 0.03) return 0;
    }
    return min;
  }
  // Shortest line of sight, with a mild preference for not brushing along walls.
  function cost(a, b) {
    const c = clearance(a, b);
    return c ? dist(a, b) * (c < 0.9 ? 1.25 : 1) + 0.05 : Infinity;
  }

  const nodes = [];
  function addNode(q) {
    if (walkable(q) && !nodes.some(p => Math.abs(p[0] - q[0]) < 0.45 && Math.abs(p[1] - q[1]) < 0.45)) nodes.push(q);
  }
  // Lane centres go first so that de-duplication never drops one.
  for (const g of gates) for (const z of [-1.5, 1.5]) addNode(local(g.at, g.turn, (LANE + POST) / 2, z));
  for (const p of passages) p.line.forEach(addNode);
  for (const ring of [...floor.flat(), ...obstacles.map(o => o.ring)]) {
    const pts = dist(ring[0], ring.at(-1)) < 0.01 ? ring.slice(0, -1) : ring;
    pts.forEach((p, i) => {
      const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length];
      const u = lerp(p, a, 1 / (dist(p, a) || 1)), v = lerp(p, b, 1 / (dist(p, b) || 1));
      let dx = 2 * p[0] - u[0] - v[0], dz = 2 * p[1] - u[1] - v[1];
      const n = Math.hypot(dx, dz);
      if (n < 0.12) return;
      for (const r of [0.55, 1.4]) {
        addNode([p[0] + dx / n * r, p[1] + dz / n * r]);
      }
    });
  }
  const paidOf = p => Object.keys(paidAreas).find(k => inside(p, paidAreas[k].ring)) || '';
  const nodePaid = nodes.map(paidOf);
  const isPaid = p => !!paidOf(p);

  const SIGHT = 75;
  const links = nodes.map(() => []);
  for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
    if (dist(nodes[i], nodes[j]) > SIGHT) continue;
    const c = cost(nodes[i], nodes[j]);
    if (c < Infinity) { links[i].push([j, c]); links[j].push([i, c]); }
  }

  function cutsPaid(a, b, ring) {
    return ring.some((p, i) => crosses(a, b, p, ring[(i + 1) % ring.length]));
  }

  // Once outside the gates a walk never goes back in, just like a tapped-out rider.
  function findPath(from, to) {
    const home = paidOf(from);
    const barred = Object.keys(paidAreas).filter(k => k !== home).map(k => paidAreas[k].ring);
    const own = home && paidAreas[home].ring;
    const cuts = (a, b) => own.filter((p, i) => crosses(a, b, p, own[(i + 1) % own.length])).length;
    const legal = (a, b) => !barred.some(r => cutsPaid(a, b, r)) && (!own || cuts(a, b) <= (paidOf(a) === paidOf(b) ? 0 : 1));
    if (cost(from, to) < Infinity && legal(from, to)) return [from, to];
    const n = nodes.length, best = Array(n).fill(Infinity), prev = Array(n).fill(-1), done = new Set();
    const tail = nodes.map((p, i) => (nodePaid[i] && nodePaid[i] !== home ? Infinity : legal(p, to) ? cost(p, to) : Infinity));
    nodes.forEach((p, i) => { if ((!nodePaid[i] || nodePaid[i] === home) && legal(from, p)) best[i] = cost(from, p); });
    let end = -1, total = Infinity;
    for (;;) {
      let id = -1, low = total;
      for (let i = 0; i < n; i++) if (!done.has(i) && best[i] < low) { low = best[i]; id = i; }
      if (id < 0) break;
      done.add(id);
      if (low + tail[id] < total) { total = low + tail[id]; end = id; }
      for (const [j, c] of links[id]) {
        if (nodePaid[j] && (nodePaid[j] !== home || !nodePaid[id])) continue;
        if (low + c < best[j] && legal(nodes[id], nodes[j])) { best[j] = low + c; prev[j] = id; }
      }
    }
    if (end < 0) return [from];
    const path = [to];
    for (let i = end; i >= 0; i = prev[i]) path.unshift(nodes[i]);
    return [from, ...path];
  }
  // Distances from every unpaid node to one goal, for signs and crowds.
  function routeField(goal) {
    const n = nodes.length, best = Array(n).fill(Infinity), next = Array(n).fill(-1), done = new Set();
    const open = nodes.map((_, i) => !nodePaid[i]);
    const legal = (a, b) => !Object.values(paidAreas).some(k => cutsPaid(a, b, k.ring));
    nodes.forEach((p, i) => { if (open[i] && legal(p, goal)) best[i] = cost(p, goal); });
    for (;;) {
      let id = -1, low = Infinity;
      for (let i = 0; i < n; i++) if (!done.has(i) && best[i] < low) { low = best[i]; id = i; }
      if (id < 0) break;
      done.add(id);
      for (const [j, c] of links[id]) {
        if (open[j] && low + c < best[j] && legal(nodes[id], nodes[j])) { best[j] = low + c; next[j] = id; }
      }
    }
    return from => {
      let id = -1, low = legal(from, goal) ? cost(from, goal) : Infinity;
      nodes.forEach((p, i) => {
        if (best[i] + dist(from, p) >= low || !legal(from, p)) return;
        const c = cost(from, p) + best[i];
        if (c < low) { low = c; id = i; }
      });
      if (low === Infinity) return null;
      const path = [from];
      for (let i = id; i >= 0; i = next[i]) path.push(nodes[i]);
      return [...path, goal];
    };
  }
  // First wall hit from p along a compass bearing.
  function castToWall(p, bearing) {
    const far = [p[0] + Math.sin(bearing) * 80, p[1] + Math.cos(bearing) * 80];
    let hit = null, near = Infinity;
    walls.forEach(([a, b], i) => {
      if (!crosses(p, far, a, b)) return;
      const k = cross(a, b, p) / (cross(a, b, p) - cross(a, b, far)), at = lerp(p, far, k), d = dist(p, at);
      if (d < near) { near = d; hit = { at, wall: i, d }; }
    });
    return hit;
  }

  // Closest standable point to a surface position that may sit just outside.
  function nearestWalkable(p, reach = 14) {
    if (walkable(p)) return p;
    for (let r = 0.4; r < reach; r += 0.4) for (let k = 0; k < 24; k++) {
      const t = k / 24 * Math.PI * 2, q = [p[0] + Math.sin(t) * r, p[1] + Math.cos(t) * r];
      if (walkable(q)) return q;
    }
    return null;
  }

  const zones = [];
  let rest = floor;
  const take = (zone, shape) => {
    const part = clip.intersection(rest, shape);
    if (part.length) zones.push({ zone, polys: part });
    rest = clip.difference(rest, shape);
  };
  spec.zones(take);
  passages.forEach((p, i) => take(p.zone, strips[i]));
  if (rest.length) zones.push({ zone: spec.otherZone || 'mall', polys: rest });
  const zoneAt = p => zones.find(z => z.polys.some(q => inside(p, q[0]) && !q.slice(1).some(h => inside(p, h))))?.zone;

  return {
    ...spec, floor, walls, columns, nodes, zones, zoneAt, onFloor, walkable, wallDistance, isPaid,
    findPath, routeField, castToWall, nearestWalkable,
  };
}
