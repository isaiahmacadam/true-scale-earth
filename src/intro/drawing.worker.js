import { run } from './drawing.js';
const on = run((m) => postMessage(m)); onmessage = ({ data }) => on(data);
