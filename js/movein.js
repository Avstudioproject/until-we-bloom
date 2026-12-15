// The opening scene: a little moving truck pulls up, boxes, the empty first home, the first conversation,
// a knocked-over box, and the title card. Plays after the prologue (and again from the memory book).
window.UWB = window.UWB || {};

{
  const C = UWB.config, A = UWB.art, K = UWB.core;
  const { el, layer, actor, hearts, sparkles, esc, GROUND, HIP, ui } = K;
  const L = `stroke="${A.LINE}" stroke-width="2.5" stroke-linejoin="round"`;
  const $ = id => document.getElementById(id);
  const ease = p => 1 - (1 - p) * (1 - p);

  // ---------- art ----------
  function street() {
    const windows = [[-80, -190], [-30, -190], [30, -190], [80, -190], [-80, -120], [80, -120]]
      .map(([x, y]) => `<rect x="${x - 16}" y="${y}" width="32" height="40" rx="6" fill="#ffe9a8" ${L}/><path d="M${x},${y} V${y + 40} M${x - 16},${y + 20} H${x + 16}" stroke="${A.LINE}" stroke-width="2"/><rect x="${x - 19}" y="${y + 40}" width="38" height="8" rx="3" fill="#f7a8c4" ${L}/>`).join('');
    return `<defs><linearGradient id="skyEve" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c7a6e0"/><stop offset=".55" stop-color="#f6b6c4"/><stop offset="1" stop-color="#ffd9a8"/></linearGradient></defs>
<rect width="800" height="450" fill="url(#skyEve)"/>
<circle cx="150" cy="300" r="90" fill="#ffe0b5" opacity=".45"/><circle cx="150" cy="300" r="56" fill="#ffd9a0"/>
${A.cloud(260, 110, 1, .85)}${A.cloud(690, 70, .8, .7)}
<path d="M0,320 Q160,270 330,305 Q470,330 600,290 Q700,268 800,300 V450 H0Z" fill="#e3c6ec"/>
<rect y="372" width="800" height="22" fill="#f3e6ef"/>
<rect y="392" width="800" height="58" fill="#b9aec9"/>
<path d="M0,422 H800" stroke="#fff8f4" stroke-width="5" stroke-dasharray="34 30"/>
<g transform="translate(420,372)"><rect x="-4" y="-150" width="8" height="150" fill="#8f7fb0" ${L}/><circle cy="-158" r="34" fill="#ffe9a8" opacity=".35"/><rect x="-14" y="-170" width="28" height="22" rx="8" fill="#ffe9a8" ${L}/></g>
<g transform="translate(600,372)">
  <rect x="-130" y="-232" width="260" height="232" rx="8" fill="#ffd6c0" ${L}/>
  <rect x="-140" y="-242" width="280" height="16" rx="6" fill="#fff8f4" ${L}/>
  ${windows}
  <rect x="-34" y="-96" width="68" height="96" fill="#fff3d6"/>
  <path d="M-52,-100 L52,-100 L44,-80 L-44,-80Z" fill="#fff8f4" ${L}/>
  <path d="M-36,-100 L-30,-80 M-18,-100 L-15,-80 M0,-100 V-80 M18,-100 L15,-80 M36,-100 L30,-80" stroke="#f7a8c4" stroke-width="7"/>
  <g transform="translate(0,-122)"><rect x="-50" y="-12" width="100" height="22" rx="7" fill="#e8c39e" ${L}/><text y="4" text-anchor="middle" font-family="Fredoka, Nunito, sans-serif" font-weight="600" font-size="12" fill="#5b4a6e">Our first home</text></g>
  <rect x="-40" y="0" width="80" height="8" rx="3" fill="#e8d6e6" ${L}/>
  <circle cx="-110" cy="-12" r="18" fill="#a8e6cf" ${L}/><circle cx="110" cy="-12" r="18" fill="#a8e6cf" ${L}/>
  <circle cx="-116" cy="-20" r="4" fill="#ff8fa3"/><circle cx="104" cy="-16" r="4" fill="#ffd27f"/>
</g>`;
  }

  function door() {
    return `<g class="door"><rect x="-34" y="-96" width="68" height="96" rx="3" fill="#c7b3f0" ${L}/><circle cx="24" cy="-46" r="4" fill="#ffe9a8" stroke="${A.LINE}" stroke-width="1.5"/><path d="M0,-70 l-6,-6 a4,4 0 0 1 6,-5 a4,4 0 0 1 6,5z" fill="#ff8fa3"/></g>`;
  }

  function truck() {
    const wheel = x => `<g transform="translate(${x},-14)"><g class="wheel"><circle r="16" fill="#3a2e4a"/><circle r="7" fill="#e3d6f7"/><path d="M0,-7 V7 M-7,0 H7" stroke="#3a2e4a" stroke-width="2"/></g></g>`;
    return `<g class="truck">
  <rect x="-96" y="-104" width="122" height="78" rx="10" fill="#c7b3f0" ${L}/>
  <path d="M-36,-60 l-12,-12 a8,8 0 0 1 12,-10 a8,8 0 0 1 12,10z" fill="#ff8fa3" ${L}/>
  <text x="-36" y="-40" text-anchor="middle" font-family="Fredoka, Nunito, sans-serif" font-weight="600" font-size="11" fill="#5b4a6e">Love Movers</text>
  <path d="M26,-84 H62 Q76,-84 84,-62 L90,-44 V-26 H26Z" fill="#f7a8c4" ${L}/>
  <path d="M34,-78 H60 Q70,-78 76,-62 L78,-56 H34Z" fill="#bfe3f5" ${L}/>
  <rect x="-100" y="-30" width="194" height="14" rx="6" fill="#fff8f4" ${L}/>
  <circle cx="86" cy="-38" r="4" fill="#ffe9a8" ${L}/>
  ${wheel(-60)}${wheel(52)}
</g>`;
  }

  function box(n) {
    return `<rect x="-17" y="-26" width="34" height="26" rx="2" fill="#e8c39e" ${L}/><path d="M0,-26 V-10" stroke="#fff3e0" stroke-width="5"/><path d="M-17,-18 H17" stroke="#d9b08a" stroke-width="1.5"/>${n ? `<path d="M-8,-6 l-3,-3 a1.8,1.8 0 0 1 3,-2 a1.8,1.8 0 0 1 3,2z" fill="#ff8fa3"/>` : ''}`;
  }

  // ---------- the scene ----------
  const movein = {
    area: 'story',

    enter(opts) {
      this.replay = !!opts.replay;
      this.t = 0;
      this.phase = 'street';
      this.line = -1;
      this.lineT = 0;
      this.timers = [];
      this.carry = [];
      this.extras = [];

      layer('bg').innerHTML = street();
      this.door = el(layer('garden'), door());
      this.door.setAttribute('transform', `translate(600,${GROUND - 20})`);
      this.truck = { x: -260, g: el(layer('items'), truck()) };
      this.you = actor(A.person(C.look.you), 150, HIP);
      this.her = actor(A.person(C.look.her), 170, HIP);
      this.dogs = C.dogs.map(d => actor(A.dog(d), 140, GROUND));
      [this.you, this.her, ...this.dogs].forEach(a => { a.g.style.display = 'none'; });

      this.skipBtn = document.createElement('button');
      this.skipBtn.type = 'button';
      this.skipBtn.className = 'skip ghost';
      this.skipBtn.textContent = 'Skip';
      this.skipBtn.addEventListener('click', e => { e.stopPropagation(); this.finish(); });
      $('stage').append(this.skipBtn);

      this.onTap = e => { if (this.phase === 'talk' && !e.target.closest('button')) this.next(); };
      $('stage').addEventListener('click', this.onTap);
    },

    exit() {
      this.timers.forEach(clearTimeout);
      $('stage').removeEventListener('click', this.onTap);
      if (this.skipBtn) this.skipBtn.remove();
      document.querySelectorAll('.glow,.fade').forEach(n => n.remove());
    },

    later(ms, f) { this.timers.push(setTimeout(f, ms)); },
    act() { if (this.phase === 'talk') this.next(); },

    show(a, x) { a.x = x; a.g.style.display = ''; a.draw(); },
    holdBox(a, n) {
      const g = el(layer('items'), box(n));
      this.carry.push({ a, g });
    },

    // ---------- street: truck arrives, everyone heads to the door ----------
    update(dt) {
      this.t += dt;
      if (this.phase === 'street') this.updateStreet(dt);
      if (this.phase === 'inside' || this.phase === 'talk' || this.phase === 'oops' || this.phase === 'zoom') this.updateInside(dt);
      this.carry.forEach(({ a, g }) => g.setAttribute('transform', `translate(${(a.x + 26 * a.face).toFixed(1)},${(HIP + 8).toFixed(1)})`));
    },

    updateStreet(dt) {
      const t = this.t, tr = this.truck;
      const p = Math.min(1, t / 2.6);
      tr.x = -260 + (330 - -260) * ease(p);
      tr.g.setAttribute('transform', `translate(${tr.x.toFixed(1)},${GROUND})`);
      tr.g.classList.toggle('driving', p < 1);
      if (p >= 1 && !this.parked) {
        this.parked = true;
        tr.g.classList.add('parked');
        this.later(400, () => { this.dogs.forEach((d, i) => { this.show(d, 230 - i * 30); d.target = 560 + i * 60; }); });
        this.later(700, () => { this.show(this.her, 240); this.her.target = 556; this.holdBox(this.her, true); });
        this.later(1100, () => { this.show(this.you, 230); this.you.target = 478; this.holdBox(this.you, false); });
      }
      const walk = (a, speed) => {
        if (a.target == null || a.g.style.display === 'none') return;
        const dx = a.target - a.x;
        a.x += Math.sign(dx) * Math.min(Math.abs(dx), speed * dt);
        a.walking = Math.abs(dx) > 1;
        if (Math.abs(dx) > 1) a.face = Math.sign(dx);
        a.draw();
      };
      this.dogs.forEach(d => walk(d, 300));
      walk(this.her, 120);
      walk(this.you, 120);
      if (this.her.target && Math.abs(this.her.x - this.her.target) < 1 && !this.opened) {
        this.opened = true;
        this.door.classList.add('open');
        this.later(500, () => sparkles(600, GROUND - 70));
        this.later(1700, () => this.fadeTo(() => this.inside()));
      }
    },

    fadeTo(then) {
      const f = document.createElement('div');
      f.className = 'fade';
      $('stage').append(f);
      this.later(650, () => { then(); f.classList.add('out'); this.later(700, () => f.remove()); });
    },

    // ---------- inside: the almost-empty first home ----------
    inside() {
      ['bg', 'deco', 'garden', 'items', 'actors', 'fx'].forEach(id => { layer(id).innerHTML = ''; });
      this.carry = [];
      layer('bg').innerHTML = A.homeBackground(`${C.names.you} & ${C.names.her}`);
      const g = el(layer('garden'), `<g transform="translate(345,${GROUND})">${A.item('mattress')}</g><g transform="translate(675,${GROUND})">${A.item('pot')}</g><g transform="translate(525,${GROUND})">${A.table([])}</g>`);
      void g;
      this.boxes = [[190, true], [214, false], [560, true]].map(([x, n]) => {
        const b = el(layer('garden'), `<g class="boxi">${box(n)}</g>`);
        b.setAttribute('transform', `translate(${x},${GROUND})`);
        return b;
      });
      const top = el(layer('garden'), `<g class="boxi">${box(false)}</g>`);
      top.setAttribute('transform', `translate(202,${GROUND - 26})`);
      this.you = actor(A.person(C.look.you), 300, HIP);
      this.her = actor(A.person(C.look.her), 410, HIP);
      this.you.face = 1; this.her.face = -1;
      this.you.draw(); this.her.draw();
      this.dogs = C.dogs.map((d, i) => actor(A.dog(d), 120 + i * 60, GROUND));
      this.zoom = 1.18;
      this.phase = 'inside';
      this.later(900, () => { this.phase = 'talk'; this.next(); });
    },

    updateInside(dt) {
      // dogs explore
      this.dogs.forEach((d, i) => {
        if (d.lock) return d.draw();
        d.wander = (d.wander || 0) - dt;
        if (d.wander <= 0) { d.wander = 1.4 + Math.random() * 1.6; d.target = 90 + Math.random() * 560; }
        const dx = d.target - d.x;
        d.x += Math.sign(dx) * Math.min(Math.abs(dx), (i ? 150 : 180) * dt);
        d.walking = Math.abs(dx) > 2;
        if (d.walking) d.face = Math.sign(dx);
        d.draw();
      });
      if (this.phase === 'talk') {
        this.lineT += dt;
        if (this.lineT > 4.2) this.next();
      }
      if (this.phase === 'zoom') this.zoom += (1 - this.zoom) * Math.min(1, dt * 0.9);
      const s = this.zoom, cx = 380, cy = 280;
      $('cam').setAttribute('transform', `translate(${(cx - cx * s).toFixed(1)},${(cy - cy * s).toFixed(1)}) scale(${s.toFixed(3)})`);
    },

    next() {
      const lines = C.moveIn;
      this.line++;
      this.lineT = 0;
      if (this.line >= lines.length) return this.oops();
      const l = lines[this.line];
      const who = l.who === 'her' ? this.her : this.you;
      ui.innerHTML = `<div class="dialog" role="status"><b>${esc(C.names[l.who])}</b><p>${esc(l.text)}</p><small>Tap to continue</small></div>`;
      who.g.classList.add('lv-hop');
      this.later(500, () => who.g.classList.remove('lv-hop'));
      if (this.line === lines.length - 1) { hearts(355, HIP - 120, 4); this.later(200, () => this.her.g.classList.add('lv-squeeze')); }
    },

    // Lucky knocks over a box, everyone laughs.
    oops() {
      this.phase = 'oops';
      ui.innerHTML = '';
      this.her.g.classList.remove('lv-squeeze');
      const lucky = this.dogs[1] || this.dogs[0];
      lucky.lock = true;
      lucky.walking = true;
      const target = 590, startX = lucky.x;
      const steps = 30;
      for (let i = 1; i <= steps; i++) this.later(i * 30, () => { lucky.x = startX + (target - startX) * i / steps; lucky.face = Math.sign(target - startX) || 1; });
      this.later(steps * 30 + 50, () => {
        lucky.walking = false;
        this.boxes[2].classList.add('tip');
        sparkles(560, GROUND - 20);
      });
      this.later(steps * 30 + 600, () => {
        [this.you, this.her].forEach(a => {
          a.g.classList.add('lv-hop');
          const b = el(layer('fx'), `<g class="pop">${A.bubble('Hahaha')}</g>`);
          b.setAttribute('transform', `translate(${a.x},${HIP - 135})`);
          this.later(1600, () => b.remove());
        });
        hearts(355, HIP - 120, 5);
      });
      this.later(steps * 30 + 2300, () => {
        lucky.lock = false;
        [this.you, this.her].forEach(a => a.g.classList.remove('lv-hop'));
        this.phase = 'zoom';
        const glow = document.createElement('div');
        glow.className = 'glow';
        $('stage').append(glow);
      });
      this.later(steps * 30 + 5200, () => this.titleCard());
    },

    finish() {
      this.timers.forEach(clearTimeout);
      this.timers = [];
      if (this.phase === 'street') this.inside();
      this.timers.forEach(clearTimeout);
      this.timers = [];
      this.zoom = 1;
      this.phase = 'zoom';
      this.titleCard();
    },

    titleCard() {
      if (this.skipBtn) { this.skipBtn.remove(); this.skipBtn = null; }
      this.phase = 'zoom';
      ui.innerHTML = `<div class="card title">
  <h1>${esc(C.title)}</h1>
  <p>${esc(C.subtitle)}</p>
  <div class="row"><button id="movein" type="button">${this.replay ? 'Back home' : 'Move In Together ♡'}</button></div>
</div>`;
      $('movein').addEventListener('click', () => { UWB.me.markSeen(); K.setScene(UWB.scenes.home); });
    }
  };

  UWB.scenes = Object.assign(UWB.scenes || {}, { movein });
}
