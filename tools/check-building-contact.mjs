// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Approach each part from outside. Test the step that reaches the wall or roof, at both speeds.
// Counts are buildings with at least one missed contact, not crashes of a whole aircraft.
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js';
import { Homes } from '../src/city/homes.js';
import { inside } from '../src/city/land.js';
import { landOf } from './rock.mjs';
import { Solid } from '../src/world/solid.js';
import { Skyline } from '../src/world/skyline.js';
import { Shell } from '../src/world/skin.js';
import { Rider } from '../src/play/rider.js';
import { Float, photoSpace } from '../src/play/float.js';
import { PACE } from '../src/play/wings.js';
import { Quad, SPEED, BOOST } from '../src/play/quad.js';
import { solid } from '../src/play/contact.js';
import { VEHICLES } from '../src/play/vehicles.js';

export function* parts(d, id) {
  const a = d.roofs; let slot = 0;
  for (let i = 0; i < a.length; slot++) {
    const top = a[i++], n = a[i++], rings = [];
    for (let j = 0; j < n; j++) {
      const ring = [], m = a[i++];
      for (let k = 0; k < m; k++) ring.push([a[i++], a[i++]]);
      rings.push(ring);
    }
    const tri = a[i++]; i += tri * 9;
    const source = d.sources?.[slot], p = source?.p ?? slot;
    const mesh = (p - (d.pb?.length || 0)) * 5, b = d.pb && (mesh < 0 ? d.pb[p] : d.mb[mesh]);
    const low = d.pb ? (mesh < 0 ? d.pz[p * 2] : d.mb[mesh + 4]) / 100 - 20 : -Infinity;
    yield { rings: source?.wall ? [source.wall] : rings, top, low, hand: !d.pb, of: d.pb ? id + ':' + b : id, p, raised: d.pb && mesh < 0 && low >= d.bz[b * 4] / 100 - 18.5 };
  }
  if (d.sources && slot !== d.sources.length) throw new Error(id + ': roof and source counts differ');
}

// Prefer a long wall with open air outside and room for a contact inside. A courtyard is air too.
export function side(rings, accept, fraction = .5) {
  const ring = rings[0], within = (x, y) => inside(ring, x, y) && !rings.slice(1).some((r) => inside(r, x, y));
  let best = null;
  for (let i = 0; i < ring.length; i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[(i + 1) % ring.length], length = Math.hypot(bx - ax, by - ay);
    if (length < .1 || length <= (best?.length || 0)) continue;
    const x = ax + (bx - ax) * fraction, y = ay + (by - ay) * fraction, u = (ay - by) / length, v = (bx - ax) / length;
    for (const k of [1, -1]) {
      const c = u * k, s = v * k;
      if (!within(x + c * .15, y + s * .15) || within(x - c * .15, y - s * .15)) continue;
      if (accept && !accept(x, y, c, s)) continue;
      best = { x, y, c, s, length, deep: within(x + c, y + s) ? 1 : .15 }; break;
    }
  }
  return best;
}

export function survey(man, t, sky) {
  const rows = {}, buildings = new Set(), tried = new Set(), examples = {}, count = { parts: 0, models: 0, panels: 0, probes: 0 };
  function run(id, d) {
    // Count the source records independently so a missing collision list cannot hide a building.
    if (d.bstyle) for (let i = 0; i < d.bstyle.length; i++) buildings.add(id + ':' + i);
    if (!d.pb) {
      count.models++;
      d = { faces: d.faces, walls: Float32Array.from(d.walls), rails: Float32Array.from(d.rails), roofs: Float32Array.from(d.roofs) };
    }
    const city = new Solid(man), high = new Solid(man);
    for (const w of [city, high]) {
      w.decks = null;
      if (d.pb) w.wait({ id }, d);
      else { if (d.faces) w.addPanels(d.faces); w.addWalls(d.walls, 'model', 0); w.addWalls(d.rails, 'model', 2); w.addRoofs(d.roofs, 'model'); }
    }
    high.high = true;
    const camera = (Type, w) => new Type({ x: 0, y: 0, z: 3500, fov: 60 }, [0, 0, 0], photoSpace({ city: w, terrain: t, skyline: sky }));
    const photo = camera(Float, city), drone = camera(Quad, high);
    // A landmark can draw a facade without a matching roof. Check every standing panel
    // against the player's list, asking once per small square for all the heights there.
    if (d.faces?.length) {
      const cells = new Map(), f = d.faces;
      for (let i = 0; i < f.length; i += 6) {
        const x = Math.floor((f[i] + f[i + 2]) / 16) * 8 + 4, y = Math.floor((f[i + 1] + f[i + 3]) / 16) * 8 + 4;
        const key = x + ',' + y;
        if (!cells.has(key)) cells.set(key, { x, y, wanted: new Set() });
        cells.get(key).wanted.add(i); count.panels++;
      }
      for (const { x, y, wanted } of cells.values()) {
        for (const wall of photo.space.walls(x, y)) if (wall.of === f) wanted.delete(wall.i);
        if (wanted.size) throw new Error(`${id}: ${wanted.size} drawn panels missing near ${x}, ${y}`);
      }
    }
    const rider = new Rider(city, t), bird = new Rider(high, t);
    rider.sky = sky; rider.fl = {}; bird.on = true;
    // A second wall can move a circle sideways on the first step. Where the result
    // is in doubt, keep going from outside until it stops or crosses the face.
    function crosses(edge, step, move) {
      const { x, y, c, s, length } = edge;
      let a = x - c * 3, b = y - s * 3;
      for (let i = 0; i < 2 + 3 / step; i++) {
        const q = move(a + c * step, b + s * step, a, b);
        if (!q || (q[0] - a) * c + (q[1] - b) * s < 1e-5) return false;
        [a, b] = q;
        if (Math.abs((a - x) * s - (b - y) * c) > length / 2) return false;
        if ((a - x) * c + (b - y) * s > 0) return true;
      }
      return false;
    }
    function pushed(r, a, b, radius) {
      const [dx, dy] = r.collide(a, b, radius); return [a + dx, b + dy];
    }
    for (const part of parts(d, id)) {
      const { of, top, low, raised, hand, rings } = part;
      buildings.add(of); count.parts++;
      let edge = side(rings); if (!edge) continue;
      // On a steep street the long side can be buried. Try the downhill walls too.
      const street = (x, y, c, s) => Math.max(t.surface(x - c, y - s, low + 1.6), t.ground(x, y));
      if (!hand && top <= street(edge.x, edge.y, edge.c, edge.s) + 1) {
        const clear = (x, y, c, s) => top > street(x, y, c, s) + 1;
        edge = side(rings, clear) || side(rings, clear, .25) || side(rings, clear, .75) || edge;
      }
      const { x, y, c, s, deep } = edge, X = x + c * deep, Y = y + s * deep;
      const ground = street(x, y, c, s);
      const roof = city.roof(X, Y, top + .2), lip = Math.min(roof, city.roof(x + c * .01, y + s * .01, top + .2));
      if (!Number.isFinite(roof)) continue;
      const base = Math.max(ground, raised ? low : -Infinity);
      const note = (mode, missed, z, down = false) => {
        count.probes++; tried.add(of);
        const row = rows[mode] ||= { tried: new Set(), missed: new Set() }; row.tried.add(of);
        if (!missed) return;
        row.missed.add(of);
        const at = down ? [X, Y, z + 4] : [x - c * 3, y - s * 3, z], to = down ? [X, Y, z] : [x, y, z];
        const l = examples[mode] ||= []; if (l.length < 5 && !l.some((q) => q.of === of)) l.push({ of, p: part.p, at, to });
      };
      const prefix = hand ? 'model ' : '';
      // A roof on posts or a walkway is not a wall. Models name their walls separately.
      const wall = lip > base + .5 && (!hand || [...city.wallsNear(x, y)].some((w) => w.kind === 0 && w.top >= top - .1 && Math.hypot((w.ax + w.bx) / 2 - x, (w.ay + w.by) / 2 - y) < .02));
      // A short gap between two houses is not an approach. Check the starting circle before blaming either wall.
      function open(gap, z, reach) {
        const px = x - c * gap, py = y - s * gap;
        for (const w of high.wallsNear(px, py)) {
          if (w.top < z || w.bot > z) continue;
          const u = w.bx - w.ax, v = w.by - w.ay, t = Math.max(0, Math.min(1, ((px - w.ax) * u + (py - w.ay) * v) / (u * u + v * v || 1)));
          if (Math.hypot(px - w.ax - t * u, py - w.ay - t * v) < reach - .001) return false;
        }
        return true;
      }
      const under = city.roof(x - c, y - s, low + .2);
      const foot = raised ? Math.max(under, ground) : ground;
      if (wall && lip > foot + 1 && (!raised || Math.abs(foot - low) < .8)) {
        const place = raised && foot > ground + .5 ? 'roof' : 'street';
        Object.assign(rider, { floor: foot, z: foot, base: foot, on: place === 'roof' });
        for (const walk of [false, true]) for (const fast of [false, true]) {
          rider.walk = walk;
          const step = (walk ? fast ? 40 : 6 : fast ? 100 : 30) / 3.6 / 120;
          const gap = .34 - step * .75, [dx, dy] = rider.collide(x - c * gap, y - s * gap, .34);
          note(prefix + place + (walk ? ' foot' : ' wheels'), dx * c + dy * s > -1e-5 && open(.34, foot + 1, .34) && crosses(edge, step, (a, b) => pushed(rider, a, b, .34)), foot + 1.6);
        }
      }
      if (wall && lip > base + 1) for (const fraction of [.2, .55, .9]) {
        const z = base + .4 + (lip - base - .95) * fraction;
        for (const f of [photo, drone]) for (const fast of [false, true]) {
          const v = f === drone ? SPEED * (fast ? BOOST : 1) : f.speed({ swift: fast, fast: 1 }, z - ground);
          const step = Math.min(.2, v / 120), gap = f.room - step;
          f.x = x - c * f.room; f.y = y - s * f.room; f.one = f.way = step;
          const q = f.clear(x - c * gap, y - s * gap, z);
          const miss = q && (q[0] - x) * c + (q[1] - y) * s > -gap - 1e-5 && open(f.room, z, f.room);
          note(prefix + (f === drone ? 'drone' : 'photo'), miss && crosses(edge, step, (a, b, u, v) => {
            f.x = u; f.y = v; f.one = f.way = step; return f.clear(a, b, z);
          }), z);
        }
        for (const v of [PACE.glide, PACE.swoop]) {
          Object.assign(bird, { floor: z, z, base: z });
          const gap = .3 - v / 120, [dx, dy] = bird.collide(x - c * gap, y - s * gap, .3);
          // As in wings.js, a gull meeting a rising terrace steps onto it, and then
          // onto any roof within reach. Only crossing below the lip is a missed wall.
          const through = dx * c + dy * s > -1e-5 && open(.3, z, .3) && crosses(edge, v / 120, (a, b, u, v) => {
            bird.floor = t.surface(u, v, bird.z + .6);
            bird.z = Math.max(bird.z, bird.support(u, v));
            const q = pushed(bird, a, b, .3);
            bird.z = Math.max(bird.z, high.roof(q[0], q[1], bird.z + .36)); return q;
          });
          note(prefix + 'gull', through && bird.z < lip, z);
        }
        for (const mode of ['helicopter', 'seaplane']) {
          const spec = rider.spec = VEHICLES[mode];
          for (const v of [spec.cruise || spec.fast, spec.boost]) {
            const k = Math.min(deep, v / 120 * .8), px = x + c * k, py = y + s * k;
            const h = solid(rider, px, py, z, [c * v, s * v, 0]);
            note(prefix + mode + ' wall', !h || h.tree, z);
          }
        }
      }
      if (!(roof > ground + .5 && city.roof(X, Y, Infinity) <= roof + .01)) continue;
      // The rider, the walker and the gull use the same support on landing.
      Object.assign(bird, { z: roof + .1, floor: ground, base: ground });
      note(prefix + 'landing', bird.support(X, Y) < roof, roof, true);
      for (const f of [photo, drone]) for (const v of f === drone ? [SPEED, SPEED * BOOST] : [12, f.pace(roof - ground)]) {
        f.floor = ground;
        const step = Math.min(.2, v / 120), z = roof + .3 + step / 2, q = f.fits(X, Y, z, z - step);
        note(prefix + (f === drone ? 'drone roof' : 'photo roof'), q && q[0] < roof + .3 - 1e-5, roof, true);
      }
      for (const mode of ['helicopter', 'seaplane']) {
        rider.spec = VEHICLES[mode];
        for (const v of mode === 'helicopter' ? [6.8, 15] : [46, 146]) {
          const h = solid(rider, X, Y, roof - v / 240, [0, 0, -v]);
          note(prefix + mode + ' roof', !h || h.tree, roof, true);
        }
      }
    }
  }
  function report() {
    return { ...count, buildings: buildings.size, tried: tried.size, untested: [...buildings].filter((id) => !tried.has(id)), rows: Object.fromEntries(Object.entries(rows).map(([k, r]) => [k, [r.tried.size, r.missed.size]])), examples };
  }
  return { run, report };
}

export async function checkBuildingContact(city = 'vancouver') {
  // main.js starts the browser. Guard the handoff there as well as the geometry below.
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  if (!/faces\s*=\s*site\.exterior\(build\)/.test(main) || !/city\.addPanels\(faces\)/.test(main)) throw new Error('Landmarks must give their exterior panels to the city');
  const base = new URL('../public/data/' + city + '/', import.meta.url), man = JSON.parse(readFileSync(new URL('city.json', base)));
  const raw = (name) => { const b = gunzipSync(readFileSync(new URL(name, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
  const t = landOf(raw('terrain.bin'), man, base), sky = new Skyline(t, raw('maps.bin'), man, raw('far.bin')), scan = survey(man, t, sky);
  const homes = existsSync(new URL('homes.bin', base)) ? new Homes(raw('homes.bin')) : null, shops = raw('shops.bin');
  const { buildingsOf } = await import('../src/city/tile.worker.js');
  await globalThis.onmessage({ data: { init: { terrain: t.parts(), extent: man.extent, sea: man.seaLevel, shops } } });
  for (const [i, j] of man.tiles) {
    const id = i + '_' + j, d = raw('tiles/' + id + '.bin');
    if (!d.bstyle.length) continue;
    const sources = [], signs = shops.meta.tiles.includes(id) && raw('shops/' + id + '.bin');
    const { walls, raised, roofs } = buildingsOf(d, homes, signs, undefined, undefined, sources);
    scan.run(id, { ...d, sources, walls: Float32Array.from(walls), raised: Float32Array.from(raised), roofs: Float32Array.from(roofs), rails: [] });
  }
  for (const name of man.models || []) {
    const s = new Shell(t);
    s.faces = s.exterior((await import('../cities/' + city + '/models/' + name + '.js')).build);
    scan.run(name, s);
  }
  const result = scan.report();
  // Fewer means that walls no longer reach the player. Count again, building by building, when a model changes: the scooped tower lost 212 that lay double or stuck out.
  if (city === 'vancouver' && result.panels < 79732) throw new Error('Expected at least 79,732 standing panels, found ' + result.panels);
  return result;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await checkBuildingContact(process.argv[2]);
  if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(result, null, 2));
  console.log(result.probes, 'approaches,', result.panels, 'standing panels,', result.tried, 'of', result.buildings, 'buildings', result.rows);
  if (result.untested.length) console.log('No approach found for', result.untested);
  if (result.untested.length || Object.values(result.rows).some(([, n]) => n)) process.exitCode = 1;
}
