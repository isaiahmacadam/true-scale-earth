// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The first thing that runs: something to look at, at once, and then the game itself.
import { visit } from './core/count.js';
import { AUTHOR, SOURCE } from './settings.js';
import './ui/style.css';
import { intro } from './intro/intro.js';
import { start } from './ui/theme.js';
import { settle } from './ui/screen.js';

console.info(`True Scale Earth. Created by ${AUTHOR}. ${SOURCE}`);
settle(); start((light) => intro.light(light)); intro.start(); import('./main.js'); visit();
