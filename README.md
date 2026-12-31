# Exit Lah!

Finds the right MRT/LRT exit for a place in Singapore, and lets you practise the walk in 3D at Orchard, Chinatown, Bugis, Bayfront, Dhoby Ghaut, Buona Vista and Jurong East.

## Run

Needs Node 22 or later.

```bash
npm install
npm run dev      # http://127.0.0.1:4387
npm test
npm run build
npm run data     # refetch exits and places, takes a couple of minutes
npm run data -- --underground   # refetch only the mapped stations' floor data
```

Spoken walking cues are recordings in `public/voice`, made with Gemini TTS in standard English with a Singapore accent, so walks use no quota. After changing any walk wording, run `node --env-file=.env scripts/record-voice.mjs` (needs macOS or ffmpeg) to record the new lines. `npm test` fails if one is missing. Place search answers are still generated live: copy `.env.example` to `.env`, set `GEMINI_API_KEY`, then restart the dev server. On Vercel, set `GEMINI_API_KEY` in the project's environment variables and redeploy; `api/tts.js` serves the voice there. The key stays on the server. Sound is on by default and starts at the first click or key press, because browsers block it before that. Tap the speaker to mute it.

## Where answers come from

| Answer | Source | How sure |
| --- | --- | --- |
| Destinations at Orchard, Chinatown, Bugis, Bayfront, Dhoby Ghaut, Buona Vista, Jurong East | Exit directories and venue pages, linked in the app | Curated by hand |
| Every other station (about 3,400 places within 700 m of an exit) | LTA exit positions matched to OpenStreetMap places | Nearest exit in a straight line, not a checked route |

LTA's exit dataset has codes and coordinates but no place names. That is why the second row is an estimate.

## What is real in the mapped walks

**Orchard**

- **Mapped:** exit positions (LTA), and the position, direction and length of underground passages (OpenStreetMap), including the Scotts underpass to Shaw House.
- **Estimated from photos:** passage widths, fare gates, columns, shops, signs and finishes. The short passage to Exit 2 is inferred. All levels are drawn on one floor.

**Dhoby Ghaut**

- **Mapped:** exit positions (LTA), and the station outline, B1 linkway, B2 transfer link and the escalators near the North East Line gates (OpenStreetMap). Checked against SBS Transit's locality map.
- **Estimated from photos:** fare gates, columns, the other escalators, shops, signs and finishes. The inside of the North South Line hall and the short passage to Exit B are inferred. B1 and B2 are drawn on one floor. B3 to B5 are not shown.

**Bugis**

- **Mapped:** exit positions (LTA), the station outline with the walkway between the East West and Downtown Line halls, and the buildings over Exits A and B (OpenStreetMap).
- **Estimated without photos:** fare gates, escalators, columns, shops, signs and colours. The short passage to Exit G is inferred, and the walk to Exit F ends at the station wall, about 20 m before LTA's point. All levels are drawn on one floor. The B3 transfer link is not shown.

**Bayfront**

- **Mapped:** exit positions (LTA), and the station outline and Gardens by the Bay underpass (OpenStreetMap). Both lines share one ticket hall, so the walk is the same from either.
- **Estimated from photos:** fare gates, columns, escalators, signs and finishes. The walks to Exits C and D end at the edge of the hall, up to 21 m past LTA's points.

**Chinatown**

- **Mapped:** exits A to G (LTA), and the station outline and Exit H (OpenStreetMap). Checked against SBS Transit's locality map.
- **From SBS Transit's floor diagrams, not to scale:** fare gates and service offices. The picture signs are real, but their spots on the floor are approximate.
- **Estimated:** escalators, columns, the walls around the link between the halls, and the passages to Exits D and H. Finishes follow photos. Both halls are drawn on one floor, but the Downtown Line hall is really one storey higher.

**Buona Vista**

- **Mapped:** exit positions (LTA), and the outline of both halls, the covered walkway to Exit C and the footbridge to Exit B (OpenStreetMap). The walk to Exit B ends at the far end of the footbridge.
- **Estimated without photos:** fare gates, escalators, columns, signs and finishes. The stairs from the Circle Line hall to Exit C are inferred. The East West Line hall is at Level 3 and the Circle Line hall at B1, but both are drawn on one floor. The transfer link inside the gates is not shown.

**Jurong East**

- **Mapped:** exit positions (LTA), and the station outline and J-Walk decks to JEM and Westgate (OpenStreetMap). Both lines share the Level 2 hall. Walks to Exits C and D continue along the deck to the mall, up to 21 m past LTA's points.
- **Matched by eye to [Satvik Sinh's 3D walk](https://x.com/SatvikSinh1572/status/2137545558265122824):** the north-west gates, Passenger Service, ticket office, notices, pink wall and finishes on the way to Exits A and D. Sizes were judged from the video.
- **Estimated:** the south-east gates near Exits B and C, escalators, other columns and the edges of staff areas.

## Layout

- `src/station/`: shared by the mapped stations. `plan.js` does the floor plan, collision and routing, `scene.js` builds the 3D interior, `walk.js` handles guidance and maps.
- `src/orchard/`, `src/dhoby/`, `src/bugis/`, `src/bayfront/`, `src/chinatown/`, `src/buona/`, `src/jurong/`: each station's geometry, look and wording.
- `src/render/`: renderer, materials, people and the route ribbon.
- `src/finder.js`: place and station search.
- `public/classic/`: the original app's scripts, which still run the shared interface.
- `scripts/`: builds `public/data/finder.json` and each mapped station's `osm.json`.

To correct or add a destination, edit `places` in `public/classic/data.js`.

## Data licences

Contains information from LTA MRT Station Exit, accessed from data.gov.sg under the [Singapore Open Data Licence](https://data.gov.sg/open-data-licence). Places and passages © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.
