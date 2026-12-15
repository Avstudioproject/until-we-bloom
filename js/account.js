// Your account inside the game: signing out, music, the "saved" indicator, and keeping your progress safe:
//  * a backup of the whole household is saved to your private Supabase storage once a day (the last 14 are kept)
//  * "Download a backup" saves a copy to this device
//  * "Move in our progress" imports the save file exported from the earlier Claude version (empty household only)
//  * "Restore a cloud backup" puts the household back to an earlier day (it first saves today's state)
window.UWB = window.UWB || {};

UWB.account = (() => {
  const CL = UWB.cloud, S = () => UWB.store;
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (text, cls, f) => { const b = mk('button', cls || 'ghost wide', text); b.type = 'button'; b.addEventListener('click', f); return b; };
  const cloud = () => S().mode() === 'shared';
  const day = () => new Date().toISOString().slice(0, 10);
  const folder = () => CL.household() + '/backups/';

  // ---- the little "saved" indicator ----
  let dot = null;
  function indicator() {
    if (!cloud() || dot) return;
    dot = mk('div', 'syncdot'); dot.setAttribute('role', 'status');
    document.getElementById('stage').append(dot);
    CL.onStatus(st => {
      const off = st.net === 'offline' || st.live === false && st.room === false;
      const t = st.net === 'offline' ? "Offline · changes can't be saved right now"
        : st.saving > 0 ? 'Saving…'
          : st.failed ? "Couldn't save the last change · check your connection"
            : st.live === false ? 'Reconnecting…' : 'Saved';
      dot.textContent = t;
      dot.className = 'syncdot ' + (st.net === 'offline' || st.failed ? 'bad' : st.saving > 0 || st.live === false || off ? 'busy' : 'ok');
    });
  }

  // ---- backups ----
  const blob = obj => new Blob([JSON.stringify(obj)], { type: 'application/json' });
  async function backupToCloud(name) {
    const sb = CL.client(); if (!sb || !CL.household()) return false;
    const snap = S().snapshot(); snap.household = CL.household(); snap.by = CL.role();
    const { error } = await sb.storage.from('household').upload(folder() + name, blob(snap), { upsert: true, contentType: 'application/json' });
    return !error;
  }
  async function listBackups() {
    const sb = CL.client();
    const { data, error } = await sb.storage.from('household').list(folder(), { limit: 100, sortBy: { column: 'name', order: 'desc' } });
    if (error) return [];
    return (data || []).filter(f => /\.json$/.test(f.name)).sort((a, b) => (a.name < b.name ? 1 : -1));
  }
  async function dailyBackup() {
    try {
      if (S().isEmpty()) return;
      const files = await listBackups();
      if (!files.some(f => f.name === day() + '.json')) await backupToCloud(day() + '.json');
      const daily = (await listBackups()).filter(f => /^\d{4}-\d{2}-\d{2}\.json$/.test(f.name));
      const old = daily.slice(14).map(f => folder() + f.name);
      if (old.length) await CL.client().storage.from('household').remove(old);
    } catch (e) { /* tried again next time */ }
  }
  function download(obj, name) {
    const a = mk('a'); a.href = URL.createObjectURL(blob(obj)); a.download = name;
    document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  // send a backup (from a file or the cloud) to the database in parts
  async function pushBackup(snap, replace, onStep) {
    const cols = snap && snap.collections;
    if (!cols || typeof cols !== 'object') throw new Error("This file isn't an Until We Bloom save.");
    const docs = [], ledger = [];
    Object.entries(cols).forEach(([col, rows]) => {
      if (!/^[a-z][a-z0-9_-]{0,40}$/.test(col) || !rows || typeof rows !== 'object') return;
      Object.entries(rows).forEach(([id, data]) => {
        if (!data || typeof data !== 'object') return;
        if (col === 'ledger') ledger.push({ id, data }); else docs.push({ col, id, data });
      });
    });
    const sb = CL.client(), size = 400;
    const total = Math.max(1, Math.ceil(docs.length / size), Math.ceil(ledger.length / size));
    for (let i = 0; i < total; i++) {
      const { error } = await sb.rpc('import_part', { p_docs: docs.slice(i * size, (i + 1) * size), p_ledger: ledger.slice(i * size, (i + 1) * size), p_start: i === 0, p_replace: !!replace });
      if (error) throw new Error(/household_not_empty/.test(error.message) ? 'Your home in the cloud already has progress, so nothing was imported. To replace it, use "Restore a cloud backup" instead.' : CL.friendly(error));
      if (onStep) onStep(i + 1, total);
    }
    return { docs: docs.length, ledger: ledger.length };
  }

  // ---- the Settings section ----
  function settings(body, K) {
    if (!cloud()) return;
    const name = CL.member() ? CL.member().display_name : '';
    body.append(mk('h4', '', 'Account'));
    const who = mk('p', 'empty', `Signed in as ${name}${CL.session() && CL.session().user ? ' (' + CL.session().user.email + ')' : ''}.`);
    body.append(who);
    body.append(btn(UWB.music && UWB.music.enabled() ? 'Music: on' : 'Music: off', 'ghost wide', e => { const on = UWB.music.toggle(); e.target.textContent = on ? 'Music: on' : 'Music: off'; }));
    body.append(btn('Sign out', 'ghost wide', async () => { UWB.panel.close(); await UWB.welcome.signOut(); }));
    body.append(mk('h4', '', 'Keeping our progress safe'));
    body.append(mk('p', 'empty', 'Everything saves to the cloud as you play. A full backup is also kept in your private storage once a day (the last 14 days).'));
    body.append(btn('Download a backup to this device', 'ghost wide', () => { const s = S().snapshot(); download(s, `until-we-bloom-backup-${day()}.json`); K.say('Backup downloaded. Keep it somewhere safe; it holds your letters and notes.'); }));
    body.append(btn('Restore a cloud backup…', 'ghost wide', () => openRestore(K)));
    body.append(btn('Move in our progress (from a save file)…', 'ghost wide', () => openImport(K)));
  }

  function openImport(K) {
    const body = UWB.panel.open('Move in our progress');
    const snapNow = S().snapshot(), have = Object.values(snapNow.collections).reduce((a, c) => a + Object.keys(c).length, 0);
    body.append(mk('p', 'empty', 'Choose the save file you downloaded from the earlier version of the game (or a backup you downloaded).'));
    if (have) body.append(mk('p', 'empty', `Your home in the cloud already has ${have} saved things (for example the welcome gift). Moving in replaces them with the save file. A backup of what's there now is saved first, so it can be restored.`));
    const inp = mk('input'); inp.type = 'file'; inp.accept = 'application/json,.json';
    const out = mk('p', 'empty');
    inp.addEventListener('change', async () => {
      const f = inp.files && inp.files[0]; if (!f) return;
      let snap;
      try { snap = JSON.parse(await f.text()); } catch (e) { out.textContent = "That file couldn't be read. Make sure it's the .json save file."; return; }
      const n = Object.keys((snap && snap.collections) || {}).reduce((a, c) => a + Object.keys(snap.collections[c] || {}).length, 0);
      if (!n || snap.app !== 'until-we-bloom') { out.textContent = "This file isn't an Until We Bloom save."; return; }
      if (have && !confirm(`Replace the ${have} things in your cloud home with the ${n} things in this save file? Today's cloud state is backed up first.`)) { out.textContent = 'Nothing changed.'; return; }
      out.textContent = `Moving in ${n} things…`;
      try {
        if (have && !(await backupToCloud('before-import-' + new Date().toISOString().replace(/[:.]/g, '-') + '.json'))) throw new Error("Couldn't save a backup of the cloud home first, so nothing was changed.");
        await pushBackup(snap, !!have, (i, t) => { out.textContent = `Moving in… ${Math.round(i / t * 100)}%`; });
        if (UWB.net) UWB.net.heart({ who: CL.role(), text: 'Our progress moved in! Reload the game to see it.' });
        out.textContent = 'All moved in! Reloading your home…';
        setTimeout(() => location.reload(), 1200);
      } catch (e) { out.textContent = e.message; }
    });
    body.append(inp, out);
  }

  async function openRestore(K) {
    const body = UWB.panel.open('Restore a cloud backup');
    body.append(mk('p', 'empty', 'Puts your whole home (both of you) back the way it was on that day. Today\'s state is saved as a backup first, so you can undo it the same way.'));
    const ul = mk('ul', 'plist'); body.append(ul);
    ul.append(mk('li', 'empty', 'Looking…'));
    const files = await listBackups();
    ul.innerHTML = '';
    if (!files.length) ul.append(mk('li', 'empty', 'No cloud backups yet. The first one is saved today.'));
    files.forEach(f => {
      const li = mk('li'); li.append(mk('span', '', f.name.replace('.json', '').replace('before-restore-', 'Before a restore · ')));
      li.append(btn('Restore', 'tiny', async () => {
        if (!confirm(`Put your home back to ${f.name.replace('.json', '')}? Both of you will see the change. Today's state is saved first.`)) return;
        K.say('Saving today first…');
        try {
          if (!(await backupToCloud('before-restore-' + new Date().toISOString().replace(/[:.]/g, '-') + '.json'))) throw new Error("Couldn't save today's backup first, so nothing was changed.");
          const { data, error } = await CL.client().storage.from('household').download(folder() + f.name);
          if (error || !data) throw new Error("Couldn't open that backup.");
          await pushBackup(JSON.parse(await data.text()), true);
          if (UWB.net) UWB.net.heart({ who: CL.role(), text: 'Our home was restored from a backup. Reload the game to see it.' });
          K.say('Restored. Reloading…');
          setTimeout(() => location.reload(), 1000);
        } catch (e) { K.say(e.message); }
      }));
      ul.append(li);
    });
  }

  function afterLogin() {
    indicator();
    setTimeout(dailyBackup, 20000);
  }
  return { settings, afterLogin, pushBackup, backupToCloud, listBackups, dailyBackup };
})();
