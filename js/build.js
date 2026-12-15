// Build Mode: buy, place, move, turn, recolour, store and sell furniture, and decorate each room.
// Everything is saved in the shared database, one document per piece, so both of you can decorate.
window.UWB = window.UWB || {};

UWB.build = (() => {
  const S = () => UWB.store, E = UWB.econ, CAT = UWB.catalog, HS = UWB.house, I = UWB.iso;
  const C = () => UWB.config;
  const ICON = (n, s) => UWB.icons.svg(n, s);
  const { P } = I;
  const role = () => (UWB.me && UWB.me.get()) || 'you';
  const other = () => (role() === 'you' ? 'her' : 'you');
  const fmt = n => Math.round(n).toLocaleString();
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (text, cls, f, title) => { const b = mk('button', cls || '', text); b.type = 'button'; if (title) b.title = title; b.addEventListener('click', e => { e.stopPropagation(); f(e); }); return b; };
  const SNAP = 0.25;
  const snap = v => Math.round(v / SNAP) * SNAP;
  const now = () => Date.now();

  // ---------- the furniture that came with the house ----------
  // Every original piece can be moved. Decorative ones can also be put away. Rotation is for new furniture.
  const BUILTIN = {
    bed: { name: 'Our bed', pieces: ['bed'], spots: ['bed', 'pillows', 'bedNap'], keep: true },
    nightstand: { name: 'Nightstand', pieces: ['nightstand'] },
    wardrobe: { name: 'Wardrobe', pieces: ['wardrobe'], spots: ['wardrobe'], keep: true },
    dogbed: { name: 'Pup bed', pieces: ['dogbed'], spots: ['dogbed'], keep: true },
    plant1: { name: 'Potted plant', pieces: ['plant1'] },
    fireplace: { name: 'Fireplace', pieces: ['fireplace'], spots: ['fireplace'], keep: true },
    sofa: { name: 'Sofa', pieces: ['sofaBack', 'sofaSeat'], spots: ['sofa', 'seats', 'sofaNap'], keep: true },
    coffee: { name: 'Coffee table', pieces: ['coffee'], spots: ['book'], keep: true },
    tv: { name: 'Television', pieces: ['tv'], keep: true },
    lamp: { name: 'Floor lamp', pieces: ['lamp'] },
    bookshelf: { name: 'Bookshelf', pieces: ['bookshelf'] },
    plant2: { name: 'Potted plant', pieces: ['plant2'] },
    fridge: { name: 'Fridge', pieces: ['fridge'], spots: ['fridge'], keep: true },
    dining: { name: 'Dining set', pieces: ['table', 'chairN1', 'chairN2', 'chairS1', 'chairS2'], spots: ['table', 'chairs'], keep: true },
    plant3: { name: 'Potted plant', pieces: ['plant3'] },
    bench: { name: 'Porch bench', pieces: ['bench'], spots: ['bench'], keep: true },
    porchPlant: { name: 'Porch plant', pieces: ['porchPlant'] },
    doghouse: { name: 'Doghouse', pieces: ['doghouse'], spots: ['doghouse', 'houseNap'], keep: true },
    bowl: { name: 'Pup bowl', pieces: ['bowl'], spots: ['bowl'], keep: true },
    tree: { name: 'Cherry tree', pieces: ['tree'] },
    mailbox: { name: 'Mailbox', pieces: ['mailbox'], spots: ['mailbox'], keep: true },
    bush0: { name: 'Bush', pieces: ['bush0'] }, bush1: { name: 'Bush', pieces: ['bush1'] }, bush2: { name: 'Bush', pieces: ['bush2'] }
  };
  const PIECE_GROUP = {};
  Object.keys(BUILTIN).forEach(g => BUILTIN[g].pieces.forEach(p => { PIECE_GROUP[p] = g; }));
  // Surfaces small things can sit on (height of the top).
  const SURFACE = { nightstand: 30, coffee: 20, table: 38, counterA: 40, counterD: 40, counterE: 40, bookshelf: 84 };
  // where the pups nap on furniture, so those spots travel with it
  if (!HS.SPOT.bedNap) Object.assign(HS.SPOT, { bedNap: { x: 2.4, y: 2.5 }, sofaNap: { x: 12.1, y: 1.0 }, houseNap: { x: 16.2, y: 13.45 } });
  const BASE_SPOT = JSON.parse(JSON.stringify(HS.SPOT));
  // Original pieces can face the other way (a mirror turn) and take on a new tint.
  const HUES = [0, 35, 95, 165, 215, 285];
  const baseBoxes = {};
  function baseBox(g) {
    if (!baseBoxes[g]) {
      const ps = HS.pieces(K ? K.st() : {}).filter(p => BUILTIN[g].pieces.includes(p.id));
      baseBoxes[g] = ps.length ? ps.reduce((a, p) => ({ x0: Math.min(a.x0, p.x0), y0: Math.min(a.y0, p.y0), x1: Math.max(a.x1, p.x1), y1: Math.max(a.y1, p.y1) }), { x0: 99, y0: 99, x1: -99, y1: -99 }) : { x0: 0, y0: 0, x1: 1, y1: 1 };
    }
    const b = baseBoxes[g];
    return { cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2 };
  }
  function layoutOf(g) { const o = D.layout[g] || {}; return { dx: Number(o.dx) || 0, dy: Number(o.dy) || 0, flip: !!o.flip, hue: Number(o.hue) || 0, stored: !!o.stored }; }
  const reflect = (x, y, c) => [c.cx + (y - c.cy), c.cy + (x - c.cx)];
  function boundsFor(g, s, p) {
    let { x0, y0, x1, y1 } = p;
    if (s.flip) { const c = baseBox(g); const a = reflect(x0, y0, c), b = reflect(x1, y1, c); x0 = Math.min(a[0], b[0]); x1 = Math.max(a[0], b[0]); y0 = Math.min(a[1], b[1]); y1 = Math.max(a[1], b[1]); }
    return { x0: x0 + s.dx, y0: y0 + s.dy, x1: x1 + s.dx, y1: y1 + s.dy };
  }
  function xf(g, s) {
    s = s || layoutOf(g);
    let t = `translate(${((s.dx - s.dy) * 32).toFixed(1)},${((s.dx + s.dy) * 16).toFixed(1)})`;
    if (s.flip) { const c = baseBox(g); t += ` translate(${((c.cx - c.cy) * 64).toFixed(1)},0) scale(-1,1)`; }
    return t;
  }
  const hueFilter = h => (h ? `hue-rotate(${h}deg) saturate(1.08)` : '');

  const D = { insts: {}, layout: {}, rooms: {}, struct: { removed: [], bath: false }, light: { tint: 'warm', bright: 0.7 }, wish: {}, loaded: false };
  let K = null;               // the home scene's internals, while it's open
  let unsubs = [];
  let rebuildT = null;

  // ---------- reading what's saved ----------
  function attach(k) {
    K = k;
    unsubs.forEach(u => u()); unsubs = [];
    unsubs.push(S().watch('furni', rows => { D.insts = Object.fromEntries(rows.filter(r => r.item && CAT.BY_ID[r.item]).map(r => [r.id, r])); changed(); }));
    unsubs.push(S().watch('layout', rows => { D.layout = Object.fromEntries(rows.map(r => [r.id, r])); changed(); }));
    unsubs.push(S().watch('home', rows => {
      const m = Object.fromEntries(rows.map(r => [r.id, r]));
      D.rooms = m.rooms || {};
      D.struct = { removed: Array.isArray((m.structure || {}).removed) ? m.structure.removed : [], bath: !!(m.structure || {}).bath };
      D.light = Object.assign({ tint: 'warm', bright: 0.7 }, m.lighting || {});
      changed();
    }));
    unsubs.push(S().watch('wish', rows => { D.wish = Object.fromEntries(rows.map(r => [r.id, r])); if (shop.open) drawShop(); }));
    D.loaded = true;
  }
  function detach() { exit(true); unsubs.forEach(u => u()); unsubs = []; K = null; }
  function changed() {
    if (!K) return;
    if (ghost && ghost.dragging) { ghost.pending = true; return; }
    clearTimeout(rebuildT);
    rebuildT = setTimeout(() => { rebuild(); if (shop.open) drawShop(); }, 40);
  }
  function rebuild() {
    if (!K) return;
    HS.setOptions(D.struct);
    applySpots();
    K.setFloor(HS.floorSVG(D.rooms));
    K.rebuild();
    drawFlat();
    K.updateLighting(true);
    if (active) { drawGrid(); if (sel) showSelection(); }
  }
  function applySpots() {
    const SP = HS.SPOT;
    const reset = (k) => { const b = BASE_SPOT[k]; if (Array.isArray(b)) b.forEach((p, i) => { SP[k][i].x = p.x; SP[k][i].y = p.y; }); else if (b) { SP[k].x = b.x; SP[k].y = b.y; } };
    Object.keys(BASE_SPOT).forEach(reset);
    Object.keys(BUILTIN).forEach(g => {
      const o = D.layout[g];
      if (!o || o.stored) return;
      const s = layoutOf(g), c = s.flip ? baseBox(g) : null;
      (BUILTIN[g].spots || []).forEach(k => { const v = SP[k]; (Array.isArray(v) ? v : [v]).forEach(p => { if (c) { const r = reflect(p.x, p.y, c); p.x = r[0]; p.y = r[1]; } p.x += s.dx; p.y += s.dy; }); });
    });
  }
  const offsetOf = g => { const o = D.layout[g]; return o && !o.stored ? [Number(o.dx) || 0, Number(o.dy) || 0] : [0, 0]; };

  // ---------- pieces for the scene ----------
  // For an original piece: { dx, dy, stored } or null.
  function builtin(pieceId) {
    const g = PIECE_GROUP[pieceId];
    if (!g || !D.layout[g]) return null;
    const s = layoutOf(g);
    return { stored: s.stored, bounds: p => boundsFor(g, s, p), transform: s.dx || s.dy || s.flip ? xf(g, s) : '', filter: hueFilter(s.hue) };
  }
  const flipped = g => layoutOf(g).flip;
  function footOf(inst) { const it = CAT.BY_ID[inst.item]; const [w, d] = CAT.size(it, inst.rot || 0); return { x0: inst.x, y0: inst.y, x1: inst.x + w, y1: inst.y + d }; }
  function stateOf(uid, inst) { return { photo: inst.photo, on: inst.on, full: K && K.bowlFull && K.bowlFull(), sleepers: K && K.fsleep ? K.fsleep()[uid] : null }; }
  function svgFor(uid) {
    const inst = D.insts[uid] || (ghost && ghost.uid === uid ? ghost : null);
    if (!inst) return '';
    const it = CAT.BY_ID[inst.item];
    let s = CAT.draw(it, inst.x, inst.y, inst.rot || 0, inst.color || 0, stateOf(uid, inst));
    if (inst.z) { const lift = inst.z; s = `<g transform="translate(0,${-lift})">${s}</g>`; }
    return s;
  }
  function pieceList() {
    const out = [];
    Object.keys(D.insts).forEach(uid => {
      const inst = D.insts[uid];
      if (!inst.placed || (inst.gift && !inst.gift.opened)) return;
      const it = CAT.BY_ID[inst.item];
      if (it.wall || it.flat) return;
      const f = footOf(inst);
      out.push(Object.assign(f, { id: 'f:' + uid, svg: svgFor(uid), block: !it.small && !it.flatPet, tap: 'f:' + uid, kind: 'furni', uid, forceAfter: inst.on_ || null }));
    });
    return out;
  }
  // Rugs, paths and things on walls are drawn flat, under everything else.
  function drawFlat() {
    if (!K) return;
    let floor = '', walls = '';
    Object.keys(D.insts).forEach(uid => {
      const inst = D.insts[uid];
      if (!inst.placed || (inst.gift && !inst.gift.opened)) return;
      const it = CAT.BY_ID[inst.item];
      if (!it.wall && !it.flat) return;
      const s = `<g data-obj="f:${uid}" class="flatfurni">${CAT.draw(it, inst.x, inst.y, inst.rot || 0, inst.color || 0, stateOf(uid, inst))}</g>`;
      if (it.wall) walls += s; else floor += s;
    });
    K.setFlat(floor, walls);
  }

  // ---------- what furniture does ----------
  function frontSpot(inst, out = 0.55) {
    const it = CAT.BY_ID[inst.item];
    if (it.wall) { const u = inst.x + it.w / 2; return (inst.rot || 0) % 2 ? { x: 0.8, y: inst.y + it.w / 2 } : { x: u, y: 0.8 }; }
    const m = CAT_mapper(inst);
    const [x, y] = m(it.w / 2, it.d + out);
    return { x, y };
  }
  function CAT_mapper(inst) {
    const it = CAT.BY_ID[inst.item], rot = inst.rot || 0, W = it.w, Dd = it.d, x0 = inst.x, y0 = inst.y;
    if (rot === 1) return (u, v) => [x0 + v, y0 + W - u];
    if (rot === 2) return (u, v) => [x0 + W - u, y0 + Dd - v];
    if (rot === 3) return (u, v) => [x0 + Dd - v, y0 + u];
    return (u, v) => [x0 + u, y0 + v];
  }
  function seat(kind) {
    const uid = String(kind).replace(/^f:/, ''), inst = D.insts[uid];
    if (!inst) return null;
    const it = CAT.BY_ID[inst.item];
    if (!it.seats) return null;
    const m = CAT_mapper(inst), rot = inst.rot || 0;
    const fr = [[0, 1], [1, 0], [0, -1], [-1, 0]][rot];
    const view = I.viewFor((fr[0] - fr[1]) * 32, (fr[0] + fr[1]) * 16);
    return { spots: it.seats.map(([u, v]) => { const [x, y] = m(u, v); return { x, y }; }), stand: frontSpot(inst, 0.5), view, after: rot < 2 ? 'f:' + uid : null, before: rot >= 2 ? 'f:' + uid : null };
  }
  async function toggle(uid, key = 'on') {
    const inst = D.insts[uid];
    if (!inst) return;
    const it = CAT.BY_ID[inst.item];
    const cur = it.func === 'fire' ? inst.on !== false : !!inst.on;
    await S().set('furni/' + uid, Object.assign({}, inst, { [key]: !cur }));
  }
  const FUNC = {
    bed: (uid) => ({ icon: 'moon', label: 'Sleep here', run: () => K.sleepIn(uid) }),
    seat: (uid) => ({ icon: 'heart', label: 'Sit here', run: () => K.sit('f:' + uid) }),
    swing: (uid) => ({ icon: 'heart', label: 'Swing together', run: () => K.sit('f:' + uid, true) }),
    wardrobe: () => ({ icon: 'shirt', label: 'Wardrobe', run: () => K.changeOutfit() }),
    vanity: () => ({ icon: 'shirt', label: 'Fix your hair', run: () => { K.sparkleMe(); K.say('Looking lovely.'); } }),
    fridge: () => ({ icon: 'pantry', label: 'Fridge notes & pantry', run: () => K.openFridge() }),
    stove: () => ({ icon: 'cookie', label: 'Bake cookies', run: () => K.bake() }),
    wash: () => ({ icon: 'cloud', label: 'Freshen up', run: async () => { K.bubblesMe(); const soap = E.have({ soap: 1 }) && !E.cooling('wash'); if (soap) { await E.use({ soap: 1 }, 'Bubble soap', 'use'); K.bubblesMe(); } K.say(soap ? 'Bubbly, fresh and clean!' : 'Fresh and clean! (Bubble soap from Bloom Mart makes it extra bubbly.)'); E.earn('wash', { xp: soap ? 5 : 2 }); } }),
    lamp: (uid, inst) => ({ icon: 'bulb', label: inst.on ? 'Turn off' : 'Turn on', run: () => toggle(uid) }),
    tv: (uid, inst) => ({ icon: 'tv', label: inst.on ? 'Turn the TV off' : 'Turn the TV on', run: () => toggle(uid) }),
    fire: (uid, inst) => ({ icon: 'fire', label: inst.on === false ? 'Light the fire' : 'Let the fire rest', run: () => toggle(uid) }),
    music: (uid, inst) => ({ icon: 'heart', label: inst.on ? 'Stop the record' : 'Play a record', run: () => toggle(uid) }),
    games: () => ({ icon: 'laugh', label: 'Play games together', run: () => K.playGames() }),
    treat: () => ({ icon: 'cookie', label: 'Make something warm for two', run: () => K.treat() }),
    bowl: () => ({ icon: 'bone', label: 'Feed the pups', run: () => K.feed() }),
    frame: () => ({ icon: 'heart', label: 'Photo frame', run: () => K.say('This frame is ready for your photos. They will appear here when the Scrapbook arrives.') })
  };
  function acts() {
    const out = [];
    Object.keys(D.insts).forEach(uid => {
      const inst = D.insts[uid];
      if (!inst.placed || (inst.gift && !inst.gift.opened)) return;
      const it = CAT.BY_ID[inst.item];
      if (!it.func || !FUNC[it.func]) return;
      const a = FUNC[it.func](uid, inst);
      out.push(Object.assign({ id: 'f:' + uid, at: frontSpot(inst, 0.3), r: Math.max(it.w, it.d) / 2 + 0.9, uid }, a));
    });
    return out;
  }
  function petSpots() {
    return Object.keys(D.insts).filter(uid => { const i = D.insts[uid]; return i.placed && CAT.BY_ID[i.item].func === 'petbed'; }).map(uid => {
      const f = footOf(D.insts[uid]); return { x: (f.x0 + f.x1) / 2, y: (f.y0 + f.y1) / 2, z: 6, after: 'f:' + uid };
    });
  }
  const LIGHT = { warm: { name: 'Warm', glow: '#fff1c9', tint: '#ffd9a0' }, pink: { name: 'Rosy', glow: '#ffd6e3', tint: '#ffb3c6' }, lavender: { name: 'Lavender', glow: '#e9dcff', tint: '#c7b3f0' }, white: { name: 'Daylight', glow: '#ffffff', tint: '#f4f4ff' }, mint: { name: 'Mint', glow: '#dff6ea', tint: '#bfe3d0' } };
  function lighting() { const l = LIGHT[D.light.tint] || LIGHT.warm; return { glow: l.glow, tint: l.tint, bright: Math.max(0, Math.min(1, Number(D.light.bright))) }; }

  // =====================================================================
  // Build Mode
  // =====================================================================
  let active = false, sel = null, ghost = null, gridOn = true;
  const undoStack = [], redoStack = [];
  let ui = null;

  function enter() {
    if (!K || active) return;
    active = true;
    document.body.classList.add('building');
    K.stopMe();
    K.camTo(9.5, 9, 0.72);
    buildUi();
    drawGrid();
    shop.open = window.innerWidth > 720;
    drawShop();
    K.say('Build Mode: tap furniture to move it, or pick something new from the shop.');
  }
  function exit(silent) {
    if (!active) return;
    cancelGhost();
    deselect();
    active = false;
    document.body.classList.remove('building');
    if (ui) { ui.root.remove(); ui = null; }
    drawGrid();
    if (K && !silent) { K.camReset(); K.say('All done decorating.'); }
  }

  // ---------- validity ----------
  const EPS = 0.001;
  const inside = (f, r) => f.x0 >= r[0] - EPS && f.y0 >= r[1] - EPS && f.x1 <= r[2] + EPS && f.y1 <= r[3] + EPS;
  const hit = (a, b) => a.x0 < b.x1 - EPS && b.x0 < a.x1 - EPS && a.y0 < b.y1 - EPS && b.y0 < a.y1 - EPS;
  function doorZones() {
    const z = [];
    HS.DOORS.concat(HS.DOORWAYS).forEach(d => {
      if (d.axis === 'y') z.push({ x0: d.from - 0.1, y0: d.at - 0.75, x1: d.to + 0.1, y1: d.at + 0.75 });
      else z.push({ x0: d.at - 0.75, y0: d.from - 0.1, x1: d.at + 0.75, y1: d.to + 0.1 });
    });
    if (D.struct.bath) z.push({ x0: 17.25, y0: 7.9, x1: 18.75, y1: 9.5 });
    return z;
  }
  // The pieces a ghost is allowed to ignore: itself.
  function selfIds(g) { return g.group ? BUILTIN[g.group].pieces : g.uid ? ['f:' + g.uid] : []; }
  function ghostFoot(g) {
    if (g.group) {
      const ids = BUILTIN[g.group].pieces;
      return HS.pieces(K.st()).filter(p => ids.includes(p.id)).map(p => Object.assign(boundsFor(g.group, { dx: g.dx, dy: g.dy, flip: !!g.flip }, p), { id: p.id, block: p.block }));
    }
    return [footOf(g)];
  }
  function validate(g, deep) {
    const it = g.item ? CAT.BY_ID[g.item] : null;
    const feet = ghostFoot(g);
    const all = feet.reduce((a, f) => ({ x0: Math.min(a.x0, f.x0), y0: Math.min(a.y0, f.y0), x1: Math.max(a.x1, f.x1), y1: Math.max(a.y1, f.y1) }), { x0: 99, y0: 99, x1: -99, y1: -99 });
    g.z = 0; g.on_ = null;
    if (it && it.wall) {
      const [w] = CAT.size(it, 0);
      if ((g.rot || 0) % 2) { if (g.y < 0.15 || g.y + w > 10.85) return { ok: false, reason: 'Hang it on a back wall' }; }
      else if (g.x < 0.15 || g.x + w > 17.85) return { ok: false, reason: 'Hang it on a back wall' };
      const mine = { a: (g.rot || 0) % 2 ? g.y : g.x, b: ((g.rot || 0) % 2 ? g.y : g.x) + w };
      const clash = Object.keys(D.insts).some(uid => {
        if (uid === g.uid) return false;
        const o = D.insts[uid], oi = CAT.BY_ID[o.item];
        if (!o.placed || !oi.wall || (o.rot || 0) % 2 !== (g.rot || 0) % 2) return false;
        const a = (o.rot || 0) % 2 ? o.y : o.x;
        return mine.a < a + oi.w - 0.05 && a < mine.b - 0.05;
      });
      return clash ? { ok: false, reason: 'Something already hangs there' } : { ok: true };
    }
    if (!(HS.PROPERTY || HS.WALKABLE).some(r => inside(all, r))) return { ok: false, reason: 'It has to fit inside one room, the porch, the yard or the front lawn' };
    if (it && it.flat) return { ok: true };
    const ignore = selfIds(g);
    const others = K.pieces().filter(p => !ignore.includes(p.id));
    if (it && it.small) {
      const f = feet[0];
      const surf = others.find(p => {
        const h = SURFACE[p.id] != null ? SURFACE[p.id] : p.uid ? CAT.BY_ID[D.insts[p.uid].item].top : null;
        return h && inside(f, [p.x0, p.y0, p.x1, p.y1]);
      });
      if (surf) { g.z = SURFACE[surf.id] != null ? SURFACE[surf.id] : CAT.BY_ID[D.insts[surf.uid].item].top; g.on_ = surf.id; return { ok: true }; }
      const bump = others.find(p => (p.block || p.kind === 'furni') && hit(f, p));
      return bump ? { ok: false, reason: 'Put small things on a table, a shelf or the floor' } : { ok: true };
    }
    const blocks = feet.filter(f => f.block !== false);
    for (const f of blocks) {
      if (others.some(p => (p.block || p.kind === 'door' || p.kind === 'furni' || p.tap) && hit(f, p))) return { ok: false, reason: 'That spot is taken' };
      if (doorZones().some(z => hit(f, z))) return { ok: false, reason: 'Keep doorways clear' };
      const who = K.actors().find(a => a.x > f.x0 - 0.2 && a.x < f.x1 + 0.2 && a.y > f.y0 - 0.2 && a.y < f.y1 + 0.2);
      if (who) return { ok: false, reason: `${who.name || 'Someone'} is standing there` };
    }
    if (deep) {
      const r = reachable(g, others, blocks);
      if (!r.ok) return r;
    }
    return { ok: true };
  }
  // Can everyone still reach the important things, and every door?
  function reachable(g, others, blocks) {
    const list = others.concat(blocks.map(f => Object.assign({}, f, { block: true })));
    const { g: grid, GW, GH } = HS.buildGrid(list);
    const infl = new Uint8Array(GW * GH);
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      let b = 0;
      for (let dy = -1; dy <= 1 && !b; dy++) for (let dx = -1; dx <= 1 && !b; dx++) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH || grid[ny * GW + nx]) b = 1; }
      infl[y * GW + x] = b;
    }
    const me = K.me(), sx = Math.floor(me.x * HS.SUB), sy = Math.floor(me.y * HS.SUB);
    const seen = new Uint8Array(GW * GH), q = [];
    const startFree = (() => { for (let r = 0; r < 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const x = sx + dx, y = sy + dy; if (x >= 0 && y >= 0 && x < GW && y < GH && !infl[y * GW + x]) return y * GW + x; } return -1; })();
    if (startFree < 0) return { ok: true };
    seen[startFree] = 1; q.push(startFree);
    while (q.length) { const c = q.pop(), x = c % GW, y = (c - x) / GW; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) return; const n = ny * GW + nx; if (!seen[n] && !infl[n]) { seen[n] = 1; q.push(n); } }); }
    const reach = (pt, rad = 1.0) => {
      const gx = Math.floor(pt.x * HS.SUB), gy = Math.floor(pt.y * HS.SUB), R = Math.ceil(rad * HS.SUB);
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const x = gx + dx, y = gy + dy; if (x >= 0 && y >= 0 && x < GW && y < GH && seen[y * GW + x]) return true; }
      return false;
    };
    const SP = HS.SPOT;
    const targets = [['bed', SP.bed], ['sofa', SP.sofa], ['wardrobe', SP.wardrobe], ['fridge', SP.fridge], ['oven', SP.oven], ['dining table', SP.table], ['Love Garden', SP.garden], ['pups\u2019 bowl', SP.bowl], ['mailbox', SP.mailbox], ['fireplace', SP.fireplace], ['porch bench', SP.bench]];
    HS.DOORS.forEach(d => { const m = (d.from + d.to) / 2; targets.push(['door', d.axis === 'y' ? { x: m, y: d.at - 0.5 } : { x: d.at - 0.5, y: m }], ['door', d.axis === 'y' ? { x: m, y: d.at + 0.5 } : { x: d.at + 0.5, y: m }]); });
    acts().forEach(a => { if (a.uid !== g.uid) targets.push([CAT.BY_ID[D.insts[a.uid].item].name.toLowerCase(), a.at]); });
    for (const [name, pt] of targets) if (pt && !reach(pt)) return { ok: false, reason: `That would block the way to the ${name}` };
    return { ok: true };
  }

  // ---------- selection and the ghost ----------
  function pick(target) {
    const o = target && target.closest && target.closest('[data-obj]');
    if (!o) return null;
    const tap = o.getAttribute('data-obj');
    if (tap.startsWith('f:')) { const uid = tap.slice(2); return D.insts[uid] ? { uid } : null; }
    // find which original piece this element belongs to
    const p = K.pieces().find(x => x.el === o || x.el.contains(o));
    const g = p && PIECE_GROUP[p.id];
    return g ? { group: g } : null;
  }
  function pickAt(target) {
    const r = pick(target);
    if (r) return r;
    const g = target && target.closest && target.closest('g');
    if (!g) return null;
    const p = K.pieces().find(x => x.el === g || x.el.contains(target));
    const gr = p && PIECE_GROUP[p.id];
    if (gr) return { group: gr };
    if (p && p.uid) return { uid: p.uid };
    return null;
  }
  function select(s) {
    if (ghost) return;
    deselect();
    if (s.uid) {
      const inst = D.insts[s.uid];
      if (inst.held && inst.held.by !== role() && inst.held.until > now()) { K.say(`${C().names[inst.held.by]} is moving this right now.`); return; }
      if (inst.gift && !inst.gift.opened) return;
    }
    sel = s;
    showSelection();
  }
  function deselect() { sel = null; if (ui) ui.sel.hidden = true; K && K.highlight(null); }
  function selName(s) { return s.group ? BUILTIN[s.group].name : CAT.BY_ID[D.insts[s.uid].item].name; }
  function showSelection() {
    if (!ui || !sel) return;
    const s = sel, box = ui.sel;
    if (s.uid && !D.insts[s.uid]) { deselect(); return; }
    box.innerHTML = '';
    box.hidden = false;
    const title = mk('strong', '', selName(s));
    box.append(title);
    const row = mk('div', 'brow');
    if (s.uid) {
      const inst = D.insts[s.uid], it = CAT.BY_ID[inst.item];
      row.append(btn('Move', 'tiny', () => startGhost({ kind: 'move', uid: s.uid, item: inst.item, x: inst.x, y: inst.y, rot: inst.rot || 0, color: inst.color || 0 }), 'Or drag it'));
      row.append(btn('Turn', 'tiny', () => turnPlaced(s.uid), 'Rotate (R)'));
      row.append(btn('Copy', 'tiny', () => duplicate(s.uid), `Buy another for ${it.price}`));
      row.append(btn('Store', 'tiny ghost', () => store(s), 'Put it in your inventory'));
      row.append(btn(`Sell ${fmt(it.price * 0.75)}`, 'tiny ghost', () => sell(s.uid), 'Sell for 75% of the price'));
      box.append(row);
      const dots = mk('div', 'dots');
      it.colors.forEach((c, i) => { const d = btn('', 'dot' + ((inst.color || 0) === i ? ' on' : ''), () => recolor(s.uid, i), 'Colour'); d.style.background = c; dots.append(d); });
      box.append(dots);
    } else {
      const g = BUILTIN[s.group], cur = layoutOf(s.group);
      row.append(btn('Move', 'tiny', () => startGhost(Object.assign({ kind: 'builtin', group: s.group }, cur)), 'Or drag it'));
      row.append(btn('Turn', 'tiny', () => turnBuiltin(s.group), 'Face the other wall (R)'));
      if (!g.keep) row.append(btn('Store', 'tiny ghost', () => store(s)));
      box.append(row);
      const dots = mk('div', 'dots');
      HUES.forEach((h, i) => { const d = btn('', 'dot' + (cur.hue === h ? ' on' : ''), () => tintBuiltin(s.group, h), i ? 'Tint' : 'Original colours'); d.style.background = 'conic-gradient(#f7c3d2 0 33%, #c7b3f0 0 66%, #bfe3d0 0)'; d.style.filter = hueFilter(h); dots.append(d); });
      box.append(dots);
      box.append(mk('small', '', g.keep ? 'One of your original pieces: always yours, never charged again. It can move, turn and change tint, but stays in the house.' : 'One of your original pieces: move it, turn it, tint it or put it away.'));
    }
    row.append(btn('Done', 'tiny ghost', deselect));
    K.highlight(s.uid ? ['f:' + s.uid] : BUILTIN[s.group].pieces);
    placeFloat(box, s);
  }
  function anchorOf(s) {
    if (s.uid) { const f = footOf(D.insts[s.uid]); const it = CAT.BY_ID[D.insts[s.uid].item]; return P((f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2, it.wall ? 110 : 90); }
    const feet = ghostFoot(Object.assign({ group: s.group }, layoutOf(s.group)));
    const f = feet[0]; return P((f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2, 90);
  }
  function placeFloat(box, s) {
    const a = s.x != null && !s.group && !s.uid ? P(s.x, s.y, 90) : s === ghost ? ghostAnchor() : anchorOf(s);
    const sc = K.svgToClient(a[0], a[1]), st = document.getElementById('stage').getBoundingClientRect();
    const x = Math.max(8, Math.min(st.width - box.offsetWidth - 8, sc[0] - st.left - box.offsetWidth / 2));
    const y = Math.max(60, Math.min(st.height - box.offsetHeight - 70, sc[1] - st.top - box.offsetHeight - 10));
    box.style.left = `${x}px`; box.style.top = `${y}px`;
  }
  function ghostAnchor() { const f = ghostFoot(ghost).reduce((a, f) => ({ x: a.x + (f.x0 + f.x1) / 2 / ghostFoot(ghost).length, y: a.y + (f.y0 + f.y1) / 2 / ghostFoot(ghost).length }), { x: 0, y: 0 }); return P(f.x, f.y, 100); }

  // A ghost is something being placed: new from the shop, from storage, or being moved.
  function startGhost(g) {
    cancelGhost();
    const s = sel; deselect();
    ghost = Object.assign({ rot: 0, color: 0, dragging: false }, g);
    if (g.kind === 'new' || g.kind === 'owned') {
      // start in the middle of the screen, on the floor
      const c = K.viewCenter(), it = CAT.BY_ID[g.item], [w, d] = CAT.size(it, ghost.rot);
      ghost.x = snap(c.x - w / 2); ghost.y = snap(c.y - d / 2);
      if (it.wall) { ghost.y = 0.05; ghost.x = snap(Math.max(0.3, Math.min(16, c.x))); }
      nudgeToValid(ghost);
    }
    if (g.uid && D.insts[g.uid]) { K.hide(['f:' + g.uid], true); holdInst(g.uid, true); }
    if (g.group) K.hide(BUILTIN[g.group].pieces, true);
    void s;
    drawGhost();
    showGhostBar();
  }
  // Find the nearest spot that fits and blocks nothing (the full check is slower, so it runs a limited number of times).
  function nudgeToValid(g) {
    if (validate(g, true).ok) return true;
    const kx = g.group ? 'dx' : 'x', ky = g.group ? 'dy' : 'y';
    const x0 = g[kx], y0 = g[ky];
    let deepTries = 0;
    for (let r = 0.25; r < 9; r += 0.25) for (let a = 0; a < 16; a++) {
      const t = a / 16 * Math.PI * 2;
      if (CAT.BY_ID[g.item] && CAT.BY_ID[g.item].wall) { g[kx] = snap(x0 + Math.cos(t) * r); } else { g[kx] = snap(x0 + Math.cos(t) * r); g[ky] = snap(y0 + Math.sin(t) * r); }
      if (!validate(g).ok) continue;
      if (validate(g, true).ok) return true;
      if (deepTries++ > 40) break;
    }
    g[kx] = x0; g[ky] = y0;
    return false;
  }
  function cancelGhost() {
    if (!ghost) return;
    if (ghost.uid) { K.hide(['f:' + ghost.uid], false); holdInst(ghost.uid, false); }
    if (ghost.group) K.hide(BUILTIN[ghost.group].pieces, false);
    ghost = null;
    K && K.setGhost('', '');
    if (ui) ui.gbar.hidden = true;
  }
  function holdInst(uid, on) {
    const inst = D.insts[uid];
    if (!inst) return;
    const next = Object.assign({}, inst);
    if (on) next.held = { by: role(), until: now() + 30000 }; else delete next.held;
    delete next.id;
    S().set('furni/' + uid, next);
  }
  function drawGhost(deep) {
    if (!ghost || !K) return;
    const v = validate(ghost, deep);
    ghost.valid = v.ok; ghost.reason = v.reason;
    const it = ghost.item ? CAT.BY_ID[ghost.item] : null;
    let art = '';
    if (it) art = CAT.draw(it, ghost.x, ghost.y, ghost.rot, ghost.color, { on: true });
    else {
      const ids = BUILTIN[ghost.group].pieces;
      const f = hueFilter(ghost.hue);
      art = `<g transform="${xf(ghost.group, ghost)}"${f ? ` style="filter:${f}"` : ''}>${HS.pieces(K.st()).filter(p => ids.includes(p.id)).map(p => p.svg).join('')}</g>`;
    }
    if (ghost.z) art = `<g transform="translate(0,${-ghost.z})">${art}</g>`;
    const col = v.ok ? '#8fd6a3' : '#f29b9b';
    let foot = '';
    if (it && it.wall) {
      const [w] = CAT.size(it, 0), r = ghost.rot % 2;
      const a = r ? [0.04, ghost.y] : [ghost.x, 0.04], b = r ? [0.04, ghost.y + w] : [ghost.x + w, 0.04];
      foot = I.poly([I.pt(a[0], a[1], 20), I.pt(b[0], b[1], 20), I.pt(b[0], b[1], 120), I.pt(a[0], a[1], 120)], col, `opacity=".45" stroke="${col}"`);
    } else ghostFoot(ghost).forEach(f => { foot += I.poly([I.pt(f.x0, f.y0, ghost.z || 0), I.pt(f.x1, f.y0, ghost.z || 0), I.pt(f.x1, f.y1, ghost.z || 0), I.pt(f.x0, f.y1, ghost.z || 0)], col, `opacity=".5" stroke="${col}" stroke-width="2"`); });
    K.setGhost(foot, `<g class="ghostart${v.ok ? '' : ' bad'}">${art}</g>`);
    showGhostBar();
  }
  function showGhostBar() {
    if (!ui || !ghost) return;
    const bar = ui.gbar;
    bar.hidden = false;
    bar.innerHTML = '';
    const it = ghost.item ? CAT.BY_ID[ghost.item] : null;
    const name = it ? it.name : BUILTIN[ghost.group].name;
    const t = mk('strong', '', name);
    if (ghost.kind === 'new') t.append(mk('span', 'price', ` · ${fmt(it.price)}`));
    bar.append(t);
    bar.append(mk('small', ghost.valid ? 'ok' : 'bad', ghost.valid ? 'Drag it, or tap where it should go.' : ghost.reason || 'It doesn\u2019t fit there'));
    const row = mk('div', 'brow');
    const okLabel = ghost.kind === 'new' ? 'Buy & place' : 'Place here';
    const ok = btn(okLabel, 'tiny', () => commitGhost());
    ok.disabled = !ghost.valid;
    row.append(ok);
    if (!it) row.append(btn('Turn', 'tiny ghost', () => { ghost.flip = !ghost.flip; drawGhost(); }, 'Face the other wall (R)'));
    if (it) row.append(btn('Turn', 'tiny ghost', () => { ghost.rot = (ghost.rot + 1) % 4; if (it.wall) { ghost.x = ghost.rot % 2 ? 0.05 : ghost.y; ghost.y = ghost.rot % 2 ? Math.max(0.3, ghost.x) : 0.05; } drawGhost(); }, 'Rotate (R)'));
    row.append(btn('Cancel', 'tiny ghost', () => cancelGhost()));
    bar.append(row);
    if (it && ghost.kind === 'new') {
      const dots = mk('div', 'dots');
      it.colors.forEach((c, i) => { const d = btn('', 'dot' + (ghost.color === i ? ' on' : ''), () => { ghost.color = i; drawGhost(); }); d.style.background = c; dots.append(d); });
      bar.append(dots);
    }
  }
  async function commitGhost() {
    if (!ghost) return;
    const v = validate(ghost, true);
    if (!v.ok) { drawGhost(true); shake(); return; }
    const g = ghost;
    if (g.kind === 'new') {
      const it = CAT.BY_ID[g.item];
      const okBuy = await confirmBuy([{ item: g.item, color: g.color }], { placing: true });
      if (!okBuy) return;
      const uid = newUid();
      const charged = await E.charge('buy-' + uid, it.price, `Bought ${it.name}`, 'furniture');
      if (!charged) { K.say('Not enough Bloom Coins.'); return; }
      const doc = { item: g.item, x: g.x, y: g.y, rot: g.rot, color: g.color, z: g.z || 0, on_: g.on_ || null, placed: true, by: role(), at: now(), price: it.price };
      if (okBuy.gift) doc.gift = { from: role(), to: other(), opened: false }, doc.placed = false;
      await S().set('furni/' + uid, doc);
      pushUndo({ label: `buy ${it.name}`, undo: async () => { await S().remove('furni/' + uid); await E.credit('refund-' + uid + '-' + now(), it.price, `Returned ${it.name}`, 'refund'); }, redo: async () => { await E.charge('rebuy-' + uid + '-' + now(), it.price, `Bought ${it.name}`, 'furniture'); await S().set('furni/' + uid, doc); } });
      ghost = null; K.setGhost('', ''); ui.gbar.hidden = true;
      celebrate(g, okBuy.gift ? `Wrapped for ${C().names[other()]}!` : 'New furniture!');
      if (okBuy.gift) K.say(`Your gift is wrapped and waiting in ${C().names[other()]}'s storage.`);
      return;
    }
    if (g.kind === 'builtin') {
      const before = Object.assign({ dx: 0, dy: 0, stored: false }, D.layout[g.group] || {}); delete before.id;
      const after = { dx: g.dx, dy: g.dy, flip: !!g.flip, hue: Number(g.hue) || 0, stored: false, by: role(), at: now() };
      cancelGhost();
      await S().set('layout/' + g.group, after);
      pushUndo({ label: 'move', undo: () => S().set('layout/' + g.group, before), redo: () => S().set('layout/' + g.group, after) });
      celebrate(g); return;
    }
    // moving a piece, or placing one from storage
    const inst = D.insts[g.uid];
    const before = Object.assign({}, inst); delete before.id; delete before.held;
    const after = Object.assign({}, before, { x: g.x, y: g.y, rot: g.rot, z: g.z || 0, on_: g.on_ || null, placed: true });
    ghost = null; K.setGhost('', ''); ui.gbar.hidden = true;
    K.hide(['f:' + g.uid], false);
    await S().set('furni/' + g.uid, after);
    pushUndo({ label: 'move', undo: () => S().set('furni/' + g.uid, before), redo: () => S().set('furni/' + g.uid, after) });
    celebrate(g);
  }
  function celebrate(g, text) {
    const it = g.item ? CAT.BY_ID[g.item] : null;
    const f = ghostFoot(g)[0];
    K.puff((f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2, it && it.wall ? 80 : (g.z || 0) + 10);
    if (text) K.say(text);
  }
  function shake() { if (ui) { ui.gbar.classList.remove('shake'); void ui.gbar.offsetWidth; ui.gbar.classList.add('shake'); } }
  const newUid = () => `${now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

  async function turnBuiltin(group) {
    startGhost(Object.assign({ kind: 'builtin', group }, layoutOf(group), { flip: !layoutOf(group).flip }));
    if (ghost && nudgeToValid(ghost)) await commitGhost();
    else { drawGhost(true); K.say('No room to turn it here. Move it somewhere roomier first.'); }
  }
  async function tintBuiltin(group, hue) {
    const before = Object.assign({ dx: 0, dy: 0, stored: false }, D.layout[group] || {}); delete before.id;
    const after = Object.assign({}, before, { hue });
    await S().set('layout/' + group, after);
    pushUndo({ label: 'colour', undo: () => S().set('layout/' + group, before), redo: () => S().set('layout/' + group, after) });
  }
  async function turnPlaced(uid) {
    const inst = D.insts[uid], it = CAT.BY_ID[inst.item];
    const g = Object.assign({ kind: 'move', uid, item: inst.item, color: inst.color || 0 }, { x: inst.x, y: inst.y, rot: ((inst.rot || 0) + 1) % 4 });
    if (it.wall) { g.x = g.rot % 2 ? 0.05 : Math.max(0.3, inst.y); g.y = g.rot % 2 ? Math.max(0.3, inst.x) : 0.05; }
    startGhost(g);
    if (ghost && nudgeToValid(ghost)) await commitGhost();
    else K.say('No room to turn it here. Move it somewhere roomier.');
  }
  async function recolor(uid, i) {
    const inst = D.insts[uid];
    const before = Object.assign({}, inst); delete before.id;
    const after = Object.assign({}, before, { color: i });
    await S().set('furni/' + uid, after);
    pushUndo({ label: 'colour', undo: () => S().set('furni/' + uid, before), redo: () => S().set('furni/' + uid, after) });
  }
  function duplicate(uid) {
    const inst = D.insts[uid], it = CAT.BY_ID[inst.item];
    if (E.totals().coins < it.price) { K.say(`Another ${it.name.toLowerCase()} costs ${it.price}. Not enough Bloom Coins yet.`); return; }
    const g = { kind: 'new', item: inst.item, color: inst.color || 0, rot: inst.rot || 0 };
    startGhost(g);
    ghost.x = inst.x + 0.5; ghost.y = inst.y + 0.5; nudgeToValid(ghost); drawGhost();
  }
  async function store(s) {
    deselect();
    if (s.uid) {
      const inst = D.insts[s.uid];
      const before = Object.assign({}, inst); delete before.id;
      const after = Object.assign({}, before, { placed: false });
      await S().set('furni/' + s.uid, after);
      pushUndo({ label: 'store', undo: () => S().set('furni/' + s.uid, before), redo: () => S().set('furni/' + s.uid, after) });
      K.say(`${CAT.BY_ID[inst.item].name} is in your storage.`);
    } else {
      const before = Object.assign({ dx: 0, dy: 0, stored: false }, D.layout[s.group] || {}); delete before.id;
      const after = Object.assign({}, before, { stored: true });
      await S().set('layout/' + s.group, after);
      pushUndo({ label: 'store', undo: () => S().set('layout/' + s.group, before), redo: () => S().set('layout/' + s.group, after) });
      K.say(`${BUILTIN[s.group].name} is in your storage.`);
    }
  }
  async function sell(uid) {
    const inst = D.insts[uid];
    if (!inst) return;
    const it = CAT.BY_ID[inst.item], back = Math.round(it.price * 0.75);
    const ok = await confirmBox(`Sell the ${it.name.toLowerCase()} for ${fmt(back)} Bloom Coins?`, 'Sell');
    if (!ok) return;
    deselect();
    const before = Object.assign({}, inst); delete before.id; delete before.held;
    await E.credit('sell-' + uid, back, `Sold ${it.name}`);
    await S().remove('furni/' + uid);
    pushUndo({ label: 'sell', undo: async () => { await E.charge('unsell-' + uid + '-' + now(), back, `Kept ${it.name}`, 'furniture'); await S().set('furni/' + uid, before); }, redo: async () => { await E.credit('resell-' + uid + '-' + now(), back, `Sold ${it.name}`); await S().remove('furni/' + uid); } });
    K.say(`Sold for ${fmt(back)} Bloom Coins.`);
  }

  // Buy into storage (used by the Cozy Corner showroom): one fixed-id charge, one ownership record.
  async function purchase(itemId, color = 0, opts = {}) {
    const it = CAT.BY_ID[itemId];
    if (!it) return { ok: false, reason: 'Unknown item' };
    const uid = opts.uid || newUid();
    const charged = opts.free ? true : await E.charge('buy-' + uid, it.price, `Bought ${it.name}${opts.where ? ' at ' + opts.where : ''}`, 'furniture');
    if (!charged) return { ok: false, reason: `That costs ${fmt(it.price)}. You have ${fmt(E.totals().coins)} Bloom Coins.` };
    const doc = { item: itemId, x: 0, y: 0, rot: 0, color, placed: false, by: role(), at: now(), price: opts.free ? 0 : it.price, delivered: opts.where || '' };
    if (opts.gift) doc.gift = { from: role(), to: other(), opened: false };
    await S().set('furni/' + uid, doc);
    return { ok: true, uid };
  }
  // ---------- undo and redo ----------
  function pushUndo(op) { undoStack.push(op); if (undoStack.length > 60) undoStack.shift(); redoStack.length = 0; refreshTools(); }
  async function undo() { const op = undoStack.pop(); if (!op) return; await op.undo(); redoStack.push(op); refreshTools(); K.say(`Undid ${op.label}.`); }
  async function redo() { const op = redoStack.pop(); if (!op) return; await op.redo(); undoStack.push(op); refreshTools(); K.say(`Redid ${op.label}.`); }
  function refreshTools() { if (!ui) return; ui.undo.disabled = !undoStack.length; ui.redo.disabled = !redoStack.length; ui.grid.classList.toggle('on', gridOn); ui.shopBtn.classList.toggle('on', shop.open); }

  // ---------- grid ----------
  function drawGrid() {
    if (!K) return;
    if (!active || !gridOn) { K.setGrid(''); return; }
    let s = '';
    (HS.PROPERTY || HS.WALKABLE).forEach(([x0, y0, x1, y1]) => {
      for (let x = Math.ceil(x0); x <= x1; x++) s += `<path d="M${I.pt(x, y0)} L${I.pt(x, y1)}"/>`;
      for (let y = Math.ceil(y0); y <= y1; y++) s += `<path d="M${I.pt(x0, y)} L${I.pt(x1, y)}"/>`;
    });
    K.setGrid(s);
  }

  // ---------- pointer and keys (called by the home scene while building) ----------
  function down(e, world, target) {
    if (!active) return false;
    if (ghost) {
      const f = ghostFoot(ghost).reduce((a, f) => ({ x0: Math.min(a.x0, f.x0), y0: Math.min(a.y0, f.y0), x1: Math.max(a.x1, f.x1), y1: Math.max(a.y1, f.y1) }), { x0: 99, y0: 99, x1: -99, y1: -99 });
      const onGhost = (target && target.closest && target.closest('.ghostart')) || (world.x > f.x0 - 0.35 && world.x < f.x1 + 0.35 && world.y > f.y0 - 0.35 && world.y < f.y1 + 0.35) || (CAT.BY_ID[ghost.item || ''] || {}).wall;
      if (!onGhost) return false;
      ghost.dragging = true;
      ghost.grab = { wx: world.x, wy: world.y, x: ghost.x, y: ghost.y, dx: ghost.dx, dy: ghost.dy, sx: e.clientX, svgx: K.clientToSvg(e.clientX, e.clientY)[0] };
      return true;
    }
    const s = pickAt(target);
    if (s && sel && ((s.uid && s.uid === sel.uid) || (s.group && s.group === sel.group))) {
      // drag the selected piece straight away
      if (s.uid) { const inst = D.insts[s.uid]; startGhost({ kind: 'move', uid: s.uid, item: inst.item, x: inst.x, y: inst.y, rot: inst.rot || 0, color: inst.color || 0 }); }
      else startGhost(Object.assign({ kind: 'builtin', group: s.group }, layoutOf(s.group)));
      ghost.dragging = true;
      ghost.grab = { wx: world.x, wy: world.y, x: ghost.x, y: ghost.y, dx: ghost.dx, dy: ghost.dy, svgx: K.clientToSvg(e.clientX, e.clientY)[0] };
      return true;
    }
    return false;
  }
  let lastV = 0;
  function move(e, world) {
    if (!ghost || !ghost.dragging) return false;
    const gr = ghost.grab, it = ghost.item ? CAT.BY_ID[ghost.item] : null;
    if (it && it.wall) {
      const sx = K.clientToSvg(e.clientX, e.clientY)[0];
      const du = (sx - gr.svgx) / 32;
      if (ghost.rot % 2) ghost.y = snap(Math.max(0.1, (gr.y != null ? gr.y : 0) - du)); else ghost.x = snap(Math.max(0.1, gr.x + du));
    } else if (ghost.group) { ghost.dx = snap(gr.dx + world.x - gr.wx); ghost.dy = snap(gr.dy + world.y - gr.wy); }
    else { ghost.x = snap(gr.x + world.x - gr.wx); ghost.y = snap(gr.y + world.y - gr.wy); }
    const t = performance.now();
    if (t - lastV > 50) { lastV = t; drawGhost(); }
    return true;
  }
  function up() {
    if (!ghost || !ghost.dragging) return false;
    ghost.dragging = false;
    drawGhost(true);
    if (ghost.pending) { ghost.pending = false; changed(); }
    return true;
  }
  function tap(target, world) {
    if (!active) return false;
    if (ghost) {
      const it = ghost.item ? CAT.BY_ID[ghost.item] : null;
      if (it && it.wall) return true;
      const feet = ghostFoot(ghost), f = feet[0];
      if (ghost.group) { ghost.dx = snap(ghost.dx + world.x - (f.x0 + f.x1) / 2); ghost.dy = snap(ghost.dy + world.y - (f.y0 + f.y1) / 2); }
      else { ghost.x = snap(world.x - (f.x1 - f.x0) / 2); ghost.y = snap(world.y - (f.y1 - f.y0) / 2); }
      drawGhost(true);
      return true;
    }
    const s = pickAt(target);
    if (s) select(s); else deselect();
    return true;
  }
  function key(e) {
    if (!active) return false;
    if (e.type !== 'keydown') return /^(Arrow|Key[WASD])/.test(e.code);
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'z') { e.shiftKey ? redo() : undo(); e.preventDefault(); return true; }
    if ((e.ctrlKey || e.metaKey) && k === 'y') { redo(); e.preventDefault(); return true; }
    if (k === 'r') { if (ghost && ghost.item) { ghost.rot = (ghost.rot + 1) % 4; drawGhost(true); } else if (ghost && ghost.group) { ghost.flip = !ghost.flip; drawGhost(true); } else if (sel && sel.uid) turnPlaced(sel.uid); else if (sel && sel.group) turnBuiltin(sel.group); return true; }
    if (k === 'escape') { if (ghost) cancelGhost(); else if (sel) deselect(); else exit(); return true; }
    if (k === 'enter' && ghost) { commitGhost(); return true; }
    if ((k === 'delete' || k === 'backspace') && sel) { store(sel); return true; }
    const pan = { arrowup: [0, -1], keyw: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0] }[k] || { KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] }[e.code];
    if (pan) { K.pan(pan[0] * 60, pan[1] * 60); return true; }
    return false;
  }

  // ---------- confirmation ----------
  function confirmBox(text, okText = 'Yes', extra) {
    return new Promise(res => {
      const root = document.getElementById('stage');
      const o = mk('div', 'bconfirm');
      const card = mk('div', 'bcard');
      card.append(mk('p', '', text));
      if (extra) card.append(extra);
      const row = mk('div', 'brow');
      const done = v => { o.remove(); res(v); };
      row.append(btn(okText, '', () => done(true)), btn('Not now', 'ghost', () => done(false)));
      card.append(row); o.append(card); root.append(o);
      o.addEventListener('click', e => { if (e.target === o) done(false); });
    });
  }
  async function confirmBuy(lines, o = {}) {
    const total = lines.reduce((s, l) => s + CAT.BY_ID[l.item].price, 0);
    const bal = E.totals().coins;
    const ex = mk('div', 'bsum');
    lines.forEach(l => { const it = CAT.BY_ID[l.item]; const r = mk('div', 'bline'); r.innerHTML = `<span class="bth">${CAT.thumb(it, l.color)}</span>`; r.append(mk('span', '', it.name), mk('b', '', fmt(it.price))); ex.append(r); });
    ex.append(mk('div', 'btotal', `Total ${fmt(total)} · wallet ${fmt(bal)} → ${fmt(bal - total)}`));
    const giftL = mk('label', 'bgift');
    const cb = mk('input'); cb.type = 'checkbox';
    giftL.append(cb, document.createTextNode(` Wrap it as a gift for ${C().names[other()]}`));
    ex.append(giftL);
    if (bal < total) { K.say(`That costs ${fmt(total)}. You have ${fmt(bal)} Bloom Coins.`); return null; }
    const ok = await confirmBox(o.placing ? 'Buy this and place it here?' : `Buy ${lines.length} item${lines.length > 1 ? 's' : ''}?`, `Buy for ${fmt(total)}`, ex);
    return ok ? { gift: cb.checked } : null;
  }

  // =====================================================================
  // The shop panel
  // =====================================================================
  const shop = { open: false, tab: 'shop', cat: 'all', col: 'all', sort: 'featured', q: '', cart: [], room: 'bedroom', colorPick: {} };
  function buildUi() {
    const st = document.getElementById('stage');
    const root = mk('div', 'build-ui');
    root.innerHTML = `<div class="btools"></div><div class="bshop"></div><div class="bsel" hidden></div><div class="bgbar" hidden></div>`;
    st.append(root);
    ui = { root, tools: root.querySelector('.btools'), shop: root.querySelector('.bshop'), sel: root.querySelector('.bsel'), gbar: root.querySelector('.bgbar') };
    ['pointerdown', 'pointerup', 'wheel'].forEach(t => root.querySelectorAll('.bshop,.bsel,.bgbar,.btools').forEach(n => n.addEventListener(t, e => e.stopPropagation())));
    const t = ui.tools;
    ui.shopBtn = btn('', 'ib', () => { shop.open = !shop.open; drawShop(); refreshTools(); }, 'Shop');
    ui.shopBtn.innerHTML = ICON('cart', 22) + '<span>Shop</span>';
    ui.grid = btn('', 'ib', () => { gridOn = !gridOn; drawGrid(); refreshTools(); }, 'Grid');
    ui.grid.innerHTML = ICON('grid', 22) + '<span>Grid</span>';
    ui.undo = btn('', 'ib', undo, 'Undo (Ctrl+Z)'); ui.undo.innerHTML = ICON('undo', 22) + '<span>Undo</span>';
    ui.redo = btn('', 'ib', redo, 'Redo (Ctrl+Y)'); ui.redo.innerHTML = ICON('redo', 22) + '<span>Redo</span>';
    const done = btn('', 'ib done', () => exit(), 'Finish'); done.innerHTML = ICON('check', 22) + '<span>Done</span>';
    t.append(ui.shopBtn, ui.grid, ui.undo, ui.redo, done);
    refreshTools();
  }
  function drawShop() {
    if (!ui) return;
    const p = ui.shop;
    p.classList.toggle('open', shop.open);
    if (!shop.open) { p.innerHTML = ''; return; }
    const keepScroll = p.querySelector('.blist') ? p.querySelector('.blist').scrollTop : 0;
    const focusQ = document.activeElement && document.activeElement.classList.contains('bq');
    p.innerHTML = '';
    const head = mk('div', 'bhead');
    head.append(mk('strong', '', 'Furniture shop'));
    const bal = mk('span', 'bbal'); bal.innerHTML = ICON('coin', 16) + `<b>${fmt(E.totals().coins)}</b>`; head.append(bal);
    head.append(btn('×', 'ghost tiny bclose', () => { shop.open = false; drawShop(); refreshTools(); }, 'Hide the shop'));
    p.append(head);
    const owned = ownedList();
    const tabs = mk('div', 'btabs');
    [['shop', 'Shop'], ['owned', `Owned${owned.length ? ' ' + owned.length : ''}`], ['wish', 'Wishlist'], ['recent', 'Recent'], ['cart', `Cart${shop.cart.length ? ' ' + shop.cart.length : ''}`], ['rooms', 'Rooms']].forEach(([id, label]) => tabs.append(btn(label, 'btab' + (shop.tab === id ? ' on' : ''), () => { shop.tab = id; drawShop(); })));
    p.append(tabs);
    const list = mk('div', 'blist');
    if (shop.tab === 'shop') {
      const f = mk('div', 'bfilters');
      const q = mk('input', 'bq'); q.placeholder = 'Search furniture'; q.value = shop.q; q.setAttribute('aria-label', 'Search furniture');
      q.addEventListener('input', () => { shop.q = q.value; drawShop(); });
      f.append(q);
      const cats = mk('div', 'bchips');
      [['all', 'All']].concat(Object.entries(CAT.CATEGORIES)).forEach(([id, label]) => cats.append(btn(label, 'chip' + (shop.cat === id ? ' on' : ''), () => { shop.cat = id; drawShop(); })));
      f.append(cats);
      const sels = mk('div', 'bsels');
      const cs = mk('select'); cs.setAttribute('aria-label', 'Collection');
      [['all', 'All collections']].concat(Object.entries(CAT.COLLECTIONS).map(([k, v]) => [k, v.name])).forEach(([k, n]) => { const o = mk('option', '', n); o.value = k; if (shop.col === k) o.selected = true; cs.append(o); });
      cs.addEventListener('change', () => { shop.col = cs.value; drawShop(); });
      const ss = mk('select'); ss.setAttribute('aria-label', 'Sort');
      [['featured', 'Featured'], ['low', 'Price: low to high'], ['high', 'Price: high to low'], ['name', 'Name']].forEach(([k, n]) => { const o = mk('option', '', n); o.value = k; if (shop.sort === k) o.selected = true; ss.append(o); });
      ss.addEventListener('change', () => { shop.sort = ss.value; drawShop(); });
      sels.append(cs, ss); f.append(sels);
      p.append(f);
      let items = CAT.ITEMS.filter(it => (shop.cat === 'all' || it.cat === shop.cat) && (shop.col === 'all' || it.col === shop.col) && (!shop.q || (it.name + ' ' + CAT.COLLECTIONS[it.col].name + ' ' + CAT.CATEGORIES[it.cat]).toLowerCase().includes(shop.q.toLowerCase())));
      if (shop.sort === 'low') items.sort((a, b) => a.price - b.price); else if (shop.sort === 'high') items.sort((a, b) => b.price - a.price); else if (shop.sort === 'name') items.sort((a, b) => a.name.localeCompare(b.name));
      if (!items.length) list.append(mk('p', 'empty', 'Nothing matches. Try another word or category.'));
      items.forEach(it => list.append(card(it)));
      if (focusQ) setTimeout(() => { const n = p.querySelector('.bq'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 0);
    } else if (shop.tab === 'owned') {
      if (!owned.length) list.append(mk('p', 'empty', 'Nothing in storage. Things you store or buy into your cart land here, ready to place without paying again.'));
      owned.forEach(o => list.append(ownedCard(o)));
    } else if (shop.tab === 'wish') {
      const w = Object.keys(D.wish).filter(id => CAT.BY_ID[id]);
      if (!w.length) list.append(mk('p', 'empty', 'Tap the heart on anything you love to save it here.'));
      w.forEach(id => list.append(card(CAT.BY_ID[id])));
    } else if (shop.tab === 'recent') {
      const r = Object.keys(D.insts).map(uid => D.insts[uid]).filter(i => i.at).sort((a, b) => b.at - a.at).slice(0, 12);
      if (!r.length) list.append(mk('p', 'empty', 'Your newest furniture will show up here.'));
      const seen = new Set();
      r.forEach(i => { if (seen.has(i.item)) return; seen.add(i.item); list.append(card(CAT.BY_ID[i.item], `Bought by ${C().names[i.by] || ''}`)); });
    } else if (shop.tab === 'cart') {
      if (!shop.cart.length) list.append(mk('p', 'empty', 'Your cart is empty.'));
      let total = 0;
      shop.cart.forEach((l, idx) => {
        const it = CAT.BY_ID[l.item]; total += it.price;
        const r = mk('div', 'bline'); r.innerHTML = `<span class="bth">${CAT.thumb(it, l.color)}</span>`;
        r.append(mk('span', '', it.name), mk('b', '', fmt(it.price)), btn('Remove', 'ghost tiny', () => { shop.cart.splice(idx, 1); drawShop(); }));
        list.append(r);
      });
      if (shop.cart.length) {
        list.append(mk('div', 'btotal', `Total ${fmt(total)} Bloom Coins`));
        list.append(btn('Buy everything', '', async () => {
          const lines = shop.cart.slice();
          const ok = await confirmBuy(lines);
          if (!ok) return;
          for (const l of lines) {
            const it = CAT.BY_ID[l.item], uid = newUid();
            if (!(await E.charge('buy-' + uid, it.price, `Bought ${it.name}`, 'furniture'))) { K.say('Ran out of Bloom Coins partway. The rest stays in your cart.'); break; }
            const doc = { item: l.item, x: 0, y: 0, rot: 0, color: l.color || 0, placed: false, by: role(), at: now(), price: it.price };
            if (ok.gift) doc.gift = { from: role(), to: other(), opened: false };
            await S().set('furni/' + uid, doc);
            shop.cart.splice(shop.cart.indexOf(l), 1);
          }
          shop.tab = 'owned'; drawShop();
          K.say(ok.gift ? `Wrapped and waiting for ${C().names[other()]}.` : 'Bought! Find everything under Owned.');
        }));
      }
    } else if (shop.tab === 'rooms') roomsTab(list);
    p.append(list);
    list.scrollTop = keepScroll;
  }
  function card(it, note) {
    const c = mk('div', 'bitem' + (it.premium ? ' premium' : ''));
    const ci = shop.colorPick[it.id] || 0;
    const th = mk('div', 'bthumb'); th.innerHTML = CAT.thumb(it, ci);
    c.append(th);
    const info = mk('div', 'binfo');
    info.append(mk('strong', '', it.name), mk('small', '', note || CAT.COLLECTIONS[it.col].name));
    const pr = mk('span', 'bprice'); pr.innerHTML = ICON('coin', 13) + fmt(it.price); info.append(pr);
    const dots = mk('div', 'dots');
    it.colors.forEach((col, i) => { const d = btn('', 'dot' + (ci === i ? ' on' : ''), () => { shop.colorPick[it.id] = i; drawShop(); }, 'Colour'); d.style.background = col; dots.append(d); });
    info.append(dots);
    c.append(info);
    const acts = mk('div', 'bacts');
    const w = btn('', 'ghost tiny wish' + (D.wish[it.id] ? ' on' : ''), () => (D.wish[it.id] ? S().remove('wish/' + it.id) : S().set('wish/' + it.id, { by: role(), at: now() })), 'Wishlist');
    w.innerHTML = ICON('heart', 15);
    acts.append(w);
    acts.append(btn('Cart', 'ghost tiny', () => { shop.cart.push({ item: it.id, color: ci }); drawShop(); K.say(`${it.name} added to the cart.`); }, 'Add to cart'));
    acts.append(btn('Try it', 'tiny', () => { if (window.innerWidth <= 720) { shop.open = false; drawShop(); refreshTools(); } startGhost({ kind: 'new', item: it.id, color: ci, rot: 0 }); }, 'Preview it in your home before buying'));
    c.append(acts);
    return c;
  }
  function ownedList() {
    const out = [];
    Object.keys(D.insts).forEach(uid => {
      const i = D.insts[uid];
      if (i.gift && !i.gift.opened) { out.push({ uid, inst: i, gift: true }); return; }
      if (!i.placed && !i.home) out.push({ uid, inst: i });
    });
    Object.keys(BUILTIN).forEach(g => { if (D.layout[g] && D.layout[g].stored) out.push({ group: g }); });
    return out;
  }
  function ownedCard(o) {
    const c = mk('div', 'bitem');
    if (o.group) {
      c.append(mk('div', 'bthumb orig', '♡'));
      const info = mk('div', 'binfo'); info.append(mk('strong', '', BUILTIN[o.group].name), mk('small', '', 'Original piece')); c.append(info);
      const acts = mk('div', 'bacts');
      acts.append(btn('Place', 'tiny', async () => { const before = Object.assign({}, D.layout[o.group]); delete before.id; const after = Object.assign({}, before, { stored: false }); await S().set('layout/' + o.group, after); pushUndo({ label: 'place', undo: () => S().set('layout/' + o.group, before), redo: () => S().set('layout/' + o.group, after) }); K.say(`${BUILTIN[o.group].name} is back where it was.`); }));
      c.append(acts); return c;
    }
    const it = CAT.BY_ID[o.inst.item];
    const th = mk('div', 'bthumb'); th.innerHTML = o.gift ? `<div class="wrapped">${ICON('gift', 46)}</div>` : CAT.thumb(it, o.inst.color || 0); c.append(th);
    const info = mk('div', 'binfo');
    const g = o.inst.gift;
    info.append(mk('strong', '', o.gift ? (g.to === role() ? `A gift from ${C().names[g.from]}` : `Wrapped for ${C().names[g.to]}`) : it.name), mk('small', '', o.gift ? (g.to === role() ? 'Unwrap it to see what it is!' : it.name) : CAT.COLLECTIONS[it.col].name));
    c.append(info);
    const acts = mk('div', 'bacts');
    if (o.gift) {
      if (g.to === role()) acts.append(btn('Unwrap', 'tiny', async () => {
        const next = Object.assign({}, o.inst, { gift: Object.assign({}, g, { opened: true }), placed: false }); delete next.id;
        await S().set('furni/' + o.uid, next);
        E.earn('gift', { love: 20, xp: 5, note: `Opened a gift from ${C().names[g.from]}` });
        K.say(`A ${it.name.toLowerCase()}! From ${C().names[g.from]}, with love.`);
        K.heartsMe(6);
      }));
    } else {
      acts.append(btn('Place', 'tiny', () => { if (window.innerWidth <= 720) { shop.open = false; drawShop(); refreshTools(); } startGhost({ kind: 'owned', uid: o.uid, item: o.inst.item, color: o.inst.color || 0, rot: o.inst.rot || 0 }); }));
      acts.append(btn(`Sell ${fmt(it.price * 0.75)}`, 'ghost tiny', () => sell(o.uid)));
    }
    c.append(acts);
    return c;
  }
  // ---------- rooms ----------
  const WALL_COST = 100, FLOOR_COST = 120;
  async function payFor(id, cost, note) {
    const ok = await confirmBox(`${note} for ${fmt(cost)} Bloom Coins?`, `Pay ${fmt(cost)}`);
    if (!ok) return false;
    const paid = await E.charge(id, cost, note, 'renovation');
    if (!paid) K.say('Not enough Bloom Coins.');
    return paid;
  }
  function roomsTab(list) {
    const rooms = [['bedroom', 'Bedroom'], ['living', 'Living room'], ['kitchen', 'Kitchen'], ['dining', 'Dining area']].concat(D.struct.bath ? [['bath', 'Bathroom']] : []);
    const chips = mk('div', 'bchips');
    rooms.forEach(([id, n]) => chips.append(btn(n, 'chip' + (shop.room === id ? ' on' : ''), () => { shop.room = id; drawShop(); })));
    list.append(chips);
    const r = shop.room, cur = Object.assign({}, HS.ROOM_DEFAULT[r], D.rooms[r] || {});
    const setRoom = async (field, val, cost, note) => {
      if (cur[field] === val) return;
      if (!(await payFor(`room-${r}-${field}-${now()}`, cost, note))) return;
      const before = JSON.parse(JSON.stringify(D.rooms)); delete before.id;
      const after = JSON.parse(JSON.stringify(before)); after[r] = Object.assign({}, after[r] || {}, { [field]: val });
      await S().set('home/rooms', after);
      pushUndo({ label: 'redecorating', undo: () => S().set('home/rooms', before), redo: () => S().set('home/rooms', after) });
    };
    if (r !== 'dining') {
      list.append(mk('h4', '', `Wallpaper · ${WALL_COST} each`));
      const w = mk('div', 'swatches');
      Object.entries(HS.WALLPAPERS).forEach(([k, v]) => { const b = btn('', 'swatch' + (cur.wall === k ? ' on' : ''), () => setRoom('wall', k, WALL_COST, `New ${v.name.toLowerCase()} wallpaper`), v.name); b.style.background = v.color; b.append(mk('span', '', v.name)); w.append(b); });
      list.append(w);
    } else list.append(mk('p', 'empty', 'The dining area has no back wall of its own; its walls follow the living room and kitchen.'));
    list.append(mk('h4', '', `Flooring · ${FLOOR_COST} each`));
    const fl = mk('div', 'swatches');
    Object.entries(HS.FLOORS).forEach(([k, v]) => { const b = btn('', 'swatch' + (cur.floor === k ? ' on' : ''), () => setRoom('floor', k, FLOOR_COST, `New ${v.name.toLowerCase()} floor`), v.name); b.style.background = v.b ? `repeating-conic-gradient(${v.a} 0 25%, ${v.b} 0 50%) 0 0/14px 14px` : v.a; b.append(mk('span', '', v.name)); fl.append(b); });
    list.append(fl);
    list.append(mk('h4', '', 'Lighting'));
    const lt = mk('div', 'bchips');
    Object.entries(LIGHT).forEach(([k, v]) => { const b = btn(v.name, 'chip' + (D.light.tint === k ? ' on' : ''), () => S().set('home/lighting', { tint: k, bright: lighting().bright })); b.style.boxShadow = `inset 0 -4px 0 ${v.tint}`; lt.append(b); });
    list.append(lt);
    const sl = mk('label', 'bslider');
    sl.append(document.createTextNode('Brightness '));
    const range = mk('input'); range.type = 'range'; range.min = '0'; range.max = '100'; range.value = String(Math.round(lighting().bright * 100));
    range.addEventListener('change', () => S().set('home/lighting', { tint: D.light.tint, bright: Number(range.value) / 100 }));
    sl.append(range); list.append(sl);
    list.append(mk('p', 'empty', 'Lighting shows best in the evening. Lamps you place can be switched on and off.'));
    list.append(mk('h4', '', 'Walls between rooms'));
    HS.PARTITIONS.forEach(pt => {
      const open = D.struct.removed.includes(pt.id);
      const row = mk('div', 'bline');
      row.append(mk('span', '', `${pt.name}: ${open ? 'open plan' : 'wall up'}`));
      row.append(btn(open ? 'Put the wall back · 100' : `Open it up · ${pt.cost}`, 'tiny ghost', async () => {
        const cost = open ? 100 : pt.cost;
        if (!(await payFor(`wall-${pt.id}-${now()}`, cost, open ? `Rebuild the wall between the ${pt.name.toLowerCase()}` : `Open up the ${pt.name.toLowerCase()}`))) return;
        const before = { removed: D.struct.removed.slice(), bath: D.struct.bath };
        const after = { removed: open ? before.removed.filter(x => x !== pt.id) : before.removed.concat(pt.id), bath: before.bath };
        const test = Object.assign({}, D.struct, after);
        HS.setOptions(test);
        await S().set('home/structure', after);
        pushUndo({ label: 'the wall change', undo: () => S().set('home/structure', before), redo: () => S().set('home/structure', after) });
      }));
      list.append(row);
    });
    list.append(mk('h4', '', 'Add a room'));
    HS.EXPANSIONS.forEach(x => {
      const row = mk('div', 'bline');
      const hl = E.totals().homeLv;
      row.append(mk('span', '', `${x.name}: ${D.struct.bath ? 'built!' : x.note}`));
      if (!D.struct.bath) {
        const b = btn(hl >= x.level ? `Build · ${fmt(x.cost)}` : `Household Lv ${x.level}`, 'tiny', async () => {
          if (!(await payFor('expand-' + x.id, x.cost, `Build a ${x.name.toLowerCase()}`))) return;
          await S().set('home/structure', { removed: D.struct.removed.slice(), bath: true });
          K.say('Your new bathroom is ready! Bathroom furniture is in the shop.');
        });
        b.disabled = hl < x.level;
        row.append(b);
      }
      list.append(row);
    });
  }

  return {
    attach, detach, enter, exit, rebuild, builtin, xf, flipped, purchase, pieceList, svgFor, acts, seat, petSpots, lighting, offsetOf, frontSpot,
    down, move, up, tap, key,
    get active() { return active; }, get ghost() { return ghost; }, get dragging() { return !!(ghost && ghost.dragging); },
    insts: () => D.insts, data: D, BUILTIN
  };
})();
