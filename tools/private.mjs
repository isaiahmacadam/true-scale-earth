// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Keys, private details and links to private chats: what must never be in a public project, neither in a file nor in the text of a
// commit or a pull request. Some tools add a link to the chat to commits and pull requests by themselves: take it out before you push.
// usage: PR_BODY="..." node tools/private.mjs <base commit> <head commit>     looks at the new commits and the text. check.mjs looks at the files
import { execFileSync } from 'node:child_process';
import { gunzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';

const EMAIL = 'email address', PRIVATE = [
  ['private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['access key', /\b(gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{30,}|sk-[A-Za-z0-9_-]{24,}|sbp_[a-f0-9]{30,}|AKIA[0-9A-Z]{16}|AIza[\w-]{35}|xox[abpr]-[\w-]{10,})/],
  ['login token', /\beyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]{10,}/],
  ['password or secret', /\b(password|passwd|secret|api_?key|access_?token)\b["']?\s*[:=]\s*["'][^"'\s]{8,}["']/i],
  [EMAIL, /\b[\w.+-]+@(?!users\.noreply\.github\.com)[a-z0-9-]+(\.[a-z0-9-]+)*\.(com|ca|org|net|io|dev|app|me)\b/i],
  ['folder on someone\'s computer', /(\/Users\/|\/home\/|\/mnt\/|C:\\Users\\)[\w.-]+/],
  ['link to a private chat', /claude\.ai\/(code|chat|artifact|project)\/\w|chatgpt\.com\/(c|share|codex)\/|^claude-session:/i],
];
// what is private in a text, line by line. It names the kind and the line, and never repeats what it found
export const privateIn = (text, signed = false) => text.split('\n').flatMap((line, i) => PRIVATE.filter(([what, look]) => !(signed && what === EMAIL) && look.test(line)).map(([what]) => ({ what, line: i + 1 })));
// a file as text: packed ones are opened, and null means that it isn't text
export function textOf(b) { try { if (b[0] === 0x1f && b[1] === 0x8b) b = gunzipSync(b); } catch { return null; } return b.includes(0) ? null : b.toString('utf8'); }
// commits: [{ id, message }]. Everybody may sign a commit with their own address, so that is no fault
// The creator's name is written "Isaiah Macadam". All in small letters is right in an address or an account name, and other people may be called something close to it
export const misspelt = (text) => text.split('\n').flatMap((line, i) => [...line.matchAll(/(isaiah )?(ma?c[ -]?adam)\b/gi)].filter(([all, first, last]) => first ? all !== 'Isaiah Macadam' : /^ma/i.test(last) && !/^[Mm]acadam$/.test(last)).map(() => ({ what: 'the name of the creator, which is spelled Isaiah Macadam,', line: i + 1 })));
export const privateCommits = (commits) => commits.flatMap(({ id, message }) => privateIn(message, true).map(({ what }) => `${what} in the text of commit ${id}`));
export const commitsOf = (...range) => execFileSync('git', ['log', '--format=%h%x00%B%x01', ...range], { encoding: 'utf8', maxBuffer: 1e8 }).split('\x01').map((c) => c.trim().split('\0')).filter((c) => c[1]).map(([id, message]) => ({ id, message }));

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const [base, head = 'HEAD'] = process.argv.slice(2), found = [...privateCommits(commitsOf(`${base}..${head}`)), ...privateIn(process.env.PR_BODY || '').map(({ what }) => `${what} in the text of the pull request`)];
  const names = [...commitsOf(`${base}..${head}`).map(({ id, message }) => [message, `the text of commit ${id}`]), [process.env.PR_BODY || '', 'the text of the pull request']].flatMap(([text, where]) => misspelt(text).map(({ what }) => `WRONG ${what} in ${where}`));
  if (names.length) console.log([...new Set(names)].join('\n'));
  console.log(found.length ? [...new Set(found)].map((f) => `WRONG ${f}`).join('\n') + '\nTake it out before anybody merges this, and never push a key again that was seen here: replace it.' : 'ok    nothing private in the commits or the text'); process.exitCode = found.length || names.length ? 1 : 0;
}
