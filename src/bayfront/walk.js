// Bayfront's wording and map view for the shared walking UI.
import { createWalk } from '../station/walk.js';
import { plan } from './map.js';
import { goals, EXIT_NAMES } from './scene.js';

const SHARED = 'Both lines use this concourse, so the walk is the same from either.';

export const bayfrontWalk = () => createWalk({
  plan, goals, exitNames: EXIT_NAMES, store: 'bayfront-line',
  lines: [['DT16', 'Downtown', '#0052bf'], ['CC34', 'Circle', '#ffb720']],
  lineNames: { DT16: 'Downtown', CC34: 'Circle' },
  platforms: {
    DT16: `From Platform A at B2 or Platform C at B3, go up to the ticket concourse at B1. ${SHARED}`,
    CC34: `From Platform B at B2 or Platform D at B3, go up to the ticket concourse at B1. ${SHARED}`,
  },
  overview: {
    scale: 1.3, centre: [66, -12], paid: { hall: '#fbe6d2' },
    labels: [['DT16', -18, -20, '#0052bf'], ['CC34', -31, -40, '#ffb720']],
  },
  landmarks: {
    gardens: {
      name: 'the end of the Gardens by the Bay underpass', pin: 'Gardens',
      guide: (at, code) => (plan.zoneAt(at) === 'underpass' && at[0] > 45
        ? 'Stay in the underpass to Gardens by the Bay.'
        : `Follow Exit ${code}, then take the underpass to Gardens by the Bay.`),
      arrived: () => 'Go up to ground level, then cross Dragonfly Bridge or Meadow Bridge into the gardens.',
      source: ' · <a target="_blank" rel="noopener" href="https://www.gardensbythebay.com.sg/en/plan-your-visit/getting-here.html">Gardens by the Bay</a>',
    },
  },
  sources: ' · <a target="_blank" rel="noopener" href="https://www.lta.gov.sg/map/mrt/CCL/CC34-DT16.html">LTA exit directory</a> · <a target="_blank" rel="noopener" href="https://www.sbstransit.com.sg/Service/TrainInformation?Station=BFT&amp;TrainLine=DTL">SBS Transit locality map</a>',
  accuracy: 'Exit positions come from LTA. The station outline and the underpass to Gardens by the Bay come from OpenStreetMap, at true scale and direction. The single ticket hall, the gates at each end and the walkway outside the glass rail follow photos, but their exact positions are our estimate, as are escalators, columns, signs and finishes. LTA places Exits C and D in the middle of the hall, so the walk ends at the edge of the hall nearest each one, up to 21 m further on. All levels are drawn on one floor.',
});
