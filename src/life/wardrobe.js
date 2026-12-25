// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Who somebody is: age, build, colours and clothes for the weather. Everyone is drawn from the same wide mix, wherever they are.
// Only what somebody does may change how likely a build is: most runners are slender. Never the place, the skin or the clothes.
import { WEAR, pack } from '../world/figures.js';

const SKINS = ['#dca687', '#d59d7b', '#d0946d', '#c98c62', '#c68b60', '#b67a4f', '#9c6440', '#7d4d30', '#623a24', '#4a2b1b'], HAIRS = ['#15100d', '#1b130f', '#241812', '#3a2618', '#54371f', '#7a5230', '#a87c48', '#5f2f1b'], GREYS = ['#8c8986', '#b5b2ae', '#d6d3ce', '#6d6a68'];
const COATS = ['#1c2027', '#25303e', '#2f3a34', '#3d3a36', '#54483b', '#7d6d58', '#4e2c2e', '#2f4152', '#454b40', '#98917f', '#151719', '#1f1f23', '#5a3832', '#b3a893', '#4c5760', '#6e6250', '#2f4a4a', '#33363b', '#59606a'], LIGHT = ['#dedad2', '#c3ccd2', '#c9ad9f', '#98a998', '#64839b', '#a0594d', '#c8b27a', '#3f4d66', '#e8e6e2', '#77708a', '#2f2f33'], TROUSERS = ['#3d5575', '#54708f', '#1b2230', '#26334a', '#14161a', '#2c2d30', '#4a4a48', '#6a5f4c', '#3b3f35', '#35455c', '#1d1d20'], SWIM = ['#1f3f6e', '#c2412f', '#17181b', '#1f7a72', '#d98a2b', '#6b3f86', '#2f8fc0', '#a3335a', '#3b5a34'], SPORT = ['#a4513a', '#3a6f84', '#7f8f4c', '#54406a', '#1f1f22', '#93506a', '#cfccc4', '#2c3a52'], EXTRAS = ['#5e2f2e', '#2f4356', '#7e6a48', '#38423a', '#17181b', '#9d958a', '#47384a', '#2f4a45', '#bdb6a9', '#4d5258'], RUNNING = ['#d8d8d4', '#d8d8d4', '#d9643a', '#2f6fb0', '#1a1a1c', '#7fae3a'], SHOES = ['#15151a', '#d2d0c8', '#2b2320', '#3c2a1d', '#22262c', '#5a5650', '#b9b6ae'];

// how warm it is: from the coldest to the warmest month, a little less at night
export const warmth = (climate, day, hour) => { const mid = (climate.coldest + climate.warmest) / 2; return mid - (climate.warmest - climate.coldest) / 2 * Math.cos((day - 20) / 365 * Math.PI * 2) - 1.5 * Math.cos((hour - 3) / 24 * Math.PI * 2) - 1.5; };

// The four builds, each with how broad it is drawn. Every model of a person carries one of these words as its `build`, so that p.build finds the ones that fit
export const BUILDS = { slender: [.90, .95], average: [.95, 1.05], muscular: [1.02, 1.12], heavy: [1.08, 1.32] };
// how likely each one is, by role or by what somebody takes part in. A city may say otherwise under "builds" in its people.json
export const LIKELY = { anyone: { slender: .30, average: .40, muscular: .13, heavy: .17 }, jog: { slender: .70, average: .20, muscular: .06, heavy: .04 }, run: { slender: .70, average: .19, muscular: .05, heavy: .06 }, volleyball: { slender: .35, average: .33, muscular: .27, heavy: .05 } };
export const buildOf = (rnd, likely) => { const l = Object.entries(likely); let r = rnd() * l.reduce((t, [, n]) => t + n, 0); return (l.find(([, n]) => (r -= n) < 0) || l[0])[0]; };

// rnd: a source of random numbers, role: walk, jog, dog, visit, elder, child, outreach, cleaner, police, gather, rest, and on the sand beach, swim or play (a child)
// likely: how likely each build is. A child has none: the four words are for grown people
export function dress(rnd, role, { temp, rain, likely = LIKELY[role] || LIKELY.anyone }) {
  const pick = (l) => l[Math.floor(rnd() * l.length)], odds = (p) => rnd() < p; let wear = 0; const on = (...k) => { for (const n of k) wear |= WEAR[n]; };
  const child = role === 'child' || role === 'play', elder = role === 'elder' || (!child && role !== 'jog' && odds(.13)), slim = odds(.5), sport = role === 'jog', duty = role === 'outreach' || role === 'cleaner' || role === 'police';
  const height = child ? .56 + rnd() * .22 : (slim ? .905 + rnd() * .10 : .965 + rnd() * .115) * (elder ? .965 : 1), build = child ? '' : buildOf(rnd, likely), [thin, wide] = BUILDS[build] || [.92, .92], broad = thin + rnd() * (build === 'heavy' ? rnd() : 1) * (wide - thin), shape = slim ? .90 + rnd() * .06 : .98 + rnd() * .06, head = child ? 1.30 - (height - .56) * .7 : 1 / Math.sqrt(height) * (slim ? .985 : 1);
  const s = Math.floor(rnd() * SKINS.length), skin = SKINS[s], hair = elder && odds(.85) ? pick(GREYS) : pick(s > 5 ? HAIRS.slice(0, 3) : HAIRS); let extra = pick(EXTRAS), top = pick(COATS), bottom = pick(TROUSERS), pattern = 0, leg = 0, sleeve = 0;
  if (slim) on(pick(elder ? ['bob', 'bob', 'short', 'bun'] : ['bob', 'long', 'long', 'bun', 'bun', s > 5 ? 'curly' : 'short'])); else { on(s > 6 && odds(.4) ? 'curly' : odds(.06) ? 'long' : 'short'); if (!child && odds(.34)) on('beard'); }
  const cold = temp < 9, warm = temp > 17;
  if (sport) { top = pick(SPORT); bottom = pick(['#15171b', '#1e2433', '#2b2b2f']); if (temp > 7) leg = .42 + rnd() * .12; if (temp > 12) sleeve = 1.16 + rnd() * .06; pattern = rain ? 4 : 5; if (odds(cold ? .4 : .2)) on(cold ? 'beanie' : 'cap'); }
  else if (cold || (temp < 13 && odds(.7))) { pattern = rain ? pick([4, 4, 1, 0]) : pick([1, 1, 0, 0, 4]); if (!child && odds(.36)) { on('coat'); pattern = pattern === 1 && odds(.5) ? 1 : 0; } if (odds(.36)) on('scarf'); if (cold && odds(.30)) { wear &= ~WEAR.curly; on('beanie'); } }
  else if (warm) { top = pick(LIGHT); pattern = pick([5, 5, 5, 2, 3]); sleeve = 1.13 + rnd() * .08; if (odds(.5)) leg = .44 + rnd() * .1; if (odds(.2)) on('cap'); }
  else { pattern = pick([5, 5, 2, 3, 0]); if (odds(.5)) top = pick(LIGHT); }
  if (slim && !sport && !duty && odds(warm ? .4 : .16)) { on('skirt'); leg = warm && odds(.75) ? .6 : 0; }
  if (!sport && !duty && !(wear & (WEAR.beanie | WEAR.cap))) { if (!slim && odds(.035)) { on('turban'); if (!child) on('beard'); wear &= ~(WEAR.short | WEAR.curly | WEAR.long); } else if (slim && odds(.05)) { on('scarfHead'); wear &= ~(WEAR.bob | WEAR.long | WEAR.bun | WEAR.curly | WEAR.scarf); } }
  if (wear & (WEAR.beanie | WEAR.cap)) if (wear & WEAR.curly) wear = wear & ~WEAR.curly | WEAR.short;
  if (role === 'visit' ? odds(.45) : role === 'outreach' || (!sport && !elder && odds(.22))) on('pack'); else if (!sport && !duty && role !== 'dog' && odds(.22)) on('tote');
  if (role === 'outreach' || role === 'cleaner') { on('vest'); pattern = 6; sleeve = 0; }
  if (role === 'police') { top = '#12161f'; bottom = '#10131a'; extra = '#10131a'; pattern = 0; sleeve = 0; leg = 0; wear &= ~(WEAR.coat | WEAR.skirt | WEAR.scarf | WEAR.beanie | WEAR.tote | WEAR.pack | WEAR.scarfHead | WEAR.long); on('cap'); }
  // rain: an umbrella, a hood, or just wet hair
  let holds = ''; if (rain && !sport && !duty && role !== 'dog' && role !== 'rest' && !child && odds(.55)) { holds = 'umbrella'; on('umbrella'); wear &= ~WEAR.cup; if (odds(.45)) extra = '#17181b'; } else if (rain && odds(.75) && !(wear & (WEAR.turban | WEAR.scarfHead | WEAR.beanie | WEAR.cap)) && !duty) { on('hood'); wear &= ~(WEAR.bun | WEAR.curly | WEAR.long); on('short'); }
  else if (!sport && !duty && !child && role !== 'dog' && role !== 'rest') { const r = rnd(); if (r < .10) holds = 'phone'; else if (r < .20) holds = 'cup'; else if (r < .42) holds = 'pockets'; if (holds === 'phone' || holds === 'cup') on(holds); }
  if (wear & WEAR.tote && (holds === 'pockets')) holds = '';
  // for the beach: swimsuits, trunks, or a shirt and shorts, all barefoot. Children always wear a shirt and shorts
  const sand = role === 'beach' || role === 'swim' || role === 'play'; if (sand) {
    const own = wear & (WEAR.short | WEAR.bob | WEAR.long | WEAR.bun | WEAR.curly | WEAR.beard | WEAR.turban | WEAR.scarfHead), covered = own & WEAR.scarfHead; wear = own; holds = ''; leg = .50; sleeve = 1.17; pattern = 5; bottom = pick(SWIM); top = pick(role === 'play' ? SPORT : LIGHT);
    if (covered) { leg = sleeve = 0; top = bottom; } else if (!child && slim && odds(.7)) { top = bottom; pattern = 8; sleeve = 2; leg = .86; } else if (!child && !slim && odds(.75)) { pattern = 7; top = skin; sleeve = 2; }
    if (role === 'swim') { if (wear & WEAR.long) wear = wear & ~WEAR.long | WEAR.bun; if (!(wear & (WEAR.turban | WEAR.scarfHead | WEAR.curly)) && odds(.25)) on('beanie'); } else if (!(wear & (WEAR.turban | WEAR.scarfHead)) && odds(.28)) { if (wear & WEAR.curly) wear = wear & ~WEAR.curly | WEAR.short; on('cap'); }
  }
  return { elder, child, build, holds, height, pace: sport ? 2.5 + rnd() * .9 : elder ? .82 + rnd() * .22 : 1.18 + rnd() * .36, wear,
    body: [height, broad, shape, head], tone: [pack(skin), pack(hair), pack(top), pack(bottom)], tone2: [pack(sand ? skin : pick(sport ? RUNNING : SHOES)), pack(extra), wear, rnd()], cut: [leg, sleeve, pattern] };
}
