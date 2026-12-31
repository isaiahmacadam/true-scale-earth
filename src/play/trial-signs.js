// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Temporary, depth-tested directions. Nothing is added to the tiles or their collisions.
import * as T from 'three';
import { Kit, kitMaterial } from '../world/kit.js';
import { THINGS, Print, lettering } from '../world/raceway.js';

const LOOK = { blue: 0x2aa8f2, edge: 0x0b2a3c, dark: 0x10202a, white: 0xf4f7f6, amber: 0xffb000, red: 0xe5344b,
  width: .35, border: .06, ahead: 90, near: 6, above: .03, night: .55, reach: 35 };
const { blue, edge, dark, white, amber, red, width, border, ahead, near, above, night, reach } = LOOK;
const colours = [blue, edge, dark, white, amber, red].map(c => new T.Color(c));
const [route, outline, ink, paper, warn, stop] = colours;
const warning = Array.from({ length: 101 }, (_, i) => i < 40 ? route.clone().lerp(warn, i / 40) : warn.clone().lerp(stop, (i - 40) / 60));
const meter = warning.map(c => '#' + c.getHexString());
export const tint = danger => meter[Math.max(40, Math.round(100 * danger))];

// Same tile-local cells and addresses as the road paint drawing in city/markings.
function paint(city, x, y, z, visit) {
  const { grid, extent, tile } = city.man, [X, Y] = grid || extent;
  const i = Math.floor((x - X) / tile), j = Math.floor((y - Y) / tile);
  const ground = city.tiles.get(i + '_' + j)?.group.userData.ground;
  const data = ground?.strokes ?? ground?.drawing?.data;
  if (!data) return false;
  x -= X + i * tile; y -= Y + j * tile;
  const cell = data[Math.floor(y / 4) * 100 + Math.floor(x / 4)], n = cell & 255, from = (cell >> 8) * 4;
  for (let k = 0; k < n; k++) {
    const a = n === 1 ? from : data[from + k] * 4;
    if (Math.abs(z - data[a + 7]) <= 2 && visit(data, a, data[a + 6] & 15, x - data[a], y - data[a + 1])) return true;
  }
  return false;
}

// Read the nearest parallel boundaries in the rider's direction. Bridge the
// short gaps between yellow dashes, never a crossing or a different deck.
export function lane(city, p) {
  let yellow = -Infinity, white = Infinity;
  const line = (data, a, kind, x, y) => {
    if (kind > 1 || data[a + 5] > .12) return;
    const u = data[a + 2], v = data[a + 3], cos = p.dx * u + p.dy * v;
    if (Math.abs(cos) < .94) return;
    const d = (y * u - x * v) / cos;
    if (Math.abs((x + p.dy * d) * u + (y - p.dx * d) * v) > data[a + 4] + (kind ? 1.5 : .15)) return;
    if (kind === 1 && d <= 0 && d >= -3) yellow = Math.max(yellow, d);
    if (kind === 0 && d >= -.6 && d <= 3) white = Math.min(white, d);
  };
  paint(city, p.x, p.y, p.z, line);
  if (!Number.isFinite(yellow)) paint(city, p.x - p.dy * 2, p.y + p.dx * 2, p.z, (data, a, k, x, y) => line(data, a, k, x + p.dy * 2, y - p.dx * 2));
  if (!Number.isFinite(white)) paint(city, p.x + p.dy * 2, p.y - p.dx * 2, p.z, (data, a, k, x, y) => line(data, a, k, x - p.dy * 2, y + p.dx * 2));
  if (white - yellow < 1.2 || white - yellow > 3.5) return 0;
  return (white + yellow) / 2;
}

export function painted(city, start, end, half) {
  const ex = (end.x - start.x) / 2, ey = (end.y - start.y) / 2;
  return paint(city, start.x + ex, start.y + ey, (start.z + end.z) / 2, (data, a, kind, dx, dy) => {
    if (kind === 8) { // an arrowhead has its three corners here: stay clear of the box round them
      const x = data[a] + dx, y = data[a + 1] + dy, clear = (c, e, i) => {
        const p = [data[a + i], data[a + i + 2], data[a + i + 4]], pad = half + .5 + Math.abs(e);
        return c < Math.min(...p) - pad || c > Math.max(...p) + pad;
      };
      return !clear(x, ex, 0) && !clear(y, ey, 1);
    }
    if (kind !== 0 && kind !== 1 && kind !== 5 && kind !== 6) return false;
    const u = data[a + 2], v = data[a + 3];
    // Check the whole segment in the stroke's axes, including the outer
    // border. Leave 30 cm beside lines and 50 cm around symbols.
    const pad = half + (kind <= 1 && data[a + 5] < .25 ? .3 : .5);
    const cap = data[a + 6] & 192 ? data[a + 5] : 0;
    return Math.abs(dx * u + dy * v) < data[a + 4] + cap + pad + Math.abs(ex * u + ey * v) &&
        Math.abs(dx * v - dy * u) < data[a + 5] + pad + Math.abs(ex * v - ey * u);
  });
}

export const HALF = width / 2 + border;        // m from the middle of the blue line to its edge
// The blue line at metre m: its middle, its direction, and how it tilts to lie on the ground below both edges.
// The wheels' ground has a curb as low as the street. Its stone is up to 40 cm wide, so where a curb goes up
// within the metre ahead or behind, or between the two edges, the line lies as high as its top.
export function band(city, terrain, course, m, z) {
  const a = course.drawn(m - 1), b = course.drawn(m + 1), angle = Math.atan2(b.y - a.y, b.x - a.x);
  const p = { ...course.drawn(m), dx: Math.cos(angle), dy: Math.sin(angle), z }, over = course.beside(m) === undefined ? lane(city, p) : 0;
  p.x += p.dy * over; p.y -= p.dx * over;
  const ground = (s, t) => terrain.surface(p.x + s * p.dy + t * p.dx, p.y - s * p.dx + t * p.dy, z + .7);
  const left = ground(-HALF, 0), middle = ground(0, 0), right = ground(HALF, 0), top = Math.max(ground(0, -1), ground(0, 1));
  const curb = Math.abs(right - left) > .08;
  p.tilt = curb ? 0 : (right - left) / 2 / HALF;
  p.z = Math.max(middle, curb ? Math.max(left, right) : (left + right) / 2, top > middle + .08 ? top : -Infinity) + above;
  return p;
}

export function signs({ scene, terrain, rider, skyline, city, U }, course) {
  const vertices = 3 * 2000;
  const geometry = new T.BufferGeometry(), positions = new T.BufferAttribute(new Float32Array(vertices * 3), 3), colours = new T.BufferAttribute(new Float32Array(vertices * 4), 4);
  geometry.setAttribute('position', positions.setUsage(T.DynamicDrawUsage));
  geometry.setAttribute('color', colours.setUsage(T.DynamicDrawUsage));
  // The blue line fades away in front of the rider. The shader does it from where the rider is in every picture, because
  // the shapes are only made anew after 2 m, and the place along the route jumps by up to 4 m where it bends.
  const fading = new T.BufferAttribute(new Uint8Array(vertices), 1), place = { value: new T.Vector2() };
  geometry.setAttribute('fading', fading.setUsage(T.DynamicDrawUsage));
  const options = { transparent: true, depthWrite: false, fog: false, toneMapped: false, side: T.DoubleSide, forceSinglePass: true };
  const material = new T.MeshBasicMaterial({ ...options, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1 });
  material.onBeforeCompile = shader => {
    shader.uniforms.uPlace = place;
    shader.vertexShader = 'attribute float fading; varying vec3 vPlace;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace = vec3(position.x, -position.z, fading);');
    shader.fragmentShader = 'uniform vec2 uPlace; varying vec3 vPlace;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>\nif (vPlace.z > .5) diffuseColor.a *= smoothstep(${near.toFixed(1)}, ${(near * 2).toFixed(1)}, distance(vPlace.xy, uPlace));`);
  };
  const mesh = new T.Mesh(geometry, material); mesh.frustumCulled = false; scene.add(mesh);
  const look = lettering({ name: course.title, colour: '#12618F', trial: true });
  const frame = new T.Mesh(undefined, kitMaterial({ key: 'course' }));
  const sign = new T.Mesh(undefined, new T.MeshBasicMaterial({ map: look.map, fog: false, toneMapped: false }));
  frame.visible = sign.visible = false; scene.add(frame, sign);
  let built, budget, lastTurn, lastAlpha;
  let fade = 0, count, lastX = Infinity, lastY = Infinity, lastGate, danger, lastLight;
  function vertex(p, c, alpha) {
    positions.setXYZ(count, p.x, p.z, -p.y); fading.setX(count, fade); colours.setXYZW(count++, c.r, c.g, c.b, alpha);
  }
  function quad(a, b, c, d, colour, opacity) {
    if (count + 6 > budget) return;
    vertex(a, colour, opacity); vertex(b, colour, opacity); vertex(c, colour, opacity);
    vertex(c, colour, opacity); vertex(d, colour, opacity); vertex(a, colour, opacity);
  }
  // Sideways is positive to the rider's right. World north is negative scene Z.
  const at = (p, side, forward = 0, height = 0) => ({ x: p.x + side * p.dy + forward * p.dx, y: p.y - side * p.dx + forward * p.dy, z: p.z + side * (p.tilt || 0) + height });
  function ground(p, z) {
    p.z = terrain.surface(p.x, p.y, z + .7) + above;
    return p;
  }
  function arch(g) {
    const p = ground({ ...g }, rider.z), w = g.width / 2 + .9;
    if (built !== g) {
      const kit = new Kit(), print = new Print(look.at);
      const low = (x, z) => terrain.surface(g.x + x * g.dx + z * g.dy, g.y + x * g.dy - z * g.dx, p.z + 1) - p.z;
      // Rod ends meet inside the truss. Keep them open and never register the feet as walls.
      const truss = { box: (...a) => kit.box(...a), rod: (...a) => kit.rod(...a, true) };
      THINGS.arch(truss, print, { half: w, key: g === course.arch ? 'start' : 'finish', low, solid() {} });
      frame.geometry.dispose(); sign.geometry.dispose();
      frame.geometry = kit.build(); sign.geometry = print.build();
      for (const o of [frame, sign]) {
        o.position.set(g.x, p.z, -g.y); o.rotation.y = Math.atan2(g.dy, g.dx);
      }
      built = g;
    }
    frame.visible = sign.visible = true;
    budget -= frame.geometry.index.count + sign.geometry.attributes.position.count;
    // The two feet can stand at different heights. Share each edge
    // between adjacent squares and sample the ground once per corner.
    const n = Math.floor(w / .4);
    let left;
    for (let i = -n; i <= n; i++) {
      const right = [-.4, 0, .4].map(y => ground(at(p, i * .4, y), p.z));
      if (left) for (let j = 0; j < 2; j++) quad(left[j], right[j], right[j + 1], left[j + 1], (i + j) % 2 ? paper : ink, .7);
      left = right;
    }
  }
  function turn({ m, side }, point, alpha) {
    const p = ground(point, rider.z), face = course.gate(Math.max(course.start.m, m - 6));
    const x = p.x - rider.x, y = p.y - rider.y;
    const angle = Math.atan2(y * face.dx - x * face.dy, x * face.dx + y * face.dy);
    const yaw = Math.atan2(face.dy, face.dx) + Math.max(-Math.PI / 3, Math.min(Math.PI / 3, angle));
    p.dx = Math.cos(yaw); p.dy = Math.sin(yaw);
    for (const s of [-.9, 0, .9]) for (const up of [-.6, .6]) for (const b of [border, 0]) {
      const a = s + side * .24, tip = s - side * .22;
      const point = (x, h) => at(p, x, b, 1.6 + h);
      quad(point(a - .13 - b, up), point(a + .13 + b, up), point(tip + .13 + b, 0), point(tip - .13 - b, 0), b ? outline : route, alpha);
    }
  }
  function strip(a, b, width, colour, opacity, offset = 0) {
    quad(at(a, offset - width / 2), at(a, offset + width / 2), at(b, offset + width / 2), at(b, offset - width / 2), colour, opacity);
  }
  function arrow(p, alpha) {
    // Inset both arms by 30 cm measured perpendicular to their edges.
    const half = .35, length = 2.4, inset = .3 * Math.hypot(length, half);
    const tail = at(p, 0, -length / 2), tip = at(p, 0, length / 2);
    if (painted(city, tail, p, half) || painted(city, p, tip, half)) return;
    const onPath = (x, y) => {
      const q = ground(at(p, x, y), p.z);
      q.z += .01;
      return q;
    };
    const front = onPath(0, length / 2), inner = onPath(0, length / 2 - inset / half);
    for (const s of [-1, 1]) quad(onPath(s * half, -length / 2), onPath(s * (half - inset / length), -length / 2), inner, front, route, .85 * alpha);
  }
  // Five heights and the paint for each metre are too much for every picture, and they stay the same until new ground
  // comes. A point that was worked out from another height, on a bridge or under it, is worked out again.
  const points = new Map(); let known;
  function point(m, z) {
    let p = points.get(m);
    if (!p || Math.abs(p.from - z) > .5) points.set(m, p = Object.assign(band(city, terrain, course, m, z), { from: z }));
    return p;
  }
  function ribbon(t) {
    const now = [city.floors, terrain.built.length, terrain.floors.length].join();
    if (known !== now) { points.clear(); known = now; }
    let prev, z = rider.z;
    fade = 1;
    for (let m = Math.ceil(t.along); m <= Math.min(t.along + ahead, course.finish.m - 1); m++) {
      if (Math.abs(m - course.arch.m) < 1) { prev = null; continue; } // leave the start squares clear
      const alpha = Math.min(1, (t.along + ahead - m) / 20);
      const p = point(m, z);
      z = p.z;
      if (prev && Math.hypot(p.x - prev.x, p.y - prev.y) < 1.25 && !painted(city, prev, p, HALF)) {
        strip(prev, p, width, route, .45 * alpha);
        for (const s of [-1, 1]) strip(prev, p, border, outline, .45 * alpha, s * (width + border) / 2);
        if (!(m % 8) || !(m % 4) && course.turns.some(q => q.m >= m && q.m < m + 40)) arrow(p, alpha);
      }
      prev = p;
    }
    fade = 0;
  }
  function back(t, p) {
    const length = Math.hypot(p.x - rider.x, p.y - rider.y);
    // An odd number of intervals puts the last dash on the target.
    const n = Math.ceil(length / (t.danger ? .5 : 1)) | 1, a = Math.atan2(p.y - rider.y, p.x - rider.x);
    let prev;
    for (let i = 0; i <= n; i++) {
      const u = i / n, v = 2 * u * (1 - u) * length * .3;
      const q = ground({ x: rider.x + (p.x - rider.x) * u + v * (Math.cos(a) - t.next.dx),
        y: rider.y + (p.y - rider.y) * u + v * (Math.sin(a) - t.next.dy), dx: Math.cos(a), dy: Math.sin(a) }, prev?.z ?? rider.z);
      if (i % 2 && u * length >= near) strip(prev, q, width, warning[Math.round(t.danger * 100)], .85);
      prev = q;
    }
  }
  function limit(t) {
    const g = course.gate(t.along), side = Math.sign((rider.x - g.x) * g.dy - (rider.y - g.y) * g.dx) || 1;
    const h = .3 + .6 * t.danger, colour = warning[Math.max(40, Math.round(t.danger * 100))];
    let prev;
    for (let i = -reach; i <= reach; i += .5) {
      const m = t.along + i;
      if (m < course.start.m || m > course.finish.m) continue;
      const q = course.gate(m), p = ground(at(q, side * course.radius(m)), prev?.z ?? rider.z);
      if (p.z <= skyline.sea || skyline.pond(p.x, p.y, p.z) != null || t.edge(p.x, p.y).margin > .5) { prev = null; continue; }
      p.dx = q.dx; p.dy = q.dy;
      if (prev && Math.hypot(p.x - prev.x, p.y - prev.y) < 2) {
        const opacity = .85 * Math.min(1, t.danger * 2, (reach - Math.abs(i)) / 10);
        strip(prev, p, .15, colour, opacity);
        quad(prev, at(prev, 0, .25), at(prev, 0, .25 + h, h), at(prev, 0, h, h), colour, opacity);
      }
      prev = p;
    }
  }
  return {
    update(t) {
      place.value.set(rider.x, rider.y);
      // A change of sign or a crossing of the 8 m threshold cannot wait
      // for the next two-metre redraw.
      const next = t.offPath || t.along <= course.arch.m ? null : course.turns.find(q => q.m > t.along && q.m - t.along <= ahead);
      const point = next && at(course.gate(next.m + 3), next.side * 4);
      const distance = point && Math.hypot(point.x - rider.x, point.y - rider.y);
      const alpha = distance > 15 && distance <= ahead ? Math.min(1, (distance - 15) / 5) : 0;
      if (lastTurn === next && lastAlpha === alpha && lastLight === U.uNight.value && Math.hypot(lastX - rider.x, lastY - rider.y) < 2 && lastGate === t.index && Math.abs(t.danger - danger) < .05 && !!danger === !!t.danger) return;
      lastTurn = next; lastAlpha = alpha; lastX = rider.x; lastY = rider.y; lastGate = t.index; danger = t.danger;
      count = 0; budget = vertices;
      lastLight = U.uNight.value;
      const light = 1 - lastLight * (1 - night);
      material.color.setScalar(light);
      sign.material.color.setScalar(Math.max(night, light));
      frame.visible = sign.visible = false;
      if (t.along - course.arch.m < Math.min(10, t.remaining)) arch(course.arch);
      else if (t.remaining < ahead) arch(course.finish);
      const lead = t.lead();
      if (lead) back(t, lead);
      else {
        if (alpha) turn(next, point, alpha);
        ribbon(t);
      }
      if (danger) limit(t);
      geometry.setDrawRange(0, count);
      positions.needsUpdate = colours.needsUpdate = fading.needsUpdate = true;
    },
    // Keep the normal rider camera throughout the countdown and Go.
    view() {},
    close() {
      for (const o of [mesh, frame, sign]) { scene.remove(o); o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); }
    },
  };
}
