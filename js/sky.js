// Weather and daylight over the whole town: rain with splashes, snow in winter, drifting petals, cloud shadows
// passing over, and the warm light of sunrise, golden hour and sunset. It is drawn in screen space over the
// world (so it covers wherever you walk) and only while you're outdoors. Puddles live in the world itself.
window.UWB = window.UWB || {};

UWB.sky = (() => {
  let root = null, mode = '', tintKey = '', outdoors = null;
  const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const count = n => {
    const lv = UWB.gfx ? UWB.gfx.level() : 'high';
    return lv === 'low' ? Math.round(n * 0.4) : lv === 'medium' ? Math.round(n * 0.7) : n;
  };
  const r = (a, b) => a + Math.random() * (b - a);

  function mount(stage) {
    if (root && root.isConnected) return root;
    root = document.createElement('div');
    root.id = 'skyfx'; root.setAttribute('aria-hidden', 'true');
    root.innerHTML = '<div class="sky-tint"></div><div class="sky-clouds"></div><div class="sky-fall"></div>';
    const w = stage.querySelector('#world');
    if (w && w.nextSibling) stage.insertBefore(root, w.nextSibling); else stage.append(root);
    mode = ''; tintKey = ''; outdoors = null;
    return root;
  }
  function unmount() { if (root) root.remove(); document.body.classList.remove('windy'); root = null; mode = ''; tintKey = ''; outdoors = null; }

  // What falls from the sky: built once per change, then it's all CSS animation.
  function build(w) {
    const fall = root.querySelector('.sky-fall'), clouds = root.querySelector('.sky-clouds');
    let s = '';
    if (w === 'rain') {
      for (let i = 0, n = count(90); i < n; i++) s += `<i class="rd" style="left:${r(-5, 105).toFixed(1)}%;animation-delay:${r(-1, 0).toFixed(2)}s;animation-duration:${r(0.55, 0.8).toFixed(2)}s;height:${r(12, 22).toFixed(0)}px"></i>`;
      for (let i = 0, n = count(22); i < n; i++) s += `<b class="sp" style="left:${r(2, 98).toFixed(1)}%;top:${r(30, 98).toFixed(1)}%;animation-delay:${r(-1.2, 0).toFixed(2)}s"></b>`;
    } else if (w === 'snow') {
      for (let i = 0, n = count(70); i < n; i++) { const z = r(3, 7); s += `<i class="sn" style="left:${r(-5, 105).toFixed(1)}%;width:${z.toFixed(1)}px;height:${z.toFixed(1)}px;animation-delay:${r(-12, 0).toFixed(2)}s;animation-duration:${r(8, 14).toFixed(1)}s;--dx:${r(-40, 40).toFixed(0)}px"></i>`; }
    } else if (w === 'petals') {
      for (let i = 0, n = count(26); i < n; i++) s += `<i class="pt" style="left:${r(-5, 105).toFixed(1)}%;animation-delay:${r(-10, 0).toFixed(2)}s;animation-duration:${r(8, 12).toFixed(1)}s"></i>`;
    }
    fall.innerHTML = s;
    fall.className = 'sky-fall w-' + w;
    document.body.classList.toggle('windy', w === 'rain' || w === 'snow');
    // cloud shadows drift over the town on cloudy, rainy and snowy days (and one lazy cloud on sunny days)
    const nc = w === 'sun' || w === 'petals' ? 1 : w === 'cloud' ? 3 : 4;
    let c = '';
    for (let i = 0; i < nc; i++) c += `<i style="top:${r(-10, 70).toFixed(0)}%;width:${r(40, 70).toFixed(0)}vmax;height:${r(22, 34).toFixed(0)}vmax;animation-delay:${r(-90, 0).toFixed(0)}s;animation-duration:${r(70, 110).toFixed(0)}s"></i>`;
    clouds.innerHTML = c;
    clouds.className = 'sky-clouds c-' + w;
  }

  // Colour of the light for the hour: a peach sunrise, a golden afternoon, a pink sunset.
  function tintFor(h) {
    const k = (a, b) => Math.max(0, Math.min(1, (h - a) / (b - a)));
    if (h >= 5 && h < 8) { const t = h < 6.5 ? k(5, 6.5) : 1 - k(6.5, 8); return ['#ffc2a0', 0.3 * t]; }
    if (h >= 15.5 && h < 18) return ['#ffd68f', 0.32 * k(15.5, 17.5)];
    if (h >= 18 && h < 20.5) { const t = h < 19 ? 1 : 1 - k(19, 20.5); return [h < 18.8 ? '#ffb39e' : '#f7a8c8', 0.34 * t]; }
    return ['#ffffff', 0];
  }

  // Called every frame by the world; it only touches the page when something changed.
  function update(stage, o) {
    if (!stage) return;
    mount(stage);
    if (o.outdoors !== outdoors) { outdoors = o.outdoors; root.classList.toggle('off', !outdoors); document.body.classList.toggle('sky-out', !!outdoors); }
    const w = reduced() && o.weather !== 'sun' && o.weather !== 'cloud' ? o.weather + '-still' : o.weather;
    if (w !== mode) { mode = w; build(o.weather); root.classList.toggle('still', reduced()); }
    const [col, a] = tintFor(o.hour);
    const key = col + a.toFixed(2) + (o.weather === 'rain' || o.weather === 'snow' ? 'g' : '');
    if (key !== tintKey) {
      tintKey = key;
      const t = root.querySelector('.sky-tint');
      t.style.background = col;
      // grey days dim the warm light and add a cool wash
      t.style.opacity = (o.weather === 'rain' || o.weather === 'snow' ? Math.max(a * 0.5, 0.1) : a).toFixed(3);
      if (o.weather === 'rain' && a < 0.05) t.style.background = '#9fb2d6';
      if (o.weather === 'snow' && a < 0.05) t.style.background = '#e7eefb';
    }
  }
  return { update, unmount, tintFor };
})();
