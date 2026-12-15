// Buttercup Park: the public garden grown into a real park south of the stream.
// Swings, a picnic blanket, a heart photo arch, ducks on the pond and wildflowers you can pick once a day.
UWB.park = (() => {
  const I = UWB.iso, T = UWB.town;
  const { P, pt, poly, box, shade } = I;
  const OUT = I.OUT;
  const f1 = n => n.toFixed(1);

  const SWING = { x0: 1.9, x1: 4.9, y: 42.0, seats: [{ x: 2.8, y: 42.15 }, { x: 4.0, y: 42.15 }], stand: { x: 3.4, y: 43.0 } };
  const PICNIC = { x0: 8.6, y0: 42.6, x1: 10.8, y1: 44.2, seats: [{ x: 9.3, y: 43.8 }, { x: 10.1, y: 43.2 }], stand: { x: 9.6, y: 44.8 } };
  const ARCH = { x0: 10.2, x1: 12.0, y: 48.7, spot: { x: 11.1, y: 49.6 } };
  const DUCK_SPOT = { x: 10.9, y: 31.55 };
  const FETCH_SPOT = { x: 9.0, y: 46.6 };
  const PATCHES = [{ x: 3.6, y: 38.6 }, { x: 1.6, y: 40.9 }, { x: 4.6, y: 49.6 }, { x: 8.6, y: 47.6 }, { x: 12.6, y: 44.9 }, { x: 13.0, y: 50.4 }];
  const AREA = [0.4, 27.8, 14.6, 51.4];
  const inPark = p => !!p && p.x >= AREA[0] && p.x <= AREA[2] && p.y >= AREA[1] && p.y <= AREA[3];
  const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const pickId = i => `pick-${day()}-${i}`;

  // ---------- art ----------
  function swingSVG() {
    const { x0, x1, y } = SWING;
    let s = '';
    const leg = (x, dy) => `<path d="M${pt(x, y + dy, 0)} L${pt(x, y, 92)}" stroke="#b08a6a" stroke-width="5" stroke-linecap="round"/>`;
    s += leg(x0 + 0.1, -0.35) + leg(x0 + 0.1, 0.35) + leg(x1 - 0.1, -0.35);
    s += `<path d="M${pt(x0 + 0.1, y, 92)} L${pt(x1 - 0.1, y, 92)}" stroke="#9a7458" stroke-width="6" stroke-linecap="round"/>`;
    SWING.seats.forEach(st => {
      s += `<path d="M${pt(st.x - 0.25, y, 90)} L${pt(st.x - 0.25, y, 26)} M${pt(st.x + 0.25, y, 90)} L${pt(st.x + 0.25, y, 26)}" stroke="#8d7aa8" stroke-width="1.6"/>`;
      s += box(st.x - 0.3, y - 0.12, st.x + 0.3, y + 0.12, 22, 4, '#f7a8c4');
    });
    s += leg(x1 - 0.1, 0.35);
    return s;
  }
  function picnicSVG() {
    const { x0, y0, x1, y1 } = PICNIC;
    let s = poly([pt(x0, y0), pt(x1, y0), pt(x1, y1), pt(x0, y1)], '#fff6fa', `stroke="${OUT}" stroke-width="1.2"`);
    for (let x = x0 + 0.275; x < x1; x += 0.55) s += poly([pt(x, y0), pt(x + 0.275, y0), pt(x + 0.275, y1), pt(x, y1)], '#ff8fa3', 'opacity=".45" stroke-opacity="0"');
    for (let yy = y0 + 0.2; yy < y1; yy += 0.4) s += poly([pt(x0, yy), pt(x1, yy), pt(x1, yy + 0.2), pt(x0, yy + 0.2)], '#ff8fa3', 'opacity=".3" stroke-opacity="0"');
    return s;
  }
  function basketSVG() {
    const x = 10.3, y = 42.7;
    return box(x, y, x + 0.42, y + 0.3, 0, 14, '#e9c39b', { top: '#d8b892' }) + `<path d="M${pt(x + 0.05, y + 0.15, 14)} Q${pt(x + 0.21, y + 0.15, 30)} ${pt(x + 0.37, y + 0.15, 14)}" fill="none" stroke="#b08a6a" stroke-width="2.2"/>` +
      `<g transform="translate(${f1(P(x + 0.21, y + 0.15, 16)[0])},${f1(P(x + 0.21, y + 0.15, 16)[1])})"><circle cx="-4" r="3" fill="#ff8fa3"/><circle cx="3" cy="-1" r="3" fill="#a8e6cf"/></g>`;
  }
  function archSVG() {
    const { x0, x1, y } = ARCH;
    let s = box(x0, y - 0.08, x0 + 0.16, y + 0.08, 0, 70, '#fffaf4') + box(x1 - 0.16, y - 0.08, x1, y + 0.08, 0, 70, '#fffaf4');
    const c = P((x0 + x1) / 2, y, 96);
    s += `<g transform="translate(${f1(c[0])},${f1(c[1])})"><path d="M0,22 C-46,-8 -40,-46 -14,-42 C-4,-40 0,-32 0,-28 C0,-32 4,-40 14,-42 C40,-46 46,-8 0,22Z" fill="none" stroke="#f7a8c4" stroke-width="9" stroke-linejoin="round"/>` +
      `<path d="M0,22 C-46,-8 -40,-46 -14,-42 C-4,-40 0,-32 0,-28 C0,-32 4,-40 14,-42 C40,-46 46,-8 0,22Z" fill="none" stroke="${OUT}" stroke-width="1.2"/>` +
      [[-30, -30], [-36, -10], [28, -34], [34, -12], [0, -28], [-16, 8], [16, 8]].map(([x, yy], i) => `<circle cx="${x}" cy="${yy}" r="4" fill="${i % 2 ? '#fff' : '#ffd27f'}" stroke="${OUT}" stroke-width=".8"/>`).join('') + '</g>';
    const pl = P(x1 + 0.4, y + 0.2, 0);
    s += `<g transform="translate(${f1(pl[0])},${f1(pl[1])})"><path d="M0,0 V-24" stroke="#b08a6a" stroke-width="2.2"/><rect x="-18" y="-40" width="36" height="18" rx="5" fill="#fff8f2" stroke="${OUT}" stroke-width="1.2"/><circle cx="-8" cy="-31" r="4.2" fill="none" stroke="#6b5878" stroke-width="1.6"/><rect x="-1" y="-35" width="14" height="9" rx="2" fill="#6b5878"/></g>`;
    return s;
  }
  function patchSVG(p, picked) {
    let s = '';
    for (let k = 0; k < 5; k++) {
      const a = P(p.x + ((k * 37) % 9 - 4) / 14, p.y + ((k * 53) % 7 - 3) / 14, 0);
      s += `<path d="M${f1(a[0] - 3)},${f1(a[1])} l2,-7 l1,7 l2,-6 l1,6" fill="none" stroke="#8cc883" stroke-width="1.4"/>`;
      if (!picked) s += `<g transform="translate(${f1(a[0])},${f1(a[1] - 9)})" class="wildf"><circle r="3.2" fill="${['#ffd27f', '#fff', '#c7b3f0', '#ffb3c6', '#8ec5f5'][k]}" stroke="${OUT}" stroke-width=".8"/><circle r="1.2" fill="#f2a33a"/></g>`;
    }
    return s;
  }
  function signSVG(x, y) {
    const p = P(x, y, 0);
    return box(x - 0.05, y - 0.05, x + 0.05, y + 0.05, 0, 40, '#b08a6a') +
      `<g transform="translate(${f1(p[0])},${f1(p[1] - 46)})"><rect x="-44" y="-12" width="88" height="22" rx="9" fill="#fff8e1" stroke="${OUT}" stroke-width="1.4"/><text y="4" text-anchor="middle" font-size="11.5" font-weight="800" fill="#d79b2b" font-family="Fredoka,Nunito,sans-serif">Buttercup Park</text></g>`;
  }

  // ---------- pieces ----------
  function pieces(st) {
    const out = [];
    const add = (id, x0, y0, x1, y1, svg, o = {}) => out.push(Object.assign({ id, x0, y0, x1, y1, svg, kind: 'town' }, o));
    add('pSwing', SWING.x0, SWING.y - 0.4, SWING.x1, SWING.y + 0.4, swingSVG(), { tap: 'park:swing' });
    [[SWING.x0, SWING.y - 0.45], [SWING.x0, SWING.y + 0.25], [SWING.x1 - 0.2, SWING.y - 0.45], [SWING.x1 - 0.2, SWING.y + 0.25]].forEach(([x, y], i) => add('pSwingLeg' + i, x, y, x + 0.2, y + 0.2, '', { block: true }));
    add('pBasket', 10.3, 42.7, 10.72, 43.0, basketSVG(), { block: true, tap: 'park:picnic' });
    add('pArch', ARCH.x0, ARCH.y - 0.1, ARCH.x1, ARCH.y + 0.1, archSVG(), { tap: 'park:photo' });
    add('pArchL', ARCH.x0, ARCH.y - 0.1, ARCH.x0 + 0.18, ARCH.y + 0.1, '', { block: true });
    add('pArchR', ARCH.x1 - 0.18, ARCH.y - 0.1, ARCH.x1, ARCH.y + 0.1, '', { block: true });
    const picked = (st && st.picked) || [];
    PATCHES.forEach((p, i) => add('pPatch' + i, p.x - 0.35, p.y - 0.25, p.x + 0.35, p.y + 0.25, patchSVG(p, picked.includes(i)), { tap: 'park:pick' + i }));
    add('pSignN', 13.7, 28.2, 13.9, 28.4, signSVG(13.8, 28.3), { block: true });
    add('pSignS', 14.4, 41.1, 14.6, 41.3, signSVG(14.5, 41.2), { block: true });
    return out;
  }
  function groundSVG() {
    // soft clover patches and a few buttercups around the lawn
    let s = picnicSVG();
    for (let i = 0; i < 46; i++) {
      const x = 0.8 + ((i * 47) % 134) / 10, y = 36 + ((i * 61) % 150) / 10;
      if ((x > 5.8 && x < 7.2) || (y > 39.5 && y < 40.9 && x > 6.8) || (x > PICNIC.x0 - 0.2 && x < PICNIC.x1 + 0.2 && y > PICNIC.y0 - 0.2 && y < PICNIC.y1 + 0.2)) continue;
      const p = P(x, y);
      s += `<g transform="translate(${f1(p[0])},${f1(p[1])})"><circle r="2.2" fill="#ffe27a"/><circle r="0.9" fill="#f2a33a"/></g>`;
    }
    return s;
  }
  // seats in the park: the swings and the picnic blanket
  function seat(kind) {
    if (kind === 'park:swing') return { spots: SWING.seats, stand: SWING.stand, view: { v: 'S', flip: 1 }, after: 'pSwing', swing: true };
    if (kind === 'park:picnic') return { spots: PICNIC.seats, stand: PICNIC.stand, view: { v: 'SE', flip: 1 } };
    return null;
  }
  return { SWING, PICNIC, ARCH, DUCK_SPOT, FETCH_SPOT, PATCHES, AREA, inPark, pieces, groundSVG, seat, pickId, day };
})();
