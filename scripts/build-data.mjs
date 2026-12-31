// Builds the data files the app ships:
//   public/data/finder.json  every MRT exit in Singapore + named places near one
//   src/orchard/osm.json     the underground passages around Orchard station
//   src/dhoby/osm.json       the floor outlines of Dhoby Ghaut station
//   src/{bugis,bayfront,chinatown,buona,jurong}/osm.json   the outlines of those stations
// Pass --underground to refresh only the station files.
//
// Sources
//   LTA MRT Station Exit (data.gov.sg, Singapore Open Data Licence): exit codes
//   and coordinates. It has no information about what each exit is for.
//   OpenStreetMap (ODbL): place names and positions, and underground geometry.
import { mkdir, writeFile } from 'node:fs/promises';
import { buildFinder } from './finder-data.mjs';

const LTA = 'https://api-open.data.gov.sg/v1/public/api/datasets/d_b39d3a0871985372d7e1637193335da5/poll-download';
const OVERPASS = [
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];
const ISLAND = '1.22,103.6,1.48,104.05';
const PLACE_FILTERS = [
  '[shop~"^(mall|department_store)$"]',
  '[amenity~"^(cinema|theatre|hospital|library|marketplace|food_court)$"]',
  '[amenity~"^(university|college|courthouse|community_centre|arts_centre|conference_centre|events_venue|exhibition_centre)$"]',
  '[amenity=place_of_worship]',
  '[tourism~"^(museum|attraction|hotel|zoo|theme_park|gallery|aquarium)$"]',
  '[leisure~"^(stadium|sports_centre|park|garden)$"]',
  '[building~"^(commercial|retail|office|public|civic|government)$"]',
];

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function overpass(body) {
  for (let attempt = 0; attempt < 9; attempt++) {
    const url = OVERPASS[attempt % OVERPASS.length];
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'User-Agent': 'exit-lah-data-build', 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'data=' + encodeURIComponent('[out:json][timeout:120];' + body),
        signal: AbortSignal.timeout(150_000),
      });
      if (res.ok) return (await res.json()).elements;
      console.warn(`  ${new URL(url).host}: HTTP ${res.status}`);
    } catch (e) {
      console.warn(`  ${new URL(url).host}: ${e.message}`);
    }
    await sleep(3000);
  }
  throw Error('Every Overpass server refused the query');
}

async function ltaExits() {
  const { data } = await (await fetch(LTA)).json();
  return (await (await fetch(data.url)).json()).features;
}

console.log('LTA exits');
const exits = await ltaExits();
console.log(`  ${exits.length} exits`);

if (!process.argv.includes('--underground')) {
  const places = [];
  for (const filter of PLACE_FILTERS) {
    const found = await overpass(`nwr(${ISLAND})[name]${filter};out center tags;`);
    console.log(`  ${found.length} places for ${filter}`);
    places.push(...found);
  }
  const finder = buildFinder(exits, places);
  await mkdir('public/data', { recursive: true });
  await writeFile('public/data/finder.json', JSON.stringify(finder));
  console.log(`finder.json: ${finder.stations.length} stations, ${finder.places.length} places`);
}

const exitsOf = name => exits
  .filter(f => f.properties.STATION_NA === name)
  .map(f => ({ code: f.properties.EXIT_CODE.replace('Exit ', ''), at: f.geometry.coordinates.slice(0, 2) }));

console.log('Orchard underground');
const ways = await overpass(
  'way(1.3018,103.8300,1.3062,103.8342)[highway][layer~"^-"];out geom;' +
  'way(id:46518820,298087585);out geom;');
const seen = new Set();
const orchard = ways
  .filter(w => !seen.has(w.id) && seen.add(w.id))
  .map(w => ({ id: w.id, kind: w.tags.railway || w.tags.highway, line: w.geometry.map(p => [p.lon, p.lat]) }));
await writeFile('src/orchard/osm.json', JSON.stringify({
  exits: exitsOf('ORCHARD MRT STATION'),
  ways: orchard,
}));
console.log(`osm.json: ${orchard.length} ways`);

console.log('Dhoby Ghaut underground');
const DHOBY = {
  outline: 1359074611, b1: 1359074612, b2: 1359074613,
  // Escalators between the B2 halls and the B3 transfer hall.
  escalators: [1359835704, 1359835705, 1358516807, 1358516808, 1358516809, 1358516810, 1358516816],
};
const parts = await overpass(`way(id:${Object.values(DHOBY).flat().join(',')});out geom;`);
const lineOf = id => parts.find(w => w.id === id).geometry.map(p => [p.lon, p.lat]);
await mkdir('src/dhoby', { recursive: true });
await writeFile('src/dhoby/osm.json', JSON.stringify({
  exits: exitsOf('DHOBY GHAUT MRT STATION'),
  outline: lineOf(DHOBY.outline), b1: lineOf(DHOBY.b1), b2: lineOf(DHOBY.b2),
  escalators: DHOBY.escalators.map(lineOf),
}));
console.log(`osm.json: ${parts.length} ways`);

console.log('Other mapped stations');
// Each station's outline, plus any other ways and nodes its plan uses.
const OUTLINES = {
  // Exits A and B come up inside their own buildings.
  bugis: { name: 'BUGIS', outline: 743564833, stairsA: 166554010, stairsB: 164882623 },
  bayfront: { name: 'BAYFRONT', outline: 743622459 },
  chinatown: { name: 'CHINATOWN', outline: 743599219 },
  // The covered walkway to Exit C, the footbridge to Exit B and the bridge's far end.
  buona: { name: 'BUONA VISTA', outline: 823046125, walkway: 1324367653, bridge: 188868695, bridgeEnd: 1995044997 },
  // The J-Walk decks into JEM and Westgate.
  jurong: { name: 'JURONG EAST', outline: 33737976, jem: 329103215, westgate: 329103216 },
};
// Exit H opened in February 2026 and is not in LTA's data yet. OpenStreetMap has it.
const EXIT_H = 13568316676;
const ids = Object.values(OUTLINES).flatMap(({ name, ...parts }) => Object.values(parts));
const shells = await overpass(`way(id:${ids});out geom;node(id:${[...ids, EXIT_H]});out;`);
const shapeOf = id => {
  const found = shells.find(e => e.id === id);
  if (!found) throw Error(`OpenStreetMap no longer has ${id}`);
  return found.geometry ? found.geometry.map(p => [p.lon, p.lat]) : [found.lon, found.lat];
};
for (const [folder, { name, ...parts }] of Object.entries(OUTLINES)) {
  await mkdir(`src/${folder}`, { recursive: true });
  const listed = exitsOf(`${name} MRT STATION`);
  if (folder === 'chinatown' && !listed.some(e => e.code === 'H')) listed.push({ code: 'H', at: shapeOf(EXIT_H) });
  await writeFile(`src/${folder}/osm.json`, JSON.stringify({ exits: listed, ...Object.fromEntries(Object.entries(parts).map(([key, id]) => [key, shapeOf(id)])) }));
}
console.log(`osm.json: ${Object.keys(OUTLINES).length} stations`);
