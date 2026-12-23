// The first thing that runs: something to look at, at once, and then the game itself.
import { visit } from './core/count.js';
import './ui/style.css';
import { intro } from './intro/intro.js';
import { start } from './ui/theme.js';

start((light) => intro.light(light)); intro.start(); import('./main.js'); visit();
