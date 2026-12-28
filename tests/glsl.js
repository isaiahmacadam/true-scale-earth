// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Works out where the graphics card puts the corners of a shape, without one: it reads the text of the shader itself and turns it into JavaScript, so that a test sees a change there.
// Things of a Pool are always instances. A part under any other condition is an error, never left out.
// It knows what our own corners use: numbers, vectors, matrices, lists, functions with `out` and `inout`, `if` and ? :. No loops, no pictures. Numbers are finer than on a card.
import * as THREE from 'three';

const of = (v, i) => (typeof v === 'object' ? v[i] : v), each = (f) => (a, b, c) => { const v = typeof a === 'object' ? a : typeof b === 'object' ? b : c; if (typeof v !== 'object') return f(a, b, c); const o = []; for (let i = 0; i < v.length; i++) o.push(f(of(a, i), of(b, i), of(c, i))); return o; };
const sum = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), AT = { x: 0, y: 1, z: 2, w: 3 };
const vec = (n) => (...a) => { const l = a.flat(); return l.length === 1 ? Array(n).fill(l[0]) : l.slice(0, n); }, copy = (v) => (Array.isArray(v) ? [...v] : v), size = (v) => Math.sqrt(sum(v, v)), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const LIB = {
  add_: each((a, b) => a + b), sub_: each((a, b) => a - b), div_: each((a, b) => a / b), neg_: each((a) => -a), mul_: (m, v) => (Array.isArray(m[0]) ? m[0].map((_, i) => m.reduce((s, c, k) => s + c[i] * v[k], 0)) : each((a, b) => a * b)(m, v)),
  copy_: copy, get_: (v, k) => (k.length > 1 ? [...k].map((c) => v[AT[c]]) : v[AT[k]]), put_: (v, k, n) => { [...k].forEach((c, i) => { v[AT[c]] = Array.isArray(n) ? n[i] : n; }); },
  vec2: vec(2), vec3: vec(3), vec4: vec(4), mat2: (a, b, c, d) => [[a, b], [c, d]], int: Math.trunc, float: Number, mat3: (...c) => (c.length > 1 ? c : c[0].slice(0, 3)).map((v) => v.slice(0, 3)), length: size, normalize: (v) => v.map((x) => x / size(v)), dot: sum, distance: (a, b) => size(LIB.sub_(a, b)), cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  floor: each(Math.floor), mod: each((a, b) => a - b * Math.floor(a / b)), fract: each((x) => x - Math.floor(x)), abs: each(Math.abs), sign: each(Math.sign), sqrt: each(Math.sqrt), sin: each(Math.sin), cos: each(Math.cos), pow: each(Math.pow), max: each((a, b) => Math.max(a, b)), min: each((a, b) => Math.min(a, b)), mix: each((a, b, t) => a + (b - a) * t), step: each((a, x) => +(x >= a)), clamp: each(clamp), smoothstep: each((a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }),
};
const TYPE = /^(float|int|bool|void|vec[234]|mat[234])$/, BIND = { '||': 1, '&&': 2, '==': 3, '!=': 3, '<': 4, '>': 4, '<=': 4, '>=': 4, '+': 5, '-': 5, '*': 6, '/': 6 }, CALL = { '+': 'add_', '-': 'sub_', '*': 'mul_', '/': 'div_' };
// outs: for each function of the shader, which of its parameters it hands back
function toJS(text, outs) {
  const l = text.replace(/\/\/[^\n]*/g, '').match(/\d+\.?\d*(?:e-?\d+)?|\.\d+(?:e-?\d+)?|\w+|[-+*/<>=!]=|&&|\|\||\S/g) || []; let i = 0, back = [];
  const eat = (t) => { if (l[i] !== t) throw new Error(`"${t}" expected at: ${l.slice(Math.max(0, i - 8), i + 4).join(' ')}`); i++; }, take = (t) => l[i] === t && !!++i;
  const list = () => { const a = []; if (take(')')) return a; do a.push(expr()); while (take(',')); eat(')'); return a; };
  function part() {
    let e; if (take('!')) return `(!${part()})`; if (take('-')) return `neg_(${part()})`; if (take('(')) { e = `(${expr()})`; eat(')'); }
    else { e = l[i++]; if (!/^[\w.]+$/.test(e)) throw new Error(`"${e}" is not known here`); if (TYPE.test(e) && take('[')) { i++; eat(']'); eat('('); e = `[${list().join()}]`; } else if (take('(')) e = `${e}(${list().map((a, k) => (outs[e]?.[k] ? `(v_) => (v_ === undefined ? ${a} : (${a} = v_))` : a)).join()})`; else if (/^0\d/.test(e)) e = String(+e); }
    for (;;) { if (take('[')) { e += `[${expr()}]`; eat(']'); } else if (take('.')) e = `get_(${e}, '${l[i++].replace(/[rgba]/g, (c) => 'xyzw'['rgba'.indexOf(c)])}')`; else return e; }
  }
  function expr(from = 0) { let a = part(); while (BIND[l[i]] > from) { const o = l[i++], b = expr(BIND[o]); a = CALL[o] ? `${CALL[o]}(${a}, ${b})` : `(${a} ${o} ${b})`; } if (!from && take('?')) { const b = expr(); eat(':'); a = `(${a} ? ${b} : ${expr()})`; } return a; }
  function line() {
    if (take('{')) { let s = '{'; while (!take('}')) s += line(); return s + '}'; } if (take(';')) return ''; if (take('if')) { eat('('); const c = expr(); eat(')'); const a = line(); return `if (${c}) ${a}${take('else') ? ` else ${line()}` : ''}\n`; }
    if (take('return')) { const e = expr(); eat(';'); return `{ const r_ = ${e}; ${back.map((n) => `${n}$(${n});`).join('')} return r_; }`; }
    take('const'); if (TYPE.test(l[i])) {
      i++; const name = l[i++]; if (take('(')) { const p = [], given = []; back = []; while (!take(')')) { const both = take('inout'), out = both || take('out'); i++; if (out) { back.push(l[i]); if (both) given.push(l[i]); } p.push(l[i++] + (out ? '$' : '')); take(','); } const mine = back, lets = back.map((n) => `let ${n}${given.includes(n) ? ` = copy_(${n}$())` : ''};`).join(''); return `const ${name} = function (${p.join()}) {${lets}${line()}${mine.map((n) => `${n}$(${n});`).join('')}};\n`; }
      let s = '', n = name; for (;;) { if (take('[')) { i++; eat(']'); } s += `let ${n}${take('=') ? ` = copy_(${expr()})` : ''};`; if (!take(',')) break; n = l[i++]; } eat(';'); return s + '\n';
    }
    if (l[i + 1] === '(') { const e = expr(); eat(';'); return `${e};\n`; } const name = l[i++], k = take('.') ? l[i++] : null, o = l[i++], e = expr(); eat(';'); const was = k ? `get_(${name}, '${k}')` : name; if (!/^[-+*/]?=$/.test(o)) throw new Error(`"${o}" is not known here`); const v = o === '=' ? e : `${CALL[o[0]]}(${was}, ${e})`; return k ? `put_(${name}, '${k}', ${v});\n` : `${name} = copy_(${v});\n`;
  }
  let s = ''; while (i < l.length) s += line(); return s;
}
const own = (text, name) => { const at = text.search(new RegExp(`(float|void|mat2|vec[234]) ${name}\\(`)); if (at < 0) return ''; let i = text.indexOf('{', at), deep = 0; do { if (text[i] === '{') deep++; if (text[i] === '}') deep--; i++; } while (deep); return text.slice(at, i) + '\n'; };

// A few lines of a shader, with named inputs and a return value. A discarded dot returns false.
export function rule(source, ...inputs) {
  const js = toJS(source.replace(/\bdiscard\s*;/g, 'return false;'), {});
  return new Function('L', ...inputs, `const {${Object.keys(LIB).filter((k) => !inputs.includes(k)).join()}} = L; ${js}`).bind(null, LIB);
}

// corners(pool, {uniforms}) gives (i, v): where in the world the material of a Pool (src/world/scatter.js) puts corner v of its thing i
export function corners(pool, known = {}) {
  const s = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader }; pool.m.material.onBeforeCompile(s); const text = s.vertexShader, main = text.split('#include <begin_vertex>')[1].split('#include')[0].replace(/#ifdef USE_INSTANCING\b([^#]*)#endif/g, '$1');
  const used = [], look = (t) => { for (const [, n] of t.matchAll(/\b(\w+)\(/g)) if (!LIB[n] && !used.some((u) => u.n === n)) { const f = own(text, n); if (f) { used.push({ n, f }); look(f); } } }; look(main);
  const outs = Object.fromEntries(used.map(({ n, f }) => [n, f.slice(f.indexOf('(') + 1, f.indexOf(')')).split(',').map((p) => /\b(in)?out\b/.test(p))])), blank = {}; for (const [, names] of text.matchAll(/varying \w+ ([^;]+);/g)) for (const n of names.split(',')) blank[n.trim()] = 0;
  const at = pool.g.attributes, names = [...new Set([...Object.keys(blank), ...Object.keys(known), ...Object.keys(at), 'instanceMatrix', 'normalMatrix', 'cameraPosition', 'transformed', 'objectNormal'])], value = (a, v) => { const k = a.itemSize, o = Array.from(a.array.slice(v * k, v * k + k)); return k > 1 ? o : o[0]; };
  const run = new Function('L', 'E', `const {${Object.keys(LIB).join()}} = L; let {${names.join()}} = E; ${toJS(used.map((u) => u.f).join(''), outs)}${toJS(main, outs)} return transformed;`);
  return (i, v) => {
    const e = pool.m.instanceMatrix.array, M = [0, 4, 8, 12].map((c) => Array.from(e.slice(i * 16 + c, i * 16 + c + 4))), E = { ...blank, normalMatrix: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], ...known, instanceMatrix: M, cameraPosition: M[3].slice(0, 3) }; for (const k in at) E[k] = value(at[k], k === 'tone' ? i : v);
    E.transformed = [...E.position]; E.objectNormal = [...E.normal]; return new THREE.Vector3(...LIB.mul_(M, [...run(LIB, E), 1]));
  };
}

// A piece of a shader with its inputs supplied by the test, including any texture lookups.
export function runGLSL(text, inputs) {
  const values = { ...LIB, ...inputs };
  return new Function('values', `let {${Object.keys(values).join()}} = values; ${toJS(text, {})}`)(values);
}
