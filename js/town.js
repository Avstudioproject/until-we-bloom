// Bloom Valley: the streets and neighbours around your home, the front gate, and the world map.
// The house stays where it is; the town is built around it to the east (Main Street) and south (Maple Road).
window.UWB = window.UWB || {};

UWB.town = (() => {
  const I = UWB.iso, HS = UWB.house;
  const { P, pt, poly, box, shade } = I;
  const OUT = I.OUT;
  const f1 = n => n.toFixed(1);

  // ---------- the world ----------
  HS.BOUNDS.x1 = 44; HS.BOUNDS.y1 = 84;
  // Where Build Mode may place things: your house, porch, yard and front lawn.
  const PROPERTY = HS.WALKABLE.map(r => r.slice()).concat([[18, 0, 21.2, 21]]);
  HS.PROPERTY = PROPERTY;
  const LAWN = [18, 0, 21.2, 21];
  const TOWN = [[21.2, 0, 44, 84], [0, 21.2, 21.2, 84]];
  HS.WALKABLE.push(LAWN, ...TOWN);
  const inProperty = (x, y) => PROPERTY.some(r => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]);
  const GATE = { x: 21.2, y0: 3.2, y1: 4.6 };
  const INSIDE_GATE = { x: 20.3, y: 3.9 }, OUTSIDE_GATE = { x: 21.9, y: 3.9 };

  // Streets (x0, y0, x1, y1), sidewalks and crossings.
  const ROADS = [[22.4, 0, 25.6, 84], [0, 22.4, 44, 25.6], [37.2, 0, 40.4, 84]];
  const WALKS = [[21.2, 0, 22.4, 84], [25.6, 0, 26.8, 22.4], [25.6, 25.6, 26.8, 84], [0, 21.2, 22.4, 22.4], [25.6, 21.2, 44, 22.4], [0, 25.6, 22.4, 26.8], [25.6, 25.6, 44, 26.8], [36, 0, 37.2, 22.4], [36, 25.6, 37.2, 84], [40.4, 0, 41.6, 22.4], [40.4, 25.6, 41.6, 84]];
  const BIKE = [[0, 26.8, 22.4, 27.5], [25.6, 26.8, 44, 27.5]];
  const CROSS = [{ axis: 'x', x0: 22.4, x1: 25.6, y: 3.3 }, { axis: 'x', x0: 22.4, x1: 25.6, y: 19.6 }, { axis: 'y', y0: 22.4, y1: 25.6, x: 19.4 }, { axis: 'y', y0: 22.4, y1: 25.6, x: 27.4 }, { axis: 'x', x0: 37.2, x1: 40.4, y: 5.2 }, { axis: 'y', y0: 22.4, y1: 25.6, x: 9.2 }, { axis: 'x', x0: 22.4, x1: 25.6, y: 66.0 }, { axis: 'x', x0: 37.2, x1: 40.4, y: 61.9 }];

  // Buildings face +x or +y, the two sides the camera can see. door: { face, from, to }
  const BUILDINGS = [
    { id: 'mart', short: 'Bloom Mart', name: 'Bloom Mart', kind: 'shop', x0: 28.4, y0: 1.2, x1: 35.4, y1: 7.6, h: 96, wall: '#dff1e6', roof: '#8fcfa5', trim: '#ffffff', door: { face: 'x', from: 3.6, to: 5.0 }, sign: 'Bloom Mart', status: 'open' },
    { id: 'hana', short: 'Hana', name: "Hana's cottage", kind: 'home', x0: 29.4, y0: 9.4, x1: 35.4, y1: 14.2, h: 78, wall: '#ffe6ee', roof: '#f29db6', trim: '#ffffff', door: { face: 'x', from: 11.2, to: 12.4 } },
    { id: 'delicakes', short: 'Delicakes', name: 'Special Delicakes', kind: 'shop', x0: 29.0, y0: 16.0, x1: 35.4, y1: 20.6, h: 84, wall: '#fff3ea', roof: '#f4b8c8', trim: '#ffffff', door: { face: 'x', from: 17.6, to: 19.0 }, sign: 'Special Delicakes', status: 'soon' },
    // Phase 6: the south blocks of Main Street and Blossom Avenue
    { id: 'bakery', short: 'Honeybun', name: 'Honeybun Bakery', kind: 'shop', x0: 14.6, y0: 52.6, x1: 21.0, y1: 58.6, h: 88, wall: '#fff4dc', roof: '#f2c46b', trim: '#ffffff', door: { face: 'x', from: 54.8, to: 56.2 }, sign: 'Honeybun Bakery', status: 'open' },
    { id: 'cafe', short: 'Brew Café', name: 'Bloom and Brew Café', kind: 'shop', x0: 14.6, y0: 59.8, x1: 21.0, y1: 65.8, h: 88, wall: '#f1e6dc', roof: '#a98b74', trim: '#ffffff', door: { face: 'x', from: 62.0, to: 63.4 }, sign: 'Bloom and Brew', status: 'open' },
    { id: 'bank', short: 'Bank', name: 'Bloom Valley Bank', kind: 'shop', x0: 14.6, y0: 67.0, x1: 21.0, y1: 73.4, h: 104, wall: '#eef1f6', roof: '#8fa6c8', trim: '#ffffff', door: { face: 'x', from: 69.4, to: 70.8 }, sign: 'Bloom Valley Bank', status: 'open' },
    { id: 'realty', short: 'Realty', name: 'Bloom Realty', kind: 'shop', x0: 14.6, y0: 74.6, x1: 21.0, y1: 80.6, h: 84, wall: '#e9f5ee', roof: '#7fbf9a', trim: '#ffffff', door: { face: 'x', from: 76.8, to: 78.2 }, sign: 'Bloom Realty', status: 'open' },
    { id: 'cinema', short: 'Cinema', name: 'Moonlight Cinema', kind: 'shop', x0: 28.4, y0: 52.8, x1: 35.4, y1: 61.6, h: 116, wall: '#3f3a6b', roof: '#2c2850', trim: '#ffd27f', door: { face: 'x', from: 56.4, to: 57.8 }, sign: 'Moonlight Cinema', status: 'open' },
    { id: 'trattoria', short: 'Trattoria', name: 'Luna Trattoria', kind: 'shop', x0: 28.4, y0: 62.8, x1: 35.4, y1: 68.6, h: 86, wall: '#fbe9dc', roof: '#d9725e', trim: '#ffffff', door: { face: 'x', from: 65.0, to: 66.4 }, sign: 'Luna Trattoria', status: 'open' },
    { id: 'noodles', short: 'Noodles', name: 'Sakura Noodle Bar', kind: 'shop', x0: 28.4, y0: 69.8, x1: 35.4, y1: 75.0, h: 82, wall: '#fff0f3', roof: '#e57a95', trim: '#ffffff', door: { face: 'x', from: 71.6, to: 73.0 }, sign: 'Sakura Noodles', status: 'open' },
    { id: 'lotS', short: 'For sale', name: 'Corner lot', kind: 'lot', x0: 29.0, y0: 76.4, x1: 35.4, y1: 82.6, h: 78, wall: '#f6efe4', roof: '#d8c8b8', trim: '#ffffff', door: { face: 'x', from: 78.6, to: 80.0 }, sign: 'For Sale', status: 'sale', note: 'A corner lot for sale. Buying property and opening your own business come in a later update.' },
    { id: 'bramble', short: 'Bramble', name: "Mr. Bramble's house", kind: 'home', x0: 15.2, y0: 28.6, x1: 20.4, y1: 33.0, h: 80, wall: '#e2ebfb', roof: '#9fb4e0', trim: '#ffffff', door: { face: 'x', from: 30.2, to: 31.4 } },
    { id: 'lilac', short: 'Mei', name: 'Lilac house', kind: 'home', x0: 15.6, y0: 35.2, x1: 20.4, y1: 39.4, h: 74, wall: '#efe4fb', roof: '#c3a8ec', trim: '#ffffff', door: { face: 'x', from: 36.6, to: 37.8 } },
    { id: 'cozy', short: 'Cozy Corner', name: 'Cozy Corner', kind: 'shop', x0: 28.4, y0: 41.0, x1: 35.4, y1: 46.2, h: 92, wall: '#fbeee0', roof: '#e3b48f', trim: '#ffffff', door: { face: 'x', from: 42.9, to: 44.3 }, sign: 'Cozy Corner', status: 'open' },
    { id: 'boutique', short: 'Boutique', name: 'Bloom Boutique', kind: 'shop', x0: 28.4, y0: 46.8, x1: 35.4, y1: 51.4, h: 92, wall: '#fde4ec', roof: '#c3a8ec', trim: '#ffffff', door: { face: 'x', from: 48.4, to: 49.8 }, sign: 'Bloom Boutique', status: 'open' },
    { id: 'florist', short: "Hana's Blooms", name: "Hana's Blooms", kind: 'shop', x0: 15.2, y0: 41.0, x1: 20.4, y1: 45.6, h: 88, wall: '#fff0f4', roof: '#f7a8c4', trim: '#ffffff', door: { face: 'x', from: 42.6, to: 44.0 }, sign: "Hana's Blooms", status: 'open' },
    { id: 'petshop', short: 'Pawprint', name: 'Pawprint Pets', kind: 'shop', x0: 15.2, y0: 46.4, x1: 20.4, y1: 51.2, h: 88, wall: '#e8f4ff', roof: '#9fc8f0', trim: '#ffffff', door: { face: 'x', from: 48.0, to: 49.4 }, sign: 'Pawprint Pets', status: 'open' },
    { id: 'peach', short: 'Ollie', name: 'Peach house', kind: 'home', x0: 29.4, y0: 28.6, x1: 35.4, y1: 33.4, h: 76, wall: '#ffe8d6', roof: '#f6b48e', trim: '#ffffff', door: { face: 'x', from: 30.4, to: 31.6 } }
  ];
  const BY = Object.fromEntries(BUILDINGS.map(b => [b.id, b]));
  const doorSpot = b => (b.door.face === 'x' ? { x: b.x1 + 0.6, y: (b.door.from + b.door.to) / 2 } : { x: (b.door.from + b.door.to) / 2, y: b.y1 + 0.6 });

  // The public garden by the stream, south-west of Maple Road.
  const STREAM = [{ x0: 0, y0: 34.0, x1: 5.6, y1: 35.4 }, { x0: 7.4, y0: 34.0, x1: 11.0, y1: 35.4 }];
  const POND = { cx: 12.6, cy: 33.2, rx: 2.2, ry: 1.6 };
  const BRIDGE = { x0: 5.6, y0: 33.7, x1: 7.4, y1: 35.7 };
  const BENCHES = [{ x: 3.0, y: 30.2 }, { x: 8.2, y: 30.2 }, { x: 31.0, y: 36.6 }, { x: 3.6, y: 46.4 }, { x: 11.2, y: 41.0 }, { x: 4.0, y: 60.4 }, { x: 10.6, y: 60.4 }, { x: 4.0, y: 72.4 }, { x: 10.6, y: 72.4 }];
  // Bloom Valley Square, south of the park: paving, a fountain and paths between the shops onto Main Street
  const SQUARE = [0.4, 52.4, 14.2, 83.6];
  const FOUNTAIN = { x: 7.3, y: 66.4, r: 1.6 };
  const SQ_PATHS = [[14.2, 58.8, 21.2, 59.6], [14.2, 66.0, 21.2, 66.8], [14.2, 73.6, 21.2, 74.4], [14.2, 80.8, 21.2, 83.6]];
  const LAMPS = [[21.5, 56], [21.5, 62.4], [21.5, 69], [21.5, 75.6], [21.5, 81.6], [36.3, 56], [36.3, 62.4], [36.3, 69], [36.3, 75.6], [36.3, 81.6], [2.2, 55.4], [12.4, 55.4], [2.2, 78.4], [12.4, 78.4], [36.3, 44], [36.3, 50], [21.5, 44], [21.5, 50], [7.3, 40.2], [7.3, 46.4], [14.3, 39.3], [21.5, 1.4], [21.5, 8], [21.5, 14.5], [21.5, 26], [21.5, 32], [21.5, 38], [3, 21.5], [9, 21.5], [15, 21.5], [30, 21.5], [36.3, 9], [36.3, 15], [36.3, 30], [36.3, 37], [26.5, 30], [26.5, 37]];
  const TREES = [[42.6, 56, '#a8d5a2'], [42.6, 62, '#f9c6d8'], [42.6, 68, '#bfe3a8'], [42.6, 74, '#f9c6d8'], [42.6, 80, '#a8d5a2'], [27.6, 54.2, '#bfe3a8'], [27.6, 70.4, '#f9c6d8'], [27.6, 78.6, '#a8d5a2'], [1.4, 53.6, '#f9c6d8'], [13.0, 53.6, '#bfe3a8'], [1.4, 82.6, '#a8d5a2'], [13.0, 82.6, '#f9c6d8'], [1.4, 66.4, '#bfe3a8'], [27.6, 42.0, '#bfe3a8'], [27.6, 48.6, '#f9c6d8'], [42.6, 44, '#a8d5a2'], [42.6, 50, '#f9c6d8'], [1.4, 44.2, '#bfe3a8'], [13.9, 46.4, '#f9c6d8'], [1.2, 50.6, '#a8d5a2'], [9.4, 50.8, '#f9c6d8'], [13.8, 42.4, '#a8d5a2'], [1.5, 28.4, '#a8d5a2'], [11.0, 28.6, '#f9c6d8'], [2.2, 37.6, '#bfe3a8'], [9.0, 38.2, '#f9c6d8'], [27.6, 33.6, '#a8d5a2'], [27.8, 38.2, '#bfe3a8'], [42.6, 4, '#a8d5a2'], [42.6, 12, '#f9c6d8'], [42.6, 20, '#a8d5a2'], [42.6, 30, '#bfe3a8'], [42.6, 37, '#f9c6d8'], [27.6, 2.0, '#bfe3a8'], [27.6, 15.0, '#a8d5a2'], [13.6, 38.6, '#a8d5a2']];
  const BEDS = [[4.2, 28.2, 2.4, 0.8, '#f7a8c4'], [4.2, 32.0, 2.4, 0.8, '#c7b3f0'], [31.0, 35.6, 2.8, 0.8, '#ffd27f'], [31.6, 23.4 + 999, 1, 1, '#fff']].filter(b => b[1] < 40);

  // ---------- ground drawing ----------
  function rect(x0, y0, x1, y1, fill, extra = 'stroke-opacity="0"') { return poly([pt(x0, y0), pt(x1, y0), pt(x1, y1), pt(x0, y1)], fill, extra); }
  function isoEll(cx, cy, rw, rh, fill, extra = '') { const ps = []; for (let i = 0; i < 28; i++) { const t = i / 28 * Math.PI * 2; ps.push(pt(cx + Math.cos(t) * rw, cy + Math.sin(t) * rh)); } return `<path d="M${ps.join(' L')}Z" fill="${fill}" ${extra}/>`; }
  function groundSVG() {
    let s = '';
    ROADS.forEach(r => { s += rect(...r, '#cfc6d6'); });
    // dashed centre lines
    s += `<path d="M${pt(24, 0)} L${pt(24, 22.4)} M${pt(24, 25.6)} L${pt(24, 84)} M${pt(0, 24)} L${pt(22.4, 24)} M${pt(25.6, 24)} L${pt(37.2, 24)} M${pt(40.4, 24)} L${pt(44, 24)} M${pt(38.8, 0)} L${pt(38.8, 22.4)} M${pt(38.8, 25.6)} L${pt(38.8, 84)}" stroke="#fff8e6" stroke-width="2.4" stroke-dasharray="14 12" fill="none"/>`;
    WALKS.forEach(r => { s += rect(...r, '#f3ebe4') + rect(r[0], r[1], r[2], r[3], 'none', `stroke="#e3d6dc" stroke-width="1"`); });
    for (const w of WALKS) { const along = w[3] - w[1] > w[2] - w[0]; for (let a = (along ? w[1] : w[0]) + 1; a < (along ? w[3] : w[2]); a += 1) s += along ? `<path d="M${pt(w[0], a)} L${pt(w[2], a)}" stroke="#e3d6dc" stroke-width="1"/>` : `<path d="M${pt(a, w[1])} L${pt(a, w[3])}" stroke="#e3d6dc" stroke-width="1"/>`; }
    BIKE.forEach(r => { s += rect(...r, '#d6efe0'); });
    for (let x = 2; x < 44; x += 6) if (x < 22 || x > 26) { const p = P(x, 27.15); s += `<g transform="translate(${f1(p[0])},${f1(p[1])}) scale(1,.5)"><circle cx="-5" r="3.2" fill="none" stroke="#9fcfb0" stroke-width="1.4"/><circle cx="5" r="3.2" fill="none" stroke="#9fcfb0" stroke-width="1.4"/><path d="M-5,0 L-1,-5 L5,0 M-1,-5 H3" fill="none" stroke="#9fcfb0" stroke-width="1.4"/></g>`; }
    CROSS.forEach(c => {
      if (c.axis === 'x') for (let x = c.x0 + 0.2; x < c.x1 - 0.1; x += 0.45) s += rect(x, c.y, x + 0.25, c.y + 1.2, '#ffffff', 'opacity=".9" stroke-opacity="0"');
      else for (let y = c.y0 + 0.2; y < c.y1 - 0.1; y += 0.45) s += rect(c.x, y, c.x + 1.2, y + 0.25, '#ffffff', 'opacity=".9" stroke-opacity="0"');
    });
    // the path from the porch to the gate and on to the sidewalk
    for (let x = 20.75; x < 21.2; x += 0.45) s += I.ellipseAt(x, 3.9, 0, 12, 5, '#efe6dc', `stroke="${OUT}" stroke-width=".9"`);
    // the public garden: lawn edging, stream, pond and bridge
    s += rect(0.4, 27.8, 14.6, 51.4, '#d2ecc8');
    // Buttercup Park paths: from the bridge south, and Petal Lane in from Main Street
    s += rect(6.0, 35.6, 7.0, 50.8, '#efe6dc', `stroke="#e3d6dc" stroke-width="1"`) + rect(7.0, 39.7, 21.2, 40.7, '#efe6dc', `stroke="#e3d6dc" stroke-width="1"`);
    for (let y = 36.6; y < 50.8; y += 1) s += `<path d="M${pt(6.0, y)} L${pt(7.0, y)}" stroke="#e3d6dc" stroke-width="1"/>`;
    for (let x = 8; x < 21.2; x += 1) s += `<path d="M${pt(x, 39.7)} L${pt(x, 40.7)}" stroke="#e3d6dc" stroke-width="1"/>`;
    // Bloom Valley Square
    s += rect(...SQUARE, '#f1e7df', `stroke="#e3d6dc" stroke-width="1"`);
    for (let x = SQUARE[0] + 1.2; x < SQUARE[2]; x += 1.2) s += `<path d="M${pt(x, SQUARE[1])} L${pt(x, SQUARE[3])}" stroke="#e8dcd6" stroke-width="1"/>`;
    for (let y = SQUARE[1] + 1.2; y < SQUARE[3]; y += 1.2) s += `<path d="M${pt(SQUARE[0], y)} L${pt(SQUARE[2], y)}" stroke="#e8dcd6" stroke-width="1"/>`;
    s += isoEll(FOUNTAIN.x, FOUNTAIN.y, 3.4, 3.4, '#f7e3e8', `stroke="#ecd2da" stroke-width="1.2"`);
    [[3.6, 56.6, 2.4, 1.0], [11.0, 56.6, 2.4, 1.0], [3.6, 77.6, 2.4, 1.0], [11.0, 77.6, 2.4, 1.0]].forEach(([cx, cy, rw, rh], i) => { s += isoEll(cx, cy, rw, rh, '#cfeac2', `stroke="${OUT}" stroke-width=".8"`); for (let k = 0; k < 9; k++) { const p = P(cx + Math.cos(k * 0.7) * rw * 0.6, cy + Math.sin(k * 0.7) * rh * 0.5); s += `<circle cx="${f1(p[0])}" cy="${f1(p[1] - 3)}" r="3" fill="${['#ff8fa3', '#ffd27f', '#c7b3f0', '#fff'][(k + i) % 4]}" stroke="${OUT}" stroke-width=".6"/>`; } });
    SQ_PATHS.forEach(r => { s += rect(...r, '#f1e7df', `stroke="#e3d6dc" stroke-width="1"`); });
    STREAM.forEach(w => { s += rect(w.x0, w.y0, w.x1, w.y1, '#b9e0f2', `stroke="${OUT}" stroke-width="1"`); });
    s += rect(5.6, 34.0, 7.4, 35.4, '#b9e0f2');
    s += isoEll(POND.cx, POND.cy, POND.rx, POND.ry, '#b9e0f2', `stroke="${OUT}" stroke-width="1.2"`);
    // fish gliding under the surface of the pond
    { const c = P(POND.cx, POND.cy), rr = (POND.rx * 0.55 * 32).toFixed(0);
      s += `<g transform="translate(${f1(c[0])},${f1(c[1])}) scale(1,.5)"><g class="fishswim">${[0, 1].map(i => `<path transform="rotate(${i * 160}) translate(${rr},0) rotate(90)" d="M0,-7 q5,5 0,12 q-5,-7 0,-12 M0,4 l-4,5 h8z" fill="#ff9f8a" opacity=".55"/>`).join('')}</g></g>`; }
    s += `<g class="ripples">${isoEll(12.2, 33.0, 0.5, 0.3, 'none', 'stroke="#fff" stroke-width="1.4" class="ripple"')}${isoEll(13.2, 33.6, 0.35, 0.2, 'none', 'stroke="#fff" stroke-width="1.2" class="ripple r2"')}</g>`;
    for (let i = 0; i < 130; i++) { const x = 0.6 + ((i * 37) % 140) / 10, y = 28 + ((i * 53) % 232) / 10; if ((y > 33.6 && y < 35.8) || (x > 5.8 && x < 7.2 && y > 35.6) || (y > 39.5 && y < 40.9 && x > 6.8)) continue; const p = P(x, y); s += i % 4 ? `<path class="${i % 3 ? '' : 'sway'}" d="M${f1(p[0] - 3)},${f1(p[1])} l2,-6 l1,6 l2,-5 l1,5" fill="none" stroke="#a6d39a" stroke-width="1.2"/>` : `<g transform="translate(${f1(p[0])},${f1(p[1])})"><circle r="2.4" fill="${['#fff', '#ffd6e3', '#e9dcff'][i % 3]}"/><circle r="1" fill="#ffd27f"/></g>`; }
    // little lawns and flowers along the far blocks
    for (let i = 0; i < 60; i++) { const x = 27 + ((i * 41) % 90) / 10, y = 0.5 + ((i * 29) % 390) / 10; const inB = BUILDINGS.some(b => x > b.x0 - 0.3 && x < b.x1 + 0.3 && y > b.y0 - 0.3 && y < b.y1 + 0.3); if (inB || (y > 21 && y < 27.6) || x > 35.8) continue; const p = P(x, y); s += `<path class="${i % 3 ? '' : 'sway'}" d="M${f1(p[0] - 3)},${f1(p[1])} l2,-6 l1,6 l2,-5 l1,5" fill="none" stroke="#a6d39a" stroke-width="1.2"/>`; }
    // walkways to front doors
    BUILDINGS.forEach(b => { const d = doorSpot(b); if (b.door.face === 'x') s += rect(b.x1, d.y - 0.5, b.x1 + 0.9, d.y + 0.5, '#efe6dc'); });
    return s;
  }

  // ---------- pieces ----------
  function roofX(b) {
    // a gable roof with the ridge running along y
    const mx = (b.x0 + b.x1) / 2, z = b.h, top = b.h + 44;
    const e = 0.25;
    return poly([pt(b.x1 + e, b.y0 - e, z), pt(b.x1 + e, b.y1 + e, z), pt(mx, b.y1 + e, top), pt(mx, b.y0 - e, top)], b.roof) +
      poly([pt(b.x0 - e, b.y1 + e, z), pt(b.x1 + e, b.y1 + e, z), pt(mx, b.y1 + e, top)], shade(b.wall, -0.04)) +
      `<path d="M${pt(mx, b.y0 - e, top)} L${pt(mx, b.y1 + e, top)}" stroke="${shade(b.roof, -0.2)}" stroke-width="2"/>` +
      Array.from({ length: 5 }, (_, i) => { const t = (i + 1) / 6; return `<path d="M${pt(b.x1 + e - (b.x1 + e - mx) * t, b.y0 - e, z + 44 * t)} L${pt(b.x1 + e - (b.x1 + e - mx) * t, b.y1 + e, z + 44 * t)}" stroke="${shade(b.roof, -0.1)}" stroke-width="1.2"/>`; }).join('');
  }
  // warm light spilling out of a window onto the pavement at night (hidden by day)
  function spillX(x, y0, y1) { const c = P(x + 0.7, (y0 + y1) / 2, 0); return `<ellipse class="winspill" cx="${f1(c[0])}" cy="${f1(c[1])}" rx="${f1((y1 - y0) * 26)}" ry="${f1((y1 - y0) * 11)}" fill="#ffe39a"/>`; }
  function spillY(y, x0, x1) { const c = P((x0 + x1) / 2, y + 0.7, 0); return `<ellipse class="winspill" cx="${f1(c[0])}" cy="${f1(c[1])}" rx="${f1((x1 - x0) * 26)}" ry="${f1((x1 - x0) * 11)}" fill="#ffe39a"/>`; }
  function windowX(x, y0, y1, z0, z1, lit) { return (z0 < 50 ? spillX(x, y0, y1) : '') + poly([pt(x + 0.01, y0, z0), pt(x + 0.01, y1, z0), pt(x + 0.01, y1, z1), pt(x + 0.01, y0, z1)], lit ? '#fff1c9' : '#cfe6f7', `class="twin" stroke="${OUT}" stroke-width="1.2"`) + `<path d="M${pt(x + 0.02, (y0 + y1) / 2, z0)} L${pt(x + 0.02, (y0 + y1) / 2, z1)}" stroke="#fff" stroke-width="2"/>`; }
  function windowY(y, x0, x1, z0, z1) { return (z0 < 50 ? spillY(y, x0, x1) : '') + poly([pt(x0, y + 0.01, z0), pt(x1, y + 0.01, z0), pt(x1, y + 0.01, z1), pt(x0, y + 0.01, z1)], '#cfe6f7', `class="twin" stroke="${OUT}" stroke-width="1.2"`) + `<path d="M${pt((x0 + x1) / 2, y + 0.02, z0)} L${pt((x0 + x1) / 2, y + 0.02, z1)}" stroke="#fff" stroke-width="2"/>`; }
  function building(b) {
    let s = box(b.x0, b.y0, b.x1, b.y1, 0, b.h, b.wall, { top: shade(b.wall, -0.05) });
    s += box(b.x0, b.y0, b.x1, b.y1, 0, 16, shade(b.wall, -0.08));
    // windows on both visible sides
    const n = Math.max(1, Math.floor((b.y1 - b.y0) / 1.6));
    for (let i = 0; i < n; i++) {
      const y = b.y0 + 0.5 + i * (b.y1 - b.y0 - 1) / n; if (y + 0.9 > b.door.from - 0.2 && y < b.door.to + 0.2) continue;
      s += windowX(b.x1, y, y + 0.9, 34, 66);
      // a flower box under the front windows
      if (b.kind !== 'lot') { s += box(b.x1, y - 0.05, b.x1 + 0.22, y + 0.95, 26, 6, '#e9c39b'); for (let k = 0; k < 3; k++) { const fp = P(b.x1 + 0.12, y + 0.15 + k * 0.33, 34); s += `<circle cx="${f1(fp[0])}" cy="${f1(fp[1])}" r="3" fill="${['#f7a8c4', '#ffd27f', '#c7b3f0'][(i + k) % 3]}" stroke="${OUT}" stroke-width=".8"/>`; } }
    }
    const m = Math.max(1, Math.floor((b.x1 - b.x0) / 1.8));
    for (let i = 0; i < m; i++) { const x = b.x0 + 0.6 + i * (b.x1 - b.x0 - 1.2) / m; s += windowY(b.y1, x, x + 0.9, 34, 66); }
    // door with a little awning
    const d = b.door;
    // the door: closed, and open (when someone comes or goes) with the leaf swung out and the warm inside showing
    const dcol = b.kind === 'lot' ? '#e6ddd2' : shade(b.roof, -0.05);
    const k = P(b.x1 + 0.02, d.to - 0.2, 24);
    s += `<g class="bdoor-closed">${poly([pt(b.x1 + 0.01, d.from, 0), pt(b.x1 + 0.01, d.to, 0), pt(b.x1 + 0.01, d.to, 48), pt(b.x1 + 0.01, d.from, 48)], dcol, `stroke="${OUT}" stroke-width="1.3"`)}<circle cx="${f1(k[0])}" cy="${f1(k[1])}" r="2" fill="#ffd27f"/>${new Date().getMonth() === 11 && b.kind !== 'lot' ? wreath(b.x1 + 0.02, (d.from + d.to) / 2, 34) : ''}</g>`;
    s += `<g class="bdoor-open">${poly([pt(b.x1 + 0.01, d.from, 0), pt(b.x1 + 0.01, d.to, 0), pt(b.x1 + 0.01, d.to, 48), pt(b.x1 + 0.01, d.from, 48)], '#ffe9c2', `stroke="${OUT}" stroke-width="1.3"`)}${poly([pt(b.x1 + 0.01, d.from, 0), pt(b.x1 + 0.75, d.from + 0.08, 0), pt(b.x1 + 0.75, d.from + 0.08, 48), pt(b.x1 + 0.01, d.from, 48)], dcol, `stroke="${OUT}" stroke-width="1.3"`)}</g>`;
    if (b.kind === 'shop' && b.status !== 'soon' && b.status !== 'sale') {
      // OPEN sign beside the door (it glows at night), and a little menu board out front
      const o = P(b.x1 + 0.02, d.to + 0.45, 40);
      s += `<g class="opensign" transform="translate(${f1(o[0])},${f1(o[1])}) skewY(-26.57)"><rect x="-13" y="-7" width="26" height="13" rx="3" fill="#fff8f2" stroke="${OUT}" stroke-width="1.1"/><text y="3" text-anchor="middle" font-size="8" font-weight="700" fill="#ff8fa3" font-family="Fredoka,Nunito,sans-serif">OPEN</text></g>`;
      const a = P(b.x1 + 0.45, d.from - 0.55, 0);
      s += `<g transform="translate(${f1(a[0])},${f1(a[1])})"><path d="M-7,0 L-4,-22 L4,-22 L7,0" fill="none" stroke="#b08a6a" stroke-width="1.6"/><rect x="-7" y="-24" width="14" height="17" rx="2" fill="#5a4b6e" stroke="${OUT}" stroke-width="1"/><path d="M-4,-19 H4 M-4,-15 H3 M-4,-11 H2" stroke="#fff8f2" stroke-width="1.1"/></g>`;
    }
    s += poly([pt(b.x1, d.from - 0.25, 56), pt(b.x1, d.to + 0.25, 56), pt(b.x1 + 0.6, d.to + 0.25, 50), pt(b.x1 + 0.6, d.from - 0.25, 50)], b.kind === 'shop' ? '#ffb3c6' : b.roof, `stroke="${OUT}" stroke-width="1.2"`);
    if (b.kind === 'shop') for (let y = d.from - 0.25; y < d.to + 0.2; y += 0.3) s += poly([pt(b.x1, y, 56), pt(b.x1, y + 0.15, 56), pt(b.x1 + 0.6, y + 0.15, 50), pt(b.x1 + 0.6, y, 50)], '#fff', 'stroke-opacity="0"');
    s += roofX(b);
    if (b.kind === 'home') s += chimney(b);
    if (new Date().getMonth() === 11 && b.kind !== 'lot') s += fairyLights(b);
    if (b.sign) {
      const p = P(b.x1 + 0.05, (d.from + d.to) / 2, b.h - 8);
      const w = b.sign.length * 7.2 + 18;
      s += `<g transform="translate(${f1(p[0])},${f1(p[1])})"><rect x="${f1(-w / 2)}" y="-12" width="${f1(w)}" height="22" rx="8" fill="#fff8f2" stroke="${OUT}" stroke-width="1.4"/><text y="4" text-anchor="middle" font-size="12" font-weight="700" fill="#6b5878" font-family="Fredoka,Nunito,sans-serif">${b.sign}</text></g>`;
    }
    if (b.status === 'soon') { const p = P(b.x1 + 0.7, d.from - 0.8, 0); s += `<g transform="translate(${f1(p[0])},${f1(p[1])})"><path d="M-10,0 L-6,-22 M10,0 L6,-22" stroke="#b08a6a" stroke-width="2"/><rect x="-20" y="-40" width="40" height="22" rx="5" fill="#fff1c9" stroke="${OUT}" stroke-width="1.2"/><text y="-30" text-anchor="middle" font-size="7.5" font-weight="700" fill="#6b5878" font-family="Fredoka,Nunito,sans-serif">OPENING</text><text y="-21" text-anchor="middle" font-size="7.5" font-weight="700" fill="#6b5878" font-family="Fredoka,Nunito,sans-serif">SOON</text></g>`; }
    if (b.status === 'sale') { const p = P(b.x1 + 0.7, d.to + 0.8, 0); s += `<g transform="translate(${f1(p[0])},${f1(p[1])})"><path d="M0,0 V-26" stroke="#b08a6a" stroke-width="2.4"/><rect x="-22" y="-46" width="44" height="22" rx="4" fill="#fff" stroke="#e46a86" stroke-width="2"/><text y="-31" text-anchor="middle" font-size="9" font-weight="800" fill="#e46a86" font-family="Fredoka,Nunito,sans-serif">FOR SALE</text></g>`; }
    if (b.kind === 'home') { const p = P(b.x1 + 0.9, d.to + 0.6, 0); s += `<g transform="translate(${f1(p[0])},${f1(p[1])})"><path d="M0,0 V-22" stroke="#b08a6a" stroke-width="2.4"/><rect x="-7" y="-32" width="14" height="10" rx="4" fill="${b.roof}" stroke="${OUT}" stroke-width="1.2"/></g>`; }
    return s;
  }
  // a brick chimney on the far slope, with smoke curling up
  function chimney(b) {
    const mx = (b.x0 + b.x1) / 2, cx = (mx + b.x1) / 2, cy = b.y0 + 0.9, z = b.h + 22;   // on the slope facing the street
    let s = box(cx - 0.3, cy - 0.3, cx + 0.3, cy + 0.3, z - 10, 34, '#d9a08a', { top: '#b9806a' });
    const p = P(cx, cy, z + 26);
    s += `<g class="smoke" transform="translate(${f1(p[0])},${f1(p[1])})"><circle r="6" fill="#f3eef6"/><circle r="7" fill="#f3eef6"/><circle r="8" fill="#f3eef6"/></g>`;
    return s;
  }
  // December: a wreath on the door and fairy lights along the front eave
  function wreath(x, y, z) { const p = P(x, y, z); return `<g transform="translate(${f1(p[0])},${f1(p[1])})"><circle r="7" fill="none" stroke="#8fcfa5" stroke-width="4"/><circle r="7" fill="none" stroke="${OUT}" stroke-width=".8" stroke-dasharray="2 3"/><path d="M-3,6 l3,-3 l3,3" fill="#ff8fa3"/></g>`; }
  function fairyLights(b) {
    let s = '';
    const cols = ['#ffd27f', '#ff8fa3', '#bfdcf2', '#a8d5a2'];
    for (let y = b.y0 + 0.2, i = 0; y < b.y1; y += 0.42, i++) { const sag = Math.sin((y - b.y0) * 2.4) * 2; const p = P(b.x1 + 0.27, y, b.h - 2 + sag); s += `<circle class="twinkle fl" style="animation-delay:${(-i * 0.37).toFixed(2)}s" cx="${f1(p[0])}" cy="${f1(p[1])}" r="2.4" fill="${cols[i % 4]}"/>`; }
    return `<g class="fairy">${s}</g>`;
  }
  function fountain() {
    const { x, y, r } = FOUNTAIN;
    let s = '';
    const ring = (rr, z, fill) => { const ps = []; for (let i = 0; i < 28; i++) { const t = i / 28 * Math.PI * 2; ps.push(pt(x + Math.cos(t) * rr, y + Math.sin(t) * rr, z)); } return `<path d="M${ps.join(' L')}Z" fill="${fill}" stroke="${OUT}" stroke-width="1.2"/>`; };
    s += ring(r, 0, '#e9e2ef') + ring(r, 22, '#f6f1fa') + ring(r - 0.25, 22, '#b9e0f2');
    s += box(x - 0.2, y - 0.2, x + 0.2, y + 0.2, 22, 34, '#f6f1fa') + ring(0.7, 56, '#f6f1fa') + ring(0.55, 56, '#b9e0f2');
    const top = P(x, y, 76);
    s += `<g class="spout" transform="translate(${f1(top[0])},${f1(top[1])})"><path d="M0,0 Q-14,-6 -22,26 M0,0 Q14,-6 22,26 M0,0 Q-4,-14 -8,16 M0,0 Q4,-14 8,16" fill="none" stroke="#cfeaf7" stroke-width="2.4" stroke-linecap="round" opacity=".9"/><circle r="3" fill="#e3f4fb"/></g>`;
    return s;
  }
  function lamp(x, y, on) { return box(x - 0.05, y - 0.05, x + 0.05, y + 0.05, 0, 78, '#8d7aa8') + `<g transform="translate(${f1(P(x, y, 86)[0])},${f1(P(x, y, 86)[1])})"><ellipse class="lampglow streetglow" cy="84" rx="40" ry="18" fill="#fff1c9" opacity="${on ? '.35' : '0'}"/><circle class="lamphalo" cy="2" r="13" fill="#fff3b0"/><path class="lamphead" d="M-8,4 Q0,-12 8,4Z" fill="#fff6c9" stroke="${OUT}" stroke-width="1.2"/></g>`; }
  function tree(x, y, c) { return box(x - 0.12, y - 0.12, x + 0.12, y + 0.12, 0, 58, '#b08a6a') + `<g transform="translate(${f1(P(x, y, 60)[0])},${f1(P(x, y, 60)[1])})"><g class="leafy"><circle cx="-18" cy="-4" r="22" fill="${c}" stroke="${OUT}" stroke-width="1.2"/><circle cx="18" cy="-6" r="22" fill="${c}" stroke="${OUT}" stroke-width="1.2"/><circle cy="-26" r="26" fill="${shade(c, 0.06)}" stroke="${OUT}" stroke-width="1.2"/></g></g>${fallers(x, y, c)}`;
  }
  // a leaf or petal now and then drifts down from the crown
  function fallers(x, y, c) {
    const pink = c === '#f9c6d8', col = pink ? '#ffc6d6' : '#bfe3a8', seed = Math.round((x * 7 + y * 13) * 10) % 9;
    return `<g class="tfall">${[0, 1].map(i => `<path style="animation-delay:${(-(seed + i * 4.5)).toFixed(1)}s" d="M${-14 + i * 24},-10 q4,-5 8,0 q-4,5 -8,0Z" fill="${col}" stroke="${shade(col, -0.25)}" stroke-width=".7"/>`).join('')}</g>`;
  }
  function bench(x, y) { let s = ''; [[x - 0.7, y + 0.05], [x + 0.6, y + 0.05]].forEach(([a, b]) => { s += box(a, b, a + 0.1, b + 0.4, 0, 18, '#b08a6a'); }); s += box(x - 0.75, y, x + 0.75, y + 0.5, 18, 5, '#e9c39b') + box(x - 0.75, y, x + 0.75, y + 0.08, 23, 22, '#e9c39b'); return s; }
  function fenceY(y, x0, x1) { let s = ''; for (let x = x0; x < x1 - 0.01; x += 0.75) s += box(x, y - 0.05, x + 0.08, y + 0.05, 0, 30, '#fffaf4'); s += box(x0, y - 0.04, x1, y + 0.04, 12, 4, '#fffaf4') + box(x0, y - 0.04, x1, y + 0.04, 22, 4, '#fffaf4'); return s; }
  function fenceX(x, y0, y1) { let s = ''; for (let y = y0; y < y1 - 0.01; y += 0.75) s += box(x - 0.05, y, x + 0.05, y + 0.08, 0, 30, '#fffaf4'); s += box(x - 0.04, y0, x + 0.04, y1, 12, 4, '#fffaf4') + box(x - 0.04, y0, x + 0.04, y1, 22, 4, '#fffaf4'); return s; }
  function gate(open) {
    const g = GATE;
    const posts = box(g.x - 0.09, g.y0 - 0.12, g.x + 0.09, g.y0 + 0.04, 0, 40, '#fffaf4') + box(g.x - 0.09, g.y1 - 0.04, g.x + 0.09, g.y1 + 0.12, 0, 40, '#fffaf4');
    const caps = [g.y0 - 0.04, g.y1 + 0.04].map(y => { const p = P(g.x, y, 44); return `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="4" fill="#f7a8c4" stroke="${OUT}" stroke-width="1"/>`; }).join('');
    const leaf = (y0, y1, swing) => {
      // closed: along the fence line; open: swung out towards the sidewalk
      const a = swing ? [[g.x, y0], [g.x + (y1 - y0) * 0.9, y0 + 0.1]] : [[g.x, y0], [g.x, y1]];
      const [p, q] = a;
      return poly([pt(p[0], p[1], 4), pt(q[0], q[1], 4), pt(q[0], q[1], 30), pt(p[0], p[1], 30)], '#ffe3ec', `stroke="${OUT}" stroke-width="1.2"`) + `<path d="M${pt((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 8)} L${pt((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 26)}" stroke="#f7a8c4" stroke-width="2"/>`;
    };
    const mid = (g.y0 + g.y1) / 2;
    return posts + `<g class="gleaf${open ? ' open' : ''}"><g class="gclosed">${leaf(g.y0 + 0.04, mid, false)}${leaf(g.y1 - 0.04, mid, false)}</g><g class="gopen">${leaf(g.y0 + 0.04, mid, true)}${leaf(g.y1 - 0.04, mid, true)}</g></g>` + caps;
  }
  function mailbox() { const x = 21.0, y = 5.2; return box(x - 0.05, y - 0.05, x + 0.05, y + 0.05, 0, 30, '#b08a6a') + box(x - 0.18, y - 0.25, x + 0.18, y + 0.25, 30, 16, '#f7a8c4', { top: '#ffd1dc' }); }
  function pieces(st) {
    const out = [];
    const add = (id, x0, y0, x1, y1, svg, o = {}) => out.push(Object.assign({ id, x0, y0, x1, y1, svg, kind: 'town' }, o));
    // property front fence with the gate, and its south end
    add('tFenceN', 21.15, 0, 21.25, GATE.y0 - 0.12, fenceX(21.2, 0, GATE.y0 - 0.12), { block: true });
    for (let y = GATE.y1 + 0.12; y < 21; y += 2) add('tFence' + y.toFixed(1), 21.15, y, 21.25, Math.min(21, y + 2), fenceX(21.2, y, Math.min(21, y + 2)), { block: true });
    for (let x = 18; x < 21.2; x += 1.6) add('tFenceS' + x.toFixed(1), x, 20.95, Math.min(21.2, x + 1.6), 21.05, fenceY(21, x, Math.min(21.2, x + 1.6)), { block: true });
    add('tGate', GATE.x - 0.1, GATE.y0, GATE.x + 0.1, GATE.y1, gate(st.gateOpen), { tap: 'gate' });
    add('tMailbox', 20.8, 4.95, 21.1, 5.45, mailbox(), { block: true, tap: 'mail' });
    BUILDINGS.forEach(b => add('tB-' + b.id, b.x0, b.y0, b.x1, b.y1, building(b), { block: true, tap: 'bld:' + b.id }));
    LAMPS.forEach(([x, y], i) => add('tLamp' + i, x - 0.08, y - 0.08, x + 0.08, y + 0.08, lamp(x, y, st.streetLights), { block: true }));
    TREES.forEach(([x, y, c], i) => add('tTree' + i, x - 0.2, y - 0.2, x + 0.2, y + 0.2, tree(x, y, c), { block: true }));
    add('tFountain', FOUNTAIN.x - FOUNTAIN.r, FOUNTAIN.y - FOUNTAIN.r, FOUNTAIN.x + FOUNTAIN.r, FOUNTAIN.y + FOUNTAIN.r, fountain(), { block: true, tap: 'fountain' });
    BENCHES.forEach((b, i) => add('tBench' + i, b.x - 0.8, b.y, b.x + 0.8, b.y + 0.5, bench(b.x, b.y), { block: true, tap: 'tbench' + i }));
    BEDS.forEach(([x, y, w, d, c], i) => add('tBed' + i, x - w / 2, y, x + w / 2, y + d, box(x - w / 2, y, x + w / 2, y + d, 0, 12, '#d8b892') + Array.from({ length: Math.round(w * 2) }, (_, k) => { const p = P(x - w / 2 + 0.25 + k * 0.5, y + d / 2, 16); return `<g transform="translate(${f1(p[0])},${f1(p[1])})"><path d="M0,0 V-10" stroke="#7fb38a" stroke-width="1.6"/><circle cy="-12" r="4.2" fill="${k % 2 ? c : '#fff'}" stroke="${OUT}" stroke-width="1"/><circle cy="-12" r="1.4" fill="#ffd27f"/></g>`; }).join(''), { block: true }));
    // the bridge over the stream (walkable), and invisible edges for the water
    add('tBridge', BRIDGE.x0, BRIDGE.y0, BRIDGE.x1, BRIDGE.y1, box(BRIDGE.x0, BRIDGE.y0, BRIDGE.x1, BRIDGE.y1, 0, 4, '#e9c39b') + box(BRIDGE.x0, BRIDGE.y0, BRIDGE.x0 + 0.1, BRIDGE.y1, 4, 18, '#d8b892') + box(BRIDGE.x1 - 0.1, BRIDGE.y0, BRIDGE.x1, BRIDGE.y1, 4, 18, '#d8b892'), {});
    STREAM.forEach((w, i) => add('tWater' + i, w.x0, w.y0, w.x1, w.y1, '', { block: true }));
    add('tPond', POND.cx - POND.rx * 0.9, POND.cy - POND.ry * 0.9, POND.cx + POND.rx * 0.9, POND.cy + POND.ry * 0.9, '', { block: true });
    return out;
  }

  // ---------- neighbours ----------
  // Simulated residents. They follow daily routines; they're part of the town, not other players.
  const L = (o) => Object.assign({ skin: '#f6d2bd', hair: '#4a3a2e', hairStyle: 'short', top: '#c7b3f0', bottom: '#6b5878', bottomStyle: 'pants', shoes: '#ffffff' }, o);
  const NPCS = [
    { id: 'hana', name: 'Hana', job: 'Florist', mood: 'cheerful', home: 'hana', look: L({ hair: '#2a2230', hairStyle: 'long', top: '#f7a8c4', bottom: '#fff3dc', bottomStyle: 'skirt', skin: '#f8dcc8' }),
      lines: ['Good morning! The tulips are blooming early this year.', 'You two make such a sweet pair.', "Come by Hana's Blooms, I'll wrap you something lovely.", 'Your garden looks lovely from the street!', 'Rare seeds grow the prettiest flowers. Try a moonflower!'],
      day: { morning: [['garden', 20, 'water'], ['floristCounter', 70, 'work']], midday: [['martShop', 14, 'look'], ['martShop2', 10, 'look'], ['floristCounter', 60, 'work'], ['garden', 15, 'water']], evening: [['floristCounter', 30, 'work'], ['trattoriaShop', 25, 'look'], ['home', 60, 'inside']] } },
    { id: 'bramble', name: 'Mr. Bramble', job: 'Retired gardener', mood: 'gentle', home: 'bramble', pet: true, look: L({ hair: '#e8e3ea', hairStyle: 'short', top: '#a8d5a2', bottom: '#8d7aa8', skin: '#efc7ad', glasses: 'rect' }),
      lines: ['Biscuit says hello. Well, he says woof.', 'Back in my day this was all strawberry fields.', 'A good fence makes good neighbours, and a good gate makes good friends.', 'Mind the ducks by the pond, they are very proud.'],
      day: { morning: [['walkN', 10], ['gateOut', 6, 'look'], ['walkS', 10], ['home', 15, 'inside']], midday: [['pond', 20, 'look'], ['parkPath', 15, 'look'], ['bench3', 25, 'sit'], ['home', 20, 'inside']], evening: [['cinemaLobby', 20, 'look'], ['bench6', 15, 'sit'], ['home', 60, 'inside']] } },
    { id: 'mina', name: 'Mina', job: 'Bloom Mart cashier', mood: 'bubbly', home: 'mart', from: 'edgeN', look: L({ hair: '#c46a4a', hairStyle: 'curly', top: '#8fcfa5', bottom: '#4b5a92', skin: '#ffdcc6' }),
      lines: ['We are stocking the shelves! Bloom Mart opens very soon.', 'I saved you two the best strawberries when we open.', 'Shopping together is the best kind of date, right?'],
      day: { morning: [['martCounter', 80, 'work']], midday: [['martCounter', 60, 'work'], ['martFront', 8, 'look']], evening: [['martCounter', 40, 'work'], ['edgeN', 30, 'away']] } },
    { id: 'ivy', name: 'Ivy', job: 'Cozy Corner decorator', mood: 'creative', from: 'edgeS', look: L({ hair: '#6b4a3a', hairStyle: 'longSwept', top: '#e3b48f', bottom: '#fff3dc', bottomStyle: 'skirt', skin: '#f6d2bd', acc: 'flower', accColor: '#ffd27f' }),
      lines: ['Every room needs one thing that makes you smile.', 'The strawberry sofa is our bestseller this season!', 'Deliveries go straight into your storage, ready for Build Mode.'],
      day: { morning: [['cozyCounter', 80, 'work']], midday: [['cozyCounter', 70, 'work']], evening: [['cozyCounter', 40, 'work'], ['edgeS', 30, 'away']] } },
    { id: 'coco', name: 'Coco', job: 'Boutique stylist', mood: 'glamorous', from: 'edgeS', look: L({ hair: '#f2d08a', hairStyle: 'long', top: '#c3a8ec', bottom: '#3d3550', bottomStyle: 'skirt', skin: '#fde0cf', acc: 'bow', accColor: '#ff8fa3' }),
      lines: ['Matching outfits? Oh, I live for this.', 'Try anything on in the fitting room, darling.', 'Pink is always in season.'],
      day: { morning: [['boutiqueCounter', 80, 'work']], midday: [['boutiqueCounter', 70, 'work']], evening: [['boutiqueCounter', 40, 'work'], ['edgeS', 30, 'away']] } },
    { id: 'theo', name: 'Theo', job: 'Pawprint Pets owner', mood: 'friendly', from: 'edgeS', look: L({ hair: '#3a2e2a', hairStyle: 'crop', top: '#9fc8f0', bottom: '#6b5878', skin: '#e9bf9e' }),
      lines: ['Lucky and Kotchie are the best-dressed pups in Bloom Valley!', 'A frisbee makes fetch twice as fun. Trust me.', 'Grooming leaves them fluffy for the whole day.', 'Bring the pups in any time, they get free head scratches.'],
      day: { morning: [['petCounter', 80, 'work']], midday: [['petCounter', 50, 'work'], ['parkLawn', 12, 'look']], evening: [['petCounter', 40, 'work'], ['edgeS', 30, 'away']] } },
    { id: 'jun', name: 'Jun', job: 'Mail carrier', mood: 'energetic', from: 'edgeS', look: L({ hair: '#2a2230', hairStyle: 'crop', top: '#9fc8f0', bottom: '#4b5a92', skin: '#e9bf9e', hat: true }),
      lines: ['Special delivery! Well, not yet. But someday!', 'Your mailbox is the cutest one on the street.', 'I walk about twelve thousand steps a day!'],
      day: { morning: [['gateOut', 5, 'look'], ['hanaFront', 5, 'look'], ['martFront', 5, 'look'], ['brambleFront', 5, 'look'], ['edgeS', 10, 'away']], midday: [['peachFront', 5, 'look'], ['lilacFront', 5, 'look'], ['floristFront', 5, 'look'], ['petFront', 5, 'look'], ['gateOut', 5, 'look'], ['edgeN', 15, 'away']], evening: [['noodlesShop', 25, 'look'], ['edgeS', 60, 'away']] } },
    { id: 'mei', name: 'Grandma Mei', job: 'Knitter', mood: 'warm', home: 'lilac', look: L({ hair: '#d9d4de', hairStyle: 'curly', top: '#ffd27f', bottom: '#c7b3f0', bottomStyle: 'skirt', skin: '#f3d3bd', glasses: 'clear' }),
      lines: ['I am knitting a scarf. Would you like one in pink?', 'Love is patience, and a warm cup of tea.', 'Come sit with me a while, dears.'],
      day: { morning: [['home', 20, 'inside'], ['bakeryShop', 20, 'look'], ['bench5', 20, 'sit']], midday: [['bench0', 40, 'sit'], ['pond', 15, 'look'], ['bench3', 30, 'sit']], evening: [['home', 60, 'inside']] } },
    { id: 'ollie', name: 'Ollie', job: 'Art student', mood: 'dreamy', home: 'peach', look: L({ hair: '#8a5a3a', hairStyle: 'short', top: '#ffb3c6', bottom: '#4b5a92', skin: '#f1c7a8' }),
      lines: ['I am sketching the bridge today. The light is perfect.', 'Have you seen the sunset from Maple Road? Pink everywhere.', 'One day I want to paint your house!'],
      day: { morning: [['home', 30, 'inside'], ['bridge', 25, 'look']], midday: [['saleFront', 10, 'look'], ['cafeShop', 25, 'look'], ['garden', 20, 'look'], ['parkArch', 15, 'look'], ['bench4', 20, 'sit']], evening: [['square', 15, 'look'], ['home', 60, 'inside']] } }
  ];
  // Named places on the street the residents walk between.
  const PLACES = {
    garden: { x: 5.4, y: 29.4 }, pond: { x: 12.6, y: 30.9 }, bridge: { x: 6.5, y: 33.2 }, bench0: { x: 3.0, y: 31.1, bench: 0 }, bench1: { x: 8.2, y: 31.1, bench: 1 },
    gateOut: { x: 21.8, y: 3.9 }, walkN: { x: 26.2, y: 2 }, walkS: { x: 21.8, y: 30 }, crossS: { x: 20.2, y: 24 },
    mart: { x: 36, y: 4.3, door: 'mart' }, martFront: { x: 36.6, y: 6.4 }, hanaFront: { x: 36.4, y: 13.4 }, saleFront: { x: 36.4, y: 19.6 },
    brambleFront: { x: 21.0, y: 31.8 }, peachFront: { x: 36.4, y: 31.6 }, lilacFront: { x: 21.0, y: 38.4 },
    edgeN: { x: 23.4, y: 0.4 }, edgeS: { x: 23.4, y: 83.6 },
    square: { x: 7.3, y: 63.2 }, squareN: { x: 7.3, y: 57.4 }, bench5: { x: 4.0, y: 61.35, bench: 5 }, bench6: { x: 10.6, y: 61.35, bench: 6 }, bench7: { x: 4.0, y: 73.35, bench: 7 }, bench8: { x: 10.6, y: 73.35, bench: 8 },
    bench3: { x: 3.6, y: 47.3, bench: 3 }, bench4: { x: 11.2, y: 41.9, bench: 4 }, parkPath: { x: 6.5, y: 44.5 }, parkLawn: { x: 9.6, y: 46.4 }, parkArch: { x: 11.0, y: 49.4 },
    floristFront: { x: 21.6, y: 44.6 }, petFront: { x: 21.6, y: 50.0 },
    floristCounter: { x: 150.2, y: 6.9, in: 'florist' }, petCounter: { x: 160.2, y: 36.9, in: 'petshop' },
    martCounter: { x: 76.2, y: 6.9, in: true }, cozyCounter: { x: 102.2, y: 6.9, in: 'cozy' }, boutiqueCounter: { x: 128.2, y: 36.9, in: 'boutique' }, boutiqueShop: { x: 122, y: 34.4, in: 'boutique' }, martShop: { x: 71.2, y: 4.6, in: true }, martShop2: { x: 68.2, y: 7.2, in: true }
  };
  const homeOf = n => (n.home && BY[n.home] ? doorSpot(BY[n.home]) : PLACES[n.from || 'edgeN']);
  const slotNow = () => { const h = new Date().getHours(); return h >= 21 || h < 7 ? 'night' : h < 11 ? 'morning' : h < 17 ? 'midday' : 'evening'; };

  // ---------- map ----------
  const PLACES_MAP = [
    { id: 'home', name: 'Our home', open: true, at: { x: 20.3, y: 3.9 }, icon: 'home', note: 'Where Lucky and Kotchie are waiting.' },
    { id: 'garden', name: 'Buttercup Park', open: true, at: { x: 6.5, y: 42.0 }, icon: 'flower', note: 'Swings, picnics, the duck pond, wildflowers and a photo arch. Bring the pups!' },
    { id: 'florist', name: "Hana's Blooms", open: true, at: doorSpot(BY.florist), icon: 'flower', note: 'Flower shop: bouquets to send, seeds, rare varieties and garden supplies.' },
    { id: 'petshop', name: 'Pawprint Pets', open: true, at: doorSpot(BY.petshop), icon: 'paw', note: 'Pet shop: food, toys, outfits, accessories, pet furniture and grooming.' },
    { id: 'mart', name: 'Bloom Mart', open: true, at: doorSpot(BY.mart), icon: 'cart', note: 'Grocery store on Blossom Avenue. Weekly deals inside.' },
    { id: 'cozy', name: 'Cozy Corner', open: true, at: doorSpot(BY.cozy), icon: 'home', note: 'Furniture showroom. Deliveries go to your Build Mode storage.' },
    { id: 'boutique', name: 'Bloom Boutique', open: true, at: doorSpot(BY.boutique), icon: 'shirt', note: 'Clothes, accessories, a fitting room and couple outfits.' },
    { id: 'station', name: 'Petal Train Station', open: true, at: { x: 24.0, y: 87.6 }, icon: 'map', note: 'Trains to Peach Beach, Whispering Lake, Strawberry Farm and Starlight Carnival.' },
    { id: 'square', name: 'Bloom Valley Square', open: true, at: { x: 7.3, y: 69.4 }, icon: 'coin', note: 'A fountain for wishes, benches and flower beds.' },
    { id: 'bakery', name: 'Honeybun Bakery', open: true, at: doorSpot(BY.bakery), icon: 'cookie', note: 'Treats to take home, or something sweet for two.' },
    { id: 'cafe', name: 'Bloom and Brew Café', open: true, at: doorSpot(BY.cafe), icon: 'cookie', note: 'Drinks to go and coffee dates.' },
    { id: 'cinema', name: 'Moonlight Cinema', open: true, at: doorSpot(BY.cinema), icon: 'film', note: 'Tickets, popcorn and a film together.' },
    { id: 'trattoria', name: 'Luna Trattoria', open: true, at: doorSpot(BY.trattoria), icon: 'plate', note: 'Candlelit Italian dinners for two.' },
    { id: 'noodles', name: 'Sakura Noodle Bar', open: true, at: doorSpot(BY.noodles), icon: 'plate', note: 'Ramen, udon and mochi.' },
    { id: 'bank', name: 'Bloom Valley Bank', open: true, at: doorSpot(BY.bank), icon: 'coin', note: 'Savings, weekly interest and goals.' },
    { id: 'realty', name: 'Bloom Realty', open: true, at: doorSpot(BY.realty), icon: 'home', note: 'Homes for sale. Pick a dream home and save for it.' },
    { id: 'delicakes', name: 'Special Delicakes', open: true, at: doorSpot(BY.delicakes), icon: 'cookie', note: 'Your future bakery. Pin ideas on the dream board inside (owning it comes later).' },
    { id: 'hana', name: "Hana's cottage", open: true, at: doorSpot(BY.hana), icon: 'flower', note: 'Hana the florist lives here.' },
    { id: 'bramble', name: "Mr. Bramble's house", open: true, at: doorSpot(BY.bramble), icon: 'home', note: 'Mr. Bramble and his corgi, Biscuit.' }
  ];
  const LATER = [];

  const mapPos = p => { if (!p || p.x <= 60) return p; if (UWB.trips && UWB.trips.destAt(p)) return null; const id = (UWB.shops && UWB.shops.insideId(p)) || 'mart'; const sh = UWB.shops && UWB.shops.SHOPS[id]; return sh && sh.DOOR_OUT ? sh.DOOR_OUT : doorSpot(BY[id] || BY.mart); };
  function mapSVG(me, partner, npcs, target) {
    me = mapPos(me); partner = mapPos(partner); npcs = (npcs || []).map(mapPos);
    const S = 9, W = 44 * S, H = 92 * S;
    const r = (x0, y0, x1, y1, c, extra = '') => `<rect x="${x0 * S}" y="${y0 * S}" width="${(x1 - x0) * S}" height="${(y1 - y0) * S}" fill="${c}" ${extra}/>`;
    let s = `<svg viewBox="-6 -6 ${W + 12} ${H + 12}" class="wmap" aria-label="Map of Bloom Valley">`;
    s += r(0, 0, 44, 92, '#dff1d6', 'rx="10"');
    s += r(0.4, 27.8, 14.6, 51.4, '#cde9c2', 'rx="6"') + r(6.0, 35.6, 7.0, 50.8, '#f6eee8') + r(7.0, 39.7, 21.2, 40.7, '#f6eee8');
    ROADS.forEach(q => { s += r(...q, '#d9d0df'); });
    WALKS.forEach(q => { s += r(...q, '#f6eee8'); });
    s += r(0, 0, 18, 11, '#ffe1ea', 'rx="4"') + r(0, 11, 18, 20, '#cfe9c5', 'rx="4"') + r(18, 0, 21.2, 21, '#d8eecf') + r(18, 2, 20.6, 5.6, '#f0dcc4');
    STREAM.forEach(w => { s += r(w.x0, w.y0, w.x1, w.y1, '#b9e0f2'); });
    s += r(...SQUARE, '#f3e9e2', 'rx="6"') + `<circle cx="${FOUNTAIN.x * S}" cy="${FOUNTAIN.y * S}" r="${FOUNTAIN.r * S}" fill="#b9e0f2"/>` + `<text x="${7.3 * S}" y="${61 * S}" text-anchor="middle" font-size="11" fill="#6b5878" font-weight="700">Bloom Valley Square</text>`;
    SQ_PATHS.forEach(q => { s += r(...q, '#f6eee8'); });
    s += r(12.6, 84, 44, 88.4, '#f3e9e2') + r(6, 88.4, 40, 89.8, '#e9e2ef') + r(0, 89.8, 44, 92, '#cdbfb2') + `<text x="${24 * S}" y="${91.4 * S}" text-anchor="middle" font-size="10" fill="#6b5878" font-weight="700">Petal Train Station</text>`;
    s += `<ellipse cx="${POND.cx * S}" cy="${POND.cy * S}" rx="${POND.rx * S}" ry="${POND.ry * S}" fill="#b9e0f2"/>` + r(BRIDGE.x0, BRIDGE.y0, BRIDGE.x1, BRIDGE.y1, '#e9c39b');
    BUILDINGS.forEach(b => { s += r(b.x0, b.y0, b.x1, b.y1, b.wall, `stroke="${b.roof}" stroke-width="3" rx="3"`); s += `<text x="${(b.x0 + b.x1) / 2 * S}" y="${((b.y0 + b.y1) / 2) * S + 4}" text-anchor="middle" font-size="${b.short.length > 10 ? 8.5 : 10}" fill="${b.id === 'cinema' ? '#fff' : '#6b5878'}" font-weight="700">${b.short}</text>`; });
    s += `<text x="${9 * S}" y="${6 * S}" text-anchor="middle" font-size="13" fill="#6b5878" font-weight="700">Our home</text><text x="${7.5 * S}" y="${44 * S}" text-anchor="middle" font-size="11" fill="#6b5878" font-weight="700">Buttercup Park</text>`;
    s += `<text x="${24 * S}" y="${12 * S}" font-size="9" fill="#8a7a9c" transform="rotate(90 ${24 * S} ${12 * S})">Main Street</text><text x="${4 * S}" y="${24.3 * S}" font-size="9" fill="#8a7a9c">Maple Road</text><text x="${38.8 * S}" y="${30 * S}" font-size="9" fill="#8a7a9c" transform="rotate(90 ${38.8 * S} ${30 * S})">Blossom Avenue</text>`;
    (npcs || []).forEach(n => { if (n.x != null) s += `<circle cx="${n.x * S}" cy="${n.y * S}" r="3.5" fill="#c9bdd8"/>`; });
    if (target) s += `<g transform="translate(${target.x * S},${target.y * S})"><path d="M0,0 l-7,-14 a7.5,7.5 0 1 1 14,0z" fill="#ffd27f" stroke="#6b5878" stroke-width="1.5"/></g>`;
    if (partner) s += `<circle cx="${partner.x * S}" cy="${partner.y * S}" r="7" fill="#f7a8c4" stroke="#fff" stroke-width="2.5"/>`;
    if (me) s += `<circle class="youdot" cx="${me.x * S}" cy="${me.y * S}" r="7" fill="#9fc8f0" stroke="#fff" stroke-width="2.5"/>`;
    return s + '</svg>';
  }

  return { L, POND, FOUNTAIN, SQUARE, pieces, groundSVG, BUILDINGS, BY, doorSpot, GATE, INSIDE_GATE, OUTSIDE_GATE, inProperty, NPCS, PLACES, homeOf, slotNow, BENCHES, PLACES_MAP, LATER, mapSVG, LAMPS, ROADS, WALKS };
})();
