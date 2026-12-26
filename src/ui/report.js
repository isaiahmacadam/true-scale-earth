// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// "Report something", from the pause, the settings and the loading screen: a picture of what is on the screen, what kind of thing it is, and a note.
// Where and on what device fills itself in, and all of it can be read before anything leaves the device (core/reports.js). Reports wait on the device, so that somebody can
// collect several on a ride. It works without the game, for people whose city never finishes loading, and is loaded when somebody opens it.
// It always stands upright as the device is held, also while the game lies on its side, because a phone's keyboard comes up that way too. So on an upright phone it is turned back.
import { way, PARTS } from '../intro/way.js'; import { area } from './screen.js';
import { base64, KINDS, LETTERS, MOST, STUCK, device, github, inbox, list, send, shelf, text, title } from '../core/reports.js';

const INBOX = inbox(), WIDE = 1280, GOOD = .82;                         // the picture: dots across, and how good the JPEG is. About 200 KB
const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; }, esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const X = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3l14 14M17 3 3 17"/></svg>', STYLE = `
.panel.tell { --edge: clamp(20px, 3vw, 36px); --gap: 16px; position: absolute; z-index: 99; inset: 0 auto auto 0; width: clamp(340px, 40vw, 560px); height: var(--tall, 100%); max-height: none; padding: max(var(--edge), env(safe-area-inset-top, 0px)) var(--edge) max(var(--edge), env(safe-area-inset-bottom, 0px)) max(var(--edge), env(safe-area-inset-left, 0px)); border-width: 0 1px 0 0; display: flex; flex-direction: column; gap: var(--gap); overscroll-behavior: contain; -webkit-user-select: none; user-select: none; }
.tell > * { flex-shrink: 0; } .panel.tell h2 { position: static; margin: 0 44px 0 0; padding: 0; background: none; } .tell .close { position: absolute; top: calc(max(var(--edge), env(safe-area-inset-top, 0px)) - 11px); right: calc(max(var(--edge), var(--far, 0px)) - 12px); width: 44px; height: 44px; padding: 12px; }
.turned .panel.tell, .turned .panel.tell *, .tell * { touch-action: auto; } .tell .seg { justify-content: space-between; margin: 0 -7px; } .tell textarea { width: 100%; min-height: 96px; flex: 1 1 96px; max-height: 220px; padding: 12px 14px; border: 1px solid var(--line); border-radius: 0; background: none; color: inherit; font: 400 17px/1.4 'Figtree Variable', system-ui, sans-serif; resize: none; -webkit-user-select: text; user-select: text; } .tell textarea::placeholder { color: var(--soft); opacity: 1; }
.tell .shot { position: relative; } .tell .shot img { display: block; width: 100%; aspect-ratio: 16 / 9; object-fit: cover; } .tell .out img { display: none; } .tell .one { font-size: 16px; }
.tell details { font-size: 15px; line-height: 1.45; } .tell summary { display: flex; align-items: center; justify-content: space-between; min-height: 44px; cursor: pointer; list-style: none; } .tell summary::-webkit-details-marker { display: none; } .tell summary svg { width: 12px; height: 12px; fill: none; stroke: currentColor; stroke-width: 1.8; transition: transform .2s; } .tell [open] summary svg { transform: rotate(180deg); } .tell dl { display: grid; grid-template-columns: auto 1fr; gap: 4px 16px; margin: 0; } .tell dt { color: var(--soft); } .tell dd { margin: 0; overflow-wrap: anywhere; }
.tell .do { margin-top: auto; display: grid; gap: 4px; } .panel.tell .yes { min-height: 52px; background: var(--red); color: var(--on); font: 600 22px/1 var(--card); } .panel.tell .yes:disabled { background: none; box-shadow: inset 0 0 0 1px var(--line); color: var(--soft); cursor: default; } body:not(.is-touch) .panel.tell .yes:enabled:hover { background: var(--ink); color: var(--paper); }
.tell .also { display: flex; justify-content: space-between; gap: 20px; min-height: 44px; align-items: center; } .tell .also p { padding: 0; line-height: 1.35; } .panel.tell .plain { white-space: nowrap; min-height: 44px; padding: 0; flex-shrink: 0; font: 600 19px/1 var(--card); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 5px; }
.tell ul { flex: 1 1 auto; margin: 0; padding: 0; list-style: none; } .tell li { display: grid; grid-template-columns: 96px 1fr 44px; gap: 0 14px; align-items: start; padding: 14px 0; border-top: 1px solid color-mix(in srgb, var(--line) 18%, transparent); line-height: 1.35; } .tell li > :first-child { width: 96px; height: 54px; object-fit: cover; background: color-mix(in srgb, var(--line) 8%, transparent); } .tell li div { min-width: 0; } .tell li b { display: block; color: var(--ink); font-weight: 600; } .tell li p { padding: 0; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; } .tell li a { display: inline-block; padding: 8px 0 4px; } .tell li button { width: 44px; height: 44px; padding: 14px 0 14px 28px; margin: -10px 0 0; } .tell :is(.close, li button) svg { display: block; width: 100%; height: 100%; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; }
@media (max-width: 760px) { .panel.tell { width: 100%; border: 0; } } .turned .panel.tell { width: var(--h); transform-origin: 0 0; transform: translateY(var(--h)) rotate(-90deg); } .turned.left .panel.tell { transform: translateX(var(--w)) rotate(90deg); }
#ui:has(.tell) ~ :is(#guard, #held), #ui:has(.tell) .halt-line { display: none; }
/* as long as it is open, only the sheet can be pressed: the pause behind it goes on. Two ids, because the drone brings its buttons back */
#ui#ui.telling > :not(.tell), #ui#ui.telling > :not(.tell) * { pointer-events: none !important; }
/* a phone on its side: what you write on the left, what goes with it on the right */
@media (max-height: 520px) and (orientation: landscape) { .panel.tell { --edge: 18px; --gap: 0 28px; --far: env(safe-area-inset-right, 0px); width: 100%; border: 0; padding-right: max(var(--edge), env(safe-area-inset-right, 0px)); } .tell.form { display: grid; grid-template: auto auto 1fr auto / 1fr 1fr; } .tell.form h2 + textarea { grid-row: 2 / 4; } .tell.form h2 { grid-column: 1 / -1; margin-bottom: 6px; } .tell.form textarea { min-height: 70px; max-height: none; height: 100%; } .tell.form .with { grid-area: 2 / 2 / 5 / 3; } .tell.form .do { margin-top: 8px; } .tell .shot img { width: auto; max-width: 100%; aspect-ratio: auto; max-height: max(90px, calc(var(--tall, 100vh) - 200px)); } .panel.tell .yes { min-height: 46px; } }`;

const store = shelf(); let now = null;                  // the sheet that is open
const draft = { get() { try { return JSON.parse(localStorage.getItem('tsc.draft')) || {}; } catch { return {}; } }, set(d) { try { d ? localStorage.setItem('tsc.draft', JSON.stringify(d)) : localStorage.removeItem('tsc.draft'); } catch { /* private mode */ } } };

// The view as it is, without anything on it, small enough to send. The dots are read from the graphics card and go through canvases that don't lie on it, because Safari
// on some Macs can't read a canvas back from the card: it waits 15 seconds and then has nothing. The card counts its lines from below
async function picture(g) {
  try {
    const gl = g.renderer.getContext(), { width: W, height: H } = g.renderer.domElement, k = Math.min(1, WIDE / W), plain = (width, height) => { const c = Object.assign(document.createElement('canvas'), { width, height }); return [c, c.getContext('2d', { willReadFrequently: true })]; };
    g.draw(); const was = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), dots = new Uint8ClampedArray(W * H * 4); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(dots.buffer)); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, was);
    const [all, a] = plain(W, H), [c, x] = plain(Math.round(W * k), Math.round(H * k)); a.putImageData(new ImageData(dots, W, H), 0, 0); x.imageSmoothingQuality = 'high'; x.setTransform(1, 0, 0, -1, 0, c.height); x.drawImage(all, 0, 0, c.width, c.height); all.width = all.height = 0;
    const b = await new Promise((go) => c.toBlob(go, 'image/jpeg', GOOD)); return b && new Uint8Array(await b.arrayBuffer());
  } catch (e) { console.warn('report', e); return null; }
}
const blob = (r) => new Blob([r.picture], { type: 'image/jpeg' });

// which graphics card draws, in the browser's own words. Without the game a canvas of one dot asks
function card(g) {
  try { const gl = g ? g.renderer.getContext() : Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('webgl2'), x = gl.getExtension('WEBGL_debug_renderer_info'), name = gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER); if (!g) gl.getExtension('WEBGL_lose_context')?.loseContext(); return name; } catch { return 'no WebGL 2'; }
}
const day = ({ month, date }) => new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, month - 1, date)));
// Everything that goes along. g: the game, or null while it loads or when it never came
export function facts(g) {
  let run = null; try { run = JSON.parse(localStorage.getItem('tsc.run')); } catch { /* private mode */ }
  const h = g?.halted, s = g?.state, dom = g?.renderer.domElement, there = globalThis.loading && 'last' in loading, n = navigator, name = (k) => k.charAt(0).toUpperCase() + k.slice(1);
  const share = (k) => `${k} ${Math.round(way.share(k) * 100)}%`;
  return list([
    ['Place', h && [h.street, h.hood, g.city.man.name].filter((t, i, a) => t && a.indexOf(t) === i).join(', ')], ['Spot', h?.spot.split(' · ').slice(0, 3).join(' · ')],
    ['In the game', h && [h.time, day(g.ui.on.date.of(s.day)), h.weather].join(', ')], ['Getting around', h && `${h.by}, ${Math.round(h.kmh)} km/h`],
    ['Loading', !h && `${Object.keys(PARTS).map(share).join(', ')}, ${Math.round(performance.now() / 1000)} s after opening${globalThis.loading?.failed ? ', stopped' : ''}`],
    ['Version', document.querySelector('.foot .news')?.textContent.trim()], ['Speed', h?.fps >= 1 && `${Math.round(h.fps)} pictures a second`],
    ['Settings', h && [`Graphics ${name(s.quality)}${s.quality === h.level ? '' : ` (${h.level})`}`, `drawn at ${dom.width} × ${dom.height}`, `traffic ${s.traffic}`, s.people && `people ${s.people}`].filter(Boolean).join(', ')],
    ['Device', device(n)], ['Screen', `${area.w} × ${area.h}, ${+(devicePixelRatio || 1).toFixed(2)} dots a point${area.turned ? ', held upright' : ''}`], ['Graphics card', card(g)], ['Processor', [n.hardwareConcurrency && `${n.hardwareConcurrency} cores`, n.deviceMemory && `${n.deviceMemory} GB of memory or more`].filter(Boolean).join(', ')],
    ['Error', there && run?.error], ['Last visit', there ? loading.last : [run?.why, run?.error].filter(Boolean).join(', ')],
  ]);
}

// g: the game while it is paused, or null. done(): the sheet is closed
export async function report(g = null, done = () => {}) {
  if (now) return; if (!document.getElementById('tell')) document.head.append(Object.assign(document.createElement('style'), { id: 'tell', textContent: STYLE }));
  const root = document.getElementById('ui'), e = now = el(`<section class="panel tell form" role="dialog" aria-modal="true" aria-label="Report something"></section>`), was = document.activeElement, urls = [], vv = globalThis.visualViewport; let r = { id: Date.now(), kind: null, note: '', ...draft.get(), ...!g && { kind: STUCK }, facts: facts(g), picture: null }, take = true; root.classList.add('telling'); if (g && !KINDS[r.kind]) r.kind = null;
  const see = (p) => { const u = URL.createObjectURL(blob(p)); urls.push(u); return u; };
  const back = new MutationObserver(() => { if (now === e && !e.isConnected) root.append(e); });      // the game draws the page anew when it arrives
  const close = () => { if (now !== e) return; now = null; root.classList.remove('telling'); back.disconnect(); for (const u of urls) URL.revokeObjectURL(u); e.remove(); removeEventListener('keydown', keys, true); vv?.removeEventListener('resize', fit); was?.focus?.({ preventScroll: true }); done(); };
  // the keys belong to the sheet: nothing that is typed here may ride on
  const keys = (k) => { k.stopPropagation(); if (k.key === 'Escape') return close(); if (k.key !== 'Tab') return; const all = [...e.querySelectorAll('button:enabled, a, input, textarea, summary')].filter((x) => x.getClientRects().length), i = all.indexOf(document.activeElement), to = k.shiftKey ? i <= 0 && all.at(-1) : i === all.length - 1 && all[0]; if (to) { k.preventDefault(); to.focus(); } };
  const fit = () => e.style.setProperty('--tall', vv ? `${Math.round(vv.height)}px` : '100%');      // above the keyboard of a phone
  const page = (kind, name, ...parts) => { e.className = `panel tell ${kind}`; e.setAttribute('aria-label', name); const x = el(`<button class="close" aria-label="Close">${X}</button>`); x.onclick = close; e.replaceChildren(el(`<h2>${name}</h2>`), ...parts, x); e.scrollTop = 0; };
  const keep = () => store.keep({ ...r, note: r.note.trim(), picture: take ? r.picture : null }).then(() => { draft.set(null); });

  function form(n) {
    const kinds = el(`<div class="seg" role="radiogroup" aria-label="What kind of thing it is">${Object.entries(KINDS).map(([k, t]) => `<button role="radio" data-kind="${k}">${t}</button>`).join('')}</div>`), note = el(`<textarea maxlength="${LETTERS}" aria-label="Your note" placeholder="${g ? 'What did you see, and what should be there?' : 'What happens, and how long did you wait?'}"></textarea>`);
    const along = el(`<div class="with">${r.picture ? `<div class="shot"><img alt="What was on the screen" src="${see(r)}"></div><label class="one"><span>Include this picture</span><input type="checkbox" role="switch" checked></label>` : ''}<details><summary>What goes with it<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1 3.500l5 5 5-5"/></svg></summary><dl>${r.facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></details></div>`);
    const full = n >= MOST, act = el(`<div class="do"><button class="yes">${INBOX ? 'Send' : 'Save'}</button><div class="also"><p>${full ? `${n} reports are waiting. Send or remove some first.` : INBOX ? 'Only what you see here is sent.' : 'It stays on this device until you share it.'}</p></div></div>`), yes = act.firstElementChild, more = act.lastElementChild;
    const show = () => { for (const b of kinds.children) b.setAttribute('aria-checked', b.dataset.kind === r.kind); yes.disabled = full || !r.note.trim() && !(r.kind === STUCK || r.kind && r.picture && take); };
    for (const b of kinds.children) b.onclick = () => { r.kind = r.kind === b.dataset.kind ? null : b.dataset.kind; draft.set({ kind: r.kind, note: r.note }); show(); };
    note.value = r.note; note.oninput = () => { r.note = note.value; draft.set({ kind: r.kind, note: r.note }); show(); }; const i = along.querySelector('input'); if (i) i.onchange = () => { take = i.checked; along.querySelector('.shot').classList.toggle('out', !take); show(); };
    if (INBOX && !full) { const later = el('<button class="plain">Save for later</button>'); later.onclick = async () => { if (yes.disabled) return note.focus(); await keep(); saved('Saved.'); }; more.append(later); } else if (n) { const b = el(`<button class="plain">${n} saved</button>`); b.onclick = () => saved(); more.append(b); }
    yes.onclick = async () => { yes.disabled = true; await keep(); if (!INBOX) return saved('Saved.'); yes.textContent = 'Sending'; const all = await store.all(), sent = await send(all, store); if (now !== e) return; if (sent < all.length) saved('No connection right now. Your report waits here.'); else thanks(sent); };
    page('form', g ? 'Report something' : 'Trouble loading?', ...g ? [kinds] : [], note, along, act); if (!g) along.querySelector('details').open = true; show(); if (!matchMedia('(pointer: coarse)').matches) note.focus({ preventScroll: true });
  }
  function thanks(n) { const b = el(`<div class="do"><button class="yes">${g ? 'Keep exploring' : 'Close'}</button></div>`); b.firstElementChild.onclick = close; page('sent', 'Thank you', el(`<p>${n > 1 ? `Your ${n} reports have` : 'Your report has'} arrived. Every one gets read.</p>`), b); }
  // what waits on this device
  async function saved(word = '') {
    const all = await store.all(); if (now !== e) return; const rows = el('<ul></ul>'), hint = el(`<p role="status">${[word, all.length && !store.kept ? 'This browser forgets them when you close the game.' : all.length ? 'Collect more on your way, or pass them on now.' : 'Nothing is waiting.'].filter(Boolean).join(' ')}</p>`), act = el('<div class="do"></div>'), button = (kind, name, f) => { const b = el(`<button class="${kind}">${name}</button>`); b.onclick = () => f(b); return b; };
    for (const p of all) { const li = el(`<li>${p.picture ? `<img alt="" src="${see(p)}">` : '<i></i>'}<div><b>${esc(title(p))}</b><p>${esc(p.note)}</p>${INBOX ? '' : `<a href="${esc(github(p))}" target="_blank" rel="noopener">Post on GitHub, in public</a>`}</div><button aria-label="Remove this report">${X}</button></li>`); li.lastElementChild.onclick = async () => { await store.drop(p.id); saved(); }; rows.append(li); }
    const asFile = () => file(all).then((ok) => { hint.textContent = ok ? 'One file with everything in it. Send it to whoever should see it.' : 'The file could not be saved here. Copy the text instead.'; });
    const more = el('<div class="also"></div>'); if (all.length) { const files = all.filter((p) => p.picture).map((p, i) => new File([blob(p)], `true-scale-earth-${i + 1}.jpg`, { type: 'image/jpeg' })), body = text(all), out = { title: 'True Scale Earth', text: body, files }, can = !!navigator.canShare?.(files.length ? out : { text: body });
      if (INBOX) act.append(button('yes', all.length > 1 ? `Send all ${all.length}` : 'Send', async (b) => { b.disabled = true; b.textContent = 'Sending'; const n = await send(all, store); if (now === e) n < all.length ? saved('No connection right now.') : thanks(n); }));
      else act.append(can ? button('yes', 'Share', () => navigator.share(files.length ? out : { title: out.title, text: body }).catch((x) => { if (x.name !== 'AbortError') asFile(); })) : button('yes', 'Save as a file', () => asFile()));      // a page inside another one may not share
      more.append(button('plain', 'Copy the text', (b) => navigator.clipboard.writeText(body).then(() => { b.textContent = 'Copied'; }, () => { const t = el('<textarea readonly></textarea>'); t.value = body; act.before(t); t.select(); }))); }
    more.append(button('plain', g ? 'Keep exploring' : 'Close', close)); act.append(more); page('saved', all.length ? `Saved reports` : 'Reports', hint, rows, act);
  }

  addEventListener('keydown', keys, true); vv?.addEventListener('resize', fit); fit(); if (g) r.picture = await picture(g); const n = (await store.all()).length; if (now !== e) return; root.append(e); form(n); back.observe(root, { childList: true }); for (const k of ['click', 'contextmenu']) e.addEventListener(k, (x) => x.stopPropagation());      // the game takes the focus away after a press, and has no menu for a long one
}
// all of them in one page that opens anywhere, with the pictures inside
async function file(all) {
  const html = `<!doctype html><meta charset="utf-8"><title>True Scale Earth: reports</title><body style="font:16px/1.5 system-ui;max-width:900px;margin:40px auto;padding:0 20px">${all.map((r) => `<h2>${esc(title(r))}</h2><p style="white-space:pre-wrap">${esc(r.note)}</p>${r.picture ? `<img style="width:100%" src="data:image/jpeg;base64,${base64(r.picture)}">` : ''}<p>${r.facts.map(([k, v]) => `${esc(k)}: ${esc(v)}`).join('<br>')}</p>`).join('<hr>')}`, data = new Blob([html], { type: 'text/html' }), filename = 'true-scale-earth-reports.html';
  // a page inside another page has to ask that one to save a file
  try { if (self !== top) { const d = await globalThis.claude?.use?.('downloads'); if (!d) return false; await d.save({ filename, data }); return true; } const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(data), download: filename }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); return true; } catch { return false; }
}
