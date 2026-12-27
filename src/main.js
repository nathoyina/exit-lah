/* global $, stations, station, cam, route, boot */
import './style.css';
import { createView } from './render/view.js';
import { createClassic } from './render/classic.js';
import { createOrchard } from './orchard/scene.js';
import { orchardWalk } from './orchard/walk.js';
import { finder } from './finder.js';

window.finder = finder;
const orchard = stations[3];
orchard.ext = orchardWalk();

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
  const world = key => (worlds[key] ||= key === 'orchard' ? createOrchard() : createClassic());
  orchard.ext.connect({
    route: r => world('orchard').setRoute(r),
    target: code => { target = code; world('orchard').setTarget(code); },
  });
  window.view3d = () => {
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000), current = world(station.ext ? 'orchard' : 'classic');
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
