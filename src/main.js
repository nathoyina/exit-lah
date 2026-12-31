/* global $, stations, station, cam, route, boot */
import './style.css';
import { createView } from './render/view.js';
import { createClassic } from './render/classic.js';
import { createOrchard } from './orchard/scene.js';
import { orchardWalk } from './orchard/walk.js';
import { createDhoby } from './dhoby/scene.js';
import { dhobyWalk } from './dhoby/walk.js';
import { createBugis } from './bugis/scene.js';
import { bugisWalk } from './bugis/walk.js';
import { createBayfront } from './bayfront/scene.js';
import { bayfrontWalk } from './bayfront/walk.js';
import { createChinatown } from './chinatown/scene.js';
import { chinatownWalk } from './chinatown/walk.js';
import { createBuona } from './buona/scene.js';
import { buonaWalk } from './buona/walk.js';
import { createJurong } from './jurong/scene.js';
import { jurongWalk } from './jurong/walk.js';
import { finder } from './finder.js';
import { voice } from './voice.js';

window.finder = finder;
window.voice = voice;
// Every station with a 3D walk is drawn from real geometry.
const mapped = { Orchard: [orchardWalk, createOrchard], 'Dhoby Ghaut': [dhobyWalk, createDhoby], Bugis: [bugisWalk, createBugis], Bayfront: [bayfrontWalk, createBayfront], Chinatown: [chinatownWalk, createChinatown], 'Buona Vista': [buonaWalk, createBuona], 'Jurong East': [jurongWalk, createJurong] };
for (const s of stations) if (mapped[s.name]) s.ext = mapped[s.name][0]();

let view = null;
try {
  view = createView($('#gl'));
} catch (e) {
  console.warn('WebGL 2 is unavailable, using the simple renderer', e);
  document.body.classList.add('flat');
}

if (view) {
  const worlds = {};
  let target = '1', drawn = null, last = 0;
  const world = key => (worlds[key] ||= key === 'classic' ? createClassic() : mapped[key][1]());
  for (const s of stations) s.ext?.connect({
    route: r => world(s.name).setRoute(r),
    target: code => { target = code; world(s.name).setTarget(code); },
  });
  window.view3d = () => {
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000), current = world(station.ext ? station.name : 'classic');
    last = now;
    if (view.content !== current) { current.enter(); view.show(current); drawn = null; }
    if (!station.ext && drawn !== route) { current.setRoute(route); drawn = route; }
    view.frame(cam, now, dt);
  };
  $('#gl').addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); });
  Object.assign(window.view3d, { view, worlds, target: () => target });
}

boot();
finder.load();
