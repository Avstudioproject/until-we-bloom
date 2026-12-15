// Bloom Mart in first person. Loaded only when you walk in (see iso.js enterStore).
// You don't walk around in here: you look at the store. Swipe or tap the hanging signs to move between
// aisles, reach for products, open fridge doors, weigh produce, pick pastries with tongs, and pay at a
// real conveyor-belt checkout. Everything goes through the same shared cart and checkout as before
// (UWB.mart.setQty / UWB.mart.pay), so prices, deals, the pantry and the money rules are unchanged.
window.UWB = window.UWB || {};

UWB.martfp = (() => {
  const M = UWB.mart, E = UWB.econ;
  const OUT = '#6b5878';
  const W = 800, H = 450;
  const NS = 'http://www.w3.org/2000/svg';
  const reduced = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const dur = ms => (reduced() ? Math.min(120, ms) : ms);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const f1 = n => (Math.round(n * 10) / 10).toString();
  const name = id => (E.ITEMS[id] ? E.ITEMS[id].name : id);

  // ---------------------------------------------------------------------
  // The store's sections, left to right. Every Bloom Mart product appears in exactly one.
  // ---------------------------------------------------------------------
  const SECTIONS = [
    { id: 'entrance', name: 'Entrance', station: null },
    { id: 'fruits', name: 'Fresh fruits', kind: 'produce', items: ['apple', 'strawberries'], station: 'produce', wall: '#e3f3dc', sign: '#a8d5a2' },
    { id: 'veg', name: 'Fresh vegetables', kind: 'produce', items: ['tomato', 'carrot', 'lettuce'], station: 'produce', wall: '#e6f4e1', sign: '#b9e0a8' },
    { id: 'meat', name: 'Meat & seafood', kind: 'fridge', items: ['chicken', 'salmon'], station: 'meat', wall: '#fbe9e4', sign: '#f6b8a8' },
    { id: 'dairy', name: 'Dairy & eggs', kind: 'fridge', items: ['eggs', 'milk', 'butter', 'cheese', 'cream'], station: 'dairy', wall: '#fff7df', sign: '#fff0b0' },
    { id: 'frozen', name: 'Frozen & ice cream', kind: 'freezer', items: ['icecream'], station: 'frozen', wall: '#e4f0fb', sign: '#cfe4fb' },
    { id: 'bakery', name: 'Bread & pastries', kind: 'bakery', items: ['bread', 'croissant'], station: 'bakery', wall: '#fbeedc', sign: '#f3cf9e' },
    { id: 'grains', name: 'Rice & pasta', kind: 'shelf', items: ['rice', 'pasta'], station: 'grains', wall: '#fff4dc', sign: '#ffe5a8' },
    { id: 'baking', name: 'Baking', kind: 'shelf', items: ['flour', 'sugar', 'chocolate', 'vanilla'], station: 'baking', wall: '#fdeef3', sign: '#fbd0de' },
    { id: 'drinks', name: 'Coffee & drinks', kind: 'shelf', items: ['coffee', 'tea', 'cocoa', 'soda'], station: 'drinks', wall: '#f4ebe2', sign: '#dcc3a8' },
    { id: 'snacks', name: 'Snacks & sweets', kind: 'shelf', items: ['popcorn', 'chips', 'candy'], station: 'snacks', wall: '#fff3dc', sign: '#ffd27f' },
    { id: 'pets', name: 'Pet supplies', kind: 'shelf', items: ['kibble', 'treats'], station: 'pets', wall: '#e5f4ec', sign: '#bfe3cf' },
    { id: 'home', name: 'Household', kind: 'shelf', items: ['soap'], station: 'home', wall: '#efe9fb', sign: '#d8cbf5' },
    { id: 'checkout', name: 'Checkout', station: 'checkout' }
  ];
  const IDX = Object.fromEntries(SECTIONS.map((s, i) => [s.id, i]));
  const SECTION_OF = {};
  SECTIONS.forEach(s => (s.items || []).forEach(id => { SECTION_OF[id] = s.id; }));

  // ---------------------------------------------------------------------
  // Product art. Every product has its own little package, drawn standing on y = 0, centred on x = 0.
  // ---------------------------------------------------------------------
  const T = (x, y, t, size, col, w = 800) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="${w}" fill="${col}" font-family="Fredoka,Nunito,sans-serif">${t}</text>`;
  const bagPk = (w, h, col, top, label, sub, extra = '') => `<path d="M${-w / 2},0 L${-w / 2 + 2},${-h + 6} L${-w / 2 + 4},${-h} H${w / 2 - 4} L${w / 2 - 2},${-h + 6} L${w / 2},0Z" fill="${col}" stroke="${OUT}" stroke-width="1.6"/><path d="M${-w / 2 + 3},${-h + 7} H${w / 2 - 3}" stroke="${top}" stroke-width="3"/>${extra}${label ? T(0, -h * 0.45, label, Math.min(9, w / 4.2), '#5c4d6e') : ''}${sub ? T(0, -h * 0.25, sub, 5.5, '#7c6b8e', 700) : ''}`;
  const boxPk = (w, h, col, band, label, sub, extra = '') => `<rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" rx="2.5" fill="${col}" stroke="${OUT}" stroke-width="1.6"/><rect x="${-w / 2}" y="${-h * 0.62}" width="${w}" height="${h * 0.3}" fill="${band}"/>${extra}${label ? T(0, -h * 0.42, label, Math.min(8.5, w / 4), '#5c4d6e') : ''}${sub ? T(0, -h * 0.18, sub, 5.2, '#7c6b8e', 700) : ''}`;
  const PK = {
    apple: { w: 22, art: () => `<path d="M0,-17 C-10,-22 -13,-8 -10,-3 C-7,2 -2,1 0,-1 C2,1 7,2 10,-3 C13,-8 10,-22 0,-17Z" fill="#ff8f8f" stroke="${OUT}" stroke-width="1.5"/><path d="M0,-17 Q1,-22 3,-24" stroke="${OUT}" stroke-width="1.5" fill="none"/><path d="M2,-21 q5,-4 8,-1 q-4,3 -8,1z" fill="#8fcf8a" stroke="${OUT}" stroke-width="1"/><ellipse cx="-5" cy="-13" rx="2" ry="3" fill="#fff" opacity=".6"/>` },
    strawberries: { w: 30, art: () => `<path d="M-14,0 H14 L12,-12 H-12Z" fill="#fff8f2" stroke="${OUT}" stroke-width="1.5"/>${[-7, 0, 7].map((x, i) => `<path d="M${x},${-9 - (i % 2) * 3} c-5,0 -6,-7 -3,-10 h6 c3,3 2,10 -3,10z" fill="#ff6f8f" stroke="${OUT}" stroke-width="1"/><path d="M${x - 3},${-19 - (i % 2) * 3} l3,-2 l3,2" stroke="#6cbf6a" stroke-width="1.6" fill="none"/>`).join('')}<path d="M-14,-5 H14" stroke="#b6e3f0" stroke-width="2"/>` },
    tomato: { w: 22, art: () => `<ellipse cx="0" cy="-9" rx="11" ry="9" fill="#ff7f7f" stroke="${OUT}" stroke-width="1.5"/><path d="M-5,-17 l5,2 l5,-2 l-2,3 h-6z" fill="#7cc47a" stroke="${OUT}" stroke-width="1"/><ellipse cx="-4" cy="-12" rx="2" ry="3" fill="#fff" opacity=".55"/>` },
    carrot: { w: 18, art: () => `<path d="M-5,-26 Q0,-29 5,-26 L1,0 h-2z" fill="#ffad5c" stroke="${OUT}" stroke-width="1.5"/><path d="M-3,-18 h3 M0,-12 h3 M-2,-7 h2" stroke="#e08a3c" stroke-width="1"/><path d="M0,-27 q-6,-8 -3,-11 M0,-27 q1,-9 4,-11 M0,-27 q5,-6 8,-6" stroke="#7cc47a" stroke-width="2" fill="none"/>` },
    lettuce: { w: 26, art: () => `<ellipse cx="0" cy="-10" rx="13" ry="10" fill="#b9e3a0" stroke="${OUT}" stroke-width="1.5"/><path d="M-9,-6 q9,-14 18,0 M-6,-2 q6,-10 12,0 M0,-19 v17" stroke="#7fbf6a" stroke-width="1.2" fill="none"/>` },
    chicken: { w: 40, art: () => `<path d="M-19,0 H19 L17,-12 H-17Z" fill="#fff8f2" stroke="${OUT}" stroke-width="1.5"/><path d="M-12,-11 q12,-9 24,0 q-12,5 -24,0z" fill="#f6c9b0" stroke="${OUT}" stroke-width="1"/><rect x="-17" y="-15" width="34" height="5" rx="2" fill="#cfe8f7" opacity=".7"/><rect x="5" y="-9" width="11" height="7" rx="1.5" fill="#fff" stroke="${OUT}" stroke-width=".8"/>${T(10.5, -4, 'FARM', 3.4, '#7c6b8e')}` },
    salmon: { w: 40, art: () => `<path d="M-19,0 H19 L17,-12 H-17Z" fill="#fff8f2" stroke="${OUT}" stroke-width="1.5"/><path d="M-13,-10 q13,-8 26,0 q-13,5 -26,0z" fill="#ff9e7d" stroke="${OUT}" stroke-width="1"/><path d="M-7,-13 l2,4 M-1,-14 l2,4 M5,-13 l2,4" stroke="#fff1e8" stroke-width="1.4"/><rect x="-17" y="-15" width="34" height="5" rx="2" fill="#cfe8f7" opacity=".7"/>` },
    eggs: { w: 40, art: () => `<path d="M-19,0 H19 V-9 H-19Z" fill="#e9dcc8" stroke="${OUT}" stroke-width="1.5"/>${[-13, -4.5, 4.5, 13].map(x => `<ellipse cx="${x}" cy="-11" rx="4" ry="5" fill="#fff6e0" stroke="${OUT}" stroke-width="1"/>`).join('')}${T(0, -2.5, 'Sunny Hen', 5, '#7c6b8e')}` },
    milk: { w: 20, art: () => `<path d="M-8,0 V-26 L-4,-32 V-36 H4 V-32 L8,-26 V0Z" fill="#fff" stroke="${OUT}" stroke-width="1.5"/><rect x="-4.5" y="-39" width="9" height="4" rx="1.5" fill="#9fc8f0" stroke="${OUT}" stroke-width="1"/><rect x="-8" y="-20" width="16" height="10" fill="#cfe4fb"/>${T(0, -12.5, 'MILK', 5.5, '#4b6a92')}` },
    butter: { w: 28, art: () => boxPk(26, 12, '#fff1a8', '#ffe27a', 'Butter', '') },
    cheese: { w: 28, art: () => `<path d="M-13,0 H13 V-12 L-13,-4Z" fill="#ffd27f" stroke="${OUT}" stroke-width="1.5"/><path d="M-13,-4 L13,-12 L10,-15 Z" fill="#ffe3a3" stroke="${OUT}" stroke-width="1.2"/><circle cx="-3" cy="-4" r="2" fill="#f0b95a"/><circle cx="6" cy="-7" r="1.6" fill="#f0b95a"/>` },
    cream: { w: 18, art: () => `<path d="M-7,0 V-18 L0,-24 L7,-18 V0Z" fill="#fff8fb" stroke="${OUT}" stroke-width="1.5"/><path d="M-7,-18 L0,-24 L7,-18" fill="#ffd1dc" stroke="${OUT}" stroke-width="1.2"/><rect x="-7" y="-13" width="14" height="6" fill="#ffd1dc"/>${T(0, -8.8, 'cream', 4.2, '#a55d78')}` },
    bread: { w: 34, art: () => `<path d="M-16,0 V-10 C-16,-20 16,-20 16,-10 V0Z" fill="#e9b27a" stroke="${OUT}" stroke-width="1.5"/><path d="M-8,-15 l3,5 M0,-17 l3,5 M8,-15 l3,5" stroke="#c98a52" stroke-width="1.4"/><path d="M-17,0 V-8 H17 V0" fill="#dff1e6" opacity=".55" stroke="${OUT}" stroke-width="1"/>` },
    croissant: { w: 30, art: () => `<path d="M-14,-3 Q-8,-16 0,-15 Q8,-16 14,-3 Q8,-7 0,-6 Q-8,-7 -14,-3Z" fill="#f3c27a" stroke="${OUT}" stroke-width="1.5"/><path d="M-6,-13 l2,6 M0,-15 v8 M6,-13 l-2,6" stroke="#d99a4f" stroke-width="1.3"/>` },
    rice: { w: 30, art: () => bagPk(28, 38, '#fffaf0', '#a8d5a2', 'Rice', 'jasmine', `<path d="M-6,-10 q6,-6 12,0" stroke="#a8d5a2" stroke-width="1.6" fill="none"/>`) },
    pasta: { w: 30, art: () => boxPk(28, 34, '#ffe08a', '#fff', 'Pasta', 'spaghetti', `<rect x="-8" y="-28" width="16" height="7" rx="2" fill="#fff8e0" stroke="${OUT}" stroke-width=".8"/><path d="M-6,-25 h12 M-6,-23 h12" stroke="#f0c25a" stroke-width=".8"/>`) },
    flour: { w: 32, art: () => bagPk(30, 40, '#fff8ee', '#c7b3f0', 'Flour', 'all purpose', `<path d="M-5,-12 q5,-7 10,0 q-5,4 -10,0z" fill="#f3e3c8" stroke="${OUT}" stroke-width=".8"/>`) },
    sugar: { w: 26, art: () => bagPk(24, 32, '#ffffff', '#ff8fa3', 'Sugar', 'cane'), },
    chocolate: { w: 26, art: () => bagPk(24, 30, '#9a6b52', '#ffd1dc', '', '', `<rect x="-9" y="-22" width="18" height="10" rx="3" fill="#fff8f2"/>${T(0, -14.5, 'choc chips', 4.4, '#7a4a35')}${[-6, -1, 4, -3, 2].map((x, i) => `<path d="M${x},${-6 - (i % 2) * 3} l2,-3 l2,3z" fill="#5a3a2a"/>`).join('')}`) },
    vanilla: { w: 14, art: () => `<rect x="-5" y="-20" width="10" height="20" rx="2" fill="#a8753f" stroke="${OUT}" stroke-width="1.4"/><rect x="-3" y="-25" width="6" height="5" rx="1" fill="#fff" stroke="${OUT}" stroke-width="1"/><rect x="-5" y="-14" width="10" height="7" fill="#f6e6c4"/>${T(0, -9.3, 'vanilla', 3.2, '#7a4a35')}` },
    coffee: { w: 26, art: () => bagPk(24, 36, '#8a5a44', '#ffd27f', '', '', `<ellipse cx="0" cy="-18" rx="5" ry="7" fill="#5a3a2a" stroke="#fff3c4" stroke-width="1"/><path d="M0,-25 q-2,7 0,14" stroke="#fff3c4" stroke-width="1" fill="none"/>${T(0, -6, 'BLOOM roast', 4.2, '#fff3c4')}`) },
    tea: { w: 28, art: () => boxPk(26, 22, '#bfe3a8', '#fff8f2', 'Tea', 'green', `<path d="M8,-19 q4,-4 6,0 q-4,3 -6,0z" fill="#7cc47a"/>`) },
    cocoa: { w: 22, art: () => `<rect x="-10" y="-26" width="20" height="26" rx="3" fill="#b98a6a" stroke="${OUT}" stroke-width="1.5"/><rect x="-11" y="-28" width="22" height="5" rx="2" fill="#ffd1dc" stroke="${OUT}" stroke-width="1.2"/><rect x="-10" y="-17" width="20" height="9" fill="#fff8f2"/>${T(0, -11, 'cocoa', 5.5, '#7a4a35')}` },
    soda: { w: 16, art: () => `<rect x="-6.5" y="-24" width="13" height="24" rx="3" fill="#ffc6a8" stroke="${OUT}" stroke-width="1.5"/><rect x="-5" y="-26" width="10" height="3" rx="1" fill="#dcdcdc" stroke="${OUT}" stroke-width="1"/><circle cx="0" cy="-12" r="4.2" fill="#ffad8a" stroke="#fff" stroke-width="1"/><path d="M-1,-15 q2,-2 3,0" stroke="#7cc47a" stroke-width="1" fill="none"/>` },
    icecream: { w: 28, art: () => `<path d="M-13,-20 H13 L11,0 H-11Z" fill="#ffd1dc" stroke="${OUT}" stroke-width="1.5"/><rect x="-14" y="-24" width="28" height="5" rx="2" fill="#fff8f2" stroke="${OUT}" stroke-width="1.2"/><circle cx="-4" cy="-11" r="5" fill="#fff8f2" stroke="${OUT}" stroke-width="1"/><circle cx="4" cy="-12" r="4.4" fill="#c7a08a" stroke="${OUT}" stroke-width="1"/>${T(0, -2.6, 'Sweet cream', 4, '#a55d78')}` },
    popcorn: { w: 26, art: () => `<path d="M-11,0 L-13,-24 H13 L11,0Z" fill="#fff" stroke="${OUT}" stroke-width="1.5"/>${[-9, -3, 3, 9].map(x => `<path d="M${x - 1.5},-24 L${x - 1},0" stroke="#ff8fa3" stroke-width="2.4"/>`).join('')}${[-8, -2, 4, 9, -5, 1, 7].map((x, i) => `<circle cx="${x}" cy="${-26 - (i > 3 ? 4 : 0)}" r="3.4" fill="#fff8de" stroke="${OUT}" stroke-width=".9"/>`).join('')}` },
    chips: { w: 26, art: () => bagPk(24, 32, '#ffd27f', '#ff8fa3', 'Chips', 'sea salt', `<ellipse cx="0" cy="-8" rx="5" ry="3" fill="#ffe9a8" stroke="${OUT}" stroke-width=".8"/>`) },
    candy: { w: 24, art: () => `<rect x="-10" y="-24" width="20" height="24" rx="5" fill="#fff" fill-opacity=".75" stroke="${OUT}" stroke-width="1.5"/><rect x="-8" y="-28" width="16" height="5" rx="2" fill="#f7a8c4" stroke="${OUT}" stroke-width="1.2"/>${['#f7a8c4', '#c7b3f0', '#ffd27f', '#a8d5a2', '#9fc8f0', '#ff8f8f'].map((c, i) => `<circle cx="${-5 + (i % 3) * 5}" cy="${-5 - Math.floor(i / 3) * 6}" r="2.6" fill="${c}"/>`).join('')}` },
    kibble: { w: 34, art: () => bagPk(32, 42, '#c9e7d6', '#ffb36b', 'Pup kibble', 'Lucky & Kotchie approved', `<g transform="translate(0,-28)"><circle r="3" fill="#8b6b50"/><circle cx="-4" cy="-4" r="1.6" fill="#8b6b50"/><circle cx="0" cy="-5.5" r="1.6" fill="#8b6b50"/><circle cx="4" cy="-4" r="1.6" fill="#8b6b50"/></g>`) },
    treats: { w: 26, art: () => bagPk(24, 28, '#e9c39b', '#c9e7d6', 'Treats', '', `<path d="M-6,-8 h12 M-8,-10 a2,2 0 1 1 2,2 M-8,-6 a2,2 0 1 0 2,-2 M8,-10 a2,2 0 1 0 -2,2 M8,-6 a2,2 0 1 1 -2,-2" stroke="#fff" stroke-width="1.6" fill="none"/>`) },
    soap: { w: 18, art: () => `<path d="M-7,0 V-20 Q-7,-24 -3,-24 H3 Q7,-24 7,-20 V0Z" fill="#c7b3f0" stroke="${OUT}" stroke-width="1.5"/><path d="M-1.5,-24 V-30 H5 V-28" stroke="${OUT}" stroke-width="1.5" fill="none"/><circle cx="-2" cy="-12" r="2.4" fill="#fff" opacity=".8"/><circle cx="2.5" cy="-8" r="1.6" fill="#fff" opacity=".8"/>` }
  };
  const art = id => (PK[id] ? PK[id].art() : `<rect x="-10" y="-20" width="20" height="20" rx="3" fill="#fff" stroke="${OUT}"/>`);
  const wOf = id => (PK[id] ? PK[id].w : 22);
  // the back of a package, shown when you turn it around
  const backArt = id => {
    const w = Math.max(22, wOf(id)), h = 34;
    return `<rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" rx="3" fill="#fff8f2" stroke="${OUT}" stroke-width="1.5"/>${T(0, -h + 7, 'Bloom Mart', 4.6, '#5f9f72')}${[0, 1, 2, 3].map(i => `<rect x="${-w / 2 + 3}" y="${-h + 11 + i * 4}" width="${w - 6 - (i % 2) * 6}" height="1.6" fill="#dccfe0"/>`).join('')}<g transform="translate(${-w / 2 + 3},${-8})">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `<rect x="${i * 1.6}" y="0" width="${i % 3 ? 0.8 : 1.2}" height="5" fill="${OUT}"/>`).join('')}</g>`;
  };

  // ---------------------------------------------------------------------
  // Helpers: little sounds, svg nodes, animation
  // ---------------------------------------------------------------------
  let actx = null;
  function tone(freqs, len = 0.12, type = 'sine', vol = 0.05) {
    try {
      if (UWB.music && UWB.music.enabled && !UWB.music.enabled()) return;
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      let t = actx.currentTime;
      freqs.forEach(f => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = type; o.frequency.value = f;
        g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
        o.connect(g).connect(actx.destination); o.start(t); o.stop(t + len + 0.02); t += len * 0.8;
      });
    } catch (e) { /* no audio here */ }
  }
  const chime = () => tone([880, 1175, 1568], 0.18);
  const beep = () => tone([1760], 0.07, 'square', 0.025);
  const pop = () => tone([520, 780], 0.06, 'triangle', 0.04);
  const printer = () => tone([300, 320, 300, 320], 0.05, 'sawtooth', 0.012);
  function svgEl(tag, attrs, html) { const e = document.createElementNS(NS, tag); Object.entries(attrs || {}).forEach(([k, v]) => e.setAttribute(k, v)); if (html) e.innerHTML = html; return e; }
  function anim(el, frames, ms, easing = 'ease-in-out') {
    if (!el || !el.animate) return Promise.resolve();
    const a = el.animate(frames, { duration: dur(ms), easing, fill: 'forwards' });
    return a.finished.catch(() => {}).then(() => a);
  }
  const wait = ms => new Promise(r => setTimeout(r, dur(ms)));

  // ---------------------------------------------------------------------
  // State for one visit
  // ---------------------------------------------------------------------
  let V = null;   // the current visit, or null

  function open(opts) {
    if (V) return;
    const root = document.createElement('div');
    root.id = 'fpMart'; root.className = 'fp';
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Bloom Mart');
    root.innerHTML = `
      <svg class="fp-view" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" aria-hidden="false">
        <defs>
          <linearGradient id="fpGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset=".45" stop-color="#dff1fb" stop-opacity=".25"/><stop offset=".5" stop-color="#ffffff" stop-opacity=".6"/><stop offset=".56" stop-color="#dff1fb" stop-opacity=".22"/><stop offset="1" stop-color="#cfe8f7" stop-opacity=".35"/></linearGradient>
          <linearGradient id="fpFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6f9f4"/><stop offset="1" stop-color="#e2efe4"/></linearGradient>
          <linearGradient id="fpLight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf4" stop-opacity=".9"/><stop offset="1" stop-color="#fffdf4" stop-opacity="0"/></linearGradient>
          <filter id="fpSoft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.4"/></filter>
        </defs>
        <g class="fp-back"></g>
        <g class="fp-world"></g>
        <g class="fp-fx"></g>
        <g class="fp-hand" opacity="0"></g>
      </svg>
      <div class="fp-top">
        <button type="button" class="fp-leave" aria-label="Leave Bloom Mart">‹ Leave</button>
        <nav class="fp-signs" aria-label="Aisles"></nav>
      </div>
      <button type="button" class="fp-arrow fp-prev" aria-label="Previous aisle">‹</button>
      <button type="button" class="fp-arrow fp-next" aria-label="Next aisle">›</button>
      <button type="button" class="fp-cart" aria-label="Our shared cart"></button>
      <div class="fp-toast" role="status" aria-live="polite"></div>
      <div class="fp-curtain"></div>`;
    opts.stage.append(root);
    const svg = root.querySelector('svg');
    V = {
      opts, root, svg, world: svg.querySelector('.fp-world'), back: svg.querySelector('.fp-back'), fx: svg.querySelector('.fp-fx'), hand: svg.querySelector('.fp-hand'),
      i: 0, carrier: opts.carrier || null, doors: {}, lid: false, caseOpen: false,
      produceBag: {}, pastryBag: {}, timers: [], unsubs: [], busy: false, lastCart: JSON.stringify(M.cart().items), scanned: null
    };
    drawHand();
    buildWorld();
    buildSigns();
    wire();
    renderCart();
    V.unsubs.push(M.onCart(onCartChange));
    document.body.classList.add('fp-open');
    // the doors slide open as you walk in
    requestAnimationFrame(() => root.classList.add('in'));
    setTimeout(() => { if (!V) return; V.world.querySelector('.fp-doors') && V.world.querySelector('.fp-doors').classList.add('open'); chime(); }, dur(350));
    go(0, true);
    if (opts.staffed) later(1400, () => toast(`Mina waves from the checkout: "Welcome to Bloom Mart!"`));
    return api;
  }

  function close(reason) {
    if (!V) return;
    const v = V;
    // anything still in a produce or pastry bag goes into the cart, so nothing is lost
    flushBags(true);
    v.timers.forEach(clearTimeout);
    v.unsubs.forEach(u => u());
    v.root.classList.add('out');
    document.body.classList.remove('fp-open');
    setTimeout(() => v.root.remove(), dur(380));
    V = null;
    if (v.opts.onExit) v.opts.onExit(reason || 'leave');
  }
  function later(ms, f) { if (!V) return; const v = V; v.timers.push(setTimeout(() => { if (V === v) f(); }, dur(ms))); }
  function toast(t) {
    if (!V) return;
    const el = V.root.querySelector('.fp-toast');
    el.textContent = t; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(V.toastT); V.toastT = setTimeout(() => el.classList.remove('show'), 3200);
  }

  // ---------------------------------------------------------------------
  // Drawing the store
  // ---------------------------------------------------------------------
  function buildWorld() {
    // far background: a long back wall with windows and hanging lights, moving slower (parallax)
    let bg = `<rect x="-200" y="0" width="${W * SECTIONS.length / 2 + 800}" height="${H}" fill="#eef6ef"/>`;
    for (let x = -200; x < W * SECTIONS.length / 2 + 600; x += 160) bg += `<path d="M${x + 80},0 V26" stroke="#cbbcd8" stroke-width="1.4"/><path d="M${x + 64},26 h32 l-6,10 h-20z" fill="#fff3c4" stroke="${OUT}" stroke-width="1.2"/><ellipse cx="${x + 80}" cy="44" rx="40" ry="12" fill="url(#fpLight)"/>`;
    V.back.innerHTML = bg;
    let s = '';
    SECTIONS.forEach((sec, i) => { s += `<g class="fp-sec" data-sec="${sec.id}" transform="translate(${i * W},0)">${sectionSVG(sec)}</g>`; });
    V.world.innerHTML = s;
    V.world.querySelectorAll('.fp-sec').forEach(g => { if (g.dataset.sec !== 'entrance' && g.dataset.sec !== 'checkout') g.style.visibility = 'hidden'; });
  }
  function room(wall, label, sign) {
    return `<rect width="${W}" height="${H}" fill="${wall}"/>` +
      `<rect y="${H - 92}" width="${W}" height="92" fill="url(#fpFloor)"/>` +
      Array.from({ length: 11 }, (_, k) => `<path d="M${k * 80},${H - 92} L${(k * 80 - 400) * 1.8 + 400},${H}" stroke="#d7e8da" stroke-width="1.2"/>`).join('') +
      `<path d="M0,${H - 60} H${W}" stroke="#d7e8da" stroke-width="1.2"/><path d="M0,${H - 92} H${W}" stroke="#c9dccd" stroke-width="2"/>` +
      `<rect y="0" width="${W}" height="6" fill="${sign || '#fff'}"/><title>${esc(label)}</title>`;
  }
  function priceTag(id, x, y) {
    const deal = M.deals().has(id);
    return `<g transform="translate(${f1(x)},${f1(y)})"><rect x="-17" y="0" width="34" height="13" rx="2" fill="#fff" stroke="${OUT}" stroke-width="1"/>${T(-3, 9.5, `${M.priceOf(id)}`, 8.5, deal ? '#e0557a' : '#3a2e4a')}<circle cx="10" cy="6" r="3.4" fill="#ffd27f" stroke="${OUT}" stroke-width=".8"/>${deal ? `<g transform="translate(14,-6) rotate(14)"><rect x="-12" y="-5" width="24" height="10" rx="5" fill="#ff8fa3" stroke="${OUT}" stroke-width=".9"/>${T(0, 3, '25% OFF', 5.4, '#fff')}</g>` : ''}</g>`;
  }
  // a product you can reach for
  const prod = (id, x, y, s = 1, extra = '') => `<g class="fp-prod" data-id="${id}" tabindex="0" role="button" aria-label="${esc(name(id))}, ${M.priceOf(id)} Bloom Coins" transform="translate(${f1(x)},${f1(y)}) scale(${s})"${extra}><ellipse cx="0" cy="1" rx="${wOf(id) / 2}" ry="2.2" fill="#000" opacity=".1"/>${art(id)}</g>`;

  function sectionSVG(sec) {
    switch (sec.id) {
      case 'entrance': return entranceSVG();
      case 'checkout': return checkoutSVG();
    }
    if (sec.kind === 'shelf') return shelfSVG(sec);
    if (sec.kind === 'produce') return produceSVG(sec);
    if (sec.kind === 'fridge') return fridgeSVG(sec);
    if (sec.kind === 'freezer') return freezerSVG(sec);
    if (sec.kind === 'bakery') return bakerySVG(sec);
    return '';
  }

  function entranceSVG() {
    let s = `<rect width="${W}" height="${H}" fill="#f4fbf5"/>`;
    // the store inside, seen through the doors: aisles in perspective
    s += `<rect x="150" y="70" width="500" height="290" fill="#eef7f0"/>`;
    for (let k = 0; k < 4; k++) { const x = 190 + k * 120; s += `<path d="M${x},330 L${x + 18},150 H${x + 62} L${x + 80},330Z" fill="#fffaf4" stroke="${OUT}" stroke-width="1.5"/>${[0, 1, 2].map(r => `<path d="M${x + 6 + r * 4},${300 - r * 50} H${x + 74 - r * 4}" stroke="#e3d6dc" stroke-width="2"/>${[0, 1, 2, 3].map(c => `<rect x="${x + 12 + r * 4 + c * (14 - r * 2)}" y="${288 - r * 50}" width="${10 - r * 2}" height="${12 - r * 2}" rx="1.5" fill="${['#ff8f8f', '#ffd27f', '#a8d5a2', '#9fc8f0', '#f7a8c4', '#c7b3f0'][(k + r + c) % 6]}" stroke="${OUT}" stroke-width=".6"/>`).join('')}`).join('')}`; }
    s += `<path d="M150,330 H650" stroke="#c9dccd" stroke-width="2"/>`;
    // customers browsing (real neighbours, drawn with the game's own character art)
    const look = id => { const n = UWB.town && UWB.town.NPCS ? UWB.town.NPCS.find(x => x.id === id) : null; return n ? n.look : null; };
    const shopper = (id, x, cls, v) => { const l = look(id); return l ? `<g class="fp-npc ${cls}" transform="translate(${x},338) scale(.62)">${UWB.iso.chibi(l, v)}</g>` : ''; };
    s += shopper('hana', 260, 'walkA', 'E') + shopper('bramble', 520, 'walkB', 'SE');
    // promotional banners
    s += `<g transform="translate(400,96)"><path d="M-150,-14 Q0,6 150,-14 V16 Q0,36 -150,16Z" fill="#ffd1dc" stroke="${OUT}" stroke-width="1.8"/>${T(0, 12, 'Fresh this week · 3 deals at 25% off', 12, '#5c4d6e')}</g>`;
    s += `<g class="fp-sway"><path d="M172,64 V100 l14,-8 l14,8 V64Z" fill="#a8d5a2" stroke="${OUT}" stroke-width="1.4"/>${T(186, 84, 'NEW', 7, '#fff')}</g><g class="fp-sway b"><path d="M600,64 V100 l14,-8 l14,8 V64Z" fill="#c7b3f0" stroke="${OUT}" stroke-width="1.4"/>${T(614, 84, 'SALE', 7, '#fff')}</g>`;
    // the shop front: frame, sign and sliding glass doors
    s += `<path d="M0,0 H${W} V${H} H0Z M150,58 V360 H650 V58Z" fill="#dff1e6" fill-rule="evenodd"/>`;
    s += `<rect x="140" y="50" width="520" height="12" rx="4" fill="#8fcfa5" stroke="${OUT}" stroke-width="1.6"/><g transform="translate(400,30)"><rect x="-84" y="-18" width="168" height="34" rx="14" fill="#fff8f2" stroke="${OUT}" stroke-width="2"/>${T(0, 7, 'Bloom Mart', 20, '#5f9f72')}</g>`;
    s += `<g class="fp-doors"><g class="fp-door l"><rect x="150" y="62" width="250" height="298" fill="url(#fpGlass)" stroke="${OUT}" stroke-width="2"/><rect x="380" y="190" width="6" height="40" rx="3" fill="#fff" stroke="${OUT}" stroke-width="1"/></g><g class="fp-door r"><rect x="400" y="62" width="250" height="298" fill="url(#fpGlass)" stroke="${OUT}" stroke-width="2"/><rect x="414" y="190" width="6" height="40" rx="3" fill="#fff" stroke="${OUT}" stroke-width="1"/></g></g>`;
    // floor in front and the mat
    s += `<rect y="360" width="${W}" height="90" fill="url(#fpFloor)"/><path d="M230,372 H570 L600,420 H200Z" fill="#ffd1dc" stroke="${OUT}" stroke-width="1.4"/>${T(400, 402, 'welcome ♡', 14, '#c76b8a')}`;
    // baskets and carts to choose from
    s += `<g class="fp-pick" data-carrier="basket" role="button" tabindex="0" aria-label="Take a basket" transform="translate(84,388)">${[0, 1, 2].map(k => `<g transform="translate(0,${-k * 9})">${basketSVG('#ff8fa3')}</g>`).join('')}<g transform="translate(0,22)"><rect x="-30" y="-6" width="60" height="16" rx="8" fill="#fff8f2" stroke="${OUT}" stroke-width="1.2"/>${T(0, 6, 'Basket', 9, '#5c4d6e')}</g></g>`;
    s += `<g class="fp-pick" data-carrier="cart" role="button" tabindex="0" aria-label="Take a shopping cart" transform="translate(712,400)">${[0, 1].map(k => `<g transform="translate(${-k * 14},${-k * 4})">${cartBigSVG()}</g>`).join('')}<g transform="translate(0,18)"><rect x="-30" y="-6" width="60" height="16" rx="8" fill="#fff8f2" stroke="${OUT}" stroke-width="1.2"/>${T(0, 6, 'Cart', 9, '#5c4d6e')}</g></g>`;
    return s;
  }
  function basketSVG(col) {
    return `<path d="M-28,-24 H28 L22,0 H-22Z" fill="${col}" stroke="${OUT}" stroke-width="1.8"/><path d="M-24,-16 H24 M-23,-8 H23" stroke="#fff" stroke-width="1.6" opacity=".7"/><path d="M-18,-24 Q-18,-44 0,-44 Q18,-44 18,-24" fill="none" stroke="${OUT}" stroke-width="2.4"/>`;
  }
  function cartBigSVG() {
    return `<path d="M-34,-44 H30 L24,-14 H-28Z" fill="#fff" fill-opacity=".85" stroke="#5fae7c" stroke-width="2.4"/><path d="M-30,-34 H28 M-29,-24 H26" stroke="#5fae7c" stroke-width="1.2"/><path d="M-34,-44 L-40,-56 H-50" fill="none" stroke="${OUT}" stroke-width="2.4"/><path d="M-28,-14 L-24,-6 H22" stroke="${OUT}" stroke-width="2" fill="none"/><circle cx="-20" cy="-2" r="5" fill="${OUT}"/><circle cx="18" cy="-2" r="5" fill="${OUT}"/>`;
  }

  // ---- regular shelves (rice, baking, drinks, snacks, pets, household) ----
  function shelfSVG(sec) {
    let s = room(sec.wall, sec.name, sec.sign);
    const x0 = 70, x1 = 730, rows = [170, 260, 350];
    s += `<rect x="${x0 - 14}" y="78" width="${x1 - x0 + 28}" height="${H - 78 - 80}" rx="6" fill="#fffaf4" stroke="${OUT}" stroke-width="2"/>`;
    s += `<rect x="${x0 - 14}" y="78" width="${x1 - x0 + 28}" height="14" rx="6" fill="${sec.sign}" stroke="${OUT}" stroke-width="1.6"/>`;
    const n = sec.items.length, colW = Math.min(240, (x1 - x0) / n), start = (x0 + x1) / 2 - colW * n / 2;
    rows.forEach((y, r) => {
      s += `<rect x="${x0 - 10}" y="${y}" width="${x1 - x0 + 20}" height="9" rx="2" fill="#f3ebe4" stroke="${OUT}" stroke-width="1.4"/><rect x="${x0 - 10}" y="${y + 9}" width="${x1 - x0 + 20}" height="3" fill="#000" opacity=".06"/>`;
      sec.items.forEach((id, c) => {
        const cx0 = start + c * colW + 10, cx1 = start + (c + 1) * colW - 10;
        const sc = r === 1 ? 1.35 : 1.2, step = wOf(id) * sc + 6;
        const nFace = Math.max(1, Math.floor((cx1 - cx0) / step));
        const pad = ((cx1 - cx0) - nFace * step) / 2;
        for (let k = 0; k < nFace; k++) s += prod(id, cx0 + pad + step * (k + 0.5), y, sc);
        s += priceTag(id, (cx0 + cx1) / 2, y + 11);
      });
    });
    // shelf dividers between brands
    for (let c = 1; c < n; c++) { const x = start + c * colW; s += `<path d="M${x},92 V${H - 80}" stroke="#eadfe6" stroke-width="2"/>`; }
    if (sec.id === 'snacks') s += `<g class="fp-sneak" role="button" tabindex="0" aria-label="Sneak a treat into the cart" transform="translate(744,118)"><circle r="16" fill="#fff8f2" stroke="${OUT}" stroke-width="1.6"/>${T(0, 4, 'shh', 9, '#c76b8a')}</g>`;
    return s;
  }

  // ---- produce: crates you pick from, bags and a weighing scale ----
  function produceSVG(sec) {
    let s = room(sec.wall, sec.name, sec.sign);
    const n = sec.items.length, w = 170, gap = 24, start = 70;
    sec.items.forEach((id, k) => {
      const x = start + k * (w + gap);
      s += `<g class="fp-crate" data-id="${id}" role="button" tabindex="0" aria-label="Pick ${esc(name(id))}">`;
      s += `<path d="M${x},360 L${x + 12},200 H${x + w - 12} L${x + w},360Z" fill="#e9c39b" stroke="${OUT}" stroke-width="2"/><path d="M${x + 8},300 H${x + w - 8} M${x + 4},330 H${x + w - 4}" stroke="#d5a77a" stroke-width="2"/>`;
      // a heap of produce
      for (let r = 0; r < 4; r++) for (let c = 0; c < 6 - (r % 2); c++) { const px = x + 26 + c * 24 + (r % 2) * 12, py = 230 - r * 14 + Math.sin(c + r) * 2; s += `<g transform="translate(${px},${py}) scale(1.1)">${art(id)}</g>`; }
      s += `</g>`;
      s += `<g transform="translate(${x + w / 2},372)"><rect x="-44" y="0" width="88" height="22" rx="6" fill="#fff" stroke="${OUT}" stroke-width="1.2"/>${T(-8, 15, esc(name(id)), 9, '#5c4d6e')}${T(30, 15, `${M.priceOf(id)}`, 9, M.deals().has(id) ? '#e0557a' : '#3a2e4a')}</g>`;
      if (M.deals().has(id)) s += `<g transform="translate(${x + w - 18},206) rotate(12)"><circle r="16" fill="#ff8fa3" stroke="${OUT}" stroke-width="1.2"/>${T(0, 3, '-25%', 8, '#fff')}</g>`;
    });
    // misting bar above
    s += `<rect x="60" y="92" width="${n * (w + gap)}" height="8" rx="4" fill="#cfe4fb" stroke="${OUT}" stroke-width="1"/>${Array.from({ length: n * 6 }, (_, k) => `<circle class="fp-mist" cx="${80 + k * 30}" cy="104" r="3" fill="#fff" opacity=".7" style="animation-delay:${(k % 5) * 0.4}s"/>`).join('')}`;
    // the bag roll, the bag you fill and the scale
    s += `<g transform="translate(700,120)"><rect x="-26" y="-8" width="52" height="20" rx="10" fill="#e8f5ec" stroke="${OUT}" stroke-width="1.4"/>${T(0, 6, 'bags', 9, '#5f9f72')}</g>`;
    s += `<g class="fp-pbag" transform="translate(700,250)" role="button" tabindex="0" aria-label="Your produce bag"><path d="M-30,0 L-26,-70 H26 L30,0Z" fill="#f4fbf6" fill-opacity=".85" stroke="${OUT}" stroke-width="1.6"/><path d="M-26,-70 l8,-12 M26,-70 l-8,-12" stroke="${OUT}" stroke-width="1.4"/><g class="fp-pbag-in"></g>${T(0, 16, 'your bag', 9, '#7c6b8e')}</g>`;
    s += `<g class="fp-scale" transform="translate(700,368)" role="button" tabindex="0" aria-label="Weigh the bag and add it to the cart"><rect x="-44" y="-18" width="88" height="18" rx="5" fill="#fff" stroke="${OUT}" stroke-width="1.6"/><rect x="-36" y="-24" width="72" height="6" rx="3" fill="#dfe8f2" stroke="${OUT}" stroke-width="1.2"/><rect x="-24" y="-14" width="48" height="11" rx="2" fill="#3e3450"/><text class="fp-scale-read" x="0" y="-5.5" text-anchor="middle" font-size="8" font-family="monospace" fill="#a8f0c0">0.00 kg</text><g class="fp-sticker" opacity="0"><rect x="30" y="-12" width="24" height="12" rx="1.5" fill="#fff" stroke="${OUT}" stroke-width=".8"/>${[0, 1, 2, 3, 4].map(i => `<rect x="${33 + i * 3.5}" y="-9" width="1.6" height="6" fill="${OUT}"/>`).join('')}</g></g>`;
    s += `<g transform="translate(700,416)"><rect x="-58" y="-11" width="116" height="22" rx="11" fill="#a8d5a2" stroke="${OUT}" stroke-width="1.4"/>${T(0, 4, 'Weigh & add to cart', 9, '#fff')}</g>`;
    return s;
  }

  // ---- fridges with glass doors you open ----
  function fridgeSVG(sec) {
    let s = room(sec.wall, sec.name, sec.sign);
    const n = sec.items.length, x0 = 60, x1 = 740, dw = (x1 - x0) / n;
    s += `<rect x="${x0 - 10}" y="70" width="${x1 - x0 + 20}" height="300" rx="10" fill="#e6f1f8" stroke="${OUT}" stroke-width="2.2"/><rect x="${x0 - 10}" y="70" width="${x1 - x0 + 20}" height="18" rx="9" fill="${sec.sign}" stroke="${OUT}" stroke-width="1.6"/>`;
    sec.items.forEach((id, k) => {
      const dx = x0 + k * dw;
      s += `<g class="fp-fridge" data-door="${sec.id}-${k}">`;
      s += `<rect x="${dx + 4}" y="94" width="${dw - 8}" height="268" fill="#f3f9fd" stroke="#bcd6e6" stroke-width="1.2"/>`;
      [170, 250, 330].forEach((y, r) => {
        s += `<rect x="${dx + 6}" y="${y}" width="${dw - 12}" height="5" fill="#cfe1ec"/>`;
        const sc = 1.25, step = wOf(id) * sc + 4, nf = Math.max(1, Math.floor((dw - 24) / step)), pad = (dw - 12 - nf * step) / 2;
        for (let q = 0; q < nf; q++) s += prod(id, dx + 6 + pad + step * (q + 0.5), y, sc);
        if (r === 1) s += priceTag(id, dx + dw / 2, y + 6);
      });
      // light strip inside
      s += `<rect x="${dx + 8}" y="96" width="${dw - 16}" height="4" rx="2" fill="#fffdf4"/>`;
      // the door: glass with frost, condensation and a handle. Tap or drag the handle to open.
      s += `<g class="fp-fdoor" data-door="${sec.id}-${k}" role="button" tabindex="0" aria-label="Open the ${esc(name(id))} fridge door" style="transform-origin:${dx + 2}px 228px">`;
      s += `<rect x="${dx + 2}" y="92" width="${dw - 4}" height="272" rx="4" fill="url(#fpGlass)" stroke="${OUT}" stroke-width="2"/>`;
      s += `<rect x="${dx + 6}" y="320" width="${dw - 12}" height="40" fill="#fff" opacity=".35" filter="url(#fpSoft)"/>`;
      for (let d = 0; d < 9; d++) s += `<circle class="fp-drop" cx="${dx + 14 + ((d * 37) % (dw - 28))}" cy="${300 + ((d * 13) % 50)}" r="${1.2 + (d % 3) * 0.5}" fill="#fff" opacity=".85" style="animation-delay:${d * 0.7}s"/>`;
      s += `<path d="M${dx + 16},110 L${dx + 40},104 M${dx + 16},122 L${dx + 60},112" stroke="#fff" stroke-width="3" opacity=".7" stroke-linecap="round"/>`;
      s += `<rect class="fp-handle" x="${dx + dw - 18}" y="190" width="9" height="76" rx="4.5" fill="#fff" stroke="${OUT}" stroke-width="1.6"/>`;
      s += `</g></g>`;
    });
    s += `<rect x="${x0 - 10}" y="362" width="${x1 - x0 + 20}" height="10" fill="#cfe1ec" stroke="${OUT}" stroke-width="1.4"/>`;
    return s;
  }

  // ---- chest freezer with a sliding glass lid ----
  function freezerSVG(sec) {
    let s = room(sec.wall, sec.name, sec.sign);
    s += `<g transform="translate(400,0)">`;
    s += `<path d="M-330,250 H330 L310,392 H-310Z" fill="#f3f9fd" stroke="${OUT}" stroke-width="2.2"/><rect x="-312" y="332" width="624" height="60" fill="#dcebf6"/>${T(0, 372, 'Frozen & ice cream · keep the lid closed ♡', 12, '#6f8fae')}`;
    s += `<path d="M-310,258 H310 L296,330 H-296Z" fill="#e3f0fa" stroke="#bcd6e6" stroke-width="1.4"/>`;
    // tubs, seen from above in rows
    const id = sec.items[0];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 12 - r; c++) s += prod(id, -275 + r * 12 + c * (46 + r * 2), 286 + r * 20, 1.15 + r * 0.08);
    s += priceTag(id, 0, 236);
    s += `<g class="fp-cold"></g>`;
    s += `<g class="fp-lid" role="button" tabindex="0" aria-label="Slide the freezer lid open"><path d="M-312,252 H312 L298,332 H-298Z" fill="url(#fpGlass)" stroke="${OUT}" stroke-width="2"/><path d="M-200,262 L-150,262 M-100,262 L-40,262" stroke="#fff" stroke-width="4" opacity=".7" stroke-linecap="round"/><rect x="-30" y="286" width="60" height="10" rx="5" fill="#fff" stroke="${OUT}" stroke-width="1.4"/>${T(0, 316, 'drag the lid ⟷', 10, '#6f8fae')}</g>`;
    s += `</g>`;
    return s;
  }

  // ---- bakery: glass case, tongs and a paper bag ----
  function bakerySVG(sec) {
    let s = room(sec.wall, sec.name, sec.sign);
    s += `<rect x="70" y="120" width="560" height="250" rx="14" fill="#fff8f2" stroke="${OUT}" stroke-width="2.2"/>`;
    s += `<rect x="86" y="136" width="528" height="200" rx="8" fill="#fdf1e2" stroke="#e5cfb4" stroke-width="1.4"/>`;
    [214, 300].forEach((y, r) => {
      const id = sec.items[r];
      s += `<rect x="92" y="${y}" width="516" height="6" fill="#ead6bc"/>`;
      for (let k = 0; k < 9; k++) s += prod(id, 120 + k * 58, y, 1.45);
      s += priceTag(id, 350, y + 7);
    });
    s += `<g class="fp-case" role="button" tabindex="0" aria-label="Slide the glass case open"><rect x="80" y="130" width="540" height="212" rx="10" fill="url(#fpGlass)" stroke="${OUT}" stroke-width="2"/><rect x="560" y="210" width="10" height="56" rx="5" fill="#fff" stroke="${OUT}" stroke-width="1.4"/><path d="M110,150 L150,144 M110,164 L190,152" stroke="#fff" stroke-width="4" opacity=".7" stroke-linecap="round"/></g>`;
    // the paper bag on the counter and the tongs hook
    s += `<g class="fp-pastrybag" transform="translate(712,360)" role="button" tabindex="0" aria-label="Fold the pastry bag and add it to the cart"><path d="M-34,0 L-30,-84 H30 L34,0Z" fill="#e9c39b" stroke="${OUT}" stroke-width="1.8"/><path d="M-30,-84 l6,-8 h48 l6,8" fill="#f3d6b0" stroke="${OUT}" stroke-width="1.4"/><g class="fp-pastry-in"></g>${T(0, -36, 'Bloom', 10, '#8a5a3a')}${T(0, -24, 'bakery', 8, '#8a5a3a')}</g>`;
    s += `<g transform="translate(712,404)"><rect x="-50" y="-11" width="100" height="22" rx="11" fill="#e9b27a" stroke="${OUT}" stroke-width="1.4"/>${T(0, 4, 'Fold bag → cart', 9, '#fff')}</g>`;
    s += `<g class="fp-tongs" transform="translate(660,120)" opacity=".95"><path d="M0,0 L-6,60 M8,0 L14,60" stroke="#b8c4cc" stroke-width="5" stroke-linecap="round"/><path d="M0,0 Q4,-10 8,0" stroke="#b8c4cc" stroke-width="5" fill="none"/></g>`;
    return s;
  }

  // ---- checkout: conveyor, scanner, screen, bagging and the cashier ----
  function checkoutSVG() {
    let s = room('#f4ece8', 'Checkout', '#ffd1dc');
    // cashier behind the counter
    const mina = UWB.town && UWB.town.NPCS ? UWB.town.NPCS.find(n => n.id === 'mina') : null;
    s += `<g class="fp-cashier" transform="translate(560,250) scale(1.15)">${mina ? UWB.iso.chibi(mina.look, 'S') : ''}</g>`;
    s += `<g class="fp-kiosk" transform="translate(560,170)" opacity="0"><rect x="-48" y="-30" width="96" height="120" rx="10" fill="#fff" stroke="${OUT}" stroke-width="2"/><rect x="-38" y="-20" width="76" height="46" rx="4" fill="#3e3450"/>${T(0, 6, 'Self-checkout', 9, '#a8f0c0')}</g>`;
    // the counter
    s += `<path d="M0,250 H${W} V${H} H0Z" fill="#ffd1dc" opacity=".35"/>`;
    s += `<rect x="0" y="262" width="${W}" height="40" fill="#fff8f2" stroke="${OUT}" stroke-width="2"/>`;
    // conveyor belt with moving ribs
    s += `<rect x="20" y="268" width="430" height="28" rx="6" fill="#3e3450" stroke="${OUT}" stroke-width="2"/><g class="fp-belt">${Array.from({ length: 30 }, (_, k) => `<path d="M${24 + k * 15},270 v24" stroke="#57486b" stroke-width="2"/>`).join('')}</g>`;
    // scanner glass
    s += `<rect x="458" y="266" width="64" height="32" rx="5" fill="#5a4b6e" stroke="${OUT}" stroke-width="2"/><rect class="fp-scan" x="466" y="272" width="48" height="20" rx="3" fill="#ff8f8f" opacity=".25"/><path d="M470,282 H510" stroke="#ff5a6e" stroke-width="1.6" opacity=".7"/>`;
    // customer display
    s += `<g transform="translate(320,150)"><path d="M0,60 V100" stroke="${OUT}" stroke-width="5"/><rect x="-90" y="-10" width="180" height="74" rx="8" fill="#3e3450" stroke="${OUT}" stroke-width="2"/><g class="fp-screen"></g></g>`;
    // bagging area and receipt printer
    s += `<rect x="560" y="296" width="220" height="16" rx="4" fill="#e8f5ec" stroke="${OUT}" stroke-width="1.6"/><g class="fp-bags"></g>`;
    s += `<g transform="translate(660,250)"><rect x="-22" y="-14" width="44" height="22" rx="4" fill="#fff" stroke="${OUT}" stroke-width="1.6"/><rect x="-14" y="-16" width="28" height="4" fill="#3e3450"/><g class="fp-receipt"></g></g>`;
    // your basket on the counter, with this trip's items
    s += `<g class="fp-co-basket" transform="translate(110,430)"></g>`;
    // buttons drawn into the scene
    s += `<g class="fp-co-actions"></g>`;
    return s;
  }

  // ---------------------------------------------------------------------
  // Hand
  // ---------------------------------------------------------------------
  function drawHand() {
    const skin = V.opts.skin || '#ffdcc6', sleeve = V.opts.sleeve || '#c7b3f0';
    V.hand.innerHTML = `<g class="fp-hand-in"><path d="M-30,140 L-14,40 Q0,30 14,40 L30,140Z" fill="${sleeve}" stroke="${OUT}" stroke-width="2"/><path d="M-14,40 Q-18,10 -10,-6 Q-6,-14 -2,-6 L-2,-18 Q2,-26 6,-18 L6,-14 Q10,-20 14,-12 L14,-4 Q18,-8 20,0 Q22,20 14,40Z" fill="${skin}" stroke="${OUT}" stroke-width="2"/><path d="M-12,16 Q-22,6 -20,-4 Q-16,-8 -12,0" fill="${skin}" stroke="${OUT}" stroke-width="2"/></g>`;
  }
  // reach for a point on screen (svg coordinates), then call back
  async function reach(x, y) {
    const h = V.hand;
    h.setAttribute('opacity', '1');
    await anim(h, [{ transform: `translate(${x + 120}px, ${H + 160}px)` }, { transform: `translate(${x}px, ${y + 10}px)` }], 340, 'cubic-bezier(.2,.8,.3,1)');
  }
  async function withdraw(x, y) {
    if (!V) return;
    await anim(V.hand, [{ transform: `translate(${x}px, ${y + 10}px)` }, { transform: `translate(${x + 120}px, ${H + 160}px)` }], 320, 'ease-in');
    if (V) V.hand.setAttribute('opacity', '0');
  }

  // ---------------------------------------------------------------------
  // Moving between sections
  // ---------------------------------------------------------------------
  function buildSigns() {
    const nav = V.root.querySelector('.fp-signs');
    SECTIONS.forEach((s, i) => {
      if (!i) return;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'fp-sign'; b.textContent = s.name; b.dataset.i = i;
      if (s.sign) b.style.setProperty('--c', s.sign);
      b.addEventListener('click', () => go(i));
      nav.append(b);
    });
  }
  function go(i, instant) {
    if (!V) return;
    i = Math.max(0, Math.min(SECTIONS.length - 1, i));
    const prev = V.i;
    if (prev !== i) leaveSection(SECTIONS[prev]);
    V.i = i;
    const sec = SECTIONS[i];
    V.world.querySelectorAll('.fp-sec').forEach((g, k) => { if (Math.abs(k - i) <= 1 || k === prev) g.style.visibility = ''; });
    V.world.style.transition = instant ? 'none' : `transform ${dur(560)}ms cubic-bezier(.3,.7,.2,1)`;
    V.back.style.transition = V.world.style.transition;
    V.world.style.transform = `translate(${-i * W}px,0)`;
    V.back.style.transform = `translate(${-i * W * 0.35}px,0)`;
    later(600, () => V.world.querySelectorAll('.fp-sec').forEach((g, k) => { g.style.visibility = Math.abs(k - V.i) <= 0 ? '' : 'hidden'; }));
    const nav = V.root.querySelector('.fp-signs');
    // scroll only the tab bar (scrollIntoView could also scroll the page on phones)
    V.root.querySelectorAll('.fp-sign').forEach(b => { const on = Number(b.dataset.i) === i; b.classList.toggle('on', on); if (on) nav.scrollTo({ left: b.offsetLeft - nav.clientWidth / 2 + b.offsetWidth / 2, behavior: instant ? 'auto' : 'smooth' }); });
    V.root.querySelector('.fp-prev').disabled = i === 0;
    V.root.querySelector('.fp-next').disabled = i === SECTIONS.length - 1;
    V.root.classList.toggle('at-entrance', i === 0);
    V.root.classList.toggle('at-checkout', sec.id === 'checkout');
    // in the shared world, walk to the matching part of the store so your partner sees you browsing
    if (V.opts.goTo) V.opts.goTo(sec.station || 'entrance');
    if (sec.id === 'checkout') later(instant ? 0 : 520, enterCheckout);
    if (sec.id !== 'entrance' && !V.carrier) { V.carrier = 'basket'; if (V.opts.onCarrier) V.opts.onCarrier(V.carrier); renderCart(); }
  }
  function leaveSection(sec) {
    if (!sec || !V) return;
    if (sec.kind === 'produce' && Object.keys(V.produceBag).length) flushBags(false, 'produce');
    if (sec.kind === 'bakery' && Object.keys(V.pastryBag).length) flushBags(false, 'pastry');
    if (sec.kind === 'fridge') Object.keys(V.doors).forEach(k => { if (k.startsWith(sec.id + '-') && V.doors[k]) toggleDoor(k, false); });
    if (sec.kind === 'freezer' && V.lid) setLid(false);
    if (sec.kind === 'bakery' && V.caseOpen) setCase(false);
  }

  // ---------------------------------------------------------------------
  // Input
  // ---------------------------------------------------------------------
  function svgPoint(ev) {
    const pt = V.svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
    const m = V.svg.getScreenCTM(); if (!m) return { x: 0, y: 0 };
    const p = pt.matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  }
  function wire() {
    const r = V.root;
    r.querySelector('.fp-leave').addEventListener('click', () => close('leave'));
    r.querySelector('.fp-prev').addEventListener('click', () => go(V.i - 1));
    r.querySelector('.fp-next').addEventListener('click', () => go(V.i + 1));
    r.querySelector('.fp-cart').addEventListener('click', openCartSheet);
    const onKey = e => {
      if (!V || document.querySelector('.fp-sheet')) return;
      if (e.key === 'ArrowRight') { go(V.i + 1); e.preventDefault(); }
      else if (e.key === 'ArrowLeft') { go(V.i - 1); e.preventDefault(); }
      else if (e.key === 'Escape') close('leave');
      else if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.closest && e.target.closest('[role=button]') && V.svg.contains(e.target)) { e.preventDefault(); tapOn(e.target.closest('[role=button]'), null); }
    };
    addEventListener('keydown', onKey, true);
    V.unsubs.push(() => removeEventListener('keydown', onKey, true));

    // one pointer system for the whole view: tap things, drag products/lids, swipe between aisles
    let down = null;
    V.svg.addEventListener('pointerdown', ev => {
      if (!V || V.busy) return;
      const target = ev.target.closest('[role=button], .fp-prod');
      down = { x: ev.clientX, y: ev.clientY, t: performance.now(), target, id: ev.pointerId, moved: false, mode: null, p0: svgPoint(ev) };
      try { V.svg.setPointerCapture(ev.pointerId); } catch (e) { /* fine */ }
    });
    V.svg.addEventListener('pointermove', ev => {
      if (!down || ev.pointerId !== down.id || !V) return;
      const dx = ev.clientX - down.x, dy = ev.clientY - down.y;
      if (!down.moved && Math.hypot(dx, dy) > 10) {
        down.moved = true;
        const t = down.target;
        if (t && t.classList.contains('fp-prod') && productReachable(t) && Math.abs(dy) > Math.abs(dx) * 0.6) down.mode = 'drag-prod';
        else if (t && t.classList.contains('fp-lid')) down.mode = 'lid';
        else if (t && t.classList.contains('fp-fdoor')) down.mode = 'door';
        else down.mode = 'swipe';
        if (down.mode === 'drag-prod') startDrag(down, ev);
      }
      if (down.mode === 'swipe') { V.world.style.transition = 'none'; const k = (V.svg.getScreenCTM() || { a: 1 }).a || 1; V.world.style.transform = `translate(${-V.i * W + dx / k}px,0)`; }
      else if (down.mode === 'drag-prod') moveDrag(down, ev);
      else if (down.mode === 'lid') { const p = svgPoint(ev); const off = Math.max(0, Math.min(500, (V.lid ? 500 : 0) + (p.x - down.p0.x))); V.world.querySelector(`[data-sec="frozen"] .fp-lid`).style.transform = `translateX(${off}px)`; down.lidAt = off; }
      else if (down.mode === 'door') { const p = svgPoint(ev); down.doorDx = p.x - down.p0.x; }
    });
    const end = ev => {
      if (!down || ev.pointerId !== down.id || !V) return;
      const d = down; down = null;
      const dx = ev.clientX - d.x;
      if (!d.moved) { if (d.target) tapOn(d.target, svgPoint(ev)); return; }
      if (d.mode === 'swipe') { const k = dx < -50 ? 1 : dx > 50 ? -1 : 0; go(V.i + k); }
      else if (d.mode === 'drag-prod') endDrag(d, ev);
      else if (d.mode === 'lid') setLid((d.lidAt || 0) > 200);
      else if (d.mode === 'door') { const key = d.target.dataset.door; toggleDoor(key, Math.abs(d.doorDx || 0) > 20 ? true : !V.doors[key]); }
    };
    V.svg.addEventListener('pointerup', end);
    V.svg.addEventListener('pointercancel', ev => { if (down && down.mode === 'swipe') go(V.i); if (down && down.mode === 'drag-prod') endDrag(down, ev, true); down = null; });
  }
  function productReachable(el) {
    const sec = SECTIONS[V.i];
    if (!el.closest(`[data-sec="${sec.id}"]`)) return false;
    if (sec.kind === 'fridge') { const fr = el.closest('.fp-fridge'); return !!(fr && V.doors[fr.dataset.door]); }
    if (sec.kind === 'freezer') return V.lid;
    if (sec.kind === 'bakery') return V.caseOpen;
    return sec.kind === 'shelf';
  }
  function tapOn(el, pt) {
    if (!V || V.busy) return;
    if (el.classList.contains('fp-pick')) return pickCarrier(el.dataset.carrier, el);
    if (el.classList.contains('fp-fdoor')) return toggleDoor(el.dataset.door);
    if (el.classList.contains('fp-lid')) return setLid(!V.lid);
    if (el.classList.contains('fp-case')) return setCase(!V.caseOpen);
    if (el.classList.contains('fp-crate')) return pickProduce(el.dataset.id, pt);
    if (el.classList.contains('fp-scale') || el.classList.contains('fp-pbag')) return weighProduce();
    if (el.classList.contains('fp-pastrybag')) return foldPastryBag();
    if (el.classList.contains('fp-sneak')) return sneakTreat();
    if (el.classList.contains('fp-co-item')) return placeOnBelt(el.dataset.id);
    if (el.classList.contains('fp-co-btn')) return coButton(el.dataset.act);
    if (el.classList.contains('fp-prod')) {
      const sec = SECTIONS[V.i];
      if (sec.kind === 'bakery') { if (!V.caseOpen) return setCase(true); return tongPastry(el); }
      if (!productReachable(el)) {
        if (sec.kind === 'fridge') { const fr = el.closest('.fp-fridge'); if (fr) return toggleDoor(fr.dataset.door, true); }
        if (sec.kind === 'freezer') return setLid(true);
        return;
      }
      return inspect(el);
    }
  }

  // ---------------------------------------------------------------------
  // Entrance: basket or cart
  // ---------------------------------------------------------------------
  async function pickCarrier(kind, el) {
    V.busy = true;
    pop();
    await anim(el, [{ opacity: 1 }, { opacity: 0.25 }, { opacity: 1 }], 360);
    V.carrier = kind;
    if (V.opts.onCarrier) V.opts.onCarrier(kind);
    renderCart(true);
    V.busy = false;
    toast(kind === 'cart' ? 'You take a cart. Swipe or tap the signs to browse the aisles.' : 'You take a basket. Swipe or tap the signs to browse the aisles.');
    later(600, () => go(1));
  }

  // ---------------------------------------------------------------------
  // Shelves: inspect, drag to the basket, add, put back
  // ---------------------------------------------------------------------
  function prodScreenPos(el) {
    const m = el.getScreenCTM(), sm = V.svg.getScreenCTM();
    if (!m || !sm) return { x: 400, y: 225 };
    const p = V.svg.createSVGPoint(); p.x = 0; p.y = -14;
    const q = p.matrixTransform(sm.inverse().multiply(m));
    return { x: q.x, y: q.y };
  }
  async function inspect(el) {
    const id = el.dataset.id;
    V.busy = true;
    const at = prodScreenPos(el);
    await reach(at.x, at.y);
    el.style.opacity = '0';
    // the product comes toward you
    const fly = svgEl('g', { class: 'fp-fly' }, `<g>${art(id)}</g>`);
    V.fx.append(fly);
    await anim(fly, [{ transform: `translate(${at.x}px,${at.y + 14}px) scale(1.2)` }, { transform: `translate(${W / 2 - 150}px,${H / 2 + 60}px) scale(4)` }], 380, 'cubic-bezier(.3,.7,.3,1)');
    withdraw(at.x, at.y);
    fly.remove();
    V.busy = false;
    openInspect(id, el, at);
  }
  function recipesFor(id) {
    const R = (UWB.cooking && UWB.cooking.RECIPES) || [];
    return R.filter(r => r.need && r.need[id]).map(r => r.name);
  }
  function openInspect(id, shelfEl, at) {
    const it = E.ITEMS[id], deal = M.deals().has(id), base = it.price, each = M.priceOf(id);
    const inCart = M.cart().items[id] || 0, atHome = (E.totals().items || {})[id] || 0;
    const rec = recipesFor(id);
    const sh = document.createElement('div');
    sh.className = 'fp-sheet fp-inspect';
    sh.innerHTML = `
      <div class="fp-card">
        <div class="fp-turn" title="Drag to turn it around"><svg viewBox="-30 -46 60 50" aria-hidden="true"><g class="fp-turn-g"><g class="front">${art(id)}</g><g class="backside" style="display:none">${backArt(id)}</g></g></svg><small>drag to turn it</small></div>
        <div class="fp-info">
          <h3>${esc(it.name)}</h3>
          <p class="fp-price">${deal ? `<s>${base}</s> ` : ''}<b>${each}</b> Bloom Coins each${deal ? ' <em>25% off this week</em>' : ''}</p>
          <p class="fp-use">${esc(it.use || '')}</p>
          ${rec.length ? `<p class="fp-rec">Recipes: ${rec.map(esc).join(', ')}</p>` : ''}
          <p class="fp-have">${atHome} at home · ${inCart} in the cart</p>
          <div class="fp-size" role="radiogroup" aria-label="Package size"><button type="button" data-n="1" class="on" role="radio" aria-checked="true">Single</button><button type="button" data-n="3" role="radio" aria-checked="false">Pack of 3</button></div>
          <div class="fp-qty"><button type="button" class="minus" aria-label="One less">−</button><span aria-live="polite">1</span><button type="button" class="plus" aria-label="One more">+</button></div>
          <div class="fp-row"><button type="button" class="add">Add to ${V.carrier === 'cart' ? 'cart' : 'basket'}</button><button type="button" class="ghost putback">Put it back</button></div>
        </div>
      </div>`;
    V.root.append(sh);
    let n = 1, size = 1;
    const qEl = sh.querySelector('.fp-qty span');
    const upd = () => { qEl.textContent = n * size; sh.querySelector('.add').textContent = `Add ${n * size} · ${each * n * size} coins`; };
    upd();
    sh.querySelector('.minus').addEventListener('click', () => { n = Math.max(1, n - 1); upd(); });
    sh.querySelector('.plus').addEventListener('click', () => { n = Math.min(Math.floor(20 / size), n + 1); upd(); });
    sh.querySelectorAll('.fp-size button').forEach(b => b.addEventListener('click', () => { size = Number(b.dataset.n); n = Math.min(n, Math.floor(20 / size)); sh.querySelectorAll('.fp-size button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b ? 'true' : 'false'); }); upd(); }));
    // turn the package with a drag
    const tg = sh.querySelector('.fp-turn-g'); let tx = null, ang = 0;
    const turn = sh.querySelector('.fp-turn');
    turn.addEventListener('pointerdown', e => { tx = e.clientX; turn.setPointerCapture(e.pointerId); });
    turn.addEventListener('pointermove', e => { if (tx == null) return; ang = (ang + (e.clientX - tx) * 1.4) % 360; tx = e.clientX; const c = Math.cos(ang * Math.PI / 180); tg.setAttribute('transform', `scale(${Math.max(0.05, Math.abs(c)) * (c < 0 ? -1 : 1)},1)`); const back = Math.abs(ang) > 90 && Math.abs(ang) < 270; tg.querySelector('.front').style.display = back ? 'none' : ''; tg.querySelector('.backside').style.display = back ? '' : 'none'; });
    turn.addEventListener('pointerup', () => { tx = null; });
    const done = async (add) => {
      sh.classList.add('out'); setTimeout(() => sh.remove(), dur(200));
      if (add) { await addToCart(id, n * size, { x: W / 2 - 150, y: H / 2 + 40 }); shelfEl.style.opacity = ''; }
      else await putBack(id, shelfEl, at);
    };
    sh.querySelector('.add').addEventListener('click', () => done(true));
    sh.querySelector('.putback').addEventListener('click', () => done(false));
    sh.addEventListener('click', e => { if (e.target === sh) done(false); });
    sh.querySelector('.add').focus();
  }
  async function putBack(id, shelfEl, at) {
    const fly = svgEl('g', { class: 'fp-fly' }, `<g>${art(id)}</g>`);
    V.fx.append(fly);
    await anim(fly, [{ transform: `translate(${W / 2 - 150}px,${H / 2 + 60}px) scale(4)` }, { transform: `translate(${at.x}px,${at.y + 14}px) scale(1.2)` }], 320);
    fly.remove(); shelfEl.style.opacity = '';
  }
  function cartScreenPos() {
    const b = V.root.querySelector('.fp-cart').getBoundingClientRect(), r = V.svg.getBoundingClientRect(), m = V.svg.getScreenCTM();
    if (!m) return { x: 80, y: 400 };
    const p = V.svg.createSVGPoint(); p.x = b.left + b.width / 2; p.y = b.top + b.height / 3; void r;
    const q = p.matrixTransform(m.inverse()); return { x: q.x, y: q.y };
  }
  // the product drops into your basket or cart, then the shared cart is updated
  async function addToCart(id, qty, from) {
    if (!V) return;
    const to = cartScreenPos();
    const fly = svgEl('g', { class: 'fp-fly' }, `<g>${art(id)}</g>`);
    V.fx.append(fly);
    await anim(fly, [{ transform: `translate(${from.x}px,${from.y}px) scale(${from.s || 3})` }, { transform: `translate(${(from.x + to.x) / 2}px,${Math.min(from.y, to.y) - 80}px) scale(1.6)`, offset: 0.55 }, { transform: `translate(${to.x}px,${to.y}px) scale(.7)` }], 520, 'ease-in');
    fly.remove();
    if (!V) return;
    pop();
    const cur = M.cart().items[id] || 0;
    const next = Math.min(20, cur + qty);
    if (next === cur) { toast(`That's as many ${name(id)} as one cart can hold (20).`); return; }
    V.mine = (V.mine || 0) + 1;
    await M.setQty(id, next);
    const b = V.root.querySelector('.fp-cart'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
    toast(`${name(id)} × ${next - cur} added. ${partnerName()} sees it in the shared cart too.`);
  }
  // drag straight from the shelf into the basket
  function startDrag(d, ev) {
    const el = d.target, id = el.dataset.id;
    d.id2 = id; d.el = el; el.style.opacity = '0.25';
    d.fly = svgEl('g', { class: 'fp-fly drag' }, `<g>${art(id)}</g>`); V.fx.append(d.fly); moveDrag(d, ev);
    V.root.classList.add('fp-dragging');
  }
  function moveDrag(d, ev) { const p = svgPoint(ev); d.fly.setAttribute('transform', `translate(${f1(p.x)},${f1(p.y + 20)}) scale(1.8)`); d.last = p; }
  function endDrag(d, ev, cancel) {
    V.root.classList.remove('fp-dragging');
    const b = V.root.querySelector('.fp-cart').getBoundingClientRect();
    const over = !cancel && ev.clientX >= b.left - 30 && ev.clientX <= b.right + 30 && ev.clientY >= b.top - 30 && ev.clientY <= b.bottom + 30;
    const p = d.last || { x: 400, y: 225 };
    d.fly.remove();
    if (over) { addToCart(d.id2, 1, { x: p.x, y: p.y + 20, s: 1.8 }); d.el.style.opacity = ''; }
    else { const at = prodScreenPos(d.el); const f = svgEl('g', { class: 'fp-fly' }, `<g>${art(d.id2)}</g>`); V.fx.append(f); anim(f, [{ transform: `translate(${p.x}px,${p.y + 20}px) scale(1.8)` }, { transform: `translate(${at.x}px,${at.y + 14}px) scale(1.2)` }], 260).then(() => { f.remove(); d.el.style.opacity = ''; }); toast('Drop it on your basket (bottom left) to add it, or tap a product to look closer.'); }
  }
  function sneakTreat() {
    const pick = ['candy', 'chips', 'icecream'][Math.floor(Math.random() * 3)];
    addToCart(pick, 1, { x: 744, y: 118, s: 1.4 });
    E.earn('sneak', { love: 3, note: 'Snuck a treat into the cart' });
    later(900, () => toast(`${partnerName()} will notice... but you'll share it, right? ♡`));
  }

  // ---------------------------------------------------------------------
  // Fridges, freezer, bakery case
  // ---------------------------------------------------------------------
  function toggleDoor(key, want) {
    const g = V.world.querySelector(`.fp-fdoor[data-door="${key}"]`);
    if (!g) return;
    const open = want == null ? !V.doors[key] : want;
    if (open === !!V.doors[key]) return;
    V.doors[key] = open;
    g.classList.toggle('open', open);
    g.setAttribute('aria-label', (open ? 'Close' : 'Open') + ' the fridge door');
    if (open) { tone([220, 330], 0.08, 'sine', 0.03); coldPuff(g.getBBox()); }
  }
  function coldPuff(bb) {
    if (reduced()) return;
    for (let k = 0; k < 7; k++) {
      const c = svgEl('circle', { cx: f1(bb.x + bb.width * (0.2 + Math.random() * 0.6)), cy: f1(bb.y + bb.height * (0.3 + Math.random() * 0.5)), r: f1(10 + Math.random() * 14), fill: '#fff', opacity: '.55', filter: 'url(#fpSoft)' });
      V.world.querySelector(`[data-sec="${SECTIONS[V.i].id}"]`).append(c);
      anim(c, [{ transform: 'translate(0,0) scale(.6)', opacity: 0.6 }, { transform: `translate(${(Math.random() - 0.5) * 60}px,${-30 - Math.random() * 40}px) scale(1.6)`, opacity: 0 }], 1400 + k * 120, 'ease-out').then(() => c.remove());
    }
  }
  function setLid(open) {
    const lid = V.world.querySelector('[data-sec="frozen"] .fp-lid');
    V.lid = open;
    lid.style.transition = `transform ${dur(380)}ms ease`;
    lid.style.transform = open ? 'translateX(500px)' : 'translateX(0)';
    setTimeout(() => { if (lid) lid.style.transition = ''; }, dur(400));
    lid.setAttribute('aria-label', open ? 'Slide the freezer lid closed' : 'Slide the freezer lid open');
    if (open) { tone([180, 260], 0.1, 'sine', 0.03); const sec = V.world.querySelector('[data-sec="frozen"]'); coldPuff({ x: 100, y: 250, width: 600, height: 80 }); void sec; }
  }
  function setCase(open) {
    const c = V.world.querySelector('[data-sec="bakery"] .fp-case');
    V.caseOpen = open;
    c.classList.toggle('open', open);
    c.setAttribute('aria-label', open ? 'Slide the glass case closed' : 'Slide the glass case open');
    if (open) toast('Tap a pastry to pick it up with the tongs.');
    else if (Object.keys(V.pastryBag).length) toast('Case closed. Tap the paper bag to fold it and add it to the cart.');
  }
  async function tongPastry(el) {
    const id = el.dataset.id;
    V.busy = true;
    const at = prodScreenPos(el), tongs = V.world.querySelector('[data-sec="bakery"] .fp-tongs');
    await anim(tongs, [{ transform: 'translate(660px,120px)' }, { transform: `translate(${at.x - 4}px,${at.y - 70}px)` }], 300);
    el.style.opacity = '0';
    const piece = svgEl('g', {}, `<g transform="scale(1.45)">${art(id)}</g>`); V.fx.append(piece);
    await Promise.all([
      anim(tongs, [{ transform: `translate(${at.x - 4}px,${at.y - 70}px)` }, { transform: 'translate(706px,190px)' }], 420),
      anim(piece, [{ transform: `translate(${at.x}px,${at.y}px)` }, { transform: 'translate(712px,262px)' }], 420)
    ]);
    piece.remove();
    anim(tongs, [{ transform: 'translate(706px,190px)' }, { transform: 'translate(660px,120px)' }], 260);
    V.pastryBag[id] = (V.pastryBag[id] || 0) + 1;
    drawPastryBag();
    later(500, () => { el.style.opacity = ''; });
    pop();
    V.busy = false;
  }
  function drawPastryBag() {
    const g = V.world.querySelector('[data-sec="bakery"] .fp-pastry-in');
    const list = Object.entries(V.pastryBag);
    g.innerHTML = list.map(([id, q], k) => `<g transform="translate(${-14 + (k % 2) * 28},-88) scale(.8)">${art(id)}</g>${T(-14 + (k % 2) * 28, -98, '×' + q, 9, '#5c4d6e')}`).join('');
  }
  async function foldPastryBag() {
    const list = Object.entries(V.pastryBag);
    if (!list.length) { toast(V.caseOpen ? 'Pick a pastry with the tongs first.' : 'Slide the glass case open, then pick pastries with the tongs.'); if (!V.caseOpen) setCase(true); return; }
    if (V.caseOpen) setCase(false);
    const bag = V.world.querySelector('[data-sec="bakery"] .fp-pastrybag');
    V.busy = true;
    await anim(bag, [{ transform: 'translate(712px,360px)' }, { transform: 'translate(712px,360px) scale(1,.85)' }, { transform: 'translate(712px,360px)' }], 300);
    V.pastryBag = {}; drawPastryBag();
    V.busy = false;
    for (const [id, q] of list) await addToCart(id, q, { x: 712, y: 320, s: 1.6 });
  }

  // ---------------------------------------------------------------------
  // Produce: pick, bag, weigh, sticker
  // ---------------------------------------------------------------------
  async function pickProduce(id, pt) {
    V.busy = true;
    const sec = V.world.querySelector(`[data-sec="${SECTIONS[V.i].id}"]`);
    const crate = sec.querySelector(`.fp-crate[data-id="${id}"]`).getBBox();
    const at = { x: pt ? Math.max(crate.x + 20, Math.min(crate.x + crate.width - 20, pt.x)) : crate.x + crate.width / 2, y: 210 };
    await reach(at.x, at.y);
    const piece = svgEl('g', {}, `<g transform="scale(1.4)">${art(id)}</g>`); V.fx.append(piece);
    withdraw(at.x, at.y);
    await anim(piece, [{ transform: `translate(${at.x}px,${at.y}px)` }, { transform: `translate(${(at.x + 700) / 2}px,140px)`, offset: 0.5 }, { transform: 'translate(700px,214px)' }], 460, 'ease-in');
    piece.remove();
    V.produceBag[id] = (V.produceBag[id] || 0) + 1;
    drawProduceBag();
    pop();
    V.busy = false;
    if (Object.values(V.produceBag).reduce((a, b) => a + b, 0) === 1) toast('In the bag! Pick more, then tap the scale to weigh it and add it to the cart.');
  }
  function drawProduceBag() {
    const g = V.world.querySelector(`[data-sec="${SECTIONS[V.i].id}"] .fp-pbag-in`);
    if (!g) return;
    let s = '', k = 0;
    Object.entries(V.produceBag).forEach(([id, q]) => { for (let i = 0; i < Math.min(q, 8); i++, k++) s += `<g transform="translate(${-14 + (k % 3) * 14},${-8 - Math.floor(k / 3) * 13}) scale(.7)">${art(id)}</g>`; });
    g.innerHTML = s;
  }
  async function weighProduce() {
    const list = Object.entries(V.produceBag);
    if (!list.length) { toast('Pick some produce from the crates first.'); return; }
    V.busy = true;
    const secEl = V.world.querySelector(`[data-sec="${SECTIONS[V.i].id}"]`);
    const bag = secEl.querySelector('.fp-pbag'), read = secEl.querySelector('.fp-scale-read'), sticker = secEl.querySelector('.fp-sticker');
    await anim(bag, [{ transform: 'translate(700px,250px)' }, { transform: 'translate(700px,342px) scale(.8)' }], 360, 'ease-out');
    const grams = list.reduce((a, [id, q]) => a + q * ({ apple: 180, strawberries: 250, tomato: 120, carrot: 70, lettuce: 300 }[id] || 150), 0);
    const steps = reduced() ? 1 : 12;
    for (let i = 1; i <= steps; i++) { read.textContent = `${(grams / 1000 * i / steps).toFixed(2)} kg`; await wait(40); }
    const cost = list.reduce((a, [id, q]) => a + M.priceOf(id) * q, 0);
    read.textContent = `${(grams / 1000).toFixed(2)}kg ${cost}c`;
    printer();
    sticker.setAttribute('opacity', '1');
    await anim(sticker, [{ transform: 'translate(0,0)' }, { transform: 'translate(10px,0)' }, { transform: 'translate(-30px,-40px) rotate(-8deg)' }], 520);
    sticker.setAttribute('opacity', '0'); sticker.style.transform = '';
    await anim(bag, [{ transform: 'translate(700px,342px) scale(.8)' }, { transform: 'translate(700px,250px)' }], 1);
    V.produceBag = {}; drawProduceBag();
    read.textContent = '0.00 kg';
    V.busy = false;
    for (const [id, q] of list) await addToCart(id, q, { x: 700, y: 300, s: 1.4 });
  }
  // bags you were still filling go into the cart when you walk away or leave, so nothing is lost
  function flushBags(quiet, which) {
    if (!V) return;
    const adds = [];
    if (!which || which === 'produce') { Object.entries(V.produceBag).forEach(e => adds.push(e)); V.produceBag = {}; }
    if (!which || which === 'pastry') { Object.entries(V.pastryBag).forEach(e => adds.push(e)); V.pastryBag = {}; }
    if (!adds.length) return;
    const items = Object.assign({}, M.cart().items);
    adds.forEach(([id, q]) => { items[id] = Math.min(20, (items[id] || 0) + q); });
    // one write for everything
    Object.entries(items).forEach(([id, q]) => { if (q !== (M.cart().items[id] || 0)) M.setQty(id, q); });
    if (!quiet) toast('You bagged what you picked and put it in the cart.');
    drawProduceBag();
  }

  // ---------------------------------------------------------------------
  // The cart in the corner and the cart sheet
  // ---------------------------------------------------------------------
  function partnerName() { return V && V.opts.partnerName ? V.opts.partnerName : 'Your partner'; }
  function renderCart() {
    if (!V) return;
    const b = V.root.querySelector('.fp-cart');
    const items = Object.entries(M.cart().items);
    let pile = '', k = 0;
    items.forEach(([id, q]) => { for (let i = 0; i < Math.min(q, 3) && k < 14; i++, k++) pile += `<g transform="translate(${-26 + (k % 5) * 13},${-30 - Math.floor(k / 5) * 11}) scale(.62)">${art(id)}</g>`; });
    const body = V.carrier === 'cart' ? cartBigSVG() : basketSVG('#ff8fa3');
    b.innerHTML = `<svg viewBox="-60 -70 120 80" aria-hidden="true">${V.carrier === 'cart' ? `<g transform="translate(0,-4)">${pile}</g>${body}` : `${body}<g transform="translate(0,4)">${pile}</g>`}</svg><span>${M.count()} · ${M.total()}<i></i></span>`;
    b.setAttribute('aria-label', `Our shared cart: ${M.count()} items, ${M.total()} Bloom Coins`);
    b.classList.toggle('none', !V.carrier && !M.count());
  }
  function onCartChange(c) {
    if (!V) return;
    const now = JSON.stringify(c.items);
    if (now === V.lastCart) return;
    const before = JSON.parse(V.lastCart || '{}');
    V.lastCart = now;
    renderCart();
    // tell me when my partner changes the cart from another aisle
    if (c.by && V.opts.role && c.by !== V.opts.role) {
      const added = Object.entries(c.items).filter(([id, q]) => q > (before[id] || 0));
      const removed = Object.keys(before).filter(id => (c.items[id] || 0) < before[id]);
      if (added.length) toast(`${partnerName()} added ${added.map(([id, q]) => `${name(id)} × ${q - (before[id] || 0)}`).join(', ')} to the cart.`);
      else if (removed.length) toast(`${partnerName()} took ${removed.map(name).join(', ')} out of the cart.`);
      const btn = V.root.querySelector('.fp-cart'); btn.classList.remove('bump'); void btn.offsetWidth; btn.classList.add('bump');
    }
    if (SECTIONS[V.i].id === 'checkout') drawCheckout();
  }
  function openCartSheet() {
    if (document.querySelector('.fp-sheet')) return;
    const sh = document.createElement('div');
    sh.className = 'fp-sheet fp-cartsheet';
    V.root.append(sh);
    const draw = () => {
      const items = Object.entries(M.cart().items);
      sh.innerHTML = `<div class="fp-card col"><h3>Our shared cart</h3><p class="fp-have">${partnerName()} sees the same cart.</p><ul></ul><div class="fp-total">Total <b>${M.total()}</b> Bloom Coins · wallet ${E.totals().coins}</div><div class="fp-row"><button type="button" class="tocheck">Go to the checkout</button><button type="button" class="ghost shut">Keep shopping</button></div></div>`;
      const ul = sh.querySelector('ul');
      if (!items.length) ul.innerHTML = `<li class="empty">Nothing yet. Reach for something on a shelf!</li>`;
      items.forEach(([id, q]) => {
        const li = document.createElement('li');
        li.innerHTML = `<svg viewBox="-24 -40 48 44" aria-hidden="true">${art(id)}</svg><span>${esc(name(id))}<small>${M.priceOf(id)} each</small></span><b>${M.priceOf(id) * q}</b><button type="button" class="minus" aria-label="One less ${esc(name(id))}">−</button><em>${q}</em><button type="button" class="plus" aria-label="One more ${esc(name(id))}">+</button>`;
        li.querySelector('.minus').addEventListener('click', () => M.setQty(id, q - 1));
        li.querySelector('.plus').addEventListener('click', () => M.setQty(id, q + 1));
        ul.append(li);
      });
      sh.querySelector('.tocheck').disabled = !items.length;
      sh.querySelector('.tocheck').addEventListener('click', () => { shut(); go(IDX.checkout); });
      sh.querySelector('.shut').addEventListener('click', shut);
    };
    const shut = () => { un(); sh.classList.add('out'); setTimeout(() => sh.remove(), dur(200)); };
    const un = M.onCart(() => { if (sh.isConnected) draw(); });
    sh.addEventListener('click', e => { if (e.target === sh) shut(); });
    draw();
  }

  // ---------------------------------------------------------------------
  // Checkout
  // ---------------------------------------------------------------------
  function coSec() { return V.world.querySelector('[data-sec="checkout"]'); }
  // only redraw a part when it changed, so a button never gets swapped out from under a finger
  function setHTML(el, html) { if (el && el.__html !== html) { el.innerHTML = html; el.__html = html; } }
  function enterCheckout() {
    if (!V) return;
    const staffed = V.opts.staffed && V.opts.staffed();
    V.staffedNow = !!staffed;
    coSec().querySelector('.fp-cashier').style.display = staffed ? '' : 'none';
    coSec().querySelector('.fp-kiosk').setAttribute('opacity', staffed ? '0' : '1');
    if (!V.scanned) V.scanned = {};
    drawCheckout();
    if (M.count()) toast(staffed ? 'Mina: "Found everything? Pop your things on the belt!"' : 'Self-checkout: tap each item to put it on the belt.');
    else toast(staffed ? 'Mina: "Your cart is empty! Take your time."' : 'Your cart is empty.');
  }
  function remaining() {
    const items = M.cart().items, sc = V.scanned || {};
    return Object.entries(items).map(([id, q]) => [id, q - (sc[id] || 0)]).filter(([, q]) => q > 0);
  }
  function drawCheckout() {
    if (!V) return;
    const sec = coSec();
    // basket with what still needs scanning
    const rem = remaining();
    let b = `<g transform="scale(1.6)">${basketSVG('#ff8fa3')}</g>`;
    rem.forEach(([id, q], k) => { b += `<g class="fp-co-item" data-id="${id}" role="button" tabindex="0" aria-label="Put ${esc(name(id))} on the belt" transform="translate(${-36 + (k % 4) * 24},${-54 - Math.floor(k / 4) * 26}) scale(1.05)">${art(id)}${q > 1 ? `<g transform="translate(10,-24)"><circle r="7" fill="#fff" stroke="${OUT}" stroke-width="1"/>${T(0, 3, '×' + q, 7, '#5c4d6e')}</g>` : ''}</g>`; });
    setHTML(sec.querySelector('.fp-co-basket'), b);
    // the screen
    const sc = V.scanned || {};
    const lines = Object.entries(sc).filter(([, q]) => q > 0);
    const sub = lines.reduce((a, [id, q]) => a + M.priceOf(id) * q, 0);
    setHTML(sec.querySelector('.fp-screen'), `${lines.slice(-3).map(([id, q], k) => `<text x="-80" y="${8 + k * 13}" font-size="9" font-family="monospace" fill="#a8f0c0">${esc((q + '×' + name(id)).slice(0, 18))}</text><text x="80" y="${8 + k * 13}" text-anchor="end" font-size="9" font-family="monospace" fill="#a8f0c0">${M.priceOf(id) * q}</text>`).join('')}<path d="M-80,46 H80" stroke="#6b5878"/><text x="-80" y="58" font-size="11" font-family="monospace" fill="#ffd27f">TOTAL</text><text x="80" y="58" text-anchor="end" font-size="11" font-family="monospace" fill="#ffd27f">${sub}</text>`);
    // actions
    const acts = [];
    if (M.count() && rem.length) acts.push(['all', 'Put everything on the belt', 340]);
    // Pay appears once the last item has gone through the scanner, not while it is still on the belt
    if (M.count() && !rem.length && !V.busy) acts.push(['pay', `Pay ${M.total()} Bloom Coins`, 340]);
    if (M.count() && Object.keys(sc).length === 0 && !V.busy) acts.push(['quick', 'Quick checkout', 600]);
    if (V.paid) acts.push(['out', 'Take the bags and head out', 400]);
    setHTML(sec.querySelector('.fp-co-actions'), acts.map(([a, label, x]) => `<g class="fp-co-btn${a === 'pay' ? ' fp-glow' : ''}" data-act="${a}" role="button" tabindex="0" aria-label="${esc(label)}" transform="translate(${x},${a === 'out' ? 380 : 414})"><rect x="-${label.length * 4 + 18}" y="-16" width="${label.length * 8 + 36}" height="32" rx="16" fill="${a === 'pay' || a === 'out' ? '#8fcfa5' : '#fff8f2'}" stroke="${OUT}" stroke-width="2"/>${T(0, 5, esc(label), 12, a === 'pay' || a === 'out' ? '#fff' : '#5c4d6e')}</g>`).join(''));
  }
  async function placeOnBelt(id) {
    if (V.busy || !V) return;
    const left = remaining().find(([k]) => k === id);
    if (!left) return;
    V.busy = true;
    const it = svgEl('g', {}, `<g transform="scale(1.2)">${art(id)}</g>`);
    coSec().append(it);
    V.scanned[id] = (V.scanned[id] || 0) + left[1];
    drawCheckout();
    const belt = coSec().querySelector('.fp-belt'); belt.classList.add('run');
    await anim(it, [{ transform: 'translate(110px,380px)' }, { transform: 'translate(60px,282px)', offset: 0.3 }, { transform: 'translate(490px,282px)' }], 1100, 'linear');
    const scan = coSec().querySelector('.fp-scan');
    anim(scan, [{ opacity: 0.25 }, { opacity: 1 }, { opacity: 0.25 }], 220);
    beep();
    await anim(it, [{ transform: 'translate(490px,282px)' }, { transform: `translate(${600 + Math.random() * 120}px,292px) scale(.9)` }], 380, 'ease-out');
    it.remove();
    belt.classList.remove('run');
    bagged(id);
    if (V.staffedNow && Math.random() < 0.3) toast(['Mina: "Ooh, I love these!"', 'Mina: "Good choice!"', 'Mina: "Almost done!"'][Math.floor(Math.random() * 3)]);
    V.busy = false;
    drawCheckout();
  }
  function bagged(id) {
    const g = coSec().querySelector('.fp-bags');
    const n = g.childElementCount;
    if (n < 12) g.append(svgEl('g', { transform: `translate(${600 + (n % 6) * 30},${290 - Math.floor(n / 6) * 16}) scale(.8)` }, art(id)));
  }
  async function coButton(act) {
    if (!V || V.busy) return;
    if (act === 'all') { for (const [id] of remaining()) { if (!V) return; await placeOnBelt(id); } return; }
    if (act === 'quick') return doPay(true);
    if (act === 'pay') return doPay(false);
    if (act === 'out') return close('paid');
  }
  async function doPay(quick) {
    V.busy = true;
    const r = await M.pay();
    if (!V) return;
    if (!r.ok) { V.busy = false; toast(r.reason); drawCheckout(); return; }
    V.paid = r.receipt;
    V.scanned = {};
    tone([660, 880], 0.12);
    // print the receipt
    const rc = coSec().querySelector('.fp-receipt');
    const lines = r.receipt.lines;
    const hgt = 30 + lines.length * 9;
    rc.innerHTML = `<g class="paper"><rect x="-13" y="-12" width="26" height="${hgt}" fill="#fff" stroke="${OUT}" stroke-width=".8"/>${T(0, -3, 'Bloom Mart', 4.6, '#5f9f72')}${lines.slice(0, 10).map((l, k) => `<text x="-11" y="${6 + k * 9}" font-size="3.8" font-family="monospace" fill="#3e3450">${esc((l.qty + ' ' + l.name).slice(0, 14))}</text><text x="11" y="${6 + k * 9}" text-anchor="end" font-size="3.8" font-family="monospace" fill="#3e3450">${l.qty * l.each}</text>`).join('')}<text x="-11" y="${hgt - 16}" font-size="4.6" font-family="monospace" fill="#3e3450">TOTAL</text><text x="11" y="${hgt - 16}" text-anchor="end" font-size="4.6" font-family="monospace" fill="#3e3450">${r.receipt.total}</text></g>`;
    printer();
    await anim(rc.querySelector('.paper'), [{ transform: 'translateY(-60px) scaleY(.05)' }, { transform: 'translateY(0) scaleY(1)' }], quick ? 300 : 900, 'linear');
    // the bags are handed to you
    const bags = svgEl('g', { class: 'fp-handbags' }, `<g transform="translate(-40,0)"><path d="M-30,0 L-26,-60 H26 L30,0Z" fill="#dff1e6" stroke="${OUT}" stroke-width="2"/><path d="M-12,-60 q12,-22 24,0" fill="none" stroke="${OUT}" stroke-width="2.4"/>${T(0, -26, 'Bloom Mart', 9, '#5f9f72')}</g><g transform="translate(40,6)"><path d="M-30,0 L-26,-60 H26 L30,0Z" fill="#ffd1dc" stroke="${OUT}" stroke-width="2"/><path d="M-12,-60 q12,-22 24,0" fill="none" stroke="${OUT}" stroke-width="2.4"/>${T(0, -26, '♡', 16, '#c76b8a')}</g>`);
    V.fx.append(bags);
    coSec().querySelector('.fp-bags').innerHTML = '';
    await anim(bags, [{ transform: 'translate(680px,300px) scale(.6)', opacity: 0 }, { transform: 'translate(400px,330px) scale(1.4)', opacity: 1 }], 600, 'cubic-bezier(.2,.8,.3,1)');
    toast(V.staffedNow ? `Mina: "Thank you! Come again ♡" · Paid ${r.receipt.total} Bloom Coins. Everything is in your fridge and pantry.` : `Paid ${r.receipt.total} Bloom Coins. Everything is in your fridge and pantry.`);
    if (V.opts.onPaid) V.opts.onPaid(r.receipt);
    V.busy = false;
    drawCheckout();
    later(2600, () => { if (bags.isConnected) anim(bags, [{ opacity: 1 }, { opacity: 0 }], 400).then(() => bags.remove()); });
  }

  const api = { open, close, isOpen: () => !!V, SECTIONS, go: id => go(typeof id === 'number' ? id : IDX[id]), state: () => V && { i: V.i, section: SECTIONS[V.i].id, carrier: V.carrier, doors: Object.assign({}, V.doors), lid: V.lid, caseOpen: V.caseOpen, produceBag: Object.assign({}, V.produceBag), pastryBag: Object.assign({}, V.pastryBag), scanned: Object.assign({}, V.scanned || {}), paid: !!V.paid, busy: V.busy } };
  return api;
})();
