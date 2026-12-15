// Phase 7, part two: what you can do at the station, on the bikes and at each destination.
UWB.tripsui = (() => {
  const TR = UWB.trips, E = UWB.econ, T = UWB.town, I = UWB.iso;
  const { DEST, BEACH, LAKE, FARM, CARN, STATION, RACK } = TR;
  const S = () => UWB.store, C = () => UWB.config;
  const role = () => (UWB.me && UWB.me.get()) || 'you';
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (text, cls, f) => { const b = mk('button', cls || '', text); b.type = 'button'; b.addEventListener('click', f); return b; };
  const fmt = n => Math.round(n).toLocaleString();
  const day = TR.day;
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const hhmm = h => `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`;

  // ---------- seats ----------
  const SEATS = {
    'trip:towel0': { spots: [{ x: BEACH.towels[0][0] + 0.5, y: BEACH.towels[0][1] + 0.55 }, { x: BEACH.towels[0][0] + 1.2, y: BEACH.towels[0][1] + 0.55 }], stand: { x: BEACH.towels[0][0] + 0.9, y: BEACH.towels[0][1] + 1.6 }, view: { v: 'SE', flip: -1 } },
    'trip:towel1': { spots: [{ x: BEACH.towels[1][0] + 0.5, y: BEACH.towels[1][1] + 0.55 }, { x: BEACH.towels[1][0] + 1.2, y: BEACH.towels[1][1] + 0.55 }], stand: { x: BEACH.towels[1][0] + 0.9, y: BEACH.towels[1][1] + 1.6 }, view: { v: 'SE', flip: -1 } },
    'trip:camp': { spots: [{ x: LAKE.camp.x - 0.45, y: LAKE.camp.y - 0.75 }, { x: LAKE.camp.x + 0.45, y: LAKE.camp.y - 0.75 }], stand: { x: LAKE.camp.x, y: LAKE.camp.y + 1.0 }, view: { v: 'S', flip: 1 }, after: 'lLogA' },
    'trip:boat': { spots: [{ x: 0, y: 0 }, { x: 0, y: 0 }], stand: { x: LAKE.dock.x + 0.8, y: LAKE.dock.y }, view: { v: 'SE', flip: -1 } }
  };
  const seat = k => SEATS[k] || (UWB.trips2 && UWB.trips2.SEATS[k]) || null;

  // ---------- the train ----------
  function openTravel(K) {
    const here = TR.destAt(K.me());
    const body = UWB.panel.open(here ? `${DEST[here].name} station` : 'Petal Train Station');
    const t = E.totals();
    body.append(mk('p', 'empty', here ? 'The Petal Express goes back to Bloom Valley, or on to the next stop.' : 'Where shall we go? Tickets are for both of you (the pups ride free when you bring them on a walk).'));
    body.append(beyondMap(here));
    const ul = mk('ul', 'plist trips');
    if (here) { const li = mk('li'); li.append(mk('span', '', 'Bloom Valley (home)'), btn('Ride home · free', 'tiny', () => { UWB.panel.close(); K.travel(null); })); ul.append(li); }
    Object.entries(DEST).forEach(([id, d]) => {
      if (id === here) return;
      const li = mk('li'), nm = mk('span', '', d.name), open = TR.isOpen(id);
      nm.append(mk('small', '', ` · ${d.note}`));
      li.append(nm);
      if (!open) li.append(mk('b', 'muted', `Opens ${hhmm(d.hours[0])}`));
      else { const b = btn(`Go · ${d.fare}`, 'tiny', async () => { b.disabled = true; if (!(await E.spend(d.fare, `Train tickets to ${d.name}`, { kind: 'travel' }))) { K.say('Not enough Bloom Coins for tickets.'); b.disabled = false; return; } UWB.panel.close(); K.travel(id); }); b.disabled = t.coins < d.fare; li.append(b); }
      ul.append(li);
    });
    body.append(ul);
    if (TR.LATER.length) { body.append(mk('h4', '', 'Coming later')); body.append(mk('p', 'empty', TR.LATER.join(' · ') + '. These stops are not built yet, so the train does not go there.')); }
  }
  // a small map of everywhere the train goes
  function beyondMap(here) {
    const POS = { home: [160, 92], beach: [48, 40], lake: [272, 40], farm: [48, 140], carnival: [272, 140], mountains: [160, 22], gardens: [300, 92], mall: [110, 160], amusement: [210, 160] };
    const L = {};
    const wrap = mk('div', 'beyond');
    let s = '<svg viewBox="0 0 320 190" aria-label="Map of the train line"><rect width="320" height="190" rx="14" fill="#e8f4e2"/><path d="M0,0 H70 Q40,60 0,90Z" fill="#bfe3f5"/>';
    s += Object.keys(DEST).filter(k => POS[k]).map(k => `<path d="M160,92 L${POS[k][0]},${POS[k][1]}" stroke="#b9a6c9" stroke-width="3" stroke-dasharray="6 5"/>`).join('');
    s += Object.values(L).map(([x, y, n]) => `<g opacity=".45"><circle cx="${x}" cy="${y}" r="7" fill="#d9d4de"/><text x="${x}" y="${y + 18}" text-anchor="middle" font-size="9" fill="#8a7a9c">${n}</text></g>`).join('');
    s += Object.entries(POS).map(([k, [x, y]]) => { const n = k === 'home' ? 'Bloom Valley' : DEST[k].name, on = (k === 'home' && !here) || k === here; return `<g><circle cx="${x}" cy="${y}" r="${on ? 11 : 9}" fill="${on ? '#9fc8f0' : '#fff8f2'}" stroke="#6b5878" stroke-width="1.6"/><text x="${x}" y="${y + 23}" text-anchor="middle" font-size="10" font-weight="700" fill="#6b5878">${n}</text></g>`; }).join('');
    wrap.innerHTML = s + '</svg>';
    return wrap;
  }

  // ---------- daily pickings, shared by both of you ----------
  function tripState() {
    const d = day();
    return {
      shells: BEACH.shells.map((_, i) => i).filter(i => E.hasRecord(`shell-${d}-${i}`)),
      rows: FARM.rows.map((_, i) => i).filter(i => E.hasRecord(`berries-${d}-${i}`)),
      castle: castle && castle.day === d ? castle.stage || 0 : 0,
      mberries: UWB.trips2 ? UWB.trips2.tripState().mberries : []
    };
  }
  async function pickShell(K, i) {
    const id = `shell-${day()}-${i}`;
    if (E.hasRecord(id)) return K.say('Already picked up today. The tide brings new ones overnight.');
    if (!(await E.checkout(id, 0, { seashell: 1 }, 'Found a seashell at Peach Beach', 'pick'))) return;
    K.sparkle(BEACH.shells[i][0], BEACH.shells[i][1], 6);
    K.say(pick(['A pink spiral shell!', 'A tiny scallop, perfect.', 'A shell that sounds like the sea.']) + ' (Seashells go in the pantry.)');
    K.tripChanged();
  }
  async function pickBerries(K, i) {
    const id = `berries-${day()}-${i}`;
    if (E.hasRecord(id)) return K.say('This row is picked clean for today.');
    if (!(await E.checkout(id, 0, { strawberries: 2 }, 'Picked strawberries at Strawberry Farm', 'pick'))) return;
    K.sparkle(K.me().x, K.me().y, 20);
    K.say('Two baskets of strawberries! Lovely in pancakes, or for Mabel at the bakery.');
    K.tripChanged();
  }
  let castle = null;
  async function buildCastle(K) {
    const d = day(), cur = castle && castle.day === d ? castle.stage || 0 : 0;
    if (cur >= 3) return K.say('Your sandcastle is finished. It even has a flag!');
    const next = cur + 1;
    await S().set('trips/castle', { day: d, stage: next, by: role(), at: Date.now() });
    castle = { day: d, stage: next };
    K.bubble('me', ['A good base...', 'Towers!', 'And a flag on top!'][cur]);
    K.sparkle(BEACH.castle.x, BEACH.castle.y, 10);
    if (next === 3) { const r = await E.earn('sandcastle', { love: 15, xp: 10, note: 'Built a sandcastle at Peach Beach' }); K.say(r ? 'The sandcastle is done! +15 love.' : 'The sandcastle is done!'); K.heartsAtMe(3); }
    else K.say(next === 1 ? 'You pat down a sandy base. Tap again to add towers.' : 'Towers on each corner. One more tap for the flag!');
    K.tripChanged();
  }

  // ---------- small stands ----------
  async function buyTreat(K, k, price, line) {
    if (!(await E.spend(price, `${E.ITEMS[k].name}`, { kind: 'buy', items: { [k]: 1 } }))) return K.say('Not enough Bloom Coins.');
    K.bubble('me', line); K.heartsAtMe(1);
    K.say(`${E.ITEMS[k].name} for ${price}. It's in the pantry to share.`);
  }
  function openFarmStand(K) {
    const body = UWB.panel.open('Farm stand');
    body.append(mk('p', 'empty', 'Fresh from the farm, cheaper than the store.'));
    const ul = mk('ul', 'plist');
    [['eggs', 6, 9], ['milk', 2, 7], ['strawberries', 3, 9], ['carrot', 3, 6], ['lettuce', 2, 6]].forEach(([k, n, pr]) => {
      const it = E.ITEMS[k]; if (!it) return;
      const li = mk('li'); li.append(mk('span', '', `${it.name} × ${n}`), mk('b', '', `${pr}`));
      const b = btn('Buy', 'tiny', async () => { b.disabled = true; if (!(await E.spend(pr, `${it.name} from the farm stand`, { kind: 'buy', items: { [k]: n } }))) { K.say('Not enough Bloom Coins.'); b.disabled = false; return; } K.say(`${it.name} × ${n} in the pantry.`); setTimeout(() => { b.disabled = false; }, 300); });
      li.append(b); ul.append(li);
    });
    body.append(ul);
  }
  async function petAnimals(K) {
    K.bubble('me', pick(['Hello little goat!', 'So fluffy!', 'Bunny!']));
    setTimeout(() => K.bubble('partner', pick(['Can we take one home?', 'Look at its ears!', 'Aww!'])), 1200);
    const r = await E.earn('farmpet', { love: 6, xp: 4, note: 'Petted the farm animals' });
    K.heartsAtMe(2);
    K.say(r ? 'The goat nibbles your sleeve. The bunnies hop over for a pat.' : 'The animals are happy to see you again.');
  }

  // ---------- fishing ----------
  const FISH = [['Bluegill', 6], ['Rainbow trout', 10], ['Golden carp', 14], ['Shy catfish', 12], ['Pink minnow', 5], ['Moon perch', 18]];
  function openFishing(K, phase = 'ready') {
    const body = UWB.panel.open('Fishing from the dock');
    const caught = E.rows().filter(r => r.kind === 'fish' && r.note).map(r => r.note.replace(/^Caught an? /, ''));
    body.append(mk('p', 'empty', 'Cast, wait for the bobber to dip, then reel in quickly. Every fish is let go again; Whispering Lake pays a small finder\'s reward.'));
    const pond = mk('div', 'fishing'); pond.innerHTML = '<svg viewBox="0 0 200 80" aria-hidden="true"><rect width="200" height="80" rx="12" fill="#8ec5e8"/><path d="M0,30 Q50,24 100,30 T200,30" stroke="#fff" stroke-width="2" fill="none" opacity=".6"/><g class="bobber"><circle cx="100" cy="44" r="7" fill="#fff" stroke="#6b5878" stroke-width="1.4"/><path d="M93,44 H107 A7,7 0 0 1 93,44Z" fill="#e4526e"/></g></svg>';
    body.append(pond);
    const go = btn('Cast the line', '', () => {
      if (E.cooling('fish')) return K.say(`The fish are wary. Try again in ${Math.ceil(E.cooling('fish') / 1000)} seconds.`);
      go.disabled = true; go.textContent = 'Waiting for a bite...';
      const wait = 1800 + Math.random() * 2800;
      setTimeout(() => {
        if (!pond.isConnected) return;
        pond.classList.add('bite'); go.disabled = false; go.textContent = 'Reel it in!';
        const t0 = Date.now();
        go.onclick = async () => {
          go.onclick = null; go.disabled = true; pond.classList.remove('bite');
          if (Date.now() - t0 > 1400) { go.textContent = 'It got away...'; K.say('Too slow, it got away. Cast again!'); setTimeout(() => pond.isConnected && openFishing(K), 1100); return; }
          const [name, coins] = pick(FISH);
          const r = await E.earn('fish', { coins, xp: 6, note: `Caught a ${name}` });
          K.say(r ? `You caught a ${name}! You let it go. +${coins} Bloom Coins.` : `You caught a ${name}!`);
          K.bubble('partner', pick(['Nice catch!', 'So shiny!', 'My turn next!']));
          setTimeout(() => pond.isConnected && openFishing(K), 1200);
        };
        setTimeout(() => { if (go.onclick && pond.isConnected) { go.onclick = null; pond.classList.remove('bite'); go.textContent = 'It got away...'; setTimeout(() => pond.isConnected && openFishing(K), 900); } }, 1500);
      }, wait);
    });
    body.append(go);
    const seen = [...new Set(caught)];
    body.append(mk('p', 'empty', `Catch log: ${seen.length ? seen.join(', ') : 'nothing yet'} (${seen.length} of ${FISH.length} kinds).`));
  }

  // ---------- the rowboat ----------
  let boat = null;
  function rowboat(K) {
    if (boat) return;
    const me = K.me(), q = K.partner();
    K.wakePartner();
    const el = K.fxBg('<g class="rowboat"><path d="M-30,-2 Q0,16 30,-2 L24,-10 H-24Z" fill="#c9a27a" stroke="#6b5878" stroke-width="1.4"/><path d="M-22,-8 H22" stroke="#a07a5e" stroke-width="2"/><path d="M-40,4 L-14,-6 M40,4 L14,-6" stroke="#8d6b54" stroke-width="2.4" class="oars"/></g>');
    boat = { t0: Date.now(), el, dur: 24 };
    me.sitting = { kind: 'trip:boat', i: 0 }; me.path = null;
    if (q.g.style.display !== 'none' && !K.partnerLive()) { q.sitting = { kind: 'trip:boat', i: 1 }; q.path = null; }
    K.say('You both climb into the rowboat and push off from the dock.');
    E.earn('boat', { love: 30, xp: 12, note: 'Rowed across Whispering Lake' }).then(r => { if (boat) boat.loved = !!r; });
  }
  function updateBoat(dt, K) {
    if (!boat) return;
    const me = K.me(), q = K.partner();
    const k = Math.min(1, (Date.now() - boat.t0) / 1000 / boat.dur), a = -Math.PI * 0.1 + k * Math.PI * 2;
    const x = LAKE.cx + Math.cos(a) * 4.2, y = LAKE.cy + Math.sin(a) * 2.9;
    const p = I.P(x, y, 0);
    boat.el.setAttribute("transform", `translate(${p[0].toFixed(1)},${p[1].toFixed(1)}) scale(1.7)`);
    if (me.sitting && me.sitting.kind === 'trip:boat') { me.x = x - 0.25; me.y = y - 0.05; me.view = { v: 'SE', flip: -Math.sign(Math.cos(a + Math.PI / 2)) || 1 }; }
    if (q.sitting && q.sitting.kind === 'trip:boat') { q.x = x + 0.25; q.y = y + 0.05; q.view = { v: 'SE', flip: -(Math.sign(Math.cos(a + Math.PI / 2)) || 1) }; }
    if (!boat.mid && k > 0.5) { boat.mid = true; K.bubble('partner', pick(['It\'s so quiet out here.', 'Look, a heron!', 'I could stay here forever.'])); K.heartsAtMe(3); }
    const done = k >= 1, left = !(me.sitting && me.sitting.kind === 'trip:boat');
    if (done || left) {
      boat.el.remove();
      [me, q].forEach(a => { if (a.sitting && a.sitting.kind === 'trip:boat') a.sitting = null; });
      me.x = LAKE.dock.x + 2.6; me.y = LAKE.dock.y - 0.6; q.x = LAKE.dock.x + 4.4; q.y = LAKE.dock.y - 1.8;
      if (done) K.say(boat.loved ? 'Back at the dock after a slow loop of the lake. +30 love.' : 'Back at the dock after a slow loop of the lake.');
      boat = null;
    }
  }

  // ---------- carnival rides and games ----------
  function ferris(K) {
    if (!TR.isOpen('carnival')) return K.say('The carnival is closed. It opens at 4 pm.');
    (async () => {
      if (!(await E.spend(10, 'Ferris wheel for two', { kind: 'carnival' }))) return K.say('Not enough Bloom Coins.');
      K.wakePartner();
      const ov = mk('div', 'ferrisview');
      ov.innerHTML = `<svg viewBox="0 0 320 200" aria-hidden="true"><rect width="320" height="200" fill="#2c2850"/>${Array.from({ length: 40 }, (_, i) => `<circle class="twinkle" style="animation-delay:${-i * 0.17}s" cx="${(i * 73) % 320}" cy="${(i * 37) % 110}" r="${1 + (i % 3) * 0.5}" fill="#fff6c9"/>`).join('')}<circle cx="260" cy="40" r="16" fill="#fff1c9"/><path d="M0,150 Q80,120 160,140 T320,130 V200 H0Z" fill="#3f3a6b"/>${Array.from({ length: 26 }, (_, i) => `<circle cx="${10 + i * 12}" cy="${150 + (i % 4) * 9}" r="2.2" fill="${['#ffd27f', '#ff8fa3', '#fff6c9'][i % 3]}"/>`).join('')}<text x="160" y="186" text-anchor="middle" font-size="11" fill="#fff6c9" font-weight="700">Bloom Valley from the top of the Ferris wheel</text></svg><div class="fwords"></div>`;
      document.getElementById('stage').append(ov);
      const words = ov.querySelector('.fwords');
      setTimeout(() => { words.textContent = `${C().names[role() === 'you' ? 'her' : 'you']}: "Look, you can see our house from here!"`; }, 1400);
      setTimeout(() => { words.textContent = 'You hold hands as the car stops right at the top.'; }, 4200);
      setTimeout(async () => {
        ov.classList.add('out'); setTimeout(() => ov.remove(), 600);
        const r = await E.earn('ferris', { love: 40, xp: 15, note: 'Rode the Ferris wheel at Starlight Carnival' });
        K.heartsAtMe(5); K.say(r ? 'What a view. +40 love.' : 'What a view, every time.');
      }, 7200);
    })();
  }
  async function carousel(K) {
    if (!TR.isOpen('carnival')) return K.say('The carnival is closed. It opens at 4 pm.');
    if (!(await E.spend(6, 'Carousel for two', { kind: 'carnival' }))) return K.say('Not enough Bloom Coins.');
    K.bubble('me', 'Wheee!'); setTimeout(() => K.bubble('partner', 'I got the pink horse!'), 900);
    const r = await E.earn('carousel', { love: 10, xp: 5, note: 'Rode the carousel' });
    K.heartsAtMe(2); K.say(r ? 'Round and round to the music box tune. +10 love.' : 'Round and round to the music box tune.');
  }
  const PRIZES = ['plushBear', 'plushBunny'];
  function openRingToss(K, state) {
    if (!TR.isOpen('carnival')) return K.say('The carnival is closed. It opens at 4 pm.');
    const body = UWB.panel.open('Ring toss');
    const won = E.hasRecord(`prize-${day()}`) || (UWB.build.owned && false);
    if (!state) {
      body.append(mk('p', 'empty', `Three rings for 5 Bloom Coins. Land 2 of 3 to win a plush${won ? ' (you already won today\'s prize, but you can still play)' : ' for your home'}. Tap "Throw" when the marker is in the pink zone.`));
      const b = btn('Play · 5', '', async () => { b.disabled = true; if (!(await E.spend(5, 'Ring toss', { kind: 'carnival' }))) { K.say('Not enough Bloom Coins.'); b.disabled = false; return; } openRingToss(K, { left: 3, hits: 0 }); });
      body.append(b);
      return;
    }
    body.append(mk('p', 'empty', `Rings left: ${state.left} · hits: ${state.hits}`));
    const bar = mk('div', 'tossbar'); const mark = mk('i'); bar.append(mk('b'), mark); body.append(bar);
    const t0 = performance.now();
    const throwB = btn('Throw!', '', async () => {
      const ph = ((performance.now() - t0) / 1100) % 2, pos = ph < 1 ? ph : 2 - ph;
      const hit = pos > 0.42 && pos < 0.58;
      state.left--; if (hit) state.hits++;
      K.bubble('me', hit ? 'Ringer!' : 'So close!');
      if (state.left > 0) return openRingToss(K, state);
      if (state.hits >= 2) {
        const id = pick(PRIZES), first = !E.hasRecord(`prize-${day()}`);
        if (first) { await E.checkout(`prize-${day()}`, 0, {}, `Won a ${UWB.catalog.BY_ID[id].name} at ring toss`, 'prize'); await UWB.build.purchase(id, 0, { free: true, uid: `prize-${day()}`, where: 'Starlight Carnival' }); }
        K.heartsAtMe(3);
        K.say(first ? `You win a ${UWB.catalog.BY_ID[id].name}! It's waiting in Build Mode storage at home.` : 'You win again! (One prize a day; this one goes back on the shelf.)');
      } else K.say(`${state.hits} of 3. Almost! Try again?`);
      openRingToss(K);
    });
    body.append(throwB);
  }

  // ---------- photos at each place ----------
  function photo(K) { const id = TR.destAt(K.me()); K.takePhoto(id ? DEST[id].name : 'Bloom Valley'); }

  // ---------- bikes ----------
  const ownsBikes = () => E.hasRecord('bikes');
  function openBikes(K) {
    const body = UWB.panel.open('Bloom Bikes');
    if (!ownsBikes()) {
      body.append(mk('p', 'empty', `A matching pair of bikes, pink and blue, yours to keep: ${TR.BIKES_PRICE} Bloom Coins. Ride them anywhere outdoors in town and at the places you visit by train. They're almost twice as fast as walking.`));
      const b = btn(`Buy the bikes · ${TR.BIKES_PRICE}`, '', async () => { b.disabled = true; const ok = await E.charge('bikes', TR.BIKES_PRICE, 'Bloom Bikes, a pair', 'bikes'); if (!ok) { K.say('Not enough Bloom Coins.'); b.disabled = false; return; } K.heartsAtMe(3); K.say('Two shiny Bloom Bikes! Hop on any time from here, or from the bike button.'); openBikes(K); });
      b.disabled = E.totals().coins < TR.BIKES_PRICE; body.append(b);
      return;
    }
    body.append(mk('p', 'empty', K.riding() ? 'You are riding. Bikes stay outside: they wait by the door when you go into a building or through the gate at home.' : 'Your bikes are here and ready.'));
    body.append(btn(K.riding() ? 'Get off the bikes' : 'Hop on together', '', () => { UWB.panel.close(); K.setRiding(!K.riding()); }));
  }

  // ---------- the actions near you ----------
  function acts(K) {
    const me = K.me(), out = [];
    // station platform in town
    if (me.y > 83 && me.x < 45) out.push({ id: 'station', at: STATION.board, r: 2.0, icon: 'map', label: 'Take the train', run: () => openTravel(K) });
    // bikes in the park
    if (me.x < 15 && me.y > 44 && me.y < 56) out.push({ id: 'bikes', at: RACK.at, r: 1.1, icon: 'star', label: ownsBikes() ? 'Bloom Bikes' : 'Bloom Bikes · for sale', run: () => openBikes(K) });
    const where = TR.destAt(me); if (!where) return out;
    const d = DEST[where], st = tripState();
    out.push({ id: 'trip:home', at: d.home, r: 1.4, icon: 'map', label: 'Take the train', run: () => openTravel(K) });
    if (where === 'beach') {
      BEACH.shells.forEach(([x, y], i) => { if (!st.shells.includes(i)) out.push({ id: 'trip:shell' + i, at: { x: x + 0.5, y }, r: 0.8, icon: 'wave', label: 'Pick up a seashell', run: () => pickShell(K, i) }); });
      out.push({ id: 'trip:castle', at: { x: BEACH.castle.x + 0.9, y: BEACH.castle.y + 0.6 }, r: 1.1, icon: 'home', label: st.castle >= 3 ? 'Admire the sandcastle' : 'Build a sandcastle', run: () => buildCastle(K) });
      out.push({ id: 'trip:icecream', at: { x: 289.7, y: 4.2 }, r: 1.1, icon: 'cookie', label: 'Ice cream cart · 8', run: () => buyTreat(K, 'icecream', 8, 'Strawberry, please!') });
      [0, 1].forEach(i => out.push({ id: 'trip:towel' + i, at: SEATS['trip:towel' + i].stand, r: 1.0, icon: 'heart', label: 'Watch the waves together', run: () => K.sitHere('trip:towel' + i, true, async () => { const r = await E.earn('beach', { love: 30, xp: 10, note: 'Watched the waves at Peach Beach' }); K.say(r ? 'The waves roll in, soft and slow. +30 love.' : 'The waves roll in, soft and slow.'); }) }));
      out.push({ id: 'trip:wade', at: BEACH.wade, r: 1.0, icon: 'wave', label: 'Paddle in the water', run: () => { K.bubble('me', 'Cold! Cold!'); setTimeout(() => K.bubble('partner', 'Splash attack!'), 900); K.sparkle(BEACH.wade.x - 0.4, BEACH.wade.y, 4); E.earn('paddle', { love: 6, xp: 3, note: 'Paddled at Peach Beach' }); } });
      out.push({ id: 'trip:photo', at: { x: 287.5, y: 16.4 }, r: 1.0, icon: 'camera', label: 'Take a photo', run: () => photo(K) });
    }
    if (where === 'lake') {
      out.push({ id: 'trip:boat', at: { x: LAKE.dock.x + 2.4, y: LAKE.dock.y - 0.9 }, r: 1.0, icon: 'heart', label: 'Row out together', run: () => rowboat(K) });
      out.push({ id: 'trip:fish', at: { x: LAKE.dock.x + 2.4, y: LAKE.dock.y + 1.0 }, r: 1.0, icon: 'wave', label: 'Fish from the dock', run: () => openFishing(K) });
      out.push({ id: 'trip:camp', at: SEATS['trip:camp'].stand, r: 1.1, icon: 'fire', label: 'Toast marshmallows', run: () => K.sitHere('trip:camp', true, async () => { K.bubble('me', 'Golden brown...'); setTimeout(() => K.bubble('partner', 'Mine caught fire!'), 1300); const r = await E.earn('campfire', { love: 20, xp: 8, note: 'Toasted marshmallows at Whispering Lake' }); K.say(r ? 'Sticky fingers by the campfire. +20 love.' : 'Sticky fingers by the campfire.'); }) });
      out.push({ id: 'trip:photo', at: { x: 325.1, y: 93.4 }, r: 1.0, icon: 'camera', label: 'Take a photo', run: () => photo(K) });
    }
    if (where === 'farm') {
      FARM.rows.forEach((y, i) => { if (!st.rows.includes(i)) out.push({ id: 'trip:row' + i, at: { x: FARM.rowX[1] + 0.6, y: y + 0.3 }, r: 0.9, icon: 'basket', label: 'Pick strawberries', run: () => pickBerries(K, i) }); });
      out.push({ id: 'trip:pet', at: { x: 361.0, y: 43.8 }, r: 1.2, icon: 'paw', label: 'Pet the animals', run: () => petAnimals(K) });
      out.push({ id: 'trip:stand', at: { x: 346.2, y: 44.2 }, r: 1.0, icon: 'basket', label: 'Farm stand', run: () => openFarmStand(K) });
      out.push({ id: 'trip:photo', at: { x: 352.1, y: 45.8 }, r: 1.0, icon: 'camera', label: 'Take a photo', run: () => photo(K) });
    }
    if (UWB.trips2) UWB.trips2.acts(K, where).forEach(a => out.push(a));
    if (where === 'carnival') {
      out.push({ id: 'trip:ferris', at: { x: CARN.wheel.x, y: CARN.wheel.y + 1.2 }, r: 1.3, icon: 'heart', label: 'Ferris wheel for two · 10', run: () => ferris(K) });
      out.push({ id: 'trip:carousel', at: { x: CARN.carousel.x, y: CARN.carousel.y + 3.4 }, r: 1.2, icon: 'star', label: 'Ride the carousel · 6', run: () => carousel(K) });
      out.push({ id: 'trip:ringtoss', at: { x: CARN.booth.x, y: CARN.booth.y + 1.2 }, r: 1.2, icon: 'gift', label: 'Ring toss', run: () => openRingToss(K) });
      out.push({ id: 'trip:candy', at: { x: CARN.candy.x, y: CARN.candy.y + 1.0 }, r: 1.0, icon: 'cookie', label: 'Cotton candy · 7', run: () => buyTreat(K, 'cottoncandy', 7, 'So fluffy!') });
      out.push({ id: 'trip:photo', at: { x: 403.5, y: 94.6 }, r: 1.0, icon: 'camera', label: 'Take a photo', run: () => photo(K) });
    }
    return out;
  }
  // shared sandcastle record
  let un = null;
  function start(K) { stop(); un = S().watchDoc('trips/castle', d => { castle = d && d.day ? d : null; K.tripChanged(); }); }
  function stop() { if (un) un(); un = null; if (boat) { boat.el.remove(); boat = null; } }

  return { acts, seat, tripState, updateBoat, openTravel, openBikes, ownsBikes, start, stop };
})();
