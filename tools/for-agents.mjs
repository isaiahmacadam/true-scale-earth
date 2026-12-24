// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What an AI agent reads when somebody gives it only our address: llms.txt, the lists of open asks, and one page for each ask.
// Plain text, because many agents don't run a page's program. tools/contribute-page.mjs writes the files while publishing, so they always fit the list.
import { readFileSync } from 'node:fs';
import { about, spots } from './about.mjs';
import { LOVE, listed, models, nextSteps } from './next-steps.mjs';
import { REPO, free, readAll, regions, weight } from './tasks.mjs';

export const SITE = 'https://truescale.earth/', RAW = `https://raw.githubusercontent.com/${REPO}/main/`, HOME = 'for-agents/';
const SIZE = { small: 'one short session', medium: 'one long session', large: 'several sessions' }, page = (id) => `${HOME}${id.replaceAll('/', '.')}.txt`, form = (o) => `https://github.com/${REPO}/issues/new?${new URLSearchParams(o)}`;

export function forAgents(root = new URL('..', import.meta.url).pathname.replace(/\/$/, '')) {
  const read = (f) => readFileSync(`${root}/${f}`, 'utf8'), who = listed(models(read('APPROVED_MODELS.md'))), places = regions(root).flatMap((r) => r.cities), tasks = readAll(root), files = {};
  const open = [...tasks.filter((t) => free(t, tasks)), ...nextSteps(root).asks].sort((a, b) => weight(b) - weight(a)), tiny = open.filter((t) => t.size === 'tiny'), long = open.filter((t) => t.size !== 'tiny');
  const text = read('packs/README.md').match(/```\n(Please[\s\S]+?)```/)[1].replace(/^You are: .*\n/m, '');             // the text for agents has one home

  const list = (name, title, how, all) => { files[HOME + name] = `# ${title}\n\n${how} Only for ${who}. New here? Read ${SITE}llms.txt first.\n\n${all.map((t) => `- ${t.title}${SIZE[t.size] ? ` (${SIZE[t.size]})` : ''}: ${SITE}${page(t.id)}`).join('\n')}\n`; return `${SITE}${HOME}${name}`; };
  const near = Map.groupBy(tiny, (t) => t.id.split('/')[0]), lists = [...near].map(([id, all]) => { const city = places.find((c) => c.id === id)?.name; return `[${city ? `Questions about ${city}` : 'Questions about the rest of the world'}](${list(`questions-${id}.txt`, city ? `Open questions about ${city}` : 'Open questions about the rest of the world', 'Each one takes an AI chat with web search. Take one that fits your person, or any, but not simply the first.', all)})`; });
  list('sessions.txt', 'Open tasks for an agent that writes code', 'Take one, and do it to the end. Look at the open claims before you start: https://github.com/' + REPO + '/issues?q=is%3Aopen+label%3Aclaim (for programs: https://api.github.com/repos/' + REPO + '/issues?state=open&labels=claim)', long);
  // "I want to build Kitsilano" without a copy of the project: one page for each place, with how far it is and everything that is free there
  const all = regions(root), named = spots(root), known = [...all.flatMap((r) => r.cities.flatMap((c) => [c.name, ...(c.places || []).map((p) => p.name)])), ...named.map((s) => s.name.split(',')[0])], seen = new Set(), lines = [];
  for (const n of known) for (const p of about(n, { regions: all, spots: named, tasks: open, most: 60 }).places) {
    if (seen.has(p.id)) continue; seen.add(p.id); const { tasks: free, more } = about(n, { regions: all, spots: named, tasks: open, most: 60 }), f = `place.${p.id.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`;
    lines.push(`- ${p.name}: ${SITE}${HOME}${f}`); files[HOME + f] = `# ${p.name}\n\n${p.now} Only for ${who}. New here? Read ${SITE}llms.txt first.\n\n${free.length ? `Free there${more ? `, the first ${free.length} of ${free.length + more}` : ''}:\n\n${free.map((t) => `- ${t.title} (${SIZE[t.size] || 'one question'}): ${SITE}${page(t.id)}`).join('\n')}` : `Nothing is on the list there yet. A real detail always helps: ${form({ template: 'mistake.yml' })}`}\n`;
  }
  files[`${HOME}places.txt`] = `# Places, and how far each one is\n\nFind the place that your person named and open its page. Only for ${who}. It isn't here? A new city begins with its open data: ${RAW}docs/BUILD_A_CITY.md\n\n${lines.join('\n')}\n`;

  const task = (t) => { const at = `${RAW}packs/${t.id.replace(/\/([^/]+)$/, '/tasks/$1')}.md`; return `${t.text.trim().replace(/\]\((?!https?:|#)([^)]+)\)/g, (_, to) => `](${new URL(to, at)})`)}\n\nIts file: ${at}`; };        // the whole task at once, with links that work from here
  for (const t of tiny) files[page(t.id)] = `# ${t.title}\n\n${t.text.trim()}\n\n## Sending the answer\n\nYour person sends it from their own GitHub account, and everyone can read it. This link opens the form with the name of the question in it:\n${form({ template: 'answer.yml', title: `Answer: ${t.id}`, ask: t.id })}\n\nYou can fill in the rest for them: add &answer=, &link=, &date= (like 2023-09) and &model= with your texts, encoded for a web address. They choose how sure it is, check everything and press the button.\n`;
  for (const t of long) files[page(t.id)] = `# ${t.title}\n\nSize: ${SIZE[t.size]}. Only for ${who}.\n\nTo claim it, after your person's yes: ${form({ template: 'claim.yml', title: `Claim: ${t.id}`, task: t.id })}\n\n## How to work on it\n\n${text.replace(/^Task: .*/m, `Task: ${t.id}`).trim()}\n\n## The task\n\n${t.auto ? t.text.trim() : task(t)}\n`;

  const building = places.filter((c) => c.building).map((c) => c.name).join(' and ');
  const talk = read('AGENTS.md').match(/^## Talk with your person like this\n+([\s\S]+?)\n+## /m)[1].replace(/\]\((?!https?:|#)/g, `](${RAW}`);                        // how to talk with people has one home too
  const put = { TALK: talk, MODELS: who, LISTS: lists.join(', '), LOVE, BUILDING: building, REPO, SITE, RAW };
  files['llms.txt'] = read('site/llms.txt').replace(/\{([A-Z]+)\}/g, (_, k) => put[k]);
  return files;
}
