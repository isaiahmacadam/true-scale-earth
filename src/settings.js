// The values that carry the decisions in DECISIONS.md, in one place. Each has a test in tests/.
// Change one only together with its entry there.
export const HEAD = {
  side: 60,                                           // degrees, the furthest the head turns while riding, everything added together
  up: 30, down: 32,                                   // degrees, for a held arrow key
  higher: 15, pause: 2,                               // keep the up arrow held: after this many seconds at the top, look this much higher
};
export const VIEW = 'KeyC';                            // from behind or from the seat, in a vehicle that has both
export const SWITCH = { key: 'KeyV', walk: 'KeyF' };   // V moves to the next way of getting around, F steps off and back on
export const BOOST = { 30: 60, 45: 100 };               // km/h while boost is held, for each speed mode of the bike and the scooter
// On foot, in km/h: the pace, the pace with boost held, and what the button calls them.
export const FOOT = { walk: { go: 6, boost: 12, label: 'Walk', fast: 'Jog' }, run: { go: 18, boost: 40, label: 'Run', fast: 'Sprint' } };
export const TRAFFIC = { none: 0, light: .45, heavy: 1 };   // how much of a full street each traffic setting shows, driving and parked
export const PEOPLE = { none: 0, light: .5, heavy: 1 };     // the same for the people on the sidewalks
export const AUTHOR = 'Isaiah Macadam';                         // named on the start page, under "About this city", in the finished files and in the licence. tests/credit.test.js compares them
export const PROFILE = 'https://github.com/isaiahmacadam', HANDLE = '@casualisaiah', X = 'https://x.com/casualisaiah';   // where to find the author
export const SOURCE = 'https://github.com/isaiahmacadam/true-scale-earth';   // the licence asks every copy to link to its source
export const HOME = 'https://truescale.earth/', HELP = `${HOME}contribute/`;   // where the game is online, and its page for people who want to help
export const COUNTER = 'truescale';                              // the name at goatcounter.com where visits are counted, see core/count.js. Empty: nothing is counted
