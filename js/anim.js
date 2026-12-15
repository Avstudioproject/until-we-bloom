// Character motion, worked out every frame instead of fixed CSS loops.
// - Steps follow the distance actually walked, so feet keep pace with the body and stop when you're blocked.
// - Walking and running ease in and out (no snapping at the start or the end of a walk).
// - Turning has a short turn instead of an instant flip.
// - Idle: weight shifting, small head movements, looking toward the partner, blinking at each person's own pace.
// - Short position jumps (sitting down, standing up, stepping onto an interaction spot) glide instead of popping.
// Called from iso.js drawActor for people only. Anything a CSS state animates (eating, napping, love moves)
// still wins over these, because CSS animations override the transform attributes set here.
window.UWB = window.UWB || {};

UWB.anim = (() => {
  const clock = () => performance.now() / 1000;
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CYCLE_WALK = 0.95, CYCLE_RUN = 1.35;   // tiles per full two-step cycle
  const f = n => (Math.abs(n) < 0.005 ? 0 : Math.round(n * 100) / 100);

  // grab the moving parts after the character markup has been (re)built
  function bind(a) {
    const b = a.body;
    a.parts = {
      legA: b.querySelector('.legA'), legB: b.querySelector('.legB'),
      armA: b.querySelector('.armA'), armB: b.querySelector('.armB'),
      bob: b.querySelector('.bob'), head: b.querySelector('.headg'), eyes: b.querySelector('.eyes'), flip: b.firstChild,
      last: {}
    };
    if (a.seed == null) a.seed = Math.random() * 100;
    // everyone blinks at their own pace, not all together
    const e = a.parts.eyes;
    if (e) { e.style.animationDuration = (3.4 + (a.seed % 2.6)).toFixed(2) + 's'; e.style.animationDelay = (-((a.seed * 7.31) % 5)).toFixed(2) + 's'; }
    a.boundKey = a.viewKey;
  }
  function set(a, key, el, value) {
    if (!el || a.parts.last[key] === value) return;
    a.parts.last[key] = value;
    if (value) el.setAttribute('transform', value); else el.removeAttribute('transform');
  }

  // Where to draw the actor this frame. Small jumps glide over ~0.22 s.
  function renderPos(a, now) {
    if (a.rx == null || a.live) { a.rx = a.x; a.ry = a.y; return a; }
    const dx = a.x - a.rx, dy = a.y - a.ry, d = Math.hypot(dx, dy);
    if (d > 2.6 || reduced) { a.rx = a.x; a.ry = a.y; a.glide = null; return a; }
    if (d > 0.22 && !a.glide && !a.moving) a.glide = { x0: a.rx, y0: a.ry, t0: now };
    if (a.glide) {
      const g = a.glide, t = Math.min(1, (now - g.t0) / 0.22), e = t * t * (3 - 2 * t);
      a.rx = g.x0 + (a.x - g.x0) * e; a.ry = g.y0 + (a.y - g.y0) * e;
      if (t >= 1) a.glide = null;
      return a;
    }
    a.rx = a.x; a.ry = a.y;
    return a;
  }

  function tick(a, opts) {
    if (!a.body || !a.body.firstChild) return;
    if (a.boundKey !== a.viewKey || !a.parts) bind(a);
    const P = a.parts, now = clock();
    const dt = Math.min(0.1, a.lastT ? now - a.lastT : 0.016); a.lastT = now;
    // distance walked this frame (teleports don't count)
    let moved = 0;
    if (a.px != null) { moved = Math.hypot(a.x - a.px, a.y - a.py); if (moved > 0.6) moved = 0; }
    a.px = a.x; a.py = a.y;
    const going = a.moving && moved > 0.0005 && !a.sitting && !a.ride && !a.bikeOn;
    // ease in and out of the walk
    const target = going ? 1 : 0;
    a.gw = a.gw == null ? 0 : a.gw + (target - a.gw) * Math.min(1, dt * (going ? 12 : 9));
    a.rw = a.rw == null ? 0 : a.rw + ((a.running ? 1 : 0) - a.rw) * Math.min(1, dt * 8);
    if (going) a.phase = (a.phase || 0) + moved / (CYCLE_WALK + (CYCLE_RUN - CYCLE_WALK) * a.rw) * Math.PI * 2;
    else if (a.gw < 0.05) a.phase = 0;
    // sitting down and standing up ease the body instead of dropping it
    a.sitK = a.sitK == null ? (a.sitting ? 1 : 0) : a.sitK + ((a.sitting ? 1 : 0) - a.sitK) * Math.min(1, dt * 14);
    // a short turn when the facing changes
    const vk = a.view.v + a.view.flip;
    if (a.lastView && a.lastView !== vk && !reduced) a.turn = 1;
    a.lastView = vk;
    a.turn = a.turn ? Math.max(0, a.turn - dt / 0.14) : 0;
    const sx = a.view.flip * (1 - 0.22 * Math.sin(a.turn * Math.PI));
    set(a, 'flip', P.flip, `translate(0,${f(((opts && opts.lift) || 0) + 10 * a.sitK)}) scale(${f(sx)},1)`);
    if (reduced) { ['legA', 'legB', 'armA', 'armB', 'bob', 'head'].forEach(k => set(a, k, P[k], '')); return; }

    const w = a.gw, run = a.rw, ph = a.phase || 0, v = a.view.v;
    const side = v === 'E', three = v === 'SE' || v === 'NE';
    const s1 = Math.sin(ph), c1 = Math.cos(ph);
    // legs: lift on the forward swing, stride forward and back in side views
    const lift = (2.6 + 1.6 * run) * w, stride = (side ? 4.2 : three ? 2.4 : 0) * w * (1 + 0.4 * run), depth = (side ? 0 : 1.3) * w;
    const leg = (s, c) => `translate(${f(stride * c)},${f(-lift * Math.max(0, s) + depth * c * (v === 'N' || v === 'NE' ? -1 : 1))})`;
    set(a, 'legA', P.legA, w > 0.01 ? leg(s1, c1) : '');
    set(a, 'legB', P.legB, w > 0.01 ? leg(-s1, -c1) : '');
    // arms swing opposite to the legs; at rest they hang with a tiny sway
    const t = now + a.seed;
    const idleArm = 1.2 * Math.sin(t * 1.1) * (1 - w);
    const swing = (16 + 12 * run) * w;
    set(a, 'armA', P.armA, `rotate(${f(-swing * c1 + idleArm)})`);
    set(a, 'armB', P.armB, `rotate(${f(swing * c1 - idleArm)})`);
    // body: two bobs per cycle while walking, a forward lean when running, weight shifting when standing
    const bob = -(2.2 + 2.6 * run) * w * Math.abs(s1);
    const lean = side || three ? (2 + 5 * run) * w : 0;
    const idle = 1 - w;
    const shiftX = 0.7 * Math.sin(t * 0.8) * idle, shiftR = 0.9 * Math.sin(t * 0.43) * idle;
    set(a, 'bob', P.bob, `translate(${f(shiftX)},${f(bob)}) rotate(${f(lean + shiftR)},0,0)`);
    // head: small movements, and a glance toward someone nearby
    let look = 0;
    if (opts && opts.lookAt && v !== 'N' && v !== 'NE') {
      const dx = opts.lookAt.sx - opts.self.sx;
      if (Math.abs(dx) > 6 && Math.abs(dx) < 260) look = Math.sign(dx) * a.view.flip * 4;
    }
    a.look = a.look == null ? look : a.look + (look - a.look) * Math.min(1, dt * 3);
    const nod = 1.4 * Math.sin(t * 0.37) * idle + 1.2 * Math.sin(ph * 2) * w * 0.5;
    set(a, 'head', P.head, `rotate(${f(nod + a.look)},0,-42)`);
  }
  return { tick, renderPos };
})();
