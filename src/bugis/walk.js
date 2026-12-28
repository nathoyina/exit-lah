// Bugis's wording and map view for the shared walking UI.
import { createWalk } from '../station/walk.js';
import { plan } from './map.js';
import { goals, EXIT_NAMES } from './scene.js';

const HALLS = { ewl: 'East West Line', dtl: 'Downtown Line' };

// The halls have separate gates, so exits on the other line's side mean tapping out
// and taking the walkway between them.
export function transfer(route) {
  const from = plan.zoneAt(route[0]), to = plan.zoneAt(route.at(-1));
  if (!HALLS[to] || from === to) return null;
  return {
    cue: `Tap out, then take the walkway to the ${HALLS[to]} side for`,
    step: `Tap out, then take the walkway past the shops to the ${HALLS[to]} side. Look for`,
  };
}

export const bugisWalk = () => createWalk({
  plan, goals, exitNames: EXIT_NAMES, store: 'bugis-line', transfer,
  lines: [['EW12', 'East West', '#038153'], ['DT14', 'Downtown', '#0052bf']],
  lineNames: { EW12: 'East West', DT14: 'Downtown' },
  platforms: {
    EW12: 'From the East West Line platform at B2, go up to the ticket concourse at B1.',
    DT14: 'From the Downtown Line platform at B5, go up to the ticket concourse at B2.',
  },
  overview: {
    scale: 1.45, centre: [-22, 14], paid: { EW12: '#d9f0e3', DT14: '#d9e5fa' },
    labels: [['EW12', -68, 102, '#038153'], ['DT14', 40, -57, '#0052bf']],
  },
  sources: ' · <a target="_blank" rel="noopener" href="https://www.lta.gov.sg/map/mrt/EWL/EW12-DT14.html">LTA exit directory</a> · <a target="_blank" rel="noopener" href="https://www.sbstransit.com.sg/Service/TrainInformation?Station=BGS&amp;TrainLine=DTL">SBS Transit locality map</a>',
  accuracy: 'Exit positions come from LTA. The station outline, including the walkway between the two lines, comes from OpenStreetMap at true scale and direction. Fare gates, escalators, columns, shops, signs and all colours are our guess, as we had no photos to work from. The short passages to Exits B, C, D, F and G are inferred, and the far ends of both halls are closed off. All levels are drawn on one floor. The transfer link at B3, inside the gates, is not shown.',
});
