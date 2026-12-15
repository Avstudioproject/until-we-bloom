// Artwork for the shared home: cottage, yard, furniture, garden, mailbox and props.
// Floor items are drawn with their origin on the floor line; wall items around their centre.
window.UWB = window.UWB || {};

(() => {
  const A = UWB.art, LINE = A.LINE;
  const L = `stroke="${LINE}" stroke-width="2.5" stroke-linejoin="round"`;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function sun(x, y) {
    return `<circle cx="${x}" cy="${y}" r="70" fill="#fff1c9" opacity=".3"/><circle cx="${x}" cy="${y}" r="44" fill="#fff1c9"/>
<g class="sunface"><path d="M${x - 18},${y - 4} q6,-6 12,0 M${x + 6},${y - 4} q6,-6 12,0" fill="none" stroke="#e0a25c" stroke-width="2.6" stroke-linecap="round"/>
<path d="M${x - 7},${y + 8} q7,6 14,0" fill="none" stroke="#e0a25c" stroke-width="2.6" stroke-linecap="round"/>
<ellipse cx="${x - 20}" cy="${y + 6}" rx="6" ry="3.5" fill="#ffb3a7" opacity=".6"/><ellipse cx="${x + 20}" cy="${y + 6}" rx="6" ry="3.5" fill="#ffb3a7" opacity=".6"/></g>`;
  }

  function fence(x0, x1) {
    let posts = '';
    for (let x = x0; x <= x1; x += 44) posts += `<rect x="${x - 5}" y="338" width="10" height="54" rx="4" fill="#fff8f4" ${L}/>`;
    return `<rect x="${x0}" y="352" width="${x1 - x0}" height="7" rx="3" fill="#fff8f4" ${L}/><rect x="${x0}" y="372" width="${x1 - x0}" height="7" rx="3" fill="#fff8f4" ${L}/>${posts}`;
  }

  function tree(x) {
    return `<g transform="translate(${x},392)">
  <path d="M-12,0 Q-8,-70 -6,-120 L8,-120 Q10,-70 14,0Z" fill="#c79bb0" ${L}/>
  <path d="M-40,-150 L-40,-60 M-4,-150 L-4,-60" stroke="${LINE}" stroke-width="2"/>
  <rect x="-48" y="-62" width="52" height="9" rx="4" fill="#f7a8c4" ${L}/>
  <circle cx="0" cy="-170" r="62" fill="#f7a8c4" ${L}/>
  <path d="M10,-110 A62,62 0 0 0 62,-170 A80,80 0 0 1 10,-110Z" fill="#e88fb2"/>
  <circle cx="-26" cy="-196" r="12" fill="#fff" opacity=".45"/>
</g>`;
  }

  // Where everything sits in the 2300-wide home: three rooms side by side, then the backyard.
  const HOME = {
    WORLD: 2300, DOOR: 1500,
    rooms: [
      { id: 'bedroom', name: 'Bedroom', x0: 0, x1: 500 },
      { id: 'living', name: 'Living room', x0: 500, x1: 1000 },
      { id: 'kitchen', name: 'Kitchen', x0: 1000, x1: 1500 },
      { id: 'yard', name: 'Backyard', x0: 1500, x1: 2300 }
    ],
    TABLE_X: 835, OVEN_X: 1240, FRIDGE_X: 1415,
    JAR_X: 1554, BOWL_X: 1594, SIGN_X: 1646, GARDEN_X: 1672, BALL_HOME: 2140, MAIL_X: 2230, NAP_X: 640
  };

  function windowAt(x, y, w, h) {
    return `<g transform="translate(${x},${y})">
  <rect width="${w}" height="${h}" rx="10" fill="url(#winSky)" ${L}/>
  <circle cx="${w * 0.7}" cy="${h * 0.34}" r="11" fill="#fff1c9"/>
  <path d="M${w / 2},0 V${h} M0,${h / 2} H${w}" stroke="${LINE}" stroke-width="2.5"/>
  <rect x="-8" y="${h - 2}" width="${w + 16}" height="10" rx="4" fill="#fff3e8" ${L}/>
  <path d="M-6,-6 Q14,${h * 0.4} 4,${h + 4} L-14,${h + 4} Q-14,${h * 0.4} -14,-6Z" fill="#f7a8c4" ${L}/>
  <path d="M${w + 6},-6 Q${w - 14},${h * 0.4} ${w - 4},${h + 4} L${w + 14},${h + 4} Q${w + 14},${h * 0.4} ${w + 14},-6Z" fill="#f7a8c4" ${L}/>
</g>`;
  }
  function plaque(x, y, text, w) {
    return `<g transform="translate(${x},${y})"><path d="M${-w / 2 + 14},-14 L-8,-24 M${w / 2 - 14},-14 L8,-24" stroke="${LINE}" stroke-width="2"/>
<rect x="${-w / 2}" y="-14" width="${w}" height="28" rx="8" fill="#e8c39e" ${L}/>
<text y="6" text-anchor="middle" font-family="Fredoka, Nunito, sans-serif" font-weight="600" font-size="15" fill="#5b4a6e">${esc(text)}</text></g>`;
  }
  function doorway(x) {
    return `<rect x="${x - 13}" y="106" width="26" height="92" fill="#fff3e8" ${L}/>
<rect x="${x - 21}" y="194" width="10" height="198" fill="#e3d6f7" ${L}/><rect x="${x + 11}" y="194" width="10" height="198" fill="#e3d6f7" ${L}/>
<path d="M${x - 21},196 Q${x},176 ${x + 21},196" fill="none" stroke="${LINE}" stroke-width="2.5"/>`;
  }
  function kitchen() {
    const doors = [1040, 1100, 1160].map(x => `<rect x="${x}" y="330" width="54" height="56" rx="5" fill="#bfe8d6" ${L}/><circle cx="${x + 46}" cy="358" r="3" fill="#fff8f4" stroke="${LINE}" stroke-width="1.5"/>`).join('');
    const upper = [1040, 1110, 1180, 1250].map(x => `<rect x="${x}" y="150" width="62" height="64" rx="6" fill="#d6f3e6" ${L}/><circle cx="${x + 31}" cy="200" r="3" fill="#fff8f4" stroke="${LINE}" stroke-width="1.5"/>`).join('');
    return `${upper}
<rect x="1030" y="322" width="300" height="70" fill="#a8e6cf" ${L}/>${doors}
<rect x="1024" y="312" width="312" height="12" rx="4" fill="#fff8f4" ${L}/>
<path d="M1070,312 Q1070,290 1084,290 Q1096,290 1096,300" fill="none" stroke="${LINE}" stroke-width="4" stroke-linecap="round"/>
<path d="M1070,312 Q1070,290 1084,290 Q1096,290 1096,300" fill="none" stroke="#e3d6f7" stroke-width="2" stroke-linecap="round"/>
<rect x="1056" y="312" width="44" height="6" rx="3" fill="#bfe3f5" ${L}/>
<g transform="translate(${HOME.OVEN_X},0)" data-tap="oven">
  <rect x="-40" y="326" width="80" height="62" rx="6" fill="#fff8f4" ${L}/>
  <rect x="-30" y="340" width="60" height="38" rx="6" fill="#3a2e4a"/><rect class="oven-glow" x="-30" y="340" width="60" height="38" rx="6" fill="#ffb36b" opacity="0"/>
  <rect x="-30" y="340" width="60" height="38" rx="6" fill="none" ${L}/>
  <path d="M-18,334 H18" stroke="${LINE}" stroke-width="3" stroke-linecap="round"/>
  <ellipse cx="-18" cy="309" rx="13" ry="3.5" fill="#5b4a6e"/><ellipse cx="18" cy="309" rx="13" ry="3.5" fill="#5b4a6e"/>
</g>
<g transform="translate(${HOME.FRIDGE_X},0)" data-tap="fridge">
  <rect x="-44" y="168" width="88" height="224" rx="12" fill="#b8e6f0" ${L}/>
  <path d="M-44,240 H44" stroke="${LINE}" stroke-width="2.5"/>
  <rect x="30" y="190" width="6" height="34" rx="3" fill="#fff8f4" ${L}/><rect x="30" y="252" width="6" height="50" rx="3" fill="#fff8f4" ${L}/>
</g>`;
  }

  // The whole home behind the characters: bedroom, living room and kitchen, then the backyard.
  function homeBackground(sign) {
    const planks = (x0, x1) => Array.from({ length: Math.floor((x1 - x0) / 60) }, (_, i) => `<path d="M${x0 + 30 + i * 60},392 V450" stroke="#d9b08a" stroke-width="2"/>`).join('');
    const roof = (r, c) => `<path d="M${r.x0 - 14},116 L${(r.x0 + r.x1) / 2},28 L${r.x1 + 14},116Z" fill="${c}" ${L}/><path d="M${r.x0 + 120},92 Q${r.x0 + 160},84 ${r.x0 + 200},92 M${r.x1 - 200},92 Q${r.x1 - 160},84 ${r.x1 - 120},92" fill="none" stroke="#ffffff" stroke-opacity=".35" stroke-width="3" stroke-linecap="round"/>`;
    const [bed, liv, kit] = HOME.rooms;
    return `<defs>
  <linearGradient id="skyHome" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9a7e8"/><stop offset=".6" stop-color="#f7c3d2"/><stop offset="1" stop-color="#ffe0b5"/></linearGradient>
  <linearGradient id="winSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9a7e8"/><stop offset="1" stop-color="#ffe0b5"/></linearGradient>
  <pattern id="wallpaper" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#fdeef2"/><circle cx="10" cy="10" r="3" fill="#f7c3d2"/><circle cx="30" cy="30" r="3" fill="#e3d6f7"/></pattern>
  <pattern id="wpBed" width="44" height="44" patternUnits="userSpaceOnUse"><rect width="44" height="44" fill="#f1ebfd"/><path d="M11,6 l2,5 5,2 -5,2 -2,5 -2,-5 -5,-2 5,-2z" fill="#d9cbf7"/><circle cx="33" cy="32" r="2.4" fill="#f7c3d2"/></pattern>
  <pattern id="wpKitchen" width="32" height="32" patternUnits="userSpaceOnUse"><rect width="32" height="32" fill="#eefaf4"/><path d="M0,0 H32 M0,0 V32" stroke="#d3efe2" stroke-width="2"/></pattern>
  <pattern id="tiles" width="36" height="36" patternUnits="userSpaceOnUse"><rect width="36" height="36" fill="#fff8f4"/><rect width="18" height="18" fill="#ffd6e0"/><rect x="18" y="18" width="18" height="18" fill="#ffd6e0"/></pattern>
</defs>
<rect width="${HOME.WORLD}" height="450" fill="url(#skyHome)"/>
${sun(2020, 92)}
${A.cloud(1670, 80, 1, .9)}${A.cloud(2150, 160, .8, .75)}${A.cloud(300, 40, .7, .6)}
<path d="M1500,300 Q1620,250 1760,285 Q1900,315 2020,272 Q2160,236 2300,280 V450 H1500Z" fill="#e3c6ec"/>
<path d="M1500,338 Q1680,300 1860,330 Q2060,356 2300,318 V450 H1500Z" fill="#c4ecda"/>
<rect x="1500" y="378" width="800" height="72" fill="#a8e6cf"/>
<path d="M1500,432 Q1920,416 2300,432 V450 H1500Z" fill="#8fd9bd"/>
${fence(1550, 2290)}
${tree(2285)}
<ellipse cx="1550" cy="398" rx="30" ry="6" fill="#f7a8c4" opacity=".8"/>

<rect x="1290" y="22" width="34" height="80" fill="#e3c6ec" ${L}/>
${roof(kit, '#a8e6cf')}${roof(liv, '#f7a8c4')}${roof(bed, '#c7b3f0')}
<rect x="20" y="112" width="480" height="280" fill="url(#wpBed)"/>
<rect x="500" y="112" width="500" height="280" fill="url(#wallpaper)"/>
<rect x="1000" y="112" width="488" height="280" fill="url(#wpKitchen)"/>
<rect x="20" y="318" width="480" height="74" fill="#e6dcfa"/><rect x="500" y="318" width="500" height="74" fill="#f6d6df"/><rect x="1000" y="318" width="488" height="74" fill="#d9f2e6"/>
<path d="M20,318 H1488" stroke="#e8b9c8" stroke-width="5"/>
${windowAt(150, 150, 110, 100)}${windowAt(780, 150, 110, 100)}
${plaque(370, 128, bed.name, 104)}${plaque(640, 128, sign, 128)}${plaque(1380, 128, kit.name, 92)}
${kitchen()}
<rect x="0" y="106" width="22" height="286" fill="#fff3e8" ${L}/>
${doorway(500)}${doorway(1000)}
<rect x="1480" y="106" width="26" height="92" fill="#fff3e8" ${L}/>
<rect x="1472" y="194" width="10" height="198" fill="#e3c6ec" ${L}/>
<rect x="1504" y="194" width="10" height="198" fill="#e3c6ec" ${L}/>
<path d="M1514,200 L1538,212 L1538,384 L1514,392Z" fill="#f7a8c4" ${L}/>
<circle cx="1532" cy="300" r="3.5" fill="#ffe9a8" stroke="${LINE}" stroke-width="1.5"/>
<rect x="0" y="392" width="1000" height="58" fill="#ecc9a6"/>
${planks(0, 1000)}
<rect x="1000" y="392" width="514" height="58" fill="url(#tiles)"/>
<path d="M0,421 H1000" stroke="#d9b08a" stroke-width="2"/>
<path d="M1000,392 V450" stroke="${LINE}" stroke-width="2" opacity=".35"/>
<rect x="20" y="386" width="1468" height="8" fill="#fff3e8"/>
<ellipse cx="250" cy="420" rx="140" ry="16" fill="#d9cbf7" opacity=".7"/>
<ellipse cx="700" cy="420" rx="150" ry="18" fill="#c7b3f0" opacity=".55"/>
<ellipse cx="700" cy="420" rx="120" ry="12" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="6 8" opacity=".7"/>`;
  }

  // A plate of fresh cookies with little heart-shaped steam.
  function cookies(n) {
    const c = Array.from({ length: n }, (_, i) => `<g transform="translate(${-16 + i * 11},${-6 - (i % 2) * 4})"><circle r="7" fill="#e8b878" stroke="${LINE}" stroke-width="1.6"/><circle cx="-2" cy="-1" r="1.4" fill="#7a4a2a"/><circle cx="2.5" cy="2" r="1.4" fill="#7a4a2a"/></g>`).join('');
    const steam = n ? [-10, 4, 16].map((x, i) => `<g transform="translate(${x},-18)"><path class="steam" style="animation-delay:${i * 0.5}s" d="M0,4 l-4,-4 a2.5,2.5 0 0 1 4,-3 a2.5,2.5 0 0 1 4,3z" fill="#ffc6d3" opacity=".9"/></g>`).join('') : '';
    return `<ellipse cx="0" cy="0" rx="26" ry="6" fill="#fff8f4" ${L}/>${c}${steam}`;
  }

  // Little notes stuck to the fridge with heart magnets.
  function fridgeNotes(notes) {
    const cols = ['#fff1a8', '#ffd6e0', '#d6ecff', '#e3d6f7', '#d9f2e6', '#ffe3c2'];
    return notes.slice(-6).map((n, i) => {
      const x = -28 + (i % 2) * 30, y = 256 + Math.floor(i / 2) * 42 - (i < 2 ? 0 : 0), r = (i % 3 - 1) * 5;
      return `<g transform="translate(${x},${y}) rotate(${r})"><rect x="-14" y="-12" width="28" height="30" rx="3" fill="${cols[i % 6]}" stroke="${LINE}" stroke-width="1.6"/>
<path d="M-6,-2 H6 M-6,4 H6 M-6,10 H2" stroke="#8f7fb0" stroke-width="1.5" stroke-linecap="round"/><circle cy="-12" r="4" fill="#ff8fa3" stroke="${LINE}" stroke-width="1.4"/></g>`;
    }).join('');
  }

  // ---------- furniture ----------
  const furniture = {
    mattress: () => `<rect x="-66" y="-26" width="132" height="24" rx="10" fill="#fff8f4" ${L}/>
<path d="M-66,-14 Q-20,-6 20,-16 Q46,-22 66,-12 V-6 Q66,-2 60,-2 H-60 Q-66,-2 -66,-8Z" fill="#c7b3f0" ${L}/>
<rect x="-60" y="-42" width="40" height="20" rx="9" fill="#ffffff" ${L}/>
<rect x="-18" y="-42" width="40" height="20" rx="9" fill="#ffe3ec" ${L}/>
<path d="M2,-32 l-4,-4 a2.6,2.6 0 0 1 4,-3 a2.6,2.6 0 0 1 4,3z" fill="#ff8fa3"/>`,
    pot: () => `<path d="M0,-22 Q-2,-40 0,-56" fill="none" stroke="#6fbf9f" stroke-width="3.5" stroke-linecap="round"/>
<path d="M-1,-34 Q-14,-40 -16,-30 Q-7,-27 -1,-34Z" fill="#8fd9bd" ${L}/>
<g transform="translate(0,-60)">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-6" rx="4.5" ry="7" transform="rotate(${a})" fill="#f7a8c4" stroke="${LINE}" stroke-width="1.6"/>`).join('')}<circle r="4" fill="#ffe9a8" stroke="${LINE}" stroke-width="1.6"/></g>
<path d="M-14,-24 L14,-24 L10,0 L-10,0Z" fill="#f2a7a0" ${L}/><rect x="-16" y="-28" width="32" height="7" rx="3" fill="#f7bdb6" ${L}/>`,
    couch: () => `<rect x="-62" y="-62" width="124" height="42" rx="16" fill="#c7b3f0" ${L}/>
<rect x="-52" y="-34" width="104" height="22" rx="8" fill="#d9cbf7" ${L}/>
<rect x="-72" y="-40" width="22" height="34" rx="9" fill="#b39ee6" ${L}/><rect x="50" y="-40" width="22" height="34" rx="9" fill="#b39ee6" ${L}/>
<rect x="-62" y="-14" width="124" height="12" rx="4" fill="#b39ee6" ${L}/>
<rect x="-56" y="-3" width="7" height="5" fill="${LINE}"/><rect x="49" y="-3" width="7" height="5" fill="${LINE}"/>
<rect x="-44" y="-58" width="26" height="22" rx="6" fill="#f7a8c4" ${L} transform="rotate(-10 -31 -47)"/>
<path d="M34,-34 l-12,-12 a7,7 0 0 1 12,-9 a7,7 0 0 1 12,9z" fill="#ff8fa3" ${L}/>`,
    lamp: () => `<ellipse cx="0" cy="-118" rx="44" ry="30" fill="#fff1c9" opacity=".4"/>
<rect x="-3" y="-120" width="6" height="118" fill="#c79bb0" ${L}/>
<ellipse cx="0" cy="-2" rx="18" ry="5" fill="#c79bb0" ${L}/>
<path d="M-26,-116 L26,-116 L17,-150 L-17,-150Z" fill="#ffe9a8" ${L}/>`,
    plant: () => `<path d="M0,-40 Q-4,-70 -26,-92 M0,-40 Q6,-80 18,-104 M0,-40 Q12,-62 34,-74 M0,-40 Q-14,-56 -36,-60" fill="none" stroke="#6fbf9f" stroke-width="3"/>
<ellipse cx="-26" cy="-94" rx="11" ry="20" transform="rotate(-40 -26 -94)" fill="#8fd9bd" ${L}/>
<ellipse cx="18" cy="-106" rx="11" ry="21" transform="rotate(15 18 -106)" fill="#a8e6cf" ${L}/>
<ellipse cx="36" cy="-76" rx="10" ry="19" transform="rotate(60 36 -76)" fill="#8fd9bd" ${L}/>
<ellipse cx="-38" cy="-62" rx="9" ry="17" transform="rotate(-70 -38 -62)" fill="#a8e6cf" ${L}/>
<path d="M-22,-42 L22,-42 L16,0 L-16,0Z" fill="#f2a7a0" ${L}/>
<rect x="-25" y="-46" width="50" height="9" rx="4" fill="#f7bdb6" ${L}/>`,
    books: () => {
      const cols = ['#f7a8c4', '#9fc8f0', '#ffd27f', '#c7b3f0', '#b8e6a8', '#ff9fb2'];
      const row = (y, n) => Array.from({ length: n }, (_, i) => `<rect x="${-30 + i * 10}" y="${y - 30 + (i % 2) * 4}" width="8" height="${30 - (i % 2) * 4}" rx="2" fill="${cols[(i + y) % 6]}" stroke="${LINE}" stroke-width="1.5"/>`).join('');
      return `<rect x="-38" y="-124" width="76" height="124" rx="6" fill="#d9b0c4" ${L}/>
${row(-86, 6)}${row(-46, 5)}<circle cx="24" cy="-58" r="8" fill="#8fd9bd" ${L}/>
<path d="M-38,-86 H38 M-38,-46 H38" stroke="${LINE}" stroke-width="2.5"/>
<path d="M18,-124 Q14,-140 22,-146 Q30,-138 26,-124" fill="#8fd9bd" ${L}/>`;
    },
    dogbed: () => `<ellipse cx="0" cy="-12" rx="50" ry="16" fill="#f7a8c4" ${L}/>
<ellipse cx="0" cy="-15" rx="36" ry="9" fill="#fff1f4"/>
<path d="M14,-18 h14 m-14,0 a3,3 0 1 1 0,-4 m0,4 a3,3 0 1 0 0,4 m14,-4 a3,3 0 1 0 0,-4 m0,4 a3,3 0 1 1 0,4" fill="#fff" stroke="${LINE}" stroke-width="1.5"/>`,
    frame: () => `<rect x="-32" y="-28" width="64" height="56" rx="6" fill="#c79bb0" ${L}/>
<rect x="-24" y="-20" width="48" height="40" rx="3" fill="#fbe3ea"/>
<path d="M-24,20 Q0,4 24,20Z" fill="#a8e6cf"/>
<circle cx="-9" cy="4" r="8" fill="#f1c7a8"/><path d="M-17,2 Q-17,-7 -9,-7 Q-1,-7 -1,1 Q-6,-3 -12,-2Z" fill="#2a2230"/>
<path d="M2,8 Q1,-7 10,-7 Q18,-7 18,8Z" fill="#5a3a2e"/><circle cx="10" cy="4" r="7.5" fill="#ffd8c2"/><path d="M3,1 Q4,-6 10,-6 Q16,-6 17,1 Q12,-3 3,1Z" fill="#5a3a2e"/>
<path d="M0,-8 l-4,-4 a2.4,2.4 0 0 1 4,-3 a2.4,2.4 0 0 1 4,3z" fill="#ff8fa3"/>`,
    lights: () => {
      const cols = ['#ffd27f', '#f7a8c4', '#9fd8f0', '#c7b3f0', '#b8e6a8'];
      const bulbs = Array.from({ length: 7 }, (_, i) => {
        const x = -60 + i * 20, y = Math.sin(i / 6 * Math.PI) * 18;
        return `<circle class="twinkle" style="animation-delay:${-i * 0.4}s" cx="${x}" cy="${(y + 6).toFixed(1)}" r="5" fill="${cols[i % 5]}" stroke="${LINE}" stroke-width="1.5"/>`;
      }).join('');
      return `<path d="M-66,-4 Q0,40 66,-4" fill="none" stroke="${LINE}" stroke-width="2"/>${bulbs}`;
    },
    clock: () => `<circle r="24" fill="#fff8f4" stroke="#f7a8c4" stroke-width="6"/><circle r="24" fill="none" ${L}/><circle r="28" fill="none" ${L}/>
<path d="M0,-16 V0 L10,6" fill="none" stroke="${LINE}" stroke-width="2.5" stroke-linecap="round"/>
<g fill="${LINE}"><circle cy="-19" r="1.6"/><circle cx="19" r="1.6"/><circle cy="19" r="1.6"/><circle cx="-19" r="1.6"/></g>`,
    shelf: () => `<rect x="-46" y="14" width="92" height="7" rx="3" fill="#e8c39e" ${L}/>
<path d="M-30,14 L-26,-2 L-14,-2 L-10,14Z" fill="#f2a7a0" ${L}/><path d="M-20,-2 Q-30,-20 -22,-26 M-20,-2 Q-12,-22 -6,-22" fill="none" stroke="#6fbf9f" stroke-width="3" stroke-linecap="round"/>
<rect x="2" y="-10" width="18" height="24" rx="3" fill="#c79bb0" ${L}/><path d="M11,4 l-4,-4 a2.4,2.4 0 0 1 4,-3 a2.4,2.4 0 0 1 4,3z" fill="#ff8fa3"/>
<circle cx="34" cy="6" r="8" fill="#9fd8f0" ${L}/>`,
    painting: () => `<rect x="-40" y="-30" width="80" height="60" rx="5" fill="#e8c39e" ${L}/>
<rect x="-32" y="-22" width="64" height="44" fill="url(#winSky)"/>
<circle cx="10" cy="2" r="9" fill="#fff1c9"/>
<path d="M-32,22 Q-14,2 0,14 Q16,0 32,12 V22Z" fill="#c7b3f0"/>`
  };

  function item(id) {
    return furniture[id] ? furniture[id]() : '';
  }

  function emptySlot() {
    return `<g class="empty-slot"><circle r="13" fill="#fff8f4" fill-opacity=".5" stroke="#c79bb0" stroke-width="2" stroke-dasharray="4 4"/><path d="M-6,0H6M0,-6V6" stroke="#c79bb0" stroke-width="2.4" stroke-linecap="round"/></g>`;
  }

  // Little round table under the window, with the memory book and the vase of picked flowers.
  function table(flowers) {
    const stems = (flowers || []).slice(-5).map((c, i, a) => {
      const ang = (i - (a.length - 1) / 2) * 26, r = ang * Math.PI / 180;
      const x = Math.sin(r) * 22, y = -Math.cos(r) * 22;
      return `<path d="M0,0 L${x.toFixed(1)},${y.toFixed(1)}" stroke="#6fbf9f" stroke-width="2.4"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="${c}" stroke="${LINE}" stroke-width="1.6"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.2" fill="#ffe9a8"/>`;
    }).join('');
    return `<rect x="-4" y="-58" width="8" height="56" fill="#d9b08a" ${L}/>
<ellipse cx="0" cy="-2" rx="18" ry="4" fill="#d9b08a" ${L}/>
<ellipse cx="0" cy="-60" rx="44" ry="9" fill="#e8c39e" ${L}/>
<g transform="translate(-20,-66)"><rect x="-14" y="-6" width="28" height="9" rx="2" fill="#f7a8c4" ${L}/><rect x="-12" y="-12" width="24" height="7" rx="2" fill="#c7b3f0" ${L}/><path d="M0,-6 l-3,-3 a1.8,1.8 0 0 1 3,-2 a1.8,1.8 0 0 1 3,2z" fill="#ff8fa3"/></g>
<g transform="translate(16,-68)">${stems}<path d="M-8,0 Q-12,-6 -6,-12 L6,-12 Q12,-6 8,0Z" fill="#9fd8f0" ${L}/></g>`;
  }

  // ---------- garden ----------
  function drop() {
    return `<path d="M0,-9 Q7,0 0,5 Q-7,0 0,-9Z" fill="#9fd8f0" stroke="${LINE}" stroke-width="1.6"/>`;
  }

  function plot(stage, color, wet, thirsty) {
    const soil = `<ellipse cx="0" cy="4" rx="28" ry="9" fill="${wet ? '#9a6e4c' : '#c49a72'}" ${L}/>`;
    let top = '';
    if (stage === 1) top = `<ellipse cx="0" cy="0" rx="12" ry="5" fill="${wet ? '#8a5f40' : '#b38a62'}"/><g fill="#6d4c34"><circle cx="-5" cy="0" r="1.8"/><circle cx="1" cy="-2" r="1.8"/><circle cx="6" cy="1" r="1.8"/></g>`;
    if (stage === 2) top = `<g transform="translate(0,2) scale(.75)">${A.sprout()}</g>`;
    if (stage === 3) top = `<path d="M0,2 Q-3,-20 0,-40" fill="none" stroke="#6fbf9f" stroke-width="4" stroke-linecap="round"/><path d="M-1,-16 Q-16,-22 -18,-12 Q-8,-8 -1,-16Z" fill="#8fd9bd" ${L}/><path d="M1,-24 Q16,-30 18,-20 Q8,-16 1,-24Z" fill="#a8e6cf" ${L}/><ellipse cx="0" cy="-46" rx="7" ry="10" fill="${color}" ${L}/><path d="M-6,-40 Q0,-34 6,-40" fill="none" stroke="#6fbf9f" stroke-width="2.5"/>`;
    if (stage === 4) top = `<g transform="translate(0,3) scale(.95)">${A.flower(color)}</g><g transform="translate(16,-52)" class="twinkle">${A.sparkle('#fff')}</g>`;
    const ask = thirsty ? `<g transform="translate(0,${stage === 3 ? -70 : -44})"><g class="bobble">${drop()}</g></g>` : '';
    return soil + top + ask;
  }

  // ---------- yard props ----------
  function mailbox(flagUp) {
    const flag = flagUp
      ? `<rect x="22" y="-122" width="4" height="34" fill="${LINE}"/><path d="M26,-122 L44,-116 L26,-108Z" fill="#ff8fa3" ${L}/>`
      : `<rect x="22" y="-90" width="26" height="4" fill="${LINE}"/>`;
    return `<rect x="-4" y="-72" width="8" height="72" fill="#c79bb0" ${L}/>
<path d="M-26,-72 V-98 Q-26,-112 -10,-112 H10 Q26,-112 26,-98 V-72Z" fill="#9fc8f0" ${L}/>
<path d="M-26,-98 Q-26,-112 -10,-112 Q-20,-108 -20,-96 V-72 H-26Z" fill="#7fb0e0"/>
<path d="M6,-92 l-5,-5 a3,3 0 0 1 5,-4 a3,3 0 0 1 5,4z" fill="#ff8fa3"/>${flag}`;
  }

  function bowl(full) {
    const kibble = full ? `<g fill="#c0692f" stroke="${LINE}" stroke-width="1"><circle cx="-8" cy="-12" r="3.4"/><circle cx="-1" cy="-14" r="3.4"/><circle cx="6" cy="-12" r="3.4"/><circle cx="2" cy="-10" r="3.4"/><circle cx="11" cy="-10" r="3"/></g>` : '';
    return `${kibble}<path d="M-20,-10 L20,-10 L15,0 L-15,0Z" fill="#f7a8c4" ${L}/><path d="M-6,-5 h12" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`;
  }

  function ball() {
    return `<circle r="7" fill="#e6f28a" stroke="${LINE}" stroke-width="2"/><path d="M-6,-3 Q0,3 6,-3" stroke="#fff" stroke-width="1.6" fill="none"/>`;
  }

  function treat() {
    const c = `fill="#fff3e0" stroke="${LINE}" stroke-width="2"`;
    return `<circle cx="-9" cy="-3" r="3.8" ${c}/><circle cx="-9" cy="3" r="3.8" ${c}/><circle cx="9" cy="-3" r="3.8" ${c}/><circle cx="9" cy="3" r="3.8" ${c}/>
<rect x="-10" y="-3" width="20" height="6" fill="#fff3e0"/><path d="M-8,-3 H8 M-8,3 H8" stroke="${LINE}" stroke-width="2"/>`;
  }
  function jar() {
    return `<rect x="-15" y="-40" width="30" height="40" rx="8" fill="#eaf6ff" fill-opacity=".85" ${L}/>
<g transform="translate(-2,-14) rotate(-20) scale(.7)">${treat()}</g><g transform="translate(3,-24) rotate(25) scale(.7)">${treat()}</g>
<rect x="-17" y="-48" width="34" height="10" rx="4" fill="#f7a8c4" ${L}/>
<rect x="-10" y="-20" width="20" height="10" rx="3" fill="#fff8f4" stroke="${LINE}" stroke-width="1.4"/><path d="M0,-12 l-2.6,-2.6 a1.6,1.6 0 0 1 2.6,-2 a1.6,1.6 0 0 1 2.6,2z" fill="#ff8fa3"/>`;
  }

  Object.assign(A, { HOME, homeBackground, item, emptySlot, table, plot, drop, mailbox, bowl, ball, treat, jar, cookies, fridgeNotes });
})();
