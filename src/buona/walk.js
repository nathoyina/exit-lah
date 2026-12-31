// Buona Vista's wording and map view for the shared walking UI.
import { createWalk } from '../station/walk.js';
import { plan } from './map.js';
import { goals, EXIT_NAMES } from './scene.js';

const circleSide = code => 'CD'.includes(code);

// Exits C and D are on the Circle Line side, which East West Line riders reach inside
// the gates, so those walks start at the Circle Line gates.
export const startFor = (line, code) => (line === 'EW21' && circleSide(code) ? 'CC22' : line);

export function firstStep(line, code) {
  return startFor(line, code) === line ? '' : 'From the platform at Level 4, follow the Circle Line transfer signs down to the Circle Line ticket concourse at B1. Do not tap out before that.';
}

export function transfer(route, line) {
  const from = plan.zoneAt(route[0]), to = ['ewl', 'bridge'].includes(plan.zoneAt(route.at(-1))) ? 'ewl' : 'ccl';
  if (from !== to) {
    const way = `Tap out, then take the covered walkway to the ${to === 'ewl' ? 'East West' : 'Circle'} Line side`;
    return { cue: `${way} for`, step: `${way}. Look for` };
  }
  if (line !== 'EW21' || from !== 'ccl') return null;
  return { cue: 'Follow the Circle Line transfer signs, then tap out for', step: 'Tap out there and look for' };
}

export const buonaWalk = () => createWalk({
  plan, goals, exitNames: EXIT_NAMES, store: 'buona-line', transfer, startFor, firstStep, level: 'Both halls',
  lines: [['EW21', 'East West', '#038153'], ['CC22', 'Circle', '#ffb720']],
  lineNames: { EW21: 'East West', CC22: 'Circle' },
  startNames: { EW21: 'East West Line gates', CC22: 'Circle Line gates' },
  platforms: {
    EW21: 'From the East West Line platform at Level 4, go down to the ticket concourse at Level 3.',
    CC22: 'From the Circle Line platform, go up to the ticket concourse at B1.',
  },
  overview: {
    scale: 2.3, centre: [2, -10], paid: { EW21: '#d9f0e3', CC22: '#fde8c8' },
    labels: [['EW21', -55, 40, '#038153'], ['CC22', 10, -41, '#ffb720']],
  },
  sources: ' · <a target="_blank" rel="noopener" href="https://www.lta.gov.sg/map/mrt/CCL/CC22-EW21.html">LTA exit directory</a>',
  accuracy: 'Exit positions come from LTA, except Exit B, which is placed at the far end of its footbridge. The outline of both halls, the covered walkway to Exit C and the footbridge come from OpenStreetMap, at true scale and direction. Fare gates, escalators, columns, signs, finishes, the edges of staff areas and the stairs from the Circle Line hall to Exit C are our estimate. The East West hall is at Level 3 and the Circle Line hall is at B1, but both are drawn on one floor. The transfer link inside the gates is not shown.',
});
