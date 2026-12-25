// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Where the loading picture is drawn: in a worker, so that it goes on while the game is busy, or on the page itself.
// Safari 27 on GitHub's Macs lets a worker that draws with the graphics card wait for 15 s, even on an empty page. With the game beside it, it then takes the
// card away from the whole page (tools/check-safari.mjs). Drawn on the page, that doesn't happen. iPhones and iPads draw in the worker without trouble: they say Apple too, but have a screen to touch.
export const onPage = ({ vendor = '', maxTouchPoints = 0 } = {}) => /^Apple/.test(vendor) && !maxTouchPoints;
