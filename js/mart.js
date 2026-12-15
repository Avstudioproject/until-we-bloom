// Bloom Mart: a grocery store you walk into. Its inside is its own little area of the shared world
// (off to the east, past the edge of town), joined to the front door on Blossom Avenue.
window.UWB = window.UWB || {};

UWB.mart = (() => {
  const I = UWB.iso, HS = UWB.house, E = UWB.econ;
  const { P, pt, poly, box, shade } = I;
  const OUT = I.OUT;
  const f1 = n => n.toFixed(1);
  const fmt = n => Math.round(n).toLocaleString();
  const S = () => UWB.store;
  const role = () => (UWB.me && UWB.me.get()) || 'you';

  // ---------- where it is ----------
  const R = { x0: 66, y0: 0, x1: 78, y1: 10 };
  HS.BOUNDS.x1 = Math.max(HS.BOUNDS.x1, 80);
  HS.WALKABLE.push([R.x0, R.y0, R.x1, R.y1]);
  const inside = p => p.x >= R.x0 - 0.5 && p.x <= R.x1 + 0.5 && p.y <= R.y1 + 0.5;
  const DOOR_OUT = { x: 36.1, y: 4.3 };
  const DOOR_IN = { x: 77.2, y: 4.3 };

  // ---------- what it sells ----------
  const CATS = {
    produce: { name: 'Fruits & vegetables', items: ['tomato', 'carrot', 'lettuce', 'apple', 'strawberries'], color: '#a8d5a2' },
    meat: { name: 'Meat & seafood', items: ['chicken', 'salmon'], color: '#f6b8a8' },
    dairy: { name: 'Eggs & dairy', items: ['eggs', 'milk', 'butter', 'cheese', 'cream'], color: '#fff3c4' },
    bakery: { name: 'Bread & pastries', items: ['bread', 'croissant'], color: '#f3cf9e' },
    grains: { name: 'Rice & pasta', items: ['rice', 'pasta'], color: '#ffe9b8' },
    baking: { name: 'Baking', items: ['flour', 'sugar', 'chocolate', 'vanilla'], color: '#fde0ea' },
    drinks: { name: 'Coffee & beverages', items: ['coffee', 'tea', 'cocoa', 'soda'], color: '#d9c2a8' },
    frozen: { name: 'Ice cream & desserts', items: ['icecream'], color: '#dcebfb' },
    snacks: { name: 'Snacks & chocolates', items: ['popcorn', 'chips', 'candy'], color: '#ffd27f' },
    pets: { name: 'Pet food & supplies', items: ['kibble', 'treats'], color: '#c9e7d6' },
    home: { name: 'Household', items: ['soap'], color: '#e6dcfa' }
  };
  // Where each section is shopped from, inside the store.
  const STATIONS = [
    { cat: 'dairy', at: { x: 69.3, y: 1.6 } }, { cat: 'frozen', at: { x: 72.9, y: 1.6 } }, { cat: 'bakery', at: { x: 75.3, y: 1.6 } },
    { cat: 'produce', at: { x: 67.9, y: 4.1 } }, { cat: 'meat', at: { x: 67.9, y: 7.4 } },
    { cat: 'grains', at: { x: 70.5, y: 2.4 } }, { cat: 'baking', at: { x: 69.6, y: 4.4 } }, { cat: 'snacks', at: { x: 72.6, y: 5.0 } },
    { cat: 'drinks', at: { x: 69.6, y: 6.9 } }, { cat: 'pets', at: { x: 72.6, y: 7.5 } }, { cat: 'home', at: { x: 70.6, y: 9.3 } }
  ];
  const CHECKOUT = { x: 76.2, y: 9.1 }, CASHIER = { x: 76.2, y: 6.9 }, CARTS = { x: 76.2, y: 3.2 };

  // Three items are 25% off each week.
  function weekKey() { const d = new Date(); const s = new Date(d.getFullYear(), d.getMonth(), d.getDate()); s.setDate(s.getDate() - ((s.getDay() + 6) % 7)); return s.getTime(); }
  function deals() {
    const all = Object.values(CATS).flatMap(c => c.items);
    let seed = Math.floor(weekKey() / 864e5) * 7919;
    const out = new Set();
    while (out.size < 3) { seed = (seed * 9301 + 49297) % 233280; out.add(all[Math.floor(seed / 233280 * all.length)]); }
    return out;
  }
  const priceOf = id => { const base = E.ITEMS[id].price; return deals().has(id) ? Math.max(1, Math.round(base * 0.75)) : base; };

  // ---------- drawing the inside ----------
  function groundSVG() {
    let s = '';
    for (let x = R.x0; x < R.x1; x++) for (let y = R.y0; y < R.y1; y++) s += poly([pt(x, y), pt(x + 1, y), pt(x + 1, y + 1), pt(x, y + 1)], (x + y) % 2 ? '#fbfdf9' : '#e8f5ec', 'stroke="#ffffff" stroke-width=".8"');
    // back walls with the shop's name
    s += poly([pt(R.x0, 0, 0), pt(R.x1, 0, 0), pt(R.x1, 0, 112), pt(R.x0, 0, 112)], '#dff1e6') + poly([pt(R.x0, 0, 0), pt(R.x1, 0, 0), pt(R.x1, 0, 30), pt(R.x0, 0, 30)], '#cde9d6');
    s += poly([pt(R.x0, R.y0, 0), pt(R.x0, R.y1, 0), pt(R.x0, R.y1, 112), pt(R.x0, R.y0, 112)], '#d3ead9') + poly([pt(R.x0, R.y0, 0), pt(R.x0, R.y1, 0), pt(R.x0, R.y1, 30), pt(R.x0, R.y0, 30)], '#c2e0cb');
    for (let x = R.x0 + 0.5; x < R.x1; x += 1) s += poly([pt(x, 0, 96), pt(x + 0.5, 0, 96), pt(x + 0.5, 0, 112), pt(x, 0, 112)], x % 2 < 1 ? '#ffb3c6' : '#fff', 'stroke-opacity="0"');
    const sg = P((R.x0 + R.x1) / 2 - 1, 0.02, 80);
    s += `<g transform="translate(${f1(sg[0])},${f1(sg[1])})"><rect x="-58" y="-15" width="116" height="28" rx="12" fill="#fff8f2" stroke="${OUT}" stroke-width="1.6"/><text y="5" text-anchor="middle" font-size="16" font-weight="800" fill="#5f9f72" font-family="Fredoka,Nunito,sans-serif">Bloom Mart</text></g>`;
    // section signs hanging over the shelves
    STATIONS.forEach(st => { const c = CATS[st.cat]; const p = P(st.at.x, st.at.y, 118); s += `<g transform="translate(${f1(p[0])},${f1(p[1])})"><path d="M-18,-26 V-14 M18,-26 V-14" stroke="#b9a6c9" stroke-width="1"/><rect x="${f1(-(c.name.length * 2.6 + 8))}" y="-14" width="${f1(c.name.length * 5.2 + 16)}" height="15" rx="6" fill="${c.color}" stroke="${OUT}" stroke-width="1.1"/><text y="-3" text-anchor="middle" font-size="8.5" font-weight="700" fill="#5c4d6e" font-family="Fredoka,Nunito,sans-serif">${c.name}</text></g>`; });
    // doormat
    s += poly([pt(76.6, 3.6), pt(78, 3.6), pt(78, 5), pt(76.6, 5)], '#ffd1dc', 'stroke-opacity="0"');
    return s;
  }
  // a shelf full of little products
  function shelf(x0, y0, x1, y1, h, catA, catB) {
    let s = box(x0, y0, x1, y1, 0, h, '#fffaf4', { top: '#f3ebe4' });
    [catA, catB].forEach((cat, side) => {
      if (!cat) return;
      const items = CATS[cat].items, y = side ? y1 + 0.005 : y0;
      if (side === 0) return; // the far side isn't visible from here
      [12, 30, 48].forEach((z, row) => {
        s += `<path d="M${pt(x0, y, z)} L${pt(x1, y, z)}" stroke="#e3d6dc" stroke-width="1.6"/>`;
        for (let x = x0 + 0.15; x < x1 - 0.1; x += 0.3) {
          const it = items[Math.floor((x - x0) / 0.9 + row) % items.length];
          const c = ITEM_COL[it] || CATS[cat].color;
          s += poly([pt(x, y, z + 1), pt(x + 0.22, y, z + 1), pt(x + 0.22, y, z + 12 + (Math.round(x * 10) % 3) * 2), pt(x, y, z + 12 + (Math.round(x * 10) % 3) * 2)], c, 'stroke-width=".7"');
        }
      });
    });
    return s;
  }
  const ITEM_COL = { tomato: '#ff8f8f', carrot: '#ffb36b', lettuce: '#a8d5a2', apple: '#ff9a9a', strawberries: '#ff6f8f', chicken: '#f6d2bd', salmon: '#ffab91', eggs: '#fff6e0', milk: '#ffffff', butter: '#fff1a8', cheese: '#ffd27f', cream: '#fffaf0', bread: '#e9b27a', croissant: '#f3c27a', rice: '#fffaf0', pasta: '#ffe08a', flour: '#fff8ee', sugar: '#ffffff', chocolate: '#9a6b52', vanilla: '#f6e6c4', coffee: '#8a5a44', tea: '#bfe3a8', cocoa: '#b98a6a', soda: '#ffc6a8', icecream: '#ffd1dc', popcorn: '#fff3c4', chips: '#ffd27f', candy: '#f7a8c4', kibble: '#c9a27e', treats: '#e9c39b', soap: '#c7b3f0' };
  function fridgeRow(x0, x1, cat) {
    let s = box(x0, 0.15, x1, 1.0, 0, 92, '#e9f4fb', { top: '#d7e7f2' });
    s += poly([pt(x0 + 0.05, 1.005, 6), pt(x1 - 0.05, 1.005, 6), pt(x1 - 0.05, 1.005, 86), pt(x0 + 0.05, 1.005, 86)], '#cfe8f7', 'opacity=".55"');
    const items = CATS[cat].items;
    [14, 36, 58].forEach((z, row) => { for (let x = x0 + 0.15; x < x1 - 0.1; x += 0.28) s += poly([pt(x, 1.0, z), pt(x + 0.2, 1.0, z), pt(x + 0.2, 1.0, z + 14), pt(x, 1.0, z + 14)], ITEM_COL[items[Math.floor((x - x0) / 0.6 + row) % items.length]] || '#fff', 'stroke-width=".7"'); });
    for (let x = x0; x < x1 - 0.05; x += 1.2) s += `<path d="M${pt(x, 1.01, 6)} L${pt(x, 1.01, 86)}" stroke="#ffffff" stroke-width="2"/>`;
    return s;
  }
  function crates(x0, y0, x1, y1, cat) {
    let s = box(x0, y0, x1, y1, 0, 24, '#e9c39b');
    const items = CATS[cat].items;
    for (let y = y0 + 0.2; y < y1 - 0.1; y += 0.32) for (let x = x0 + 0.2; x < x1 - 0.1; x += 0.3) { const p = P(x, y, 26); s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="4.2" fill="${ITEM_COL[items[Math.floor(y * 3 + x * 2) % items.length]]}" stroke="${OUT}" stroke-width=".8"/>`; }
    return s;
  }
  function counter() {
    let s = box(75.2, 7.5, 77.4, 8.4, 0, 36, '#ffd1dc', { top: '#fff8f2' });
    s += box(76.6, 7.6, 77.2, 8.1, 36, 18, '#c7b3f0') + box(75.4, 7.6, 76.4, 8.3, 36.2, 2, '#3e3450');
    return s;
  }
  function carts(n) {
    let s = '';
    for (let i = 0; i < n; i++) { const p = P(75.9 + i * 0.12, 1.9 + i * 0.12, 0); s += `<g transform="translate(${f1(p[0])},${f1(p[1])})">${cartSVG(0, '#8fcfa5')}</g>`; }
    return s;
  }
  function cartSVG(items, col = '#8fcfa5') {
    let fill = '';
    const cols = ['#ff8f8f', '#ffd27f', '#a8d5a2', '#9fc8f0', '#f7a8c4'];
    for (let i = 0; i < Math.min(items, 8); i++) fill += `<circle cx="${-7 + (i % 4) * 5}" cy="${-22 - Math.floor(i / 4) * 4}" r="3.2" fill="${cols[i % 5]}" stroke="${OUT}" stroke-width=".7"/>`;
    return `<path d="M-14,-24 L12,-24 L9,-10 L-11,-10Z" fill="#fff" fill-opacity=".85" stroke="${col}" stroke-width="2"/>${fill}<path d="M-14,-24 L-18,-30 H-22" fill="none" stroke="${OUT}" stroke-width="1.6"/><circle cx="-8" cy="-5" r="2.6" fill="${OUT}"/><circle cx="6" cy="-5" r="2.6" fill="${OUT}"/>`;
  }
  function lowWalls() {
    let s = '';
    s += box(R.x0, R.y1 - 0.1, R.x1, R.y1 + 0.1, 0, 24, '#ffffff', { top: '#8fcfa5' });
    return s;
  }
  function pieces() {
    const out = [];
    const add = (id, x0, y0, x1, y1, svg, o = {}) => out.push(Object.assign({ id, x0, y0, x1, y1, svg, kind: 'town' }, o));
    add('mFridge1', 66.8, 0.15, 71.6, 1.0, fridgeRow(66.8, 71.6, 'dairy'), { block: true, tap: 'mart:dairy' });
    add('mFreezer', 71.8, 0.15, 74.0, 1.0, fridgeRow(71.8, 74.0, 'frozen'), { block: true, tap: 'mart:frozen' });
    add('mBakery', 74.2, 0.15, 76.4, 1.0, box(74.2, 0.15, 76.4, 1.0, 0, 40, '#f6e3c8', { top: '#fff8f2' }) + crates(74.3, 0.25, 76.3, 0.95, 'bakery').replace(/^[^<]*/, ''), { block: true, tap: 'mart:bakery' });
    add('mProduce', 66.2, 2.4, 67.3, 5.6, crates(66.2, 2.4, 67.3, 5.6, 'produce'), { block: true, tap: 'mart:produce' });
    add('mMeat', 66.2, 6.2, 67.3, 8.6, box(66.2, 6.2, 67.3, 8.6, 0, 36, '#fdeae4', { top: '#e9f4fb' }) + crates(66.3, 6.3, 67.2, 8.5, 'meat').replace(/^[^<]*/, ''), { block: true, tap: 'mart:meat' });
    add('mShelfA', 68.6, 3.0, 73.4, 3.7, shelf(68.6, 3.0, 73.4, 3.7, 62, 'grains', 'baking'), { block: true, tap: 'mart:baking' });
    add('mShelfB', 68.6, 5.6, 73.4, 6.3, shelf(68.6, 5.6, 73.4, 6.3, 62, 'snacks', 'drinks'), { block: true, tap: 'mart:drinks' });
    add('mShelfC', 68.6, 8.0, 73.4, 8.7, shelf(68.6, 8.0, 73.4, 8.7, 62, 'pets', 'home'), { block: true, tap: 'mart:home' });
    add('mCounter', 75.2, 7.5, 77.4, 8.4, counter(), { block: true, tap: 'mart:checkout' });
    add('mCarts', 75.6, 1.6, 76.8, 2.6, carts(3), { block: true, tap: 'mart:carts' });
    add('mFront', R.x0, R.y1 - 0.1, R.x1, R.y1 + 0.1, lowWalls(), { block: true });
    add('mSideA', R.x1 - 0.1, R.y0, R.x1 + 0.1, 3.6, box(R.x1 - 0.1, R.y0, R.x1 + 0.1, 3.6, 0, 24, '#ffffff', { top: '#8fcfa5' }), { block: true });
    add('mSideB', R.x1 - 0.1, 5.0, R.x1 + 0.1, R.y1, box(R.x1 - 0.1, 5.0, R.x1 + 0.1, R.y1, 0, 24, '#ffffff', { top: '#8fcfa5' }), { block: true });
    add('mDoor', R.x1 - 0.05, 3.6, R.x1 + 0.05, 5.0, `<g class="mdoor">${poly([pt(R.x1, 3.6, 0), pt(R.x1, 5.0, 0), pt(R.x1, 5.0, 60), pt(R.x1, 3.6, 60)], '#cfe8f7', `opacity=".5" stroke="${OUT}" stroke-width="1.2"`)}</g>`, { tap: 'mart:exit' });
    return out;
  }

  // ---------- the shared cart ----------
  let cart = { items: {}, v: 0, created: 0 };
  let un = null;
  const listeners = [];
  function start() {
    if (un) return;
    un = S().watchDoc('mart/cart', d => {
      cart = d && d.items ? { items: Object.fromEntries(Object.entries(d.items).filter(([k, v]) => E.ITEMS[k] && v > 0)), v: Number(d.v) || 0, created: Number(d.created) || 0, by: d.by } : { items: {}, v: 0, created: 0 };
      listeners.forEach(f => f(cart));
    });
  }
  function stop() { if (un) un(); un = null; }
  const onCart = f => { listeners.push(f); return () => { const i = listeners.indexOf(f); if (i >= 0) listeners.splice(i, 1); }; };
  const count = () => Object.values(cart.items).reduce((a, b) => a + b, 0);
  const total = () => Object.entries(cart.items).reduce((a, [k, q]) => a + priceOf(k) * q, 0);
  function setQty(id, q) {
    const items = Object.assign({}, cart.items);
    if (q > 0) items[id] = Math.min(20, q); else delete items[id];
    const next = { items, v: cart.v + 1, created: cart.created || Date.now(), by: role() };
    cart = next; listeners.forEach(f => f(cart));
    return S().set('mart/cart', next);
  }
  async function pay() {
    const lines = Object.entries(cart.items);
    if (!lines.length) return { ok: false, reason: 'Your cart is empty.' };
    const sum = total();
    const id = `mart-${cart.created || 0}-${cart.v}`;
    const ok = await E.checkout(id, sum, Object.fromEntries(lines), `Bloom Mart groceries (${count()} items)`);
    if (!ok) return { ok: false, reason: `That comes to ${fmt(sum)} Bloom Coins. You have ${fmt(E.totals().coins)}.` };
    const receipt = { lines: lines.map(([k, q]) => ({ id: k, name: E.ITEMS[k].name, qty: q, each: priceOf(k), deal: deals().has(k) })), total: sum, by: role(), at: Date.now() };
    await S().set('receipts/' + id, receipt);
    await S().set('mart/cart', { items: {}, v: 0, created: Date.now(), by: role() });
    return { ok: true, receipt };
  }

  return { R, inside, DOOR_OUT, DOOR_IN, CATS, STATIONS, CHECKOUT, CASHIER, CARTS, deals, priceOf, groundSVG, pieces, cartSVG, start, stop, onCart, cart: () => cart, count, total, setQty, pay };
})();
