// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The toolbox that sounds are made with, and the last step that gives each its level and closes its loops. What the sounds are
// made of is in recipes.js, which only the worker loads.
export const RATE = 24000;
const TAU = Math.PI * 2;

export function dice(seed) { let s = seed >>> 0 || 1; return () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// The toolbox. Times are seconds, frequencies are hertz.
export function toolbox(seed, rate = RATE) {
  const rnd = dice(seed), n = (s) => Math.max(1, Math.round(s * rate));
  const k = {
    rate, rnd, span: (a, b) => a + (b - a) * rnd(), empty: (s) => new Float32Array(n(s)),
    noise(s) { const d = new Float32Array(n(s)); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; return d; },
    // two-pole filter: 'low', 'high' or 'band'
    filter(d, type, f, q = .7) {
      const w = TAU * Math.min(f, rate * .47) / rate, c = Math.cos(w), a = Math.sin(w) / (2 * q), g = 1 / (1 + a), b0 = (type === 'low' ? (1 - c) / 2 : type === 'high' ? (1 + c) / 2 : a) * g, b1 = (type === 'low' ? 1 - c : type === 'high' ? -1 - c : 0) * g, b2 = (type === 'band' ? -a : b0 / g) * g, a1 = -2 * c * g, a2 = (1 - a) * g; let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
      for (let i = 0; i < d.length; i++) { const x = d[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; d[i] = y; } return d;
    },
    // multiplies by a curve through points [time, value]
    shape(d, points) { for (let i = 0, p = 0; i < d.length; i++) { const t = i / rate; while (p < points.length - 2 && t > points[p + 1][0]) p++; const [a, u] = points[p], [b, v] = points[p + 1]; d[i] *= u + (v - u) * Math.min(1, Math.max(0, (t - a) / (b - a || 1))); } return d; },
    // slow, irregular swelling between lo and 1, about `every` seconds long
    swell(d, lo, every) { let a = rnd(), b = rnd(), t = 0; const step = 1 / (every * rate); for (let i = 0; i < d.length; i++) { t += step; if (t >= 1) { t -= 1; a = b; b = rnd(); } const u = t * t * (3 - 2 * t); d[i] *= lo + (1 - lo) * (a + (b - a) * u); } return d; },
    add(d, e, at = 0, g = 1) { const o = Math.round(at * rate); for (let i = Math.max(0, -o); i < e.length && i + o < d.length; i++) d[i + o] += e[i] * g; return d; },
    // many short clicks, each one a tone or a bit of noise that dies away: drops, grit, pebbles
    grains(d, perSecond, { f = [1000, 4000], len = [.002, .008], noise = 0, g = [.2, 1] }) {
      for (let m = Math.round(perSecond * d.length / rate); m > 0; m--) { const o = Math.floor(rnd() * d.length), l = n(k.span(...len)), w = TAU * f[0] * (f[1] / f[0]) ** rnd() / rate, a = k.span(...g) ** 2, rise = Math.min(12, l >> 1); for (let i = 0; i < l * 4; i++) { const e = a * Math.exp(-i / l) * Math.min(1, i / rise); d[(o + i) % d.length] += e * ((1 - noise) * Math.sin(w * i) + noise * (rnd() * 2 - 1)); } } return d;
    },
    // a tone whose pitch follows points [time, hertz]; parts are the strengths of its overtones
    tone(s, pitch, parts, wobble = 0) { const d = new Float32Array(n(s)); let ph = 0, p = 0, w = 0; for (let i = 0; i < d.length; i++) { const t = i / rate; while (p < pitch.length - 2 && t > pitch[p + 1][0]) p++; const [a, u] = pitch[p], [b, v] = pitch[p + 1]; w += (rnd() - .5 - w) * .004; const f = (u + (v - u) * Math.min(1, Math.max(0, (t - a) / (b - a || 1)))) * (1 + w * wobble); ph += TAU * f / rate; let y = 0; for (let h = 0; h < parts.length; h++) if (f * (h + 1) < rate * .46) y += parts[h] * Math.sin(ph * (h + 1)); d[i] = y; } return d; },
  };
  return k;
}

// strength of a list of samples
export const rms = (d) => { let s = 0; for (const v of d) s += v * v; return Math.sqrt(s / d.length); };
export const even = (d) => { const r = rms(d) || 1; for (let i = 0; i < d.length; i++) d[i] /= r; return d; };

// The finished samples of a recipe at its level. Loops end where they begin; single sounds begin and end in silence.
export function cook(name, recipe, variant = 0) {
  let seed = 7 + variant * 101; for (const c of name) seed = Math.imul(seed, 31) + c.charCodeAt(0) | 0; const k = toolbox(seed); let d = recipe.make(k);
  if (recipe.loop) { const m = Math.min(d.length >> 2, Math.round(RATE * (recipe.blend ?? .25))), n = d.length - m, o = d.slice(0, n); for (let i = 0; i < m; i++) { const t = (i + .5) / m, a = t * Math.PI / 2; o[i] = recipe.tone ? d[i] * t + d[n + i] * (1 - t) : d[i] * Math.sin(a) + d[n + i] * Math.cos(a); } d = o; }
  let mean = 0; for (const v of d) mean += v; mean /= d.length; if (recipe.loop) for (let i = 0; i < d.length; i++) d[i] -= mean;
  const want = 10 ** ((recipe.level ?? -26) / 20); even(d); let peak = 0; for (let i = 0; i < d.length; i++) { d[i] *= want; peak = Math.max(peak, Math.abs(d[i])); } if (peak > .89) for (let i = 0; i < d.length; i++) { const x = d[i] / .89, a = Math.abs(x); if (a > .6) d[i] = Math.sign(x) * (.6 + .4 * Math.tanh((a - .6) / .4)) * .89; }
  if (!recipe.loop) { const e = Math.min(120, d.length >> 2); for (let i = 0; i < e; i++) { d[i] *= i / e; d[d.length - 1 - i] *= i / e; } } return d;
}
