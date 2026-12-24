// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { run } from './drawing.js';
const on = run((m) => postMessage(m)); onmessage = ({ data }) => on(data);
