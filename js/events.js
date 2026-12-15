// Phase 7: events in Bloom Valley, set by the real calendar.
// Winter Festival (December to 6 January) and the Weekend Farmers Market in Bloom Valley Square,
// Starlight Carnival evenings, and your own special days (anniversary and both birthdays) with fireworks.
UWB.events = (() => {
  const I = UWB.iso, E = UWB.econ, T = UWB.town;
  const { P, pt, poly, box } = I;
  const OUT = I.OUT;
  const C = () => UWB.config;
  const f1 = n => n.toFixed(1);
  const at = (x, y, z, inner) => { const p = P(x, y, z); return `<g transform="translate(${f1(p[0])},${f1(p[1])})">${inner}</g>`; };
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (text, cls, f) => { const b = mk('button', cls || '', text); b.type = 'button'; b.addEventListener('click', f); return b; };
  const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  const winter = d => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);
  const market = d => (d.getDay() === 6 || d.getDay() === 0) && d.getHours() >= 8 && d.getHours() < 14;
  function special(d) {
    const c = Object.assign({ names: C().names }, C().dates), m = d.getMonth() + 1, dd = d.getDate();
    if (c.anniversary && c.anniversary.month === m && c.anniversary.day === dd) return { id: 'anniversary', title: `Our anniversary (${d.getFullYear() - c.anniversary.year} years)` };
    for (const r of ['you', 'her']) { const b = c.birthdays && c.birthdays[r]; if (b && b.month === m && b.day === dd) return { id: 'bday-' + r, title: `${c.names[r]}'s birthday` }; }
    return null;
  }
  // what is on right now (used to decorate the square)
  function active(d = new Date()) { return { winter: winter(d), market: market(d), special: special(d), carnival: UWB.trips ? UWB.trips.isOpen('carnival', d) : false }; }
  const key = (d = new Date()) => { const a = active(d); return [a.winter, a.market, a.special && a.special.id].join('|'); };

  // ---------- decorations in Bloom Valley Square ----------
  const TREE = { x: 7.3, y: 75.4 }, COCOA = { x0: 12.0, y0: 62.8, x1: 13.2, y1: 63.6 };
  const STALLS = [{ x0: 4.6, x1: 6.6, c: '#ff8fa3', id: 'produce' }, { x0: 8.0, x1: 10.0, c: '#a8e6cf', id: 'seeds' }];
  function pieces(st) {
    const out = [], a = active();
    const add = (id, x0, y0, x1, y1, svg, o = {}) => out.push(Object.assign({ id, x0, y0, x1, y1, svg, kind: 'town' }, o));
    if (a.winter) {
      const lit = st.treeLit;
      let t = box(TREE.x - 0.12, TREE.y - 0.12, TREE.x + 0.12, TREE.y + 0.12, 0, 16, '#9a7458');
      t += at(TREE.x, TREE.y, 14, `<path d="M0,-118 L-30,-74 H-16 L-40,-38 H-22 L-48,0 H48 L22,-38 H40 L16,-74 H30Z" fill="#6fbf7f" stroke="${OUT}" stroke-width="1.6"/>` +
        Array.from({ length: 18 }, (_, i) => `<circle class="${lit ? 'twinkle' : ''}" style="animation-delay:${-i * 0.23}s" cx="${f1(((i * 37) % 70) - 35 + (i % 3))}" cy="${f1(-8 - ((i * 53) % 100))}" r="3.4" fill="${lit ? ['#ffd27f', '#ff8fa3', '#8ec5f5', '#fff6c9'][i % 4] : '#dfe8dc'}"/>`).join('') +
        `<path d="M0,-132 l4,9 l10,1 l-8,6 l3,10 l-9,-6 l-9,6 l3,-10 l-8,-6 l10,-1Z" fill="${lit ? '#ffd27f' : '#e9e2ef'}" stroke="${OUT}" stroke-width="1.2" class="${lit ? 'starglow' : ''}"/>` +
        [[-26, 6, '#ff8fa3'], [18, 8, '#8ec5f5'], [-4, 10, '#ffd27f']].map(([x, y, c]) => `<rect x="${x}" y="${y - 10}" width="14" height="11" rx="2" fill="${c}" stroke="${OUT}" stroke-width="1"/><path d="M${x + 7},${y - 10} V${y + 1}" stroke="#fff" stroke-width="2"/>`).join(''));
      add('evTree', TREE.x - 0.6, TREE.y - 0.6, TREE.x + 0.6, TREE.y + 0.6, t, { block: true, tap: 'ev:tree' });
      let c = box(COCOA.x0, COCOA.y0, COCOA.x1, COCOA.y1, 0, 34, '#fff8f2', { top: '#e9c39b' }) + box(COCOA.x0, COCOA.y0, COCOA.x0 + 0.08, COCOA.y0 + 0.08, 34, 46, '#fff') + box(COCOA.x1 - 0.08, COCOA.y0, COCOA.x1, COCOA.y0 + 0.08, 34, 46, '#fff') + box(COCOA.x0 - 0.1, COCOA.y0 - 0.1, COCOA.x1 + 0.1, COCOA.y1 + 0.1, 80, 6, '#e4526e', { top: '#fff' });
      c += at((COCOA.x0 + COCOA.x1) / 2, (COCOA.y0 + COCOA.y1) / 2, 38, '<path d="M-6,-8 H6 L5,2 H-5Z" fill="#fff" stroke="#6b5878" stroke-width="1"/><ellipse cy="-8" rx="6" ry="2" fill="#7a5a48"/><path class="steamy" d="M-2,-12 q2,-3 0,-6 M2,-12 q2,-3 0,-6" stroke="#fff" stroke-width="1.2" fill="none"/>');
      add('evCocoa', COCOA.x0, COCOA.y0, COCOA.x1, COCOA.y1, c, { block: true, tap: 'ev:cocoa' });
    }
    if (a.market) STALLS.forEach((s, i) => {
      let st2 = box(s.x0, 80.2, s.x1, 81.0, 0, 30, '#c9a27a', { top: '#e9c39b' }) + box(s.x0, 80.2, s.x0 + 0.08, 80.28, 30, 44, '#fff') + box(s.x1 - 0.08, 80.2, s.x1, 80.28, 30, 44, '#fff') + box(s.x0 - 0.15, 80.05, s.x1 + 0.15, 81.15, 74, 6, s.c, { top: '#fff' });
      for (let k = 0; k < 4; k++) st2 += at(s.x0 + 0.3 + k * 0.45, 80.6, 32, `<circle r="4" fill="${i ? ['#a8e6cf', '#ffd6e3', '#fff3dc', '#c7b3f0'][k] : ['#e4526e', '#f2a33a', '#9fd39b', '#e4526e'][k]}" stroke="${OUT}" stroke-width=".8"/>`);
      add('evStall' + i, s.x0, 80.2, s.x1, 81.0, st2, { block: true, tap: 'ev:' + s.id });
    });
    if (a.special) add('evBanner', 3.0, 69.0, 11.6, 69.1, [3.0, 11.6].map(x => box(x - 0.06, 69.0, x + 0.06, 69.1, 0, 110, '#fffaf4')).join('') + `<path d="M${pt(3.0, 69.05, 104)} Q${pt(7.3, 69.05, 84)} ${pt(11.6, 69.05, 104)}" fill="none" stroke="#ff8fa3" stroke-width="3"/>` + at(7.3, 69.05, 100, `<rect x="-70" y="-14" width="140" height="24" rx="10" fill="#fff0f5" stroke="${OUT}" stroke-width="1.3"/><text y="3" text-anchor="middle" font-size="11" font-weight="800" fill="#c9475f">${a.special.title}</text>`));
    return out;
  }

  // ---------- actions ----------
  const inSquare = p => p.x < 14.4 && p.y > 52 && p.y < 84;
  function acts(K) {
    const me = K.me(), a = active(), out = [];
    if (!inSquare(me)) return out;
    if (a.winter) {
      out.push({ id: 'ev:tree', at: { x: TREE.x, y: TREE.y + 1.2 }, r: 1.2, icon: 'star', label: K.treeLit() ? 'Admire the Winter Festival tree' : 'Light up the tree together', run: () => lightTree(K) });
      out.push({ id: 'ev:cocoa', at: { x: 12.6, y: 64.4 }, r: 1.0, icon: 'cookie', label: 'Hot cocoa stand · 6', run: () => buy(K, 'cocoa', 1, 6, 'Hot cocoa, extra marshmallows.') });
    }
    if (a.market) {
      out.push({ id: 'ev:produce', at: { x: 5.6, y: 81.8 }, r: 1.0, icon: 'basket', label: 'Farmers market: fresh produce', run: () => openStall(K, 'produce') });
      out.push({ id: 'ev:seeds', at: { x: 9.0, y: 81.8 }, r: 1.0, icon: 'flower', label: 'Farmers market: seeds', run: () => openStall(K, 'seeds') });
    }
    return out;
  }
  async function lightTree(K) {
    const id = `tree-${day()}`;
    if (K.treeLit()) { K.bubble('me', 'So pretty...'); return; }
    await UWB.store.set('misc/tree', { day: day(), by: K.role(), at: Date.now() });
    K.sparkle(TREE.x, TREE.y, 90);
    const r = await E.earn('wintertree', { id: `wintertree-${day()}`, force: true, love: 20, xp: 10, note: 'Lit the Winter Festival tree' });
    K.bubble('partner', 'Ooooh!'); K.heartsAtMe(4);
    K.say(r ? 'You flip the switch together and the whole square glows. +20 love.' : 'The whole square glows.');
  }
  async function buy(K, k, n, price, line) {
    if (!(await E.spend(price, E.ITEMS[k].name, { kind: 'buy', items: { [k]: n } }))) return K.say('Not enough Bloom Coins.');
    K.bubble('me', line); K.say(`${E.ITEMS[k].name} in the pantry.`);
  }
  const STALL_ITEMS = { produce: [['tomato', 3], ['carrot', 3], ['lettuce', 2], ['strawberries', 3], ['apple', 3], ['eggs', 6]], seeds: [['seed_extra', 1], ['seed_peony', 1], ['seed_bluebell', 1], ['plantfood', 2]] };
  function openStall(K, id) {
    const body = UWB.panel.open(id === 'produce' ? 'Market: fresh produce' : 'Market: seeds');
    body.append(mk('p', 'empty', 'Weekend Farmers Market prices: 25% off. Saturdays and Sundays, 8 am to 2 pm.'));
    const ul = mk('ul', 'plist');
    STALL_ITEMS[id].forEach(([k, n]) => {
      const it = E.ITEMS[k]; if (!it) return;
      const pr = Math.max(1, Math.round(it.price * n * 0.75));
      const li = mk('li'); li.append(mk('span', '', `${it.name}${n > 1 ? ` × ${n}` : ''}`), mk('b', '', `${pr}`));
      const b = btn('Buy', 'tiny', async () => { b.disabled = true; if (!(await E.spend(pr, `${it.name} at the farmers market`, { kind: 'buy', items: { [k]: n } }))) K.say('Not enough Bloom Coins.'); else K.say(`${it.name} in the pantry.`); setTimeout(() => { b.disabled = false; }, 300); });
      li.append(b); ul.append(li);
    });
    body.append(ul);
  }

  // ---------- fireworks on your special days ----------
  function fireworks(K) {
    const sp = special(new Date()); if (!sp) return;
    const n = K.nightAmount(); if (n < 0.3) return;
    if (Math.random() > 0.04) return;
    K.firework(3 + Math.random() * 9, 60 + Math.random() * 20, 160 + Math.random() * 80);
  }

  // ---------- the events list ----------
  function nextDate(month, dayOfMonth) { const now = new Date(), d = new Date(now.getFullYear(), month - 1, dayOfMonth); if (d < new Date(now.getFullYear(), now.getMonth(), now.getDate())) d.setFullYear(d.getFullYear() + 1); return d; }
  const daysUntil = d => Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())) / 864e5);
  function openEvents() {
    const body = UWB.panel.open('Events');
    const now = new Date(), a = active(now), c = Object.assign({ names: C().names }, C().dates);
    body.append(mk('h4', '', 'Happening now'));
    const ul = mk('ul', 'plist events');
    const li = (title, note) => { const l = mk('li'); const t = mk('span', '', title); t.append(mk('small', '', ` · ${note}`)); l.append(t); return l; };
    if (a.special) ul.append(li(a.special.title, 'A banner over Bloom Valley Square, and fireworks after dark.'));
    if (a.winter) ul.append(li('Winter Festival', 'Bloom Valley Square: light the big tree together once a day, hot cocoa stand. Until 6 January.'));
    if (a.market) ul.append(li('Weekend Farmers Market', 'Bloom Valley Square: fresh produce and seeds at 25% off, until 2 pm.'));
    if (a.carnival) ul.append(li('Starlight Carnival is open', 'Take the train from Petal Station. Open until 11 pm.'));
    if (!ul.childNodes.length) ul.append(mk('li', 'empty', 'Nothing special right now.'));
    body.append(ul);
    body.append(mk('h4', '', 'Coming up'));
    const up = mk('ul', 'plist events');
    const items = [];
    const ann = nextDate(c.anniversary.month, c.anniversary.day); items.push([ann, `Our anniversary (${ann.getFullYear() - c.anniversary.year} years)`]);
    ['you', 'her'].forEach(r => { const b = c.birthdays[r]; const d = nextDate(b.month, b.day); items.push([d, `${c.names[r]}'s birthday`]); });
    if (!a.market) { const d = new Date(now); while (d.getDay() !== 6) d.setDate(d.getDate() + 1); items.push([d, 'Weekend Farmers Market (8 am to 2 pm)']); }
    if (!a.winter) items.push([new Date(now.getMonth() === 0 ? now.getFullYear() : now.getFullYear(), 11, 1), 'Winter Festival begins']);
    if (!a.carnival) items.push([now, 'Starlight Carnival opens at 4 pm']);
    items.sort((x, y) => x[0] - y[0]).forEach(([d, t]) => { const n = daysUntil(d); up.append(li(t, n === 0 ? 'today' : n === 1 ? 'tomorrow' : `${MONTHS[d.getMonth()]} ${d.getDate()} · in ${n} days`)); });
    body.append(up);
  }
  return { active, key, pieces, acts, openEvents, fireworks, special, TREE };
})();
