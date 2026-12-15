// The Scrapbook: your story, month by month. It fills itself from what you do together: photos, dates, trips,
// flowers, homes and businesses, and found surprises. Add captions to photos, stickers and a note to each page,
// and hang a photo in any photo frame you've placed at home.
UWB.scrapbook = (() => {
  const E = UWB.econ;
  const S = () => UWB.store, C = () => UWB.config;
  const role = () => (UWB.me && UWB.me.get()) || 'you';
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (text, cls, f) => { const b = mk('button', cls || '', text); b.type = 'button'; b.addEventListener('click', f); return b; };
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const monthKey = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
  const monthName = k => { const [y, m] = k.split('-'); return `${MONTHS[Number(m) - 1]} ${y}`; };

  // the moments worth keeping, by ledger kind
  const MOMENTS = {
    picnic: ['basket', 'Picnic date'], dinner: ['plate', 'Dinner date'], cafe: ['cookie', 'Coffee date'], bakerydate: ['cookie', 'Something sweet for two'], cinema: ['film', 'At the cinema'],
    beach: ['wave', 'Peach Beach'], boat: ['moon', 'Rowboat on Whispering Lake'], campfire: ['fire', 'Campfire marshmallows'], ferris: ['star', 'Top of the Ferris wheel'], sandcastle: ['home', 'Built a sandcastle'],
    wintertree: ['star', 'Lit the Winter Festival tree'], newhome: ['home', 'A new home'], business: ['coin', 'Our own business'], bouquet: ['flower', 'A bouquet arrived'],
    surprise: ['gift', 'A surprise was found'], swing: ['heart', 'On the swings'], groom: ['paw', 'Pups at the groomer'], dream: ['home', 'Chose a dream home'], farmpet: ['paw', 'Farm animals'], carousel: ['star', 'Carousel ride']
  };
  let K0 = null, pages = {}, un = null, page = 0;

  function entries() {
    const out = {};
    const add = (k, e) => { (out[k] = out[k] || { photos: [], moments: [] }); if (e.photo) out[k].photos.push(e.photo); else out[k].moments.push(e); };
    (K0 ? K0.photos() : []).forEach(p => add(monthKey(p.at), { photo: p }));
    const seen = new Set();
    E.rows().forEach(r => {
      const m = MOMENTS[r.kind]; if (!m || !r.t) return;
      const d = new Date(r.t), key = `${r.kind}-${d.toDateString()}`; if (seen.has(key)) return; seen.add(key);
      add(monthKey(r.t), { t: r.t, icon: m[0], text: r.note || m[1], who: r.who });
    });
    Object.keys(out).forEach(k => out[k].moments.sort((a, b) => a.t - b.t));
    return out;
  }
  const STICKERS = { heart: '<path d="M0,6 C-12,-2 -10,-12 -4,-11 C-1,-10 0,-7 0,-6 C0,-7 1,-10 4,-11 C10,-12 12,-2 0,6Z" fill="#ff8fa3"/>', star: '<path d="M0,-10 l3,6 7,1 -5,5 1,7 -6,-3 -6,3 1,-7 -5,-5 7,-1Z" fill="#ffd27f"/>', flower: '<g fill="#c7b3f0">' + [0, 72, 144, 216, 288].map(a => `<circle cy="-5" r="4" transform="rotate(${a})"/>`).join('') + '</g><circle r="3" fill="#ffd27f"/>', paw: '<g fill="#e9b27a"><circle cy="3" r="5"/><circle cx="-6" cy="-4" r="2.6"/><circle cx="-2" cy="-8" r="2.6"/><circle cx="3" cy="-8" r="2.6"/><circle cx="7" cy="-4" r="2.6"/></g>', moon: '<path d="M4,-9 A9,9 0 1 0 6,8 A7,7 0 1 1 4,-9Z" fill="#9fc8f0"/>', bow: '<path d="M0,0 L-9,-6 L-9,6Z M0,0 L9,-6 L9,6Z" fill="#f7a8c4"/><circle r="2.6" fill="#ff8fa3"/>' };
  const stickerSVG = (k, s = 22) => `<svg viewBox="-12 -12 24 24" width="${s}" height="${s}" aria-hidden="true">${STICKERS[k] || ''}</svg>`;

  function open(K, p) {
    K0 = K || K0;
    const ent = entries(), months = Object.keys(ent).sort().reverse();
    if (p != null) page = p;
    page = Math.max(0, Math.min(page, months.length));
    const body = UWB.panel.open('Our scrapbook');
    const book = mk('div', 'scrap');
    if (page === 0) {
      const c = C(), d = c.dates.anniversary;
      const cover = mk('div', 'scover');
      cover.append(mk('div', 'stitle', `${c.names.you} & ${c.names.her}`), mk('div', 'ssub', `Together since ${d.day} ${MONTHS[d.month - 1]} ${d.year}`));
      const nPhotos = months.reduce((a, k) => a + ent[k].photos.length, 0), nMom = months.reduce((a, k) => a + ent[k].moments.length, 0);
      cover.append(mk('div', 'sstats', `${nPhotos} photo${nPhotos === 1 ? '' : 's'} · ${nMom} memor${nMom === 1 ? 'y' : 'ies'} · ${months.length} month${months.length === 1 ? '' : 's'} in Bloom Valley`));
      const pic = mk('div', 'scoverpic'); pic.innerHTML = '<svg viewBox="-60 -50 120 90" width="160" aria-hidden="true"><path d="M0,30 C-60,-6 -46,-48 -16,-44 C-4,-42 0,-32 0,-28 C0,-32 4,-42 16,-44 C46,-48 60,-6 0,30Z" fill="#ffd6e3" stroke="#6b5878" stroke-width="2"/><text y="2" text-anchor="middle" font-size="12" font-weight="800" fill="#c9475f">until we bloom</text></svg>';
      cover.append(pic);
      book.append(cover);
      if (!months.length) book.append(mk('p', 'empty', 'The pages fill themselves as you go: take photos at the heart arch and on trips, go on dates, find surprises.'));
    } else {
      const k = months[page - 1], e = ent[k], pg = pages[k] || {};
      book.append(mk('h3', 'smonth', monthName(k)));
      const sticks = mk('div', 'sstickers'); (pg.stickers || []).slice(0, 14).forEach(s => { const i = mk('span'); i.innerHTML = stickerSVG(s.k, 26); sticks.append(i); }); book.append(sticks);
      if (e.photos.length) {
        const grid = mk('div', 'photogrid');
        e.photos.slice(0, 12).forEach(ph => {
          const c = mk('div', 'pcard'); c.innerHTML = K0.photoSVG(ph, 150);
          c.append(mk('span', '', ph.caption || `${ph.place} · ${new Date(ph.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`));
          const row = mk('div', 'row');
          row.append(btn('Caption', 'tiny ghost', () => caption(ph)), btn('Hang in a frame', 'tiny ghost', () => hang(ph)));
          c.append(row); grid.append(c);
        });
        book.append(grid);
      }
      if (e.moments.length) {
        const ul = mk('ul', 'smoments');
        e.moments.slice(-24).forEach(m => { const li = mk('li'); const ic = mk('i'); ic.innerHTML = UWB.icons.svg(m.icon || 'heart', 18); li.append(ic, mk('span', '', m.text), mk('small', '', new Date(m.t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }))); ul.append(li); });
        book.append(ul);
      }
      if (pg.note) book.append(mk('p', 'snote', `“${pg.note}”`));
      const tools = mk('div', 'bchips'); tools.append(mk('span', 'lbl', 'Add a sticker'));
      Object.keys(STICKERS).forEach(s => { const b = btn('', 'chip sticker', async () => { const cur = pages[k] || {}; const st = (cur.stickers || []).concat({ k: s, by: role() }).slice(-14); await S().set('scrapbook/' + k, Object.assign({}, cur, { stickers: st, id: undefined })); setTimeout(() => open(), 250); }); b.innerHTML = stickerSVG(s, 20); b.title = s; tools.append(b); });
      book.append(tools);
      const ta = mk('textarea'); ta.rows = 2; ta.maxLength = 200; ta.placeholder = 'Write something on this page...'; ta.value = pg.note || '';
      const save = btn('Save the note', 'tiny', async () => { await S().set('scrapbook/' + k, Object.assign({}, pages[k] || {}, { note: ta.value.trim().slice(0, 200), noteBy: role(), id: undefined })); K0.say('Written in the scrapbook.'); setTimeout(() => open(), 250); });
      book.append(ta, save);
    }
    const nav = mk('div', 'snav');
    const prev = btn('‹ Newer', 'ghost', () => open(null, page - 1)), next = btn('Older ›', 'ghost', () => open(null, page + 1));
    prev.disabled = page === 0; next.disabled = page >= months.length;
    nav.append(prev, mk('span', '', page === 0 ? 'Cover' : `Page ${page} of ${months.length}`), next);
    body.append(book, nav);
  }
  async function caption(ph) {
    const body = UWB.panel.open('Caption');
    const ta = mk('textarea'); ta.rows = 2; ta.maxLength = 80; ta.value = ph.caption || ''; ta.placeholder = 'Our first time at the beach...';
    body.append(ta, btn('Save', '', async () => { const doc = Object.assign({}, ph, { caption: ta.value.trim().slice(0, 80) }); delete doc.id; await S().set('photos/' + ph.id, doc); K0.say('Caption saved.'); setTimeout(() => open(), 300); }));
  }
  // photo frames placed at home (Build Mode) can show a photo
  function hang(ph) {
    const frames = Object.entries(UWB.build.insts()).filter(([, i]) => i.item === 'frame' && i.placed);
    const body = UWB.panel.open('Hang in a frame');
    if (!frames.length) { body.append(mk('p', 'empty', 'No photo frames on your walls yet. Buy one in Build Mode (Decor → Photo frame) or at Cozy Corner and place it on a wall.')); return; }
    body.append(mk('p', 'empty', 'Choose a frame on your walls:'));
    const ul = mk('ul', 'plist');
    frames.forEach(([uid, i], n) => {
      const li = mk('li'); li.append(mk('span', '', `Photo frame ${n + 1}${i.photo ? ' (has a photo)' : ''}`));
      li.append(btn(i.photo === ph.id ? 'Hanging here' : 'Hang it here', 'tiny', async () => { const doc = Object.assign({}, i, { photo: ph.id }); delete doc.id; await S().set('furni/' + uid, doc); K0.say('Hung on the wall at home.'); UWB.panel.close(); }));
      ul.append(li);
    });
    body.append(ul);
  }
  // a tiny version of a photo, for frames on the wall
  function mini(id) {
    const ph = K0 && K0.photos().find(p => p.id === id); if (!ph) return '';
    return `<g transform="translate(-9,-8) scale(.09)">${K0.photoSVG(ph, 200).replace(/^<svg[^>]*>/, '<g transform="translate(100,150)">').replace(/<\/svg>$/, '</g>')}</g>`;
  }
  function start(K) { K0 = K; stop(); un = S().watch('scrapbook', rows => { pages = Object.fromEntries(rows.map(r => [r.id, r])); }); }
  function stop() { if (un) un(); un = null; }
  return { open, start, stop, mini, entries, stickerSVG };
})();
