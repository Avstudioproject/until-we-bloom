// Saving. The whole game reads and writes small documents addressed "collection/id" through this one module.
// On the website it uses Supabase (shared between Alex and PS, live): see cloud.js and supabase/migrations.
// For testing on a computer without Supabase (opened as a file, or with ?local=1) it keeps data on this device.
//
// Same behaviour as before for the rest of the game:
//   watch(collection, cb)  cb gets [{id, ...fields}] now and after every change (yours or your partner's)
//   watchDoc(path, cb)     cb gets the document's fields, or null
//   set(path, data)        writes the whole document; resolves true when saved in the cloud
//   remove(path)           deletes it
// Changes show on your screen at once and are undone if the cloud refuses them. Money, love and the pantry
// ("ledger/...") are append-only and checked by the database itself, so they can never be spent twice.
window.UWB = window.UWB || {};

UWB.store = (() => {
  const C = () => UWB.cloud;
  let mode = 'starting';          // 'shared' (Supabase) | 'local'
  let readOnly = false;
  const onModeFns = [];
  const subs = [];                // {path, cb, doc}

  // ---------------------------------------------------------------------------------------------------------
  // the data we have: docs[col] = Map(id -> fields); the ledger is the collection 'ledger'
  // ---------------------------------------------------------------------------------------------------------
  const docs = {};
  const colMap = c => (docs[c] || (docs[c] = new Map()));
  const split = path => { const i = path.indexOf('/'); return [path.slice(0, i), path.slice(i + 1)]; };
  const copy = v => (v == null ? v : JSON.parse(JSON.stringify(v)));
  const rowsOf = col => [...colMap(col).entries()].map(([id, d]) => Object.assign({ id }, copy(d)));
  function deliver(col, id) {
    subs.forEach(s => {
      if (s.doc) { if (id != null && s.path === col + '/' + id) s.cb(colMap(col).has(id) ? copy(colMap(col).get(id)) : null); }
      else if (s.path === col) s.cb(rowsOf(col));
    });
  }

  // ---------------------------------------------------------------------------------------------------------
  // local mode (testing without Supabase)
  // ---------------------------------------------------------------------------------------------------------
  const KEY = 'uwb.local';
  function loadLocal() {
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { return; }
    if (!raw) return;
    let v = null;
    try { v = JSON.parse(raw); if (!v || typeof v !== 'object') throw new Error('not an object'); } catch (e) {
      try { localStorage.setItem(KEY + '.unreadable.' + Date.now(), raw); } catch (e2) { /* full */ }
      setTimeout(() => UWB.guard && UWB.guard.banner("This device's saved copy couldn't be read, so it was kept aside safely and the game started fresh here.", [['OK', null]]), 3000);
      return;
    }
    Object.keys(v).forEach(path => { const [c, id] = split(path); if (c && id) colMap(c).set(id, v[path]); });
  }
  let warnedFull = false;
  function saveLocal() {
    const out = {};
    Object.keys(docs).forEach(c => docs[c].forEach((d, id) => { out[c + '/' + id] = d; }));
    try { localStorage.setItem(KEY, JSON.stringify(out)); return true; } catch (e) {
      if (!warnedFull && UWB.guard) { warnedFull = true; UWB.guard.banner("This device's storage is full or turned off, so changes here may not be kept after closing.", [['OK', null]]); }
      return false;
    }
  }

  // ---------------------------------------------------------------------------------------------------------
  // cloud mode (Supabase)
  // ---------------------------------------------------------------------------------------------------------
  let sb = null, hid = null, chan = null, docCursor = null, ledgerCursor = null, wasLive = false, rejoinT = null;
  const PAGE = 1000;
  async function fetchAll(table, cols, after) {
    const out = [];
    for (let from = 0; ; from += PAGE) {
      let q = sb.from(table).select(cols).eq('household_id', hid);
      if (after) q = q.gt(table === 'ledger' ? 'created_at' : 'updated_at', after);
      q = table === 'ledger' ? q.order('created_at', { ascending: true }).order('id', { ascending: true }) : q.order('col', { ascending: true }).order('id', { ascending: true });
      const { data, error } = await q.range(from, from + PAGE - 1);
      if (error) throw error;
      out.push(...(data || []));
      if (!data || data.length < PAGE) break;
    }
    return out;
  }
  const later = (a, b) => (!a || (b && b > a) ? b : a);
  function applyDoc(r, quiet) {
    if (!r || !r.col || r.id == null) return;
    docCursor = later(docCursor, r.updated_at);
    const m = colMap(r.col), had = m.has(r.id);
    if (r.deleted || r.data == null) { if (!had) return; m.delete(r.id); }
    else {
      if (had && JSON.stringify(m.get(r.id)) === JSON.stringify(r.data)) return;   // our own change coming back
      m.set(r.id, r.data);
    }
    if (!quiet) deliver(r.col, r.id);
  }
  function applyLedger(r, quiet) {
    if (!r || r.id == null) return;
    ledgerCursor = later(ledgerCursor, r.created_at);
    const m = colMap('ledger');
    if (m.has(r.id)) return;
    m.set(r.id, r.data);
    if (!quiet) deliver('ledger', r.id);
  }
  // everything since we last heard from the server (after a dropped connection, or coming back to the app)
  let catching = null;
  function catchUp() {
    if (!sb || !hid) return Promise.resolve();
    if (catching) return catching;
    const back = t => (t ? new Date(new Date(t).getTime() - 5000).toISOString() : null);
    catching = (async () => {
      try {
        const [d, l] = await Promise.all([
          fetchAll('docs', 'col, id, data, deleted, updated_at', back(docCursor)),
          fetchAll('ledger', 'id, data, created_at', back(ledgerCursor))
        ]);
        const touched = new Set();
        d.forEach(r => { const had = JSON.stringify(colMap(r.col).get(r.id)); applyDoc(r, true); if (JSON.stringify(colMap(r.col).get(r.id)) !== had) touched.add(r.col + '/' + r.id); });
        let newLedger = false;
        l.forEach(r => { if (!colMap('ledger').has(r.id)) { applyLedger(r, true); newLedger = true; } });
        touched.forEach(p => { const [c, id] = split(p); deliver(c, id); });
        if (newLedger) deliver('ledger', null);
      } catch (e) { /* tried again on the next reconnect */ }
      finally { catching = null; }
    })();
    return catching;
  }
  // Database changes come in on the household's private live room (js/net.js), which the project allows.
  let hooked = false;
  function onLiveStatus(st) {
    if (st === 'SUBSCRIBED') {
      C().setStatus({ live: true });
      if (wasLive) catchUp();                          // fill in anything that happened while we were away
      wasLive = true;
    } else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED') {
      C().setStatus({ live: false });
    }
  }
  function listen() {
    if (UWB.net && UWB.net.onDb) {
      if (hooked) return;
      hooked = true;
      UWB.net.onDb({
        bind: ch => ch
          .on('postgres_changes', { event: '*', schema: 'public', table: 'docs', filter: 'household_id=eq.' + hid }, p => applyDoc(p.new))
          .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'ledger', filter: 'household_id=eq.' + hid }, p => applyLedger(p.new)),
        status: onLiveStatus
      });
      return;
    }
    if (chan) { try { sb.removeChannel(chan); } catch (e) { /* gone */ } }
    chan = sb.channel('db:' + hid, { config: { private: true } })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'docs', filter: 'household_id=eq.' + hid }, p => applyDoc(p.new))
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'ledger', filter: 'household_id=eq.' + hid }, p => applyLedger(p.new))
      .subscribe(st => {
        if (st === 'SUBSCRIBED') {
          clearTimeout(rejoinT);
          C().setStatus({ live: true });
          if (wasLive) catchUp();                          // fill in anything that happened while we were away
          wasLive = true;
        } else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED') {
          C().setStatus({ live: false });
          clearTimeout(rejoinT);
          rejoinT = setTimeout(() => { if (sb && hid) listen(); }, 4000);
        }
      });
  }
  async function startCloud() {
    sb = C().client(); hid = C().household();
    const [d, l] = await Promise.all([
      fetchAll('docs', 'col, id, data, deleted, updated_at'),
      fetchAll('ledger', 'id, data, created_at')
    ]);
    d.forEach(r => applyDoc(r, true));
    l.forEach(r => applyLedger(r, true));
    listen();
    // phones often drop the live connection in the background: check for missed changes when we come back
    document.addEventListener('visibilitychange', () => { if (!document.hidden) catchUp(); });
    addEventListener('online', () => catchUp());
    addEventListener('beforeunload', e => { if (inflight > 0) { e.preventDefault(); e.returnValue = ''; } });
  }

  // writes to the cloud: one at a time per document, retried twice if the connection drops
  const queue = {};
  let inflight = 0;
  const refused = e => /not_enough|row-level security|permission|42501|P0001|violates/i.test(String(e && (e.message || e.code || e)));
  async function send(fn) {
    inflight++; C().setStatus({ saving: inflight });
    try {
      for (let n = 0; ; n++) {
        const { error } = await fn();
        if (!error) { C().setStatus({ failed: false }); return true; }
        if (refused(error) || n >= 2) { if (!refused(error)) C().setStatus({ failed: true }); return false; }
        await new Promise(r => setTimeout(r, n ? 1500 : 400));
      }
    } catch (e) { C().setStatus({ failed: true }); return false; }
    finally { inflight--; C().setStatus({ saving: inflight }); }
  }
  function cloudSet(path, data) {
    const [col, id] = split(path);
    if (col === 'ledger') {
      // append-only: a row that already exists is already saved
      if (colMap('ledger').has(id)) return Promise.resolve(true);
      const row = copy(data);
      const run = (queue[path] || Promise.resolve()).then(() => send(() => sb.from('ledger').upsert({ household_id: hid, id, data: row }, { onConflict: 'household_id,id', ignoreDuplicates: true })))
        .then(ok => { if (ok && !colMap('ledger').has(id)) { colMap('ledger').set(id, row); deliver('ledger', id); } return ok; });
      queue[path] = run;
      return run;
    }
    const m = colMap(col), had = m.has(id), prev = had ? m.get(id) : undefined, next = copy(data);
    m.set(id, next); deliver(col, id);                               // show it right away
    const run = (queue[path] || Promise.resolve()).then(() => send(() => sb.from('docs').upsert({ household_id: hid, col, id, data: next, deleted: false }, { onConflict: 'household_id,col,id' })))
      .then(ok => {
        if (!ok && m.get(id) === next) { if (had) m.set(id, prev); else m.delete(id); deliver(col, id); }   // undo
        return ok;
      });
    queue[path] = run;
    return run;
  }
  function cloudRemove(path) {
    const [col, id] = split(path);
    if (col === 'ledger') return Promise.resolve(false);
    const m = colMap(col), had = m.has(id), prev = m.get(id);
    m.delete(id); deliver(col, id);
    const run = (queue[path] || Promise.resolve()).then(() => send(() => sb.from('docs').upsert({ household_id: hid, col, id, data: null, deleted: true }, { onConflict: 'household_id,col,id' })))
      .then(ok => { if (!ok && had && !m.has(id)) { m.set(id, prev); deliver(col, id); } return ok; });
    queue[path] = run;
    return run;
  }

  // ---------------------------------------------------------------------------------------------------------
  // starting up: the cloud waits for sign-in (welcome.js calls connect()); local starts at once
  // ---------------------------------------------------------------------------------------------------------
  let resolveReady;
  const ready = new Promise(r => { resolveReady = r; });
  function setMode(m) { mode = m; onModeFns.forEach(f => f(mode)); resolveReady(mode); }
  async function connect() {
    if (mode === 'shared') return mode;
    await startCloud();
    setMode('shared');
    return mode;
  }
  if (!C() || !C().enabled) { loadLocal(); setMode('local'); }

  function watch(path, cb) {
    const s = { path, cb };
    subs.push(s);
    if (mode !== 'starting') cb(rowsOf(path)); else ready.then(() => { if (subs.includes(s)) cb(rowsOf(path)); });
    return () => { const i = subs.indexOf(s); if (i >= 0) subs.splice(i, 1); };
  }
  function watchDoc(path, cb) {
    const s = { path, cb, doc: true };
    subs.push(s);
    const [c, id] = split(path);
    const now = () => cb(colMap(c).has(id) ? copy(colMap(c).get(id)) : null);
    if (mode !== 'starting') now(); else ready.then(() => { if (subs.includes(s)) now(); });
    return () => { const i = subs.indexOf(s); if (i >= 0) subs.splice(i, 1); };
  }
  async function set(path, data) {
    if (mode === 'starting') await ready;
    if (readOnly) return false;
    if (mode === 'shared') return cloudSet(path, data);
    const [c, id] = split(path);
    colMap(c).set(id, copy(data)); saveLocal(); deliver(c, id);
    return true;
  }
  async function remove(path) {
    if (mode === 'starting') await ready;
    if (readOnly) return false;
    if (mode === 'shared') return cloudRemove(path);
    const [c, id] = split(path);
    colMap(c).delete(id); saveLocal(); deliver(c, id);
    return true;
  }
  // a full copy of the household, for backups and moving progress
  function snapshot() {
    const collections = {};
    Object.keys(docs).forEach(c => { if (docs[c].size) collections[c] = Object.fromEntries([...docs[c].entries()].map(([id, d]) => [id, copy(d)])); });
    return { app: 'until-we-bloom', format: 1, exportedAt: new Date().toISOString(), collections };
  }
  const isEmpty = () => Object.keys(docs).every(c => !docs[c].size);
  // after an import or restore: drop everything and load it fresh from the cloud
  async function reloadAll() {
    if (mode !== 'shared') return;
    Object.keys(docs).forEach(c => docs[c].clear());
    docCursor = ledgerCursor = null;
    const [d, l] = await Promise.all([fetchAll('docs', 'col, id, data, deleted, updated_at'), fetchAll('ledger', 'id, data, created_at')]);
    d.forEach(r => applyDoc(r, true)); l.forEach(r => applyLedger(r, true));
  }
  function importLocal(snap) {
    Object.entries(snap.collections || {}).forEach(([c, rows]) => Object.entries(rows).forEach(([id, d]) => colMap(c).set(id, d)));
    saveLocal();
  }

  return {
    ready, connect, remove, watch, watchDoc, set, snapshot, isEmpty, reloadAll, importLocal, catchUp,
    pending: () => inflight,
    mode: () => (mode === 'starting' ? 'starting' : mode),
    readOnly: () => readOnly,
    onMode: f => { onModeFns.push(f); if (mode !== 'starting') f(mode); }
  };
})();
