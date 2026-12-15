// Stability guard: catches errors so one bad frame can't freeze the game, offers a reload when something keeps
// failing, and shows a clear message (with Try again) if the game didn't finish loading. Progress lives in the
// shared database, so reloading never loses anything.
window.UWB = window.UWB || {};

UWB.guard = (() => {
  const seen = new Map();          // message -> count, so the console isn't flooded
  let recent = [];                 // times of recent errors
  let bar = null;

  function banner(text, buttons, cls) {
    const stage = document.getElementById('stage') || document.body;
    if (bar) bar.remove();
    bar = document.createElement('div');
    bar.className = 'guardbar ' + (cls || '');
    bar.setAttribute('role', 'alert');
    const p = document.createElement('span'); p.textContent = text; bar.append(p);
    (buttons || []).forEach(([label, f, ghost]) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (ghost) b.className = 'ghost';
      b.addEventListener('click', () => { if (f) f(); else hide(); });
      bar.append(b);
    });
    stage.append(bar);
    return bar;
  }
  function hide() { if (bar) bar.remove(); bar = null; }
  const reload = () => { try { sessionStorage.setItem('uwb.reloaded', String(Date.now())); } catch (e) { /* private mode */ } location.reload(); };

  function report(e) {
    const msg = String((e && (e.stack || e.message)) || e).slice(0, 300);
    const n = (seen.get(msg) || 0) + 1; seen.set(msg, n);
    if (n <= 2) console.error('[Until We Bloom]', e);
    const t = Date.now();
    recent = recent.filter(x => t - x < 15000); recent.push(t);
    if (recent.length >= 4 && !bar) banner('Something keeps going wrong. Your progress is saved, and reloading usually fixes it.', [['Reload the game', reload], ['Keep playing', null, true]]);
  }
  addEventListener('error', ev => { if (ev && ev.error) report(ev.error); });
  addEventListener('unhandledrejection', ev => report(ev && ev.reason));
  // no long-press menu on the game itself (text boxes keep theirs)
  addEventListener('contextmenu', ev => { const t = ev.target; if (t && t.closest && t.closest('#stage') && !t.closest('input,textarea,a')) ev.preventDefault(); });
  // stop iOS Safari's pinch-to-zoom of the whole page (the game has its own pinch zoom)
  ['gesturestart', 'gesturechange'].forEach(n => addEventListener(n, ev => ev.preventDefault(), { passive: false }));

  // the game didn't start (a file failed to load, or the browser is too old)
  setTimeout(() => {
    if (UWB.game && UWB.game.setScene) return;
    banner("The game didn't finish loading. Check your connection and try again; your progress is safe.", [['Try again', reload]], 'load');
  }, 15000);

  return { report, banner, hide, reload, errors: () => [...seen.entries()] };
})();
