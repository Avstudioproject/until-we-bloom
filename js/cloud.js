// Supabase connection: signing in, finding your household and character, and the connection status shown in the
// game. The game's data itself goes through UWB.store (store.js) and live play through UWB.net (net.js); both use
// the client made here. Nothing secret lives in this file: the publishable key comes from supabase-config.js.
window.UWB = window.UWB || {};

UWB.cloud = (() => {
  const cfg = window.UWB_SUPABASE || {};
  const configured = !!(cfg.url && cfg.publishableKey && /^https:\/\//.test(cfg.url));
  // Local test mode (no Supabase): only when opened as a file or with ?local=1, never on the real website.
  const enabled = configured;
  const localOnly = !enabled && (location.protocol === 'file:' || /[?&]local=1\b/.test(location.search));
  const lib = () => (window.supabase && window.supabase.createClient ? window.supabase : null);

  // "Remember me": the session stays in this browser's storage; otherwise only until the browser is closed.
  const REM = 'uwb.remember';
  const remember = () => { try { return localStorage.getItem(REM) !== '0'; } catch (e) { return true; } };
  const authStorage = {
    getItem: k => { try { return (remember() ? localStorage : sessionStorage).getItem(k); } catch (e) { return null; } },
    setItem: (k, v) => { try { (remember() ? localStorage : sessionStorage).setItem(k, v); } catch (e) { /* storage off */ } },
    removeItem: k => { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch (e) { /* storage off */ } }
  };

  let sb = null, session = null, member = null, members = [], recovering = /type=recovery/.test(location.hash);
  const authFns = [];
  function client() {
    if (sb || !enabled) return sb;
    const L = lib(); if (!L) return null;
    sb = L.createClient(cfg.url, cfg.publishableKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storage: authStorage, storageKey: 'uwb-auth' },
      realtime: { params: { eventsPerSecond: 20 } }
    });
    sb.auth.onAuthStateChange((event, s) => {
      session = s || null;
      if (event === 'PASSWORD_RECOVERY') recovering = true;
      if (s && sb.realtime && sb.realtime.setAuth) { try { sb.realtime.setAuth(s.access_token); } catch (e) { /* older client */ } }
      authFns.forEach(f => { try { f(event, s); } catch (e) { console.error(e); } });
    });
    return sb;
  }

  async function currentSession() {
    const c = client(); if (!c) return null;
    const { data } = await c.auth.getSession();
    session = data && data.session || null;
    return session;
  }
  async function signIn(email, password, keep) {
    try { localStorage.setItem(REM, keep ? '1' : '0'); } catch (e) { /* storage off */ }
    const c = client();
    const { data, error } = await c.auth.signInWithPassword({ email: String(email).trim(), password });
    if (error) return { error: friendly(error) };
    session = data.session;
    return { session };
  }
  async function signOut() {
    const c = client(); if (!c) return;
    try { if (UWB.net && UWB.net.stop) UWB.net.stop(); } catch (e) { /* closing */ }
    await c.auth.signOut();
    session = null; member = null;
    try { localStorage.removeItem('uwb.me'); } catch (e) { /* storage off */ }
  }
  async function sendReset(email) {
    const c = client();
    const back = location.origin + location.pathname;
    const { error } = await c.auth.resetPasswordForEmail(String(email).trim(), { redirectTo: back });
    return error ? { error: friendly(error) } : {};
  }
  async function setNewPassword(pw) {
    const { error } = await client().auth.updateUser({ password: pw });
    if (error) return { error: friendly(error) };
    recovering = false;
    history.replaceState(null, '', location.pathname);
    return {};
  }
  // which household and character this account belongs to
  async function loadMember() {
    const c = client();
    const { data, error } = await c.from('household_members').select('user_id, household_id, role, display_name');
    if (error) return { error: friendly(error) };
    members = data || [];
    member = members.find(m => m.user_id === session.user.id) || null;
    if (!member) return { error: "This account isn't part of Alex and PS's home. If that's a mistake, Alex can link it in Supabase (see SETUP.md)." };
    try { localStorage.setItem('uwb.me', member.role); } catch (e) { /* storage off */ }
    return { member };
  }
  function friendly(e) {
    const m = String((e && (e.message || e.error_description)) || e || '');
    if (/invalid login credentials/i.test(m)) return 'That email and password don\'t match. Check them and try again.';
    if (/email not confirmed/i.test(m)) return 'This email hasn\'t been confirmed yet. In Supabase, open Authentication > Users and confirm it.';
    if (/rate limit|too many/i.test(m)) return 'Too many tries in a row. Wait a minute and try again.';
    if (/failed to fetch|network|load failed/i.test(m)) return 'Can\'t reach the internet right now. Check your connection and try again.';
    if (/password should be/i.test(m)) return 'Choose a password with at least 8 characters.';
    return m || 'Something went wrong. Please try again.';
  }

  // ---- connection status for the little indicator in the game ----
  let status = { net: navigator.onLine ? 'online' : 'offline', live: false, saving: 0, failed: false };
  const statusFns = [];
  function setStatus(patch) { status = Object.assign({}, status, patch); statusFns.forEach(f => f(status)); }
  addEventListener('online', () => setStatus({ net: 'online' }));
  addEventListener('offline', () => setStatus({ net: 'offline' }));

  return {
    configured, enabled, localOnly, client, currentSession, signIn, signOut, sendReset, setNewPassword, loadMember, friendly,
    session: () => session, member: () => member, members: () => members,
    role: () => (member ? member.role : null), household: () => (member ? member.household_id : null),
    recovering: () => recovering,
    onAuth: f => authFns.push(f),
    status: () => status, setStatus, onStatus: f => { statusFns.push(f); f(status); }
  };
})();
