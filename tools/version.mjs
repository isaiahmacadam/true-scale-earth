// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Which version goes online now, and which one was there before it? The website itself knows: every publish puts version.json beside the
// game, so the two can never disagree. .github/workflows/publish.yml runs this first and writes the new version.json with the site.
// usage: EVENT=workflow_dispatch BACK=false ALONE=false node tools/version.mjs        prints go, new, sha and state for the workflow
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { HOME } from '../src/settings.js';

const SHA = /^[0-9a-f]{40}$/, clean = (s) => ({ live: SHA.test(s?.live) ? s.live : null, before: SHA.test(s?.before) ? s.before : null, paused: s?.paused === true });

// now: what version.json says, or null when there is none. head: the newest version. changed: whether it differs from the one online. known: whether the one online is a version of this project
export function plan(now, { event, back = false, alone = false, head, changed = true, known = true }) {
  const s = clean(now), go = (sha, state, fresh = false) => ({ go: true, new: fresh, sha, state });
  if (back) return s.before ? go(s.before, { live: s.before, before: s.live, paused: true }) : { stop: 'There is no earlier version to go back to.', wrong: true };
  if (event === 'push') return s.live ? go(s.live, s) : { stop: 'There is no version online yet.' };                                    // only public/places.json is applied to the version that is online
  if (alone && !s.live) return { stop: 'The first version is published by hand.' };
  if (alone && s.paused) return { stop: 'Paused, because a version was taken back. Publishing by hand starts it again.' };
  if (alone && !known) return { stop: 'The website names a version that this project does not have, so there is nothing to compare the new one with. Publish by hand.', wrong: true };
  if (alone && !changed) return { stop: 'Nothing has changed.' };
  return go(head, { live: head, before: s.live && s.live !== head ? s.live : s.before, paused: false }, true);
}
// a page that isn't there means a first publish. Anything else that goes wrong stops the run, so that the way back is never forgotten
export async function online(get = fetch, wait = 10000) {
  for (let i = 0; ; i++) {
    const r = await get(`${HOME}version.json?${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(20000) }).catch((e) => ({ status: String(e.cause?.code || e.message) }));
    if (r.ok) return r.json(); if (r.status === 404) return null; if (i > 3) throw new Error(`${HOME}version.json can't be read: ${r.status}`); await new Promise((go) => setTimeout(go, wait));
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim(), tagged = () => { try { return { live: git('rev-parse', '-q', '--verify', 'refs/tags/live') }; } catch { return null; } };     // the first versions had a tag instead
  const head = git('rev-parse', 'HEAD'), now = await online() || (process.env.ALONE === 'true' ? null : tagged()), live = clean(now).live; let changed = true, known = true;
  if (live) try { git('cat-file', '-e', `${live}^{commit}`); } catch { known = false; }
  if (live && known) try { git('diff', '--quiet', live, head); changed = false; } catch { /* it differs */ }
  const p = plan(now, { event: process.env.EVENT, back: process.env.BACK === 'true', alone: process.env.ALONE === 'true', head, changed, known }); console.error(p.stop || `${p.new ? 'New version' : 'Version'} ${p.sha.slice(0, 7)}, before it ${p.state.before?.slice(0, 7) || 'none'}`);
  if (p.go) console.log(`go=true\n${p.new ? 'new=true\n' : ''}sha=${p.sha}\nstate=${JSON.stringify(p.state)}`); process.exitCode = p.wrong ? 1 : 0;
}
