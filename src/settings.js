// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The values that carry the decisions in DECISIONS.md, in one place. Each has a test in tests/.
// Change one only together with its entry there.
export const HEAD = {
  side: 60,                                           // degrees, the furthest the head turns while riding, everything added together
  up: 30, down: 32,                                   // degrees, for a held arrow key
  higher: 15, pause: 2,                               // keep the up arrow held: after this many seconds at the top, look this much higher
};
export const VIEW = 'KeyC';                            // from behind or from the seat, in a vehicle that has both
export const SWITCH = { key: 'KeyV', walk: 'KeyF' };   // V moves to the next way of getting around, F steps off and back on
export const HOLD = .25;                               // seconds: held longer than this, V opens the row to choose from
export const BOOST = { 30: 60, 45: 100 };               // km/h while boost is held, for each speed mode of the bike and the scooter
// On foot, in km/h: the pace, the pace with boost held, and what the button calls them.
export const FOOT = { walk: { go: 6, boost: 12, label: 'Walk', fast: 'Jog' }, run: { go: 18, boost: 40, label: 'Run', fast: 'Sprint' } };
export const TRAFFIC = { none: 0, light: .45, heavy: 1 };   // how much of a full street each traffic setting shows, driving and parked
export const PEOPLE = { none: 0, light: .5, heavy: 1 };     // the same for the people on the sidewalks
export const AUTHOR = 'Isaiah Macadam';                         // named on the pages (ui/credit.js), in the finished files and in the licence. tests/credit.test.js compares them
// The author's links, in the order they are shown. Take one out or change it here, and in README.md: the pages follow by themselves, and the test names what is left.
export const LINKS = { GitHub: 'https://github.com/isaiahmacadam', X: 'https://x.com/casualisaiah', Instagram: 'https://www.instagram.com/casualisaiah' };
export const SOURCE = 'https://github.com/isaiahmacadam/true-scale-earth';   // the licence asks every copy to link to its source
export const HOME = 'https://truescale.earth/', HELP = `${HOME}contribute/`, TRUE = `${HOME}accuracy/`;   // where the game is online, its page for people who want to help, and its map of how true the city is
export const COUNTER = 'truescale';                              // the name at goatcounter.com where visits are counted, see core/count.js. Empty: nothing is counted
// A second address for the files of the city, such as 'https://name.account.workers.dev/', where tools/cloudflare.mjs puts them. Empty: they come from the website itself
export const MIRROR = 'https://true-scale-earth.city-ride.workers.dev/';
// Where reports from players go, see ui/report.js: the address of the private inbox in inbox/, with https and a slash at the end. Only the website sends there, see inbox() in core/reports.js. Empty: there is none, so people share, copy or post them themselves.
export const INBOX = 'https://city-reports.city-ride.workers.dev/';
// Where the songs lie that don't come with the game, see sound/songs.js: one address with https and a slash at the end, on a host that lets other
// pages read its files. Move them, and only this line changes: the page may load from there by itself (tools/policy.mjs). Empty: nowhere yet.
export const MUSIC = '';
