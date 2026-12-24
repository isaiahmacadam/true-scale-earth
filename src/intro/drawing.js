// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Draws the city as a sketch while the real one loads: the shoreline first, then the streets, then the buildings rise. The data
// is sketch.json, made by tools/sketch.mjs. Plain WebGL without the 3D library, because it has to be there before that is.
// Runs in a worker of its own, so it stays smooth while the page is busy.
const RISE = 3400;                                     // m, how far from the start the last streets and buildings are
const ease = (t) => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// uDay is 0 for the dark colours, a city before sunrise, and 1 for the light ones, a drawing on paper
const AIR = `uniform vec2 uGlow; uniform float uDay; vec3 two(vec3 a, vec3 b){ return mix(a, b, uDay); } vec3 air(vec3 d){ float h = max(d.z, 0.); vec3 c = mix(two(vec3(.265, .375, .415), vec3(1., 1., 1.)), two(vec3(.040, .085, .118), vec3(.955, .965, .970)), 1. - exp(-h * two(vec3(6.), vec3(2.5)).x)); return c + two(vec3(.30, .17, .08), vec3(0.)) * exp(-h * 9.) * pow(max(dot(normalize(d.xy + 1e-5), uGlow), 0.), 5.); }`;
const VERT = `#version 300 es
layout(location = 0) in vec4 a; layout(location = 1) in vec4 b; uniform mat4 M; uniform vec3 uEye; uniform float uDraw, uRise, uDay; out vec4 vC; out float vD, vH;
void main(){ float k = b.w, z = a.z; vec4 c;
  if (k < 2.5) { float gone = (k < .5 ? uDraw * 1.5 : uDraw * 1.35 - .3) - a.w, on = smoothstep(0., .02, gone), tip = exp(-max(gone, 0.) * 14.); c = k < .5 ? vec4(.62, .86, .90, .85) : k < 1.5 ? vec4(.55, .70, .73, .26) : vec4(.93, .84, .66, .50); if (uDay > .5) c = k < .5 ? vec4(.08, .095, .105, .95) : k < 1.5 ? vec4(.08, .095, .105, .24) : vec4(.785, .157, .118, .60); c.rgb += tip * (uDay > .5 ? vec3(.5, .0, .0) : vec3(.5, .45, .3)); c.a = on * min(1., c.a + tip * .6); vH = 0.; }
  else { float up = clamp((uRise * 1.3 - a.w) / .3, 0., 1.); up = 1. - pow(1. - up, 3.); z = mix(a.z, b.x, b.y * up); vH = clamp((z - a.z) / 90., 0., 1.); c = k < 3.5 ? vec4(vec3(.105, .175, .205) * (.55 + b.z), 1.) : vec4(.62, .82, .86, .42); if (uDay > .5) c = k < 3.5 ? vec4(vec3(1.) * (.74 + .4 * b.z), 1.) : vec4(.08, .095, .105, .62); c.a *= smoothstep(0., .06, up); c.rgb += (1. - up) * (uDay > .5 ? vec3(.0, -.2, -.2) : vec3(.22, .20, .13)); }
  vC = c; vec3 p = vec3(a.xy, z); vD = length(p - uEye); gl_Position = M * vec4(p, 1.); if (k > 3.5 || k < 2.5) gl_Position.z -= .00002 * gl_Position.w; }`;
const FRAG = `#version 300 es
precision highp float; in vec4 vC; in float vD, vH; out vec4 o; ${AIR} void main(){ float f = exp(-vD * .00021); vec3 c = vC.rgb * mix(.72 + .7 * vH, 1., uDay); o = vec4(mix(two(vec3(.17, .255, .29), vec3(.97, .975, .98)), c, f), vC.a * mix(.35, 1., f)); }`;
const BACK = `#version 300 es
void main(){ vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(p, 0., 1.); }`;
const SEA = `#version 300 es
precision highp float; uniform vec3 uRight, uUp, uFwd, uEye; uniform vec4 uView; out vec4 o; ${AIR}
void main(){ vec2 p = (gl_FragCoord.xy / uView.xy * 2. - 1.) * uView.zw; vec3 d = normalize(uFwd + uRight * p.x + uUp * p.y), c = air(d); if (d.z < 0.) { float l = uEye.z / -d.z; vec3 r = air(vec3(d.xy, -d.z)), w = mix(two(vec3(.028, .070, .090), vec3(.915, .935, .945)), r, .10 + .75 * pow(1. + d.z, 7.)); c = mix(c, w, exp(-l * .00016)); } o = vec4(c + (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - .5) / 255., 1.); }`;

export class Drawing {
  constructor(canvas, still = false) {
    this.still = still; this.canvas = canvas; const g = this.g = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); if (!g) throw new Error('no webgl2'); this.day = 1; this.t = 0; this.p = 0; this.rise = 0; this.lock = 0;
    const make = (v, f) => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); g.attachShader(p, h); } g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p) || 'shader'); return { p, u: new Proxy({}, { get: (c, k) => c[k] ??= g.getUniformLocation(p, k) }) }; };
    this.ink = make(VERT, FRAG); this.back = make(BACK, SEA); this.glow = [-1, 0]; this.eye = [1600, 700, 340]; this.dir = unit([-1, -.4, -.25]); this.fov = 64;
  }
  // city: what tools/sketch.mjs wrote
  fill(city) {
    const [sx, sy] = city.at, late = (x, y) => Math.min(1, Math.hypot(x - sx, y - sy) / RISE), line = [], face = [], put = (l, x, y, z, t, a, b, c, k) => l.push(x, y, z, t, a, b, c, k), z = city.sea;
    if (!this.told) { this.eye = city.from; this.dir = unit(sub(city.aim, city.from)); }
    this.glow = unit(sub(city.aim, city.from).slice(0, 2));      // first light behind the city
    for (const p of city.coast) { let all = 0, s = 0; const n = p.length / 2, step = (i) => Math.hypot(p[i * 2 + 2] - p[i * 2], p[i * 2 + 3] - p[i * 2 + 1]); for (let i = 0; i < n - 1; i++) all += step(i); for (let i = 0; i < n - 1; i++) { const l = step(i); for (const [j, q] of [[i, s], [i + 1, s + l]]) put(line, p[j * 2], p[j * 2 + 1], z, q / all, 0, 0, 0, 0); s += l; } }
    for (const [big, ...p] of city.roads) for (let i = 0; i < p.length - 2; i += 2) for (const j of [i, i + 2]) put(line, p[j], p[j + 1], 4, late(p[j], p[j + 1]), 0, 0, 0, 1 + big);
    for (const [lo, hi, ...p] of city.houses) {
      const n = p.length / 2, t = late(p[0], p[1]); let area = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; } const s = Math.sign(area);
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, [ax, ay, bx, by] = [p[i * 2], p[i * 2 + 1], p[j * 2], p[j * 2 + 1]], l = Math.hypot(bx - ax, by - ay) || 1, light = .32 + .42 * Math.max(0, ((by - ay) * .82 - (bx - ax) * .57) / l * s); for (const [x, y, u] of [[ax, ay, 0], [bx, by, 0], [bx, by, 1], [ax, ay, 0], [bx, by, 1], [ax, ay, 1]]) put(face, x, y, lo, t, hi, u, light, 3); put(line, ax, ay, lo, t, hi, 1, 0, 4); put(line, bx, by, lo, t, hi, 1, 0, 4); put(line, ax, ay, lo, t, hi, 0, 0, 4); put(line, ax, ay, lo, t, hi, 1, 0, 4); }
      for (let i = 1; i < n - 1; i++) for (const j of [0, i, i + 1]) put(face, p[j * 2], p[j * 2 + 1], lo, t, hi, 1, .62, 3);       // a fan is enough for a roof this small
    }
    const g = this.g, buf = (l) => { const v = g.createVertexArray(); g.bindVertexArray(v); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array(l), g.STATIC_DRAW); for (const i of [0, 1]) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, 4, g.FLOAT, false, 32, i * 16); } return { v, n: l.length / 8 }; }; this.face = buf(face); this.line = buf(line);
  }
  // where the real camera looks from, so that both show the same view when one fades into the other
  look(eye, dir, fov) { if (!this.told) { this.told = true; this.was = [this.eye, this.dir, this.fov]; } this.to = [eye, dir, fov]; }
  draw(dt) {
    const g = this.g, { width: w, height: h } = this.canvas; if (this.face) { this.t += dt; const q = Math.min(1, this.t / 2.6); this.rise += (Math.min(this.p, ease((this.t - 1.1) / 2.4)) - this.rise) * Math.min(1, dt * 3); this.show = this.still ? [1, 1] : [q, this.rise]; }
    if (this.to) { this.lock = Math.min(1, this.lock + dt / 1.3); const k = this.still ? 1 : ease(this.lock); this.eye = mix(this.was[0], this.to[0], k); this.dir = unit(mix(this.was[1], this.to[1], k)); this.fov = this.was[2] + (this.to[2] - this.was[2]) * k; } else if (!this.still) { const s = dt * 3; this.eye = [this.eye[0] - this.dir[1] * s, this.eye[1] + this.dir[0] * s, this.eye[2]]; }
    const f = this.dir, r = unit(cross(f, [0, 0, 1])), u = cross(r, f), e = this.eye, ty = Math.tan(this.fov * Math.PI / 360), tx = ty * w / h, n = 5, far = 12000, A = (far + n) / (n - far), B = 2 * far * n / (n - far), M = [r[0] / tx, u[0] / ty, -A * f[0], f[0], r[1] / tx, u[1] / ty, -A * f[1], f[1], r[2] / tx, u[2] / ty, -A * f[2], f[2], -dot(r, e) / tx, -dot(u, e) / ty, A * dot(f, e) + B, -dot(f, e)];
    g.viewport(0, 0, w, h); g.clear(g.DEPTH_BUFFER_BIT); g.disable(g.DEPTH_TEST); g.disable(g.BLEND); g.useProgram(this.back.p); const b = this.back.u; g.uniform3fv(b.uRight, r); g.uniform3fv(b.uUp, u); g.uniform3fv(b.uFwd, f); g.uniform3fv(b.uEye, e); g.uniform4f(b.uView, w, h, tx, ty); g.uniform2fv(b.uGlow, this.glow); g.uniform1f(b.uDay, this.day); g.bindVertexArray(null); g.drawArrays(g.TRIANGLES, 0, 3); if (!this.face) return;
    g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.enable(g.BLEND); g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA); g.useProgram(this.ink.p); const i = this.ink.u; g.uniformMatrix4fv(i.M, false, M); g.uniform3fv(i.uEye, e); g.uniform1f(i.uDraw, this.show[0]); g.uniform1f(i.uRise, this.show[1]); g.uniform1f(i.uDay, this.day);
    g.depthMask(true); g.bindVertexArray(this.face.v); g.drawArrays(g.TRIANGLES, 0, this.face.n); g.depthMask(false); g.bindVertexArray(this.line.v); g.drawArrays(g.LINES, 0, this.line.n); g.depthMask(true);
  }
}

// The graphics card has one queue for the whole page. So a picture is only asked for when no more than one is still on its way, and after a slow one the
// card gets three times as long for the game. A busy computer would otherwise be given pictures faster than it can draw them, and in Firefox the game then
// waits behind all of them, twice as long each time: the start stood still for minutes, and with it everything that could have said so.
const WAY = 2, SLOW = 50, REST = 3, MOST = 4000;       // pictures on their way at most; ms from which one is slow; how much longer the pause is, and ms it lasts at most
export function pacing(g) {
  const way = []; let rest = 0;
  return {
    free(now) { while (way.length && (g.getSyncParameter(way[0][0], g.SYNC_STATUS) === g.SIGNALED || g.isContextLost())) { const [f, at] = way.shift(), took = now - at; g.deleteSync(f); if (took > SLOW) rest = now + Math.min(MOST, took * REST); } return way.length < WAY && now >= rest; },
    sent(now) { const f = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); g.flush(); if (f) way.push([f, now]); },
  };
}

// The same messages drive it in a worker and, where a browser can't do that, on the page itself.
export function run(answer) {
  let d = null, pace = null, last = 0, off = false; const tick = (now) => { if (off) return; requestAnimationFrame(tick); try { if (!pace.free(now)) return; const dt = Math.min(.1, (now - last) / 1000); last = now; d.draw(dt); pace.sent(now); } catch (e) { off = true; answer({ error: String(e) }); } };
  return async (m) => { try {
    if (m.canvas) { d = new Drawing(m.canvas, m.still); d.day = +m.light; pace = pacing(d.g); m.canvas.width = m.size[0]; m.canvas.height = m.size[1]; last = performance.now(); requestAnimationFrame(tick); const r = await fetch(m.url); if (r.ok) d.fill(await r.json()); }
    else if (!d) return; else if (m.light !== undefined) d.day = +m.light; else if (m.size) { d.canvas.width = m.size[0]; d.canvas.height = m.size[1]; } else if (m.eye) d.look(m.eye, m.dir, m.fov); else if (m.p !== undefined) d.p = m.p; else if (m.end) { off = true; d.g.getExtension('WEBGL_lose_context')?.loseContext(); }
  } catch (e) { answer({ error: String(e) }); } };
}
