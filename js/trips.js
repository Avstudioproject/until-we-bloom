// Phase 7: getting around and going further.
// Petal Train Station at the south end of Main Street, Bloom Bikes in Buttercup Park, and four places to visit by train:
// Peach Beach, Whispering Lake, Strawberry Farm and Starlight Carnival (open in the evening).
UWB.trips = (() => {
  const I = UWB.iso, E = UWB.econ, T = UWB.town, HS = UWB.house;
  const { P, pt, poly, box, shade } = I;
  const OUT = I.OUT;
  const f1 = n => n.toFixed(1);
  const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const rect = (x0, y0, x1, y1, fill, extra = 'stroke-opacity="0"') => poly([pt(x0, y0), pt(x1, y0), pt(x1, y1), pt(x0, y1)], fill, extra);
  const ell = (cx, cy, rw, rh, fill, extra = '') => { const ps = []; for (let i = 0; i < 32; i++) { const t = i / 32 * Math.PI * 2; ps.push(pt(cx + Math.cos(t) * rw, cy + Math.sin(t) * rh)); } return `<path d="M${ps.join(' L')}Z" fill="${fill}" ${extra}/>`; };
  const at = (x, y, z, inner) => { const p = P(x, y, z); return `<g transform="translate(${f1(p[0])},${f1(p[1])})">${inner}</g>`; };
  const tree = (x, y, c, h = 58) => box(x - 0.12, y - 0.12, x + 0.12, y + 0.12, 0, h, '#b08a6a') + at(x, y, h + 2, `<g class="leafy"><circle cx="-18" cy="-4" r="22" fill="${c}" stroke="${OUT}" stroke-width="1.4"/><circle cx="16" cy="-6" r="21" fill="${c}" stroke="${OUT}" stroke-width="1.4"/><circle cy="-24" r="24" fill="${c}" stroke="${OUT}" stroke-width="1.4"/></g>`);
  const palm = (x, y) => box(x - 0.08, y - 0.08, x + 0.08, y + 0.08, 0, 92, '#c9a27a') + at(x, y, 96, `<g class="leafy">${[-60, -20, 20, 60, 100, 140].map(a => `<path d="M0,0 Q${f1(Math.cos(a * Math.PI / 180) * 20)},${f1(Math.sin(a * Math.PI / 180) * 10 - 16)} ${f1(Math.cos(a * Math.PI / 180) * 38)},${f1(Math.sin(a * Math.PI / 180) * 18 + 4)}" fill="none" stroke="#6fbf7f" stroke-width="7" stroke-linecap="round"/>`).join('')}<circle r="4" fill="#9a6b4a"/></g>`);
  const sign = (x, y, text, col = '#fff8f2') => box(x - 0.05, y - 0.05, x + 0.05, y + 0.05, 0, 40, '#b08a6a') + at(x, y, 46, `<rect x="${-text.length * 3.6 - 10}" y="-12" width="${text.length * 7.2 + 20}" height="22" rx="8" fill="${col}" stroke="${OUT}" stroke-width="1.3"/><text y="4" text-anchor="middle" font-size="11.5" font-weight="800" fill="#6b5878" font-family="Fredoka,Nunito,sans-serif">${text}</text>`);

  // =====================================================================
  // Petal Train Station (town, south end of Main Street)
  // =====================================================================
  const STATION = { plaza: [12.6, 84, 44, 88.4], platform: [6, 88.4, 40, 89.8], tracks: [0, 89.8, 44, 92.6], board: { x: 24.0, y: 89.0 }, arrive: { x: 24.0, y: 87.6 } };
  T.TOWN_EXTRA = [[0, 84, 44, 89.8]];
  HS.WALKABLE.push(...T.TOWN_EXTRA);
  HS.BOUNDS.y1 = Math.max(HS.BOUNDS.y1, 96);
  function stationGround() {
    let s = rect(...STATION.plaza, '#f1e7df', `stroke="#e3d6dc" stroke-width="1"`) + rect(0.4, 84, 12.6, 88.4, '#d2ecc8');
    for (let x = 13.8; x < 44; x += 1.2) s += `<path d="M${pt(x, 84)} L${pt(x, 88.4)}" stroke="#e8dcd6" stroke-width="1"/>`;
    s += rect(...STATION.platform, '#e9e2ef', `stroke="${OUT}" stroke-width="1"`) + rect(6, 89.5, 40, 89.8, '#ffd27f');
    s += rect(...STATION.tracks, '#cdbfb2');
    for (let x = 0.3; x < 44; x += 0.7) s += rect(x, 90.2, x + 0.25, 92.2, '#a98b74');
    s += `<path d="M${pt(0, 90.7)} L${pt(44, 90.7)} M${pt(0, 91.7)} L${pt(44, 91.7)}" stroke="#8d97ad" stroke-width="2.4"/>`;
    s += rect(0, 92.6, 44, 96, '#cfe9c5');
    return s;
  }
  function trainSVG(x0, x1, y) {
    let s = '';
    const cars = [[x0, x0 + 7, '#f7a8c4'], [x0 + 7.4, x0 + 14.4, '#fff3dc'], [x0 + 14.8, x0 + 21.8, '#c7b3f0']];
    cars.forEach(([a, b, c], k) => {
      s += box(a, y, b, y + 1.6, 6, 58, c, { top: shade(c, -0.08) });
      for (let w = a + 0.6; w < b - 0.6; w += 1.3) s += poly([pt(w, y + 1.61, 30), pt(w + 0.8, y + 1.61, 30), pt(w + 0.8, y + 1.61, 52), pt(w, y + 1.61, 52)], '#dff3fb', `stroke="${OUT}" stroke-width="1"`);
      if (!k) s += poly([pt(a + 0.2, y + 1.61, 54), pt(a + 2.2, y + 1.61, 54), pt(a + 2.2, y + 1.61, 62), pt(a + 0.2, y + 1.61, 62)], '#fff8f2') + at(a + 1.2, y + 1.62, 58, '<text text-anchor="middle" font-size="7" font-weight="800" fill="#c9475f">PETAL EXPRESS</text>');
    });
    return s;
  }
  function stationPieces(out) {
    const add = (id, x0, y0, x1, y1, svg, o = {}) => out.push(Object.assign({ id, x0, y0, x1, y1, svg, kind: 'town' }, o));
    // canopy on posts
    let c = '';
    [[16, 88.6], [32, 88.6], [16, 89.5], [32, 89.5]].forEach(([x, y]) => { c += box(x - 0.08, y - 0.08, x + 0.08, y + 0.08, 0, 96, '#fffaf4'); });
    c += box(15.6, 88.4, 32.4, 89.8, 96, 8, '#f7a8c4', { top: '#f9bdd2' });
    add('stCanopy', 15.6, 88.5, 32.4, 89.7, c);
    add('stKiosk', 22.6, 88.45, 23.4, 88.95, box(22.6, 88.45, 23.4, 88.95, 0, 56, '#c7b3f0', { top: '#b3a0e0' }) + poly([pt(22.7, 88.96, 30), pt(23.3, 88.96, 30), pt(23.3, 88.96, 48), pt(22.7, 88.96, 48)], '#dff3fb'), { block: true, tap: 'station' });
    add('stClock', 27.9, 88.5, 28.1, 88.7, box(27.9, 88.5, 28.1, 88.7, 0, 70, '#8d7aa8') + at(28, 88.6, 82, '<circle r="9" fill="#fff" stroke="#6b5878" stroke-width="1.6"/><path d="M0,0 V-6 M0,0 L4,2" stroke="#6b5878" stroke-width="1.4"/>'), { block: true });
    add('stTrain', 9, 90.0, 31, 91.8, trainSVG(9, 31, 90.1), { block: true, tap: 'station' });
    add('stSign', 34.6, 86.0, 34.8, 86.2, sign(34.7, 86.1, 'Petal Train Station'), { block: true });
    [[19, 88.6], [26, 88.6]].forEach(([x, y], i) => add('stBench' + i, x - 0.75, y, x + 0.75, y + 0.45, box(x - 0.75, y, x + 0.75, y + 0.45, 0, 18, '#e9c39b', { top: '#f3d6b8' }) + box(x - 0.75, y, x + 0.75, y + 0.08, 18, 18, '#e9c39b'), { block: true }));
  }

  // =====================================================================
  // Destinations
  // =====================================================================
  const DEST = {
    beach: { name: 'Peach Beach', R: { x0: 268, y0: 0, x1: 296, y1: 18 }, walk: [[275.6, 0, 296, 18]], arrive: { x: 293.6, y: 9.6 }, home: { x: 294.8, y: 10.4 }, icon: 'wave', note: 'Sand, waves, seashells, ice cream and sunsets.', fare: 20 },
    lake: { name: 'Whispering Lake', R: { x0: 302, y0: 78, x1: 330, y1: 96 }, walk: [[302, 78, 330, 96]], arrive: { x: 327.6, y: 87.6 }, home: { x: 328.8, y: 88.4 }, icon: 'moon', note: 'A rowboat for two, fishing from the dock and a campfire.', fare: 20 },
    farm: { name: 'Strawberry Farm', R: { x0: 340, y0: 28, x1: 368, y1: 46 }, walk: [[340, 28, 368, 46]], arrive: { x: 365.6, y: 37.6 }, home: { x: 366.8, y: 38.4 }, icon: 'basket', note: 'Pick strawberries, meet the animals, fresh things at the farm stand.', fare: 16 },
    carnival: { name: 'Starlight Carnival', R: { x0: 390, y0: 78, x1: 418, y1: 96 }, walk: [[390, 78, 418, 96]], arrive: { x: 415.6, y: 87.6 }, home: { x: 416.8, y: 88.4 }, icon: 'star', note: 'Ferris wheel, carousel, ring toss and cotton candy. Open 4 pm to 11 pm.', fare: 24, hours: [16, 23] }
  };
  const LATER = ['Evergreen Mountains', 'Camping grounds', 'Botanical Gardens', 'Cloudberry Mall', 'Amusement park', 'Shopping district'];
  Object.values(DEST).forEach(d => d.walk.forEach(w => HS.WALKABLE.push(w)));
  HS.BOUNDS.x1 = Math.max(HS.BOUNDS.x1, 420);
  const destAt = p => p && Object.keys(DEST).find(k => { const R = DEST[k].R; return p.x >= R.x0 - 0.5 && p.x <= R.x1 + 0.5 && p.y >= R.y0 - 0.5 && p.y <= R.y1 + 0.5; }) || null;
  const isOpen = (id, d = new Date()) => { const h = DEST[id].hours; if (!h) return true; const hr = d.getHours(); return hr >= h[0] && hr < h[1]; };

  // ---------- Peach Beach ----------
  const BEACH = { shells: [[276.6, 2.0], [276.9, 5.2], [276.5, 8.4], [277.0, 12.0], [276.6, 15.0], [277.2, 17.0]], castle: { x: 281.0, y: 9.0 }, cart: { x: 289.6, y: 3.0 }, towels: [[283.4, 5.4], [285.8, 12.2]], wade: { x: 276.2, y: 10.4 } };
  function beachGround(R) {
    let s = rect(R.x0 - 8, R.y0 - 6, 275.6, R.y1 + 6, '#9fd3ee') + rect(275.6, R.y0 - 6, R.x1 + 6, R.y1 + 6, '#f7e3bf');
    s += rect(274.6, R.y0 - 6, 275.9, R.y1 + 6, '#bfe6f5', 'opacity=".8" stroke-opacity="0"') + rect(275.9, R.y0 - 6, 276.6, R.y1 + 6, '#eed1a6');
    for (let k = 0; k < 7; k++) s += `<path class="waves w${k % 3}" d="M${pt(270 + k * 0.7, R.y0 - 4)} L${pt(270 + k * 0.7, R.y1 + 4)}" stroke="#ffffff" stroke-width="2" stroke-dasharray="18 26" opacity=".7"/>`;
    for (let i = 0; i < 40; i++) { const x = 277 + ((i * 37) % 180) / 10, y = 0.5 + ((i * 53) % 170) / 10; s += at(x, y, 0, `<circle r="${1 + (i % 3) * 0.5}" fill="#e8cf9c"/>`); }
    // boardwalk to the little station
    s += rect(292.0, 8.6, 296, 11.2, '#e9c39b', `stroke="${OUT}" stroke-width=".8"`);
    for (let x = 292.4; x < 296; x += 0.5) s += `<path d="M${pt(x, 8.6)} L${pt(x, 11.2)}" stroke="#c9a27a" stroke-width="1"/>`;
    return s;
  }
  function beachPieces(out, st) {
    const add = (id, x0, y0, x1, y1, svg, o = {}) => out.push(Object.assign({ id, x0, y0, x1, y1, svg, kind: 'town' }, o));
    [[279, 2.4], [287.6, 0.8], [292.6, 14.6], [283.0, 16.6], [295.0, 4.4]].forEach(([x, y], i) => add('bPalm' + i, x - 0.15, y - 0.15, x + 0.15, y + 0.15, palm(x, y), { block: true }));
    BEACH.towels.forEach(([x, y], i) => {
      const c = ['#ff8fa3', '#8ec5f5'][i];
      let s = rect(x, y, x + 1.8, y + 1.0, c, `stroke="${OUT}" stroke-width="1"`);
      for (let k = 0.2; k < 1.8; k += 0.4) s += rect(x + k, y, x + k + 0.2, y + 1.0, '#fff', 'opacity=".7" stroke-opacity="0"');
      s += box(x + 1.95, y + 0.1, x + 2.05, y + 0.2, 0, 70, '#fff');
      const u = P(x + 2.0, y + 0.15, 72); s += `<path transform="translate(${f1(u[0])},${f1(u[1])})" d="M-34,8 Q0,-22 34,8 Q17,2 0,8 Q-17,2 -34,8Z" fill="${c}" stroke="${OUT}" stroke-width="1.3"/>`;
      add('bTowel' + i, x + 1.9, y + 0.05, x + 2.1, y + 0.25, s, { block: true, tap: 'trip:towel' + i });
    });
    const cs = st.castle || 0;
    let castle = cs ? box(BEACH.castle.x - 0.5, BEACH.castle.y - 0.4, BEACH.castle.x + 0.5, BEACH.castle.y + 0.4, 0, 10 + cs * 4, '#e8c58a', { top: '#f0d39d' }) : at(BEACH.castle.x, BEACH.castle.y, 0, '<ellipse rx="16" ry="6" fill="#ecd1a2"/><path d="M-6,0 L0,-9 L6,0Z" fill="#e8c58a" stroke="#6b5878" stroke-width="1"/>');
    if (cs >= 2) [[-0.35, -0.3], [0.35, -0.3], [-0.35, 0.3], [0.35, 0.3]].forEach(([dx, dy]) => { castle += box(BEACH.castle.x + dx - 0.13, BEACH.castle.y + dy - 0.13, BEACH.castle.x + dx + 0.13, BEACH.castle.y + dy + 0.13, 10 + cs * 4, 14, '#e8c58a'); });
    if (cs >= 3) castle += box(BEACH.castle.x - 0.18, BEACH.castle.y - 0.18, BEACH.castle.x + 0.18, BEACH.castle.y + 0.18, 22, 26, '#e8c58a') + at(BEACH.castle.x, BEACH.castle.y, 50, '<path d="M0,0 V-14" stroke="#6b5878"/><path d="M0,-14 L10,-10 L0,-6Z" fill="#ff8fa3"/>');
    add('bCastle', BEACH.castle.x - 0.5, BEACH.castle.y - 0.4, BEACH.castle.x + 0.5, BEACH.castle.y + 0.4, castle, { block: cs > 0, tap: 'trip:castle' });
    let cart = box(289.0, 2.6, 290.4, 3.4, 10, 34, '#fff8f2', { top: '#ffd6e3' }) + at(289.2, 3.45, 6, '<circle r="6" fill="#fff" stroke="#6b5878" stroke-width="1.2"/>') + at(290.2, 3.45, 6, '<circle r="6" fill="#fff" stroke="#6b5878" stroke-width="1.2"/>');
    cart += box(289.65, 2.95, 289.75, 3.05, 44, 40, '#fff') + at(289.7, 3.0, 86, '<path d="M-26,6 Q0,-16 26,6Z" fill="#ffd27f" stroke="#6b5878" stroke-width="1.2"/>') + at(289.4, 3.0, 46, '<circle r="4" fill="#ffb3c6"/><circle cx="7" r="4" fill="#a8e6cf"/>');
    add('bCart', 289.0, 2.6, 290.4, 3.4, cart, { block: true, tap: 'trip:icecream' });
    let tower = [[279.2, 14.6], [280.4, 14.6], [279.2, 15.6], [280.4, 15.6]].map(([x, y]) => box(x - 0.06, y - 0.06, x + 0.06, y + 0.06, 0, 60, '#fffaf4')).join('') + box(279.0, 14.4, 280.6, 15.8, 60, 22, '#ff8fa3', { top: '#fff' });
    add('bTower', 279.0, 14.4, 280.6, 15.8, tower, { block: true });
    const picked = st.shells || [];
    BEACH.shells.forEach(([x, y], i) => add('bShell' + i, x - 0.2, y - 0.2, x + 0.2, y + 0.2, picked.includes(i) ? '' : at(x, y, 2, `<path class="shellglint" d="M-5,2 Q0,-8 5,2Z" fill="${['#ffd6e3', '#fff3dc', '#e3d6f7'][i % 3]}" stroke="#6b5878" stroke-width="1"/>`), { tap: 'trip:shell' + i }));
    add('bStation', 294.4, 8.0, 294.6, 8.2, sign(294.5, 8.1, 'Peach Beach'), { block: true, tap: 'trip:home' });
    add('bPhoto', 287.4, 15.4, 287.6, 15.6, sign(287.5, 15.5, 'Peach Beach  ♥', '#fff0f5'), { block: true, tap: 'trip:photo' });
  }

  // ---------- Whispering Lake ----------
  const LAKE = { cx: 312, cy: 86.4, rx: 6.6, ry: 5.0, dock: { x: 318.2, y: 86.4 }, camp: { x: 323.4, y: 81.6 } };
  function lakeGround(R) {
    let s = rect(R.x0 - 6, R.y0 - 6, R.x1 + 6, R.y1 + 6, '#cfe9c5');
    s += ell(LAKE.cx, LAKE.cy, LAKE.rx + 0.4, LAKE.ry + 0.4, '#bfe0b0') + ell(LAKE.cx, LAKE.cy, LAKE.rx, LAKE.ry, '#8ec5e8', `stroke="${OUT}" stroke-width="1.2"`) + ell(LAKE.cx - 0.6, LAKE.cy - 0.4, LAKE.rx * 0.7, LAKE.ry * 0.6, '#a6d4f0');
    s += `<g class="ripples">${ell(310, 85, 0.6, 0.35, 'none', 'stroke="#fff" stroke-width="1.4" class="ripple"')}${ell(314, 88, 0.45, 0.25, 'none', 'stroke="#fff" stroke-width="1.2" class="ripple r2"')}</g>`;
    // lily pads
    [[308, 89.4], [309.2, 83.2], [315.6, 90.2]].forEach(([x, y]) => { s += ell(x, y, 0.35, 0.25, '#7fbf7f', `stroke="${OUT}" stroke-width=".8"`) + at(x, y, 2, '<circle r="2.4" fill="#ffd6e3"/>'); });
    // the dock
    s += rect(317.2, 85.8, 320.2, 87.0, '#c9a27a', `stroke="${OUT}" stroke-width="1"`);
    for (let x = 317.5; x < 320.2; x += 0.45) s += `<path d="M${pt(x, 85.8)} L${pt(x, 87.0)}" stroke="#a98b74" stroke-width="1"/>`;
    s += rect(325.6, 86.8, 330, 88.6, '#efe6dc', `stroke="#e3d6dc" stroke-width="1"`);
    for (let i = 0; i < 50; i++) { const x = 302.5 + ((i * 37) % 270) / 10, y = 78.5 + ((i * 53) % 170) / 10; if (Math.hypot((x - LAKE.cx) / (LAKE.rx + 0.6), (y - LAKE.cy) / (LAKE.ry + 0.6)) < 1) continue; const p = P(x, y); s += `<path class="${i % 3 ? '' : 'sway'}" d="M${f1(p[0] - 3)},${f1(p[1])} l2,-6 l1,6 l2,-5 l1,5" fill="none" stroke="#8cc883" stroke-width="1.2"/>`; }
    return s;
  }
  const willow = (x, y) => box(x - 0.13, y - 0.13, x + 0.13, y + 0.13, 0, 64, '#9a7458') + at(x, y, 66, `<g class="leafy"><ellipse rx="30" ry="22" fill="#a8d5a2" stroke="${OUT}" stroke-width="1.4"/>${[-24, -12, 0, 12, 24].map(dx => `<path d="M${dx},4 Q${dx + 3},30 ${dx - 2},52" fill="none" stroke="#8cc883" stroke-width="5" stroke-linecap="round"/>`).join('')}</g>`);
  function lakePieces(out) {
    const add = (id, x0, y0, x1, y1, svg, o = {}) => out.push(Object.assign({ id, x0, y0, x1, y1, svg, kind: 'town' }, o));
    // the water itself blocks walking
    [[305.6, 82.2, 318.0, 90.6], [304.6, 83.6, 319.0, 89.2], [306.8, 81.6, 316.8, 91.2]].forEach((r, i) => add('lWater' + i, ...r, '', { block: true }));
    [[304.0, 80.0], [322.0, 93.0], [306.0, 94.0], [327.0, 80.4], [303.0, 90.4]].forEach(([x, y], i) => add('lWillow' + i, x - 0.15, y - 0.15, x + 0.15, y + 0.15, willow(x, y), { block: true }));
    add('lDockPost', 320.1, 85.7, 320.3, 85.9, box(320.1, 85.7, 320.3, 85.9, 0, 26, '#9a7458'), { block: true });
    add('lStation', 328.4, 86.0, 328.6, 86.2, sign(328.5, 86.1, 'Whispering Lake'), { block: true, tap: 'trip:home' });
    // campfire with two log benches
    const c = LAKE.camp;
    let f = at(c.x, c.y, 0, '<ellipse rx="20" ry="8" fill="#b9a08a" stroke="#6b5878" stroke-width="1"/>') + at(c.x, c.y, 4, '<g class="campfire"><path d="M-8,0 Q-2,-22 0,-28 Q6,-16 8,0Z" fill="#ffb36b"/><path d="M-4,0 Q0,-14 2,-16 Q5,-8 4,0Z" fill="#ffe27a"/></g><path d="M-12,4 L12,-2 M-12,-2 L12,4" stroke="#8d6b54" stroke-width="4" stroke-linecap="round"/>');
    add('lFire', c.x - 0.4, c.y - 0.3, c.x + 0.4, c.y + 0.3, f, { block: true, tap: 'trip:camp' });
    add('lLogA', c.x - 1.0, c.y - 1.3, c.x + 1.0, c.y - 0.9, box(c.x - 1.0, c.y - 1.3, c.x + 1.0, c.y - 0.9, 0, 14, '#a07a5e', { top: '#c9a27a' }), { block: true });
    add('lPhoto', 325.0, 92.4, 325.2, 92.6, sign(325.1, 92.5, 'Whispering Lake  ♥', '#fff0f5'), { block: true, tap: 'trip:photo' });
  }

  // ---------- Strawberry Farm ----------
  const FARM = { rows: [31, 33, 35, 37, 39, 41], rowX: [343, 354.6], pen: [357.6, 37.6, 364.4, 43.2], stand: { x: 346.2, y: 44.0 } };
  function farmGround(R) {
    let s = rect(R.x0 - 6, R.y0 - 6, R.x1 + 6, R.y1 + 6, '#d8eec8');
    s += rect(342.4, 30.2, 355.2, 42.4, '#c9a27a', `stroke="${OUT}" stroke-width=".8"`);
    FARM.rows.forEach(y => { s += rect(FARM.rowX[0], y, FARM.rowX[1], y + 0.6, '#b08a6a', 'stroke-opacity="0"'); });
    s += rect(355.2, 36.6, 368, 37.4 + 1.2, '#efe6dc', `stroke="#e3d6dc" stroke-width="1"`) + rect(341, 43.4, 368, 44.6, '#efe6dc', `stroke="#e3d6dc" stroke-width="1"`);
    for (let x = 341; x < 368; x += 0.9) s += at(x, 45.6, 0, `<g class="sway"><path d="M0,0 V-26" stroke="#6fbf7f" stroke-width="2"/>${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<ellipse cx="0" cy="-5" rx="2.6" ry="5" transform="translate(0,-30) rotate(${a})" fill="#ffd27f"/>`).join('')}<circle cy="-30" r="3.6" fill="#a07a5e"/></g>`);
    return s;
  }
  function farmPieces(out, st) {
    const add = (id, x0, y0, x1, y1, svg, o = {}) => out.push(Object.assign({ id, x0, y0, x1, y1, svg, kind: 'town' }, o));
    const picked = st.rows || [];
    FARM.rows.forEach((y, i) => {
      let s = '';
      for (let x = FARM.rowX[0] + 0.3; x < FARM.rowX[1]; x += 0.6) { s += at(x, y + 0.3, 0, `<path d="M-6,0 Q-8,-8 0,-9 Q8,-8 6,0Z" fill="#6fbf7f" stroke="${OUT}" stroke-width=".8"/>`); if (!picked.includes(i) && ((x * 10) | 0) % 2 === 0) s += at(x + 0.12, y + 0.36, 4, '<path d="M-2.6,-3 Q0,-5 2.6,-3 L0,3Z" fill="#e4526e" stroke="#6b5878" stroke-width=".6"/>'); }
      add('fRow' + i, FARM.rowX[0], y, FARM.rowX[1], y + 0.6, s, { block: true, tap: 'trip:row' + i });
    });
    // red barn
    let barn = box(358.4, 28.6, 364.4, 33.8, 0, 76, '#e4526e', { top: '#c9475f' }) + poly([pt(358.4, 33.8, 76), pt(364.4, 33.8, 76), pt(364.4, 31.2, 108), pt(358.4, 31.2, 108)], '#8d6b54', `stroke="${OUT}" stroke-width="1.2"`) + poly([pt(364.4, 28.6, 76), pt(364.4, 33.8, 76), pt(364.4, 31.2, 108)], '#e4526e', `stroke="${OUT}" stroke-width="1.2"`);
    barn += poly([pt(364.41, 30.2, 0), pt(364.41, 32.2, 0), pt(364.41, 32.2, 50), pt(364.41, 30.2, 50)], '#fff8f2', `stroke="${OUT}" stroke-width="1.2"`) + `<path d="M${pt(364.42, 30.2, 0)} L${pt(364.42, 32.2, 50)} M${pt(364.42, 32.2, 0)} L${pt(364.42, 30.2, 50)}" stroke="#e4526e" stroke-width="2.4"/>`;
    add('fBarn', 358.4, 28.6, 364.4, 33.8, barn, { block: true });
    // the animal pen
    const [px0, py0, px1, py1] = FARM.pen;
    let fence = '';
    for (let x = px0; x <= px1 + 0.01; x += 0.8) fence += box(x - 0.05, py0 - 0.05, x + 0.05, py0 + 0.05, 0, 26, '#fffaf4') + box(x - 0.05, py1 - 0.05, x + 0.05, py1 + 0.05, 0, 26, '#fffaf4');
    for (let y = py0; y <= py1 + 0.01; y += 0.8) fence += box(px0 - 0.05, y - 0.05, px0 + 0.05, y + 0.05, 0, 26, '#fffaf4') + box(px1 - 0.05, y - 0.05, px1 + 0.05, y + 0.05, 0, 26, '#fffaf4');
    fence += `<path d="M${pt(px0, py0, 16)} L${pt(px1, py0, 16)} L${pt(px1, py1, 16)} L${pt(px0, py1, 16)}Z" fill="none" stroke="#fffaf4" stroke-width="3"/>`;
    add('fPen', px0, py0, px1, py1, rect(px0, py0, px1, py1, '#cfe9b0', 'opacity=".9" stroke-opacity="0"') + fence, { block: true, tap: 'trip:pet' });
    // animals (they wander a little with CSS)
    const goat = '<g class="farmanimal"><ellipse rx="13" ry="8" fill="#fff" stroke="#6b5878" stroke-width="1.3"/><circle cx="12" cy="-8" r="6" fill="#fff" stroke="#6b5878" stroke-width="1.3"/><path d="M10,-14 l-2,-5 M14,-14 l2,-5" stroke="#b08a6a" stroke-width="2"/><circle cx="14" cy="-9" r="1" fill="#3a2e3a"/><path d="M-8,6 V14 M8,6 V14" stroke="#6b5878" stroke-width="2.4"/></g>';
    const bunny = c => `<g class="farmanimal hop"><ellipse rx="7" ry="5" fill="${c}" stroke="#6b5878" stroke-width="1.2"/><circle cx="6" cy="-4" r="4" fill="${c}" stroke="#6b5878" stroke-width="1.2"/><ellipse cx="5" cy="-11" rx="1.6" ry="4.4" fill="${c}" stroke="#6b5878" stroke-width="1"/><ellipse cx="8" cy="-11" rx="1.6" ry="4.4" fill="${c}" stroke="#6b5878" stroke-width="1"/></g>`;
    const hen = '<g class="farmanimal peck"><ellipse rx="7" ry="6" fill="#fffaf4" stroke="#6b5878" stroke-width="1.2"/><circle cx="6" cy="-6" r="3.6" fill="#fffaf4" stroke="#6b5878" stroke-width="1.2"/><path d="M9,-6 l3,1 l-3,1Z" fill="#f2a33a"/><path d="M5,-10 q1,-3 2,0" fill="#e4526e"/></g>';
    [[359.4, 39.2, goat], [362.4, 41.4, bunny('#f3e1cf')], [361.0, 39.0, bunny('#ffffff')], [363.2, 38.8, hen], [360.0, 42.2, hen]].forEach(([x, y, a], i) => add('fAnimal' + i, x - 0.2, y - 0.2, x + 0.2, y + 0.2, at(x, y, 0, a)));
    // farm stand
    let stand = box(345.0, 43.0, 347.4, 43.6, 0, 30, '#c9a27a', { top: '#e9c39b' }) + [[345.4, '#e4526e'], [346.2, '#fffaf4'], [347.0, '#fff8e1']].map(([x, c]) => at(x, 43.3, 32, `<ellipse rx="8" ry="4" fill="#b08a6a"/><circle cx="-3" cy="-2" r="3" fill="${c}" stroke="#6b5878" stroke-width=".8"/><circle cx="3" cy="-2" r="3" fill="${c}" stroke="#6b5878" stroke-width=".8"/>`)).join('');
    stand += box(345.0, 43.0, 345.1, 43.1, 30, 40, '#fff') + box(347.3, 43.0, 347.4, 43.1, 30, 40, '#fff') + box(344.9, 42.95, 347.5, 43.65, 70, 4, '#ff8fa3', { top: '#ffb3c6' });
    add('fStand', 345.0, 43.0, 347.4, 43.6, stand, { block: true, tap: 'trip:stand' });
    [[341.0, 29.0, '#a8d5a2'], [356.0, 29.0, '#bfe3a8'], [341.2, 41.6, '#a8d5a2']].forEach(([x, y, c], i) => add('fTree' + i, x - 0.15, y - 0.15, x + 0.15, y + 0.15, tree(x, y, c), { block: true }));
    add('fStation', 366.4, 36.0, 366.6, 36.2, sign(366.5, 36.1, 'Strawberry Farm'), { block: true, tap: 'trip:home' });
    add('fPhoto', 352.0, 44.0 + 0.9, 352.2, 44.0 + 1.1, sign(352.1, 45.0, 'Strawberry Farm  ♥', '#fff0f5'), { block: true, tap: 'trip:photo' });
  }

  // ---------- Starlight Carnival ----------
  const CARN = { wheel: { x: 396.4, y: 80.2 }, carousel: { x: 406.0, y: 86.0 }, booth: { x: 410.6, y: 80.0 }, candy: { x: 400.6, y: 92.0 } };
  function carnivalGround(R) {
    let s = rect(R.x0 - 6, R.y0 - 6, R.x1 + 6, R.y1 + 6, '#cfc0e8') + rect(R.x0, R.y0, R.x1, R.y1, '#e6dcfb', `stroke="${OUT}" stroke-width="1"`);
    for (let x = R.x0 + 2; x < R.x1; x += 2) s += `<path d="M${pt(x, R.y0)} L${pt(x, R.y1)}" stroke="#d6c8f2" stroke-width="1"/>`;
    for (let y = R.y0 + 2; y < R.y1; y += 2) s += `<path d="M${pt(R.x0, y)} L${pt(R.x1, y)}" stroke="#d6c8f2" stroke-width="1"/>`;
    s += ell(CARN.carousel.x, CARN.carousel.y, 3.0, 3.0, '#f6f1fa', `stroke="${OUT}" stroke-width="1"`);
    return s;
  }
  function carnivalPieces(out) {
    const add = (id, x0, y0, x1, y1, svg, o = {}) => out.push(Object.assign({ id, x0, y0, x1, y1, svg, kind: 'town' }, o));
    // ferris wheel: a big wheel drawn upright, slowly turning
    const w = CARN.wheel;
    let fw = box(w.x - 2.2, w.y - 0.4, w.x + 2.2, w.y + 0.4, 0, 10, '#8d7aa8') + [[-1.6, 0], [1.6, 0]].map(([dx]) => `<path d="M${pt(w.x + dx, w.y, 10)} L${pt(w.x, w.y, 200)}" stroke="#6b5878" stroke-width="5"/>`).join('');
    const c = P(w.x, w.y, 200);
    const cars = Array.from({ length: 8 }, (_, k) => { const a = k * 45 * Math.PI / 180; return `<g transform="translate(${f1(Math.cos(a) * 150)},${f1(Math.sin(a) * 150)})"><g class="fcar"><path d="M-14,0 H14 V17 Q0,25 -14,17Z" fill="${['#ff8fa3', '#ffd27f', '#8ec5f5', '#a8e6cf'][k % 4]}" stroke="${OUT}" stroke-width="1.2"/></g></g>`; }).join('');
    fw += `<g transform="translate(${f1(c[0])},${f1(c[1])})"><g class="ferris"><circle r="150" fill="none" stroke="#fff" stroke-width="5"/><circle r="150" fill="none" stroke="${OUT}" stroke-width="1"/>${Array.from({ length: 8 }, (_, k) => { const a = k * 45 * Math.PI / 180; return `<path d="M0,0 L${f1(Math.cos(a) * 150)},${f1(Math.sin(a) * 150)}" stroke="#fff" stroke-width="3"/>`; }).join('')}${Array.from({ length: 16 }, (_, k) => { const a = k * 22.5 * Math.PI / 180; return `<circle class="twinkle" style="animation-delay:${-k * 0.2}s" cx="${f1(Math.cos(a) * 150)}" cy="${f1(Math.sin(a) * 150)}" r="3" fill="#fff6c9"/>`; }).join('')}${cars}</g><circle r="9" fill="#ffd27f" stroke="${OUT}" stroke-width="1.4"/></g>`;
    add('cWheel', w.x - 2.2, w.y - 0.4, w.x + 2.2, w.y + 0.4, fw, { block: true, tap: 'trip:ferris' });
    // carousel
    const k = CARN.carousel;
    let cr = box(k.x - 0.1, k.y - 0.1, k.x + 0.1, k.y + 0.1, 0, 90, '#ffd27f');
    const top = P(k.x, k.y, 96);
    cr += `<g class="carousel">${Array.from({ length: 6 }, (_, i) => { const a = i * 60 * Math.PI / 180; const p = P(k.x + Math.cos(a) * 2.2, k.y + Math.sin(a) * 2.2, 0); return `<g transform="translate(${f1(p[0])},${f1(p[1])})"><path d="M0,-80 V-20" stroke="#ffd27f" stroke-width="2"/><g class="bob"><ellipse cy="-28" rx="12" ry="7" fill="${['#fff', '#ffd6e3', '#e3f2ff'][i % 3]}" stroke="${OUT}" stroke-width="1.2"/><circle cx="10" cy="-36" r="5" fill="${['#fff', '#ffd6e3', '#e3f2ff'][i % 3]}" stroke="${OUT}" stroke-width="1.2"/></g></g>`; }).join('')}</g>`;
    cr += `<g transform="translate(${f1(top[0])},${f1(top[1])})"><path d="M-110,30 L0,-28 L110,30 Q0,10 -110,30Z" fill="#ff8fa3" stroke="${OUT}" stroke-width="1.4"/><path d="M0,-28 L0,-44" stroke="#6b5878" stroke-width="2"/><circle cy="-46" r="5" fill="#ffd27f"/></g>`;
    add('cCarousel', k.x - 0.3, k.y - 0.3, k.x + 0.3, k.y + 0.3, cr, { block: true, tap: 'trip:carousel' });
    // ring toss booth and the cotton candy stand
    const b = CARN.booth;
    let booth = box(b.x - 1.4, b.y - 0.5, b.x + 1.4, b.y + 0.5, 0, 34, '#fff8f2', { top: '#ffd6e3' });
    for (let i = 0; i < 4; i++) booth += box(b.x - 1.2 + i * 0.7, b.y - 0.4, b.x - 1.1 + i * 0.7, b.y - 0.3, 34, 18, '#6b5878') + at(b.x - 1.15 + i * 0.7, b.y - 0.35, 52, '<ellipse rx="6" ry="2.4" fill="none" stroke="#ffd27f" stroke-width="2"/>');
    booth += box(b.x - 1.4, b.y - 0.5, b.x - 1.3, b.y - 0.4, 34, 60, '#fff') + box(b.x + 1.3, b.y - 0.5, b.x + 1.4, b.y - 0.4, 34, 60, '#fff') + box(b.x - 1.5, b.y - 0.6, b.x + 1.5, b.y + 0.6, 94, 6, '#8ec5f5', { top: '#b9dcf5' });
    add('cBooth', b.x - 1.4, b.y - 0.5, b.x + 1.4, b.y + 0.5, booth, { block: true, tap: 'trip:ringtoss' });
    const d = CARN.candy;
    let candy = box(d.x - 0.7, d.y - 0.4, d.x + 0.7, d.y + 0.4, 0, 34, '#fff8f2', { top: '#ffd6e3' }) + at(d.x, d.y, 40, '<path d="M-8,0 V-14" stroke="#fff" stroke-width="2"/><circle cx="-8" cy="-20" r="8" fill="#ffb3c6"/><path d="M6,0 V-14" stroke="#fff" stroke-width="2"/><circle cx="6" cy="-20" r="8" fill="#c7b3f0"/>') + box(d.x - 0.8, d.y - 0.5, d.x + 0.8, d.y + 0.5, 70, 6, '#c7b3f0');
    add('cCandy', d.x - 0.7, d.y - 0.4, d.x + 0.7, d.y + 0.4, candy, { block: true, tap: 'trip:candy' });
    // string lights between poles
    const poles = [[392, 82], [392, 92], [403, 79.4], [412, 94], [417, 82]];
    poles.forEach(([x, y], i) => add('cPole' + i, x - 0.06, y - 0.06, x + 0.06, y + 0.06, box(x - 0.06, y - 0.06, x + 0.06, y + 0.06, 0, 110, '#8d7aa8'), { block: true }));
    let lights = '';
    for (let i = 0; i < poles.length - 1; i++) { const [a, b2] = [poles[i], poles[i + 1]]; for (let t = 0; t <= 1.001; t += 0.1) { const x = a[0] + (b2[0] - a[0]) * t, y = a[1] + (b2[1] - a[1]) * t, z = 108 - Math.sin(t * Math.PI) * 26; const p = P(x, y, z); lights += `<circle class="twinkle" style="animation-delay:${-(i * 10 + t * 10) * 0.2}s" cx="${f1(p[0])}" cy="${f1(p[1])}" r="3" fill="${['#ffd27f', '#ff8fa3', '#8ec5f5', '#a8e6cf'][(i + Math.round(t * 10)) % 4]}"/>`; } }
    add('cLights', 391, 79, 418, 79.05, lights);
    add('cStation', 416.4, 86.0, 416.6, 86.2, sign(416.5, 86.1, 'Starlight Carnival'), { block: true, tap: 'trip:home' });
    add('cPhoto', 403.4, 93.6, 403.6, 93.8, sign(403.5, 93.7, 'Starlight Carnival  ♥', '#fff0f5'), { block: true, tap: 'trip:photo' });
  }

  // =====================================================================
  // Bloom Bikes (Buttercup Park)
  // =====================================================================
  const RACK = { x0: 1.6, y0: 50.8, x1: 3.4, y1: 51.2, at: { x: 2.5, y: 50.2 } };
  const BIKES_PRICE = 250;
  const BIKE_SVG = c => `<g class="bikeart"><circle cx="-15" cy="-9" r="9" fill="none" stroke="#6b5878" stroke-width="2.4"/><circle cx="15" cy="-9" r="9" fill="none" stroke="#6b5878" stroke-width="2.4"/><path d="M-15,-9 L-4,-24 L10,-24 L15,-9 M-4,-24 L2,-9 L10,-24 M2,-9 L-15,-9" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round"/><path d="M-7,-27 H0" stroke="#6b5878" stroke-width="3" stroke-linecap="round"/><path d="M10,-24 L12,-31 H17" fill="none" stroke="#6b5878" stroke-width="2.4" stroke-linecap="round"/><path d="M10,-20 q6,-2 6,4" fill="${c}" opacity=".6"/></g>`;
  function rackPiece(out, st) {
    let s = box(RACK.x0, RACK.y0, RACK.x1, RACK.y1, 0, 6, '#8d97ad');
    if (!st.bikesOut) [[2.0, '#ff8fa3'], [2.9, '#8ec5f5']].forEach(([x, c]) => { s += at(x, 51.0, 4, `<g transform="scale(.8)">${BIKE_SVG(c)}</g>`); });
    s += sign(3.9, 51.3, 'Bloom Bikes');
    out.push({ id: 'pBikes', x0: RACK.x0, y0: RACK.y0, x1: RACK.x1, y1: RACK.y1, svg: s, kind: 'town', block: true, tap: 'bikes' });
  }

  // =====================================================================
  function groundSVG() {
    return stationGround() + beachGround(DEST.beach.R) + lakeGround(DEST.lake.R) + farmGround(DEST.farm.R) + carnivalGround(DEST.carnival.R) + (UWB.trips2 ? UWB.trips2.ground() : '');
  }
  function pieces(st) {
    const out = [];
    stationPieces(out); beachPieces(out, st.trip || {}); lakePieces(out); farmPieces(out, st.trip || {}); carnivalPieces(out); rackPiece(out, st);
    if (UWB.trips2) UWB.trips2.pieces(out, st.trip || {});
    return out;
  }
  return { DEST, LATER, STATION, BEACH, LAKE, FARM, CARN, RACK, BIKES_PRICE, BIKE_SVG, destAt, isOpen, groundSVG, pieces, day };
})();
