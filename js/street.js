// Traffic in Bloom Valley: little pastel cars, the Petal Post mail van, a delivery van and the town bus drive along
// the streets. They keep to their lane, stop for anyone on the road ahead (you, PS, neighbours, pups, cyclists),
// queue behind each other, take turns at junctions, and the bus waits at the bus stop. Headlights come on at night.
window.UWB = window.UWB || {};

UWB.street = (() => {
  const I = UWB.iso, { P, pt, poly, box, shade, OUT } = I;
  // Lanes: [axis, fixed coordinate, direction, from, to]
  const LANES = [
    ['y', 23.2, 1, -2, 86], ['y', 24.8, -1, 86, -2],          // Main Street
    ['y', 38.0, 1, -2, 86], ['y', 39.6, -1, 86, -2],          // Maple Road
    ['x', 24.8, 1, -2, 46], ['x', 23.2, -1, 46, -2]           // Garden Avenue
  ];
  const JUNCTIONS = [[22.4, 22.4, 25.6, 25.6], [37.2, 22.4, 40.4, 25.6]];
  const BUS_STOP = { x: 27.6, y: 37.8, lane: 1, stopAt: 37.8 };       // shelter beside the northbound lane of Main Street
  const COLORS = ['#ffb3c6', '#bfdcf2', '#c7b3f0', '#ffd27f', '#a8d5a2', '#f9c6d8', '#ffc6a8'];
  const KINDS = {
    car: { L: 1.7, W: 0.95, h: 16, cab: 13 },
    van: { L: 2.2, W: 1.0, h: 30, cab: 0 },
    bus: { L: 3.0, W: 1.05, h: 34, cab: 0 }
  };
  const SPEED = 3.2;
  let K = null, cars = [], spawnT = 2, busT = 20, mailT = 6, n = 0;

  // ---------- drawing ----------
  // Everything is drawn around (0,0) and moved with a translate, so a vehicle is built once.
  function art(v) {
    const k = KINDS[v.kind], ax = v.axis, L = k.L / 2, W = k.W / 2;
    const [x0, y0, x1, y1] = ax === 'x' ? [-L, -W, L, W] : [-W, -L, W, L];
    const fwd = (s) => (ax === 'x' ? [s * v.dir, 0] : [0, s * v.dir]);
    let s = `<ellipse cx="0" cy="${(P(0, 0)[1] + 2).toFixed(1)}" rx="${(k.L * 22).toFixed(0)}" ry="${(k.L * 9).toFixed(0)}" fill="#5b4a6e" opacity=".14"/>`;
    // wheels
    // wheels on the long side the camera sees
    (ax === 'x' ? [[x0 + 0.35, y1], [x1 - 0.35, y1]] : [[x1, y0 + 0.35], [x1, y1 - 0.35]]).forEach(([wx, wy]) => { s += I.ellipseAt(wx, wy, 4, 5, 5, '#4a3a5a', `stroke="${OUT}" stroke-width="1"`); });
    const c = v.color;
    if (v.kind === 'car') {
      s += box(x0, y0, x1, y1, 4, k.h, c, { top: shade(c, 0.08) });
      // cabin set back from the bonnet
      const [cx0, cy0, cx1, cy1] = ax === 'x' ? (v.dir > 0 ? [x0 + 0.15, y0 + 0.1, x1 - 0.55, y1 - 0.1] : [x0 + 0.55, y0 + 0.1, x1 - 0.15, y1 - 0.1]) : (v.dir > 0 ? [x0 + 0.1, y0 + 0.15, x1 - 0.1, y1 - 0.55] : [x0 + 0.1, y0 + 0.55, x1 - 0.1, y1 - 0.15]);
      s += box(cx0, cy0, cx1, cy1, 4 + k.h, k.cab, '#eef6fd', { left: '#cfe6f7', right: '#b9d6ee', top: shade(c, 0.12) });
    } else if (v.kind === 'van') {
      s += box(x0, y0, x1, y1, 4, k.h, c, { top: shade(c, 0.1) });
      // windscreen on the front face, and the lettering on the side
      s += sideText(v, x0, y0, x1, y1, 4 + k.h * 0.45, v.label, '#fff8f2');
    } else {
      s += box(x0, y0, x1, y1, 4, k.h, c, { top: shade(c, 0.1) });
      // a row of windows down the side
      const side = ax === 'x' ? 'y' : 'x', n2 = 5;
      for (let i = 0; i < n2; i++) {
        const t0 = -k.L / 2 + 0.25 + i * (k.L - 0.4) / n2, t1 = t0 + (k.L - 0.4) / n2 - 0.12;
        s += side === 'y' ? poly([pt(t0, y1 + 0.01, 18), pt(t1, y1 + 0.01, 18), pt(t1, y1 + 0.01, 30), pt(t0, y1 + 0.01, 30)], '#eef6fd', `class="twin" stroke="${OUT}" stroke-width="1"`)
          : poly([pt(x1 + 0.01, t0, 18), pt(x1 + 0.01, t1, 18), pt(x1 + 0.01, t1, 30), pt(x1 + 0.01, t0, 30)], '#eef6fd', `class="twin" stroke="${OUT}" stroke-width="1"`);
      }
      s += sideText(v, x0, y0, x1, y1, 10, 'BLOOM BUS', '#fff8f2');
    }
    // headlights on the front, a glow ahead of them at night
    const [fx, fy] = fwd(k.L / 2 + 0.01), hz = 4 + Math.min(k.h, 14) * 0.6;
    const lights = (ax === 'x' ? [[fx, -W + 0.2], [fx, W - 0.2]] : [[-W + 0.2, fy], [W - 0.2, fy]]);
    lights.forEach(([lx, ly]) => { s += I.ellipseAt(lx, ly, hz, 2.6, 2.6, '#fff6c9', `stroke="${OUT}" stroke-width=".8"`); });
    const [gx, gy] = fwd(k.L / 2 + 1.4);
    s += I.ellipseAt(gx, gy, 0, 34, 14, '#fff1c9', 'class="headglow" opacity="0"');
    return s;
  }
  function sideText(v, x0, y0, x1, y1, z, text, col) {
    // lettering painted on the side: it runs along the vehicle and stays upright
    const p = v.axis === 'x' ? P(0, y1 + 0.01, z) : P(x1 + 0.01, 0, z);
    const ang = v.axis === 'x' ? 26.57 : -26.57;
    return `<text transform="translate(${p[0].toFixed(1)},${p[1].toFixed(1)}) skewY(${ang})" font-size="8.5" font-weight="700" text-anchor="middle" fill="${col}" font-family="Fredoka,Nunito,sans-serif">${text}</text>`;
  }

  // ---------- the town's own pieces: the bus stop ----------
  function busStopSVG() {
    const { x, y } = BUS_STOP;
    let s = box(x - 0.45, y - 0.85, x + 0.45, y - 0.75, 0, 44, '#bfdcf2', { left: '#cfe6f7' });      // back panel
    s += box(x - 0.5, y - 0.95, x + 0.5, y + 0.85, 44, 4, '#ffb3c6', { top: '#ffd1dc' });            // roof
    [[x - 0.45, y + 0.75], [x + 0.4, y + 0.75]].forEach(([a, b]) => { s += box(a, b, a + 0.06, b + 0.06, 0, 44, '#8d7aa8'); });
    s += box(x - 0.3, y - 0.6, x + 0.3, y + 0.6, 14, 3, '#e9c39b');                                   // bench
    const p = P(x + 0.55, y + 0.95, 0);
    s += `<g transform="translate(${p[0].toFixed(1)},${p[1].toFixed(1)})"><path d="M0,0 V-48" stroke="#8d7aa8" stroke-width="2.4"/><circle cy="-56" r="9" fill="#fff8f2" stroke="${OUT}" stroke-width="1.4"/><text y="-52.5" text-anchor="middle" font-size="9" font-weight="700" fill="#6b5878" font-family="Fredoka,Nunito,sans-serif">B</text></g>`;
    return s;
  }
  const pieces = () => [{ id: 'tBusStop', x0: BUS_STOP.x - 0.5, y0: BUS_STOP.y - 0.95, x1: BUS_STOP.x + 0.5, y1: BUS_STOP.y + 0.85, svg: busStopSVG(), kind: 'town', block: true, tap: 'busstop' }];

  // ---------- simulation ----------
  function spawn(kind, laneIdx, extra) {
    const [axis, c, dir, from] = LANES[laneIdx];
    if (cars.length >= (K.lowGfx() ? 3 : 5)) return null;
    const pos = axis === 'x' ? { x: from, y: c } : { x: c, y: from };
    // don't spawn on top of a car that just started
    if (cars.some(o => o.lane === laneIdx && Math.abs(along(o) - (axis === 'x' ? pos.x : pos.y)) < 4)) return null;
    const v = Object.assign({ id: 'veh' + (n++), kind, lane: laneIdx, axis, dir, x: pos.x, y: pos.y, speed: SPEED, v: SPEED, color: COLORS[Math.floor(Math.random() * COLORS.length)], wait: 0, stops: [] }, extra || {});
    v.g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    v.g.setAttribute('class', 'vehicle');
    v.g.innerHTML = art(v);
    K.layer().appendChild(v.g);
    v.node = { id: v.id, x0: 0, y0: 0, x1: 0, y1: 0, el: v.g };
    place(v);
    cars.push(v);
    return v;
  }
  const along = v => (v.axis === 'x' ? v.x : v.y);
  function place(v) {
    const k = KINDS[v.kind], p = P(v.x, v.y);
    v.g.setAttribute('transform', `translate(${p[0].toFixed(1)},${p[1].toFixed(1)})`);
    const L = k.L / 2, W = k.W / 2, nd = v.node;
    if (v.axis === 'x') { nd.x0 = v.x - L; nd.x1 = v.x + L; nd.y0 = v.y - W; nd.y1 = v.y + W; }
    else { nd.x0 = v.x - W; nd.x1 = v.x + W; nd.y0 = v.y - L; nd.y1 = v.y + L; }
    nd.sb = null;
  }
  // Is anything in the way within `ahead` tiles in front of this vehicle?
  const num = v => Number(v.id.slice(3));
  function blocked(v, ahead) {
    const k = KINDS[v.kind], front = along(v) + v.dir * k.L / 2, lat = v.axis === 'x' ? v.y : v.x;
    const inFront = (a, b, w) => { const d = (a - front) * v.dir; return d > -0.3 && d < ahead && Math.abs(b - lat) < w; };
    // people, pups and cyclists anywhere across the road ahead
    for (const a of K.people()) {
      const p = v.axis === 'x' ? [a.x, a.y] : [a.y, a.x];
      if (inFront(p[0], p[1], 1.7)) return true;                          // never drive into anyone ahead
      if (a.yieldTo === v.id && Date.now() - a.yieldT < 400) continue;     // beside us and waiting for us to pass
      // someone right beside the car (stepping off the kerb next to it): stay put
      const back = (p[0] - front) * v.dir;
      if (back <= -0.3 && back > -k.L - 0.4 && Math.abs(p[1] - lat) < k.W / 2 + 0.45) return true;
    }
    // the car in front, in the same lane
    for (const o of cars) if (o !== v && o.lane === v.lane) { const back = along(o) - o.dir * KINDS[o.kind].L / 2; const d = (back - front) * v.dir; if (d > -0.2 && d < Math.min(ahead, 1.1)) return true; }
    // junctions: wait if someone crossing the other way is in it, or about to enter it
    for (const [jx0, jy0, jx1, jy1] of JUNCTIONS) {
      const ja = v.axis === 'x' ? [jx0, jx1] : [jy0, jy1], jl = v.axis === 'x' ? [jy0, jy1] : [jx0, jx1];
      if (lat < jl[0] || lat > jl[1]) continue;
      const enter = v.dir > 0 ? ja[0] : ja[1], d = (enter - front) * v.dir;
      if (d < -0.05 || d > 0.9) continue;     // already in it, or not there yet
      for (const o of cars) {
        if (o === v || o.axis === v.axis) continue;
        const m = o.node;
        if (m.x0 < jx1 + 0.15 && m.x1 > jx0 - 0.15 && m.y0 < jy1 + 0.15 && m.y1 > jy0 - 0.15) return true;   // someone is in the junction
        // someone else about to enter: the lower-numbered vehicle has right of way, so two never go together
        const oa = o.axis === 'x' ? [jx0, jx1] : [jy0, jy1], ol = o.axis === 'x' ? o.y : o.x, olim = o.axis === 'x' ? [jy0, jy1] : [jx0, jx1];
        if (ol < olim[0] || ol > olim[1]) continue;
        const oFront = along(o) + o.dir * KINDS[o.kind].L / 2, od = ((o.dir > 0 ? oa[0] : oa[1]) - oFront) * o.dir;
        if (od > -0.05 && od < 1.6 && num(o) < num(v)) return true;
      }
    }
    return false;
  }
  function update(dt) {
    if (!K) return;
    dt = Math.min(dt, 0.1);
    spawnT -= dt; busT -= dt; mailT -= dt;
    if (spawnT <= 0) { spawnT = 7 + Math.random() * 9; const kind = Math.random() < 0.2 ? 'van' : 'car'; spawn(kind, Math.floor(Math.random() * LANES.length), kind === 'van' ? { label: 'DELIVERY', color: '#a8d5a2', stops: [{ lane: 2, at: 4.4, ms: 5000, note: 'mart' }] } : null); }
    if (busT <= 0) { busT = 70 + Math.random() * 30; spawn('bus', 1, { color: '#ffd27f', stops: [{ lane: 1, at: BUS_STOP.stopAt, ms: 4500, note: 'bus' }] }); }
    if (mailT <= 0) { mailT = 150 + Math.random() * 60; spawn('van', 0, { label: 'PETAL POST', color: '#f7a8c4', stops: [{ lane: 0, at: 5.6, ms: 4000, note: 'mail' }] }); }
    cars = cars.filter(v => {
      // a planned stop: the bus stop, the mail by your gate, a delivery at Bloom Mart
      // planned stops: slow down smoothly and stop with the vehicle's middle at the stop
      const next = v.stops.find(s => s.lane === v.lane && !s.done && (s.at - along(v)) * v.dir > -0.6);
      const left = next ? (next.at - along(v)) * v.dir : Infinity;
      const st = next && left < 0.08 ? next : null;
      if (st && !v.wait) { v.wait = st.ms / 1000; st.done = true; v.g.classList.add('stopped'); if (K.onStop) K.onStop(v, st.note); }
      if (v.wait > 0) { v.wait -= dt; v.v = 0; if (v.wait <= 0) { v.wait = 0; v.g.classList.remove('stopped'); } return true; }
      const stop = blocked(v, 1.2 + v.v * 0.45 + (v.held ? 0.5 : 0));   // a little extra once stopped, so it doesn't creep
      v.held = stop;
      const target = stop ? 0 : left < 3 ? Math.min(v.speed, Math.max(0.35, left * 1.5)) : v.speed;
      v.v += (target - v.v) * Math.min(1, dt * (stop ? 7 : 1.6));
      if (v.v < 0.02 && stop) v.v = 0;
      const d = v.v * dt * v.dir;
      if (v.axis === 'x') v.x += d; else v.y += d;
      place(v);
      const end = LANES[v.lane][4];
      if ((along(v) - end) * v.dir > 0) { v.g.remove(); return false; }
      return true;
    });
  }
  // is (x, y) inside (or right against) a vehicle? People can't walk through them.
  function hit(x, y, m = 0.12) { return cars.find(v => { const n = v.node; return x > n.x0 - m && x < n.x1 + m && y > n.y0 - m && y < n.y1 + m; }) || null; }
  function nodes() { return cars.map(v => v.node); }
  function start(api) { stop(); K = api; spawnT = 1.5; busT = 25; mailT = 8; }
  function stop() { cars.forEach(v => v.g.remove()); cars = []; K = null; }
  return { LANES, BUS_STOP, KINDS, pieces, update, nodes, start, stop, spawn, hit, cars: () => cars };
})();
