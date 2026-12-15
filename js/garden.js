// Our Love Garden. Each of you gets one seed a day. What you do with it decides the flower,
// and every flower keeps the words that grew it, so you can tap it years from now and read them again.
window.UWB = window.UWB || {};

UWB.garden = (() => {
  const C = UWB.config, A = UWB.art, K = UWB.core, S = UWB.store, G = C.garden;
  const { el, layer, sparkles, hearts, say, esc, GROUND } = K;
  const LINE = A.LINE, L = `stroke="${LINE}" stroke-width="2.4" stroke-linejoin="round"`;
  const FL = Object.fromEntries(G.flowers.map(f => [f.id, f]));
  const SIGN_X = A.HOME.SIGN_X, COLS = 13;
  const SLOTS = [];
  for (let row = 0; row < 2; row++) for (let i = 0; i < COLS; i++) SLOTS.push({ x: A.HOME.GARDEN_X + i * 34 + (row ? 17 : 0), y: GROUND + (row ? 28 : 8), s: row ? 0.66 : 0.58 });
  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage may be off */ } }
  };
  const $ = id => document.getElementById(id);

  // ---------- dates ----------
  const pad = n => String(n).padStart(2, '0');
  const localDay = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const dayNum = () => Math.floor(Date.now() / 86400000);
  const question = () => G.questions[dayNum() % G.questions.length];
  const challenge = () => G.challenges[dayNum() % G.challenges.length];
  const ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  function occasionOn(d) {
    const D = C.dates, m = d.getMonth() + 1, day = d.getDate();
    if (m === D.anniversary.month && day === D.anniversary.day) {
      const n = d.getFullYear() - (D.anniversary.year || d.getFullYear());
      return n > 0 ? `Happy ${ordinal(n)} anniversary!` : 'Happy anniversary!';
    }
    for (const r of ['you', 'her']) {
      const b = D.birthdays[r];
      if (b.month === m && b.day === day) return `Happy birthday, ${C.names[r]}!`;
    }
    if (day === D.anniversary.day) return 'Happy monthsary!';
    return null;
  }
  function nextOccasion() {
    for (let i = 1; i <= 40; i++) {
      const d = new Date(); d.setDate(d.getDate() + i);
      const o = occasionOn(d);
      if (o) return `${o.replace(/!$/, '')} on ${d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
    }
    return '';
  }
  const fmtDate = t => { try { return new Date(t).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }); } catch (e) { return ''; } };

  // ---------- flower art (origin on the ground) ----------
  const stem = (h, c = '#6fbf9f') => `<path d="M0,0 Q-3,${-h / 2} 0,${-h}" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`;
  const leaf = (y, dir) => `<path d="M0,${y} Q${dir * 16},${y - 8} ${dir * 18},${y + 2} Q${dir * 8},${y + 6} 0,${y}Z" fill="#8fd9bd" ${L}/>`;
  const ART = {
    daisy: () => `${stem(46)}${leaf(-18, -1)}<g transform="translate(0,-48)">${Array.from({ length: 12 }, (_, i) => `<ellipse cx="0" cy="-9" rx="3.4" ry="8" transform="rotate(${i * 30})" fill="#fff" stroke="${LINE}" stroke-width="1.5"/>`).join('')}<circle r="5.5" fill="#ffd27f" ${L}/></g>`,
    tulip: () => `${stem(42)}${leaf(-14, 1)}${leaf(-24, -1)}<path d="M-11,-42 Q-13,-62 -5,-64 L0,-55 L5,-64 Q13,-62 11,-42 Q0,-35 -11,-42Z" fill="#ff8fa3" ${L}/><path d="M-4,-44 Q0,-56 4,-44" fill="none" stroke="#ffc6d3" stroke-width="2"/>`,
    rose: () => `${stem(44, '#5fae8c')}${leaf(-16, -1)}${leaf(-26, 1)}<path d="M-2,-12 l-3,-3 M1,-30 l3,-3" stroke="#5fae8c" stroke-width="2"/><circle cy="-52" r="12" fill="#f26b8a" ${L}/><path d="M-5,-52 Q-4,-58 2,-58 Q7,-56 5,-50 Q2,-46 -2,-49 Q-3,-53 1,-53" fill="none" stroke="#c94a6a" stroke-width="2"/>`,
    forget: () => {
      const f = (x, y) => `<g transform="translate(${x},${y})">${[0, 72, 144, 216, 288].map(a => `<circle cx="0" cy="-3.6" r="3" transform="rotate(${a})" fill="#8ec5f5" stroke="${LINE}" stroke-width="1.2"/>`).join('')}<circle r="1.8" fill="#ffe08a"/></g>`;
      return `<path d="M0,0 Q-6,-20 -10,-34 M0,0 Q2,-24 2,-44 M0,0 Q8,-18 12,-30" fill="none" stroke="#6fbf9f" stroke-width="3" stroke-linecap="round"/>${f(-10, -36)}${f(2, -46)}${f(12, -32)}${f(-4, -26)}`;
    },
    sunflower: () => `${stem(62)}${leaf(-22, -1)}${leaf(-34, 1)}<g transform="translate(0,-64)">${Array.from({ length: 12 }, (_, i) => `<ellipse cx="0" cy="-11" rx="4.5" ry="9" transform="rotate(${i * 30})" fill="#ffd27f" stroke="${LINE}" stroke-width="1.5"/>`).join('')}<circle r="8" fill="#a86a3d" ${L}/><circle cx="-2" cy="-2" r="1.4" fill="#7a4a2a"/><circle cx="3" cy="1" r="1.4" fill="#7a4a2a"/></g>`,
    blossom: () => {
      const b = (x, y) => `<g transform="translate(${x},${y})">${[0, 72, 144, 216, 288].map(a => `<path d="M0,0 Q-4,-6 0,-8 Q4,-6 0,0" transform="rotate(${a})" fill="#ffc6da" stroke="${LINE}" stroke-width="1.2"/>`).join('')}<circle r="1.8" fill="#ff8fa3"/></g>`;
      return `<path d="M0,0 Q-2,-24 -10,-40 M-4,-22 Q8,-34 14,-44 M-8,-34 Q-16,-42 -20,-52" fill="none" stroke="#a9766a" stroke-width="3.4" stroke-linecap="round"/>${b(-10, -42)}${b(14, -45)}${b(-20, -53)}${b(4, -30)}${b(-2, -52)}`;
    },
    lavender: () => `${stem(48, '#7fb89a')}<path d="M0,-10 Q-10,-14 -12,-6 M0,-16 Q10,-20 12,-12" fill="none" stroke="#7fb89a" stroke-width="2.5"/>${Array.from({ length: 7 }, (_, i) => `<ellipse cx="${i % 2 ? 3 : -3}" cy="${-28 - i * 4.6}" rx="3.6" ry="4.6" fill="#b79ae6" stroke="${LINE}" stroke-width="1.2"/>`).join('')}`
  };
  // rare varieties from Hana's Blooms
  const petals = (n, rx, ry, c, oy = 0) => Array.from({ length: n }, (_, i) => `<ellipse cx="0" cy="${-ry + oy}" rx="${rx}" ry="${ry}" transform="rotate(${i * 360 / n})" fill="${c}" stroke="${LINE}" stroke-width="1.6"/>`).join('');
  Object.assign(ART, {
    peony: () => `${stem(44)}${leaf(-16, -1)}${leaf(-26, 1)}<g transform="translate(0,-52)">${petals(8, 8, 9, '#ffb3c6')}${petals(6, 5, 6, '#ff8fa3')}<circle r="5" fill="#ffd6e3" stroke="${LINE}" stroke-width="1.4"/></g>`,
    bluebell: () => `<path d="M0,0 Q-2,-30 6,-52 Q14,-58 16,-50" fill="none" stroke="#6fbf9f" stroke-width="4" stroke-linecap="round"/>${leaf(-14, -1)}${[[4, -44], [12, -36], [-6, -30], [10, -24]].map(([x, y]) => `<path d="M${x - 6},${y} Q${x - 7},${y - 12} ${x},${y - 12} Q${x + 7},${y - 12} ${x + 6},${y} L${x + 3},${y - 2} L${x},${y + 1} L${x - 3},${y - 2}Z" fill="#8ec5f5" ${L}/>`).join('')}`,
    moonflower: () => `${stem(46, '#7fb89a')}${leaf(-18, 1)}<g transform="translate(0,-54)" class="moonglow"><circle r="17" fill="#fff8d6" opacity=".45"/>${petals(5, 8, 11, '#ffffff')}<circle r="4.5" fill="#fff1a8" stroke="${LINE}" stroke-width="1.4"/></g>`,
    rainbow: () => `${stem(46, '#5fae8c')}${leaf(-16, -1)}${leaf(-26, 1)}<g transform="translate(0,-54)">${['#ff8fa3', '#ffd27f', '#a8e6cf', '#8ec5f5', '#c7b3f0'].map((c, i) => `<ellipse cx="0" cy="-8" rx="6" ry="9" transform="rotate(${i * 72})" fill="${c}" stroke="${LINE}" stroke-width="1.6"/>`).join('')}<circle r="6" fill="#ff8fa3" stroke="${LINE}" stroke-width="1.6"/><path d="M-3,-1 Q0,-5 3,-1" fill="none" stroke="#fff" stroke-width="1.6"/></g>`
  });
  const E = () => UWB.econ;
  const hasItem = k => !!(E() && E().have({ [k]: 1 }));
  const art = t => (ART[t] ? ART[t]() : '');
  const icon = t => `<svg viewBox="-30 -74 60 80" aria-hidden="true">${art(t)}</svg>`;
  function sign() {
    return `<g transform="translate(${SIGN_X},${GROUND})" data-tap="garden"><rect x="-4" y="-62" width="8" height="62" fill="#c79bb0" ${L}/>
<rect x="-44" y="-86" width="88" height="34" rx="9" fill="#e8c39e" ${L}/>
<text y="-73" text-anchor="middle" font-family="Fredoka, Nunito, sans-serif" font-weight="600" font-size="11" fill="#5b4a6e">Our Love</text>
<text y="-59" text-anchor="middle" font-family="Fredoka, Nunito, sans-serif" font-weight="600" font-size="11" fill="#5b4a6e">Garden</text>
<path d="M34,-86 l-5,-5 a3.4,3.4 0 0 1 5,-4 a3.4,3.4 0 0 1 5,4z" fill="#ff8fa3"/></g>`;
  }

  // ---------- state ----------
  let home = null, g = null, unsubs = [], blooms = [], seeds = {}, chal = null, els = [], enteredAt = 0, seenIds = null;
  const api = {};
  const other = () => home.other, me = () => home.me;
  const fill = t => String(t || '').replace('{b}', C.names[other()]).replace('{a}', C.names[me()]);
  const hasSeed = r => !seeds[r] || seeds[r].day !== localDay();
  const doneToday = (t, r) => blooms.some(b => b.type === t && b.by === r && b.day === localDay());
  const safeId = id => /^[\w.:-]{1,80}$/.test(id) ? id : null;

  function clean(rows) {
    return rows.filter(b => FL[b.type] && (b.by === 'you' || b.by === 'her') && typeof b.at === 'number' && safeId(b.id))
      .map(b => ({ id: b.id, type: b.type, by: b.by, at: b.at, day: typeof b.day === 'string' ? b.day : '', text: typeof b.text === 'string' ? b.text.slice(0, 500) : '',
        prompt: typeof b.prompt === 'string' ? b.prompt.slice(0, 200) : '', qid: Number.isInteger(b.qid) ? b.qid : null,
        notes: b.notes && typeof b.notes === 'object' ? { you: String(b.notes.you || '').slice(0, 500), her: String(b.notes.her || '').slice(0, 500) } : null }))
      .sort((a, b) => a.at - b.at);
  }

  // ---------- drawing in the yard ----------
  function slotOf(idx) { return SLOTS[idx % SLOTS.length]; }
  function render() {
    if (!g) return;
    const start = Math.max(0, blooms.length - SLOTS.length);
    const vis = blooms.slice(start).map((b, k) => ({ b, idx: start + k, slot: slotOf(start + k) }))
      .sort((p, q) => p.slot.y - q.slot.y);
    g.innerHTML = sign() + vis.map(({ b, idx, slot }) =>
      `<g transform="translate(${slot.x},${slot.y}) scale(${slot.s})" data-bloom="${esc(b.id)}" class="tappable"><g class="bloomf" style="animation-delay:${(-(idx % 7) * 0.43).toFixed(2)}s">${art(b.type)}</g></g>`).join('');
    els = [...g.querySelectorAll('[data-bloom]')].map(n => {
      const b = blooms.find(x => x.id === n.dataset.bloom);
      const slot = slotOf(blooms.indexOf(b));
      return { n, x: slot.x, b, inner: n.firstChild, t: 0 };
    });
  }
  function newBloomArrived(list) {
    if (!seenIds) { seenIds = new Set(list.map(b => b.id)); return; }
    list.forEach(b => {
      if (seenIds.has(b.id)) return;
      seenIds.add(b.id);
      if (g) { const slot = slotOf(list.indexOf(b)); sparkles(slot.x, slot.y - 30); } else if (home.bloomArrived) home.bloomArrived(b);
      if (b.by === other() && b.at > enteredAt - 5000) say(`${C.names[other()]} grew a ${FL[b.type].name.toLowerCase()} in your Love Garden`);
    });
  }

  // ---------- panels ----------
  function panel(title) { return UWB.panel.open(title); }

  function open() {
    const body = panel('Our Love Garden');
    main(body);
  }

  function main(body) {
    body.innerHTML = '';
    const top = document.createElement('div');
    top.className = 'garden-top';
    const count = document.createElement('p');
    count.className = 'garden-count';
    count.textContent = blooms.length === 1 ? '1 flower grown together' : `${blooms.length} flowers grown together`;
    const seed = document.createElement('p');
    seed.className = 'garden-seed';
    seed.textContent = (hasSeed(me()) ? "You have today's seed to plant. " : "You've planted today's seed. A new one arrives tomorrow. ") +
      (hasSeed(other()) ? `${C.names[other()]} hasn't planted theirs yet.` : `${C.names[other()]} planted theirs today.`);
    top.append(count, seed);
    const grid = document.createElement('div');
    grid.className = 'activities';
    G.flowers.forEach(f => {
      const st = status(f);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'activity';
      b.disabled = !st.ok;
      b.innerHTML = icon(f.id);
      const t = document.createElement('span');
      const n = document.createElement('strong');
      n.textContent = f.name;
      const a = document.createElement('span');
      a.textContent = f.activity;
      const s = document.createElement('small');
      s.textContent = st.note;
      t.append(n, a, s);
      b.append(t);
      b.addEventListener('click', () => grow(body, f));
      grid.append(b);
    });
    const j = document.createElement('button');
    j.type = 'button';
    j.className = 'ghost journal-btn';
    j.textContent = 'Open the garden journal';
    j.addEventListener('click', () => journal(body));
    body.append(top, grid, j);
  }

  function status(f) {
    if (f.rare) return hasItem(f.rare) ? { ok: true, note: `Uses 1 seed packet (you have ${E().totals().items[f.rare]})` } : { ok: false, note: "Seeds at Hana's Blooms" };
    if (f.seed) return hasSeed(me()) ? { ok: true, note: "Uses today's seed" } : hasItem('seed_extra') ? { ok: true, note: 'Uses a spare seed packet' } : { ok: false, note: 'Seed used today' };
    if (f.id === 'blossom') {
      const o = occasionOn(new Date());
      if (!o) return { ok: false, note: `Next: ${nextOccasion() || 'a special day'}` };
      return doneToday('blossom', me()) ? { ok: false, note: 'Celebrated today' } : { ok: true, note: `Today: ${o}` };
    }
    // lavender
    const mine = chal && chal[me()], theirs = chal && chal[other()];
    if (chal && chal.bloomed) return { ok: false, note: 'Bloomed today' };
    if (mine) return { ok: false, note: `Waiting for ${C.names[other()]}` };
    return { ok: true, note: theirs ? `${C.names[other()]} did their part` : "Today's challenge, free" };
  }

  function grow(body, f) {
    body.innerHTML = '';
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'ghost back';
    back.textContent = 'Back';
    back.addEventListener('click', () => main(body));
    const head = document.createElement('div');
    head.className = 'grow-head';
    head.innerHTML = icon(f.id);
    const ht = document.createElement('div');
    const h = document.createElement('h4');
    h.textContent = f.name;
    const sub = document.createElement('p');
    sub.textContent = f.activity;
    ht.append(h, sub);
    head.append(ht);
    let prompt = '';
    if (f.id === 'tulip') prompt = question();
    if (f.id === 'blossom') prompt = occasionOn(new Date()) || '';
    if (f.id === 'lavender') prompt = challenge();
    const form = document.createElement('form');
    form.className = 'grow-form';
    if (prompt) {
      const q = document.createElement('blockquote');
      q.textContent = prompt;
      form.append(q);
    }
    if (f.id === 'lavender') {
      const st = document.createElement('p');
      st.className = 'chal-status';
      const theirs = chal && chal[other()];
      st.textContent = theirs ? `${C.names[other()]} already did their part. When you finish, the lavender blooms.` : `When you both finish, a lavender blooms. ${C.names[other()]} hasn't done theirs yet.`;
      form.append(st);
    }
    const ta = document.createElement('textarea');
    ta.id = 'grow-text';
    ta.rows = 4;
    ta.maxLength = 500;
    ta.placeholder = fill(f.ask);
    const go = document.createElement('button');
    go.type = 'submit';
    go.textContent = f.id === 'lavender' ? 'I did my part' : `Plant the ${f.name.toLowerCase()}`;
    form.append(ta, go);
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const text = ta.value.trim().slice(0, 500);
      if (!text) { ta.focus(); return; }
      go.disabled = true;
      const ok = f.id === 'lavender' ? await doChallenge(text, prompt) : await plant(f, text, prompt);
      go.disabled = false;
      if (ok) UWB.panel.close();
    });
    body.append(back, head, form);
    setTimeout(() => ta.focus(), 50);
  }

  async function plant(f, text, prompt) {
    const spare = f.seed && !hasSeed(me());
    if (spare && !hasItem('seed_extra')) { say("You've already planted today's seed."); return false; }
    if (f.rare && !hasItem(f.rare)) { say("You need seeds from Hana's Blooms for that one."); return false; }
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const data = { type: f.id, by: me(), text, at: Date.now(), day: localDay() };
    if (prompt) data.prompt = prompt;
    if (f.id === 'tulip') data.qid = dayNum() % G.questions.length;
    const ok = await S.set('blooms/' + id, data);
    if (!ok) { home.noWrite(); return false; }
    if (spare) await E().use({ seed_extra: 1 }, 'Planted with a spare seed packet', 'seed');
    else if (f.seed) await S.set('seeds/' + me(), { day: localDay() });
    if (f.rare) await E().use({ [f.rare]: 1 }, `Planted ${f.name.toLowerCase()} seeds`, 'seed');
    if (UWB.econ) UWB.econ.earn('plant', { coins: 20, xp: 15, note: `Planted a ${f.name.toLowerCase()}` });
    say(`A ${f.name.toLowerCase()} bloomed in your Love Garden.`);
    if (home.heartsAtMe) home.heartsAtMe(3); else hearts(home.you.x, K.HIP - 130, 3);
    return true;
  }

  async function doChallenge(text, prompt) {
    const path = 'challenges/c' + dayNum();
    const next = Object.assign({}, chal || {});
    next[me()] = { text, at: Date.now() };
    next.challenge = prompt;
    const theirs = chal && chal[other()];
    if (theirs && !next.bloomed) {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const notes = { [me()]: text, [other()]: String(theirs.text || '').slice(0, 500) };
      const ok = await S.set('blooms/' + id, { type: 'lavender', by: me(), text: '', notes, prompt, at: Date.now(), day: localDay() });
      if (!ok) { home.noWrite(); return false; }
      next.bloomed = true;
      say('You both did it! A lavender bloomed.');
    } else {
      say(`Done! The lavender blooms when ${C.names[other()]} finishes too.`);
    }
    const ok = await S.set(path, next);
    if (!ok) { home.noWrite(); return false; }
    return true;
  }

  function read(id) {
    const b = blooms.find(x => x.id === id);
    if (!b) return;
    const f = FL[b.type];
    const body = panel(f.name);
    const head = document.createElement('div');
    head.className = 'grow-head';
    head.innerHTML = icon(b.type);
    const ht = document.createElement('div');
    const meta = document.createElement('p');
    meta.className = 'meta';
    meta.textContent = `${b.type === 'lavender' ? 'Grown together' : 'Grown by ' + C.names[b.by]} · ${fmtDate(b.at)}`;
    const act = document.createElement('p');
    act.textContent = f.activity;
    ht.append(meta, act);
    head.append(ht);
    body.append(head);
    if (b.prompt) {
      const q = document.createElement('blockquote');
      q.textContent = b.prompt;
      body.append(q);
    }
    const words = (who, text) => {
      const card = document.createElement('article');
      card.className = 'letter-card' + (who === me() ? ' mine' : '');
      const m = document.createElement('div');
      m.className = 'meta';
      m.textContent = who === me() ? 'You' : C.names[who];
      const p = document.createElement('p');
      p.textContent = text;
      card.append(m, p);
      body.append(card);
    };
    if (b.notes) { words('you', b.notes.you); words('her', b.notes.her); }
    else if (b.text) words(b.by, b.text);
    if (b.type === 'tulip' && b.qid != null) {
      const ans = blooms.find(x => x.type === 'tulip' && x.qid === b.qid && x.by !== b.by);
      if (ans) words(ans.by, ans.text);
      else {
        const p = document.createElement('p');
        p.className = 'empty';
        p.textContent = `${C.names[b.by === 'you' ? 'her' : 'you']} hasn't answered this question yet.`;
        body.append(p);
      }
    }
  }

  function journal(body, shown = 40) {
    body.innerHTML = '';
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'ghost back';
    back.textContent = 'Back';
    back.addEventListener('click', () => main(body));
    body.append(back);
    if (!blooms.length) {
      const p = document.createElement('p');
      p.className = 'empty';
      p.textContent = 'No flowers yet. Your first one is waiting for a seed.';
      body.append(p);
      return;
    }
    const list = document.createElement('div');
    list.className = 'journal';
    blooms.slice().reverse().slice(0, shown).forEach(b => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'journal-row';
      row.innerHTML = icon(b.type);
      const t = document.createElement('span');
      const n = document.createElement('strong');
      n.textContent = `${FL[b.type].name} · ${b.type === 'lavender' ? 'together' : C.names[b.by]}`;
      const d = document.createElement('small');
      d.textContent = fmtDate(b.at);
      const x = document.createElement('span');
      x.className = 'snip';
      x.textContent = (b.notes ? b.notes[me()] || b.notes[other()] : b.text).slice(0, 80);
      t.append(n, d, x);
      row.append(t);
      row.addEventListener('click', () => read(b.id));
      list.append(row);
    });
    body.append(list);
    if (blooms.length > shown) {
      const more = document.createElement('button');
      more.type = 'button';
      more.className = 'ghost';
      more.textContent = 'Show older flowers';
      more.addEventListener('click', () => journal(body, shown + 40));
      body.append(more);
    }
  }

  // ---------- lifecycle ----------
  api.enter = h => {
    home = h;
    enteredAt = Date.now();
    seenIds = null;
    g = h.iso ? null : el(layer('garden'), '');
    render();
    S.ready.then(() => {
      if (home !== h) return;
      unsubs.push(S.watch('blooms', rows => { const list = clean(rows); newBloomArrived(list); blooms = list; render(); if (home && home.onBlooms) home.onBlooms(blooms); }));
      unsubs.push(S.watch('seeds', rows => {
        seeds = {};
        rows.forEach(r => { if ((r.id === 'you' || r.id === 'her') && typeof r.day === 'string') seeds[r.id] = { day: r.day }; });
        const key = 'uwb.seedNote.' + h.me;
        if (hasSeed(h.me) && ls.get(key) !== localDay()) {
          ls.set(key, localDay());
          setTimeout(() => { if (home === h) say("Today's seed has arrived. Plant it in the Love Garden."); }, 4500);
        }
      }));
      unsubs.push(S.watchDoc('challenges/c' + dayNum(), d => { chal = d && typeof d === 'object' ? d : null; }));
    });
  };
  api.exit = () => { unsubs.forEach(u => u()); unsubs = []; home = null; g = null; els = []; };

  // Flowers sway as someone walks past.
  api.update = (dt, xs) => {
    const t = performance.now();
    els.forEach(e => {
      if (t - e.t < 900) return;
      if (xs.some(x => Math.abs(x - e.x) < 16)) {
        e.t = t;
        e.inner.classList.remove('brush');
        void e.inner.getBoundingClientRect();
        e.inner.classList.add('brush');
      }
    });
  };

  api.targets = px => {
    const t = [{ x: SIGN_X, r: 30, label: 'Open our Love Garden', run: open }];
    let best = null, bd = 15;
    els.forEach(e => { const d = Math.abs(e.x - px); if (d <= bd) { bd = d; best = e; } });
    if (best) t.push({ x: best.x, r: 15, label: `Read this ${FL[best.b.type].name.toLowerCase()}`, run: () => read(best.b.id) });
    return t;
  };
  api.open = open;
  api.art = art;
  api.list = () => blooms;
  api.read = read;
  return api;
})();
