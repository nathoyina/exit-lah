# Exit Lah!

Finds the right MRT/LRT exit for a place in Singapore, and lets you practise the walk in 3D at Orchard, Chinatown, Bugis and Bayfront.

## Run

Needs Node 22 or later.

```bash
npm install
npm run dev      # http://127.0.0.1:4387
npm test
npm run build
npm run data     # refetch exits and places, takes a couple of minutes
```

## Where answers come from

| Answer | Source | How sure |
| --- | --- | --- |
| Destinations at Orchard, Chinatown, Bugis, Bayfront | Exit directories and venue pages, linked in the app | Curated by hand |
| Every other station (about 3,400 places within 700 m of an exit) | LTA exit positions matched to OpenStreetMap places | Nearest exit in a straight line, not a checked route |

LTA's exit dataset has codes and coordinates but no place names. That is why the second row is an estimate.

## What is real in the Orchard walk

- **Mapped:** exit positions (LTA), and the position, direction and length of underground passages (OpenStreetMap), including the Scotts underpass to Shaw House.
- **Estimated from photos:** passage widths, fare gates, columns, shops, signs and finishes. The short passage to Exit 2 is inferred. All levels are drawn on one floor.

Chinatown uses a schematic of its B1 halls. Bugis and Bayfront use a generic hall.

## Layout

- `src/orchard/map.js`: floor plan, collision and routing. `scene.js` builds the 3D interior from it, `walk.js` handles guidance and maps.
- `src/render/`: renderer, materials, people and the route ribbon.
- `src/finder.js`: place and station search.
- `public/classic/`: the original app's scripts, which still run the shared interface and the three older stations.
- `scripts/`: builds `public/data/finder.json` and `src/orchard/osm.json`.

To correct or add a destination, edit `places` in `public/classic/data.js`.

## Data licences

Contains information from LTA MRT Station Exit, accessed from data.gov.sg under the [Singapore Open Data Licence](https://data.gov.sg/open-data-licence). Places and passages © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.
