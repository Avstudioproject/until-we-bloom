// Shared progress for both of you: Bloom Coins, savings, love points, household experience and the pantry.
// Every event is its own small record in an append-only ledger, so two devices never overwrite each
// other's progress, the history comes for free, and nothing ever goes down while one of you is away.
window.UWB = window.UWB || {};

UWB.econ = (() => {
  const S = () => UWB.store;
  const role = () => (UWB.me && UWB.me.get()) || 'you';

  // Love points for each kind of affection.
  const LOVE = { hands: 5, hug: 10, kiss: 15, flowers: 15, cook: 25, eat: 15, movie: 30, sleep: 25, date: 50, surprise: 40, travel: 75, forehead: 12, slowdance: 20, stargaze: 20 };
  const SMALL_LOVE = 4;                         // every other little interaction
  const MIN = 60e3;
  const COOLDOWN = { sleep: 6 * 60 * MIN, movie: 20 * MIN, eat: 10 * MIN, cook: 5 * MIN, stargaze: 30 * MIN, plant: 5 * MIN, feed: 30 * MIN, picnic: 3 * 60 * MIN, cafe: 2 * 60 * MIN, dinner: 3 * 60 * MIN, bakerydate: 2 * 60 * MIN, cinema: 3 * 60 * MIN, fountain: 30 * MIN, beach: 3 * 60 * MIN, boat: 3 * 60 * MIN, campfire: 2 * 60 * MIN, ferris: 3 * 60 * MIN, carousel: 30 * MIN, sandcastle: 3 * 60 * MIN, paddle: 30 * MIN, farmpet: 20 * MIN, fish: 2 * MIN, bike: 30 * MIN, hike: 3 * 60 * MIN, campout: 4 * 60 * MIN, waterfall: 30 * MIN, greenhouse: 60 * MIN, rosewalk: 60 * MIN, koi: 20 * MIN, butterfly: 30 * MIN, coaster: 2 * 60 * MIN, teacups: 30 * MIN, bumper: 30 * MIN, haunted: 60 * MIN, ducks: 20 * MIN, swing: 15 * MIN, photo: 5 * MIN, fetch: 3 * MIN, pettoy: 10 * MIN, chew: 60 * MIN, walk: 30 * MIN, wildgift: 30 * MIN, note: 10 * MIN, quest: 0, buy: 0, save: 0, start: 0 };
  const DEFAULT_COOLDOWN = 2 * MIN;

  // The pantry. Each item is used by something in the game.
  const ITEMS = {
    popcorn: { name: 'Popcorn', unit: 'bag', price: 12, use: 'Movie night snack' },
    cocoa: { name: 'Hot cocoa', unit: 'packet', price: 10, use: 'Movie night drink' },
    soda: { name: 'Peach soda', unit: 'can', price: 8, use: 'Movie night drink' },
    flour: { name: 'Flour', unit: 'cup', price: 6, use: 'Baking' },
    sugar: { name: 'Sugar', unit: 'cup', price: 5, use: 'Baking' },
    butter: { name: 'Butter', unit: 'stick', price: 9, use: 'Baking' },
    eggs: { name: 'Eggs', unit: 'egg', price: 4, use: 'Baking' },
    chocolate: { name: 'Chocolate chips', unit: 'bag', price: 10, use: 'Cookies' },
    kibble: { name: 'Pup kibble', unit: 'scoop', price: 3, use: `Feeding the pups` },
    // Bloom Mart groceries (each one is used by a recipe or an activity)
    tomato: { name: 'Tomatoes', price: 4, use: 'Pasta, salad, sandwiches' }, carrot: { name: 'Carrots', price: 3, use: 'Fried rice, salad, stew' },
    lettuce: { name: 'Lettuce', price: 4, use: 'Salad, sandwiches, salmon dinner' }, apple: { name: 'Apples', price: 3, use: 'Apple crumble' },
    strawberries: { name: 'Strawberries', price: 9, use: 'Shortcake, heart pancakes' }, chicken: { name: 'Chicken', price: 12, use: 'Chicken stew' },
    salmon: { name: 'Salmon', price: 15, use: 'Salmon dinner' }, milk: { name: 'Milk', price: 6, use: 'Pancakes, omelette' },
    cheese: { name: 'Cheese', price: 8, use: 'Pasta, omelette, sandwiches' }, cream: { name: 'Cream', price: 8, use: 'Shortcake' },
    bread: { name: 'Bread', price: 7, use: 'Sandwiches' }, croissant: { name: 'Croissant', price: 6, use: 'Ready to share' },
    rice: { name: 'Rice', price: 6, use: 'Fried rice, stew, salmon dinner' }, pasta: { name: 'Pasta', price: 6, use: 'Pasta' },
    coffee: { name: 'Coffee beans', price: 12, use: 'Coffee for two' }, tea: { name: 'Tea', price: 6, use: 'Tea for two' },
    icecream: { name: 'Ice cream', price: 14, use: 'Ready to share, movie night' }, chips: { name: 'Chips', price: 5, use: 'Movie night snack' },
    candy: { name: 'Candy', price: 4, use: 'Movie night snack' }, vanilla: { name: 'Vanilla', price: 5, use: 'Shortcake' },
    treats: { name: 'Pup treats', price: 6, use: 'Treats for Lucky and Kotchie' }, soap: { name: 'Bubble soap', price: 5, use: 'Freshening up' },
    // Buttercup Park, Hana's Blooms and Pawprint Pets (group keeps them out of the grocery list)
    wildflower: { name: 'Wildflowers', price: 0, free: true, group: 'garden', use: 'Picked in Buttercup Park. Bouquets, or a little gift' },
    seed_extra: { name: 'Spare seed packet', price: 30, group: 'garden', use: 'Plant one more flower in the Love Garden today' },
    seed_peony: { name: 'Peony seeds', price: 60, group: 'garden', use: 'Grow a rare peony in the Love Garden' },
    seed_bluebell: { name: 'Bluebell seeds', price: 75, group: 'garden', use: 'Grow a rare bluebell in the Love Garden' },
    seed_moonflower: { name: 'Moonflower seeds', price: 120, group: 'garden', use: 'Grow a rare moonflower in the Love Garden' },
    seed_rainbow: { name: 'Rainbow rose seeds', price: 200, group: 'garden', use: 'Grow the rarest flower, a rainbow rose' },
    plantfood: { name: 'Plant food', price: 18, group: 'garden', use: 'Feed the Love Garden (once a day)' },
    chew: { name: 'Dental chews', price: 9, group: 'pets', use: 'A chewy reward after a walk' },
    toy_duck: { name: 'Squeaky duck', price: 35, group: 'pets', durable: true, use: 'A toy the pups play with at home' },
    toy_bone: { name: 'Plush bone', price: 30, group: 'pets', durable: true, use: 'A toy the pups play with at home' },
    // Honeybun Bakery and Bloom & Brew to take home (share them from the pantry, or bring them on a picnic)
    honeybun: { name: 'Honey bun', price: 8, group: 'treat', share: true, use: 'From Honeybun Bakery' },
    cinnamon: { name: 'Cinnamon roll', price: 9, group: 'treat', share: true, use: 'From Honeybun Bakery' },
    cupcake: { name: 'Strawberry cupcake', price: 10, group: 'treat', share: true, use: 'From Honeybun Bakery' },
    macarons: { name: 'Macarons', price: 16, group: 'treat', share: true, use: 'From Honeybun Bakery' },
    shortcake: { name: 'Strawberry shortcake', price: 14, group: 'treat', share: true, use: 'From Honeybun Bakery' },
    latte: { name: 'Caramel latte', price: 9, group: 'treat', share: true, use: 'From Bloom and Brew' },
    matcha: { name: 'Matcha latte', price: 10, group: 'treat', share: true, use: 'From Bloom and Brew' },
    hotchoc: { name: 'Hot chocolate', price: 8, group: 'treat', share: true, use: 'From Bloom and Brew' },
    milkshake: { name: 'Strawberry milkshake', price: 11, group: 'treat', share: true, use: 'From Bloom and Brew' },
    seashell: { name: 'Seashell', price: 0, free: true, group: 'garden', use: 'Found on Peach Beach. A little keepsake' },
    cottoncandy: { name: 'Cotton candy', price: 7, group: 'treat', share: true, use: 'From Starlight Carnival' },
    toy_frisbee: { name: 'Frisbee', price: 45, group: 'pets', durable: true, use: 'Fetch in the park goes further and earns more love' }
  };
  // Dishes you cook. They sit in the pantry until you eat, share or sell them.
  const MEALS = {
    pancakes: { name: 'Pancakes', sell: 28 }, heartPancakes: { name: 'Heart pancakes', sell: 46 }, omelette: { name: 'Cheesy omelette', sell: 26 },
    pasta: { name: 'Pasta pomodoro', sell: 34 }, lovePasta: { name: 'Love-heart pasta', sell: 52 }, friedRice: { name: 'Fried rice', sell: 30 },
    salad: { name: 'Garden salad', sell: 22 }, sandwich: { name: 'Picnic sandwiches', sell: 24 }, salmon: { name: 'Salmon dinner', sell: 58 },
    stew: { name: 'Chicken stew', sell: 48 }, crumble: { name: 'Apple crumble', sell: 40 }, shortcake: { name: 'Strawberry shortcake', sell: 70 },
    burnt: { name: 'Slightly burnt surprise', sell: 4 }
  };
  Object.keys(MEALS).forEach(k => { ITEMS['meal_' + k] = Object.assign({ meal: true, price: 0, use: 'Eat, share or sell' }, MEALS[k]); });
  const STARTER = { popcorn: 4, cocoa: 4, soda: 2, flour: 6, sugar: 6, butter: 4, eggs: 6, chocolate: 4, kibble: 12 };
  const WELCOME_COINS = 500;

  // Levels. Love and household levels are separate.
  const loveNeed = lv => 100 + 50 * (lv - 1);
  const homeNeed = lv => 80 + 40 * (lv - 1);
  function levelOf(points, need) {
    let lv = 1, left = Math.max(0, Math.floor(points));
    while (left >= need(lv) && lv < 999) { left -= need(lv); lv++; }
    return { lv, into: left, need: need(lv) };
  }

  // Things that unlock as your love grows.
  const UNLOCKS = [
    { lv: 2, kind: 'forehead', text: 'Forehead kisses' },
    { lv: 3, outfit: true, text: 'Matching couple outfits' },
    { lv: 4, kind: 'slowdance', text: 'Slow dancing' },
    { lv: 5, text: 'Stargazing together on the porch at night' }
  ];

  // Daily and weekly activities. Each checks the ledger, so progress is shared.
  const DAILY = [
    { id: 'feed', text: 'Feed Lucky and Kotchie', kind: 'feed' },
    { id: 'hug', text: 'Give each other a hug', kind: 'hug' },
    { id: 'kiss', text: 'Share a kiss', kind: 'kiss' },
    { id: 'movie', text: 'Have a movie night', kind: 'movie' },
    { id: 'sleep', text: 'Fall asleep together', kind: 'sleep' },
    { id: 'bake', text: 'Bake together in the kitchen', kind: 'cook' },
    { id: 'breakfast', text: 'Make breakfast together (bake before 11 AM)', kind: 'cook', before: 11 },
    { id: 'garden', text: 'Plant a flower in the Love Garden', kind: 'plant' },
    { id: 'note', text: 'Leave a fridge note or a letter', kind: 'note' },
    { id: 'flowers', text: 'Give flowers', kind: 'flowers' },
    { id: 'pets', text: 'Give the pups some pets', kind: 'pet' },
    { id: 'eat', text: 'Eat together at the table', kind: 'eat' }
  ];
  const WEEKLY = [
    { id: 'love', text: 'Earn 300 love points together', sum: 'love', target: 300 },
    { id: 'movies', text: 'Have 3 movie nights', kind: 'movie', count: 3 },
    { id: 'save', text: 'Put 200 Bloom Coins into savings', sum: 'bank', target: 200 },
    { id: 'walks', text: 'Take Lucky and Kotchie on 3 walks', kind: 'walk', count: 3 },
    { id: 'picnics', text: 'Have 2 picnic dates in Buttercup Park', kind: 'picnic', count: 2 },
    { id: 'dinners', text: 'Go on 2 dinner dates in town', kind: 'dinner', count: 2 },
    { id: 'cinema', text: 'Watch a film at Moonlight Cinema', kind: 'cinema', count: 1 },
    { id: 'trip', text: 'Take the train somewhere together', kind: 'travel', count: 1 }
  ];
  const DAILY_REWARD = { coins: 60, xp: 30 };
  const WEEKLY_REWARD = { coins: 300, xp: 150 };

  let rows = [];
  let tot = null;
  let loaded = false;
  const subs = [];
  let unwatch = null;
  const lastByMe = {};       // kind -> time, for cooldowns before the database echoes back
  // Rows this device has written that the database hasn't echoed back yet. Balance checks count them, so two
  // quick taps (or a slow connection) can't spend the same coins twice.
  const pending = new Map();

  function compute() {
    const t = { coins: 0, bank: 0, love: 0, xp: 0, items: {} };
    rows.forEach(r => {
      t.coins += Number(r.coins) || 0;
      t.bank += Number(r.bank) || 0;
      t.love += Math.max(0, Number(r.love) || 0);
      t.xp += Math.max(0, Number(r.xp) || 0);
      if (r.items) Object.keys(r.items).forEach(k => { t.items[k] = (t.items[k] || 0) + (Number(r.items[k]) || 0); });
    });
    Object.keys(t.items).forEach(k => { if (t.items[k] < 0) t.items[k] = 0; });
    t.coins = Math.max(0, t.coins); t.bank = Math.max(0, t.bank);
    const l = levelOf(t.love, loveNeed), h = levelOf(t.xp, homeNeed);
    Object.assign(t, { loveLv: l.lv, loveInto: l.into, loveNeed: l.need, homeLv: h.lv, homeInto: h.into, homeNeed: h.need });
    return t;
  }
  function start() {
    if (unwatch) return;
    unwatch = S().watch('ledger', list => {
      rows = list.slice().sort((a, b) => (a.t || 0) - (b.t || 0));
      if (pending.size) { const ids = new Set(rows.map(r => r.id)); [...pending.keys()].forEach(id => { if (ids.has(id)) pending.delete(id); }); }
      const prev = tot;
      tot = compute();
      const first = !loaded;
      loaded = true;
      subs.forEach(f => f(tot, first ? null : prev));
    });
  }
  function onChange(f) { subs.push(f); if (tot) f(tot, null); return () => { const i = subs.indexOf(f); if (i >= 0) subs.splice(i, 1); }; }
  const totals = () => tot || compute();

  function newId() { return `${Date.now().toString(36)}-${role()}-${Math.random().toString(36).slice(2, 6)}`; }
  async function write(row, id) {
    const data = Object.assign({ who: role(), t: Date.now() }, row);
    id = id || newId();
    pending.set(id, data);
    const ok = await S().set('ledger/' + id, data);
    if (!ok) pending.delete(id);
    return ok;
  }
  // what's really available right now: the saved balance plus my own writes still on their way
  function avail() {
    const t = totals(), a = { coins: t.coins, bank: t.bank, items: Object.assign({}, t.items) };
    pending.forEach(r => {
      a.coins += Number(r.coins) || 0; a.bank += Number(r.bank) || 0;
      if (r.items) Object.keys(r.items).forEach(k => { a.items[k] = (a.items[k] || 0) + (Number(r.items[k]) || 0); });
    });
    return a;
  }
  const known = id => pending.has(id) || rows.some(r => r.id === id);

  function lastTime(kind, who) {
    let t = lastByMe[kind] && who === role() ? lastByMe[kind] : 0;
    for (let i = rows.length - 1; i >= 0; i--) { const r = rows[i]; if (r.kind === kind && r.who === who && (r.love || r.xp)) { t = Math.max(t, r.t || 0); break; } }
    return t;
  }
  function cooling(kind) {
    const cd = COOLDOWN[kind] != null ? COOLDOWN[kind] : DEFAULT_COOLDOWN;
    if (!cd) return 0;
    const left = lastTime(kind, role()) + cd - Date.now();
    return left > 0 ? left : 0;
  }

  // Earn love, coins or experience for doing something. Returns the row written, or null on cooldown.
  async function earn(kind, opts = {}) {
    if (!opts.force && cooling(kind)) return null;
    if (opts.id && known(opts.id)) return null; // a one-time reward is only ever paid once
    const love = opts.love != null ? opts.love : (opts.noLove ? 0 : (LOVE[kind] || 0));
    const row = { kind, love, coins: opts.coins || 0, xp: opts.xp || 0, note: opts.note || '' };
    if (opts.items) row.items = opts.items;
    lastByMe[kind] = Date.now();
    const ok = await write(row, opts.id);
    return ok ? row : null;
  }
  const loveFor = kind => LOVE[kind] || SMALL_LOVE;

  async function spend(coins, note, extra = {}) {
    coins = Math.round(coins);
    if (avail().coins < coins) return false;
    return write(Object.assign({ kind: extra.kind || 'buy', coins: -coins, note }, extra.items ? { items: extra.items } : {}));
  }
  function have(items) { const t = avail().items; return Object.keys(items).every(k => (t[k] || 0) >= items[k]); }
  async function use(items, note, kind = 'use') {
    if (!have(items)) return false;
    const neg = {}; Object.keys(items).forEach(k => { neg[k] = -items[k]; });
    return write({ kind, items: neg, note });
  }
  async function buy(item, qty = 1) {
    const it = ITEMS[item];
    if (!it) return false;
    if (it.meal || it.free) return false;
    return spend(it.price * qty, `${qty} × ${it.name}`, { kind: 'buy', items: { [item]: qty } });
  }
  // Charge or pay out with a fixed record id, so a retry can never charge twice.
  async function charge(id, coins, note, kind = 'buy') {
    coins = Math.round(coins);
    if (known(id)) return true;
    if (avail().coins < coins) return false;
    return write({ kind, coins: -coins, note }, id);
  }
  async function give(items, note, kind = 'gain') { return write({ kind, items, note }); }
  async function checkout(id, coins, items, note, kind = 'groceries') {
    if (known(id)) return true;
    if (avail().coins < coins) return false;
    return write({ kind, coins: -Math.round(coins), items, note }, id);
  }
  const hasRecord = id => known(id);
  // interest goes straight into savings, once per id
  async function interest(id, amount, note) {
    if (known(id)) return false;
    amount = Math.round(amount); if (amount <= 0) return false;
    return write({ kind: 'interest', coins: 0, bank: amount, note }, id);
  }
  async function credit(id, coins, note, kind = 'sell') {
    if (known(id)) return true;
    return write({ kind, coins: Math.round(coins), note }, id);
  }
  async function bank(amount) {
    amount = Math.round(amount);
    const t = avail();
    if (amount > 0 && t.coins < amount) return false;
    if (amount < 0 && t.bank < -amount) return false;
    return write({ kind: 'save', coins: -amount, bank: amount, note: amount > 0 ? 'Moved to savings' : 'Taken from savings' });
  }

  // One-time welcome gift that also carries over progress made before coins existed.
  async function ensureStart(legacy) {
    if (rows.some(r => r.id === 'start')) return false;
    const l = legacy || { love: 0, coins: 0, xp: 0 };
    return write({ kind: 'start', who: role(), coins: WELCOME_COINS + (l.coins || 0), love: l.love || 0, xp: l.xp || 0, items: Object.assign({}, STARTER), note: 'Welcome home gift' }, 'start');
  }

  // ---------- quests ----------
  function dayKey(d = new Date()) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
  function dayStart(d = new Date()) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); }
  function weekStart(d = new Date()) { const s = new Date(dayStart(d)); const wd = (s.getDay() + 6) % 7; s.setDate(s.getDate() - wd); return s.getTime(); }
  function todaysDaily() {
    const d = new Date();
    let seed = (d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate()) * 7919;
    const pool = DAILY.slice(), pick = [];
    while (pick.length < 3 && pool.length) { seed = (seed * 9301 + 49297) % 233280; pick.push(pool.splice(Math.floor(seed / 233280 * pool.length), 1)[0]); }
    return pick;
  }
  function quests() {
    const ds = dayStart(), ws = weekStart();
    const dk = dayKey(), wk = 'w' + dayKey(new Date(ws));
    const claimed = id => rows.some(r => r.id === id);
    const daily = todaysDaily().map(q => {
      const done = rows.some(r => r.kind === q.kind && (r.t || 0) >= ds && (!q.before || new Date(r.t).getHours() < q.before));
      const id = `quest-${dk}-${q.id}`;
      return Object.assign({}, q, { done, progress: done ? 1 : 0, target: 1, claimId: id, claimed: claimed(id), reward: DAILY_REWARD });
    });
    const weekly = WEEKLY.map(q => {
      const rs = rows.filter(r => (r.t || 0) >= ws);
      const progress = q.sum ? rs.reduce((s, r) => s + Math.max(0, Number(r[q.sum]) || 0), 0) : rs.filter(r => r.kind === q.kind).length;
      const target = q.target || q.count;
      const id = `quest-${wk}-${q.id}`;
      return Object.assign({}, q, { progress: Math.min(progress, target), target, done: progress >= target, claimId: id, claimed: claimed(id), reward: WEEKLY_REWARD });
    });
    return { daily, weekly };
  }
  async function claim(q) {
    if (!q.done || q.claimed) return false;
    return write({ kind: 'quest', coins: q.reward.coins, xp: q.reward.xp, love: 0, note: `Quest: ${q.text}` }, q.claimId);
  }

  // ---------- goals ----------
  let goals = [];
  let unGoals = null;
  const goalSubs = [];
  function watchGoals(f) {
    goalSubs.push(f);
    if (!unGoals) unGoals = S().watch('goals', list => { goals = list.sort((a, b) => (a.at || 0) - (b.at || 0)); goalSubs.forEach(g => g(goals)); });
    else f(goals);
  }
  const addGoal = (name, target) => S().set('goals/' + newId(), { name: String(name).slice(0, 40), target: Math.max(1, Math.round(target)), at: Date.now(), by: role() });
  const removeGoal = id => S().remove('goals/' + id);

  return {
    start, onChange, totals, earn, spend, use, have, buy, bank, charge, credit, checkout, give, hasRecord, interest, ensureStart, cooling, loveFor,
    quests, claim, watchGoals, addGoal, removeGoal, goals: () => goals,
    rows: () => rows, loaded: () => loaded,
    ITEMS, MEALS, UNLOCKS, LOVE, levelOf, loveNeed, homeNeed,
    loveLv: () => totals().loveLv
  };
})();
