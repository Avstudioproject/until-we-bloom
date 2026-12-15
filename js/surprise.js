// Surprise Mode: plan something secret for your partner at home. It waits, wrapped up, until they walk over
// and find it (on their own device), then it opens with confetti and love for you both. You'll hear when it's found.
// Surprises are kept in surprises/<id>; the game only reveals one to the person it's for.
UWB.surprise = (() => {
  const E = UWB.econ, HS = UWB.house, I = UWB.iso;
  const S = () => UWB.store, C = () => UWB.config;
  const role = () => (UWB.me && UWB.me.get()) || 'you';
  const other = () => (role() === 'you' ? 'her' : 'you');
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (text, cls, f) => { const b = mk('button', cls || '', text); b.type = 'button'; b.addEventListener('click', f); return b; };
  const SP = HS.SPOT;
  const SPOTS = {
    bed: ['On the bed', SP.bed], sofa: ['On the sofa', SP.sofa], table: ['On the dining table', SP.table], fridge: ['By the fridge', SP.fridge],
    fireplace: ['By the fireplace', SP.fireplace], wardrobe: ['In front of the wardrobe', SP.wardrobe], garden: ['In the Love Garden', SP.garden], dogbed: ["Next to the pups' bed", SP.dogbed]
  };
  const KINDS = {
    note: { name: 'Hidden love note', cost: 0, spot: true, note: 'A folded note somewhere at home for them to stumble on.' },
    present: { name: 'Wrapped present', cost: 20, spot: true, treat: true, note: 'A little wrapped box with a treat inside and your note.' },
    decorate: { name: 'Decorate the house', cost: 40, at: 'sofa', note: 'Balloons and a banner in the living room, found the moment they come home.' },
    dinner: { name: 'Candlelit dinner', cost: 30, at: 'table', note: 'Candles and roses set out on the dining table.' },
    breakfast: { name: 'Breakfast in bed', cost: 15, at: 'bed', note: 'A tray with pancakes and juice waiting on the bed.' }
  };
  const TREATS = ['cupcake', 'macarons', 'honeybun', 'shortcake', 'cottoncandy', 'icecream', 'croissant'];
  let list = [], K0 = null, un = null, seen = null, layerEl = null;
  const valid = r => r && KINDS[r.kind] && (r.from === 'you' || r.from === 'her') && r.to !== r.from && typeof r.at === 'number';
  const spotOf = s => (KINDS[s.kind].spot ? (SPOTS[s.spot] || SPOTS.bed)[1] : SPOTS[KINDS[s.kind].at][1]);
  const waitingForMe = () => list.filter(s => s.to === role() && !s.found);
  const mine = () => list.filter(s => s.from === role());

  // ---------- planning ----------
  function open(K, kind = 'note', draft = {}) {
    K0 = K || K0;
    const body = UWB.panel.open('Surprise Mode');
    body.append(mk('p', 'empty', `Plan something secret for ${C().names[other()]}. It waits at home until ${C().names[other()]} walks over to it on their own device, then it opens. ${C().names[other()]} won't be told it's there.`));
    const chips = mk('div', 'bchips');
    Object.entries(KINDS).forEach(([k, d]) => chips.append(btn(`${d.name}${d.cost ? ' · ' + d.cost : ''}`, 'chip' + (k === kind ? ' on' : ''), () => open(K0, k, draft))));
    body.append(chips);
    const d = KINDS[kind];
    body.append(mk('p', 'empty', d.note));
    if (d.spot) {
      const row = mk('div', 'bchips'); row.append(mk('span', 'lbl', 'Hide it'));
      Object.entries(SPOTS).forEach(([k, [n]]) => row.append(btn(n, 'chip' + ((draft.spot || 'bed') === k ? ' on' : ''), () => { draft.spot = k; open(K0, kind, draft); })));
      body.append(row);
    }
    if (d.treat) {
      const t = E.totals(), have = TREATS.filter(k => (t.items[k] || 0) > 0);
      const row = mk('div', 'bchips'); row.append(mk('span', 'lbl', 'Inside'));
      if (!have.length) row.append(mk('span', 'lbl', 'no treats in the pantry yet (Honeybun Bakery has some), so it holds just your note'));
      have.forEach(k => row.append(btn(E.ITEMS[k].name, 'chip' + (draft.treat === k ? ' on' : ''), () => { draft.treat = draft.treat === k ? null : k; open(K0, kind, draft); })));
      body.append(row);
    }
    const ta = mk('textarea'); ta.rows = 3; ta.maxLength = 300; ta.placeholder = `Dear ${C().names[other()]}...`; ta.value = draft.note || '';
    ta.addEventListener('input', () => { draft.note = ta.value; });
    body.append(ta);
    const go = btn(`Set it up${d.cost ? ' · ' + d.cost : ''}`, '', async () => {
      const note = String(draft.note || '').trim();
      if (!note && kind === 'note') return K0.say('Write something in the note first.');
      go.disabled = true;
      const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      if (d.cost && !(await E.charge(`surprise-${id}`, d.cost, `Surprise: ${d.name}`, 'surprisecost'))) { K0.say('Not enough Bloom Coins.'); go.disabled = false; return; }
      if (draft.treat && !(await E.use({ [draft.treat]: 1 }, `Wrapped a ${E.ITEMS[draft.treat].name.toLowerCase()} as a surprise`, 'surprisewrap'))) draft.treat = null;
      await S().set('surprises/' + id, { from: role(), to: other(), kind, spot: d.spot ? draft.spot || 'bed' : KINDS[kind].at, note: note.slice(0, 300), treat: draft.treat || null, at: Date.now(), found: false });
      UWB.panel.close();
      K0.say(`Shh... it's set. ${C().names[other()]} will find it next time they come by.`);
      render();
    });
    body.append(go);
    const pending = mine().filter(s => !s.found), found = mine().filter(s => s.found);
    if (pending.length || found.length) {
      body.append(mk('h4', '', 'Your surprises'));
      const ul = mk('ul', 'plist');
      pending.forEach(s => { const li = mk('li'); li.append(mk('span', '', `${KINDS[s.kind].name} · ${SPOTS[s.spot] ? SPOTS[s.spot][0].toLowerCase() : ''} · waiting to be found`)); li.append(btn('Take it back', 'tiny ghost', async () => { await S().remove('surprises/' + s.id); if (s.treat) E.give({ [s.treat]: 1 }, 'Unwrapped a surprise'); K0.say('Surprise packed away.'); setTimeout(() => open(K0, kind, draft), 250); })); ul.append(li); });
      found.slice(0, 5).forEach(s => { const li = mk('li'); li.append(mk('span', '', `${KINDS[s.kind].name} · found ${new Date(s.foundAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`)); ul.append(li); });
      body.append(ul);
    }
  }

  // ---------- what it looks like at home ----------
  const ART = {
    note: '<g class="sbob"><rect x="-9" y="-7" width="18" height="12" rx="2" fill="#fff8f2" stroke="#6b5878" stroke-width="1.2"/><path d="M-9,-7 L0,0 L9,-7" fill="none" stroke="#6b5878" stroke-width="1.1"/><path d="M0,-2 C-3,-6 -7,-2 0,3 C7,-2 3,-6 0,-2Z" fill="#ff8fa3"/></g>',
    present: '<g class="sbob"><rect x="-11" y="-16" width="22" height="16" rx="2" fill="#ff8fa3" stroke="#6b5878" stroke-width="1.3"/><rect x="-2" y="-16" width="4" height="16" fill="#ffd27f"/><path d="M0,-16 Q-10,-26 -6,-16 M0,-16 Q10,-26 6,-16" fill="#ffd27f" stroke="#6b5878" stroke-width="1"/></g>',
    decorate: '<g class="sbob">' + [[-40, '#ff8fa3'], [-26, '#ffd27f'], [26, '#8ec5f5'], [40, '#c7b3f0']].map(([x, c]) => `<path d="M${x},0 V-40" stroke="#6b5878" stroke-width=".8"/><ellipse cx="${x}" cy="-50" rx="9" ry="11" fill="${c}" stroke="#6b5878" stroke-width="1.2"/>`).join('') + '<path d="M-34,-70 Q0,-58 34,-70" fill="none" stroke="#6b5878"/><text y="-66" text-anchor="middle" font-size="9" font-weight="800" fill="#c9475f">I love you</text></g>',
    dinner: '<g><path d="M-8,0 V-14 M8,0 V-14" stroke="#fff" stroke-width="3"/><ellipse class="flame" cx="-8" cy="-17" rx="2" ry="3.4" fill="#ffd27f"/><ellipse class="flame" cx="8" cy="-17" rx="2" ry="3.4" fill="#ffd27f"/><circle cx="0" cy="-6" r="4" fill="#ff8fa3"/><circle cx="-3" cy="-9" r="3" fill="#e4526e"/><circle cx="3" cy="-9" r="3" fill="#e4526e"/></g>',
    breakfast: '<g class="sbob"><rect x="-14" y="-8" width="28" height="9" rx="2" fill="#e9c39b" stroke="#6b5878" stroke-width="1.2"/><ellipse cx="-4" cy="-10" rx="7" ry="3" fill="#f2c46b" stroke="#6b5878" stroke-width="1"/><path d="M7,-16 H11 V-8 H7Z" fill="#ffcf9e" stroke="#6b5878" stroke-width="1"/><circle cx="-4" cy="-13" r="1.6" fill="#e4526e"/></g>'
  };
  function render() {
    if (!K0 || !K0.layer) return;
    if (!layerEl || !layerEl.isConnected) layerEl = K0.layer();
    layerEl.innerHTML = list.filter(s => !s.found).map(s => {
      const p = spotOf(s), z = s.kind === 'decorate' ? 0 : s.kind === 'dinner' ? 40 : s.kind === 'breakfast' ? 30 : 4;
      const q = I.P(p.x - (s.kind === 'decorate' ? 0 : 0.4), p.y - 0.4, z);
      return `<g transform="translate(${q[0].toFixed(1)},${q[1].toFixed(1)})">${ART[s.kind]}${s.to === role() ? '<circle class="sglow" r="16" fill="#fff6c9" opacity=".35"/>' : ''}</g>`;
    }).join('');
  }
  // walking over to a surprise meant for you opens it
  let opening = false;
  async function check(me) {
    if (opening) return;
    const s = waitingForMe().find(x => { const p = spotOf(x); return Math.hypot(me.x - p.x, me.y - p.y) < (x.kind === 'decorate' ? 4 : 1.6); });
    if (!s) return;
    opening = true;
    try {
      const doc = Object.assign({}, s, { found: true, foundAt: Date.now() }); delete doc.id;
      await S().set('surprises/' + s.id, doc);
      E.earn('surprise', { id: `surprise-found-${s.id}`, force: true, love: E.LOVE.surprise || 40, xp: 20, note: `Found a surprise from ${C().names[s.from]}: ${KINDS[s.kind].name.toLowerCase()}` });
      if (s.treat) await E.checkout(`surprise-treat-${s.id}`, 0, { [s.treat]: 1 }, `A ${E.ITEMS[s.treat].name.toLowerCase()} from ${C().names[s.from]}`, 'gift');
      reveal(s);
    } finally { opening = false; }
  }
  function reveal(s) {
    const ov = mk('div', 'surpriseov');
    const card = mk('div', 'scard');
    const pic = mk('div', 'spic'); pic.innerHTML = `<svg viewBox="-60 -80 120 100" width="150" aria-hidden="true">${ART[s.kind].replace('class="sbob"', '')}</svg>`;
    card.append(mk('div', 'shead', `A surprise from ${C().names[s.from]}!`), pic, mk('div', 'skind', KINDS[s.kind].name));
    if (s.note) card.append(mk('p', 'snote', `“${s.note}”`));
    if (s.treat) card.append(mk('p', 'empty', `Inside: a ${E.ITEMS[s.treat].name.toLowerCase()} (it's in the pantry now).`));
    card.append(btn('Aww, thank you!', '', () => { ov.classList.add('out'); setTimeout(() => ov.remove(), 400); }));
    ov.append(card);
    for (let i = 0; i < 40; i++) { const c = mk('i', 'confetti'); c.style.left = `${Math.random() * 100}%`; c.style.background = ['#ff8fa3', '#ffd27f', '#8ec5f5', '#a8e6cf', '#c7b3f0'][i % 5]; c.style.animationDelay = `${Math.random() * 0.8}s`; ov.append(c); }
    document.getElementById('stage').append(ov);
    K0 && K0.heartsAtMe(8);
    render();
  }

  function start(K) {
    K0 = K; stop();
    un = S().watch('surprises', rows => {
      list = rows.filter(valid);
      const foundNow = list.filter(s => s.from === role() && s.found).map(s => s.id);
      if (seen) foundNow.filter(id => !seen.has(id)).forEach(id => { const s = list.find(x => x.id === id); K0.say(`${C().names[s.to]} just found your surprise: ${KINDS[s.kind].name.toLowerCase()}!`); K0.heartsAtMe(5); });
      seen = new Set(foundNow);
      render();
    });
  }
  function stop() { if (un) un(); un = null; seen = null; if (layerEl) layerEl.remove(); layerEl = null; }
  return { open, start, stop, check, render, KINDS, SPOTS, waitingForMe };
})();
