// Hana's Blooms: the flower shop on Main Street.
// Make and send bouquets (they arrive in the other person's mailbox), buy seeds and rare varieties
// for the Love Garden, plant food, and planters from the shared furniture catalog.
UWB.florist = (() => {
  const I = UWB.iso, E = UWB.econ, CAT = UWB.catalog, SH = UWB.shops;
  const { P, pt, poly, box } = I;
  const OUT = I.OUT;
  const S = () => UWB.store;
  const C = () => UWB.config;
  const f1 = n => n.toFixed(1);
  const fmt = n => Math.round(n).toLocaleString();
  const role = () => (UWB.me && UWB.me.get()) || 'you';
  const other = () => (role() === 'you' ? 'her' : 'you');
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (text, cls, f) => { const b = mk('button', cls || '', text); b.type = 'button'; b.addEventListener('click', f); return b; };
  const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Stems you can put in a bouquet. vase: the colour it adds to the little vase on the round table at home.
  const STEMS = [
    { id: 'rose', name: 'Roses', price: 8, c: '#f26b8a', vase: '#ff9fb2' },
    { id: 'tulip', name: 'Tulips', price: 6, c: '#ff8fa3', vase: '#f7a8c4' },
    { id: 'peony', name: 'Peonies', price: 12, c: '#ffb3c6', vase: '#f7a8c4' },
    { id: 'daisy', name: 'Daisies', price: 4, c: '#ffffff', vase: '#ffd27f' },
    { id: 'sunflower', name: 'Sunflowers', price: 7, c: '#ffd27f', vase: '#ffd27f' },
    { id: 'lavender', name: 'Lavender', price: 5, c: '#c7b3f0', vase: '#c7b3f0' },
    { id: 'forget', name: 'Forget-me-nots', price: 5, c: '#8ec5f5', vase: '#9fd8f0' },
    { id: 'bluebell', name: 'Bluebells', price: 9, c: '#8ec5f5', vase: '#9fd8f0' },
    { id: 'wild', name: 'Your wildflowers', short: 'wildflowers', price: 0, c: '#ffe27a', vase: '#c7b3f0', item: 'wildflower' }
  ];
  const SBY = Object.fromEntries(STEMS.map(s => [s.id, s]));
  const WRAPS = { kraft: ['Kraft paper', '#e9c39b'], pink: ['Blush paper', '#ffd6e3'], lilac: ['Lilac paper', '#e6dcfb'], white: ['Cream paper', '#fff8ef'] };
  const RIBBONS = { pink: '#ff8fa3', gold: '#e9b949', blue: '#8ec5f5', red: '#e4526e' };
  const WRAP_COST = 5, MAX_STEMS = 9;
  const PLANTERS = ['plantFlower', 'plantSmall', 'plantBig', 'hangingPlant', 'vase', 'flowerBed', 'vegPlot', 'treeSakura', 'fountain'];

  // ---------- a bouquet picture ----------
  function bouquetSVG(b, size = 120) {
    const stems = [];
    Object.entries(b.stems || {}).forEach(([k, n]) => { for (let i = 0; i < n; i++) stems.push(SBY[k] || SBY.wild); });
    const wrap = (WRAPS[b.wrap] || WRAPS.kraft)[1], rib = RIBBONS[b.ribbon] || RIBBONS.pink;
    let heads = '';
    const n = Math.max(1, stems.length);
    stems.forEach((s2, i) => {
      const t = n === 1 ? 0.5 : i / (n - 1), a = -0.9 + t * 1.8, row = i % 2;
      const x = Math.sin(a) * (22 + row * 6), y = -52 - Math.cos(a) * (16 + row * 6) + row * 6;
      heads += `<path d="M0,-6 L${f1(x * 0.7)},${f1(y + 8)}" stroke="#6fbf9f" stroke-width="2.4"/>`;
      if (s2.id === 'lavender') heads += `<g transform="translate(${f1(x)},${f1(y)})">${[0, 1, 2, 3].map(k => `<ellipse cy="${-k * 4}" rx="3.2" ry="2.6" fill="${s2.c}" stroke="${OUT}" stroke-width=".8"/>`).join('')}</g>`;
      else if (s2.id === 'tulip') heads += `<path transform="translate(${f1(x)},${f1(y)})" d="M-6,4 Q-8,-8 -3,-9 L0,-4 L3,-9 Q8,-8 6,4 Q0,8 -6,4Z" fill="${s2.c}" stroke="${OUT}" stroke-width="1"/>`;
      else heads += `<g transform="translate(${f1(x)},${f1(y)})">${[0, 72, 144, 216, 288].map(r => `<circle cy="-4.6" r="4" transform="rotate(${r})" fill="${s2.c}" stroke="${OUT}" stroke-width=".8"/>`).join('')}<circle r="2.8" fill="${s2.id === 'daisy' || s2.id === 'sunflower' ? '#c98a3a' : '#fff1a8'}"/></g>`;
    });
    if (!stems.length) heads = `<text y="-48" text-anchor="middle" font-size="9" fill="#9b8aa8">Pick some flowers</text>`;
    return `<svg viewBox="-50 -88 100 96" width="${size}" height="${Math.round(size * 0.96)}" aria-hidden="true">${heads}` +
      `<path d="M-30,-40 L30,-40 L6,4 L-6,4Z" fill="${wrap}" stroke="${OUT}" stroke-width="1.4"/><path d="M-30,-40 L-14,-30 L0,-40 L14,-30 L30,-40" fill="none" stroke="${OUT}" stroke-width="1" opacity=".5"/>` +
      `<g transform="translate(0,-14)"><path d="M0,0 L-12,-7 L-12,7Z M0,0 L12,-7 L12,7Z" fill="${rib}" stroke="${OUT}" stroke-width="1.1"/><path d="M-2,2 L-8,16 M2,2 L8,16" stroke="${rib}" stroke-width="3" stroke-linecap="round"/><circle r="3" fill="${rib}" stroke="${OUT}" stroke-width="1"/></g></svg>`;
  }
  const countOf = stems => Object.values(stems || {}).reduce((a, b) => a + b, 0);
  const priceOf = b => Object.entries(b.stems || {}).reduce((a, [k, n]) => a + (SBY[k] ? SBY[k].price * n : 0), 0) + WRAP_COST;

  // ---------- the shop ----------
  const R = { x0: 140, y0: 0, x1: 152, y1: 10 };
  const BUCKETS = STEMS.filter(s2 => !s2.item).map((s2, i) => ({ s: s2, x: 140.9 + i * 0.82, y: 0.4 }));
  function bucketSVG(b) {
    let s = box(b.x, b.y, b.x + 0.6, b.y + 0.55, 0, 22, '#c9d6e3', { top: '#b5c6d8' });
    for (let k = 0; k < 4; k++) {
      const p = P(b.x + 0.15 + (k % 2) * 0.3, b.y + 0.2 + (k > 1 ? 0.18 : 0), 40 + (k % 2) * 6);
      s += `<path d="M${pt(b.x + 0.3, b.y + 0.27, 22)} L${f1(p[0])},${f1(p[1])}" stroke="#6fbf9f" stroke-width="2"/><circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="5" fill="${b.s.c}" stroke="${OUT}" stroke-width="1"/>`;
    }
    return s;
  }
  function pieces(out) {
    const add = (id, x0, y0, x1, y1, svg, o = {}) => out.push(Object.assign({ id, x0, y0, x1, y1, svg, kind: 'town' }, o));
    add('flBuckets', 140.8, 0.3, 147.6, 1.0, BUCKETS.map(bucketSVG).join(''), { block: true, tap: 'fl:make' });
    add('flTable', 142.0, 4.4, 144.4, 5.2, box(142.0, 4.4, 144.4, 5.2, 0, 34, '#f3e1cf', { top: '#fff8f2' }) + box(142.2, 4.5, 143.2, 4.8, 34, 6, '#ffd6e3') + box(143.4, 4.6, 144.1, 5.0, 34, 4, '#e9c39b'), { block: true, tap: 'fl:make' });
    add('flSeeds', 146.0, 4.4, 147.4, 4.8, box(146.0, 4.4, 147.4, 4.8, 0, 84, '#fff8f2') + [0, 1, 2].map(r => [0, 1, 2, 3].map(c => box(146.1 + c * 0.33, 4.79, 146.38 + c * 0.33, 4.82, 18 + r * 22, 16, ['#ffb3c6', '#8ec5f5', '#fff1a8', '#c7b3f0'][(r + c) % 4])).join('')).join(''), { block: true, tap: 'fl:seeds' });
    add('flShelf', 140.05, 5.6, 140.7, 8.6, box(140.05, 5.6, 140.7, 8.6, 0, 70, '#f3e1cf') + [20, 44].map(z => [0, 1, 2].map(k => box(140.2, 5.9 + k * 0.95, 140.55, 6.25 + k * 0.95, z, 12, k % 2 ? '#e39a7e' : '#c9d6e3') + `<circle cx="${f1(P(140.37, 6.07 + k * 0.95, z + 18)[0])}" cy="${f1(P(140.37, 6.07 + k * 0.95, z + 18)[1])}" r="5" fill="#8fd9bd" stroke="${OUT}" stroke-width=".8"/>`).join('')).join(''), { block: true, tap: 'fl:supplies' });
    [['plantBig', 148.3, 0.4], ['plantFlower', 149.6, 0.5]].forEach(([id, x, y], i) => {
      const it = CAT.BY_ID[id]; if (!it) return;
      const [w, d] = CAT.size(it, 0);
      add('flDeco' + i, x, y, x + w, y + d, CAT.draw(it, x, y, 0, 0, { on: true }), { block: true });
    });
  }
  function acts(K) {
    return [
      { id: 'fl:make', at: { x: 143.2, y: 5.9 }, r: 1.1, icon: 'flower', label: 'Make a bouquet', run: () => openBuilder(K) },
      { id: 'fl:stems', at: { x: 144.2, y: 1.7 }, r: 1.1, icon: 'flower', label: 'Fresh flowers · make a bouquet', run: () => openBuilder(K) },
      { id: 'fl:seeds', at: { x: 146.7, y: 5.5 }, r: 1.0, icon: 'flower', label: 'Seeds & rare varieties', run: () => openSeeds(K) },
      { id: 'fl:supplies', at: { x: 141.5, y: 7.1 }, r: 1.1, icon: 'home', label: 'Garden supplies & planters', run: () => openSupplies(K) }
    ];
  }
  SH.register({
    id: 'florist', name: "Hana's Blooms", clerk: 'hana', R, wall: '#fff0f4', floor: ['#fffaf5', '#f4ece3'], signCol: '#e07a9b', pets: true,
    welcome: "Welcome to Hana's Blooms! Make a bouquet at the wrapping table, or look at the seeds and garden supplies.",
    pieces, acts
  });

  // ---------- making a bouquet ----------
  function openBuilder(K, draft) {
    const d = draft || { stems: {}, wrap: 'kraft', ribbon: 'pink', note: '' };
    const body = UWB.panel.open('Make a bouquet');
    const t = E.totals();
    const prev = mk('div', 'bqprev'); prev.innerHTML = bouquetSVG(d, 150); body.append(prev);
    const total = priceOf(d), n = countOf(d.stems);
    body.append(mk('p', 'empty', `${n} of ${MAX_STEMS} stems · wrapping ${WRAP_COST} · total ${fmt(total)} Bloom Coins · wallet ${fmt(t.coins)}`));
    const grid = mk('ul', 'plist');
    STEMS.forEach(s2 => {
      const have = s2.item ? (t.items[s2.item] || 0) : Infinity;
      if (s2.item && !have && !d.stems[s2.id]) return;
      const li = mk('li'); const nm = mk('span', '', s2.name);
      nm.append(mk('small', '', s2.item ? ` · free, you picked ${have}` : ` · ${s2.price} each`));
      const q = d.stems[s2.id] || 0;
      li.append(nm, mk('b', '', `${q}`));
      const minus = btn('−', 'tiny ghost', () => { if (q > 0) { d.stems[s2.id] = q - 1; if (!d.stems[s2.id]) delete d.stems[s2.id]; openBuilder(K, d); } });
      const plus = btn('+', 'tiny', () => { if (n < MAX_STEMS && q < have) { d.stems[s2.id] = q + 1; openBuilder(K, d); } });
      minus.disabled = !q; plus.disabled = n >= MAX_STEMS || q >= have;
      li.append(minus, plus); grid.append(li);
    });
    body.append(grid);
    const wr = mk('div', 'bchips'); wr.append(mk('span', 'lbl', 'Paper'));
    Object.entries(WRAPS).forEach(([k, [nm]]) => wr.append(btn(nm, 'chip' + (d.wrap === k ? ' on' : ''), () => { d.wrap = k; openBuilder(K, d); })));
    body.append(wr);
    const rb = mk('div', 'bchips'); rb.append(mk('span', 'lbl', 'Ribbon'));
    Object.keys(RIBBONS).forEach(k => rb.append(btn(k[0].toUpperCase() + k.slice(1), 'chip' + (d.ribbon === k ? ' on' : ''), () => { d.ribbon = k; openBuilder(K, d); })));
    body.append(rb);
    const ta = mk('textarea'); ta.maxLength = 160; ta.rows = 2; ta.placeholder = `A little card for ${C().names[other()]}...`; ta.value = d.note || '';
    ta.addEventListener('input', () => { d.note = ta.value; });
    body.append(ta);
    const row = mk('div', 'row');
    const send = btn(`Send to ${C().names[other()]} · ${fmt(total)}`, '', async () => { send.disabled = keep.disabled = true; if (!(await finish(K, d, true))) send.disabled = keep.disabled = false; });
    const keep = btn(`Keep it for our vase · ${fmt(total)}`, 'ghost', async () => { send.disabled = keep.disabled = true; if (!(await finish(K, d, false))) send.disabled = keep.disabled = false; });
    send.disabled = keep.disabled = !n || t.coins < total;
    row.append(send, keep); body.append(row);
    if (t.coins < total) body.append(mk('p', 'empty', 'Not enough Bloom Coins for this bouquet.'));
  }
  async function finish(K, d, send) {
    const stems = Object.assign({}, d.stems), n = countOf(stems);
    if (!n) return false;
    const wild = stems.wild || 0;
    if (wild && !E.have({ wildflower: wild })) { K.say("You don't have that many wildflowers anymore."); return false; }
    const id = uid(), cost = priceOf(d), who = C().names[other()];
    const ok = await E.checkout(`bouquet-${id}`, cost, wild ? { wildflower: -wild } : {}, send ? `Bouquet for ${who}` : 'Bouquet for our vase', 'flowers');
    if (!ok) { K.say('Not enough Bloom Coins.'); return false; }
    const doc = { from: role(), to: send ? other() : role(), stems, wrap: d.wrap, ribbon: d.ribbon, note: String(d.note || '').trim().slice(0, 160), at: Date.now(), opened: !send, vased: !send, price: cost };
    await S().set('bouquets/' + id, doc);
    E.earn('flowers', { xp: 10, note: send ? `Sent a bouquet to ${who}` : 'Brought home a bouquet' });
    if (!send) await addToVase(stems);
    if (K.changed) K.changed();
    UWB.panel.close();
    K.hearts(4);
    K.say(send ? `Hana ties the ribbon. Your bouquet is on its way to ${who}'s mailbox!` : 'Hana wraps it up. The flowers are in the vase on our round table at home.');
    return true;
  }
  async function addToVase(stems) {
    const misc = (K0 && K0.vase && K0.vase()) || {};
    const cols = []; Object.entries(stems).forEach(([k, n2]) => { for (let i = 0; i < n2; i++) cols.push((SBY[k] || SBY.wild).vase); });
    const flowers = (Array.isArray(misc.flowers) ? misc.flowers : []).concat(cols.slice(0, 5)).slice(-5);
    return S().set('misc/vase', { flowers, total: (Number(misc.total) || 0) + cols.length });
  }

  // ---------- seeds and supplies ----------
  function itemRow(K, k, qty, price, label) {
    const it = E.ITEMS[k], t = E.totals(), li = mk('li');
    const nm = mk('span', '', label || it.name); nm.append(mk('small', '', ` · ${it.use}`));
    li.append(nm, mk('b', '', `${t.items[k] || 0}`));
    const b = btn(`Buy${qty > 1 ? ' ' + qty : ''} · ${price}`, 'tiny', async () => {
      b.disabled = true;
      const ok = await E.spend(price, `${qty} × ${it.name}`, { kind: 'buy', items: { [k]: qty } });
      if (!ok) { K.say('Not enough Bloom Coins.'); b.disabled = false; return; }
      K.say(`${it.name} added to your pantry.`); K.hearts(1);
      setTimeout(() => { b.disabled = false; li.querySelector('b').textContent = `${E.totals().items[k] || 0}`; }, 300);
    });
    li.append(b);
    return li;
  }
  function openSeeds(K) {
    const body = UWB.panel.open('Seeds & rare varieties');
    body.append(mk('p', 'empty', 'Rare seeds grow new flowers in your Love Garden at home: open the Love Garden and plant them with a note. A spare packet lets you plant one more of the everyday flowers after your daily seed is used.'));
    const ul = mk('ul', 'plist');
    ['seed_extra', 'seed_peony', 'seed_bluebell', 'seed_moonflower', 'seed_rainbow'].forEach(k => ul.append(itemRow(K, k, 1, E.ITEMS[k].price)));
    body.append(ul);
    body.append(mk('p', 'empty', `Wallet: ${fmt(E.totals().coins)} Bloom Coins.`));
  }
  function openSupplies(K) {
    const body = UWB.panel.open('Garden supplies & planters');
    const ul = mk('ul', 'plist');
    ul.append(itemRow(K, 'plantfood', 1, E.ITEMS.plantfood.price));
    ul.append(itemRow(K, 'plantfood', 3, E.ITEMS.plantfood.price * 3 - 6, 'Plant food, 3-pack'));
    body.append(mk('p', 'empty', 'Plant food: open the pantry and choose "Feed the garden", once a day, for a burst of blooms and a little love.'));
    body.append(ul);
    const row = mk('div', 'row');
    row.append(btn('Planters, pots & garden decor', '', () => SH.openList(K, 'Planters & garden decor', PLANTERS, "Hana's Blooms", 'Same catalog and prices as Cozy Corner. Deliveries go to your Build Mode storage.')));
    body.append(row);
  }

  // ---------- the mailbox side ----------
  let list = [], un = null, seen = null, K0 = null;
  const clean = rows => rows.filter(b => (b.from === 'you' || b.from === 'her') && (b.to === 'you' || b.to === 'her') && b.stems && typeof b.at === 'number').sort((a, b) => b.at - a.at);
  function start(K) {
    K0 = K; stop();
    un = S().watch('bouquets', rows => {
      list = clean(rows);
      const fresh = list.filter(b => b.to === role() && b.from !== role() && !b.opened);
      if (seen) fresh.filter(b => !seen.has(b.id)).forEach(b => K0 && K0.say(`A bouquet from ${C().names[b.from]} just arrived in the mailbox!`));
      seen = new Set(list.map(b => b.id));
      if (K0 && K0.changed) K0.changed();
    });
  }
  function stop() { if (un) un(); un = null; seen = null; }
  const unopened = () => list.filter(b => b.to === role() && b.from !== role() && !b.opened).length;
  function mailSection(body, K) {
    const mine = list.filter(b => b.to === role() && b.from !== role());
    const sent = list.filter(b => b.from === role() && b.to !== role());
    if (!mine.length && !sent.length) return;
    const wrap = mk('div', 'bqmail');
    wrap.append(mk('h4', '', 'Flowers'));
    mine.slice(0, 8).forEach(b => {
      const card = mk('div', 'bqcard' + (b.opened ? '' : ' new'));
      const pic = mk('div', 'bqpic'); pic.innerHTML = b.opened ? bouquetSVG(b, 70) : `<svg viewBox="-30 -30 60 60" width="70" height="70" aria-hidden="true"><rect x="-22" y="-16" width="44" height="32" rx="5" fill="#ffd6e3" stroke="${OUT}" stroke-width="1.4"/><path d="M-22,-16 L0,2 L22,-16" fill="none" stroke="${OUT}" stroke-width="1.4"/><path d="M0,-2 C-6,-10 -14,-2 0,8 C14,-2 6,-10 0,-2Z" fill="#ff8fa3"/></svg>`;
      const txt = mk('div', '');
      txt.append(mk('strong', '', b.opened ? `${countOf(b.stems)} flowers from ${C().names[b.from]}` : `A bouquet from ${C().names[b.from]}`));
      if (b.opened && b.note) txt.append(mk('p', 'bqnote', `“${b.note}”`));
      txt.append(mk('small', '', new Date(b.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })));
      if (!b.opened) txt.append(btn('Open it', 'tiny', () => openBouquet(b, K)));
      else if (!b.vased) txt.append(btn('Put them in our vase', 'tiny ghost', async e => { e.target.disabled = true; await addToVase(b.stems); await S().set('bouquets/' + b.id, Object.assign({}, b, { vased: true, id: undefined })); K.say('In the vase on the round table. So pretty.'); }));
      card.append(pic, txt); wrap.append(card);
    });
    if (sent.length) wrap.append(mk('p', 'empty', `You've sent ${sent.length} bouquet${sent.length > 1 ? 's' : ''}${sent.some(b => b.opened) ? `, ${C().names[other()]} opened ${sent.filter(b => b.opened).length}` : ''}.`));
    body.append(wrap);
  }
  async function openBouquet(b, K) {
    const doc = Object.assign({}, b, { opened: true, openedAt: Date.now() }); delete doc.id;
    await S().set('bouquets/' + b.id, doc);
    E.earn('bouquet', { id: `bouquet-open-${b.id}`, force: true, love: 20 + countOf(b.stems) * 2, xp: 5, note: `Opened a bouquet from ${C().names[b.from]}` });
    const body = UWB.panel.open(`From ${C().names[b.from]}`);
    const pic = mk('div', 'bqprev'); pic.innerHTML = bouquetSVG(b, 180); body.append(pic);
    if (b.note) body.append(mk('p', 'bqnote big', `“${b.note}”`));
    body.append(mk('p', 'empty', `${countOf(b.stems)} flowers: ${Object.entries(b.stems).map(([k, n]) => `${n} ${(SBY[k] || SBY.wild).short || (SBY[k] || SBY.wild).name.toLowerCase()}`).join(', ')}.`));
    const row = mk('div', 'row');
    row.append(btn('Put them in our vase', '', async e => { e.target.disabled = true; await addToVase(b.stems); await S().set('bouquets/' + b.id, Object.assign({}, doc, { vased: true })); UWB.panel.close(); K.say('In the vase on the round table. So pretty.'); }));
    body.append(row);
    K.hearts(6);
  }
  return { start, stop, unopened, mailSection, openBuilder, bouquetSVG, STEMS, list: () => list, esc };
})();
