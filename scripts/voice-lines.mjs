// Every line the 3D walks can speak, found by taking each walk without a screen:
// all stations, arrival lines, train choices and destinations.
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { spokenCue } from '../src/voice.js';

const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');

// Just enough of the page for the walking UI to run.
function stubPage() {
  const node = () => new Proxy(function () {}, {
    get: (t, k) => (k === Symbol.toPrimitive ? () => '' : k in t && k !== 'length' && k !== 'name' ? t[k] : (t[k] = k === 'width' || k === 'height' ? 100 : node())),
    set: (t, k, v) => { t[k] = v; return true; },
    apply: () => node(),
  });
  const nodes = {}, nothing = () => {};
  const store = new Map();
  Object.assign(globalThis, {
    $: s => (nodes[s] ||= node()),
    sessionStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    document: { querySelectorAll: () => [], createElement: node },
    setLines: nothing, action: nothing, beep: nothing, steps: nothing, label: nothing, dot: nothing, openBox: nothing,
    emblem: nothing, badge: () => '', codes: () => '', choose: nothing, needsRestart: () => false, modal: { close: nothing },
    cam: { x: 0, y: 1.56, z: 0, a: 0, p: 0 }, route: [], walk: false, paused: false, arrived: false, dirty: false, wasPaid: true,
  });
  globalThis.window = globalThis;
  return store;
}

// Calls visit for every different walk, with the page's globals set up for it.
export async function eachWalk(visit) {
  const store = stubPage();
  const classic = `${await read('public/classic/data.js')}\n;globalThis.stations = stations;`;
  vm.runInThisContext(`(() => {${classic}})()`);
  const signs = await read('public/classic/chinatown.js');
  const symbols = /(?:const|let|var)\s+symbols\s*=\s*(\{[\s\S]*?\})\s*[;,\n]/.exec(signs);
  if (symbols) globalThis.symbols = vm.runInThisContext(`(${symbols[1]})`);

  const walks = {
    Orchard: ['orchard', 'orchard-line', ['NS22', 'TE14']],
    'Dhoby Ghaut': ['dhoby', 'dhoby-line', ['NS24', 'NE6', 'CC1']],
    Bugis: ['bugis', 'bugis-line', ['EW12', 'DT14']],
    Bayfront: ['bayfront', 'bayfront-line', ['DT16', 'CC34']],
    Chinatown: ['chinatown', 'chinatown-line', ['NE4', 'DT19'], ['', 'C', 'D']],
    'Buona Vista': ['buona', 'buona-line', ['EW21', 'CC22']],
    'Jurong East': ['jurong', 'jurong-line', ['NS1', 'EW24']],
  };
  for (const [name, [folder, key, arrivals, trains = ['']]] of Object.entries(walks)) {
    const create = (await import(`../src/${folder}/walk.js`))[`${folder}Walk`];
    const { plan } = await import(`../src/${folder}/map.js`);
    const stop = stations.find(s => s.name === name);
    const places = [...stop.places, ...Object.keys(stop.exits).map(code => [`Exit ${code}`, code, '', ''])];
    for (const line of arrivals) for (const train of trains) {
      store.set(key, line); store.set(`${key}-train`, train);
      const ext = create(), done = new Set();
      for (const place of places) {
        const goal = `${ext.exitFor(place)} ${place[4]?.goal || ''}`;
        if (done.has(goal)) continue;
        done.add(goal);
        Object.assign(globalThis, { station: stop, dest: place, arrived: false, walk: true, paused: false, wasPaid: true });
        visit({ ext, plan, name: `${name}: ${line}${train} to ${place[0]}` });
      }
    }
  }
}

export async function walkLines() {
  const lines = new Set();
  await eachWalk(({ ext, plan, name }) => {
    window.voice = { cue: text => { const line = spokenCue(text); if (line) lines.add(line); } };
    ext.start();
    for (let i = 0; i < 20000 && !arrived; i++) { ext.step(0.15); ext.refresh(); }
    if (!arrived) throw new Error(`${name} never arrives`);
    ext.refresh();
    // With the joystick, people can also end up inside another line's gates.
    for (const [x, z] of Object.values(plan.starts)) {
      Object.assign(cam, { x, z }); arrived = false; ext.plan(); ext.refresh();
    }
  });
  return [...lines].sort();
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const lines = await walkLines();
  console.log(lines.join('\n'));
  console.log(`${lines.length} lines, ${lines.join('').length} characters`);
}
