// Phase 6, part two: the panels and little scenes for the new places, and the neighbours' friendships and favours.
UWB.townlife = (() => {
  const PL = UWB.places, E = UWB.econ, SH = UWB.shops, T = UWB.town, I = UWB.iso;
  const { mk, btn, fmt, f1, day, dayNum, role, other, S, C, EAT, CINEMA, BANK, REALTY, DELI, SEATS, SEATS_OLD, dishSVG } = PL;
  const { P, pt, poly, box } = I;
  const OUT = I.OUT;
  const pick = a => a[Math.floor(Math.random() * a.length)];

  // =====================================================================
  // Friendship and favours
  // =====================================================================
  // One small favour per neighbour per day (it rotates); bring what they ask for and talk to them.
  const FAVOURS = {
    hana: [{ text: '3 wildflowers for the shop window', need: { wildflower: 3 }, coins: 40 }, { text: 'a caramel latte to keep her going', need: { latte: 1 }, coins: 25 }],
    bramble: [{ text: 'a pup treat for Biscuit', need: { treats: 1 }, coins: 20 }, { text: 'a cinnamon roll', need: { cinnamon: 1 }, coins: 25 }],
    mina: [{ text: 'a caramel latte from Bloom and Brew', need: { latte: 1 }, coins: 25 }, { text: 'a honey bun for her break', need: { honeybun: 1 }, coins: 20 }],
    jun: [{ text: 'a honey bun for the mail route', need: { honeybun: 1 }, coins: 20 }, { text: 'a hot chocolate', need: { hotchoc: 1 }, coins: 20 }],
    mei: [{ text: '2 croissants for her knitting club', need: { croissant: 2 }, coins: 30 }, { text: 'a box of tea', need: { tea: 1 }, coins: 15 }],
    ollie: [{ text: 'a strawberry cupcake for art class', need: { cupcake: 1 }, coins: 25 }, { text: 'a strawberry milkshake', need: { milkshake: 1 }, coins: 25 }],
    ivy: [{ text: 'a matcha latte', need: { matcha: 1 }, coins: 25 }, { text: 'plant food for the shop plants', need: { plantfood: 1 }, coins: 30 }],
    coco: [{ text: 'a box of macarons', need: { macarons: 1 }, coins: 35 }, { text: '2 wildflowers for the window', need: { wildflower: 2 }, coins: 25 }],
    theo: [{ text: '2 dental chews for the shop dog', need: { chew: 2 }, coins: 30 }, { text: 'a caramel latte', need: { latte: 1 }, coins: 20 }],
    mabel: [{ text: '3 baskets of strawberries for shortcakes', need: { strawberries: 3 }, coins: 45 }, { text: '2 cartons of milk', need: { milk: 2 }, coins: 25 }],
    rosa: [{ text: '2 cartons of milk for the lattes', need: { milk: 2 }, coins: 25 }, { text: 'a bag of coffee', need: { coffee: 1 }, coins: 20 }],
    marco: [{ text: '3 tomatoes for the sauce', need: { tomato: 3 }, coins: 35 }, { text: '2 blocks of cheese', need: { cheese: 2 }, coins: 30 }],
    kenji: [{ text: '2 carrots for the broth', need: { carrot: 2 }, coins: 25 }, { text: 'a bag of rice', need: { rice: 1 }, coins: 20 }],
    nico: [{ text: 'a bag of popcorn', need: { popcorn: 1 }, coins: 20 }, { text: 'a peach soda', need: { soda: 1 }, coins: 15 }],
    penny: [{ text: 'a bag of coffee', need: { coffee: 1 }, coins: 20 }, { text: 'a cinnamon roll', need: { cinnamon: 1 }, coins: 20 }],
    priya: [{ text: 'a matcha latte', need: { matcha: 1 }, coins: 25 }, { text: 'a honey bun', need: { honeybun: 1 }, coins: 20 }]
  };
  const LEVELS = ['New neighbour', 'Acquaintance', 'Friendly', 'Friend', 'Good friend', 'Best friend'];
  // chats count 1, favours count 3; every 3 points is a heart
  function points(id) { let n = 0; E.rows().forEach(r => { if (r.kind === 'npc:' + id) n += 1; else if (r.kind === 'npcq:' + id) n += 3; }); return n; }
  const hearts = id => Math.min(5, Math.floor(points(id) / 3));
  const level = id => LEVELS[hearts(id)];
  const discount = id => (id && hearts(id) >= 3 ? 0.1 : 0);
  const npcById = id => T.NPCS.find(n => n.id === id);
  function favour(id) {
    const list = FAVOURS[id]; if (!list) return null;
    const q = list[dayNum() % list.length], rid = `npcq-${id}-${day()}`;
    return Object.assign({ rid, done: E.hasRecord(rid) }, q);
  }
  const needText = need => Object.entries(need).map(([k, n]) => `${n} × ${(E.ITEMS[k] || { name: k }).name}`).join(', ');
  // called when you talk to a neighbour; hands over today's favour if you have it
  async function onChat(id, K) {
    const n = npcById(id), f = favour(id);
    if (!n || !f || f.done) return false;
    if (!E.have(f.need)) { setTimeout(() => K.say(`${n.name} could use ${f.text} today. (${needText(f.need)})`), 2600); return false; }
    const neg = Object.fromEntries(Object.entries(f.need).map(([k, v]) => [k, -v]));
    const before = hearts(id);
    const ok = await E.checkout(f.rid, -f.coins, neg, `Favour for ${n.name}: ${f.text}`, 'npcq:' + id);
    if (!ok) return false;
    K.npcHearts(id);
    setTimeout(() => {
      const after = hearts(id);
      K.say(`You give ${n.name} ${f.text}. "Thank you so much!" +${f.coins} Bloom Coins${after > before ? `. You're now ${LEVELS[after].toLowerCase()}s!` : '.'}`);
    }, 1200);
    return true;
  }
  function openNeighbours(K) {
    const body = UWB.panel.open('Neighbours');
    body.append(mk('p', 'empty', 'Talk to neighbours to become friends. Each one has a small favour a day; bring it along and talk to them. Shopkeepers give friends (3 hearts) 10% off at their counter.'));
    const ul = mk('ul', 'plist nbrs');
    T.NPCS.forEach(n => {
      const li = mk('li'), h = hearts(n.id), f = favour(n.id), info = K.npcInfo(n.id);
      const t = mk('span', '', n.name);
      t.append(mk('small', '', ` · ${n.job} · ${level(n.id)}`));
      t.append(mk('em', '', info ? info.where : ''));
      if (f) t.append(mk('em', f.done ? 'done' : '', f.done ? `Favour done today: ${f.text}` : `Today: ${f.text} (+${f.coins})${E.have(f.need) ? ' · you have it!' : ''}`));
      const hb = mk('b', 'hearts', '♥'.repeat(h) + '♡'.repeat(5 - h)); hb.title = `${points(n.id)} friendship points`;
      li.append(t, hb);
      if (info && info.visible) li.append(btn('Find', 'tiny ghost', () => { UWB.panel.close(); K.findNpc(n.id); }));
      ul.append(li);
    });
    body.append(ul);
  }

  // =====================================================================
  // Eateries
  // =====================================================================
  const price = (n, off) => Math.round(n * (1 - off));
  function openMenu(K, id, sel) {
    const d = EAT[id], dn = d.dine, off = discount(d.clerk), clerk = npcById(d.clerk);
    sel = sel || { a: dn.mains[0][0], b: dn.mains[1 % dn.mains.length][0], x: {} };
    const body = UWB.panel.open(d.name);
    const t = E.totals();
    if (off) body.append(mk('p', 'badge', `${clerk.name} gives friends 10% off.`));
    if (d.take.length) {
      body.append(mk('h4', '', 'To take home'));
      const ul = mk('ul', 'plist');
      d.take.forEach(k => {
        const it = E.ITEMS[k], pr = price(it.price, off), li = mk('li');
        const nm = mk('span', '', it.name); nm.append(mk('small', '', ` · you have ${t.items[k] || 0}`));
        li.append(nm, mk('b', '', `${pr}`));
        const b = btn('Buy', 'tiny', async () => { b.disabled = true; const ok = await E.spend(pr, `${it.name} from ${d.name}`, { kind: 'buy', items: { [k]: 1 } }); if (!ok) { K.say('Not enough Bloom Coins.'); b.disabled = false; return; } K.say(`${it.name}, wrapped to go. It's in your pantry (share it, or bring it on a picnic).`); setTimeout(() => openMenu(K, id, sel), 250); });
        li.append(b); ul.append(li);
      });
      body.append(ul);
    }
    body.append(mk('h4', '', dn.title));
    body.append(mk('p', 'empty', dn.note));
    const nameOf = k => (dn.mains.find(m => m[0] === k) || dn.mains[0]);
    [['a', role()], ['b', other()]].forEach(([slot, r]) => {
      const row = mk('div', 'bchips'); row.append(mk('span', 'lbl', C().names[r]));
      dn.mains.forEach(m => row.append(btn(`${m[1]} · ${m[2]}`, 'chip' + (sel[slot] === m[0] ? ' on' : ''), () => { sel[slot] = m[0]; openMenu(K, id, sel); })));
      body.append(row);
    });
    if (dn.extras.length) {
      const row = mk('div', 'bchips'); row.append(mk('span', 'lbl', 'Extras'));
      dn.extras.forEach(x => row.append(btn(`${x[1]} · ${x[2]}`, 'chip' + (sel.x[x[0]] ? ' on' : ''), () => { sel.x[x[0]] = !sel.x[x[0]]; openMenu(K, id, sel); })));
      body.append(row);
    }
    const extras = dn.extras.filter(x => sel.x[x[0]]);
    const total = price(dn.base + nameOf(sel.a)[2] + nameOf(sel.b)[2] + extras.reduce((a, x) => a + x[2], 0), off);
    const cool = E.cooling(dn.kind);
    body.append(mk('p', 'empty', `${dn.base ? `Includes ${dn.base} for ${id === 'bakery' ? 'the tea' : id === 'trattoria' ? 'bread and water' : 'green tea'}. ` : ''}Total ${fmt(total)} Bloom Coins · wallet ${fmt(t.coins)}. ${cool ? `You had a date like this not long ago, so this one won't add date love (back in about ${Math.ceil(cool / 60000)} min).` : `+${dn.love} love as a date.`}`));
    const go = btn(`Pay ${fmt(total)} and sit down together`, '', async () => {
      go.disabled = true;
      const ok = await E.spend(total, dn.label, { kind: 'dine' });
      if (!ok) { K.say('Not enough Bloom Coins.'); go.disabled = false; return; }
      UWB.panel.close();
      const A = nameOf(sel.a), B = nameOf(sel.b);
      dineIn(K, id, { dishes: [{ art: A[3], c: A[4], name: A[1] }, { art: B[3], c: B[4], name: B[1] }], extras: extras.map(x => ({ art: x[3], c: x[4], name: x[1] })) });
    });
    go.disabled = t.coins < total;
    body.append(go);
  }
  const DATE_LINES = ['This is perfect.', 'Try a bite of mine!', 'Best date ever.', 'Mmm, so good.', 'I love this place.', 'Same time next week?'];
  function dineIn(K, id, order) {
    const d = EAT[id];
    let i = d.tables.findIndex((_, k) => !K.seatTaken(`eat:${id}:${k}`)); if (i < 0) i = 0;
    const kind = `eat:${id}:${i}`, tb = SEATS[kind].table, clerk = npcById(d.clerk);
    K.sitHere(kind, true, () => {
      K.bubbleNpc(d.clerk, 'Coming right up!');
      K.later(2600, () => {
        const els = order.dishes.map((dish, k) => K.fxAt(dishSVG(dish), tb.x + 0.42 + k * 1.0, tb.y + 0.42, 34));
        order.extras.forEach((dish, k) => els.push(K.fxAt(dishSVG(dish), tb.x + 0.75 + k * 0.4, tb.y + 0.72, 34)));
        const all = order.dishes.concat(order.extras).map(x => x.name.toLowerCase());
        K.say(`${clerk ? clerk.name : 'Your server'} brings ${all.length > 1 ? all.slice(0, -1).join(', ') + ' and ' + all[all.length - 1] : all[0]}.`);
        K.later(2600, () => K.bubble('partner', pick(DATE_LINES)));
        K.later(5200, () => K.bubble('me', pick(DATE_LINES)));
        K.later(7400, async () => {
          K.heartsAtMe(5);
          const r = await E.earn(d.dine.kind, { love: d.dine.love, xp: d.dine.xp, note: d.dine.label });
          K.say(r ? `${d.dine.label}. +${d.dine.love} love.` : 'A lovely meal together.');
          els.forEach(e => e.classList.add('eaten'));
          K.later(4000, () => els.forEach(e => e.remove()));
        });
      });
    });
  }
  Object.entries(EAT).forEach(([id, d]) => PL.reg(id, {
    name: d.name, clerk: d.clerk, R: d.R, wall: d.wall, floor: d.floor, signCol: d.signCol, pets: false, welcome: d.welcome,
    counter: { label: id === 'trattoria' || id === 'noodles' ? 'Ask for a table' : 'Order at the counter', icon: 'cart', run: K => openMenu(K, id) },
    pieces(out) { d.decor(out, d.R); d.tables.forEach(([x, y], i) => PL.tableFor2(out, { id, chair: d.chair }, i, x, y, d.dine.cloth)); },
    acts(K) { return d.tables.map((_, i) => { const k = `eat:${id}:${i}`; return { id: k, at: SEATS_OLD[k].stand, r: 0.9, icon: 'heart', label: 'Sit at this table', run: () => K.sitHere(k, true) }; }); }
  }));

  // =====================================================================
  // Moonlight Cinema
  // =====================================================================
  const CR = CINEMA.R;
  SEATS_OLD['cine:A'] = { spots: [{ x: 218.7, y: 34.8 }, { x: 219.5, y: 34.8 }], stand: { x: 219.1, y: 33.5 }, view: { v: 'NE', flip: 1 }, before: 'cnRowA' };
  function cinemaPieces(out) {
    const [sx0, sx1] = CINEMA.SCREEN;
    // the big screen with curtains
    let s = PL.wallArt(CR, sx0 - 0.3, sx1 + 0.3, 20, 112, '', '#8e3b54') + poly([pt(sx0, CR.y0 + 0.05, 30), pt(sx1, CR.y0 + 0.05, 30), pt(sx1, CR.y0 + 0.05, 104), pt(sx0, CR.y0 + 0.05, 104)], '#f6f1fa', `stroke="${OUT}" stroke-width="1"`);
    out.push({ id: 'cnScreen', x0: sx0 - 0.3, y0: CR.y0, x1: sx1 + 0.3, y1: CR.y0 + 0.08, svg: s, kind: 'town' });
    CINEMA.ROW.forEach((r, k) => {
      let rs = '';
      for (let x = r.x0; x < r.x1 - 0.1; x += 0.8) rs += box(x + 0.04, r.y, x + 0.76, r.y + 0.62, 0, 16, '#c9475f', { top: '#e0607a' }) + box(x + 0.04, r.y + 0.5, x + 0.76, r.y + 0.7, 16, 26, '#b03a54', { top: '#c9475f' });
      out.push({ id: k ? 'cnRowB' : 'cnRowA', x0: r.x0, y0: r.y, x1: r.x1, y1: r.y + 0.7, svg: rs, kind: 'town', block: true, tap: k ? '' : 'cine:A' });
    });
    // posters, a popcorn machine and a soft carpet
    const posters = (UWB.isoMovies || []).slice(0, 3);
    let ps = '';
    posters.forEach((m, k) => { const x0 = 224.0 + k * 1.3; ps += PL.wallArt(CR, x0, x0 + 1.0, 40, 92, PL.onWall(CR, x0 + 0.06, x0 + 0.94, 44, 88, 100, 68, `<clipPath id="pst${k}"><rect width="100" height="68"/></clipPath><g clip-path="url(#pst${k})">${UWB.house.MOVIE_ART[m.id] || ''}</g>`), '#ffd27f'); });
    out.push({ id: 'cnPosters', x0: 223.9, y0: CR.y0, x1: 228, y1: CR.y0 + 0.06, svg: ps, kind: 'town' });
    let pm = box(225.0, 40.4, 225.8, 41.1, 0, 40, '#e4526e', { top: '#c9475f' }) + box(225.05, 40.45, 225.75, 41.05, 40, 30, '#fff6c9', { top: '#ffd27f' });
    for (let k = 0; k < 6; k++) { const p = P(225.2 + (k % 3) * 0.2, 40.7, 46 + Math.floor(k / 3) * 8); pm += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="3" fill="#fffbe8" stroke="#e8d9a8" stroke-width=".8"/>`; }
    out.push({ id: 'cnPop', x0: 225.0, y0: 40.4, x1: 225.8, y1: 41.1, svg: pm, kind: 'town', block: true, tap: 'shop:counter' });
  }
  function openCinema(K, sel) {
    const films = K.movies(), off = discount(CINEMA.clerk);
    sel = sel || { film: films[dayNum() % films.length].id, snacks: true };
    const body = UWB.panel.open('Moonlight Cinema');
    if (off) body.append(mk('p', 'badge', 'Nico gives friends 10% off.'));
    body.append(mk('h4', '', 'Now showing'));
    const ul = mk('ul', 'plist films');
    films.forEach(f => {
      const li = mk('li' , sel.film === f.id ? 'on' : '');
      const pic = mk('span', 'fthumb'); pic.innerHTML = `<svg viewBox="0 0 100 68" aria-hidden="true"><g class="movie">${UWB.house.MOVIE_ART[f.id]}</g></svg>`;
      const nm = mk('span', '', f.title); nm.append(mk('small', '', ` · ${f.blurb}`));
      li.append(pic, nm, btn(sel.film === f.id ? 'Chosen' : 'Choose', 'tiny' + (sel.film === f.id ? '' : ' ghost'), () => { sel.film = f.id; openCinema(K, sel); }));
      ul.append(li);
    });
    body.append(ul);
    const row = mk('div', 'bchips'); row.append(mk('span', 'lbl', 'Snacks'));
    row.append(btn(`Popcorn & two peach sodas · ${CINEMA.SNACKS}`, 'chip' + (sel.snacks ? ' on' : ''), () => { sel.snacks = !sel.snacks; openCinema(K, sel); }));
    body.append(row);
    const total = price(CINEMA.TICKET * 2 + (sel.snacks ? CINEMA.SNACKS : 0), off), cool = E.cooling('cinema');
    body.append(mk('p', 'empty', `Two tickets ${CINEMA.TICKET * 2}${sel.snacks ? ` + snacks ${CINEMA.SNACKS}` : ''} = ${fmt(total)} Bloom Coins. ${cool ? `You saw a film recently, so this one won't add date love yet (about ${Math.ceil(cool / 60000)} min).` : '+40 love as a date.'}`));
    const go = btn(`Buy tickets · ${fmt(total)}`, '', async () => {
      go.disabled = true;
      const ok = await E.spend(total, `Cinema: ${films.find(f => f.id === sel.film).title}`, { kind: 'cinema' });
      if (!ok) { K.say('Not enough Bloom Coins.'); go.disabled = false; return; }
      UWB.panel.close();
      watchFilm(K, films.find(f => f.id === sel.film), sel.snacks);
    });
    go.disabled = E.totals().coins < total;
    body.append(go);
  }
  let showing = null;
  function watchFilm(K, film, snacks) {
    if (showing) return;
    K.say(`Two tickets for ${film.title}. Find your seats!`);
    K.sitHere('cine:A', true, () => {
      const [sx0, sx1] = CINEMA.SCREEN;
      const W = svg => PL.shiftSVG('cinema', svg);
      const dark = K.fxRaw(W(`<path class="cinedark" d="M${pt(CR.x0, CR.y0, 0)} L${pt(CR.x1, CR.y0, 0)} L${pt(CR.x1, CR.y1, 0)} L${pt(CR.x0, CR.y1, 0)} L${pt(CR.x0, CR.y1, 130)} L${pt(CR.x0, CR.y0, 130)} L${pt(CR.x1, CR.y0, 130)} L${pt(CR.x1, CR.y1, 0)}Z" fill="#14102a" opacity="0"/>`));
      const scr = K.fxRaw(W(`<g class="cinescreen">${PL.onWall(CR, sx0, sx1, 30, 104, 100, 68, `<rect width="100" height="68" fill="#1d1838"/><text x="50" y="30" text-anchor="middle" font-size="8" fill="#ffd27f" font-weight="700">Moonlight Cinema presents</text><text x="50" y="44" text-anchor="middle" font-size="10" fill="#fff" font-weight="700">${film.title}</text>`)}</g>`));
      const glow = K.fxRaw(W(`<path d="M${pt(sx0, CR.y0 + 0.05, 30)} L${pt(sx1, CR.y0 + 0.05, 30)} L${pt(sx1 - 1, CR.y0 + 5, 0)} L${pt(sx0 + 1, CR.y0 + 5, 0)}Z" fill="#fff6e0" opacity=".08" class="cinebeam"/>`));
      const pp = PL.shiftPt('cinema', { x: 219.1, y: 34.9 });
      const pop = snacks ? K.fxAt('<g><path d="M-6,-14 L6,-14 L4,2 L-4,2Z" fill="#fff" stroke="#e4526e" stroke-width="1.2"/><path d="M-4,-14 V2 M0,-14 V2 M4,-14 V2" stroke="#e4526e" stroke-width="1.4"/><circle cx="-3" cy="-16" r="3" fill="#fffbe8"/><circle cx="2" cy="-17" r="3" fill="#fffbe8"/><circle cx="5" cy="-15" r="2.6" fill="#fffbe8"/></g>', pp.x, pp.y, 34) : null;
      setTimeout(() => { const pth = dark && dark.querySelector('path'); if (pth) pth.setAttribute('opacity', '.55'); }, 50);
      showing = { els: [dark, scr, glow, pop].filter(Boolean), timers: [] };
      const tm = (ms, f) => showing.timers.push(setTimeout(() => { if (showing) f(); }, ms));
      tm(2600, () => { scr.innerHTML = W(`<g class="cinescreen">${PL.onWall(CR, sx0, sx1, 30, 104, 100, 68, `<clipPath id="cineclip"><rect width="100" height="68"/></clipPath><g clip-path="url(#cineclip)" class="movie">${UWB.house.MOVIE_ART[film.id]}</g>`)}</g>`); });
      [6000, 11000, 16000, 21000].forEach((ms, k) => tm(ms, () => K.bubble(k % 2 ? 'me' : 'partner', film.lines[k % film.lines.length])));
      tm(25000, () => { scr.innerHTML = W(`<g class="cinescreen">${PL.onWall(CR, sx0, sx1, 30, 104, 100, 68, `<rect width="100" height="68" fill="#1d1838"/><text x="50" y="38" text-anchor="middle" font-size="12" fill="#ffd27f" font-weight="700">The End</text>`)}</g>`); });
      tm(27500, async () => {
        endFilm();
        K.heartsAtMe(5);
        const r = await E.earn('cinema', { love: 40, xp: 15, note: `Watched ${film.title} at Moonlight Cinema` });
        K.say(r ? `The lights come up. What a lovely film. +40 love.` : 'The lights come up. What a lovely film.');
      });
      // leaving your seat ends the film
      const watch = setInterval(() => { if (!showing) return clearInterval(watch); if (!K.isSitting('cine:A')) { clearInterval(watch); endFilm(); K.say('You slip out before the end.'); } }, 800);
      showing.timers.push(watch);
    });
  }
  function endFilm() { if (!showing) return; showing.timers.forEach(t => { clearTimeout(t); clearInterval(t); }); showing.els.forEach(e => e.remove()); showing = null; }
  PL.reg('cinema', {
    name: CINEMA.name, clerk: CINEMA.clerk, R: CR, wall: CINEMA.wall, floor: CINEMA.floor, signCol: CINEMA.signCol, pets: false, welcome: CINEMA.welcome,
    counter: { label: 'Tickets and snacks', icon: 'cart', run: K => openCinema(K) },
    pieces: cinemaPieces,
    acts: K => [{ id: 'cine:A', at: SEATS_OLD['cine:A'].stand, r: 1.0, icon: 'heart', label: 'Sit in the middle seats', run: () => K.sitHere('cine:A', true) }]
  });

  // =====================================================================
  // Bloom Valley Bank
  // =====================================================================
  const BR = BANK.R;
  const isoWeek = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7)); const w1 = new Date(d.getFullYear(), 0, 4); return `${d.getFullYear()}-w${1 + Math.round(((d - w1) / 864e5 - 3 + ((w1.getDay() + 6) % 7)) / 7)}`; };
  const RATE = 0.02, CAP = 150;
  function bankPieces(out) {
    const vc = P(176.8, BR.y0 + 0.05, 62);
    let v = PL.wallArt(BR, 175.4, 178.2, 14, 108, '', '#c9d1de') + `<g transform="translate(${f1(vc[0])},${f1(vc[1])}) matrix(1,.5,0,1,0,0)"><circle r="30" fill="#b9c3d0" stroke="${OUT}" stroke-width="1.6"/><circle r="22" fill="#cfd6e0" stroke="${OUT}" stroke-width="1.2"/>${[0, 60, 120, 180, 240, 300].map(a => `<path d="M0,0 L${f1(Math.cos(a * Math.PI / 180) * 16)},${f1(Math.sin(a * Math.PI / 180) * 16)}" stroke="#8d97ad" stroke-width="3" stroke-linecap="round"/>`).join('')}<circle r="5" fill="#ffd27f" stroke="${OUT}"/></g>`;
    out.push({ id: 'bkVault', x0: 175.4, y0: BR.y0, x1: 178.2, y1: BR.y0 + 0.08, svg: v, kind: 'town' });
    let atm = box(179.6, 16.2, 180.5, 16.8, 0, 70, '#8fa6c8', { top: '#7d93b6' }) + poly([pt(179.75, 16.81, 40), pt(180.35, 16.81, 40), pt(180.35, 16.81, 62), pt(179.75, 16.81, 62)], '#bfe8d0');
    out.push({ id: 'bkAtm', x0: 179.6, y0: 16.2, x1: 180.5, y1: 16.8, svg: atm, kind: 'town', block: true, tap: 'bank:atm' });
    [[177.0, 20.0], [180.0, 20.0]].forEach(([x, y], k) => out.push({ id: 'bkPost' + k, x0: x - 0.08, y0: y - 0.08, x1: x + 0.08, y1: y + 0.08, kind: 'town', block: true, svg: box(x - 0.08, y - 0.08, x + 0.08, y + 0.08, 0, 34, '#e9b949') }));
    out.push({ id: 'bkRope', x0: 177.0, y0: 19.99, x1: 180.0, y1: 20.01, kind: 'town', svg: `<path d="M${pt(177.0, 20.0, 30)} Q${pt(178.5, 20.0, 14)} ${pt(180.0, 20.0, 30)}" fill="none" stroke="#c9475f" stroke-width="3"/>` });
    PL.cat(out, 'bkPlantA', 'plantBig', 174.3, 16.3);
    PL.cat(out, 'bkPlantB', 'plantBig', 182.0, 16.3);
    PL.cat(out, 'bkSofa', 'loveseat', 174.4, 22.6, 1);
  }
  function openBank(K) {
    const t = E.totals(), body = UWB.panel.open('Bloom Valley Bank');
    body.append(mk('p', 'empty', `Wallet ${fmt(t.coins)} · Savings ${fmt(t.bank)} Bloom Coins. Savings are shared by the two of you and earn ${RATE * 100}% interest once a week (up to ${CAP}).`));
    body.append(mk('h4', '', 'Deposit into savings'));
    const dep = mk('div', 'row');
    [50, 100, 250].forEach(n => dep.append(btn(`${n}`, 'tiny', async () => { if (!(await E.bank(n))) return K.say('Not enough coins in your wallet.'); K.say(`${n} Bloom Coins moved to savings.`); setTimeout(() => openBank(K), 250); })));
    dep.append(btn('Everything', 'tiny ghost', async () => { const n = E.totals().coins; if (n <= 0 || !(await E.bank(n))) return K.say('Your wallet is empty.'); K.say(`${fmt(n)} Bloom Coins moved to savings.`); setTimeout(() => openBank(K), 250); }));
    body.append(dep);
    body.append(mk('h4', '', 'Withdraw'));
    const wd = mk('div', 'row');
    [50, 100, 250].forEach(n => wd.append(btn(`${n}`, 'tiny', async () => { if (!(await E.bank(-n))) return K.say('Not that much in savings.'); K.say(`${n} Bloom Coins back in your wallet.`); setTimeout(() => openBank(K), 250); })));
    body.append(wd);
    body.append(mk('h4', '', 'Weekly interest'));
    const wid = `interest-${isoWeek()}`, amt = Math.min(CAP, Math.floor(t.bank * RATE));
    if (E.hasRecord(wid)) body.append(mk('p', 'empty', 'This week\'s interest is already in your savings. Come back next week!'));
    else if (amt < 1) body.append(mk('p', 'empty', 'Keep at least 50 Bloom Coins in savings to earn interest.'));
    else { const b = btn(`Collect this week's interest · +${amt}`, '', async () => { b.disabled = true; const ok = await E.interest(wid, amt, 'Weekly interest from Bloom Valley Bank'); K.say(ok ? `+${amt} Bloom Coins of interest added to your savings.` : 'Already collected this week.'); setTimeout(() => openBank(K), 250); }); body.append(b); }
    body.append(mk('h4', '', 'Savings goals'));
    const gs = E.goals();
    if (!gs.length) body.append(mk('p', 'empty', 'No goals yet. Choose a dream home at Bloom Realty, or add a goal in the Bloom Coins panel.'));
    const gl = mk('ul', 'plist');
    gs.forEach(g => { const li = mk('li'), pc = Math.min(100, Math.round(t.bank / g.target * 100)); li.append(mk('span', '', g.name), mk('b', '', `${pc}% of ${fmt(g.target)}`)); gl.append(li); });
    body.append(gl);
    body.append(btn('Manage goals', 'ghost', () => UWB.progress.openWallet()));
  }
  PL.reg('bank', {
    name: BANK.name, clerk: BANK.clerk, R: BR, wall: BANK.wall, floor: BANK.floor, signCol: BANK.signCol, pets: false, welcome: BANK.welcome,
    counter: { label: 'Teller window', icon: 'coin', run: K => openBank(K) },
    pieces: bankPieces,
    acts: K => [{ id: 'bank:atm', at: { x: 180.0, y: 17.4 }, r: 0.9, icon: 'coin', label: 'Cash machine', run: () => openBank(K) }]
  });

  // =====================================================================
  // Bloom Realty
  // =====================================================================
  const RR = REALTY.R;
  const LISTINGS = [
    { id: 'cottage2', name: 'Sunny Two-Bedroom Cottage', price: 18000, wall: '#fff3dc', roof: '#f2a65a', size: 1, feats: ['2 bedrooms', 'Sunroom', 'Big backyard for the pups'] },
    { id: 'townhouse', name: 'Blossom Townhouse', price: 26000, wall: '#fde4ec', roof: '#c3a8ec', size: 2, feats: ['3 floors', 'Balcony over Blossom Avenue', 'A walk from the café'] },
    { id: 'lakeside', name: 'Lakeside Bungalow', price: 40000, wall: '#e3f2ff', roof: '#7fb2e0', size: 1.4, feats: ['Dock on the lake', 'Reading nook', 'Sunset porch'] },
    { id: 'hillside', name: 'Hillside Dream House', price: 75000, wall: '#e9f5ee', roof: '#7fbf9a', size: 2.4, feats: ['4 bedrooms', 'Garden with a gazebo', 'View over all of Bloom Valley'] }
  ];
  function houseSVG(l, w = 120) {
    const s = l.size, bw = 40 + s * 10, bh = 26 + s * 6;
    return `<svg viewBox="-60 -70 120 80" width="${w}" height="${Math.round(w * 0.66)}" aria-hidden="true"><rect x="-60" y="-70" width="120" height="80" fill="#eaf6ff"/><rect x="-60" y="0" width="120" height="10" fill="#cfeac2"/>` +
      `<rect x="${-bw / 2}" y="${-bh}" width="${bw}" height="${bh}" fill="${l.wall}" stroke="${OUT}" stroke-width="1.4"/><path d="M${-bw / 2 - 6},${-bh} L0,${-bh - 18 - s * 4} L${bw / 2 + 6},${-bh}Z" fill="${l.roof}" stroke="${OUT}" stroke-width="1.4"/>` +
      `<rect x="-5" y="-14" width="10" height="14" fill="${l.roof}" stroke="${OUT}" stroke-width="1"/>` + [-1, 1].map(k => `<rect x="${k * bw / 4 - 5}" y="${-bh + 6}" width="10" height="8" fill="#fff6c9" stroke="${OUT}" stroke-width="1"/>`).join('') +
      (s > 1.5 ? `<rect x="${-bw / 4 - 5}" y="${-bh + 18}" width="10" height="8" fill="#fff6c9" stroke="${OUT}" stroke-width="1"/>` : '') + `<circle cx="${bw / 2 + 12}" cy="-10" r="9" fill="#a8d5a2" stroke="${OUT}" stroke-width="1"/></svg>`;
  }
  function realtyPieces(out) {
    let w = '';
    LISTINGS.forEach((l, k) => { const x0 = 193.0 + k * 1.7; w += PL.wallArt(RR, x0, x0 + 1.4, 46, 96, PL.onWall(RR, x0 + 0.08, x0 + 1.32, 50, 92, 120, 80, houseSVG(l).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '').replace('<rect x="-60" y="-70"', '<g transform="translate(60,70)"><rect x="-60" y="-70"') + '</g>'), '#ffffff'); });
    out.push({ id: 'rlBoard', x0: 192.9, y0: RR.y0, x1: 199.9, y1: RR.y0 + 0.06, svg: w, kind: 'town', tap: 'realty:list' });
    out.push({ id: 'rlDesk', x0: 194.4, y0: 52.4, x1: 197.0, y1: 53.3, kind: 'town', block: true, svg: box(194.4, 52.4, 197.0, 53.3, 0, 32, '#f3e1cf', { top: '#fff8f2' }) + box(195.0, 52.6, 195.7, 53.0, 32, 4, '#ffffff') });
    PL.cat(out, 'rlChairA', 'chair', 194.9, 53.6, 2);
    PL.cat(out, 'rlChairB', 'chair', 196.0, 53.6, 2);
    out.push({ id: 'rlModel', x0: 199.6, y0: 51.0, x1: 200.8, y1: 52.0, kind: 'town', block: true, tap: 'realty:list', svg: box(199.6, 51.0, 200.8, 52.0, 0, 30, '#e9f5ee', { top: '#fff' }) + box(199.9, 51.2, 200.5, 51.7, 30, 14, '#fde4ec') + poly([pt(199.85, 51.15, 44), pt(200.55, 51.15, 44), pt(200.2, 51.45, 56)], '#c3a8ec', `stroke="${OUT}" stroke-width=".8"`) });
    PL.cat(out, 'rlPlant', 'plantBig', 202.4, 48.3);
    PL.cat(out, 'rlSofa', 'sofaScandi', 192.3, 55.6, 1);
  }
  let dream = null;
  function openListings(K) {
    const t = E.totals(), body = UWB.panel.open('Homes for sale');
    body.append(mk('p', 'empty', 'Buy a home together (your wallet first, then savings). A home you buy is yours to visit any time from here, and you can move furniture in on moving day. Once it is yours, you can make it your main home on moving day. Not ready yet? Choose a dream home and it becomes a savings goal.'));
    LISTINGS.forEach(l => {
      const card = mk('div', 'listing' + (dream && dream.id === l.id ? ' on' : ''));
      const pic = mk('div', 'lpic'); pic.innerHTML = houseSVG(l, 130);
      const txt = mk('div', '');
      txt.append(mk('strong', '', l.name), mk('small', '', l.feats.join(' · ')), mk('b', '', `${fmt(l.price)} Bloom Coins`));
      const pc = Math.min(100, Math.round((t.bank + t.coins) / l.price * 100));
      const bar = mk('div', 'lbar'); const fill = mk('i'); fill.style.width = pc + '%'; bar.append(fill); txt.append(bar, mk('small', '', `Your wallet and savings cover ${pc}%`));
      const mine = UWB.homes && UWB.homes.isOwned(l.id);
      if (mine) { txt.append(mk('em', '', UWB.homes.mainId() === l.id ? 'Our main home' : 'Ours!')); txt.append(btn('Visit our home', 'tiny', () => { UWB.panel.close(); K.enterShop('home_' + l.id); })); }
      else { const bb = btn(`Buy it · ${fmt(l.price)}`, 'tiny', async () => { bb.disabled = true; if (await UWB.homes.buy(l.id, K)) { setTimeout(() => openListings(K), 300); } else bb.disabled = false; }); bb.disabled = t.coins + t.bank < l.price; txt.append(bb); }
      if (mine) {} else if (dream && dream.id === l.id) txt.append(mk('em', '', `Your dream home, chosen by ${C().names[dream.by] || 'you'}`));
      else txt.append(btn('Make it our dream home', 'tiny', async () => {
        await S().set('realty/dream', { id: l.id, by: role(), at: Date.now() });
        const gname = `Dream home: ${l.name}`;
        if (!E.goals().some(g => g.name === gname)) await E.addGoal(gname, l.price);
        E.earn('dream', { xp: 5, love: 5, note: `Chose ${l.name} as our dream home` });
        K.say(`${l.name} is your dream home! It's a savings goal now.`); K.heartsAtMe(3);
        dream = { id: l.id, by: role() };
        setTimeout(() => openListings(K), 250);
      }));
      card.append(pic, txt); body.append(card);
    });
  }
  PL.reg('realty', {
    name: REALTY.name, clerk: REALTY.clerk, R: RR, wall: REALTY.wall, floor: REALTY.floor, signCol: REALTY.signCol, pets: true, welcome: REALTY.welcome,
    counter: { label: 'Talk about homes', icon: 'home', run: K => openListings(K) },
    pieces: realtyPieces,
    acts: K => [{ id: 'realty:list', at: { x: 196.4, y: 49.4 }, r: 1.4, icon: 'home', label: 'Look at the listings', run: () => openListings(K) }]
  });

  // =====================================================================
  // Special Delicakes: the empty storefront and your dream board
  // =====================================================================
  const DR = DELI.R;
  const PIN_KINDS = { cake: 'Cake idea', menu: 'On the menu', decor: 'Decor', name: 'Logo & name', other: 'Something else' };
  let pins = [];
  function deliPieces(out) {
    const mine = UWB.biz && UWB.biz.owned('delicakes');
    if (mine) {
      // your bakery: a full display case, the open sign, an oven, tables and flowers
      UWB.biz.displayCase(out, 'delicakes', 195.4, 0.3, 199.8, 1.1);
      UWB.biz.openSign(out, 'delicakes', 194.4, 2.2 - 2.2, DR);
      let o = box(203.6, 0.2, 205.6, 0.9, 0, 76, '#f4b8c8', { top: '#e7a1b5' }) + poly([pt(204.0, 0.92, 14), pt(205.2, 0.92, 14), pt(205.2, 0.92, 40), pt(204.0, 0.92, 40)], '#3a2e3a') + poly([pt(204.1, 0.93, 16), pt(205.1, 0.93, 16), pt(205.1, 0.93, 24), pt(204.1, 0.93, 24)], '#ffb36b', 'class="ovenglow"');
      out.push({ id: 'dkOven', x0: 203.6, y0: 0.2, x1: 205.6, y1: 0.9, svg: o, kind: 'town', block: true });
      [[195.6, 4.8], [195.6, 7.8]].forEach(([x, y], i) => PL.tableFor2(out, { id: 'delicakes', chair: '#f4b8c8' }, i, x, y));
      PL.cat(out, 'dkPlantA', 'plantFlower', 194.3, 3.0);
    }
    let c = mine ? '' : box(195.4, 0.3, 199.8, 1.1, 0, 30, '#f3e1cf');
    c += `<path d="M${pt(195.3, 0.25, 32)} Q${pt(197.6, 0.6, 46)} ${pt(199.9, 0.25, 32)} L${pt(199.9, 1.15, 0)} L${pt(195.3, 1.15, 0)}Z" fill="#f6f1fa" stroke="${OUT}" stroke-width="1" opacity=".95"/>`;
    if (!mine) out.push({ id: 'dkCase', x0: 195.4, y0: 0.3, x1: 199.8, y1: 1.1, svg: c, kind: 'town', block: true });
    // the dream board, with a pin for every idea
    const n = pins.length;
    let b = PL.wallArt(DR, 200.4, 203.2, 40, 96, '', '#c9a98a');
    for (let k = 0; k < Math.min(12, n); k++) { const x = 200.6 + (k % 4) * 0.62, z = 88 - Math.floor(k / 4) * 16; b += poly([pt(x, DR.y0 + 0.06, z - 12), pt(x + 0.45, DR.y0 + 0.06, z - 12), pt(x + 0.45, DR.y0 + 0.06, z), pt(x, DR.y0 + 0.06, z)], ['#fff6c9', '#ffd6e3', '#dff3fb', '#e9f5ee'][k % 4], `stroke="${OUT}" stroke-width=".6"`); const p = P(x + 0.22, DR.y0 + 0.07, z - 2); b += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="1.8" fill="#e4526e"/>`; }
    if (!n) b += PL.onWall(DR, 200.6, 203.0, 50, 90, 100, 40, '<text x="50" y="24" text-anchor="middle" font-size="12" fill="#fff8f2" font-weight="700">our dream board</text>');
    out.push({ id: 'dkBoard', x0: 200.3, y0: DR.y0, x1: 203.3, y1: DR.y0 + 0.08, svg: b, kind: 'town', tap: 'deli:board' });
    if (mine) return;
    out.push({ id: 'dkLadder', x0: 195.0, y0: 5.0, x1: 195.6, y1: 5.8, kind: 'town', block: true, svg: box(195.0, 5.0, 195.1, 5.8, 0, 90, '#e9c39b') + box(195.5, 5.0, 195.6, 5.8, 0, 90, '#e9c39b') + [20, 42, 64, 86].map(z => box(195.0, 5.35, 195.6, 5.45, z, 3, '#d8b892')).join('') });
    out.push({ id: 'dkPaint', x0: 196.2, y0: 5.4, x1: 197.0, y1: 5.9, kind: 'town', block: true, svg: box(196.2, 5.4, 196.6, 5.8, 0, 14, '#ffb3c6', { top: '#ff8fa3' }) + box(196.65, 5.5, 197.0, 5.9, 0, 14, '#fff6c9', { top: '#ffd27f' }) });
    out.push({ id: 'dkBoxes', x0: 192.2 + 2.0, y0: 7.6, x1: 195.6, y1: 8.8, kind: 'town', block: true, svg: box(194.2, 7.6, 195.0, 8.4, 0, 26, '#e9c39b') + box(194.5, 8.0, 195.6, 8.8, 0, 18, '#d8b892') + box(194.3, 7.7, 194.9, 8.3, 26, 16, '#e9c39b') });
  }
  function openBoard(K, kind = 'cake') {
    const body = UWB.panel.open('Our dream board');
    body.append(mk('p', 'empty', UWB.biz && UWB.biz.owned('delicakes') ? 'Special Delicakes is yours! Keep pinning ideas: new cakes, decor, what to call your specials.' : 'This little storefront can become your bakery: buy it at the counter when you are ready. Until then, pin your ideas here together.'));
    const ul = mk('ul', 'plist pins');
    if (!pins.length) ul.append(mk('li', 'empty', 'No ideas yet. What would you bake first?'));
    pins.forEach(p => {
      const li = mk('li'), t = mk('span', '', p.text);
      t.append(mk('small', '', ` · ${PIN_KINDS[p.kind] || 'Idea'} · ${C().names[p.by] || ''}`));
      li.append(t);
      if (p.by === role()) li.append(btn('Unpin', 'tiny ghost', async () => { await S().remove('delicakes/' + p.id); setTimeout(() => openBoard(K, kind), 200); }));
      ul.append(li);
    });
    body.append(ul);
    const row = mk('div', 'bchips'); row.append(mk('span', 'lbl', 'Kind'));
    Object.entries(PIN_KINDS).forEach(([k, n]) => row.append(btn(n, 'chip' + (k === kind ? ' on' : ''), () => openBoard(K, k))));
    body.append(row);
    const ta = mk('textarea'); ta.maxLength = 120; ta.rows = 2; ta.placeholder = 'Strawberry shortcake with tiny hearts...';
    body.append(ta);
    const go = btn('Pin it', '', async () => {
      const text = ta.value.trim(); if (!text) return;
      go.disabled = true;
      await S().set(`delicakes/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, { kind, text: text.slice(0, 120), by: role(), at: Date.now() });
      E.earn('dreamboard', { xp: 4, note: 'Pinned an idea for Special Delicakes' });
      K.heartsAtMe(2); setTimeout(() => openBoard(K, kind), 250);
    });
    body.append(go);
  }
  PL.reg('delicakes', {
    name: DELI.name, clerk: null, R: DR, wall: DELI.wall, floor: DELI.floor, signCol: DELI.signCol, pets: true, welcome: DELI.welcome,
    counter: { get label() { return UWB.biz && UWB.biz.owned('delicakes') ? 'Run Special Delicakes' : 'Buy Special Delicakes'; }, icon: 'heart', run: K => UWB.biz.openManage(K, 'delicakes') },
    pieces: deliPieces,
    acts: K => [{ id: 'deli:board', at: { x: 201.8, y: 1.4 }, r: 1.2, icon: 'heart', label: 'Our dream board', run: () => openBoard(K) }].concat(UWB.biz && UWB.biz.owned('delicakes') ? [0, 1].map(i => ({ id: `eat:delicakes:${i}`, at: SEATS_OLD[`eat:delicakes:${i}`] ? SEATS_OLD[`eat:delicakes:${i}`].stand : { x: 0, y: 0 }, r: 0.9, icon: 'heart', label: 'Sit down for a slice together', run: () => K.sitHere(`eat:delicakes:${i}`, true) })) : [])
  });

  // ---------- shared records for the realty office and the storefront ----------
  let unsubs = [];
  function start(K) {
    stop();
    E.watchGoals(() => {});
    unsubs.push(S().watchDoc ? S().watchDoc('realty/dream', d => { dream = d && d.id ? d : null; }) : () => {});
    unsubs.push(S().watch('delicakes', rows => {
      const old = pins.length;
      pins = rows.filter(r => r && typeof r.text === 'string' && (r.by === 'you' || r.by === 'her')).sort((a, b) => a.at - b.at);
      if (pins.length !== old && K.refreshPiece) K.refreshPiece('dkBoard');
    }));
  }
  function stop() { unsubs.forEach(u => { try { u && u(); } catch (e) { } }); unsubs = []; endFilm(); }

  return { hearts, points, level, discount, favour, onChat, openNeighbours, openMenu, openCinema, openBank, openListings, openBoard, start, stop, FAVOURS, LISTINGS, LEVELS, endFilm };
})();
