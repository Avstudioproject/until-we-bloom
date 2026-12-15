// Live play: who else has the game open right now, where they are, and hearts sent between you.
// Uses a private Supabase Realtime room for your household (only Alex and PS can join it, enforced by the
// database). Nothing here is saved; if the room can't be reached, the game simply plays solo and keeps trying.
//
// Who's online and slower changes (sitting, sleeping, outfit, which area) go through Realtime Presence.
// Walking positions are sent as small broadcast messages, at most about 10 a second and only while the other
// player is actually online, which keeps the free tier's message allowance comfortable.
window.UWB = window.UWB || {};

UWB.net = (() => {
  const peerFns = [], heartFns = [], loveFns = [];
  const tabKey = Math.random().toString(36).slice(2, 10);
  let ch = null, live = false, myKey = null, retryT = null, tries = 0;
  // Saved-game changes (from the database) arrive on this same private room: the project only allows
  // private channels for signed-in household members, so a separate public channel would be refused.
  const dbHooks = [];
  let last = {};                 // my full state
  const peers = new Map();       // key -> {key, presence, updatedAt}
  const MOVE_KEYS = ['x', 'y', 'd', 'm', 'r'];

  function emitPeers() {
    const list = list_();
    peerFns.forEach(f => f(list));
  }
  function list_() {
    return [...peers.values()].map(p => ({ key: p.key, sameTab: p.key === myKey, kind: 'viewer', presence: p.presence, updatedAt: p.updatedAt }));
  }
  function fromPresence() {
    const state = ch.presenceState();
    const seen = new Set();
    Object.entries(state).forEach(([key, metas]) => {
      const meta = metas && metas[metas.length - 1];
      if (!meta || key === myKey) return;
      seen.add(key);
      const old = peers.get(key);
      const pres = Object.assign({}, meta.s || {});
      // keep the freshest walking position we already have
      if (old && old.pos && old.posAt > (meta.at || 0)) Object.assign(pres, old.pos);
      peers.set(key, { key, presence: pres, updatedAt: Date.now(), pos: old && old.pos, posAt: old && old.posAt });
    });
    [...peers.keys()].forEach(k => { if (!seen.has(k)) peers.delete(k); });
    emitPeers();
  }

  function start() {
    const C = UWB.cloud, sb = C && C.client(), hid = C && C.household();
    if (!sb || !hid) return;
    stop();
    myKey = (C.role() || 'x') + '-' + tabKey;
    ch = sb.channel('household:' + hid, { config: { private: true, presence: { key: myKey }, broadcast: { self: false, ack: false } } });
    ch.on('presence', { event: 'sync' }, fromPresence)
      .on('broadcast', { event: 'pos' }, ({ payload }) => {
        if (!payload || !payload.k || payload.k === myKey) return;
        const p = peers.get(payload.k); if (!p) return;              // not in the room (yet)
        const pos = {}; MOVE_KEYS.forEach(k => { if (k in payload) pos[k] = payload[k]; });
        p.pos = Object.assign(p.pos || {}, pos); p.posAt = Date.now();
        Object.assign(p.presence, pos); p.updatedAt = Date.now();
        emitPeers();
      })
      .on('broadcast', { event: 'heart' }, ({ payload }) => heartFns.forEach(f => f({ data: payload, sameTab: false })))
      .on('broadcast', { event: 'love' }, ({ payload }) => loveFns.forEach(f => f({ data: payload, sameTab: false })));
    dbHooks.forEach(h => h.bind(ch));
    ch.subscribe(st => {
        dbHooks.forEach(h => h.status(st));
        if (st === 'SUBSCRIBED') {
          live = true; tries = 0;
          C.setStatus({ room: true });
          if (last.who) track(true);
        } else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED') {
          live = false;
          C.setStatus({ room: false });
          peers.clear(); emitPeers();
          clearTimeout(retryT);
          if (ch) retryT = setTimeout(start, Math.min(30000, 2000 * Math.pow(2, tries++)));
        }
      });
  }
  function stop() {
    clearTimeout(retryT); clearTimeout(trackT); clearTimeout(posT);
    if (ch) { const c = ch; ch = null; try { UWB.cloud.client().removeChannel(c); } catch (e) { /* closing */ } }
    live = false; peers.clear();
  }

  // ---- sending my state ----
  let trackT = null, trackedAt = 0, posT = null, posAt = 0, posPend = null;
  function track(now) {
    clearTimeout(trackT);
    const wait = 300 - (performance.now() - trackedAt);
    if (!now && wait > 0) { trackT = setTimeout(() => track(true), wait); return; }
    trackedAt = performance.now();
    if (ch && live) ch.track({ s: last, at: Date.now() }).catch(() => {});
  }
  function sendPos() {
    posT = null;
    if (!posPend || !ch || !live) return;
    const p = posPend; posPend = null; posAt = performance.now();
    ch.send({ type: 'broadcast', event: 'pos', payload: Object.assign({ k: myKey }, p) }).catch(() => {});
  }
  // Share my state: {who, area, x, y, ...}. Only sends what changed.
  function presence(p) {
    const next = Object.assign({}, last, p);
    const changed = Object.keys(next).filter(k => JSON.stringify(next[k]) !== JSON.stringify(last[k]));
    if (!changed.length) return;
    last = next;
    const onlyMove = changed.every(k => MOVE_KEYS.includes(k));
    if (!onlyMove) { track(); return; }
    if (!peers.size) { if (performance.now() - trackedAt > 5000) track(); return; }   // nobody watching: an occasional update is enough
    posPend = Object.assign(posPend || {}, Object.fromEntries(MOVE_KEYS.filter(k => k in next).map(k => [k, next[k]])));
    const wait = 100 - (performance.now() - posAt);
    if (wait <= 0) sendPos(); else if (!posT) posT = setTimeout(sendPos, wait);
  }
  function heart(data) { if (ch && live) ch.send({ type: 'broadcast', event: 'heart', payload: data }).catch(() => {}); }
  function love(data) { if (ch && live) ch.send({ type: 'broadcast', event: 'love', payload: data }).catch(() => {}); }
  // Other open copies of the game, not this tab.
  function others() { return list_().filter(p => !p.sameTab && p.presence && typeof p.presence.who === 'string'); }

  return {
    start, stop, presence, heart, love, others,
    // the store's database listeners: bind(channel) adds them, status(st) hears join/drop
    onDb: h => { dbHooks.push(h); if (ch) start(); },
    live: () => live,
    onPeers: f => { peerFns.push(f); f(list_()); return () => { const i = peerFns.indexOf(f); if (i >= 0) peerFns.splice(i, 1); }; },
    onHeart: f => { heartFns.push(f); return () => { const i = heartFns.indexOf(f); if (i >= 0) heartFns.splice(i, 1); }; },
    onLove: f => { loveFns.push(f); return () => { const i = loveFns.indexOf(f); if (i >= 0) loveFns.splice(i, 1); }; }
  };
})();
