// Jurong East's wording and map view for the shared walking UI.
import { createWalk } from '../station/walk.js';
import { plan } from './map.js';
import { goals, EXIT_NAMES } from './scene.js';

export const jurongWalk = () => createWalk({
  plan, goals, exitNames: EXIT_NAMES, store: 'jurong-line', level: 'Level 2', startsAt: 'middle of the concourse',
  lines: [['NS1', 'North South', '#d42e12'], ['EW24', 'East West', '#038153']],
  lineNames: { NS1: 'North South', EW24: 'East West' },
  platforms: {
    NS1: 'From your North South Line platform, go down to the ticket concourse at Level 2. Both lines share it.',
    EW24: 'From your East West Line platform, go down to the ticket concourse at Level 2. Both lines share it.',
  },
  overview: {
    scale: 1.95, centre: [-14, 5], paid: { hall: '#fbe6d2' },
    labels: [['NS1', -19, -2, '#d42e12'], ['EW24', -1, -34, '#038153']],
  },
  sources: ' · <a target="_blank" rel="noopener" href="https://www.lta.gov.sg/map/mrt/EWL/EW24-NS1.html">LTA exit directory</a>',
  accuracy: 'Exit positions come from LTA. The station outline and the J-Walk decks to Westgate and JEM come from OpenStreetMap, at true scale and direction. Walks to Exits C and D continue past LTA’s points, along the deck to the mall. Fare gates, escalators, columns, signs, finishes and the edges of staff areas are our estimate. The walk is on Level 2. Exits A and B lead down to the street, but everything is drawn on one floor.',
});
