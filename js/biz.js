// Phase 8: owning a business.
// Buy Special Delicakes and the corner lot (it becomes Sweet Scoops, an ice cream parlour), bake or churn stock from
// your pantry, open the doors, and neighbours buy from you while it's open, even when you're away.
// Earnings wait in the till until you collect them. Everything is in one shared record per business: biz/<id>.
UWB.biz = (() => {
  const I = UWB.iso, E = UWB.econ, T = UWB.town, SH = UWB.shops, CAT = UWB.catalog;
  const { P, pt, poly, box } = I;
  const OUT = I.OUT;
  const S = () => UWB.store, C = () => UWB.config;
  const role = () => (UWB.me && UWB.me.get()) || 'you';
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (text, cls, f) => { const b = mk('button', cls || '', text); b.type = 'button'; b.addEventListener('click', f); return b; };
  const fmt = n => Math.round(n).toLocaleString();
  const f1 = n => n.toFixed(1);
  const at = (x, y, z, inner) => { const p = P(x, y, z); return `<g transform="translate(${f1(p[0])},${f1(p[1])})">${inner}</g>`; };
  const HOUR = 3600e3;

  const BIZ = {
    delicakes: {
      name: 'Special Delicakes', price: 3000, hours: [8, 20], rate: 3, noun: 'bake',
      products: {
        shortcake: { name: 'Strawberry shortcake', need: { strawberries: 2, flour: 1, sugar: 1, cream: 1 }, makes: 6, price: 18, art: 'cake', c: '#ff8fa3' },
        cupcakes: { name: 'Honey cupcakes', need: { flour: 1, sugar: 1, butter: 1, eggs: 2 }, makes: 8, price: 12, art: 'cake', c: '#ffd27f' },
        choc: { name: 'Chocolate cake', need: { flour: 1, sugar: 1, chocolate: 2, eggs: 2, butter: 1 }, makes: 6, price: 20, art: 'cake', c: '#7a5a48' },
        cookies: { name: 'Heart cookies', need: { flour: 1, sugar: 1, butter: 1 }, makes: 10, price: 8, art: 'bun', c: '#e9b27a' }
      }
    },
    lotS: {
      name: 'Sweet Scoops', price: 2000, hours: [11, 21], rate: 4, noun: 'churn',
      products: {
        vanilla: { name: 'Vanilla scoops', need: { milk: 2, cream: 1, sugar: 1, vanilla: 1 }, makes: 8, price: 9, art: 'cup', c: '#fff3dc' },
        berry: { name: 'Strawberry scoops', need: { milk: 2, cream: 1, sugar: 1, strawberries: 1 }, makes: 8, price: 10, art: 'cup', c: '#ffb3c6' },
        chocchip: { name: 'Chocolate chip scoops', need: { milk: 2, cream: 1, sugar: 1, chocolate: 1 }, makes: 8, price: 10, art: 'cup', c: '#a98b74' },
        sundae: { name: 'Celebration sundaes', need: { milk: 2, cream: 2, sugar: 1, strawberries: 1, chocolate: 1 }, makes: 6, price: 16, art: 'tall', c: '#ff8fa3' }
      }
    }
  };
  let docs = {}, K0 = null, un = null;
  const owned = id => !!(docs[id] && docs[id].owned);
  const stockTotal = d => Object.values((d && d.stock) || {}).reduce((a, b) => a + (b || 0), 0);

  // ---------- selling while you're away ----------
  // hours the shop was open between t0 and t1 (counting only its business hours)
  function openHours(id, t0, t1) {
    const [h0, h1] = BIZ[id].hours;
    let total = 0, t = Math.max(t0, t1 - 7 * 24 * HOUR);
    while (t < t1) {
      const d = new Date(t), start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h0).getTime(), end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h1).getTime();
      const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
      total += Math.max(0, Math.min(end, t1) - Math.max(start, t));
      t = next;
    }
    return total / HOUR;
  }
  function simulate(id, d, now = Date.now()) {
    const out = Object.assign({}, d, { stock: Object.assign({}, d.stock || {}) });
    if (!d.open) { out.t = now; return out; }
    let n = openHours(id, d.t || now, now) * BIZ[id].rate + (d.carry || 0);
    let sell = Math.floor(n); out.carry = Math.min(0.999, n - sell);
    let till = d.till || 0, sold = d.sold || 0, today = d.today && d.today.day === dayKey() ? Object.assign({}, d.today) : { day: dayKey(), n: 0, coins: 0 };
    while (sell > 0 && stockTotal(out) > 0) {
      const k = Object.keys(out.stock).filter(p => out.stock[p] > 0).sort((a, b) => out.stock[b] - out.stock[a])[0];
      out.stock[k]--; sell--; sold++; till += BIZ[id].products[k].price; today.n++; today.coins += BIZ[id].products[k].price;
    }
    if (stockTotal(out) === 0) out.carry = 0;
    return Object.assign(out, { t: now, till, sold, today });
  }
  const dayKey = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  async function sync(id) {
    const d = docs[id]; if (!d || !d.owned) return d;
    const next = simulate(id, d);
    if (next.sold !== d.sold || Math.abs((next.t || 0) - (d.t || 0)) > 60e3) { const save = Object.assign({}, next); delete save.id; await S().set('biz/' + id, save); docs[id] = Object.assign({ id }, save); }
    return docs[id];
  }
  const isOpenNow = id => { const h = new Date().getHours(), [h0, h1] = BIZ[id].hours; return h >= h0 && h < h1; };

  // ---------- buying ----------
  async function buy(id, K) {
    const b = BIZ[id], t = E.totals();
    if (owned(id)) return true;
    let fromSavings = 0;
    if (t.coins < b.price) { fromSavings = b.price - t.coins; if (t.bank < fromSavings) { K.say(`It costs ${fmt(b.price)} Bloom Coins. You have ${fmt(t.coins)} in your wallet and ${fmt(t.bank)} in savings.`); return false; } }
    if (fromSavings && !(await E.bank(-fromSavings))) { K.say('Could not take that from savings.'); return false; }
    const ok = await E.charge(`own-${id}`, b.price, `Bought ${b.name}`, 'business');
    if (!ok) { K.say('Not enough Bloom Coins.'); return false; }
    await S().set('biz/' + id, { owned: true, by: role(), at: Date.now(), open: false, stock: {}, till: 0, sold: 0, collected: 0, t: Date.now() });
    E.earn('business', { id: `own-love-${id}`, force: true, love: 50, xp: 50, note: `We own ${b.name}!` });
    K.heartsAtMe(6);
    K.say(`${b.name} is yours! Stock the shelves, then turn the sign to Open.`);
    return true;
  }
  function openBuy(id, K) {
    const b = BIZ[id], t = E.totals();
    const body = UWB.panel.open(id === 'lotS' ? 'Corner lot for sale' : 'Special Delicakes for sale');
    body.append(mk('p', 'empty', id === 'lotS' ? `The corner lot at the end of Blossom Avenue, with a little shop ready to become Sweet Scoops, an ice cream parlour you run together. ${fmt(b.price)} Bloom Coins.` : `The storefront you've been dreaming about. Buy it, and Special Delicakes becomes a real bakery you run together. ${fmt(b.price)} Bloom Coins.`));
    body.append(mk('p', 'empty', `How it works: ${b.noun} stock from your pantry ingredients, turn the sign to Open, and neighbours buy from you during opening hours (${b.hours[0]}:00 to ${b.hours[1]}:00), even while you're away. Collect your earnings from the till.`));
    body.append(mk('p', 'empty', `Wallet ${fmt(t.coins)} · Savings ${fmt(t.bank)}. ${t.coins < b.price ? (t.coins + t.bank >= b.price ? 'The rest will come from your savings.' : 'Not enough yet: keep saving!') : ''}`));
    const go = btn(`Buy it · ${fmt(b.price)}`, '', async () => { go.disabled = true; if (await buy(id, K)) { UWB.panel.close(); K.bizChanged(); } else go.disabled = false; });
    go.disabled = t.coins + t.bank < b.price;
    body.append(go);
  }

  // ---------- running it ----------
  async function openManage(K, id) {
    const b = BIZ[id];
    if (!owned(id)) return openBuy(id, K);
    const d = await sync(id);
    const t = E.totals();
    const body = UWB.panel.open(b.name);
    const status = d.open ? (isOpenNow(id) ? 'Open: customers are coming in.' : `Open sign is on; customers come between ${b.hours[0]}:00 and ${b.hours[1]}:00.`) : 'Closed.';
    body.append(mk('p', 'badge', status));
    body.append(mk('p', 'empty', `Sold today: ${d.today && d.today.day === dayKey() ? d.today.n : 0} · all time: ${d.sold || 0}. Stock on the shelves: ${stockTotal(d)}.`));
    const tr = mk('div', 'row');
    const col = btn(`Collect the till · ${fmt(d.till || 0)}`, '', async () => {
      col.disabled = true;
      const cur = await sync(id); const amt = cur.till || 0; if (amt <= 0) return;
      const n = (cur.collected || 0) + 1;
      await E.credit(`biz-${id}-${n}`, amt, `Earnings from ${b.name}`, 'business');
      const save = Object.assign({}, cur, { till: 0, collected: n }); delete save.id;
      await S().set('biz/' + id, save); docs[id] = Object.assign({ id }, save);
      K.heartsAtMe(2); K.say(`+${fmt(amt)} Bloom Coins from ${b.name}.`);
      setTimeout(() => openManage(K, id), 250);
    });
    col.disabled = !(d.till > 0);
    const sign = btn(d.open ? 'Turn the sign to Closed' : 'Turn the sign to Open', 'ghost', async () => {
      const cur = await sync(id), save = Object.assign({}, cur, { open: !cur.open, t: Date.now() }); delete save.id;
      await S().set('biz/' + id, save); docs[id] = Object.assign({ id }, save);
      K.say(save.open ? `${b.name} is open!` : `${b.name} is closed for now.`); K.bizChanged(); setTimeout(() => openManage(K, id), 250);
    });
    tr.append(col, sign); body.append(tr);
    body.append(mk('h4', '', b.noun === 'bake' ? 'Bake for the shop' : 'Churn for the shop'));
    const ul = mk('ul', 'plist');
    Object.entries(b.products).forEach(([k, p]) => {
      const li = mk('li'), nm = mk('span', '', `${p.name}`);
      nm.append(mk('small', '', ` · makes ${p.makes}, sells for ${p.price} each · needs ${Object.entries(p.need).map(([i, n]) => `${n} ${(E.ITEMS[i] || { name: i }).name.toLowerCase()}`).join(', ')}`));
      li.append(nm, mk('b', '', `${(d.stock || {})[k] || 0}`));
      const can = E.have(p.need);
      const mkb = btn(b.noun === 'bake' ? 'Bake' : 'Churn', 'tiny', async () => {
        mkb.disabled = true;
        if (!(await E.use(p.need, `${b.noun === 'bake' ? 'Baked' : 'Churned'} ${p.name.toLowerCase()} for ${b.name}`, 'business'))) { K.say('Missing ingredients. Bloom Mart or the farm stand has them.'); return; }
        const cur = await sync(id), stock = Object.assign({}, cur.stock || {}); stock[k] = (stock[k] || 0) + p.makes;
        const save = Object.assign({}, cur, { stock }); delete save.id;
        await S().set('biz/' + id, save); docs[id] = Object.assign({ id }, save);
        E.earn('bizmake', { xp: 10, note: `Made ${p.name.toLowerCase()}` });
        K.sparkleMe(); K.say(`${p.makes} ${p.name.toLowerCase()} on the shelves.`); K.bizChanged();
        setTimeout(() => openManage(K, id), 250);
      });
      mkb.disabled = !can;
      li.append(mkb); ul.append(li);
    });
    body.append(ul);
    body.append(mk('p', 'empty', `Customers buy about ${b.rate} pieces an hour while the sign says Open during business hours. Earnings stay in the till (shared by both of you) until one of you collects them.`));
    if (t.coins < 0) body.append(mk('p', 'empty', ''));
  }

  // ---------- what the shops look like when they're yours ----------
  function displayCase(out, id, x0, y0, x1, y1) {
    const d = docs[id] || {}, b = BIZ[id];
    let s = box(x0, y0, x1, y1, 0, 30, '#f3e1cf', { top: '#fff8f2' }) + box(x0 + 0.05, y0 + 0.05, x1 - 0.05, y1 - 0.05, 30, 22, '#dff3fb', { top: '#eef9fd' });
    const items = []; Object.entries(d.stock || {}).forEach(([k, n]) => { for (let i = 0; i < Math.min(n, 4); i++) items.push(b.products[k]); });
    items.slice(0, 8).forEach((p, i) => { s += at(x0 + 0.4 + (i % 8) * ((x1 - x0 - 0.6) / 8), (y0 + y1) / 2, 34, UWB.places.dishSVG({ art: p.art, c: p.c })); });
    if (!items.length) s += at((x0 + x1) / 2, (y0 + y1) / 2, 40, '<text text-anchor="middle" font-size="9" fill="#9b8aa8">empty shelves</text>');
    out.push({ id: id + 'Case', x0, y0, x1, y1, svg: s, kind: 'town', block: true, tap: 'shop:counter' });
  }
  function openSign(out, id, x, y, R) {
    const d = docs[id] || {};
    out.push({ id: id + 'OpenSign', x0: x, y0: R.y0, x1: x + 1.2, y1: R.y0 + 0.06, kind: 'town', tap: 'shop:counter',
      svg: UWB.places.wallArt(R, x, x + 1.2, 54, 76, UWB.places.onWall(R, x + 0.05, x + 1.15, 56, 74, 60, 18, `<rect width="60" height="18" rx="4" fill="${d.open ? '#a8e6cf' : '#ffd6e3'}"/><text x="30" y="13" text-anchor="middle" font-size="11" font-weight="800" fill="#6b5878">${d.open ? 'OPEN' : 'CLOSED'}</text>`)) });
  }

  // the corner lot's shop (its own interior; locked until you buy the lot)
  const SCOOPS_R = { x0: 202, y0: 86, x1: 214, y1: 96 };
  SH.register({
    id: 'lotS', name: 'Sweet Scoops', clerk: null, R: SCOOPS_R, wall: '#fff0f6', floor: ['#fffaf5', '#ffe9f1'], signCol: '#ff8fa3', pets: true,
    welcome: 'Sweet Scoops! Your own little ice cream parlour.',
    locked: () => !owned('lotS'),
    counter: { get label() { return 'Run Sweet Scoops'; }, icon: 'coin', run: K => openManage(K, 'lotS') },
    pieces(out) {
      const R = SCOOPS_R;
      displayCase(out, 'lotS', R.x0 + 1.0, R.y0 + 0.3, R.x0 + 6.0, R.y0 + 1.1);
      openSign(out, 'lotS', R.x0 + 7.0, R.y0, R);
      [[R.x0 + 1.4, R.y0 + 4.6], [R.x0 + 4.6, R.y0 + 4.6], [R.x0 + 1.4, R.y0 + 7.6]].forEach(([x, y], i) => UWB.places.tableFor2(out, { id: 'lotS', chair: '#ff8fa3' }, i, x, y, '#ffffff'));
      const it = CAT.BY_ID.plantFlower; if (it) { const [w, dd] = CAT.size(it, 0); out.push({ id: 'lotSPlant', x0: R.x1 - 1.4, y0: R.y0 + 0.3, x1: R.x1 - 1.4 + w, y1: R.y0 + 0.3 + dd, svg: CAT.draw(it, R.x1 - 1.4, R.y0 + 0.3, 0, 0, { on: true }), kind: 'town', block: true }); }
      Object.keys(UWB.places.SEATS_OLD).forEach(k => { if (k.startsWith('eat:lotS:')) UWB.places.SEATS[k] = UWB.places.SEATS_OLD[k]; });
    },
    acts: K => [0, 1, 2].map(i => ({ id: `eat:lotS:${i}`, at: UWB.places.SEATS_OLD[`eat:lotS:${i}`] ? UWB.places.SEATS_OLD[`eat:lotS:${i}`].stand : { x: 0, y: 0 }, r: 0.9, icon: 'heart', label: 'Sit and share a sundae', run: () => K.sitHere(`eat:lotS:${i}`, true) }))
  });

  // refresh how the buildings look outside when ownership or the open sign changes
  function applyExteriors() {
    const dk = T.BY.delicakes, ls = T.BY.lotS;
    if (dk) dk.status = owned('delicakes') ? (docs.delicakes.open ? 'open' : 'closed') : 'soon';
    if (ls) {
      if (owned('lotS')) Object.assign(ls, { kind: 'shop', short: 'Sweet Scoops', name: 'Sweet Scoops', sign: 'Sweet Scoops', status: docs.lotS.open ? 'open' : 'closed', wall: '#fff0f6', roof: '#ff8fa3', note: null });
      else Object.assign(ls, { kind: 'lot', short: 'For sale', name: 'Corner lot', sign: 'For Sale', status: 'sale', wall: '#f6efe4', roof: '#d8c8b8', note: 'A corner lot for sale.' });
    }
    if (SH.SHOPS.delicakes) SH.SHOPS.delicakes.welcome = owned('delicakes') ? `Welcome to Special Delicakes, your own bakery! ${docs.delicakes.open ? 'The sign says Open.' : 'The sign says Closed.'} Run the shop at the counter.` : "Special Delicakes, still empty and full of dust sheets. One day this will be your bakery.";
  }
  const sig = () => JSON.stringify(Object.fromEntries(Object.entries(docs).map(([k, d]) => [k, [d.owned, d.open, stockTotal(d)]])));
  function start(K) {
    K0 = K; stop();
    let last = sig();
    un = S().watch('biz', rows => {
      docs = Object.fromEntries(rows.filter(r => r && r.owned && BIZ[r.id]).map(r => [r.id, r]));
      applyExteriors();
      const s = sig(); if (s !== last) { last = s; K.bizChanged(); }
    });
  }
  function stop() { if (un) un(); un = null; }
  async function tick() { for (const id of Object.keys(docs)) if (docs[id].open) await sync(id); }

  return { BIZ, owned, openBuy, openManage, displayCase, openSign, start, stop, tick, simulate, openHours, doc: id => docs[id], applyExteriors };
})();
