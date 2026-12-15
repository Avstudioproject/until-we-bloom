// More places to visit by train: Evergreen Mountains (with the campground), Botanical Gardens,
// Cloudberry Mall (the shopping district, all under one glass roof) and Sunny Days amusement park.
UWB.trips2 = (() => {
  const TR = UWB.trips, E = UWB.econ, HS = UWB.house, I = UWB.iso;
  const { P, pt, poly, box, shade } = I;
  const OUT = I.OUT;
  const f1 = n => n.toFixed(1);
  const C = () => UWB.config;
  const role = () => (UWB.me && UWB.me.get()) || 'you';
  const day = TR.day;
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (text, cls, f) => { const b = mk('button', cls || '', text); b.type = 'button'; b.addEventListener('click', f); return b; };
  const rect = (x0, y0, x1, y1, fill, extra = 'stroke-opacity="0"') => poly([pt(x0, y0), pt(x1, y0), pt(x1, y1), pt(x0, y1)], fill, extra);
  const ell = (cx, cy, rw, rh, fill, extra = '') => { const ps = []; for (let i = 0; i < 32; i++) { const t = i / 32 * Math.PI * 2; ps.push(pt(cx + Math.cos(t) * rw, cy + Math.sin(t) * rh)); } return `<path d="M${ps.join(' L')}Z" fill="${fill}" ${extra}/>`; };
  const at = (x, y, z, inner) => { const p = P(x, y, z); return `<g transform="translate(${f1(p[0])},${f1(p[1])})">${inner}</g>`; };
  const sign = (x, y, text, col = '#fff8f2') => box(x - 0.05, y - 0.05, x + 0.05, y + 0.05, 0, 40, '#b08a6a') + at(x, y, 46, `<rect x="${-text.length * 3.6 - 10}" y="-12" width="${text.length * 7.2 + 20}" height="22" rx="8" fill="${col}" stroke="${OUT}" stroke-width="1.3"/><text y="4" text-anchor="middle" font-size="11.5" font-weight="800" fill="#6b5878" font-family="Fredoka,Nunito,sans-serif">${text}</text>`);
  const pine = (x, y, s = 1) => box(x - 0.08, y - 0.08, x + 0.08, y + 0.08, 0, 14 * s, '#9a7458') + at(x, y, 12 * s, `<path d="M0,${-70 * s} L${-20 * s},${-30 * s} H${-10 * s} L${-26 * s},0 H${26 * s} L${10 * s},${-30 * s} H${20 * s}Z" fill="#5fa37a" stroke="${OUT}" stroke-width="1.3"/>`);
  const roundTree = (x, y, c) => box(x - 0.12, y - 0.12, x + 0.12, y + 0.12, 0, 50, '#b08a6a') + at(x, y, 52, `<g class="leafy"><circle cx="-14" r="18" fill="${c}" stroke="${OUT}" stroke-width="1.3"/><circle cx="14" r="17" fill="${c}" stroke="${OUT}" stroke-width="1.3"/><circle cy="-18" r="20" fill="${c}" stroke="${OUT}" stroke-width="1.3"/></g>`);

  // ---------- the places ----------
  const NEW = {
    mountains: { name: 'Evergreen Mountains', R: { x0: 478, y0: 24, x1: 506, y1: 42 }, arrive: { x: 503.6, y: 33.6 }, home: { x: 504.8, y: 34.4 }, icon: 'sun', note: 'A pine trail up to the lookout, a waterfall, and a campground for a night under the stars.', fare: 26 },
    gardens: { name: 'Botanical Gardens', R: { x0: 524, y0: 78, x1: 552, y1: 96 }, arrive: { x: 549.6, y: 87.6 }, home: { x: 550.8, y: 88.4 }, icon: 'flower', note: 'A glass greenhouse, a rose tunnel, a koi pond and a butterfly garden.', fare: 18 },
    mall: { name: 'Cloudberry Mall', R: { x0: 542, y0: 0, x1: 570, y1: 18 }, arrive: { x: 567.6, y: 9.6 }, home: { x: 568.8, y: 10.4 }, icon: 'bag', note: 'The shopping district under one glass roof: sweets, an arcade claw machine, a photo booth and keepsakes.', fare: 14 },
    amusement: { name: 'Sunny Days Park', R: { x0: 588, y0: 54, x1: 616, y1: 72 }, arrive: { x: 613.6, y: 63.6 }, home: { x: 614.8, y: 64.4 }, icon: 'star', note: 'Roller coaster, teacups, bumper cars and a not-too-scary haunted house. Open 10 am to 10 pm.', fare: 24, hours: [10, 22] }
  };
  Object.entries(NEW).forEach(([k, d]) => { d.walk = [[d.R.x0, d.R.y0, d.R.x1, d.R.y1]]; TR.DEST[k] = d; d.walk.forEach(w => HS.WALKABLE.push(w)); });
  HS.BOUNDS.x1 = Math.max(HS.BOUNDS.x1, 620);
  TR.LATER.length = 0;
  const M = NEW.mountains.R, G = NEW.gardens.R, ML = NEW.mall.R, A = NEW.amusement.R;
  const MT = { lookout: { x: 480.6, y: 25.8 }, tent: { x: 495.0, y: 38.0 }, fall: { x: 486.0, y: 24.6 }, berries: [[490.4, 30.0], [497.0, 27.6], [484.2, 36.4]] };
  const GD = { greenhouse: [526.0, 79.0, 532.6, 84.2], koi: { x: 539.6, y: 90.0 }, tunnel: [534.0, 80.6, 544.0, 82.0], butterflies: { x: 545.6, y: 91.6 }, shop: { x: 546.6, y: 80.6 } };
  const MALL = { shops: [['sweets', 'Cloud Nine Sweets', '#ffb3c6'], ['arcade', 'Glow Arcade', '#c7b3f0'], ['booth', 'Photo Booth', '#ffd27f'], ['jewel', 'Sparkle Keepsakes', '#8ec5f5']], fountain: { x: 556, y: 11 } };
  const AM = { coaster: [589.5, 55.0, 600.5, 60.0], cups: { x: 606.0, y: 58.6 }, bumper: [591.0, 64.6, 597.4, 69.6], haunted: [602.6, 66.0, 607.4, 70.2] };

  // ---------- ground ----------
  function ground() {
    let s = '';
    // Evergreen Mountains: meadow, a rocky slope rising to the lookout, the trail and the campground clearing
    s += rect(M.x0 - 6, M.y0 - 6, M.x1 + 6, M.y1 + 6, '#cfe6c2') + poly([pt(M.x0 - 6, M.y0 - 6, 0), pt(M.x0 + 12, M.y0 - 6, 0), pt(M.x0 + 12, M.y0 - 6, 160), pt(M.x0 - 6, M.y0 - 6, 220)], '#b9c9d6', `stroke="${OUT}" stroke-width="1"`) + poly([pt(M.x0 - 6, M.y0 - 6, 220), pt(M.x0 + 2, M.y0 - 6, 250), pt(M.x0 + 12, M.y0 - 6, 160)], '#ffffff', 'opacity=".9" stroke-opacity="0"');
    for (let k = 0; k < 9; k++) { const x = M.x1 - 1 - k * 2.6, y = M.y1 - 1.2 - k * 1.3; s += ell(x, y, 1.1, 0.6, '#e9dcc8', `stroke="#d8c8b8" stroke-width=".8"`); }
    s += ell(MT.tent.x, MT.tent.y + 1.6, 3.6, 2.0, '#dfeecf') + ell(MT.lookout.x, MT.lookout.y, 1.6, 1.2, '#d6d0c8', `stroke="${OUT}" stroke-width="1"`);
    s += rect(486.8, 24.0, 488.4, 26.2, '#9fd3ee') + `<path class="waves w1" d="M${pt(487.2, 24)} L${pt(487.2, 26.2)} M${pt(488.0, 24)} L${pt(488.0, 26.2)}" stroke="#fff" stroke-width="2" stroke-dasharray="10 14"/>` + ell(487.6, 26.8, 1.4, 0.8, '#9fd3ee', `stroke="${OUT}" stroke-width=".8"`);
    // Botanical Gardens: lawns, gravel walks, flower beds and the koi pond
    s += rect(G.x0 - 6, G.y0 - 6, G.x1 + 6, G.y1 + 6, '#d6efcb') + rect(G.x0, 86.6, G.x1, 88.4, '#efe6dc', `stroke="#e3d6dc" stroke-width="1"`) + rect(538.6, G.y0, 540.0, G.y1, '#efe6dc', `stroke="#e3d6dc" stroke-width="1"`);
    [[526, 89.4, 536.6, 91.0, ['#ff8fa3', '#ffd27f']], [526, 92.4, 536.6, 94.0, ['#c7b3f0', '#8ec5f5']], [541.0, 92.8, 551.0, 94.6, ['#ffb3c6', '#fff']]].forEach(([x0, y0, x1, y1, cs]) => { s += rect(x0, y0, x1, y1, '#b08a6a', `stroke="${OUT}" stroke-width=".8"`); for (let x = x0 + 0.3; x < x1; x += 0.5) s += at(x, (y0 + y1) / 2, 6, `<circle r="3.4" fill="${cs[Math.round(x * 2) % 2]}" stroke="${OUT}" stroke-width=".6"/>`); });
    s += ell(GD.koi.x, GD.koi.y, 2.4, 1.6, '#8ec5e8', `stroke="${OUT}" stroke-width="1.2"`) + `<g class="koi">${[0, 1, 2].map(i => at(GD.koi.x - 0.8 + i * 0.7, GD.koi.y - 0.3 + (i % 2) * 0.6, 1, `<ellipse rx="5" ry="2.4" fill="${['#ff9f5a', '#fff', '#e4526e'][i]}"/>`)).join('')}</g>`;
    // Cloudberry Mall: polished floor and a fountain in the middle
    s += rect(ML.x0 - 6, ML.y0 - 6, ML.x1 + 6, ML.y1 + 6, '#ece6f2') + rect(ML.x0, ML.y0, ML.x1, ML.y1, '#fbf8ff', `stroke="${OUT}" stroke-width="1"`);
    for (let x = ML.x0 + 2; x < ML.x1; x += 2) s += `<path d="M${pt(x, ML.y0)} L${pt(x, ML.y1)}" stroke="#ece2f6" stroke-width="1"/>`;
    for (let y = ML.y0 + 2; y < ML.y1; y += 2) s += `<path d="M${pt(ML.x0, y)} L${pt(ML.x1, y)}" stroke="#ece2f6" stroke-width="1"/>`;
    s += ell(MALL.fountain.x, MALL.fountain.y, 2.0, 2.0, '#b9e0f2', `stroke="${OUT}" stroke-width="1.2"`);
    // Sunny Days Park: sunny paving and a bumper car rink
    s += rect(A.x0 - 6, A.y0 - 6, A.x1 + 6, A.y1 + 6, '#fff1c9') + rect(A.x0, A.y0, A.x1, A.y1, '#fff8e1', `stroke="${OUT}" stroke-width="1"`) + rect(...AM.bumper, '#8d97ad', `stroke="${OUT}" stroke-width="1.2"`);
    s += ell(AM.cups.x, AM.cups.y, 2.6, 2.6, '#ffd6e3', `stroke="${OUT}" stroke-width="1"`);
    return s;
  }

  // ---------- pieces ----------
  function pieces(out, st) {
    const add = (id, x0, y0, x1, y1, svg, o = {}) => out.push(Object.assign({ id, x0, y0, x1, y1, svg, kind: 'town' }, o));
    // mountains
    [[481, 30], [483, 40], [492, 25], [499, 25.5], [502, 40.5], [489.5, 40], [484.6, 28], [495.6, 31.6], [505, 27]].forEach(([x, y], i) => add('mPine' + i, x - 0.12, y - 0.12, x + 0.12, y + 0.12, pine(x, y, i % 3 ? 1 : 1.3), { block: true }));
    add('mTent', 494.0, 36.4, 496.4, 37.8, poly([pt(494.0, 37.8, 0), pt(496.4, 37.8, 0), pt(495.2, 37.1, 48)], '#ff8fa3', `stroke="${OUT}" stroke-width="1.3"`) + poly([pt(494.0, 36.4, 0), pt(494.0, 37.8, 0), pt(495.2, 37.1, 48)], '#e57a95', `stroke="${OUT}" stroke-width="1.3"`) + poly([pt(495.0, 37.8, 0), pt(495.4, 37.8, 0), pt(495.2, 37.8, 22)], '#3a2e3a'), { block: true, tap: 'trip:tent' });
    add('mLook', MT.lookout.x - 0.6, MT.lookout.y - 0.2, MT.lookout.x + 0.6, MT.lookout.y, box(MT.lookout.x - 0.6, MT.lookout.y - 0.2, MT.lookout.x + 0.6, MT.lookout.y, 0, 22, '#b08a6a') + at(MT.lookout.x, MT.lookout.y, 30, '<path d="M-16,0 H16" stroke="#9a7458" stroke-width="3"/>'), { block: true, tap: 'trip:lookout' });
    const picked = st.mberries || [];
    MT.berries.forEach(([x, y], i) => add('mBerry' + i, x - 0.3, y - 0.3, x + 0.3, y + 0.3, at(x, y, 0, `<ellipse cy="-8" rx="14" ry="10" fill="#6fae7f" stroke="${OUT}" stroke-width="1.2"/>${picked.includes(i) ? '' : [[-6, -10], [2, -6], [6, -12], [-2, -14]].map(([dx, dy]) => `<circle cx="${dx}" cy="${dy}" r="2.6" fill="#6a76d8"/>`).join('')}`), { block: true, tap: 'trip:berry' + i }));
    add('mStation', 504.4, 32.0, 504.6, 32.2, sign(504.5, 32.1, 'Evergreen Mountains'), { block: true, tap: 'trip:home' });
    add('mPhoto', 499.0, 41.0, 499.2, 41.2, sign(499.1, 41.1, 'Evergreen Mountains  ♥', '#fff0f5'), { block: true, tap: 'trip:photo' });
    // gardens
    const [g0, g1, g2, g3] = GD.greenhouse;
    let gh = box(g0, g1, g2, g3, 0, 70, '#dff3fb', { top: '#eef9fd' });
    for (let x = g0 + 0.8; x < g2; x += 0.8) gh += `<path d="M${pt(x, g3 + 0.01, 0)} L${pt(x, g3 + 0.01, 70)}" stroke="#fff" stroke-width="2"/>`;
    gh += poly([pt(g0, g3, 70), pt(g2, g3, 70), pt(g2, (g1 + g3) / 2, 100), pt(g0, (g1 + g3) / 2, 100)], '#e8f7fd', `stroke="${OUT}" stroke-width="1.2"`) + poly([pt(g2, g1, 70), pt(g2, g3, 70), pt(g2, (g1 + g3) / 2, 100)], '#dff3fb', `stroke="${OUT}" stroke-width="1.2"`);
    for (let k = 0; k < 6; k++) gh += at(g0 + 0.8 + k * 1.0, g3 - 0.4, 6, `<path d="M0,0 V-22" stroke="#6fbf7f" stroke-width="2"/><circle cy="-26" r="6" fill="${['#ff8fa3', '#c7b3f0', '#ffd27f'][k % 3]}" opacity=".9"/>`);
    add('gGreen', g0, g1, g2, g3, gh, { block: true, tap: 'trip:greenhouse' });
    const [t0, t1, t2, t3] = GD.tunnel;
    let tun = '';
    for (let x = t0; x <= t2; x += 1.25) tun += `<path d="M${pt(x, t1, 0)} Q${pt(x, (t1 + t3) / 2, 100)} ${pt(x, t3, 0)}" fill="none" stroke="#7fbf7f" stroke-width="4"/>` + at(x, (t1 + t3) / 2, 70, '<circle r="4" fill="#ff8fa3"/><circle cx="6" cy="4" r="3.4" fill="#fff"/>');
    add('gTunnel', t0, t1, t2, t1 + 0.1, tun);
    [[528, 87.0, '#a8d5a2'], [549.6, 79.2, '#f9c6d8'], [526, 95.4, '#bfe3a8']].forEach(([x, y, c], i) => add('gTree' + i, x - 0.15, y - 0.15, x + 0.15, y + 0.15, roundTree(x, y, c), { block: true }));
    add('gKoi', GD.koi.x - 2.2, GD.koi.y - 1.4, GD.koi.x + 2.2, GD.koi.y + 1.4, '', { block: true, tap: 'trip:koi' });
    add('gShop', GD.shop.x - 0.8, GD.shop.y - 0.4, GD.shop.x + 0.8, GD.shop.y + 0.4, box(GD.shop.x - 0.8, GD.shop.y - 0.4, GD.shop.x + 0.8, GD.shop.y + 0.4, 0, 34, '#fff8f2', { top: '#a8e6cf' }) + box(GD.shop.x - 0.9, GD.shop.y - 0.5, GD.shop.x + 0.9, GD.shop.y + 0.5, 70, 6, '#7fbf9a'), { block: true, tap: 'trip:gshop' });
    add('gStation', 550.4, 86.0, 550.6, 86.2, sign(550.5, 86.1, 'Botanical Gardens'), { block: true, tap: 'trip:home' });
    add('gPhoto', 534.0, 95.0, 534.2, 95.2, sign(534.1, 95.1, 'Botanical Gardens  ♥', '#fff0f5'), { block: true, tap: 'trip:photo' });
    // mall: four storefronts along the back, glass railings, the fountain
    MALL.shops.forEach(([id, name, c], i) => {
      const x0 = ML.x0 + 1 + i * 6.6, x1 = x0 + 5.6;
      let sf = box(x0, ML.y0, x1, ML.y0 + 1.6, 0, 100, '#ffffff', { top: '#f6f1fa' }) + poly([pt(x0 + 0.4, ML.y0 + 1.61, 6), pt(x1 - 0.4, ML.y0 + 1.61, 6), pt(x1 - 0.4, ML.y0 + 1.61, 60), pt(x0 + 0.4, ML.y0 + 1.61, 60)], '#dff3fb', `stroke="${OUT}" stroke-width="1.2"`);
      sf += poly([pt(x0, ML.y0 + 1.62, 70), pt(x1, ML.y0 + 1.62, 70), pt(x1, ML.y0 + 1.62, 90), pt(x0, ML.y0 + 1.62, 90)], c, `stroke="${OUT}" stroke-width="1.2"`) + at((x0 + x1) / 2, ML.y0 + 1.63, 80, `<text y="4" text-anchor="middle" font-size="10" font-weight="800" fill="#6b5878" transform="skewY(26.6)">${name}</text>`);
      add('ml' + id, x0, ML.y0, x1, ML.y0 + 1.6, sf, { block: true, tap: 'trip:' + id });
    });
    add('mlFountain', MALL.fountain.x - 1.6, MALL.fountain.y - 1.6, MALL.fountain.x + 1.6, MALL.fountain.y + 1.6, at(MALL.fountain.x, MALL.fountain.y, 0, '<g class="spout"><path d="M0,-10 Q-14,-40 -26,-4 M0,-10 Q14,-40 26,-4 M0,-10 V-46" fill="none" stroke="#cfeaf7" stroke-width="3" stroke-linecap="round"/></g>'), { block: true, tap: 'trip:mwish' });
    [[545, 15.5], [566, 15.5]].forEach(([x, y], i) => add('mlPlant' + i, x - 0.3, y - 0.3, x + 0.3, y + 0.3, box(x - 0.3, y - 0.3, x + 0.3, y + 0.3, 0, 20, '#e9c39b') + roundTree(x, y, '#a8d5a2'), { block: true }));
    add('mlStation', 568.4, 8.0, 568.6, 8.2, sign(568.5, 8.1, 'Cloudberry Mall'), { block: true, tap: 'trip:home' });
    // amusement park
    const [c0, c1, c2, c3] = AM.coaster;
    let co = '';
    for (let x = c0; x <= c2; x += 1.1) co += box(x - 0.06, c1 + 2.2, x + 0.06, c1 + 2.4, 0, 40 + Math.sin((x - c0) / (c2 - c0) * Math.PI) * 90, '#8ec5f5');
    const track = []; for (let k = 0; k <= 30; k++) { const t = k / 30, x = c0 + (c2 - c0) * t; track.push(pt(x, c1 + 2.3, 40 + Math.sin(t * Math.PI) * 90 + Math.sin(t * Math.PI * 4) * 16)); }
    co += `<path d="M${track.join(' L')}" fill="none" stroke="#e4526e" stroke-width="5"/><path class="coastercar" d="M${track.join(' L')}" fill="none" stroke="#ffd27f" stroke-width="9" stroke-dasharray="18 400" stroke-linecap="round"/>`;
    add('aCoaster', c0, c1 + 2.1, c2, c1 + 2.5, co, { block: true, tap: 'trip:coaster' });
    let cups = '';
    [0, 1, 2, 3].forEach(i => { const a = i * Math.PI / 2; cups += at(AM.cups.x + Math.cos(a) * 1.4, AM.cups.y + Math.sin(a) * 1.4, 0, `<g class="teacup"><path d="M-12,-14 H12 Q12,2 0,4 Q-12,2 -12,-14Z" fill="${['#ff8fa3', '#8ec5f5', '#ffd27f', '#a8e6cf'][i]}" stroke="${OUT}" stroke-width="1.2"/><ellipse cy="-14" rx="12" ry="4" fill="#fff" stroke="${OUT}" stroke-width="1"/></g>`); });
    add('aCups', AM.cups.x - 0.4, AM.cups.y - 0.4, AM.cups.x + 0.4, AM.cups.y + 0.4, `<g class="cupspin">${cups}</g>`, { block: true, tap: 'trip:cups' });
    let bump = '';
    [[592.6, 66.0, '#ff8fa3'], [594.8, 67.6, '#8ec5f5'], [596.2, 65.6, '#a8e6cf']].forEach(([x, y, c]) => { bump += at(x, y, 0, `<g class="bumpcar"><ellipse rx="14" ry="7" fill="${c}" stroke="${OUT}" stroke-width="1.2"/><path d="M0,-6 V-26" stroke="#6b5878" stroke-width="1.4"/></g>`); });
    add('aBumper', AM.bumper[0], AM.bumper[1], AM.bumper[2], AM.bumper[1] + 0.1, bump);
    const [h0, h1, h2, h3] = AM.haunted;
    let hh = box(h0, h1, h2, h3, 0, 74, '#6b5878', { top: '#4f4560' }) + poly([pt(h0, h3, 74), pt(h2, h3, 74), pt(h2, (h1 + h3) / 2, 110), pt(h0, (h1 + h3) / 2, 110)], '#3f3a6b', `stroke="${OUT}" stroke-width="1.2"`);
    hh += poly([pt(h2 + 0.01, 67.6, 0), pt(h2 + 0.01, 68.6, 0), pt(h2 + 0.01, 68.6, 40), pt(h2 + 0.01, 67.6, 40)], '#2c2850') + at(h2, 67.0, 60, '<g class="ghostbob"><path d="M-8,10 V-4 A8,8 0 0 1 8,-4 V10 L4,6 L0,10 L-4,6Z" fill="#fff" stroke="#6b5878" stroke-width="1.2"/><circle cx="-3" cy="-3" r="1.4" fill="#3a2e3a"/><circle cx="3" cy="-3" r="1.4" fill="#3a2e3a"/></g>');
    add('aHaunted', h0, h1, h2, h3, hh, { block: true, tap: 'trip:haunted' });
    add('aStation', 614.4, 62.0, 614.6, 62.2, sign(614.5, 62.1, 'Sunny Days Park'), { block: true, tap: 'trip:home' });
    add('aPhoto', 609.0, 71.0, 609.2, 71.2, sign(609.1, 71.1, 'Sunny Days Park  ♥', '#fff0f5'), { block: true, tap: 'trip:photo' });
  }

  // ---------- things to do ----------
  async function loveLine(K, kind, love, note, line, again) { const r = await E.earn(kind, { love, xp: Math.round(love / 3), note }); K.heartsAtMe(r ? 4 : 1); K.say(r ? `${line} +${love} love.` : again || line); }
  function scene(K, svg, words, then) {
    const ov = mk('div', 'ferrisview'); ov.innerHTML = svg + '<div class="fwords"></div>'; document.getElementById('stage').append(ov);
    const w = ov.querySelector('.fwords');
    words.forEach(([ms, t]) => setTimeout(() => { w.textContent = t; }, ms));
    setTimeout(() => { ov.classList.add('out'); setTimeout(() => ov.remove(), 600); then && then(); }, words[words.length - 1][0] + 2600);
  }
  const her = () => C().names[role() === 'you' ? 'her' : 'you'];
  function lookout(K) {
    K.wakePartner();
    scene(K, `<svg viewBox="0 0 320 200" aria-hidden="true"><rect width="320" height="200" fill="#bfe6f5"/><path d="M0,120 L60,60 L110,110 L170,40 L240,110 L290,70 L320,96 V200 H0Z" fill="#9fb4c8"/><path d="M170,40 L186,56 L160,58Z M60,60 L72,72 L50,72Z" fill="#fff"/><path d="M0,150 Q80,120 160,140 T320,130 V200 H0Z" fill="#7fbf7f"/><circle cx="270" cy="40" r="16" fill="#fff1c9"/><text x="160" y="186" text-anchor="middle" font-size="11" fill="#3a2e3a" font-weight="700">The lookout at the top of Evergreen Mountains</text></svg>`,
      [[300, 'You made it to the top, out of breath and laughing.'], [2600, `${her()}: "You can see all the way to Bloom Valley!"`]], () => loveLine(K, 'hike', 25, 'Hiked to the lookout', 'Worth every step.', 'Still the best view.'));
  }
  async function pickBerries(K, i) {
    const id = `mberry-${day()}-${i}`;
    if (E.hasRecord(id)) return K.say('This bush is picked clean for today.');
    if (!(await E.checkout(id, 0, { strawberries: 1 }, 'Picked wild berries in Evergreen Mountains', 'pick'))) return;
    K.say('A handful of wild berries (they count as strawberries in the pantry).'); K.tripChanged();
  }
  function campOut(K) {
    K.sitHere('trip:tent', true, () => {
      scene(K, `<svg viewBox="0 0 320 200" aria-hidden="true"><rect width="320" height="200" fill="#1d1838"/>${Array.from({ length: 70 }, (_, i) => `<circle class="twinkle" style="animation-delay:${-i * 0.13}s" cx="${(i * 47) % 320}" cy="${(i * 29) % 140}" r="${0.8 + (i % 3) * 0.5}" fill="#fff6c9"/>`).join('')}<path class="mv-shoot" d="M260,20 l-40,18" stroke="#fff6c9" stroke-width="2" stroke-linecap="round"/><path d="M0,170 L40,140 L80,170 L130,130 L180,170 L230,140 L320,170 V200 H0Z" fill="#2c3a2e"/><path d="M130,200 L160,150 L190,200Z" fill="#ff8fa3"/></svg>`,
        [[300, 'You lie back outside the tent and count the stars.'], [2600, `${her()}: "A shooting star! Did you make a wish?"`], [5200, 'You did. It was about the two of you.']], () => loveLine(K, 'campout', 30, 'Camped out under the stars', 'A night under the stars.', 'Another night under the stars.'));
    });
  }
  function giftShop(K) {
    const body = UWB.panel.open('Garden gift shop');
    body.append(mk('p', 'empty', 'Rare seeds for the Love Garden at 10% off, and planters from the furniture catalog.'));
    const ul = mk('ul', 'plist');
    ['seed_moonflower', 'seed_rainbow', 'seed_bluebell', 'plantfood'].forEach(k => {
      const it = E.ITEMS[k], pr = Math.round(it.price * 0.9), li = mk('li'); li.append(mk('span', '', it.name), mk('b', '', `${pr}`));
      const b = btn('Buy', 'tiny', async () => { b.disabled = true; if (!(await E.spend(pr, `${it.name} from the Botanical Gardens`, { kind: 'buy', items: { [k]: 1 } }))) K.say('Not enough Bloom Coins.'); else K.say(`${it.name} in the pantry.`); setTimeout(() => { b.disabled = false; }, 300); });
      li.append(b); ul.append(li);
    });
    body.append(ul);
    body.append(btn('Planters & garden decor', 'ghost', () => UWB.shops.openList(K, 'Planters & garden decor', ['plantFlower', 'plantSmall', 'plantBig', 'hangingPlant', 'treeSakura', 'fountain', 'flowerBed'], 'Botanical Gardens', 'Same catalog and prices as Cozy Corner, delivered to Build Mode storage.')));
  }
  // a claw machine: tap Grab when the claw is over the prize
  function claw(K, playing) {
    const body = UWB.panel.open('Glow Arcade: claw machine');
    if (!playing) {
      body.append(mk('p', 'empty', `One try for 4 Bloom Coins. Grab when the claw is right over the plush. One prize a day goes home with you (to Build Mode storage).${E.hasRecord(`claw-${day()}`) ? ' (Today\'s prize is already won, but you can still play.)' : ''}`));
      const b = btn('Insert a coin · 4', '', async () => { b.disabled = true; if (!(await E.spend(4, 'Claw machine', { kind: 'arcade' }))) { K.say('Not enough Bloom Coins.'); b.disabled = false; return; } claw(K, true); });
      body.append(b); return;
    }
    const bar = mk('div', 'tossbar claw'); bar.append(mk('b'), mk('i')); body.append(bar);
    const t0 = performance.now();
    body.append(btn('Grab!', '', async () => {
      const ph = ((performance.now() - t0) / 1100) % 2, pos = ph < 1 ? ph : 2 - ph;
      if (pos > 0.42 && pos < 0.58) {
        const first = !E.hasRecord(`claw-${day()}`), item = pick(['plushBunny', 'plushBear']);
        if (first) { await E.checkout(`claw-${day()}`, 0, {}, `Won a ${UWB.catalog.BY_ID[item].name} from the claw machine`, 'prize'); await UWB.build.purchase(item, 0, { free: true, uid: `claw-${day()}`, where: 'Cloudberry Mall' }); }
        K.bubble('me', 'Got it!'); K.heartsAtMe(3); K.say(first ? `A ${UWB.catalog.BY_ID[item].name}! It's waiting in Build Mode storage at home.` : 'Got it! (Today\'s prize is already home; this one goes back in.)');
      } else { K.bubble('me', 'Noooo!'); K.say('The claw slips. So close!'); }
      setTimeout(() => claw(K), 900);
    }));
  }
  const KEEPSAKES = [['bracelets', 'Matching friendship bracelets', 40], ['locket', 'A heart locket with both your photos', 60], ['charms', 'Two little star charms', 30]];
  function keepsakes(K) {
    const body = UWB.panel.open('Sparkle Keepsakes');
    body.append(mk('p', 'empty', 'Something small to remember today by. It goes into the scrapbook as a memory.'));
    const ul = mk('ul', 'plist');
    KEEPSAKES.forEach(([id, name, price]) => {
      const done = E.hasRecord(`keepsake-${id}`), li = mk('li'); li.append(mk('span', '', name), mk('b', '', done ? 'yours' : `${price}`));
      if (!done) { const b = btn('Buy', 'tiny', async () => { b.disabled = true; if (!(await E.charge(`keepsake-${id}`, price, `Keepsake: ${name}`, 'keepsake'))) { K.say('Not enough Bloom Coins.'); b.disabled = false; return; } await E.earn('keepsake', { love: 15, xp: 5, note: `Bought ${name.toLowerCase()} at Cloudberry Mall` }); K.heartsAtMe(4); K.say(`${name}. You each wear yours home.`); setTimeout(() => keepsakes(K), 300); }); li.append(b); }
      ul.append(li);
    });
    body.append(ul);
  }
  function sweets(K) {
    const body = UWB.panel.open('Cloud Nine Sweets');
    const ul = mk('ul', 'plist');
    [['candy', 1, 4], ['cottoncandy', 1, 6], ['macarons', 1, 15], ['icecream', 1, 12]].forEach(([k, n, pr]) => {
      const it = E.ITEMS[k]; if (!it) return;
      const li = mk('li'); li.append(mk('span', '', it.name), mk('b', '', `${pr}`));
      const b = btn('Buy', 'tiny', async () => { b.disabled = true; if (!(await E.spend(pr, `${it.name} from Cloud Nine Sweets`, { kind: 'buy', items: { [k]: n } }))) K.say('Not enough Bloom Coins.'); else K.say(`${it.name} in the pantry, ready to share.`); setTimeout(() => { b.disabled = false; }, 300); });
      li.append(b); ul.append(li);
    });
    body.append(ul);
  }
  async function ride(K, cost, name, svg, words, kind, love, line) {
    if (!TR.isOpen('amusement')) return K.say('Sunny Days Park is closed. It opens at 10 am.');
    if (cost && !(await E.spend(cost, name, { kind: 'amusement' }))) return K.say('Not enough Bloom Coins.');
    K.wakePartner();
    if (svg) scene(K, svg, words, () => loveLine(K, kind, love, name, line, line));
    else { words.forEach(([ms, who, t]) => setTimeout(() => K.bubble(who, t), ms)); setTimeout(() => loveLine(K, kind, love, name, line, line), 2400); }
  }

  function acts(K, where) {
    const out = [];
    if (where === 'mountains') {
      out.push({ id: 'trip:lookout', at: { x: MT.lookout.x + 0.4, y: MT.lookout.y + 1.2 }, r: 1.2, icon: 'sun', label: 'Take in the view from the lookout', run: () => lookout(K) });
      out.push({ id: 'trip:tent', at: SEATS['trip:tent'].stand, r: 1.2, icon: 'moon', label: 'Camp out under the stars', run: () => campOut(K) });
      out.push({ id: 'trip:fall', at: { x: 487.6, y: 28.2 }, r: 1.2, icon: 'wave', label: 'Listen to the waterfall', run: () => { K.bubble('me', 'So peaceful...'); setTimeout(() => K.bubble('partner', 'Let\'s stay a while.'), 1100); loveLine(K, 'waterfall', 8, 'By the waterfall', 'The water roars softly.'); } });
      MT.berries.forEach(([x, y], i) => { if (!E.hasRecord(`mberry-${day()}-${i}`)) out.push({ id: 'trip:berry' + i, at: { x: x + 0.7, y: y + 0.4 }, r: 0.9, icon: 'basket', label: 'Pick wild berries', run: () => pickBerries(K, i) }); });
      out.push({ id: 'trip:photo', at: { x: 499.1, y: 41.9 }, r: 1.0, icon: 'camera', label: 'Take a photo', run: () => K.takePhoto('Evergreen Mountains') });
    }
    if (where === 'gardens') {
      out.push({ id: 'trip:greenhouse', at: { x: 533.4, y: 82.0 }, r: 1.2, icon: 'flower', label: 'Visit the greenhouse', run: () => { K.say('Inside it is warm and green: orchids, a banana tree, and a cactus with one pink flower.'); loveLine(K, 'greenhouse', 8, 'Visited the greenhouse', 'You find the tiny pink cactus flower together.'); } });
      out.push({ id: 'trip:tunnel', at: { x: 539.0, y: 83.0 }, r: 1.2, icon: 'heart', label: 'Walk through the rose tunnel', run: () => { K.bubble('partner', 'It smells like roses everywhere!'); loveLine(K, 'rosewalk', 15, 'Walked the rose tunnel', 'Hand in hand under the roses.'); } });
      out.push({ id: 'trip:koi', at: { x: GD.koi.x, y: GD.koi.y + 2.0 }, r: 1.2, icon: 'wave', label: 'Feed the koi · 2', run: async () => { if (!(await E.spend(2, 'Koi food', { kind: 'gardens' }))) return K.say('Not enough Bloom Coins.'); K.sparkle(GD.koi.x, GD.koi.y, 4); loveLine(K, 'koi', 6, 'Fed the koi', 'The koi swirl up, orange and white.'); } });
      out.push({ id: 'trip:butterfly', at: GD.butterflies, r: 1.2, icon: 'petals', label: 'Butterfly garden', run: () => { K.bubble('partner', 'One landed on my hand!'); loveLine(K, 'butterfly', 8, 'In the butterfly garden', 'A blue butterfly lands on her hand.'); } });
      out.push({ id: 'trip:gshop', at: { x: GD.shop.x, y: GD.shop.y + 1.2 }, r: 1.0, icon: 'flower', label: 'Garden gift shop', run: () => giftShop(K) });
      out.push({ id: 'trip:photo', at: { x: 534.1, y: 95.9 }, r: 1.0, icon: 'camera', label: 'Take a photo', run: () => K.takePhoto('Botanical Gardens') });
    }
    if (where === 'mall') {
      const sx = i => ML.x0 + 1 + i * 6.6 + 2.8;
      out.push({ id: 'trip:sweets', at: { x: sx(0), y: ML.y0 + 2.6 }, r: 1.3, icon: 'cookie', label: 'Cloud Nine Sweets', run: () => sweets(K) });
      out.push({ id: 'trip:arcade', at: { x: sx(1), y: ML.y0 + 2.6 }, r: 1.3, icon: 'star', label: 'Claw machine', run: () => claw(K) });
      out.push({ id: 'trip:booth', at: { x: sx(2), y: ML.y0 + 2.6 }, r: 1.3, icon: 'camera', label: 'Photo booth · 5', run: async () => { if (!(await E.spend(5, 'Photo booth', { kind: 'mall' }))) return K.say('Not enough Bloom Coins.'); K.wakePartner(); setTimeout(() => K.takePhoto('Cloudberry Mall photo booth'), 400); } });
      out.push({ id: 'trip:jewel', at: { x: sx(3), y: ML.y0 + 2.6 }, r: 1.3, icon: 'heart', label: 'Sparkle Keepsakes', run: () => keepsakes(K) });
      out.push({ id: 'trip:mwish', at: { x: MALL.fountain.x, y: MALL.fountain.y + 2.4 }, r: 1.2, icon: 'coin', label: 'Toss a coin in the fountain', run: async () => { if (!(await E.spend(1, 'A wish at Cloudberry Mall', { kind: 'wish' }))) return; K.bubble('me', '*plink*'); loveLine(K, 'fountain', 6, 'Made a wish', 'A wish for the two of you.', 'Plink.'); } });
    }
    if (where === 'amusement') {
      out.push({ id: 'trip:coaster', at: { x: 595.0, y: 58.4 }, r: 1.4, icon: 'star', label: 'Roller coaster for two · 12', run: () => ride(K, 12, 'Rode the roller coaster', `<svg viewBox="0 0 320 200" aria-hidden="true"><rect width="320" height="200" fill="#bfe6f5"/><path class="coastertrack" d="M-20,160 Q40,20 100,120 T220,60 T340,140" fill="none" stroke="#e4526e" stroke-width="8"/><g class="coasterride"><rect x="-22" y="-14" width="44" height="18" rx="6" fill="#ffd27f" stroke="#6b5878" stroke-width="2"/><circle cx="-8" cy="-20" r="7" fill="#f6d2bd"/><circle cx="8" cy="-20" r="7" fill="#f6d2bd"/></g><text x="160" y="190" text-anchor="middle" font-size="11" font-weight="700" fill="#3a2e3a">Hands up!</text></svg>`, [[300, 'Click, click, click... up the first hill.'], [2400, 'WHEEEEE!'], [4200, `${her()} is laughing so hard she can't breathe.`]], 'coaster', 35, 'Wobbly legs, huge smiles.') });
      out.push({ id: 'trip:cups', at: { x: AM.cups.x, y: AM.cups.y + 3.0 }, r: 1.3, icon: 'heart', label: 'Spinning teacups · 6', run: () => ride(K, 6, 'Spun in the teacups', null, [[200, 'me', 'Faster!'], [1200, 'partner', 'I\'m so dizzy!']], 'teacups', 10, 'Round and round in a pink teacup.') });
      out.push({ id: 'trip:bumper', at: { x: 594.2, y: 70.6 }, r: 1.3, icon: 'star', label: 'Bumper cars · 6', run: () => ride(K, 6, 'Bumper cars', null, [[200, 'partner', 'Watch out!'], [1100, 'me', 'BONK!']], 'bumper', 8, 'You bumped each other at least twenty times.') });
      out.push({ id: 'trip:haunted', at: { x: 608.6, y: 68.1 }, r: 1.2, icon: 'moon', label: 'Haunted house · 8', run: () => ride(K, 8, 'Braved the haunted house', null, [[200, 'partner', 'Hold my hand...'], [1300, 'me', 'It\'s just a sheet! ...right?']], 'haunted', 15, 'She held your arm the whole way through.') });
      out.push({ id: 'trip:photo', at: { x: 609.1, y: 71.9 }, r: 1.0, icon: 'camera', label: 'Take a photo', run: () => K.takePhoto('Sunny Days Park') });
    }
    return out;
  }
  const SEATS = { 'trip:tent': { spots: [{ x: 494.8, y: 38.6 }, { x: 495.6, y: 38.6 }], stand: { x: 495.2, y: 39.6 }, view: { v: 'S', flip: 1 }, after: 'mTent' } };
  function tripState() { const d = day(); return { mberries: MT.berries.map((_, i) => i).filter(i => E.hasRecord(`mberry-${d}-${i}`)) }; }
  return { NEW, ground, pieces, acts, SEATS, tripState };
})();
