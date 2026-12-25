// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The first thing that runs: something to look at, at once, and then the game itself.
import { visit } from './core/count.js';
import { AUTHOR, SOURCE } from './settings.js';
import './ui/style.css';
import { again, losing } from './core/patient.js';
import { intro } from './intro/intro.js';
import { start } from './ui/theme.js';
import { settle } from './ui/screen.js';
import { ahead } from './core/ahead.js';
import { way } from './intro/way.js';

console.info(`True Scale Earth. Created by ${AUTHOR}. ${SOURCE}`);
if (/Instagram|Barcelona|FBA[NV]|FB_IAB|Twitter for|BytedanceWebview|musical_ly|trill_|LinkedInApp|Snapchat|Pinterest\//.test(navigator.userAgent)) import('./ui/inapp.js').then((m) => m.offer()).catch(() => {});      // a link opened inside an app
addEventListener('vite:preloadError', (e) => losing(e.payload)); settle(); start((light) => intro.light(light)); intro.start(); globalThis.loading?.awake(); way.tell = (p) => intro.progress(p); visit(); if (globalThis.loading) loading.tell = () => import('./ui/report.js').then((m) => m.report()).catch(() => {});
const program = again(() => import('./main.js'), [1500]); ahead(program); program.catch((e) => { console.error('program', e); globalThis.loading?.stale(); });      // see public/guard.js
