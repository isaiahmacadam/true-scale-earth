// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Where a race begins: a line of light across the path and a small flag beside it. Whoever stops there on the bike or the scooter is
// asked, and V starts the countdown. Where the starts are: cities/<city>/trial-starts.json, which tests/trial-starts.test.js compares
// with the races themselves. Nothing is drawn or kept before a start is near. 3D made with: Claude Opus 5.6
import * as T from 'three';

const FAR = 95, FULL = 75, REACH = 4, STILL = 1.5, AWAY = 15, FLAG = 2.6, EDGE = .35;      // m, and m/s for STILL. The flag stands this far past the line and beside the path
const BLUE = new T.Color(0x2aa8f2), PALE = new T.Color(0xbfe6ff), { abs, atan2, hypot, max, PI } = Math;
const smooth = T.MathUtils.smoothstep, box = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}z`, squares = [0, 1, 2, 3].flatMap((i) => [0, 1, 2].filter((j) => (i + j) % 2 === 0).map((j) => [i, j]));
// a chequered flag on its pole, around 0 in a circle of 10, for the map
export const MARK = box(-4.6, -6, 1.5, 12) + squares.map(([i, j]) => box(-2.9 + i * 2.1, -5.8 + j * 2.1, 2.1, 2.1)).join('') + box(-3.2, -6.1, 9, .7) + box(-3.2, .1, 9, .7) + box(-3.2, -6.1, .7, 6.9) + box(5.1, -6.1, .7, 6.9);
const look = { transparent: true, depthWrite: false, fog: false, toneMapped: false, side: T.DoubleSide, forceSinglePass: true };

function painted(w, h, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h);
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; return new T.MeshBasicMaterial({ ...look, map });
}
const disc = () => painted(256, 256, (g) => {
  g.beginPath(); g.arc(128, 128, 118, 0, 7); g.fillStyle = 'rgba(14,74,112,.8)'; g.fill(); g.lineWidth = 12; g.strokeStyle = '#8fd6ff'; g.stroke();
  g.fillStyle = '#fff'; g.fillRect(66, 62, 11, 138); for (const [i, j] of squares) g.fillRect(80 + i * 29, 64 + j * 27, 29, 27); g.lineWidth = 5; g.strokeStyle = '#fff'; g.strokeRect(80, 64, 116, 81);
});
const plate = (text) => painted(640, 150, (g, w, h) => {
  g.fillStyle = 'rgba(9,34,50,.62)'; g.beginPath(); g.roundRect(0, 0, w, h, 40); g.fill(); g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = '#fff';
  let px = 92; do g.font = `600 ${px}px "Barlow Condensed", sans-serif`; while (g.measureText(text).width > w - 60 && --px); g.fillText(text, w / 2, h / 2 + 5);
});

export class Starts {
  // busy: whether something else goes on, such as a race or a photo. warm: gets the races ready while somebody is asked
  constructor(game, list, { busy, warm }) {
    Object.assign(this, { game, list, busy, warm }); this.near = this.group = null; this.rest = false; this.wait = 0;
    this.marks = list.map(({ x, y }) => ({ kind: 'race', mark: MARK, x, y }));
  }
  update(dt) {
    if ((this.wait -= dt) <= 0) { this.wait = .25; this.look(); }
    if (this.group && (this.group.visible = !this.busy())) this.pose();
  }
  look() {
    const { rider, state, city, terrain, ui } = this.game, away = (s) => hypot(s.x - rider.x, s.y - rider.y), s = state.starts && this.list.find((s) => away(s) < FAR) || null;
    // after a race nobody is asked again before they have been away from here
    if (ui.trial) this.rest = true; else if (!s || away(s) > AWAY) this.rest = false;
    if (s !== this.near) { this.clear(); this.near = s; }
    if (!s || !city.here(s.x, s.y, 0)) return;
    const now = [city.floors, terrain.built.length, terrain.floors.length].join(); if (now !== this.known) { this.clear(); this.known = now; this.build(s); }
  }
  // the start where somebody on wheels is almost standing still
  here() {
    const { rider: r, garage } = this.game, s = this.near; if (!s || this.rest || this.busy() || r.walk || r.air || r.lift || abs(r.v) > STILL || !['bike', 'scooter'].includes(garage.now)) return null;
    const x = r.x - s.x, y = r.y - s.y; return hypot(x * s.dx + y * s.dy, max(0, abs(x * s.dy - y * s.dx) - s.half)) <= REACH ? s : null;
  }
  invite(quiet) {
    const { ui } = this.game, s = quiet ? null : this.here(); if (!s) return false;
    if (ui.boards !== 'race') this.warm(); ui.aboard('race', `Race to ${s.to}`); return true;
  }
  build(s) {
    const { terrain, scene } = this.game, z = terrain.surface(s.x, s.y, terrain.ground(s.x, s.y) + 1), P = [], C = [];
    // f metres on along the course from the line, r metres to its right
    const at = (r, f) => { const x = s.x + r * s.dy + f * s.dx, y = s.y - r * s.dx + f * s.dy; return [x, terrain.surface(x, y, z + 1) + .03, -y]; };
    const corner = (p, c, a) => { P.push(...p); C.push(c.r, c.g, c.b, a); }, n = Math.ceil(s.half * 4), step = s.half * 2 / n;
    for (const [f, g, a, b, c] of [[-.07, .07, .81, .81, PALE], [.07, .7, .34, 0, BLUE], [-.07, -.7, .34, 0, BLUE]]) for (let i = 0; i < n; i++) {
      const r = i * step - s.half, q = [[r, f, a], [r + step, f, a], [r + step, g, b], [r, g, b]].map(([r, f, a]) => [at(r, f), c, a]); for (const k of [0, 1, 2, 2, 3, 0]) corner(...q[k]);
    }
    const line = new T.BufferGeometry(); line.setAttribute('position', new T.Float32BufferAttribute(P, 3)); line.setAttribute('color', new T.Float32BufferAttribute(C, 4));
    const one = new T.PlaneGeometry(1, 1), mesh = (g, m, order) => { const o = new T.Mesh(g, m); o.renderOrder = order; group.add(o); return o; }, group = this.group = new T.Group(); group.visible = false;
    this.line = mesh(line, new T.MeshBasicMaterial({ ...look, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1 }), 3);
    this.stand = new T.Group(); this.stand.position.set(...at(s.side * (s.half + EDGE), FLAG)); group.add(this.stand);
    const part = (m, order) => { const o = mesh(one, m, order); this.stand.add(o); return o; }, face = disc(), ghost = face.clone(); ghost.depthTest = false;
    this.pole = part(new T.MeshBasicMaterial({ ...look, color: PALE }), 3); this.ghost = part(ghost, 3); this.disc = part(face, 4); this.plate = part(plate(`${s.to}  ${s.km} km`), 4);
    scene.add(group);
  }
  // From afar the flag stays as big as a thumbnail, faintly also behind a tree. Close by, its plate can be read
  pose() {
    const { rider, U } = this.game, { near: s, line, stand, pole, ghost, disc, plate } = this, d = hypot(rider.x - s.x, rider.y - s.y), come = 1 - smooth(d, FULL, FAR), close = 1 - smooth(d, 16, 24);
    const k = max(1, d / 13), top = 2.25 + .62 * (k - 1), end = top - .28 * k - close * .4, light = 1 - U.uNight.value * .35;
    stand.rotation.y = atan2(rider.y + stand.position.z, rider.x - stand.position.x) + PI / 2;
    for (const o of [disc, ghost]) { o.position.y = top; o.scale.setScalar(.56 * k); } plate.position.y = top - .52; plate.scale.set(1.25, .293, 1); plate.visible = close > 0; pole.position.y = end / 2; pole.scale.set(.03 * k, end, 1);
    line.material.opacity = come * (1 - .4 * smooth(d, 10, 55)); pole.material.opacity = .75 * come; disc.material.opacity = .92 * come; ghost.material.opacity = .5 * come * smooth(d, 8, 16); plate.material.opacity = close;
    for (const o of [line, disc, ghost, plate]) o.material.color.setScalar(light); pole.material.color.copy(PALE).multiplyScalar(light);
  }
  clear() {
    this.known = null; const g = this.group; if (!g) return; this.group = null; g.removeFromParent(); g.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
  }
}
