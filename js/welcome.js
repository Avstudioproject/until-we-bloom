// The welcome screen: an animated cottage with the pups, drifting clouds, butterflies and falling petals, and the
// sign-in card ("Welcome Home ♡"). After signing in it loads your household from the cloud and walks you home.
// Returning players with a saved session go straight in. Also handles "Forgot password" and setting a new one.
window.UWB = window.UWB || {};

UWB.welcome = (() => {
  const C = UWB.config, A = UWB.art, CL = UWB.cloud;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let root = null;

  function scene() {
    const dogs = (C.dogs || []).slice(0, 2).map((d, i) => `<g class="wdog wdog${i}" transform="translate(${190 + i * 200},396) scale(.8)"><g class="wbob">${A.dog(d)}</g></g>`).join('');
    const flowers = ['#ff8fa3', '#ffd27f', '#c7b3f0', '#8ec5f5', '#ffb3c6', '#a8e6cf'].map((c, i) => `<g transform="translate(${70 + i * 128 + (i % 2) * 30},${400 + (i % 3) * 8}) scale(.55)">${A.flower(c)}</g>`).join('');
    const bfly = (c, cls) => `<g class="wbfly ${cls}"><g class="wwing"><path d="M0,0 Q10,-16 18,-8 Q16,0 0,0Z M0,1 Q12,12 6,14 Q0,10 0,1Z" fill="${c}" stroke="#6b5878" stroke-width="1.4"/></g><g transform="scale(-1,1)"><g class="wwing"><path d="M0,0 Q10,-16 18,-8 Q16,0 0,0Z M0,1 Q12,12 6,14 Q0,10 0,1Z" fill="${c}" stroke="#6b5878" stroke-width="1.4"/></g></g><path d="M0,-6 V6" stroke="#6b5878" stroke-width="3" stroke-linecap="round"/></g>`;
    return `<svg class="wscene" viewBox="0 0 800 450" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <rect x="-800" y="-900" width="2400" height="1000" fill="#b9a7e8"/><rect x="-800" y="440" width="2400" height="900" fill="#8fd9bd"/>
  ${A.dayBackground()}
  <g class="wclouds">${A.cloud(60, 70, 1.1, .95)}${A.cloud(420, 46, .8, .8)}${A.cloud(700, 120, .9, .85)}</g>
  <g class="wcottage" transform="translate(300,380)">
    <rect x="58" y="-232" width="30" height="60" fill="#e9b8a8" stroke="#6b5878" stroke-width="2.4"/>
    <g class="wsmoke"><circle cx="73" cy="-246" r="9" fill="#fff"/><circle cx="80" cy="-266" r="12" fill="#fff"/><circle cx="70" cy="-290" r="15" fill="#fff"/></g>
    <rect x="-150" y="-150" width="300" height="150" rx="6" fill="#fff3dc" stroke="#6b5878" stroke-width="2.6"/>
    <path d="M-176,-140 L0,-246 L176,-140 Z" fill="#f7a8bd" stroke="#6b5878" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M-150,-146 L0,-232 L150,-146" fill="none" stroke="#ffd1dc" stroke-width="6"/>
    <circle cx="0" cy="-180" r="18" fill="#fff8f2" stroke="#6b5878" stroke-width="2.2"/><path d="M0,-171 C-14,-182 -6,-196 0,-187 C6,-196 14,-182 0,-171Z" fill="#ff8fa3"/>
    <g class="wwin"><rect x="-122" y="-118" width="64" height="54" rx="6" fill="#ffe7a8" stroke="#6b5878" stroke-width="2.4"/><path d="M-90,-118 V-64 M-122,-91 H-58" stroke="#6b5878" stroke-width="2"/></g>
    <g class="wwin w2"><rect x="58" y="-118" width="64" height="54" rx="6" fill="#ffe7a8" stroke="#6b5878" stroke-width="2.4"/><path d="M90,-118 V-64 M58,-91 H122" stroke="#6b5878" stroke-width="2"/></g>
    <rect x="-130" y="-64" width="80" height="12" rx="4" fill="#a8e6cf" stroke="#6b5878" stroke-width="1.8"/><rect x="50" y="-64" width="80" height="12" rx="4" fill="#a8e6cf" stroke="#6b5878" stroke-width="1.8"/>
    ${[-120, -100, -80, 60, 80, 100].map((x, i) => `<circle cx="${x + 10}" cy="-66" r="6" fill="${['#ff8fa3', '#fff', '#ffd27f'][i % 3]}" stroke="#6b5878" stroke-width="1.2"/>`).join('')}
    <rect x="-30" y="-100" width="60" height="100" rx="28" fill="#c9a1e0" stroke="#6b5878" stroke-width="2.6"/><circle cx="18" cy="-48" r="4" fill="#ffd27f"/>
    <path d="M-42,0 H42 L52,14 H-52 Z" fill="#efe6dc" stroke="#6b5878" stroke-width="2"/>
  </g>
  <g class="wfence">${Array.from({ length: 17 }, (_, i) => `<rect x="${i * 50 - 6}" y="362" width="12" height="40" rx="5" fill="#fff8f2" stroke="#6b5878" stroke-width="1.6"/>`).join('')}<rect x="0" y="372" width="800" height="8" fill="#fff8f2" stroke="#6b5878" stroke-width="1.4"/></g>
  ${flowers}${dogs}
  ${bfly('#ffd27f', 'b1')}${bfly('#bfdcf2', 'b2')}${bfly('#ffb3c6', 'b3')}
</svg>
<div class="wpetals" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => `<i style="left:${(i * 61) % 100}%;animation-delay:${-(i * 0.9).toFixed(1)}s;animation-duration:${(7 + (i % 5) * 1.3).toFixed(1)}s"></i>`).join('')}</div>`;
  }

  function card(html) {
    let c = root.querySelector('.wcard');
    if (!c) { c = document.createElement('div'); c.className = 'wcard'; root.append(c); }
    c.innerHTML = html;
    return c;
  }
  const head = `<h1>${esc(C.title)}</h1><p class="wsub">${esc(C.subtitle)}</p>`;

  function showLogin(msg) {
    const c = card(`${head}
<form class="wform" novalidate>
  <h2>Welcome Home ♡</h2>
  <label>Email Address<input name="email" type="email" autocomplete="username" inputmode="email" required></label>
  <label>Password<input name="password" type="password" autocomplete="current-password" required></label>
  <div class="wrow"><label class="wcheck"><input name="keep" type="checkbox" checked> Remember Me</label><a href="#" class="wforgot">Forgot Password</a></div>
  <p class="wmsg" role="alert">${msg ? esc(msg) : ''}</p>
  <button type="submit" class="wgo">Enter Our World</button>
</form>`);
    const f = c.querySelector('form');
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const btn = f.querySelector('.wgo'), out = f.querySelector('.wmsg');
      if (!f.email.value.trim() || !f.password.value) { out.textContent = 'Enter your email and password.'; return; }
      btn.disabled = true; btn.textContent = 'Opening the door…'; out.textContent = '';
      const r = await CL.signIn(f.email.value, f.password.value, f.keep.checked);
      if (r.error) { out.textContent = r.error; btn.disabled = false; btn.textContent = 'Enter Our World'; return; }
      enter();
    });
    c.querySelector('.wforgot').addEventListener('click', e => { e.preventDefault(); showForgot(f.email.value); });
  }
  function showForgot(email) {
    const c = card(`${head}
<form class="wform" novalidate>
  <h2>Forgot your password?</h2>
  <p class="wnote">Enter your email and we'll send you a link to choose a new one.</p>
  <label>Email Address<input name="email" type="email" autocomplete="username" inputmode="email" value="${esc(email || '')}"></label>
  <p class="wmsg" role="alert"></p>
  <button type="submit" class="wgo">Send the link</button>
  <a href="#" class="wback">Back to sign in</a>
</form>`);
    const f = c.querySelector('form');
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const out = f.querySelector('.wmsg'), b = f.querySelector('.wgo');
      if (!f.email.value.trim()) { out.textContent = 'Enter your email first.'; return; }
      b.disabled = true;
      const r = await CL.sendReset(f.email.value);
      b.disabled = false;
      out.textContent = r.error || 'If that email belongs to one of you, a link is on its way. Open it on this device.';
    });
    c.querySelector('.wback').addEventListener('click', e => { e.preventDefault(); showLogin(); });
  }
  function showNewPassword() {
    const c = card(`${head}
<form class="wform" novalidate>
  <h2>Choose a new password</h2>
  <label>New password<input name="pw" type="password" autocomplete="new-password" minlength="8"></label>
  <label>Type it again<input name="pw2" type="password" autocomplete="new-password" minlength="8"></label>
  <p class="wmsg" role="alert"></p>
  <button type="submit" class="wgo">Save and enter</button>
</form>`);
    const f = c.querySelector('form');
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const out = f.querySelector('.wmsg');
      if (f.pw.value.length < 8) { out.textContent = 'Use at least 8 characters.'; return; }
      if (f.pw.value !== f.pw2.value) { out.textContent = "The two passwords don't match."; return; }
      const r = await CL.setNewPassword(f.pw.value);
      if (r.error) { out.textContent = r.error; return; }
      enter();
    });
  }
  function showSetup() {
    card(`${head}
<div class="wform">
  <h2>Almost ready ♡</h2>
  <p class="wnote">The game is online, but it isn't connected to your Supabase project yet. Add your Project URL and publishable key to <b>js/supabase-config.js</b> (step 7 in SETUP.md), then reload this page.</p>
</div>`);
  }
  function showProblem(text, retry) {
    const c = card(`${head}<div class="wform"><h2>Hmm…</h2><p class="wnote">${esc(text)}</p><button type="button" class="wgo">${retry ? 'Try again' : 'Sign out'}</button></div>`);
    c.querySelector('.wgo').addEventListener('click', async () => { if (retry) enter(); else { await CL.signOut(); showLogin(); } });
  }

  // signed in: find our household, load it, and go home
  let entering = false;
  async function enter() {
    if (entering) return; entering = true;
    card(`${head}<div class="wform"><h2>Welcome home ♡</h2><p class="wnote wload">Unpacking your things…</p></div>`);
    try {
      const m = await CL.loadMember();
      if (m.error) { entering = false; return showProblem(m.error, false); }
      await UWB.store.connect();
      UWB.net.start();
      if (UWB.account) UWB.account.afterLogin();
    } catch (e) {
      entering = false;
      return showProblem(navigator.onLine ? "Your home couldn't be loaded just now. Nothing is lost; try again in a moment." : "You're offline. Connect to the internet and try again.", true);
    }
    try { UWB.me.markSeen(); } catch (e) { /* fine */ }
    root.classList.add('out');
    setTimeout(() => { root.remove(); root = null; }, 900);
    UWB.game.setScene(UWB.scenes.home);
    entering = false;
  }

  async function start() {
    if (CL.localOnly) return;                                     // testing on a computer without Supabase
    root = document.createElement('div');
    root.id = 'welcome';
    root.innerHTML = scene();
    const mus = document.createElement('button');
    mus.type = 'button'; mus.className = 'wmusic'; mus.setAttribute('aria-label', 'Music on or off');
    const paint = () => { const on = UWB.music && UWB.music.enabled(); mus.textContent = on ? '♪' : '♪̸'; mus.classList.toggle('off', !on); };
    mus.addEventListener('click', () => { if (UWB.music) UWB.music.toggle(); paint(); });
    root.append(mus); paint();
    document.body.append(root);
    document.body.classList.add('welcoming');
    // tall phone screens: step back so the whole cottage and both pups fit above the card
    const fit = () => {
      const sv = root && root.querySelector('.wscene'); if (!sv) return;
      const tall = innerHeight > innerWidth * 1.15;
      sv.setAttribute('viewBox', tall ? '40 70 520 760' : '0 0 800 450');
      sv.setAttribute('preserveAspectRatio', tall ? 'xMidYMin slice' : 'xMidYMax slice');
    };
    fit(); addEventListener('resize', fit);
    if (!CL.enabled) return showSetup();
    if (CL.recovering()) return showNewPassword();
    card(`${head}<div class="wform"><p class="wnote wload">Opening…</p></div>`);
    let s = null;
    try { s = await CL.currentSession(); } catch (e) { s = null; }
    CL.onAuth(ev => { if (ev === 'PASSWORD_RECOVERY' && root) showNewPassword(); });
    if (s && !CL.recovering()) enter(); else if (CL.recovering()) showNewPassword(); else showLogin();
  }
  // signed out from inside the game: back to the welcome screen
  async function signOut() {
    await CL.signOut();
    location.reload();
  }
  return { start, signOut };
})();
