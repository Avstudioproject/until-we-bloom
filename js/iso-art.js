// Isometric art kit: projection, soft shaded boxes, and the chibi Alex & PS in 8 directions.
// World units are tiles (x right-down, y left-down on screen). One tile is 64 x 32 pixels.
window.UWB = window.UWB || {};

UWB.iso = (() => {
  const TW = 64, TH = 32;
  const P = (x, y, z = 0) => [(x - y) * TW / 2, (x + y) * TH / 2 - z];
  const pt = (x, y, z = 0) => { const p = P(x, y, z); return `${p[0].toFixed(1)},${p[1].toFixed(1)}`; };
  // screen (ground level) -> world
  const toWorld = (sx, sy) => ({ x: (sx / (TW / 2) + sy / (TH / 2)) / 2, y: (sy / (TH / 2) - sx / (TW / 2)) / 2 });
  const OUT = '#8a7698';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
    r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  const poly = (pts, fill, extra = '') => `<path d="M${pts.join(' L')}Z" fill="${fill}" stroke="${OUT}" stroke-width="1.3" stroke-linejoin="round" ${extra}/>`;

  // A soft box: top, south face (left on screen) and east face (right on screen).
  function box(x0, y0, x1, y1, z0, h, c, o = {}) {
    const top = o.top || c, left = o.left || shade(c, -0.07), right = o.right || shade(c, -0.15);
    const z1 = z0 + h;
    return poly([pt(x0, y1, z0), pt(x1, y1, z0), pt(x1, y1, z1), pt(x0, y1, z1)], left) +
      poly([pt(x1, y0, z0), pt(x1, y1, z0), pt(x1, y1, z1), pt(x1, y0, z1)], right) +
      poly([pt(x0, y0, z1), pt(x1, y0, z1), pt(x1, y1, z1), pt(x0, y1, z1)], top);
  }
  // Flat shape on the floor.
  const flat = (x0, y0, x1, y1, fill, z = 0, extra = '') => poly([pt(x0, y0, z), pt(x1, y0, z), pt(x1, y1, z), pt(x0, y1, z)], fill, extra);
  function ellipseAt(x, y, z, rx, ry, fill, extra = '') {
    const p = P(x, y, z);
    return `<ellipse cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
  }
  const shadowAt = (x, y, rx = 22) => ellipseAt(x, y, 0, rx, rx / 2.2, '#5b4a6e', 'opacity=".16"');

  // ---------- chibi characters ----------
  // views: S (front), SE (front three-quarter), E (side), NE (back three-quarter), N (back).
  // SW, W and NW are the mirror images. Origin at the feet.
  const LINE = '#6b5878';
  const L = `stroke="${LINE}" stroke-width="2.1" stroke-linejoin="round"`;
  const paint = c => (c === 'plaid' ? 'url(#plaid)' : c);

  function hairBack(l, v) {
    if (l.hairStyle === 'long' || l.hairStyle === 'longSwept') {
      const w = v === 'N' || v === 'NE' ? 30 : 29;
      return `<path class="hairb" d="M${-w},-72 Q${-w - 4},-46 ${-w + 2},-24 Q-8,-18 0,-20 Q8,-18 ${w - 2},-24 Q${w + 4},-46 ${w},-72Z" fill="${l.hair}" ${L}/>`;
    }
    return '';
  }
  function hairFront(l, v) {
    const h = l.hair;
    const back = v === 'N' || v === 'NE';
    if (back) {
      // the whole back of the head is hair
      const long = l.hairStyle === 'long' || l.hairStyle === 'longSwept';
      return `<path d="M-28,-60 Q-31,-95 0,-96 Q31,-95 28,-60 Q${long ? '20,-46 0,-44 Q-20,-46' : '22,-50 0,-48 Q-22,-50'} -28,-60Z" fill="${h}" ${L}/>` +
        (v === 'NE' ? `<path d="M18,-84 Q26,-74 24,-62" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="3" stroke-linecap="round"/>` : '');
    }
    const s = v === 'S' ? 0 : v === 'SE' ? 5 : 9;
    if (l.hairStyle === 'crop') {
      return `<path d="M-29,-62 Q-33,-96 ${s - 2},-97 Q31,-96 29,-64 Q26,-74 ${16 + s},-76 Q${4 + s},-70 ${-10 + s},-64 Q-14,-72 -20,-72 Q-26,-68 -26,-60Z" fill="${h}" ${L}/>
<path d="M${-14 + s},-88 Q${2 + s},-92 ${18 + s},-84" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="2.6" stroke-linecap="round"/>`;
    }
    if (l.hairStyle === 'long' || l.hairStyle === 'longSwept') {
      return `<path d="M-29,-58 Q-33,-97 ${s},-97 Q33,-97 29,-58 Q27,-70 ${18 + s},-76 Q${6 + s},-68 ${-8 + s},-78 Q-20,-72 -24,-58Z" fill="${h}" ${L}/>
<path d="M-29,-60 Q-31,-46 -27,-36 L-22,-38 Q-25,-50 -23,-60Z" fill="${h}" ${L}/>${v === 'S' ? `<path d="M29,-60 Q31,-46 27,-36 L22,-38 Q25,-50 23,-60Z" fill="${h}" ${L}/>` : ''}`;
    }
    return `<path d="M-29,-62 Q-32,-96 0,-96 Q32,-96 29,-62 Q24,-76 10,-74 Q0,-80 -10,-74 Q-24,-76 -29,-62Z" fill="${h}" ${L}/>`;
  }
  function face(l, v) {
    if (v === 'N' || v === 'NE') return '';
    const s = v === 'S' ? 0 : v === 'SE' ? 6 : 11;
    const e1 = -10 + s, e2 = 10 + s * 0.8;
    const side = v === 'E';
    const eyes = side
      ? `<ellipse cx="${e2}" cy="-63" rx="3.4" ry="4.8" fill="#2a2230"/><circle cx="${e2 + 1.2}" cy="-65" r="1.4" fill="#fff"/>`
      : `<ellipse cx="${e1}" cy="-63" rx="3.6" ry="5" fill="#2a2230"/><ellipse cx="${e2}" cy="-63" rx="3.6" ry="5" fill="#2a2230"/><circle cx="${e1 + 1.2}" cy="-65" r="1.5" fill="#fff"/><circle cx="${e2 + 1.2}" cy="-65" r="1.5" fill="#fff"/>`;
    const joy = side
      ? `<path d="M${e2 - 4},-62 Q${e2},-67 ${e2 + 4},-62" fill="none" stroke="#2a2230" stroke-width="2.2" stroke-linecap="round"/>`
      : `<path d="M${e1 - 4},-62 Q${e1},-67 ${e1 + 4},-62 M${e2 - 4},-62 Q${e2},-67 ${e2 + 4},-62" fill="none" stroke="#2a2230" stroke-width="2.2" stroke-linecap="round"/>`;
    const blush = side ? `<ellipse cx="${e2 + 2}" cy="-54" rx="5" ry="3" fill="#ff8f9f" opacity=".5" class="blush"/>` : `<ellipse cx="${e1 - 4}" cy="-54" rx="5" ry="3" fill="#ff8f9f" opacity=".5" class="blush"/><ellipse cx="${e2 + 4}" cy="-54" rx="5" ry="3" fill="#ff8f9f" opacity=".5" class="blush"/>`;
    const mx = side ? e2 - 3 : (e1 + e2) / 2;
    const mouth = l.braces
      ? `<path d="M${mx - 4},-53 Q${mx},-46 ${mx + 4},-53Z" fill="#fff" stroke="${LINE}" stroke-width="1.6"/><path d="M${mx - 3},-51 H${mx + 3}" stroke="#8d97ad" stroke-width="1.2"/>`
      : `<path d="M${mx - 3},-52 Q${mx},-49 ${mx + 3},-52" fill="none" stroke="${LINE}" stroke-width="2" stroke-linecap="round"/>`;
    let glasses = '';
    if (l.glasses === 'rect') {
      glasses = side
        ? `<rect x="${e2 - 6}" y="-68" width="12" height="9" rx="2.5" fill="#b9d4ff" fill-opacity=".2" stroke="#2a2230" stroke-width="1.8"/><path d="M${e2 - 6},-64 L${e2 - 17},-66" stroke="#2a2230" stroke-width="1.8"/>`
        : `<g fill="#b9d4ff" fill-opacity=".2" stroke="#2a2230" stroke-width="1.8"><rect x="${e1 - 7}" y="-68" width="13" height="10" rx="2.6"/><rect x="${e2 - 6}" y="-68" width="13" height="10" rx="2.6"/></g><path d="M${e1 + 6},-64 Q${(e1 + e2) / 2},-66 ${e2 - 6},-64" fill="none" stroke="#2a2230" stroke-width="1.6"/>`;
    } else if (l.glasses === 'clear') {
      glasses = side
        ? `<circle cx="${e2}" cy="-63" r="7" fill="#fff" fill-opacity=".14" stroke="#efe3dd" stroke-width="2.4"/><circle cx="${e2}" cy="-63" r="8.2" fill="none" stroke="#a894a8" stroke-width=".9"/>`
        : `<g fill="#fff" fill-opacity=".14" stroke="#efe3dd" stroke-width="2.4"><circle cx="${e1}" cy="-63" r="7"/><circle cx="${e2}" cy="-63" r="7"/></g><g fill="none" stroke="#a894a8" stroke-width=".9"><circle cx="${e1}" cy="-63" r="8.2"/><circle cx="${e2}" cy="-63" r="8.2"/></g><path d="M${e1 + 7},-63 Q${(e1 + e2) / 2},-65 ${e2 - 7},-63" fill="none" stroke="#e8dcd6" stroke-width="2"/>`;
    }
    return `${blush}<g class="eyes">${eyes}</g><g class="eyes-joy">${joy}</g>${mouth}${glasses}`;
  }
  function body(l, v) {
    const top = paint(l.top), back = v === 'N' || v === 'NE', side = v === 'E';
    const w = side ? 12 : 15;
    const legs = side
      ? `<g class="legA"><rect x="-6" y="-17" width="9" height="15" rx="4.5" fill="${l.bottomStyle === 'skirt' ? l.skin : l.bottom}" ${L}/><ellipse cx="0" cy="-2" rx="7" ry="4" fill="${l.shoes}" ${L}/></g>
<g class="legB"><rect x="-1" y="-17" width="9" height="15" rx="4.5" fill="${l.bottomStyle === 'skirt' ? l.skin : l.bottom}" ${L}/><ellipse cx="5" cy="-2" rx="7" ry="4" fill="${l.shoes}" ${L}/></g>`
      : `<g class="legA"><rect x="-12" y="-17" width="10" height="15" rx="5" fill="${l.bottomStyle === 'skirt' ? l.skin : l.bottom}" ${L}/><ellipse cx="-7" cy="-2" rx="7" ry="4" fill="${l.shoes}" ${L}/></g>
<g class="legB"><rect x="2" y="-17" width="10" height="15" rx="5" fill="${l.bottomStyle === 'skirt' ? l.skin : l.bottom}" ${L}/><ellipse cx="7" cy="-2" rx="7" ry="4" fill="${l.shoes}" ${L}/></g>`;
    const torso = `<path d="M${-w},-14 Q${-w - 2},-38 0,-40 Q${w + 2},-38 ${w},-14Z" fill="${top}" ${L}/>` +
      (l.inner && !back ? `<path d="M-5,-39 L5,-39 L6,-15 L-6,-15Z" fill="${l.inner}"/>` : '') +
      (l.bottomStyle === 'skirt' ? `<path class="skirt" d="M${-w + 1},-20 L${w - 1},-20 L${w + 5},-8 Q0,-4 ${-w - 5},-8Z" fill="${l.bottom}" ${L}/>` : '') +
      (l.bottomStyle !== 'skirt' ? `<path d="M${-w},-16 H${w}" stroke="${l.bottom}" stroke-width="4"/>` : '');
    const arm = (x, cls) => `<g transform="translate(${x},-36)"><g class="${cls}"><path d="M0,0 V14" stroke="${LINE}" stroke-width="10" stroke-linecap="round"/><path d="M0,0 V14" stroke="${top}" stroke-width="6.2" stroke-linecap="round"/><circle cy="17" r="4.6" fill="${l.skin}" ${L}/></g></g>`;
    const arms = side ? arm(2, 'armA') : arm(-w - 1, 'armA') + arm(w + 1, 'armB');
    return `${legs}<g class="br">${torso}${arms}</g>`;
  }
  function head(l, v) {
    const back = v === 'N' || v === 'NE';
    return `<g class="headg">${hairBack(l, v)}<ellipse cx="0" cy="-66" rx="${l.face === 'round' ? 29 : 27}" ry="27" fill="${l.skin}" ${L}/>${back ? '' : face(l, v)}${hairFront(l, v)}${acc(l, v)}</g>`;
  }
  // Accessories bought at Bloom Boutique, drawn on the head.
  function acc(l, v) {
    if (!l.acc) return '';
    const c = l.accColor || '#f7a8c4', back = v === 'N' || v === 'NE';
    if (l.acc === 'bow') return `<g transform="translate(${back ? -18 : 18},-90)"><path d="M0,0 L-10,-7 L-10,7Z M0,0 L10,-7 L10,7Z" fill="${c}" ${L}/><circle r="3.4" fill="${c}" ${L}/></g>`;
    if (l.acc === 'cap') return `<path d="M-29,-76 Q-27,-103 0,-103 Q27,-103 29,-76Z" fill="${c}" ${L}/>${back ? '' : `<path d="M-6,-77 Q16,-79 40,-74 Q22,-70 -4,-73Z" fill="${shade(c, -0.12)}" ${L}/>`}<circle cy="-102" r="3" fill="${shade(c, -0.15)}"/>`;
    if (l.acc === 'beanie') return `<path d="M-30,-74 Q-29,-107 0,-107 Q29,-107 30,-74Z" fill="${c}" ${L}/><rect x="-31" y="-80" width="62" height="10" rx="5" fill="${shade(c, -0.1)}" ${L}/><circle cy="-109" r="6" fill="${shade(c, 0.1)}" ${L}/>`;
    if (l.acc === 'flower') return `<g transform="translate(${back ? 20 : -20},-88)">${[0, 72, 144, 216, 288].map(a => `<circle cx="${(Math.cos(a * Math.PI / 180) * 4).toFixed(1)}" cy="${(Math.sin(a * Math.PI / 180) * 4).toFixed(1)}" r="3.6" fill="${c}" ${L}/>`).join('')}<circle r="2.4" fill="#ffd27f"/></g>`;
    if (l.acc === 'crown') return [-24, -14, -4, 6, 16, 25].map((x, i) => `<circle cx="${x}" cy="${-86 - Math.sin((x + 26) / 52 * Math.PI) * 10}" r="4" fill="${i % 2 ? c : '#fff6c9'}" ${L}/>`).join('') + `<path d="M-26,-86 Q0,-104 26,-86" fill="none" stroke="#8ccf9e" stroke-width="1.6"/>`;
    if (l.acc === 'heart') return `<path transform="translate(${back ? -20 : 20},-84)" d="M0,4 l-6,-6 a3.8,3.8 0 0 1 6,-5 a3.8,3.8 0 0 1 6,5z" fill="${c}" ${L}/>`;
    return '';
  }
  // The full character in one view. Back views draw the head over the body; long hair goes behind the body when facing us.
  function chibi(l, v) {
    const back = v === 'N' || v === 'NE';
    const hb = !back ? hairBack(l, v) : '';
    const hd = `<g class="headg"><ellipse cx="0" cy="-66" rx="${l.face === 'round' ? 29 : 27}" ry="27" fill="${l.skin}" ${L}/>${back ? '' : face(l, v)}${hairFront(l, v)}${acc(l, v)}</g>`;
    return `<g class="person"><g class="bob">${hb}${body(l, v)}${back ? hairBack(l, v) : ''}${hd}</g></g>`;
  }
  // Just a sleepy head for the pillow.
  function sleepyHead(l) {
    return `<g>${hairBack(l, 'S')}<ellipse cx="0" cy="-66" rx="${l.face === 'round' ? 29 : 27}" ry="27" fill="${l.skin}" ${L}/>
<path d="M-14,-62 Q-10,-58 -6,-62 M6,-62 Q10,-58 14,-62" fill="none" stroke="#2a2230" stroke-width="2.2" stroke-linecap="round"/>
<ellipse cx="-15" cy="-54" rx="5" ry="3" fill="#ff8f9f" opacity=".55"/><ellipse cx="15" cy="-54" rx="5" ry="3" fill="#ff8f9f" opacity=".55"/>${hairFront(l, 'S')}</g>`;
  }
  // Round portrait for the HUD.
  function portrait(l) {
    return `<svg viewBox="-34 -100 68 68" aria-hidden="true"><circle cx="0" cy="-66" r="33" fill="#fff6e6"/>${head(l, 'S')}</svg>`;
  }

  // Direction from a screen-space vector: one of 8 views.
  function viewFor(dx, dy, prev) {
    if (Math.abs(dx) < 1e-3 && Math.abs(dy) < 1e-3) return prev || { v: 'S', flip: 1 };
    const a = Math.atan2(dy, dx) * 180 / Math.PI; // 0 = right, 90 = down
    const s = Math.round(((a + 360) % 360) / 45) % 8;
    return [{ v: 'E', flip: 1 }, { v: 'SE', flip: 1 }, { v: 'S', flip: 1 }, { v: 'SE', flip: -1 }, { v: 'E', flip: -1 }, { v: 'NE', flip: -1 }, { v: 'N', flip: 1 }, { v: 'NE', flip: 1 }][s];
  }

  return { TW, TH, P, pt, toWorld, shade, poly, box, flat, ellipseAt, shadowAt, chibi, sleepyHead, portrait, viewFor, esc, OUT };
})();
