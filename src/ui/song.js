// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The name of a piece of music and who made it, in a corner while it begins. Meant to be easy to miss: small, half see-through, without
// a box, and never read out. music.js loads this together with the first piece. What it says stands beside each piece, see sound/songs.js.
const STAY = 11000, STYLE = `
.song { right: max(92px, calc(var(--sr) + 66px)); bottom: calc(max(20px, var(--sb)) + 176px); text-align: right; font-size: 13.5px; font-weight: 500; line-height: 1.4; opacity: .68; pointer-events: none; transition: opacity 3s; }
.song b { display: block; font-weight: 600; } .song.off, .busy .song, .photo .song, #ui:has(.map, .paused) .song, .is-touch #ui:has(.tools.open, .panel, .hint:not(.off)) .song { opacity: 0; } .song.gone { transition: opacity .5s; }
.is-touch .song { right: max(14px, var(--sr)); bottom: auto; top: calc(max(12px, var(--st)) + 55px); font-size: 12px; line-height: 16px; } .is-touch .song b { display: inline; } .is-touch .song b::after { content: ' · '; } .is-touch .song i { display: none; }
.is-pad.is-touch .song { top: auto; bottom: max(12px, var(--sb)); }`;
const add = (to, tag, name, text = '') => to.appendChild(Object.assign(document.createElement(tag), { className: name, textContent: text }));

let line = null, timer = 0;
// song: { title, by, played }. Gives back what takes the line away early, for when the music stops.
export function tell({ title, by, played }, root = document.getElementById('ui')) {
  if (!line) { add(root, 'style', '', STYLE); line = add(root, 'div', 'hud song off'); line.setAttribute('aria-hidden', 'true'); }
  line.textContent = ''; line.classList.remove('gone'); add(line, 'b', '', title); add(line, 'span', '', by); if (played) add(line, 'i', '', `, played by ${played}`).style.fontStyle = 'normal';
  line.offsetWidth; line.classList.remove('off'); clearTimeout(timer); timer = setTimeout(() => line.classList.add('off'), STAY);
  return () => { clearTimeout(timer); line.classList.add('off', 'gone'); };
}
