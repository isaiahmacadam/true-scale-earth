// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// For the checks that play the game: runs in the page, on foot in front of the nearest free bench, looking at it.
export async function toBench() {
  const g = game, { x, y } = g.rider, all = []; for (const t of g.city.near(x, y, 400)) for (let i = 0, o = t.objs || []; i < o.length; i += 5) if (o[i + 4] === 0 || o[i + 4] === 29) all.push([o[i], o[i + 1], o[i + 3]]);
  all.sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y)); if (!g.rider.walk) g.ui.on.go('walk');
  for (const [u, v, a] of all.slice(0, 40)) {
    const px = u + Math.cos(a) * 1.2, py = v + Math.sin(a) * 1.2; for (let i = 0; i < 300 && (g.city.update(px, py), g.city.ready(px, py, 60) < 1); i++) await new Promise((r) => setTimeout(r, 50));
    g.rider.v = 0; g.rider.place(px, py, [u, v]); g.head.reset(g.rider.a); for (let i = 0; i < 12; i++) g.step(.05); if (document.querySelector('.offer:not(.off)')?.textContent.startsWith('Sit')) return true;
  } return false;
}
