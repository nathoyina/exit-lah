// Pure transform from raw LTA + OSM records to the compact finder index.
const REACH = 700; // metres, straight line, from a place to its nearest exit

// LTA lists these, but Land Transport Guru still reports them as not open.
const NOT_OPEN = new Set(['BUGIS H']);
const CLOSED_STATIONS = new Set(['Marina South']);

// Some LTA records use the station code instead of its name.
const CODE_NAMES = {
  CC9: 'Paya Lebar', CC30: 'Keppel', CC31: 'Cantonment', CC32: 'Prince Edward Road',
  DT4: 'Hume', DT18: 'Telok Ayer', DT36: 'Xilin', 'DT37 / TE31': 'Sungei Bedok',
  TE30: 'Bedok South', NE18: 'Punggol Coast',
};

const LOWER = new Set(['of', 'the', 'and', 'at', 'by', 'for']);
const titleCase = s => s.toLowerCase()
  .replace(/[a-z]+/g, (w, i) => (i && LOWER.has(w) ? w : w[0].toUpperCase() + w.slice(1)))
  .replace(/\bHarbourfront\b/, 'HarbourFront')
  .replace(/\bMacpherson\b/, 'MacPherson')
  .replace(/\bOne-North\b/i, 'one-north');

export function stationName(raw) {
  const name = raw.replace(/\s+(MRT|LRT)\s+STATION$/i, '').trim();
  return CODE_NAMES[name.toUpperCase()] || titleCase(name);
}
export const exitCode = raw => raw.replace(/^exit\s*/i, '').trim().toUpperCase();

const RAD = Math.PI / 180;
export function metres(a, b) {
  const x = (b[0] - a[0]) * RAD * Math.cos(((a[1] + b[1]) / 2) * RAD);
  const y = (b[1] - a[1]) * RAD;
  return Math.hypot(x, y) * 6371000;
}

function kindOf(t) {
  if (t.shop) return 'Mall';
  if (t.amenity === 'place_of_worship') return 'Place of worship';
  if (t.amenity === 'marketplace' || t.amenity === 'food_court') return 'Food';
  const k = t.amenity || t.tourism || t.leisure;
  if (k) return (k[0].toUpperCase() + k.slice(1)).replace(/_/g, ' ');
  return 'Building';
}

const round = n => Math.round(n * 1e5) / 1e5;

export function buildFinder(exitFeatures, osmElements) {
  const byName = new Map();
  for (const f of exitFeatures) {
    const name = stationName(f.properties.STATION_NA), code = exitCode(f.properties.EXIT_CODE);
    if (CLOSED_STATIONS.has(name) || NOT_OPEN.has(`${name.toUpperCase()} ${code}`)) continue;
    if (!byName.has(name)) byName.set(name, new Map());
    byName.get(name).set(code, f.geometry.coordinates.slice(0, 2).map(round));
  }
  const order = (a, b) => a.localeCompare(b, 'en', { numeric: true });
  const stations = [...byName].sort((a, b) => order(a[0], b[0]))
    .map(([name, exits]) => ({ name, exits: [...exits].sort((a, b) => order(a[0], b[0])) }));

  const places = [], seen = new Map();
  for (const e of osmElements) {
    const at = [e.lon ?? e.center?.lon, e.lat ?? e.center?.lat].map(round);
    const name = (e.tags['name:en'] || e.tags.name || '').trim();
    if (!name || !Number.isFinite(at[0]) || !/[a-z]/i.test(name)) continue;
    if (/^(blk |block )?\d+[a-z]?$/i.test(name)) continue;
    const key = name.toLowerCase().replace(/[^a-z0-9]/g, '');
    if ((seen.get(key) || []).some(p => metres(p, at) < 250)) continue;

    let best = Infinity, station = -1;
    stations.forEach((s, i) => s.exits.forEach(([, p]) => {
      const d = metres(p, at);
      if (d < best) { best = d; station = i; }
    }));
    if (best > REACH) continue;
    seen.set(key, [...(seen.get(key) || []), at]);
    places.push([name, kindOf(e.tags), at[0], at[1], station]);
  }
  places.sort((a, b) => order(a[0], b[0]));
  return { built: new Date().toISOString().slice(0, 10), stations, places };
}
