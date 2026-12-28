// Orchard's wording and map view for the shared walking UI.
import { createWalk } from '../station/walk.js';
import { plan } from './map.js';
import { goals, EXIT_NAMES } from './scene.js';

export const orchardWalk = () => createWalk({
  plan, goals, exitNames: EXIT_NAMES, store: 'orchard-line',
  lines: [['NS22', 'North South', '#d42e12'], ['TE14', 'Thomson', '#9d5b25']],
  lineNames: { NS22: 'North South', TE14: 'Thomson–East Coast' },
  platforms: {
    NS22: 'From Platform A or B, go up to the North South Line ticket concourse at B2.',
    TE14: 'From Platform C or D, go up to the Thomson–East Coast Line ticket concourse at B2.',
  },
  overview: {
    scale: 0.98, centre: [-12, -12], paid: { NS22: '#fbdcd7', TE14: '#efdfd2' },
    labels: [['NS22', 80, -20, '#d42e12'], ['TE14', -52, -150, '#8a4d1d']],
  },
  landmarks: {
    shaw: {
      name: 'Shaw House',
      guide: (at, code) => (plan.zoneAt(at) === 'shaw' || (plan.zoneAt(at) === 'underpass' && at[1] > 88)
        ? 'Stay underground in the Scotts underpass to Shaw House.'
        : `Follow Exit ${code}, but do not go up to the street.`),
      arrived: place => /Lido/.test(place) && 'Take the lift or escalators to Lido on Levels 5 and 6.',
      source: ' · <a target="_blank" rel="noopener" href="https://www.isetan.com.sg/store-information/">Isetan’s route to Shaw House</a>',
    },
  },
  accuracy: 'Exit positions come from LTA. Passages come from OpenStreetMap and are at true scale and direction, including the underpass to Shaw House. Passage widths, fare gates, columns, shops and finishes are our estimate from photos. The short passage to Exit 2 is inferred. All levels are drawn on one floor.',
});
