// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What the wind does for the next few minutes: { left: seconds, gain: times the usual strength, blow: at least so many m/s,
// way: radians from the usual direction }. Loaded after the start, see wind.js. Over Burrard Inlet it goes along the water, from the west or
// from the east. East winds are the more frequent ones, most of all in winter and with rain. On fair afternoons from May to
// September a sea breeze comes in from the west on six days in ten. Strong winds belong to winter fronts.
// Source: R. E. Thomson, Oceanography of the British Columbia Coast, Fisheries and Oceans Canada, 1981, chapter 10. How often it is
// calm or really blows, and for how many minutes, is ours: peaceful most of the time, and now and then a day to remember.
export function spell(weather, day, hour, rnd = Math.random) {
  const winter = .5 + .5 * Math.cos((day - 15) / 58.1), wet = weather === 'rain', inland = !wet && winter < .35 && hour > 11 && hour < 19 && rnd() < .6, luck = rnd(), strong = .05 + .1 * winter + .05 * wet;
  const way = (rnd() < (inland ? 0 : wet ? .75 : .52 + .12 * winter) ? Math.PI : 0) + (rnd() - .5) * .8, long = rnd();
  if (luck < strong) return { left: 150 + 150 * long, gain: 1.2, blow: 10.5 + 3.5 * rnd(), way };
  if (luck < strong + .22 && !inland) return { left: 240 + 240 * long, gain: .25 + .25 * rnd(), blow: 0, way };
  return { left: 240 + 300 * long, gain: (inland ? 1.1 : .75) + .5 * rnd(), blow: 0, way };
}
