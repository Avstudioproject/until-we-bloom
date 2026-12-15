// The furniture catalog for Build Mode. Every item is drawn from simple shaded boxes in the same
// style as the house, in local coordinates (u across the item, v from its back to its front), so it
// can face any of four directions. Prices follow the shared Bloom Coins economy.
window.UWB = window.UWB || {};

UWB.catalog = (() => {
  const I = UWB.iso;
  const { P, pt, poly, box, shade } = I;
  const OUT = I.OUT;
  const WOOD = '#ead2b2', WOOD2 = '#d8b892', WHITE = '#fffaf4', CREAM = '#fff3dc', INK = '#6b5878', GOLD = '#e9c46a';
  const f1 = n => n.toFixed(1);

  // ---------- the little drawing engine ----------
  // rot 0: front faces +y, 1: +x, 2: -y, 3: -x. Footprint is W x D before turning.
  function mapper(x0, y0, W, D, rot) {
    if (rot === 1) return (u, v) => [x0 + v, y0 + W - u];
    if (rot === 2) return (u, v) => [x0 + W - u, y0 + D - v];
    if (rot === 3) return (u, v) => [x0 + D - v, y0 + u];
    return (u, v) => [x0 + u, y0 + v];
  }
  function Art(x0, y0, W, D, rot, wallZ) {
    const m = mapper(x0, y0, W, D, rot);
    const prims = [];
    const front = rot < 2;
    const push = (x, y, z, svg) => prims.push({ k: x + y, z, svg });
    const A = {
      rot, front, W, D,
      box(u0, v0, u1, v1, z, h, col, faces) {
        const a = m(u0, v0), b = m(u1, v1);
        const X0 = Math.min(a[0], b[0]), X1 = Math.max(a[0], b[0]), Y0 = Math.min(a[1], b[1]), Y1 = Math.max(a[1], b[1]);
        push((X0 + X1) / 2, (Y0 + Y1) / 2, z, box(X0, Y0, X1, Y1, z, h, col, faces));
      },
      // a flat panel on the item's front at depth v (only seen when the front faces us)
      face(u0, u1, v, z0, z1, col, extra = '') {
        if (!front) return;
        const a = m(u0, v), b = m(u1, v);
        push((a[0] + b[0]) / 2 + 0.02, (a[1] + b[1]) / 2 + 0.02, z1, poly([pt(a[0], a[1], z0), pt(b[0], b[1], z0), pt(b[0], b[1], z1), pt(a[0], a[1], z1)], col, extra));
      },
      // a flat shape on top of something, or on the floor
      top(u0, v0, u1, v1, z, col, extra = '') {
        const c = [m(u0, v0), m(u1, v0), m(u1, v1), m(u0, v1)];
        const cx = (c[0][0] + c[2][0]) / 2, cy = (c[0][1] + c[2][1]) / 2;
        push(cx, cy, z, poly(c.map(q => pt(q[0], q[1], z)), col, extra));
      },
      ell(u, v, z, rx, ry, col, extra = '') { const q = m(u, v); push(q[0], q[1], z, I.ellipseAt(q[0], q[1], z, rx, ry, col, extra || `stroke="${OUT}" stroke-width="1.2"`)); },
      dot(u, v, z, r, col, extra = '') { const q = m(u, v), p = P(q[0], q[1], z); push(q[0] + 0.01, q[1] + 0.01, z, `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${r}" fill="${col}" ${extra || `stroke="${OUT}" stroke-width="1"`}/>`); },
      raw(u, v, z, svgAt) { const q = m(u, v), p = P(q[0], q[1], z); push(q[0] + 0.03, q[1] + 0.03, z + 0.1, `<g transform="translate(${f1(p[0])},${f1(p[1])})">${svgAt}</g>`); },
      cyl(u, v, r, z, h, col) {
        const q = m(u, v), a = P(q[0], q[1], z), b = P(q[0], q[1], z + h);
        const rx = r * 45, ry = r * 22;
        push(q[0], q[1], z, `<path d="M${f1(a[0] - rx)},${f1(b[1])} V${f1(a[1])} A${f1(rx)},${f1(ry)} 0 0 0 ${f1(a[0] + rx)},${f1(a[1])} V${f1(b[1])}" fill="${shade(col, -0.08)}" stroke="${OUT}" stroke-width="1.2"/><ellipse cx="${f1(b[0])}" cy="${f1(b[1])}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${col}" stroke="${OUT}" stroke-width="1.2"/>`);
      },
      // things on a wall: u runs along the wall, z is height; drawn flat on the wall plane
      wall(u0, u1, z0, z1, col, extra = '') {
        const c = rot % 2 ? [[0.03, y0 + u0], [0.03, y0 + u1]] : [[x0 + u0, 0.03], [x0 + u1, 0.03]];
        push(0, 0, prims.length, poly([pt(c[0][0], c[0][1], z0), pt(c[1][0], c[1][1], z0), pt(c[1][0], c[1][1], z1), pt(c[0][0], c[0][1], z1)], col, extra));
      },
      wallAt(u, z, svgAt) { const q = rot % 2 ? [0.03, y0 + u] : [x0 + u, 0.03], p = P(q[0], q[1], z); push(0, 0, prims.length, `<g transform="translate(${f1(p[0])},${f1(p[1])})">${svgAt}</g>`); },
      motif(kind, u, v, z, col) { if (front || v < 0.05) A.raw(u, v, z, MOTIF(kind, col)); },
      head(u, v, look) { const q = m(u, v), p = P(q[0], q[1], 34); push(q[0] + 0.05, q[1] + 0.05, 34, `<g transform="translate(${f1(p[0])},${f1(p[1] + 36)}) scale(.56)">${I.sleepyHead(look)}</g>`); },
      out() { void wallZ; return prims.sort((a, b) => a.k - b.k || a.z - b.z).map(p => p.svg).join(''); }
    };
    return A;
  }
  function MOTIF(kind, col) {
    if (kind === 'heart') return `<path d="M0,4 l-5,-5 a3.2,3.2 0 0 1 5,-4 a3.2,3.2 0 0 1 5,4z" fill="${col}" stroke="${OUT}" stroke-width="1"/>`;
    if (kind === 'strawberry') return `<path d="M0,6 Q-6,0 -5,-3 Q0,-6 5,-3 Q6,0 0,6Z" fill="#ff8fa3" stroke="${OUT}" stroke-width="1"/><path d="M-3,-4 L0,-7 L3,-4" fill="#8ccf9e" stroke="${OUT}" stroke-width="1"/><circle cx="-1.5" cy="0" r=".7" fill="#fff6c9"/><circle cx="1.8" cy="1" r=".7" fill="#fff6c9"/>`;
    if (kind === 'blossom') return [0, 72, 144, 216, 288].map(a => `<circle cx="${f1(Math.cos(a * Math.PI / 180) * 3)}" cy="${f1(Math.sin(a * Math.PI / 180) * 3)}" r="2.4" fill="#ffd1dc" stroke="${OUT}" stroke-width=".8"/>`).join('') + '<circle r="1.4" fill="#ffd27f"/>';
    if (kind === 'moon') return `<path d="M1,-6 A6,6 0 1 0 6,3 A4.5,4.5 0 1 1 1,-6Z" fill="#fff1c9" stroke="${OUT}" stroke-width="1"/><circle cx="7" cy="-5" r="1" fill="#fff1c9"/>`;
    if (kind === 'gold') return `<rect x="-6" y="-1.5" width="12" height="3" rx="1.5" fill="${GOLD}" stroke="${OUT}" stroke-width=".8"/>`;
    if (kind === 'lace') return `<path d="M-7,0 q1.75,3 3.5,0 q1.75,3 3.5,0 q1.75,3 3.5,0 q1.75,3 3.5,0" fill="none" stroke="#fff" stroke-width="1.6"/>`;
    if (kind === 'leaf') return `<path d="M0,5 Q-6,0 0,-6 Q6,0 0,5Z" fill="#a8d5a2" stroke="${OUT}" stroke-width="1"/><path d="M0,4 V-4" stroke="${OUT}" stroke-width=".8"/>`;
    if (kind === 'snow') return `<path d="M0,-5 V5 M-4.3,-2.5 L4.3,2.5 M-4.3,2.5 L4.3,-2.5" stroke="#9fc8f0" stroke-width="1.6" stroke-linecap="round"/>`;
    return '';
  }

  // ---------- collections ----------
  const COLLECTIONS = {
    cottage: { name: 'Pastel Cottagecore', motif: 'lace', colors: ['#f7c3d2', '#c7b3f0', '#bfe3d0', '#ffe1b8'] },
    minimal: { name: 'Cozy Minimalist', motif: '', colors: ['#f4efe8', '#d9d4ce', '#c9d6e3', '#e7dccc'] },
    wood: { name: 'Natural Wood', motif: 'leaf', colors: ['#ead2b2', '#d8b892', '#c49b74', '#f1e2cc'] },
    strawberry: { name: 'Strawberry Collection', motif: 'strawberry', colors: ['#ffb3c1', '#ff8fa3', '#fff0f3', '#ffd6dd'] },
    sakura: { name: 'Cherry Blossom Collection', motif: 'blossom', colors: ['#fde0ea', '#f9c6d8', '#fff5f8', '#e9d7f2'] },
    luxury: { name: 'Modern Luxury', motif: 'gold', colors: ['#efe7f6', '#d8d2e6', '#f6efe4', '#cfdde8'] },
    vintage: { name: 'Vintage Romance', motif: 'heart', colors: ['#e8b4bc', '#d6a2ad', '#f3dfd1', '#c9b3d6'] },
    scandi: { name: 'Soft Scandinavian', motif: '', colors: ['#f2f2ee', '#dfe8e2', '#e6e1d6', '#d9e3ec'] },
    cloud: { name: 'Cloud and Moon Collection', motif: 'moon', colors: ['#dcebfb', '#c9d7f5', '#ece6fb', '#f5f7ff'] },
    seasonal: { name: 'Seasonal Collection', motif: 'snow', colors: ['#ffd9b3', '#cfe8d0', '#ffe0e8', '#e3ecf7'] }
  };
  const CATEGORIES = { bedroom: 'Bedroom', living: 'Living room', kitchen: 'Kitchen', bathroom: 'Bathroom', outdoor: 'Outdoor & garden', pets: 'Pets', decor: 'Decorations' };

  // ---------- item drawings ----------
  // Each gets (A, c, o): A is the art engine, c the chosen main colour, o extra state.
  const D = {
    bed(A, c, o, opt = {}) {
      const W = A.W, Dd = A.D, wood = opt.wood || WOOD;
      A.box(0, 0, W, Dd, 0, 16, wood);
      A.box(0, 0, W, 0.18, 0, opt.canopy ? 40 : 54, opt.head || c);
      if (opt.canopy) { [[0, 0], [W - 0.12, 0], [0, Dd - 0.12], [W - 0.12, Dd - 0.12]].forEach(([u, v]) => A.box(u, v, u + 0.12, v + 0.12, 16, 104, WHITE)); A.box(0, 0, W, Dd, 120, 5, c); }
      A.box(0.08, 0.2, W - 0.08, Dd - 0.08, 16, 10, WHITE);
      const n = opt.single ? 1 : 2;
      for (let i = 0; i < n; i++) { const pu = n === 1 ? W / 2 : W * (0.27 + i * 0.46); A.box(pu - 0.4, 0.28, pu + 0.4, 0.78, 26, 7, i ? '#ffe8ef' : '#ffffff'); }
      (o.sleepers || []).forEach((lk, i) => { if (lk) A.head(n === 1 ? W / 2 : W * (0.27 + i * 0.46), 0.55, lk); });
      A.box(0.08, 0.95, W - 0.08, Dd - 0.08, 26, 6, c, { left: shade(c, -0.06) });
      A.top(0.2, 1.1, W - 0.2, Dd - 0.2, 32.2, 'none', `stroke="${shade(c, -0.12)}" stroke-width="1" stroke-dasharray="4 3"`);
      A.top(0.08, 0.95, W - 0.08, 1.25, 32.3, shade(c, 0.14));
      A.motif(opt.motif, W / 2, 0, opt.canopy ? 30 : 42, c);
      if (opt.canopy) { A.face(0.05, 0.4, Dd - 0.05, 30, 116, shade(c, 0.1), 'opacity=".75"'); A.face(W - 0.4, W - 0.05, Dd - 0.05, 30, 116, shade(c, 0.1), 'opacity=".75"'); }
    },
    nightstand(A, c, o, opt = {}) { A.box(0, 0, A.W, A.D, 0, 30, c); A.face(0.08, A.W - 0.08, A.D, 12, 24, shade(c, -0.05)); A.motif(opt.motif || 'dot', A.W / 2, A.D, 18, GOLD); },
    wardrobe(A, c, o, opt = {}) {
      A.box(0, 0, A.W, A.D, 0, 96, c);
      A.face(0.06, A.W / 2 - 0.02, A.D, 8, 88, shade(c, -0.04)); A.face(A.W / 2 + 0.02, A.W - 0.06, A.D, 8, 88, shade(c, -0.04));
      A.dot(A.W / 2 - 0.1, A.D, 48, 2, GOLD); A.dot(A.W / 2 + 0.1, A.D, 48, 2, GOLD);
      A.motif(opt.motif, A.W / 2, A.D, 80, c);
    },
    vanity(A, c) {
      A.box(0, 0, A.W, A.D, 26, 8, c); [[0.05, 0.05], [A.W - 0.15, 0.05], [0.05, A.D - 0.15], [A.W - 0.15, A.D - 0.15]].forEach(([u, v]) => A.box(u, v, u + 0.1, v + 0.1, 0, 26, WOOD2));
      A.box(A.W / 2 - 0.35, 0, A.W / 2 + 0.35, 0.08, 34, 46, GOLD); A.face(A.W / 2 - 0.3, A.W / 2 + 0.3, 0.08, 38, 76, '#e3f2ff');
      A.cyl(A.W / 2 - 0.3, 0.3, 0.07, 34, 6, '#ffb3c6');
    },
    mirror(A, c) { A.box(0.1, 0.3, A.W - 0.1, 0.45, 0, 6, WOOD2); A.box(0.15, 0.32, A.W - 0.15, 0.4, 6, 88, c); A.face(0.22, A.W - 0.22, 0.41, 14, 86, '#e3f2ff'); },
    plush(A, c, o, opt = {}) {
      A.ell(0.25, 0.25, 6, 13, 9, c); A.raw(0.25, 0.25, 20, `<circle r="10" fill="${c}" stroke="${OUT}" stroke-width="1.2"/><circle cx="-7" cy="-8" r="4" fill="${c}" stroke="${OUT}" stroke-width="1.2"/><circle cx="7" cy="-8" r="4" fill="${c}" stroke="${OUT}" stroke-width="1.2"/><circle cx="-3" cy="-1" r="1.3" fill="${INK}"/><circle cx="3" cy="-1" r="1.3" fill="${INK}"/><ellipse cy="3" rx="3" ry="2" fill="#fff6e6"/>${opt.bunny ? `<ellipse cx="-4" cy="-14" rx="2.5" ry="7" fill="${c}" stroke="${OUT}" stroke-width="1.2"/><ellipse cx="4" cy="-14" rx="2.5" ry="7" fill="${c}" stroke="${OUT}" stroke-width="1.2"/>` : ''}`);
    },
    pillows(A, c) { A.box(0.05, 0.1, 0.5, 0.45, 0, 10, c); A.box(0.3, 0.25, 0.65, 0.55, 10, 9, shade(c, 0.15)); A.motif('heart', 0.48, 0.55, 15, '#ff8fa3'); },
    blanket(A, c) { A.box(0.05, 0.05, A.W - 0.05, A.D - 0.05, 0, 5, c); A.box(0.1, 0.1, A.W - 0.1, A.D - 0.1, 5, 5, shade(c, 0.12)); A.box(0.15, 0.15, A.W - 0.15, A.D - 0.15, 10, 5, c); },
    lamp(A, c, o) {
      A.cyl(A.W / 2, A.D / 2, 0.1, 0, 4, WOOD2); A.box(A.W / 2 - 0.03, A.D / 2 - 0.03, A.W / 2 + 0.03, A.D / 2 + 0.03, 4, 16, WOOD2);
      A.raw(A.W / 2, A.D / 2, 30, `${o.on ? '<ellipse cy="14" rx="22" ry="12" fill="#fff1c9" opacity=".45" class="lampglow"/>' : ''}<path d="M-9,0 L-6,-11 L6,-11 L9,0Z" fill="${c}" stroke="${OUT}" stroke-width="1.2"/>`);
    },
    floorLamp(A, c, o) {
      A.cyl(A.W / 2, A.D / 2, 0.14, 0, 4, WOOD2); A.box(A.W / 2 - 0.03, A.D / 2 - 0.03, A.W / 2 + 0.03, A.D / 2 + 0.03, 4, 64, WOOD2);
      A.raw(A.W / 2, A.D / 2, 84, `${o.on ? '<ellipse cy="60" rx="38" ry="18" fill="#fff1c9" opacity=".4" class="lampglow"/>' : ''}<path d="M-12,0 L-8,-16 L8,-16 L12,0Z" fill="${c}" stroke="${OUT}" stroke-width="1.2"/>`);
    },
    sofa(A, c, o, opt = {}) {
      const W = A.W, Dd = A.D;
      A.box(0, 0, W, 0.32, 0, 44, c); A.box(0, 0.32, W, Dd, 0, 18, shade(c, -0.04));
      const cushions = opt.sectional ? 3 : Math.max(1, Math.round(W / 1.1));
      for (let i = 0; i < cushions; i++) { const u0 = 0.2 + i * (W - 0.4) / cushions, u1 = 0.2 + (i + 1) * (W - 0.4) / cushions - 0.04; A.box(u0, 0.34, u1, Dd - 0.06, 18, 7, shade(c, 0.08)); A.top(u0 + 0.08, 0.42, u1 - 0.08, Dd - 0.14, 25.2, 'none', `stroke="${shade(c, -0.12)}" stroke-width="1" stroke-dasharray="3 3"`); }
      A.box(0.3, 0.3, 0.75, 0.45, 25, 14, shade(c, 0.16)); A.box(W - 0.75, 0.3, W - 0.3, 0.45, 25, 14, shade(c, 0.16));
      A.box(0, 0.25, 0.22, Dd, 0, 30, c); A.box(W - 0.22, 0.25, W, Dd, 0, 30, c);
      if (opt.sectional) A.box(W - 1.0, Dd, W, Dd + 0.01, 0, 0, c);
      A.motif(opt.motif, W / 2, 0.32, 36, c);
    },
    sectional(A, c, o, opt = {}) {
      // an L-shaped sofa: long back plus a chaise on one side
      A.box(0, 0, A.W, 0.32, 0, 44, c); A.box(0, 0.32, A.W, 1.05, 0, 18, shade(c, -0.04)); A.box(A.W - 0.95, 1.05, A.W, A.D, 0, 18, shade(c, -0.04));
      for (let i = 0; i < 3; i++) A.box(0.22 + i * 0.86, 0.34, 0.22 + (i + 1) * 0.86 - 0.05, 1.0, 18, 7, shade(c, 0.08));
      A.box(A.W - 0.9, 1.05, A.W - 0.05, A.D - 0.06, 18, 7, shade(c, 0.08));
      A.box(0, 0.25, 0.22, 1.05, 0, 30, c);
      A.motif(opt.motif, A.W / 2, 0.32, 36, c);
    },
    beanbag(A, c) { A.ell(A.W / 2, A.D / 2, 2, 26, 14, shade(c, -0.08)); A.raw(A.W / 2, A.D / 2, 10, `<path d="M-24,4 Q-26,-18 -4,-20 Q22,-22 24,2 Q12,12 -24,4Z" fill="${c}" stroke="${OUT}" stroke-width="1.2"/><path d="M-12,-6 Q0,-12 12,-5" fill="none" stroke="${shade(c, -0.12)}" stroke-width="1.4"/>`); },
    coffeeTable(A, c, o, opt = {}) { A.box(0.06, 0.06, A.W - 0.06, A.D - 0.06, 0, 14, WOOD2); A.box(0, 0, A.W, A.D, 14, 6, c); if (opt.round) A.ell(A.W / 2, A.D / 2, 20, 10, 5, shade(c, 0.1), 'stroke-opacity="0"'); },
    tv(A, c, o) {
      A.box(0, 0.1, A.W, A.D, 0, 22, c); A.face(0.08, A.W - 0.08, A.D, 6, 18, shade(c, -0.05));
      A.box(A.W / 2 - 0.15, 0.25, A.W / 2 + 0.15, 0.4, 22, 4, INK); A.box(0.15, 0.22, A.W - 0.15, 0.32, 26, 40, INK);
      A.face(0.2, A.W - 0.2, 0.33, 30, 62, o.on ? '#cfe8f7' : '#3e3450', o.on ? 'class="tvon"' : '');
    },
    mediaCabinet(A, c, o, opt = {}) { A.box(0, 0, A.W, A.D, 0, 26, c); for (let i = 0; i < 3; i++) A.face(0.08 + i * (A.W - 0.16) / 3, 0.04 + (i + 1) * (A.W - 0.16) / 3, A.D, 4, 22, shade(c, -0.05)); A.motif(opt.motif, A.W / 2, A.D, 13, c); },
    bookshelf(A, c) {
      A.box(0, 0, A.W, A.D, 0, 84, c);
      const cols = ['#f7a8c4', '#9fc8f0', '#ffd27f', '#a8e6cf', '#c7b3f0'];
      [12, 38, 64].forEach((z, r) => { A.face(0.05, A.W - 0.05, A.D, z - 2, z, shade(c, -0.12)); for (let i = 0; i < 6; i++) { const u = 0.1 + i * (A.W - 0.2) / 6; A.face(u, u + (A.W - 0.2) / 6 - 0.03, A.D + 0.001, z, z + 14 + ((i + r) % 3) * 3, cols[(i + r) % 5]); } });
    },
    fireplace(A, c, o) {
      A.box(0, 0, A.W, A.D, 0, 58, c); A.box(-0.05, -0.02, A.W + 0.05, A.D + 0.05, 58, 6, WHITE);
      A.face(0.3, A.W - 0.3, A.D, 0, 30, '#5b4a5e');
      if (o.on !== false) A.raw(A.W / 2, A.D, 8, `<path class="flame" d="M0,4 Q-9,3 -7,-6 Q-4,-12 0,-16 Q2,-9 5,-8 Q9,-3 6,2 Q4,4 0,4Z" fill="#ffb36b"/><path d="M0,3 Q-3,3 -3,-2 Q-1,-5 0,-8 Q3,-4 3,-1 Q2,3 0,3Z" fill="#ffe9a8"/>`);
    },
    console(A, c) { A.box(0.05, 0.05, A.W - 0.05, A.D - 0.05, 0, 6, c); A.dot(A.W * 0.3, A.D / 2, 6, 3.5, shade(c, -0.15)); A.raw(A.W * 0.72, A.D / 2, 7, `<rect x="-6" y="-3" width="12" height="6" rx="3" fill="${INK}"/><circle cx="-3" cy="0" r="1.2" fill="#ffd27f"/><circle cx="3" cy="0" r="1.2" fill="#ff8fa3"/>`); },
    recordPlayer(A, c, o) { A.box(0.02, 0.02, A.W - 0.02, A.D - 0.02, 0, 8, c); A.ell(A.W / 2, A.D / 2, 8, 12, 6, '#3e3450'); A.ell(A.W / 2, A.D / 2, 8.5, 3, 1.5, '#ff8fa3', 'stroke-opacity="0"'); if (o.on) A.raw(A.W / 2, A.D / 2, 24, '<g class="notes"><path d="M0,0 V-10 L7,-12 V-2" fill="none" stroke="#6b5878" stroke-width="1.6"/><ellipse cx="-2" rx="3" ry="2.2" fill="#c7b3f0"/><ellipse cx="5" cy="-2" rx="3" ry="2.2" fill="#f7a8c4"/></g>'); },
    fridge(A, c) { A.box(0, 0, A.W, A.D, 0, 96, c); A.face(0.05, A.W - 0.05, A.D, 62, 63.5, shade(c, -0.15)); A.face(A.W - 0.18, A.W - 0.13, A.D + 0.001, 68, 86, WHITE); A.face(A.W - 0.18, A.W - 0.13, A.D + 0.001, 30, 54, WHITE); A.raw(A.W / 2 - 0.1, A.D, 76, MOTIF('heart', '#ff8fa3')); },
    counter(A, c, o, opt = {}) {
      A.box(0, 0, A.W, A.D, 0, 38, c); A.box(-0.03, -0.03, A.W + 0.03, A.D + 0.03, 38, 4, opt.top || '#fffaf4');
      if (opt.sink) { A.top(0.2, 0.2, A.W - 0.2, A.D - 0.25, 42.2, '#cfe6f2'); A.box(A.W / 2 - 0.03, 0.08, A.W / 2 + 0.03, 0.14, 42, 14, '#c9c9d6'); }
      if (opt.stove) { [[0.3, 0.3], [A.W - 0.3, 0.3], [0.3, A.D - 0.35], [A.W - 0.3, A.D - 0.35]].forEach(([u, v]) => A.ell(u, v, 42.3, 7, 3.5, '#3e3450')); A.face(0.12, A.W - 0.12, A.D, 6, 28, o.on ? '#ffd7a8' : '#5b4a5e'); }
      if (!opt.sink && !opt.stove) { A.face(0.06, A.W / 2 - 0.02, A.D, 4, 34, shade(c, -0.05)); A.face(A.W / 2 + 0.02, A.W - 0.06, A.D, 4, 34, shade(c, -0.05)); }
      if (opt.island) [0.3, A.W - 0.3].forEach(u => A.box(u - 0.16, A.D + 0.1, u + 0.16, A.D + 0.42, 0, 26, WOOD2));
    },
    microwave(A, c) { A.box(0, 0.05, A.W, A.D, 0, 16, c); A.face(0.06, A.W * 0.66, A.D, 3, 13, '#3e3450'); A.dot(A.W * 0.82, A.D, 8, 1.6, '#ff8fa3'); },
    coffeeMachine(A, c) { A.box(0.05, 0.05, A.W - 0.05, A.D - 0.05, 0, 24, c); A.face(0.15, A.W - 0.15, A.D - 0.05, 4, 10, '#3e3450'); A.cyl(A.W / 2, A.D - 0.15, 0.07, 0, 7, WHITE); A.raw(A.W / 2, A.D - 0.15, 14, '<path class="steam" d="M0,0 q-3,-4 0,-8 q3,-4 0,-8" fill="none" stroke="#fff" stroke-width="1.6"/>'); },
    cabinet(A, c, o, opt = {}) { A.box(0, 0, A.W, A.D, 0, 44, c); A.face(0.06, A.W / 2 - 0.02, A.D, 4, 40, shade(c, -0.05)); A.face(A.W / 2 + 0.02, A.W - 0.06, A.D, 4, 40, shade(c, -0.05)); A.motif(opt.motif, A.W / 2, A.D, 28, c); },
    diningTable(A, c, o, opt = {}) { [[0.08, 0.08], [A.W - 0.2, 0.08], [0.08, A.D - 0.2], [A.W - 0.2, A.D - 0.2]].forEach(([u, v]) => A.box(u, v, u + 0.12, v + 0.12, 0, 32, WOOD2)); A.box(0, 0, A.W, A.D, 32, 6, c); if (opt.cloth) A.top(0.2, 0.2, A.W - 0.2, A.D - 0.2, 38.2, '#fff', 'opacity=".8"'); },
    chair(A, c, o, opt = {}) { [[0.05, 0.05], [A.W - 0.13, 0.05], [0.05, A.D - 0.13], [A.W - 0.13, A.D - 0.13]].forEach(([u, v]) => A.box(u, v, u + 0.08, v + 0.08, 0, 20, WOOD2)); A.box(0, 0, A.W, A.D, 20, 5, c); A.box(0, 0, A.W, 0.08, 25, 30, c); A.motif(opt.motif, A.W / 2, 0.08, 44, c); },
    stool(A, c) { A.box(A.W / 2 - 0.05, A.D / 2 - 0.05, A.W / 2 + 0.05, A.D / 2 + 0.05, 0, 22, WOOD2); A.cyl(A.W / 2, A.D / 2, 0.2, 22, 5, c); },
    bathtub(A, c, o, opt = {}) {
      A.box(0, 0, A.W, A.D, 0, 26, c); A.top(0.12, 0.12, A.W - 0.12, A.D - 0.12, 26.2, '#cfe8f7');
      A.raw(A.W * 0.3, A.D / 2, 28, '<g class="bubbles"><circle r="4" fill="#fff" opacity=".9"/><circle cx="6" cy="-2" r="3" fill="#fff" opacity=".9"/><circle cx="-5" cy="-3" r="2.5" fill="#fff" opacity=".9"/></g>');
      if (opt.claw) [[0.1, 0.1], [A.W - 0.2, 0.1], [0.1, A.D - 0.2], [A.W - 0.2, A.D - 0.2]].forEach(([u, v]) => A.dot(u + 0.05, v + 0.05, 0, 2.5, GOLD));
    },
    shower(A, c) {
      A.box(0, 0, A.W, A.D, 0, 5, WHITE); A.box(0, 0, A.W, 0.06, 5, 100, c);
      A.box(A.W - 0.04, 0.06, A.W, A.D, 5, 96, '#dff1fb', { top: '#dff1fb' }); A.face(0, A.W, A.D, 5, 101, '#dff1fb', 'opacity=".45"');
      A.raw(A.W / 2, 0.15, 96, `<rect x="-6" y="-2" width="12" height="4" rx="2" fill="#c9c9d6" stroke="${OUT}" stroke-width="1"/>`);
    },
    toilet(A, c) { A.box(0.1, 0, A.W - 0.1, 0.25, 0, 46, c); A.ell(A.W / 2, 0.55, 0, 13, 8, c); A.box(0.18, 0.3, A.W - 0.18, A.D - 0.05, 0, 20, c); A.ell(A.W / 2, 0.6, 20.5, 11, 6, shade(c, 0.12)); },
    bathSink(A, c) { A.box(A.W / 2 - 0.1, 0.25, A.W / 2 + 0.1, 0.45, 0, 32, c); A.box(0, 0, A.W, A.D, 32, 8, c); A.top(0.12, 0.12, A.W - 0.12, A.D - 0.15, 40.2, '#cfe6f2'); A.box(A.W / 2 - 0.03, 0.02, A.W / 2 + 0.03, 0.08, 40, 12, '#c9c9d6'); },
    towelRack(A, c) { A.box(0.02, 0.1, 0.1, 0.2, 0, 70, WOOD2); A.box(A.W - 0.1, 0.1, A.W - 0.02, 0.2, 0, 70, WOOD2); A.box(0.02, 0.1, A.W - 0.02, 0.2, 62, 4, WOOD2); A.face(0.15, A.W - 0.15, 0.21, 30, 64, c); A.face(0.15, A.W - 0.15, 0.211, 36, 38, shade(c, -0.1)); },
    duck(A, c) { A.raw(A.W / 2, A.D / 2, 6, `<ellipse cy="2" rx="8" ry="5" fill="#ffd27f" stroke="${OUT}" stroke-width="1.1"/><circle cx="4" cy="-4" r="4.5" fill="#ffd27f" stroke="${OUT}" stroke-width="1.1"/><path d="M8,-4 l4,1 -4,1z" fill="#ffb36b"/><circle cx="5" cy="-5" r=".9" fill="${INK}"/>`); A.cyl(A.W - 0.12, 0.12, 0.05, 0, 9, c); },
    bench(A, c, o, opt = {}) { [[0.05, 0.08], [A.W - 0.15, 0.08], [0.05, A.D - 0.15], [A.W - 0.15, A.D - 0.15]].forEach(([u, v]) => A.box(u, v, u + 0.1, v + 0.1, 0, 18, WOOD2)); A.box(0, 0, A.W, A.D, 18, 5, c); if (opt.back) A.box(0, 0, A.W, 0.08, 23, 26, c); A.motif(opt.motif, A.W / 2, 0.08, 40, c); },
    swing(A, c) {
      [0, A.W - 0.1].forEach(u => { A.box(u, 0, u + 0.1, 0.1, 0, 110, WOOD2); A.box(u, A.D - 0.1, u + 0.1, A.D, 0, 110, WOOD2); });
      A.box(0, A.D / 2 - 0.05, A.W, A.D / 2 + 0.05, 110, 6, WOOD2);
      A.raw(A.W / 2, A.D / 2, 30, `<g class="swingseat"><path d="M-22,0 V-80 M22,0 V-80" stroke="${INK}" stroke-width="1.4"/><path d="M-26,0 L26,0 L26,5 L-26,5Z" fill="${c}" stroke="${OUT}" stroke-width="1.2"/></g>`);
    },
    hammock(A, c) { [0, A.W - 0.12].forEach(u => A.box(u, A.D / 2 - 0.06, u + 0.12, A.D / 2 + 0.06, 0, 56, WOOD2)); A.raw(A.W / 2, A.D / 2, 30, `<path d="M-${A.W * 28},-10 Q0,30 ${A.W * 28},-10" fill="none" stroke="${OUT}" stroke-width="1.2"/><path d="M-${A.W * 26},-9 Q0,26 ${A.W * 26},-9 Q0,14 -${A.W * 26},-9Z" fill="${c}" stroke="${OUT}" stroke-width="1.2"/>`); },
    picnicTable(A, c) { A.box(0.1, 0, A.W - 0.1, 0.3, 0, 16, WOOD2); A.box(0.1, A.D - 0.3, A.W - 0.1, A.D, 0, 16, WOOD2); [[0.3, 0.45], [A.W - 0.4, 0.45]].forEach(([u, v]) => A.box(u, v, u + 0.1, v + 0.6, 0, 30, WOOD2)); A.box(0, 0.35, A.W, A.D - 0.35, 30, 5, c); A.top(0.2, 0.45, A.W - 0.2, A.D - 0.45, 35.2, '#fff', 'opacity=".5"'); },
    flowerBed(A, c) { A.box(0, 0, A.W, A.D, 0, 12, WOOD2); A.top(0.06, 0.06, A.W - 0.06, A.D - 0.06, 12.2, '#a07c5e'); for (let i = 0; i < Math.round(A.W * 3); i++) { const u = 0.2 + (i % Math.round(A.W * 1.5)) * 0.65, v = i < A.W * 1.5 ? 0.3 : A.D - 0.3; if (u < A.W - 0.1) A.raw(u, v, 14, `<path d="M0,0 V-12" stroke="#7fb38a" stroke-width="1.6"/><circle cy="-14" r="4.5" fill="${[c, '#ffd27f', '#c7b3f0', '#fff'][i % 4]}" stroke="${OUT}" stroke-width="1"/><circle cy="-14" r="1.5" fill="#ffd27f"/>`); } },
    tree(A, c, o, opt = {}) {
      A.box(A.W / 2 - 0.12, A.D / 2 - 0.12, A.W / 2 + 0.12, A.D / 2 + 0.12, 0, 60, '#b08a6a');
      if (opt.pine) A.raw(A.W / 2, A.D / 2, 50, `<path d="M0,-90 L30,-10 L-30,-10Z M0,-60 L36,20 L-36,20Z" fill="${c}" stroke="${OUT}" stroke-width="1.2"/>${o.lights ? [[-12, 8], [10, -4], [0, -36], [-8, -20], [14, 14]].map(([x, y], i) => `<circle class="twinkle" style="animation-delay:${i * 0.3}s" cx="${x}" cy="${y}" r="3" fill="${['#ffd27f', '#ff8fa3', '#9fc8f0'][i % 3]}"/>`).join('') : ''}`);
      else A.raw(A.W / 2, A.D / 2, 60, `<g class="leafy"><circle cx="-18" cy="-6" r="22" fill="${c}" stroke="${OUT}" stroke-width="1.2"/><circle cx="18" cy="-8" r="22" fill="${c}" stroke="${OUT}" stroke-width="1.2"/><circle cy="-28" r="26" fill="${shade(c, 0.06)}" stroke="${OUT}" stroke-width="1.2"/>${opt.blossom ? [[-16, -12], [12, -24], [4, -2], [-4, -34], [22, -4]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#fff"/>`).join('') : ''}</g>`);
    },
    fountain(A, c) { A.box(0, 0, A.W, A.D, 0, 16, c); A.top(0.12, 0.12, A.W - 0.12, A.D - 0.12, 16.2, '#bfe3f5'); A.cyl(A.W / 2, A.D / 2, 0.12, 16, 30, c); A.ell(A.W / 2, A.D / 2, 46, 16, 8, c); A.raw(A.W / 2, A.D / 2, 52, '<g class="fountain"><path d="M0,0 q-10,-16 -18,6 M0,0 q10,-16 18,6 M0,0 V-14" fill="none" stroke="#9fd0ea" stroke-width="2.2" stroke-linecap="round"/></g>'); },
    fence(A, c) { for (let u = 0; u <= A.W + 0.01; u += A.W / 2) A.box(Math.min(u, A.W - 0.1), 0, Math.min(u, A.W - 0.1) + 0.1, A.D, 0, 30, c); A.box(0, 0.02, A.W, A.D - 0.02, 12, 4, c); A.box(0, 0.02, A.W, A.D - 0.02, 22, 4, c); },
    path(A, c) { for (let i = 0; i < 3; i++) A.ell(0.3 + (i % 2) * 0.35, 0.3 + i * 0.65, 0.4, 13, 6, c); },
    outdoorLight(A, c, o) { A.box(A.W / 2 - 0.05, A.D / 2 - 0.05, A.W / 2 + 0.05, A.D / 2 + 0.05, 0, 66, INK); A.raw(A.W / 2, A.D / 2, 74, `${o.on ? '<ellipse cy="74" rx="34" ry="16" fill="#fff1c9" opacity=".35" class="lampglow"/><circle r="12" fill="#fff6c9" opacity=".5"/>' : ''}<rect x="-6" y="-8" width="12" height="14" rx="3" fill="${c}" stroke="${OUT}" stroke-width="1.2"/>`); },
    vegPlot(A, c) { A.box(0, 0, A.W, A.D, 0, 8, WOOD2); A.top(0.06, 0.06, A.W - 0.06, A.D - 0.06, 8.2, '#8f6b50'); for (let u = 0.3; u < A.W; u += 0.5) for (let v = 0.3; v < A.D; v += 0.5) A.raw(u, v, 10, `<path d="M0,0 Q-5,-6 -2,-10 M0,0 Q5,-6 2,-10" fill="none" stroke="#7fb38a" stroke-width="2"/>${(u + v) % 1 < 0.5 ? `<circle cx="0" cy="-2" r="2.6" fill="${c}"/>` : ''}`); },
    petBed(A, c) { A.ell(A.W / 2, A.D / 2, 0, A.W * 26, A.D * 13, shade(c, -0.08)); A.ell(A.W / 2, A.D / 2, 7, A.W * 22, A.D * 10, c); A.ell(A.W / 2, A.D / 2, 7.5, A.W * 14, A.D * 6.5, shade(c, 0.12), 'stroke-opacity="0"'); },
    petBowls(A, c, o) { [0.18, A.W - 0.18].forEach((u, i) => { A.ell(u, A.D / 2, 0, 8, 4, c); A.ell(u, A.D / 2, 4, 6.5, 3, i ? '#bfe3f5' : (o.full ? '#c9905e' : '#f3e6d8')); }); },
    petHouse(A, c) { A.box(0, 0, A.W, A.D, 0, 40, c); A.face(A.W / 2 - 0.25, A.W / 2 + 0.25, A.D, 0, 26, '#5b4a5e'); A.box(-0.08, -0.08, A.W + 0.08, A.D + 0.08, 40, 8, shade(c, -0.2)); A.raw(A.W / 2, A.D / 2, 56, `<path d="M-30,0 L0,-18 L30,0Z" fill="${shade(c, -0.2)}" stroke="${OUT}" stroke-width="1.2"/>`); A.motif('heart', A.W / 2, A.D, 34, '#ff8fa3'); },
    petToy(A, c) { A.raw(0.2, 0.2, 3, `<path d="M-8,0 h16 M-10,-3 a3,3 0 1 0 0,6 M10,-3 a3,3 0 1 1 0,6" stroke="${c}" stroke-width="4" stroke-linecap="round" fill="none"/>`); A.dot(0.45, 0.45, 4, 4, '#c8e66f'); },
    playground(A, c) { A.box(0, 0, 0.8, 0.8, 0, 30, c); A.box(0.8, 0.1, A.W, 0.7, 0, 6, shade(c, -0.1)); A.box(0.1, 0.1, 0.7, 0.7, 30, 4, WOOD2); A.raw(0.4, 0.4, 34, '<path d="M0,0 V-24" stroke="#b08a6a" stroke-width="3"/><path d="M0,-24 l12,4 -12,4z" fill="#ff8fa3"/>'); },
    plant(A, c, o, opt = {}) {
      const s = opt.big ? 1.5 : 1;
      A.cyl(A.W / 2, A.D / 2, 0.14 * s, 0, 14 * s, c);
      A.raw(A.W / 2, A.D / 2, 14 * s, `<g class="leafy">${[-10, 0, 10, -5, 5].map((x, i) => `<path d="M0,0 Q${x * s},${-14 * s - i * 3} ${x * 1.6 * s},${-24 * s - (i % 2) * 8}" fill="none" stroke="#7fb38a" stroke-width="${2.4 * s}" stroke-linecap="round"/><ellipse cx="${x * 1.6 * s}" cy="${-24 * s - (i % 2) * 8}" rx="${5 * s}" ry="${3 * s}" fill="#a8d5a2" stroke="${OUT}" stroke-width=".9"/>`).join('')}${opt.flower ? `<circle cy="${-30 * s}" r="${4 * s}" fill="#ff8fa3" stroke="${OUT}" stroke-width=".9"/>` : ''}</g>`);
    },
    rug(A, c, o, opt = {}) { if (opt.round) { A.ell(A.W / 2, A.D / 2, 0.3, A.W * 22, A.D * 11, c); A.ell(A.W / 2, A.D / 2, 0.4, A.W * 16, A.D * 8, 'none', `stroke="#fff" stroke-width="2" stroke-dasharray="5 5"`); } else { A.top(0, 0, A.W, A.D, 0.3, c, `stroke="${OUT}" stroke-width="1.2"`); A.top(0.15, 0.15, A.W - 0.15, A.D - 0.15, 0.4, 'none', 'stroke="#fff" stroke-width="2" stroke-dasharray="5 5"'); } },
    curtains(A, c) { A.wall(0, 0.35, 36, 112, c); A.wall(A.W - 0.35, A.W, 36, 112, c); A.wall(-0.05, A.W + 0.05, 112, 116, WOOD2); },
    painting(A, c, o, opt = {}) { A.wall(0, A.W, 58, 98, WOOD); A.wall(0.06, A.W - 0.06, 62, 94, c); A.wallAt(A.W / 2, 76, opt.art === 'moon' ? MOTIF('moon') : opt.art === 'heart' ? MOTIF('heart', '#ff8fa3') : `<path d="M-14,6 L-4,-6 L4,2 L10,-4 L16,6Z" fill="#a8d5a2" stroke="${OUT}" stroke-width=".9"/><circle cx="8" cy="-10" r="4" fill="#fff1c9"/>`); },
    frame(A, c, o) { A.wall(0, A.W, 70, 96, c); A.wall(0.05, A.W - 0.05, 73, 93, '#fff'); const ph = o && o.photo && UWB.scrapbook ? UWB.scrapbook.mini(o.photo) : ''; A.wallAt(A.W / 2, 83, ph || MOTIF('heart', '#f7a8c4')); },
    clock(A, c) { A.wallAt(A.W / 2, 92, `<circle r="12" fill="#fff" stroke="${c}" stroke-width="3.4"/><path d="M0,-7 V0 l5,3" fill="none" stroke="${INK}" stroke-width="1.6"/>`); },
    candles(A, c, o) { [[0.15, 0.2, 14], [0.32, 0.3, 10], [0.22, 0.4, 8]].forEach(([u, v, h]) => { A.cyl(u, v, 0.05, 0, h, c); if (o.on !== false) A.raw(u, v, h + 2, '<path class="flame" d="M0,0 Q-2,-3 0,-7 Q2,-3 0,0Z" fill="#ffb36b"/>'); }); },
    stringLights(A) { const cols = ['#ffd27f', '#f7a8c4', '#9fd8f0', '#c7b3f0']; for (let i = 0; i <= 8; i++) { const u = i / 8 * A.W; A.wallAt(u, 104 - Math.sin(i / 8 * Math.PI) * 10, `<circle class="twinkle" style="animation-delay:${-i * 0.3}s" r="3" fill="${cols[i % 4]}"/>`); } },
    vase(A, c) { A.raw(A.W / 2, A.D / 2, 0, `<path d="M-5,0 Q-8,-8 -4,-14 L4,-14 Q8,-8 5,0Z" fill="${c}" stroke="${OUT}" stroke-width="1.1"/>${[[-5, -24, '#ff8fa3'], [0, -28, '#ffd27f'], [5, -23, '#c7b3f0']].map(([x, y, f]) => `<path d="M0,-14 L${x},${y}" stroke="#7fb38a" stroke-width="1.4"/><circle cx="${x}" cy="${y}" r="3.6" fill="${f}" stroke="${OUT}" stroke-width=".9"/>`).join('')}`); },
    heartDecor(A, c, o, opt = {}) { const s = opt.big ? 2.2 : 1.2; A.box(A.W / 2 - 0.06, A.D / 2 - 0.06, A.W / 2 + 0.06, A.D / 2 + 0.06, 0, opt.big ? 6 : 2, WOOD2); A.raw(A.W / 2, A.D / 2, opt.big ? 6 : 2, `<g transform="scale(${s})"><path d="M0,0 l-9,-9 a5.8,5.8 0 0 1 9,-7.5 a5.8,5.8 0 0 1 9,7.5z" fill="${c}" stroke="${OUT}" stroke-width="${1.2 / s}"/></g>`); },
    pumpkin(A, c) { A.raw(A.W / 2, A.D / 2, 0, `<ellipse cx="-6" cy="-9" rx="8" ry="9" fill="${c}" stroke="${OUT}" stroke-width="1.1"/><ellipse cx="6" cy="-9" rx="8" ry="9" fill="${c}" stroke="${OUT}" stroke-width="1.1"/><ellipse cy="-9" rx="8" ry="10" fill="${shade(c, 0.08)}" stroke="${OUT}" stroke-width="1.1"/><path d="M0,-19 q2,-5 5,-6" stroke="#7fb38a" stroke-width="2.4" fill="none"/>`); },
    snowman(A, c) { A.raw(A.W / 2, A.D / 2, 0, `<circle cy="-12" r="13" fill="#fff" stroke="${OUT}" stroke-width="1.2"/><circle cy="-32" r="9" fill="#fff" stroke="${OUT}" stroke-width="1.2"/><path d="M-9,-38 Q0,-44 9,-38" fill="none" stroke="${c}" stroke-width="5"/><path d="M-7,-26 h14" stroke="${c}" stroke-width="4"/><path d="M0,-32 l7,2 -7,1z" fill="#ffb36b"/><circle cx="-3" cy="-35" r="1.2" fill="${INK}"/><circle cx="3" cy="-35" r="1.2" fill="${INK}"/>`); }
  };

  // ---------- the catalog ----------
  // w, d: footprint in tiles (before turning). top: height of a surface small things can sit on.
  // small: can sit on surfaces, never blocks. flat: on the floor, never blocks. wall: hangs on a back wall.
  // func: what it does in the game. seats: where people sit, in local coordinates.
  const ITEMS = [];
  const add = (o) => ITEMS.push(Object.assign({ colors: (COLLECTIONS[o.col] || COLLECTIONS.minimal).colors }, o));
  // bedroom
  add({ id: 'bedSingle', name: 'Single bed', cat: 'bedroom', col: 'minimal', price: 180, w: 1.4, d: 2.6, art: (A, c, o) => D.bed(A, c, o, { single: true }), func: 'bed' });
  add({ id: 'bedCottage', name: 'Cottage double bed', cat: 'bedroom', col: 'cottage', price: 380, w: 2.4, d: 3.0, art: (A, c, o) => D.bed(A, c, o, { motif: 'lace' }), func: 'bed' });
  add({ id: 'bedStrawberry', name: 'Strawberry bed', cat: 'bedroom', col: 'strawberry', price: 560, w: 2.4, d: 3.0, art: (A, c, o) => D.bed(A, c, o, { motif: 'strawberry', head: '#ff8fa3' }), func: 'bed' });
  add({ id: 'bedCloud', name: 'Cloud and moon bed', cat: 'bedroom', col: 'cloud', price: 900, w: 2.4, d: 3.0, art: (A, c, o) => D.bed(A, c, o, { motif: 'moon' }), func: 'bed' });
  add({ id: 'bedCanopy', name: 'Romantic canopy bed', cat: 'bedroom', col: 'vintage', price: 1600, premium: true, w: 2.5, d: 3.0, art: (A, c, o) => D.bed(A, c, o, { canopy: true, motif: 'heart' }), func: 'bed' });
  add({ id: 'nightstand', name: 'Bedside table', cat: 'bedroom', col: 'wood', price: 70, w: 0.8, d: 0.7, top: 30, art: (A, c) => D.nightstand(A, c, {}, { motif: 'leaf' }) });
  add({ id: 'nightstandSakura', name: 'Blossom bedside table', cat: 'bedroom', col: 'sakura', price: 110, w: 0.8, d: 0.7, top: 30, art: (A, c) => D.nightstand(A, c, {}, { motif: 'blossom' }) });
  add({ id: 'wardrobe', name: 'Wardrobe', cat: 'bedroom', col: 'scandi', price: 260, w: 1.4, d: 0.8, art: (A, c) => D.wardrobe(A, c), func: 'wardrobe' });
  add({ id: 'wardrobeVintage', name: 'Vintage wardrobe', cat: 'bedroom', col: 'vintage', price: 520, w: 1.6, d: 0.8, art: (A, c) => D.wardrobe(A, c, {}, { motif: 'heart' }), func: 'wardrobe' });
  add({ id: 'vanity', name: 'Vanity table', cat: 'bedroom', col: 'cottage', price: 240, w: 1.3, d: 0.7, art: (A, c) => D.vanity(A, c), func: 'vanity' });
  add({ id: 'mirror', name: 'Standing mirror', cat: 'bedroom', col: 'luxury', price: 120, w: 0.8, d: 0.6, art: (A, c) => D.mirror(A, GOLD), colors: [GOLD, '#fffaf4', '#d8b892', '#c7b3f0'] });
  add({ id: 'plushBear', name: 'Bear plushie', cat: 'bedroom', col: 'cottage', price: 25, w: 0.5, d: 0.5, small: true, art: (A, c) => D.plush(A, c), colors: ['#e9c39b', '#f7c3d2', '#c7b3f0', '#fff3dc'] });
  add({ id: 'plushBunny', name: 'Bunny plushie', cat: 'bedroom', col: 'sakura', price: 30, w: 0.5, d: 0.5, small: true, art: (A, c) => D.plush(A, c, {}, { bunny: true }), colors: ['#fff5f8', '#f9c6d8', '#dcebfb', '#fff3dc'] });
  add({ id: 'pillows', name: 'Decorative pillows', cat: 'bedroom', col: 'vintage', price: 20, w: 0.7, d: 0.6, small: true, art: (A, c) => D.pillows(A, c) });
  add({ id: 'blanket', name: 'Folded blanket', cat: 'bedroom', col: 'cottage', price: 18, w: 0.7, d: 0.5, small: true, art: (A, c) => D.blanket(A, c) });
  add({ id: 'bedLamp', name: 'Bedside lamp', cat: 'bedroom', col: 'cottage', price: 35, w: 0.4, d: 0.4, small: true, art: (A, c, o) => D.lamp(A, c, o), func: 'lamp' });
  // living room
  add({ id: 'loveseat', name: 'Cozy loveseat', cat: 'living', col: 'cottage', price: 190, w: 1.9, d: 1.0, art: (A, c) => D.sofa(A, c, {}, { motif: 'lace' }), func: 'seat', seats: [[0.6, 0.6], [1.3, 0.6]] });
  add({ id: 'sofaScandi', name: 'Scandi sofa', cat: 'living', col: 'scandi', price: 340, w: 2.6, d: 1.05, art: (A, c) => D.sofa(A, c), func: 'seat', seats: [[0.75, 0.62], [1.85, 0.62]] });
  add({ id: 'sofaStrawberry', name: 'Strawberry sofa', cat: 'living', col: 'strawberry', price: 480, w: 2.6, d: 1.05, art: (A, c) => D.sofa(A, c, {}, { motif: 'strawberry' }), func: 'seat', seats: [[0.75, 0.62], [1.85, 0.62]] });
  add({ id: 'sofaCloud', name: 'Cloud sofa', cat: 'living', col: 'cloud', price: 640, w: 2.8, d: 1.1, art: (A, c) => D.sofa(A, c, {}, { motif: 'moon' }), func: 'seat', seats: [[0.8, 0.65], [2.0, 0.65]] });
  add({ id: 'sectional', name: 'Luxury sectional', cat: 'living', col: 'luxury', price: 1500, premium: true, w: 2.8, d: 2.0, art: (A, c) => D.sectional(A, c, {}, { motif: 'gold' }), func: 'seat', seats: [[0.7, 0.65], [1.55, 0.65], [2.35, 1.45]] });
  add({ id: 'coffeeTable', name: 'Coffee table', cat: 'living', col: 'wood', price: 90, w: 1.5, d: 0.8, top: 20, art: (A, c) => D.coffeeTable(A, c) });
  add({ id: 'coffeeRound', name: 'Round marble table', cat: 'living', col: 'luxury', price: 220, w: 1.1, d: 1.1, top: 20, art: (A, c) => D.coffeeTable(A, c, {}, { round: true }) });
  add({ id: 'tv', name: 'Television', cat: 'living', col: 'minimal', price: 420, w: 1.8, d: 0.6, art: (A, c, o) => D.tv(A, c, o), func: 'tv' });
  add({ id: 'mediaCabinet', name: 'Entertainment cabinet', cat: 'living', col: 'wood', price: 160, w: 1.9, d: 0.6, top: 26, art: (A, c) => D.mediaCabinet(A, c, {}, { motif: 'leaf' }) });
  add({ id: 'bookshelf', name: 'Bookshelf', cat: 'living', col: 'wood', price: 150, w: 1.2, d: 0.5, top: 84, art: (A, c) => D.bookshelf(A, c) });
  add({ id: 'beanbag', name: 'Bean bag', cat: 'living', col: 'cottage', price: 85, w: 1.0, d: 1.0, art: (A, c) => D.beanbag(A, c), func: 'seat', seats: [[0.5, 0.5]] });
  add({ id: 'fireplace', name: 'Brick fireplace', cat: 'living', col: 'vintage', price: 700, premium: true, w: 1.6, d: 0.7, art: (A, c, o) => D.fireplace(A, c, o), func: 'fire', colors: ['#f3dfd1', '#e8b4bc', '#fffaf4', '#d8d2e6'] });
  add({ id: 'console', name: 'Gaming console', cat: 'living', col: 'minimal', price: 300, w: 0.6, d: 0.4, small: true, art: (A, c) => D.console(A, c), func: 'games' });
  add({ id: 'recordPlayer', name: 'Record player', cat: 'living', col: 'vintage', price: 140, w: 0.6, d: 0.6, small: true, art: (A, c, o) => D.recordPlayer(A, c, o), func: 'music' });
  add({ id: 'floorLamp', name: 'Floor lamp', cat: 'living', col: 'scandi', price: 75, w: 0.5, d: 0.5, art: (A, c, o) => D.floorLamp(A, c, o), func: 'lamp' });
  // kitchen
  add({ id: 'fridge', name: 'Refrigerator', cat: 'kitchen', col: 'cloud', price: 650, w: 1.0, d: 0.85, art: (A, c) => D.fridge(A, c), func: 'fridge' });
  add({ id: 'fridgeRetro', name: 'Retro strawberry fridge', cat: 'kitchen', col: 'strawberry', price: 980, premium: true, w: 1.0, d: 0.85, art: (A, c) => D.fridge(A, c), func: 'fridge' });
  add({ id: 'counter', name: 'Kitchen counter', cat: 'kitchen', col: 'scandi', price: 140, w: 1.1, d: 0.9, top: 42, art: (A, c) => D.counter(A, c) });
  add({ id: 'counterSink', name: 'Counter with sink', cat: 'kitchen', col: 'scandi', price: 260, w: 1.1, d: 0.9, art: (A, c) => D.counter(A, c, {}, { sink: true }), func: 'wash' });
  add({ id: 'stove', name: 'Stove and oven', cat: 'kitchen', col: 'minimal', price: 520, w: 1.1, d: 0.9, art: (A, c, o) => D.counter(A, c, o, { stove: true }), func: 'stove' });
  add({ id: 'island', name: 'Kitchen island', cat: 'kitchen', col: 'luxury', price: 900, premium: true, w: 2.0, d: 1.0, top: 42, art: (A, c) => D.counter(A, c, {}, { island: true, top: '#f1edf5' }) });
  add({ id: 'microwave', name: 'Microwave', cat: 'kitchen', col: 'minimal', price: 200, w: 0.7, d: 0.5, small: true, art: (A, c) => D.microwave(A, c), func: 'treat' });
  add({ id: 'coffeeMachine', name: 'Coffee machine', cat: 'kitchen', col: 'cottage', price: 240, w: 0.5, d: 0.5, small: true, art: (A, c) => D.coffeeMachine(A, c), func: 'treat' });
  add({ id: 'cabinet', name: 'Kitchen cabinet', cat: 'kitchen', col: 'sakura', price: 130, w: 1.2, d: 0.6, top: 44, art: (A, c) => D.cabinet(A, c, {}, { motif: 'blossom' }) });
  add({ id: 'table2', name: 'Table for two', cat: 'kitchen', col: 'wood', price: 110, w: 1.2, d: 1.0, top: 38, art: (A, c) => D.diningTable(A, c) });
  add({ id: 'table4', name: 'Dining table', cat: 'kitchen', col: 'vintage', price: 240, w: 2.2, d: 1.2, top: 38, art: (A, c) => D.diningTable(A, c, {}, { cloth: true }) });
  add({ id: 'chair', name: 'Dining chair', cat: 'kitchen', col: 'wood', price: 60, w: 0.6, d: 0.6, art: (A, c) => D.chair(A, c), func: 'seat', seats: [[0.3, 0.32]] });
  add({ id: 'chairHeart', name: 'Heart-back chair', cat: 'kitchen', col: 'vintage', price: 130, w: 0.6, d: 0.6, art: (A, c) => D.chair(A, c, {}, { motif: 'heart' }), func: 'seat', seats: [[0.3, 0.32]] });
  add({ id: 'stool', name: 'Counter stool', cat: 'kitchen', col: 'scandi', price: 45, w: 0.5, d: 0.5, art: (A, c) => D.stool(A, c), func: 'seat', seats: [[0.25, 0.25]] });
  // bathroom
  add({ id: 'bathtub', name: 'Bathtub', cat: 'bathroom', col: 'scandi', price: 560, w: 1.0, d: 2.0, art: (A, c) => D.bathtub(A, c), func: 'wash' });
  add({ id: 'clawTub', name: 'Clawfoot bathtub', cat: 'bathroom', col: 'luxury', price: 1300, premium: true, w: 1.0, d: 2.0, art: (A, c) => D.bathtub(A, c, {}, { claw: true }), func: 'wash' });
  add({ id: 'shower', name: 'Glass shower', cat: 'bathroom', col: 'minimal', price: 640, w: 1.2, d: 1.2, art: (A, c) => D.shower(A, c), func: 'wash' });
  add({ id: 'toilet', name: 'Toilet', cat: 'bathroom', col: 'minimal', price: 180, w: 0.7, d: 0.9, art: (A, c) => D.toilet(A, c), colors: ['#ffffff', '#f4efe8', '#dcebfb', '#fde0ea'] });
  add({ id: 'bathSink', name: 'Bathroom sink', cat: 'bathroom', col: 'cloud', price: 210, w: 0.9, d: 0.6, art: (A, c) => D.bathSink(A, c), func: 'wash' });
  add({ id: 'vanityMirror', name: 'Vanity mirror', cat: 'bathroom', col: 'luxury', price: 95, w: 0.8, d: 0.1, wall: true, art: (A, c) => { A.wall(0, A.W, 56, 104, GOLD); A.wall(0.06, A.W - 0.06, 60, 100, '#e3f2ff'); }, colors: [GOLD, '#fffaf4', '#c7b3f0', '#d8b892'] });
  add({ id: 'towelRack', name: 'Towel rack', cat: 'bathroom', col: 'cottage', price: 50, w: 0.8, d: 0.3, art: (A, c) => D.towelRack(A, c) });
  add({ id: 'duck', name: 'Rubber duck and candles', cat: 'bathroom', col: 'cloud', price: 15, w: 0.4, d: 0.4, small: true, art: (A, c) => D.duck(A, c) });
  // outdoor and garden
  add({ id: 'gardenBench', name: 'Garden bench', cat: 'outdoor', col: 'wood', price: 120, w: 1.6, d: 0.6, art: (A, c) => D.bench(A, c, {}, { back: true }), func: 'seat', seats: [[0.5, 0.32], [1.1, 0.32]] });
  add({ id: 'benchSakura', name: 'Blossom bench', cat: 'outdoor', col: 'sakura', price: 220, w: 1.6, d: 0.6, art: (A, c) => D.bench(A, c, {}, { back: true, motif: 'blossom' }), func: 'seat', seats: [[0.5, 0.32], [1.1, 0.32]] });
  add({ id: 'swing', name: 'Garden swing', cat: 'outdoor', col: 'cottage', price: 420, w: 1.8, d: 0.8, art: (A, c) => D.swing(A, c), func: 'swing', seats: [[0.65, 0.4], [1.15, 0.4]] });
  add({ id: 'hammock', name: 'Hammock', cat: 'outdoor', col: 'wood', price: 260, w: 2.4, d: 0.7, art: (A, c) => D.hammock(A, c), func: 'swing', seats: [[1.0, 0.35], [1.4, 0.35]], colors: ['#f7c3d2', '#bfe3d0', '#ffe1b8', '#c9d6e3'] });
  add({ id: 'picnicTable', name: 'Picnic table', cat: 'outdoor', col: 'wood', price: 230, w: 1.8, d: 1.6, top: 35, art: (A, c) => D.picnicTable(A, c), func: 'seat', seats: [[0.7, 0.15], [1.1, 1.45]] });
  add({ id: 'flowerBed', name: 'Flower bed', cat: 'outdoor', col: 'cottage', price: 60, w: 1.6, d: 0.7, art: (A, c) => D.flowerBed(A, c) });
  add({ id: 'treeRound', name: 'Round tree', cat: 'outdoor', col: 'wood', price: 90, w: 0.8, d: 0.8, art: (A, c) => D.tree(A, c), colors: ['#a8d5a2', '#bfe3a8', '#9fcfb0', '#cfe3a0'] });
  add({ id: 'treeSakura', name: 'Cherry blossom tree', cat: 'outdoor', col: 'sakura', price: 260, w: 0.8, d: 0.8, art: (A, c) => D.tree(A, c, {}, { blossom: true }), colors: ['#f9c6d8', '#fde0ea', '#f7a8c4', '#e9d7f2'] });
  add({ id: 'fountain', name: 'Garden fountain', cat: 'outdoor', col: 'luxury', price: 1100, premium: true, w: 1.6, d: 1.6, art: (A, c) => D.fountain(A, c) });
  add({ id: 'fence', name: 'Picket fence', cat: 'outdoor', col: 'minimal', price: 25, w: 1.5, d: 0.15, art: (A, c) => D.fence(A, c), colors: ['#fffaf4', '#f7c3d2', '#d8b892', '#c9d6e3'] });
  add({ id: 'path', name: 'Stepping stones', cat: 'outdoor', col: 'minimal', price: 15, w: 1.0, d: 2.0, flat: true, art: (A, c) => D.path(A, c), colors: ['#efe6dc', '#e6e1d6', '#f3dfd1', '#dfe8e2'] });
  add({ id: 'outdoorLight', name: 'Garden lantern', cat: 'outdoor', col: 'vintage', price: 70, w: 0.4, d: 0.4, art: (A, c, o) => D.outdoorLight(A, c, o), func: 'lamp' });
  add({ id: 'vegPlot', name: 'Vegetable plot', cat: 'outdoor', col: 'wood', price: 80, w: 1.6, d: 1.1, art: (A, c) => D.vegPlot(A, c), colors: ['#ff8f6b', '#ffd27f', '#c8e66f', '#ff8fa3'] });
  // pets
  add({ id: 'petBed', name: 'Pet bed', cat: 'pets', col: 'cottage', price: 55, w: 1.0, d: 0.8, flatPet: true, art: (A, c) => D.petBed(A, c), func: 'petbed' });
  add({ id: 'petBedCloud', name: 'Cloud pet bed', cat: 'pets', col: 'cloud', price: 110, w: 1.0, d: 0.8, flatPet: true, art: (A, c) => D.petBed(A, c), func: 'petbed' });
  add({ id: 'petBowls', name: 'Food and water bowls', cat: 'pets', col: 'strawberry', price: 30, w: 0.8, d: 0.4, small: true, art: (A, c, o) => D.petBowls(A, c, o), func: 'bowl' });
  add({ id: 'petHouse', name: 'Pet house', cat: 'pets', col: 'strawberry', price: 180, w: 1.2, d: 1.1, art: (A, c) => D.petHouse(A, c), func: 'petbed' });
  add({ id: 'petToy', name: 'Bone and ball toys', cat: 'pets', col: 'minimal', price: 12, w: 0.6, d: 0.6, small: true, art: (A, c) => D.petToy(A, c), colors: ['#fffaf4', '#ffd27f', '#f7c3d2', '#bfe3f5'] });
  add({ id: 'petCushion', name: 'Pet cushion', cat: 'pets', col: 'sakura', price: 35, w: 0.8, d: 0.8, flatPet: true, art: (A, c) => { A.box(0.05, 0.05, A.W - 0.05, A.D - 0.05, 0, 7, c); A.motif('blossom', A.W / 2, A.D - 0.05, 4, c); }, func: 'petbed' });
  add({ id: 'playground', name: 'Pet playground', cat: 'pets', col: 'wood', price: 240, w: 1.8, d: 0.8, art: (A, c) => D.playground(A, c), colors: ['#bfe3d0', '#f7c3d2', '#ffe1b8', '#c9d6e3'] });
  // decorations
  add({ id: 'plantSmall', name: 'Little potted plant', cat: 'decor', col: 'wood', price: 20, w: 0.4, d: 0.4, small: true, art: (A, c) => D.plant(A, c), colors: ['#f7c3d2', '#fffaf4', '#c9d6e3', '#e9c39b'] });
  add({ id: 'hangingPlant', name: 'Hanging plant', cat: 'decor', col: 'cottage', price: 40, w: 0.5, d: 0.1, wall: true, art: (A, c) => A.wallAt(0.25, 104, `<path d="M0,-14 V-2" stroke="#b08a6a" stroke-width="1.4"/><path d="M-7,-2 Q0,10 7,-2Z" fill="${c}" stroke="${OUT}" stroke-width="1.1"/><g class="leafy">${[-6, -2, 3, 7].map((x, i) => `<path d="M${x * 0.6},0 Q${x},${8 + i * 3} ${x * 1.3},${16 + (i % 2) * 8}" fill="none" stroke="#7fb38a" stroke-width="1.6"/><ellipse cx="${x * 1.3}" cy="${16 + (i % 2) * 8}" rx="2.8" ry="1.8" fill="#a8d5a2"/>`).join('')}</g>`), colors: ['#f7c3d2', '#fffaf4', '#c9d6e3', '#e9c39b'] });
  add({ id: 'plantBig', name: 'Big leafy plant', cat: 'decor', col: 'scandi', price: 75, w: 0.6, d: 0.6, art: (A, c) => D.plant(A, c, {}, { big: true }), colors: ['#fffaf4', '#f7c3d2', '#c9d6e3', '#e9c39b'] });
  add({ id: 'plantFlower', name: 'Flowering plant', cat: 'decor', col: 'cottage', price: 45, w: 0.5, d: 0.5, art: (A, c) => D.plant(A, c, {}, { flower: true, big: true }) });
  add({ id: 'rugRound', name: 'Round rug', cat: 'decor', col: 'cottage', price: 60, w: 2.0, d: 2.0, flat: true, art: (A, c) => D.rug(A, c, {}, { round: true }) });
  add({ id: 'rugRect', name: 'Rectangle rug', cat: 'decor', col: 'scandi', price: 80, w: 2.6, d: 1.6, flat: true, art: (A, c) => D.rug(A, c) });
  add({ id: 'rugStrawberry', name: 'Strawberry rug', cat: 'decor', col: 'strawberry', price: 110, w: 2.0, d: 2.0, flat: true, art: (A, c) => { D.rug(A, c, {}, { round: true }); A.motif('strawberry', A.W / 2, A.D / 2, 1, c); } });
  add({ id: 'curtains', name: 'Curtains', cat: 'decor', col: 'cottage', price: 50, w: 1.6, d: 0.1, wall: true, art: (A, c) => D.curtains(A, c) });
  add({ id: 'painting', name: 'Meadow painting', cat: 'decor', col: 'wood', price: 65, w: 0.9, d: 0.1, wall: true, art: (A, c) => D.painting(A, c), colors: ['#dcebfb', '#fde4ec', '#fff3dc', '#dcebd5'] });
  add({ id: 'paintingMoon', name: 'Moonlight painting', cat: 'decor', col: 'cloud', price: 90, w: 0.9, d: 0.1, wall: true, art: (A, c) => D.painting(A, c, {}, { art: 'moon' }), colors: ['#4a3d7a', '#3b3f7a', '#6b5878', '#5a6aa3'] });
  add({ id: 'frame', name: 'Photo frame', cat: 'decor', col: 'vintage', price: 30, w: 0.6, d: 0.1, wall: true, art: (A, c, o) => D.frame(A, c, o), func: 'frame', colors: [GOLD, '#fffaf4', '#d8b892', '#f7c3d2'] });
  add({ id: 'clock', name: 'Wall clock', cat: 'decor', col: 'minimal', price: 40, w: 0.6, d: 0.1, wall: true, art: (A, c) => D.clock(A, c), colors: ['#f7a8c4', '#c7b3f0', '#9fc8f0', '#d8b892'] });
  add({ id: 'candles', name: 'Candles', cat: 'decor', col: 'vintage', price: 22, w: 0.5, d: 0.5, small: true, art: (A, c, o) => D.candles(A, c, o), func: 'lamp', colors: ['#fff3dc', '#f7c3d2', '#c7b3f0', '#fffaf4'] });
  add({ id: 'stringLights', name: 'String lights', cat: 'decor', col: 'cottage', price: 45, w: 2.0, d: 0.1, wall: true, art: (A) => D.stringLights(A) });
  add({ id: 'vase', name: 'Flower vase', cat: 'decor', col: 'cottage', price: 28, w: 0.4, d: 0.4, small: true, art: (A, c) => D.vase(A, c) });
  add({ id: 'heartDecor', name: 'Heart ornament', cat: 'decor', col: 'vintage', price: 18, w: 0.4, d: 0.4, small: true, art: (A, c) => D.heartDecor(A, c), colors: ['#ff8fa3', '#f7c3d2', '#c7b3f0', GOLD] });
  add({ id: 'heartArch', name: 'Big heart decoration', cat: 'decor', col: 'vintage', price: 150, w: 0.7, d: 0.5, art: (A, c) => D.heartDecor(A, c, {}, { big: true }), colors: ['#ff8fa3', '#f7c3d2', '#c7b3f0', GOLD] });
  add({ id: 'pumpkin', name: 'Autumn pumpkin', cat: 'decor', col: 'seasonal', price: 25, w: 0.5, d: 0.5, small: true, art: (A, c) => D.pumpkin(A, c), colors: ['#ffb36b', '#ffd9b3', '#fff3dc', '#e9c39b'] });
  add({ id: 'snowman', name: 'Little snowman', cat: 'decor', col: 'seasonal', price: 40, w: 0.6, d: 0.6, art: (A, c) => D.snowman(A, c), colors: ['#ff8fa3', '#9fc8f0', '#a8d5a2', '#c7b3f0'] });
  add({ id: 'xmasTree', name: 'Twinkly winter tree', cat: 'decor', col: 'seasonal', price: 320, w: 0.9, d: 0.9, art: (A, c, o) => D.tree(A, c, Object.assign({ lights: true }, o), { pine: true }), colors: ['#7fb38a', '#9fcfb0', '#a8d5a2', '#cfe8d0'] });
  const BY_ID = Object.fromEntries(ITEMS.map(i => [i.id, i]));

  // Footprint size on the floor for a given turn.
  const size = (it, rot) => (rot % 2 ? [it.d, it.w] : [it.w, it.d]);
  function color(it, i) { return it.colors[Math.max(0, Math.min(it.colors.length - 1, i || 0))]; }
  function draw(it, x0, y0, rot, colorIdx, state = {}) {
    const A = Art(x0, y0, it.w, it.d, rot || 0, 0);
    it.art(A, color(it, colorIdx), state);
    return A.out();
  }
  // A thumbnail: the item on its own, in its own little viewBox.
  function thumb(it, colorIdx = 0, rot = 0) {
    const [w, d] = size(it, rot);
    const svgArt = draw(it, 0, 0, rot, colorIdx, { on: true, full: true });
    const xs = [P(0, d)[0], P(w, 0)[0]];
    let top = P(0, 0, 0)[1] - (it.wall ? 120 : it.small ? 50 : 130), bot = P(w, d)[1] + 8;
    if (it.flat) top = P(0, 0)[1] - 20;
    if (it.wall) { const a = P(0, 0, 120), b = P(w, 0, 30); return `<svg viewBox="${f1(a[0] - 10)} ${f1(a[1] - 8)} ${f1(b[0] - a[0] + 20)} ${f1(b[1] - a[1] + 30)}" aria-hidden="true">${svgArt}</svg>`; }
    return `<svg viewBox="${f1(xs[0] - 10)} ${f1(top)} ${f1(xs[1] - xs[0] + 20)} ${f1(bot - top)}" aria-hidden="true">${svgArt}</svg>`;
  }

  return { ITEMS, BY_ID, COLLECTIONS, CATEGORIES, size, color, draw, thumb, Art };
})();
