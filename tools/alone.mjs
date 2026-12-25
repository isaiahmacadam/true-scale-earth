// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Stops the build when a part of a worker that is loaded later imports the file of the worker itself. Safari doesn't know that this file runs already and runs it a second time. The
// second copy then gets all messages and knows nothing of the city: in version 1.58 no street, tree or person came on any iPhone, while every other browser was fine.
// It happens by itself as soon as such a part imports something that the worker uses too. Hand it over as a parameter instead, as src/city/dabs.js gets the styles.
export function twice(files) {
  const all = Object.values(files).filter((f) => f.type === 'chunk'), first = new Set(all.filter((f) => f.isEntry).map((f) => f.fileName));
  return all.flatMap((f) => [...f.imports, ...f.dynamicImports].filter((i) => first.has(i)).map((i) => `${f.fileName} imports ${i}`));
}
export default () => ({ name: 'worker-runs-once', apply: 'build', generateBundle(_, files) { const bad = twice(files); if (bad.length) this.error(`Safari would run this worker twice: ${bad.join(', ')}. See tools/alone.mjs`); } });
