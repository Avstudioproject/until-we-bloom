// Pawprint Pets: food, toys, outfits and accessories for Lucky and Kotchie, pet furniture from the
// shared catalog, and a grooming tub. What the pups wear is saved in pups/<index> and drawn on them.
UWB.petshop = (() => {
  const I = UWB.iso, E = UWB.econ, CAT = UWB.catalog, SH = UWB.shops, A = UWB.art;
  const { P, pt, poly, box } = I;
  const OUT = I.OUT;
  const S = () => UWB.store;
  const C = () => UWB.config;
  const f1 = n => n.toFixed(1);
  const fmt = n => Math.round(n).toLocaleString();
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (text, cls, f) => { const b = mk('button', cls || '', text); b.type = 'button'; b.addEventListener('click', f); return b; };
  const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  // ---------- what the pups can wear ----------
  const GEAR = [
    { id: 'sweaterPink', slot: 'outfit', style: 'sweater', color: '#f7a8c4', name: 'Pink knit sweater', price: 60 },
    { id: 'hoodieLilac', slot: 'outfit', style: 'hoodie', color: '#c7b3f0', name: 'Lilac hoodie', price: 70 },
    { id: 'raincoat', slot: 'outfit', style: 'raincoat', color: '#ffd27f', name: 'Yellow raincoat', price: 65 },
    { id: 'tutu', slot: 'outfit', style: 'tutu', color: '#ffb3c6', name: 'Ballet tutu', price: 55 },
    { id: 'cape', slot: 'outfit', style: 'cape', color: '#e46a86', name: 'Superhero cape', price: 80 },
    { id: 'sweaterMint', slot: 'outfit', style: 'sweater', color: '#a8e6cf', name: 'Mint knit sweater', price: 60 },
    { id: 'bandanaPink', slot: 'neck', style: 'bandana', color: '#ff8fa3', name: 'Pink bandana', price: 25 },
    { id: 'bandanaBlue', slot: 'neck', style: 'bandana', color: '#8ec5f5', name: 'Blue bandana', price: 25 },
    { id: 'bowtie', slot: 'neck', style: 'bowtie', color: '#e4526e', name: 'Red bow tie', price: 30 },
    { id: 'bell', slot: 'neck', style: 'bell', color: '#ffd27f', name: 'Little gold bell', price: 20 },
    { id: 'bow', slot: 'head', style: 'bow', color: '#ff8fa3', name: 'Pink hair bow', price: 20 },
    { id: 'flowers', slot: 'head', style: 'flowers', color: '#c7b3f0', name: 'Flower crown', price: 35 },
    { id: 'party', slot: 'head', style: 'party', color: '#8ec5f5', name: 'Party hat', price: 30 },
    { id: 'beanie', slot: 'head', style: 'beanie', color: '#ffb3c6', name: 'Pom-pom beanie', price: 40 },
    { id: 'crown', slot: 'head', style: 'crown', color: '#e4526e', name: 'Tiny gold crown', price: 90 },
    { id: 'collarPink', slot: 'collar', color: '#ff8fa3', name: 'Pink collar', price: 15 },
    { id: 'collarBlue', slot: 'collar', color: '#9fc8f0', name: 'Sky collar', price: 15 },
    { id: 'collarMint', slot: 'collar', color: '#8fcfa5', name: 'Mint collar', price: 15 },
    { id: 'collarGold', slot: 'collar', color: '#e9b949', name: 'Gold collar', price: 15 },
    { id: 'collarLilac', slot: 'collar', color: '#c7b3f0', name: 'Lilac collar', price: 15 }
  ];
  const GBY = Object.fromEntries(GEAR.map(g => [g.id, g]));
  const SLOTS = { outfit: 'Outfits', neck: 'Neck', head: 'Head', collar: 'Collars' };
  const owns = id => E.have({ ['pg_' + id]: 1 });
  // what pups/<i> says they wear, turned into the drawing's gear
  function gearOf(doc) {
    if (!doc) return null;
    const g = {};
    ['outfit', 'neck', 'head', 'collar'].forEach(sl => { const it = GBY[doc[sl]]; if (it && it.slot === sl) { if (sl === 'collar') g.collar = it.color; else { g[sl] = it.style; g[sl + 'Color'] = it.color; } } });
    return Object.keys(g).length ? g : null;
  }
  const FOOD = [
    { k: 'kibble', qty: 10, price: 25, name: 'Pup kibble, 10 scoops' },
    { k: 'treats', qty: 5, price: 25, name: 'Pup treats, 5-pack' },
    { k: 'chew', qty: 3, price: 24, name: 'Dental chews, 3-pack' }
  ];
  const TOYS = ['toy_duck', 'toy_bone', 'toy_frisbee'];
  const FURNITURE = ['petBed', 'petBedCloud', 'petCushion', 'petHouse', 'petBowls', 'petToy', 'playground'];
  const GROOM_PRICE = 45;

  // ---------- the shop ----------
  const R = { x0: 150, y0: 30, x1: 162, y1: 40 };
  function pieces(out) {
    const add = (id, x0, y0, x1, y1, svg, o = {}) => out.push(Object.assign({ id, x0, y0, x1, y1, svg, kind: 'town' }, o));
    // food shelf on the back wall
    let food = box(151.0, 30.2, 154.6, 30.8, 0, 90, '#fff8f2');
    [18, 46, 74].forEach((z, r) => { for (let c = 0; c < 5; c++) food += box(151.15 + c * 0.68, 30.62, 151.65 + c * 0.68, 30.82, z, 20, ['#f6b48e', '#9fc8f0', '#ffd27f', '#a8e6cf', '#ffb3c6'][(c + r) % 5]); });
    add('psFood', 151.0, 30.2, 154.6, 30.8, food, { block: true, tap: 'ps:food' });
    // toy bin
    let bin = box(155.5, 30.4, 156.7, 31.2, 0, 22, '#c7b3f0', { top: '#b3a0e0' });
    [['#ffd27f', 155.8, 30.7], ['#ff8fa3', 156.2, 30.6], ['#8ec5f5', 156.4, 30.95], ['#a8e6cf', 155.9, 31.0]].forEach(([c, x, y]) => { const p = P(x, y, 26); bin += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="5" fill="${c}" stroke="${OUT}" stroke-width="1"/>`; });
    add('psToys', 155.5, 30.4, 156.7, 31.2, bin, { block: true, tap: 'ps:toys' });
    // grooming tub with a shower head
    let tub = box(157.6, 31.0, 159.4, 32.2, 0, 30, '#ffffff', { top: '#e3f2ff' }) + poly([pt(157.75, 31.15, 30), pt(159.25, 31.15, 30), pt(159.25, 32.05, 30), pt(157.75, 32.05, 30)], '#cfe8f7', 'stroke-opacity="0"');
    tub += `<path d="M${pt(159.3, 31.05, 30)} L${pt(159.3, 31.05, 70)} Q${pt(159.0, 31.05, 80)} ${pt(158.8, 31.2, 70)}" fill="none" stroke="#8d7aa8" stroke-width="3"/>`;
    for (let k = 0; k < 4; k++) { const p = P(157.9 + k * 0.4, 31.5, 34); tub += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${3 + (k % 2)}" fill="#fff" stroke="#cfe8f7" stroke-width="1"/>`; }
    add('psTub', 157.6, 31.0, 159.4, 32.2, tub, { block: true, tap: 'ps:groom' });
    // little outfit rack
    let rack = box(151.0, 34.0, 151.1, 34.5, 0, 60, '#b08a6a') + box(153.3, 34.0, 153.4, 34.5, 0, 60, '#b08a6a') + `<path d="M${pt(151.05, 34.25, 60)} L${pt(153.35, 34.25, 60)}" stroke="#8d7aa8" stroke-width="3"/>`;
    ['#f7a8c4', '#c7b3f0', '#ffd27f', '#a8e6cf', '#e46a86'].forEach((c, k) => { const x = 151.35 + k * 0.42; rack += poly([pt(x - 0.15, 34.25, 56), pt(x + 0.15, 34.25, 56), pt(x + 0.18, 34.25, 30), pt(x - 0.18, 34.25, 30)], c, `stroke="${OUT}" stroke-width="1"`); });
    add('psRack', 151.0, 34.0, 153.4, 34.5, rack, { block: true, tap: 'ps:gear' });
    // pet furniture on display, drawn from the real catalog
    [['petBedCloud', 151.0, 37.2], ['petHouse', 153.2, 36.6], ['petBowls', 155.4, 37.6]].forEach(([id, x, y], i) => {
      const it = CAT.BY_ID[id]; if (!it) return;
      const [w, d] = CAT.size(it, 0);
      add('psDeco' + i, x, y, x + w, y + d, CAT.draw(it, x, y, 0, 0, { on: true }), { block: !it.flat && !it.small, tap: 'ps:furni' });
    });
  }
  function acts(K) {
    return [
      { id: 'ps:food', at: { x: 152.8, y: 31.6 }, r: 1.2, icon: 'bone', label: 'Food & treats', run: () => openFood(K) },
      { id: 'ps:toys', at: { x: 156.1, y: 32.0 }, r: 1.0, icon: 'ball', label: 'Toys', run: () => openToys(K) },
      { id: 'ps:groom', at: { x: 158.5, y: 33.0 }, r: 1.1, icon: 'paw', label: 'Grooming salon', run: () => openGroom(K) },
      { id: 'ps:gear', at: { x: 152.2, y: 35.2 }, r: 1.1, icon: 'shirt', label: 'Outfits & accessories', run: () => openGear(K) },
      { id: 'ps:furni', at: { x: 153.6, y: 39.2 }, r: 1.2, icon: 'home', label: 'Pet furniture', run: () => SH.openList(K, 'Pet furniture', FURNITURE, 'Pawprint Pets', 'Same catalog and prices as Cozy Corner. Deliveries go to your Build Mode storage, ready to place at home.') }
    ];
  }
  SH.register({
    id: 'petshop', name: 'Pawprint Pets', clerk: 'theo', R, wall: '#eaf4ff', floor: ['#fdfaf3', '#eef3f8'], signCol: '#6c9ccf', pets: true,
    welcome: 'Welcome to Pawprint Pets! Food and treats on the back shelf, toys in the bin, outfits on the rack and a grooming tub.',
    pieces, acts
  });

  // ---------- panels ----------
  function openFood(K) {
    const body = UWB.panel.open('Food & treats');
    const t = E.totals();
    const ul = mk('ul', 'plist');
    FOOD.forEach(f => {
      const li = mk('li'), nm = mk('span', '', f.name); nm.append(mk('small', '', ` · ${E.ITEMS[f.k].use}`));
      li.append(nm, mk('b', '', `${t.items[f.k] || 0}`));
      const b = btn(`Buy · ${f.price}`, 'tiny', async () => {
        b.disabled = true;
        const ok = await E.spend(f.price, f.name, { kind: 'pets', items: { [f.k]: f.qty } });
        if (!ok) { K.say('Not enough Bloom Coins.'); b.disabled = false; return; }
        K.say(`${f.name} added to the pantry.`); setTimeout(() => openFood(K), 250);
      });
      li.append(b); ul.append(li);
    });
    body.append(ul);
    body.append(mk('p', 'empty', 'Kibble fills their bowl at home. Treats are given when you pet them. Chews are a reward after a walk (pantry → Give the pups a chew).'));
  }
  function openToys(K) {
    const body = UWB.panel.open('Toys');
    const ul = mk('ul', 'plist');
    TOYS.forEach(k => {
      const it = E.ITEMS[k], li = mk('li'), nm = mk('span', '', it.name); nm.append(mk('small', '', ` · ${it.use}`));
      const got = E.have({ [k]: 1 });
      li.append(nm, mk('b', '', got ? 'owned' : `${it.price}`));
      if (!got) { const b = btn(`Buy · ${it.price}`, 'tiny', async () => { b.disabled = true; const ok = await E.checkout(`toy-${k}`, it.price, { [k]: 1 }, it.name, 'pets'); if (!ok) { K.say('Not enough Bloom Coins.'); b.disabled = false; return; } K.say(`${it.name}! ${k === 'toy_frisbee' ? 'Fetch in Buttercup Park just got better.' : 'Play with the pups from the pup menu at home.'}`); K.hearts(2); setTimeout(() => openToys(K), 250); }); li.append(b); }
      ul.append(li);
    });
    body.append(ul);
  }
  function previewPup(i, doc) {
    const d = Object.assign({}, C().dogs[i], { gear: gearOf(doc) });
    return `<svg viewBox="-50 -92 120 100" width="120" height="100" aria-hidden="true">${A.dog(d)}</svg>`;
  }
  // buy and try on gear; tryOn changes the preview only
  function openGear(K, slot = 'outfit', tryOn = null) {
    const body = UWB.panel.open('Outfits & accessories');
    const chips = mk('div', 'bchips');
    Object.entries(SLOTS).forEach(([k, n]) => chips.append(btn(n, 'chip' + (k === slot ? ' on' : ''), () => openGear(K, k))));
    body.append(chips);
    const docs = K.pupDocs();
    const pv = mk('div', 'pupprev');
    C().dogs.forEach((dg, i) => { const c = mk('div', 'pupcard'); const doc = Object.assign({}, docs[i] || {}); if (tryOn) doc[tryOn.slot] = tryOn.id; c.innerHTML = previewPup(i, doc); c.append(mk('span', '', dg.name)); pv.append(c); });
    body.append(pv);
    const ul = mk('ul', 'plist');
    GEAR.filter(g => g.slot === slot).forEach(g => {
      const li = mk('li'), nm = mk('span', '', g.name);
      const sw = mk('i', 'swatch'); sw.style.background = g.color; nm.prepend(sw);
      li.append(nm);
      const got = owns(g.id);
      li.append(btn('Try on', 'tiny ghost', () => openGear(K, slot, g)));
      if (got) li.append(btn('Dress the pups', 'tiny', () => openDress(K)));
      else { const b = btn(`Buy · ${g.price}`, 'tiny', async () => { b.disabled = true; const ok = await E.checkout(`petgear-${g.id}`, g.price, { ['pg_' + g.id]: 1 }, g.name, 'pets'); if (!ok) { K.say('Not enough Bloom Coins.'); b.disabled = false; return; } K.say(`${g.name} bought. Dress the pups to put it on.`); K.hearts(2); setTimeout(() => openGear(K, slot, g), 250); }); li.append(b); }
      ul.append(li);
    });
    body.append(ul);
    body.append(mk('p', 'empty', `Owned gear can be worn by both pups. Change it any time from the pup menu at home. Wallet: ${fmt(E.totals().coins)}.`));
  }
  // put owned gear on each pup (shared, so you both see it)
  function openDress(K) {
    const body = UWB.panel.open('Dress the pups');
    const docs = K.pupDocs();
    const ownedAny = GEAR.some(g => owns(g.id));
    if (!ownedAny) body.append(mk('p', 'empty', 'No outfits or accessories yet. Pawprint Pets on Main Street has sweaters, bandanas, bows, collars and more.'));
    C().dogs.forEach((dg, i) => {
      const doc = Object.assign({}, docs[i] || {});
      const box2 = mk('div', 'pupdress');
      const pic = mk('div', 'pupcard'); pic.innerHTML = previewPup(i, doc); pic.append(mk('span', '', dg.name));
      box2.append(pic);
      const opts = mk('div', '');
      Object.entries(SLOTS).forEach(([sl, n]) => {
        const mine = GEAR.filter(g => g.slot === sl && owns(g.id));
        if (!mine.length) return;
        const row = mk('div', 'bchips'); row.append(mk('span', 'lbl', n));
        row.append(btn('None', 'chip' + (!doc[sl] ? ' on' : ''), () => save(i, Object.assign(doc, { [sl]: null }))));
        mine.forEach(g => row.append(btn(g.name, 'chip' + (doc[sl] === g.id ? ' on' : ''), () => save(i, Object.assign(doc, { [sl]: g.id })))));
        opts.append(row);
      });
      box2.append(opts); body.append(box2);
    });
    async function save(i, doc) {
      const clean = {}; ['outfit', 'neck', 'head', 'collar'].forEach(k => { clean[k] = doc[k] && GBY[doc[k]] ? doc[k] : null; });
      clean.at = Date.now();
      await S().set('pups/' + i, clean);
      K.pupDressed(i);
      setTimeout(() => openDress(K), 120);
    }
  }
  function openGroom(K) {
    const body = UWB.panel.open('Grooming salon');
    const done = E.hasRecord(`groom-${day()}`);
    const here = K.pupsHere();
    body.append(mk('p', 'empty', done ? 'Lucky and Kotchie were groomed today. Look how fluffy they are!' : `A warm bubble bath, a blow-dry and a brush for both pups: ${GROOM_PRICE} Bloom Coins. They sparkle for the rest of the day.`));
    if (!done) {
      const b = btn(here ? `Groom both pups · ${GROOM_PRICE}` : 'Bring the pups first', '', async () => {
        b.disabled = true;
        const ok = await E.checkout(`groom-${day()}`, GROOM_PRICE, {}, 'Grooming for the pups', 'pets');
        if (!ok) { K.say('Not enough Bloom Coins.'); b.disabled = false; return; }
        E.earn('groom', { id: `groom-love-${day()}`, force: true, love: 15, xp: 10, note: 'Pups groomed at Pawprint Pets' });
        UWB.panel.close();
        K.groom();
      });
      b.disabled = !here;
      body.append(b);
      if (!here) body.append(mk('p', 'empty', 'Take Lucky and Kotchie for a walk (at the gate at home), then bring them in here.'));
    }
  }
  return { GEAR, GBY, gearOf, openGear, openDress, openFood, openToys, TOYS, day };
})();
