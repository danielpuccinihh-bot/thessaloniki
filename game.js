// Bier-Jagd in Ladadika: ein kleines Spiel für den Reiter „Bier-Jagd".
// Highscores laufen über dieselbe Tabelle wie der Chat: Typ "chat", Wohnung "_bier", Wert = {"s":Punkte,"b":Biere}.
(() => {
  const $ = s => document.querySelector(s);
  const cv = $('#bj-canvas');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const W = 900, H = 620;
  const L = 40, R = 860, T = 34, B = 540;           // Rahmen: Salaminos, Ionos Dragoumi, Tsimiski, Leof. Nikis
  const P = (u, v) => [L + (R - L) * u, B - (B - T) * v];
  const GAME_S = 60, BEER_S = 8, CELL = 10;

  /* ---------- Karte (stilisiert, Leof. Nikis unten am Wasser) ---------- */
  const MAIN = 34, SIDE = 22, LANE = 16;
  const STREETS = [
    {n: 'Leof. Nikis', w: MAIN, main: 1, p: [[0, 0], [1, 0]], lab: [0.5, 0]},
    {n: 'Tsimiski', w: MAIN, main: 1, p: [[0, 1], [1, 1]], lab: [0.55, 1]},
    {n: 'Salaminos', w: MAIN, main: 1, p: [[0, 0], [0, 1]], lab: [0, 0.3]},
    {n: 'Ionos Dragoumi', w: MAIN, main: 1, p: [[1, 0], [1, 1]], lab: [1, 0.62]},
    {n: 'Paggeou', w: SIDE, p: [[0.24, 0], [0.27, 0.74]], lab: [0.252, 0.22]},
    {n: 'Aigyptou', w: SIDE, p: [[0, 0.48], [0.46, 0.5], [0.68, 0.52], [1, 0.5]], lab: [0.13, 0.487]},
    {n: 'Loudia', w: SIDE, p: [[0.37, 0], [0.46, 0.5], [0.42, 1]], lab: [0.405, 0.24]},
    {n: 'Katouni', w: SIDE, p: [[0.68, 0], [0.68, 1]], lab: [0.68, 0.76]},
    {n: '', w: LANE, p: [[0.27, 0.74], [0.68, 0.79]]},
    {n: '', w: LANE, p: [[0.41, 0.24], [0.68, 0.26]]},
    {n: '', w: LANE, p: [[0.84, 0.5], [0.86, 1]]},
    {n: '', w: LANE, p: [[0.68, 0.27], [1, 0.3]]},
    {n: '', w: LANE, p: [[0, 0.78], [0.27, 0.74]]},
    {n: '', w: LANE, p: [[0.12, 0], [0.13, 0.485]]},
  ].map(s => ({...s, pts: s.p.map(q => P(q[0], q[1]))}));
  const SQUARE = {c: P(0.455, 0.5), r: 40, n: 'Pl. Morichovou'};
  const SEGS = [];
  for (const s of STREETS) for (let i = 1; i < s.pts.length; i++) SEGS.push([s.pts[i - 1], s.pts[i], s.w / 2]);

  const segDist = (x, y, [a, b]) => {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
  };
  const walk = (x, y, m = 0) => {
    if (Math.hypot(x - SQUARE.c[0], y - SQUARE.c[1]) <= SQUARE.r - m) return true;
    for (const s of SEGS) if (segDist(x, y, s) <= s[2] - m) return true;
    return false;
  };

  // Raster für die Wegsuche
  const GW = Math.ceil(W / CELL), GH = Math.ceil(H / CELL);
  const grid = new Uint8Array(GW * GH);
  const cells = [];
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    if (walk(i * CELL + CELL / 2, j * CELL + CELL / 2, 3)) { grid[j * GW + i] = 1; cells.push(j * GW + i); }
  }
  const cellOf = (x, y) => {
    let i = Math.max(0, Math.min(GW - 1, Math.floor(x / CELL))), j = Math.max(0, Math.min(GH - 1, Math.floor(y / CELL)));
    if (grid[j * GW + i]) return j * GW + i;
    let best = -1, bd = 1e9;   // nächste begehbare Zelle
    for (let dj = -4; dj <= 4; dj++) for (let di = -4; di <= 4; di++) {
      const a = i + di, b = j + dj;
      if (a < 0 || b < 0 || a >= GW || b >= GH || !grid[b * GW + a]) continue;
      const d = di * di + dj * dj; if (d < bd) { bd = d; best = b * GW + a; }
    }
    return best;
  };
  const center = c => [(c % GW) * CELL + CELL / 2, Math.floor(c / GW) * CELL + CELL / 2];
  const NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const field = target => {
    const d = new Int32Array(GW * GH).fill(-1);
    if (target < 0) return d;
    const q = new Int32Array(GW * GH); let h = 0, t = 0;
    d[target] = 0; q[t++] = target;
    while (h < t) {
      const c = q[h++], i = c % GW, j = (c / GW) | 0;
      for (const [di, dj] of NB) {
        const a = i + di, b = j + dj;
        if (a < 0 || b < 0 || a >= GW || b >= GH) continue;
        const n = b * GW + a;
        if (!grid[n] || d[n] >= 0) continue;
        if (di && dj && (!grid[j * GW + a] || !grid[b * GW + i])) continue;
        d[n] = d[c] + 1; q[t++] = n;
      }
    }
    return d;
  };
  const nextStep = (d, x, y) => {
    const c = cellOf(x, y);
    if (c < 0 || d[c] <= 0) return null;
    const i = c % GW, j = (c / GW) | 0;
    let best = c;
    for (const [di, dj] of NB) {
      const a = i + di, b = j + dj;
      if (a < 0 || b < 0 || a >= GW || b >= GH) continue;
      const n = b * GW + a;
      if (d[n] < 0 || d[n] >= d[best]) continue;
      if (di && dj && (!grid[j * GW + a] || !grid[b * GW + i])) continue;
      best = n;
    }
    return best === c ? null : center(best);
  };

  /* ---------- Statische Karte vorzeichnen ---------- */
  const bg = document.createElement('canvas');
  const drawMap = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    bg.width = W * dpr; bg.height = H * dpr;
    const g = bg.getContext('2d');
    g.scale(dpr, dpr);
    // Häuserblöcke
    g.fillStyle = '#efdcbc'; g.fillRect(0, 0, W, H);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const roofs = ['#e9c29a', '#e3b48b', '#edd0ab', '#e0ab84', '#f0d8b6'];
    for (let y = 0; y < H; y += 22) for (let x = -10; x < W; x += 26 + rnd() * 10) {
      g.fillStyle = roofs[(rnd() * roofs.length) | 0];
      g.fillRect(x + 2, y + 2 + rnd() * 3, 20 + rnd() * 10, 16 + rnd() * 4);
    }
    // Meer
    g.fillStyle = '#1683d8'; g.fillRect(0, B + 24, W, H);
    g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 2; g.lineCap = 'round';
    for (let i = 0; i < 16; i++) { const x = 30 + i * 57, y = B + 44 + (i % 3) * 13; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 6, x + 22, y); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.85)'; g.font = 'italic 600 14px Commissioner,sans-serif'; g.textAlign = 'right';
    g.fillText('Thermaikos-Golf · Hafen', W - 24, H - 12);
    // Straßen: erst Kante, dann Belag
    const path = s => { g.beginPath(); s.pts.forEach((q, k) => k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); };
    g.lineJoin = 'round'; g.lineCap = 'round';
    for (const s of STREETS) { path(s); g.strokeStyle = s.main ? '#8aa0b4' : '#c9ad86'; g.lineWidth = s.w + 6; g.stroke(); }
    g.beginPath(); g.arc(SQUARE.c[0], SQUARE.c[1], SQUARE.r + 3, 0, 7); g.fillStyle = '#c9ad86'; g.fill();
    for (const s of STREETS.filter(s => !s.main)) { path(s); g.strokeStyle = '#f8efe0'; g.lineWidth = s.w; g.stroke(); }
    g.beginPath(); g.arc(SQUARE.c[0], SQUARE.c[1], SQUARE.r, 0, 7); g.fillStyle = '#f8efe0'; g.fill();
    for (const s of STREETS.filter(s => s.main)) { path(s); g.strokeStyle = '#4b6478'; g.lineWidth = s.w; g.stroke(); }
    for (const s of STREETS.filter(s => s.main)) { path(s); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.setLineDash([12, 12]); g.stroke(); g.setLineDash([]); }
    // Bäume auf dem Platz
    g.fillStyle = '#6fae5a';
    for (let a = 0; a < 6; a++) { g.beginPath(); g.arc(SQUARE.c[0] + Math.cos(a) * 28, SQUARE.c[1] + Math.sin(a) * 28, 6, 0, 7); g.fill(); }
    // Straßennamen
    for (const s of STREETS) {
      if (!s.n) continue;
      let k = 1, best = Infinity;   // Abschnitt, auf dem der Name steht
      for (let i = 1; i < s.p.length; i++) {
        const d = Math.hypot(s.p[i][0] - s.lab[0], s.p[i][1] - s.lab[1]) + Math.hypot(s.p[i - 1][0] - s.lab[0], s.p[i - 1][1] - s.lab[1]);
        if (d < best) { best = d; k = i; }
      }
      const a = s.pts[k - 1], b = s.pts[k];
      let ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      if (ang > Math.PI / 2) ang -= Math.PI; if (ang < -Math.PI / 2) ang += Math.PI;
      const [x, y] = P(s.lab[0], s.lab[1]);
      g.save(); g.translate(x, y); g.rotate(ang);
      g.font = (s.main ? '700 13px' : '600 11px') + ' Commissioner,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = s.main ? '#ffffff' : '#7a5a3a';
      g.fillText(s.n.toUpperCase(), 0, 1);
      g.restore();
    }
    g.font = '600 11px Commissioner,sans-serif'; g.fillStyle = '#7a5a3a'; g.textAlign = 'center';
    g.fillText(SQUARE.n, SQUARE.c[0], SQUARE.c[1] + SQUARE.r + 14);
    // Orte
    const pin = (u, v, emo, txt) => {
      const [x, y] = P(u, v);
      g.beginPath(); g.arc(x, y, 13, 0, 7); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#0d5ea6'; g.lineWidth = 2; g.stroke();
      g.font = '15px system-ui,"Segoe UI Emoji","Apple Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(emo, x, y + 1);
      g.font = '700 11px Commissioner,sans-serif'; g.fillStyle = '#0b2238'; g.textBaseline = 'alphabetic'; g.fillText(txt, x, y + 27);
    };
    pin(0.13, 0.86, '🏛️', 'Museum of Illusions');
    pin(0.56, 0.12, '🍽️', 'Mamalouka');
    pin(0.84, 0.86, '🍸', 'Ypsilon');
    g.font = '800 30px Commissioner,sans-serif'; g.fillStyle = 'rgba(122,90,58,.35)'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('ΛΑΔΑΔΙΚΑ', ...P(0.56, 0.64));
  };

  /* ---------- Spielzustand ---------- */
  const keys = new Set();
  let st = 'idle', last = 0, left = GAME_S, score = 0, beers = 0, lost = 0, msg = null;
  let me = {x: 0, y: 0, r: 11, sp: 165, inv: 0, tx: null, ty: null, tf: null, face: 1};
  let bk = {x: 0, y: 0, r: 13, sp: 105, f: null, ft: 0, stun: 0};
  let beer = null;
  const pops = [];

  const rndCell = (minFrom, dmin) => {
    for (let k = 0; k < 200; k++) {
      const [x, y] = center(cells[(Math.random() * cells.length) | 0]);
      if (y > B + 2 || !walk(x, y, 6)) continue;
      if (!minFrom || minFrom.every(o => Math.hypot(o.x - x, o.y - y) > dmin)) return {x, y};
    }
    return {x: W / 2, y: H / 2};
  };
  const spawnBeer = () => { const p = rndCell([me, bk], 230); beer = {...p, t: BEER_S, max: BEER_S}; };

  const hud = () => {
    $('#bj-time').textContent = Math.ceil(left);
    $('#bj-score').textContent = score;
    $('#bj-beers').textContent = beers;
  };
  const start = () => {
    { const [sx, sy] = P(0, 0.9); Object.assign(me, {x: sx, y: sy, inv: 1.2, tx: null, tf: null}); }
    const sq = SQUARE.c; Object.assign(bk, {x: sq[0], y: sq[1], sp: 105, f: null, ft: 0, stun: 1.2});
    left = GAME_S; score = 0; beers = 0; lost = 0; pops.length = 0; msg = null;
    spawnBeer();
    st = 'run'; last = performance.now();
    $('#bj-over').hidden = true;
    cv.focus({preventScroll: true});
    hud();
    requestAnimationFrame(loop);
  };

  const pop = (x, y, t, c) => pops.push({x, y, t, c, a: 1.1});

  const moveToward = (o, tx, ty, d) => {
    const dx = tx - o.x, dy = ty - o.y, l = Math.hypot(dx, dy);
    if (l <= d) { o.x = tx; o.y = ty; return d - l; }
    o.x += dx / l * d; o.y += dy / l * d; if (dx) o.face = dx > 0 ? 1 : -1; return 0;
  };

  const step = dt => {
    left -= dt;
    if (left <= 0) { left = 0; return end(); }
    // Spieler: Tastatur hat Vorrang vor Tippen
    let kx = 0, ky = 0;
    if (keys.has('ArrowLeft') || keys.has('a')) kx--;
    if (keys.has('ArrowRight') || keys.has('d')) kx++;
    if (keys.has('ArrowUp') || keys.has('w')) ky--;
    if (keys.has('ArrowDown') || keys.has('s')) ky++;
    if (kx || ky) {
      me.tf = null;
      const l = Math.hypot(kx, ky), d = me.sp * dt;
      const nx = me.x + kx / l * d, ny = me.y + ky / l * d;
      if (kx) me.face = kx;
      if (walk(nx, ny, 5)) { me.x = nx; me.y = ny; }
      else if (kx && walk(nx, me.y, 5)) me.x = nx;
      else if (ky && walk(me.x, ny, 5)) me.y = ny;
      else {   // an Ecken etwas mitziehen
        for (const s of [1, -1]) {
          const ax = me.x + (ky ? s * d : 0), ay = me.y + (kx ? s * d : 0);
          if (walk(ax + kx / l * d, ay + ky / l * d, 5)) { me.x = ax; me.y = ay; break; }
        }
      }
    } else if (me.tf) {
      let d = me.sp * dt;
      for (let k = 0; k < 4 && d > 0; k++) {
        const n = nextStep(me.tf, me.x, me.y);
        if (!n) { d = moveToward(me, me.tx, me.ty, d); if (Math.hypot(me.tx - me.x, me.ty - me.y) < 1) me.tf = null; break; }
        d = moveToward(me, n[0], n[1], d);
      }
    }
    me.inv = Math.max(0, me.inv - dt);
    // Bier wird leerer
    beer.t -= dt;
    if (beer.t <= 0) { lost++; pop(beer.x, beer.y, 'leer!', '#c0392b'); spawnBeer(); }
    else if (Math.hypot(beer.x - me.x, beer.y - me.y) < me.r + 14) {
      const pts = Math.max(5, Math.round(100 * beer.t / beer.max));
      score += pts; beers++;
      pop(beer.x, beer.y, '+' + pts, '#0d5ea6');
      bk.sp = Math.min(150, bk.sp + 3.5);
      spawnBeer();
    }
    // Barkeeper verfolgt
    if (bk.stun > 0) bk.stun -= dt;
    else {
      bk.ft -= dt;
      if (!bk.f || bk.ft <= 0) { bk.f = field(cellOf(me.x, me.y)); bk.ft = 0.15; }
      let d = bk.sp * dt;
      for (let k = 0; k < 4 && d > 0; k++) {
        const n = nextStep(bk.f, bk.x, bk.y);
        d = n ? moveToward(bk, n[0], n[1], d) : moveToward(bk, me.x, me.y, d);
        if (!n) break;
      }
      if (!me.inv && Math.hypot(bk.x - me.x, bk.y - me.y) < me.r + bk.r - 2) {
        const loss = Math.min(score, 50);
        score -= loss;
        pop(me.x, me.y, loss ? '−' + loss : 'Erwischt!', '#c0392b');
        me.inv = 1.5; bk.stun = 1.5;
        msg = {t: 'Erwischt! „Wer zahlt das?!"', a: 1.6};
      }
    }
    for (const p of pops) { p.a -= dt; p.y -= 30 * dt; }
    while (pops.length && pops[0].a <= 0) pops.shift();
    if (msg && (msg.a -= dt) <= 0) msg = null;
    hud();
  };

  /* ---------- Zeichnen ---------- */
  const drawBeer = (x, y, f, t) => {
    // Zeitring
    ctx.beginPath(); ctx.arc(x, y, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f);
    ctx.strokeStyle = f > 0.5 ? '#2e9d4a' : f > 0.25 ? '#f5b700' : '#c0392b'; ctx.lineWidth = 4; ctx.stroke();
    const pulse = 1 + Math.sin(t * 8) * 0.04;
    ctx.save(); ctx.translate(x, y); ctx.scale(pulse, pulse);
    const gw = 18, gh = 24, top = -gh / 2;
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.beginPath(); ctx.roundRect(-gw / 2, top, gw, gh, 3); ctx.fill();
    const lvl = (gh - 4) * f;
    ctx.fillStyle = '#f2a81d'; ctx.fillRect(-gw / 2 + 2, top + gh - 2 - lvl, gw - 4, lvl);
    if (f > 0.04) { ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.roundRect(-gw / 2 + 1, top + gh - 4 - lvl - 2, gw - 2, 5, 2); ctx.fill(); }
    ctx.strokeStyle = '#5b3b16'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-gw / 2, top, gw, gh, 3); ctx.stroke();
    ctx.beginPath(); ctx.arc(gw / 2 + 1, 0, 5, -1.2, 1.2); ctx.stroke();
    ctx.restore();
  };
  const person = (o, body, face, ring) => {
    ctx.beginPath(); ctx.ellipse(o.x, o.y + o.r - 1, o.r, 4, 0, 0, 7); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fill();
    ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, 7); ctx.fillStyle = body; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = ring; ctx.stroke();
    ctx.font = (o.r + 5) + 'px system-ui,"Segoe UI Emoji","Apple Color Emoji",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(face, o.x, o.y + 1);
  };
  const draw = now => {
    ctx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
    ctx.drawImage(bg, 0, 0, W, H);
    if (st === 'idle') return;
    if (beer) {
      const f = beer.t / beer.max;
      drawBeer(beer.x, beer.y, f, now / 1000);
      // Pfeil vom Spieler Richtung Bier
      const dx = beer.x - me.x, dy = beer.y - me.y, l = Math.hypot(dx, dy);
      if (l > 90) {
        const a = Math.atan2(dy, dx);
        ctx.save(); ctx.translate(me.x + Math.cos(a) * 26, me.y + Math.sin(a) * 26); ctx.rotate(a);
        ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-4, -6); ctx.lineTo(-4, 6); ctx.closePath();
        ctx.fillStyle = '#f5b700'; ctx.strokeStyle = '#0b2238'; ctx.lineWidth = 1.5; ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    }
    if (me.tf && me.tx != null) {
      ctx.beginPath(); ctx.arc(me.tx, me.ty, 6, 0, 7); ctx.strokeStyle = 'rgba(13,94,166,.6)'; ctx.lineWidth = 2; ctx.stroke();
    }
    const blink = me.inv > 0 && Math.floor(now / 100) % 2;
    if (!blink) person(me, '#0d5ea6', '🙂', '#ffffff');
    person(bk, '#c0392b', bk.stun > 0 ? '😵' : '😡', '#ffffff');
    if (bk.stun <= 0 && st === 'run') {
      ctx.font = '700 11px Commissioner,sans-serif'; ctx.fillStyle = '#c0392b'; ctx.textAlign = 'center';
      ctx.fillText('Barkeeper', bk.x, bk.y - bk.r - 6);
    }
    for (const p of pops) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.a));
      ctx.font = '800 18px Commissioner,sans-serif'; ctx.textAlign = 'center';
      ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.strokeText(p.t, p.x, p.y - 26);
      ctx.fillStyle = p.c; ctx.fillText(p.t, p.x, p.y - 26);
    }
    ctx.globalAlpha = 1;
    if (msg) {
      ctx.globalAlpha = Math.min(1, msg.a);
      ctx.font = '800 22px Commissioner,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const w = ctx.measureText(msg.t).width + 32;
      ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, 66, w, 40, 10); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(msg.t, W / 2, 87);
      ctx.globalAlpha = 1;
    }
  };
  const loop = now => {
    if (st !== 'run') return;
    let dt = Math.min(0.5, (now - last) / 1000); last = now;
    while (dt > 0 && st === 'run') { const s = Math.min(0.03, dt); step(s); dt -= s; }
    draw(now);
    if (st === 'run') requestAnimationFrame(loop);
  };

  /* ---------- Spielende und Bestenliste ---------- */
  const SKG = () => window.SKG || null;
  const end = async () => {
    st = 'over'; keys.clear(); hud();
    draw(performance.now());
    const who = SKG() && SKG().me();
    $('#bj-res').textContent = score + ' Punkte';
    $('#bj-res-sub').textContent = beers + (beers === 1 ? ' Bier' : ' Biere') + ' geholt' + (lost ? ', ' + lost + ' leer geworden' : '');
    const save = $('#bj-save');
    $('#bj-go').textContent = 'Nochmal';
    $('#bj-over').hidden = false;
    if (!who) { save.textContent = 'Wähle oben, wer du bist, damit dein Ergebnis in die Bestenliste kommt.'; return; }
    if (!score) { save.textContent = 'Mit 0 Punkten kommst du nicht in die Bestenliste.'; return; }
    save.textContent = 'Wird gespeichert …';
    const ok = await SKG().send(JSON.stringify({s: score, b: beers}));
    save.textContent = ok ? 'Gespeichert für ' + who + '.' : 'Speichern hat nicht geklappt.';
    renderScores();
  };

  const renderScores = () => {
    const box = $('#bj-list');
    if (!SKG()) return;
    const who = SKG().me();
    const all = [];
    for (const [t, type, apt, user, val] of SKG().rows()) {
      if (type !== 'chat' || apt !== '_bier') continue;
      try { const v = JSON.parse(val); if (v.s > 0) all.push({t, user, s: +v.s, b: +v.b || 0}); } catch (e) {}
    }
    all.sort((a, b) => b.s - a.s || a.t - b.t);
    const best = {};
    for (const r of all) if (!best[r.user]) best[r.user] = r;
    const top = all.slice(0, 10);
    if (!top.length) { box.replaceChildren(Object.assign(document.createElement('li'), {className: 'none', textContent: 'Noch keine Ergebnisse. Fang an!'})); }
    else box.replaceChildren(...top.map((r, i) => {
      const li = document.createElement('li');
      if (r.user === who) li.className = 'mine';
      const d = new Date(r.t);
      li.innerHTML = '<span class="rk"></span><span class="nm"></span><span class="pt"></span><span class="dt"></span>';
      li.children[0].textContent = ['🥇', '🥈', '🥉'][i] || (i + 1) + '.';
      li.children[1].textContent = r.user;
      li.children[2].textContent = r.s + ' P';
      li.children[3].textContent = r.b + ' 🍺 · ' + d.toLocaleDateString('de-DE', {day: 'numeric', month: 'numeric'});
      return li;
    }));
    const mine = who && best[who];
    $('#bj-mine').textContent = who ? (mine ? 'Deine Bestleistung: ' + mine.s + ' Punkte' : 'Du hast noch kein Ergebnis.') : '';
  };
  document.addEventListener('skg:rows', renderScores);

  /* ---------- Steuerung ---------- */
  const KEYS = {ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, a: 1, d: 1, w: 1, s: 1};
  addEventListener('keydown', e => {
    if (st !== 'run' || $('#spiel').hidden) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (!KEYS[k]) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName)) return;
    e.preventDefault(); keys.add(k);
  });
  addEventListener('keyup', e => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
  addEventListener('blur', () => keys.clear());

  const toMap = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
  let dragging = false;
  const aim = e => {
    if (st !== 'run') return;
    const [x, y] = toMap(e);
    const c = cellOf(x, y);
    if (c < 0) return;
    me.tx = x; me.ty = y;
    if (!walk(x, y, 5)) [me.tx, me.ty] = center(c);
    me.tf = field(c);
  };
  cv.addEventListener('pointerdown', e => { dragging = true; cv.setPointerCapture(e.pointerId); aim(e); e.preventDefault(); });
  cv.addEventListener('pointermove', e => { if (dragging) aim(e); });
  cv.addEventListener('pointerup', () => { dragging = false; });
  cv.addEventListener('pointercancel', () => { dragging = false; });

  $('#bj-go').addEventListener('click', start);
  addEventListener('hashchange', () => { if (location.hash !== '#spiel' && st === 'run') { st = 'over'; $('#bj-go').textContent = 'Neu starten'; $('#bj-res').textContent = 'Pausiert'; $('#bj-res-sub').textContent = 'Spiel abgebrochen, weil du den Reiter gewechselt hast.'; $('#bj-save').textContent = ''; $('#bj-over').hidden = false; } });

  const size = () => {
    const r = cv.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round((r.width || W) * dpr), h = Math.round(w * H / W);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    draw(performance.now());
  };
  drawMap();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { drawMap(); size(); });
  new ResizeObserver(size).observe(cv);
  size();
  hud();
  renderScores();
})();
