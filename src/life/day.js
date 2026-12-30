// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// How full the streets are through the day. The curves are guesses in the usual shape of a downtown weekday, not counts.
import { TRAFFIC } from '../settings.js';

//             0    1    2    3    4    5    6    7    8    9   10   11   12   13   14   15   16   17   18   19   20   21   22   23
const DRIVE = [.12, .08, .06, .05, .07, .16, .38, .72, .95, .86, .74, .75, .80, .80, .83, .92, 1.0, 1.0, .86, .66, .54, .46, .36, .22];
const PARK =  [.55, .52, .50, .50, .50, .52, .58, .70, .84, .94, 1.0, 1.0, 1.0, 1.0, 1.0, .98, .94, .92, .95, .98, .92, .82, .70, .60];
const at = (day, h) => { const i = Math.floor(h) % 24, t = h % 1; return day[i] + (day[(i + 1) % 24] - day[i]) * t; };

export const drivingShare = (level, hour) => TRAFFIC[level] * at(DRIVE, hour);
// parked cars, in steps of a twentieth so that streets are not redrawn all the time; with traffic off a rare one is left
export const parkedShare = (level, hour) => level === 'none' ? .03 : Math.min(1, Math.round(TRAFFIC[level] * at(PARK, hour) * 20) / 20);
