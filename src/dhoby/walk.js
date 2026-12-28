// Dhoby Ghaut's wording and map view for the shared walking UI.
import { along, pathLength } from '../station/plan.js';
import { createWalk } from '../station/walk.js';
import { plan } from './map.js';
import { goals, EXIT_NAMES } from './scene.js';

const HALLS = { nsl: 'North South Line', nel: 'North East Line' };

// The hall whose gates a route leaves through.
export function tapOutHall(route) {
  for (let d = 0, end = pathLength(route); d < end; d += 0.5) {
    const at = along(route, d);
    if (!plan.isPaid(at)) return plan.zoneAt(at);
  }
  return null;
}

// All three lines join inside the gates, so some exits are best reached by
// crossing the transfer link before tapping out.
function transfer(route) {
  const hall = tapOutHall(route);
  if (!HALLS[hall] || plan.zoneAt(route[0]) === hall) return null;
  return {
    cue: `Stay inside the gates and take the transfer link to the ${HALLS[hall]} side. Tap out there for`,
    step: `Stay inside the gates and take the transfer link to the ${HALLS[hall]} side. Tap out there and look for`,
  };
}

export const dhobyWalk = () => createWalk({
  plan, goals, exitNames: EXIT_NAMES, store: 'dhoby-line', transfer, startsAt: 'top of the escalators at B2',
  lines: [['NS24', 'North South', '#d42e12'], ['NE6', 'North East', '#80319e'], ['CC1', 'Circle', '#ffb720']],
  lineNames: { NS24: 'North South', NE6: 'North East', CC1: 'Circle' },
  platforms: {
    NS24: 'From the North South Line platform at B3, go up to the ticket concourse at B2.',
    NE6: 'From the North East Line platform at B5, go up through the B3 transfer hall to the ticket concourse at B2.',
    CC1: 'From the Circle Line platform at B4, go up to the transfer link at B2. You are still inside the fare gates.',
  },
  overview: {
    scale: 1.45, centre: [38, -28], paid: { paid: '#fbe6d2' },
    labels: [['NS24', 57, -87, '#d42e12'], ['NE6', -10, 14, '#80319e'], ['CC1', 45, -36, '#ffb720']],
  },
  sources: ' · <a target="_blank" rel="noopener" href="https://www.lta.gov.sg/map/mrt/NSL/NS24-NE6-CC1.html">LTA exit directory</a> · <a target="_blank" rel="noopener" href="https://www.sbstransit.com.sg/Service/TrainInformation?Station=DBG&amp;TrainLine=NEL">SBS Transit locality map</a>',
  accuracy: 'Exit positions come from LTA. The station outline, the B1 linkway, the transfer link and the escalators near the North East Line gates come from OpenStreetMap, at true scale and direction. Fare gates, columns, the other escalators, shops, signs and finishes are our estimate from photos. The inside of the North South Line hall and the short passage to Exit B are inferred. B1 and B2 are drawn on one floor, and the B3 to B5 levels are not shown.',
});
