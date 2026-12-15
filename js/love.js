// Tap the other person for a circle of interactions. Each one has its own little animation and reaction.
// When you're both home it plays on both screens; when they're away it's saved as a "while you were away" note.
window.UWB = window.UWB || {};

UWB.love = (() => {
  const C = UWB.config, A = UWB.art, K = UWB.core, S = UWB.store, N = UWB.net;
  const { el, layer, hearts, sparkles, say, GROUND, HIP } = K;
  const wheel = document.getElementById('wheel');
  const $ = id => document.getElementById(id);
  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage may be off */ } }
  };

  // label: on the wheel. past: for "while you were away". a/b: what each person says.
  const KINDS_OLD = [
    { id: 'hug', label: 'Hug', gap: 34, past: 'hugged you', b: 'Warm and cozy' },
    { id: 'kiss', label: 'Kiss', gap: 40, past: 'kissed you', b: 'Mwah!' },
    { id: 'hands', label: 'Hold hands', gap: 54, same: true, past: 'held your hand', b: "Don't let go" },
    { id: 'carry', label: 'Carry {b}', gap: 30, past: 'carried you around', b: "Put me down! ...actually, don't" },
    { id: 'flowers', label: 'Give flowers', gap: 52, past: 'gave you flowers', a: 'These are for you', b: 'For me?!' },
    { id: 'pats', label: 'Head pats', gap: 42, past: 'gave you head pats', b: 'Hehe, more please' },
    { id: 'cheeks', label: 'Pinch cheeks', gap: 40, past: 'pinched your cheeks', b: 'Hey! My cheeks!' },
    { id: 'tickle', label: 'Tickle', gap: 36, past: 'tickled you', b: 'Hahaha stop!' },
    { id: 'dance', label: 'Dance together', gap: 62, past: 'danced with you', a: 'Dance with me?', b: 'Always' },
    { id: 'cuddle', label: 'Cuddle', gap: 26, past: 'cuddled you', b: 'So comfy' },
    { id: 'steal', label: 'Steal a kiss', gap: 40, past: 'stole a kiss', b: 'Hey! Come back, {a}!' },
    { id: 'selfie', label: 'Take a selfie', gap: 46, same: true, past: 'took a selfie with you', a: 'Say cheese!', b: 'Cheese!' },
    { id: 'piggy', label: 'Piggyback ride', gap: 0, same: true, past: 'gave you a piggyback ride', b: 'Giddy up!' },
    { id: 'annoy', label: 'Playfully annoy {b}', gap: 40, past: 'playfully annoyed you', b: '{a}!!' },
    { id: 'snacks', label: 'Apologize with snacks', gap: 52, past: 'said sorry with snacks', a: "I'm sorry... snack?", b: "Fine. You're forgiven." }
  ];
  // The interactions on the wheel.
  const KINDS = [
    { id: 'hug', label: 'Hug', gap: 34, past: 'hugged you', b: 'Warm and cozy' },
    { id: 'kiss', label: 'Kiss', gap: 40, past: 'kissed you', b: 'Mwah!' },
    { id: 'hands', label: 'Hold hands', gap: 54, same: true, past: 'held your hand', b: "Don't let go" },
    { id: 'cuddle', label: 'Cuddle', gap: 26, past: 'cuddled you', b: 'So comfy' },
    { id: 'pats', label: 'Head pats', gap: 42, past: 'gave you head pats', b: 'Hehe, more please' },
    { id: 'dance', label: 'Dance together', gap: 62, past: 'danced with you', a: 'Dance with me?', b: 'Always' },
    { id: 'flowers', label: 'Give flowers', gap: 52, past: 'gave you flowers', a: 'These are for you', b: 'For me?!' },
    { id: 'piggy', label: 'Piggyback ride', gap: 0, same: true, past: 'gave you a piggyback ride', b: 'Giddy up!' },
    { id: 'selfie', label: 'Take a selfie', gap: 46, same: true, past: 'took a selfie with you', a: 'Say cheese!', b: 'Cheese!' },
    { id: 'annoy', label: 'Playfully tease', gap: 40, past: 'playfully teased you', b: '{a}!!' },
    { id: 'sit', label: 'Sit together', gap: 40, past: 'sat with you', b: 'Right here with you' },
    { id: 'follow', label: 'Follow each other', gap: 50, past: 'followed you around', b: 'Lead the way' },
    { id: 'cheeks', label: 'Pinch cheeks', gap: 40, past: 'pinched your cheeks', b: 'Hey! My cheeks!' },
    { id: 'tickle', label: 'Tickle', gap: 36, past: 'tickled you', b: 'Hahaha stop!' },
    { id: 'steal', label: 'Steal a kiss', gap: 40, past: 'stole a kiss', b: 'Hey! Come back, {a}!' },
    { id: 'snacks', label: 'Apologize with snacks', gap: 52, past: 'said sorry with snacks', a: "I'm sorry... snack?", b: "Fine. You're forgiven." },
    { id: 'forehead', label: 'Forehead kiss', gap: 36, lv: 2, past: 'kissed your forehead', b: 'Aww...' },
    { id: 'slowdance', label: 'Slow dance', gap: 30, lv: 4, past: 'slow danced with you', a: 'May I have this dance?', b: 'Forever' },
    { id: 'movie-moon', label: 'Movie night', hidden: true, past: 'started a movie night' },
    { id: 'movie-boats', label: 'Movie night', hidden: true, past: 'started a movie night' },
    { id: 'movie-kitten', label: 'Movie night', hidden: true, past: 'started a movie night' },
    { id: 'movie-stars', label: 'Movie night', hidden: true, past: 'started a movie night' }
  ];
  void KINDS_OLD;
  const WHEEL = KINDS.filter(k => !k.hidden);
  const BY_ID = Object.fromEntries(KINDS.map(k => [k.id, k]));

  let home = null, timers = [], tweens = [], unsubs = [], move = null;
  const api = { busy: false };

  const nameOf = r => C.names[r] || '';
  const fill = (t, a, b) => String(t || '').replace('{a}', nameOf(a)).replace('{b}', nameOf(b));
  const later = (ms, f) => timers.push(setTimeout(f, ms));

  // ---------- little props ----------
  const L = `stroke="${A.LINE}" stroke-width="2.2" stroke-linejoin="round"`;
  const PROPS = {
    bouquet: () => `<path d="M-8,4 L8,4 L2,22 L-2,22Z" fill="#fff8f4" ${L}/>${['#f7a8c4', '#c7b3f0', '#ffd27f'].map((c, i) => `<circle cx="${-7 + i * 7}" cy="${-2 - (i % 2) * 6}" r="6" fill="${c}" ${L}/>`).join('')}`,
    snack: () => `<rect x="-11" y="-14" width="22" height="26" rx="5" fill="#ffd27f" ${L}/><path d="M-11,-8 H11" stroke="${A.LINE}" stroke-width="2"/><circle cx="0" cy="3" r="5" fill="#c0692f" ${L}/>`,
    phone: () => `<rect x="-8" y="-13" width="16" height="26" rx="4" fill="#c7b3f0" ${L}/><circle cy="-6" r="2.4" fill="#3a2e4a"/>`,
    hand: c => `<ellipse rx="9" ry="7" fill="${c}" ${L}/>`,
    note: () => `<path d="M0,0 V-16 L10,-19 V-3" fill="none" stroke="${A.LINE}" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="-3" cy="0" rx="4.5" ry="3.5" fill="#c7b3f0" ${L}/><ellipse cx="7" cy="-3" rx="4.5" ry="3.5" fill="#f7a8c4" ${L}/>`,
    puff: () => `<path d="M-10,0 a6,6 0 0 1 4,-10 a7,7 0 0 1 12,0 a6,6 0 0 1 4,10Z" fill="#fff" ${L}/>`,
    blush: () => `<ellipse cx="-12" rx="7" ry="4" fill="#ff7f9e" opacity=".75"/><ellipse cx="14" rx="7" ry="4" fill="#ff7f9e" opacity=".75"/>`,
    kiss: () => `<path d="M0,6 l-10,-10 a6.5,6.5 0 0 1 10,-9 a6.5,6.5 0 0 1 10,9z" fill="#ff8fa3" ${L}/>`
  };
  function prop(markup, x, y, cls) {
    const g = el(layer('fx'), cls ? `<g class="${cls}">${markup}</g>` : markup);
    g.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)})`);
    return g;
  }
  function tween(g, x0, y0, x1, y1, ms, then) {
    tweens.push({ g, x0, y0, x1, y1, t: 0, d: ms / 1000, then });
  }
  function bubble(actor, text, ms) {
    if (!text) return;
    const g = prop(`<g class="pop">${A.bubble(text)}</g>`, actor.x, HIP - 135);
    later(ms || 1800, () => g.remove());
  }
  function cls(actor, c, ms) {
    actor.g.classList.add(c);
    later(ms, () => actor.g.classList.remove(c));
  }
  const head = a => ({ x: a.x + 3 * a.face, y: HIP - 82 });

  // ---------- the choreography ----------
  // a: who does it, b: who receives it. ra/rb: their roles ('you' | 'her').
  function play(kind, a, b, ra, rb) {
    const k = BY_ID[kind];
    if (!k) return;
    api.busy = true;
    const dir = Math.sign(b.x - a.x) || a.face || 1;
    a.face = dir;
    b.face = k.same ? dir : -dir;
    a.walking = b.walking = false;
    const mid = (a.x + b.x) / 2;
    const say2 = (who, t, ms) => bubble(who, fill(t, ra, rb), ms);

    switch (kind) {
      case 'hug':
        cls(a, 'lv-squeeze', 2200); cls(b, 'lv-squeeze', 2200);
        hearts(mid, HIP - 120, 5); later(500, () => say2(b, k.b));
        break;
      case 'kiss':
        cls(a, 'lv-lean', 1800); cls(b, 'lv-lean', 1800);
        later(700, () => { prop(PROPS.kiss(), mid, HIP - 96, 'lv-popbig'); hearts(mid, HIP - 110, 3); prop(PROPS.blush(), head(b).x, head(b).y + 14, 'lv-fade'); });
        later(900, () => say2(b, k.b));
        break;
      case 'hands':
        cls(a, 'lv-sway', 2400); cls(b, 'lv-sway', 2400);
        later(300, () => prop(A.heart(), mid, HIP - 6, 'lv-popbig'));
        later(600, () => say2(b, k.b, 2000));
        break;
      case 'carry':
        cls(b, 'lv-lift', 2600); cls(a, 'lv-strain', 2600);
        later(500, () => say2(b, k.b, 2000)); later(900, () => hearts(a.x, HIP - 140, 3));
        break;
      case 'flowers': {
        say2(a, k.a, 1200);
        const g = prop(PROPS.bouquet(), a.x + 22 * dir, HIP - 10);
        later(500, () => tween(g, a.x + 22 * dir, HIP - 10, b.x - 12 * dir, HIP - 20, 600, () => {
          cls(b, 'lv-hop', 1400); say2(b, k.b); hearts(b.x, HIP - 120, 4);
          later(1300, () => g.remove());
        }));
        if (S.mode() === 'shared' || S.mode() === 'local') addToVase();
        break;
      }
      case 'pats': {
        cls(b, 'lv-pat', 1900);
        const h = head(b);
        const g = prop(PROPS.hand(C.look[ra].skin), h.x, h.y - 40, 'lv-patting');
        later(1900, () => g.remove());
        later(600, () => say2(b, k.b));
        break;
      }
      case 'cheeks': {
        cls(b, 'lv-stretch', 1600);
        const h = head(b);
        later(200, () => prop(PROPS.blush(), h.x, h.y + 14, 'lv-fade'));
        later(400, () => say2(b, k.b));
        break;
      }
      case 'tickle':
        cls(b, 'lv-wiggle', 1800); cls(a, 'lv-poke', 1800);
        later(300, () => say2(b, k.b, 1900));
        break;
      case 'dance':
        say2(a, k.a, 1200);
        later(700, () => { cls(a, 'lv-dance', 2600); cls(b, 'lv-dance', 2600); say2(b, k.b, 1400); });
        for (let i = 0; i < 5; i++) later(700 + i * 420, () => { const g = prop(PROPS.note(), mid + (Math.random() - .5) * 90, HIP - 120, 'float-up'); later(1200, () => g.remove()); });
        break;
      case 'cuddle':
        cls(a, 'lv-sway', 2600); cls(b, 'lv-sway', 2600);
        for (let i = 0; i < 4; i++) later(i * 500, () => hearts(mid, HIP - 110, 1));
        later(500, () => say2(b, k.b, 1800));
        break;
      case 'steal': {
        cls(a, 'lv-lean', 700);
        later(350, () => { prop(PROPS.kiss(), mid, HIP - 96, 'lv-popbig'); prop(PROPS.blush(), head(b).x, head(b).y + 14, 'lv-fade'); });
        later(650, () => { if (a === home.you) move = { target: a.x - 140 * dir, speed: 420, keepBusy: true }; a.face = -dir; });
        later(900, () => { cls(b, 'lv-hop', 900); say2(b, k.b, 2000); });
        break;
      }
      case 'selfie': {
        say2(a, k.a, 1100);
        const g = prop(PROPS.phone(), a.x + 30 * dir, HIP - 140);
        later(1100, () => { flash(); g.remove(); polaroid(ra, rb); say2(b, k.b, 1000); });
        break;
      }
      case 'piggy':
        cls(b, 'lv-ride', 2800); cls(a, 'lv-strain', 2800);
        later(500, () => say2(b, k.b, 1800)); later(1000, () => hearts(a.x, HIP - 160, 2));
        break;
      case 'annoy': {
        cls(a, 'lv-poke', 2400);
        const lines = ['...', 'Stop it', fill(k.b, ra, rb), 'Hehe okay fine'];
        lines.forEach((t, i) => later(i * 620, () => bubble(b, t, 600)));
        later(1300, () => { const g = prop(PROPS.puff(), head(b).x + 22 * b.face, head(b).y - 40, 'lv-fade'); later(900, () => g.remove()); });
        later(2300, () => hearts(b.x, HIP - 120, 2));
        break;
      }
      case 'snacks': {
        say2(a, k.a, 1400);
        const g = prop(PROPS.snack(), a.x + 22 * dir, HIP - 10);
        later(1100, () => tween(g, a.x + 22 * dir, HIP - 10, b.x - 12 * dir, HIP - 20, 600, () => {
          say2(b, k.b, 1800); hearts(b.x, HIP - 120, 3);
          later(1200, () => g.remove());
        }));
        break;
      }
    }
    later(3000, () => { if (!move || !move.keepBusy) api.busy = false; });
  }

  async function addToVase() {
    const v = home.vase();
    const c = C.home.seedColors[Math.floor(Math.random() * C.home.seedColors.length)];
    await S.set('misc/vase', { flowers: [...v.flowers, c].slice(-5), total: v.total });
  }

  function flash() {
    const f = document.createElement('div');
    f.className = 'flash';
    $('stage').append(f);
    later(500, () => f.remove());
  }
  function polaroid(ra, rb) {
    const p = document.createElement('div');
    p.className = 'polaroid';
    p.innerHTML = `<svg viewBox="-110 -150 220 150" aria-hidden="true"><rect x="-110" y="-150" width="220" height="150" fill="#fbe3ea"/><circle cx="70" cy="-120" r="18" fill="#fff1c9"/><path d="M-110,0 Q0,-30 110,0Z" fill="#a8e6cf"/><g transform="translate(-30,-46) scale(.8)">${A.person(C.look[ra])}</g><g transform="translate(34,-46) scale(-.8,.8)">${A.person(C.look[rb])}</g></svg>`;
    const cap = document.createElement('span');
    cap.textContent = `${nameOf('you')} & ${nameOf('her')} · ${new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
    p.append(cap);
    $('stage').append(p);
    later(2600, () => p.remove());
  }

  // ---------- starting an interaction from this device ----------
  function start(kind) {
    closeWheel();
    if (api.custom) return api.custom.start(kind);
    if (api.busy || !home) return;
    const k = BY_ID[kind];
    const me = home.you, them = home.partner;
    [me, them].forEach(a => { if (a.sleeping) { home.wake(a); a.y = HIP; } a.held = false; a.falling = false; a.y = HIP; });
    const dir = Math.sign(them.x - me.x) || 1;
    const target = k.id === 'piggy' ? them.x : them.x - dir * k.gap;
    api.busy = true;
    move = {
      target, speed: 320, then: () => {
        play(kind, me, them, home.me, home.other);
        if (home.partnerLive) N.love({ who: home.me, kind });
        else saveAway(kind);
      }
    };
  }

  async function saveAway(kind) {
    const path = 'love/inbox-' + home.other;
    const prev = Array.isArray(api.inbox[home.other]) ? api.inbox[home.other] : [];
    await S.set(path, { items: [...prev, { kind, at: Date.now() }].slice(-40) });
  }

  // The other person did something to me, live.
  function received(m) {
    if (m.sameTab || !m.data || m.data.who !== home.other || !BY_ID[m.data.kind]) return;
    if (api.custom) return api.custom.receive(m.data.kind);
    if (api.busy) return;
    const them = home.partner;
    them.x = them.tx;
    play(m.data.kind, them, home.you, home.other, home.me);
  }

  // ---------- "while you were away" ----------
  function checkInbox() {
    const items = (api.inbox[home.me] || []).filter(i => i && BY_ID[i.kind] && typeof i.at === 'number');
    const seen = Number(ls.get('uwb.loveSeen.' + home.me)) || 0;
    const fresh = items.filter(i => i.at > seen);
    if (!fresh.length) return;
    ls.set('uwb.loveSeen.' + home.me, String(Math.max(...fresh.map(i => i.at))));
    const counts = {};
    fresh.forEach(i => { counts[i.kind] = (counts[i.kind] || 0) + 1; });
    later(900, () => showAway(counts));
  }
  function showAway(counts) {
    if (!home || document.body.classList.contains('panel-open')) return later(1500, () => showAway(counts));
    const sheet = document.createElement('div');
    sheet.className = 'sheet away-note';
    sheet.setAttribute('role', 'dialog');
    const h = document.createElement('h3');
    h.textContent = 'While you were away';
    const who = document.createElement('p');
    who.textContent = `${nameOf(home.other)}...`;
    const ul = document.createElement('ul');
    Object.entries(counts).forEach(([kind, n]) => {
      const li = document.createElement('li');
      li.textContent = `${BY_ID[kind].past}${n > 1 ? ` ${n} times` : ''}`;
      ul.append(li);
    });
    const row = document.createElement('div');
    row.className = 'row';
    const back = document.createElement('button');
    back.type = 'button';
    back.textContent = 'Send love back';
    const ok = document.createElement('button');
    ok.type = 'button';
    ok.className = 'ghost';
    ok.textContent = 'Aww, close';
    row.append(back, ok);
    sheet.append(h, who, ul, row);
    const panel = $('panel');
    panel.innerHTML = '';
    panel.append(sheet);
    panel.hidden = false;
    document.body.classList.add('panel-open');
    const close = () => { panel.hidden = true; panel.innerHTML = ''; document.body.classList.remove('panel-open'); };
    ok.addEventListener('click', close);
    back.addEventListener('click', () => { close(); openWheel(); });
    if (home.heartsAtMe) home.heartsAtMe(4); else hearts(home.you.x, HIP - 130, 4);
  }

  // ---------- the wheel ----------
  function openWheel() {
    if (!home || api.busy || document.body.classList.contains('panel-open')) return;
    wheel.innerHTML = '';
    const ring = document.createElement('div');
    ring.className = 'ring';
    const center = document.createElement('div');
    center.className = 'hub';
    const t = document.createElement('strong');
    t.textContent = nameOf(home.other);
    const sub = document.createElement('span');
    sub.textContent = home.partnerLive ? 'is here with you' : "is napping, they'll find out later";
    const x = document.createElement('button');
    x.type = 'button';
    x.className = 'ghost';
    x.textContent = 'Close';
    x.addEventListener('click', closeWheel);
    center.append(t, sub, x);
    ring.append(center);
    // An oval of petals around the middle, sized to the stage.
    const st = $('stage').getBoundingClientRect();
    const ry = Math.min(st.height / 2 - 34, 230), rx = Math.min(st.width / 2 - 62, ry * 1.75);
    WHEEL.forEach((k, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'petal';
      const ang = (i / WHEEL.length) * Math.PI * 2 - Math.PI / 2;
      b.style.setProperty('--x', `${(Math.cos(ang) * rx).toFixed(1)}px`);
      b.style.setProperty('--y', `${(Math.sin(ang) * ry).toFixed(1)}px`);
      b.style.setProperty('--i', i);
      b.textContent = fill(k.label, home.me, home.other);
      const lv = UWB.econ ? UWB.econ.loveLv() : 1;
      if (k.lv && lv < k.lv) {
        b.classList.add('locked');
        b.disabled = true;
        b.title = `Unlocks at Love Level ${k.lv}`;
        b.textContent = `${fill(k.label, home.me, home.other)} · Lv ${k.lv}`;
      } else b.addEventListener('click', () => start(k.id));
      ring.append(b);
    });
    wheel.append(ring);
    wheel.hidden = false;
    document.body.classList.add('panel-open');
    wheel.onclick = e => { if (e.target === wheel) closeWheel(); };
  }
  function closeWheel() {
    if (wheel.hidden) return;
    wheel.hidden = true;
    wheel.innerHTML = '';
    document.body.classList.remove('panel-open');
  }

  // ---------- lifecycle ----------
  api.inbox = {};
  api.enter = h => {
    home = h;
    api.busy = false;
    S.ready.then(() => {
      if (home !== h) return;
      unsubs.push(S.watch('love', rows => {
        rows.forEach(r => { if (r.id === 'inbox-you' || r.id === 'inbox-her') api.inbox[r.id.slice(6)] = Array.isArray(r.items) ? r.items : []; });
        checkInbox();
      }));
    });
    unsubs.push(N.onLove(received));
    api.onKey = e => { if (e.key === 'Escape') closeWheel(); };
    addEventListener('keydown', api.onKey);
  };
  api.exit = () => {
    timers.forEach(clearTimeout);
    timers = []; tweens = []; move = null;
    unsubs.forEach(u => u()); unsubs = [];
    removeEventListener('keydown', api.onKey);
    closeWheel();
    api.busy = false;
    home = null;
  };
  api.update = dt => {
    if (!home) return;
    if (move) {
      const me = home.you, dx = move.target - me.x;
      if (Math.abs(dx) > 2) {
        me.x += Math.sign(dx) * Math.min(Math.abs(dx), move.speed * dt);
        me.walking = true;
        me.face = Math.sign(dx);
      } else {
        me.walking = false;
        const then = move.then;
        const keep = move.keepBusy;
        move = null;
        if (then) then();
        else if (keep) api.busy = false;
      }
    }
    tweens = tweens.filter(tw => {
      tw.t += dt;
      const p = Math.min(1, tw.t / tw.d), e = p * (2 - p);
      const x = tw.x0 + (tw.x1 - tw.x0) * e, y = tw.y0 + (tw.y1 - tw.y0) * e - Math.sin(p * Math.PI) * 24;
      tw.g.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)})`);
      if (p >= 1) { if (tw.then) tw.then(); return false; }
      return true;
    });
  };
  api.openWheel = openWheel;
  api.saveAway = saveAway;
  api.byId = BY_ID;
  api.fill = (t, a, b) => fill(t, a, b);
  api.custom = null;
  api.kinds = KINDS;
  api.play = play;
  return api;
})();
