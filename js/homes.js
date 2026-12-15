// Phase 8: buying a home of your own and moving your things.
// The homes listed at Bloom Realty can be bought (from your wallet, topped up from savings). A bought home is a second
// home you can visit any time from Bloom Realty, with a bed and a window seat built in. Moving day: send furniture from
// your Build Mode storage to the new home (the movers arrange it), or bring it back.
// Main home: either of you can make a bought home your main home (shared doc homes/main). Then Return home on the map
// takes you there, it has a kitchenette to cook in, you sleep in its bed (with the morning message), and when your
// partner is offline they nap there. The Love Garden, the pups' things, the mailbox and Build Mode stay at the cottage.
UWB.homes = (() => {
  const I = UWB.iso, E = UWB.econ, T = UWB.town, SH = UWB.shops, CAT = UWB.catalog;
  const { P, pt, poly, box } = I;
  const OUT = I.OUT;
  const S = () => UWB.store, C = () => UWB.config;
  const role = () => (UWB.me && UWB.me.get()) || 'you';
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (text, cls, f) => { const b = mk('button', cls || '', text); b.type = 'button'; b.addEventListener('click', f); return b; };
  const fmt = n => Math.round(n).toLocaleString();
  const f1 = n => n.toFixed(1);

  const HOMES = {
    cottage2: { R: { x0: 384, y0: 0, x1: 398, y1: 12 }, wall: '#fff3dc', floor: ['#fffaf0', '#f6ecd9'], trim: '#f2a65a' },
    townhouse: { R: { x0: 414, y0: 30, x1: 428, y1: 42 }, wall: '#fde4ec', floor: ['#fff7fa', '#f6e6ee'], trim: '#c3a8ec' },
    lakeside: { R: { x0: 432, y0: 0, x1: 446, y1: 12 }, wall: '#e3f2ff', floor: ['#f7fbff', '#e6f0fa'], trim: '#7fb2e0' },
    hillside: { R: { x0: 446, y0: 58, x1: 462, y1: 72 }, wall: '#e9f5ee', floor: ['#f7fbf8', '#e6f1ea'], trim: '#7fbf9a' }
  };
  let owned = {}, main = null, unH = null, K0 = null;
  const listing = id => (UWB.townlife.LISTINGS || []).find(l => l.id === id) || { name: id, price: 0 };
  const isOwned = id => !!owned[id];
  const mainId = () => (main && HOMES[main] && isOwned(main) ? main : null);
  const mainBedKey = () => (mainId() ? 'home:' + mainId() : null);
  const wakeSpot = id => { const R = HOMES[id].R; return { x: R.x0 + 1.5, y: R.y0 + 3.6 }; };
  const mainWake = () => (mainId() ? wakeSpot(mainId()) : null);
  const kitchenAt = id => { const R = HOMES[id].R; return { x: R.x1 - 1.7, y: R.y0 + 1.8 }; };
  const name = id => listing(id).name || id;
  async function setMain(id, K) {
    const ok = await S().set('homes/main', { home: id || 'cottage', by: role(), at: Date.now() });
    if (!ok) return false;
    main = id || null; fixNames();
    if (id) { E.earn('mainhome', { id: `mainhome-${id}`, force: true, love: 30, xp: 20, note: `Made ${name(id)} our main home` }); K.heartsAtMe(5); K.say(`${name(id)} is your main home now. Return home on the map brings you here.`); }
    else K.say('The cottage is your main home again.');
    K.homesChanged();
    return true;
  }
  const homeOfInst = inst => inst && inst.home;
  const movedTo = id => Object.entries(UWB.build.insts()).filter(([, i]) => i.home === id && CAT.BY_ID[i.item]);

  // ---------- buying ----------
  async function buy(id, K) {
    const l = listing(id), t = E.totals();
    if (isOwned(id)) return true;
    let fromSavings = 0;
    if (t.coins < l.price) { fromSavings = l.price - t.coins; if (t.bank < fromSavings) { K.say(`${l.name} costs ${fmt(l.price)}. You have ${fmt(t.coins + t.bank)} between your wallet and savings.`); return false; } }
    if (fromSavings && !(await E.bank(-fromSavings))) return false;
    const ok = await E.charge(`home-${id}`, l.price, `Bought ${l.name}`, 'home');
    if (!ok) { K.say('Not enough Bloom Coins.'); return false; }
    await S().set('homes/' + id, { by: role(), at: Date.now() });
    E.earn('newhome', { id: `newhome-${id}`, force: true, love: 100, xp: 100, note: `We bought ${l.name}!` });
    const g = E.goals().find(x => x.name === `Dream home: ${l.name}`); if (g) E.removeGoal(g.id);
    K.heartsAtMe(8);
    K.say(`${l.name} is yours! Visit it from Bloom Realty, and bring your things over on moving day.`);
    return true;
  }

  // ---------- inside a home ----------
  // lay the moved furniture out in rows, biggest first, keeping the doorway clear
  function layout(id) {
    const H = HOMES[id], R = H.R, out = [];
    const items = movedTo(id).map(([uid, i]) => ({ uid, inst: i, it: CAT.BY_ID[i.item] })).sort((a, b) => (b.it.w * b.it.d) - (a.it.w * a.it.d));
    let x = R.x0 + 3.4, y = R.y0 + 0.3, rowD = 0;
    const maxX = R.x1 - 2.2, maxY = R.y1 - 1.6;
    items.forEach(o => {
      if (o.it.wall) { out.push(Object.assign({ wallItem: true }, o)); return; }
      const [w, d] = CAT.size(o.it, 0);
      if (x + w > maxX) { x = R.x0 + 0.4; y += rowD + 0.9; rowD = 0; }
      if (y + d > maxY) { out.push(Object.assign({ noRoom: true }, o)); return; }
      out.push(Object.assign({ x, y, w, d }, o));
      x += w + 0.5; rowD = Math.max(rowD, d);
    });
    return out;
  }
  function homePieces(id) {
    return out => {
      const H = HOMES[id], R = H.R;
      // built in: a bed for two in the far corner and a window seat
      const bx = R.x0 + 0.3, by = R.y0 + 0.3;
      let bed = box(bx, by, bx + 2.4, by + 2.8, 0, 22, '#f3e1cf') + box(bx + 0.1, by + 0.1, bx + 2.3, by + 2.7, 22, 10, '#fff8f2') + box(bx + 0.15, by + 0.15, bx + 1.1, by + 0.7, 32, 8, '#ffffff') + box(bx + 1.25, by + 0.15, bx + 2.2, by + 0.7, 32, 8, '#ffffff') + box(bx + 0.1, by + 1.2, bx + 2.3, by + 2.7, 32, 5, H.trim) + box(bx, by, bx + 2.4, by + 0.15, 22, 40, '#e9c39b');
      const sl = (K0 && K0.fsleep ? K0.fsleep()['home:' + id] : null) || [];
      sl.forEach((lk, i) => { if (!lk) return; const p = P(bx + 0.6 + i * 1.1, by + 0.5, 34); bed += `<g transform="translate(${f1(p[0])},${f1(p[1] + 36)}) scale(.56)">${I.sleepyHead(lk)}</g>`; });
      if (sl.some(Boolean)) bed += box(bx + 0.1, by + 0.95, bx + 2.3, by + 2.7, 32, 6, H.trim);
      out.push({ id: id + 'Bed', x0: bx, y0: by, x1: bx + 2.4, y1: by + 2.8, svg: bed, kind: 'town', block: true, tap: 'home:bed' });
      // built in: a little kitchenette on the right wall (fridge, stove, counter)
      const kx = R.x1 - 0.9, ky = R.y0 + 0.3;
      let kit = box(kx, ky, kx + 0.8, ky + 0.9, 0, 64, '#f4f7fb', { top: '#e3e9f2' }) + box(kx, ky + 0.9, kx + 0.8, ky + 2.0, 0, 30, '#fff8f2', { top: '#d9d2dc' });
      [[0.25, 1.2], [0.55, 1.2], [0.25, 1.65], [0.55, 1.65]].forEach(([u, v]) => { const c = P(kx + u, ky + v, 30.5); kit += `<ellipse cx="${f1(c[0])}" cy="${f1(c[1])}" rx="5" ry="2.6" fill="none" stroke="#6b5878" stroke-width="1.2"/>`; });
      kit += box(kx, ky + 2.0, kx + 0.8, ky + 2.9, 0, 30, '#fff8f2', { top: H.trim }) + box(kx + 0.2, ky + 2.2, kx + 0.5, ky + 2.5, 30, 10, '#a8e6cf');
      out.push({ id: id + 'Kitchen', x0: kx, y0: ky, x1: kx + 0.8, y1: ky + 2.9, svg: kit, kind: 'town', block: true, tap: 'home:kitchen' });
      if (mainId() === id) { const c = P(R.x0 + 1.5, R.y0 + 0.02, 84); out.push({ id: id + 'Sign', x0: R.x0 + 0.9, y0: R.y0, x1: R.x0 + 2.1, y1: R.y0 + 0.05, kind: 'town', svg: `<g transform="translate(${f1(c[0])},${f1(c[1])})"><rect x="-30" y="-11" width="60" height="22" rx="6" fill="#fff8f2" stroke="${OUT}" stroke-width="1.2"/><text y="4" text-anchor="middle" font-size="10" font-weight="800" fill="#e4526e">Home ♥</text></g>` }); }
      const wx = R.x0 + 0.1, wy = R.y0 + 5.0;
      out.push({ id: id + 'Seat', x0: wx, y0: wy, x1: wx + 0.8, y1: wy + 2.2, kind: 'town', block: true, tap: 'home:seat', svg: box(wx, wy, wx + 0.8, wy + 2.2, 0, 20, '#ffffff', { top: H.trim }) + poly([pt(R.x0 + 0.02, wy + 0.2, 40), pt(R.x0 + 0.02, wy + 2.0, 40), pt(R.x0 + 0.02, wy + 2.0, 96), pt(R.x0 + 0.02, wy + 0.2, 96)], '#dff3fb', `stroke="${OUT}" stroke-width="1.2"`) });
      layout(id).forEach((o, k) => {
        if (o.noRoom || o.wallItem) return;
        const svg = CAT.draw(o.it, o.x, o.y, 0, o.inst.color || 0, { on: true });
        out.push({ id: `${id}F${k}`, x0: o.x, y0: o.y, x1: o.x + o.w, y1: o.y + o.d, svg, kind: 'town', block: !o.it.small && !o.it.flat });
      });
    };
  }
  const SEATS = {};
  Object.entries(HOMES).forEach(([id, H]) => {
    const R = H.R;
    SEATS['home:bed:' + id] = { spots: [{ x: R.x0 + 0.85, y: R.y0 + 1.6 }, { x: R.x0 + 1.85, y: R.y0 + 1.6 }], stand: { x: R.x0 + 1.5, y: R.y0 + 3.6 }, view: { v: 'S', flip: 1 }, after: id + 'Bed' };
    SEATS['home:seat:' + id] = { spots: [{ x: R.x0 + 0.45, y: R.y0 + 5.6 }, { x: R.x0 + 0.45, y: R.y0 + 6.6 }], stand: { x: R.x0 + 1.6, y: R.y0 + 6.1 }, view: { v: 'SE', flip: 1 }, after: id + 'Seat' };
  });
  const seat = k => SEATS[k] || null;

  function acts(K, id) {
    const R = HOMES[id].R;
    const key = 'home:' + id, isMain = mainId() === id, them = C().names[role() === 'you' ? 'her' : 'you'];
    return [
      { id: 'home:moving', at: { x: R.x1 - 1.8, y: R.y0 + 6.0 }, r: 1.3, icon: 'home', label: isMain ? 'Moving day' : 'Moving day & main home', run: () => openMoving(K, id) },
      K.partnerAsleepIn(key)
        ? { id: 'home:bed', at: SEATS['home:bed:' + id].stand, r: 1.0, icon: 'moon', label: `Cuddle up with ${them}`, run: () => K.sleepHome(key) }
        : { id: 'home:bed', at: SEATS['home:bed:' + id].stand, r: 1.0, icon: 'moon', label: 'Bedtime', run: () => K.bedtime(key) },
      { id: 'home:cuddle', at: { x: R.x0 + 3.0, y: R.y0 + 2.0 }, r: 0.8, icon: 'heart', label: 'Cuddle on the bed', run: () => K.sitHere('home:bed:' + id, true, async () => { const r = await E.earn('homecozy', { love: 20, xp: 8, note: 'A cozy moment in our new home' }); K.say(r ? 'This home already feels like yours. +20 love.' : 'This home already feels like yours.'); }) },
      { id: 'home:kitchen', at: kitchenAt(id), r: 1.1, icon: 'cookie', label: 'Cook together', run: () => K.cook(kitchenAt(id)) },
      { id: 'home:fridge', at: { x: R.x1 - 1.7, y: R.y0 + 0.9 }, r: 0.7, icon: 'note', label: 'Fridge notes & pantry', run: () => K.openFridge() },
      { id: 'home:seat', at: SEATS['home:seat:' + id].stand, r: 1.0, icon: 'heart', label: 'Sit by the window together', run: () => K.sitHere('home:seat:' + id, true) }
    ];
  }
  function openMoving(K, id) {
    const l = listing(id), body = UWB.panel.open(`Moving day · ${l.name}`);
    const mh = mk('div', 'mainhome');
    if (mainId() === id) {
      mh.append(mk('p', 'empty', `${l.name} is your main home: Return home on the map brings you here, you cook in this kitchen, you sleep in this bed, and when one of you is offline they nap here. The Love Garden, the pups' bed and bowl, the mailbox and Build Mode stay at the cottage.`));
      mh.append(btn('Make the cottage our main home again', 'ghost', async () => { if (await setMain(null, K)) setTimeout(() => openMoving(K, id), 300); }));
    } else {
      mh.append(mk('p', 'empty', `Make ${l.name} your main home? Return home on the map will bring you here, you can cook and sleep here, and when one of you is offline they nap here. You can switch back any time; nothing is sold or moved.`));
      mh.append(btn(`Make ${l.name} our main home`, '', async () => { if (await setMain(id, K)) setTimeout(() => openMoving(K, id), 300); }));
    }
    body.append(mk('h4', '', 'Main home'), mh);
    body.append(mk('h4', '', 'Moving day'));
    body.append(mk('p', 'empty', 'Choose furniture from your Build Mode storage and the movers will set it up here. To bring something from your main home, put it in storage in Build Mode first. Things sent back here go to storage at home.'));
    const here = layout(id);
    body.append(mk('h4', '', `In this home (${here.length})`));
    const ul = mk('ul', 'plist');
    if (!here.length) ul.append(mk('li', 'empty', 'Empty rooms, full of possibilities.'));
    here.forEach(o => {
      const li = mk('li'); li.append(mk('span', '', o.it.name + (o.noRoom ? ' (no room left; it waits in a box)' : o.wallItem ? ' (wall pieces stay boxed for now)' : '')));
      li.append(btn('Back to storage', 'tiny ghost', async () => { const doc = Object.assign({}, o.inst); delete doc.id; delete doc.home; await S().set('furni/' + o.uid, doc); K.say(`${o.it.name} is back in storage at home.`); K.homesChanged(); setTimeout(() => openMoving(K, id), 300); }));
      ul.append(li);
    });
    body.append(ul);
    const stored = Object.entries(UWB.build.insts()).filter(([, i]) => !i.placed && !i.home && !(i.gift && !i.gift.opened) && CAT.BY_ID[i.item]);
    body.append(mk('h4', '', `In storage (${stored.length})`));
    const ul2 = mk('ul', 'plist');
    if (!stored.length) ul2.append(mk('li', 'empty', 'Nothing in storage. In Build Mode, tap a piece of furniture and choose Store to pack it.'));
    stored.forEach(([uid, i]) => {
      const it = CAT.BY_ID[i.item], li = mk('li'); li.append(mk('span', '', it.name));
      li.append(btn('Move it here', 'tiny', async () => { const doc = Object.assign({}, i, { home: id }); delete doc.id; await S().set('furni/' + uid, doc); E.earn('moving', { xp: 3, note: `Moved ${it.name} to ${l.name}` }); K.say(`The movers carry in the ${it.name.toLowerCase()}.`); K.homesChanged(); setTimeout(() => openMoving(K, id), 300); }));
      ul2.append(li);
    });
    body.append(ul2);
  }

  // every home registers as a place you walk into; locked until you own it, and you come and go through Bloom Realty
  Object.entries(HOMES).forEach(([id, H]) => SH.register({
    id: 'home_' + id, homeId: id, name: listing(id).name || id, clerk: null, R: H.R, wall: H.wall, floor: H.floor, signCol: H.trim, pets: true, noCounter: true,
    get doorOut() { return T.doorSpot(T.BY.realty); },
    get welcome() { return mainId() === id ? `Welcome home to ${name(id)}!` : `Welcome to ${name(id)}, your second home.`; },
    locked: () => !isOwned(id),
    pieces: homePieces(id),
    acts: K => acts(K, id)
  }));
  // names come from the listings, which load after this file in some orders; fill them in lazily
  function fixNames() { Object.keys(HOMES).forEach(id => { const sh = SH.SHOPS['home_' + id]; if (sh) sh.name = listing(id).name; }); }

  function start(K) {
    K0 = K; stop(); fixNames();
    let last = '';
    unH = S().watch('homes', rows => {
      owned = Object.fromEntries(rows.filter(r => HOMES[r.id]).map(r => [r.id, r]));
      const m = rows.find(r => r.id === 'main'); main = m && HOMES[m.home] ? m.home : null;
      const s = Object.keys(owned).sort().join(',') + '|' + (main || ''); if (s !== last) { last = s; K.homesChanged(); }
    });
  }
  function stop() { if (unH) unH(); unH = null; }
  return { HOMES, buy, isOwned, mainId, mainBedKey, mainWake, wakeSpot, kitchenAt, name, setMain, seat, openMoving, start, stop, movedTo, owned: () => owned, layout };
})();
