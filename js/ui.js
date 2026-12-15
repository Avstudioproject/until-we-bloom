// Shared interface bits: the pop-up panel and a small set of hand-drawn icons.
window.UWB = window.UWB || {};

{
  const $ = id => document.getElementById(id);
  const panel = $('panel');
  const K = () => UWB.core;

  function openPanel(title) {
    panel.innerHTML = '';
    const sheet = document.createElement('div');
    sheet.className = 'sheet';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-label', title);
    const head = document.createElement('div');
    head.className = 'sheet-head';
    const h = document.createElement('h3');
    h.textContent = title;
    const x = document.createElement('button');
    x.type = 'button';
    x.className = 'ghost';
    x.textContent = 'Close';
    x.addEventListener('click', closePanel);
    head.append(h, x);
    const body = document.createElement('div');
    body.className = 'sheet-body';
    sheet.append(head, body);
    panel.append(sheet);
    panel.hidden = false;
    document.body.classList.add('panel-open');
    if (K()) { K().keys.left = K().keys.right = false; }
    return body;
  }
  function closePanel() {
    panel.hidden = true;
    panel.innerHTML = '';
    document.body.classList.remove('panel-open');
    if (UWB.panel.onClose) UWB.panel.onClose();
  }
  panel.addEventListener('click', e => { if (e.target === panel) closePanel(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) closePanel(); });

  // Icons drawn in a -12..12 box.
  const S = 'stroke="#6b5878" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"';
  const ICONS = {
    moon: `<path d="M3,-9 A9,9 0 1 0 9,4 A7,7 0 1 1 3,-9Z" fill="#ffe9a8" ${S}/>`,
    heart: `<path d="M0,8 l-8,-8 a5,5 0 0 1 8,-6 a5,5 0 0 1 8,6z" fill="#ff8fa3" ${S}/>`,
    shirt: `<path d="M-9,-6 L-4,-9 Q0,-6 4,-9 L9,-6 L7,-1 L5,-2 L5,9 L-5,9 L-5,-2 L-7,-1Z" fill="#bfdcf2" ${S}/>`,
    fire: `<path d="M0,9 Q-8,9 -7,1 Q-6,-5 0,-10 Q1,-4 4,-3 Q8,1 6,6 Q4,9 0,9Z" fill="#ffb36b" ${S}/><path d="M0,8 Q-3,8 -3,4 Q-2,1 0,-2 Q3,2 3,5 Q2,8 0,8Z" fill="#ffe9a8"/>`,
    tv: `<rect x="-9" y="-7" width="18" height="12" rx="2.5" fill="#bfe3f5" ${S}/><path d="M-4,9 H4 M0,5 V9" ${S}/>`,
    book: `<path d="M-8,-8 H6 Q8,-8 8,-6 V8 H-6 Q-8,8 -8,6Z" fill="#f7a8c4" ${S}/><path d="M-5,-8 V8" ${S}/><path d="M2,-2 l-2,-2 a1.5,1.5 0 0 1 2,-1.6 a1.5,1.5 0 0 1 2,1.6z" fill="#fff"/>`,
    bulb: `<circle cy="-2" r="6.5" fill="#ffe9a8" ${S}/><rect x="-3.5" y="4" width="7" height="5" rx="1.5" fill="#dccff4" ${S}/>`,
    note: `<rect x="-8" y="-8" width="16" height="16" rx="2" fill="#fff1a8" ${S}/><path d="M-4,-2 H4 M-4,2 H4 M-4,6 H1" ${S}/><circle cy="-8" r="2.6" fill="#ff8fa3" ${S}/>`,
    cookie: `<circle r="8.5" fill="#e8b878" ${S}/><circle cx="-3" cy="-2" r="1.5" fill="#7a4a2a"/><circle cx="3" cy="1" r="1.5" fill="#7a4a2a"/><circle cx="-1" cy="4" r="1.3" fill="#7a4a2a"/>`,
    plate: `<ellipse cy="3" rx="10" ry="4.5" fill="#fff" ${S}/><path d="M-4,-1 Q0,-8 4,-1" fill="#ffd27f" ${S}/><path d="M-2,-9 q2,-2 0,-4 M2,-9 q2,-2 0,-4" fill="none" stroke="#f7a8c4" stroke-width="1.4"/>`,
    flower: `${[0, 72, 144, 216, 288].map(a => `<circle cx="0" cy="-5" r="4" transform="rotate(${a})" fill="#f7a8c4" ${S}/>`).join('')}<circle r="3" fill="#ffd27f" ${S}/>`,
    basket: `<path d="M-9,-1 H9 L7,8 H-7Z" fill="#e8c39e" ${S}/><path d="M-6,-1 Q0,-11 6,-1" fill="none" ${S}/>`,
    bone: `<path d="M-6,-2 H6 M-6,2 H6" ${S}/><g fill="#fff3e0" ${S}><circle cx="-7" cy="-2.5" r="2.8"/><circle cx="-7" cy="2.5" r="2.8"/><circle cx="7" cy="-2.5" r="2.8"/><circle cx="7" cy="2.5" r="2.8"/></g><rect x="-6" y="-2" width="12" height="4" fill="#fff3e0"/>`,
    ball: `<circle r="8" fill="#e6f28a" ${S}/><path d="M-7,-3 Q0,3 7,-3" fill="none" stroke="#fff" stroke-width="1.6"/>`,
    mail: `<rect x="-9" y="-6" width="18" height="13" rx="2" fill="#fff8f4" ${S}/><path d="M-9,-5 L0,2 L9,-5" fill="none" ${S}/>`,
    sunset: `<path d="M-9,4 A9,9 0 0 1 9,4Z" fill="#ffd27f" ${S}/><path d="M-11,7 H11" ${S}/>`,
    paw: `<ellipse cy="3" rx="5" ry="4" fill="#e8c39e" ${S}/><g fill="#e8c39e" ${S}><circle cx="-6" cy="-3" r="2.3"/><circle cx="-2" cy="-7" r="2.3"/><circle cx="2" cy="-7" r="2.3"/><circle cx="6" cy="-3" r="2.3"/></g>`,
    bag: `<path d="M-8,-3 H8 L7,9 H-7Z" fill="#f7c3d2" ${S}/><path d="M-4,-3 Q-4,-9 0,-9 Q4,-9 4,-3" fill="none" ${S}/>`,
    smile: `<circle r="9" fill="#ffe9a8" ${S}/><circle cx="-3" cy="-2" r="1.3" fill="#6b5878"/><circle cx="3" cy="-2" r="1.3" fill="#6b5878"/><path d="M-4,3 Q0,6 4,3" fill="none" ${S}/>`,
    menu: `<path d="M-8,-5 H8 M-8,0 H8 M-8,5 H8" ${S}/>`,
    gear: `<circle r="6" fill="#dccff4" ${S}/><circle r="2.4" fill="#fff" ${S}/>${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<rect x="-1.6" y="-9.5" width="3.2" height="4" rx="1" transform="rotate(${a})" fill="#dccff4" ${S}/>`).join('')}`,
    coin: `<circle r="8.5" fill="#ffd27f" ${S}/><path d="M0,4 l-3.6,-3.6 a2.3,2.3 0 0 1 3.6,-2.8 a2.3,2.3 0 0 1 3.6,2.8z" fill="#fff6e6"/>`,
    sun: `<circle r="5.5" fill="#ffd27f" ${S}/>${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M0,-8 V-10.5" transform="rotate(${a})" ${S}/>`).join('')}`,
    night: `<path d="M3,-8 A8,8 0 1 0 8,4 A6,6 0 1 1 3,-8Z" fill="#c4b2ea" ${S}/>`,
    cloud: `<path d="M-8,5 Q-11,5 -11,1 Q-11,-3 -7,-3 Q-6,-8 0,-8 Q6,-8 7,-3 Q11,-3 11,1 Q11,5 8,5Z" fill="#fff" ${S}/>`,
    rain: `<path d="M-8,1 Q-11,1 -11,-3 Q-11,-7 -7,-7 Q-6,-11 0,-11 Q6,-11 7,-7 Q11,-7 11,-3 Q11,1 8,1Z" fill="#e3eef8" ${S}/><path d="M-5,4 l-1.5,4 M0,4 l-1.5,4 M5,4 l-1.5,4" stroke="#9fc8f0" stroke-width="1.8" stroke-linecap="round"/>`,
    petals: `<path d="M-4,-6 Q-9,-8 -8,-2 Q-6,0 -4,-6Z M5,1 Q9,-3 10,3 Q7,6 5,1Z M-2,6 Q-5,10 0,10 Q2,8 -2,6Z" fill="#f7a8c4" ${S}/>`,
    wave: `<path d="M-2,8 Q-8,4 -7,-2 L-6,-8 Q-4,-10 -3,-7 L-3,-2 L-1,-10 Q1,-12 2,-9 L1,-2 L4,-8 Q6,-10 7,-7 L5,0 Q8,0 8,4 Q6,9 -2,8Z" fill="#ffd9c2" ${S}/>`,
    laugh: `<circle r="9" fill="#ffe9a8" ${S}/><path d="M-6,-3 Q-4,-6 -2,-3 M2,-3 Q4,-6 6,-3" fill="none" ${S}/><path d="M-5,2 Q0,9 5,2Z" fill="#ff8fa3" ${S}/>`,
    sleepy: `<circle r="9" fill="#dccff4" ${S}/><path d="M-6,-1 Q-4,1 -2,-1 M2,-1 Q4,1 6,-1" fill="none" ${S}/><path d="M-2,5 H2" ${S}/>`,
    zoomIn: `<circle cx="-2" cy="-2" r="6.5" fill="#fff" ${S}/><path d="M3,3 L8,8 M-5,-2 H1 M-2,-5 V1" ${S}/>`,
    zoomOut: `<circle cx="-2" cy="-2" r="6.5" fill="#fff" ${S}/><path d="M3,3 L8,8 M-5,-2 H1" ${S}/>`,
    home: `<path d="M-9,-1 L0,-9 L9,-1 V9 H-9Z" fill="#ffd9c2" ${S}/><path d="M-3,9 V3 H3 V9" fill="#c7b3f0" ${S}/>`,
    quest: `<rect x="-8" y="-10" width="16" height="20" rx="3" fill="#fff8f2" ${S}/><path d="M-4,-4 l1.5,1.5 3,-3 M-4,3 l1.5,1.5 3,-3" fill="none" stroke="#8ccf9e" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M2,-3 H5 M2,4 H5" ${S}/>`,
    piggy: `<ellipse cx="0" cy="1" rx="9" ry="7" fill="#f7a8c4" ${S}/><path d="M-6,-4 L-7,-9 L-3,-6" fill="#f7a8c4" ${S}/><circle cx="-4" cy="-1" r="1" fill="#6b5878"/><path d="M-1,-7 H3" ${S}/><path d="M-5,7 V10 M4,7 V10" ${S}/>`,
    film: `<rect x="-10" y="-8" width="20" height="16" rx="2.5" fill="#c7b3f0" ${S}/><path d="M-10,-3 H10 M-10,3 H10" ${S}/><path d="M-6,-8 V-3 M0,-8 V-3 M6,-8 V-3 M-6,3 V8 M0,3 V8 M6,3 V8" stroke="#6b5878" stroke-width="1.2"/>`,
    pantry: `<rect x="-8" y="-10" width="16" height="20" rx="2.5" fill="#ffe9a8" ${S}/><path d="M-8,0 H8" ${S}/><circle cx="-3" cy="-5" r="2.2" fill="#f7a8c4" ${S}/><rect x="1" y="-7.5" width="4" height="5" rx="1" fill="#bfdcf2" ${S}/><rect x="-5" y="3" width="4" height="5" rx="1" fill="#b9d8b4" ${S}/><circle cx="3" cy="5.5" r="2.2" fill="#ffd27f" ${S}/>`,
    gift: `<rect x="-9" y="-3" width="18" height="12" rx="2" fill="#f7a8c4" ${S}/><rect x="-10" y="-7" width="20" height="5" rx="1.5" fill="#ffd27f" ${S}/><path d="M0,-7 V9 M0,-7 Q-6,-13 -6,-8 Q-5,-6 0,-7 Q5,-6 6,-8 Q6,-13 0,-7" fill="none" ${S}/>`,
    star: `<path d="M0,-10 L3,-3 L10,-3 L4.5,1.5 L6.5,9 L0,4.5 L-6.5,9 L-4.5,1.5 L-10,-3 L-3,-3Z" fill="#ffe9a8" ${S}/>`,
    pj: `<path d="M-9,-6 L-4,-9 Q0,-6 4,-9 L9,-6 L7,-1 L5,-2 L5,9 L-5,9 L-5,-2 L-7,-1Z" fill="#dccff4" ${S}/><path d="M-2,0 a2,2 0 1 0 3,2 a1.6,1.6 0 1 1 -3,-2Z" fill="#ffe9a8"/>`,
    hammer: `<path d="M-2,-1 L6,9" stroke="#b08a6a" stroke-width="3.2" stroke-linecap="round"/><path d="M-9,-6 L-1,-10 L4,-3 L-4,1Z" fill="#c9c2d6" ${S}/><path d="M-1,-10 L3,-11 L6,-6 L4,-3" fill="#e6dff0" ${S}/>`,
    camera: `<rect x="-10" y="-6" width="20" height="14" rx="3" fill="#c7b3f0" ${S}/><path d="M-4,-6 L-2,-9 H3 L5,-6" fill="#c7b3f0" ${S}/><circle cy="1" r="4" fill="#fff" ${S}/>`,
    duck: `<ellipse cx="-1" cy="3" rx="9" ry="5" fill="#ffe27a" ${S}/><circle cx="5" cy="-4" r="4.5" fill="#ffe27a" ${S}/><path d="M9,-4 L13,-3 L9,-1Z" fill="#f2a33a"/><circle cx="6" cy="-5" r="1" fill="#3a2e3a"/>`,
    leash: `<path d="M-9,8 Q-10,-8 2,-8 Q10,-8 8,2" fill="none" ${S}/><circle cx="8" cy="4" r="3" fill="#ff8fa3" ${S}/>`,
    cart: `<path d="M-11,-8 H-7 L-4,4 H7 L10,-5 H-6" fill="none" ${S}/><circle cx="-3" cy="8" r="2" fill="#f7a8c4" ${S}/><circle cx="6" cy="8" r="2" fill="#f7a8c4" ${S}/>`,
    grid: `<rect x="-9" y="-9" width="18" height="18" rx="3" fill="#fff" ${S}/><path d="M-3,-9 V9 M3,-9 V9 M-9,-3 H9 M-9,3 H9" stroke="#c7b3f0" stroke-width="1.4"/>`,
    undo: `<path d="M-6,-3 H3 a5,5 0 0 1 0,10 H-3" fill="none" ${S}/><path d="M-3,-7 L-7,-3 L-3,1" fill="none" ${S}/>`,
    redo: `<path d="M6,-3 H-3 a5,5 0 0 0 0,10 H3" fill="none" ${S}/><path d="M3,-7 L7,-3 L3,1" fill="none" ${S}/>`,
    check: `<circle r="10" fill="#bfe3d0" ${S}/><path d="M-5,0 L-1,4 L6,-4" fill="none" ${S}/>`,
    map: `<path d="M-10,-7 L-4,-9 L4,-7 L10,-9 V7 L4,9 L-4,7 L-10,9Z" fill="#dff1e6" ${S}/><path d="M-4,-9 V7 M4,-7 V9" ${S}/><circle cx="6" cy="-2" r="2.2" fill="#ff8fa3"/>`,
    lock: `<rect x="-7" y="-2" width="14" height="11" rx="2.5" fill="#ece4f5" ${S}/><path d="M-4,-2 V-5 a4,4 0 0 1 8,0 V-2" fill="none" ${S}/>`
  };
  const icon = (name, size = 22) => `<svg viewBox="-12 -12 24 24" width="${size}" height="${size}" aria-hidden="true">${ICONS[name] || ''}</svg>`;

  UWB.panel = { open: openPanel, close: closePanel, onClose: null };
  UWB.icons = { svg: icon, raw: ICONS };
}
