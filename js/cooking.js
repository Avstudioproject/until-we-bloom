// Cooking together: pick a recipe, use real ingredients from the pantry, and play little cooking games.
// One of you chops while the other minds the stove. Dishes go into the pantry to eat, share or sell.
window.UWB = window.UWB || {};

UWB.cooking = (() => {
  const E = UWB.econ, ICON = (n, s) => UWB.icons.svg(n, s);
  const C = () => UWB.config;
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (text, cls, f) => { const b = mk('button', cls || '', text); b.type = 'button'; b.addEventListener('click', f); return b; };

  // steps: chop (tap in the green), stir (tap fast), fry/bake (stop the heat in the golden zone), brew (one tap), plate (pick a garnish)
  const RECIPES = [
    { id: 'cookies', name: 'Chocolate chip cookies', lv: 1, need: { flour: 1, sugar: 1, butter: 1, eggs: 1, chocolate: 1 }, steps: ['stir', 'bake'], out: 'cookies' },
    { id: 'pancakes', name: 'Fluffy pancakes', lv: 1, need: { flour: 1, eggs: 1, milk: 1, butter: 1 }, steps: ['stir', 'fry', 'plate'], out: 'pancakes', secret: 'heartPancakes' },
    { id: 'omelette', name: 'Cheesy omelette', lv: 1, need: { eggs: 2, cheese: 1, milk: 1 }, steps: ['stir', 'fry', 'plate'], out: 'omelette' },
    { id: 'salad', name: 'Garden salad', lv: 1, need: { lettuce: 1, tomato: 1, carrot: 1 }, steps: ['chop', 'plate'], out: 'salad' },
    { id: 'sandwich', name: 'Picnic sandwiches', lv: 1, need: { bread: 1, cheese: 1, lettuce: 1 }, steps: ['chop', 'plate'], out: 'sandwich' },
    { id: 'pasta', name: 'Pasta pomodoro', lv: 2, need: { pasta: 1, tomato: 2, cheese: 1 }, steps: ['chop', 'stir', 'plate'], out: 'pasta', secret: 'lovePasta' },
    { id: 'friedRice', name: 'Fried rice', lv: 2, need: { rice: 1, eggs: 1, carrot: 1 }, steps: ['chop', 'fry', 'plate'], out: 'friedRice' },
    { id: 'stew', name: 'Chicken stew', lv: 3, need: { chicken: 1, carrot: 2, rice: 1 }, steps: ['chop', 'stir', 'plate'], out: 'stew' },
    { id: 'salmon', name: 'Salmon dinner', lv: 3, need: { salmon: 1, rice: 1, lettuce: 1 }, steps: ['chop', 'fry', 'plate'], out: 'salmon' },
    { id: 'crumble', name: 'Apple crumble', lv: 3, need: { apple: 2, flour: 1, butter: 1, sugar: 1 }, steps: ['chop', 'stir', 'bake'], out: 'crumble' },
    { id: 'shortcake', name: 'Strawberry shortcake', lv: 4, need: { flour: 1, eggs: 1, sugar: 1, strawberries: 2, cream: 1, vanilla: 1 }, steps: ['chop', 'stir', 'bake', 'plate'], out: 'shortcake' },
    { id: 'coffee', name: 'Coffee for two', lv: 1, need: { coffee: 1 }, steps: ['brew'], drink: true },
    { id: 'tea', name: 'Tea for two', lv: 1, need: { tea: 1 }, steps: ['brew'], drink: true },
    { id: 'cocoa', name: 'Hot cocoa for two', lv: 1, need: { cocoa: 1, milk: 1 }, steps: ['stir'], drink: true }
  ];
  // Secret recipes appear after cooking their base dish perfectly; they need a special extra.
  const SECRETS = {
    heartPancakes: { id: 'heartPancakes', name: 'Heart pancakes', from: 'pancakes', need: { flour: 1, eggs: 1, milk: 1, butter: 1, strawberries: 1 }, steps: ['stir', 'fry', 'plate'], out: 'heartPancakes' },
    lovePasta: { id: 'lovePasta', name: 'Love-heart pasta', from: 'pasta', need: { pasta: 1, tomato: 2, cheese: 1, cream: 1 }, steps: ['chop', 'stir', 'plate'], out: 'lovePasta' }
  };
  const known = id => E.rows().some(r => r.id === 'secret-' + id);
  const all = () => RECIPES.concat(Object.values(SECRETS).filter(s => known(s.id)));
  const needText = need => Object.entries(need).map(([k, q]) => `${q > 1 ? q + ' ' : ''}${E.ITEMS[k].name.toLowerCase()}`).join(', ');

  let K = null;  // the home scene's helpers
  function open(k) {
    K = k;
    const body = UWB.panel.open('Cook together');
    const t = E.totals(), lv = t.homeLv, items = t.items;
    const partner = K.helper();
    body.append(mk('p', 'empty', partner ? `${partner} is here to help: one of you chops while the other minds the stove.` : 'Cooking alone today. Dishes cooked together earn love.'));
    const ul = mk('ul', 'plist recipes');
    all().forEach(r => {
      const li = mk('li');
      const missing = Object.entries(r.need).filter(([k2, q]) => (items[k2] || 0) < q);
      const locked = r.lv && lv < r.lv;
      li.className = locked ? 'locked' : missing.length ? 'missing' : '';
      li.innerHTML = ICON(locked ? 'lock' : r.drink ? 'heart' : 'cookie', 18);
      const s = mk('span', '', r.name);
      s.append(mk('small', '', locked ? ` · unlocks at Household Level ${r.lv}` : ` · ${needText(r.need)}${missing.length ? ` · missing ${missing.map(([k2]) => E.ITEMS[k2].name.toLowerCase()).join(', ')}` : ''}`));
      if (SECRETS[r.id]) s.prepend(mk('b', 'secret', '★ '));
      li.append(s);
      const b = btn('Cook', 'tiny', () => start(r));
      b.disabled = locked || missing.length > 0;
      li.append(b);
      ul.append(li);
    });
    body.append(ul);
    const row = mk('div', 'row');
    row.append(btn('Open the pantry', 'ghost', () => UWB.progress.openPantry()));
    body.append(row);
    body.append(mk('p', 'empty', 'Ingredients come from Bloom Mart or instant delivery. A perfect dish might reveal a secret recipe.'));
  }

  // ---------- one cooking session ----------
  let run = null;
  async function start(r) {
    if (!E.have(r.need)) return K.say('Missing ingredients.');
    await E.use(r.need, `Cooked ${r.name.toLowerCase()}`, 'ingredients');
    run = { r, i: 0, score: 0, max: 0, burnt: false, garnish: null };
    K.gather();
    next();
  }
  function stage(title, hint) {
    const body = UWB.panel.open(run.r.name);
    const head = mk('div', 'cookhead');
    head.append(mk('strong', '', title), mk('small', '', `Step ${run.i + 1} of ${run.r.steps.length}`));
    body.append(head);
    if (hint) body.append(mk('p', 'empty', hint));
    const helper = K.helper();
    if (helper && run.r.steps.length > 1) {
      const f = btn(`Throw flour at ${helper}`, 'ghost tiny flourbtn', () => { K.flourFight(); f.disabled = true; });
      body.append(f);
    }
    return body;
  }
  function next() {
    if (!run) return;
    if (run.i >= run.r.steps.length) return finish();
    const step = run.r.steps[run.i];
    const done = (pts, max, burnt) => { run.score += pts; run.max += max; if (burnt) run.burnt = true; run.i++; setTimeout(next, 650); };
    const helper = K.helper();
    if (step === 'chop') timing(stage('Chop', helper ? `${helper} is heating the stove. Tap Chop when the knife is over a green mark.` : 'Tap Chop when the knife is over a green mark.'), 'Chop', 4, (h, n) => done(h, n));
    else if (step === 'stir') mash(stage(run.r.drink ? 'Mix' : 'Stir', 'Tap as fast as you can until the bowl is full!'), 'Stir', 14, 4.5, (ok) => done(ok ? 2 : 1, 2));
    else if (step === 'fry' || step === 'bake') heat(stage(step === 'fry' ? 'Fry' : 'Bake', helper ? `${helper} is watching the heat with you. Stop it in the golden zone. Too late and it burns!` : 'Stop the heat in the golden zone. Too late and it burns!'), step === 'fry' ? 'Flip!' : 'Take it out!', (pts, burnt) => done(pts, 3, burnt));
    else if (step === 'brew') { const b = stage('Brew', 'Pour it with love.'); b.append(btn('Pour', '', () => done(2, 2))); }
    else if (step === 'plate') {
      const b = stage('Plate it', 'Pick a little garnish.');
      const row = mk('div', 'row');
      [['heart', 'A heart'], ['leaf', 'Fresh herbs'], ['star', 'A sprinkle of stars']].forEach(([k, n]) => row.append(btn(n, 'ghost', () => { run.garnish = k; done(1, 1); })));
      b.append(row);
    }
  }
  // tap when the knife is over a green mark
  function timing(body, label, tries, cb) {
    const bar = mk('div', 'cookbar'), knife = mk('i', 'knife');
    const zones = [0.2, 0.5, 0.8].map(c => { const z = mk('b', 'zone'); z.style.left = `${(c - 0.06) * 100}%`; z.style.width = '12%'; bar.append(z); return c; });
    bar.append(knife); body.append(bar);
    const info = mk('p', 'cookinfo', `${tries} chops left`); body.append(info);
    let t0 = performance.now(), hits = 0, left = tries, raf = 0;
    const pos = () => { const t = (performance.now() - t0) / 1100; return Math.abs((t % 2) - 1); };
    const loop = () => { knife.style.left = `${pos() * 100}%`; raf = requestAnimationFrame(loop); };
    loop();
    const b = btn(label, '', () => {
      const p = pos(), hit = zones.some(c => Math.abs(p - c) < 0.065);
      if (hit) hits++;
      knife.classList.remove('hit', 'miss'); void knife.offsetWidth; knife.classList.add(hit ? 'hit' : 'miss');
      left--; info.textContent = hit ? `Chop! ${left} left` : `Oops, a wonky slice. ${left} left`;
      if (!left) { cancelAnimationFrame(raf); b.disabled = true; cb(hits >= tries - 1 ? 3 : hits >= 2 ? 2 : 1, 3); }
    });
    body.append(b);
    keyTo(b);
  }
  // tap fast to fill the bowl
  function mash(body, label, goal, secs, cb) {
    const ring = mk('div', 'cookfill'), fill = mk('i'); ring.append(fill); body.append(ring);
    const info = mk('p', 'cookinfo', `${secs} seconds`); body.append(info);
    let n = 0, startT = 0, over = false;
    const tick = setInterval(() => { if (!startT || over) return; const left = secs - (performance.now() - startT) / 1000; info.textContent = left > 0 ? `${left.toFixed(1)} seconds` : ''; if (left <= 0) { over = true; clearInterval(tick); b.disabled = true; cb(n >= goal); } }, 100);
    const b = btn(label, '', () => { if (over) return; if (!startT) startT = performance.now(); n++; fill.style.height = `${Math.min(100, n / goal * 100)}%`; if (n >= goal) { over = true; clearInterval(tick); b.disabled = true; info.textContent = 'Perfectly mixed!'; cb(true); } });
    body.append(b);
    keyTo(b);
  }
  // stop the heat in the golden zone
  function heat(body, label, cb) {
    const bar = mk('div', 'cookheat'), lvl = mk('i'), gold = mk('b'); bar.append(gold, lvl); body.append(bar);
    const info = mk('p', 'cookinfo', 'Heating up...'); body.append(info);
    const t0 = performance.now(), dur = 4200; let raf = 0, done = false;
    const end = v => {
      if (done) return; done = true; cancelAnimationFrame(raf); b.disabled = true;
      if (v > 1) { info.textContent = 'Oh no, it burnt!'; K.smoke(); cb(0, true); }
      else if (v >= 0.62 && v <= 0.82) { info.textContent = 'Golden and perfect!'; cb(3, false); }
      else if (v > 0.82) { info.textContent = 'A little crispy, still yummy.'; cb(2, false); }
      else { info.textContent = 'A bit pale, but okay.'; cb(1, false); }
    };
    const loop = () => { const v = (performance.now() - t0) / dur; lvl.style.width = `${Math.min(100, v * 100)}%`; if (v > 1.08) end(v); else raf = requestAnimationFrame(loop); };
    loop();
    const b = btn(label, '', () => end((performance.now() - t0) / dur));
    body.append(b);
    keyTo(b);
  }
  function keyTo(b) {
    const h = e => { if (!b.isConnected) { removeEventListener('keydown', h); return; } if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); if (!b.disabled) b.click(); } };
    addEventListener('keydown', h);
  }
  async function finish() {
    const r = run.r, q = run.max ? run.score / run.max : 1;
    const together = !!K.helper();
    const perfect = q >= 0.95 && !run.burnt;
    let made = run.burnt ? 'burnt' : r.out;
    const body = UWB.panel.open(r.name);
    const stars = run.burnt ? 0 : q >= 0.95 ? 3 : q >= 0.7 ? 2 : 1;
    body.append(mk('div', 'cookstars', '★'.repeat(stars) + '☆'.repeat(3 - stars)));
    if (r.drink) {
      body.append(mk('p', '', `Two warm cups, made ${together ? 'together' : 'with love'}.`));
      E.earn('treat', { love: together ? 8 : 4, xp: 4, note: `Made ${r.name.toLowerCase()}` });
      K.share(r.name);
    } else if (made === 'cookies') {
      K.setCookies(4);
      body.append(mk('p', '', 'Fresh cookies are on the kitchen counter. Eat them together at the table!'));
    } else {
      await E.give({ ['meal_' + made]: 1 }, `Cooked ${E.ITEMS['meal_' + made].name.toLowerCase()}`, 'meal');
      body.append(mk('p', '', run.burnt ? 'It came out a little burnt... you both laugh about it anyway. It went into the pantry.' : `Ready! ${E.ITEMS['meal_' + made].name}${run.garnish ? `, with ${run.garnish === 'heart' ? 'a little heart' : run.garnish === 'leaf' ? 'fresh herbs' : 'a sprinkle of stars'} on top` : ''}. It's waiting in the pantry: serve it at the dining table, or sell it.`));
    }
    E.earn('cook', { love: together && !r.drink ? E.LOVE.cook : 0, xp: r.drink ? 5 : 20, note: `Cooked ${r.name.toLowerCase()}` });
    if (perfect && r.secret && !known(r.secret)) {
      await UWB.store.set('ledger/secret-' + r.secret, { who: (UWB.me && UWB.me.get()) || 'you', t: Date.now(), kind: 'secret', xp: 25, note: `Discovered ${SECRETS[r.secret].name}` });
      body.append(mk('p', 'secretfound', `★ Secret recipe discovered: ${SECRETS[r.secret].name}!`));
    }
    K.cooked(made, perfect);
    const row = mk('div', 'row');
    row.append(btn('Cook something else', 'ghost', () => open(K)), btn('Done', '', () => UWB.panel.close()));
    body.append(row);
    run = null;
  }

  // ---------- eating and sharing ----------
  function meals() { const t = E.totals().items; return Object.keys(E.MEALS).filter(k => (t['meal_' + k] || 0) > 0).map(k => ({ id: k, n: t['meal_' + k], name: E.MEALS[k].name })); }
  return { open, RECIPES, SECRETS, meals, all };
})();
