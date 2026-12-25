// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A part of the program that is loaded later and doesn't come is asked for again. Safari remembers a part that failed and never fetches it a second time, so there it has to be asked for
// by another address: `part` in src/core/patient.js does that. Only for parts that no other one imports directly, because at another address it would be a second copy of the same
// thing. The others are left to core/newer.js, which opens the page afresh.
export function asked(files) {
  const all = Object.values(files).filter((f) => f.type === 'chunk'), shared = new Set(all.flatMap((f) => f.imports)), alone = new Set(all.map((f) => f.fileName).filter((f) => !shared.has(f)).map((f) => f.split('/').pop())); let n = 0;
  for (const f of all) f.code = f.code.replace(/\bimport\((["'`])\.\/([\w.-]+\.js)\1\)/g, (was, q, name) => alone.has(name) && ++n ? `${was}.catch(globalThis.part(${q}${name}${q}))` : was);
  return n;
}
export default () => ({ name: 'ask-again', apply: 'build', generateBundle: { order: 'post', handler(_, files) { if (!asked(files)) this.error('no part of the program is asked for again: does the build write import() in another way now? See tools/again.mjs'); } } });
