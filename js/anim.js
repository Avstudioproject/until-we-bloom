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
      hair: b.querySelector('.hairb'), skirt: b.querySelector('.skirt'),
      last: {}, prop: {}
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

  // Small things held in a hand, drawn at the hand so they move with the arm.
  const O = '#6b5878';
  const PROPS = {
    spoon: `<path d="M0,2 L0,-12" stroke="#c9d3dc" stroke-width="2.2" stroke-linecap="round"/><ellipse cy="-14" rx="3" ry="4" fill="#dfe7ee" stroke="${O}" stroke-width="1"/>`,
    ladle: `<path d="M0,2 L0,-16" stroke="#c99a6a" stroke-width="2.6" stroke-linecap="round"/><ellipse cy="-17" rx="3.4" ry="2.4" fill="#d9ab79" stroke="${O}" stroke-width="1"/>`,
    mug: `<rect x="-4.5" y="-6" width="9" height="10" rx="2" fill="#fff8f2" stroke="${O}" stroke-width="1.3"/><path d="M4.5,-3 q4,0 4,3 q0,3 -4,3" fill="none" stroke="${O}" stroke-width="1.3"/><rect x="-3.5" y="-5" width="7" height="2.5" fill="#b98a6a"/>`,
    phone: `<rect x="-4" y="-11" width="8" height="13" rx="2" fill="#5a4b6e" stroke="${O}" stroke-width="1.2"/><rect x="-2.6" y="-9.4" width="5.2" height="8.6" rx="1" fill="#cfe4fb"/>`,
    bag: `<path d="M-3,0 q3,-6 6,0" fill="none" stroke="${O}" stroke-width="1.4"/><path d="M-8,1 H8 L6,17 H-6Z" fill="#dff1e6" stroke="${O}" stroke-width="1.4"/><path d="M-3,8 q3,-3 6,0" fill="none" stroke="#8fcfa5" stroke-width="1.4"/>`
  };
  function setProp(a, arm, name) {
    const P = a.parts, el = P[arm];
    if (!el || P.prop[arm] === name) return;
    P.prop[arm] = name;
    const old = el.querySelector('.aprop'); if (old) old.remove();
    if (!name || !PROPS[name]) return;
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', 'aprop'); g.setAttribute('transform', 'translate(0,17)');
    g.innerHTML = PROPS[name]; el.append(g);
  }
  // A pose for a while: pose(actor, 'hug', 2200). Optional 'while' keeps it until it returns false.
  function pose(a, name, ms, extra) { a.act = Object.assign({ name, t0: clock(), until: ms ? clock() + ms / 1000 : Infinity }, extra || {}); }
  function clearPose(a, name) { if (a.act && (!name || a.act.name === name)) a.act = null; }
  function activePose(a, opts) {
    const now = clock();
    if (a.act) { if (now > a.act.until || (a.act.while && !a.act.while())) a.act = null; }
    if (a.act) return a.act.name;
    if (a.ride) return 'rider';
    if (opts && opts.carrying) return 'carrier';
    if (a.bike) return 'bike';
    if (a.cart) return 'push';
    if (a.bags) return 'bags';
    return null;
  }
  // Arm angles for a pose, in the character's own frame (it faces +x in the side view).
  // rotate(θ) on an arm hanging down: negative swings the hand toward +x (forward), ±180 is straight up.
  function poseArms(name, v, t, k, opts) {
    const side = v === 'E', o = Math.sin;
    switch (name) {
      case 'hug': return side ? { A: -96, B: -96 } : { A: 70, B: -70 };
      case 'kiss': case 'steal': case 'forehead': return side ? { A: -62, B: -62 } : { A: 40, B: -40 };
      case 'cuddle': case 'slowdance': return side ? { A: -102, B: -102 } : { A: 60, B: -60 };
      case 'pats': return { A: side ? -122 + 8 * o(t * 9) : 118, B: side ? -20 : -10 };
      case 'cheeks': return side ? { A: -118 + 6 * o(t * 18), B: -118 } : { A: 120, B: -120 };
      case 'tickle': case 'annoy': return side ? { A: -84 + 16 * o(t * 22), B: -80 } : { A: 50 + 14 * o(t * 22), B: -50 - 14 * o(t * 22) };
      case 'flowers': case 'snacks': return { A: side ? -78 : 30, B: side ? -78 : -78 };
      case 'dance': return side ? { A: -118 + 20 * o(t * 9), B: -118 } : { A: 118 + 18 * o(t * 9), B: -118 + 18 * o(t * 9) };
      case 'selfie': return { A: side ? -20 : 8, B: side ? -150 : -158, propB: 'phone' };
      case 'hands': return handsArms(v, opts);
      case 'stretch': { // arms up over the head, then down
        const c = Math.min(1, (t - k) / 1.3), up = Math.sin(Math.min(1, c * 1.25) * Math.PI);
        return side ? { A: -175 * up, B: -168 * up } : { A: 165 * up, B: -165 * up };
      }
      case 'yawn': return side ? { A: -150, B: -10 } : { A: 140, B: -8 };
      case 'eat': { // spoon to mouth every 2.2 s
        const c = ((t - k) % 2.2) / 2.2, up = c < 0.3 ? c / 0.3 : c < 0.5 ? 1 : c < 0.8 ? 1 - (c - 0.5) / 0.3 : 0;
        const e = up * up * (3 - 2 * up);
        return { A: (side ? -35 : 30) + (side ? -92 : 96) * e, B: side ? -30 : -25, propA: 'spoon' };
      }
      case 'drink': { // sip every 4 s
        const c = ((t - k) % 4) / 4, up = c < 0.2 ? c / 0.2 : c < 0.45 ? 1 : c < 0.6 ? 1 - (c - 0.45) / 0.15 : 0;
        return { A: (side ? -45 : 35) + (side ? -73 : 78) * up, B: -20, propA: 'mug' };
      }
      case 'cook': return { A: side ? -72 + 16 * o(t * 7) : 40 + 14 * o(t * 7), B: side ? -50 : -40, propA: 'ladle' };
      case 'push': return side ? { A: -72, B: -72 } : { A: 25, B: -62 };
      case 'bags': return side ? { A: -8, B: 6, propA: 'bag' } : { A: 6, B: -8, propB: 'bag' };
      case 'bike': return side ? { A: -62, B: -62 } : { A: 28, B: -28 };
      case 'rider': return side ? { A: -70, B: -70 } : { A: -24, B: 24 };
      case 'carrier': return side ? { A: 38, B: 38 } : { A: 42, B: -42 };
    }
    return null;
  }
  // Holding hands side by side: reach exactly far enough for the hands to meet halfway.
  function handsArms(v, opts) {
    if (!opts || !opts.other || v === 'E') return { A: 10, B: -10 };
    const dx = (opts.other.sx - opts.self.sx) * opts.flip;   // partner's side in my own frame
    const shoulder = 16, reach = 17;
    const need = Math.max(0, Math.min(1, (Math.abs(dx) / 2 - shoulder) / reach));
    const ang = Math.asin(need) * 180 / Math.PI + 6;
    return dx > 0 ? { A: 4, B: -ang } : { A: ang, B: -4 };
  }
  const idleK = w => 1 - w;
  const ease = (cur, to, k) => (cur == null ? to : cur + (to - cur) * k);

  // Where to draw the actor this frame. Small jumps glide over ~0.22 s.
  function renderPos(a, now) {
    if (a.rx == null || a.live) { a.rx = a.x; a.ry = a.y; return a; }
    const dx = a.x - a.rx, dy = a.y - a.ry, d = Math.hypot(dx, dy);
    if (d > 2.6 || reduced) { a.rx = a.x; a.ry = a.y; a.glide = null; return a; }
    if (d > 0.22 && !a.glide && !a.moving) a.glide = { x0: a.rx, y0: a.ry, t0: now };
    if (a.glide) {
      const g = a.glide, t = Math.min(1, (now - g.t0) / (g.dur || 0.22)), e = t * t * (3 - 2 * t);
      a.rx = g.x0 + (a.x - g.x0) * e; a.ry = g.y0 + (a.y - g.y0) * e;
      if (t >= 1) a.glide = null;
      return a;
    }
    a.rx = a.x; a.ry = a.y;
    return a;
  }

  // Start drawing the actor at (x, y) and slide to where it really is over `secs` (getting out of bed, a seat...)
  function glideFrom(a, x, y, secs) {
    if (reduced) return;
    a.rx = x; a.ry = y; a.glide = { x0: x, y0: y, t0: clock(), dur: secs || 0.22 };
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
    const going = a.moving && moved > 0.0005 && !a.sitting && !a.ride && !a.bike;
    // ease in and out of the walk
    const target = going ? 1 : 0;
    a.gw = a.gw == null ? 0 : a.gw + (target - a.gw) * Math.min(1, dt * (going ? 12 : 9));
    a.rw = a.rw == null ? 0 : a.rw + ((a.running ? 1 : 0) - a.rw) * Math.min(1, dt * 8);
    if (going) a.phase = (a.phase || 0) + moved / (CYCLE_WALK + (CYCLE_RUN - CYCLE_WALK) * a.rw) * Math.PI * 2;
    if (a.bike && moved) a.pedal = (a.pedal || 0) + moved / 0.8 * Math.PI * 2;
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
    const pz = activePose(a, opts);
    if (reduced) {
      ['legA', 'legB', 'bob', 'head', 'hair', 'skirt'].forEach(k => set(a, k, P[k], ''));
      const pa = pz ? poseArms(pz, a.view.v, 0, 0, Object.assign({ flip: a.view.flip }, opts)) : null;
      set(a, 'armA', P.armA, pa ? `rotate(${pa.A})` : ''); set(a, 'armB', P.armB, pa ? `rotate(${pa.B})` : '');
      setProp(a, 'armA', pa && pa.propA); setProp(a, 'armB', pa && pa.propB);
      return;
    }

    const w = a.gw, run = a.rw, ph = a.phase || 0, v = a.view.v;
    const side = v === 'E', three = v === 'SE' || v === 'NE';
    const s1 = Math.sin(ph), c1 = Math.cos(ph);
    // legs: lift on the forward swing, stride forward and back in side views
    const lift = (2.6 + 1.6 * run) * w, stride = (side ? 4.2 : three ? 2.4 : 0) * w * (1 + 0.4 * run), depth = (side ? 0 : 1.3) * w;
    const leg = (s, c) => `translate(${f(stride * c)},${f(-lift * Math.max(0, s) + depth * c * (v === 'N' || v === 'NE' ? -1 : 1))})`;
    if (a.bike) {
      const q = a.pedal || 0, r = 3.2;
      set(a, 'legA', P.legA, `translate(${f(r * Math.cos(q))},${f(r * Math.sin(q))})`);
      set(a, 'legB', P.legB, `translate(${f(-r * Math.cos(q))},${f(-r * Math.sin(q))})`);
    } else if (a.ride) {
      const sw = 2 * Math.sin(now * 5);
      set(a, 'legA', P.legA, `translate(${f(-3)},${f(-2 + sw)})`); set(a, 'legB', P.legB, `translate(3,${f(-2 - sw)})`);
    } else {
      set(a, 'legA', P.legA, w > 0.01 ? leg(s1, c1) : '');
      set(a, 'legB', P.legB, w > 0.01 ? leg(-s1, -c1) : '');
    }
    // arms swing opposite to the legs; at rest they hang with a tiny sway
    const t = now + a.seed;
    const idleArm = 1.2 * Math.sin(t * 1.1) * (1 - w);
    const swing = (16 + 12 * run) * w;
    const walkA = -swing * c1 + idleArm, walkB = swing * c1 - idleArm;
    const pa = pz ? poseArms(pz, v, now, a.act ? a.act.t0 : 0, Object.assign({ flip: a.view.flip }, opts)) : null;
    // move into and out of a pose smoothly; carrying bags or pushing a cart still lets the other arm swing
    a.pw = ease(a.pw, pa ? 1 : 0, Math.min(1, dt * 9));
    a.paA = ease(a.paA, pa ? pa.A : walkA, Math.min(1, dt * 12)); a.paB = ease(a.paB, pa ? pa.B : walkB, Math.min(1, dt * 12));
    const keepSwing = pz === 'bags' ? 0.6 : 0;
    set(a, 'armA', P.armA, `rotate(${f(walkA + (a.paA - walkA) * a.pw * (pz === 'bags' && pa && !pa.propA ? 1 - keepSwing : 1))})`);
    set(a, 'armB', P.armB, `rotate(${f(walkB + (a.paB - walkB) * a.pw * (pz === 'bags' && pa && !pa.propB ? 1 - keepSwing : 1))})`);
    setProp(a, 'armA', pa && a.pw > 0.3 ? pa.propA : null); setProp(a, 'armB', pa && a.pw > 0.3 ? pa.propB : null);
    // hair and skirts follow the body: they trail when walking and settle when you stop
    const trail = -(side ? 4 : three ? 2.5 : 0) * (1 + run) * w;
    set(a, 'hair', P.hair, `rotate(${f(trail + 1.6 * Math.sin(ph * 2) * w + 1.3 * Math.sin(t * 1.7) * idleK(w))},0,-72)`);
    set(a, 'skirt', P.skirt, `translate(0,-20) skewX(${f(6 * s1 * w + 1.5 * Math.sin(t * 1.3) * idleK(w))}) translate(0,20)`);
    // body: two bobs per cycle while walking, a forward lean when running, weight shifting when standing
    const bob = -(2.2 + 2.6 * run) * w * Math.abs(s1);
    const lean = (side || three ? (2 + 5 * run) * w : 0) + (side && ['hug', 'cuddle', 'slowdance'].includes(pz) ? 2.5 * a.pw : 0);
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
  return { tick, renderPos, pose, clearPose, glideFrom, reduced: () => reduced };
})();
