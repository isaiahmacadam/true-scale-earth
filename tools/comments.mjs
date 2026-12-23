// Leaves the comments inside shader text out of the finished build. The build already drops all others, so whatever
// still starts with // and runs to the end of a line sits in a shader. Addresses and quoted text are left alone.
// The one comment that the finished files of the program carry: who made it, the licence and the source.
import { AUTHOR, SOURCE } from '../src/settings.js';
export const CREDIT = `/*! True Scale Earth. Created by ${AUTHOR}. Copyright 2026 ${AUTHOR} and contributors. AGPL-3.0-or-later, this credit has to stay: ${SOURCE} */\n`;
const COMMENT = /(?<![:'"/\\])\/\/[^\n`"$]*(?=\n)/g;
export const strip = (code) => code.replace(COMMENT, '');
export default () => ({ name: 'shader-comments', apply: 'build', enforce: 'post', generateBundle(_, files) { for (const f of Object.values(files)) if (f.type === 'chunk') f.code = CREDIT + strip(f.code); } });
