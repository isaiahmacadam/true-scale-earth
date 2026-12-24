// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The first thing that runs: something to look at, at once, and then the game itself.
import { visit } from './core/count.js';
import { AUTHOR, SOURCE } from './settings.js';
import './ui/style.css';
import { again } from './core/patient.js';
import { intro } from './intro/intro.js';
import { start } from './ui/theme.js';
import { settle } from './ui/screen.js';

console.info(`True Scale Earth. Created by ${AUTHOR}. ${SOURCE}`);
settle(); start((light) => intro.light(light)); intro.start(); globalThis.loading?.awake(); visit();
again(() => import('./main.js'), [1500]).catch((e) => { console.error('program', e); globalThis.loading?.stale(); });      // see public/guard.js
