// SVG drawing helpers in the soft pastel cartoon style.
// Every builder returns an SVG string. People are drawn with their origin at the hips,
// dogs at their feet, all facing right.
window.UWB = window.UWB || {};

UWB.art = (() => {
  const LINE = '#5b4a6e';
  const L = `stroke="${LINE}" stroke-width="2.5" stroke-linejoin="round"`;
  const SHADE = 'fill="#3a2e4a" opacity=".14"';
  const paint = c => (c === 'plaid' ? 'url(#plaid)' : c);

  // Bumpy outline for fur: scallops around an ellipse.
  function fluff(cx, cy, rx, ry, n, amp) {
    const pt = (a, k) => [(cx + Math.cos(a) * rx * k).toFixed(1), (cy + Math.sin(a) * ry * k).toFixed(1)];
    let d = `M${pt(0, 1).join(',')}`;
    for (let i = 0; i < n; i++) {
      const a1 = (2 * Math.PI * (i + 0.5)) / n, a2 = (2 * Math.PI * (i + 1)) / n;
      d += ` Q${pt(a1, 1 + amp).join(',')} ${pt(a2, 1).join(',')}`;
    }
    return d + 'Z';
  }

  // ---------- hair ----------
  function hairBack(l) {
    if (l.hairStyle === 'long' || l.hairStyle === 'longSwept') {
      return `<path d="M-39,-8 Q-45,30 -38,64 Q-18,70 3,66 Q24,70 42,64 Q47,30 41,-8Z" fill="${l.hair}" ${L}/>`;
    }
    if (l.hairStyle === 'curly') {
      const puffs = [[-26, -22, 16], [-8, -34, 18], [14, -32, 17], [30, -16, 14], [-34, -4, 12], [35, 2, 11]];
      return `<g class="hair" fill="${l.hair}" ${L}>${puffs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;
    }
    return '';
  }

  function hairFront(l) {
    switch (l.hairStyle) {
      case 'long': // middle part, two curtains framing the face
        return `<path d="M3,-42 Q-30,-44 -39,-4 Q-42,22 -37,44 Q-31,12 -24,-6 Q-12,-26 3,-31Z" fill="${l.hair}" ${L}/>
<path d="M3,-42 Q36,-44 40,-4 Q42,22 38,44 Q33,12 29,-6 Q19,-26 3,-31Z" fill="${l.hair}" ${L}/>`;
      case 'longSwept': // the first version's long hair, side-swept fringe
        return `<path d="M-38,4 Q-42,-42 2,-41 Q42,-40 38,2 Q34,-14 22,-18 Q8,-8 -6,-22 Q-24,-18 -30,8Z" fill="${l.hair}" ${L}/>`;
      case 'crop': // short tapered sides, full top, thick fringe swept across the forehead
        return `<path d="M-40,8 Q-46,-28 -28,-44 Q-8,-58 18,-50 Q44,-42 41,-8 Q38,-17 32,-20 Q22,-26 8,-22 Q-8,-18 -18,-6 Q-20,-14 -27,-15 Q-33,-12 -34,8Z" fill="${l.hair}" ${L}/>
<path d="M-24,-40 Q0,-50 26,-36 M-12,-30 Q6,-38 30,-28" fill="none" stroke="#ffffff" stroke-opacity=".16" stroke-width="2.6" stroke-linecap="round"/>`;
      case 'curly':
        return `<path d="M-33,-10 Q-22,-34 0,-31 Q22,-35 33,-9 Q21,-20 9,-13 Q-1,-25 -12,-13 Q-22,-21 -33,-10Z" fill="${l.hair}" ${L}/>`;
      default: // short
        return `<path d="M-37,-2 Q-41,-44 0,-42 Q41,-44 37,-2 Q33,-20 20,-22 Q12,-14 4,-24 Q-8,-16 -16,-24 Q-28,-20 -37,-2Z" fill="${l.hair}" ${L}/>`;
    }
  }

  // ---------- face ----------
  function glasses(l) {
    if (l.glasses === 'rect') {
      const f = '#2a2230';
      return `<g fill="#b9d4ff" fill-opacity=".22" stroke="${f}" stroke-width="2.2">
<rect x="-20" y="-6" width="22" height="16" rx="4"/><rect x="5" y="-6" width="22" height="16" rx="4"/></g>
<path d="M2,0 Q3.5,-2 5,0 M-20,-1 L-35,-4" fill="none" stroke="${f}" stroke-width="2.2" stroke-linecap="round"/>`;
    }
    if (l.glasses === 'clear') {
      return `<g fill="#ffffff" fill-opacity=".16">
<circle cx="-9" cy="3" r="11" stroke="#f4e9e4" stroke-width="3.4"/><circle cx="16" cy="3" r="11" stroke="#f4e9e4" stroke-width="3.4"/></g>
<g fill="none" stroke="#a894a8" stroke-width="1"><circle cx="-9" cy="3" r="12.6"/><circle cx="16" cy="3" r="12.6"/></g>
<path d="M2,1 Q3.5,-2 5,1 M-20,0 L-36,-3" fill="none" stroke="#e8dcd6" stroke-width="2.6" stroke-linecap="round"/>`;
    }
    return '';
  }

  function mouth(l) {
    if (l.braces) {
      return `<path d="M-4,14 Q4,26 13,14Z" fill="#fff" ${L}/>
<path d="M-1,17.5 H10" stroke="#8d97ad" stroke-width="1.4"/>
<g fill="#8d97ad"><rect x="0.5" y="16.3" width="2" height="2.4" rx=".5"/><rect x="4" y="16.3" width="2" height="2.4" rx=".5"/><rect x="7.5" y="16.3" width="2" height="2.4" rx=".5"/></g>`;
    }
    return `<path d="M-3,16 Q4,22 11,15" fill="none" stroke="${LINE}" stroke-width="2.5" stroke-linecap="round"/>`;
  }

  function ear(l) {
    const hoop = l.earring ? `<circle cx="-37" cy="17" r="4.2" fill="none" stroke="#2a2230" stroke-width="2"/>` : '';
    const x = l.face === 'round' ? -38 : -35;
    return `<ellipse cx="${x}" cy="6" rx="6" ry="8.5" fill="${l.skin}" ${L}/>${hoop}`;
  }

  function face(l) {
    return `<ellipse cx="-16" cy="14" rx="7" ry="4" fill="#ff8f9f" opacity=".55"/><ellipse cx="24" cy="14" rx="7" ry="4" fill="#ff8f9f" opacity=".55"/>
<g class="eyes"><ellipse cx="-9" cy="3" rx="4.6" ry="6.8" fill="#2a2230"/><ellipse cx="16" cy="3" rx="4.6" ry="6.8" fill="#2a2230"/><circle cx="-7.3" cy="0.4" r="1.9" fill="#fff"/><circle cx="17.7" cy="0.4" r="1.9" fill="#fff"/></g>
${l.brows ? `<path d="M-16,-10 Q-9,-13 -3,-10 M9,-10 Q16,-13 22,-10" fill="none" stroke="${l.hair}" stroke-width="2.6" stroke-linecap="round"/>` : ''}
${mouth(l)}${glasses(l)}`;
  }

  function head(l) {
    const earBehindHair = (l.earring || l.hairStyle === 'crop') && !String(l.hairStyle).startsWith('long') ? ear(l) : '';
    const shape = l.face === 'round' ? `<ellipse rx="39" ry="36" fill="${l.skin}" ${L}/>` : `<circle r="36" fill="${l.skin}" ${L}/>`;
    return `${earBehindHair}${shape}${face(l)}${hairFront(l)}`;
  }

  // ---------- body ----------
  function arm(l, x, cls) {
    return `<g transform="translate(${x},-36)"><g class="${cls}"><path d="M0,0 V28" stroke="${LINE}" stroke-width="14" stroke-linecap="round"/><path d="M0,0 V28" stroke="${paint(l.top)}" stroke-width="9" stroke-linecap="round"/><circle cy="33" r="6.5" fill="${l.skin}" ${L}/></g></g>`;
  }

  function leg(l, x, cls) {
    return `<g transform="translate(${x},0)"><g class="${cls}"><rect x="-6" y="-2" width="12" height="38" rx="6" fill="${l.bottomStyle === 'skirt' ? l.skin : l.bottom}" ${L}/><ellipse cx="3" cy="40" rx="10" ry="6" fill="${l.shoes}" ${L}/></g></g>`;
  }

  function torso(l) {
    const w = l.build === 'sturdy' ? 31 : 26;
    const shape = l.build === 'sturdy'
      ? `M-${w},4 Q-${w + 4},-36 -${w - 6},-45 Q0,-52 ${w - 6},-45 Q${w + 4},-36 ${w},4Z`
      : `M-${w},4 Q-${w + 4},-44 0,-48 Q${w + 4},-44 ${w},4Z`;
    let d = `<path d="${shape}" fill="${paint(l.top)}" ${L}/>`;
    if (l.inner) d += `<path d="M-9,-47 Q0,-48 9,-47 L12,4 L-10,4Z" fill="${l.inner}"/><path d="M-9,-47 L-10,4 M9,-47 L12,4" fill="none" ${L}/>`;
    d += `<path d="M${w - 16},-45 Q${w + 2},-40 ${w - 1},2 L${w - 14},2 Q${w - 8},-20 ${w - 16},-45Z" ${SHADE}/>`;
    if (l.buttons) d += `<g fill="#e9e2ef"><circle cx="1" cy="-30" r="1.8"/><circle cx="1" cy="-18" r="1.8"/><circle cx="1" cy="-6" r="1.8"/></g>`;
    if (l.necklace) {
      const beads = [-11, -6, 0, 6, 11].map((x, i) => `<circle cx="${x}" cy="${(-35.5 - (x / 14) ** 2 * 7.5).toFixed(1)}" r="${i === 2 ? 2.6 : 1.8}" fill="${i === 2 ? '#e8c9a0' : '#fff8ec'}" stroke="#7a5a44" stroke-width=".8"/>`).join('');
      d += `<path d="M-14,-43 Q0,-28 14,-43" fill="none" stroke="#7a5a44" stroke-width="1.2"/>${beads}`;
    }
    if (l.bottomStyle === 'skirt') d += `<path d="M-24,-6 L24,-6 L32,16 Q0,24 -32,16Z" fill="${l.bottom}" ${L}/>`;
    return d;
  }

  function person(l) {
    return `<g class="person">
  <g class="bob">
    <g transform="translate(0,-82)">${hairBack(l)}</g>
    ${arm(l, l.build === 'sturdy' ? -24 : -19, 'lg ph')}
    ${leg(l, l.build === 'sturdy' ? -10 : -8, 'lg')}
    ${leg(l, l.build === 'sturdy' ? 10 : 8, 'lg ph')}
    <g class="br">
      ${torso(l)}
      <g transform="translate(0,-82)">${head(l)}</g>
      ${arm(l, l.build === 'sturdy' ? 25 : 20, 'lg')}
    </g>
  </g>
</g>`;
  }

  // ---------- dogs ----------
  function dogLeg(x, fill, cls, paw) {
    return `<g transform="translate(${x},-14)"><g class="${cls}"><rect x="-4.5" y="0" width="10" height="16" rx="5" fill="${fill}" ${L}/>${paw ? `<rect x="-4.5" y="10" width="10" height="6" rx="3" fill="${paw}"/>` : ''}</g></g>`;
  }

  const shade = (hex, k) => { const n = parseInt(String(hex).slice(1), 16); if (isNaN(n)) return hex; const f = c => Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k))); return '#' + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map(v => v.toString(16).padStart(2, '0')).join(''); };
  // Pup gear from Pawprint Pets: an outfit on the back, a bandana or bow tie at the neck, something on the head.
  // g = { outfit, outfitColor, neck, neckColor, head, headColor, collar }
  function dogOutfit(g, ox, oy) {
    if (!g || !g.outfit) return '';
    const c = g.outfitColor || '#f7a8c4', T = `transform="translate(${ox},${oy})"`;
    const coat = `<path d="M-24,-4 Q-24,-20 -2,-20 Q20,-20 24,-6 Q22,6 0,8 Q-20,8 -24,-4Z" fill="${c}" ${L}/>`;
    if (g.outfit === 'sweater') return `<g ${T}>${coat}<path d="M-20,-8 H20 M-21,0 H21" stroke="#fff" stroke-width="2.4" stroke-dasharray="4 3" opacity=".8"/></g>`;
    if (g.outfit === 'hoodie') return `<g ${T}>${coat}<path d="M14,-18 Q26,-22 26,-8" fill="none" stroke="${shade(c, -0.15)}" stroke-width="5" stroke-linecap="round"/><circle cx="-6" cy="-4" r="2" fill="#fff"/></g>`;
    if (g.outfit === 'raincoat') return `<g ${T}>${coat}<path d="M-10,-19 V7 M6,-19 V7" stroke="${shade(c, -0.12)}" stroke-width="1.6"/><circle cx="-2" cy="-8" r="1.8" fill="#fff"/><circle cx="-2" cy="0" r="1.8" fill="#fff"/></g>`;
    if (g.outfit === 'tutu') return `<g ${T}><path d="M-26,0 Q-20,-8 -12,0 Q-6,-8 0,0 Q6,-8 12,0 Q18,-8 26,0 Q20,10 0,10 Q-20,10 -26,0Z" fill="${c}" ${L} opacity=".95"/><path d="M-20,-2 H20" stroke="#fff" stroke-width="2" opacity=".7"/></g>`;
    if (g.outfit === 'cape') return `<g ${T}><path d="M-22,-16 Q0,-24 22,-14 L26,6 Q0,0 -26,8Z" fill="${c}" ${L}/><circle cx="20" cy="-14" r="3" fill="#ffd27f" stroke="${LINE}" stroke-width="1.2"/></g>`;
    return '';
  }
  function dogNeck(g, x, y) {
    if (!g || !g.neck) return '';
    const c = g.neckColor || '#ff8fa3';
    if (g.neck === 'bandana') return `<path d="M${x - 10},${y - 4} L${x + 10},${y} L${x - 1},${y + 12}Z" fill="${c}" ${L}/><circle cx="${x - 2}" cy="${y + 2}" r="1.4" fill="#fff"/><circle cx="${x + 3}" cy="${y + 1}" r="1.2" fill="#fff"/>`;
    if (g.neck === 'bowtie') return `<g transform="translate(${x},${y + 2})"><path d="M0,0 L-9,-6 L-9,6Z M0,0 L9,-6 L9,6Z" fill="${c}" ${L}/><circle r="2.6" fill="${shade(c, -0.12)}"/></g>`;
    if (g.neck === 'bell') return `<g transform="translate(${x},${y + 4})"><circle r="4.4" fill="#ffd27f" ${L}/><path d="M-2,1 H2" stroke="${LINE}" stroke-width="1.4"/></g>`;
    return '';
  }
  function dogHat(g, x, y) {
    if (!g || !g.head) return '';
    const c = g.headColor || '#ff8fa3';
    if (g.head === 'bow') return `<g transform="translate(${x},${y})"><path d="M0,0 L-11,-7 L-11,7Z M0,0 L11,-7 L11,7Z" fill="${c}" ${L}/><circle r="3" fill="${shade(c, -0.15)}"/></g>`;
    if (g.head === 'flowers') return `<g transform="translate(${x},${y})">${[-12, -4, 4, 12].map((dx, i) => `<g transform="translate(${dx},${Math.abs(dx) / 4})">${[0, 72, 144, 216, 288].map(a => `<circle cy="-3" r="2.6" transform="rotate(${a})" fill="${i % 2 ? c : '#fff'}"/>`).join('')}<circle r="1.6" fill="#ffd27f"/></g>`).join('')}</g>`;
    if (g.head === 'party') return `<g transform="translate(${x},${y + 2})"><path d="M-9,0 L0,-24 L9,0Z" fill="${c}" ${L}/><path d="M-5,-8 L5,-10 M-3,-15 L3,-16" stroke="#fff" stroke-width="2"/><circle cy="-25" r="3.4" fill="#ffd27f" stroke="${LINE}" stroke-width="1.2"/></g>`;
    if (g.head === 'beanie') return `<g transform="translate(${x},${y + 4})"><path d="M-15,0 Q-15,-17 0,-17 Q15,-17 15,0Z" fill="${c}" ${L}/><rect x="-16" y="-3" width="32" height="6" rx="3" fill="${shade(c, -0.12)}" stroke="${LINE}" stroke-width="1.4"/><circle cy="-19" r="4" fill="#fff" stroke="${LINE}" stroke-width="1.2"/></g>`;
    if (g.head === 'crown') return `<g transform="translate(${x},${y + 2})"><path d="M-10,0 L-10,-11 L-5,-6 L0,-14 L5,-6 L10,-11 L10,0Z" fill="#ffd27f" ${L}/><circle cy="-4" r="1.8" fill="${c}"/></g>`;
    return '';
  }

  // Short-haired pup: white body, rust head, black muzzle, floppy ears.
  function floppyDog(d) {
    const g = d.gear;
    return `<g class="dog">
  <g class="bob">
    <g transform="translate(-30,-32)"><g class="tail"><path d="M0,0 Q-16,-8 -14,-26" fill="none" stroke="${LINE}" stroke-width="10" stroke-linecap="round"/><path d="M0,0 Q-16,-8 -14,-26" fill="none" stroke="${d.body}" stroke-width="5.5" stroke-linecap="round"/><circle cx="-14" cy="-25" r="3" fill="${d.head}"/></g></g>
    ${dogLeg(-20, d.body, 'dl')}${dogLeg(16, d.body, 'dl ph')}
    <ellipse cx="0" cy="-27" rx="32" ry="17" fill="${d.body}" ${L}/>
    <path d="M-18,-42 Q-4,-46 8,-40 Q0,-30 -16,-32Z" fill="${d.head}" opacity=".9"/>
    ${dogOutfit(g, -2, -28)}
    ${dogLeg(-10, d.body, 'dl ph')}${dogLeg(26, d.body, 'dl')}
    <path d="M18,-40 Q30,-30 40,-36" fill="none" stroke="${(g && g.collar) || d.collar}" stroke-width="6" stroke-linecap="round"/>${dogNeck(g, 30, -34)}
    <circle cx="32" cy="-47" r="19" fill="${d.head}" ${L}/>
    <path d="M38,-62 Q36,-50 40,-40" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>
    <ellipse cx="45" cy="-41" rx="9" ry="7" fill="${d.muzzle}" ${L}/>
    <circle cx="52" cy="-43" r="3.6" fill="#1f1822"/>
    <circle cx="30" cy="-55" r="2.6" fill="${d.brows}"/><circle cx="41" cy="-56" r="2.4" fill="${d.brows}"/>
    <g class="eyes"><ellipse cx="33" cy="-50" rx="3.4" ry="4.5" fill="#2a2230"/><ellipse cx="43" cy="-50" rx="3" ry="4.2" fill="#2a2230"/><circle cx="34.2" cy="-51.8" r="1.2" fill="#fff"/><circle cx="44" cy="-51.6" r="1.1" fill="#fff"/></g>
    <g transform="translate(22,-62)"><g class="ear"><path d="M0,0 Q-16,-2 -14,24 Q-3,24 7,4Z" fill="${d.ears}" ${L}/></g></g>
    ${dogHat(g, 32, -65)}
    ${d.toy ? `<g class="toy"><path d="M44,-35 Q46,-22 36,-16 Q28,-12 30,-4" fill="none" stroke="${LINE}" stroke-width="6" stroke-linecap="round"/><path d="M44,-35 Q46,-22 36,-16 Q28,-12 30,-4" fill="none" stroke="${d.toy}" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="3 2"/><circle cx="30" cy="-4" r="3.6" fill="${d.toy}" ${L}/></g>` : ''}
  </g>
</g>`;
  }

  // Fluffy cream pup: round puffy body, big ruff, tiny ears, curled tail.
  function fluffyDog(d) {
    const g = d.gear;
    return `<g class="dog fluffy">
  <g class="bob">
    <g transform="translate(-20,-44)"><g class="tail"><path d="${fluff(-2, -10, 14, 12, 9, 0.18)}" fill="${d.body}" ${L}/><path d="M-8,-12 Q-2,-18 4,-10" fill="none" stroke="${d.shade}" stroke-width="2.4" stroke-linecap="round"/></g></g>
    ${dogLeg(-16, d.body, 'dl')}${dogLeg(14, d.body, 'dl ph')}
    <path d="${fluff(-2, -30, 30, 20, 14, 0.12)}" fill="${d.body}" ${L}/>
    ${dogOutfit(g, -4, -30)}
    ${dogLeg(-6, d.body, 'dl ph')}${dogLeg(22, d.body, 'dl')}
    <path d="M14,-36 Q26,-28 36,-34" fill="none" stroke="${(g && g.collar) || d.collar}" stroke-width="6" stroke-linecap="round"/>${dogNeck(g, 26, -32)}
    <g transform="translate(20,-60)"><g class="ear"><path d="M-2,4 Q-4,-12 6,-12 Q12,-6 8,4Z" fill="${d.ears}" ${L}/></g></g>
    <g transform="translate(40,-62)"><path d="M-6,4 Q-6,-10 4,-10 Q8,-2 6,6Z" fill="${d.ears}" ${L}/></g>
    <path d="${fluff(30, -46, 21, 19, 13, 0.14)}" fill="${d.body}" ${L}/>
    <ellipse cx="44" cy="-40" rx="9" ry="7" fill="${d.muzzle}"/>
    <circle cx="51" cy="-42" r="3.4" fill="#1f1822"/>
    <path d="M46,-36 Q49,-33 52,-36" fill="none" stroke="${LINE}" stroke-width="1.6" stroke-linecap="round"/>
    <g class="eyes"><ellipse cx="32" cy="-49" rx="2.8" ry="3.4" fill="#2a2230"/><ellipse cx="42" cy="-49" rx="2.6" ry="3.2" fill="#2a2230"/><circle cx="33" cy="-50.4" r="1" fill="#fff"/><circle cx="42.8" cy="-50.2" r="1" fill="#fff"/></g>
    <ellipse cx="26" cy="-41" rx="4.5" ry="2.6" fill="#ff9fb2" opacity=".55"/>
    ${dogHat(g, 32, -64)}
  </g>
</g>`;
  }

  const dog = d => (d.kind === 'fluffy' ? fluffyDog(d) : floppyDog(d));

  // ---------- props ----------
  function letter() {
    return `<g class="letter"><rect x="-14" y="-10" width="28" height="20" rx="3" fill="#fff8f4" ${L}/><path d="M-14,-9 L0,2 L14,-9" fill="none" ${L}/><path d="M0,6 l-4,-4 a2.6,2.6 0 0 1 4,-3 a2.6,2.6 0 0 1 4,3z" fill="#ff8fa3"/></g>`;
  }

  function flower(color) {
    const petals = [0, 72, 144, 216, 288].map(a => {
      const r = a * Math.PI / 180;
      return `<circle cx="${(Math.sin(r) * 10).toFixed(1)}" cy="${(-44 - Math.cos(r) * 10).toFixed(1)}" r="8.5" fill="${color}" ${L}/>`;
    }).join('');
    return `<g class="flower"><path d="M0,0 Q-4,-22 0,-42" fill="none" stroke="#6fbf9f" stroke-width="4" stroke-linecap="round"/><path d="M-1,-20 Q-16,-26 -18,-16 Q-8,-12 -1,-20Z" fill="#8fd9bd" ${L}/>${petals}<circle cy="-44" r="6" fill="#ffe9a8" ${L}/></g>`;
  }

  function sprout() {
    return `<g class="sprout"><path d="M0,0 Q-3,-20 0,-34" fill="none" stroke="#6fbf9f" stroke-width="4" stroke-linecap="round"/><path d="M0,-30 Q-20,-44 -26,-30 Q-12,-22 0,-30Z" fill="#8fd9bd" ${L}/><path d="M0,-34 Q18,-50 26,-36 Q12,-28 0,-34Z" fill="#a8e6cf" ${L}/></g>`;
  }

  function heart() {
    return `<path d="M0,6 l-9,-9 a6,6 0 0 1 9,-8 a6,6 0 0 1 9,8z" fill="#ff8fa3" ${L}/>`;
  }

  function cloud(x, y, s, o) {
    return `<g class="drift" style="animation-duration:${26 + s * 10}s"><g transform="translate(${x},${y}) scale(${s})" fill="#fff8f4" opacity="${o}"><ellipse rx="74" ry="18"/><ellipse cx="34" cy="-14" rx="40" ry="22"/><ellipse cx="-24" cy="-8" rx="30" ry="16"/></g></g>`;
  }

  // Shared patterns (plaid flannel etc.), injected once into the stage <defs>.
  const defs = `<pattern id="plaid" width="14" height="14" patternUnits="userSpaceOnUse">
  <rect width="14" height="14" fill="#a9cdf0"/>
  <rect width="4" height="14" fill="#f4f9ff" opacity=".7"/><rect width="14" height="4" fill="#f4f9ff" opacity=".7"/>
  <rect x="8" width="1.6" height="14" fill="#3d4a6a" opacity=".65"/><rect y="8" width="14" height="1.6" fill="#3d4a6a" opacity=".65"/>
</pattern>`;

  function dayBackground() {
    return `<defs>
  <linearGradient id="skyDay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9a7e8"/><stop offset=".6" stop-color="#f7c3d2"/><stop offset="1" stop-color="#ffe0b5"/></linearGradient>
</defs>
<rect width="800" height="450" fill="url(#skyDay)"/>
<circle cx="640" cy="110" r="70" fill="#fff1c9" opacity=".3"/><circle cx="640" cy="110" r="44" fill="#fff1c9"/>
<g class="sunface"><path d="M622,106 Q628,100 634,106 M646,106 Q652,100 658,106" fill="none" stroke="#e0a25c" stroke-width="2.6" stroke-linecap="round"/>
<path d="M633,118 Q640,124 647,118" fill="none" stroke="#e0a25c" stroke-width="2.6" stroke-linecap="round"/>
<ellipse cx="620" cy="116" rx="6" ry="3.5" fill="#ffb3a7" opacity=".6"/><ellipse cx="660" cy="116" rx="6" ry="3.5" fill="#ffb3a7" opacity=".6"/></g>
${cloud(150, 90, 1, .9)}${cloud(520, 150, .8, .7)}
<path d="M0,300 Q120,250 260,285 Q400,315 520,272 Q660,236 800,280 V450 H0Z" fill="#e3c6ec"/>
<path d="M0,338 Q180,300 360,330 Q560,356 800,318 V450 H0Z" fill="#c4ecda"/>
<rect y="378" width="800" height="72" fill="#a8e6cf"/>
<path d="M0,380 Q400,366 800,380 V392 H0Z" fill="#a8e6cf"/>
<path d="M0,432 Q400,416 800,432 V450 H0Z" fill="#8fd9bd"/>`;
  }

  // ---------- little extras ----------
  function butterfly(color) {
    const wing = (sx) => `<g transform="scale(${sx},1)"><g class="wing"><path d="M0,0 Q10,-16 18,-8 Q16,0 0,0Z" fill="${color}" ${L}/><path d="M0,1 Q12,12 6,14 Q0,10 0,1Z" fill="${color}" ${L}/></g></g>`;
    return `<g class="bfly">${wing(1)}${wing(-1)}<path d="M0,-6 V6" stroke="${LINE}" stroke-width="3" stroke-linecap="round"/><path d="M0,-6 Q-3,-12 -5,-13 M0,-6 Q3,-12 5,-13" fill="none" stroke="${LINE}" stroke-width="1.4" stroke-linecap="round"/></g>`;
  }

  function tuft(x, y, s) {
    return `<path transform="translate(${x},${y}) scale(${s})" d="M-8,0 Q-9,-10 -4,-14 Q-4,-6 -1,0 Q0,-14 4,-18 Q3,-8 3,0 Q6,-8 10,-10 Q8,-4 7,0Z" fill="#7fcdab"/>`;
  }

  function daisy(x, y, s, c) {
    const p = [0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-4" rx="2.6" ry="4" transform="rotate(${a})" fill="${c}"/>`).join('');
    return `<g transform="translate(${x},${y}) scale(${s})">${p}<circle r="2.4" fill="#ffd27f"/></g>`;
  }

  function petal(c) {
    return `<ellipse rx="4" ry="6" fill="${c}" opacity=".9"/>`;
  }

  function paw() {
    return `<g fill="#6fbf9f" opacity=".55"><ellipse cx="0" cy="2" rx="3.6" ry="3"/><circle cx="-3.6" cy="-2.6" r="1.4"/><circle cx="0" cy="-4" r="1.4"/><circle cx="3.6" cy="-2.6" r="1.4"/></g>`;
  }

  function sparkle(c) {
    return `<path d="M0,-7 L1.8,-1.8 L7,0 L1.8,1.8 L0,7 L-1.8,1.8 L-7,0 L-1.8,-1.8Z" fill="${c}"/>`;
  }

  function bubble(text) {
    const w = 22 + String(text).length * 9;
    return `<g class="bubble"><rect x="${-w / 2}" y="-34" width="${w}" height="28" rx="14" fill="#fff8f4" stroke="${LINE}" stroke-width="2.2"/><path d="M-6,-7 L0,2 L6,-7Z" fill="#fff8f4" stroke="${LINE}" stroke-width="2.2" stroke-linejoin="round"/><rect x="-7" y="-9" width="14" height="4" fill="#fff8f4"/><text y="-15" text-anchor="middle" font-family="Fredoka, Nunito, sans-serif" font-weight="600" font-size="15" fill="#3a2e4a">${String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))}</text></g>`;
  }

  // Meadow decorations that sit on top of any day background.
  function meadow() {
    const tufts = [[40, 398, 1], [150, 412, .8], [330, 402, 1.1], [470, 420, .9], [610, 400, 1], [760, 414, 1.1], [90, 438, 1.2], [690, 440, 1]]
      .map(([x, y, s]) => tuft(x, y, s)).join('');
    const daisies = [[70, 405, 1, '#fff'], [205, 425, .9, '#fff'], [380, 418, 1, '#ffd6e3'], [545, 408, .9, '#fff'], [735, 428, 1, '#e9dcff'], [290, 440, .8, '#fff'], [600, 440, 1, '#ffd6e3']]
      .map(([x, y, s, c]) => daisy(x, y, s, c)).join('');
    const petals = [[90, 0, '#f7a8c4'], [260, -4, '#fff'], [420, -2, '#f7a8c4'], [560, -6, '#e9dcff'], [700, -3, '#fff']]
      .map(([x, d, c]) => `<g transform="translate(${x},0)"><g class="pfall" style="animation-delay:${d}s;animation-duration:${9 + (x % 5)}s">${petal(c)}</g></g>`).join('');
    const flies = [['#ffd27f', 1, 0], ['#9fd8f0', 2, -6]]
      .map(([c, n, d]) => `<g transform="translate(${n === 1 ? 120 : 520},${n === 1 ? 250 : 220})"><g class="fly${n}" style="animation-delay:${d}s">${butterfly(c)}</g></g>`).join('');
    return tufts + daisies + petals + flies;
  }

  return { person, dog, letter, flower, sprout, heart, cloud, dayBackground, meadow, paw, sparkle, bubble, defs, LINE };
})();
