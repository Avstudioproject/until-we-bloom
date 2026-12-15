// The love bar, household level, wallet, savings, quests and pantry, drawn into the home HUD.
window.UWB = window.UWB || {};

UWB.progress = (() => {
  const E = UWB.econ, ICON = (n, s) => UWB.icons.svg(n, s);
  const C = () => UWB.config;
  let hooks = {};
  let ui = null;
  let un = null;

  const fmt = n => Math.round(n).toLocaleString();
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (text, cls, f) => { const b = mk('button', cls || '', text); b.type = 'button'; b.addEventListener('click', f); return b; };

  // ---------- HUD ----------
  function mount(hud, h) {
    hooks = h || {};
    const tl = hud.querySelector('.tl');
    const old = tl.querySelector('.lvl');
    if (old) old.remove();
    const wrap = mk('div', 'prog');
    wrap.innerHTML = `
<button type="button" class="lovebar" aria-label="Our love level">${ICON('heart', 18)}<span class="lvl-t"><b class="lv"></b><span class="bar"><i></i></span><small class="pts"></small></span></button>
<div class="chips"><button type="button" class="chip homelv" aria-label="Household level">${ICON('home', 14)}<b></b></button><button type="button" class="chip quests" aria-label="Today's activities">${ICON('quest', 14)}<b></b></button></div>`;
    tl.append(wrap);
    ui = { wrap, love: wrap.querySelector('.lovebar'), lv: wrap.querySelector('.lv'), fill: wrap.querySelector('.bar i'), pts: wrap.querySelector('.pts'), home: wrap.querySelector('.homelv b'), quests: wrap.querySelector('.quests'), qn: wrap.querySelector('.quests b'), coins: hud.querySelector('.coins') };
    ui.love.addEventListener('click', openLove);
    wrap.querySelector('.homelv').addEventListener('click', openHome);
    ui.quests.addEventListener('click', openQuests);
    if (ui.coins) { ui.coins.setAttribute('role', 'button'); ui.coins.tabIndex = 0; ui.coins.addEventListener('click', openWallet); ui.coins.classList.add('tap'); }
    if (un) un();
    un = E.onChange(render);
    E.start();
  }
  function unmount() { if (un) un(); un = null; ui = null; }

  function render(t, prev) {
    if (!ui) return;
    ui.lv.textContent = `Lv ${t.loveLv}`;
    ui.pts.textContent = `${fmt(t.loveInto)} / ${fmt(t.loveNeed)}`;
    ui.fill.style.width = `${Math.min(100, t.loveInto / t.loveNeed * 100).toFixed(1)}%`;
    ui.home.textContent = `Home ${t.homeLv}`;
    const coinsB = ui.coins && ui.coins.querySelector('b');
    if (coinsB) coinsB.textContent = fmt(t.coins);
    const q = E.quests();
    const all = q.daily.concat(q.weekly);
    const ready = all.filter(x => x.done && !x.claimed).length;
    ui.qn.textContent = `${q.daily.filter(x => x.done).length}/${q.daily.length}`;
    ui.quests.classList.toggle('ready', ready > 0);
    if (!prev) return;
    const dl = t.love - prev.love, dc = t.coins - prev.coins, dx = t.xp - prev.xp;
    if (dl > 0) { floatText(ui.love, `+${fmt(dl)}`, 'love'); ui.love.classList.remove('gain'); void ui.love.offsetWidth; ui.love.classList.add('gain'); if (hooks.hearts) hooks.hearts(Math.min(6, 1 + Math.round(dl / 8))); }
    if (dc && ui.coins) floatText(ui.coins, `${dc > 0 ? '+' : '−'}${fmt(Math.abs(dc))}`, dc > 0 ? 'coin' : 'spend');
    if (dx > 0) floatText(ui.wrap.querySelector('.homelv'), `+${fmt(dx)} xp`, 'xp');
    if (t.loveLv > prev.loveLv) celebrate('love', t.loveLv);
    else if (t.homeLv > prev.homeLv) celebrate('home', t.homeLv);
  }
  function floatText(anchor, text, kind) {
    if (!anchor) return;
    const r = anchor.getBoundingClientRect(), s = document.getElementById('stage').getBoundingClientRect();
    const f = mk('span', `floattxt ${kind}`, text);
    f.style.left = `${r.left - s.left + r.width / 2}px`;
    f.style.top = `${r.bottom - s.top}px`;
    document.getElementById('stage').append(f);
    setTimeout(() => f.remove(), 1600);
  }
  function celebrate(kind, lv) {
    const stage = document.getElementById('stage');
    const o = mk('div', 'levelup ' + kind);
    const unlock = kind === 'love' ? E.UNLOCKS.filter(u => u.lv === lv).map(u => u.text) : [];
    o.innerHTML = `<div class="lu-card">${ICON(kind === 'love' ? 'heart' : 'home', 64)}<strong></strong><span></span></div>`;
    o.querySelector('strong').textContent = kind === 'love' ? `Love Level ${lv}!` : `Household Level ${lv}!`;
    o.querySelector('span').textContent = unlock.length ? `Unlocked: ${unlock.join(', ')}` : kind === 'love' ? 'Your love keeps growing.' : 'Your little home is growing.';
    for (let i = 0; i < 26; i++) {
      const c = mk('i', 'confetti');
      c.style.setProperty('--x', `${(Math.random() * 100).toFixed(1)}%`);
      c.style.setProperty('--d', `${(Math.random() * 0.8).toFixed(2)}s`);
      c.style.setProperty('--c', ['#f7a8c4', '#c7b3f0', '#ffd27f', '#a8e6cf', '#9fc8f0', '#ff8fa3'][i % 6]);
      o.append(c);
    }
    o.addEventListener('click', () => o.remove());
    stage.append(o);
    if (hooks.hearts) hooks.hearts(8);
    setTimeout(() => o.remove(), 4200);
  }

  // ---------- panels ----------
  function openLove() {
    const t = E.totals();
    const body = UWB.panel.open('Our love');
    const head = mk('div', 'pstat');
    head.innerHTML = `${ICON('heart', 34)}<div><strong></strong><span></span><div class="bar big"><i></i></div></div>`;
    head.querySelector('strong').textContent = `Love Level ${t.loveLv}`;
    head.querySelector('span').textContent = `${fmt(t.loveInto)} of ${fmt(t.loveNeed)} points to the next level · ${fmt(t.love)} in total`;
    head.querySelector('.bar i').style.width = `${Math.min(100, t.loveInto / t.loveNeed * 100)}%`;
    body.append(head);
    body.append(mk('h4', '', 'Unlocks'));
    const ul = mk('ul', 'plist');
    E.UNLOCKS.forEach(u => { const li = mk('li', t.loveLv >= u.lv ? 'got' : 'locked'); li.innerHTML = ICON(t.loveLv >= u.lv ? 'star' : 'lock', 18); li.append(mk('span', '', `Lv ${u.lv} · ${u.text}`)); ul.append(li); });
    body.append(ul);
    body.append(mk('h4', '', 'Ways to earn love'));
    const earn = mk('ul', 'plist two');
    const names = { hands: 'Holding hands', hug: 'Hugging', kiss: 'Kissing', flowers: 'Giving flowers', cook: 'Baking together', eat: 'Eating together', movie: 'Movie night', sleep: 'Sleeping together' };
    Object.keys(names).forEach(k => { const li = mk('li'); li.append(mk('span', '', names[k]), mk('b', '', `+${E.LOVE[k]}`)); earn.append(li); });
    body.append(earn);
    body.append(mk('p', 'empty', 'Every other little moment earns a few points too. Each kind of moment can earn again after a short rest, and love never goes down while either of you is away.'));
  }
  function openHome() {
    const t = E.totals();
    const body = UWB.panel.open('Our household');
    const head = mk('div', 'pstat');
    head.innerHTML = `${ICON('home', 34)}<div><strong></strong><span></span><div class="bar big home"><i></i></div></div>`;
    head.querySelector('strong').textContent = `Household Level ${t.homeLv}`;
    head.querySelector('span').textContent = `${fmt(t.homeInto)} of ${fmt(t.homeNeed)} experience to the next level`;
    head.querySelector('.bar i').style.width = `${Math.min(100, t.homeInto / t.homeNeed * 100)}%`;
    body.append(head);
    body.append(mk('p', 'empty', 'Household experience comes from looking after your home: feeding the pups, planting flowers, baking, movie nights, leaving notes and finishing daily activities.'));
  }
  function openWallet() {
    const body = UWB.panel.open('Bloom Coins');
    const draw = () => {
      const t = E.totals();
      body.innerHTML = '';
      const top = mk('div', 'wallet');
      top.innerHTML = `<div class="wcard">${ICON('coin', 26)}<span>Shared wallet</span><strong></strong></div><div class="wcard save">${ICON('piggy', 26)}<span>Savings</span><strong></strong></div>`;
      top.querySelectorAll('strong')[0].textContent = fmt(t.coins);
      top.querySelectorAll('strong')[1].textContent = fmt(t.bank);
      body.append(top);
      const row = mk('div', 'row');
      [50, 200].forEach(n => row.append(btn(`Save ${n}`, 'ghost', async () => { if (!(await E.bank(n))) hooks.say && hooks.say('Not enough coins in the wallet.'); })));
      row.append(btn('Take out 100', 'ghost', async () => { if (!(await E.bank(-100))) hooks.say && hooks.say('Not enough in savings.'); }));
      body.append(row);
      body.append(mk('h4', '', 'Savings goals'));
      const gl = mk('ul', 'plist goals');
      const gs = E.goals();
      if (!gs.length) gl.append(mk('li', 'empty', 'No goals yet. Saving up for something special?'));
      gs.forEach(g => {
        const li = mk('li');
        const pct = Math.min(100, t.bank / g.target * 100);
        li.innerHTML = `<span class="gname"></span><div class="bar big"><i style="width:${pct.toFixed(1)}%"></i></div><small></small>`;
        li.querySelector('.gname').textContent = g.name;
        li.querySelector('small').textContent = `${fmt(Math.min(t.bank, g.target))} / ${fmt(g.target)}${pct >= 100 ? ' · reached!' : ''}`;
        li.append(btn('Remove', 'ghost tiny', () => E.removeGoal(g.id)));
        gl.append(li);
      });
      body.append(gl);
      const form = mk('form', 'goalform');
      form.innerHTML = `<input name="n" maxlength="40" placeholder="Goal, like a new sofa" aria-label="Goal name"><input name="v" type="number" min="1" step="1" placeholder="Coins" aria-label="Target coins"><button type="submit">Add</button>`;
      form.addEventListener('submit', e => { e.preventDefault(); const n = form.n.value.trim(), v = Number(form.v.value); if (n && v > 0) { E.addGoal(n, v); form.reset(); } });
      body.append(form);
      body.append(mk('h4', '', 'History'));
      const hl = mk('ul', 'plist hist');
      const rs = E.rows().filter(r => r.coins || r.bank).slice(-40).reverse();
      if (!rs.length) hl.append(mk('li', 'empty', 'Nothing yet.'));
      rs.forEach(r => {
        const li = mk('li');
        const who = C().names[r.who] || '';
        li.append(mk('span', '', `${r.note || r.kind}${who ? ' · ' + who : ''}`));
        const v = r.bank && r.coins === -r.bank ? `${r.bank > 0 ? '→' : '←'} ${fmt(Math.abs(r.bank))}` : `${r.coins > 0 ? '+' : '−'}${fmt(Math.abs(r.coins))}`;
        li.append(mk('b', r.coins > 0 ? 'plus' : r.bank ? 'move' : 'minus', v));
        hl.append(li);
      });
      body.append(hl);
    };
    draw();
    const unsub = E.onChange(() => { if (body.isConnected) draw(); else unsub(); });
    E.watchGoals(() => { if (body.isConnected) draw(); });
  }
  function openQuests() {
    const body = UWB.panel.open("Today's activities");
    const draw = () => {
      body.innerHTML = '';
      const q = E.quests();
      const section = (title, list, note) => {
        body.append(mk('h4', '', title));
        const ul = mk('ul', 'plist quests');
        list.forEach(x => {
          const li = mk('li', x.claimed ? 'claimed' : x.done ? 'done' : '');
          li.innerHTML = ICON(x.claimed ? 'star' : 'quest', 18);
          const t = mk('span', '', x.text);
          if (x.target > 1) t.append(mk('small', '', ` ${fmt(x.progress)}/${fmt(x.target)}`));
          li.append(t);
          if (x.claimed) li.append(mk('b', '', 'Done'));
          else if (x.done) li.append(btn(`Collect ${x.reward.coins}`, 'tiny', async () => { await E.claim(x); }));
          else li.append(mk('small', 'rw', `${x.reward.coins} coins`));
          ul.append(li);
        });
        body.append(ul);
        if (note) body.append(mk('p', 'empty', note));
      };
      section('Today', q.daily, 'New activities every day. Collect rewards together; both of you can see them.');
      section('This week', q.weekly);
    };
    draw();
    const unsub = E.onChange(() => { if (body.isConnected) draw(); else unsub(); });
  }
  const SNACKS = ['croissant', 'icecream', 'chips', 'candy'].concat(Object.keys(UWB.econ.ITEMS).filter(k => UWB.econ.ITEMS[k].share));
  function openPantry() {
    const body = UWB.panel.open('Fridge & pantry');
    const draw = () => {
      const t = E.totals();
      const keep = body.scrollTop;
      body.innerHTML = '';
      const meals = Object.keys(E.ITEMS).filter(k => E.ITEMS[k].meal && (t.items[k] || 0) > 0);
      body.append(mk('h4', '', 'Meals you cooked'));
      const ml = mk('ul', 'plist pantry');
      if (!meals.length) ml.append(mk('li', 'empty', 'Nothing cooked yet. Cook together at the stove.'));
      meals.forEach(k => {
        const it = E.ITEMS[k], li = mk('li');
        li.append(mk('span', '', it.name), mk('b', '', `${t.items[k]}`));
        li.append(btn('Serve at the table', 'tiny', () => { UWB.panel.close(); hooks.serve && hooks.serve(k.slice(5)); }));
        li.append(btn(`Sell · ${it.sell}`, 'tiny ghost', async () => { await E.use({ [k]: 1 }, `Sold ${it.name.toLowerCase()}`, 'sellmeal'); await E.credit(`meal-${k}-${Date.now()}`, it.sell, `Sold ${it.name}`, 'sell'); hooks.say && hooks.say(`Sold ${it.name.toLowerCase()} for ${it.sell} Bloom Coins.`); }));
        ml.append(li);
      });
      body.append(ml);
      const sn = SNACKS.filter(k => (t.items[k] || 0) > 0);
      if (sn.length) {
        body.append(mk('h4', '', 'Ready to share'));
        const sl = mk('ul', 'plist pantry');
        sn.forEach(k => { const li = mk('li'); li.append(mk('span', '', E.ITEMS[k].name), mk('b', '', `${t.items[k]}`)); li.append(btn('Share it', 'tiny', async () => { if (await E.use({ [k]: 1 }, `Shared ${E.ITEMS[k].name.toLowerCase()}`, 'snack')) { E.earn('snack', { love: 5, xp: 2, note: 'Shared a snack' }); hooks.share && hooks.share(E.ITEMS[k].name); } })); sl.append(li); });
        body.append(sl);
      }
      body.append(mk('h4', '', 'Groceries'));
      body.append(mk('p', 'empty', `Shop at Bloom Mart on Blossom Avenue (weekly deals!), or use instant delivery. Wallet: ${fmt(t.coins)} Bloom Coins.`));
      const ul = mk('ul', 'plist pantry');
      Object.keys(E.ITEMS).filter(k => !E.ITEMS[k].meal && !E.ITEMS[k].group).forEach(k => {
        const it = E.ITEMS[k];
        const li = mk('li');
        const n = mk('span', '', it.name);
        n.append(mk('small', '', ` · ${it.use}`));
        li.append(n, mk('b', (t.items[k] || 0) ? '' : 'out', `${t.items[k] || 0}`));
        li.append(btn(`Deliver 1 · ${it.price}`, 'tiny ghost', async () => { if (!(await E.buy(k, 1)) && hooks.say) hooks.say('Not enough Bloom Coins.'); }));
        ul.append(li);
      });
      body.append(ul);
      // flowers, seeds and pet supplies you own (bought at Hana's Blooms and Pawprint Pets)
      [['garden', 'Flowers & garden', "Pick wildflowers in Buttercup Park. Seeds and plant food come from Hana's Blooms."], ['pets', 'Pet supplies', 'Toys and chews come from Pawprint Pets on Main Street.']].forEach(([g, title, hint]) => {
        const ks = Object.keys(E.ITEMS).filter(k => E.ITEMS[k].group === g && (t.items[k] || 0) > 0);
        body.append(mk('h4', '', title));
        const gl = mk('ul', 'plist pantry');
        if (!ks.length) gl.append(mk('li', 'empty', hint));
        ks.forEach(k => {
          const it = E.ITEMS[k], li = mk('li'), n = mk('span', '', it.name);
          n.append(mk('small', '', ` · ${it.use}`));
          li.append(n, mk('b', '', it.durable ? 'owned' : `${t.items[k]}`));
          const extra = hooks.itemAction && hooks.itemAction(k);
          if (extra) li.append(btn(extra.label, 'tiny', () => { UWB.panel.close(); extra.run(); }));
          gl.append(li);
        });
        body.append(gl);
      });
      body.scrollTop = keep;
    };
    draw();
    const unsub = E.onChange(() => { if (body.isConnected) draw(); else unsub(); });
  }

  return { mount, unmount, openLove, openHome, openWallet, openQuests, openPantry, celebrate };
})();
