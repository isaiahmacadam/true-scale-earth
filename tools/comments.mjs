// Leaves the comments inside shader text out of the finished build. The build already drops all others, so whatever
// still starts with // and runs to the end of a line sits in a shader. Addresses and quoted text are left alone.
const COMMENT = /(?<![:'"/\\])\/\/[^\n`"$]*(?=\n)/g;
export const strip = (code) => code.replace(COMMENT, '');
export default () => ({ name: 'shader-comments', apply: 'build', enforce: 'post', generateBundle(_, files) { for (const f of Object.values(files)) if (f.type === 'chunk') f.code = strip(f.code); } });
