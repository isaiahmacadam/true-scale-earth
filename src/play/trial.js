// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A time trial follows one ordered line. Stops give a point index, name, width and
// optional metres forward on the line. Each leg and the full ride share checkpoints.
const distance = ([x, y], [u, v]) => Math.hypot(u - x, v - y);
export function courses({ id, name, version, line, radii, stride, checkpoint, stops, forks = [], narrow = [], guides = [], ribbon = {} }) {
  const at = [0];
  for (let i = 1; i < line.length; i++) at.push(at[i - 1] + distance(line[i - 1], line[i]));
  function radius(m) {
    const f = m / stride, i = Math.floor(f);
    return radii[i] + ((radii[i + 1] ?? radii[i]) - radii[i]) * (f - i);
  }
  function point(m) {
    let a = 0, b = line.length - 1;
    while (b - a > 1) { const i = (a + b) >> 1; if (at[i] < m) a = i; else b = i; }
    const t = (m - at[a]) / (at[b] - at[a]);
    return { x: line[a][0] + t * (line[b][0] - line[a][0]), y: line[a][1] + t * (line[b][1] - line[a][1]), i: b };
  }
  function gate(m, split) {
    const a = point(Math.max(0, m - 2)), b = point(Math.min(at.at(-1), m + 2));
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    return { ...point(m), m, split, dx: Math.cos(angle), dy: Math.sin(angle) };
  }
  const stop = ([i, , , forward = 0]) => at[i] + forward;
  const legs = [], gates = [gate(stop(stops[0]))];
  const turns = forks.slice(), slim = new Set(narrow);
  for (let i = 1; i < line.length - 1; i++) {
    const m = at[i], a = point(Math.max(0, m - 7.5)), b = point(m), c = point(Math.min(at.at(-1), m + 7.5));
    const u = Math.atan2(b.y - a.y, b.x - a.x), v = Math.atan2(c.y - b.y, c.x - b.x);
    if (Math.cos(v - u) <= Math.cos(35 * Math.PI / 180) && !turns.some(t => Math.abs(t.m - m) < 12)) turns.push({ m, side: Math.sign(Math.sin(v - u)) });
  }
  turns.sort((a, b) => a.m - b.m);
  // The route and its gates stay on the survey line. Near a pole the ribbon
  // and a standing start can use the clear side of the same path instead.
  // Entries are metres along, metres to the right, and optional half length.
  // A long section can have a shorter diversion inside it, easing back
  // to that section's line on both sides.
  function blend(m, base, [centre, side, half = 4]) {
    const t = Math.min(1, Math.max(0, (Math.abs(m - centre) - half) / 9));
    return side + (base - side) * t * t * (3 - 2 * t);
  }
  function offset(m, placing = false) {
    const usual = placing ? 0 : slim.has(Math.round(m / stride)) ? .5 : .9;
    for (const guide of guides) {
      const [centre, , half = 4, diversion] = guide;
      if (Math.abs(m - centre) >= half + 9) continue;
      const side = blend(m, usual, guide);
      return diversion ? blend(m, side, diversion) : side;
    }
    return usual;
  }
  function place(g) {
    const d = offset(g.m, true);
    return d ? { ...g, x: g.x + d * g.dy, y: g.y - d * g.dx } : g;
  }
  // Stretches where the bike lane was measured. `lane` lists where the painted line
  // runs in it: metres along, metres to the right, straight on from entry to entry.
  function beside(m) {
    const way = ribbon.lane?.find(w => m >= w[0][0] && m <= w.at(-1)[0]);
    if (!way) return undefined;
    const i = Math.max(1, way.findIndex(([at]) => at >= m)), [a, u] = way[i - 1], [b, v] = way[i];
    return u + (v - u) * (m - a) / (b - a);
  }
  // Drawing only. Average a 12 m window of metre samples, easing back to
  // the original guide through tight gaps. A painted line can have its own
  // offset without changing a standing start, a return or a timing gate.
  const samples = [], smooth = [], pins = (ribbon.pins ?? []).map(m => [m, 0, 2]);
  function sample(m) {
    if (samples[m]) return samples[m];
    const g = gate(m);
    let d = beside(m) ?? offset(m);
    for (const guide of ribbon.guides ?? []) d = blend(m, d, guide);
    return samples[m] = { x: g.x + d * g.dy, y: g.y - d * g.dx };
  }
  function drawn(m) {
    if (smooth[m]) return smooth[m];
    const p = sample(m), half = Math.min(6, m, Math.floor(at.at(-1) - m));
    let x = 0, y = 0, weight = 0;
    for (let i = -half; i <= half; i++) {
      const q = sample(m + i), w = half + 1 - Math.abs(i);
      x += q.x * w; y += q.y * w; weight += w;
    }
    let amount = 1;
    for (const pin of pins) amount = blend(m, amount, pin);
    return smooth[m] = { x: p.x + amount * (x / weight - p.x), y: p.y + amount * (y / weight - p.y) };
  }
  gates[0].width = stops[0][2];
  function add(key, title, first) {
    const run = gates.slice(first), finish = run.at(-1);
    // At a split the previous leg can arrive around a corner. Face down
    // the departing path without changing the shared gate or its timing.
    const start = first ? { ...run[0] } : run[0];
    if (first) {
      const p = point(Math.min(start.m + 6, finish.m)), angle = Math.atan2(p.y - start.y, p.x - start.x);
      start.dx = Math.cos(angle); start.dy = Math.sin(angle);
    }
    const ahead = first ? ribbon.arch : ribbon.firstArch ?? ribbon.arch;
    const arch = ahead && start.m + ahead < finish.m ? { ...gate(start.m + ahead), width: start.width } : start;
    legs.push({ key: id + '.' + key + '.' + version, title, line, point, at, gates: run, start, finish, metres: finish.m - start.m, radius, gate, offset, place, drawn, beside, arch, turns: turns.filter(t => t.m > start.m && t.m < finish.m) });
  }
  for (let i = 1; i < stops.length; i++) {
    const end = stop(stops[i]), first = gates.length - 1, from = gates[first].m, length = end - from;
    const n = Math.ceil(length / checkpoint);
    for (let j = 1; j < n; j++) gates.push(gate(from + length * j / n));
    gates.push({ ...gate(end, stops[i][1]), width: stops[i][2] });
    add(i, stops[i - 1][1] + ' to ' + stops[i][1], first);
  }
  if (legs.length > 1) add('all', name, 0);
  return legs;
}

// Only the stretch between the two current gates counts. A neighbouring path, even
// the other side of a hairpin on this same course, can never advance the gate index.
function nearest({ line, at }, a, b, x, y) {
  let d = Infinity, m = a.m, u = a.x, v = a.y, start = a.m;
  for (let i = a.i; i <= b.i; i++) {
    const X = i === b.i ? b.x : line[i][0], Y = i === b.i ? b.y : line[i][1];
    const dx = X - u, dy = Y - v, end = i === b.i ? b.m : at[i];
    const t = Math.max(0, Math.min(1, ((x - u) * dx + (y - v) * dy) / (dx * dx + dy * dy || 1)));
    const square = (x - u - t * dx) ** 2 + (y - v - t * dy) ** 2;
    if (square < d) { d = square; m = start + t * (end - start); }
    u = X; v = Y; start = end;
  }
  return { d, m };
}

const HZ = 120, SECOND = 1000;
export class Trial {
  constructor(course) {
    this.course = course; this.index = 1; this.along = course.start.m;
    this.ticks = this.ms = this.penalty = this.stuck = 0; this.splits = [];
    this.safe = this.along; this.margin = Infinity;
  }
  get next() { return this.course.gates[this.index]; }
  get previous() { return this.course.gates[this.index - 1]; }
  get done() { return !this.next; }
  get danger() { return Math.max(0, Math.min(1, 1 - this.margin / (.4 * this.course.radius(this.along)))); }
  get remaining() { return this.course.finish.m - this.along; }
  edge(x, y) {
    const { d, m } = nearest(this.course, this.previous, this.next, x, y);
    return { margin: this.course.radius(m) - Math.sqrt(d), m };
  }
  get away() { return this.course.radius(this.along) - this.margin; }
  get offPath() { return this.away >= 8; }
  // The warning and the dashes lead to the same point, at most one gate ahead.
  lead() {
    if (!this.offPath || this.done) return null;
    const m = Math.min(this.next.m, this.along + Math.max(30, this.away * 2.2));
    return { ...this.course.point(m), m };
  }
  turn({ x, y, a }) {
    const p = this.lead() ?? this.course.point(this.along);
    if (Math.cos(Math.atan2(p.y - y, p.x - x) - a) > Math.cos(Math.PI / 6)) return 'straight';
    return (p.y - y) * Math.cos(a) - (p.x - x) * Math.sin(a) > 0 ? 'left' : 'right';
  }
  resume(go) {
    this.go = go; this.origin = this.ticks;
  }
  // The clock comes from the animation timestamp, never from capped render dt.
  // A stalled frame costs its full time, but won't send the rider through a wall.
  frame(now, rider, move, reset) {
    if (this.done) return;
    if (this.go == null) this.resume(now + 3000);
    this.count = Math.max(0, Math.ceil((this.go - now) / SECOND));
    this.since = now - this.go;
    if (this.count) return;
    const due = this.origin + Math.floor(this.since * HZ / SECOND + 1e-7);
    this.ticks = Math.max(this.ticks, due - 12);
    while (this.ticks < due && !this.done) {
      this.ms = ++this.ticks * SECOND / HZ + this.penalty;
      if (this.returning) {
        if (this.ms >= this.returning.when) this.settle(reset);
        continue;
      }
      const { x, y } = rider;
      move(1 / HZ);
      this.follow(rider, x, y);
    }
  }
  // The way back onto the route, if one is due.
  settle(reset) {
    if (!this.returning) return;
    const { m, cut } = this.returning;
    reset(m === this.course.start.m ? this.course.start : this.course.gate(m));
    this.charged = cut; this.returning = null; this.returned = this.ms;
  }
  follow(rider, x, y) {
    if (this.done || this.returning) return;
    const b = this.next, { x: u, y: v } = rider;
    const { margin, m } = this.edge(u, v);
    this.margin = margin;
    if (rider.lost || rider.swims) return this.back(false);
    if (margin < 0 || Math.hypot(u - x, v - y) > 2) return this.back(true);
    this.stuck = rider.drive > .5 && Math.abs(rider.v) < .25 ? this.stuck + 1 : 0;
    if (this.stuck > HZ * 2) return this.back(false);
    this.along = m;
    if (!this.danger) this.safe = m;
    const before = (x - b.x) * b.dx + (y - b.y) * b.dy, after = (u - b.x) * b.dx + (v - b.y) * b.dy;
    if (before >= 0 || after < 0) return;
    const t = -before / (after - before);
    if (Math.hypot(x + t * (u - x) - b.x, y + t * (v - y) - b.y) > (b === this.course.finish && b.width ? b.width / 2 + .5 : this.course.radius(b.m))) return;
    this.index++; this.along = b.m;
    const crossed = this.ms - (1 - t) * SECOND / HZ;
    if (b.split) this.splits.push({ name: b.split, ms: Math.round(crossed) });
    if (this.done) this.ms = Math.round(crossed);
  }
  // Even when a rider has passed another gate in the warning band, go back to
  // before the departure. Revoke those gates and their split times as well.
  back(cut) {
    if (this.done || this.returning || !this.ticks) return;
    const m = Math.max(this.course.start.m, Math.min(this.safe, this.along) - (cut ? 40 : 6));
    while (this.index > 1 && this.previous.m > m) {
      if (this.previous.split) this.splits.pop();
      this.index--;
    }
    const loss = cut ? 5000 : 0;
    this.penalty += loss; this.ms += loss;
    this.margin = Infinity; this.stuck = 0; this.along = this.safe = m;
    this.returning = { m, when: this.ms + 400, cut };
  }
}

// One board per course revision, vehicle and mode. A blocked or full store still permits a ride.
// Races before the modes were all ridden in Mode 30, one best time for bike and scooter together.
export function records(store, city) {
  const before = (course) => 'trial.' + city + '.' + course.key, key = (course, vehicle, mode) => before(course) + '.' + vehicle + '.' + mode;
  const read = (k, vehicle, mode) => {
    const r = store.get(k, null);
    if (!Number.isSafeInteger(r?.ms) || r.ms <= 0 || typeof r.version !== 'string' || r.vehicle !== vehicle || (r.mode ?? 30) !== mode) return null;
    if (!Array.isArray(r.inputs) || !Array.isArray(r.splits) || !r.splits.every(s => typeof s?.name === 'string' && Number.isSafeInteger(s.ms))) return null;
    return { ...r, mode };
  };
  const best = (course, vehicle, mode) => {
    const now = read(key(course, vehicle, mode), vehicle, mode), old = read(before(course), vehicle, mode);
    return old && !(now?.ms <= old.ms) ? old : now;
  };
  return { best, finish(trial, details) {
    if (!trial.done) return null;
    const { vehicle, mode } = details, old = best(trial.course, vehicle, mode), run = { ...details, ms: trial.ms, splits: trial.splits, penalty: trial.penalty };
    if (old && old.ms <= run.ms) return { run, best: old, previous: old };
    store.set(key(trial.course, vehicle, mode), run);
    return { run, best: best(trial.course, vehicle, mode), previous: old };
  } };
}
