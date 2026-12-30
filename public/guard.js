// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Watches over the loading, so that the page never just sits there. Each file that comes and each step that is done is a beat. Without one it says after a while what it
// waits for, then it offers to try again or to load a lighter city. It is a file of its own with a name that never changes, in words that old browsers know as well: it has to
// work when the program doesn't, because the browser is too old for it or because a new version has just taken the place of the files this page asks for.
(function () {
  var SAY = 20, OFFER = 45, SLOW = 40, AGAIN = 3 * 60000;      // seconds without a beat until it speaks, and until it offers a way on; seconds until a computer without a graphics card is told so; ms in which the page opens itself afresh only once
  var STUCK = 120, stuck = 0;      // seconds with files on the way but no advance of the loading bar, even if bytes keep coming
  var idle = 0, total = 0, open = 0, over = false, last = false, alive = false, soft = false, offered = false, final = false, card = null, text, row, kept = {};
  // Apps such as Instagram put scripts of their own into every page they show. The page refuses them, and that says nothing about the game: only files that come from where this one comes from count.
  var HOME = (document.currentScript && document.currentScript.src || '').replace(/[?#].*/, '').replace(/[^\/]*$/, '');
  function ours(address) { return !HOME || String(address || '').indexOf(HOME) === 0; }
  function get(k) { try { return sessionStorage.getItem('tsc.' + k); } catch (e) { return kept[k] || null; } }
  function set(k, v) { try { sessionStorage.setItem('tsc.' + k, v); return true; } catch (e) { kept[k] = v; return false; } }
  function reload() { location.reload(); }
  function button(name, red, press) { var b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.style.cssText = 'font:inherit;font-weight:600;padding:11px 18px;min-height:44px;margin:0 8px 0 0;border:0;cursor:pointer;' + (red ? 'background:#d1001c;color:#fff' : 'background:none;color:inherit;box-shadow:inset 0 0 0 1px currentColor'); b.onclick = press; row.appendChild(b); }
  function say(words, ways) {
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (!card) { card = document.createElement('div'); card.id = 'guard'; card.setAttribute('role', 'status'); card.appendChild(text = document.createElement('p')); card.appendChild(row = document.createElement('div')); document.body.appendChild(card); }
    card.style.cssText = 'position:fixed;z-index:99;top:16px;right:16px;box-sizing:border-box;width:380px;max-width:calc(100vw - 32px);padding:16px 18px;font:500 17px/1.4 Figtree,system-ui,sans-serif;box-shadow:0 2px 18px rgba(0,0,0,.18);background:' + (dark ? '#14181b;color:#fff' : '#fff;color:#14181b');
    text.style.cssText = 'margin:0'; text.textContent = words; row.textContent = ''; row.style.marginTop = ways ? '14px' : 0; if (ways) { button('Try again', true, reload); if (ways === 2 && !me.light) button('Load a lighter city', false, function () { set('light', 1); reload(); }); if (me.tell) tell(); }
  }
  // Not one of the ways out of here, so it is a quiet link below them and not a third button.
  function tell() {
    var a = document.createElement('a'); a.href = '#'; a.textContent = 'Tell us what happens'; a.style.cssText = 'display:table;padding:12px 0 8px;color:inherit;text-underline-offset:4px';
    a.onclick = function (e) { e.preventDefault(); me.tell(); }; row.appendChild(a);
  }
  function hide() { if (card && !last) { card.parentNode.removeChild(card); card = null; } }
  function why() { return navigator.onLine === false ? 'You seem to be offline. The city goes on loading as soon as the connection is back.' : !alive || open > 0 ? 'Still waiting for the connection. It tries again by itself.' : soft ? SOFT : 'Still loading. This device is busy: closing other tabs and programs makes it faster.'; }
  var SOFT = 'This browser draws without the graphics card, so loading takes long. Closing other tabs and restarting the browser often helps, or switching on hardware acceleration in its settings.', OLD = 'This browser is too old for the game. It needs a current version of Chrome, Safari, Edge or Firefox.';
  var me = window.loading = {
    light: get('light') === '1',
    tell: null,                                              // opens the sheet for a report, from src/start.js
    beat: function (progress) { idle = 0; if (progress === true) stuck = 0; if (!offered) hide(); },
    open: function (n) { open += n; },                       // how many files are on their way
    awake: function () { alive = true; me.beat(); },         // the program runs
    slow: function () { soft = true; },                      // it draws without a graphics card
    // whether something may be done once more by itself: not twice within a few minutes, and never where nothing can be remembered
    once: function (k) { var t = +get(k); if (t && Date.now() - t < AGAIN) return false; return set(k, Date.now()); },
    // opens the page afresh, once: true if it does
    afresh: function () { if (over || !me.once('fresh')) return false; last = true; reload(); return true; },
    stale: function () { if (!over && !last && !me.afresh()) me.fail('Part of the game did not arrive. Check your connection and try again.'); },
    // ways 0: nothing helps on this device. That stays, whatever fails after it
    fail: function (words, ways) { if (final || over && ways !== 2) return; final = ways === 0; say(words, ways === undefined ? 1 : ways); last = me.failed = true; var all = document.querySelectorAll('.doing'), i; for (i = 0; i < all.length; i++) all[i].textContent = 'Loading stopped'; },
    done: function () { if (over) return; over = true; hide(); }
  };
  if (/[?&]hold\b/.test(location.search)) { over = true; return; }      // for the tools, which take their time
  if (!('noModule' in document.createElement('script')) || !window.Worker || !window.DecompressionStream || !window.TransformStream) return me.fail(OLD, 0);
  addEventListener('error', function (e) { var t = e.target, tag = t && t.tagName; if (tag === 'SCRIPT' || tag === 'LINK' && t.rel === 'stylesheet') { if (ours(t.src || t.href)) me.stale(); } else if (!alive && e.error instanceof SyntaxError && ours(e.filename)) me.fail(OLD, 0); }, true);
  addEventListener('load', function () { setTimeout(function () { if (!alive) me.stale(); }, 500); });      // all the page asked for has come or has failed, and the program did not start
  try { new PerformanceObserver(me.beat).observe({ type: 'resource' }); } catch (e) { /* the steps count without it */ }
  // While the page itself is held up, by a graphics card that doesn't answer for example, nothing of the above can speak. So there is a line that shows by itself unless it is told every second to
  // wait: the browser moves it without the page. HELD: seconds without a word from the page until it shows.
  var HELD = 15, held = null, wait = null;
  function hold() {
    if (!held && document.body && document.body.animate) {
      held = document.createElement('p'); held.id = 'held'; held.setAttribute('aria-hidden', 'true'); held.textContent = 'Still loading. This device is very busy right now, so nothing moves for a while. Closing other tabs and programs helps.';
      held.style.cssText = 'position:fixed;z-index:100;top:16px;right:16px;margin:0;box-sizing:border-box;width:380px;max-width:calc(100vw - 32px);padding:16px 18px;font:500 17px/1.4 Figtree,system-ui,sans-serif;pointer-events:none;box-shadow:0 2px 18px rgba(0,0,0,.18);opacity:0;will-change:opacity;background:' + (document.documentElement.getAttribute('data-theme') === 'dark' ? '#14181b;color:#fff' : '#fff;color:#14181b');
      document.body.appendChild(held); wait = held.animate([{ opacity: 0 }, { opacity: 0, offset: .5 }, { opacity: 1, offset: .52 }, { opacity: 1 }], { duration: HELD * 2000, fill: 'forwards' });
    }
    if (wait) { wait.currentTime = 0; if (over || last || document.hidden) { held.parentNode.removeChild(held); held = wait = null; } }
  }
  setInterval(function () {
    if (held || !over && !last && !document.hidden) hold(); if (over || last || document.hidden) return; idle++; total++;
    stuck = open > 0 ? stuck + 1 : 0;
    if (idle === OFFER || soft && total === SLOW || stuck === STUCK && !offered) { offered = true; say(why(), 2); } else if (idle === SAY && !offered) say(why());
  }, 1000);
})();
