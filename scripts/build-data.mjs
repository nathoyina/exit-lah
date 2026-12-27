// Builds the two data files the app ships:
//   public/data/finder.json  every MRT exit in Singapore + named places near one
//   src/orchard/osm.json     the underground passages around Orchard station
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

console.log('Orchard underground');
const ways = await overpass(
  'way(1.3018,103.8300,1.3062,103.8342)[highway][layer~"^-"];out geom;' +
  'way(id:46518820,298087585);out geom;');
const seen = new Set();
const orchard = ways
  .filter(w => !seen.has(w.id) && seen.add(w.id))
  .map(w => ({ id: w.id, kind: w.tags.railway || w.tags.highway, line: w.geometry.map(p => [p.lon, p.lat]) }));
await writeFile('src/orchard/osm.json', JSON.stringify({
  exits: exits
    .filter(f => f.properties.STATION_NA === 'ORCHARD MRT STATION')
    .map(f => ({ code: f.properties.EXIT_CODE.replace('Exit ', ''), at: f.geometry.coordinates.slice(0, 2) })),
  ways: orchard,
}));
console.log(`osm.json: ${orchard.length} ways`);
