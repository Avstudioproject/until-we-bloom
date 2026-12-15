// Cozy Corner (furniture showroom) and Bloom Boutique (clothes), plus the home wardrobe.
// Like Bloom Mart, each shop's inside is its own little area of the shared world, joined to its front door.
window.UWB = window.UWB || {};

UWB.shops = (() => {
  const I = UWB.iso, HS = UWB.house, E = UWB.econ, CAT = UWB.catalog, T = UWB.town;
  const { P, pt, poly, box, shade } = I;
  const OUT = I.OUT;
  const S = () => UWB.store;
  const C = () => UWB.config;
  const ICON = (n, s) => UWB.icons.svg(n, s);
  const f1 = n => n.toFixed(1);
  const fmt = n => Math.round(n).toLocaleString();
  const role = () => (UWB.me && UWB.me.get()) || 'you';
  const other = () => (role() === 'you' ? 'her' : 'you');
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (text, cls, f) => { const b = mk('button', cls || '', text); b.type = 'button'; b.addEventListener('click', f); return b; };
  const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

  // ---------- the two shops ----------
  const SHOPS = {
    cozy: { id: 'cozy', name: 'Cozy Corner', clerk: 'ivy', R: { x0: 92, y0: 0, x1: 104, y1: 10 }, wall: '#fbeee0', floor: ['#f6ecdf', '#efe1cf'], signCol: '#c98a5a' },
    boutique: { id: 'boutique', name: 'Bloom Boutique', clerk: 'coco', R: { x0: 118, y0: 30, x1: 130, y1: 40 }, wall: '#fde4ec', floor: ['#fff6fa', '#f3e6f8'], signCol: '#c86b8f' }
  };
  function setup(sh) {
    HS.BOUNDS.x1 = Math.max(HS.BOUNDS.x1, sh.R.x1 + 2);
    HS.WALKABLE.push([sh.R.x0, sh.R.y0, sh.R.x1, sh.R.y1]);
    sh.DOOR_IN = { x: sh.R.x1 - 0.8, y: sh.R.y0 + 4.3 };
    sh.DOOR_OUT = sh.doorOut || T.doorSpot(T.BY[sh.id]);
    sh.COUNTER = { x: sh.R.x1 - 1.8, y: sh.R.y0 + 9.1 };
  }
  Object.values(SHOPS).forEach(setup);
  // more shops (the flower shop and pet shop) register themselves with their own pieces and actions
  function register(sh) { SHOPS[sh.id] = sh; setup(sh); }
  const insideId = p => Object.values(SHOPS).find(sh => p.x >= sh.R.x0 - 0.5 && p.x <= sh.R.x1 + 0.5 && p.y >= sh.R.y0 - 0.5 && p.y <= sh.R.y1 + 0.5)?.id || null;

  // ---------- interiors ----------
  function room(sh) {
    const R = sh.R;
    let s = '';
    for (let x = R.x0; x < R.x1; x++) for (let y = R.y0; y < R.y1; y++) s += poly([pt(x, y), pt(x + 1, y), pt(x + 1, y + 1), pt(x, y + 1)], sh.floor[(x + y) % 2], 'stroke="#ffffff" stroke-width=".6"');
    const Y = R.y0;
    s += poly([pt(R.x0, Y, 0), pt(R.x1, Y, 0), pt(R.x1, Y, 112), pt(R.x0, Y, 112)], sh.wall) + poly([pt(R.x0, Y, 0), pt(R.x1, Y, 0), pt(R.x1, Y, 30), pt(R.x0, Y, 30)], shade(sh.wall, -0.05));
    s += poly([pt(R.x0, R.y0, 0), pt(R.x0, R.y1, 0), pt(R.x0, R.y1, 112), pt(R.x0, R.y0, 112)], shade(sh.wall, -0.03)) + poly([pt(R.x0, R.y0, 0), pt(R.x0, R.y1, 0), pt(R.x0, R.y1, 30), pt(R.x0, R.y0, 30)], shade(sh.wall, -0.08));
    for (let x = R.x0 + 0.4; x < R.x1 - 0.5; x += 1.6) { const p = P(x, Y + 0.02, 100); s += `<g transform="translate(${f1(p[0])},${f1(p[1])})"><path d="M0,0 V8" stroke="#b9a6c9"/><circle cy="12" r="5" fill="#fff6c9" opacity=".9"/></g>`; }
    const sg = P((R.x0 + R.x1) / 2 - 1, Y + 0.02, 82), w = sh.name.length * 8 + 24;
    s += `<g transform="translate(${f1(sg[0])},${f1(sg[1])})"><rect x="${-w / 2}" y="-15" width="${w}" height="28" rx="12" fill="#fff8f2" stroke="${OUT}" stroke-width="1.6"/><text y="5" text-anchor="middle" font-size="15" font-weight="800" fill="${sh.signCol}" font-family="Fredoka,Nunito,sans-serif">${sh.name}</text></g>`;
    s += poly([pt(R.x1 - 1.4, Y + 3.6), pt(R.x1, Y + 3.6), pt(R.x1, Y + 5), pt(R.x1 - 1.4, Y + 5)], '#ffd1dc', 'stroke-opacity="0"');
    return s;
  }
  function shell(sh, out) {
    const R = sh.R, Y = R.y0, add = (id, x0, y0, x1, y1, svg, o = {}) => out.push(Object.assign({ id: sh.id + id, x0, y0, x1, y1, svg, kind: 'town' }, o));
    add('Front', R.x0, R.y1 - 0.1, R.x1, R.y1 + 0.1, box(R.x0, R.y1 - 0.1, R.x1, R.y1 + 0.1, 0, 24, '#ffffff', { top: sh.signCol }), { block: true });
    add('SideA', R.x1 - 0.1, Y, R.x1 + 0.1, Y + 3.6, box(R.x1 - 0.1, Y, R.x1 + 0.1, Y + 3.6, 0, 24, '#ffffff', { top: sh.signCol }), { block: true });
    add('SideB', R.x1 - 0.1, Y + 5.0, R.x1 + 0.1, R.y1, box(R.x1 - 0.1, Y + 5.0, R.x1 + 0.1, R.y1, 0, 24, '#ffffff', { top: sh.signCol }), { block: true });
    add('Door', R.x1 - 0.05, Y + 3.6, R.x1 + 0.05, Y + 5.0, poly([pt(R.x1, Y + 3.6, 0), pt(R.x1, Y + 5.0, 0), pt(R.x1, Y + 5.0, 60), pt(R.x1, Y + 3.6, 60)], '#cfe8f7', `opacity=".5" stroke="${OUT}" stroke-width="1.2"`), { tap: 'shop:exit' });
    if (sh.noCounter) return;
    const cx0 = R.x1 - 3.4, cx1 = R.x1 - 0.8;
    add('Counter', cx0, Y + 7.5, cx1, Y + 8.4, box(cx0, Y + 7.5, cx1, Y + 8.4, 0, 36, sh.wall, { top: '#fff8f2' }) + box(cx1 - 0.7, Y + 7.6, cx1 - 0.2, Y + 8.1, 36, 16, '#c7b3f0'), { block: true, tap: 'shop:counter' });
  }

  // Cozy Corner: three little display rooms built from the real catalog.
  const DISPLAYS = [
    { item: 'bedStrawberry', x: 93.2, y: 0.4, rot: 0 }, { item: 'nightstandSakura', x: 95.9, y: 0.4, rot: 0 }, { item: 'rugStrawberry', x: 93.5, y: 3.6, rot: 0 }, { item: 'plushBunny', x: 96.0, y: 1.2, rot: 0, z: 30 },
    { item: 'sofaCloud', x: 98.0, y: 0.4, rot: 0 }, { item: 'coffeeRound', x: 98.9, y: 2.2, rot: 0 }, { item: 'floorLamp', x: 101.2, y: 0.5, rot: 0 }, { item: 'plantBig', x: 101.9, y: 0.5, rot: 0 },
    { item: 'table4', x: 93.2, y: 6.4, rot: 0 }, { item: 'chairHeart', x: 93.6, y: 7.9, rot: 2 }, { item: 'chairHeart', x: 94.6, y: 7.9, rot: 2 }, { item: 'vase', x: 94.1, y: 6.8, rot: 0, z: 38 },
    { item: 'swing', x: 96.6, y: 6.2, rot: 0 }, { item: 'heartArch', x: 98.9, y: 6.4, rot: 0 }
  ];
  function cozyPieces(out) {
    const sh = SHOPS.cozy;
    shell(sh, out);
    DISPLAYS.forEach((d, i) => {
      const it = CAT.BY_ID[d.item]; if (!it) return;
      const [w, dd] = CAT.size(it, d.rot);
      let svg = CAT.draw(it, d.x, d.y, d.rot, 0, { on: true });
      if (d.z) svg = `<g transform="translate(0,${-d.z})">${svg}</g>`;
      out.push({ id: 'cozyD' + i, x0: d.x, y0: d.y, x1: d.x + w, y1: d.y + dd, svg, kind: 'town', block: !it.small && !it.flat, tap: 'show:' + i });
    });
    out.push({ id: 'cozyKiosk', x0: 100.0, y0: 6.4, x1: 100.7, y1: 7.0, svg: box(100.0, 6.4, 100.7, 7.0, 0, 30, '#fff8f2') + box(100.05, 6.45, 100.65, 6.6, 30, 26, '#c9d6e3'), kind: 'town', block: true, tap: 'shop:kiosk' });
  }
  function cozyActs(K) {
    const sh = SHOPS.cozy, out = [];
    DISPLAYS.forEach((d, i) => {
      const it = CAT.BY_ID[d.item]; const [w, dd] = CAT.size(it, d.rot);
      out.push({ id: 'show:' + i, at: { x: d.x + w / 2, y: d.y + dd + 0.45 }, r: 0.9, icon: 'heart', label: `Look at the ${it.name.toLowerCase()}`, run: () => openItem(K, d.item) });
    });
    out.push({ id: 'shop:kiosk', at: { x: 100.35, y: 7.5 }, r: 0.9, icon: 'home', label: 'Browse the full catalog', run: () => openKiosk(K) });
    return out.concat(commonActs(K, sh));
  }
  function openItem(K, id, color = 0, where = 'Cozy Corner') {
    const it = CAT.BY_ID[id];
    const body = UWB.panel.open(it.name);
    const th = mk('div', 'bigthumb'); th.innerHTML = CAT.thumb(it, color); body.append(th);
    body.append(mk('p', 'empty', `${CAT.COLLECTIONS[it.col].name} · ${CAT.CATEGORIES[it.cat]}${it.func ? ' · it does something in your home' : ''}`));
    const dots = mk('div', 'dots');
    it.colors.forEach((c, i) => { const d = btn('', 'dot' + (i === color ? ' on' : ''), () => openItem(K, id, i, where)); d.style.background = c; d.title = 'Colour'; dots.append(d); });
    body.append(dots);
    const gl = mk('label', 'bgift'); const cb = mk('input'); cb.type = 'checkbox'; gl.append(cb, document.createTextNode(` Wrap it as a gift for ${C().names[other()]}`)); body.append(gl);
    const row = mk('div', 'row');
    row.append(btn(`Buy & deliver home · ${fmt(it.price)}`, '', async e => {
      e.target.disabled = true;
      const r = await UWB.build.purchase(id, color, { gift: cb.checked, where });
      if (!r.ok) { K.say(r.reason); e.target.disabled = false; return; }
      UWB.panel.close();
      K.say(cb.checked ? `Wrapped and delivered to ${C().names[other()]}'s storage!` : `Delivered! Your ${it.name.toLowerCase()} is waiting in Build Mode, under Owned.`);
      K.hearts(3);
    }));
    row.append(btn('Add to wishlist', 'ghost', () => { S().set('wish/' + id, { by: role(), at: Date.now() }); K.say(`${it.name} is on your wishlist.`); }));
    body.append(row);
    body.append(mk('p', 'empty', `Wallet: ${fmt(E.totals().coins)} Bloom Coins. Same prices and storage as Build Mode.`));
  }
  // a short catalog list for other shops (planters at the flower shop, pet furniture at the pet shop)
  function openList(K, title, ids, where, note) {
    const body = UWB.panel.open(title);
    if (note) body.append(mk('p', 'empty', note));
    const ul = mk('div', 'kiosk');
    ids.map(i => CAT.BY_ID[i]).filter(Boolean).forEach(it => {
      const c = btn('', 'kitem', () => openItem(K, it.id, 0, where));
      c.innerHTML = `<span class="kth">${CAT.thumb(it, 0)}</span>`;
      c.append(mk('span', '', it.name), mk('b', '', fmt(it.price)));
      ul.append(c);
    });
    body.append(ul);
  }
  function openKiosk(K, cat = 'all') {
    const body = UWB.panel.open('Cozy Corner catalog');
    const chips = mk('div', 'bchips');
    [['all', 'All']].concat(Object.entries(CAT.CATEGORIES)).forEach(([k, n]) => chips.append(btn(n, 'chip' + (k === cat ? ' on' : ''), () => openKiosk(K, k))));
    body.append(chips);
    const ul = mk('div', 'kiosk');
    CAT.ITEMS.filter(it => cat === 'all' || it.cat === cat).forEach(it => {
      const c = btn('', 'kitem', () => openItem(K, it.id));
      c.innerHTML = `<span class="kth">${CAT.thumb(it, 0)}</span>`;
      c.append(mk('span', '', it.name), mk('b', '', fmt(it.price)));
      ul.append(c);
    });
    body.append(ul);
  }

  // ---------- Bloom Boutique ----------
  const CLOTHES = [
    { id: 'teeBlush', name: 'Blush tee', rack: 'tops', price: 40, look: { top: '#f7c3d2' } },
    { id: 'teeSky', name: 'Sky tee', rack: 'tops', price: 40, look: { top: '#bfdcf2' } },
    { id: 'teeMint', name: 'Mint tee', rack: 'tops', price: 40, look: { top: '#bfe3d0' } },
    { id: 'teeButter', name: 'Butter tee', rack: 'tops', price: 40, look: { top: '#ffe9a8' } },
    { id: 'hoodieLav', name: 'Lavender hoodie', rack: 'tops', price: 90, look: { top: '#c7b3f0' } },
    { id: 'hoodieNavy', name: 'Navy hoodie', rack: 'tops', price: 90, look: { top: '#3d3550', inner: '#f7c3d2' } },
    { id: 'sweaterCream', name: 'Cream sweater', rack: 'tops', price: 80, look: { top: '#fff3dc' } },
    { id: 'plaidShirt', name: 'Plaid shirt', rack: 'tops', price: 70, look: { top: 'plaid', inner: '#3d3550' } },
    { id: 'cardiganPeach', name: 'Peach cardigan', rack: 'tops', price: 85, look: { top: '#ffd9c2', inner: '#ffffff' } },
    { id: 'jeans', name: 'Jeans', rack: 'bottoms', price: 60, look: { bottom: '#5a6aa3', bottomStyle: 'pants' } },
    { id: 'lilacPants', name: 'Lilac trousers', rack: 'bottoms', price: 60, look: { bottom: '#c7b3f0', bottomStyle: 'pants' } },
    { id: 'creamPants', name: 'Cream trousers', rack: 'bottoms', price: 60, look: { bottom: '#f3e6d0', bottomStyle: 'pants' } },
    { id: 'skirtPink', name: 'Pink skirt', rack: 'bottoms', price: 60, look: { bottom: '#f7a8c4', bottomStyle: 'skirt' } },
    { id: 'skirtNavy', name: 'Pleated navy skirt', rack: 'bottoms', price: 65, look: { bottom: '#4b5a92', bottomStyle: 'skirt' } },
    { id: 'skirtMint', name: 'Mint skirt', rack: 'bottoms', price: 60, look: { bottom: '#bfe3d0', bottomStyle: 'skirt' } },
    { id: 'dressStrawberry', name: 'Strawberry dress', rack: 'bottoms', price: 150, look: { top: '#ff8fa3', inner: '#fff0f3', bottom: '#ff8fa3', bottomStyle: 'skirt' } },
    { id: 'dressLavender', name: 'Lavender dress', rack: 'bottoms', price: 150, look: { top: '#c7b3f0', inner: null, bottom: '#c7b3f0', bottomStyle: 'skirt' } },
    { id: 'sneakers', name: 'White sneakers', rack: 'acc', price: 30, look: { shoes: '#ffffff' } },
    { id: 'boots', name: 'Brown boots', rack: 'acc', price: 50, look: { shoes: '#b08a6a' } },
    { id: 'shoesPink', name: 'Pink shoes', rack: 'acc', price: 40, look: { shoes: '#f7a8c4' } },
    { id: 'bow', name: 'Hair bow', rack: 'acc', price: 25, look: { acc: 'bow', accColor: '#ff8fa3' } },
    { id: 'cap', name: 'Sky cap', rack: 'acc', price: 30, look: { acc: 'cap', accColor: '#9fc8f0' } },
    { id: 'beanie', name: 'Mint beanie', rack: 'acc', price: 35, look: { acc: 'beanie', accColor: '#a8d5a2' } },
    { id: 'flowerClip', name: 'Flower clip', rack: 'acc', price: 30, look: { acc: 'flower', accColor: '#ffd1dc' } },
    { id: 'crown', name: 'Flower crown', rack: 'acc', price: 60, look: { acc: 'crown', accColor: '#f7a8c4' } },
    { id: 'heartClip', name: 'Heart clip', rack: 'acc', price: 20, look: { acc: 'heart', accColor: '#ff8fa3' } },
    { id: 'suitNavy', name: 'Navy suit (formal)', rack: 'special', price: 220, look: { top: '#3d3550', inner: '#ffffff', bottom: '#3d3550', bottomStyle: 'pants', shoes: '#3e3450' } },
    { id: 'gownRose', name: 'Rose gown (formal)', rack: 'special', price: 240, look: { top: '#e8b4bc', inner: null, bottom: '#e8b4bc', bottomStyle: 'skirt' } },
    { id: 'pjStars', name: 'Starry pajamas', rack: 'special', price: 70, look: { top: '#dcebfb', inner: '#fff6c9', bottom: '#dcebfb', bottomStyle: 'pants' } },
    { id: 'beachSet', name: 'Beach day swimwear', rack: 'special', price: 80, look: { top: '#ffd27f', inner: null, bottom: '#9fd0ea', bottomStyle: 'pants' } },
    { id: 'coupleStrawberry', name: 'Matching strawberry tees', rack: 'couple', price: 120, couple: true, look: { top: '#ff8fa3', inner: '#fff0f3' } },
    { id: 'coupleCloud', name: 'Matching cloud hoodies', rack: 'couple', price: 160, couple: true, look: { top: '#dcebfb', inner: '#9fc8f0' } },
    { id: 'coupleBeanie', name: 'Matching pink beanies', rack: 'couple', price: 60, couple: true, look: { acc: 'beanie', accColor: '#ffd1dc' } }
  ];
  const CBY = Object.fromEntries(CLOTHES.map(c => [c.id, c]));
  const RACKS = { tops: 'Tops & sweaters', bottoms: 'Bottoms & dresses', acc: 'Shoes & accessories', special: 'Formal, pajamas & swimwear', couple: 'Couple sets' };
  const RACK_AT = [
    { rack: 'tops', x0: 119.0, y0: 30.4, x1: 121.8, y1: 31.1 }, { rack: 'bottoms', x0: 122.3, y0: 30.4, x1: 125.1, y1: 31.1 },
    { rack: 'acc', x0: 118.3, y0: 32.0, x1: 119.0, y1: 34.8 }, { rack: 'special', x0: 118.3, y0: 35.6, x1: 119.0, y1: 38.4 },
    { rack: 'couple', x0: 121.4, y0: 34.6, x1: 123.8, y1: 35.8 }
  ];
  const FITTING = { x0: 125.6, y0: 30.3, x1: 127.8, y1: 32.3 };
  function rackSVG(r) {
    const items = CLOTHES.filter(c => c.rack === r.rack);
    if (r.rack === 'couple') {
      let s = box(r.x0, r.y0, r.x1, r.y1, 0, 30, '#fff8f2', { top: '#f3ebe4' });
      items.forEach((c, i) => { const p = P(r.x0 + 0.5 + i * 0.7, (r.y0 + r.y1) / 2, 31); const col = c.look.top || c.look.accColor; s += `<g transform="translate(${f1(p[0])},${f1(p[1])})"><ellipse rx="11" ry="5" fill="${col}" stroke="${OUT}" stroke-width="1"/><ellipse cy="-4" rx="11" ry="5" fill="${col}" stroke="${OUT}" stroke-width="1"/><path transform="translate(0,-6) scale(.5)" d="M0,4 l-6,-6 a3.8,3.8 0 0 1 6,-5 a3.8,3.8 0 0 1 6,5z" fill="#fff"/></g>`; });
      return s;
    }
    const along = r.x1 - r.x0 > r.y1 - r.y0;
    let s = along ? box(r.x0, r.y0 + 0.3, r.x0 + 0.08, r.y0 + 0.38, 0, 74, '#b9a6c9') + box(r.x1 - 0.08, r.y0 + 0.3, r.x1, r.y0 + 0.38, 0, 74, '#b9a6c9') + box(r.x0, r.y0 + 0.31, r.x1, r.y0 + 0.37, 72, 3, '#b9a6c9')
      : box(r.x0 + 0.3, r.y0, r.x0 + 0.38, r.y0 + 0.08, 0, 74, '#b9a6c9') + box(r.x0 + 0.3, r.y1 - 0.08, r.x0 + 0.38, r.y1, 0, 74, '#b9a6c9') + box(r.x0 + 0.31, r.y0, r.x0 + 0.37, r.y1, 72, 3, '#b9a6c9');
    const n = Math.max(items.length, 6);
    for (let i = 0; i < n; i++) {
      const c = items[i % items.length], t = (i + 0.5) / n;
      const x = along ? r.x0 + t * (r.x1 - r.x0) : r.x0 + 0.34, y = along ? r.y0 + 0.34 : r.y0 + t * (r.y1 - r.y0);
      const p = P(x, y, 70), col = c.look.top && c.look.top !== 'plaid' ? c.look.top : c.look.bottom || c.look.accColor || c.look.shoes || '#e9c39b';
      s += `<g transform="translate(${f1(p[0])},${f1(p[1])})"><path d="M0,0 V4" stroke="#8d7aa8"/><path d="M-8,6 L8,6 L10,${c.look.bottomStyle === 'skirt' ? 34 : 26} L-10,${c.look.bottomStyle === 'skirt' ? 34 : 26}Z" fill="${col}" stroke="${OUT}" stroke-width="1"/></g>`;
    }
    return s;
  }
  function boutiquePieces(out) {
    const sh = SHOPS.boutique;
    shell(sh, out);
    RACK_AT.forEach((r, i) => out.push({ id: 'btqR' + i, x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, svg: rackSVG(r), kind: 'town', block: true, tap: 'rack:' + r.rack }));
    const f = FITTING;
    out.push({ id: 'btqFit', x0: f.x0, y0: f.y0, x1: f.x1, y1: f.y0 + 0.2, svg: box(f.x0, f.y0, f.x1, f.y0 + 0.2, 0, 100, '#f3e6f8') + box(f.x0, f.y0, f.x0 + 0.1, f.y1, 0, 100, '#f3e6f8') + box(f.x1 - 0.1, f.y0, f.x1, f.y1, 0, 100, '#f3e6f8') + poly([pt(f.x0 + 0.1, f.y1, 6), pt(f.x0 + 0.7, f.y1, 6), pt(f.x0 + 0.7, f.y1, 96), pt(f.x0 + 0.1, f.y1, 96)], '#f7a8c4', `class="fitcurtain" stroke="${OUT}" stroke-width="1"`), kind: 'town', block: true, tap: 'shop:fitting' });
    out.push({ id: 'btqMirror', x0: 124.6, y0: 30.05, x1: 125.3, y1: 30.2, svg: poly([pt(124.6, 30.06, 20), pt(125.3, 30.06, 20), pt(125.3, 30.06, 96), pt(124.6, 30.06, 96)], '#e3f2ff', `stroke="#e9c46a" stroke-width="3"`), kind: 'town' });
  }
  function boutiqueActs(K) {
    const sh = SHOPS.boutique, out = [];
    RACK_AT.forEach(r => out.push({ id: 'rack:' + r.rack, at: r.rack === 'acc' || r.rack === 'special' ? { x: r.x1 + 0.5, y: (r.y0 + r.y1) / 2 } : { x: (r.x0 + r.x1) / 2, y: r.y1 + 0.5 }, r: 1.0, icon: 'shirt', label: RACKS[r.rack], run: () => openRack(K, r.rack) }));
    out.push({ id: 'shop:fitting', at: { x: (FITTING.x0 + FITTING.x1) / 2, y: FITTING.y1 + 0.4 }, r: 1.0, icon: 'shirt', label: 'Fitting room', run: () => openFitting(K) });
    return out.concat(commonActs(K, sh));
  }
  function commonActs(K, sh) {
    return [
      sh.noCounter ? null : sh.counter ? { id: 'shop:counter', at: sh.COUNTER, r: 1.1, icon: sh.counter.icon || 'cart', label: sh.counter.label, run: () => sh.counter.run(K) } : { id: 'shop:counter', at: sh.COUNTER, r: 1.1, icon: 'smile', label: `Say hello at the counter`, run: () => K.chatClerk(sh.clerk) },
      { id: 'shop:exit', at: sh.DOOR_IN, r: 1.0, icon: 'home', label: `Leave ${sh.name}`, run: () => K.exitShop(sh.id) }
    ].filter(Boolean);
  }
  // a little picture of you wearing something
  function previewSVG(look) { return `<svg viewBox="-40 -120 80 130" class="lookprev" aria-hidden="true">${I.chibi(look, 'S')}</svg>`; }
  let tried = [];
  function openRack(K, rack) {
    const body = UWB.panel.open(RACKS[rack]);
    const mine = owned(role());
    if (rack === 'couple') body.append(mk('p', 'empty', `Couple sets come in two: one for you and one for ${C().names[other()]}.`));
    const grid = mk('div', 'clothes');
    CLOTHES.filter(c => c.rack === rack).forEach(c => {
      const card = mk('div', 'citem');
      const pv = mk('div', 'cprev'); pv.innerHTML = previewSVG(Object.assign({}, K.lookOf(role()), c.look)); card.append(pv);
      card.append(mk('strong', '', c.name), mk('small', '', `${fmt(c.price)} Bloom Coins${c.couple ? ' for both' : ''}${mine.includes(c.id) ? ' · owned' : ''}`));
      const row = mk('div', 'brow');
      row.append(btn('Try on', 'tiny ghost', () => { tried = tried.filter(t => t.id !== c.id).concat(c); K.tryOn(Object.assign({}, ...tried.map(t => t.look))); K.say(`Trying on the ${c.name.toLowerCase()}. See it all together in the fitting room.`); }));
      row.append(btn(c.couple ? 'Buy for us' : 'Buy', 'tiny', () => buy(K, c, false)));
      if (!c.couple) row.append(btn(`Gift to ${C().names[other()]}`, 'tiny ghost', () => buy(K, c, true)));
      card.append(row);
      grid.append(card);
    });
    body.append(grid);
  }
  function openFitting(K) {
    const body = UWB.panel.open('Fitting room');
    if (!tried.length) { body.append(mk('p', 'empty', 'Pick "Try on" at any rack, then come back here to see everything together.')); return; }
    const look = Object.assign({}, K.lookOf(role()), ...tried.map(t => t.look));
    const pv = mk('div', 'bigprev'); pv.innerHTML = previewSVG(look); body.append(pv);
    const ul = mk('ul', 'plist');
    tried.forEach(t => { const li = mk('li'); li.append(mk('span', '', t.name), mk('b', '', fmt(t.price))); li.append(btn('Take off', 'tiny ghost', () => { tried = tried.filter(x => x !== t); K.tryOn(tried.length ? Object.assign({}, ...tried.map(x => x.look)) : null); openFitting(K); })); ul.append(li); });
    body.append(ul);
    const notOwned = tried.filter(t => !owned(role()).includes(t.id));
    const sum = notOwned.reduce((a, t) => a + t.price, 0);
    const row = mk('div', 'row');
    if (notOwned.length) row.append(btn(`Buy the look · ${fmt(sum)}`, '', async () => { for (const t of notOwned) if (!(await buy(K, t, false, true))) return; K.say('All yours! Wear it any time from your wardrobe at home.'); K.wear(Object.assign({}, ...tried.map(t => t.look))); tried = []; K.tryOn(null); UWB.panel.close(); }));
    else row.append(btn('Wear this look', '', () => { K.wear(Object.assign({}, ...tried.map(t => t.look))); tried = []; K.tryOn(null); UWB.panel.close(); }));
    row.append(btn('Clear', 'ghost', () => { tried = []; K.tryOn(null); UWB.panel.close(); }));
    body.append(row);
  }
  async function buy(K, c, gift, quiet) {
    const id = 'cloth-' + uid();
    const ok = await E.charge(id, c.price, `Bought ${c.name}${gift ? ` for ${C().names[other()]}` : ''}`, 'clothes');
    if (!ok) { K.say(`That costs ${fmt(c.price)}. You have ${fmt(E.totals().coins)} Bloom Coins.`); return false; }
    const base = { item: c.id, at: Date.now(), by: role() };
    if (c.couple) { await S().set('clothes/' + id + '-you', Object.assign({ owner: 'you' }, base)); await S().set('clothes/' + id + '-her', Object.assign({ owner: 'her' }, base)); }
    else if (gift) await S().set('clothes/' + id, Object.assign({ owner: other(), gift: { from: role(), opened: false } }, base));
    else await S().set('clothes/' + id, Object.assign({ owner: role() }, base));
    if (!quiet) { K.say(gift ? `Wrapped for ${C().names[other()]}! It's waiting in their wardrobe.` : c.couple ? `One for each of you! They're in both your wardrobes.` : `${c.name}: it's in your wardrobe at home.`); K.hearts(2); }
    if (c.couple) E.earn('couple-outfit', { love: 10, xp: 5, note: 'Matching outfits' });
    return true;
  }

  // ---------- the wardrobe at home ----------
  let closet = [];
  let unC = null;
  function start() { if (!unC) unC = S().watch('clothes', rows => { closet = rows.filter(r => CBY[r.item]); }); }
  function stop() { if (unC) unC(); unC = null; }
  const owned = r => closet.filter(c => c.owner === r && (!c.gift || c.gift.opened)).map(c => c.item);
  const SLOT_KEYS = ['top', 'inner', 'bottom', 'bottomStyle', 'shoes', 'acc', 'accColor'];
  function openWardrobe(K) {
    const me = role();
    const body = UWB.panel.open('Wardrobe');
    const doc = K.outfitDoc(me);
    const cur = K.lookOf(me);
    const top = mk('div', 'wardtop');
    const pv = mk('div', 'bigprev'); pv.innerHTML = previewSVG(cur); top.append(pv);
    const side = mk('div', 'wardside');
    side.append(btn(doc.pj ? 'Change out of pajamas' : 'Change into pajamas', 'ghost tiny', () => { K.setPj(!doc.pj); setTimeout(() => openWardrobe(K), 50); }));
    if (doc.look) side.append(btn('Back to my usual outfit', 'ghost tiny', () => { K.saveOutfit({ look: null }); setTimeout(() => openWardrobe(K), 50); }));
    if (cur.acc) side.append(btn('Take off the accessory', 'ghost tiny', () => { K.wear({ acc: null, accColor: null }); setTimeout(() => openWardrobe(K), 50); }));
    top.append(side);
    body.append(top);
    const gifts = closet.filter(c => c.owner === me && c.gift && !c.gift.opened);
    if (gifts.length) {
      body.append(mk('h4', '', 'Gifts for you'));
      gifts.forEach(g => body.append(btn(`Unwrap a gift from ${C().names[g.gift.from]}`, '', async () => {
        const next = Object.assign({}, g, { gift: Object.assign({}, g.gift, { opened: true }) }); delete next.id;
        await S().set('clothes/' + g.id, next);
        E.earn('gift', { love: 20, xp: 5, note: `Opened a gift from ${C().names[g.gift.from]}` });
        K.say(`A ${CBY[g.item].name.toLowerCase()}! From ${C().names[g.gift.from]}, with love.`); K.hearts(6);
        setTimeout(() => openWardrobe(K), 300);
      })));
    }
    body.append(mk('h4', '', 'Outfits'));
    const presets = mk('div', 'brow');
    (C().outfits[me] || [{}]).forEach((o, i) => { if (o.match && E.loveLv() < 3) return; presets.append(btn(o.match ? 'Matching outfit' : i ? `Outfit ${i + 1}` : 'Everyday', 'tiny' + (!doc.look && (doc.i || 0) === i ? '' : ' ghost'), () => { K.saveOutfit({ i, look: null }); setTimeout(() => openWardrobe(K), 50); })); });
    body.append(presets);
    const mine = owned(me);
    body.append(mk('h4', '', 'Your clothes'));
    if (!mine.length) body.append(mk('p', 'empty', 'Bloom Boutique on Blossom Avenue has tops, dresses, shoes, accessories and couple sets.'));
    const grid = mk('div', 'clothes small');
    [...new Set(mine)].forEach(id => {
      const c = CBY[id], card = mk('div', 'citem');
      const p2 = mk('div', 'cprev'); p2.innerHTML = previewSVG(Object.assign({}, cur, c.look)); card.append(p2);
      card.append(mk('strong', '', c.name));
      card.append(btn('Wear', 'tiny', () => { K.wear(c.look); setTimeout(() => openWardrobe(K), 50); }));
      grid.append(card);
    });
    body.append(grid);
    body.append(mk('h4', '', 'Saved looks'));
    const saved = Array.isArray(doc.saved) ? doc.saved : [];
    const sv = mk('div', 'brow');
    saved.forEach((s2, i) => { sv.append(btn(`Wear look ${i + 1}`, 'tiny ghost', () => { K.saveOutfit({ i: s2.i || 0, look: s2.look || null }); setTimeout(() => openWardrobe(K), 50); })); });
    if (saved.length < 3) sv.append(btn('Save this look', 'tiny', () => { K.saveOutfit({ saved: saved.concat({ i: doc.i || 0, look: doc.look || null }) }); K.say('Look saved.'); setTimeout(() => openWardrobe(K), 50); }));
    else sv.append(btn('Forget the oldest look', 'tiny ghost', () => { K.saveOutfit({ saved: saved.slice(1) }); setTimeout(() => openWardrobe(K), 50); }));
    body.append(sv);
  }

  // ---------- public ----------
  function groundSVG() { return Object.values(SHOPS).map(room).join(''); }
  function pieces() { const out = []; cozyPieces(out); boutiquePieces(out); Object.values(SHOPS).forEach(sh => { if (sh.pieces) { shell(sh, out); sh.pieces(out); } }); return out; }
  function acts(K, where) { if (where === 'cozy') return cozyActs(K); if (where === 'boutique') return boutiqueActs(K); const sh = SHOPS[where]; return sh && sh.acts ? sh.acts(K).concat(commonActs(K, sh)) : []; }
  function leave() { tried = []; }
  return { SHOPS, register, previewSVG, openItem, openList, shell, insideId, groundSVG, pieces, acts, leave, start, stop, openWardrobe, CLOTHES, CBY, owned, SLOT_KEYS };
})();
