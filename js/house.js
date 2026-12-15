// The home's floor plan: rooms, walls, doorways, furniture and the backyard, all in tile coordinates.
// Builds the static floor art, the depth-sorted pieces (furniture, wall segments, fences) and the collision grid.
window.UWB = window.UWB || {};

UWB.house = (() => {
  const I = UWB.iso, C = UWB.config;
  const { P, pt, box, flat, poly, shade, ellipseAt } = I;
  const WH = 118;                       // back wall height in pixels
  const IWH = 58;                       // interior walls are cut down, dollhouse style
  const BOUNDS = { x0: 0, y0: 0, x1: 20.6, y1: 20 };
  const SUB = 4;                        // collision cells per tile
  const COL = {
    cream: '#fff6e6', blush: '#f7c3d2', pink: '#f4a9bf', powder: '#bfdcf2', sage: '#b9d8b4', sageD: '#9cc49a', mint: '#d4eedf',
    peach: '#ffd9c2', lav: '#dccff4', lavD: '#c4b2ea', wood: '#d9b08a', woodD: '#c39a76', woodL: '#ecd2b2', white: '#fffaf3', grass: '#bfe3b5'
  };
  // A tiny seeded random so the yard looks the same every visit.
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  // ---------- regions ----------
  const ROOMS = [
    { id: 'bedroom', name: 'Bedroom', x0: 0, y0: 0, x1: 7, y1: 6 },
    { id: 'living', name: 'Living room', x0: 7, y0: 0, x1: 18, y1: 6 },
    { id: 'kitchen', name: 'Kitchen', x0: 0, y0: 6, x1: 9, y1: 11 },
    { id: 'dining', name: 'Dining area', x0: 9, y0: 6, x1: 18, y1: 11 },
    { id: 'porch', name: 'Front porch', x0: 18, y0: 2, x1: 20.6, y1: 5.6 },
    { id: 'yard', name: 'Backyard', x0: 0, y0: 11, x1: 18, y1: 20 }
  ];
  const WALKABLE = [[0, 0, 18, 11], [18, 2, 20.6, 5.6], [0, 11, 18, 20]];
  const roomAt = (x, y) => ROOMS.find(r => x >= r.x0 && x < r.x1 && y >= r.y0 && y < r.y1) || ROOMS[ROOMS.length - 1];

  // Interior walls with doorways, and the low cut-away front walls.
  const IWALLS = [
    { axis: 'x', at: 7, from: 0, to: 3.4 }, { axis: 'x', at: 7, from: 4.8, to: 6 },
    { axis: 'y', at: 6, from: 0, to: 3.6 }, { axis: 'y', at: 6, from: 5, to: 11 }, { axis: 'y', at: 6, from: 13.4, to: 18 }
  ];
  const DOORWAYS = [{ axis: 'x', at: 7, from: 3.4, to: 4.8 }, { axis: 'y', at: 6, from: 3.6, to: 5 }, { axis: 'y', at: 6, from: 11, to: 13.4 }];
  const LOW = [
    { axis: 'y', at: 11, from: 0, to: 8.6 }, { axis: 'y', at: 11, from: 10, to: 18 },
    { axis: 'x', at: 18, from: 0, to: 3 }, { axis: 'x', at: 18, from: 4.4, to: 11 }
  ];
  const DOORS = [{ id: 'backdoor', axis: 'y', at: 11, from: 8.6, to: 10 }, { id: 'frontdoor', axis: 'x', at: 18, from: 3, to: 4.4 }];

  // Spots the game uses.
  const SPOT = {
    start: { x: 11, y: 4.6 },
    bed: { x: 1.7, y: 3.9 }, pillows: [{ x: 1.15, y: 0.95 }, { x: 2.3, y: 0.95 }],
    wardrobe: { x: 6.1, y: 1.7 },
    fireplace: { x: 8.3, y: 1.6 },
    sofa: { x: 11.3, y: 2.0 }, seats: [{ x: 10.5, y: 0.95 }, { x: 12.1, y: 0.95 }],
    book: { x: 11.3, y: 3.6 },
    lights: { x: 7.6, y: 5.4 },
    fridge: { x: 5.6, y: 7.7 },
    oven: { x: 1.8, y: 10.1 }, plate: { x: 1.8, y: 9.2 },
    table: { x: 15.9, y: 8.7 }, chairs: [{ x: 13.1, y: 7.45 }, { x: 14.6, y: 7.45 }],
    garden: { x: 4.1, y: 14.75 }, sign: { x: 7.4, y: 13.2 },
    picnic: { x: 12.4, y: 16.3 }, picnicSeats: [{ x: 11.9, y: 16.0 }, { x: 12.9, y: 16.5 }],
    bowl: { x: 14.6, y: 12.5 }, ball: { x: 12.2, y: 13.4 }, mailbox: { x: 17.0, y: 15.0 },
    bench: { x: 19.3, y: 2.95 }, benchSeat: { x: 20.0, y: 2.9 },
    dogbed: { x: 1.0, y: 4.95 }, doghouse: { x: 16.2, y: 13.6 }
  };
  const BED_SLOTS = [];
  [[12.8, 14.0], [15.4, 16.6]].forEach(([y0, y1]) => [y0 + 0.35, y1 - 0.35].forEach(y => { for (let i = 0; i < 5; i++) BED_SLOTS.push({ x: 2.1 + i * 1.0, y }); }));

  // ---------- floor ----------
  function planks(x0, y0, x1, y1, base, step, along) {
    let s = flat(x0, y0, x1, y1, base, 0, 'stroke-opacity="0"');
    const line = shade(base, -0.1);
    if (along === 'x') for (let y = y0 + step; y < y1 - 0.01; y += step) s += `<path d="M${pt(x0, y)} L${pt(x1, y)}" stroke="${line}" stroke-width="1.2"/>`;
    else for (let x = x0 + step; x < x1 - 0.01; x += step) s += `<path d="M${pt(x, y0)} L${pt(x, y1)}" stroke="${line}" stroke-width="1.2"/>`;
    return s;
  }
  function tiles(x0, y0, x1, y1, a, b) {
    let s = '';
    for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) s += flat(x, y, x + 1, y + 1, (x + y) % 2 ? a : b, 0, 'stroke="#ffffff" stroke-width=".8"');
    return s;
  }
  function isoEllipse(cx, cy, rw, rh, fill, extra = '') {
    const pts = [];
    for (let i = 0; i < 28; i++) { const t = i / 28 * Math.PI * 2; pts.push(pt(cx + Math.cos(t) * rw, cy + Math.sin(t) * rh)); }
    return `<path d="M${pts.join(' L')}Z" fill="${fill}" ${extra}/>`;
  }
  function rug(cx, cy, rw, rh, c1, c2) {
    return isoEllipse(cx, cy, rw, rh, c1, `stroke="${I.OUT}" stroke-width="1.2"`) + isoEllipse(cx, cy, rw * 0.78, rh * 0.74, 'none', `stroke="${c2}" stroke-width="2.4" stroke-dasharray="6 6"`);
  }

  // ---------- walls ----------
  function motifMark(motif, p, c) {
    const t = `transform="translate(${p[0].toFixed(1)},${p[1].toFixed(1)})"`;
    if (motif === 'star') return `<path ${t} d="M0,-4 L1.2,-1.2 4,0 1.2,1.2 0,4 -1.2,1.2 -4,0 -1.2,-1.2Z" fill="${c}"/>`;
    if (motif === 'heart') return `<path ${t} d="M0,3 l-3.6,-3.6 a2.3,2.3 0 0 1 3.6,-2.9 a2.3,2.3 0 0 1 3.6,2.9z" fill="${c}"/>`;
    if (motif === 'blossom') return `<g ${t} fill="${c}">${[0, 72, 144, 216, 288].map(a => `<circle cx="${(Math.cos(a * Math.PI / 180) * 2.2).toFixed(1)}" cy="${(Math.sin(a * Math.PI / 180) * 2.2).toFixed(1)}" r="1.6"/>`).join('')}</g>`;
    if (motif === 'moon') return `<path ${t} d="M1,-4 A4,4 0 1 0 4,2 A3,3 0 1 1 1,-4Z" fill="${c}"/>`;
    if (motif === 'dot') return `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.2" fill="${c}"/>`;
    return '';
  }
  // Choices for each room's walls and floor in Build Mode.
  const WALLPAPERS = {
    lavStars: { name: 'Lavender stars', color: COL.lav, motif: 'star' }, blushDots: { name: 'Blush dots', color: COL.blush, motif: 'dot' },
    mintTile: { name: 'Mint tiles', color: COL.mint, motif: 'tile' }, peachHearts: { name: 'Peach hearts', color: '#ffe1cf', motif: 'heart' },
    skyMoon: { name: 'Cloud and moon', color: '#dcebfb', motif: 'moon' }, sakura: { name: 'Cherry blossom', color: '#fde4ec', motif: 'blossom' },
    creamStripe: { name: 'Cream stripes', color: '#fff3dc', motif: 'stripe' }, sageStripe: { name: 'Sage stripes', color: '#dcebd5', motif: 'stripe' },
    plainCream: { name: 'Plain vanilla', color: '#fff6e8', motif: 'none' }, plainLilac: { name: 'Plain lilac', color: '#ece2fb', motif: 'none' }
  };
  const FLOORS = {
    honey: { name: 'Honey planks', kind: 'planks', a: '#f0dcc4' }, oak: { name: 'Oak planks', kind: 'planks', a: '#e8cba8' },
    walnut: { name: 'Walnut planks', kind: 'planks', a: '#c9a27e' }, white: { name: 'Whitewashed wood', kind: 'planks', a: '#f6eee6' },
    pinkTile: { name: 'Strawberry tiles', kind: 'tiles', a: '#fff8f0', b: '#ffe1e8' }, mintTile: { name: 'Mint checks', kind: 'tiles', a: '#f4fbf6', b: '#d9f0e2' },
    lilacTile: { name: 'Lilac checks', kind: 'tiles', a: '#faf6ff', b: '#e6dcfa' }, carpetPink: { name: 'Soft pink carpet', kind: 'flat', a: '#f9dde6' },
    carpetBlue: { name: 'Powder blue carpet', kind: 'flat', a: '#dcebf7' }, marble: { name: 'Pearl marble', kind: 'tiles', a: '#ffffff', b: '#f1edf5' }
  };
  const ROOM_DEFAULT = { bedroom: { floor: 'honey', wall: 'lavStars' }, living: { floor: 'oak', wall: 'blushDots' }, kitchen: { floor: 'pinkTile', wall: 'mintTile' }, dining: { floor: 'oak' }, bath: { floor: 'marble', wall: 'skyMoon' } };
  // Partition walls that can be opened up, and the room you can add.
  const PARTITIONS = [
    { id: 'bedliving', name: 'Bedroom and living room', test: w => w.axis === 'x' && w.at === 7, cost: 250 },
    { id: 'kitchenbed', name: 'Bedroom and kitchen', test: (w, a) => w.axis === 'y' && w.at === 6 && a < 7, cost: 250 },
    { id: 'livingdining', name: 'Living room and dining area', test: (w, a) => w.axis === 'y' && w.at === 6 && a >= 7, cost: 250 }
  ];
  const EXPANSIONS = [{ id: 'bath', name: 'Bathroom', note: 'A little bathroom beside the dining area, with a doorway in.', cost: 2500, level: 3 }];
  let opts = { removed: [], bath: false };
  function setOptions(o) {
    opts = Object.assign({ removed: [], bath: false }, o || {});
    // the bathroom annex: floor, walls and a doorway from the dining area
    const has = WALKABLE.some(w => w[0] === 18 && w[1] === 6);
    if (opts.bath && !has) {
      WALKABLE.push([18, 6, 20.6, 11]);
      const i = LOW.findIndex(w => w.axis === 'x' && w.at === 18 && w.from === 4.4);
      if (i >= 0) LOW.splice(i, 1, { axis: 'x', at: 18, from: 4.4, to: 6 }, { axis: 'x', at: 18, from: 6, to: 8, bath: true }, { axis: 'x', at: 18, from: 9.4, to: 11, bath: true });
      LOW.push({ axis: 'y', at: 11, from: 18, to: 20.6, bath: true }, { axis: 'x', at: 20.6, from: 6, to: 11, bath: true }, { axis: 'y', at: 6, from: 18, to: 20.6, bath: true });
      ROOMS.splice(ROOMS.length - 1, 0, { id: 'bath', name: 'Bathroom', x0: 18, y0: 6, x1: 20.6, y1: 11 });
    } else if (!opts.bath && has) {
      WALKABLE.splice(WALKABLE.findIndex(w => w[0] === 18 && w[1] === 6), 1);
      for (let i = LOW.length - 1; i >= 0; i--) if (LOW[i].bath || (LOW[i].axis === 'x' && LOW[i].at === 18 && LOW[i].from === 4.4)) LOW.splice(i, 1);
      LOW.push({ axis: 'x', at: 18, from: 4.4, to: 11 });
      const r = ROOMS.findIndex(x => x.id === 'bath'); if (r >= 0) ROOMS.splice(r, 1);
    }
  }
  const wallOpen = (w, a) => PARTITIONS.some(p => opts.removed.includes(p.id) && p.test(w, a));
  // Back walls: y = 0 (faces the camera, left on screen) and x = 0 (right-facing).
  function wallY0(x0, x1, color, motif) {
    let s = poly([pt(x0, 0, 0), pt(x1, 0, 0), pt(x1, 0, WH), pt(x0, 0, WH)], color);
    s += poly([pt(x0, 0, 0), pt(x1, 0, 0), pt(x1, 0, 34), pt(x0, 0, 34)], shade(color, -0.05));
    s += `<path d="M${pt(x0, 0, 34)} L${pt(x1, 0, 34)}" stroke="${COL.white}" stroke-width="3"/>`;
    for (let x = x0 + 0.5; x < x1; x += 0.75) for (const z of [52, 78, 104]) {
      const p = P(x + ((z / 26) % 2) * 0.37, 0, z);
      s += motifMark(motif, p, shade(color, -0.12));
    }
    if (motif === 'stripe') for (let x = x0 + 0.25; x < x1; x += 0.5) s += `<path d="M${pt(x, 0, 36)} L${pt(x, 0, WH)}" stroke="${shade(color, -0.07)}" stroke-width="5"/>`;
    return s + poly([pt(x0, 0, WH), pt(x1, 0, WH), pt(x1, -0.22, WH), pt(x0, -0.22, WH)], COL.white);
  }
  function wallX0(y0, y1, color, motif, h = WH) {
    let s = poly([pt(0, y0, 0), pt(0, y1, 0), pt(0, y1, h), pt(0, y0, h)], shade(color, -0.06));
    s += poly([pt(0, y0, 0), pt(0, y1, 0), pt(0, y1, 34), pt(0, y0, 34)], shade(color, -0.1));
    s += `<path d="M${pt(0, y0, 34)} L${pt(0, y1, 34)}" stroke="${COL.white}" stroke-width="3"/>`;
    if (motif === 'tile') for (let y = y0; y < y1; y += 0.5) for (let z = 40; z < 64; z += 12) s += poly([pt(0, y, z), pt(0, y + 0.5, z), pt(0, y + 0.5, z + 12), pt(0, y, z + 12)], (y * 2 + z / 12) % 2 ? '#ffffff' : '#ffe3ea', 'stroke-width=".6"');
    else if (motif === 'stripe') for (let y = y0 + 0.25; y < y1; y += 0.5) s += `<path d="M${pt(0, y, 36)} L${pt(0, y, h)}" stroke="${shade(color, -0.12)}" stroke-width="5"/>`;
    else for (let y = y0 + 0.5; y < y1; y += 0.75) for (const z of [52, 78, 104]) { const p = P(0, y + ((z / 26) % 2) * 0.37, z); s += motifMark(motif === 'dot' ? 'dot' : motif, p, shade(color, -0.16)); }
    return s + poly([pt(0, y0, h), pt(0, y1, h), pt(-0.22, y1, h), pt(-0.22, y0, h)], COL.white);
  }
  // Little animated films for movie night, drawn in a flat 100 x 68 box.
  const MOVIE_ART = {
    moon: `<rect width="100" height="68" fill="#3b3f7a"/><circle class="mv-twinkle" cx="14" cy="12" r="1.4" fill="#fff6c9"/><circle class="mv-twinkle d2" cx="40" cy="8" r="1.1" fill="#fff6c9"/><circle class="mv-twinkle" cx="88" cy="20" r="1.3" fill="#fff6c9"/><circle cx="74" cy="16" r="9" fill="#fff1c9"/><rect x="20" y="40" width="44" height="28" fill="#f7c3a0"/><path d="M16,40 L42,24 L68,40Z" fill="#c86b8f"/><rect x="36" y="50" width="12" height="18" fill="#7a5a48"/><rect x="24" y="46" width="9" height="8" fill="#ffe9a8"/><rect x="51" y="46" width="9" height="8" fill="#ffe9a8"/><g class="mv-rise"><ellipse cx="80" cy="58" rx="9" ry="6" fill="#e9b27a"/><path d="M74,56 q6,-4 12,0" stroke="#c98a5a" fill="none"/></g>`,
    boats: `<rect width="100" height="68" fill="#ffd9c2"/><circle cx="50" cy="34" r="14" fill="#ffb3a0"/><g class="mv-waves"><path d="M-20,42 q10,-5 20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 V68 H-20Z" fill="#9fc8f0"/><path d="M-20,52 q10,-5 20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 V68 H-20Z" fill="#7fb2e0"/></g><g class="mv-bob"><path d="M36,40 L58,40 L52,46 L42,46Z" fill="#fff"/><path d="M47,40 L47,28 L56,38Z" fill="#fff"/></g><path class="mv-heart" d="M66,22 l-4,-4 a2.5,2.5 0 0 1 4,-3 a2.5,2.5 0 0 1 4,3z" fill="#ff8fa3"/>`,
    kitten: `<rect width="100" height="68" fill="#e8f3dd"/><rect y="50" width="100" height="18" fill="#c9a98a"/><g class="mv-peek"><path d="M30,56 L30,36 L38,42 L50,42 L58,36 L58,56Z" fill="#9a9a9a"/><circle cx="39" cy="48" r="2.4" fill="#3e3450"/><circle cx="50" cy="48" r="2.4" fill="#3e3450"/><path d="M42,53 q2.5,2 5,0" stroke="#3e3450" fill="none"/></g><g class="mv-slide"><circle cx="72" cy="40" r="7" fill="#e3f2ff" stroke="#6b5878" stroke-width="2"/><path d="M77,45 L86,54" stroke="#6b5878" stroke-width="3" stroke-linecap="round"/></g><text x="8" y="14" font-size="9" font-weight="700" fill="#6b5878">?!</text>`,
    stars: `<rect width="100" height="68" fill="#4a3d7a"/><circle class="mv-twinkle" cx="10" cy="10" r="1.3" fill="#fff"/><circle class="mv-twinkle d2" cx="30" cy="20" r="1" fill="#fff"/><circle class="mv-twinkle" cx="62" cy="8" r="1.2" fill="#fff"/><circle class="mv-twinkle d2" cx="84" cy="24" r="1.4" fill="#fff"/><path class="mv-shoot" d="M90,6 l-18,8" stroke="#fff6c9" stroke-width="1.6" stroke-linecap="round"/><path d="M0,56 Q50,44 100,56 V68 H0Z" fill="#7fb38a"/><path d="M30,54 L56,54 L60,60 L26,60Z" fill="#f7a8c4"/><circle cx="38" cy="50" r="3" fill="#ffd9c2"/><circle cx="48" cy="50" r="3" fill="#ffd9c2"/>`
  };

  // A window on a back wall, with swaying curtains and a sunbeam on the floor.
  function windowY0(xa, xb) {
    const z0 = 44, z1 = 100;
    const pane = poly([pt(xa, 0, z0), pt(xb, 0, z0), pt(xb, 0, z1), pt(xa, 0, z1)], 'url(#isoSky)', 'class="winpane"');
    const xm = (xa + xb) / 2;
    const mull = `<path d="M${pt(xm, 0, z0)} L${pt(xm, 0, z1)} M${pt(xa, 0, (z0 + z1) / 2)} L${pt(xb, 0, (z0 + z1) / 2)}" stroke="${COL.white}" stroke-width="3"/>`;
    const frame = `<path d="M${pt(xa, 0, z0)} L${pt(xb, 0, z0)} L${pt(xb, 0, z1)} L${pt(xa, 0, z1)}Z" fill="none" stroke="${COL.white}" stroke-width="4"/>`;
    const sill = box(xa - 0.1, 0, xb + 0.1, 0.16, z0 - 4, 5, COL.white);
    const cur = (x, dir) => `<g class="curtain" style="transform-origin:${P(x, 0, z1)[0].toFixed(0)}px ${P(x, 0, z1)[1].toFixed(0)}px">${poly([pt(x, 0.02, z1 + 4), pt(x + dir * 0.35, 0.02, z1 + 4), pt(x + dir * 0.22, 0.02, z0 - 8), pt(x - dir * 0.05, 0.02, z0 - 8)], COL.blush)}</g>`;
    const shut = `<g class="curtain-shut">${poly([pt(xa - 0.05, 0.03, z1 + 4), pt(xm + 0.02, 0.03, z1 + 4), pt(xm, 0.03, z0 - 8), pt(xa - 0.05, 0.03, z0 - 8)], COL.blush)}${poly([pt(xm - 0.02, 0.03, z1 + 4), pt(xb + 0.05, 0.03, z1 + 4), pt(xb + 0.05, 0.03, z0 - 8), pt(xm, 0.03, z0 - 8)], COL.blush)}<path d="M${pt(xm, 0.04, z1 + 2)} L${pt(xm, 0.04, z0 - 6)}" stroke="#e7a3b8" stroke-width="2"/></g>`;
    return pane + mull + frame + sill + cur(xa, 1) + cur(xb, -1) + shut;
  }
  function sunbeam(xa, xb) {
    return `<path class="sunbeam" d="M${pt(xa + 0.2, 0.05)} L${pt(xb - 0.2, 0.05)} L${pt(xb + 1.6, 2.9)} L${pt(xa + 1.6, 2.9)}Z" fill="url(#beam)"/>`;
  }
  function windowX0(ya, yb) {
    const z0 = 66, z1 = 106;
    const pane = poly([pt(0, ya, z0), pt(0, yb, z0), pt(0, yb, z1), pt(0, ya, z1)], 'url(#isoSky)', 'class="winpane"');
    const ym = (ya + yb) / 2;
    return pane + `<path d="M${pt(0, ym, z0)} L${pt(0, ym, z1)} M${pt(0, ya, (z0 + z1) / 2)} L${pt(0, yb, (z0 + z1) / 2)}" stroke="${COL.white}" stroke-width="3"/>` +
      `<path d="M${pt(0, ya, z0)} L${pt(0, yb, z0)} L${pt(0, yb, z1)} L${pt(0, ya, z1)}Z" fill="none" stroke="${COL.white}" stroke-width="4"/>` +
      `<g class="curtain-shut">${poly([pt(0.03, ya - 0.05, z1 + 2), pt(0.03, yb + 0.05, z1 + 2), pt(0.03, yb + 0.05, z0 - 4), pt(0.03, ya - 0.05, z0 - 4)], COL.blush)}<path d="M${pt(0.04, ym, z1)} L${pt(0.04, ym, z0 - 2)}" stroke="#e7a3b8" stroke-width="2"/></g>`;
  }
  function frameOnY0(x, z, w, h, inner) {
    const a = x - w / 2, b = x + w / 2;
    return poly([pt(a, 0.01, z), pt(b, 0.01, z), pt(b, 0.01, z + h), pt(a, 0.01, z + h)], COL.woodL) +
      poly([pt(a + 0.08, 0.02, z + 4), pt(b - 0.08, 0.02, z + 4), pt(b - 0.08, 0.02, z + h - 4), pt(a + 0.08, 0.02, z + h - 4)], inner);
  }
  function headerOver(d) {
    if (d.axis === 'x') return box(d.at - 0.1, d.from, d.at + 0.1, d.to, 96, WH - 96, COL.white, { right: shade(COL.blush, -0.05) });
    return box(d.from, d.at - 0.1, d.to, d.at + 0.1, 96, WH - 96, COL.white, { left: shade(COL.mint, -0.04) });
  }

  // ---------- furniture (all absolute, in tile coordinates) ----------
  const F = {
    bed(sleepers, pose, thief) {
      let s = box(0.35, 0.3, 3.0, 0.5, 0, 56, COL.woodL);
      const h = P(1.675, 0.4, 46);
      s += `<path transform="translate(${h[0].toFixed(1)},${h[1].toFixed(1)})" d="M0,6 l-9,-9 a6,6 0 0 1 9,-8 a6,6 0 0 1 9,8z" fill="${COL.pink}" stroke="${I.OUT}" stroke-width="1.2"/>`;
      s += box(0.35, 0.5, 3.0, 3.4, 0, 16, COL.woodL);
      s += box(0.42, 0.55, 2.93, 3.3, 16, 10, COL.white);
      s += box(0.55, 0.62, 1.55, 1.25, 26, 7, '#ffffff');
      s += box(1.75, 0.62, 2.8, 1.25, 26, 7, '#ffe8ef');
      const both = sleepers && sleepers[0] && sleepers[1];
      (sleepers || []).forEach((sl, i) => {
        if (!sl) return;
        const q = UWB.house.SPOT.pillows[i];
        const off = both && pose === 'cuddle' ? (i ? -0.12 : 0.12) : 0;
        const rot = both && pose === 'facing' ? (i ? -24 : 24) : both && pose === 'cuddle' ? (i ? -12 : 12) : 0;
        const p = P(q.x + off, q.y, 34);
        s += `<g transform="translate(${p[0].toFixed(1)},${(p[1] + 36).toFixed(1)}) rotate(${rot}) scale(.56)">${I.sleepyHead(sl)}</g>`;
      });
      s += box(0.42, 1.35, 2.93, 3.32, 26, 5, COL.lav, { left: shade(COL.lav, -0.05) });
      if (sleepers && sleepers.some(Boolean)) {
        const cover = thief === 0 ? [0.5, 1.75] : thief === 1 ? [1.55, 2.85] : [0.6, 2.75];
        s += `<g class="breathe">${box(cover[0], 1.45, cover[1], 2.7, 31, 6, COL.lav)}</g>`;
        if (both && pose === 'cuddle') { const hp = P(1.675, 0.9, 74); s += `<path class="bedheart" transform="translate(${hp[0].toFixed(1)},${hp[1].toFixed(1)})" d="M0,5 l-7,-7 a4.5,4.5 0 0 1 7,-6 a4.5,4.5 0 0 1 7,6z" fill="#ff8fa3" stroke="${I.OUT}" stroke-width="1.2"/>`; }
      }
      for (let x = 0.8; x < 2.9; x += 0.5) { const p = P(x, 2.4, 32); s += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.2" fill="#fff"/>`; }
      return s;
    },
    nightstand() {
      return box(3.15, 0.3, 3.9, 1.0, 0, 30, COL.woodL) + box(3.4, 0.5, 3.65, 0.75, 30, 16, '#fff1c9') +
        `<g class="lampglow">${ellipseAt(3.52, 0.62, 52, 26, 18, '#fff1c9', 'opacity=".55"')}</g>` + box(3.3, 0.4, 3.75, 0.85, 44, 14, COL.peach);
    },
    wardrobe() {
      const s = box(5.4, 0.25, 6.8, 1.05, 0, 92, COL.lav);
      const mid = `<path d="M${pt(6.1, 1.05, 6)} L${pt(6.1, 1.05, 88)}" stroke="${I.OUT}" stroke-width="1.3"/>`;
      const knobs = [5.98, 6.22].map(x => { const p = P(x, 1.05, 48); return `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6" fill="#fff1c9" stroke="${I.OUT}"/>`; }).join('');
      const h = P(6.1, 1.05, 74);
      return s + mid + knobs + `<path transform="translate(${h[0].toFixed(1)},${h[1].toFixed(1)})" d="M0,4 l-6,-6 a4,4 0 0 1 6,-5 a4,4 0 0 1 6,5z" fill="${COL.pink}"/>`;
    },
    dogbed() { return box(0.4, 4.45, 1.6, 5.5, 0, 9, COL.pink) + box(0.55, 4.6, 1.45, 5.35, 6, 4, '#fff1f4'); },
    plant(x, y, s = 1) {
      let leaves = '';
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const p = P(x + 0.3 + Math.cos(a) * 0.2, y + 0.3 + Math.sin(a) * 0.2, 34 * s + (i % 2) * 8); leaves += `<ellipse cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" rx="${(9 * s).toFixed(1)}" ry="${(14 * s).toFixed(1)}" transform="rotate(${(a * 57 - 90).toFixed(0)} ${p[0].toFixed(1)} ${p[1].toFixed(1)})" fill="${i % 2 ? COL.sage : COL.sageD}" stroke="${I.OUT}" stroke-width="1"/>`; }
      return box(x + 0.1, y + 0.1, x + 0.5, y + 0.5, 0, 22 * s, '#f2b6a6') + `<g class="leafy">${leaves}</g>`;
    },
    fireplace(on) {
      let s = box(7.1, 0.8, 7.75, 2.4, 0, 70, '#f3e1d3') + box(7.05, 0.7, 7.85, 2.5, 70, 7, COL.white);
      s += poly([pt(7.75, 1.15, 6), pt(7.75, 2.05, 6), pt(7.75, 2.05, 46), pt(7.75, 1.15, 46)], '#5b4a6e');
      if (on) {
        const p = P(7.75, 1.6, 8);
        s += `<g transform="translate(${p[0].toFixed(1)},${p[1].toFixed(1)})"><g class="flame"><path d="M-12,0 Q-14,-18 -4,-30 Q-2,-18 4,-22 Q12,-14 10,0Z" fill="#ffb36b"/><path d="M-6,0 Q-7,-12 0,-20 Q4,-10 6,0Z" fill="#ffe9a8"/></g></g>`;
        s += `<g class="fireglow">${ellipseAt(8.4, 1.6, 0, 70, 34, '#ffb36b', 'opacity=".22"')}</g>`;
      }
      return s;
    },
    sofaBack() { return box(9.4, 0.3, 13.2, 0.65, 0, 44, COL.blush) + box(9.4, 0.3, 9.85, 1.45, 0, 30, COL.blush) + box(12.75, 0.3, 13.2, 1.45, 0, 30, COL.blush); },
    sofaSeat() {
      return box(9.85, 0.65, 12.75, 1.45, 0, 18, shade(COL.blush, -0.04)) + box(9.9, 0.7, 11.3, 1.4, 18, 6, '#fbd6e1') + box(11.34, 0.7, 12.7, 1.4, 18, 6, '#fbd6e1') +
        box(10.0, 0.45, 10.6, 0.7, 24, 18, COL.powder) + box(12.0, 0.45, 12.6, 0.7, 24, 18, COL.peach);
    },
    coffeeTable(hasBook) {
      let s = box(10.5, 2.35, 10.62, 2.47, 0, 16, COL.woodD) + box(12.0, 2.35, 12.12, 2.47, 0, 16, COL.woodD) + box(10.5, 2.85, 10.62, 2.97, 0, 16, COL.woodD) + box(12.0, 2.85, 12.12, 2.97, 0, 16, COL.woodD);
      s += box(10.4, 2.25, 12.2, 3.05, 16, 5, COL.woodL);
      if (hasBook) s += box(10.8, 2.45, 11.35, 2.85, 21, 5, COL.pink) + box(10.85, 2.5, 11.3, 2.8, 26, 4, COL.lav);
      s += box(11.7, 2.5, 11.88, 2.68, 21, 9, COL.white);
      return s;
    },
    tv(on, movie) {
      let s = box(14.8, 0.3, 17.2, 0.95, 0, 24, COL.woodL);
      s += box(15.3, 0.42, 16.7, 0.56, 24, 4, '#6b5878') + box(15.1, 0.38, 16.9, 0.5, 30, 44, '#6b5878');
      s += poly([pt(15.18, 0.5, 34), pt(16.82, 0.5, 34), pt(16.82, 0.5, 70), pt(15.18, 0.5, 70)], on ? 'url(#tvGlow)' : '#3e3450', on ? 'class="tvon"' : '');
      if (on && movie && MOVIE_ART[movie]) {
        // the screen is a slanted plane: map a flat 100 x 68 picture onto it
        const o = P(15.18, 0.5, 70);
        s += `<g transform="matrix(0.525,0.2624,0,0.5294,${o[0].toFixed(1)},${o[1].toFixed(1)})"><clipPath id="tvclip"><rect width="100" height="68"/></clipPath><g clip-path="url(#tvclip)" class="movie">${MOVIE_ART[movie]}</g></g>`;
      }
      return s;
    },
    floorLamp() { return box(13.75, 0.5, 13.85, 0.6, 0, 70, '#c4b2ea') + box(13.55, 0.3, 14.05, 0.8, 70, 18, '#fff1c9') + `<g class="lampglow">${ellipseAt(13.8, 0.55, 80, 30, 20, '#fff1c9', 'opacity=".5"')}</g>`; },
    bookshelf() {
      let s = box(16.95, 4.7, 17.8, 5.8, 0, 76, COL.woodL);
      const cols = [COL.pink, COL.powder, '#ffd27f', COL.lav, COL.sage];
      [22, 48].forEach(z => { for (let i = 0; i < 5; i++) { const y = 4.78 + i * 0.2; s += poly([pt(17.8, y, z), pt(17.8, y + 0.15, z), pt(17.8, y + 0.15, z + 20 - (i % 2) * 4), pt(17.8, y, z + 20 - (i % 2) * 4)], cols[(i + z) % 5], 'stroke-width=".8"'); } });
      return s;
    },
    counter(x0, y0, x1, y1, o = {}) {
      let s = box(x0, y0, x1, y1, 0, 34, '#cdebdc') + box(x0 - 0.04, y0 - 0.04, x1 + 0.04, y1 + 0.04, 34, 4, COL.white);
      if (o.sink) s += flat(x0 + 0.2, y0 + 0.25, x1 - 0.2, y1 - 0.25, '#bfdcf2', 38.5) + box(x0 + 0.12, (y0 + y1) / 2 - 0.05, x0 + 0.22, (y0 + y1) / 2 + 0.05, 38, 18, '#e3d6f7');
      if (o.stove) {
        [[y0 + 0.4], [y1 - 0.4]].forEach(([y]) => { s += ellipseAt((x0 + x1) / 2, y, 38.5, 13, 6.5, '#6b5878'); });
        s += poly([pt(x1, y0 + 0.2, 4), pt(x1, y1 - 0.2, 4), pt(x1, y1 - 0.2, 28), pt(x1, y0 + 0.2, 28)], '#3e3450');
        s += `<path class="ovenglow" d="M${pt(x1, y0 + 0.25, 6)} L${pt(x1, y1 - 0.25, 6)} L${pt(x1, y1 - 0.25, 26)} L${pt(x1, y0 + 0.25, 26)}Z" fill="#ffb36b" opacity="0"/>`;
      } else {
        const ym = (y0 + y1) / 2;
        s += o.alongX ? `<path d="M${pt((x0 + x1) / 2, y1, 4)} L${pt((x0 + x1) / 2, y1, 30)}" stroke="${I.OUT}" stroke-width="1.1"/>` : `<path d="M${pt(x1, ym, 4)} L${pt(x1, ym, 30)}" stroke="${I.OUT}" stroke-width="1.1"/>`;
      }
      return s;
    },
    fridge(n) {
      let s = box(5.1, 6.25, 6.1, 7.1, 0, 98, '#c9e7f2') + `<path d="M${pt(5.1, 7.1, 70)} L${pt(6.1, 7.1, 70)}" stroke="${I.OUT}" stroke-width="1.3"/>`;
      s += box(5.22, 7.1, 5.3, 7.16, 74, 18, COL.white) + box(5.22, 7.1, 5.3, 7.16, 30, 30, COL.white);
      const cols = ['#fff1a8', '#ffd6e0', '#d6ecff', '#e3d6f7', '#d9f2e6', '#ffe3c2'];
      for (let i = 0; i < Math.min(6, n); i++) {
        const x = 5.42 + (i % 3) * 0.22, z = 58 - Math.floor(i / 3) * 18;
        s += poly([pt(x, 7.11, z), pt(x + 0.17, 7.11, z), pt(x + 0.17, 7.11, z + 14), pt(x, 7.11, z + 14)], cols[i], 'stroke-width=".9"');
        const m = P(x + 0.085, 7.11, z + 14); s += `<circle cx="${m[0].toFixed(1)}" cy="${m[1].toFixed(1)}" r="2.4" fill="${COL.pink}" stroke="${I.OUT}" stroke-width=".8"/>`;
      }
      return s;
    },
    table(flowers) {
      let s = '';
      [[12.35, 8.15], [15.0, 8.15], [12.35, 9.25], [15.0, 9.25]].forEach(([x, y]) => { s += box(x, y, x + 0.12, y + 0.12, 0, 30, COL.woodD); });
      s += box(12.2, 8.0, 15.2, 9.4, 30, 6, COL.woodL);
      s += ellipseAt(13.0, 8.7, 36, 14, 7, COL.white, `stroke="${I.OUT}" stroke-width="1"`) + ellipseAt(14.4, 8.7, 36, 14, 7, COL.white, `stroke="${I.OUT}" stroke-width="1"`);
      s += box(13.6, 8.55, 13.8, 8.75, 36, 14, COL.powder);
      (flowers || []).slice(-5).forEach((c, i) => { const p = P(13.7 + (i - 2) * 0.07, 8.65, 56 + (i % 2) * 6); s += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4.5" fill="${c}" stroke="${I.OUT}" stroke-width="1"/>`; });
      return s;
    },
    chair(x, y, facing) {
      let s = box(x, y, x + 0.55, y + 0.55, 0, 18, COL.woodL) + box(x, y, x + 0.55, y + 0.55, 18, 4, COL.peach);
      if (facing === 'south') s += box(x, y, x + 0.55, y + 0.1, 22, 26, COL.woodL);
      return s;
    },
    plate(n) { if (!n) return ''; let s = ellipseAt(SPOT.plate.x - 1.05, SPOT.plate.y, 38.5, 16, 7, COL.white, `stroke="${I.OUT}" stroke-width="1"`); for (let i = 0; i < n; i++) s += ellipseAt(SPOT.plate.x - 1.15 + (i % 2) * 0.18, SPOT.plate.y - 0.08 + (i > 1 ? 0.16 : 0), 41 + i * 1.5, 6, 3.2, '#e8b878', `stroke="${I.OUT}" stroke-width=".8"`); const p = P(SPOT.plate.x - 1.05, SPOT.plate.y, 46); s += [-8, 2, 10].map((dx, i) => `<g transform="translate(${(p[0] + dx).toFixed(1)},${p[1].toFixed(1)})"><path class="steam" style="animation-delay:${i * 0.5}s" d="M0,4 l-4,-4 a2.5,2.5 0 0 1 4,-3 a2.5,2.5 0 0 1 4,3z" fill="#ffc6d3"/></g>`).join(''); return s; },
    lightSwitch(on) { const a = P(7.1, 5.3, 42); return `<rect x="${(a[0] - 4).toFixed(1)}" y="${(a[1] - 7).toFixed(1)}" width="8" height="12" rx="2" fill="#fff" stroke="${I.OUT}" stroke-width="1"/><rect x="${(a[0] - 1.5).toFixed(1)}" y="${(a[1] - (on ? 5 : 1)).toFixed(1)}" width="3" height="4" rx="1" fill="${on ? COL.pink : '#c4b2ea'}"/>`; },
    // ----- yard -----
    gardenBed(x0, y0, x1, y1) { return box(x0, y0, x1, y1, 0, 14, COL.woodL) + flat(x0 + 0.1, y0 + 0.1, x1 - 0.1, y1 - 0.1, '#a8805e', 14); },
    sign() { const p = P(7.4, 12.6, 0); return box(7.35, 12.55, 7.45, 12.65, 0, 40, COL.woodD) + box(7.0, 12.5, 7.8, 12.62, 38, 26, COL.woodL) + `<text x="${(p[0] - 1).toFixed(1)}" y="${(p[1] - 46).toFixed(1)}" text-anchor="middle" font-family="Fredoka, Nunito, sans-serif" font-weight="600" font-size="8.5" fill="#5b4a6e" transform="skewY(26.5)" style="transform-box:fill-box;transform-origin:center">Love Garden</text>`; },
    basket() { return box(13.2, 15.2, 13.8, 15.75, 0, 16, '#e8c39e') + `<path d="M${pt(13.25, 15.48, 16)} Q${P(13.5, 15.48, 34)[0].toFixed(1)},${P(13.5, 15.48, 34)[1].toFixed(1)} ${pt(13.75, 15.48, 16)}" fill="none" stroke="${COL.woodD}" stroke-width="2.4"/>`; },
    doghouse() {
      let s = box(15.3, 11.7, 17.1, 13.1, 0, 40, COL.powder);
      s += poly([pt(15.2, 13.2, 40), pt(17.2, 13.2, 40), pt(17.2, 12.4, 66), pt(15.2, 12.4, 66)], COL.pink) + poly([pt(17.2, 11.6, 40), pt(17.2, 13.2, 40), pt(17.2, 12.4, 66)], shade(COL.pink, -0.12)) + poly([pt(15.2, 11.6, 40), pt(17.2, 11.6, 40), pt(17.2, 12.4, 66), pt(15.2, 12.4, 66)], shade(COL.pink, 0.08));
      s += poly([pt(15.9, 13.1, 0), pt(16.5, 13.1, 0), pt(16.5, 13.1, 26), pt(15.9, 13.1, 26)], '#5b4a6e');
      return s;
    },
    bowl(full) { const p = P(14.6, 12.15, 0); return `<g transform="translate(${p[0].toFixed(1)},${p[1].toFixed(1)})">${full ? '<g fill="#c0692f"><circle cx="-6" cy="-7" r="3"/><circle cx="0" cy="-8" r="3"/><circle cx="6" cy="-7" r="3"/></g>' : ''}<path d="M-15,-6 L15,-6 L11,1 L-11,1Z" fill="${COL.pink}" stroke="${I.OUT}" stroke-width="1.3"/></g>`; },
    tree() {
      let s = box(16.55, 17.95, 16.85, 18.25, 0, 70, '#c79b7a');
      [[16.7, 18.1, 104, 46, COL.pink], [16.2, 18.4, 86, 34, '#f8b4c8'], [17.1, 17.8, 92, 36, '#f6a3bb'], [16.8, 18.2, 128, 30, '#fbc8d6']].forEach(([x, y, z, r, c]) => { s += ellipseAt(x, y, z, r, r * 0.9, c, `stroke="${I.OUT}" stroke-width="1.2"`); });
      return s;
    },
    mailbox(flag) { const p = P(17.45, 14.05, 0); return box(17.4, 14.0, 17.5, 14.1, 0, 40, COL.woodD) + box(17.2, 13.85, 17.7, 14.25, 40, 20, COL.powder) + (flag ? `<path d="M${(p[0] + 12).toFixed(1)},${(p[1] - 62).toFixed(1)} v-16 l12,4 l-12,4" fill="${COL.pink}" stroke="${I.OUT}" stroke-width="1.2"/>` : ''); },
    bush(x, y) { let s = ''; [[0, 0, 22], [0.25, 0.1, 18], [-0.2, 0.15, 16]].forEach(([dx, dy, r]) => { s += ellipseAt(x + dx, y + dy, 14, r, r * 0.85, COL.sageD, `stroke="${I.OUT}" stroke-width="1"`); }); [[-6, -20], [8, -26], [2, -12]].forEach(([dx, dz]) => { const p = P(x, y, 18); s += `<circle cx="${(p[0] + dx).toFixed(1)}" cy="${(p[1] + dz).toFixed(1)}" r="3.4" fill="${COL.pink}"/>`; }); return s; },
    fencePost(x, y) { return box(x - 0.06, y - 0.06, x + 0.06, y + 0.06, 0, 34, COL.white); },
    fenceRailX(x0, x1, y) { return box(x0, y - 0.03, x1, y + 0.03, 12, 5, COL.white) + box(x0, y - 0.03, x1, y + 0.03, 26, 5, COL.white); },
    fenceRailY(y0, y1, x) { return box(x - 0.03, y0, x + 0.03, y1, 12, 5, COL.white) + box(x - 0.03, y0, x + 0.03, y1, 26, 5, COL.white); },
    bench() { return box(19.75, 2.35, 20.35, 3.5, 0, 16, COL.woodL) + box(20.2, 2.35, 20.35, 3.5, 16, 22, COL.woodL); },
    door(id, open) {
      const d = DOORS.find(q => q.id === id);
      if (d.axis === 'y') return open ? box(d.from, d.at + 0.06, d.from + 0.1, d.at + 1.3, 0, 34, COL.blush) : box(d.from, d.at - 0.05, d.to, d.at + 0.05, 0, 34, COL.blush);
      return open ? box(d.at + 0.06, d.from, d.at + 1.3, d.from + 0.1, 0, 34, COL.blush) : box(d.at - 0.05, d.from, d.at + 0.05, d.to, 0, 34, COL.blush);
    }
  };

  // ---------- static floor & back walls ----------
  function wallBath(w) {
    let s = poly([pt(18, 6, 0), pt(20.6, 6, 0), pt(20.6, 6, IWH + 20), pt(18, 6, IWH + 20)], w.color);
    s += poly([pt(18, 6, 0), pt(20.6, 6, 0), pt(20.6, 6, 30), pt(18, 6, 30)], shade(w.color, -0.06));
    for (let x = 18.4; x < 20.6; x += 0.6) for (const z of [44, 64]) s += motifMark(w.motif === 'tile' ? 'dot' : w.motif, P(x, 6, z), shade(w.color, -0.12));
    return s + poly([pt(18, 6, IWH + 20), pt(20.6, 6, IWH + 20), pt(20.6, 5.86, IWH + 20), pt(18, 5.86, IWH + 20)], COL.white);
  }
  function floorFor(x0, y0, x1, y1, id) {
    const f = FLOORS[id] || FLOORS.oak;
    if (f.kind === 'tiles') return tiles(x0, y0, x1, y1, f.a, f.b);
    if (f.kind === 'flat') return flat(x0, y0, x1, y1, f.a, 0, 'stroke-opacity="0"') + Array.from({ length: Math.floor((x1 - x0) * (y1 - y0) / 3) }, (_, i) => I.ellipseAt(x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0), 0, 2, 1, shade(f.a, -0.06))).join('');
    return planks(x0, y0, x1, y1, f.a, 0.5, 'x');
  }
  function floorSVG(deco = {}) {
    seed = 7;
    const room = id => Object.assign({}, ROOM_DEFAULT[id], deco[id] || {});
    const wp = id => WALLPAPERS[room(id).wall] || WALLPAPERS.lavStars;
    let s = `<defs>
  <linearGradient id="isoSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bcd8f3"/><stop offset="1" stop-color="#fde1ea"/></linearGradient>
  <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff4cf" stop-opacity=".55"/><stop offset="1" stop-color="#fff4cf" stop-opacity="0"/></linearGradient>
  <linearGradient id="tvGlow" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#bfe3f5"/><stop offset="1" stop-color="#f7c3d2"/></linearGradient>
  <radialGradient id="pondG"><stop offset="0" stop-color="#cfeefb"/><stop offset="1" stop-color="#9fd0ea"/></radialGradient>
</defs>`;
    // ground beyond the home
    s += poly([pt(-8, -8), pt(48, -8), pt(48, 88), pt(-8, 88)], '#d7efcf', 'stroke-opacity="0"');
    if (UWB.town) s += UWB.town.groundSVG();
    if (UWB.mart) s += UWB.mart.groundSVG();
    if (UWB.park) s += UWB.park.groundSVG();
    if (UWB.trips) s += UWB.trips.groundSVG();
    if (UWB.shops) s += UWB.shops.groundSVG();
    // yard
    s += flat(0, 11, 18, 20, COL.grass, 0, 'stroke-opacity="0"');
    for (let i = 0; i < 160; i++) {
      const x = 0.3 + rnd() * 17.4, y = 11.3 + rnd() * 8.4, p = P(x, y);
      s += i % 5 ? `<path${i % 3 ? '' : ` class="sway" style="animation-delay:${(-(i % 7) * 0.45).toFixed(2)}s"`} d="M${(p[0] - 3).toFixed(1)},${p[1].toFixed(1)} l2,-6 l1,6 l2,-5 l1,5" fill="none" stroke="#a6d39a" stroke-width="1.2"/>`
        : `<g transform="translate(${p[0].toFixed(1)},${p[1].toFixed(1)})"><circle r="2.4" fill="${['#fff', '#ffd6e3', '#e9dcff'][i % 3]}"/><circle r="1" fill="#ffd27f"/></g>`;
    }
    // path stones
    for (let y = 11.4; y < 14.6; y += 0.7) s += I.ellipseAt(9.3 + (Math.round(y * 10) % 2) * 0.12, y, 0, 13, 6, '#efe6dc', `stroke="${I.OUT}" stroke-width=".9"`);
    // pond
    s += isoEllipse(12, 18.8, 1.4, 0.85, 'url(#pondG)', `stroke="${I.OUT}" stroke-width="1.3"`);
    s += `<g class="ripples">${isoEllipse(11.7, 18.7, 0.4, 0.24, 'none', 'stroke="#ffffff" stroke-width="1.4" class="ripple"')}${isoEllipse(12.5, 19.0, 0.3, 0.18, 'none', 'stroke="#ffffff" stroke-width="1.2" class="ripple r2"')}</g>`;
    s += I.ellipseAt(12.6, 18.4, 0, 9, 4, COL.sage) + I.ellipseAt(11.4, 19.2, 0, 8, 3.6, COL.sage);
    // picnic blanket
    for (let x = 11; x < 14; x += 0.5) for (let y = 15; y < 17.5; y += 0.5) s += flat(x, y, x + 0.5, y + 0.5, ((x + y) * 2) % 2 ? COL.blush : COL.white, 0.5, 'stroke-width=".5"');
    // porch deck
    s += planks(18, 2, 20.6, 5.6, COL.woodL, 0.35, 'y');
    // house floors
    s += floorFor(0, 0, 7, 6, room('bedroom').floor) + floorFor(7, 0, 18, 6, room('living').floor);
    s += floorFor(0, 6, 9, 11, room('kitchen').floor) + floorFor(9, 6, 18, 11, room('dining').floor);
    if (opts.bath) s += floorFor(18, 6, 20.6, 11, room('bath').floor) + wallBath(wp('bath'));
    s += rug(3.7, 4.2, 1.6, 1.1, '#e7dcfb', '#ffffff') + rug(11.3, 2.7, 2.4, 1.3, '#f9d5df', '#ffffff') + rug(13.7, 8.7, 2.4, 1.4, '#dff1e6', '#ffffff') + rug(4.6, 8.8, 1.3, 0.8, '#ffe3ec', '#ffffff');
    // doormats
    s += flat(8.7, 11.05, 9.9, 11.6, COL.peach, 0.3) + flat(18.1, 3.1, 18.6, 4.3, COL.peach, 0.3);
    // back walls
    s += wallY0(0, 7, wp('bedroom').color, wp('bedroom').motif) + wallY0(7, 18, wp('living').color, wp('living').motif);
    s += wallX0(0, 6, wp('bedroom').color, wp('bedroom').motif) + wallX0(6, 11, wp('kitchen').color, wp('kitchen').motif);
    s += windowY0(2.2, 4.4) + windowY0(10.0, 12.6) + windowY0(13.0, 14.3) + windowX0(8.0, 9.6);
    s += sunbeam(2.2, 4.4) + sunbeam(10.0, 12.6);
    // wall decor
    s += frameOnY0(5.0, 62, 0.8, 30, '#fbe3ea') + frameOnY0(16.0, 84, 0.7, 26, '#e3d6f7') + frameOnY0(17.1, 92, 0.45, 18, '#d9f2e6');
    const ck = P(8.4, 0.01, 92); s += `<circle cx="${ck[0].toFixed(1)}" cy="${ck[1].toFixed(1)}" r="11" fill="#fff" stroke="${COL.pink}" stroke-width="3"/><path d="M${ck[0].toFixed(1)},${(ck[1] - 7).toFixed(1)} V${ck[1].toFixed(1)} l5,3" fill="none" stroke="#6b5878" stroke-width="1.6"/>`;
    for (let i = 0; i < 9; i++) { const p = P(0.6 + i * 0.32, 0.01, 104 - Math.sin(i / 8 * Math.PI) * 10); s += `<circle class="twinkle" style="animation-delay:${-i * 0.3}s" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3" fill="${['#ffd27f', '#f7a8c4', '#9fd8f0'][i % 3]}"/>`; }
    // upper kitchen cabinets on the x = 0 wall
    for (let y = 6.4; y < 10.6; y += 1.05) if (y < 7.9 || y > 9.5) s += box(0, y, 0.42, y + 0.98, 66, 34, '#d6efe3');
    // header beams over the doorways
    // yard back fence along x = 0
    s += box(-0.06, 11, 0.06, 20, 0, 34, COL.white, { right: shade(COL.white, -0.06) });
    return s;
  }

  // ---------- depth-sorted pieces ----------
  // Each piece: { id, x0, y0, x1, y1, svg, kind, tap, block }
  function pieces(state) {
    const out = [];
    const add = (id, x0, y0, x1, y1, svg, o = {}) => out.push(Object.assign({ id, x0, y0, x1, y1, svg }, o));
    // interior walls, split into 1-tile pieces so people sort correctly around them
    IWALLS.forEach((w, wi) => {
      for (let a = w.from; a < w.to - 0.01; a += 1) {
        const b = Math.min(w.to, a + 1);
        if (wallOpen(w, a)) continue;
        if (w.axis === 'x') add(`w${wi}-${a}`, w.at - 0.1, a, w.at + 0.1, b, box(w.at - 0.1, a, w.at + 0.1, b, 0, IWH, COL.white, { right: a < 6 ? COL.blush : COL.mint, left: shade(COL.white, -0.05) }) + wainscotX(w.at + 0.1, a, b), { kind: 'wall', axis: 'x', at: w.at, block: true });
        else add(`w${wi}-${a}`, a, w.at - 0.1, b, w.at + 0.1, box(a, w.at - 0.1, b, w.at + 0.1, 0, IWH, COL.white, { left: COL.mint, right: shade(COL.white, -0.05) }) + wainscotY(w.at + 0.1, a, b), { kind: 'wall', axis: 'y', at: w.at, block: true });
      }
    });
    LOW.forEach((w, wi) => {
      for (let a = w.from; a < w.to - 0.01; a += 1) {
        const b = Math.min(w.to, a + 1);
        if (w.axis === 'x') add(`l${wi}-${a}`, w.at - 0.1, a, w.at + 0.1, b, box(w.at - 0.1, a, w.at + 0.1, b, 0, 26, COL.white, { top: COL.pink }), { block: true });
        else add(`l${wi}-${a}`, a, w.at - 0.1, b, w.at + 0.1, box(a, w.at - 0.1, b, w.at + 0.1, 0, 26, COL.white, { top: COL.pink }), { block: true });
      }
    });
    DOORS.forEach(d => add('door-' + d.id, d.axis === 'y' ? d.from : d.at - 0.05, d.axis === 'y' ? d.at - 0.05 : d.from, d.axis === 'y' ? d.to : d.at + 0.05, d.axis === 'y' ? d.at + 0.05 : d.to, F.door(d.id, false), { kind: 'door', door: d.id }));
    // bedroom
    add('bed', 0.35, 0.3, 3.0, 3.4, F.bed(state.sleepers, state.bedPose, state.blanketThief), { block: true, tap: 'bed' });
    add('nightstand', 3.15, 0.3, 3.9, 1.0, F.nightstand(), { block: true });
    add('wardrobe', 5.4, 0.25, 6.8, 1.05, F.wardrobe(), { block: true, tap: 'wardrobe' });
    add('dogbed', 0.4, 4.45, 1.6, 5.5, F.dogbed(), {});
    add('plant1', 6.2, 5.0, 6.8, 5.6, F.plant(6.2, 5.0), { block: true });
    // living room
    add('fireplace', 7.1, 0.8, 7.75, 2.4, F.fireplace(state.fire), { block: true, tap: 'fireplace' });
    add('sofaBack', 9.4, 0.3, 13.2, 0.65, F.sofaBack(), { block: true });
    add('sofaSeat', 9.85, 0.65, 12.75, 1.45, F.sofaSeat(), { block: true, tap: 'sofa' });
    add('coffee', 10.4, 2.25, 12.2, 3.05, F.coffeeTable(true), { block: true, tap: 'book' });
    add('tv', 14.8, 0.3, 17.2, 0.95, F.tv(state.tv, state.movie), { block: true, tap: 'sofa' });
    add('lamp', 13.55, 0.3, 14.05, 0.8, F.floorLamp(), { block: true });
    add('bookshelf', 16.95, 4.7, 17.8, 5.8, F.bookshelf(), { block: true });
    add('plant2', 17.2, 1.2, 17.8, 1.8, F.plant(17.2, 1.2), { block: true });
    add('switch', 7.1, 5.25, 7.12, 5.35, F.lightSwitch(state.lights), { tap: 'lights' });
    // kitchen
    add('counterA', 0.25, 6.25, 1.25, 7.75, F.counter(0.25, 6.25, 1.25, 7.75), { block: true });
    add('counterB', 0.25, 7.75, 1.25, 9.25, F.counter(0.25, 7.75, 1.25, 9.25, { sink: true }), { block: true });
    add('counterC', 0.25, 9.25, 1.25, 10.75, F.counter(0.25, 9.25, 1.25, 10.75, { stove: true }), { block: true, tap: 'oven' });
    add('counterD', 1.25, 6.25, 2.4, 7.25, F.counter(1.25, 6.25, 2.4, 7.25, { alongX: true }), { block: true });
    add('counterE', 2.4, 6.25, 3.5, 7.25, F.counter(2.4, 6.25, 3.5, 7.25, { alongX: true }), { block: true });
    add('fridge', 5.1, 6.25, 6.1, 7.1, F.fridge(state.notes || 0), { block: true, tap: 'fridge' });
    add('plate', 0.6, 9.0, 0.9, 9.3, F.plate(state.cookies || 0), { tap: 'plate' });
    add('chairN1', 12.85, 7.2, 13.4, 7.75, F.chair(12.85, 7.2, 'south'), { block: true, tap: 'table' });
    add('chairN2', 14.35, 7.2, 14.9, 7.75, F.chair(14.35, 7.2, 'south'), { block: true, tap: 'table' });
    add('table', 12.2, 8.0, 15.2, 9.4, F.table(state.vase), { block: true, tap: 'table' });
    add('chairS1', 12.85, 9.65, 13.4, 10.2, F.chair(12.85, 9.65), { block: true, tap: 'table' });
    add('chairS2', 14.35, 9.65, 14.9, 10.2, F.chair(14.35, 9.65), { block: true, tap: 'table' });
    add('plant3', 17.2, 9.8, 17.8, 10.4, F.plant(17.2, 9.8, 1.1), { block: true });
    // porch
    add('bench', 19.75, 2.35, 20.35, 3.5, F.bench(), { block: true, tap: 'bench' });
    add('porchPlant', 19.9, 4.6, 20.5, 5.2, F.plant(19.9, 4.6, 0.9), { block: true });
    // yard
    add('bedA', 1.6, 12.8, 6.6, 14.0, F.gardenBed(1.6, 12.8, 6.6, 14.0), { block: true, tap: 'garden' });
    add('bedB', 1.6, 15.4, 6.6, 16.6, F.gardenBed(1.6, 15.4, 6.6, 16.6), { block: true, tap: 'garden' });
    add('sign', 7.0, 12.5, 7.8, 12.7, F.sign(), { block: true, tap: 'garden' });
    add('basket', 13.2, 15.2, 13.8, 15.75, F.basket(), { block: true, tap: 'picnic' });
    add('doghouse', 15.3, 11.7, 17.1, 13.1, F.doghouse(), { block: true });
    add('bowl', 14.4, 12.0, 14.8, 12.3, F.bowl(state.bowlFull), { tap: 'bowl' });
    add('tree', 16.55, 17.95, 16.85, 18.25, F.tree(), { block: true });
    add('mailbox', 17.2, 13.85, 17.7, 14.25, F.mailbox(state.mailFlag), { block: true, tap: 'mail' });
    [[2.2, 19.4], [5.0, 19.5], [15.0, 19.5]].forEach(([x, y], i) => add('bush' + i, x - 0.4, y - 0.3, x + 0.4, y + 0.3, F.bush(x, y), { block: true }));
    // fences on the front and right edges of the yard
    for (let x = 0; x < 18; x += 1.5) add(`fy${x}`, x, 19.9, Math.min(18, x + 1.5), 20.1, F.fenceRailX(x, Math.min(18, x + 1.5), 20) + F.fencePost(x, 20), { block: true });
    for (let y = 11; y < 20; y += 1.5) add(`fx${y}`, 17.9, y, 18.1, Math.min(20, y + 1.5), F.fenceRailY(y, Math.min(20, y + 1.5), 18) + F.fencePost(18, y), { block: true });
    add('fcorner', 17.94, 19.94, 18.06, 20.06, F.fencePost(18, 20), { block: true });
    if (UWB.town) UWB.town.pieces(state).forEach(p => out.push(p));
    if (UWB.street) UWB.street.pieces(state).forEach(p => out.push(p));
    if (UWB.mart) UWB.mart.pieces(state).forEach(p => out.push(p));
    if (UWB.park) UWB.park.pieces(state).forEach(p => out.push(p));
    if (UWB.trips) UWB.trips.pieces(state).forEach(p => out.push(p));
    if (UWB.events) UWB.events.pieces(state).forEach(p => out.push(p));
    if (UWB.shops) UWB.shops.pieces(state).forEach(p => out.push(p));
    return out;
  }
  function wainscotX(x, a, b) { return poly([pt(x, a, 0), pt(x, b, 0), pt(x, b, 34), pt(x, a, 34)], shade(a < 6 ? COL.blush : COL.mint, -0.06), 'stroke-width=".8"') + `<path d="M${pt(x, a, 34)} L${pt(x, b, 34)}" stroke="#fff" stroke-width="3"/>`; }
  function wainscotY(y, a, b) { return poly([pt(a, y, 0), pt(b, y, 0), pt(b, y, 34), pt(a, y, 34)], shade(COL.mint, -0.06), 'stroke-width=".8"') + `<path d="M${pt(a, y, 34)} L${pt(b, y, 34)}" stroke="#fff" stroke-width="3"/>`; }

  // ---------- collision grid ----------
  function buildGrid(list) {
    const GW = Math.ceil(BOUNDS.x1 * SUB), GH = Math.ceil(BOUNDS.y1 * SUB);
    const g = new Uint8Array(GW * GH).fill(1);
    const set = (x0, y0, x1, y1, v) => {
      for (let gx = Math.max(0, Math.floor(x0 * SUB)); gx < Math.min(GW, Math.ceil(x1 * SUB)); gx++)
        for (let gy = Math.max(0, Math.floor(y0 * SUB)); gy < Math.min(GH, Math.ceil(y1 * SUB)); gy++) g[gy * GW + gx] = v;
    };
    WALKABLE.forEach(([x0, y0, x1, y1]) => set(x0, y0, x1, y1, 0));
    list.filter(p => p.block).forEach(p => set(p.x0, p.y0, p.x1, p.y1, 1));
    return { g, GW, GH };
  }

  return { DOORWAYS, LOW, WALLPAPERS, FLOORS, ROOM_DEFAULT, PARTITIONS, EXPANSIONS, setOptions, options: () => opts, WALKABLE, MOVIE_ART, WH, IWH, BOUNDS, SUB, ROOMS, SPOT, BED_SLOTS, DOORS, IWALLS, COL, F, roomAt, floorSVG, pieces, buildGrid };
})();
