// Phase 6: the south blocks of Bloom Valley.
// Honeybun Bakery, Bloom and Brew Café, Luna Trattoria, Sakura Noodle Bar (eat in together or take treats home),
// Moonlight Cinema, Bloom Valley Bank, Bloom Realty, the Special Delicakes storefront, new neighbours,
// friendship levels and small favours for neighbours.
UWB.places = (() => {
  const I = UWB.iso, E = UWB.econ, CAT = UWB.catalog, SH = UWB.shops, T = UWB.town;
  const { P, pt, poly, box, shade } = I;
  const OUT = I.OUT;
  const S = () => UWB.store;
  const C = () => UWB.config;
  const f1 = n => n.toFixed(1);
  const fmt = n => Math.round(n).toLocaleString();
  const role = () => (UWB.me && UWB.me.get()) || 'you';
  const other = () => (role() === 'you' ? 'her' : 'you');
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (text, cls, f) => { const b = mk('button', cls || '', text); b.type = 'button'; b.addEventListener('click', f); return b; };
  const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const dayNum = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);

  // ---------- where each interior really is ----------
  // Interiors are drawn in the coordinates they were designed in (R below) and moved by MOVE to their real,
  // well-separated spot in the world, so no room can be seen from another.
  const MOVE = { bakery: [8, 0], cafe: [42, 18], trattoria: [40, -6], noodles: [10, -48], bank: [28, 26], realty: [14, -48], delicakes: [36, 28], cinema: [34, 32] };
  HS_BOUNDS();
  function HS_BOUNDS() { UWB.house.BOUNDS.x1 = Math.max(UWB.house.BOUNDS.x1, 264); }
  const mv = id => MOVE[id] || [0, 0];
  const shiftPt = (id, p) => { const [dx, dy] = mv(id); return Object.assign({}, p, { x: p.x + dx, y: p.y + dy }); };
  const shiftR = (id, R) => { const [dx, dy] = mv(id); return { x0: R.x0 + dx, y0: R.y0 + dy, x1: R.x1 + dx, y1: R.y1 + dy }; };
  function shiftSVG(id, svg) { const [dx, dy] = mv(id); return `<g transform="translate(${(dx - dy) * 32},${(dx + dy) * 16})">${svg}</g>`; }
  function shiftPiece(id, p) { const [dx, dy] = mv(id); return Object.assign({}, p, { x0: p.x0 + dx, x1: p.x1 + dx, y0: p.y0 + dy, y1: p.y1 + dy, svg: p.svg ? shiftSVG(id, p.svg) : p.svg }); }
  function shiftSeat(id, st) { return Object.assign({}, st, { spots: st.spots.map(q => shiftPt(id, q)), stand: shiftPt(id, st.stand), table: st.table ? shiftPt(id, st.table) : undefined }); }
  // register a shop designed at def.R; it is placed at R + MOVE
  function reg(id, def) {
    const R0 = def.R;
    UWB.shops.register(Object.assign({}, def, {
      id, R: shiftR(id, R0),
      pieces(out) {
        const tmp = []; def.pieces(tmp);
        tmp.forEach(p => out.push(shiftPiece(id, p)));
        Object.keys(SEATS_OLD).forEach(k => { if (k.startsWith(`eat:${id}:`) || (id === 'cinema' && k.startsWith('cine:'))) SEATS[k] = shiftSeat(id, SEATS_OLD[k]); });
      },
      acts(K) { return def.acts(K).map(a => Object.assign({}, a, { at: shiftPt(id, a.at) })); }
    }));
  }

  // ---------- small furniture ----------
  const SEATS = {}, SEATS_OLD = {};
  // a table for two with its chairs on the far side; both of you sit facing the room
  function tableFor2(out, sh, i, tx, ty, cloth) {
    const id = `${sh.id}T${i}`, wood = '#e9c39b';
    [0, 1].forEach(k => {
      const cx = tx + 0.2 + k * 1.0;
      out.push({ id: `${id}c${k}`, x0: cx, y0: ty - 0.62, x1: cx + 0.45, y1: ty - 0.17, kind: 'town', block: true,
        svg: box(cx, ty - 0.62, cx + 0.45, ty - 0.17, 0, 20, '#f6d7c3', { top: '#fff1e6' }) + box(cx, ty - 0.62, cx + 0.45, ty - 0.54, 20, 30, sh.chair || '#f7a8c4') });
    });
    let t = box(tx + 0.8, ty + 0.35, tx + 1.0, ty + 0.55, 0, 28, shade(wood, -0.15)) + box(tx, ty, tx + 1.8, ty + 0.9, 28, 4, cloth || wood, { top: cloth || '#fff8f2' });
    if (cloth === '#ffffff') for (let x = tx + 0.2; x < tx + 1.8; x += 0.4) t += poly([pt(x, ty, 32.1), pt(x + 0.2, ty, 32.1), pt(x + 0.2, ty + 0.9, 32.1), pt(x, ty + 0.9, 32.1)], '#e4526e', 'opacity=".55" stroke-opacity="0"');
    const cp = P(tx + 0.9, ty + 0.25, 32); t += `<g transform="translate(${f1(cp[0])},${f1(cp[1])})"><path d="M0,0 V-10" stroke="#fff" stroke-width="3"/><ellipse cy="-12" rx="2" ry="3" fill="#ffd27f" class="flame"/></g>`;
    out.push({ id, x0: tx, y0: ty, x1: tx + 1.8, y1: ty + 0.9, svg: t, kind: 'town', block: true, tap: `eat:${sh.id}:${i}` });
    SEATS_OLD[`eat:${sh.id}:${i}`] = { spots: [{ x: tx + 0.42, y: ty - 0.3 }, { x: tx + 1.42, y: ty - 0.3 }], stand: { x: tx + 0.9, y: ty + 1.5 }, view: { v: 'S', flip: 1 }, after: [`${id}c0`, `${id}c1`], table: { x: tx, y: ty } };
  }
  function cat(out, id, item, x, y, rot = 0, o = {}) {
    const it = CAT.BY_ID[item]; if (!it) return;
    const [w, d] = CAT.size(it, rot);
    let svg = CAT.draw(it, x, y, rot, 0, { on: true });
    if (o.z) svg = `<g transform="translate(0,${-o.z})">${svg}</g>`;
    out.push(Object.assign({ id, x0: x, y0: y, x1: x + w, y1: y + d, svg, kind: 'town', block: !it.small && !it.flat && !o.z }, o.tap ? { tap: o.tap } : {}));
  }
  // things hung on the back wall (y = R.y0): a flat picture from z0 to z1 between x0 and x1
  function wallArt(R, x0, x1, z0, z1, inner, frame = '#fffaf4') {
    return poly([pt(x0, R.y0 + 0.03, z0), pt(x1, R.y0 + 0.03, z0), pt(x1, R.y0 + 0.03, z1), pt(x0, R.y0 + 0.03, z1)], frame, `stroke="${OUT}" stroke-width="1.2"`) + (inner || '');
  }
  // map a flat w x h drawing onto the back wall
  function onWall(R, x0, x1, z0, z1, w, h, inner) {
    const o = P(x0, R.y0 + 0.04, z1), sx = (x1 - x0) * 32 / w, sy = (x1 - x0) * 16 / w, sz = (z1 - z0) / h;
    return `<g transform="matrix(${sx.toFixed(4)},${sy.toFixed(4)},0,${sz.toFixed(4)},${f1(o[0])},${f1(o[1])})">${inner}</g>`;
  }

  // ---------- dishes ----------
  function dishSVG(d) {
    const c = d.c || '#ffd27f';
    const plate = '<ellipse cy="2" rx="11" ry="4.5" fill="#fff" stroke="#6b5878" stroke-width="1"/>';
    switch (d.art) {
      case 'cup': return `<g><path d="M-6,-10 H6 L5,2 H-5Z" fill="#fff" stroke="#6b5878" stroke-width="1.1"/><ellipse cy="-10" rx="6" ry="2" fill="${c}"/><path d="M6,-7 Q10,-6 6,-2" fill="none" stroke="#6b5878" stroke-width="1.1"/><path class="steam" d="M-2,-14 q2,-3 0,-6 M2,-14 q2,-3 0,-6" stroke="#fff" stroke-width="1.2" fill="none" opacity=".8"/></g>`;
      case 'tall': return `<g><path d="M-5,-16 H5 L4,2 H-4Z" fill="${c}" stroke="#6b5878" stroke-width="1.1" opacity=".95"/><path d="M2,-16 L6,-24" stroke="#ff8fa3" stroke-width="1.6"/><ellipse cy="-16" rx="5" ry="1.6" fill="#fff"/></g>`;
      case 'cake': return `<g>${plate}<path d="M-6,0 L6,0 L6,-7 L-6,-7Z" fill="#fff3dc" stroke="#6b5878" stroke-width="1"/><path d="M-6,-7 H6 V-9 H-6Z" fill="${c}"/><circle cy="-11" r="2.2" fill="#e4526e"/></g>`;
      case 'bun': return `<g>${plate}<ellipse cy="-3" rx="7" ry="4.5" fill="${c}" stroke="#6b5878" stroke-width="1"/><path d="M-4,-4 Q0,-7 4,-4" fill="none" stroke="#fff" stroke-width="1.2"/></g>`;
      case 'pizza': return `<g>${plate}<ellipse cy="-1" rx="9" ry="3.6" fill="#f2c46b" stroke="#6b5878" stroke-width="1"/><ellipse cy="-1.4" rx="7.4" ry="2.8" fill="#e4526e"/>${[[-3, -2], [3, -1], [0, 0]].map(([x, y]) => `<circle cx="${x}" cy="${y - 1}" r="1.3" fill="#fff8e1"/>`).join('')}</g>`;
      case 'pasta': return `<g>${plate}<ellipse cy="-2" rx="7" ry="3.4" fill="${c}" stroke="#6b5878" stroke-width="1"/><path d="M-5,-3 Q-2,-6 0,-3 Q2,-6 5,-3" fill="none" stroke="#fff3dc" stroke-width="1.2"/><circle cx="1" cy="-4" r="1.6" fill="#e4526e"/></g>`;
      case 'bowl': return `<g><path d="M-10,-6 Q-10,4 0,4 Q10,4 10,-6Z" fill="${d.bowl || '#fff'}" stroke="#6b5878" stroke-width="1.1"/><ellipse cy="-6" rx="10" ry="3" fill="${c}"/><path d="M-5,-7 Q-2,-9 1,-7 Q4,-9 6,-7" fill="none" stroke="#fff3dc" stroke-width="1.2"/><circle cx="4" cy="-7" r="2" fill="#fff" stroke="#f2a33a" stroke-width="1"/><path d="M6,-14 L-2,-4 M8,-13 L0,-3" stroke="#b08a6a" stroke-width="1.1"/></g>`;
      default: return `<g>${plate}<circle cy="-3" r="4.5" fill="${c}" stroke="#6b5878" stroke-width="1"/></g>`;
    }
  }

  // ---------- eateries ----------
  // take: things to take home (pantry items). dine: dishes eaten here together.
  const EAT = {
    bakery: {
      name: 'Honeybun Bakery', clerk: 'mabel', R: { x0: 76, y0: 64, x1: 88, y1: 74 }, wall: '#fff4dc', floor: ['#fffaf0', '#f6ecd9'], signCol: '#e0a63a', chair: '#ffd27f',
      welcome: 'Welcome to Honeybun Bakery! Treats to take home at the counter, or sit down together for something sweet.',
      take: ['honeybun', 'cinnamon', 'cupcake', 'macarons', 'shortcake', 'croissant'],
      dine: { title: 'Treat for two', note: 'Comes with a pot of tea.', base: 4, mains: [['cupcake', 'Strawberry cupcake', 10, 'cake', '#ffb3c6'], ['shortcake', 'Strawberry shortcake', 14, 'cake', '#ff8fa3'], ['cinnamon', 'Cinnamon roll', 9, 'bun', '#e9b27a'], ['honeybun', 'Honey bun', 8, 'bun', '#f2c46b']], extras: [['macarons', 'Macarons to share', 16, 'cake', '#c7b3f0']], kind: 'bakerydate', love: 20, xp: 10, label: 'A sweet treat at Honeybun Bakery' },
      tables: [[77.4, 68.4], [80.6, 68.4], [77.4, 71.6]], visit: { x: 80.2, y: 66.6 },
      decor(out, R) {
        // glass case full of pastries, and a brick oven
        let s = box(77.0, 64.3, 82.6, 65.1, 0, 30, '#f3e1cf', { top: '#fff8f2' }) + box(77.05, 64.35, 82.55, 65.05, 30, 22, '#dff3fb', { top: '#eef9fd' });
        for (let k = 0; k < 7; k++) { const p = P(77.5 + k * 0.75, 64.7, 34); s += `<g transform="translate(${f1(p[0])},${f1(p[1])})">${dishSVG({ art: k % 3 ? 'bun' : 'cake', c: ['#f2c46b', '#ffb3c6', '#e9b27a'][k % 3] })}</g>`; }
        out.push({ id: 'bkCase', x0: 77.0, y0: 64.3, x1: 82.6, y1: 65.1, svg: s, kind: 'town', block: true, tap: 'shop:counter' });
        let o = box(83.2, 64.2, 85.6, 64.9, 0, 76, '#d9725e', { top: '#c9604e' }) + poly([pt(83.7, 64.92, 14), pt(85.1, 64.92, 14), pt(85.1, 64.92, 40), pt(83.7, 64.92, 40)], '#3a2e3a') + poly([pt(83.85, 64.93, 16), pt(84.95, 64.93, 16), pt(84.95, 64.93, 24), pt(83.85, 64.93, 24)], '#ffb36b', 'class="ovenglow"');
        out.push({ id: 'bkOven', x0: 83.2, y0: 64.2, x1: 85.6, y1: 64.9, svg: o, kind: 'town', block: true });
        cat(out, 'bkPlant', 'plantBig', 86.6, 64.3);
        cat(out, 'bkPlant2', 'plantFlower', 76.3, 66.0);
      }
    },
    cafe: {
      name: 'Bloom and Brew Café', clerk: 'rosa', R: { x0: 94, y0: 46, x1: 106, y1: 56 }, wall: '#f1e6dc', floor: ['#f7efe7', '#eadccf'], signCol: '#a98b74', chair: '#a98b74',
      welcome: 'Welcome to Bloom and Brew! Order at the counter: drinks to go, or a coffee date at one of the tables.',
      take: ['latte', 'matcha', 'hotchoc', 'milkshake', 'croissant'],
      dine: { title: 'Coffee date', note: 'Pick a drink each. Add something to share if you like.', base: 0, mains: [['latte', 'Caramel latte', 9, 'cup', '#c98a5a'], ['matcha', 'Matcha latte', 10, 'cup', '#9fd39b'], ['hotchoc', 'Hot chocolate', 8, 'cup', '#7a5a48'], ['cappuccino', 'Cappuccino', 8, 'cup', '#e9c39b'], ['milkshake', 'Strawberry milkshake', 11, 'tall', '#ffb3c6'], ['icedtea', 'Peach iced tea', 6, 'tall', '#ffcf9e']], extras: [['cinnamon', 'Cinnamon roll to share', 7, 'bun', '#e9b27a'], ['croissant', 'Croissant to share', 6, 'bun', '#f2c46b']], kind: 'cafe', love: 25, xp: 10, label: 'Coffee date at Bloom and Brew' },
      tables: [[95.4, 50.4], [98.6, 50.4], [95.4, 53.6]], visit: { x: 99.0, y: 48.4 },
      decor(out, R) {
        let s = box(95.0, 46.3, 99.4, 47.0, 0, 36, '#a98b74', { top: '#fff8f2' });
        const m = P(96.0, 46.6, 36); s += box(95.6, 46.4, 96.5, 46.9, 36, 26, '#cfd6e0', { top: '#b9c3d0' }) + `<circle cx="${f1(m[0] + 8)}" cy="${f1(m[1] - 14)}" r="3" fill="#ff8fa3"/>`;
        for (let k = 0; k < 4; k++) { const p = P(97.0 + k * 0.55, 46.65, 38); s += `<g transform="translate(${f1(p[0])},${f1(p[1])})">${dishSVG({ art: 'cup', c: ['#c98a5a', '#9fd39b', '#7a5a48', '#e9c39b'][k] })}</g>`; }
        out.push({ id: 'cfBar', x0: 95.0, y0: 46.3, x1: 99.4, y1: 47.0, svg: s, kind: 'town', block: true, tap: 'shop:counter' });
        out.push({ id: 'cfMenu', x0: 100.0, y0: 46.0, x1: 103.0, y1: 46.1, kind: 'town', svg: wallArt(R, 100.2, 102.8, 52, 92, '', '#3a2e3a') + onWall(R, 100.2, 102.8, 52, 92, 100, 40, `<text x="50" y="13" text-anchor="middle" font-size="10" fill="#fff" font-weight="700">MENU</text><text x="50" y="25" text-anchor="middle" font-size="7" fill="#ffd27f">latte · matcha · cocoa</text><text x="50" y="34" text-anchor="middle" font-size="7" fill="#ffb3c6">milkshake · tea</text>`) });
        cat(out, 'cfPlant', 'plantBig', 103.6, 46.3);
        cat(out, 'cfLamp', 'floorLamp', 94.2, 48.0);
        cat(out, 'cfShelf', 'bookshelf', 94.1, 55.0 - 0.6);
      }
    },
    trattoria: {
      name: 'Luna Trattoria', clerk: 'marco', R: { x0: 134, y0: 64, x1: 146, y1: 74 }, wall: '#fbe9dc', floor: ['#f9efe6', '#eedccb'], signCol: '#d9725e', chair: '#d9725e',
      welcome: 'Benvenuti to Luna Trattoria! Marco will seat you: dinner for two, by candlelight.',
      take: [],
      dine: { title: 'Dinner for two', note: 'Choose a dish each. Dessert is optional.', base: 6, mains: [['pizza', 'Margherita pizza', 24, 'pizza', '#e4526e'], ['spaghetti', 'Spaghetti al pomodoro', 22, 'pasta', '#f2c46b'], ['lasagna', 'Lasagna', 26, 'pasta', '#e9805e'], ['risotto', 'Mushroom risotto', 24, 'pasta', '#efe0c0']], extras: [['tiramisu', 'Tiramisu to share', 14, 'cake', '#c98a5a'], ['gelato', 'Gelato for two', 10, 'cake', '#a8e6cf']], kind: 'dinner', love: 50, xp: 20, label: 'Dinner date at Luna Trattoria', cloth: '#ffffff' },
      tables: [[135.4, 68.2], [138.6, 68.2], [135.4, 71.6], [138.6, 71.6]], visit: { x: 141.2, y: 66.6 },
      decor(out, R) {
        let o = box(135.0, 64.2, 137.6, 64.9, 0, 64, '#d9b8a0', { top: '#c9a890' }) + `<path d="M${pt(135.5, 64.92, 10)} Q${pt(136.3, 64.92, 46)} ${pt(137.1, 64.92, 10)}Z" fill="#3a2e3a"/>` + `<ellipse cx="${f1(P(136.3, 64.93, 18)[0])}" cy="${f1(P(136.3, 64.93, 18)[1])}" rx="9" ry="5" fill="#ffb36b" class="ovenglow"/>`;
        out.push({ id: 'trOven', x0: 135.0, y0: 64.2, x1: 137.6, y1: 64.9, svg: o, kind: 'town', block: true });
        let w = box(138.4, 64.2, 141.0, 64.7, 0, 80, '#b08a6a');
        for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) { const p = P(138.6 + k * 0.4, 64.65, 16 + r * 22); w += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="3.2" fill="${['#8e3b54', '#c9e3a8', '#8e3b54'][r]}" stroke="${OUT}" stroke-width=".8"/>`; }
        out.push({ id: 'trWine', x0: 138.4, y0: 64.2, x1: 141.0, y1: 64.7, svg: w, kind: 'town', block: true });
        cat(out, 'trPlant', 'plantBig', 134.2, 66.0);
        let lights = '';
        for (let i = 0; i <= 12; i++) { const x = 134.4 + i * 0.95, p = P(x, R.y0 + 0.05, 104 - Math.sin(i / 12 * Math.PI) * 14); lights += `<circle class="twinkle" style="animation-delay:${-i * 0.3}s" cx="${f1(p[0])}" cy="${f1(p[1])}" r="3" fill="${['#ffd27f', '#f7a8c4', '#fff6c9'][i % 3]}"/>`; }
        out.push({ id: 'trLights', x0: 134.2, y0: 64.0, x1: 146.0, y1: 64.05, svg: lights + wallArt(R, 141.8, 143.6, 50, 84, onWall(R, 141.95, 143.45, 54, 80, 60, 40, '<rect width="60" height="40" fill="#bfe3f7"/><path d="M0,30 Q20,18 30,26 T60,22 V40 H0Z" fill="#9fd39b"/><circle cx="46" cy="10" r="5" fill="#ffd27f"/>')), kind: 'town' });
      }
    },
    noodles: {
      name: 'Sakura Noodle Bar', clerk: 'kenji', R: { x0: 168, y0: 62, x1: 180, y1: 72 }, wall: '#fff0f3', floor: ['#fbf3ee', '#efe1dc'], signCol: '#e57a95', chair: '#e57a95',
      welcome: 'Irasshaimase! Welcome to Sakura Noodle Bar. Have a seat, the broth has been simmering all day.',
      take: [],
      dine: { title: 'Noodles for two', note: 'Choose a bowl each. Add a side or dessert if you like.', base: 4, mains: [['ramen', 'Shoyu ramen', 18, 'bowl', '#e9b27a'], ['udon', 'Kitsune udon', 16, 'bowl', '#f6e2b8'], ['curry', 'Curry rice', 17, 'bowl', '#e0a63a'], ['soba', 'Cold soba', 15, 'bowl', '#b9a08a']], extras: [['gyoza', 'Gyoza to share', 10, 'bun', '#f2d2a0'], ['mochi', 'Strawberry mochi', 8, 'cake', '#ffd6e3'], ['boba', 'Bubble tea for two', 9, 'tall', '#d9b89a']], kind: 'dinner', love: 50, xp: 20, label: 'Dinner date at Sakura Noodle Bar' },
      tables: [[169.4, 66.2], [172.6, 66.2], [169.4, 69.4]], visit: { x: 175.0, y: 64.6 },
      decor(out, R) {
        let k = box(169.0, 62.3, 175.4, 63.0, 0, 38, '#b08a6a', { top: '#fff8f2' });
        [170.0, 171.6, 173.2].forEach(x => { const p = P(x, 62.65, 38); k += `<g transform="translate(${f1(p[0])},${f1(p[1])})"><path d="M-9,-12 H9 V0 Q0,4 -9,0Z" fill="#8d97ad" stroke="${OUT}" stroke-width="1"/><path class="steam" d="M-4,-16 q3,-4 0,-8 M4,-16 q3,-4 0,-8" stroke="#fff" stroke-width="1.6" fill="none"/></g>`; });
        out.push({ id: 'nbKitchen', x0: 169.0, y0: 62.3, x1: 175.4, y1: 63.0, svg: k, kind: 'town', block: true, tap: 'shop:counter' });
        for (let i = 0; i < 4; i++) { const p = P(169.6 + i * 1.8, 64.6, 112); out.push({ id: 'nbLantern' + i, x0: 169.4 + i * 1.8, y0: 64.5, x1: 169.6 + i * 1.8, y1: 64.7, kind: 'town', svg: `<g transform="translate(${f1(p[0])},${f1(p[1])})"><path d="M0,-30 V-14" stroke="#6b5878"/><ellipse rx="7" ry="9" fill="#ff8fa3" stroke="${OUT}" stroke-width="1"/><path d="M-6,0 H6" stroke="#e4526e"/></g>` }); }
        cat(out, 'nbTree', 'treeSakura', 176.0, 62.4);
      }
    }
  };

  // ---------- the cinema, the bank, the realty office, the storefront ----------
  const CINEMA = {
    name: 'Moonlight Cinema', clerk: 'nico', R: { x0: 214, y0: 30, x1: 228, y1: 42 }, wall: '#3f3a6b', floor: ['#5a4f8a', '#4f467c'], signCol: '#ffd27f',
    welcome: 'Welcome to Moonlight Cinema. Tickets and snacks at the counter, then find your seats.',
    TICKET: 15, SNACKS: 14, SCREEN: [215.0, 223.6], ROW: [{ y: 34.4, x0: 215.4, x1: 223.2 }, { y: 36.8, x0: 215.4, x1: 223.2 }]
  };
  const BANK = { name: 'Bloom Valley Bank', clerk: 'penny', R: { x0: 174, y0: 16, x1: 186, y1: 26 }, wall: '#eef1f6', floor: ['#f7f8fb', '#e6eaf1'], signCol: '#8fa6c8', welcome: 'Welcome to Bloom Valley Bank. Mr. Penny is at the teller window.' };
  const REALTY = { name: 'Bloom Realty', clerk: 'priya', R: { x0: 192, y0: 48, x1: 204, y1: 58 }, wall: '#e9f5ee', floor: ['#f7fbf8', '#e6f1ea'], signCol: '#7fbf9a', welcome: 'Welcome to Bloom Realty! The listings are on the back wall. Priya is happy to help.' };
  const DELI = { name: 'Special Delicakes', clerk: null, R: { x0: 194, y0: 0, x1: 206, y1: 10 }, wall: '#fff3ea', floor: ['#fbf4ee', '#efe4da'], signCol: '#f4b8c8', welcome: "Special Delicakes, still empty and full of dust sheets. One day this will be your bakery." };

  // ---------- new neighbours ----------
  const L = T.L;
  const NEW_NPCS = [
    { id: 'mabel', name: 'Mabel', job: 'Honeybun baker', mood: 'warm', from: 'edgeS', look: L({ hair: '#d8d0c8', hairStyle: 'curly', top: '#ffd27f', bottom: '#b08a6a', skin: '#f6d2bd' }),
      lines: ['Fresh honey buns, still warm!', 'The secret is a little extra butter. And love.', 'You two should try the strawberry shortcake.', 'I have been baking since five this morning!'],
      day: { morning: [['bakeryCounter', 90, 'work']], midday: [['bakeryCounter', 60, 'work'], ['square', 12, 'look']], evening: [['bakeryCounter', 30, 'work'], ['edgeS', 40, 'away']] } },
    { id: 'rosa', name: 'Rosa', job: 'Barista at Bloom and Brew', mood: 'bubbly', from: 'edgeS', look: L({ hair: '#5a3a2e', hairStyle: 'long', top: '#a98b74', bottom: '#4b5a92', skin: '#e9bf9e' }),
      lines: ['I can draw a heart in your latte!', 'Matcha or caramel? Why not both.', 'The window seat is the coziest.', 'Every couple in town has a favourite table here.'],
      day: { morning: [['cafeCounter', 90, 'work']], midday: [['cafeCounter', 60, 'work'], ['bench5', 12, 'sit']], evening: [['cafeCounter', 30, 'work'], ['edgeS', 40, 'away']] } },
    { id: 'marco', name: 'Marco', job: 'Owner of Luna Trattoria', mood: 'cheerful', from: 'edgeS', look: L({ hair: '#2e2420', hairStyle: 'short', top: '#ffffff', bottom: '#3a2e3a', skin: '#dcae8c' }),
      lines: ['A table for two? For you, the best one!', 'My nonna\'s tiramisu recipe. Do not tell anyone.', 'Candlelight makes everything taste better.', 'Mangia, mangia!'],
      day: { morning: [['martShop', 15, 'look'], ['square', 15, 'look'], ['trattoriaCounter', 40, 'work']], midday: [['trattoriaCounter', 70, 'work']], evening: [['trattoriaCounter', 80, 'work']] } },
    { id: 'kenji', name: 'Kenji', job: 'Chef at Sakura Noodle Bar', mood: 'calm', from: 'edgeS', look: L({ hair: '#1f1a1e', hairStyle: 'crop', top: '#e57a95', bottom: '#3a2e3a', skin: '#f1c7a8' }),
      lines: ['The broth simmers for twelve hours.', 'Slurping is a compliment here!', 'Try the strawberry mochi for dessert.', 'Good noodles, good company.'],
      day: { morning: [['bench6', 20, 'sit'], ['noodlesCounter', 50, 'work']], midday: [['noodlesCounter', 70, 'work']], evening: [['noodlesCounter', 80, 'work']] } },
    { id: 'nico', name: 'Nico', job: 'Moonlight Cinema attendant', mood: 'dreamy', from: 'edgeS', look: L({ hair: '#8a5a3a', hairStyle: 'curly', top: '#3f3a6b', bottom: '#2c2850', skin: '#f6d2bd' }),
      lines: ['Back row or middle? Middle is best for couples.', 'Detective Mittens is my favourite. Do not tell the other films.', 'Extra butter on the popcorn? Always.', 'Phones on silent, hearts on loud!'],
      day: { morning: [['square', 20, 'look'], ['cinemaCounter', 40, 'work']], midday: [['cinemaCounter', 70, 'work']], evening: [['cinemaCounter', 90, 'work']] } },
    { id: 'penny', name: 'Mr. Penny', job: 'Banker', mood: 'precise', from: 'edgeS', look: L({ hair: '#8d8d8d', hairStyle: 'short', top: '#8fa6c8', bottom: '#3a3f5a', skin: '#f6d2bd', glasses: 'rect' }),
      lines: ['A coin saved is a coin that can grow.', 'Savings earn a little interest every week.', 'Saving for something special? I can help with that.', 'Good morning! Or is it afternoon? I lose track counting.'],
      day: { morning: [['bankCounter', 90, 'work']], midday: [['bankCounter', 60, 'work'], ['cafeShop', 15, 'look']], evening: [['edgeS', 60, 'away']] } },
    { id: 'priya', name: 'Priya', job: 'Bloom Realty agent', mood: 'upbeat', from: 'edgeS', look: L({ hair: '#2e2420', hairStyle: 'long', top: '#7fbf9a', bottom: '#4b5a92', skin: '#c9956f' }),
      lines: ['Every home has a story. What will yours be?', 'The Hillside house has the most amazing sunsets.', 'Bigger homes are coming on the market soon!', 'Have you found your dream home in the listings?'],
      day: { morning: [['realtyCounter', 80, 'work']], midday: [['realtyCounter', 50, 'work'], ['cafeShop', 15, 'look']], evening: [['square', 15, 'look'], ['edgeS', 40, 'away']] } }
  ];
  NEW_NPCS.forEach(n => { if (!T.NPCS.some(x => x.id === n.id)) T.NPCS.push(n); });

  // register every interior; clerks stand behind the counter, customers wait in front of it
  const counterOf = R => ({ x: R.x1 - 1.8, y: R.y0 + 6.9 });
  const placeIds = { bakery: EAT.bakery, cafe: EAT.cafe, trattoria: EAT.trattoria, noodles: EAT.noodles, cinema: CINEMA, bank: BANK, realty: REALTY, delicakes: DELI };
  Object.entries(placeIds).forEach(([id, d]) => {
    const c = counterOf(shiftR(id, d.R));
    T.PLACES[id + 'Counter'] = { x: c.x, y: c.y, in: id };
    if (d.visit) T.PLACES[id + 'Shop'] = Object.assign({ in: id }, shiftPt(id, d.visit));
  });
  T.PLACES.cinemaLobby = Object.assign({ in: 'cinema' }, shiftPt('cinema', { x: 223.0, y: 39.8 }));

  return { reg, shiftPt, shiftSVG, shiftR, SEATS_OLD, MOVE, EAT, CINEMA, BANK, REALTY, DELI, SEATS, dishSVG, tableFor2, cat, wallArt, onWall, mk, btn, fmt, f1, day, dayNum, role, other, S, C, NEW_NPCS };
})();
