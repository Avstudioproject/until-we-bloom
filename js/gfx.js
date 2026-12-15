// Graphics quality: Auto, Low, Medium or High. Auto measures how smoothly this device is actually drawing the game
// and picks a level, stepping down quickly when frames are slow and back up slowly when there's room.
// Every level keeps the same pastel look and every feature; lower levels only calm the scenery animations, use
// fewer hearts and sparkles, turn off the frosted-glass blur behind the HUD, and draw less beyond the screen edge.
window.UWB = window.UWB || {};

UWB.gfx = (() => {
  const KEY = 'uwb.gfx';
  const LEVELS = ['auto', 'low', 'medium', 'high'];
  const get = () => { try { const v = localStorage.getItem(KEY); return LEVELS.includes(v) ? v : 'auto'; } catch (e) { return 'auto'; } };
  let choice = get();
  let autoLevel = 'high';
  let fpsNow = null;
  const fns = [];

  const level = () => (choice === 'auto' ? autoLevel : choice);
  function apply() {
    const lv = level(), b = document.body;
    if (!b) return;
    ['low', 'medium', 'high'].forEach(l => b.classList.toggle('gfx-' + l, l === lv));
    fns.forEach(f => { try { f(lv); } catch (e) { /* listeners are best effort */ } });
  }
  function set(v) {
    if (!LEVELS.includes(v)) return;
    choice = v;
    try { localStorage.setItem(KEY, v); } catch (e) { /* private mode */ }
    if (v === 'auto') { good = 0; bad = 0; }
    apply();
  }
  // how many hearts or sparkles to draw for an effect that asks for n
  const fx = n => (level() === 'low' ? Math.max(1, Math.ceil(n / 2)) : level() === 'medium' ? Math.max(1, Math.round(n * 0.75)) : n);

  // ---- measuring (only while the page is visible) ----
  let frames = 0, t0 = 0, good = 0, bad = 0, last = 0;
  function tick(t) {
    if (!document.hidden) {
      if (t - last > 250) { t0 = t; frames = 0; } // a stall (tab switch, alert) doesn't count as slow drawing
      last = t; frames++;
      if (t - t0 >= 4000) {
        fpsNow = frames * 1000 / (t - t0);
        frames = 0; t0 = t;
        if (choice === 'auto') judge(fpsNow);
      }
    }
    requestAnimationFrame(tick);
  }
  function judge(fps) {
    const order = ['low', 'medium', 'high'], i = order.indexOf(autoLevel);
    if (fps < (autoLevel === 'high' ? 45 : 26)) { bad++; good = 0; } else if (fps > (autoLevel === 'low' ? 40 : 55)) { good++; bad = 0; } else { good = 0; bad = 0; }
    if (bad >= 2 && i > 0) { autoLevel = order[i - 1]; bad = 0; apply(); }
    else if (good >= 4 && i < 2) { autoLevel = order[i + 1]; good = 0; apply(); }
  }
  // start a notch lower on devices that say they're small or slow
  try {
    const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
    if (cores <= 2 || mem <= 2) autoLevel = 'low'; else if (cores <= 4 || mem <= 3) autoLevel = 'medium';
  } catch (e) { /* not available */ }
  if (document.body) apply(); else addEventListener('DOMContentLoaded', apply);
  requestAnimationFrame(tick);

  return {
    LEVELS, set, fx, level, choice: () => choice, fps: () => fpsNow,
    onChange: f => { fns.push(f); f(level()); },
    label: l => ({ auto: 'Auto', low: 'Low', medium: 'Medium', high: 'High' }[l])
  };
})();
