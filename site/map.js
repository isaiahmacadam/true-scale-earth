// The map of the city for the accuracy report and the page for photos: tools/accuracy-page.mjs puts this into both. It is drawn on a canvas from
// accuracy/map.json, so that it stays sharp at any size. Drag, pinch, the wheel with Ctrl or the two buttons move it, one finger still scrolls the page.
function cityMap(box, city, { layer = '', pick, tap } = {}) {
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d'), css = (n) => getComputedStyle(document.documentElement).getPropertyValue('--' + n).trim(), [X0, , , Y1] = city.extent;
  let D, W = 0, H = 0, k = 1, tx = 0, ty = 0, least = 1, slow = 0, wait = 0, frame = 0, drawn = null, lit = -1, pins = [], moved = false, ink = {};
  canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', `Map of ${city.name}`); box.append(canvas);
  const zoom = document.createElement('div'); zoom.className = 'zoom'; for (const [sign, say, by] of [['+', 'Closer', 1.8], ['−', 'Further away', 1 / 1.8]]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = sign; b.setAttribute('aria-label', say); b.onclick = () => glide(by); zoom.append(b); } box.append(zoom);
  const hint = document.createElement('p'); hint.className = 'hint'; hint.hidden = true; box.append(hint);
  const at = ([x, y]) => [(x - X0) * D.fine, (Y1 - y) * D.fine], real = (x, y) => [X0 + (x - tx) / k / D.fine, Y1 - (y - ty) / k / D.fine];
  const paths = (o) => Object.fromEntries(Object.entries(o).map(([n, d]) => [n, new Path2D(d)]));
  const COLOURS = { shapes: (s) => ['best', 'good', 'off', 'off', 'none'][+s[0]], looks: (s) => ['none', 'good', 'best', 'best'][+s[1]] };
  const inks = () => { for (const n of ['paper', 'ink', 'red', 'water', 'coast', 'park', 'street', 'road', 'best', 'good', 'off', 'none', 'soft']) ink[n] = css(n); };

  function hold() { const w = D.size[0] * k, h = D.size[1] * k; tx = w < W ? (W - w) / 2 : Math.min(0, Math.max(W - w, tx)); ty = h < H ? (H - h) / 2 : Math.min(0, Math.max(H - h, ty)); }
  function draw() {
    frame = 0; if (!D || !W) return; const start = performance.now(), dpr = Math.min(3, devicePixelRatio || 1), m = k * D.fine;                      // m: pixels in a metre
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); canvas.style.width = `${W}px`; canvas.style.height = `${H}px`; }
    canvas.style.transform = ''; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = ink.paper; g.fillRect(0, 0, canvas.width, canvas.height); g.setTransform(dpr * k, 0, 0, dpr * k, dpr * tx, dpr * ty); g.lineJoin = g.lineCap = 'round';
    g.fillStyle = ink.park; g.fill(D.park); g.fillStyle = ink.water; g.fill(D.water); g.fillStyle = ink.paper; g.fill(D.land); g.fillStyle = ink.water; g.fill(D.lakes); g.strokeStyle = ink.coast; g.lineWidth = 1 / k; g.stroke(D.water); g.stroke(D.land); g.stroke(D.lakes);
    const seen = D.pieces.filter((p) => { const x = p.at[0] * D.piece * k + tx, y = p.at[1] * D.piece * k + ty, s = D.piece * k; return x < W + 60 && y < H + 60 && x + s > -60 && y + s > -60; }), dots = layer === 'trees' || layer === 'lamps';
    if (m > .25) { g.strokeStyle = ink.street; g.lineWidth = Math.max(1 / k, 7 * D.fine); for (const p of seen) g.stroke(p.streets[0]); }
    g.strokeStyle = m > .25 ? ink.street : ink.road; g.lineWidth = Math.max(1.2 / k, 13 * D.fine * (m > .25)); for (const p of seen) g.stroke(p.streets[1]); g.strokeStyle = ink.road; g.lineWidth = Math.max(2 / k, 14 * D.fine); g.stroke(D.decks);
    for (const p of seen) for (const kind in p.houses) { g.fillStyle = g.strokeStyle = ink[COLOURS[layer]?.(kind) || 'none']; g.fill(p.houses[kind]); if (m < .35 && !dots && layer) { g.lineWidth = .35 / k; g.stroke(p.houses[kind]); } }
    if (dots) for (const [side, colour] of [[0, 'good'], [1, 'off']]) { const r = Math.max(side ? 1.3 : layer === 'trees' ? .62 : .8, m * (layer === 'trees' ? 2.6 : 1.4)) / k; g.fillStyle = ink[colour]; g.beginPath(); for (const p of seen) { const l = p[layer][side]; for (let i = 0; i < l.length; i += 2) if (r * k < 2) g.rect(l[i] - r, l[i + 1] - r, r * 2, r * 2); else { g.moveTo(l[i] + r, l[i + 1]); g.arc(l[i], l[i + 1], r, 0, 7); } } g.fill(); }
    if (lit >= 0) { g.strokeStyle = ink.red; g.lineWidth = 2.5 / k; g.stroke(D.outline[lit]); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); const far = pins.length > 12 && m < .45 ? 4 : 7; for (const p of pins) { const [x, y] = at(p.at).map((v, i) => v * k + [tx, ty][i]); g.fillStyle = p.on ? ink.ink : ink.red; g.strokeStyle = ink.paper; g.lineWidth = far < 7 ? 2 : 3; g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.beginPath(); g.rect(-far, -far, far * 2, far * 2); g.stroke(); g.fill(); g.restore(); }
    words(seen, m);
    drawn = { k, tx, ty }; slow = performance.now() - start;
  }
  // names: the parts of the city from afar, the streets from close by. Each one keeps clear of those before it
  function words(seen, m) {
    const taken = [], put = (text, x, y, size, turn, colour) => { g.font = `600 ${size}px Barlow, 'Arial Narrow', sans-serif`; const lines = text.split('\n'), w = Math.max(...lines.map((l) => g.measureText(l).width)) / 2 + 5, h = size * lines.length * .55 + 2, bw = Math.abs(Math.cos(turn)) * w + Math.abs(Math.sin(turn)) * h, bh = Math.abs(Math.sin(turn)) * w + Math.abs(Math.cos(turn)) * h; if (x + bw < 0 || y + bh < 0 || x - bw > W || y - bh > H || taken.some((t) => Math.abs(t[0] - x) < t[2] + bw && Math.abs(t[1] - y) < t[3] + bh)) return; taken.push([x, y, bw, bh]); g.save(); g.translate(x, y); g.rotate(turn); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = ink.paper; g.fillStyle = colour; lines.forEach((l, i) => { const dy = (i - (lines.length - 1) / 2) * size; g.strokeText(l, 0, dy); g.fillText(l, 0, dy); }); g.restore(); };
    if (m < .45) for (const a of city.areas) { const [x, y] = at(a.at), words = a.name.replace(/ and (?=\S+ \S+)/, '\nand '); put(words, x * k + tx, y * k + ty, Math.round(Math.max(13, Math.min(20, 9 + m * 40))), 0, ink.ink); }
    if (m > .22) for (const main of m > .7 ? [1, 0] : [1]) for (const p of seen) for (const [name, x, y, turn, big] of p.names) if (big === main) put(name, x * k + tx, y * k + ty, m > .7 ? 15 : 13, turn, ink.soft);
  }
  const ask = () => { if (slow < 28 || !drawn) frame ||= requestAnimationFrame(draw); else { const s = k / drawn.k; canvas.style.transform = `translate(${tx - drawn.tx * s}px,${ty - drawn.ty * s}px) scale(${s})`; clearTimeout(wait); wait = setTimeout(draw, 120); } };
  function scale(by, x = W / 2, y = H / 2) { const to = Math.min(9 / D.fine, Math.max(least, k * by)); tx = x - (x - tx) * to / k; ty = y - (y - ty) * to / k; k = to; hold(); ask(); }
  function glide(by, x, y) { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return scale(by, x, y); let n = 0; const step = () => { scale(by ** (1 / 10), x, y); if (++n < 10) requestAnimationFrame(step); }; step(); }
  function fit(outline, room = 1.12) { const p = outline.map(at), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), [a, b, c, d] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; k = Math.max(least, Math.min(W / (c - a), H / (d - b)) / room); tx = W / 2 - (a + c) / 2 * k; ty = H / 2 - (b + d) / 2 * k; hold(); ask(); }
  function size() { const was = least; W = box.clientWidth; H = box.clientHeight; if (!D || !W) return; least = Math.max(W / D.size[0], H / D.size[1]); if (drawn && k !== was) { k = Math.max(least, k); hold(); draw(); } else home(); }
  function home() { k = least; tx = (W - D.size[0] * k) / 2; ty = (H - D.size[1] * k) / 2; hold(); draw(); }

  const down = new Map(); let gap = 0, from = null;
  const spot = (e) => { const r = canvas.parentNode.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener('pointerdown', (e) => { down.set(e.pointerId, spot(e)); from = spot(e); moved = false; gap = 0; if (e.pointerType === 'mouse') canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    const p = spot(e), was = down.get(e.pointerId); if (!was) return; down.set(e.pointerId, p); if (Math.hypot(p[0] - from[0], p[1] - from[1]) > 6) moved = true; if (!moved) return;
    if (down.size === 1 && (e.pointerType === 'mouse' || k > least * 1.02)) { tx += p[0] - was[0]; ty += p[1] - was[1]; hold(); ask(); }
    if (down.size === 2) { const [a, b] = [...down.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (gap) scale(d / gap, ...mid); gap = d; }
  });
  const up = (e) => { down.delete(e.pointerId); gap = 0; if (e.type === 'pointerup' && !moved && !down.size) touch(...spot(e)); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  // the page keeps scrolling with one finger while the whole city is in view. Closer in, the finger moves the map
  canvas.addEventListener('touchmove', (e) => { if (e.touches.length > 1 || k > least * 1.02) e.preventDefault(); }, { passive: false });
  canvas.addEventListener('wheel', (e) => { if (!e.ctrlKey && !e.metaKey) { hint.textContent = 'Hold Ctrl or ⌘ to zoom'; hint.hidden = false; clearTimeout(hint.t); hint.t = setTimeout(() => { hint.hidden = true; }, 1400); return; } e.preventDefault(); scale(Math.exp(-e.deltaY * (e.ctrlKey && Math.abs(e.deltaY) < 40 ? .012 : .0022)), ...spot(e)); }, { passive: false });
  canvas.addEventListener('dblclick', (e) => glide(2.2, ...spot(e)));
  // what lies under a point: the part of the city, and the building with what is known of it
  function touch(x, y) {
    if (!D) return; const p = [(x - tx) / k, (y - ty) / k], here = real(x, y); if (tap) return tap(here, k * D.fine); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); let kind = null; const c = p.map((v) => Math.floor(v / D.piece));
    if (k * D.fine > .7) for (const q of D.pieces) if (Math.abs(q.at[0] - c[0]) < 2 && Math.abs(q.at[1] - c[1]) < 2) for (const h in q.houses) if (g.isPointInPath(q.houses[h], ...p)) kind = h; g.restore();
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const area = D.outline.findIndex((o) => g.isPointInPath(o, ...p)); g.restore(); pick?.({ area, kind, at: here, reach: 16 / k / D.fine });
  }
  const ready = fetch('../accuracy/map.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(async (d) => {
    for (const n of ['park', 'water', 'land', 'lakes', 'decks']) d[n] = new Path2D(d[n]); for (const p of d.pieces) { p.houses = paths(p.houses); p.streets = p.streets.map((s) => new Path2D(s)); }
    D = d; D.outline = city.areas.map((a) => { const p = new Path2D(); a.outline.map(at).forEach((q, i) => (i ? p.lineTo(...q) : p.moveTo(...q))); p.closePath(); return p; }); inks(); await document.fonts?.load('600 16px Barlow').catch(() => {}); size(); new ResizeObserver(size).observe(box);
  });
  return { ready, layer: (n) => { layer = n; if (D) draw(); }, light: (n) => { lit = n; if (D) draw(); }, pins: (l) => { pins = l; if (D) draw(); }, fit: (o, r) => D && fit(o, r), home: () => D && home(), near: ([x, y], r = 160) => D && fit([[x - r, y - r], [x + r, y + r]], 1), repaint: () => { inks(); if (D) draw(); } };
}
