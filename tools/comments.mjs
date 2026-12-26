// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Leaves the comments inside shader text out of the finished build. The build already drops all others, so whatever
// still starts with // and runs to the end of a line sits in a shader. Addresses and quoted text are left alone.
import { CREDIT as SHOWN } from '../src/ui/credit.js';
// The one comment that the finished files of the program carry: who made it, the licence and the source.
import { AUTHOR, SOURCE } from '../src/settings.js';
export const CREDIT = `/*! True Scale Earth. Created by ${AUTHOR}. Copyright 2026 ${AUTHOR} and contributors. AGPL-3.0-or-later with additional terms, this credit has to stay: ${SOURCE} */\n`;
const COMMENT = /(?<![:'"/\\])\/\/[^\n`"$]*(?=\n)/g;
// The same goes for the tabs at the start of the lines of a shader, also in those of three.js: their words stay, so that they are still found.
export const strip = (code) => code.replace(COMMENT, '').replace(/\n[ \t]+/g, '\n');
// The worker's build ends with notes for the build itself, such as "this call changes nothing else". Nobody needs them any more.
const NOTE = /\/\* @__PURE__ \*\/ ?/g;
export const notes = () => ({ name: 'build-notes', apply: 'build', enforce: 'post', generateBundle(_, files) { for (const f of Object.values(files)) if (f.type === 'chunk') f.code = CREDIT + f.code.replace(NOTE, ''); } });
export default () => ({ name: 'shader-comments', apply: 'build', enforce: 'post', generateBundle(_, files) { for (const f of Object.values(files)) if (f.type === 'chunk') f.code = CREDIT + strip(f.code); } });
export const page = () => ({ name: 'credit', transformIndexHtml: (html) => html.replace('<!--credit-->', SHOWN) });
