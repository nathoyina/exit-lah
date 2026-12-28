// Chinatown's wording and map view for the shared walking UI.
/* global emblem, symbols */
import { createWalk } from '../station/walk.js';
import { plan } from './map.js';
import { goals, EXIT_NAMES } from './scene.js';

const DIAGRAMS = 'https://cdn.dementia.org.sg/uploads/2026/11/DSG-Find-Your-Way-Documentation-Nov-2026.pdf#page=45';
const downtown = code => 'FGH'.includes(code);

// Which gates a walk starts from. The Downtown Line gates reach from wall to wall, so
// F and H are only reached from inside them, and Platform D has gates of its own.
export function startFor(line, code, train) {
  if (line === 'NE4') return 'FH'.includes(code) ? 'DT19' : 'NE4';
  return train === 'D' && !downtown(code) ? 'PD' : 'DT19';
}

export function firstStep(line, code, train) {
  const from = startFor(line, code, train);
  if (line === 'NE4') {
    return from === 'NE4' ? 'From Platform A or B, go up to the North East Line concourse at B1.'
      : 'Stay inside the gates. Follow the Downtown Line transfer signs, then go up to the Downtown Line concourse at B1.';
  }
  if (from === 'PD') return 'From Platform D, take the paid link to the gates at the North East Line concourse. It is on the same level.';
  return `From ${train ? `Platform ${train}` : 'your platform'} at B2, go up to the Downtown Line concourse at B1.`;
}

export function transfer(route) {
  const from = plan.zoneAt(route[0]), to = plan.zoneAt(route.at(-1));
  if (from === to) return null;
  const line = to === 'dtl' ? 'Downtown Line' : 'North East Line';
  return { cue: `Tap out, then take the link to the ${line} side for`, step: `Tap out, then take the public link between Exits E and G to the ${line} side. Look for` };
}

export const chinatownWalk = () => createWalk({
  plan, goals, exitNames: EXIT_NAMES, store: 'chinatown-line', transfer, startFor, firstStep,
  lines: [['NE4', 'North East', '#80319e'], ['DT19', 'Downtown', '#084fc5']],
  lineNames: { NE4: 'North East', DT19: 'Downtown' },
  trains: {
    DT19: {
      intro: 'Choose the previous stop on your Downtown Line train.',
      options: [['C', 'From Fort Canning', 'Platform C · Towards Bukit Panjang'], ['D', 'From Telok Ayer', 'Platform D · Towards Sungei Bedok'], ['', 'Not sure', 'Starts at the Downtown Line concourse']],
      note: 'Platform D has its own gates into the North East Line hall. They are quicker for Exits A, C, D and E.',
    },
  },
  startNames: { NE4: 'North East Line gates', DT19: 'Downtown Line gates', PD: 'Platform D gates' },
  // The pictures on the station's floor and wall signs.
  picture: code => symbols[code]?.[0],
  drawPicture: (g, code, x, y, r) => emblem(g, code, x, y, r),
  tag: code => `${downtown(code) ? 'DT19' : 'NE4'}${symbols[code] ? ` · ${symbols[code][0]}` : ''}`,
  overview: {
    scale: 1.12, centre: [46, -12], paid: { NE4: '#eadcf2', DT19: '#d9e5fa', PD: '#d9e5fa' },
    labels: [['NE4', -42, -30, '#80319e'], ['DT19', 74, -20, '#084fc5']],
  },
  sources: ` · <a target="_blank" rel="noopener" href="https://www.lta.gov.sg/map/mrt/NEL/NE4-DT19.html">LTA exit directory</a> · <a target="_blank" rel="noopener" href="${DIAGRAMS}">SBS Transit floor diagrams</a> · <a target="_blank" rel="noopener" href="https://www.sbstransit.com.sg/Service/TrainInformation?Station=CNT&amp;TrainLine=DTL">SBS Transit locality map</a>`,
  accuracy: 'Exits A to G are at LTA’s positions. The station outline and Exit H come from OpenStreetMap, at true scale and direction. Gates and service offices are placed from SBS Transit’s floor diagrams, which are not to scale. The picture signs are real, but where they sit on the floor is approximate. Finishes follow photos. Escalators, columns, the walls around the link between the halls, and the passages to Exits D and H are our estimate. Both halls are drawn on one floor, but the Downtown Line hall is really one storey higher, so expect stairs or escalators on the link. The paid transfer between platforms is not shown.',
});
