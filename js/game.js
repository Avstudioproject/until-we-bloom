// Scenes, input and the game loop.
window.UWB = window.UWB || {};

{
  const C = UWB.config, A = UWB.art;
  const NS = 'http://www.w3.org/2000/svg';
  const W = 800, GROUND = 392, HIP = GROUND - 44;
  const GOAL = C.memories.length;

  const svg = document.getElementById('world');
  const ui = document.getElementById('ui');
  const hud = document.getElementById('hud');
  const toast = document.getElementById('toast');
  const pad = document.getElementById('pad');

  // ---------- helpers ----------
  const layer = id => document.getElementById(id);
  function el(parent, markup, cls) {
    const g = document.createElementNS(NS, 'g');
    if (cls) g.setAttribute('class', cls);
    g.innerHTML = markup;
    parent.appendChild(g);
    return g;
  }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Who is playing on this device ('you' = Alex, 'her' = PS) and whether they've seen the story.
  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage may be off */ } }
  };
  // Who you play. Signed in on the website, it's decided by your account (Alex or PS) and can't be switched.
  const cloudRole = () => (UWB.cloud && UWB.cloud.role ? UWB.cloud.role() : null);
  UWB.me = {
    get: () => { const c = cloudRole(); if (c) return c; const v = ls.get('uwb.me'); return v === 'you' || v === 'her' ? v : null; },
    set: v => { if (!cloudRole()) ls.set('uwb.me', v); },
    locked: () => !!cloudRole(),
    other: r => (r === 'her' ? 'you' : 'her'),
    seenStory: () => ls.get('uwb.introSeen') === '1',
    markSeen: () => ls.set('uwb.introSeen', '1')
  };
  const ME = () => UWB.me.get() || 'you';
  const OTHER = () => UWB.me.other(ME());

  function say(text) {
    toast.textContent = text;
    toast.className = '';
    void toast.offsetWidth;
    toast.className = 'show';
  }

  // An actor is a <g> we move by setting its transform, with an inner flip for facing.
  function actor(markup, x, y, tag, tagY) {
    const tagMarkup = tag ? tagSvg(tag, tagY) : '';
    const g = el(layer('actors'), `<g class="flip">${markup}</g>${tagMarkup}`, 'actor');
    const a = { g, flip: g.firstChild, x, y, face: 1, walking: false };
    a.draw = () => {
      g.setAttribute('transform', `translate(${a.x.toFixed(1)},${a.y.toFixed(1)})`);
      a.flip.setAttribute('transform', `scale(${a.face},1)`);
      g.classList.toggle('walking', a.walking);
    };
    a.draw();
    g.addEventListener('click', () => { if (a.onTap) a.onTap(); });
    return a;
  }

  // Tap someone: a speech bubble and a little heart pop above them.
  function greet(a, text, top, dx = 0) {
    a.onTap = () => {
      if (a.busy) return;
      a.busy = true;
      const b = el(layer('fx'), `<g class="pop">${A.bubble(text)}</g>`);
      b.setAttribute('transform', `translate(${(a.x + dx).toFixed(1)},${(a.y - top).toFixed(1)})`);
      hearts(a.x + dx + 18 * a.face, a.y - top + 6, 1);
      setTimeout(() => { b.remove(); a.busy = false; }, 1500);
    };
    a.g.classList.add('tappable');
  }

  function hearts(x, y, n) {
    n = UWB.gfx ? UWB.gfx.fx(n) : n;
    for (let i = 0; i < n; i++) {
      setTimeout(() => {
        const h = el(layer('fx'), `<g class="float-up">${A.heart()}</g>`);
        h.setAttribute('transform', `translate(${(x + (n > 1 ? (Math.random() - .5) * 60 : 0)).toFixed(1)},${y.toFixed(1)})`);
        setTimeout(() => h.remove(), 1200);
      }, i * 170);
    }
  }

  // Little stars bursting outward.
  function sparkles(x, y) {
    const cols = ['#fff', '#ffe9a8', '#f7a8c4'], N = UWB.gfx ? UWB.gfx.fx(7) : 7;
    for (let i = 0; i < N; i++) {
      const ang = (i / N) * Math.PI * 2, r = 30 + Math.random() * 14;
      const g = el(layer('fx'), `<g class="burst" style="--dx:${(Math.cos(ang) * r).toFixed(0)}px;--dy:${(Math.sin(ang) * r).toFixed(0)}px">${A.sparkle(cols[i % 3])}</g>`);
      g.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)})`);
      setTimeout(() => g.remove(), 800);
    }
  }

  // Dogs leave fading paw prints while they walk.
  function pawPrints(d, dt) {
    d.pawT = (d.pawT || 0) - dt;
    if (!d.walking || d.pawT > 0) return;
    d.pawT = 0.26;
    d.pawSide = !d.pawSide;
    const g = el(layer('deco'), `<g class="fade-out">${A.paw()}</g>`);
    g.setAttribute('transform', `translate(${(d.x - 8 * d.face).toFixed(1)},${(GROUND + 6 + (d.pawSide ? 3 : -2)).toFixed(1)}) rotate(${90 * d.face})`);
    setTimeout(() => g.remove(), 2000);
  }

  // Small cream pill with a name, under a character's feet.
  function tagSvg(name, y) {
    const w = 16 + String(name).length * 9.5;
    return `<g transform="translate(0,${y})"><rect x="${-w / 2}" y="-13" width="${w}" height="24" rx="12" fill="#fff8f4" stroke="${A.LINE}" stroke-width="2"/><text y="4.5" text-anchor="middle" font-family="Fredoka, Nunito, sans-serif" font-weight="600" font-size="15" fill="#3a2e4a">${esc(name)}</text></g>`;
  }
  function nameTag(name, x) {
    if (!name) return;
    el(layer('fx'), tagSvg(name, 0)).setAttribute('transform', `translate(${x},${GROUND + 24})`);
  }

  // ---------- input ----------
  const keys = { left: false, right: false };
  const keyMap = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
  const typing = e => /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test((e.target && e.target.tagName) || '');
  addEventListener('keydown', e => {
    if (typing(e) || document.body.classList.contains('panel-open')) return;
    if (keyMap[e.code]) { keys[keyMap[e.code]] = true; e.preventDefault(); }
    else if ((e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') && scene && scene.act) { e.preventDefault(); if (!e.repeat) scene.act(); }
  });
  addEventListener('keyup', e => { if (keyMap[e.code]) keys[keyMap[e.code]] = false; });
  pad.querySelectorAll('button').forEach(b => {
    const k = b.dataset.k;
    const on = e => { e.preventDefault(); keys[k] = true; b.setPointerCapture?.(e.pointerId); };
    const off = () => { keys[k] = false; };
    b.addEventListener('pointerdown', on);
    b.addEventListener('pointerup', off);
    b.addEventListener('pointercancel', off);
    b.addEventListener('lostpointercapture', off);
  });

  // ---------- scene plumbing ----------
  document.getElementById('patterns').innerHTML = A.defs;
  let scene = null;
  UWB._scene = () => scene; // debugging hook
  function setScene(s, opts) {
    if (scene && scene.exit) scene.exit();
    ['bg', 'deco', 'garden', 'items', 'actors', 'fx'].forEach(id => { layer(id).innerHTML = ''; });
    document.getElementById('cam').removeAttribute('transform');
    ui.innerHTML = '';
    hud.hidden = true;
    pad.hidden = true;
    toast.className = '';
    keys.left = keys.right = false;
    scene = s;
    s.enter(opts || {});
    if (UWB.me.get()) UWB.net.presence({ who: UWB.me.get(), area: s.area || 'title' });
  }

  // One loop for the whole game. An error inside a frame is caught and reported so the loop keeps running
  // (before, one thrown error stopped every later frame and the game froze). Time steps are capped at 0.15 s so a
  // slow device keeps the same walking speed, and a long pause (app in the background) never makes anyone jump.
  let last = 0, looping = false;
  function loop(t) {
    const dt = Math.min(0.15, Math.max(0, (t - last) / 1000) || 0);
    last = t;
    try { if (scene && scene.update) scene.update(dt); } catch (e) { UWB.guard.report(e); }
    requestAnimationFrame(loop);
  }
  document.addEventListener('visibilitychange', () => { last = performance.now(); });

  // ---------- title ----------
  const title = {
    enter() {
      layer('bg').innerHTML = A.dayBackground();
      layer('deco').innerHTML = A.meadow();
      this.heartT = 1;
      el(layer('garden'), `<g class="grow-in">${A.sprout()}</g>`).setAttribute('transform', 'translate(500,392) scale(1.5)');
      C.flowerColors.slice(0, 4).forEach((c, i) => {
        const x = [120, 260, 440, 720][i];
        el(layer('garden'), `<g class="grow-in">${A.flower(c)}</g>`).setAttribute('transform', `translate(${x},${GROUND + 26}) scale(.7)`);
      });
      const you = actor(A.person(C.look.you), 190, HIP);
      const her = actor(A.person(C.look.her), 615, HIP); her.face = -1; her.draw();
      this.renderCard();
      greet(you, C.greetings.you, 64, 86);
      greet(her, C.greetings.her, 64, -86);
      C.dogs.forEach((d, i) => greet(actor(A.dog(d), 268 + i * 104, GROUND), C.greetings.dogs[i] || 'Woof!', 72));
      nameTag(C.names.you, 190);
      nameTag(C.names.her, 615);
      C.dogs.forEach((d, i) => nameTag(d.name, 282 + i * 104));
    },
    renderCard() {
      const me = UWB.me.get();
      let buttons, foot;
      if (!me) {
        buttons = `<button id="begin" type="button">Begin</button>`;
        foot = 'Psst, tap everyone to say hi';
      } else if (!UWB.me.seenStory()) {
        buttons = `<button id="begin" type="button">Begin our story</button>`;
        foot = `Playing as ${esc(C.names[me])}` + (UWB.me.locked() ? '' : ` · <a href="#" id="switch">switch</a>`);
      } else {
        buttons = `<button id="home" type="button">Go home</button> <button id="replay" type="button" class="ghost">Replay moving in</button>`;
        foot = `Playing as ${esc(C.names[me])}` + (UWB.me.locked() ? '' : ` · <a href="#" id="switch">switch</a>`);
      }
      ui.innerHTML = `<div class="card title">
  <h1>${esc(C.title)}</h1>
  <p>${esc(C.subtitle)}</p>
  <div class="row">${buttons}</div>
  <small>${foot}</small>
</div>`;
      const on = (id, f) => { const b = document.getElementById(id); if (b) b.addEventListener('click', e => { e.preventDefault(); f(); }); };
      on('begin', () => (UWB.me.get() ? setScene(UWB.scenes.movein) : this.pickWho()));
      on('home', () => setScene(UWB.scenes.home));
      on('replay', () => setScene(UWB.scenes.movein, { replay: true }));
      on('switch', () => this.pickWho());
    },
    pickWho() {
      ui.innerHTML = `<div class="card title">
  <h2>Who's playing?</h2>
  <p>Pick yourself, so the other one sees you at home.</p>
  <div class="row"><button id="pick-you" type="button">I'm ${esc(C.names.you)}</button> <button id="pick-her" type="button">I'm ${esc(C.names.her)}</button></div>
</div>`;
      ['you', 'her'].forEach(r => document.getElementById('pick-' + r).addEventListener('click', () => {
        UWB.me.set(r);
        UWB.net.presence({ who: r, area: 'title' });
        if (UWB.me.seenStory()) this.renderCard(); else setScene(UWB.scenes.movein);
      }));
    },
    update(dt) {
      // a slow trickle of hearts rising from the sprout
      this.heartT -= dt;
      if (this.heartT <= 0) {
        this.heartT = 1.8;
        hearts(500 + (Math.random() - .5) * 30, GROUND - 60, 1);
      }
    }
  };

  // ---------- chapter 1: catch the letters ----------
  const slots = Array.from({ length: GOAL }, (_, i) => 70 + i * (660 / Math.max(1, GOAL - 1)));
  const chapter1 = {
    area: 'story',
    enter(opts) {
      this.replay = !!opts.replay;
      layer('bg').innerHTML = A.dayBackground();
      layer('deco').innerHTML = A.meadow();
      this.you = actor(A.person(C.look[ME()]), 260, HIP);
      this.dogs = C.dogs.map((d, i) => actor(A.dog(d), 190 - i * 82, GROUND));
      this.dogs.forEach((d, i) => greet(d, C.greetings.dogs[i] || 'Woof!', 72));
      this.items = [];
      this.caught = 0;
      this.spawn = 0.6;
      this.state = 'play';
      hud.hidden = false;
      pad.hidden = false;
      this.hud();
      this.say('Catch the letters. Use the arrow keys or hold the buttons.');
    },
    hud() {
      hud.textContent = `Letters ${this.caught} / ${GOAL}`;
    },
    say(text) { say(text); },
    update(dt) {
      const p = this.you;

      if (this.state === 'play') {
        const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
        p.walking = dir !== 0;
        if (dir) p.face = dir;
        p.x = Math.max(40, Math.min(W - 40, p.x + dir * 230 * dt));

        // letters fall
        this.spawn -= dt;
        if (this.spawn <= 0 && this.items.length < 3) {
          this.spawn = 1.1 + Math.random() * 0.8;
          const it = { x: 60 + Math.random() * (W - 120), y: -20, vy: 70 + Math.random() * 40, t: Math.random() * 6 };
          it.g = el(layer('items'), A.letter());
          this.items.push(it);
        }
        for (const it of this.items) {
          it.t += dt;
          it.y += it.vy * dt;
          const sx = it.x + Math.sin(it.t * 2) * 14;
          it.g.setAttribute('transform', `translate(${sx.toFixed(1)},${it.y.toFixed(1)}) rotate(${(Math.sin(it.t * 2.4) * 14).toFixed(1)})`);
          if (!it.done && Math.abs(sx - p.x) < 36 && it.y > HIP - 125 && it.y < HIP + 10) {
            it.done = 'caught';
            this.catchLetter(sx, it.y);
          } else if (!it.done && it.y > GROUND + 12) {
            it.done = 'missed';
          }
        }
        this.items = this.items.filter(it => {
          if (!it.done) return true;
          it.g.remove();
          return false;
        });
      } else {
        p.walking = false;
      }

      // dogs follow in a little line behind
      this.dogs.forEach((d, i) => {
        const lead = i === 0 ? p.x : this.dogs[i - 1].x;
        const target = lead - (i === 0 ? 62 : 82) * p.face;
        const dx = target - d.x;
        d.x += dx * Math.min(1, dt * (3.2 - i * 0.6));
        d.walking = Math.abs(dx) > 6;
        if (Math.abs(dx) > 6) d.face = Math.sign(dx);
        pawPrints(d, dt);
        d.draw();
      });

      if (this.state === 'meet') this.updateMeet(dt);

      p.draw();
    },
    catchLetter(x, y) {
      const i = this.caught;
      this.caught++;
      this.hud();
      this.say(C.memories[i] || '');
      const f = el(layer('garden'), `<g class="grow-in">${A.flower(C.flowerColors[i % C.flowerColors.length])}</g>`);
      f.setAttribute('transform', `translate(${slots[i].toFixed(1)},${GROUND + 34}) scale(.62)`);
      sparkles(x, y);
      hearts(x, y - 10, 1);
      if (this.caught >= GOAL) this.startMeet();
    },
    startMeet() {
      this.state = 'meet';
      pad.hidden = true;
      this.items.forEach(it => it.g.remove());
      this.items = [];
      this.you.face = 1;
      if (this.you.x > W - 220) this.you.x = W - 220;
      this.her = actor(A.person(C.look[OTHER()]), W + 60, HIP);
      this.her.face = -1;
      greet(this.her, C.greetings[OTHER()], 135);
      greet(this.you, C.greetings[ME()], 135);
      this.met = false;
      setTimeout(() => this.say(`${C.names[OTHER()]} is here!`), 600);
    },
    updateMeet(dt) {
      const h = this.her, target = this.you.x + 78;
      if (!this.met) {
        h.x -= 150 * dt;
        h.walking = true;
        if (h.x <= target) {
          h.x = target;
          h.walking = false;
          this.met = true;
          this.bloom();
        }
      }
      h.draw();
    },
    bloom() {
      layer('garden').querySelectorAll('.grow-in').forEach((f, i) => {
        setTimeout(() => f.classList.add('bloom'), i * 120);
      });
      hearts(this.you.x + 39, HIP - 120, 10);
      sparkles(this.you.x + 39, HIP - 150);
      setTimeout(() => {
        hud.hidden = true;
        ui.innerHTML = `<div class="card end"><h2>No more distance</h2><p>${esc(C.names.you)} & ${esc(C.names.her)}, finally together.</p></div>`;
      }, 2000);
      setTimeout(() => { if (scene === chapter1) setScene(UWB.scenes.movein, { replay: this.replay }); }, 4600);
    }
  };

  UWB.game = { setScene, scenes: { title, chapter1 } };
  UWB.scenes = Object.assign(UWB.scenes || {}, { title, chapter1 });
  UWB.core = { el, layer, actor, greet, hearts, sparkles, pawPrints, nameTag, esc, keys, say, setScene, W, GROUND, HIP, ui, hud, pad, ME, OTHER };
  setScene(title);
  if (!looping) { looping = true; requestAnimationFrame(loop); }
}
