// Gentle background music: a soft music-box tune made right in the browser (no audio files to download).
// Browsers only allow sound after you tap or click, so it starts on your first interaction. It pauses when the
// game is in the background and comes back when you return. On/off and volume are remembered on this device.
window.UWB = window.UWB || {};

UWB.music = (() => {
  const KEY = 'uwb.music', VKEY = 'uwb.music.vol';
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage off */ } };
  let on = get(KEY, '1') === '1';
  let vol = Math.min(1, Math.max(0, Number(get(VKEY, '0.5')) || 0.5));
  let ctx = null, master = null, timer = null, step = 0, nextT = 0, unlocked = false;
  const AC = window.AudioContext || window.webkitAudioContext;

  // a slow, looping pentatonic melody over soft chords (C major / A minor / F / G)
  const N = n => 440 * Math.pow(2, (n - 69) / 12);
  const CHORDS = [[48, 55, 64], [45, 52, 60], [41, 48, 57], [43, 50, 59]];
  const MEL = [76, 79, 81, 79, 76, 74, 72, 74, 76, 72, 69, 72, 74, 76, 74, 72, 77, 76, 74, 72, 74, 76, 79, 76, 74, 72, 71, 72, 74, 79, 76, 74];
  const BEAT = 0.42;

  function note(freq, t, len, gain, type) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + len + 0.05);
  }
  function schedule() {
    while (nextT < ctx.currentTime + 0.6) {
      const bar = Math.floor(step / 8) % 4, m = MEL[step % MEL.length];
      if (step % 8 === 0) CHORDS[bar].forEach(n => note(N(n), nextT, BEAT * 7.5, 0.028, 'sine'));
      if (step % 2 === 0 || step % 8 === 5) note(N(m), nextT, BEAT * 2.4, 0.05, 'triangle');
      nextT += BEAT; step++;
    }
  }
  function build() {
    if (ctx || !AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = vol * 0.55;
    // a soft echo for a music-box feel
    const d = ctx.createDelay(1), fb = ctx.createGain(), lp = ctx.createBiquadFilter();
    d.delayTime.value = BEAT * 1.5; fb.gain.value = 0.28; lp.type = 'lowpass'; lp.frequency.value = 2600;
    master.connect(lp); lp.connect(ctx.destination); lp.connect(d); d.connect(fb); fb.connect(d); d.connect(ctx.destination);
  }
  function play() {
    if (!on || !unlocked || document.hidden || !AC) return;
    build();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    if (timer) return;                       // never two loops at once
    nextT = ctx.currentTime + 0.1;
    timer = setInterval(schedule, 200);
    schedule();
  }
  function pause() {
    if (timer) { clearInterval(timer); timer = null; }
    if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
  }
  function unlock() { if (unlocked) return; unlocked = true; play(); }
  ['pointerdown', 'keydown', 'touchend'].forEach(ev => addEventListener(ev, unlock, { once: false, passive: true }));
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else play(); });
  addEventListener('pagehide', pause);

  return {
    enabled: () => on,
    toggle() { on = !on; put(KEY, on ? '1' : '0'); if (on) { unlocked = true; play(); } else pause(); return on; },
    volume: () => vol,
    setVolume(v) { vol = Math.min(1, Math.max(0, v)); put(VKEY, String(vol)); if (master) master.gain.value = vol * 0.55; }
  };
})();
