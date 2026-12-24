// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Leaves the spare spaces inside our own shader text out of the finished build: 7 KB of the compressed start. Works on the source of
// each file, on quoted text with a vec2, vec3 or vec4 in it, and never on three.js, whose shaders are looked up by their exact words.
const SHADER = /\bvec[234]\b/, OPEN = /#[^\n]*$/;
// `told`: this piece begins in the middle of a line that starts with #
export const tight = (text, told = false) => text.split('\n').map((l, i) => {
  if (l.includes('#') || (told && !i)) return l;                             // #define A (b) needs its spaces
  const s = l.replace(/[ \t]*([*/=<>,;(){}?:&|!])[ \t]*/g, '$1').replace(/([^-+\s])[ \t]*([-+])[ \t]*(?=[^-+\s])/g, '$1$2'); return i ? s.replace(/^[ \t]+/, '') : s;      // a minus before a minus keeps its distance
}).join('\n').replace(/\n{2,}/g, '\n');
export function squeeze(code, ast) {
  const cuts = [], walk = (n) => {
    if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach(walk); return; }
    if (n.type === 'TemplateLiteral' && n.quasis.some((q) => SHADER.test(q.value.raw))) { let told = false; for (const q of n.quasis) { const raw = q.value.raw, last = raw.slice(raw.lastIndexOf('\n') + 1); cuts.push([q.start, raw, tight(raw, told)]); told = OPEN.test(last) || (told && !raw.includes('\n')); } }
    for (const k in n) if (k !== 'type' && k !== 'start' && k !== 'end') walk(n[k]);
  };
  walk(ast.body); let o = '', at = 0; for (const [i, raw, t] of cuts.sort((a, b) => a[0] - b[0])) { const s = code.indexOf(raw, i); if (raw && s - i >= 0 && s - i < 2) { o += code.slice(at, s) + t; at = s + raw.length; } } return o + code.slice(at);
}
export default () => ({ name: 'shader-spaces', apply: 'build', transform(code, id) { return id.includes('node_modules') || !/\.js(\?|$)/.test(id) || !SHADER.test(code) ? null : { code: squeeze(code, this.parse(code)), map: null }; } });
