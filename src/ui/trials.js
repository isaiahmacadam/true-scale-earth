// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The Walks and races sheet, the clock and the result. Loaded on the first choice.
const paths = {
  laptop: 'M4 5h16v12H4zM1 19h22', phone: 'M7 2h10v20H7zM11 19h2', tablet: 'M3 4h18v16H3zM18 11v2',
  controller: 'M7 6h10q3 0 4 5l1 6q0 4-5-1l-1-1H8l-1 1q-5 5-5 1l1-6q1-5 4-5M6 11h4M8 9v4M15 11h.4M18 9h.4',
  mouse: 'M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0zM12 5v4',
  keyboard: 'M2 6h20v12H2zM6 10h.4M10 10h.4M14 10h.4M18 10h.4M8 14h8', touch: 'M8 15V6a2 2 0 0 1 4 0v5l6 1q3 1 0 9H9l-6-7q0-3 5 1',
};
const two = n => String(n).padStart(2, '0');
export const time = ms => Math.floor(ms / 60000) + ':' + two(Math.floor(ms / 1000) % 60) + '.' + String(Math.floor(ms % 1000)).padStart(3, '0');
const distance = m => m >= 1000 ? (m / 1000).toFixed(2) + ' km' : Math.ceil(m) + ' m';
const style = `
#ui.racing .hud:not(.touch,.pad,.speed,.tools), #ui.racing .tools > :not([data-p=pause]), #ui.racing .speed .btns, #ui.racing .touch .kind, #ui.racing .room { display:none !important }
#ui.racing .tools { display:flex;justify-content:flex-end }
#ui.racing .tools [data-p=pause] span,#ui.racing .fps,#ui.racing .thumbs { display:none!important }
#ui.racing .tools [data-p=pause] { display:grid!important;opacity:1;visibility:visible;pointer-events:auto;transform:none }
#ui.racing .dip { transition-duration:.3s }
#ui.racing .dip.on { transition-duration:.25s }
.trial-clock,.trial-count { position:absolute;top:max(20px,var(--st));left:50%;transform:translateX(-50%);text-align:center; color:var(--ink);text-shadow:0 1px 10px rgba(0,0,0,.5);font:600 20px/1.1 'Barlow Condensed',sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap }
.trial-clock {text-shadow:0 0 3px rgba(0,0,0,.75), 0 1px 10px rgba(0,0,0,.6)}
.trial-clock b,.trial-time { display:block;font:600 52px/1 'Barlow Condensed',sans-serif;font-variant-numeric:tabular-nums }
.trial-clock em {font-style:normal;color:#ffb000;font-size:30px}
.trial-clock strong {display:block;font-size:30px;font-weight:600}
.trial-clock i {display:block;margin:8px auto;width:160px;height:8px;background:#112735a6;mask:repeating-linear-gradient(90deg,#000 0 30.4px,transparent 30.4px 32.4px)}
.trial-clock strong:not(:empty) + em:not(:empty) {margin-left:6px}
.trial-clock u {display:block;height:100%;transition:width .15s linear}
.trial-count {top:40%;font-size:min(120px,22vh)}
.trial-count small {display:block;font-size:22px}
.is-touch .trial-clock {font-size:17px}
.is-touch .trial-clock b {font-size:36px}
.is-touch .trial-clock strong {font-size:24px}
#ui.racing:has(.paused) :is(.hud,.trial-clock,.trial-count) {display:none!important}
.trial-actions {position:sticky;bottom:0;z-index:1;background:var(--paper);padding-top:4px}
.trial-picks {display:flex;flex-wrap:wrap;column-gap:28px}
.trial-picks .one {flex:1 1 auto}
.panel:has(.trial-actions) {scroll-padding-bottom:176px}
.trial-clock .short {display:none}
.trial-clock strong:has(+ em) {display:inline}
#ui.racing .paused {background:rgba(12,24,31,.86);overflow-y:auto;z-index:3}
#ui.racing .halt-line {flex-wrap:wrap;width:416px;max-width:calc(var(--w) - 2*max(14px,var(--sl),var(--sr)));max-height:calc(var(--h) - max(16px,var(--st)) - max(36px,var(--sb)));box-sizing:border-box;bottom:max(14px,var(--sb));padding:14px;gap:10px}
#ui.racing .halt-line p {display:block;width:100%;margin:0;font-size:13.5px;line-height:1.5;text-align:center}
#ui.racing .halt-line .go {order:0;width:100%;height:44px;min-height:44px;font-size:17px}
#ui.racing .paused .actions {width:100%;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
#ui.racing .paused .actions button {order:0;min-height:44px;padding:6px;border-radius:8px;background:color-mix(in srgb,currentColor 10%,transparent);font-size:14px;line-height:1.15}
#ui.racing .paused .actions button:hover {background:color-mix(in srgb,currentColor 18%,transparent)}
#ui.racing .paused .actions button:last-child {grid-column:1/-1}
@media (max-height:430px) and (min-width:510px), (max-width:430px) and (min-height:510px) {
  #ui.racing .halt-line {display:grid;width:620px;max-height:calc(var(--h) - max(14px,var(--st)) - max(14px,var(--sb)));grid-template-columns:34% 1fr;gap:6px 16px}
  #ui.racing .halt-line .actions {grid-area:1/2/3/3}
}
@media (max-height:480px), (max-width:480px) {
  .is-touch .panel:has(.trial-actions) {width:min(760px,calc(var(--w) - max(10px,var(--sl)) - max(10px,var(--sr))));padding-bottom:6px}
  .is-touch .trial-actions .go {height:44px;margin:3px 0}
}
@media (max-height:330px), (max-width:330px) {
  .is-touch .panel:has(.trial-actions) h2 {padding:8px 52px 2px 0}
  .is-touch .trial-results .one {padding:0}
  .is-touch .trial-results p {padding:2px 0;margin:0;line-height:1.3}
}
@media (max-height:480px) {
  .is-touch .trial-clock {font-size:17px;line-height:1}
  .is-touch .trial-clock b {display:inline-block;font-size:32px;vertical-align:baseline;margin-right:10px}
  .is-touch .trial-clock i {width:120px;height:6px;margin:5px auto;mask:repeating-linear-gradient(90deg,#000 0 22.4px,transparent 22.4px 24.4px)}
  .is-touch .trial-clock :is(strong,em,.short) {display:inline;font-size:20px}
  .is-touch .trial-clock .long {display:none}
}
@media(prefers-reduced-motion:reduce){.trial-clock u {transition:none}}
.trial-results { font-variant-numeric:tabular-nums; line-height:1.35 }
.trial-results small { display:block; color:var(--soft); font-size:14px; white-space:normal }
.trial-results small svg { width:18px;height:18px;margin-right:4px;vertical-align:middle;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round }
.trial-results .one { padding:6px 0;min-height:44px }
.trial-results .one > span:last-child { flex:none }
.trial-results p { margin:8px 0 }
.trial-results .go { width:100%;margin:8px 0;min-height:44px;font-size:20px }
`;

export function choices(ui, { el, esc }, { title, picked, all, board, last, mode, version, reason, pad, race }) {
  if (!document.getElementById('trial-style')) document.head.append(Object.assign(document.createElement('style'), { id: 'trial-style', textContent: style }));
  const p = ui.p, h = p.querySelector('h2'), list = el('<div class="trial-results"></div>');
  p.querySelector('.lines').replaceWith(list);
  const add = html => list.appendChild(el(html));
  const button = (label, click) => { const b = add('<button class="go">' + label + '</button>'); b.onclick = click; return b; };
  const icon = k => typeof k === 'string' && Object.hasOwn(paths, k) ? `<svg role="img" aria-label="${k}" viewBox="0 0 24 24"><title>${k}</title><path d="${paths[k]}"/></svg>` : '';
  const details = r => `<small>${[r.device, ...Array.isArray(r.inputs) ? r.inputs : []].map(icon).join('')}${r.vehicle === 'scooter' ? 'Scooter' : 'E-bike'} · Mode ${r.mode} · ${esc(r.version)}</small>`;
  let chosen = last?.course ?? all.find(c => c.key === picked) ?? all[0], vehicle = last?.vehicle ?? 'bike';
  mode = last?.mode ?? mode;
  function pick() {
    list.replaceChildren(); h.textContent = title;
    const line = c => {
      const best = board.best(c, vehicle, mode);
      return `<span>${esc(c.title)}${best ? details(best) : '<small>No time yet</small>'}</span><span>${distance(c.metres)}${best ? '<br>' + time(best.ms) : ''}</span>`;
    };
    const rows = all.map(c => {
      const b = add(`<button class="one">${line(c)}</button>`);
      b.onclick = () => { chosen = c; mark(); }; return b;
    });
    const seg = (name, words) => add(`<div class="one"><span>${name}</span><div class="seg" role="radiogroup" aria-label="${name}">${words.map(w => `<button>${w}</button>`).join('')}</div></div>`);
    const ride = seg('Ride', ['E-bike', 'Scooter']), speed = seg('Mode', [30, 45]);
    const choose = (row, values, now, set) => values.forEach((v, i) => {
      const b = row.lastElementChild.children[i]; b.setAttribute('aria-checked', now === v); b.setAttribute('role', 'radio');
      b.onclick = () => { set(v); all.forEach((c, j) => { rows[j].innerHTML = line(c); }); mark(); };
    });
    const mark = () => {
      rows.forEach((b, i) => b.setAttribute('aria-pressed', all[i] === chosen));
      choose(ride, ['bike', 'scooter'], vehicle, v => { vehicle = v; }); choose(speed, [30, 45], mode, v => { mode = v; });
    };
    mark();
    if (reason) add('<p>Stand outside or stop on your bike or scooter first.</p>');
    else {
      add("<p>Stay near the blue line. Cutting a corner is fine. Cross the striped line and you're set back, with 5 seconds added.</p>");
      if (!pad) add('<p>For the best times, use a controller. It brakes harder and more precisely.</p>');
    }
    add(`<small>Clear sky, dry ground, nobody on the path. Best times stay on this device · ${esc(version)}</small>`);
    if (!reason) {
      const actions = add('<div class="trial-actions"></div>');
      const picks = add('<div class="trial-picks"></div>'); picks.append(ride, speed);
      actions.append(picks, button('Race', () => race(chosen, vehicle, mode)));
    }
    rows[all.indexOf(chosen)].focus(); p.scrollTop = 0;
  }
  if (!last) return pick();
  h.textContent = 'Finish';
  add(`<p>${esc(chosen.title)}</p>`);
  const { run, best, previous } = last.result;
  add(`<div class="trial-time">${time(run.ms)}</div>`); add(details(run));
  const delta = previous && run.ms - previous.ms;
  if (!best || best.ms > run.ms) add('<p>This time could not be saved.</p>');
  else if (previous && delta >= 0) add(`<p>Best ${time(best.ms)} · +${(delta / 1000).toFixed(3)}${details(best)}</p>`);
  if (best?.ms === run.ms && (!previous || delta < 0)) add('<p>' + (previous ? 'New best' : 'First time on this race') + '</p>');
  if (run.penalty) add(`<p>Set back ${run.penalty / 5000} ${run.penalty === 5000 ? 'time' : 'times'}, +${run.penalty / 1000} s</p>`);
  if (run.splits.length > 1) for (const split of run.splits) add(`<div class="one"><span>${esc(split.name)}</span><span>${time(split.ms)}</span></div>`);
  const next = all[all.indexOf(chosen) + 1];
  const again = button('Again', () => race(chosen, vehicle, mode));
  if (next) button('Next race', () => race(next, vehicle, mode));
  add('<button class="one">All races</button>').onclick = pick;
  again.focus(); p.scrollTop = 0;
}

export function clock(ui) {
  const root = ui.root, box = document.createElement('div'), count = document.createElement('div');
  box.className = 'trial-clock'; count.className = 'trial-count';
  box.innerHTML = '<b></b><span></span><div hidden><i><u></u></i><strong></strong><span class="long"></span><span class="short"></span></div><strong></strong><em></em><div></div>';
  const [watch, left, meter, back, fee, split] = box.children;
  const [bar, direction, limit, short] = meter.children;
  if (ui.on?.state.motion === 'off') bar.firstChild.style.transition = 'none';
  root.classList.add('racing'); root.append(box, count);
  let lastTurn = -Infinity, lastDanger = -Infinity, lastCount;
  const say = (e, s) => { if (e.textContent !== s) e.textContent = s; };
  return {
    wait(on, riding) { lastDanger = lastTurn = -Infinity; box.hidden = true; count.textContent = ''; lastCount = null; if (on) count.append(Object.assign(document.createElement('small'), { textContent: riding ? 'Getting the next stretch ready' : 'Getting the start ready' })); },
    pause(resume, end, title) {
      ui.pause({ title, trial: [['Start again', () => resume('restart')], ['Back on the route', () => resume('back')], ['End race', () => end()]] });
      return () => { ui.pause(false); ui.steps.go(null); };
    },
    finish(ms) { box.hidden = true; count.textContent = time(ms); },
    update(t, rider, colour, best) {
      const word = t.count || (t.since < 600 ? 'Go' : '');
      if (word !== lastCount) {
        lastCount = word; count.textContent = word; box.hidden = !!word;
        if (word) count.append(Object.assign(document.createElement('small'), { textContent: t.course.title }));
      }
      if (word) return;
      // Leave the banner clear. The timer and the off-route guidance keep running.
      const banner = t.along <= t.course.arch.m || t.remaining <= 14;
      say(watch, banner ? '' : time(t.ms).slice(0, -2));
      say(left, (t.remaining >= 1000 ? (t.remaining / 1000).toFixed(1) + ' km' : Math.ceil(t.remaining / 10) * 10 + ' m') + ' to go');
      if (t.danger > .02) lastDanger = t.ms;
      if (!Number.isFinite(t.margin)) lastDanger = -Infinity;
      meter.hidden = t.ms - lastDanger > 400 || !!t.returning;
      if (!meter.hidden) {
        bar.firstChild.style.width = t.danger * 100 + '%'; bar.firstChild.style.background = colour;
        if (t.ms - lastTurn >= 300) {
          say(direction, { straight: '↑ Straight back', left: '← Turn left', right: 'Turn right →' }[t.turn(rider)]);
          lastTurn = t.ms;
        }
        const metres = Math.ceil(t.margin) + ' m';
        say(limit, 'Limit in ' + metres); say(short, ' · limit ' + metres);
      }
      const returned = t.ms - t.returned < 2000 && !t.returning;
      left.hidden = banner || returned;
      box.hidden = banner && meter.hidden && !returned;
      say(back, returned ? 'Back on the route' : ''); say(fee, returned && t.charged ? '+5 s' : '');
      const s = t.splits.at(-1), prev = best?.splits?.[t.splits.length - 1];
      say(split, meter.hidden && !returned && s && t.ms - s.ms < 3000 ? s.name + ' ' + time(s.ms).slice(0, -2) + (prev ? ' · ' + (s.ms < prev.ms ? '−' : '+') + (Math.abs(s.ms - prev.ms) / 1000).toFixed(1) : '') : '');
    },
    close() { box.remove(); count.remove(); root.classList.remove('racing'); ui.fade(false); },
  };
}
