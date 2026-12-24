// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Compares the three answers to "which model made the 3D?" in a pull request: the form, the commits and the landmark files.
// usage: PR_BODY="..." node tools/check-made-with.mjs <base commit> <head commit>
// It can't prove which model was used. It finds answers that are missing, not approved, or don't match.
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const IS_3D = /^(src\/(world|core)\/|src\/city\/(tile\.worker|styles)\.js|src\/play\/(bike|scooter)\.js|cities\/[^/]+\/(models|rooms)\/)/, LANDMARK = /^cities\/[^/]+\/(models|rooms)\/.+\.js$/;

// "| Claude Opus | 5.6 or higher |" -> { name: 'Claude Opus', word: 'opus', from: [5, 6], above: false }
export const approved = (text) => [...text.matchAll(/^\| *([^|]+?) *\| *(above )?(\d+)\.(\d+)[^|]*\|/gm)].map(([, name, above, a, b]) => ({ name, word: name.split(' ').at(-1).toLowerCase(), from: [+a, +b], above: !!above }));

// "claude-opus-5-6", "Opus 5.6" and "GPT-6.3 Astra" -> 'Claude Opus 5.6', 'GPT Astra 6.3'; anything unknown stays as it was written
export function read(answer, list) {
  const t = answer.trim().toLowerCase().replace(/(\d)-(?=\d)/g, '$1.'); if (/^(made )?by hand$/.test(t)) return { text: 'by hand', ok: true };
  const m = list.find((e) => new RegExp(`\\b${e.word}\\b`).test(t)), v = t.match(/(\d+)(?:\.(\d+))?/); if (!m || !v) return { text: answer.trim(), ok: false };
  const a = +v[1], b = +(v[2] || 0), d = a - m.from[0] || b - m.from[1]; return { text: `${m.name} ${a}.${b}`, ok: m.above ? d > 0 : d >= 0 };
}
const split = (s) => (s || '').replace(/<!--.*?-->|[*`]/gs, '').split(/,|;|\band\b|\+/).map((x) => x.trim()).filter(Boolean);

// what is wrong with the answers. commits: [{ id, message }] that change 3D; files: [{ name, text }] landmark files added or changed
export function compare({ body, commits, files }, list) {
  const bad = [], say = (t) => bad.push(t), known = (from, answers) => answers.map((a) => read(a, list)).map((r) => { if (!r.ok) say(`${from} names "${r.text}", which is not on the approved list`); return r.text; });
  const form = known('the pull request form', split(body.replace(/<!--.*?-->/gs, '').match(/3D made with:[ \t*]*(.*)/i)?.[1])); if (!form.length) say('the pull request form doesn\'t say what the 3D was made with');
  const seen = new Set();
  for (const { id, message } of commits) {
    const lines = [...message.matchAll(/^3D-made-with:[ \t]*(.+)$/gim)].flatMap((m) => split(m[1])); if (!lines.length) say(`commit ${id} has no line "3D-made-with:"`); for (const n of known(`commit ${id}`, lines)) seen.add(n);
    // many tools sign their commits with the name of the model
    for (const [, who] of message.matchAll(/^co-authored-by:\s*([^<\n]+)/gim)) { const r = read(who, list); if (/\d/.test(who) && /claude|gpt|gemini|grok|codex|copilot|llama|qwen|deepseek|mistral/i.test(who) && !form.includes(r.text)) say(`commit ${id} is signed by "${who.trim()}", which the form doesn't name`); }
  }
  for (const { name, text } of files) { const own = split(text.split('\n').slice(0, 15).join('\n').match(/3D made with:[ \t]*(.*)/i)?.[1]); if (!own.length) say(`${name} doesn't say "3D made with:" near the top`); else { const n = known(name, own); if (form.length && !n.some((x) => form.includes(x))) say(`${name} and the form name different models`); } }
  for (const n of seen) if (form.length && !form.includes(n)) say(`the commits name ${n}, the form doesn't`);
  for (const n of form) if (seen.size && !seen.has(n)) say(`the form names ${n}, no commit does`);
  return [...new Set(bad)];
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [base, head] = process.argv.slice(2), git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1e8 }), list = approved(readFileSync(new URL('../APPROVED_MODELS.md', import.meta.url), 'utf8')), start = git('merge-base', base, head).trim();
  const changed = git('diff', '--name-only', '--diff-filter=d', start, head).split('\n').filter((f) => IS_3D.test(f)); let bad = [];
  if (!changed.length) console.log('No 3D changed, so there is nothing to compare.');
  else {
    const commits = git('rev-list', '--no-merges', `${start}..${head}`).split('\n').filter(Boolean).filter((id) => git('diff-tree', '--no-commit-id', '--name-only', '-r', '--root', id).split('\n').some((f) => IS_3D.test(f))).map((id) => ({ id: id.slice(0, 7), message: git('log', '-1', '--format=%B', id) }));
    bad = compare({ body: process.env.PR_BODY || '', commits, files: changed.filter((f) => LANDMARK.test(f)).map((name) => ({ name, text: git('show', `${head}:${name}`) })) }, list);
    // one line each, with nothing in it that the page or the log could take for a command
    const clean = bad.map((b) => b.replace(/[^\w .,:;"'()/+-]/g, '').slice(0, 200)); console.log(clean.length ? clean.map((b) => `WRONG ${b}`).join('\n') : `ok    ${changed.length} changed 3D files, and all answers match`);
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, clean.length ? `### For the maintainer: which model made the 3D?\n\n${clean.map((b) => `- ${b}`).join('\n')}\n` : 'All answers about the 3D model match.\n');
  }
  process.exitCode = bad.length ? 1 : 0;
}
