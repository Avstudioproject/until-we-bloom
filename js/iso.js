// Until We Bloom: the isometric home.
// A small engine on top of SVG: world coordinates in tiles, isometric projection, depth sorting,
// collision + A* pathfinding, a follow camera with zoom, keyboard / click / joystick / pinch input,
// animated chibi characters, autonomous pups, approach-to-interact objects, and live presence.
window.UWB = window.UWB || {};

{
  const C = UWB.config, A = UWB.art, I = UWB.iso, HS = UWB.house, K = UWB.core, S = UWB.store, N = UWB.net;
  const { el, layer, hearts, sparkles, say } = K;
  const { P } = I;
  const SPOT = HS.SPOT, SUB = HS.SUB;
  const ICON = (n, s) => UWB.icons.svg(n, s);
  const T = UWB.town;
  const M = UWB.mart;
  const $ = id => document.getElementById(id);
  const svg = $('world'), stage = $('stage');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const now = () => Date.now();
  const HOUR = 3600e3;
  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage may be off */ } }
  };
  const WALK = 2.5, RUN = 4.4, R = 0.2;

  // =====================================================================
  // Collision and pathfinding
  // =====================================================================
  let grid = null, infl = null;
  function makeInflated() {
    const { g, GW, GH } = grid;
    infl = new Uint8Array(GW * GH);
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      let b = 0;
      for (let dy = -1; dy <= 1 && !b; dy++) for (let dx = -1; dx <= 1 && !b; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= GW || ny >= GH || g[ny * GW + nx]) b = 1;
      }
      infl[y * GW + x] = b;
    }
  }
  const cellAt = (arr, x, y) => {
    const gx = Math.floor(x * SUB), gy = Math.floor(y * SUB);
    if (gx < 0 || gy < 0 || gx >= grid.GW || gy >= grid.GH) return 1;
    return arr[gy * grid.GW + gx];
  };
  const freeAt = (x, y, r = R) => !cellAt(grid.g, x - r, y - r) && !cellAt(grid.g, x + r, y - r) && !cellAt(grid.g, x - r, y + r) && !cellAt(grid.g, x + r, y + r);

  function nearestFree(gx, gy) {
    const { GW, GH } = grid;
    if (gx >= 0 && gy >= 0 && gx < GW && gy < GH && !infl[gy * GW + gx]) return [gx, gy];
    for (let r = 1; r < 16; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const x = gx + dx, y = gy + dy;
      if (x >= 0 && y >= 0 && x < GW && y < GH && !infl[y * GW + x]) return [x, y];
    }
    return null;
  }
  function lineFree(ax, ay, bx, by) {
    const d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / 0.1);
    for (let i = 1; i <= n; i++) { const t = i / n; if (cellAt(infl, ax + (bx - ax) * t, ay + (by - ay) * t)) return false; }
    return true;
  }
  // A* on the inflated grid, then string-pulled into straight segments.
  const PF = {};
  function findPath(sx, sy, tx, ty) {
    const { GW, GH } = grid;
    const s = nearestFree(Math.floor(sx * SUB), Math.floor(sy * SUB));
    const t = nearestFree(Math.floor(tx * SUB), Math.floor(ty * SUB));
    if (!s || !t) return null;
    const si = s[1] * GW + s[0], ti = t[1] * GW + t[0];
    // scratch arrays are reused between searches; a cell's values only count when its stamp matches this search
    if (!PF.stamp || PF.stamp.length !== GW * GH) { PF.stamp = new Uint32Array(GW * GH); PF.gS = new Float32Array(GW * GH); PF.came = new Int32Array(GW * GH); PF.closed = new Uint32Array(GW * GH); PF.gen = 0; }
    const gen = ++PF.gen, stamp = PF.stamp, G = PF.gS, CM = PF.came, CL = PF.closed;
    const gS = { get: i => (stamp[i] === gen ? G[i] : Infinity), set: (i, v, c) => { stamp[i] = gen; G[i] = v; CM[i] = c; } };
    const isClosed = i => CL[i] === gen;
    const heap = [];
    const push = (i, f) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = k * 2 + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    const h = i => { const dx = Math.abs(i % GW - t[0]), dy = Math.abs(((i / GW) | 0) - t[1]); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy); };
    gS.set(si, 0, -1); push(si, h(si));
    let found = false, guard = 0;
    while (heap.length && guard++ < 40000) {
      const [, i] = pop();
      if (isClosed(i)) continue;
      if (i === ti) { found = true; break; }
      CL[i] = gen;
      const x = i % GW, y = (i / GW) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
        const j = ny * GW + nx;
        if (infl[j] || isClosed(j)) continue;
        if (dx && dy && (infl[y * GW + nx] || infl[ny * GW + x])) continue;
        const c = gS.get(i) + (dx && dy ? 1.414 : 1);
        if (c < gS.get(j)) { gS.set(j, c, i); push(j, c + h(j)); }
      }
    }
    if (!found) return null;
    const cells = [];
    for (let i = ti; i !== -1; i = CM[i]) cells.push({ x: (i % GW + 0.5) / SUB, y: (((i / GW) | 0) + 0.5) / SUB });
    cells.reverse();
    const pts = [{ x: sx, y: sy }, ...cells.slice(1)];
    const out = [];
    let a = 0;
    while (a < pts.length - 1) {
      let b = pts.length - 1;
      while (b > a + 1 && !lineFree(pts[a].x, pts[a].y, pts[b].x, pts[b].y)) b--;
      out.push(pts[b]);
      a = b;
    }
    return out;
  }

  // =====================================================================
  // Scene state
  // =====================================================================
  const st = { sleepers: [null, null], fire: true, tv: false, lights: true, notes: 0, cookies: 0, vase: [], bowlFull: false, mailFlag: false };
  let home = null;
  let pieces = [], pieceById = {}, staticOrder = [], flowerNodes = [];
  let order = [];
  let keysDown = new Set(), joy = { x: 0, y: 0, on: false };
  let camX = 0, camY = 0, zoom = 1, zoomT = 1, freeCam = false, push = 1, pushT = 1;
  let pointers = new Map(), pinch = null, tapStart = null, resetJoy = () => {};
  let floatIcon = null, ui = {};
  let ball = null, butterflies = [], baking = false;

  // ---------- actors ----------
  function makeActor(kind, data) {
    const g = el(layer('actors'), '', 'iso-actor');
    const a = { kind, data, x: 0, y: 0, z: 0, g, view: { v: 'S', flip: 1 }, viewKey: '', state: 'idle', moving: false, running: false, path: null, onArrive: null, node: { id: '', x0: 0, y0: 0, x1: 0, y1: 0, dyn: true } };
    a.node.el = g;
    a.node.actor = a;
    g.innerHTML = `<g class="ashadow"></g><g class="abody"></g><g class="aextra"></g>`;
    a.shadow = g.childNodes[0]; a.body = g.childNodes[1]; a.extra = g.childNodes[2];
    a.shadow.innerHTML = `<ellipse rx="${kind === 'dog' ? 15 : 20}" ry="${kind === 'dog' ? 6.5 : 8.5}" fill="#5b4a6e" opacity=".17"/>`;
    return a;
  }
  // Visitors riding through town on their bikes (not neighbours: they just pass by).
  const CYC_LOOKS = [
    { skin: '#f6d2bd', hair: '#6b4a3a', hairStyle: 'short', top: '#ffd27f', bottom: '#4b5a92', bottomStyle: 'pants', shoes: '#ffffff' },
    { skin: '#e9bf9e', hair: '#2a2230', hairStyle: 'long', top: '#a8d5a2', bottom: '#fff3dc', bottomStyle: 'skirt', shoes: '#ffffff' },
    { skin: '#fde0cf', hair: '#c46a4a', hairStyle: 'curly', top: '#bfdcf2', bottom: '#6b5878', bottomStyle: 'pants', shoes: '#ffffff', acc: 'cap', accColor: '#ff8fa3' },
    { skin: '#d9a98a', hair: '#3a2e2a', hairStyle: 'crop', top: '#f9c6d8', bottom: '#4b5a92', bottomStyle: 'pants', shoes: '#ffffff' }
  ];
  function lookFor(role) {
    if (String(role).startsWith('cyc:')) return CYC_LOOKS[Number(role.slice(4)) % CYC_LOOKS.length];
    if (String(role).startsWith('npc:')) { const n = T.NPCS.find(x => 'npc:' + x.id === role); return n ? n.look : C.look.you; }
    const outfits = (C.outfits && C.outfits[role]) || [{}];
    const i = home && home.outfit ? home.outfit[role] || 0 : 0;
    const doc = home && home.outfitDoc ? home.outfitDoc[role] : null;
    const look = Object.assign({}, C.look[role], outfits[i % outfits.length] || {}, doc && doc.look ? doc.look : {}, home && home.pj && home.pj[role] ? PJ[role] : {}, home && home.tryOn && home.me && role === home.me.role ? home.tryOn : {});
    if (look.inner === null) delete look.inner;
    return look;
  }
  function drawActor(a) {
    const r = UWB.anim ? UWB.anim.renderPos(a, performance.now() / 1000) : a;
    const p = P(r.rx != null ? r.rx : a.x, r.ry != null ? r.ry : a.y, a.z || 0);
    // two of you on one bench, swing or table: lean apart a little so neither face hides the other
    let ox = 0;
    if (a.sitting && home && (a === home.me || a === home.partner)) {
      const o = a === home.me ? home.partner : home.me;
      if (o.sitting && o.sitting.kind === a.sitting.kind && o.g.style.display !== 'none') {
        const dx = p[0] - P(o.x, o.y)[0];
        if (Math.abs(dx) < 50) ox = (Math.sign(dx) || (a === home.me ? -1 : 1)) * (50 - Math.abs(dx)) / 2;
      }
    }
    a.seatOx = (a.seatOx || 0) + (ox - (a.seatOx || 0)) * 0.25;
    if (Math.abs(a.seatOx) < 0.05) a.seatOx = 0;
    p[0] += a.seatOx;
    a.g.setAttribute('transform', `translate(${p[0].toFixed(1)},${p[1].toFixed(1)})`);
    if (a.kind === 'person') {
      const look = lookFor(a.role);
      const key = a.view.v + JSON.stringify(look) + (a.bike || '');
      if (key !== a.viewKey) { a.viewKey = key; a.body.innerHTML = `<g class="flip">${a.bike ? UWB.trips.BIKE_SVG(a.bike === 'pink' ? '#ff8fa3' : '#8ec5f5') : ''}<g class="rider">${I.chibi(look, a.view.v)}</g></g>`; }
      if (UWB.anim) {
        // look toward your partner when they're close
        const other = home && (a === home.me ? home.partner : a === home.partner ? home.me : null);
        const near = other && other.g.style.display !== 'none' && dist(a, other) < 3.5 ? other : null;
        const op = near ? { sx: P(near.rx != null ? near.rx : near.x, near.ry != null ? near.ry : near.y)[0] } : null;
        UWB.anim.tick(a, { lift: a.ride ? -34 : 0, self: { sx: p[0] }, lookAt: op, other: op, carrying: !!(other && other.ride === a), umbrella: home.weather === 'rain' && !a.sitting && outdoorsAt(a) });
      } else a.body.firstChild.setAttribute('transform', `translate(0,${a.sitting ? 10 : a.ride ? -34 : 0}) scale(${a.view.flip},1)`);
      if (a.bike) a.body.firstChild.lastChild.setAttribute('transform', 'translate(0,-18) scale(.92)');
    } else {
      const gear = !a.isPet && a.i != null && home.pupDocs ? UWB.petshop.gearOf(home.pupDocs[a.i]) : null;
      const key = 'dog' + a.data.name + (gear ? JSON.stringify(gear) : '');
      if (key !== a.viewKey) { a.viewKey = key; a.body.innerHTML = `<g class="flip">${A.dog(gear ? Object.assign({}, a.data, { gear }) : a.data)}</g>`; }
      a.body.firstChild.setAttribute('transform', `scale(${(0.6 * a.view.flip).toFixed(2)},0.6)`);
    }
    a.shadow.style.display = a.z > 4 || a.ride ? 'none' : '';
    a.g.classList.toggle('walking', a.moving && !a.running);
    a.g.classList.toggle('running', a.moving && a.running);
    a.g.classList.toggle('sitting', !!a.sitting);
    a.g.classList.toggle('napping', a.state === 'sleep' && a.kind === 'dog');
    a.node.x0 = a.x - 0.18; a.node.x1 = a.x + 0.18; a.node.y0 = a.y - 0.18; a.node.y1 = a.y + 0.18;
  }
  function faceTo(a, tx, ty) {
    const pa = P(a.x, a.y), pb = P(tx, ty);
    if (a.kind === 'dog') { if (Math.abs(pb[0] - pa[0]) > 1) a.view = { v: 'E', flip: Math.sign(pb[0] - pa[0]) }; return; }
    a.view = I.viewFor(pb[0] - pa[0], pb[1] - pa[1], a.view);
  }
  const headPos = (a, up = 104) => { const p = P(a.x, a.y, a.z || 0); return { x: p[0], y: p[1] - (a.kind === 'dog' ? 48 : up) }; };

  // Move an actor by a world delta with sliding collision. Returns true if it moved.
  function stepActor(a, dx, dy) {
    const len = Math.hypot(dx, dy);
    if (len > 0.12) {
      const n = Math.ceil(len / 0.12); let moved = false;
      for (let i = 0; i < n; i++) { if (stepOnce(a, dx / n, dy / n)) moved = true; else break; }
      return moved;
    }
    return stepOnce(a, dx, dy);
  }
  function stepOnce(a, dx, dy) {
    const nx = a.x + dx, ny = a.y + dy;
    // you and PS can't walk into a car (but can always step away from one)
    if (UWB.street && home && (a === home.me || a === home.partner)) { const v = UWB.street.hit(nx, ny); if (v && !UWB.street.hit(a.x, a.y)) { a.yieldT = now(); a.yieldTo = v.id; return false; } }
    if (freeAt(nx, ny)) { a.x = nx; a.y = ny; return true; }
    if (dx && freeAt(nx, a.y)) { a.x = nx; return true; }
    if (dy && freeAt(a.x, ny)) { a.y = ny; return true; }
    return false;
  }
  function walkTo(a, tx, ty, then, run) {
    const path = findPath(a.x, a.y, tx, ty);
    if (!path) { if (a === home.me) say("Can't get there from here."); return false; }
    if (!path.length) { a.path = null; a.onArrive = null; if (then) then(); return true; }
    a.path = path; a.onArrive = then || null; a.running = !!run;
    if (a === home.me) a.follow = null;   // walking somewhere yourself lets go
    return true;
  }
  function followPath(a, dt, speed) {
    if (!a.path || !a.path.length) return false;
    const t = a.path[0], dx = t.x - a.x, dy = t.y - a.y, d = Math.hypot(dx, dy);
    const s = speed * dt;
    if (d <= s || d < 0.03) {
      a.x = t.x; a.y = t.y; a.path.shift();
      if (!a.path.length) { a.path = null; const f = a.onArrive; a.onArrive = null; a.moving = false; if (f) f(); return false; }
    } else {
      const ox = a.x, oy = a.y;
      // give way to a car or the bus in front of you, then carry on once it has gone
      if (UWB.street && a.kind === 'person') { const v = UWB.street.hit(a.x + dx / d * s, a.y + dy / d * s); if (v && !UWB.street.hit(a.x, a.y)) { a.yieldT = now(); a.yieldTo = v.id; a.moving = false; return true; } }
      if (!stepActor(a, dx / d * s, dy / d * s)) { a.x += dx / d * s; a.y += dy / d * s; }
      const pa = P(ox, oy), pb = P(a.x, a.y);
      if (a.kind === 'dog') { if (Math.abs(pb[0] - pa[0]) > 0.05) a.view = { v: 'E', flip: Math.sign(pb[0] - pa[0]) }; }
      else a.view = I.viewFor(pb[0] - pa[0], pb[1] - pa[1], a.view);
    }
    a.moving = true;
    return true;
  }

  // =====================================================================
  // Building the scene
  // =====================================================================
  const hiddenIds = new Set();
  // A soft contact shadow under furniture (in the piece's own drawing space, so it moves and turns with it).
  function shadowFor(p) {
    if (p.kind === 'wall' || p.kind === 'door' || !p.block || /^(l\d|fy|fx|fcorner|bed[AB]$|sign$)/.test(p.id)) return '';
    let { x0, y0, x1, y1 } = p;
    if (p.base) ({ x0, y0, x1, y1 } = p.base);
    const e = 0.06;
    return I.poly([I.pt(x0 - e, y0 - e), I.pt(x1 + e, y0 - e), I.pt(x1 + e, y1 + e), I.pt(x0 - e, y1 + e)], '#5b4a6e', 'opacity=".1" stroke-opacity="0" class="cshadow"');
  }
  function buildPieces() {
    pieces.forEach(p => p.el.remove());
    const list = HS.pieces(st).filter(p => {
      const o = UWB.build.builtin(p.id);
      if (!o) return true;
      if (o.stored) return false;
      p.base = { x0: p.x0, y0: p.y0, x1: p.x1, y1: p.y1 };
      Object.assign(p, o.bounds(p));
      p.xf = o.transform; p.filter = o.filter;
      return true;
    }).concat(UWB.build.pieceList());
    const objLayer = layer('actors');
    cullAt = null;
    pieces = list.map(p => {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.innerHTML = p.svg;
      if (p.tap) g.setAttribute('data-obj', p.tap);
      if (p.kind === 'wall') g.classList.add('iwall');
      if (p.xf) g.setAttribute('transform', p.xf);
      if (p.filter) g.style.filter = p.filter;
      if (shadowFor(p)) g.insertAdjacentHTML('afterbegin', shadowFor(p));
      if (hiddenIds.has(p.id)) g.style.display = 'none';
      objLayer.appendChild(g);
      return Object.assign(p, { el: g, svg: null });
    });
    pieceById = Object.fromEntries(pieces.map(p => [p.id, p]));
    // garden flower slots
    if (!flowerNodes.length || !flowerNodes[0].el.isConnected) flowerNodes = HS.BED_SLOTS.map((s, i) => {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      objLayer.appendChild(g);
      return { id: 'flower' + i, x0: s.x - 0.15, y0: s.y - 0.15, x1: s.x + 0.15, y1: s.y + 0.15, el: g, slot: s };
    });
    grid = HS.buildGrid(pieces);
    makeInflated();
    computeStaticOrder();
    order = [];
  }
  function refreshPiece(id) {
    if (id.startsWith('f:')) { if (pieceById[id]) pieceById[id].el.innerHTML = shadowFor(pieceById[id]) + UWB.build.svgFor(id.slice(2)); return; }
    const fresh = HS.pieces(st).find(p => p.id === id);
    if (fresh && pieceById[id]) pieceById[id].el.innerHTML = shadowFor(pieceById[id]) + fresh.svg;
  }

  // ---------- depth sorting ----------
  function sbox(n) {
    if (n.dyn) { const p = P((n.x0 + n.x1) / 2, (n.y0 + n.y1) / 2); return [p[0] - 34, p[1] - 140, p[0] + 34, p[1] + 10]; }
    if (!n.sb) {
      const xs = [P(n.x0, n.y1)[0], P(n.x1, n.y0)[0]];
      n.sb = [Math.min(...xs) - 4, P(n.x0, n.y0)[1] - (n.kind === 'wall' ? HS.IWH + 10 : 150), Math.max(...xs) + 4, P(n.x1, n.y1)[1] + 4];
    }
    return n.sb;
  }
  const overlap = (a, b) => { const p = sbox(a), q = sbox(b); return p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3]; };
  const depth = n => n.x0 + n.x1 + n.y0 + n.y1;
  // -1: a is drawn before b, 1: after.
  function cmp(a, b) {
    if (a.forceAfter === b.id || b.forceBefore === a.id) return 1;
    if (a.forceBefore === b.id || b.forceAfter === a.id) return -1;
    const e = 1e-6;
    if (a.x1 <= b.x0 + e || a.y1 <= b.y0 + e) return -1;
    if (b.x1 <= a.x0 + e || b.y1 <= a.y0 + e) return 1;
    return depth(a) < depth(b) ? -1 : 1;
  }
  function computeStaticOrder() {
    const nodes = [...pieces, ...flowerNodes];
    const n = nodes.length, indeg = new Array(n).fill(0), adj = nodes.map(() => []);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      if (!overlap(nodes[i], nodes[j])) continue;
      if (cmp(nodes[i], nodes[j]) < 0) { adj[i].push(j); indeg[j]++; } else { adj[j].push(i); indeg[i]++; }
    }
    const out = [], ready = [];
    for (let i = 0; i < n; i++) if (!indeg[i]) ready.push(i);
    const used = new Uint8Array(n);
    while (out.length < n) {
      let pick = -1;
      if (ready.length) { let bi = 0; for (let k = 1; k < ready.length; k++) if (depth(nodes[ready[k]]) < depth(nodes[ready[bi]])) bi = k; pick = ready.splice(bi, 1)[0]; }
      else { let best = Infinity; for (let i = 0; i < n; i++) if (!used[i] && depth(nodes[i]) < best) { best = depth(nodes[i]); pick = i; } }
      used[pick] = 1; out.push(nodes[pick]);
      adj[pick].forEach(j => { if (--indeg[j] === 0 && !used[j]) ready.push(j); });
    }
    staticOrder = out;
  }
  let sortedStatic = null;
  function sortScene() {
    const dyn = [home.me, home.partner, ...home.dogs, ...(home.npcs || []), ...(home.npcPets || []), ...(home.cyclists || [])].filter(a => a.g.style.display !== 'none').map(a => a.node);
    if (UWB.street) UWB.street.nodes().forEach(n => dyn.push(n));
    if (ball) dyn.push(ball.node);
    dyn.sort((a, b) => depth(a) - depth(b));
    const list = staticOrder.slice();
    dyn.forEach(d => {
      let at = 0, cap = list.length;
      for (let i = 0; i < list.length; i++) {
        const o = list[i];
        if (o.id === d.forceAfter) at = Math.max(at, i + 1);
        if (o.id === d.forceBefore) cap = Math.min(cap, i);
        if (o.culled || !overlap(o, d)) continue;
        if (cmp(o, d) < 0) at = Math.max(at, i + 1);
      }
      list.splice(Math.min(at, cap), 0, d);
    });
    let same = list.length === order.length;
    if (same) for (let i = 0; i < list.length; i++) if (list[i] !== order[i]) { same = false; break; }
    if (!same) {
      const L = layer('actors');
      // The furniture's own order only changes when the scene is rebuilt; then everything is re-appended once.
      // Otherwise only the moving characters are slotted into place, which is far cheaper than re-appending
      // every object each time someone walks past something.
      if (sortedStatic !== staticOrder || order.length === 0) { list.forEach(n => L.appendChild(n.el)); sortedStatic = staticOrder; }
      else {
        const isDyn = new Set(dyn);
        for (let i = list.length - 1; i >= 0; i--) {
          const n = list[i]; if (!isDyn.has(n)) continue;
          const ref = i + 1 < list.length ? list[i + 1].el : null;
          if (n.el.nextSibling !== ref || n.el.parentNode !== L) L.insertBefore(n.el, ref);
        }
      }
      order = list;
    }
  }

  // ---------- camera ----------
  // The stage's size is measured when it changes (resize, rotation, keyboard), not every frame: reading layout
  // each frame was the single biggest cost in the game loop.
  let stageRect = null, lastVB = '', view = null, cullAt = null, groundBits = null;
  const measureStage = () => { const r = stage.getBoundingClientRect(); stageRect = { left: r.left, top: r.top, width: Math.max(1, r.width), height: Math.max(1, r.height) }; lastVB = ''; };
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => measureStage()).observe(stage);
  addEventListener('resize', () => measureStage());
  addEventListener('orientationchange', () => setTimeout(measureStage, 250));
  if (window.visualViewport) visualViewport.addEventListener('resize', () => measureStage());
  const stageBox = () => { if (!stageRect) measureStage(); return stageRect; };
  function viewSize() { const r = stageBox(); return { w: r.width, h: r.height }; }
  function baseZoom() { return viewSize().h / 880; }
  function applyCamera(dt, snap) {
    const me = home.me;
    if (!freeCam) {
      const p = P(me.x, me.y);
      const tx = p[0], ty = p[1] - 60;
      const k = snap ? 1 : Math.min(1, dt * 4.5);
      camX += (tx - camX) * k; camY += (ty - camY) * k;
    }
    zoom += (zoomT - zoom) * (snap ? 1 : Math.min(1, dt * 8));
    push += (pushT - push) * (snap ? 1 : Math.min(1, dt * 6));
    const { w, h } = viewSize();
    const s = baseZoom() * zoom * push, vw = w / s, vh = h / s;
    const vb = `${(camX - vw / 2).toFixed(1)} ${(camY - vh / 2).toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`;
    if (vb !== lastVB) { lastVB = vb; svg.setAttribute('viewBox', vb); }
    view = { x0: camX - vw / 2, y0: camY - vh / 2, x1: camX + vw / 2, y1: camY + vh / 2 };
    cull();
  }
  // ---------- viewport culling ----------
  // Things far outside the view are switched off (display:none) so the browser neither paints nor animates them.
  // They come back before they reach the screen edge (a generous margin), and nothing about the world changes.

  function cull(force) {
    if (!view || !pieces) return;
    if (!force && cullAt && Math.abs(view.x0 - cullAt.x0) < 120 && Math.abs(view.y0 - cullAt.y0) < 90 && Math.abs((view.x1 - view.x0) - (cullAt.x1 - cullAt.x0)) < 60) return;
    cullAt = Object.assign({}, view);
    const M = UWB.gfx && UWB.gfx.level() === 'low' ? 240 : 420;
    const X0 = view.x0 - M, Y0 = view.y0 - M, X1 = view.x1 + M, Y1 = view.y1 + M;
    const off = b => b[2] < X0 || b[0] > X1 || b[3] < Y0 || b[1] > Y1;
    pieces.forEach(p => { if (!p.el) return; const o = off(sbox(p)); if (o !== !!p.culled) { p.culled = o; p.el.classList.toggle('culled', o); } });
    if (!groundBits) indexGround();
    groundBits.forEach(g => { const o = off(g.b); if (o !== g.off) { g.off = o; g.el.classList.toggle('culled', o); } });
  }
  // the ground is one big drawing; measure its parts once (after each rebuild) so they can be culled too
  function indexGround() {
    groundBits = [];
    const root = $('floorG'); if (!root) return;
    const visit = (node, depthLeft) => {
      [...node.children].forEach(c => {
        if (c.tagName === 'defs' || c.tagName === 'linearGradient' || c.tagName === 'radialGradient' || c.tagName === 'pattern') return;
        if (depthLeft > 0 && c.tagName === 'g' && !c.getAttribute('transform') && c.childElementCount > 40) return visit(c, depthLeft - 1);
        let bb = null; try { bb = c.getBBox(); } catch (e) { bb = null; }
        if (!bb || (!bb.width && !bb.height)) return;
        const m = c.getAttribute('transform'), t = m && /translate\(([-\d.]+)[ ,]+([-\d.]+)\)/.exec(m);
        const ox = t ? +t[1] : 0, oy = t ? +t[2] : 0;
        groundBits.push({ el: c, b: [bb.x + ox - 40, bb.y + oy - 40, bb.x + ox + bb.width + 40, bb.y + oy + bb.height + 40], off: false });
      });
    };
    visit(root, 2);
  }
  const setZoom = z => { zoomT = clamp(z, 0.55, 2.8); };
  function clientToWorld(cx, cy) {
    const m = svg.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const p = new DOMPoint(cx, cy).matrixTransform(m.inverse());
    return I.toWorld(p.x, p.y);
  }

  // =====================================================================
  // Interactions with things
  // =====================================================================
  const dogNames = C.dogs.map(d => d.name).join(' and ');
  function acts() {
    const meAct = home.me;
    const list = [
      { id: 'bed', at: SPOT.bed, r: 1.4, icon: 'moon', label: 'Bedtime', run: openBedtime },
      { id: 'wardrobe', at: SPOT.wardrobe, r: 1.3, icon: 'shirt', label: 'Wardrobe', run: () => UWB.shops.openWardrobe(shopApi) },
      { id: 'fireplace', at: SPOT.fireplace, r: 1.2, icon: 'fire', label: st.fire ? 'Let the fire rest' : 'Light the fire', run: toggleFire },
      { id: 'sofa', at: SPOT.sofa, r: 1.3, icon: 'film', label: 'Movie night', run: openMovieNight },
      { id: 'book', at: SPOT.book, r: 1.0, icon: 'book', label: 'Read our story', run: openStory },
      { id: 'lights', at: SPOT.lights, r: 1.0, icon: 'bulb', label: st.lights ? 'Lights off' : 'Lights on', run: toggleLights },
      { id: 'fridge', at: SPOT.fridge, r: 1.3, icon: 'note', label: 'Fridge notes & pantry', run: openFridge },
      { id: 'oven', at: SPOT.oven, r: 1.2, icon: 'cookie', label: 'Cook together', run: openCooking },
      { id: 'table', at: SPOT.table, r: 1.4, icon: 'plate', label: 'Eat together', run: eatTogether },
      { id: 'garden', at: SPOT.garden, r: 1.6, icon: 'flower', label: 'Our Love Garden', run: () => UWB.garden.open() },
      { id: 'sign', at: SPOT.sign, r: 1.0, icon: 'flower', label: 'Our Love Garden', run: () => UWB.garden.open() },
      { id: 'picnic', at: SPOT.picnic, r: 1.4, icon: 'basket', label: 'Have a picnic', run: () => sitDown(home.me, 'picnic') },
      { id: 'bowl', at: SPOT.bowl, r: 1.0, icon: 'bone', label: st.bowlFull ? `${dogNames} are fed` : `Feed ${dogNames}`, run: feed },
      { id: 'mail', at: SPOT.mailbox, r: 1.2, icon: 'mail', label: unread() ? `Mailbox · ${unread()} new` : 'Mailbox', run: openMail },
      (nightAmount() > 0.5 && UWB.econ.loveLv() >= 5)
        ? { id: 'bench', at: SPOT.bench, r: 1.2, icon: 'star', label: 'Stargaze together', run: stargaze }
        : { id: 'bench', at: SPOT.bench, r: 1.2, icon: 'sunset', label: 'Watch the sky', run: () => { hearts(headPos(meAct).x, headPos(meAct).y, 2); say('The sky looks pretty from the porch.'); } }
    ];
    UWB.build.acts().forEach(a => list.push(a));
    townActs().forEach(a => list.push(a));
    martActs().forEach(a => list.push(a));
    { const sid = UWB.shops.insideId(home.me); if (sid) UWB.shops.acts(shopApi, sid).forEach(a => list.push(a)); }
    parkActs().forEach(a => list.push(a));
    UWB.tripsui.acts(shopApi).forEach(a => list.push(a));
    UWB.events.acts(shopApi).forEach(a => list.push(a));
    if (ball && ball.state === 'rest') list.push({ id: 'ball', at: { x: ball.x, y: ball.y }, r: 1.0, icon: 'ball', label: 'Throw the ball', run: throwBall });
    return list;
  }
  const TAP_TO_ACT = { bed: 'bed', wardrobe: 'wardrobe', fireplace: 'fireplace', sofa: 'sofa', book: 'book', lights: 'lights', fridge: 'fridge', oven: 'oven', plate: 'oven', table: 'table', garden: 'garden', picnic: 'picnic', bowl: 'bowl', mail: 'mail', bench: 'bench' };

  // What's nearby right now: a person, a pup, or a thing.
  function nearest() {
    const me = home.me;
    if (me.state === 'sleep') return { id: 'inbed', icon: 'moon', label: 'In bed', run: openInBed, at: SPOT.bed };
    if (me.sitting) return { id: 'stand', icon: 'sunset', label: movie ? 'End movie night' : 'Stand up', run: () => standUp(me), at: me };
    const q = home.partner;
    if (q.g.style.display === 'none' && home.partnerSleeping()) {
      if (dist(me, SPOT.bed) < 1.4) return { id: 'cuddlebed', icon: 'moon', label: `Cuddle up with ${C.names[home.other]}`, run: () => { if (!st.bedPose || st.bedPose === 'back') st.bedPose = 'cuddle'; openBedtime(); }, at: SPOT.bed };
    }
    const qd = q.g.style.display === 'none' ? Infinity : dist(me, q);
    if (qd < 1.7) return { id: 'partner', icon: 'heart', label: C.names[home.other], run: () => UWB.love.openWheel(), at: q.g.style.display === 'none' ? SPOT.pillows[0] : q, actor: q };
    let best = null, bd = Infinity;
    (home.npcs || []).forEach(a => { if (a.g.style.display === 'none') return; const dd = dist(me, a); if (dd < 1.5 && dd < bd) { bd = dd; best = { id: 'npc:' + a.npc.id, icon: 'smile', label: `Chat with ${a.npc.name}`, run: () => chat(a), at: a, actor: a }; } });
    if (best) return best;
    acts().forEach(a => { const d = dist(me, a.at); if (d < a.r && d < bd) { bd = d; best = a; } });
    if (best) return best;
    home.dogs.forEach((d, i) => { const dd = dist(me, d); if (dd < 1.2 && dd < bd) { bd = dd; best = { id: 'dog' + i, icon: 'paw', label: `Pet ${C.dogs[i].name}`, run: () => petDog(i), at: d, actor: d }; } });
    return best;
  }
  function approach(actId) {
    const a = acts().find(x => x.id === actId);
    if (!a) return;
    const me = home.me;
    if (dist(me, a.at) < a.r * 0.8) return a.run();
    wakeIfNeeded(me);
    walkTo(me, a.at.x, a.at.y, () => { faceTowardAct(a); a.run(); });
  }
  function faceTowardAct(a) {
    const piece = { bed: 'bed', wardrobe: 'wardrobe', fireplace: 'fireplace', sofa: 'sofaSeat', book: 'coffee', fridge: 'fridge', oven: 'counterC', table: 'table', garden: 'bedA', picnic: 'basket', bowl: 'bowl', mail: 'mailbox', bench: 'bench', lights: 'switch', sign: 'sign' }[a.id];
    const p = piece && pieceById[piece];
    if (p) faceTo(home.me, (p.x0 + p.x1) / 2, (p.y0 + p.y1) / 2);
  }

  // ---------- sleeping, sitting ----------
  function updateSleepers(force) {
    const s = [null, null];
    const q = home.partner;
    const qb = partnerBed();
    const mine = home.me.state === 'sleep' && !home.me.bedUid, theirs = home.partnerSleeping() && !qb, side = mySide();
    if (mine) s[side] = lookFor(home.me.role);
    if (theirs) s[mine ? 1 - side : 0] = home.partnerLook();
    if (force || JSON.stringify(s) !== JSON.stringify(st.sleepers)) { st.sleepers = s; refreshPiece('bed'); }
    // beds bought in Build Mode
    const fs = {};
    if (home.me.state === 'sleep' && home.me.bedUid) (fs[home.me.bedUid] = fs[home.me.bedUid] || []).push(lookFor(home.me.role));
    if (home.partnerSleeping() && qb) (fs[qb] = fs[qb] || []).push(home.partnerLook());
    const key = JSON.stringify(fs);
    if (force || key !== st.fsleepKey) {
      const was = Object.keys(st.fsleep || {});
      st.fsleep = fs; st.fsleepKey = key;
      new Set(was.concat(Object.keys(fs))).forEach(u => refreshPiece(u.startsWith('home:') ? u.slice(5) + 'Bed' : 'f:' + u));
    }
  }
  // the partner's bed: the one they synced, or (napping offline) the main home's bed when that's a bought home
  // where hearts float over the bed you're in
  function bedPoint(side) {
    const k = home.me.bedUid;
    if (k && String(k).startsWith('home:')) { const w = UWB.homes.wakeSpot(k.slice(5)); return { x: w.x - 0.6 + (side || 0) * 1.1, y: w.y - 3.0 }; }
    if (k && UWB.build.insts()[k]) { const f = UWB.build.frontSpot(UWB.build.insts()[k], 0.4); return { x: f.x, y: f.y - 1.6 }; }
    return side == null ? { x: SPOT.bed.x, y: SPOT.bed.y - 2.7 } : SPOT.pillows[side];
  }
  function partnerBed() { const q = home.partner; return q.bedUid || (!home.partnerLive && q.g.style.display === 'none' && UWB.homes.mainBedKey()) || null; }
  // a built-in bed in a bought home ('home:<id>')
  function sleepInHome(key) {
    const me = home.me, q = home.partner, seat = UWB.homes.seat('home:bed:' + key.slice(5));
    wakeIfNeeded(me);
    walkTo(me, seat.stand.x, seat.stand.y, () => {
      if (!home.partnerLive && q.g.style.display === 'none') q.bedUid = key;
      goSleep(me, key);
    });
  }
  function sleepIn(uid) {
    const me = home.me, q = home.partner;
    wakeIfNeeded(me);
    const f = UWB.build.frontSpot(UWB.build.insts()[uid], 0.4);
    walkTo(me, f.x, f.y, () => {
      // if your partner is napping, they come and cuddle up in this bed too
      if (!home.partnerLive && q.g.style.display === 'none') q.bedUid = uid;
      goSleep(me, uid);
    });
  }
  // Getting into bed: a soft copy of you slips under the covers while the bed shows you asleep.
  function tuckIn(a) {
    if (!a.g || a.g.style.display === 'none' || (UWB.anim && UWB.anim.reduced())) return;
    const ghost = a.g.cloneNode(true);
    ghost.removeAttribute('id'); ghost.classList.add('tuckin'); ghost.classList.remove('walking', 'running', 'joy');
    layer('fx').append(ghost);
    setTimeout(() => ghost.remove(), 650);
  }
  function goSleep(a, bedUid) {
    tuckIn(a);
    standUp(a, true);
    a.bedUid = bedUid || null;
    a.state = 'sleep';
    a.path = null;
    a.g.style.display = 'none';
    updateSleepers();
    if (a === home.me) {
      sleptAt = now();
      svg.classList.add('moonlit');
      if (nightAmount() > 0.5 && st.lights) { st.lights = false; refreshPiece('switch'); updateLighting(true); }
      say('Sweet dreams. Tap the button for bedtime things, or move to get up.');
      setTimeout(() => {
        if (home && home.me.state === 'sleep' && home.partnerSleeping()) {
          UWB.econ.earn('sleep', { xp: 15, note: 'Fell asleep together' });
          const b = bedPoint(), p = P(b.x, b.y, 70); hearts(p[0], p[1], 4);
        }
      }, 5000);
    }
  }
  function wake(a) {
    if (a.state !== 'sleep') return;
    a.state = 'idle';
    const hb = a.bedUid && String(a.bedUid).startsWith('home:') ? UWB.homes.wakeSpot(a.bedUid.slice(5)) : null;
    const inst = !hb && a.bedUid && UWB.build.insts()[a.bedUid];
    const at = hb || (inst ? UWB.build.frontSpot(inst, 0.4) : SPOT.bed);
    const from = bedPoint();
    a.x = at.x; a.y = at.y;
    if (UWB.anim) {
      // climb out from the edge of the bed, then stretch
      const edge = from ? { x: at.x + (from.x - at.x) * 0.35, y: at.y + (from.y - at.y) * 0.35 } : { x: at.x, y: at.y - 0.8 };
      UWB.anim.glideFrom(a, edge.x, edge.y, 0.5);
      UWB.anim.pose(a, 'stretch', 1300);
    }
    a.bedUid = null;
    if (a === home.me) home.partner.bedUid = null;
    a.view = { v: 'S', flip: 1 };
    a.g.style.display = '';
    updateSleepers();
    if (a === home.me) {
      svg.classList.remove('moonlit');
      st.blanketThief = null;
      if (sleptAt && now() - sleptAt > 12000) morningTransition();
      sleptAt = 0;
    }
    a.g.classList.add('stretch');
    setTimeout(() => a.g.classList.remove('stretch'), 900);
  }
  const SEATS = {
    sofa: { spots: SPOT.seats, stand: SPOT.sofa, view: { v: 'S', flip: 1 }, after: 'sofaBack', before: 'sofaSeat' },
    chair: { spots: SPOT.chairs, stand: SPOT.table, view: { v: 'S', flip: 1 }, after: ['chairN1', 'chairN2'] },
    picnic: { spots: SPOT.picnicSeats, stand: SPOT.picnic, view: { v: 'SE', flip: 1 } }
  };
  const seatOf = kind => SEATS[kind] || UWB.build.seat(kind) || UWB.park.seat(kind) || UWB.places.SEATS[kind] || UWB.tripsui.seat(kind) || UWB.homes.seat(kind) || townSeat(kind);
  function townSeat(kind) {
    const m = /^town:(\d+)$/.exec(String(kind)); if (!m) return null;
    const b = T.BENCHES[Number(m[1])]; if (!b) return null;
    return { spots: [{ x: b.x - 0.5, y: b.y + 0.28 }, { x: b.x + 0.5, y: b.y + 0.28 }], stand: { x: b.x, y: b.y + 0.95 }, view: { v: 'S', flip: 1 }, after: 'tBench' + m[1] };
  }
  function sitDown(a, kind, idx) {
    const seat = seatOf(kind);
    if (!seat) return;
    const taken = [home.me, home.partner].filter(x => x !== a && x.sitting && x.sitting.kind === kind).map(x => x.sitting.i);
    const i = idx != null ? idx : seat.spots.map((_, k) => k).find(k => !taken.includes(k));
    if (i == null) return say('No free seat right now.');
    const spot = seat.spots[i];
    a.path = null;
    a.sitting = { kind, i };
    a.x = spot.x; a.y = spot.y;
    a.view = ((kind === 'sofa' && UWB.build.flipped('sofa')) || (kind === 'chair' && UWB.build.flipped('dining'))) ? { v: seat.view.v, flip: -seat.view.flip } : seat.view;
    a.node.forceAfter = Array.isArray(seat.after) ? seat.after[i] : seat.after || null;
    a.node.forceBefore = seat.before || null;
    if (kind === 'sofa') { st.tv = true; refreshPiece('tv'); }
    if (String(kind).startsWith('f:') && UWB.build.insts()[kind.slice(2)]) { const it = UWB.catalog.BY_ID[UWB.build.insts()[kind.slice(2)].item]; if (it.func === 'swing') a.g.classList.add('swinging'); }
    if (kind === 'chair' && a === home.me) say(st.cookies ? 'Cookies for dinner? Perfect.' : 'Dinner for two. Bake some cookies for dessert!');
    if (kind === 'picnic' && a === home.me) { hearts(headPos(a).x, headPos(a).y, 2); say('A little picnic in the sun.'); }
    if (seat.swing) a.g.classList.add('swinging');
    if (kind === 'park:swing' && [home.me, home.partner].every(x => x.sitting && x.sitting.kind === kind)) { hearts(headPos(a).x, headPos(a).y, 3); UWB.econ.earn('swing', { love: 8, xp: 4, note: 'Swung together in Buttercup Park' }); }
  }
  function standUp(a, quiet) {
    if (!a.sitting) return;
    const seat = seatOf(a.sitting.kind) || { stand: { x: a.x, y: a.y + 0.6 } };
    a.sitting = null;
    a.g.classList.remove('swinging');
    a.node.forceAfter = a.node.forceBefore = null;
    a.x = seat.stand.x; a.y = seat.stand.y;
    if (!home.me.sitting && !(home.partner.sitting && home.partner.sitting.kind === 'sofa')) { st.tv = false; refreshPiece('tv'); }
    a.g.classList.remove('lean-r', 'lean-l', 'dozing');
    if (a === home.me && movie) endMovie(quiet);
  }
  function wakeIfNeeded(a) { if (a.state === 'sleep') wake(a); if (a.sitting) standUp(a); }

  // ---------- home things ----------
  function toggleFire() { st.fire = !st.fire; refreshPiece('fireplace'); if (st.fire) { const f = P(SPOT.fireplace.x - 0.6, SPOT.fireplace.y, 0); sparkles(f[0], f[1] - 30); } }
  function toggleLights() { st.lights = !st.lights; refreshPiece('switch'); updateLighting(true); say(st.lights ? 'Lights on. Cozy.' : 'Lights off.'); }
  function saveOutfit(patch) {
    const role = home.me.role;
    const doc = Object.assign({}, home.outfitDoc[role] || {}, patch, { at: now() });
    delete doc.id;
    if (doc.look === undefined) doc.look = null;
    home.outfitDoc[role] = doc; home.outfit[role] = doc.i || 0; home.pj[role] = !!doc.pj;
    S.set('outfits/' + role, doc);
    updateSleepers(true); refreshPortraits();
  }
  // wear pieces of clothing on top of whatever you have on now
  function wear(lookPart) {
    const role = home.me.role, cur = (home.outfitDoc[role] || {}).look || {};
    const next = Object.assign({}, cur);
    Object.keys(lookPart).forEach(k => { if (lookPart[k] == null) delete next[k]; else next[k] = lookPart[k]; });
    if (lookPart.top && !('inner' in lookPart)) delete next.inner;
    saveOutfit({ look: next, pj: false });
    const h = headPos(home.me, 60); sparkles(h.x, h.y);
  }
  function refreshPortraits() { document.querySelectorAll('#isoHud .pt').forEach(el2 => { const sv = el2.querySelector('svg'); if (sv) sv.outerHTML = I.portrait(lookFor(el2.dataset.role)); }); }
  function changeOutfit() {
    const role = home.me.role, list = C.outfits[role] || [{}];
    const ok = i => !list[i].match || UWB.econ.loveLv() >= 3;
    let next = home.outfit[role] || 0;
    do { next = (next + 1) % list.length; } while (!ok(next) && next !== 0);
    home.outfit[role] = next;
    saveOutfit({ i: next, look: null });
    const h = headPos(home.me, 60); sparkles(h.x, h.y);
    say(list[next].match ? 'Matching couple outfit!' : 'New outfit!');
  }
  const COOKIES = { flour: 1, sugar: 1, butter: 1, eggs: 1, chocolate: 1 };
  function bake() {
    if (baking) return say('Almost ready. Smells amazing.');
    if (!UWB.econ.have(COOKIES)) return say('Missing ingredients for cookies. Check the pantry in the fridge.');
    UWB.econ.use(COOKIES, 'Baked cookies');
    baking = true;
    const q = home.partner;
    let together = home.partnerLive && dist(q, SPOT.oven) < 3.5;
    if (!home.partnerLive) {
      wakePartnerForPlay();
      together = true;
      walkTo(q, SPOT.oven.x + 0.8, SPOT.oven.y + 0.2, () => { faceTo(q, home.me.x, home.me.y); bubble(q, "I'll crack the eggs!"); });
    }
    const glow = pieceById.counterC.el.querySelector('.ovenglow');
    if (glow) glow.classList.add('on');
    say(together ? 'Baking cookies together...' : 'Cookies in the oven...');
    setTimeout(() => {
      if (!home) return;
      baking = false;
      if (glow) glow.classList.remove('on');
      st.cookies = 4; refreshPiece('plate');
      const p = P(SPOT.plate.x - 1, SPOT.plate.y, 40); sparkles(p[0], p[1]);
      UWB.econ.earn('cook', { love: together ? UWB.econ.LOVE.cook : 0, xp: 20, note: 'Baked cookies' });
      say('Fresh cookies, with heart-shaped steam! Eat them together at the table.');
    }, 3500);
  }
  function eatTogether() {
    const me = home.me, q = home.partner;
    sitDown(me, 'chair');
    const go = () => {
      if (!home) return;
      const meal = home.serving || (UWB.cooking.meals()[0] || {}).id;
      home.serving = null;
      if (meal && UWB.econ.have({ ['meal_' + meal]: 1 })) return eatMeal(meal);
      if (!st.cookies) return say('Nothing on the table yet. Cook something together first!');
      st.cookies = Math.max(0, st.cookies - 2); refreshPiece('plate');
      if (UWB.anim) { UWB.anim.pose(me, 'eat', 6600); UWB.anim.pose(q, 'eat', 6600, { t0: performance.now() / 1000 - 0.8 }); }
      bubble(me, 'Mmm!');
      setTimeout(() => { if (home) { bubble(q, 'So good'); hearts(headPos(q).x, headPos(q).y, 2); } }, 700);
      UWB.econ.earn('eat', { xp: 8, note: 'Ate together' });
    };
    if (home.partnerLive) { if (q.sitting && q.sitting.kind === 'chair') go(); else say(`Waiting for ${C.names[home.other]} to sit down too.`); return; }
    wakePartnerForPlay();
    if (!walkTo(q, SPOT.table.x + 0.6, SPOT.table.y + 0.2, () => { sitDown(q, 'chair'); go(); }, true)) go();
  }
  async function eatMeal(meal) {
    const me = home.me, q = home.partner, name = UWB.econ.ITEMS['meal_' + meal].name;
    if (!(await UWB.econ.use({ ['meal_' + meal]: 1 }, `Ate ${name.toLowerCase()}`, 'ate'))) return;
    const p = P(SPOT.table.x - 0.8, SPOT.table.y - 0.1, 40);
    const dish = el(layer('fx'), `<g class="lv-popbig"><ellipse rx="16" ry="7" fill="#fff" stroke="#6b5878" stroke-width="1.4"/><ellipse cy="-3" rx="10" ry="5" fill="${meal === 'burnt' ? '#6b5878' : '#ffb36b'}"/><path class="steam" d="M-4,-8 q-3,-5 0,-10 M4,-8 q3,-5 0,-10" stroke="#fff" stroke-width="1.6" fill="none"/></g>`);
    dish.setAttribute('transform', `translate(${p[0].toFixed(1)},${p[1].toFixed(1)})`);
    setTimeout(() => dish.remove(), 6000);
    if (UWB.anim) { UWB.anim.pose(me, 'eat', 6600); UWB.anim.pose(q, 'eat', 6600, { t0: performance.now() / 1000 - 0.8 }); }
    bubble(me, meal === 'burnt' ? 'Crunchy...!' : 'Mmm!');
    setTimeout(() => { if (home) { bubble(q, meal === 'burnt' ? 'Hehe, still good' : 'So good'); hearts(headPos(q).x, headPos(q).y, 2); } }, 800);
    UWB.econ.earn('eat', { xp: 8, note: `Ate ${name.toLowerCase()} together` });
    setTimeout(() => {
      if (!home) return;
      const body = UWB.panel.open(name);
      const pp = document.createElement('p'); pp.textContent = `Dinner together. Want to feed ${C.names[home.other]} a bite?`; body.append(pp);
      const row = document.createElement('div'); row.className = 'row';
      const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Feed each other a bite';
      b.addEventListener('click', () => { UWB.panel.close(); bubble(me, 'Say ahh'); setTimeout(() => { if (home) { bubble(q, 'Mmm, your turn'); const m = headPos(me); hearts(m.x + 20, m.y, 4); } }, 900); UWB.econ.earn('feedeach', { love: 10, xp: 2, note: 'Fed each other a bite' }); });
      const c = document.createElement('button'); c.type = 'button'; c.className = 'ghost'; c.textContent = 'Just enjoy the meal'; c.addEventListener('click', () => UWB.panel.close());
      row.append(b, c); body.append(row);
    }, 1600);
  }
  function serveMeal(meal) { home.serving = meal; wakeIfNeeded(home.me); if (!walkTo(home.me, SPOT.table.x, SPOT.table.y, () => eatTogether(), true)) eatTogether(); }
  function eatCookie() {
    if (!st.cookies) return;
    st.cookies--; refreshPiece('plate');
    bubble(home.me, st.cookies ? 'Mmm!' : 'Last one, mine!');
  }
  function feed() {
    const fed = Number((home.misc.dogs || {}).fedAt) || 0;
    if (now() - fed < C.home.feedHours * HOUR && st.bowlFull) return say(`${dogNames} already ate. Happy bellies.`);
    if (!UWB.econ.have({ kibble: 2 })) return say('Out of pup kibble! Pawprint Pets sells bags of 10, or order a scoop from the pantry.');
    UWB.econ.use({ kibble: 2 }, 'Fed the pups');
    UWB.econ.earn('feed', { xp: 10, coins: 5 });
    st.bowlFull = true; refreshPiece('bowl');
    S.set('misc/dogs', Object.assign({}, home.misc.dogs || {}, { fedAt: now(), fedBy: home.me.role }));
    home.dogs.forEach(d => setDog(d, 'food'));
    say(`Dinner time! ${dogNames} come running.`);
  }
  function petDog(i) {
    const d = home.dogs[i];
    faceTo(home.me, d.x, d.y);
    faceTo(d, home.me.x, home.me.y);
    setDog(d, 'happy');
    UWB.econ.earn('pet', { xp: 3 });
    const h = headPos(d); hearts(h.x, h.y, 2);
    if (UWB.econ.have({ treats: 1 }) && !UWB.econ.cooling('treat-' + d.data.name)) { UWB.econ.use({ treats: 1 }, `A treat for ${d.data.name}`, 'treat'); UWB.econ.earn('treat-' + d.data.name, { xp: 3 }); setTimeout(() => { if (home) { bubble(d, 'Yum!'); hearts(h.x, h.y - 10, 3); } }, 500); }
    bubble(d, C.greetings.dogs[i] || 'Woof!');
  }
  // =====================================================================
  // Movie night
  // =====================================================================
  const MOVIES = UWB.isoMovies = [
    { id: 'moon', title: 'The Moon Bakery', blurb: 'A tiny bakery that only opens at night.', lines: ['So cute', 'I want that bread', 'Awww', 'Cozy...'] },
    { id: 'boats', title: 'Paper Boats', blurb: 'Two letters drifting across the sea.', lines: ['*sniff*', "That's us!", 'Awww', "Don't cry, I'm here"] },
    { id: 'kitten', title: 'Detective Mittens', blurb: 'A very serious cat solves very small crimes.', lines: ['Hahaha', 'NOT the yarn!', 'Hehehe', 'He did it!'] },
    { id: 'stars', title: 'Starlight Picnic', blurb: 'A picnic under a sky full of wishes.', lines: ['So pretty', 'Make a wish', 'Awww', 'We should do that'] }
  ];
  const DRINKS = { cocoa: 'Hot cocoa', soda: 'Peach soda' };
  let movie = null;
  const mkBtn = (text, cls, f) => { const b = document.createElement('button'); b.type = 'button'; if (cls) b.className = cls; b.textContent = text; b.addEventListener('click', f); return b; };

  function openMovieNight() {
    const t = UWB.econ.totals();
    const body = UWB.panel.open('Movie night');
    let pick = MOVIES[0].id, snack = (t.items.popcorn || 0) > 0, drink = (t.items.cocoa || 0) >= 2 ? 'cocoa' : (t.items.soda || 0) >= 2 ? 'soda' : '';
    const h = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
    body.append(h('h4', 'Choose a movie together'));
    const cards = document.createElement('div'); cards.className = 'mvcards';
    MOVIES.forEach(m => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'mvcard' + (m.id === pick ? ' on' : '');
      b.innerHTML = `<svg viewBox="0 0 100 68" aria-hidden="true"><g class="movie">${HS.MOVIE_ART[m.id]}</g></svg>`;
      b.append(h('strong', m.title), h('small', m.blurb));
      b.addEventListener('click', () => { pick = m.id; cards.querySelectorAll('.mvcard').forEach(c => c.classList.toggle('on', c === b)); });
      cards.append(b);
    });
    body.append(cards);
    body.append(h('h4', 'Snacks and drinks'));
    const chips = document.createElement('div'); chips.className = 'chips2';
    const pop = mkBtn(`Popcorn (${t.items.popcorn || 0} left)`, 'ghost tiny' + (snack ? ' on' : ''), () => { snack = !snack; pop.classList.toggle('on', snack); });
    pop.disabled = !(t.items.popcorn > 0);
    chips.append(pop);
    const dBtns = {};
    Object.keys(DRINKS).forEach(k => {
      const b = mkBtn(`${DRINKS[k]} for two (${t.items[k] || 0} left)`, 'ghost tiny' + (drink === k ? ' on' : ''), () => { drink = drink === k ? '' : k; Object.keys(dBtns).forEach(x => dBtns[x].classList.toggle('on', drink === x)); });
      b.disabled = (t.items[k] || 0) < 2;
      dBtns[k] = b; chips.append(b);
    });
    body.append(chips);
    const p = h('p', "We'll dim the lights, close the curtains and grab the big blanket. Snacks come from your pantry.");
    p.className = 'empty'; body.append(p);
    const row = document.createElement('div'); row.className = 'row';
    row.append(mkBtn('Start the movie', '', () => { UWB.panel.close(); startMovie(pick, { snack, drink }); }), mkBtn('Just sit down', 'ghost', () => { UWB.panel.close(); sitDown(home.me, 'sofa'); }));
    body.append(row);
  }
  function startMovie(id, opts = {}) {
    const me = home.me, q = home.partner, m = MOVIES.find(x => x.id === id);
    if (!m) return;
    if (movie) endMovie(true);
    if (!opts.received) {
      if (opts.snack) UWB.econ.use({ popcorn: 1 }, 'Movie night popcorn');
      if (opts.drink) UWB.econ.use({ [opts.drink]: 2 }, `Movie night ${DRINKS[opts.drink].toLowerCase()}`);
      if (home.partnerLive) N.love({ who: me.role, kind: 'movie-' + id });
    }
    movie = { id, m, timers: [], props: [], lightsWere: st.lights, rewarded: false, cozy: false, snack: !!opts.snack, drink: opts.drink || '' };
    st.movie = id; st.tv = true; refreshPiece('tv');
    if (st.lights) { st.lights = false; refreshPiece('switch'); updateLighting(true); }
    svg.classList.add('curtains-closed');
    say(`Movie night: ${m.title}. Lights down, curtains closed.`);
    const seatMe = opts.received ? 1 : 0;
    wakeIfNeeded(me);
    me.path = null;
    walkTo(me, SPOT.sofa.x, SPOT.sofa.y, () => { if (movie) { sitDown(me, 'sofa', seatMe); settle(); } });
    if (!home.partnerLive) {
      wakePartnerForPlay();
      home.npcAwakeUntil = now() + 15 * 60000;
      walkTo(q, SPOT.sofa.x + 0.4, SPOT.sofa.y + 0.2, () => { if (movie) { sitDown(q, 'sofa', 1 - seatMe); settle(); } }, true);
    }
  }
  function onSofa(a) { return a.sitting && a.sitting.kind === 'sofa'; }
  function settle() {
    if (!movie) return;
    const me = home.me, q = home.partner;
    [me, q].forEach(a => { if (onSofa(a)) a.view = { v: 'SE', flip: UWB.build.flipped('sofa') ? -1 : 1 }; });
    if (movie.cozy || !onSofa(me) || !onSofa(q)) return;
    movie.cozy = true;
    // the big blanket over both laps, snacks on the coffee table
    const fx = layer('fx');
    const bl = el(fx, `<g class="blanket" transform="${UWB.build.xf('sofa')}">${I.poly([I.pt(10.05, 1.28, 14), I.pt(12.6, 1.28, 14), I.pt(12.6, 0.88, 30), I.pt(10.05, 0.88, 30)], '#dccff4')}${I.poly([I.pt(10.05, 1.28, 14), I.pt(12.6, 1.28, 14), I.pt(12.6, 1.34, 4), I.pt(10.05, 1.34, 4)], '#c7b3f0')}${[10.5, 11.1, 11.7, 12.2].map(x => { const c = P(x, 1.1, 22); return `<path transform="translate(${c[0].toFixed(1)},${c[1].toFixed(1)})" d="M0,3 l-4,-4 a2.6,2.6 0 0 1 4,-3.4 a2.6,2.6 0 0 1 4,3.4z" fill="#f7a8c4"/>`; }).join('')}</g>`);
    movie.props.push(bl);
    const ct = pieceById.coffee;
    const cx = ct ? (ct.x0 + ct.x1) / 2 : 11.3, cy = ct ? (ct.y0 + ct.y1) / 2 : 2.0;
    if (movie.snack) {
      const c = P(cx - 0.15, cy, 22);
      movie.props.push(el(fx, `<g class="popcorn-bowl" transform="translate(${c[0].toFixed(1)},${c[1].toFixed(1)})"><path d="M-11,-4 L11,-4 L7,5 L-7,5Z" fill="#ff8fa3" stroke="#6b5878" stroke-width="1.4"/><path d="M-11,-4 H11" stroke="#fff" stroke-width="2" stroke-dasharray="3 3"/>${[-7, -3, 1, 5, -5, 3].map((x, i) => `<circle class="kern" style="animation-delay:${i * 0.2}s" cx="${x}" cy="${i > 3 ? -10 : -6}" r="3.2" fill="#fff8e1" stroke="#e8cf8a" stroke-width="1"/>`).join('')}</g>`));
    }
    if (movie.drink) {
      const col = movie.drink === 'cocoa' ? '#b98a6a' : '#ffc6a8';
      [0.35, 0.55].forEach(d => { const c = P(cx + d, cy + 0.1, 22); movie.props.push(el(fx, `<g transform="translate(${c[0].toFixed(1)},${c[1].toFixed(1)})"><rect x="-3.5" y="-9" width="7" height="9" rx="1.5" fill="#fff" stroke="#6b5878" stroke-width="1.2"/><rect x="-2.5" y="-7.5" width="5" height="3" fill="${col}"/></g>`)); });
    }
    const T = (ms, f) => movie.timers.push(setTimeout(() => { if (home && movie) f(); }, ms));
    const I2 = (ms, f) => movie.timers.push(setInterval(() => { if (home && movie) f(); }, ms));
    // nibble popcorn and sip your drinks during the film
    if (UWB.anim && (movie.snack || movie.drink)) T(7000, () => [me, q].forEach((a, i) => { if (onSofa(a)) UWB.anim.pose(a, movie.drink ? 'drink' : 'eat', 0, { while: () => !!(home && movie && onSofa(a)), t0: performance.now() / 1000 - i * 1.7 }); }));
    // cuddle up: heads on shoulders
    T(5000, () => { [me, q].forEach(a => { if (onSofa(a)) a.g.classList.add(a.sitting.i === 0 ? 'lean-r' : 'lean-l'); }); const mm = headPos(me); hearts(mm.x + 20, mm.y, 3); });
    // reactions
    let n = 0;
    I2(6500, () => {
      if (movie.asleep) return;
      const who = n++ % 2 ? q : me;
      bubble(who, movie.m.lines[Math.floor(Math.random() * movie.m.lines.length)], 1700);
      if (Math.random() < 0.5) { const hh = headPos(who); hearts(hh.x, hh.y, 1); }
    });
    // love for watching together
    T(15000, () => {
      if (movie.rewarded) return;
      movie.rewarded = true;
      UWB.econ.earn('movie', { xp: 20, note: `Movie night: ${movie.m.title}` });
    });
    // and drifting off before the credits
    T(50000, () => {
      movie.asleep = true;
      [me, q].forEach(a => a.g.classList.add('dozing'));
      say(`You both fell asleep during ${movie.m.title}...`);
      I2(3800, () => { [me, q].forEach((a, i) => setTimeout(() => home && movie && bubble(a, 'z z z', 1300), i * 900)); });
    });
  }
  function endMovie(quiet) {
    if (!movie) return;
    const mv = movie;
    movie = null;
    mv.timers.forEach(t => { clearTimeout(t); clearInterval(t); });
    mv.props.forEach(g => g.remove());
    [home.me, home.partner].forEach(a => a.g.classList.remove('lean-r', 'lean-l', 'dozing'));
    st.movie = null; refreshPiece('tv');
    if (mv.lightsWere && !st.lights) { st.lights = true; refreshPiece('switch'); updateLighting(true); }
    svg.classList.remove('curtains-closed');
    if (!home.partnerLive) { if (onSofa(home.partner)) standUp(home.partner); home.npcAwakeUntil = now() + 15000; }
    if (!quiet) say(mv.rewarded ? 'What a cozy movie night.' : 'Movie paused for another time.');
  }

  // =====================================================================
  // Bedtime
  // =====================================================================
  const PJ = { you: { top: '#bfdcf2', bottom: '#9fc8f0' }, her: { top: '#f7c3d2', bottom: '#f7c3d2', bottomStyle: 'pants' } };
  const POSES = { back: 'On our backs', facing: 'Facing each other', cuddle: 'Cuddled up' };
  let sleptAt = 0;
  function mySide() { return ls.get('uwb.side.' + home.me.role) === 'right' ? 1 : 0; }
  function setPj(on) {
    const role = home.me.role;
    home.pj[role] = on;
    saveOutfit({ pj: on });
    const hh = headPos(home.me, 60); sparkles(hh.x, hh.y);
  }
  function openBedtime(bedKey) {
    if (typeof bedKey !== 'string') bedKey = null;
    const body = UWB.panel.open('Bedtime');
    const h = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
    const role = home.me.role;
    const pjb = mkBtn(home.pj[role] ? 'Change out of pajamas' : 'Change into pajamas', 'ghost wide', () => { setPj(!home.pj[role]); pjb.textContent = home.pj[role] ? 'Change out of pajamas' : 'Change into pajamas'; });
    body.append(pjb);
    if (!bedKey) {
    body.append(h('h4', 'Your side of the bed'));
    const sides = document.createElement('div'); sides.className = 'chips2';
    ['left', 'right'].forEach((sd, i) => { const b = mkBtn(sd === 'left' ? 'Left side' : 'Right side', 'ghost tiny' + (mySide() === i ? ' on' : ''), () => { ls.set('uwb.side.' + role, sd); sides.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); updateSleepers(); }); sides.append(b); });
    body.append(sides);
    body.append(h('h4', 'Sleeping position'));
    const poses = document.createElement('div'); poses.className = 'chips2';
    Object.keys(POSES).forEach(k => { const b = mkBtn(POSES[k], 'ghost tiny' + ((st.bedPose || 'back') === k ? ' on' : ''), () => { st.bedPose = k; poses.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); updateSleepers(true); }); poses.append(b); });
    body.append(poses);
    }
    const row = document.createElement('div'); row.className = 'row';
    row.append(mkBtn('Get into bed', '', () => { UWB.panel.close(); if (bedKey) sleepInHome(bedKey); else goSleep(home.me); }));
    body.append(row);
  }
  function openInBed() {
    const body = UWB.panel.open('In bed');
    const name = C.names[home.other];
    const together = home.partnerSleeping();
    const row = (label, f) => body.append(mkBtn(label, 'ghost wide', () => { UWB.panel.close(); f(); }));
    const bedHearts = n => { const b = bedPoint(mySide()), p = P(b.x, b.y, 70); hearts(p[0], p[1], n); };
    if (together) {
      row('Goodnight kiss', () => { bedHearts(3); say(`You kissed ${name} goodnight.`); UWB.econ.earn('gnkiss', { love: 10, xp: 2 }); if (home.partnerLive) N.heart({ who: home.me.role, text: 'Goodnight kiss' }); });
      row('Hold hands', () => { bedHearts(2); say(`Holding hands with ${name} under the blanket.`); UWB.econ.earn('hands', { xp: 2 }); });
      row('Snuggle closer', () => { st.bedPose = 'cuddle'; updateSleepers(true); bedHearts(4); UWB.econ.earn('bedcuddle', { love: 10, xp: 2 }); });
      row('Turn to face each other', () => { st.bedPose = 'facing'; updateSleepers(true); bedHearts(2); });
      row('Steal the blanket', () => {
        st.blanketThief = mySide(); updateSleepers(true);
        say(`${name}: Heyyy! Give it back!`);
        UWB.econ.earn('blanket', { xp: 1 });
        setTimeout(() => { if (home) { st.blanketThief = null; updateSleepers(true); say(`${name} snuggled back under the blanket with you.`); } }, 4500);
      });
    }
    const wf = document.createElement('form'); wf.className = 'goalform';
    wf.innerHTML = '<input name="t" maxlength="60" placeholder="Whisper goodnight..." aria-label="Whisper goodnight"><button type="submit">Whisper</button>';
    wf.addEventListener('submit', e => {
      e.preventDefault();
      const text = wf.t.value.trim() || 'Goodnight, my love';
      UWB.panel.close();
      bedHearts(2);
      say(`You whispered: "${text}"`);
      if (home.partnerLive) N.heart({ who: home.me.role, text });
      UWB.econ.earn('whisper', { love: 5, xp: 1 });
    });
    body.append(wf);
    const mf = document.createElement('form'); mf.className = 'goalform';
    mf.innerHTML = `<input name="t" maxlength="200" placeholder="A morning message for ${I.esc(name)}..." aria-label="Morning message"><button type="submit">Leave it</button>`;
    mf.addEventListener('submit', async e => {
      e.preventDefault();
      const text = mf.t.value.trim();
      if (!text) return;
      const ok = await S.set('morning/' + home.other, { from: home.me.role, text: text.slice(0, 200), at: now() });
      if (!ok) return noWrite();
      UWB.panel.close();
      say(`${name} will see it when they wake up.`);
      UWB.econ.earn('note', { xp: 8, coins: 5 });
    });
    body.append(mf);
    row('Change position', () => { const ks = Object.keys(POSES); st.bedPose = ks[(ks.indexOf(st.bedPose || 'back') + 1) % ks.length]; updateSleepers(true); say(POSES[st.bedPose]); });
    row('Get up', () => wake(home.me));
  }
  function morningTransition() {
    const m = home.morning;
    const unseen = m && m.text && m.from === home.other && m.at > (Number(ls.get('uwb.morningSeen.' + home.me.role)) || 0);
    const o = document.createElement('div'); o.className = 'morning';
    o.innerHTML = '<div class="sunup"></div><div class="mtxt"><span>Good morning</span></div>';
    if (unseen) {
      const n = document.createElement('span'); n.className = 'mnote';
      n.textContent = `${C.names[m.from]}: ${m.text}`;
      o.querySelector('.mtxt').append(n);
      ls.set('uwb.morningSeen.' + home.me.role, String(m.at));
    }
    o.addEventListener('click', () => o.remove());
    stage.append(o);
    setTimeout(() => o.remove(), unseen ? 7000 : 3800);
  }
  function sitHere(kind, together, then) {
    const me = home.me, q = home.partner, seat = seatOf(kind);
    if (!seat) return;
    wakeIfNeeded(me);
    if (me.sitting) standUp(me, true);
    walkTo(me, seat.stand.x, seat.stand.y, () => {
      sitDown(me, kind);
      if (together && !home.partnerLive && seat.spots.length > 1) {
        wakePartnerForPlay();
        if (q.sitting) standUp(q, true);
        if (dist(q, seat.stand) > 8) teleport(q, { x: seat.stand.x + 0.5, y: seat.stand.y + 0.3 });
        walkTo(q, seat.stand.x + 0.4, seat.stand.y + 0.2, () => { sitDown(q, kind); hearts(headPos(q).x, headPos(q).y, 3); if (seat.swing || /swing/.test(kind)) UWB.econ.earn('swing', { love: 8, xp: 4, note: 'Swung together' }); }, true);
      }
      if (then) then();
    });
  }
  function playGames() {
    const me = home.me, q = home.partner;
    wakePartnerForPlay();
    if (!home.partnerLive) walkTo(q, me.x + 0.7, me.y + 0.3, () => faceTo(q, me.x, me.y), true);
    const lines = [['Rematch?', 'You\'re going down!'], ['I won!', 'No fair!'], ['One more round', 'Okay, one more...']][Math.floor(Math.random() * 3)];
    bubble(me, lines[0], 1400);
    setTimeout(() => { if (home) { bubble(q, lines[1], 1400); hearts(headPos(q).x, headPos(q).y, 2); } }, 1300);
    UWB.econ.earn('games', { love: 6, xp: 4, note: 'Played games together' });
  }
  function treat() {
    const h = headPos(home.me, 40);
    hearts(h.x, h.y, 2);
    bubble(home.me, 'Something warm for us');
    UWB.econ.earn('treat', { love: 5, xp: 2, note: 'Made something warm for two' });
  }
  function puff(x, y, z) {
    const c = P(x, y, z);
    sparkles(c[0], c[1] - 10);
    const g = el(layer('fx'), `<g class="puff">${[0, 60, 120, 180, 240, 300].map(a => `<circle cx="${(Math.cos(a * Math.PI / 180) * 16).toFixed(1)}" cy="${(Math.sin(a * Math.PI / 180) * 8).toFixed(1)}" r="7" fill="#fff"/>`).join('')}</g>`);
    g.setAttribute('transform', `translate(${c[0].toFixed(1)},${c[1].toFixed(1)})`);
    setTimeout(() => g.remove(), 700);
  }
  // What Build Mode needs from the scene.
  function buildApi() {
    const flat = () => { let g = $('bflat'); if (!g) { g = el(layer('bg'), '', ''); g.id = 'bflat'; g.innerHTML = '<g id="bflatF"></g><g id="bgridG" class="bgrid"></g><g id="bflatW"></g>'; } return g; };
    const ghostG = () => { let g = $('bghost'); if (!g) { g = el(layer('fx'), '', ''); g.id = 'bghost'; g.innerHTML = '<g class="gfoot"></g><g class="gart"></g>'; } return g; };
    return {
      st: () => st, pieces: () => pieces, me: () => home.me,
      actors: () => [home.me, home.partner, ...home.dogs].filter(a => a.g.style.display !== 'none').map(a => ({ x: a.x, y: a.y, name: a.kind === 'dog' ? a.data.name : C.names[a.role] })),
      rebuild: () => { buildPieces(); if (UWB.garden.list) renderFlowers(UWB.garden.list()); updateSleepers(true); },
      setFloor: svgText => { const f = $('floorG'); if (f) { f.innerHTML = svgText; groundBits = null; cullAt = null; } },
      setFlat: (floorS, wallS) => { flat(); $('bflatF').innerHTML = floorS + wallS; },
      setGrid: s => { flat(); $('bgridG').innerHTML = s; },
      setGhost: (foot, art) => { const g = ghostG(); g.firstChild.innerHTML = foot; g.lastChild.innerHTML = art; },
      hide: (ids, on) => ids.forEach(id => { if (on) hiddenIds.add(id); else hiddenIds.delete(id); const p = pieceById[id]; if (p) p.el.style.display = on ? 'none' : ''; }),
      highlight: ids => { pieces.forEach(p => p.el.classList.toggle('bsel-hl', !!(ids && ids.includes(p.id)))); },
      updateLighting, say: t => say(t), puff,
      heartsMe: n => home.heartsAtMe(n), sparkleMe: () => { const h = headPos(home.me, 60); sparkles(h.x, h.y); },
      bubblesMe: () => { const h = headPos(home.me, 30); for (let i = 0; i < 6; i++) setTimeout(() => { if (home) sparkles(h.x + (Math.random() - 0.5) * 40, h.y - Math.random() * 30); }, i * 120); },
      stopMe: () => { keysDown.clear(); home.me.path = null; },
      camTo: (x, y, z) => { const p = P(x, y); freeCam = true; camX = p[0]; camY = p[1]; setZoom(z); },
      camReset: () => { freeCam = false; setZoom(1); },
      pan: (dx, dy) => { freeCam = true; camX += dx; camY += dy; },
      viewCenter: () => I.toWorld(camX, camY + 40),
      clientToSvg: (cx, cy) => { const m = svg.getScreenCTM(); const p = new DOMPoint(cx, cy).matrixTransform(m.inverse()); return [p.x, p.y]; },
      svgToClient: (x, y) => { const m = svg.getScreenCTM(); const p = new DOMPoint(x, y).matrixTransform(m); return [p.x, p.y]; },
      sleepIn, sit: (kind, together) => sitHere(kind, together), changeOutfit: () => UWB.shops.openWardrobe(shopApi), openFridge, bake, feed, playGames, treat,
      fsleep: () => st.fsleep || {}, bowlFull: () => st.bowlFull
    };
  }

  // =====================================================================
  // Bloom Valley: the gate, street lights, benches, neighbours, map
  // =====================================================================
  function townActs() {
    const out = [];
    T.BENCHES.forEach((b, i) => out.push({ id: 'tbench' + i, at: { x: b.x, y: b.y + 0.95 }, r: 1.2, icon: 'heart', label: 'Sit on the bench', run: () => sitHere('town:' + i, true) }));
    if (UWB.street) { const b = UWB.street.BUS_STOP; out.push({ id: 'busstop', at: { x: 26.2, y: b.y }, r: 1.3, icon: 'heart', label: 'Bus stop', run: () => { faceTo(home.me, b.x, b.y); say('The Bloom Bus stops here every minute or two on its way up Main Street. Trips out of town leave from the train station.'); } }); }
    out.push({ id: 'fountain', at: { x: T.FOUNTAIN.x, y: T.FOUNTAIN.y + T.FOUNTAIN.r + 0.6 }, r: 1.2, icon: 'coin', label: 'Toss a coin and make a wish', run: wishFountain });
    out.push({ id: 'mailgate', at: { x: 20.4, y: 5.2 }, r: 1.0, icon: 'mail', label: unread() ? `Mailbox · ${unread()} new` : 'Mailbox', run: openMail });
    T.BUILDINGS.forEach(b => {
      const d = T.doorSpot(b);
      const locked = UWB.shops.SHOPS[b.id] && UWB.shops.SHOPS[b.id].locked && UWB.shops.SHOPS[b.id].locked();
      const label = locked ? `${b.name} · for sale` : b.id === 'mart' ? 'Go into Bloom Mart' : UWB.shops.SHOPS[b.id] ? `Go into ${b.name}` : b.status === 'soon' ? `${b.name} · opening soon` : b.status === 'sale' ? 'Read the For Sale sign' : `Knock at ${b.name}`;
      out.push({ id: 'bld:' + b.id, at: d, r: 1.3, icon: b.kind === 'home' ? 'home' : 'cart', label, run: () => visitBuilding(b) });
    });
    return out;
  }
  function visitBuilding(b) {
    if (b.id === 'mart') return enterStore();
    if (UWB.shops.SHOPS[b.id] && UWB.shops.SHOPS[b.id].locked && UWB.shops.SHOPS[b.id].locked()) { faceTo(home.me, b.x1, (b.door.from + b.door.to) / 2); return UWB.biz.BIZ[b.id] ? UWB.biz.openBuy(b.id, shopApi) : say(b.note || 'Locked.'); }
    if (UWB.shops.SHOPS[b.id]) return enterShop(b.id);
    faceTo(home.me, b.x1, (b.door.from + b.door.to) / 2);
    if (b.note) return say(b.note);
    const who = (home.npcs || []).find(a => a.npc.home === b.id);
    if (who && who.inside) { bubble(home.me, 'Knock knock!'); setTimeout(() => { if (home) say(`${who.npc.name} waves at you from the window.`); }, 900); }
    else say(`Nobody's home at ${b.name} right now.`);
  }
  function makeNpcs() {
    home.npcs = T.NPCS.map(n => {
      const a = makeActor('person'); a.npc = n; a.role = 'npc:' + n.id; a.g.classList.add('npc');
      const h = T.homeOf(n); a.x = h.x; a.y = h.y; a.slot = null; a.step = -1; a.wait = 0; a.inside = true; a.g.style.display = 'none';
      return a;
    });
    const bramble = home.npcs.find(a => a.npc.pet);
    if (bramble) {
      const d = makeActor('dog', { name: 'Biscuit', kind: 'floppy', body: '#fff6ea', head: '#e9a25f', ears: '#c9803f', muzzle: '#3a2e3a', brows: '#f3c48e', collar: '#8fcfa5' });
      d.owner = bramble; d.isPet = true; d.x = bramble.x; d.y = bramble.y; d.g.style.display = 'none';
      home.npcPets = [d];
    } else home.npcPets = [];
  }
  // ---------- traffic and cyclists ----------
  function startTraffic() {
    home.cyclists = []; home.cycT = 6;
    if (!UWB.street) return;
    UWB.street.start({
      layer: () => layer('actors'),
      lowGfx: () => UWB.gfx && UWB.gfx.level() === 'low',
      people: () => [home.me, home.partner, ...home.dogs, ...(home.npcs || []), ...(home.npcPets || []), ...(home.cyclists || [])].filter(a => a.g.style.display !== 'none' && !a.inside),
      onStop: (v, what) => {
        const p = P(v.x, v.y, 30);
        if (what === 'mail') { sparkles(p[0], p[1]); }
        if (what === 'mart') { const g = el(layer('fx'), `<g class="lv-popbig" transform="translate(${p[0].toFixed(1)},${(p[1] - 10).toFixed(1)})"><rect x="-9" y="-9" width="18" height="14" rx="2" fill="#e9c39b" stroke="#6b5878" stroke-width="1.3"/><path d="M-9,-4 H9" stroke="#c99a6a" stroke-width="1.4"/></g>`); setTimeout(() => g.remove(), 1600); }
        if (what === 'bus' && dist(home.me, v) < 9) bubble(home.me, 'Ding ding!', 1100);
      }
    });
  }
  // Cyclists ride along the bike lane on Garden Avenue, and the cars stop for them at the junctions.
  function updateTraffic(dt) {
    if (UWB.street) UWB.street.update(dt);
    home.cycT -= dt;
    const low = UWB.gfx && UWB.gfx.level() === 'low';
    if (home.cycT <= 0 && home.cyclists.length < (low ? 1 : 2) && T.slotNow() !== 'night') {
      home.cycT = 18 + Math.random() * 20;
      const a = makeActor('person'), dir = Math.random() < 0.5 ? 1 : -1;
      a.role = 'cyc:' + Math.floor(Math.random() * 4); a.g.classList.add('npc');
      a.bike = ['pink', 'blue'][Math.floor(Math.random() * 2)]; a.dir = dir; a.inside = false;
      a.x = dir > 0 ? -1 : 45; a.y = 27.15; a.moving = true;
      faceTo(a, a.x + dir, a.y);
      home.cyclists.push(a);
    } else if (home.cycT <= 0) home.cycT = 5;
    home.cyclists = home.cyclists.filter(a => {
      // slow down behind people walking in the lane
      const ahead = [home.me, home.partner, ...(home.npcs || [])].some(o => o !== a && o.g.style.display !== 'none' && !o.inside && Math.abs(o.y - a.y) < 0.6 && (o.x - a.x) * a.dir > 0 && (o.x - a.x) * a.dir < 1.4);
      // and wait at the crossing while a car or the bus goes by
      const car = UWB.street && (UWB.street.hit(a.x + a.dir * 0.7, a.y, 0.35) || UWB.street.hit(a.x + a.dir * 1.4, a.y, 0.35));
      if (car && !UWB.street.hit(a.x, a.y, 0.05)) { a.yieldT = now(); a.yieldTo = car.id; }
      a.v = (a.v || 2.6) + ((ahead || (car && !UWB.street.hit(a.x, a.y, 0.05)) ? 0 : 2.6) - (a.v || 2.6)) * Math.min(1, dt * (ahead || car ? 10 : 4));
      a.x += a.v * dt * a.dir; a.moving = a.v > 0.2;
      if (a.x < -2 || a.x > 46) { a.g.remove(); return false; }
      return true;
    });
  }
  function npcHide(a) { leaveQueue(a); standUp(a, true); a.bags = false; a.cup = false; a.inside = true; a.path = null; a.moving = false; a.g.style.display = 'none'; }
  function npcShow(a) { if (!a.inside) return; a.inside = false; a.g.style.display = ''; }
  function npcNext(a) {
    const plan = a.npc.day[a.slot] || [];
    if (!plan.length) return;
    a.step = (a.step + 1) % plan.length;
    const [place, dur, act] = plan[a.step];
    const pl = T.PLACES[place] || (place === 'home' ? T.homeOf(a.npc) : null);
    if (!pl) return;
    const rain = false;   // neighbours carry on in the rain now, under their umbrellas
    npcShow(a);
    a.task = { act, dur: rain ? Math.min(dur, 3) : dur };
    npcGo(a, pl, () => npcArrive(a, pl));
  }
  // Neighbours go in and out of shops through the front doors.
  function areaOf(p) { return M.inside(p) ? 'mart' : UWB.shops.insideId(p); }
  function doorsOf(id) { return id === 'mart' ? { out: M.DOOR_OUT, in: M.DOOR_IN } : { out: UWB.shops.SHOPS[id].DOOR_OUT, in: UWB.shops.SHOPS[id].DOOR_IN }; }
  function npcGo(a, pl, then) {
    const cur = areaOf(a), want = pl.in === true ? 'mart' : pl.in || null;
    if (cur === want) { if (!walkTo(a, pl.x, pl.y, then)) then(); return; }
    if (cur) { const d = doorsOf(cur); const hop = () => { a.x = d.out.x; a.y = d.out.y; a.path = null; npcGo(a, pl, then); }; if (!walkTo(a, d.in.x, d.in.y, hop)) hop(); return; }
    const d = doorsOf(want); const hop = () => { a.x = d.in.x; a.y = d.in.y; a.path = null; if (!walkTo(a, pl.x, pl.y, then)) then(); };
    if (!walkTo(a, d.out.x, d.out.y, hop)) hop();
  }
  function npcArrive(a, pl) {
    if (!home || !a.task) return;
    const { act, dur } = a.task;
    a.wait = dur;
    if (act === 'inside' || act === 'away') npcHide(a);
    else if (act === 'sit' && pl.bench != null) sitDown(a, 'town:' + pl.bench);
    else if (act === 'look' && pl.in && npcErrand(a, pl.in === true ? 'mart' : pl.in)) { /* shopping, coffee or a meal */ }
    else if (act === 'water') { const h = headPos(a); sparkles(h.x, h.y + 40); bubble(a, '♪', 1200); }
    else if (act === 'work') { a.view = { v: 'S', flip: 1 }; }
    else if (act === 'look' && Math.random() < 0.35) bubble(a, ['Lovely day', 'Hmm...', '♪', 'Oh!'][Math.floor(Math.random() * 4)], 1200);
  }
  // What a neighbour does inside a shop: eat at a free table, pick up a coffee, or leave with a bag.
  const RETAIL = ['mart', 'bakery', 'boutique', 'florist', 'petshop', 'cozy', 'deli'];
  function npcErrand(a, id) {
    const seats = Object.keys(UWB.places.SEATS || {}).filter(k => k.startsWith(`eat:${id}:`));
    if (seats.length) {
      const used = [home.me, home.partner, ...(home.npcs || [])].filter(o => o !== a && o.sitting).map(o => o.sitting.kind + '#' + o.sitting.i);
      for (const k of seats) {
        const n = (seatOf(k) || { spots: [] }).spots.length;
        for (let i = 0; i < n; i++) if (!used.includes(k + '#' + i)) { sitDown(a, k, i); if (UWB.anim) UWB.anim.pose(a, id === 'cafe' ? 'drink' : 'eat', a.wait * 1000); return true; }
      }
    }
    if (id === 'cafe') { if (!joinQueue(a, id, 'cup')) a.cup = true; return true; }
    if (RETAIL.includes(id) && Math.random() < 0.8) { if (!joinQueue(a, id, 'bags')) a.bags = true; return true; }
    return false;
  }
  // ---- waiting in line at the counter ----
  // The line runs back from the counter; the person at the front is served, then everyone shuffles up.
  // The line starts where you stand to order and runs back along whichever side has room for three people,
  // everyone facing the counter.
  function counterOf(id) {
    home.counters = home.counters || {};
    if (id in home.counters) return home.counters[id];
    let at = null, R = null;
    if (id === 'mart') { at = M.CHECKOUT; R = M.R; }
    else { const sh = UWB.shops.SHOPS[id]; if (sh && !sh.noCounter) { at = sh.COUNTER; R = sh.R; } }
    let c = null;
    if (at) {
      const bar = R && pieces.find(p => p.tap === 'shop:counter' && p.x0 >= R.x0 - 0.5 && p.x1 <= R.x1 + 0.5 && p.y0 >= R.y0 - 0.5 && p.y1 <= R.y1 + 0.5);
      const fx = bar ? Math.max(bar.x0, Math.min(bar.x1, at.x)) : at.x, fy = bar ? Math.max(bar.y0, Math.min(bar.y1, at.y)) : at.y - 1;
      const dirs = [[-1, 0], [0, 1], [1, 0], [0, -1]].filter(([dx, dy]) => [1, 2, 3].every(k => freeAt(at.x + dx * k * 0.8, at.y + dy * k * 0.8)));
      const [dx, dy] = dirs[0] || [-1, 0];
      c = { x: at.x, y: at.y, dx, dy, fx, fy };
    }
    return (home.counters[id] = c);
  }
  function queueSpot(id, i) { const c = counterOf(id); return { x: c.x + c.dx * i * 0.8, y: c.y + c.dy * i * 0.8 }; }
  function joinQueue(a, id, reward) {
    const c = counterOf(id); if (!c) return false;
    home.queues = home.queues || {};
    const q = home.queues[id] = (home.queues[id] || []).filter(o => o.queue && o.queue.id === id);
    const sp = queueSpot(id, q.length);
    if (q.length >= 4 || !freeAt(sp.x, sp.y)) return false;
    q.push(a); a.queue = { id, reward, t: 0 };
    a.wait = Math.max(a.wait, 4 + q.length * 4);   // stay long enough to be served
    toQueueSpot(a);
    return true;
  }
  function toQueueSpot(a) {
    const q = home.queues[a.queue.id], i = q.indexOf(a), sp = queueSpot(a.queue.id, i), c = counterOf(a.queue.id);
    const face = () => faceTo(a, c.fx, c.fy);
    if (Math.hypot(a.x - sp.x, a.y - sp.y) < 0.05) { face(); return; }
    if (!walkTo(a, sp.x, sp.y, face)) { a.x = sp.x; a.y = sp.y; face(); }
  }
  function leaveQueue(a) {
    if (!a.queue || !home.queues) { a.queue = null; return; }
    const q = home.queues[a.queue.id] || [], i = q.indexOf(a);
    a.queue = null;
    if (i >= 0) { q.splice(i, 1); q.slice(i).forEach(o => { if (!o.path) toQueueSpot(o); }); }
  }
  function updateQueues(dt) {
    Object.values(home.queues || {}).forEach(q => {
      const a = q[0]; if (!a || a.path) return;
      a.queue.t += dt;
      if (a.queue.t > 3.2) {
        a[a.queue.reward] = true; bubble(a, ['Thank you!', 'Thanks so much!', 'Have a lovely day!'][Math.floor(Math.random() * 3)], 1300);
        const id = a.queue.id; leaveQueue(a); a.servedAt = now(); a.wait = 0.6;
        // step away from the counter towards the door so the next person can come up
        const d = doorsOf(id).in; walkTo(a, d.x, d.y);
      }
    });
  }
  // ---- neighbours notice each other, and you ----
  const TALK = {
    any: ['Morning!', 'How are you?', 'Did you try the new latte?', "Hana's tulips are in!", 'See you at the square?', 'Busy day!', 'Ha, really?', 'Oh, I know!'],
    rain: ['What a downpour!', 'Good thing I brought this umbrella', 'The ducks love this rain'],
    snow: ['Snow!', 'So pretty out', 'Bundle up!'],
    sun: ['Lovely weather', 'Perfect day for the park']
  };
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  let pairT = 0, waveGap = 0;
  const birthdayToday = n => { let h = 0; for (const c of n.id) h = (h * 31 + c.charCodeAt(0)) % 365; const d = new Date(), doy = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5); return h + 1 === doy; };
  const lookKey = () => JSON.stringify(lookFor(home.me.role) || {});
  // the favour you did most recently for this neighbour, in the last week
  function lastFavour(id) {
    const rows = UWB.econ.rows().filter(r => r.kind === 'npcq:' + id && r.t && Date.now() - r.t < 7 * 864e5);
    const r = rows[rows.length - 1]; if (!r || !r.note) return null;
    const m = /: (.+)$/.exec(r.note); return m ? m[1] : null;
  }
  function greet(a) {
    const n = a.npc, you = C.names[home.me.role], both = home.partner.g.style.display !== 'none' && dist(home.partner, home.me) < 3;
    const bday = 'uwb.bday.' + n.id + '.' + new Date().toDateString();
    if (birthdayToday(n) && !ls.get(bday)) { ls.set(bday, '1'); const h = headPos(a); hearts(h.x, h.y, 3); return "It's my birthday today!"; }
    const seenK = 'uwb.npcsaw.' + n.id + '.' + home.me.role, seen = ls.get(seenK), now2 = lookKey();
    ls.set(seenK, now2);
    if (seen && seen !== now2) return pick(['Love the new outfit!', 'Ooh, new look? Cute!', 'That outfit suits you!']);
    const fav = lastFavour(n.id);
    if (fav && Math.random() < 0.4) return `Thanks again for ${fav.length > 22 ? 'the favour' : fav}!`;
    return both ? pick(['Hello, you two!', 'Hi lovebirds!', `Hi ${you}!`]) : pick([`Hi ${you}!`, 'Hello!', `Morning, ${you}!`, 'Hey there!']);
  }
  function npcSocial(dt) {
    const me = home.me, list = (home.npcs || []).filter(a => !a.inside && a.g.style.display !== 'none' && !a.path);
    waveGap -= dt;
    // a neighbour you walk past looks up and waves
    if (waveGap <= 0 && me.moving && !home.busy) {
      const a = list.find(o => dist(o, me) < 2.8 && !(o.chatting > now()) && !(o.talkUntil > now()) && (o.waveAt || 0) < now() && (!o.task || o.task.act !== 'work'));
      if (a) {
        a.waveAt = now() + 150000; waveGap = 6;
        if (!a.sitting) faceTo(a, me.x, me.y);
        if (UWB.anim) UWB.anim.pose(a, 'wave', 1600);
        bubble(a, greet(a), 2200);
        setTimeout(() => { if (home && UWB.anim && !home.busy) UWB.anim.pose(me, 'wave', 900); }, 500);
      }
    }
    // two neighbours who bump into each other stop for a chat
    pairT -= dt; if (pairT > 0) return; pairT = 1;
    const idle = list.filter(o => !o.sitting && !o.queue && !(o.servedAt > now() - 8000) && !areaOf(o) && o.task && o.task.act === 'look' && !(o.talkUntil > now()) && !(o.chatting > now()) && (o.pairAt || 0) < now());
    for (let i = 0; i < idle.length; i++) for (let j = i + 1; j < idle.length; j++) {
      const a = idle[i], b = idle[j];
      if (dist(a, b) > 2.6) continue;
      const until = now() + 6500;
      [a, b].forEach(o => { o.talkUntil = until; o.pairAt = now() + 240000; o.wait = Math.max(o.wait, 7); });
      faceTo(a, b.x, b.y); faceTo(b, a.x, a.y);
      const w = TALK[home.weather] || TALK.sun;
      const l1 = pick(Math.random() < 0.5 ? w : TALK.any), l2 = pick(TALK.any.filter(x => x !== l1));
      if (UWB.anim) UWB.anim.pose(a, 'talk', 2400);
      bubble(a, l1, 2200);
      setTimeout(() => { if (!home) return; if (UWB.anim) UWB.anim.pose(b, 'talk', 2400); bubble(b, l2, 2200); }, 2600);
      return;
    }
  }
  function updateNpcs(dt) {
    if (!home.npcs) return;
    const slot = T.slotNow();
    home.npcs.forEach(a => {
      if (a.slot !== slot) { leaveQueue(a); a.slot = slot; a.step = -1; a.wait = 0; a.task = null; if (a.sitting) standUp(a, true); }
      if (a.path) { followPath(a, dt, WALK * 0.75); return; }
      if (slot === 'night') {
        if (!a.inside && !a.goingHome) { a.goingHome = true; const h = T.homeOf(a.npc); if (!walkTo(a, h.x, h.y, () => { a.goingHome = false; npcHide(a); })) { a.goingHome = false; npcHide(a); } }
        return;
      }
      if (a.chatting && a.chatting > now()) return;
      if (a.talkUntil && a.talkUntil > now()) return;
      a.wait -= dt;
      if (a.queue) { if (a.wait < 1) a.wait = 1; return; }   // never walk out of the line before being served
      if (a.wait <= 0) { if (a.sitting) standUp(a, true); npcNext(a); }
    });
    updateQueues(dt);
    npcSocial(dt);
    // Biscuit trots after Mr. Bramble
    (home.npcPets || []).forEach(d => {
      const o = d.owner;
      d.g.style.display = o.inside ? 'none' : '';
      if (o.inside) { d.x = o.x; d.y = o.y; d.path = null; return; }
      if (d.path) { followPath(d, dt, WALK * 1.1); return; }
      if (dist(d, o) > 1.3) walkTo(d, o.x - 0.6, o.y + 0.4);
      else d.moving = false;
    });
  }
  function chat(a) {
    const n = a.npc;
    a.chatting = now() + 4000;
    faceTo(a, home.me.x, home.me.y); faceTo(home.me, a.x, a.y);
    const line = birthdayToday(n) ? "It's my birthday! Thank you for stopping by." : n.lines[Math.floor(Math.random() * n.lines.length)];
    if (birthdayToday(n)) { const h = headPos(a); hearts(h.x, h.y, 4); sparkles(h.x, h.y); }
    bubble(a, line.length > 34 ? line.slice(0, 32) + '…' : line, 2600);
    say(`${n.name} (${n.job.toLowerCase()}): ${line}`);
    UWB.econ.earn('npc:' + n.id, { xp: 2, note: `Chatted with ${n.name}` });
    UWB.townlife.onChat(n.id, shopApi);
  }
  function friendship(id) { return UWB.townlife.hearts(id); }

  async function wishFountain() {
    faceTo(home.me, T.FOUNTAIN.x, T.FOUNTAIN.y);
    if (!(await UWB.econ.spend(1, 'A wish in the fountain', { kind: 'wish' }))) return say('No coins to toss.');
    const p = P(T.FOUNTAIN.x, T.FOUNTAIN.y, 24); sparkles(p[0], p[1]);
    const r = await UWB.econ.earn('fountain', { love: 6, xp: 3, note: 'Made a wish at the fountain' });
    bubble(home.me, '*plink*');
    say(r ? `You make a wish${home.partner.g.style.display !== 'none' && dist(home.partner, home.me) < 3 ? ' together' : ''}. Something tells you it will come true.` : 'Plink! Another little wish in the fountain.');
  }
  // gate and lamps react to people and the time of day
  function updateTownState() {
    const g = { x: T.GATE.x, y: (T.GATE.y0 + T.GATE.y1) / 2 };
    const near = [home.me, home.partner, ...home.dogs, ...(home.npcs || [])].some(a => a.g.style.display !== 'none' && dist(a, g) < 1.4);
    if (near !== !!st.gateOpen) { st.gateOpen = near; refreshPiece('tGate'); }
    const lit = nightAmount() > 0.45;
    if (lit !== !!st.streetLights) { st.streetLights = lit; T.LAMPS.forEach((_, i) => refreshPiece('tLamp' + i)); }
    // street lights brighten little by little as the sun goes down
    const glow = Math.max(0, Math.min(1, (nightAmount() - 0.12) / 0.6)).toFixed(2);
    if (glow !== home.lampGlow) { home.lampGlow = glow; svg.style.setProperty('--streetlit', glow); }
    // shop and house doors swing open as someone comes or goes
    home.doorT = (home.doorT || 0) - 1;
    if (home.doorT <= 0) {
      home.doorT = 8;
      const people = [home.me, home.partner, ...(home.npcs || [])].filter(a => a.g.style.display !== 'none');
      T.BUILDINGS.forEach(b => {
        const pc = pieceById['tB-' + b.id]; if (!pc || !pc.el) return;
        const d = T.doorSpot(b), open = people.some(a => Math.abs(a.x - d.x) < 1.3 && Math.abs(a.y - d.y) < 1.0);
        if (open !== !!pc.doorOpen) { pc.doorOpen = open; pc.el.classList.toggle('door-open', open); }
      });
    }
  }

  // ---------- navigation ----------
  function setNav(target, name) {
    home.nav = target ? { target, name } : null;
    const old = $('navPin'); if (old) old.remove();
    if (!target) { const ar = $('navArrow'); if (ar) ar.hidden = true; return; }
    const g = el(layer('fx'), `<g class="navpin"><ellipse rx="14" ry="6" fill="#ffd27f" opacity=".45"/><g class="bob"><path d="M0,-6 l-9,-17 a9.6,9.6 0 1 1 18,0z" fill="#ffd27f" stroke="#6b5878" stroke-width="1.6"/><circle cy="-29" r="3.5" fill="#fff"/></g></g>`);
    g.id = 'navPin';
    say(`Follow the yellow marker to ${name}.`);
  }
  function updateNav() {
    const n = home.nav; const ar = $('navArrow');
    if (!n) return;
    const t = n.target.actor ? n.target.actor : n.target;
    const pin = $('navPin');
    if (pin) { const p = P(t.x, t.y); pin.setAttribute('transform', `translate(${p[0].toFixed(1)},${p[1].toFixed(1)})`); }
    if (dist(home.me, t) < 1.6) { say(`You've arrived at ${n.name}.`); setNav(null); return; }
    if (!ar) return;
    const m = svg.getScreenCTM(); if (!m) return;
    const p = P(t.x, t.y), q = new DOMPoint(p[0], p[1]).matrixTransform(m), r = stageBox();
    const sx = q.x - r.left, sy = q.y - r.top;
    const off = sx < 20 || sy < 20 || sx > r.width - 20 || sy > r.height - 20;
    ar.hidden = !off;
    if (off) {
      const cx = r.width / 2, cy = r.height / 2, ang = Math.atan2(sy - cy, sx - cx);
      const k = Math.min((r.width / 2 - 40) / Math.max(1e-3, Math.abs(Math.cos(ang))), (r.height / 2 - 60) / Math.max(1e-3, Math.abs(Math.sin(ang))));
      ar.style.left = `${cx + Math.cos(ang) * k}px`; ar.style.top = `${cy + Math.sin(ang) * k}px`;
      ar.style.transform = `translate(-50%,-50%) rotate(${ang}rad)`;
    }
  }
  function goTo(target, name, walk) {
    if (walk && M.inside(home.me) && !(target.x > 60)) { exitStore(true); }
    { const sid = UWB.shops.insideId(home.me); if (walk && sid && !(target.x > 60)) exitShop(sid, true); }
    setNav(target, name);
    if (walk) { wakeIfNeeded(home.me); const t = target.actor || target; walkTo(home.me, t.x, t.y, null, dist(home.me, t) > 6); }
  }
  function returnHome() {
    const id = UWB.homes.mainId();
    if (UWB.trips.destAt(home.me)) return say('Take the train back to Bloom Valley first (the station sign is right here).');
    if (!id) return goTo({ x: 19.4, y: 3.9 }, 'home', true);
    if (UWB.shops.insideId(home.me) === 'home_' + id) return say("You're home.");
    const d = T.doorSpot(T.BY.realty), name = UWB.homes.name(id);
    goTo(d, name, true);
    walkTo(home.me, d.x, d.y, () => { if (!home) return; setNav(null); enterShop('home_' + id); }, dist(home.me, d) > 6);
  }
  function openMap() {
    const body = UWB.panel.open('Bloom Valley');
    const q = home.partner;
    const partnerPos = home.partnerLive ? { x: q.x, y: q.y } : null;
    const wrap = document.createElement('div'); wrap.className = 'mapwrap';
    wrap.innerHTML = T.mapSVG(home.me, partnerPos, (home.npcs || []).filter(a => !a.inside).map(a => ({ x: a.x, y: a.y })), home.nav && !home.nav.target.actor ? home.nav.target : null);
    body.append(wrap);
    const legend = document.createElement('p'); legend.className = 'empty';
    legend.innerHTML = `<span class="mdot me"></span> You${partnerPos ? ` <span class="mdot her"></span> ${I.esc(C.names[home.other])}` : ''} <span class="mdot npc"></span> Neighbours`;
    body.append(legend);
    const row = document.createElement('div'); row.className = 'row';
    const b1 = document.createElement('button'); b1.type = 'button'; b1.textContent = 'Return home';
    b1.addEventListener('click', () => { UWB.panel.close(); returnHome(); });
    const b2 = document.createElement('button'); b2.type = 'button'; b2.className = 'ghost'; b2.textContent = `Find ${C.names[home.other]}`;
    b2.addEventListener('click', () => {
      UWB.panel.close();
      if (home.partnerLive) goTo({ actor: q }, C.names[home.other], true);
      else say(`${C.names[home.other]} isn't online right now. When they are, a pink dot shows where they are.`);
    });
    row.append(b1, b2); body.append(row);
    const h = document.createElement('h4'); h.textContent = 'Places'; body.append(h);
    const ul = document.createElement('ul'); ul.className = 'plist';
    T.PLACES_MAP.forEach(pl => {
      const li = document.createElement('li'); if (!pl.open) li.className = 'locked';
      li.innerHTML = ICON(pl.open ? pl.icon : 'lock', 18);
      const t = document.createElement('span'); t.textContent = pl.name; const sm = document.createElement('small'); sm.textContent = ` · ${pl.note}`; t.append(sm); li.append(t);
      const go = document.createElement('button'); go.type = 'button'; go.className = 'tiny ghost'; go.textContent = 'Show the way';
      go.addEventListener('click', () => { UWB.panel.close(); goTo(pl.at, pl.name, false); });
      const walk = document.createElement('button'); walk.type = 'button'; walk.className = 'tiny'; walk.textContent = 'Walk there';
      walk.addEventListener('click', () => { UWB.panel.close(); goTo(pl.at, pl.name, true); });
      li.append(go, walk); ul.append(li);
    });
    body.append(ul);
    const h2 = document.createElement('h4'); h2.textContent = 'Neighbours'; body.append(h2);
    const nl = document.createElement('ul'); nl.className = 'plist';
    T.NPCS.forEach(n => {
      const li = document.createElement('li');
      const a = (home.npcs || []).find(x => x.npc.id === n.id);
      const t = document.createElement('span'); t.textContent = `${n.name}`; const sm = document.createElement('small'); sm.textContent = ` · ${n.job} · ${UWB.townlife.level(n.id)}${a && a.inside ? ' · at home' : ''}`; t.append(sm);
      const f = document.createElement('b'); f.textContent = '♥'.repeat(friendship(n.id)) + '♡'.repeat(5 - friendship(n.id)); f.title = 'Friendship';
      li.append(t, f); nl.append(li);
    });
    body.append(nl);
    if (T.LATER.length) {
    const h3 = document.createElement('h4'); h3.textContent = 'Coming to Bloom Valley later'; body.append(h3);
    const lp = document.createElement('p'); lp.className = 'empty'; lp.textContent = T.LATER.join(' · ') + '. These open as each one is built; they are locked until then.';
    body.append(lp);
    }
  }

  // =====================================================================
  // Bloom Mart and cooking
  // =====================================================================
  // Scene changes: the camera eases in a little toward you, then the soft fade covers the cut.
  function fade(then) {
    const lead = UWB.anim && UWB.anim.reduced() ? 0 : 200;
    if (lead) pushT = 1.18;
    setTimeout(() => {
      const f = document.createElement('div'); f.className = 'scenefade'; stage.append(f);
      setTimeout(() => { push = pushT = 1; if (home) then(); }, 260);
      setTimeout(() => f.remove(), 700);
    }, lead);
  }
  function teleport(a, p) { a.x = p.x; a.y = p.y; a.path = null; a.moving = false; }
  // The first-person store is its own file, fetched the first time you walk in.
  let fpLoading = null;
  function loadMartFP() {
    if (UWB.martfp) return Promise.resolve(UWB.martfp);
    if (!fpLoading) fpLoading = new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'js/mart-fp.js'; sc.onload = () => (UWB.martfp ? res(UWB.martfp) : rej(new Error('no store'))); sc.onerror = () => { fpLoading = null; rej(new Error('offline')); }; document.head.append(sc); });
    return fpLoading;
  }
  function minaAtTill() { const mina = (home && home.npcs || []).find(a => a.npc.id === 'mina'); return !!(mina && !mina.inside && M.inside(mina) && dist(mina, M.CASHIER) < 1.5); }
  function enterStore() {
    const me = home.me;
    if (me.follow) me.follow = null;
    const fp = loadMartFP();
    fade(() => {
      teleport(me, M.DOOR_IN); faceTo(me, 72, 4.5);
      setNav(null); applyCamera(0, true);
      updateMartChip();
      fp.then(F => {
        if (!home || !M.inside(home.me)) return;
        const look = lookFor(home.me.role);
        F.open({
          stage, role: home.me.role, partnerName: C.names[home.other], skin: look.skin, sleeve: look.top,
          carrier: home.me.cart ? 'cart' : null,
          staffed: minaAtTill,
          // in the shared world you browse the matching part of the store, so your partner sees you shopping
          goTo: station => {
            if (!home) return;
            const at = station === 'entrance' ? M.DOOR_IN : station === 'checkout' ? M.CHECKOUT : (M.STATIONS.find(s2 => s2.cat === station) || {}).at;
            if (at) walkTo(home.me, at.x, at.y, () => { if (home && station !== 'entrance') faceTo(home.me, at.x, at.y - 1); });
          },
          onCarrier: () => { if (home) { home.me.cart = true; drawCarry(); } },
          onPaid: () => { if (!home) return; home.me.cart = false; home.me.bags = true; drawCarry(); updateMartChip(); UWB.econ.earn('shop', { xp: 10, note: 'Went grocery shopping' }); const mina = (home.npcs || []).find(a => a.npc.id === 'mina'); if (mina && minaAtTill()) bubble(mina, 'Thank you! Come again'); },
          onExit: () => { if (home) exitStore(); }
        });
      }).catch(() => {
        // couldn't fetch the first-person store (offline on a first visit): shop the classic way
        const mina = (home.npcs || []).find(a => a.npc.id === 'mina');
        const open = mina && !mina.inside && M.inside(mina);
        say(open ? 'Welcome to Bloom Mart! Grab a cart by the door, shop the aisles, then pay Mina at the checkout.' : 'Welcome to Bloom Mart! Grab a cart, shop the aisles, then use the self-checkout.');
      });
    });
  }
  function exitStore(quiet) {
    const me = home.me;
    if (me.cart && M.count() && !quiet) say('Your cart stays here with everything in it for next time. Groceries are only yours once you pay.');
    me.cart = false; drawCarry();
    const go = () => { teleport(me, M.DOOR_OUT); faceTo(me, 40, 4.3); applyCamera(0, true); updateMartChip(); };
    if (quiet) go(); else fade(go);
  }
  function martActs() {
    if (!M.inside(home.me)) return [];
    const out = M.STATIONS.map(st => ({ id: 'mart:' + st.cat, at: st.at, r: 1.1, icon: 'cart', label: M.CATS[st.cat].name, run: () => openShelf(st.cat) }));
    out.push({ id: 'mart:carts', at: M.CARTS, r: 1.1, icon: 'cart', label: home.me.cart ? 'Put the cart back' : 'Take a cart', run: () => { home.me.cart = !home.me.cart; drawCarry(); } });
    out.push({ id: 'mart:checkout', at: M.CHECKOUT, r: 1.2, icon: 'coin', label: 'Checkout', run: openCheckout });
    out.push({ id: 'mart:exit', at: M.DOOR_IN, r: 1.0, icon: 'home', label: 'Leave the store', run: () => exitStore() });
    return out;
  }
  // the cart you push, or the bags you carry home
  function drawCarry() {
    const me = home.me;
    if (!me.extra) return;
    if (me.cart) me.extra.innerHTML = `<g transform="translate(${(me.view.flip || 1) * 24},2) scale(${me.view.flip || 1},1)">${M.cartSVG(M.count())}</g>`;
    else if (me.bags && UWB.anim) me.extra.innerHTML = '';   // the bag is drawn in your hand (js/anim.js)
    else if (me.bags) me.extra.innerHTML = `<g transform="translate(16,-36)"><path d="M-7,0 h14 l-2,14 h-10z" fill="#dff1e6" stroke="#6b5878" stroke-width="1.3"/><path d="M-4,0 q4,-7 8,0" fill="none" stroke="#6b5878" stroke-width="1.3"/><circle cx="-2" cy="-2" r="2.4" fill="#ff8f8f"/><circle cx="3" cy="-3" r="2.2" fill="#a8d5a2"/></g>`;
    else me.extra.innerHTML = '';
  }
  function updateMartChip() {
    let c = $('martChip');
    const show = home && M.inside(home.me);
    if (!show) { if (c) c.remove(); return; }
    if (!c) { c = document.createElement('button'); c.type = 'button'; c.id = 'martChip'; c.addEventListener('click', openCart); stage.append(c); }
    c.innerHTML = `${ICON('cart', 18)}<span>${M.count()} item${M.count() === 1 ? '' : 's'} · ${M.total()}</span>`;
  }
  function openShelf(cat) {
    const C2 = M.CATS[cat], deals = M.deals();
    const body = UWB.panel.open(C2.name);
    const draw = () => {
      body.innerHTML = '';
      const cart = M.cart().items, inv = UWB.econ.totals().items;
      const ul = document.createElement('ul'); ul.className = 'plist shelf';
      C2.items.forEach(id => {
        const it = UWB.econ.ITEMS[id], li = document.createElement('li');
        const nm = document.createElement('span'); nm.textContent = it.name;
        const sm = document.createElement('small'); sm.textContent = ` · ${it.use} · ${inv[id] || 0} at home`; nm.append(sm);
        if (deals.has(id)) { const d = document.createElement('em'); d.className = 'deal'; d.textContent = '25% off'; nm.prepend(d); }
        const pr = document.createElement('b'); pr.textContent = `${M.priceOf(id)}`;
        const q = cart[id] || 0;
        const minus = document.createElement('button'); minus.type = 'button'; minus.className = 'tiny ghost'; minus.textContent = '−'; minus.disabled = !q;
        minus.addEventListener('click', () => M.setQty(id, q - 1));
        const qty = document.createElement('span'); qty.className = 'qty'; qty.textContent = q;
        const plus = document.createElement('button'); plus.type = 'button'; plus.className = 'tiny'; plus.textContent = '+';
        plus.addEventListener('click', () => { if (!home.me.cart) { home.me.cart = true; drawCarry(); } M.setQty(id, q + 1); });
        li.append(nm, pr, minus, qty, plus); ul.append(li);
      });
      body.append(ul);
      if (cat === 'snacks') {
        const sneak = document.createElement('button'); sneak.type = 'button'; sneak.className = 'ghost';
        sneak.textContent = 'Sneak a treat into the cart';
        sneak.addEventListener('click', () => {
          const pick = ['candy', 'chips', 'icecream'][Math.floor(Math.random() * 3)];
          M.setQty(pick, (M.cart().items[pick] || 0) + 1);
          if (!home.me.cart) { home.me.cart = true; drawCarry(); }
          UWB.panel.close();
          bubble(home.me, 'Shh...');
          setTimeout(() => { if (home) say(`${C.names[home.other]}: I saw that! ...okay, but we share it.`); }, 900);
          UWB.econ.earn('sneak', { love: 3, note: 'Snuck a treat into the cart' });
        });
        body.append(sneak);
      }
      const foot = document.createElement('p'); foot.className = 'empty';
      foot.textContent = `Shared cart: ${M.count()} items · ${M.total()} Bloom Coins. ${C.names[home.other]} sees the same cart.`;
      body.append(foot);
    };
    draw();
    const un = M.onCart(() => { if (body.isConnected) { draw(); drawCarry(); updateMartChip(); } else un(); });
  }
  function openCart() {
    const body = UWB.panel.open('Our shared cart');
    const draw = () => {
      body.innerHTML = '';
      const items = Object.entries(M.cart().items);
      if (!items.length) { const p0 = document.createElement('p'); p0.className = 'empty'; p0.textContent = 'The cart is empty. Browse the aisles!'; body.append(p0); }
      const ul = document.createElement('ul'); ul.className = 'plist shelf';
      items.forEach(([id, q]) => {
        const li = document.createElement('li');
        const nm = document.createElement('span'); nm.textContent = UWB.econ.ITEMS[id].name;
        const pr = document.createElement('b'); pr.textContent = `${M.priceOf(id) * q}`;
        const minus = document.createElement('button'); minus.type = 'button'; minus.className = 'tiny ghost'; minus.textContent = '−'; minus.addEventListener('click', () => M.setQty(id, q - 1));
        const qty = document.createElement('span'); qty.className = 'qty'; qty.textContent = q;
        const plus = document.createElement('button'); plus.type = 'button'; plus.className = 'tiny'; plus.textContent = '+'; plus.addEventListener('click', () => M.setQty(id, q + 1));
        li.append(nm, pr, minus, qty, plus); ul.append(li);
      });
      body.append(ul);
      const tot = document.createElement('div'); tot.className = 'btotal'; tot.textContent = `Total ${M.total()} Bloom Coins · wallet ${UWB.econ.totals().coins}`; body.append(tot);
      if (items.length && M.inside(home.me)) {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Go to the checkout';
        b.addEventListener('click', () => { UWB.panel.close(); walkTo(home.me, M.CHECKOUT.x, M.CHECKOUT.y, openCheckout); });
        body.append(b);
      }
    };
    draw();
    const un = M.onCart(() => { if (body.isConnected) draw(); else un(); });
  }
  function openCheckout() {
    const mina = (home.npcs || []).find(a => a.npc.id === 'mina');
    const staffed = mina && !mina.inside && M.inside(mina) && dist(mina, M.CASHIER) < 1.5;
    const body = UWB.panel.open(staffed ? 'Checkout with Mina' : 'Self-checkout');
    const items = Object.entries(M.cart().items);
    if (!items.length) { const p0 = document.createElement('p'); p0.textContent = staffed ? 'Mina: Your cart is empty! Take your time.' : 'Your cart is empty.'; body.append(p0); return; }
    if (staffed) { faceTo(mina, home.me.x, home.me.y); bubble(mina, 'Found everything?'); }
    const rc = document.createElement('div'); rc.className = 'receipt';
    rc.innerHTML = `<strong>Bloom Mart</strong><small>${new Date().toLocaleString()}</small>`;
    items.forEach(([id, q]) => { const r = document.createElement('div'); r.className = 'rline'; const a = document.createElement('span'); a.textContent = `${q} × ${UWB.econ.ITEMS[id].name}${M.deals().has(id) ? ' (deal)' : ''}`; const b = document.createElement('b'); b.textContent = M.priceOf(id) * q; r.append(a, b); rc.append(r); });
    const t = document.createElement('div'); t.className = 'rline rtotal'; t.innerHTML = `<span>Total</span><b>${M.total()}</b>`; rc.append(t);
    body.append(rc);
    const row = document.createElement('div'); row.className = 'row';
    const pay = document.createElement('button'); pay.type = 'button'; pay.textContent = `Pay ${M.total()} Bloom Coins`;
    pay.addEventListener('click', async () => {
      pay.disabled = true;
      const r = await M.pay();
      if (!r.ok) { say(r.reason); pay.disabled = false; return; }
      UWB.panel.close();
      if (staffed) bubble(mina, 'Thank you! Come again');
      home.me.cart = false; home.me.bags = true; drawCarry(); updateMartChip();
      say(`Paid! Everything is already in your fridge and pantry. Carry the bags home whenever you like.`);
      UWB.econ.earn('shop', { xp: 10, note: 'Went grocery shopping' });
    });
    const back = document.createElement('button'); back.type = 'button'; back.className = 'ghost'; back.textContent = 'Keep shopping'; back.addEventListener('click', () => UWB.panel.close());
    row.append(pay, back); body.append(row);
  }
  // cooking helpers
  let kitchenAt = null; // a bought home's kitchenette while cooking there
  const kitchenSpot = () => kitchenAt || { x: SPOT.oven.x + 1, y: SPOT.oven.y };
  function kitchenHelper() {
    const q = home.partner, kitchen = kitchenSpot();
    if (home.partnerLive) return dist(q, kitchen) < 4.5 ? C.names[home.other] : null;
    return q.g.style.display !== 'none' && (dist(q, kitchen) < 4.5 || (q.path && home.npcAwakeUntil > now())) ? C.names[home.other] : null;
  }
  function openCooking(at) {
    const q = home.partner;
    kitchenAt = at && typeof at.x === 'number' ? at : null;
    const k = kitchenSpot();
    if (!home.partnerLive && q.g.style.display === 'none') { wakePartnerForPlay(); home.npcAwakeUntil = now() + 5 * 60000; walkTo(q, k.x - 0.1, k.y + 0.3, () => faceTo(q, home.me.x, home.me.y), true); }
    setTimeout(() => {
      if (!home) return;
      UWB.cooking.open(cookApi);
      // stir at the stove while the cooking menu is open; PS helps if she's in the kitchen
      if (UWB.anim) {
        const open = () => document.body.classList.contains('panel-open');
        faceTo(home.me, k.x, k.y - 1); UWB.anim.pose(home.me, 'cook', 600000, { while: open });
        if (!home.partnerLive && dist(q, k) < 3) UWB.anim.pose(q, 'cook', 600000, { while: open, t0: performance.now() / 1000 - 0.4 });
      }
    }, home.partnerLive ? 0 : 900);
  }
  const cookApi = {
    helper: () => kitchenHelper(),
    say: t => say(t),
    gather: () => { const g = headPos(home.me, 20); sparkles(g.x, g.y); },
    flourFight: () => {
      const q = home.partner, a = headPos(home.me), b = headPos(q);
      const puff = (p) => { const g = el(layer('fx'), `<g class="puff">${[0, 60, 120, 180, 240, 300].map(t => `<circle cx="${(Math.cos(t * Math.PI / 180) * 12).toFixed(1)}" cy="${(Math.sin(t * Math.PI / 180) * 8).toFixed(1)}" r="8" fill="#fff"/>`).join('')}</g>`); g.setAttribute('transform', `translate(${p.x.toFixed(1)},${p.y.toFixed(1)})`); setTimeout(() => g.remove(), 700); };
      puff(b); bubble(q, 'Hey!!');
      setTimeout(() => { if (home) { puff(a); bubble(home.me, 'Pfft!'); hearts(a.x, a.y, 3); } }, 900);
      setTimeout(() => { if (home) bubble(q, 'Hahaha'); }, 1700);
      UWB.econ.earn('flour', { love: 5, note: 'Had a flour fight' });
    },
    smoke: () => { const k = kitchenSpot(), c = P(k.x - 1.6, k.y, 50); for (let i = 0; i < 4; i++) setTimeout(() => { if (!home) return; const g = el(layer('fx'), `<g class="puff"><circle r="9" fill="#9a8fa8" opacity=".6"/></g>`); g.setAttribute('transform', `translate(${(c[0] + (Math.random() - 0.5) * 20).toFixed(1)},${(c[1] - i * 8).toFixed(1)})`); setTimeout(() => g.remove(), 700); }, i * 200); },
    share: name => shareTreat(name),
    setCookies: n => { st.cookies = n; refreshPiece('plate'); const p = P(SPOT.plate.x - 1, SPOT.plate.y, 40); sparkles(p[0], p[1]); },
    cooked: (made, perfect) => { const h = headPos(home.me); hearts(h.x, h.y, perfect ? 4 : 1); if (made === 'burnt') bubble(home.partner, 'Oops! Hehe'); }
  };
  function shareTreat(name) {
    const me = home.me, q = home.partner;
    wakePartnerForPlay();
    bubble(me, `${name} for you`);
    setTimeout(() => { if (home) { bubble(q, 'Thank you!'); hearts(headPos(q).x, headPos(q).y, 2); } }, 900);
  }

  // ---------- Cozy Corner and Bloom Boutique ----------
  function enterShop(id) {
    const sh = UWB.shops.SHOPS[id];
    fade(() => {
      teleport(home.me, sh.DOOR_IN); faceTo(home.me, sh.R.x0 + 4, sh.R.y0 + 4.5);
      setNav(null); applyCamera(0, true);
      const clerk = (home.npcs || []).find(a => a.npc.id === sh.clerk);
      const here = clerk && !clerk.inside && UWB.shops.insideId(clerk) === id;
      // shopkeepers recognise regulars (counted per visit, on this device)
      const vk = 'uwb.visits.' + id, visits = Number(ls.get(vk) || 0) + 1; ls.set(vk, String(visits));
      if (here && visits >= 3 && !id.startsWith('home_')) { faceTo(clerk, home.me.x, home.me.y); bubble(clerk, pick(['Welcome back!', 'Our favourite regulars!', 'Back again? Yay!']), 2400); if (UWB.anim) UWB.anim.pose(clerk, 'wave', 1400); }
      say(sh.welcome ? sh.welcome + (here ? ` ${clerk.npc.name} is at the counter.` : '') : id === 'cozy' ? `Welcome to Cozy Corner!${here ? ' Ivy is at the counter.' : ''} Look around the display rooms; anything you buy is delivered to your Build Mode storage.` : `Welcome to Bloom Boutique!${here ? ' Coco is at the counter.' : ''} Try things on, then see the whole look in the fitting room.`);
    });
  }
  function exitShop(id, quiet) {
    const sh = UWB.shops.SHOPS[id];
    if (home.tryOn) { home.tryOn = null; refreshPortraits(); if (!quiet) say('You put the try-on clothes back on the rack.'); }
    if (id === 'cinema') UWB.townlife.endFilm();
    [home.me, home.partner].forEach(a => { if (a.sitting && UWB.shops.insideId(a) === id) standUp(a, true); });
    UWB.shops.leave();
    const go = () => { teleport(home.me, sh.DOOR_OUT); faceTo(home.me, sh.DOOR_OUT.x + 4, sh.DOOR_OUT.y); applyCamera(0, true); };
    if (quiet) go(); else fade(go);
  }
  const shopApi = {
    say: t => say(t), hearts: n => home.heartsAtMe(n), exitShop,
    lookOf: r => lookFor(r), outfitDoc: r => home.outfitDoc[r] || {},
    tryOn: look => { home.tryOn = look; refreshPortraits(); const h = headPos(home.me, 60); sparkles(h.x, h.y); },
    wear, saveOutfit, setPj: on => setPj(on),
    chatClerk: id => { const a = (home.npcs || []).find(n => n.npc.id === id); if (a && !a.inside) chat(a); else say('The counter is empty right now. Shopkeepers are in during the day; you can still shop.'); },
    vase: () => home.misc.vase || {}, changed: () => refreshFlags(),
    pupDocs: () => home.pupDocs || {}, pupDressed: i => { const d = home.dogs[i]; if (d) { d.viewKey = null; const h = headPos(d); sparkles(h.x, h.y); } },
    pupsHere: () => pupsNear(5), groom: () => groomPups(),
    // for the Phase 6 places
    bedtime: key => openBedtime(key), sleepHome: key => sleepInHome(key), cook: at => openCooking(at), openFridge: () => openFridge(),
    partnerAsleepIn: key => home.partnerSleeping() && partnerBed() === key, fsleep: () => st.fsleep || {},
    sitHere: (k, tog, then) => sitHere(k, tog, then), isSitting: k => !!(home.me.sitting && home.me.sitting.kind === k),
    seatTaken: k => [home.me, home.partner].some(a => a.sitting && a.sitting.kind === k),
    later: (ms, f) => setTimeout(() => home && f(), ms), heartsAtMe: n => home.heartsAtMe(n),
    fxAt: (svg, x, y, z) => { const p = P(x, y, z); return el(layer('fx'), `<g transform="translate(${p[0].toFixed(1)},${p[1].toFixed(1)})">${svg}</g>`, 'dish'); },
    fxRaw: svg => el(layer('fx'), svg, 'cinefx'),
    bubble: (who, t) => bubble(who === 'partner' ? home.partner : home.me, t),
    bubbleNpc: (id, t) => { const a = (home.npcs || []).find(n => n.npc.id === id); if (a && !a.inside && a.g.style.display !== 'none') bubble(a, t); },
    npcHearts: id => { const a = (home.npcs || []).find(n => n.npc.id === id); if (a) { const h = headPos(a); hearts(h.x, h.y, 4); } },
    movies: () => MOVIES, refreshPiece: id => refreshPiece(id),
    npcInfo: id => npcInfo(id), findNpc: id => findNpc(id),
    // Phase 7
    bizChanged: () => { buildPieces(); if (UWB.garden.list) renderFlowers(UWB.garden.list()); updateSleepers(true); }, homesChanged: () => { buildPieces(); if (UWB.garden.list) renderFlowers(UWB.garden.list()); updateSleepers(true); },
    sparkleMe: () => { const h = headPos(home.me, 60); sparkles(h.x, h.y); }, enterShop: id => enterShop(id),
    photos: () => home.photos || [], photoSVG: (ph, w) => photoSVG(ph, w), layer: () => el(layer('fx'), '', 'surprises'),
    me: () => home.me, partner: () => home.partner, partnerLive: () => !!home.partnerLive, role: () => home.me.role,
    wakePartner: () => { if (!home.partnerLive) { wakePartnerForPlay(); const q = home.partner; q.napping = false; home.npcAwakeUntil = Math.max(home.npcAwakeUntil || 0, now() + 40000); if (dist(q, home.me) > 4 || q.g.style.display === 'none') { q.g.style.display = ''; teleport(q, { x: home.me.x + 0.7, y: home.me.y + 0.3 }); } } },
    travel: id => travel(id), takePhoto: place => takePhoto(place),
    sparkle: (x, y, z) => { const p = P(x, y, z || 0); sparkles(p[0], p[1]); },
    fxBg: svg => el(layer('bg'), svg, 'tripfx'),
    tripChanged: () => updateTrip(true),
    riding: () => !!home.me.bike, setRiding: on => setRiding(on),
    treeLit: () => !!(home.misc.tree && home.misc.tree.day === UWB.trips.day()),
    nightAmount: () => nightAmount(),
    firework: (x, y, z) => { const p = P(x, y, z); const c = ['#ffd27f', '#ff8fa3', '#8ec5f5', '#a8e6cf', '#c7b3f0'][Math.floor(Math.random() * 5)]; const g = el(layer('fx'), `<g transform="translate(${p[0].toFixed(1)},${p[1].toFixed(1)})"><g class="firework">${Array.from({ length: 12 }, (_, i) => `<path d="M0,0 L${(Math.cos(i * 0.5236) * 26).toFixed(1)},${(Math.sin(i * 0.5236) * 26).toFixed(1)}" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/>`).join('')}</g></g>`, 'fw'); setTimeout(() => g.remove(), 1500); }
  };
  // ---------- travel by train ----------
  function travel(id) {
    const TR = UWB.trips, d = id ? TR.DEST[id] : null, to = d ? d.arrive : TR.STATION.arrive;
    [home.me, home.partner].forEach(a => { if (a.sitting) standUp(a, true); });
    if (home.me.bike) setRiding(false, true);
    const ride = document.createElement('div'); ride.className = 'trainride';
    ride.innerHTML = `<svg viewBox="0 0 320 120" aria-hidden="true"><rect width="320" height="120" fill="#bfe6f5"/><path d="M0,80 Q60,60 120,76 T240,70 T320,74 V120 H0Z" fill="#a8d5a2"/><path d="M0,98 H320" stroke="#8d97ad" stroke-width="3"/><g class="trainmove"><rect x="0" y="62" width="70" height="30" rx="8" fill="#f7a8c4" stroke="#6b5878" stroke-width="2"/><rect x="74" y="62" width="70" height="30" rx="8" fill="#fff3dc" stroke="#6b5878" stroke-width="2"/><rect x="148" y="62" width="70" height="30" rx="8" fill="#c7b3f0" stroke="#6b5878" stroke-width="2"/>${[12, 36, 86, 110, 160, 184].map(x => `<rect x="${x}" y="68" width="16" height="12" rx="3" fill="#dff3fb"/>`).join('')}</g><text x="160" y="28" text-anchor="middle" font-size="15" font-weight="800" fill="#6b5878">${d ? d.name : 'Bloom Valley'}</text></svg>`;
    stage.append(ride);
    setTimeout(() => {
      if (!home) return;
      teleport(home.me, to); home.me.view = { v: 'S', flip: 1 };
      if (!home.partnerLive) { const q = home.partner; wakePartnerForPlay(); q.g.style.display = ''; q.napping = false; q.state = 'idle'; { const side = [[-0.8, 0.8], [0.8, -0.8], [-1.9, -0.2]].map(([dx, dy]) => ({ x: to.x + dx, y: to.y + dy })).find(c => freeAt(c.x, c.y)) || { x: to.x - 1.9, y: to.y - 0.2 }; teleport(q, side); q.view = { v: 'S', flip: 1 }; } home.npcAwakeUntil = now() + 60000; updateSleepers(); }
      setNav(null); applyCamera(0, true);
      say(d ? `Welcome to ${d.name}! ${d.note}` : 'Home to Bloom Valley. The Petal Express pulls into the station.');
    }, 1300);
    setTimeout(() => { ride.classList.add('out'); setTimeout(() => ride.remove(), 600); }, 2400);
  }
  // ---------- Bloom Bikes ----------
  function setRiding(on, quiet) {
    const me = home.me, q = home.partner;
    if (on) {
      if (!UWB.tripsui.ownsBikes()) return say('Buy the Bloom Bikes at the rack in Buttercup Park first.');
      if (T.inProperty(me.x, me.y) || areaOf(me)) return say('Bikes are for outside. Head out through the gate first.');
      if (me.sitting) standUp(me, true);
      me.bike = 'pink'; if (!home.partnerLive && q.g.style.display !== 'none' && dist(q, me) < 6) q.bike = 'blue';
      UWB.econ.earn('bike', { love: 8, xp: 4, note: 'Went for a bike ride' });
      if (!quiet) say('Helmets on! You glide along twice as fast.');
    } else {
      me.bike = null; q.bike = null;
      if (!quiet) say('You park the bikes.');
    }
    me.viewKey = null; q.viewKey = null;
    st.bikesOut = !!me.bike; refreshPiece('pBikes');
  }
  function updateTrip(force) {
    const ts = UWB.tripsui.tripState(), was = st.trip || {};
    st.trip = ts;
    const changed = force || JSON.stringify(was) !== JSON.stringify(ts);
    if (!changed) return;
    UWB.trips.BEACH.shells.forEach((_, i) => refreshPiece('bShell' + i));
    UWB.trips.FARM.rows.forEach((_, i) => refreshPiece('fRow' + i));
    refreshPiece('bCastle');
    [0, 1, 2].forEach(i => refreshPiece('mBerry' + i));
  }
  function npcInfo(id) {
    const a = (home.npcs || []).find(n => n.npc.id === id); if (!a) return null;
    const area = areaOf(a), visible = !a.inside && a.g.style.display !== 'none';
    const where = a.inside ? 'At home right now' : area ? `At ${area === 'mart' ? 'Bloom Mart' : UWB.shops.SHOPS[area].name}` : PK.inPark(a) ? 'In Buttercup Park' : a.x < 14.5 && a.y > 52 ? 'In Bloom Valley Square' : a.y > 82 || a.y < 0.8 ? 'On the way out of town' : 'Out and about in town';
    return { where, visible, area };
  }
  function findNpc(id) {
    const a = (home.npcs || []).find(n => n.npc.id === id); if (!a || a.inside) return;
    const area = areaOf(a);
    if (area && area !== areaOf(home.me)) return goTo(doorsOf(area).out, `${a.npc.name} (${area === 'mart' ? 'Bloom Mart' : UWB.shops.SHOPS[area].name})`, true);
    goTo({ x: a.x, y: a.y + 0.7 }, a.npc.name, true);
  }

  // =====================================================================
  // Buttercup Park, walks with the pups, ducks, photos, wildflowers
  // =====================================================================
  const PK = UWB.park;
  const later = (ms, f) => setTimeout(() => home && f(), ms);
  function walkDoc() { const w = home.misc.walk; return w && w.on && (w.by === 'you' || w.by === 'her') && now() - (Number(w.at) || 0) < 3 * HOUR ? w : null; }
  // who is holding the leashes right now (on this screen)
  function walker() {
    const w = walkDoc(); if (!w) return null;
    if (w.by === home.me.role) return home.me;
    return home.partnerLive && home.partner.g.style.display !== 'none' ? home.partner : null;
  }
  const pupsNear = r => home.dogs.every(d => dist(d, home.me) < r && areaOf(d) === areaOf(home.me));
  function setWalk(on) {
    const doc = { by: home.me.role, on, at: now() };
    home.misc.walk = Object.assign({ id: 'walk' }, doc);
    S.set('misc/walk', doc);
  }
  function startWalk() {
    const w = walker();
    if (w && w !== home.me) return say(`${C.names[home.other]} is already out walking the pups.`);
    if (w === home.me) return say('The pups are already on their leashes.');
    if (!T.inProperty(home.me.x, home.me.y) && !pupsNear(6)) return say('The leashes hang by the gate at home. Go home to start a walk.');
    setWalk(true);
    home.walkOut = false;
    home.dogs.forEach(d => { if (d.state === 'sleep') { d.z = 0; d.node.forceAfter = null; } d.state = 'follow'; d.t = 0; d.target = home.me; d.path = null; d.g.classList.add('hop'); setTimeout(() => d.g.classList.remove('hop'), 500); });
    bubble(home.dogs[0], 'Woof!'); setTimeout(() => home && bubble(home.dogs[1], 'Arf arf!'), 500);
    UWB.econ.earn('walk', { love: 6, xp: 8, note: 'Took the pups for a walk' });
    say(`Leashes on! ${dogNames} come with you everywhere now. Buttercup Park is down Main Street.`);
  }
  function endWalk(msg) {
    setWalk(false);
    if (ball && ball.state !== 'carried' && !T.inProperty(ball.x, ball.y)) Object.assign(ball, { x: SPOT.ball.x, y: SPOT.ball.y, z: 0, vx: 0, vy: 0, vz: 0, state: 'rest', carrier: null });
    if (ball) ball.g.classList.remove('frisbee');
    home.dogs.forEach(d => { if (d.state !== 'fetch') { d.state = 'idle'; d.t = 0; } });
    if (msg) say(msg);
  }
  function updateWalk() {
    const w = walkDoc(), me = home.me;
    if (w && w.by === me.role) {
      if (!T.inProperty(me.x, me.y)) home.walkOut = true;
      else if (home.walkOut && me.x < T.GATE.x - 0.6) endWalk(`Home again, leashes off!${UWB.econ.have({ chew: 1 }) ? ' A dental chew would be a nice reward (pantry).' : ''}`);
    }
    // the leash, from the walker's hand to each pup
    if (!home.leashEl) home.leashEl = el(layer('fx'), '<path fill="none" stroke="#ff8fa3" stroke-width="2.2" stroke-linecap="round"/>', 'leash');
    const a = walker();
    let dd = '';
    if (a && !a.sitting && a.g.style.display !== 'none') home.dogs.forEach(d => {
      if (dist(d, a) > 3.2 || d.state === 'fetch' || d.state === 'groom') return;
      const h = P(a.x + 0.1 * (a.view.flip || 1), a.y, 34), n = P(d.x + 0.22 * (d.view.flip || 1), d.y, 16);
      dd += `M${h[0].toFixed(1)},${h[1].toFixed(1)} Q${((h[0] + n[0]) / 2).toFixed(1)},${(Math.max(h[1], n[1]) + 12).toFixed(1)} ${n[0].toFixed(1)},${n[1].toFixed(1)} `;
    });
    home.leashEl.firstChild.setAttribute('d', dd);
  }

  // ---------- the pond's ducks ----------
  const DUCK = small => `<g class="dbob"><ellipse rx="10" ry="5.4" fill="#fffdf8" stroke="#6b5878" stroke-width="1.2"/><path d="M-9,-2 Q-14,-6 -12,0" fill="#fffdf8" stroke="#6b5878" stroke-width="1.1"/><circle cx="6" cy="-7" r="4.8" fill="${small ? '#ffe27a' : '#fffdf8'}" stroke="#6b5878" stroke-width="1.2"/><path d="M10,-7 L15,-6 L10,-4Z" fill="#f2a33a"/><circle cx="7.4" cy="-8" r="1" fill="#3a2e3a"/><path d="M-4,-1 Q0,-4 4,-1" stroke="#e3d6dc" fill="none" stroke-width="1.2"/></g>`;
  function makeDucks() {
    const g = el(layer('bg'), '', 'ducks');
    home.ducks = [0, 1, 2].map(i => ({ i, g: el(g, DUCK(i === 2), 'duck'), a: i * 2.1, r: 0.5 + i * 0.16, x: T.POND.cx, y: T.POND.cy, feed: 0, flip: 1, t: Math.random() * 6 }));
  }
  function updateDucks(dt) {
    const Pd = T.POND;
    (home.ducks || []).forEach(dk => {
      dk.t += dt;
      let tx, ty;
      if (dk.feed > 0) { dk.feed -= dt; tx = 11.25 + dk.i * 0.42; ty = 32.45 + (dk.i % 2) * 0.22; }
      else { dk.a += dt * (0.18 + dk.i * 0.04) * (dk.i % 2 ? 1 : -1); tx = Pd.cx + Math.cos(dk.a) * Pd.rx * dk.r; ty = Pd.cy + Math.sin(dk.a) * Pd.ry * dk.r; }
      const vx = tx - dk.x, vy = ty - dk.y, m = Math.hypot(vx, vy), sp = (dk.feed > 0 ? 0.9 : 0.35) * dt;
      if (m > 0.02) { dk.x += vx / m * Math.min(sp, m); dk.y += vy / m * Math.min(sp, m); const sx = vx - vy; if (Math.abs(sx) > 0.01) dk.flip = sx > 0 ? 1 : -1; }
      const p = P(dk.x, dk.y, 2 + Math.sin(dk.t * 2.4) * 1.2);
      dk.g.setAttribute('transform', `translate(${p[0].toFixed(1)},${p[1].toFixed(1)}) scale(${dk.flip},1)`);
    });
  }
  function feedDucks() {
    const me = home.me;
    faceTo(me, T.POND.cx, T.POND.cy);
    (home.ducks || []).forEach(dk => { dk.feed = 9; });
    const c = P(11.5, 32.4, 6);
    if (UWB.econ.have({ bread: 1 })) {
      UWB.econ.use({ bread: 1 }, 'Fed the ducks in Buttercup Park', 'use');
      sparkles(c[0], c[1]);
      later(1600, () => { hearts(c[0], c[1] - 10, 3); bubble(me, 'Quack quack!'); });
      UWB.econ.earn('ducks', { love: 6, xp: 6, note: 'Fed the ducks' });
      say('You toss some bread. The ducks paddle over, very proud and very hungry.');
    } else say('The ducks paddle over, hopeful. Bring some bread from Bloom Mart next time!');
  }

  // ---------- wildflowers (one handful per patch per day, shared by both of you) ----------
  function updatePicked() {
    if (!UWB.econ.loaded()) return;
    const picked = PK.PATCHES.map((_, i) => i).filter(i => UWB.econ.hasRecord(PK.pickId(i)));
    if (JSON.stringify(picked) !== JSON.stringify(st.picked || [])) { const old = st.picked || []; st.picked = picked; PK.PATCHES.forEach((_, i) => { if (old.includes(i) !== picked.includes(i)) refreshPiece('pPatch' + i); }); }
    const groomed = UWB.econ.hasRecord(`groom-${PK.day()}`);
    home.dogs.forEach(d => d.g.classList.toggle('groomed', groomed));
  }
  async function pickFlowers(i) {
    const id = PK.pickId(i);
    if (UWB.econ.hasRecord(id)) return say('Already picked today. New wildflowers grow overnight.');
    const ok = await UWB.econ.checkout(id, 0, { wildflower: 3 }, 'Picked wildflowers in Buttercup Park', 'pick');
    if (!ok || !home) return;
    const p = P(PK.PATCHES[i].x, PK.PATCHES[i].y, 10); sparkles(p[0], p[1]);
    say("A little handful of wildflowers (3)! Use them in a bouquet at Hana's Blooms, or give them from the pantry.");
    updatePicked();
  }

  // ---------- picnic date ----------
  const PICNIC_SNACKS = ['croissant', 'icecream', 'strawberries', 'apple', 'chips', 'candy', 'popcorn'];
  function openPicnic() {
    const t = UWB.econ.totals(), E2 = UWB.econ;
    const body = UWB.panel.open('Picnic date');
    const cool = E2.cooling('picnic');
    body.append(mkP(cool ? `You had a picnic date not long ago (next one counts in about ${Math.ceil(cool / 60000)} min). You can still sit and enjoy the sun.` : `Bring something from the pantry and share it on the blanket. A picnic is a date: +${E2.LOVE.date} love.`));
    const food = Object.keys(E2.ITEMS).filter(k => (E2.ITEMS[k].meal || E2.ITEMS[k].share || PICNIC_SNACKS.includes(k)) && (t.items[k] || 0) > 0);
    const ul = document.createElement('ul'); ul.className = 'plist';
    if (!food.length) { const li = document.createElement('li'); li.className = 'empty'; li.textContent = 'Nothing to bring yet. Cook at home or grab snacks at Bloom Mart.'; ul.append(li); }
    food.forEach(k => { const li = document.createElement('li'); const n = document.createElement('span'); n.textContent = E2.ITEMS[k].name; const b = document.createElement('b'); b.textContent = t.items[k]; li.append(n, b, mkBtn('Bring it', 'tiny', () => startPicnic(k))); ul.append(li); });
    body.append(ul);
    body.append(mkBtn('Just sit on the blanket', 'ghost', () => { UWB.panel.close(); sitHere('park:picnic', true); }));
  }
  const mkP = t => { const p = document.createElement('p'); p.className = 'empty'; p.textContent = t; return p; };
  async function startPicnic(k) {
    const E2 = UWB.econ, name = E2.ITEMS[k].name;
    UWB.panel.close();
    if (!(await E2.use({ [k]: 1 }, `Picnic: ${name.toLowerCase()}`, 'picnicfood'))) return say(`No ${name.toLowerCase()} left.`);
    sitHere('park:picnic', true);
    const r = await E2.earn('picnic', { love: E2.LOVE.date, xp: 20, coins: 10, note: 'Picnic date in Buttercup Park' });
    later(2600, () => { const h = headPos(home.me); hearts(h.x, h.y, 5); bubble(home.me, `${name}? Perfect.`); });
    say(r ? `A picnic date with ${name.toLowerCase()} in the sun.` : `A cozy little picnic with ${name.toLowerCase()}.`);
  }

  // ---------- photos at the heart arch ----------
  function photoSVG(ph, w = 220) {
    const who = (ph.who || []).filter(r => ph.looks && ph.looks[r]);
    const pups = Array.isArray(ph.pups) ? ph.pups : [];
    const xs = who.length === 2 ? [-28, 28] : [0];
    let s = `<svg viewBox="-100 -150 200 160" width="${w}" height="${Math.round(w * 0.8)}" aria-hidden="true"><rect x="-100" y="-150" width="200" height="160" fill="#fde8ef"/><circle cx="64" cy="-122" r="16" fill="#fff1c9"/><rect x="-100" y="-30" width="200" height="40" fill="#cfeac2"/>`;
    s += `<path d="M0,-6 C-78,-56 -66,-128 -24,-122 C-8,-120 0,-106 0,-98 C0,-106 8,-120 24,-122 C66,-128 78,-56 0,-6Z" fill="none" stroke="#f7a8c4" stroke-width="10"/>`;
    who.forEach((r, i) => { s += `<g transform="translate(${xs[i]},0) scale(.95)">${I.chibi(ph.looks[r], 'S')}</g>`; });
    pups.forEach((p, k) => { const dg = C.dogs[p.i]; if (dg) s += `<g transform="translate(${k ? 62 : -62},4) scale(${k ? -0.5 : 0.5},.5)">${A.dog(Object.assign({}, dg, { gear: p.gear || null }))}</g>`; });
    return s + '</svg>';
  }
  async function takePhoto(placeName) {
    const me = home.me, q = home.partner;
    const together = q.g.style.display !== 'none' && dist(q, me) < 3.5;
    const roles = [me.role].concat(together ? [home.other] : []).sort(r => (r === 'you' ? -1 : 1));
    const pups = home.dogs.filter(d => dist(d, me) < 4.5).map(d => ({ i: d.i, gear: UWB.petshop.gearOf((home.pupDocs || {})[d.i]) }));
    const ph = { by: me.role, at: now(), day: PK.day(), place: typeof placeName === 'string' ? placeName : PK.inPark(me) ? 'Buttercup Park' : 'Bloom Valley', who: roles, looks: Object.fromEntries(roles.map(r => [r, lookFor(r)])), pups };
    faceTo(me, me.x, me.y + 2);
    const f = document.createElement('div'); f.className = 'flash'; stage.append(f); setTimeout(() => f.remove(), 500);
    const pol = document.createElement('div'); pol.className = 'polaroid wide'; pol.innerHTML = photoSVG(ph);
    const cap = document.createElement('span'); cap.textContent = `${roles.map(r => C.names[r]).join(' & ')} · ${ph.place}`; pol.append(cap);
    stage.append(pol); setTimeout(() => pol.remove(), 3200);
    const ok = await S.set('photos/' + `${now()}-${Math.random().toString(36).slice(2, 7)}`, ph);
    if (!ok) return noWrite();
    UWB.econ.earn('photo', { love: together ? 10 : 3, xp: 5, note: together ? 'Couple photo at the heart arch' : 'Photo at the heart arch' });
    say(together ? 'Say cheese! Saved to Our photos (menu).' : `Saved to Our photos. Come back with ${C.names[home.other]} for a couple photo!`);
  }
  function openPhotos() {
    const body = UWB.panel.open('Our photos');
    const list = (home.photos || []).slice(0, 60);
    if (!list.length) { body.append(mkP('No photos yet. Take one at the heart arch in Buttercup Park.')); return; }
    body.append(mkP(`${home.photos.length} photo${home.photos.length > 1 ? 's' : ''}. They'll go into the scrapbook too.`));
    const grid = document.createElement('div'); grid.className = 'photogrid';
    list.forEach(ph => { const c = document.createElement('div'); c.className = 'pcard'; c.innerHTML = photoSVG(ph, 150); const t = document.createElement('span'); t.textContent = `${ph.place} · ${new Date(ph.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`; c.append(t); grid.append(c); });
    body.append(grid);
  }

  // ---------- fetch, toys, chews, grooming ----------
  function parkFetch() {
    if (ball.state === 'carried' || ball.state === 'air') return;
    const fr = UWB.econ.have({ toy_frisbee: 1 });
    ball.x = home.me.x; ball.y = home.me.y; ball.z = 0; ball.state = 'rest';
    ball.g.classList.toggle('frisbee', fr);
    home.fetchI = ((home.fetchI || 0) + 1) % home.dogs.length;
    home.dogs.forEach(d => { if (d.state === 'sleep') { d.z = 0; d.node.forceAfter = null; } });
    throwBall(home.fetchI, fr ? 1.45 : 1);
    UWB.econ.earn('fetch', { love: fr ? 8 : 5, xp: 4, note: fr ? 'Frisbee in Buttercup Park' : 'Fetch in Buttercup Park' });
  }
  const TOY_ART = { toy_duck: '<ellipse rx="8" ry="5" fill="#ffe27a" stroke="#6b5878" stroke-width="1.2"/><circle cx="5" cy="-5" r="4" fill="#ffe27a" stroke="#6b5878" stroke-width="1.2"/><path d="M9,-5 L12,-4 L9,-2Z" fill="#f2a33a"/>', toy_bone: '<path d="M-7,-2 H7 M-7,2 H7" stroke="#6b5878" stroke-width="5"/><g fill="#ffd6e3" stroke="#6b5878" stroke-width="1.2"><circle cx="-8" cy="-3" r="3"/><circle cx="-8" cy="3" r="3"/><circle cx="8" cy="-3" r="3"/><circle cx="8" cy="3" r="3"/></g><rect x="-7" y="-2.4" width="14" height="4.8" fill="#ffd6e3"/>', toy_frisbee: '<ellipse rx="10" ry="4" fill="#ff8fa3" stroke="#6b5878" stroke-width="1.2"/>' };
  function playToy(k) {
    if (!pupsNear(5)) return say(`Go to ${dogNames} first.`);
    home.dogs.forEach((d, i) => {
      faceTo(d, home.me.x, home.me.y); d.state = 'happy'; d.t = -1.6; d.g.classList.add('happy', 'hop'); setTimeout(() => d.g.classList.remove('hop'), 600);
      const p = P(d.x + (d.view.flip || 1) * 0.4, d.y, 6), g = el(layer('fx'), `<g transform="translate(${p[0].toFixed(1)},${p[1].toFixed(1)})"><g class="toyjump">${TOY_ART[k] || TOY_ART.toy_bone}</g></g>`);
      setTimeout(() => g.remove(), 2600);
      later(300 + i * 400, () => bubble(d, k === 'toy_duck' ? 'Squeak!' : i ? 'Mine!' : 'Woof!'));
    });
    UWB.econ.earn('pettoy', { love: 8, xp: 5, note: `Played with the ${UWB.econ.ITEMS[k].name.toLowerCase()}` });
  }
  async function giveChew() {
    if (!pupsNear(5)) return say(`Go to ${dogNames} first.`);
    if (!(await UWB.econ.use({ chew: 1 }, 'Dental chews for the pups', 'use'))) return say('No dental chews left. Pawprint Pets sells them.');
    home.dogs.forEach((d, i) => { setDog(d, 'happy'); later(400 + i * 300, () => { bubble(d, 'Nom nom!'); const h = headPos(d); hearts(h.x, h.y, 2); }); });
    UWB.econ.earn('chew', { love: 6, xp: 4, note: 'Gave the pups a chew' });
  }
  function groomPups() {
    const spots = [{ x: 158.2, y: 31.6 }, { x: 158.9, y: 31.7 }];
    home.dogs.forEach((d, i) => { teleport(d, spots[i] || spots[0]); d.z = 20; d.state = 'groom'; d.t = 0; d.g.classList.add('bath'); faceTo(d, 160, 33); });
    const c = P(158.5, 31.6, 40);
    [0, 900, 1800, 2700].forEach(ms => later(ms, () => sparkles(c[0], c[1])));
    say('Splish splash! Bubbles, a warm rinse, a fluffy blow-dry and a brush.');
    later(4500, () => { updatePicked(); say(`${dogNames} are squeaky clean and sparkly for the rest of the day.`); });
  }
  async function giveWildflowers() {
    if (!(await UWB.econ.use({ wildflower: 1 }, 'Gave wildflowers', 'use'))) return;
    const q = home.partner, near = q.g.style.display !== 'none' && dist(q, home.me) < 3;
    const v = home.misc.vase || {};
    S.set('misc/vase', { flowers: ((v.flowers || []).filter(c => C.home.seedColors.includes(c)).concat('#c7b3f0')).slice(-5), total: (Number(v.total) || 0) + 1 });
    UWB.econ.earn('wildgift', { love: 10, xp: 4, note: 'Gave wildflowers' });
    if (near) { bubble(q, 'For me? Aww!'); hearts(headPos(q).x, headPos(q).y, 4); }
    say(near ? `${C.names[home.other]} tucks them into the vase on our round table.` : `You leave them in the vase on our round table for ${C.names[home.other]}.`);
  }
  async function feedGarden() {
    const dk = PK.day();
    if (UWB.econ.hasRecord(`plantfood-${dk}`)) return say('The garden already had its plant food today.');
    const go = async () => {
      const ok = await UWB.econ.checkout(`plantfood-${dk}`, 0, { plantfood: -1 }, 'Fed the Love Garden', 'garden');
      if (!ok || !home) return;
      UWB.econ.earn('gardenfood', { id: `plantfood-love-${dk}`, force: true, love: 10, xp: 10, note: 'Fed the Love Garden' });
      document.querySelectorAll('#actors [data-bloom]').forEach(n => { n.classList.add('burst'); setTimeout(() => n.classList.remove('burst'), 2600); });
      const c = P(SPOT.garden.x, SPOT.garden.y - 1, 20); [0, 500, 1000].forEach(ms => later(ms, () => sparkles(c[0] + (ms / 25 - 20), c[1])));
      say('The Love Garden drinks it up. Every flower stands a little taller.');
    };
    if (dist(home.me, SPOT.garden) < 2) go(); else { wakeIfNeeded(home.me); walkTo(home.me, SPOT.garden.x, SPOT.garden.y, go); }
  }
  // what a pantry item can do (shown as a button in the pantry)
  function itemAction(k) {
    if (k === 'wildflower') return { label: `Give to ${C.names[home.other]}`, run: giveWildflowers };
    if (k === 'plantfood') return { label: 'Feed the garden', run: feedGarden };
    if (k === 'chew') return { label: 'Give the pups a chew', run: giveChew };
    if (UWB.petshop.TOYS.includes(k)) return { label: 'Play with the pups', run: () => playToy(k) };
    return null;
  }
  function openPups() {
    const body = UWB.panel.open(dogNames);
    const wa = walker(), w = wa ? walkDoc() : null, mine = wa === home.me;
    body.append(mkP(w ? (mine ? 'Out on a walk with you. Bring them into Buttercup Park, Hana\'s Blooms or Pawprint Pets; they wait by the door of other shops.' : `Out on a walk with ${C.names[home.other]}.`) : 'Home, in the yard or napping somewhere cozy.'));
    const row = document.createElement('div'); row.className = 'row';
    if (!w) row.append(mkBtn('Take them for a walk', '', () => { UWB.panel.close(); startWalk(); }));
    else if (mine) row.append(mkBtn('End the walk', 'ghost', () => { UWB.panel.close(); endWalk(`Leashes off. ${dogNames} trot back home.`); }));
    row.append(mkBtn('Dress the pups', 'ghost', () => UWB.petshop.openDress(shopApi)));
    body.append(row);
    const t = UWB.econ.totals();
    const toys = UWB.petshop.TOYS.filter(k => t.items[k] > 0);
    const r2 = document.createElement('div'); r2.className = 'row';
    toys.forEach(k => r2.append(mkBtn(`Play: ${UWB.econ.ITEMS[k].name.toLowerCase()}`, 'tiny', () => { UWB.panel.close(); playToy(k); })));
    if (t.items.chew > 0) r2.append(mkBtn(`Give a chew (${t.items.chew})`, 'tiny', () => { UWB.panel.close(); giveChew(); }));
    if (r2.childNodes.length) body.append(r2);
    else body.append(mkP('Toys and chews from Pawprint Pets show up here.'));
    const fed = Number((home.misc.dogs || {}).fedAt) || 0;
    body.append(mkP(`${now() - fed < C.home.feedHours * HOUR ? 'Fed recently.' : 'Hungry! Fill their bowl in the kitchen.'} ${UWB.econ.hasRecord(`groom-${PK.day()}`) ? 'Groomed today, extra fluffy.' : ''}`));
  }
  function parkActs() {
    const me = home.me, out = [];
    const w = walkDoc();
    if (!walker()) out.push({ id: 'walkstart', at: { x: T.INSIDE_GATE.x - 0.2, y: T.INSIDE_GATE.y + 0.6 }, r: 0.9, icon: 'leash', label: `Take ${dogNames} for a walk`, run: startWalk });
    if (me.x > 30 || me.y < 26) return out;
    out.push({ id: 'park:swing', at: PK.SWING.stand, r: 1.2, icon: 'heart', label: 'Swing together', run: () => sitHere('park:swing', true) });
    out.push({ id: 'park:picnic', at: PK.PICNIC.stand, r: 1.2, icon: 'basket', label: 'Picnic date', run: openPicnic });
    out.push({ id: 'park:photo', at: PK.ARCH.spot, r: 1.1, icon: 'camera', label: 'Take a photo at the heart arch', run: takePhoto });
    out.push({ id: 'park:ducks', at: PK.DUCK_SPOT, r: 1.3, icon: 'duck', label: 'Feed the ducks', run: feedDucks });
    PK.PATCHES.forEach((p, i) => { if (!(st.picked || []).includes(i)) out.push({ id: 'park:pick' + i, at: { x: p.x, y: p.y + 0.6 }, r: 0.8, icon: 'flower', label: 'Pick wildflowers', run: () => pickFlowers(i) }); });
    if (w && w.by === me.role && PK.inPark(me) && ball.state === 'rest' && !(dist(me, ball) < 1.0)) out.push({ id: 'park:fetch', at: PK.FETCH_SPOT, r: 2.2, icon: 'ball', label: UWB.econ.have({ toy_frisbee: 1 }) ? 'Throw the frisbee' : 'Play fetch', run: parkFetch });
    return out;
  }
  function stargaze() {
    const me = home.me, q = home.partner;
    wakePartnerForPlay();
    if (!home.partnerLive) walkTo(q, SPOT.bench.x + 0.6, SPOT.bench.y + 0.3, () => faceTo(q, me.x, me.y));
    say('So many stars tonight...');
    const fx = layer('fx');
    const c = P(SPOT.bench.x, SPOT.bench.y, 0);
    for (let i = 0; i < 3; i++) setTimeout(() => {
      if (!home) return;
      const g = el(fx, `<g><path class="shoot" d="M0,0 l-60,22" stroke="#fff6c9" stroke-width="3" stroke-linecap="round"/></g>`);
      g.setAttribute('transform', `translate(${(c[0] + 80 + Math.random() * 160).toFixed(0)},${(c[1] - 260 - Math.random() * 80).toFixed(0)})`);
      setTimeout(() => g.remove(), 1200);
    }, 600 + i * 1400);
    setTimeout(() => { if (home) { bubble(q, 'Make a wish'); hearts(headPos(me).x, headPos(me).y, 3); } }, 2200);
    UWB.econ.earn('stargaze', { xp: 10, note: 'Stargazed together' });
  }
  function bubble(a, text, ms = 1500) {
    const h = headPos(a, a.kind === 'dog' ? 0 : 112);
    const g = el(layer('fx'), `<g class="pop">${A.bubble(text)}</g>`);
    g.setAttribute('transform', `translate(${h.x.toFixed(1)},${(h.y + (a.kind === 'dog' ? -6 : 0)).toFixed(1)})`);
    setTimeout(() => g.remove(), ms);
  }

  // ---------- mail and fridge ----------
  function unread() {
    const seen = Number(ls.get('uwb.read.' + home.me.role)) || 0;
    return home.letters.filter(l => l.from === home.other && l.at > seen).length + (UWB.florist ? UWB.florist.unopened() : 0);
  }
  function fmtDate(t) { try { return new Date(t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } }
  function noteList(list, items, empty) {
    list.innerHTML = '';
    if (!items.length) { const p = document.createElement('p'); p.className = 'empty'; p.textContent = empty; list.append(p); return; }
    items.forEach(l => {
      const card = document.createElement('article');
      card.className = 'letter-card' + (l.from === home.me.role ? ' mine' : '');
      const m = document.createElement('div');
      m.className = 'meta';
      m.textContent = `${l.from === home.me.role ? 'You' : C.names[l.from]} · ${fmtDate(l.at)}`;
      const t = document.createElement('p');
      t.textContent = l.text.slice(0, 600);
      card.append(m, t);
      list.append(card);
    });
  }
  function composer(body, max, placeholder, onSend, btn) {
    const form = document.createElement('form');
    form.className = 'compose';
    const ta = document.createElement('textarea');
    ta.maxLength = max; ta.rows = 3; ta.placeholder = placeholder;
    ta.id = 'compose-' + btn.toLowerCase().replace(/\W+/g, '');
    const go = document.createElement('button');
    go.type = 'submit'; go.textContent = btn;
    form.append(ta, go);
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const text = ta.value.trim().slice(0, max);
      if (!text) return;
      go.disabled = true;
      const ok = await onSend(text);
      go.disabled = false;
      if (ok) ta.value = '';
    });
    body.append(form);
  }
  function openMail() {
    ls.set('uwb.read.' + home.me.role, String(now()));
    refreshFlags();
    const body = UWB.panel.open('Mailbox');
    UWB.florist.mailSection(body, shopApi);
    composer(body, 600, `Write to ${C.names[home.other]}...`, async text => {
      const ok = await S.set('letters/' + `${now()}-${Math.random().toString(36).slice(2, 8)}`, { from: home.me.role, text, at: now() });
      if (!ok) { noWrite(); return false; }
      UWB.econ.earn('note', { xp: 8, coins: 5 });
      say(`Letter sent to ${C.names[home.other]}.`);
      return true;
    }, 'Send');
    const list = document.createElement('div');
    list.className = 'letters';
    body.append(list);
    home.mailList = list;
    noteList(list, home.letters.slice(0, 60), 'No letters yet. Write the first one.');
  }
  function openFridge() {
    const body = UWB.panel.open('Fridge notes');
    const pr = document.createElement('div'); pr.className = 'row';
    const pb = document.createElement('button'); pb.type = 'button'; pb.className = 'ghost'; pb.innerHTML = ICON('pantry', 18) + ' Open the pantry';
    pb.addEventListener('click', () => UWB.progress.openPantry());
    pr.append(pb); body.append(pr);
    composer(body, 120, `A little note for ${C.names[home.other]}...`, async text => {
      const ok = await S.set('fridge/' + `${now()}-${Math.random().toString(36).slice(2, 7)}`, { from: home.me.role, text, at: now() });
      if (!ok) { noWrite(); return false; }
      UWB.econ.earn('note', { xp: 8, coins: 5 });
      return true;
    }, 'Stick it on');
    const list = document.createElement('div');
    list.className = 'letters';
    body.append(list);
    home.fridgeList = list;
    noteList(list, home.fridge.slice().reverse(), 'The fridge is empty. Leave the first note.');
  }
  function noWrite() { say("You can look around, but changes can't be saved from here right now."); }
  function refreshFlags() {
    const flag = unread() > 0;
    if (flag !== st.mailFlag) { st.mailFlag = flag; refreshPiece('mailbox'); }
    const n = home.fridge.length;
    if (n !== st.notes) { st.notes = n; refreshPiece('fridge'); }
    const v = (Array.isArray((home.misc.vase || {}).flowers) ? home.misc.vase.flowers : []).filter(c => C.home.seedColors.includes(c)).slice(-5);
    if (JSON.stringify(v) !== JSON.stringify(st.vase)) { st.vase = v; refreshPiece('table'); }
  }

  // ---------- the Love Garden in the yard ----------
  function renderFlowers(list) {
    const n = HS.BED_SLOTS.length;
    const start = Math.max(0, list.length - n);
    flowerNodes.forEach(f => { f.el.innerHTML = ''; });
    list.slice(start).forEach((b, k) => {
      const idx = (start + k) % n, f = flowerNodes[idx], p = P(f.slot.x, f.slot.y, 14);
      f.el.innerHTML = `<g transform="translate(${p[0].toFixed(1)},${p[1].toFixed(1)}) scale(.44)" data-bloom="${I.esc(b.id)}"><g class="bloomf" style="animation-delay:${(-(idx % 7) * 0.43).toFixed(2)}s">${UWB.garden.art(b.type)}</g></g>`;
    });
  }

  // =====================================================================
  // Pups
  // =====================================================================
  const PERSONA = [
    { speed: 3.1, play: 0.45, sleep: 0.15, follow: 0.3 },   // Kotchie: playful
    { speed: 2.3, play: 0.2, sleep: 0.4, follow: 0.35 }     // Lucky: sleepy and cuddly
  ];
  function dogNaps() {
    const o = g => UWB.build.offsetOf(g);
    const list = [{ x: SPOT.dogbed.x, y: SPOT.dogbed.y, z: 7, after: 'dogbed' }, { x: SPOT.bedNap.x, y: SPOT.bedNap.y, z: 31, after: 'bed' }, { x: SPOT.sofaNap.x, y: SPOT.sofaNap.y, z: 22, after: 'sofaSeat' }, { x: SPOT.houseNap.x, y: SPOT.houseNap.y, z: 0 }].concat(UWB.build.petSpots());
    void o;
    return list.filter(n => !n.after || pieceById[n.after]);
  }
  function setDog(d, state) {
    d.state = state; d.t = 0; d.path = null; d.z = 0; d.node.forceAfter = null;
    const me = home.me;
    if (state === 'food') walkTo(d, SPOT.bowl.x + (d.i ? 0.45 : -0.45), SPOT.bowl.y + 0.35, () => { d.state = 'eat'; d.t = 0; faceTo(d, SPOT.bowl.x, SPOT.bowl.y); }, true);
    else if (state === 'happy') { d.g.classList.add('happy'); d.t = 0; }
    else if (state === 'attention' && !T.inProperty(me.x, me.y)) { d.state = 'idle'; d.t = 0; }
    else if (state === 'attention') walkTo(d, me.x + (d.i ? 0.6 : -0.6), me.y + 0.5, () => { d.state = 'beg'; d.t = 0; faceTo(d, me.x, me.y); bubble(d, d.i ? 'Arf?' : 'Woof?'); });
  }
  function randomSpot() {
    for (let k = 0; k < 30; k++) {
      const x = Math.random() * 18, y = Math.random() * 19.5;
      const gx = Math.floor(x * SUB), gy = Math.floor(y * SUB);
      if (!infl[gy * grid.GW + gx]) return { x, y };
    }
    return { x: 11, y: 4 };
  }
  function thinkDog(d) {
    const p = PERSONA[d.i] || PERSONA[0];
    const r = Math.random();
    const me = home.me;
    const w = walker();
    if (w) { d.state = 'follow'; d.t = 0; d.target = w; return; }
    if (!T.inProperty(d.x, d.y)) {
      // out in town without a walk: trot back home through the gate
      if (d.x > 60 || dist(d, T.INSIDE_GATE) > 30) { teleport(d, { x: T.INSIDE_GATE.x - 0.6 - d.i * 0.6, y: T.INSIDE_GATE.y + 0.4 }); d.state = 'idle'; d.t = 0; return; }
      d.state = 'wander'; if (!walkTo(d, T.INSIDE_GATE.x - 0.6 - d.i * 0.5, T.INSIDE_GATE.y + 0.3, () => { d.state = 'idle'; d.t = 0; }, true)) { teleport(d, { x: T.INSIDE_GATE.x - 0.6, y: T.INSIDE_GATE.y + 0.4 }); d.state = 'idle'; }
      return;
    }
    if (ball && ball.state === 'rest' && d.i === 0 && r < 0.12 && dist(d, ball) < 8) { d.state = 'toy'; walkTo(d, ball.x - 0.3, ball.y, () => { kickBall(d); d.state = 'idle'; d.t = 0; }, true); return; }
    const outside = d.y > 11;
    if (outside && butterflies.length && r < 0.12 + p.play * 0.2) { d.state = 'chase'; d.t = 0; d.chase = butterflies[Math.floor(Math.random() * butterflies.length)]; return; }
    if (r < p.sleep) {
      const naps = dogNaps(); const spot = naps[(d.i + Math.floor(Math.random() * naps.length)) % naps.length];
      d.state = 'toNap';
      walkTo(d, spot.x, spot.y + (spot.z ? 0.5 : 0), () => { d.state = 'sleep'; d.t = 0; d.x = spot.x; d.y = spot.y; d.z = spot.z; d.node.forceAfter = spot.after || null; });
      return;
    }
    if (r < p.sleep + 0.08) { setDog(d, 'attention'); return; }
    if (r < p.sleep + 0.08 + p.follow) { d.state = 'follow'; d.t = 0; d.target = Math.random() < 0.7 || home.partner.g.style.display === 'none' ? me : home.partner; return; }
    const s = randomSpot();
    d.state = 'wander';
    walkTo(d, s.x, s.y, () => { d.state = 'idle'; d.t = 0; });
  }
  function updateDog(d, dt) {
    const p = PERSONA[d.i] || PERSONA[0];
    d.t = (d.t || 0) + dt;
    d.moving = false;
    switch (d.state) {
      case 'idle': if (d.t > 1.5 + Math.random() * 3) thinkDog(d); break;
      case 'sleep': if (d.t > 18 + d.i * 10 + Math.random() * 20) { d.z = 0; d.node.forceAfter = null; const s = randomSpot(); d.state = 'wander'; d.x += d.i ? -0.6 : 0.6; d.y += 0.6; if (!freeAt(d.x, d.y)) { const q = nearestFree(Math.floor(d.x * SUB), Math.floor(d.y * SUB)); if (q) { d.x = (q[0] + 0.5) / SUB; d.y = (q[1] + 0.5) / SUB; } } walkTo(d, s.x, s.y, () => { d.state = 'idle'; d.t = 0; }); } break;
      case 'eat': if (d.t > 4) { st.bowlFull = home.dogs.some(x => x !== d && x.state === 'food'); refreshPiece('bowl'); d.state = 'idle'; d.t = 0; const h = headPos(d); hearts(h.x, h.y, 1); } break;
      case 'happy': if (d.t > 1.4) { d.g.classList.remove('happy'); d.state = 'idle'; d.t = 0; } break;
      case 'beg': if (d.t > 5) { d.state = 'idle'; d.t = 0; } break;
      case 'groom':
        if (d.t > 4.2) { d.z = 0; d.state = 'follow'; d.t = 0; teleport(d, { x: 158.5 + (d.i ? 0.6 : -0.6), y: 33.3 }); d.g.classList.remove('bath'); d.g.classList.add('groomed'); const h = headPos(d); hearts(h.x, h.y, 3); bubble(d, d.i ? 'So fluffy!' : 'Woof!'); }
        break;
      case 'follow': {
        const w = walker();
        if (w) {
          let tg = w;
          const area = areaOf(w);
          if (area && !(UWB.shops.SHOPS[area] && UWB.shops.SHOPS[area].pets)) tg = doorsOf(area).out;
          const far = dist(d, tg);
          if (far > 8) { teleport(d, { x: tg.x + (d.i ? 0.6 : -0.6), y: tg.y + 0.5 }); if (!freeAt(d.x, d.y)) { d.x = tg.x; d.y = tg.y; } break; }
          if (far > 1.3 && (!d.path || d.t % 1 < dt)) walkTo(d, tg.x + (d.i ? 0.7 : -0.7), tg.y + 0.6, null, far > 3);
          if (far < 1.6 && Math.random() < dt * 0.08) { d.g.classList.add('hop'); setTimeout(() => d.g.classList.remove('hop'), 500); }
          break;
        }
        const tg0 = d.target || home.me;
        const tg = T.inProperty(tg0.x, tg0.y) ? tg0 : T.INSIDE_GATE;
        if (d.t > 14) { d.state = 'idle'; d.t = 0; break; }
        if (dist(d, tg) > 1.4 && (!d.path || d.t % 1 < dt)) walkTo(d, tg.x + (d.i ? 0.7 : -0.7), tg.y + 0.6, null, dist(d, tg) > 4);
        break;
      }
      case 'chase': {
        const b = d.chase;
        if (!b || d.t > 7 || d.y < 11) { d.state = 'idle'; d.t = 0; break; }
        if (!d.path || d.t % 0.8 < dt) walkTo(d, clamp(b.x, 0.5, 17.5), clamp(b.y, 11.4, 19.5), null, true);
        if (Math.random() < dt * 0.6) d.g.classList.add('hop'), setTimeout(() => d.g.classList.remove('hop'), 500);
        break;
      }
      case 'fetch':
        if (d.t > 9) { d.state = 'idle'; d.t = 0; d.path = null; break; }
        if (ball.state === 'rest' && dist(d, ball) < 0.9) { ball.state = 'carried'; ball.carrier = d; walkTo(d, home.me.x + 0.5, home.me.y + 0.4, () => { ball.state = 'rest'; ball.carrier = null; ball.x = d.x + 0.3; ball.y = d.y; d.state = 'happy'; d.g.classList.add('happy'); d.t = 0; const h = headPos(d); hearts(h.x, h.y, 2); }, true); d.state = 'return'; }
        else if (ball.state === 'rest' && (!d.path || d.t % 0.6 < dt)) walkTo(d, ball.x - 0.25, ball.y, null, true);
        break;
    }
    if (d.path) {
      const fast = d.running || d.state === 'chase' || d.state === 'fetch' || d.state === 'return' || d.state === 'food';
      followPath(d, dt, fast ? p.speed * 1.5 : p.speed * 0.65);
      d.running = fast;
    }
    drawActor(d);
  }

  // ---------- the ball ----------
  function makeBall() {
    const g = el(layer('actors'), `<g class="bshadow"><ellipse rx="7" ry="3" fill="#5b4a6e" opacity=".16"/></g><g class="bbody"><circle r="7" fill="#e6f28a" stroke="#6b5878" stroke-width="1.6"/><path d="M-6,-2 Q0,3 6,-2" stroke="#fff" stroke-width="1.4" fill="none"/></g>`);
    ball = { x: SPOT.ball.x, y: SPOT.ball.y, z: 0, vx: 0, vy: 0, vz: 0, state: 'rest', g, node: { id: 'ball', dyn: true, el: g, x0: 0, y0: 0, x1: 0, y1: 0 } };
  }
  function throwBall(di = 0, power = 1) {
    const me = home.me, p = P(me.x, me.y);
    const v = me.view, dirs = { S: [0, 1], SE: [0.7, 0.7], E: [1, 0], NE: [0.7, -0.7], N: [0, -1] };
    const s = dirs[v.v] || [0, 1];
    const sx = s[0] * v.flip, sy = s[1];
    let wx = sx / 2 + sy, wy = sy - sx / 2;
    const m = Math.hypot(wx, wy) || 1; wx /= m; wy /= m;
    void p;
    Object.assign(ball, { x: me.x + wx * 0.4, y: me.y + wy * 0.4, z: 30, vx: wx * 5.5 * power, vy: wy * 5.5 * power, vz: 150, state: 'air' });
    const k = home.dogs[di] || home.dogs[0];
    k.state = 'fetch'; k.t = 0; k.path = null; k.z = 0; k.node.forceAfter = null;
    say(`Go get it, ${k.data.name}!`);
  }
  function kickBall(d) { Object.assign(ball, { vx: (d.view.flip || 1) * 2.2, vy: 1.2, vz: 80, z: 2, state: 'air' }); }
  function updateBall(dt) {
    if (ball.state === 'air') {
      // small physics steps, so the ball bounces the same on a slow phone as on a fast computer
      const n = Math.max(1, Math.ceil(dt / 0.03)), h = dt / n;
      for (let i = 0; i < n && ball.state === 'air'; i++) {
        const nx = ball.x + ball.vx * h, ny = ball.y + ball.vy * h;
        if (freeAt(nx, ball.y, 0.1)) ball.x = nx; else ball.vx *= -0.5;
        if (freeAt(ball.x, ny, 0.1)) ball.y = ny; else ball.vy *= -0.5;
        ball.vz -= 520 * h; ball.z += ball.vz * h;
        if (ball.z <= 0) { ball.z = 0; if (Math.abs(ball.vz) > 60) { ball.vz *= -0.4; } else { ball.vz = 0; } ball.vx *= 0.75; ball.vy *= 0.75; if (Math.hypot(ball.vx, ball.vy) < 0.15 && !ball.vz) ball.state = 'rest'; }
      }
    } else if (ball.state === 'carried' && ball.carrier) {
      const d = ball.carrier; ball.x = d.x + 0.25 * d.view.flip; ball.y = d.y; ball.z = 20;
    }
    const p = P(ball.x, ball.y, ball.z), g0 = P(ball.x, ball.y, 0);
    ball.g.firstChild.setAttribute('transform', `translate(${(g0[0] - p[0]).toFixed(1)},${(g0[1] - p[1]).toFixed(1)})`);
    ball.g.setAttribute('transform', `translate(${p[0].toFixed(1)},${p[1].toFixed(1)})`);
    Object.assign(ball.node, { x0: ball.x - 0.1, x1: ball.x + 0.1, y0: ball.y - 0.1, y1: ball.y + 0.1 });
  }

  // ---------- butterflies & weather & light ----------
  function makeButterflies() {
    butterflies = [{ cx: 4, cy: 14.5, c: '#ffd27f', ph: 0 }, { cx: 13, cy: 17, c: '#bfdcf2', ph: 2 }].map(b => {
      const g = el(layer('fx'), `<g class="bfly"><g class="wing"><path d="M0,0 Q8,-12 14,-6 Q12,0 0,0Z" fill="${b.c}" stroke="#6b5878" stroke-width="1.4"/></g><g transform="scale(-1,1)"><g class="wing"><path d="M0,0 Q8,-12 14,-6 Q12,0 0,0Z" fill="${b.c}" stroke="#6b5878" stroke-width="1.4"/></g></g><path d="M0,-5 V5" stroke="#6b5878" stroke-width="2.4" stroke-linecap="round"/></g>`);
      return Object.assign(b, { g, x: b.cx, y: b.cy });
    });
  }
  // Little birds: some fly across the sky, a few hop and peck on the lawn and flutter off if you come close.
  let birds = [], birdT = 4;
  const BIRD = c => `<g class="bird"><path class="wing" d="M0,0 Q-5,-5 -10,-1 M0,0 Q5,-5 10,-1" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/><ellipse rx="3.2" ry="2.4" fill="${c}"/></g>`;
  function hopBird() {
    const x = 2 + Math.random() * 14, y = 12.4 + Math.random() * 6.6;
    if (!freeAt(x, y, 0.1)) return;
    const c = ['#9fc8f0', '#f7a8c4', '#ffd27f'][Math.floor(Math.random() * 3)];
    const g = el(layer('fx'), `<g class="hopbird"><ellipse cy="1" rx="5" ry="2" fill="#5b4a6e" opacity=".15"/><g class="peck"><ellipse cy="-5" rx="5.5" ry="4.2" fill="${c}" stroke="#6b5878" stroke-width="1"/><circle cx="4" cy="-8" r="3.2" fill="${c}" stroke="#6b5878" stroke-width="1"/><path d="M7,-8 l3,1 -3,1z" fill="#ffb36b"/><circle cx="4.6" cy="-8.6" r=".7" fill="#6b5878"/></g></g>`);
    const p = P(x, y); g.setAttribute('transform', `translate(${p[0].toFixed(1)},${p[1].toFixed(1)})`);
    birds.push({ g, x, y, t: 0 });
  }
  function updateBirds(dt) {
    if (!home) return;
    const calm = nightAmount() < 0.5 && home.weather !== 'rain';
    birdT -= dt;
    if (birdT <= 0) {
      birdT = 10 + Math.random() * 12;
      if (calm) {
        const c = P(9, 9), y = c[1] - 380 - Math.random() * 120;
        const g = el(layer('fx'), `<g class="flyby" style="--y:${y.toFixed(0)}px;--x0:${(c[0] - 900).toFixed(0)}px;--x1:${(c[0] + 900).toFixed(0)}px">${BIRD('#8d7aa8')}<g transform="translate(-22,10) scale(.8)">${BIRD('#8d7aa8')}</g></g>`);
        setTimeout(() => g.remove(), 14000);
        if (birds.length < 3) hopBird();
      }
    }
    birds = birds.filter(b => {
      const near = [home.me, home.partner, ...home.dogs].some(a => a.g.style.display !== 'none' && dist(a, b) < 1.6);
      if (near || !calm) { b.g.classList.add('flyoff'); setTimeout(() => b.g.remove(), 900); return false; }
      return true;
    });
  }
  function updateButterflies(t) {
    butterflies.forEach(b => {
      b.x = clamp(b.cx + Math.sin(t * 0.37 + b.ph) * 3.2, 0.5, 17.5);
      b.y = clamp(b.cy + Math.sin(t * 0.23 + b.ph * 2) * 2.4, 11.3, 19.6);
      const p = P(b.x, b.y, 70 + Math.sin(t * 2 + b.ph) * 14);
      b.g.setAttribute('transform', `translate(${p[0].toFixed(1)},${p[1].toFixed(1)}) scale(.8)`);
    });
  }
  function todayWeather() {
    const d = new Date();
    const n = (d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate()) * 9301 % 233280 / 233280;
    const w = n < 0.55 ? 'sun' : n < 0.75 ? 'cloud' : n < 0.88 ? 'rain' : 'petals';
    // December to February: rainy days snow, some grey days too, and no blossom petals
    if ([11, 0, 1].includes(d.getMonth())) return w === 'rain' || (w === 'cloud' && n > 0.66) ? 'snow' : w === 'petals' ? 'cloud' : w;
    return w;
  }
  function nightAmount() {
    const d = new Date(), h = d.getHours() + d.getMinutes() / 60;
    if (h >= 20 || h < 5) return 1;
    if (h >= 17) return (h - 17) / 3;
    if (h < 7) return 1 - (h - 5) / 2;
    return 0;
  }
  function updateLighting(force) {
    const n = nightAmount();
    if (!force && Math.abs(n - (home.night || 0)) < 0.01 && home.lightsWere === st.lights) return;
    home.night = n; home.lightsWere = st.lights;
    svg.classList.toggle('is-night', n > 0.5);
    svg.classList.toggle('lights-on', st.lights);
    const out = $('nightOut'), inn = $('nightIn');
    if (out) out.setAttribute('opacity', (n * 0.42).toFixed(2));
    const L = UWB.build.lighting();
    if (inn) inn.setAttribute('opacity', (n * (st.lights ? 0.2 - 0.16 * L.bright : 0.4)).toFixed(2));
    const lg = $('lightIn');
    if (lg) { lg.setAttribute('fill', L.tint); lg.setAttribute('opacity', (st.lights ? (0.05 + n * 0.3) * L.bright : 0).toFixed(2)); }
    svg.style.setProperty('--glow', L.glow);
  }
  // Rainy days leave puddles on the pavements and in the square, with raindrops rippling in them.
  function makePuddles() {
    const old = $('puddles'); if (old) old.remove();
    if (home.weather !== 'rain') return;
    let seed = 7, s = '';
    const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const spots = [];
    (T.WALKS || []).forEach(([x0, y0, x1, y1]) => { const len = Math.max(x1 - x0, y1 - y0); for (let k = 3; k < len; k += 9 + rnd() * 6) spots.push(x1 - x0 > y1 - y0 ? [x0 + k, (y0 + y1) / 2] : [(x0 + x1) / 2, y0 + k]); });
    for (let i = 0; i < 6; i++) spots.push([3 + rnd() * 9, 56 + rnd() * 24]);
    for (let i = 0; i < 5; i++) spots.push([2 + rnd() * 14, 12.5 + rnd() * 6.5]);   // your yard
    spots.forEach(([x, y]) => {
      const p = P(x, y, 0), w = 14 + rnd() * 16, d = (-rnd() * 2).toFixed(2);
      s += `<g transform="translate(${p[0].toFixed(0)},${p[1].toFixed(0)})"><ellipse rx="${w.toFixed(0)}" ry="${(w * 0.42).toFixed(0)}" fill="#b9cbe6" opacity=".55"/><ellipse rx="${(w * 0.6).toFixed(0)}" ry="${(w * 0.2).toFixed(0)}" cy="-1" fill="#e6eefb" opacity=".5"/><ellipse class="ripple" style="animation-delay:${d}s" rx="${(w * 0.35).toFixed(0)}" ry="${(w * 0.15).toFixed(0)}" fill="none" stroke="#fff" stroke-width="1.2"/></g>`;
    });
    const g = el(layer('bg'), `<g style="pointer-events:none">${s}</g>`); g.id = 'puddles';
  }
  // Are you (or anyone) out in the open air?
  function outdoorsAt(a) {
    if (!a || a.inside || (a.g && a.g.style.display === 'none')) return false;
    if (a.x < 18 && a.y < 11) return false;                     // the house
    return !M.inside(a) && !UWB.shops.insideId(a) && !(UWB.homes.insideAt && UWB.homes.insideAt(a));
  }
  function buildSky() {
    // night overlays (multiply) and rain/petal particles, in the effects layer
    const hull = [P(0, 11, 0), P(18, 11, 0), P(18, 0, 0), P(18, 0, HS.WH), P(0, 0, HS.WH), P(0, 11, HS.WH)].map(p => p.join(',')).join(' ');
    const big = 'M-9000,-6000 H24000 V15000 H-9000Z';
    const fx = layer('fx');
    const g = el(fx, `<path id="nightOut" d="${big} M${hull.split(' ').join(' L')}Z" fill-rule="evenodd" fill="#2c2a6b" opacity="0" style="mix-blend-mode:multiply;pointer-events:none"/><polygon id="nightIn" points="${hull}" fill="#2c2a6b" opacity="0" style="mix-blend-mode:multiply;pointer-events:none"/><polygon id="lightIn" points="${hull}" fill="#ffd9a0" opacity="0" style="mix-blend-mode:soft-light;pointer-events:none"/>`);
    fx.insertBefore(g, fx.firstChild);
    // fireflies drift over the yard at night
    const ff = [];
    for (let i = 0; i < 12; i++) { const c = P(1 + Math.random() * 16, 11.6 + Math.random() * 7.6, 18 + Math.random() * 40); ff.push(`<circle class="firefly" style="animation-delay:${(Math.random() * 4).toFixed(1)}s" cx="${c[0].toFixed(0)}" cy="${c[1].toFixed(0)}" r="2.4" fill="#fff3a6"/>`); }
    el(fx, `<g style="pointer-events:none;filter:drop-shadow(0 0 3px #fff3a6)">${ff.join('')}</g>`);
    const w = home.weather;
    if (w === 'rain' || w === 'petals') {
      let s = '';
      for (let i = 0; i < (w === 'rain' ? 70 : 26); i++) {
        const x = Math.random() * 18, y = 11 + Math.random() * 9, p = P(x, y, 0);
        s += w === 'rain'
          ? `<path class="drop" style="animation-delay:${(-Math.random() * 1.2).toFixed(2)}s" d="M${p[0].toFixed(0)},${(p[1] - 220).toFixed(0)} l-4,14" stroke="#a9c8e8" stroke-width="1.6" stroke-linecap="round"/>`
          : `<g transform="translate(${p[0].toFixed(0)},${(p[1] - 200).toFixed(0)})"><ellipse class="wpetal" style="animation-delay:${(-Math.random() * 9).toFixed(2)}s" rx="3" ry="4.5" fill="#f7a8c4"/></g>`;
      }
      el(fx, `<g class="weather-${w}" style="pointer-events:none">${s}</g>`);
    }
    // floating dust in the sunbeams
    let dust = '';
    for (let i = 0; i < 14; i++) { const x = 2.5 + Math.random() * 11, y = 0.4 + Math.random() * 2.4, p = P(x, y, 20 + Math.random() * 60); dust += `<circle class="dust" style="animation-delay:${(-Math.random() * 6).toFixed(2)}s" cx="${p[0].toFixed(0)}" cy="${p[1].toFixed(0)}" r="1.6" fill="#fff8e0"/>`; }
    el(layer('bg'), `<g class="dusts" style="pointer-events:none">${dust}</g>`);
  }

  // =====================================================================
  // Couple interactions, in the dollhouse
  // =====================================================================
  const Love = {
    start(kind) {
      const me = home.me, q = home.partner;
      if (home.busy) return;
      // when PS is offline, her simulated self stops and waits for you instead of wandering off to nap
      if (!home.partnerLive && q.g.style.display !== 'none' && !q.sitting) { q.path = null; q.napping = false; q.moving = false; home.npcAwakeUntil = Math.max(home.npcAwakeUntil || 0, now() + 25000); }
      if (kind === 'sit') { wakePartnerForPlay(); walkTo(me, SPOT.sofa.x, SPOT.sofa.y, () => { sitDown(me, 'sofa', 0); if (!home.partnerLive) { q.g.style.display = ''; walkTo(q, SPOT.sofa.x + 0.4, SPOT.sofa.y + 0.2, () => sitDown(q, 'sofa', 1)); } finish(kind); }); return; }
      if (kind === 'follow' || kind === 'hands') {
        wakePartnerForPlay();
        const side = Math.sign((me.x - me.y) - (q.x - q.y)) || 1, at = s => ({ x: q.x + s * 0.8, y: q.y - s * 0.8 });
        let t = at(side); if (!freeAt(t.x, t.y)) t = at(-side); if (!freeAt(t.x, t.y)) t = { x: q.x + 0.6, y: q.y + 0.6 };
        walkTo(me, t.x, t.y, () => { if (kind === 'hands') { me.view = { v: 'S', flip: 1 }; q.view = { v: 'S', flip: 1 }; } else faceTo(me, q.x, q.y); play(kind, me, q, home.me.role, home.other); finish(kind); });
        return;
      }
      wakePartnerForPlay();
      // Stand beside them on screen (left or right, whichever side you're already on and is free), so you
      // face each other in profile instead of one of you hiding the other. A step along (1,-1) in the world
      // is purely sideways on screen, 64 px per tile.
      const k = UWB.love.byId[kind] || {};
      // screen distance between you, side by side: heads touch for a kiss or hug, arm's length for the rest
      const SIDE_GAP = { hug: 50, kiss: 54, steal: 54, forehead: 52, cuddle: 48, slowdance: 54, cheeks: 66, pats: 64, tickle: 64, annoy: 72, dance: 88, flowers: 82, snacks: 82, selfie: 70, carry: 40, piggy: 8 };
      const px = SIDE_GAP[kind] || k.gap || 60;
      const side = Math.sign((me.x - me.y) - (q.x - q.y)) || 1;
      const spot = s => ({ x: q.x + s * px / 64, y: q.y - s * px / 64 });
      // try your side, then the other side, then a little closer on either side, before anything else
      const spotAt = (s, g) => ({ x: q.x + s * g / 64, y: q.y - s * g / 64 });
      let t = null;
      for (const g of [px, px * 0.82, Math.max(40, px * 0.65)]) { for (const s2 of [side, -side]) { const c = spotAt(s2, g); if (freeAt(c.x, c.y)) { t = c; break; } } if (t) break; }
      if (!t) t = spot(side);
      if (!freeAt(t.x, t.y)) { const dx = me.x - q.x, dy = me.y - q.y, d = Math.hypot(dx, dy) || 1; t = { x: q.x + dx / d * px / 52, y: q.y + dy / d * px / 52 }; if (!freeAt(t.x, t.y)) t = { x: q.x + 0.6, y: q.y + 0.6 }; }
      home.busy = true;
      const arrive = () => {
        // arrive exactly on the spot (a short glide, not a jump), then turn to each other
        if (Math.hypot(me.x - t.x, me.y - t.y) < 0.6) { me.x = t.x; me.y = t.y; }
        if (k.same) { me.view = { v: 'S', flip: 1 }; q.view = { v: 'S', flip: 1 }; }
        else { faceTo(me, q.x, q.y); faceTo(q, me.x, me.y); }
        play(kind, me, q, home.me.role, home.other); finish(kind);
      };
      if (!walkTo(me, t.x, t.y, arrive)) home.busy = false;
    },
    receive(kind) {
      const me = home.me, q = home.partner;
      if (kind.startsWith('movie-')) { startMovie(kind.slice(6), { received: true }); return; }
      wakeIfNeeded(me);
      me.path = null;
      const kk = UWB.love.byId[kind] || {};
      if (kk.same) { me.view = { v: 'S', flip: 1 }; q.view = { v: 'S', flip: 1 }; } else { faceTo(me, q.x, q.y); faceTo(q, me.x, me.y); }
      if (kind === 'sit') { walkTo(me, SPOT.sofa.x + 0.4, SPOT.sofa.y + 0.2, () => sitDown(me, 'sofa', 1)); return; }
      if (kind === 'follow' || kind === 'hands') q.follow = null;   // only one of you leads, so you never chase each other
      play(kind, q, me, home.other, home.me.role);
      if (kind === 'follow' || kind === 'hands') say(`Following ${C.names[home.other]} for 30 seconds. Move or tap anywhere to let go.`);
    }
  };
  function finish(kind) {
    UWB.econ.earn(kind, { love: UWB.econ.loveFor(kind), xp: 5 });
    if (home.partnerLive) N.love({ who: home.me.role, kind });
    else UWB.love.saveAway(kind);
    home.npcAwakeUntil = now() + 25000;
  }
  function wakePartnerForPlay() {
    const q = home.partner;
    if (home.partnerLive || q.g.style.display !== 'none') return;
    q.g.style.display = '';
    let at = UWB.homes.mainWake();
    if (!at || UWB.shops.insideId(home.me) !== 'home_' + UWB.homes.mainId()) at = { x: SPOT.bed.x + 0.5, y: SPOT.bed.y };
    q.x = at.x; q.y = at.y; q.bedUid = null;
    q.state = 'idle';
    updateSleepers();
    home.npcAwakeUntil = now() + 25000;
  }
  function play(kind, a, b, ra, rb) {
    const k = UWB.love.byId[kind];
    if (!k) return;
    home.busy = true;
    const fill = t => UWB.love.fill(t, ra, rb);
    const cls = (x, c, ms) => { x.g.classList.add(c); setTimeout(() => x.g.classList.remove(c), ms); };
    const mid = () => { const h1 = headPos(a), h2 = headPos(b); return { x: (h1.x + h2.x) / 2, y: (h1.y + h2.y) / 2 }; };
    const prop = (markup, x, y, c) => { const g = el(layer('fx'), c ? `<g class="${c}">${markup}</g>` : markup); g.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)})`); return g; };
    const later = (ms, f) => setTimeout(() => home && f(), ms);
    cls(a, 'joy', 2800); cls(b, 'joy', 2800);
    // arms and hands for the interaction: who reaches, for how long
    if (UWB.anim) {
      const AP = UWB.anim.pose, both = { hug: 2400, kiss: 1900, cuddle: 2700, dance: 3300, slowdance: 5200 }, giver = { pats: 1900, cheeks: 1600, tickle: 1800, annoy: 2400, flowers: 1800, snacks: 2600, selfie: 2300, steal: 800, forehead: 1600 };
      if (both[kind]) { AP(a, kind, both[kind]); AP(b, kind, both[kind]); }
      else if (giver[kind]) AP(a, kind, giver[kind]);
      if (kind === 'hands') { AP(a, 'hands', 30000, { while: () => !!(b.follow && b.follow.hands) }); AP(b, 'hands', 30000, { while: () => !!(b.follow && b.follow.hands) }); }
    }
    const m = mid();
    switch (kind) {
      case 'hug': cls(a, 'lv-squeeze', 2200); cls(b, 'lv-squeeze', 2200); hearts(m.x, m.y, 5); later(500, () => bubble(b, fill(k.b))); break;
      case 'kiss': cls(a, 'lv-lean', 1800); cls(b, 'lv-lean', 1800); later(700, () => { prop(`<path d="M0,6 l-10,-10 a6.5,6.5 0 0 1 10,-9 a6.5,6.5 0 0 1 10,9z" fill="#ff8fa3" stroke="#6b5878" stroke-width="2"/>`, m.x, m.y + 30, 'lv-popbig'); hearts(m.x, m.y, 3); }); later(900, () => bubble(b, fill(k.b))); break;
      case 'cuddle': cls(a, 'lv-sway', 2600); cls(b, 'lv-sway', 2600); for (let i = 0; i < 4; i++) later(i * 500, () => hearts(m.x, m.y, 1)); later(500, () => bubble(b, fill(k.b), 1800)); break;
      case 'pats': { cls(b, 'lv-pat', 1900); const h = headPos(b, 140); const g = prop(`<ellipse rx="8" ry="6" fill="${lookFor(ra).skin}" stroke="#6b5878" stroke-width="2"/>`, h.x, h.y, 'lv-patting'); later(1900, () => g.remove()); later(600, () => bubble(b, fill(k.b))); break; }
      case 'dance': bubble(a, fill(k.a), 1200); later(700, () => { cls(a, 'lv-dance', 2600); cls(b, 'lv-dance', 2600); bubble(b, fill(k.b), 1400); }); for (let i = 0; i < 5; i++) later(700 + i * 420, () => { const g = prop(`<path d="M0,0 V-16 L10,-19 V-3" fill="none" stroke="#6b5878" stroke-width="2.4"/><ellipse cx="-3" rx="4.5" ry="3.5" fill="#c7b3f0" stroke="#6b5878" stroke-width="1.6"/><ellipse cx="7" cy="-3" rx="4.5" ry="3.5" fill="#f7a8c4" stroke="#6b5878" stroke-width="1.6"/>`, m.x + (Math.random() - .5) * 80, m.y, 'float-up'); later(1200, () => g.remove()); }); break;
      case 'flowers': {
        bubble(a, fill(k.a), 1200);
        const v = home.misc.vase || {};
        const c = C.home.seedColors[Math.floor(Math.random() * C.home.seedColors.length)];
        S.set('misc/vase', { flowers: [...((v.flowers || []).filter(x => C.home.seedColors.includes(x))), c].slice(-5), total: Number(v.total) || 0 });
        const g = prop(`<path d="M-8,4 L8,4 L2,22 L-2,22Z" fill="#fff8f4" stroke="#6b5878" stroke-width="2"/>${['#f7a8c4', '#c7b3f0', '#ffd27f'].map((col, i) => `<circle cx="${-7 + i * 7}" cy="${-2 - (i % 2) * 6}" r="6" fill="${col}" stroke="#6b5878" stroke-width="2"/>`).join('')}`, headPos(a, 60).x, headPos(a, 60).y, 'lv-popbig');
        later(800, () => { g.remove(); cls(b, 'lv-hop', 1400); bubble(b, fill(k.b)); hearts(headPos(b).x, headPos(b).y, 4); });
        break;
      }
      case 'piggy': b.ride = a; b.node.forceBefore = null; later(5200, () => { b.ride = null; }); later(500, () => bubble(b, fill(k.b), 1800)); later(1000, () => hearts(headPos(a).x, headPos(a).y - 30, 2)); break;
      case 'selfie': {
        bubble(a, fill(k.a), 1100);
        later(1100, () => {
          const f = document.createElement('div'); f.className = 'flash'; stage.append(f); setTimeout(() => f.remove(), 500);
          const pol = document.createElement('div'); pol.className = 'polaroid';
          pol.innerHTML = `<svg viewBox="-80 -112 160 112" aria-hidden="true"><rect x="-80" y="-112" width="160" height="112" fill="#fbe3ea"/><circle cx="52" cy="-90" r="14" fill="#fff1c9"/><path d="M-80,0 Q0,-24 80,0Z" fill="#b9d8b4"/><g transform="translate(-26,0)">${I.chibi(lookFor(ra), 'SE')}</g><g transform="translate(26,0) scale(-1,1)">${I.chibi(lookFor(rb), 'SE')}</g></svg>`;
          const cap = document.createElement('span'); cap.textContent = `${C.names.you} & ${C.names.her} · ${new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
          pol.append(cap); stage.append(pol); setTimeout(() => pol.remove(), 2600);
          bubble(b, fill(k.b), 1000);
        });
        break;
      }
      case 'annoy': { cls(a, 'lv-poke', 2400); ['...', 'Stop it', fill(k.b), 'Hehe okay fine'].forEach((t, i) => later(i * 620, () => bubble(b, t, 600))); later(2300, () => hearts(headPos(b).x, headPos(b).y, 2)); break; }
      case 'cheeks': cls(b, 'lv-stretch', 1600); later(400, () => bubble(b, fill(k.b))); break;
      case 'tickle': cls(b, 'lv-wiggle', 1800); cls(a, 'lv-poke', 1800); later(300, () => bubble(b, fill(k.b), 1900)); break;
      case 'steal': cls(a, 'lv-lean', 700); later(350, () => { prop(`<path d="M0,6 l-10,-10 a6.5,6.5 0 0 1 10,-9 a6.5,6.5 0 0 1 10,9z" fill="#ff8fa3" stroke="#6b5878" stroke-width="2"/>`, m.x, m.y + 30, 'lv-popbig'); }); later(700, () => { if (a === home.me) { const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy) || 1; walkTo(a, a.x + dx / d * 2, a.y + dy / d * 2, null, true); } bubble(b, fill(k.b), 2000); cls(b, 'lv-hop', 900); }); break;
      case 'forehead': cls(a, 'lv-lean', 1600); later(600, () => { const h = headPos(b, -8); prop(`<path d="M0,6 l-10,-10 a6.5,6.5 0 0 1 10,-9 a6.5,6.5 0 0 1 10,9z" fill="#ffb3c6" stroke="#6b5878" stroke-width="2"/>`, h.x, h.y, 'lv-popbig'); cls(b, 'lv-hop', 900); }); later(900, () => bubble(b, fill(k.b))); break;
      case 'slowdance': bubble(a, fill(k.a), 1300); later(900, () => { cls(a, 'lv-sway', 4200); cls(b, 'lv-sway', 4200); bubble(b, fill(k.b), 1500); }); for (let i = 0; i < 8; i++) later(900 + i * 450, () => { hearts(m.x + (Math.random() - .5) * 40, m.y, 1); sparkles(m.x + (Math.random() - .5) * 90, m.y + 40 + Math.random() * 50); }); break;
      case 'snacks': bubble(a, fill(k.a), 1400); later(1200, () => { bubble(b, fill(k.b), 1800); hearts(headPos(b).x, headPos(b).y, 3); }); break;
      case 'hands': case 'follow': {
        const follower = b;
        follower.follow = { leader: a, hands: kind === 'hands', until: now() + 30000 };
        if (a.follow && a.follow.leader === follower) a.follow = null;   // the leader never follows back
        bubble(b, fill(k.b), 1500);
        if (kind === 'hands') hearts(m.x, m.y + 40, 2);
        break;
      }
    }
    setTimeout(() => { if (home) home.busy = false; }, kind === 'sit' || kind === 'hands' || kind === 'follow' ? 300 : 2600);
  }

  // =====================================================================
  // The HUD
  // =====================================================================
  function buildHud() {
    const h = document.createElement('div');
    h.id = 'isoHud';
    const portrait = r => `<div class="pt ${r === home.me.role ? 'me' : 'them'}" data-role="${r}">${I.portrait(lookFor(r))}<i class="dot"></i></div>`;
    h.innerHTML = `
<div class="tl"><div class="pts">${portrait(home.me.role)}${portrait(home.other)}</div><div class="lvl"><span class="lvn"></span><div class="bar"><i></i></div></div></div>
<div class="tr"><span class="clock"></span><span class="wx" title="Weather"></span><span class="coins">${ICON('coin', 18)}<b></b></span><button type="button" class="ib" id="isoGear" aria-label="Settings">${ICON('gear', 20)}</button></div>
<div class="joy" id="isoJoy" aria-hidden="true"><i></i></div>
<div class="br">
  <div class="menu" id="isoMenu" hidden></div>
  <div class="emotes" id="isoEmotes" hidden></div>
  <button type="button" class="ib small" id="isoMenuBtn" aria-label="More">${ICON('menu', 20)}</button>
  <button type="button" class="ib small" id="isoEmoteBtn" aria-label="Emotes">${ICON('smile', 20)}</button>
  <button type="button" class="ib small" id="isoBagBtn" aria-label="Inventory">${ICON('bag', 20)}</button>
  <button type="button" class="ib small" id="isoBuildBtn" aria-label="Build Mode" title="Build Mode">${ICON('hammer', 20)}</button>
  <button type="button" class="ib small" id="isoMapBtn" aria-label="Map of Bloom Valley" title="Map">${ICON('map', 20)}</button>
  <div class="actwrap"><span class="actlabel" id="isoActLabel"></span><button type="button" class="act" id="isoAct" aria-label="Interact" disabled></button></div>
</div>`;
    stage.append(h);
    ui = { hud: h, act: $('isoAct'), label: $('isoActLabel'), clock: h.querySelector('.clock'), wx: h.querySelector('.wx'), coins: h.querySelector('.coins b'), joy: $('isoJoy') };
    ui.act.addEventListener('click', () => doAct());
    $('isoGear').addEventListener('click', openSettings);
    $('isoMenuBtn').addEventListener('click', () => toggle('isoMenu', menuHtml));
    $('isoEmoteBtn').addEventListener('click', () => toggle('isoEmotes', emoteHtml));
    $('isoBagBtn').addEventListener('click', openBag);
    $('isoMapBtn').addEventListener('click', () => { ['isoMenu', 'isoEmotes'].forEach(x => { $(x).hidden = true; }); openMap(); });
    $('isoBuildBtn').addEventListener('click', () => { ['isoMenu', 'isoEmotes'].forEach(x => { $(x).hidden = true; }); UWB.build.enter(); });
    setupJoystick();
    UWB.progress.mount(h, { hearts: n => home && home.heartsAtMe(n), say: t => say(t), serve: m => serveMeal(m), share: n => shareTreat(n), itemAction: k => itemAction(k) });
  }
  function openStory() {
    const body = UWB.panel.open('Our story');
    const ol = document.createElement('ol');
    ol.className = 'story';
    C.memories.forEach(m => {
      const li = document.createElement('li');
      const i = m.indexOf(':');
      const y = document.createElement('b'), t = document.createElement('span');
      y.textContent = i > 0 ? m.slice(0, i) : '';
      t.textContent = i > 0 ? m.slice(i + 1).trim() : m;
      li.append(y, t);
      ol.append(li);
    });
    const row = document.createElement('div');
    row.className = 'row';
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ghost';
    b.textContent = 'Replay moving in';
    b.addEventListener('click', () => { UWB.panel.close(); K.setScene(UWB.scenes.movein, { replay: true }); });
    row.append(b);
    body.append(ol, row);
  }
  function toggle(id, build) {
    const n = $(id);
    const open = n.hidden;
    ['isoMenu', 'isoEmotes'].forEach(x => { $(x).hidden = true; });
    if (open) { build(n); n.hidden = false; }
  }
  function menuHtml(n) {
    const items = [['flower', 'Love Garden', () => UWB.garden.open()], ['mail', 'Mailbox', openMail], ['note', 'Fridge notes', openFridge], ['book', 'Our story', openStory], ['camera', 'Our photos', openPhotos], ['book', 'Scrapbook', () => UWB.scrapbook.open(shopApi)], ['gift', 'Surprise Mode', () => UWB.surprise.open(shopApi)], ['paw', dogNames, openPups], ['smile', 'Neighbours', () => UWB.townlife.openNeighbours(shopApi)], ['star', 'Events', () => UWB.events.openEvents()], ['map', 'Bloom Bikes', () => UWB.tripsui.openBikes(shopApi)], ['quest', "Today's activities", () => UWB.progress.openQuests()], ['coin', 'Bloom Coins', () => UWB.progress.openWallet()], ['pantry', 'Pantry', () => UWB.progress.openPantry()], ['heart', 'Our love', () => UWB.progress.openLove()], ['zoomIn', 'Zoom in', () => setZoom(zoomT * 1.25)], ['zoomOut', 'Zoom out', () => setZoom(zoomT / 1.25)]];
    n.innerHTML = '';
    items.forEach(([ic, label, f]) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = ICON(ic, 18); const s = document.createElement('span'); s.textContent = label; b.append(s); b.addEventListener('click', () => { n.hidden = true; f(); }); n.append(b); });
  }
  function emoteHtml(n) {
    n.innerHTML = '';
    [['heart', 'Love you'], ['wave', 'Hi!'], ['laugh', 'Hahaha'], ['sleepy', 'Sleepy...']].forEach(([ic, text]) => {
      const b = document.createElement('button'); b.type = 'button'; b.innerHTML = ICON(ic, 24); b.setAttribute('aria-label', text);
      b.addEventListener('click', () => { n.hidden = true; emote(ic, text); });
      n.append(b);
    });
  }
  function emote(ic, text) {
    bubble(home.me, text);
    if (ic === 'heart') hearts(headPos(home.me).x, headPos(home.me).y, 3);
    N.heart({ who: home.me.role, emote: ic, text });
  }
  function openBag() {
    const body = UWB.panel.open('Inventory');
    const items = [
      ['bone', 'Pup treats', `Walk up to ${dogNames} and press the interact button to pet them, or feed them at their bowl.`],
      ['ball', 'Tennis ball', 'It lives in the backyard. Walk up to it to throw it for Kotchie.'],
      ['flower', "Today's seed", UWB.garden && home.seedHint ? home.seedHint() : 'Plant it in the Love Garden.'],
      ['mail', 'Letters', `${home.letters.length} in the mailbox${unread() ? `, ${unread()} new` : ''}.`],
      ['cookie', 'Cookies', st.cookies ? `${st.cookies} fresh on the kitchen counter.` : 'Bake some in the kitchen oven.']
    ];
    const list = document.createElement('div');
    list.className = 'bag';
    items.forEach(([ic, name, note]) => {
      const row = document.createElement('div');
      row.className = 'bagrow';
      row.innerHTML = ICON(ic, 30);
      const t = document.createElement('div');
      const b = document.createElement('strong'); b.textContent = name;
      const p = document.createElement('span'); p.textContent = note;
      t.append(b, p); row.append(t); list.append(row);
    });
    body.append(list);
    const t = UWB.econ.totals();
    const stocked = Object.keys(UWB.econ.ITEMS).filter(k => t.items[k] > 0).map(k => `${UWB.econ.ITEMS[k].name} ${t.items[k]}`);
    const row = document.createElement('div'); row.className = 'bagrow';
    row.innerHTML = ICON('pantry', 30);
    const tx = document.createElement('div');
    const b = document.createElement('strong'); b.textContent = 'Pantry';
    const p = document.createElement('span'); p.textContent = stocked.length ? stocked.join(' · ') : 'Empty. Order groceries from the pantry.';
    const ob = document.createElement('button'); ob.type = 'button'; ob.className = 'ghost tiny'; ob.textContent = 'Open pantry'; ob.addEventListener('click', () => UWB.progress.openPantry());
    tx.append(b, p, ob); row.append(tx); list.prepend(row);
  }
  function openSettings() {
    const body = UWB.panel.open('Settings');
    const row = (label, f) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ghost wide'; b.textContent = label; b.addEventListener('click', () => { UWB.panel.close(); f(); }); body.append(b); };
    row('Zoom in', () => setZoom(zoomT * 1.25));
    row('Zoom out', () => setZoom(zoomT / 1.25));
    row('Reset camera', () => { setZoom(1); freeCam = false; });
    if (!UWB.me.locked()) row(`Switch player (playing as ${C.names[home.me.role]})`, () => { UWB.me.set(home.other); K.setScene(UWB.scenes.home); });
    row('Title screen', () => K.setScene(UWB.scenes.title));
    // graphics quality
    const G = UWB.gfx, gh = document.createElement('h4'); gh.textContent = 'Graphics'; body.append(gh);
    const chips = document.createElement('div'); chips.className = 'chips2';
    const note = document.createElement('p'); note.className = 'empty';
    const showNote = () => { const f = G.fps(); note.textContent = (G.choice() === 'auto' ? `Auto is using ${G.label(G.level())}` : `Using ${G.label(G.level())}`) + (f ? ` · about ${Math.round(f)} frames a second on this device.` : '.') + ' Lower levels calm the scenery animations and effects; nothing in the game is turned off.'; };
    G.LEVELS.forEach(l => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ghost tiny' + (G.choice() === l ? ' on' : ''); b.textContent = G.label(l); b.addEventListener('click', () => { G.set(l); chips.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); showNote(); cull(true); }); chips.append(b); });
    body.append(chips, note); showNote();
    if (UWB.account) UWB.account.settings(body, { say });
    const p = document.createElement('p');
    p.className = 'empty';
    p.textContent = 'WASD or arrow keys to walk, Shift to run, E to interact. Click or tap anywhere to walk there. Scroll or pinch to zoom.';
    body.append(p);
  }
  function updateHud() {
    const d = new Date();
    const nt = nightAmount() > 0.5, wk = home.weather === 'sun' && nt ? 'clear' : home.weather;
    if (ui.wx.dataset.k !== wk) {
      ui.wx.dataset.k = wk;
      ui.wx.innerHTML = ICON({ sun: 'sun', clear: 'night', cloud: 'cloud', rain: 'rain', petals: 'petals' }[wk], 20);
      ui.wx.title = { sun: 'Sunny', clear: 'Clear night', cloud: 'Cloudy', rain: 'Rainy', petals: 'Petal breeze' }[wk];
    }
    ui.clock.innerHTML = '' + `<b>${d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</b>`;
    const them = ui.hud.querySelector('.pt.them');
    if (them) { them.classList.toggle('online', !!home.partnerPeer); them.title = home.partnerLive ? `${C.names[home.other]} is home` : home.partnerPeer ? `${C.names[home.other]} is online` : `${C.names[home.other]} is away`; }
  }

  // ---------- joystick ----------
  function setupJoystick() {
    const j = ui.joy, knob = j.firstChild;
    let id = null, cx = 0, cy = 0;
    const R0 = 42;
    j.addEventListener('pointerdown', e => {
      id = e.pointerId; const r = j.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2;
      try { j.setPointerCapture(id); } catch (_) { /* fine */ } j.classList.add('on'); move(e); e.preventDefault(); e.stopPropagation();
    });
    const move = e => {
      if (e.pointerId !== id) return;
      let dx = e.clientX - cx, dy = e.clientY - cy; const m = Math.hypot(dx, dy);
      if (m > R0) { dx *= R0 / m; dy *= R0 / m; }
      knob.style.transform = `translate(${dx}px,${dy}px)`;
      joy = { x: dx / R0, y: dy / R0, on: true };
    };
    j.addEventListener('pointermove', move);
    const end = e => { if (e.pointerId !== id) return; id = null; joy = { x: 0, y: 0, on: false }; knob.style.transform = ''; j.classList.remove('on'); };
    resetJoy = () => { id = null; joy = { x: 0, y: 0, on: false }; knob.style.transform = ''; j.classList.remove('on'); };
    j.addEventListener('pointerup', end);
    j.addEventListener('pointercancel', end);
  }

  // ---------- world pointer: tap to walk, drag to look, pinch to zoom ----------
  function onDown(e) {
    if (!home || document.body.classList.contains('panel-open')) return;
    if (UWB.build.active && pointers.size === 0 && UWB.build.down(e, clientToWorld(e.clientX, e.clientY), e.target)) {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, build: true });
      try { svg.setPointerCapture(e.pointerId); } catch (_) { /* fine */ }
      e.preventDefault(); return;
    }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { svg.setPointerCapture(e.pointerId); } catch (_) { /* fine */ }
    if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: zoomT }; tapStart = null; }
    else if (pointers.size === 1) tapStart = { x: e.clientX, y: e.clientY, t: performance.now(), target: e.target, cam: [camX, camY], moved: false };
    e.preventDefault();
  }
  function onMove(e) {
    if (!pointers.has(e.pointerId)) return;
    if (pointers.get(e.pointerId).build) { UWB.build.move(e, clientToWorld(e.clientX, e.clientY)); return; }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pointers.size >= 2) { const [a, b] = [...pointers.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); setZoom(pinch.z * d / Math.max(10, pinch.d)); return; }
    if (tapStart) {
      const dx = e.clientX - tapStart.x, dy = e.clientY - tapStart.y;
      if (!tapStart.moved && Math.hypot(dx, dy) > 10) tapStart.moved = true;
      if (tapStart.moved) { freeCam = true; const s = baseZoom() * zoom; camX = tapStart.cam[0] - dx / s; camY = tapStart.cam[1] - dy / s; }
    }
  }
  function onUp(e) {
    if (!pointers.has(e.pointerId)) return;
    if (pointers.get(e.pointerId).build) { pointers.delete(e.pointerId); UWB.build.up(e); return; }
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    const t = tapStart;
    if (!t || pointers.size) return;
    tapStart = null;
    if (t.moved) return;
    handleTap(t.target, e.clientX, e.clientY);
  }
  function handleTap(target, cx, cy) {
    const me = home.me;
    if (UWB.build.active) { UWB.build.tap(target, clientToWorld(cx, cy)); return; }
    freeCam = false;
    const bloom = target.closest && target.closest('[data-bloom]');
    if (bloom) { const id = bloom.getAttribute('data-bloom'); wakeIfNeeded(me); walkTo(me, SPOT.garden.x, SPOT.garden.y, () => UWB.garden.read(id)); return; }
    const ag = target.closest && target.closest('.iso-actor');
    if (ag) {
      if (ag === home.partner.g) { approachPartner(); return; }
      const i = home.dogs.findIndex(d => d.g === ag);
      if (i >= 0) { const d = home.dogs[i]; wakeIfNeeded(me); walkTo(me, d.x + 0.6, d.y + 0.5, () => petDog(i)); return; }
      if (ag === me.g) { emote('wave', 'Hi!'); return; }
      const nb = (home.npcs || []).find(a => a.g === ag);
      if (nb) { wakeIfNeeded(me); walkTo(me, nb.x + 0.6, nb.y + 0.4, () => chat(nb)); return; }
    }
    const obj = target.closest && target.closest('[data-obj]');
    if (obj) {
      const tap = obj.getAttribute('data-obj');
      if (tap === 'bed' && home.partnerSleeping()) { approachPartner(); return; }
      approach(TAP_TO_ACT[tap] || tap);
      return;
    }
    const w = clientToWorld(cx, cy);
    wakeIfNeeded(me);
    if (walkTo(me, w.x, w.y)) {
      const p = P(w.x, w.y);
      const m = el(layer('fx'), `<g class="tapmark"><ellipse rx="14" ry="6" fill="none" stroke="#fff" stroke-width="2.4"/></g>`);
      m.setAttribute('transform', `translate(${p[0].toFixed(1)},${p[1].toFixed(1)})`);
      setTimeout(() => m.remove(), 650);
    }
  }
  function approachPartner() {
    const me = home.me, q = home.partner;
    wakeIfNeeded(me);
    const at = q.g.style.display === 'none' ? SPOT.bed : q;
    if (dist(me, at) < 1.6) return UWB.love.openWheel();
    walkTo(me, at.x + 0.6, at.y + 0.6, () => { faceTo(me, at.x, at.y); UWB.love.openWheel(); });
  }
  function onWheel(e) {
    if (!home || document.body.classList.contains('panel-open')) return;
    e.preventDefault();
    setZoom(zoomT * (e.deltaY < 0 ? 1.12 : 1 / 1.12));
  }
  const KEYMAP = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
  const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '');
  function onKey(e) {
    if (typing(e)) return;
    if (UWB.build.active) { if (UWB.build.key(e)) e.preventDefault(); keysDown.clear(); return; }
    if (document.body.classList.contains('fp-open')) { keysDown.clear(); return; }   // a first-person activity has the keys
    const down = e.type === 'keydown';
    if (KEYMAP[e.code]) { if (down && document.body.classList.contains('panel-open')) return; if (down) keysDown.add(KEYMAP[e.code]); else keysDown.delete(KEYMAP[e.code]); e.preventDefault(); }
    if (e.key === 'Shift') { if (down) keysDown.add('run'); else keysDown.delete('run'); }
    if (down && (e.key === '+' || e.key === '=')) setZoom(zoomT * 1.15);
    if (down && (e.key === '-' || e.key === '_')) setZoom(zoomT / 1.15);
  }
  let actAt = 0;
  function doAct() {
    if (document.body.classList.contains('panel-open') || document.body.classList.contains('fp-open') || home.busy) return;
    const t = performance.now(); if (t - actAt < 350) return; actAt = t;
    const n = home.current;
    if (n) { faceTowardAct(n); n.run(); }
  }

  // =====================================================================
  // Partner (live or napping)
  // =====================================================================
  function syncPartner() {
    if (!home) return;
    const others = N.others().filter(q => q.presence.who === home.other).sort((a, b) => b.updatedAt - a.updatedAt);
    const p = others[0] || null;
    home.partnerPeer = p;
    const live = !!(p && p.presence.area === 'home' && p.presence.iso && typeof p.presence.x === 'number');
    const q = home.partner;
    if (live) {
      const pr = p.presence;
      if (!home.partnerLive) { home.partnerLive = true; q.x = pr.x; q.y = pr.y; q.g.style.display = ''; say(`${C.names[home.other]} is home!`); }
      const nx = clamp(pr.x, 0, HS.BOUNDS.x1), ny = clamp(pr.y, 0, HS.BOUNDS.y1), t = performance.now();
      if (nx !== q.tx || ny !== q.ty || !pr.m) {
        // estimate their walking speed from the last two updates, so we can carry on smoothly between them
        const gap = q.sampleAt ? (t - q.sampleAt) / 1000 : 0;
        if (pr.m && gap > 0.03 && gap < 0.6 && q.tx != null) {
          let vx = (nx - q.tx) / gap, vy = (ny - q.ty) / gap; const sp = Math.hypot(vx, vy), cap = RUN * 2;
          if (sp > cap) { vx *= cap / sp; vy *= cap / sp; }
          q.vx = vx; q.vy = vy;
        } else if (!pr.m) { q.vx = 0; q.vy = 0; }
        q.tx = nx; q.ty = ny; q.sampleAt = t;
      }
      q.moving = !!pr.m; q.running = !!pr.r;
      if (typeof pr.d === 'string') { const [v, f] = pr.d.split(':'); if (['S', 'SE', 'E', 'NE', 'N'].includes(v)) q.view = { v, flip: f === '-1' ? -1 : 1 }; }
      if (pr.o != null && home.outfit[home.other] !== pr.o) home.outfit[home.other] = Number(pr.o) || 0;
      const sl = pr.st === 'sleep';
      q.remoteSleep = sl;
      q.bedUid = sl && typeof pr.b === 'string' && pr.b ? pr.b : null;
      q.g.style.display = sl ? 'none' : '';
      const seat = typeof pr.st === 'string' && pr.st.startsWith('sit:') ? pr.st.split(':') : null;
      if (seat && seatOf(seat[1])) { if (!q.sitting) sitDown(q, seat[1], Number(seat[2]) || 0); } else if (q.sitting) standUp(q);
    } else if (home.partnerLive) {
      home.partnerLive = false;
      say(`${C.names[home.other]} stepped out. They'll be napping when you come back.`);
      standUp(q);
      q.g.style.display = 'none';
    }
    updateSleepers();
  }

  // =====================================================================
  // The scene
  // =====================================================================
  const scene = {
    area: 'home',
    enter() {
      const role = UWB.me.get() || 'you';
      document.body.classList.add('iso');
      svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      $('patterns').innerHTML = A.defs;
      home = {
        iso: true, alive: true, busy: false, outfit: { you: 0, her: 0 }, outfitDoc: { you: {}, her: {} }, pj: { you: false, her: false }, morning: null, misc: {}, letters: [], fridge: [], weather: todayWeather(), night: -1,
        other: UWB.me.other(role), partnerLive: false, partnerPeer: null, npcAwakeUntil: 0, current: null, unsubs: []
      };
      Object.assign(st, { bedPose: 'back', blanketThief: null, movie: null, sleepers: [null, null], tv: false, cookies: 0, bowlFull: false, mailFlag: false, notes: 0, vase: [] });
      // the floor and back walls, then everything that gets depth-sorted
      HS.setOptions(UWB.build.data.struct);
      layer('bg').innerHTML = `<g id="floorG">${HS.floorSVG(UWB.build.data.rooms)}</g>`;
      groundBits = null; cullAt = null;
      pieces = []; flowerNodes = []; hiddenIds.clear();
      buildPieces();
      // people and pups
      const me = makeActor('person'); me.role = role;
      const saved = (() => { try { return JSON.parse(ls.get('uwb.iso.pos') || 'null'); } catch (e) { return null; } })();
      const start = saved && freeAt(saved.x, saved.y) ? saved : SPOT.start;
      me.x = start.x; me.y = start.y;
      const q = makeActor('person'); q.role = home.other; q.x = SPOT.bed.x + 0.5; q.y = SPOT.bed.y; q.g.style.display = 'none';
      home.me = me; home.partner = q;
      home.partnerLook = () => lookFor(home.other);
      home.partnerSleeping = () => (home.partnerLive ? !!q.remoteSleep : q.g.style.display === 'none');
      home.dogs = C.dogs.map((d, i) => { const a = makeActor('dog', d); a.i = i; a.x = 9 + i; a.y = 4.4 + i * 0.4; a.state = 'idle'; a.t = 0; return a; });
      makeBall();
      makeButterflies();
      birds = []; birdT = 4;
      makeNpcs(); home.nav = null;
      startTraffic();
      UWB.shops.start();
      makeDucks(); home.pupDocs = {}; home.photos = []; home.leashEl = null; st.picked = [];
      UWB.florist.start(shopApi);
      UWB.townlife.start(shopApi);
      UWB.tripsui.start(shopApi); home.evKey = UWB.events.key(); st.trip = {};
      UWB.biz.start(shopApi); UWB.homes.start(shopApi); UWB.scrapbook.start(shopApi); UWB.surprise.start(shopApi);
      M.start(); home.unsubs.push(M.onCart(() => { if (home) { drawCarry(); updateMartChip(); } }));
      { const ar = document.createElement('div'); ar.id = 'navArrow'; ar.hidden = true; ar.innerHTML = '<svg viewBox="-12 -12 24 24" width="34" height="34"><path d="M10,0 L-8,-9 L-4,0 L-8,9Z" fill="#ffd27f" stroke="#6b5878" stroke-width="1.6"/></svg>'; stage.append(ar); }
      buildSky();
      makePuddles();
      // what love.js and garden.js need
      home.you = me;
      home.heartsAtMe = n => { const h = headPos(home.me); hearts(h.x, h.y, n); };
      home.vase = () => { const v = home.misc.vase || {}; return { flowers: (v.flowers || []).filter(c => C.home.seedColors.includes(c)), total: Number(v.total) || 0 }; };
      home.locked = () => document.body.classList.contains('panel-open') || home.busy;
      home.noWrite = noWrite;
      home.wake = a => wakeIfNeeded(a);
      home.onBlooms = list => renderFlowers(list);
      home.bloomArrived = b => { const i = UWB.garden.list().indexOf(b); void i; };
      home.seedHint = () => 'Your seed for today is waiting in the Love Garden.';
      Object.defineProperty(home, 'me_role', { get: () => role });
      // love.js reads home.me as a role string; give it a view of this home
      const loveHome = Object.create(home);
      Object.defineProperty(loveHome, 'me', { get: () => role });
      Object.defineProperty(loveHome, 'other', { get: () => home.other });
      Object.defineProperty(loveHome, 'partnerLive', { get: () => home.partnerLive });
      UWB.love.custom = Love;
      UWB.love.enter(loveHome);
      const gardenHome = Object.create(home);
      Object.defineProperty(gardenHome, 'me', { get: () => role });
      Object.defineProperty(gardenHome, 'other', { get: () => home.other });
      UWB.garden.enter(gardenHome);
      // HUD and input
      ['whud', 'pad', 'act', 'rooms', 'hud'].forEach(id => { const n = $(id); if (n) n.hidden = true; });
      buildHud();
      floatIcon = el(layer('fx'), '', 'float-icon');
      svg.addEventListener('pointerdown', onDown);
      addEventListener('pointermove', onMove);
      addEventListener('pointerup', onUp);
      addEventListener('pointercancel', onUp);
      svg.addEventListener('wheel', onWheel, { passive: false });
      addEventListener('keydown', onKey);
      addEventListener('keyup', onKey);
      // switching apps, locking the phone or a call: let go of every key, the joystick and any touch in progress
      this.onBlur = () => { keysDown.clear(); resetJoy(); pointers.clear(); pinch = null; tapStart = null; if (UWB.build.active && UWB.build.cancelDrag) UWB.build.cancelDrag(); };
      this.onVis = () => { if (document.hidden) { this.onBlur(); if (home) ls.set('uwb.iso.pos', JSON.stringify({ x: Math.round(home.me.x * 100) / 100, y: Math.round(home.me.y * 100) / 100 })); } else measureStage(); };
      addEventListener('blur', this.onBlur);
      document.addEventListener('visibilitychange', this.onVis);
      addEventListener('pagehide', this.onVis);
      // shared data
      S.ready.then(() => {
        if (!home || !home.alive) return;
        const H = home;
        H.unsubs.push(S.watch('misc', rows => { H.misc = Object.fromEntries(rows.map(r => [r.id, r])); const fed = Number((H.misc.dogs || {}).fedAt) || 0; const full = now() - fed < 3600e3; if (full !== st.bowlFull) { st.bowlFull = full; refreshPiece('bowl'); } const lit = !!(H.misc.tree && H.misc.tree.day === UWB.trips.day()); if (lit !== !!st.treeLit) { st.treeLit = lit; refreshPiece('evTree'); } refreshFlags(); }));
        H.unsubs.push(S.watch('letters', rows => {
          H.letters = rows.filter(r => typeof r.text === 'string' && (r.from === 'you' || r.from === 'her') && typeof r.at === 'number').sort((a, b) => b.at - a.at);
          refreshFlags();
          if (H.mailList && H.mailList.isConnected) noteList(H.mailList, H.letters.slice(0, 60), 'No letters yet. Write the first one.');
        }));
        H.unsubs.push(S.watch('pups', rows => { H.pupDocs = {}; rows.forEach(r => { if (r.id === '0' || r.id === '1') H.pupDocs[r.id] = r; }); }));
        H.unsubs.push(S.watch('photos', rows => { H.photos = rows.filter(r => r && typeof r.at === 'number' && Array.isArray(r.who) && r.looks).sort((a, b) => b.at - a.at); }));
        H.unsubs.push(S.watch('fridge', rows => {
          H.fridge = rows.filter(r => typeof r.text === 'string' && (r.from === 'you' || r.from === 'her') && typeof r.at === 'number').sort((a, b) => a.at - b.at).slice(-30);
          refreshFlags();
          if (H.fridgeList && H.fridgeList.isConnected) noteList(H.fridgeList, H.fridge.slice().reverse(), 'The fridge is empty. Leave the first note.');
        }));
        // One-time welcome gift, carrying over progress made before Bloom Coins existed.
        setTimeout(() => {
          if (!home || !home.alive || !UWB.econ.loaded() || S.readOnly()) return;
          const blooms = UWB.garden && UWB.garden.list ? UWB.garden.list().length : 0;
          const loveN = (UWB.love.inbox.you || []).length + (UWB.love.inbox.her || []).length;
          UWB.econ.ensureStart({ coins: blooms * 10 + H.letters.length * 5 + H.fridge.length * 2, love: blooms * 15 + H.letters.length * 10 + loveN * 5 + H.fridge.length * 3, xp: blooms * 8 + H.letters.length * 4 + H.fridge.length * 2 });
        }, 4500);
        H.unsubs.push(S.watch('outfits', rows => { rows.forEach(r => { if (r.id === 'you' || r.id === 'her') { H.outfitDoc[r.id] = r; H.outfit[r.id] = Number.isInteger(r.i) ? r.i : 0; H.pj[r.id] = !!r.pj; } }); updateSleepers(); if (home === H) refreshPortraits(); }));
        H.unsubs.push(S.watchDoc('morning/' + role, m => {
          H.morning = m && typeof m.text === 'string' ? m : null;
          if (H.morning && H.morning.at > (Number(ls.get('uwb.morningSeen.' + role)) || 0) && !H.morningShown) { H.morningShown = true; setTimeout(() => { if (home === H && H.me.state !== 'sleep') morningTransition(); }, 2500); }
        }));
      });
      home.unsubs.push(N.onPeers(syncPartner));
      home.unsubs.push(N.onHeart(m => {
        if (m.sameTab || !m.data || m.data.who !== home.other) return;
        const txt = typeof m.data.text === 'string' ? m.data.text.slice(0, 80) : 'Love you';
        if (home.partnerLive) { bubble(home.partner, txt); hearts(headPos(home.partner).x, headPos(home.partner).y, 2); }
        say(`${C.names[home.other]}: ${txt}`);
      }));
      updateSleepers();
      updateLighting(true);
      UWB.build.attach(buildApi());
      zoom = zoomT = 1; freeCam = false;
      applyCamera(0, true);
      this.t = 0; this.saveT = 0; this.hudT = 0;
      if (!ls.get('uwb.isoTip')) { ls.set('uwb.isoTip', '1'); setTimeout(() => home && say('Welcome home! Walk with WASD, the arrows, the joystick, or by tapping anywhere.'), 600); }
    },

    exit() {
      if (!home) return;
      if (UWB.martfp && UWB.martfp.isOpen()) UWB.martfp.close('scene');
      ls.set('uwb.iso.pos', JSON.stringify({ x: home.me.x, y: home.me.y }));
      home.alive = false;
      home.unsubs.forEach(u => u());
      if (movie) endMovie(true);
      UWB.build.detach();
      { const ar = $('navArrow'); if (ar) ar.remove(); const mc = $('martChip'); if (mc) mc.remove(); }
      svg.classList.remove('curtains-closed', 'moonlit');
      UWB.love.exit(); UWB.love.custom = null;
      UWB.florist.stop();
      UWB.townlife.stop();
      UWB.tripsui.stop(); UWB.biz.stop(); UWB.homes.stop(); UWB.scrapbook.stop(); UWB.surprise.stop();
      UWB.progress.unmount();
      UWB.garden.exit();
      svg.removeEventListener('pointerdown', onDown);
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerup', onUp);
      removeEventListener('pointercancel', onUp);
      svg.removeEventListener('wheel', onWheel);
      removeEventListener('keydown', onKey);
      removeEventListener('keyup', onKey);
      removeEventListener('blur', this.onBlur);
      document.removeEventListener('visibilitychange', this.onVis);
      removeEventListener('pagehide', this.onVis);
      if (ui.hud) ui.hud.remove();
      UWB.panel.close();
      document.body.classList.remove('iso');
      svg.classList.remove('is-night', 'lights-on');
      svg.setAttribute('viewBox', '0 0 800 450');
      svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
      keysDown.clear(); pointers.clear(); order = []; ball = null; butterflies = [];
      if (UWB.sky) UWB.sky.unmount(); document.body.classList.remove('sky-out');
      if (UWB.street) UWB.street.stop(); (home.cyclists || []).forEach(a => a.g.remove()); home.cyclists = [];
      home = null;
    },

    act() { if (home) doAct(); },

    update(dt) {
      if (!home) return;
      this.t += dt;
      const me = home.me, q = home.partner;
      const locked = document.body.classList.contains('panel-open') || document.body.classList.contains('fp-open');

      // ---- my movement ----
      let ix = 0, iy = 0;
      if (!locked) {
        if (keysDown.has('r')) ix += 1; if (keysDown.has('l')) ix -= 1;
        if (keysDown.has('d')) iy += 1; if (keysDown.has('u')) iy -= 1;
        if (joy.on && Math.hypot(joy.x, joy.y) > 0.15) { ix = joy.x; iy = joy.y; }
      }
      const inputMag = Math.min(1, Math.hypot(ix, iy));
      if (inputMag > 0.01) {
        freeCam = false;
        if (me.follow) me.follow = null;
        if (me.path) { me.path = null; me.onArrive = null; }
        wakeIfNeeded(me);
        if (home.busy) home.busy = false;
        // screen direction -> world direction
        let wx = ix / 2 + iy, wy = iy - ix / 2;
        const m = Math.hypot(wx, wy) || 1; wx /= m; wy /= m;
        const run = keysDown.has('run') || (joy.on && Math.hypot(joy.x, joy.y) > 0.92);
        const sp = (run ? RUN : WALK) * (joy.on ? Math.max(0.45, inputMag) : 1) * (me.bike ? 1.8 : 1);
        stepActor(me, wx * sp * dt, wy * sp * dt);
        me.view = I.viewFor(ix, iy, me.view);
        me.moving = true; me.running = run;
      } else if (me.path) {
        followPath(me, dt, (me.running ? RUN : WALK) * (me.bike ? 1.8 : 1));
      } else if (me.follow && me.follow.leader) {
        if (now() > me.follow.until || (me.follow.leader === q && !home.partnerLive && q.g.style.display === 'none')) { me.follow = null; me.moving = false; }
        else followLeader(me, dt);
      } else me.moving = false;
      if (me.ride && !me.ride.g) me.ride = null;
      if (me.ride) { me.x = me.ride.x - 0.08; me.y = me.ride.y - 0.08; me.view = me.ride.view; me.moving = false; }

      // ---- partner ----
      if (home.partnerLive) {
        if (!q.sitting && !q.ride) {
          // aim where they are now (last update plus how far they've walked since), not where they were
          const age = q.moving && q.sampleAt ? Math.min(0.3, (performance.now() - q.sampleAt) / 1000) : 0;
          const ax = q.tx + (q.vx || 0) * age, ay = q.ty + (q.vy || 0) * age;
          if (Math.hypot(ax - q.x, ay - q.y) > 6) { q.x = ax; q.y = ay; }
          else { const k = Math.min(1, dt * 12); q.x += (ax - q.x) * k; q.y += (ay - q.y) * k; }
        }
      } else if (q.g.style.display !== 'none') {
        if (q.ride) { q.x = q.ride.x - 0.08; q.y = q.ride.y - 0.08; q.view = q.ride.view; }
        else if (q.follow && q.follow.leader) { if (now() > q.follow.until) q.follow = null; else followLeader(q, dt); }
        else if (q.path) followPath(q, dt, WALK * 0.9);
        else if (!q.sitting && now() > home.npcAwakeUntil && !home.busy) {
          // back to bed for a nap
          if (!q.napping) {
            q.napping = true;
            const mh = UWB.homes.mainId(), inMain = mh && UWB.shops.insideId(q) === 'home_' + mh, bed = inMain ? UWB.homes.wakeSpot(mh) : { x: SPOT.bed.x + 0.3, y: SPOT.bed.y };
            const nap = () => { q.napping = false; q.g.style.display = 'none'; q.state = 'sleep'; q.bedUid = null; updateSleepers(); };
            if (!walkTo(q, bed.x, bed.y, nap)) nap();
          }
        } else q.moving = false;
      }
      if (q.sitting && !home.partnerLive && now() > home.npcAwakeUntil + 20000) standUp(q);

      // ---- doors swing open when someone comes close ----
      HS.DOORS.forEach(d => {
        const c = d.axis === 'y' ? { x: (d.from + d.to) / 2, y: d.at } : { x: d.at, y: (d.from + d.to) / 2 };
        const near = [me, q, ...home.dogs].some(a => a.g.style.display !== 'none' && dist(a, c) < 1.3);
        if (near !== !!d.open) { d.open = near; const pc = pieceById['door-' + d.id]; if (pc) pc.el.innerHTML = HS.F.door(d.id, near); }
      });

      // ---- pups, ball, butterflies ----
      home.dogs.forEach(d => updateDog(d, dt));
      updateBall(dt);
      updateDucks(dt);
      updateWalk();
      home.pickT = (home.pickT || 0) + dt; if (home.pickT > 4) { home.pickT = 0; updatePicked(); updateTrip(); home.bizT = (home.bizT || 0) + 1; if (home.bizT % 15 === 0) UWB.biz.tick(); const ek = UWB.events.key(); if (home.evKey && ek !== home.evKey) { buildPieces(); if (UWB.garden.list) renderFlowers(UWB.garden.list()); updateSleepers(true); } home.evKey = ek; }
      UWB.tripsui.updateBoat(dt, shopApi);
      if (!home.partnerLive && UWB.trips.destAt(home.me) && home.partner.g.style.display !== 'none') { home.npcAwakeUntil = Math.max(home.npcAwakeUntil || 0, now() + 20000); if (home.partner.napping) { home.partner.napping = false; home.partner.path = null; } }
      UWB.events.fireworks(shopApi);
      home.supT = (home.supT || 0) + dt; if (home.supT > 0.5) { home.supT = 0; if (T.inProperty(home.me.x, home.me.y)) UWB.surprise.check(home.me); }
      if (home.me.bike && (T.inProperty(home.me.x, home.me.y) || areaOf(home.me))) setRiding(false);
      updateButterflies(this.t);
      updateBirds(dt);
      updateNpcs(dt);
      updateTraffic(dt);
      if (me.cart && me._flip !== me.view.flip) { me._flip = me.view.flip; drawCarry(); }
      if (me.bags && T.inProperty(me.x, me.y)) { me.bags = false; drawCarry(); say('Groceries put away in the fridge and pantry.'); }
      updateTownState();
      if (UWB.sky) { const d = new Date(); UWB.sky.update(stage, { outdoors: outdoorsAt(me), weather: home.weather, hour: d.getHours() + d.getMinutes() / 60 }); }
      updateNav();

      // ---- walls fade when they hide someone ----
      pieces.forEach(p => {
        if (p.kind !== 'wall') return;
        const hide = [me, q].some(a => a.g.style.display !== 'none' && (p.axis === 'x'
          ? a.x < p.at && a.x > p.at - 2.6 && a.y > p.y0 - 2.4 && a.y < p.y1 + 0.8
          : a.y < p.at && a.y > p.at - 2.6 && a.x > p.x0 - 0.8 && a.x < p.x1 + 2.4));
        if (hide !== !!p.faded) { p.faded = hide; p.el.classList.toggle('fade', hide); }
      });

      drawActor(me);
      if (q.g.style.display !== 'none') drawActor(q);
      (home.npcs || []).concat(home.npcPets || [], home.cyclists || []).forEach(a => { if (a.g.style.display !== 'none') drawActor(a); });
      sortScene();
      applyCamera(dt);

      // ---- what's nearby ----
      const n = locked ? null : nearest();
      home.current = n;
      const key = n ? n.id + n.label : '';
      if (key !== home.curKey) {
        home.curKey = key;
        ui.act.disabled = !n;
        ui.act.innerHTML = n ? ICON(n.icon, 30) : ICON('heart', 30);
        ui.label.textContent = n ? n.label : '';
        ui.act.setAttribute('aria-label', n ? n.label : 'Nothing nearby');
        floatIcon.innerHTML = n ? `<g class="fi"><circle r="15" fill="#fff8f2" stroke="#d9c6e6" stroke-width="1.5"/><g transform="scale(.9)">${UWB.icons.raw[n.icon] || ''}</g></g>` : '';
      }
      if (n) {
        const at = n.actor && n.actor.g.style.display !== 'none' ? headPos(n.actor, 136) : (() => { const p = P(n.at.x, n.at.y, n.id === 'partner' ? 70 : 96); return { x: p[0], y: p[1] }; })();
        floatIcon.setAttribute('transform', `translate(${at.x.toFixed(1)},${at.y.toFixed(1)})`);
      }

      // ---- share where I am ----
      N.presence({ who: me.role, area: 'home', iso: 1, x: Math.round(me.x * 100) / 100, y: Math.round(me.y * 100) / 100, d: `${me.view.v}:${me.view.flip}`, m: me.moving ? 1 : 0, r: me.running ? 1 : 0, b: me.state === 'sleep' && me.bedUid ? String(me.bedUid) : '', st: me.state === 'sleep' ? 'sleep' : me.sitting ? `sit:${me.sitting.kind}:${me.sitting.i}` : '', o: home.outfit[me.role] || 0 });

      this.saveT += dt; this.hudT -= dt;
      if (this.saveT > 3) { this.saveT = 0; ls.set('uwb.iso.pos', JSON.stringify({ x: Math.round(me.x * 100) / 100, y: Math.round(me.y * 100) / 100 })); }
      if (this.hudT <= 0) { this.hudT = 1; updateHud(); updateLighting(); refreshFlags(); }
    }
  };

  function followLeader(a, dt) {
    const L = a.follow.leader;
    const back = 0.75;
    const tx = L.x - 0.35, ty = L.y + back * 0.6;
    const d = Math.hypot(tx - a.x, ty - a.y);
    if (d > 0.25) {
      const s = Math.min(d, (d > 2 ? RUN : WALK) * dt);
      const ox = a.x, oy = a.y;
      if (!stepActor(a, (tx - a.x) / d * s, (ty - a.y) / d * s)) { a.x += (tx - a.x) / d * s; a.y += (ty - a.y) / d * s; }
      const pa = P(ox, oy), pb = P(a.x, a.y);
      a.view = I.viewFor(pb[0] - pa[0], pb[1] - pa[1], a.view);
      a.moving = true;
    } else { a.moving = false; a.view = L.view; }
    if (a.follow.hands && Math.random() < dt * 0.5) { const h = headPos(a, 50), h2 = headPos(L, 50); hearts((h.x + h2.x) / 2, (h.y + h2.y) / 2, 1); }
  }

  UWB.scenes = Object.assign(UWB.scenes || {}, { home: scene });
  UWB.isoDebug = { cullInfo: () => ({ bits: groundBits ? groundBits.length : null, off: groundBits ? groundBits.filter(g => g.off).length : 0, view, sample: groundBits ? groundBits.slice(0, 3).map(g => g.b.map(Math.round)) : null }), findPath, freeAt, joinQueue, queueSpot, get home() { return home; }, get grid() { return grid; }, setZoom, get zoom() { return zoomT; }, sortScene, enterStore: () => enterStore(), api: shopApi, sitHere: (k, t) => sitHere(k, t), sitDown: (a, k, i) => sitDown(a, k, i), goSleep: a => goSleep(a), wake: a => wake(a), fade: f => fade(f), get push() { return push; }, setWeather: w => { home.weather = w; makePuddles(); } };
}
