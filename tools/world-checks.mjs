// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The checks that walk, ride and fly through a finished city. Each is a job of its own, so that several run side by side.
// tools/check.mjs starts them all. One alone: node tools/world-checks.mjs <job> [city]
import { limitsOf, measured } from './limits.mjs';
import { checkStanding, sayStanding } from './check-standing.mjs';
import { checkDoors, sayDoor } from './check-doors.mjs';
import { checkAfloat, sayAfloat } from './check-afloat.mjs';
import { checkThrough, sayThrough } from './check-through.mjs';
import { checkAutopilot } from './check-autopilot.mjs'; import { checkCareful, KINDS } from './check-careful.mjs'; import { checkStoplines } from './check-stoplines.mjs';
import { checkOverlap, sayOverlap } from './check-overlap.mjs';
import { checkBent, sayBent } from './check-bent.mjs';
import { checkWalls } from './check-walls.mjs';
import { checkHanging, sayHanging } from './check-hanging.mjs';
import { checkBelow, sayBelow } from './check-below.mjs'; import { checkColumns, sayColumn } from './check-columns.mjs';
import { checkSlits } from './check-slits.mjs'; import { checkPoking, sayPoking } from './check-poking.mjs';
import { checkFlicker } from './check-flicker.mjs';
import { checkRoofs, sayRoof } from './check-roofs.mjs';
import { checkBalconies, sayBalcony } from './check-balconies.mjs';
import { checkMachines, sayMachine } from './check-machines.mjs';
import { checkBumps, sayBump } from './check-bumps.mjs';
import { checkQuays } from './check-quays.mjs';
import { checkHumps, sayHump } from './check-humps.mjs';
import { checkWaves, sayWaves } from './check-waves.mjs';
import { checkBorders, sayBorder, borderSummary } from './check-borders.mjs';
import { checkPaving } from './check-paving.mjs';
import { checkMeetings, places } from './check-meetings.mjs';
import { checkPonds, sayPond } from './check-ponds.mjs';
import { checkSpikes } from './check-spikes.mjs';
import { checkShore, sayShore } from './check-shore.mjs';
import { LIMIT as OPEN, checkWaterside, sayWaterside } from './check-waterside.mjs';
import { checkPaths, sayPath } from './check-paths.mjs';
import { checkRails, sayRail } from './check-rails.mjs';
import { checkRailings, sayRailing } from './check-railings.mjs';
import { checkRoads } from './check-roads.mjs';
import { checkRide } from './check-ride.mjs';
import { checkJumps } from './check-jumps.mjs';
import { checkFlight } from './check-flight.mjs';
import { checkGround, countGround } from './check-ground.mjs';
import { checkEdges, isHard, sayEdge } from './check-edges.mjs';
import { checkRoam, countRoam } from './check-roam.mjs';
import { checkInside, sayInside } from './check-inside.mjs';
import { checkSeams, countSeams, saySeam } from './check-seams.mjs';
import { checkStubs, sayStub } from './check-stubs.mjs';
import { checkStairs, countStairs, sayStairs } from './check-stairs.mjs';

const report = (ok, text) => console.log(`${ok ? 'ok   ' : 'WRONG'} ${text}`);
const atMost = (what, value, limit, unit = '') => report(value <= limit, `${what}: ${+value.toFixed(1)}${unit}, limit ${limit}${unit}${measured(limit, value)}`);

export const JOBS = {
  async seams(city) {
    const LIMIT = limitsOf(city), all = await checkSeams(city), n = countSeams(all), what = { gap: 'slits in the ground beside hand-made places', over: 'lawns and paths that stand open where they are higher than a hand-made place', open: 'edges of hand-made ground without a side', thin: 'floors that one looks in under', foot: 'walls that stop above the ground', roof: 'narrow holes in a roof, down to the sea' };
    for (const [k, text] of Object.entries(what)) { atMost(`${city} ${text}`, n[k], LIMIT.seams[k] ?? 0); if (n[k] > (LIMIT.seams[k] ?? 0)) for (const o of all.filter((o) => o.kind === k).slice(0, 10)) console.log(`      ${saySeam(o)}`); }
  },
  async stubs(city) {
    const LIMIT = limitsOf(city), all = await checkStubs(city); atMost(`${city} thin strips that stick out of the ground and hold nothing`, all.length, LIMIT.stubs); if (all.length > LIMIT.stubs) for (const o of all.slice(0, 20)) console.log(`      ${sayStub(o)}`);
  },
  async stairs(city) {
    const LIMIT = limitsOf(city), { spots, walls } = await checkStairs(city), n = countStairs(spots), what = { crossed: 'terrace walls that cut through a flight of steps', bare: 'terrace walls that end as a bare block', wavy: 'terrace walls with a wavy top', free: 'flights of steps whose side stands free' };
    for (const [k, text] of Object.entries(what)) { atMost(`${city} ${text}, of ${walls} walls`, n[k], LIMIT.stairs[k] ?? 0); if (n[k] > (LIMIT.stairs[k] ?? 0)) for (const o of spots.filter((o) => o.kind === k).slice(0, 10)) console.log(`      ${sayStairs(o)}`); }
  },
  // the slowest first, so that nothing long is left for the end
  ...Object.fromEntries([0, 1, 2, 3].map((k) => [`jumps-${k + 1}`, async (city) => {
    const jumps = await checkJumps(city, null, 24, [k, 4]); atMost(`${city} places that hold the bike, part ${k + 1} of 4, in ${jumps.flights} jumps around the landmarks`, jumps.places.length, 0); for (const p of jumps.places.slice(0, 10)) console.log(`      ${p.k} at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.kmh} km/h`);
  }])),
  async roam(city) {
    const LIMIT = limitsOf(city); const roam = await checkRoam(city), met = countRoam(roam.spots); for (const k of Object.keys(met)) atMost(`${city} robot rider on ${roam.km.toFixed(0)} km, ${k}`, met[k], LIMIT.roam[k] ?? 0);
  },
  async inside(city) {
    const LIMIT = limitsOf(city); const { trees, things, out } = await checkInside(city); atMost(`${city} trees and street furniture inside a building, of ${trees + things}`, out.length, LIMIT.inside); for (const o of out.slice(0, 20)) console.log(`      ${sayInside(o)}`);
  },
  async standing(city) {
    const stand = await checkStanding(city); atMost(`${city} lamps, signs, trees and parked cars in the water or in the air, of ${stand.count}`, stand.wrong.length, 0); for (const o of stand.wrong.slice(0, 20)) console.log(`      ${sayStanding(o)}`);
  },
  async doors(city) {
    const LIMIT = limitsOf(city), doors = await checkDoors(city); for (const [kind, what] of [['below', 'doors that lie below the ground before them'], ['above', 'doors with a high step before them'], ['nothing', 'doors with no ground before them']]) { const l = doors.found.filter((o) => o.kind === kind); atMost(`${city} ${what}, of ${doors.count}`, l.length, LIMIT.doors[kind]); if (l.length > LIMIT.doors[kind]) for (const o of l.slice(0, 10)) console.log(`      ${sayDoor(o)}`); }
  },
  async afloat(city) {
    const { count, afloat, twice, sunk } = await checkAfloat(city); atMost(`${city} ordinary buildings in open water or below the pier they stand on, and buildings of the map inside a hand-made one, of ${count} parts`, afloat.length + twice.length + sunk.length, 0); for (const o of [...afloat, ...twice, ...sunk].slice(0, 20)) console.log(`      ${sayAfloat(o)}`);
  },
  async through(city) {
    const cut = await checkThrough(city); atMost(`${city} rocks, trees, lamps, cars and boats that come up through a ramp, dock, step or bridge, of ${cut.count}`, cut.wrong.length, 0); for (const o of cut.wrong.slice(0, 20)) console.log(`      ${sayThrough(o)}`);
  },
  async humps(city) {
    const LIMIT = limitsOf(city); const h = checkHumps(city); atMost(`${city} humps along ${h.km.toFixed(0)} km of shore, quays and seawall path`, h.found.length, LIMIT.humps); for (const o of h.found.slice(0, 12)) console.log(`      ${sayHump(o)}`);
  },
  async ponds(city) {
    const LIMIT = limitsOf(city), r = checkPonds(city); atMost(`${city} metres where the water of a pond stands above everything beside it, of ${r.metres.toFixed(0)}`, r.open.reduce((n, o) => n + o.long, 0), LIMIT.ponds, ' m'); for (const o of r.open.slice(0, 20)) console.log(`      ${sayPond(o)}`);
    atMost(`${city} sharp corners on ${r.banks.metres.toFixed(0)} m of earth banks round ponds`, r.banks.sharp.length, LIMIT.banks); for (const o of r.banks.sharp.slice(0, 20)) console.log(`      ${o.turn.toFixed(0)}° at ${o.x.toFixed(0)}, ${o.y.toFixed(0)}`);
  },
  async railings(city) {
    const LIMIT = limitsOf(city); const { wrong } = checkRailings(city); atMost(`${city} railings across a path, and corners in the side of a footbridge`, wrong.length, LIMIT.railings); for (const o of wrong.slice(0, 20)) console.log('       ' + sayRailing(o));
  },
  async waves(city) {
    const LIMIT = limitsOf(city); const all = checkWaves(city), sum = (k) => all.reduce((n, q) => n + q[k].length, 0), bad = all.filter((q) => q.wave.length + q.lean.length); atMost(`${city} metres of quay walk that wave or lean`, sum('wave') + sum('lean'), LIMIT.waves, ' m'); if (bad.length) console.log(sayWaves(bad).replace(/^/gm, '      '));
  },
  async paths(city) {
    const LIMIT = limitsOf(city), all = await checkPaths(city); atMost(`${city} places where grass stands on paving or a lawn stays bare, 3 m² or more`, all.length, LIMIT.paths); for (const o of all.slice(0, 10)) console.log(`      ${sayPath(o)}`);
  },
  ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((k) => [`borders-${k + 1}`, async (city) => {
    const result = await checkBorders(city, [k, 6]);
    console.log(`      ${city} part ${k + 1} of 6: ${borderSummary(result)}`);
    if (!result.found.length) report(true, `${city} tile borders and corners meet, part ${k + 1} of 6`);
    for (const o of result.found) report(false, sayBorder(city, o));
  }])),
  async paving(city) {
    const LIMIT = limitsOf(city), { found } = await checkPaving(city, 1); for (const [kind, what] of [['hole', 'holes in the ground'], ['buried', 'places where grass, soil or rock lies over paving'], ['step', 'places where two pieces of ground meet at different heights, without a curb or a wall']]) { const all = found.filter((f) => f.kind === kind); atMost(`${city} ${what}`, all.length, LIMIT.paving[kind]); if (all.length > LIMIT.paving[kind]) for (const f of all.slice(0, 10)) console.log(`      ${f.x}, ${f.y}: ${f.what}`); }
  },
  // how ugly the places are where two surfaces meet, in about square metres of something wrong: a repair that moves a fault next door shows here
  async meetings(city) {
    const LIMIT = limitsOf(city), { found } = await checkMeetings(city, 1); for (const [kind, what] of [['ragged', 'strips and scraps of one surface in another'], ['tilt', 'paving that leans'], ['cliff', 'lawns and paths that end in the air above water'], ['drowned', 'land below the water beside it'], ['crease', 'sharp folds beside paving'], ['corner', 'ponds with straight sides']]) { const all = found.filter((f) => f.kind === kind); atMost(`${city} ${what}, how much of it somebody sees`, all.reduce((n, f) => n + f.sight, 0), LIMIT.meetings[kind]); if (all.reduce((n, f) => n + f.sight, 0) > LIMIT.meetings[kind]) for (const p of places(all).slice(0, 10)) console.log(`      ${p.x}, ${p.y}: ${p.sight}`); }
  },
  async spikes(city) {
    const LIMIT = limitsOf(city), found = await checkSpikes(city, 1); for (const [kind, what] of [['spike', 'single places where ground, rock or sand shoots up'], ['pit', 'single places where it drops into a hole'], ['wall', 'places where a wall or railing jumps up'], ['splinter', 'loose splinters of hand-made models']]) { const all = found.filter((f) => f.kind === kind); atMost(`${city} ${what}`, all.length, LIMIT.spikes[kind]); if (all.length > LIMIT.spikes[kind]) for (const f of all.slice(0, 10)) console.log(`      ${f.x}, ${f.y}: ${f.what}`); }
  },
  async shore(city) {
    for (const [ok, text] of sayShore(checkShore(city))) report(ok, `${city} ${text}`);
    const { metres, places } = await checkWaterside(city); atMost(`${city} looks from the water in below the land, along ${(metres / 1000).toFixed(0)} km of shore`, Math.round(places.reduce((n, o) => n + o.long, 0)), OPEN, ' m'); for (const o of places.slice(0, 6)) console.log(`      ${sayWaterside(o)}`);
  },
  async bumps(city) {
    const ride = await checkBumps(city); if (!ride) return;
    atMost(`${city} abrupt ground changes, blocked cycle crossings or long flights on nine rides along ${ride.km.toFixed(2)} km of seawall`, ride.bad.length, 0);
    for (const b of ride.bad.slice(0, 12)) console.log(`      ${sayBump(b)}`);
    // Single curbs elsewhere may be real. Keep their locations in the ride log.
    for (const b of ride.all) if (b.right === 0 && b.speed === 45 && b.curb >= .12 && !ride.bad.includes(b)) console.log(`      Check curb on the route at ${sayBump(b)}`);
  },
  async quays(city) {
    const quays = await checkQuays(city); atMost(`${city} seawall rides that stop halfway, of ${quays.length}`, quays.filter((r) => !r.done).length, 0); for (const r of quays.filter((r) => !r.done)) console.log(`      ${r.name} ${r.how}, ${r.way}, at ${r.at}`);
  },
  async rails(city) {
    const rails = await checkRails(city); atMost(`${city} places where trains or their track are on the wrong side of the ground, on ${rails.km.toFixed(1)} km in the open`, rails.spots.length, 0); for (const o of rails.spots.slice(0, 20)) console.log(`      ${sayRail(o)}`);
  },
  async walls(city) {
    const loose = (await checkHanging(city)).places; atMost(`${city} loose pieces of models that hang in the air`, loose.length, 0); for (const o of loose.slice(0, 20)) console.log(`      ${sayHanging(o)}`);
    const under = (await checkBelow(city)).places; atMost(`${city} beams that come out from under a bridge`, under.length, 0); for (const o of under.slice(0, 20)) console.log(`      ${sayBelow(o)}`);
    const posts = checkColumns(city); atMost(`${city} columns below bridges that stand beside their deck, in a street, in a house or on a railway, of ${posts.columns}`, posts.wrong.length, 0); for (const o of posts.wrong.slice(0, 20)) console.log(`      ${sayColumn(o)}`);
    const open = (await checkWalls(city)).filter((r) => r.area > r.may); atMost(`${city} landmarks with a missing wall`, open.length, 0); for (const r of open) console.log(`      ${r.name}: ${r.area.toFixed(0)} m2 of wall shows both sides, ${r.may} may; the largest at ${r.spots[0].at.map((q) => q.toFixed(0)).join(', ')}`);
  },
  async slits(city) {
    const slit = (await checkSlits(city)).filter((r) => r.spots.length > r.may); atMost(`${city} landmarks with a new slit between two walls`, slit.length, 0); for (const r of slit) console.log(`      ${r.name}: ${r.spots.length} slits, ${r.may} may; at ${r.spots.map((o) => o.at.map((q) => q.toFixed(0)).join(', ')).join('; ')}`);
    const poke = (await checkPoking(city)).filter((r) => r.spots.length > r.may); atMost(`${city} landmarks with a part that comes out through their own wall`, poke.length, 0); for (const r of poke) console.log(`      ${sayPoking(r)}`);
  },
  async roofs(city) {
    const LIMIT = limitsOf(city); const { parts, spots } = await checkRoofs(city); atMost(`${city} roofs with a hole or a gap above the walls, of ${parts}`, spots.length, LIMIT.roofs); for (const r of spots.slice(0, 10)) console.log(`      ${sayRoof(r)}`);
  },
  async machines(city) {
    const { count, spots } = await checkMachines(city); atMost(`${city} machines on roofs that stand across an edge, in a wall, crooked or in the air, of ${count}`, spots.length, 0); for (const m of spots.slice(0, 20)) console.log(`      ${sayMachine(m)}`);
  },
  async balconies(city) {
    const { count, spots } = await checkBalconies(city); atMost(`${city} balconies that hang in the air or run into another wall, of ${count}`, spots.length, 0); for (const o of spots.slice(0, 20)) console.log(`      ${sayBalcony(o)}`);
  },
  async flicker(city) {
    const LIMIT = limitsOf(city); const flicker = await checkFlicker(city); atMost(`${city} surfaces that flicker, ${flicker[0] ? `the largest at ${flicker[0].where} ${flicker[0].x}, ${flicker[0].y}` : 'none'}`, flicker.reduce((n, p) => n + p.area, 0), LIMIT.flicker, ' m²');
  },
  async overlap(city) {
    const LIMIT = limitsOf(city); const over_ = await checkOverlap(city); atMost(`${city} places where two surfaces lie in one`, over_.spots.length, LIMIT.overlaps); for (const o of over_.spots.slice(0, 10)) console.log(`      ${sayOverlap(o)}`);
  },
  async bent(city) {
    const LIMIT = limitsOf(city); const bent = await checkBent(city); atMost(`${city} paving steeper than 1 in 3`, bent.shore + bent.land, LIMIT.bent, ' m²'); for (const b of bent.spots.slice(0, 10)) console.log(`      ${sayBent(b)}`);
  },
  async autopilot(city) {
    const alone = await checkAutopilot(city, 3); atMost(`${city} autopilot rides that get lost or fall in, of ${alone.length}`, alone.filter((r) => r.lost + r.wet).length, 0);
  },
  async stoplines(city) {
    const LIMIT = limitsOf(city), all = checkStoplines(city); atMost(`${city} lights where cars wait past the painted line, of ${all.count}`, all.past, LIMIT.stoplines.past); atMost(`${city} lights where they wait well before it`, all.early, LIMIT.stoplines.early); for (const o of all.spots.slice(0, 5)) console.log(`      ${o.x.toFixed(0)}, ${o.y.toFixed(0)}: ${o.past.toFixed(1)} m past the line`);
  },
  // the same among traffic and people: what it touches, and whether it stops for the lights
  async careful(city) {
    const LIMIT = limitsOf(city); const { count, km } = await checkCareful(city, { minutes: 2, starts: 12 }); for (const k of KINDS) atMost(`${city} autopilot in traffic, ${km.toFixed(0)} km: ${k}`, count[k], LIMIT.careful[k]);
  },
  // what an eye catches at once, and what a robot cyclist runs into; each kind has its own limit
  async ground(city) {
    const LIMIT = limitsOf(city); const ground = await checkGround(city), seen = countGround(ground.places); for (const k of new Set([...Object.keys(LIMIT.ground), ...Object.keys(seen)])) atMost(`${city} ground, ${k}`, seen[k] || 0, LIMIT.ground[k] ?? 0);
  },
  async edges(city) {
    const LIMIT = limitsOf(city); const edges = (await checkEdges(city)).spots.filter((o) => !o.known && isHard(o)), sum = (deep) => Math.round(edges.filter((o) => (o.deep > 2.5) === deep).reduce((n, o) => n + o.long, 0)); atMost(`${city} open edges with a fall of more than 2.5 m`, sum(true), LIMIT.openEdges.high, ' m'); atMost(`${city} open edges with a smaller fall`, sum(false), LIMIT.openEdges.low, ' m'); for (const o of edges.slice(0, 10)) console.log(`      ${sayEdge(o)}`);
  },
  async roads(city) {
    const LIMIT = limitsOf(city); const roads = checkRoads(city); atMost(`${city} rough places on ${roads.km.toFixed(0)} km of street`, roads.spots.length, LIMIT.roughRoads);
  },
  async flight(city) {
    const flight = await checkFlight(city, 1); if (flight) report(!flight.wrong.length, `${city} from the air: ${flight.wrong.length ? flight.wrong.join('; ') : flight.lines.join('; ')}`);
  },
  async ride(city) {
    const LIMIT = limitsOf(city); const ride = await checkRide(city); atMost(`${city} rough places on a ride of ${ride.km.toFixed(0)} km`, ride.spots.length, LIMIT.roughRides);
    atMost(`${city} ground triangles`, ride.tris, LIMIT.rideTriangles);
  },
};

if (process.argv[1]?.endsWith('world-checks.mjs')) {
  const [job, city = 'vancouver'] = process.argv.slice(2);
  if (JOBS[job]) await JOBS[job](city); else { console.log(`Jobs: ${Object.keys(JOBS).join(', ')}`); process.exitCode = 1; }
}
