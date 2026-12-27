/* stage2d.js — 2D 背景（渐变、聚光灯、拱门灯珠、星点、色彩响应光晕）与前景（透视节奏轨道、判定反馈、粒子） */
(function (RP) {
  'use strict';
  const U = RP.util, bus = RP.bus;
  const S2 = RP.stage = {
    W: 0, H: 0, dpr: 1, lay: { cx: 0, cy: 0, left: 0, right: 0 }, hw: null, pal: null, palT: null, resp: [159, 184, 255],
    beat: 0, kick: 0, beatCount: 0, laneGlow: [0, 0, 0, 0], pops: [], bursts: [], parts: [], stars: [], poster: null, posterOK: false
  };
  const LANE_COL = ['#7fd0ff', '#b79bff', '#ff9bd6', '#ffc86b'].map(U.hex2rgb);
  const KEYS = ['D', 'F', 'J', 'K'], MONO = 'ui-monospace, "SF Mono", Menlo, monospace';
  const COOL = [111, 168, 255], WARM = [255, 170, 110];
  let bg, b, fx, f;
  const nowS = () => performance.now() / 1000;
  function palOf(id) { const p = RP.config.styles[id].palette; return { bg1: U.hex2rgb(p.bg1), bg2: U.hex2rgb(p.bg2), accent: U.hex2rgb(p.accent), glow: U.hex2rgb(p.glow), warm: U.hex2rgb(p.warm) }; }
  S2.LANE_COL = LANE_COL;

  S2.init = function () {
    bg = U.el('bg'); fx = U.el('fx'); b = bg.getContext('2d'); f = fx.getContext('2d');
    S2.pal = palOf('dawn'); S2.palT = palOf('dawn');
    for (let i = 0; i < 80; i++) S2.stars.push({ x: Math.random(), y: Math.random() * 0.75, r: Math.random() * 1.5 + 0.4, p: Math.random() * 6.28 });
    const img = new Image(); img.onload = () => { S2.posterOK = true; }; img.src = 'assets/poster.png'; S2.poster = img;
    bus.on('styleChange', (e) => { S2.palT = palOf(e.to); });
    bus.on('beat', () => { S2.beat = 1; S2.beatCount++; });
    bus.on('kick', (e) => { S2.kick = Math.max(S2.kick, e.v || 1); });
    bus.on('judge', (e) => {
      if (e.grade === 'miss') { if (RP.seq.challenge) pop('MISS', '', [255, 122, 138]); return; }
      const x = laneX(e.lane), y = S2.hw.bottomY, col = { perfect: [255, 236, 140], great: [127, 208, 255], good: [196, 170, 255] }[e.grade];
      pop(e.grade.toUpperCase(), !RP.seq.challenge ? '' : (e.err >= 0 ? '+' : '') + Math.round(e.err * 1000) + 'ms', col);
      S2.bursts.push({ x: x, y: y, col: LANE_COL[e.lane], t0: nowS(), r: e.grade === 'perfect' ? 46 : 34 });
      if (e.grade === 'perfect') sparks(x, y, LANE_COL[e.lane], 9, 1);
    });
    bus.on('stray', (e) => { S2.bursts.push({ x: laneX(e.lane), y: S2.hw.bottomY, col: [255, 255, 255], t0: nowS(), r: 18 }); });
    bus.on('promptResolved', (p) => { if (p.outcome === 'correct') sparks(S2.lay.cx, 150, U.hex2rgb(RP.config.intents[p.intent].color), 26, 1.6); });
    bus.on('intentIdle', (e) => { sparks(S2.lay.cx, S2.lay.cy, U.hex2rgb(RP.config.intents[e.intent].color), 14, 1.2); });
    bus.on('sessionEnd', () => { for (let i = 0; i < 4; i++) setTimeout(() => confetti(40), i * 220); });
    bus.on('tier', () => S2.resize());
    S2.resize();
  };

  S2.resize = function () {
    if (!bg) return;
    const W = innerWidth, H = innerHeight, dpr = Math.min(window.devicePixelRatio || 1, RP.perf.p.dpr);
    S2.W = W; S2.H = H; S2.dpr = dpr;
    [bg, fx].forEach((c) => { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
    b.setTransform(dpr, 0, 0, dpr, 0, 0); f.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cs = getComputedStyle(document.documentElement);
    const hudW = parseFloat(cs.getPropertyValue('--hud-w')) || 252, sideW = parseFloat(cs.getPropertyValue('--side-w')) || 272;
    const recital = RP.recital.active;
    const lab = !recital && document.body.classList.contains('view-lab');
    const left = lab && W > 760 ? 14 + hudW + 8 : 0, right = lab && W > 1040 ? 14 + sideW + 8 : 0;
    const intro = !lab && document.body.classList.contains('is-idle');
    const mobile = (W <= 760 || W <= H) && !(recital && H<=500 && W>H);
    const focused = recital && RP.recital.focused;
    const cx = recital ? W*(mobile||focused?.5:.69) : intro && !mobile ? W*.713 : left + (W - left - right) / 2;
    const cy = H * (recital ? (mobile&&!focused?.25:.465) : intro ? (mobile ? .29 : .525) : .405);

    S2.lay = { intro, mobile, cx: cx, cy: cy, left: left, right: right };
    document.documentElement.style.setProperty('--stage-cx', cx + 'px');
    const avail = W - left - right, bottomY = H - Math.max(66, H * 0.09), topY = H * 0.63, k = 1.44;
    S2.hw = { cx: cx, bottomY: bottomY, topY: topY, bw: Math.min(520, avail * (mobile ? .9 : .72)), k: k, vanY: (topY * (1 + k) - bottomY) / k };
    RP.char3d.resize(W, H, S2.lay);
  };

  const sAt = (u) => 1 / (1 + S2.hw.k * u);
  const yAt = (u) => S2.hw.vanY + (S2.hw.bottomY - S2.hw.vanY) * sAt(u);
  const xAt = (lp, u) => S2.hw.cx + lp * S2.hw.bw * sAt(u);
  function laneX(lane) { return xAt((lane - 1.5) / 4, 0); }
  // 点击坐标 → 轨道编号（鼠标 / 触屏补充输入）
  S2.laneAt = function (x, y) {
    const h = S2.hw; if (!h || y < h.topY - 6 || y > h.bottomY + 46) return -1;
    const s = Math.max(0.2, (Math.min(y, h.bottomY) - h.vanY) / (h.bottomY - h.vanY));
    const lp = (x - h.cx) / (h.bw * s), lane = Math.floor((lp + 0.5) * 4);
    return lane >= 0 && lane <= 3 ? lane : -1;
  };

  function pop(text, sub, col) { S2.pops.push({ text: text, sub: sub, col: col, t0: nowS() }); if (S2.pops.length > 2) S2.pops.shift(); }
  function sparks(x, y, col, n, spd) {
    const cap = RP.perf.p.particles; if (RP.perf.reduced) n = Math.ceil(n / 3);
    for (let i = 0; i < n && S2.parts.length < cap; i++) { const a = Math.random() * 6.283, v = (80 + Math.random() * 160) * (spd || 1); S2.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0, max: 0.5 + Math.random() * 0.4, col: col, size: 2 + Math.random() * 2.5, g: 260 }); }
  }
  function confetti(n) {
    const cap = RP.perf.p.particles, cols = LANE_COL.concat([[255, 211, 110]]);
    for (let i = 0; i < n && S2.parts.length < cap; i++) S2.parts.push({ x: S2.lay.cx + (Math.random() - 0.5) * S2.W * 0.6, y: -10, vx: (Math.random() - 0.5) * 80, vy: 80 + Math.random() * 120, life: 0, max: 2.4 + Math.random(), col: cols[i % cols.length], size: 3 + Math.random() * 3, g: 40, rect: true, rot: Math.random() * 6 });
  }

  S2.update = function (dt, ctx) {
    const k = 1 - Math.exp(-2.5 * dt), p = S2.pal, t = S2.palT;
    ['bg1', 'bg2', 'accent', 'glow', 'warm'].forEach((key) => { p[key] = U.mix(p[key], t[key], k); });
    const v = ctx.valence, a = ctx.arousal;
    S2.resp = U.mix(U.mix(p.glow, v >= 0 ? WARM : COOL, Math.min(1, Math.abs(v)) * 0.6), [255, 255, 255], a * 0.15);
    S2.beat *= Math.exp(-dt * 6); S2.kick *= Math.exp(-dt * 9);
    for (let i = 0; i < 4; i++) S2.laneGlow[i] *= Math.exp(-dt * 7);
  };

  function drawBG(n, ctx) {
    const W = S2.W, H = S2.H, p = S2.pal, P = RP.perf.p, L = S2.lay;
    const g = b.createLinearGradient(0, 0, 0, H); g.addColorStop(0, U.rgb(p.bg1)); g.addColorStop(1, U.rgb(p.bg2));
    b.fillStyle = g; b.fillRect(0, 0, W, H);
    const rg = b.createRadialGradient(L.cx, L.cy + H * 0.05, 10, L.cx, L.cy + H * 0.05, H * 0.62);
    rg.addColorStop(0, U.rgb(S2.resp, 0.26 + 0.22 * S2.beat)); rg.addColorStop(1, U.rgb(S2.resp, 0));
    b.fillStyle = rg; b.fillRect(0, 0, W, H);
    b.fillStyle = '#fff';
    for (let i = 0; i < P.stars; i++) { const s = S2.stars[i], tw = Math.sin(n * 1.3 + s.p); b.globalAlpha = 0.15 + 0.35 * tw * tw; b.fillRect(s.x * W, s.y * H, s.r, s.r); }
    b.globalAlpha = 1;
    const compact = L.intro && L.mobile;
    if(L.intro && !L.mobile){
      const shade=b.createLinearGradient(0,0,W*.66,0);
      shade.addColorStop(0,'#15102bc9'); shade.addColorStop(1,'#19132d00');
      b.fillStyle=shade;b.fillRect(0,0,W,H);
    }
    const ar = Math.min(H*(compact?.22:.40), W*(L.intro&&!compact?.246:.44)), ay = L.cy + ar*.44;
    // 环绕舞台的五线谱及星芒
    b.save();
    const lineY = x => H*(compact?.34:.79) + Math.sin(1.5 + x*6.3)*ar*.24 - x*ar*.32;
    b.lineWidth=.8;
    for(let j=0;j<5;j++){
      b.beginPath();
      for(let i=0;i<=96;i++) b.lineTo(W*i/96,lineY(i/96)+j*ar*.035);
      b.strokeStyle=U.rgb(p.warm,.115); b.stroke();
    }
    for(let j=0;j<14;j++){
      const u=(j+.4)/14;
      b.fillStyle=U.rgb(p.warm,.36); b.font='italic '+Math.round(ar*.072)+'px Georgia';
      b.fillText(j%3?'♪':'♫',W*u,lineY(u)+(j%4)*ar*.035+4*Math.sin(n+j));
    }
    for(let i=0;i<13;i++){
      const a=Math.PI*(1+i/12), r=ar*(1.12+.22*Math.sin(i*14));
      const x=L.cx+Math.cos(a)*r, y=ay+Math.sin(a)*r;
      b.save(); b.translate(x,y); const sz=ar*.018*(1+.4*Math.cos(n*1.5+i));
      b.scale(sz,sz); b.fillStyle=U.rgb(p.warm,.86); b.beginPath();
      b.moveTo(0,-1.6); b.quadraticCurveTo(.08,-.08,1,0); b.quadraticCurveTo(.08,.08,0,1.6);
      b.quadraticCurveTo(-.08,.08,-1,0); b.quadraticCurveTo(-.08,-.08,0,-1.6); b.fill(); b.restore();
    }
    b.restore();
    b.lineWidth = 5; b.strokeStyle = U.rgb(p.accent, 0.12); b.beginPath(); b.arc(L.cx, ay, ar, Math.PI, 2 * Math.PI); b.stroke();
    b.lineWidth = 2; b.strokeStyle = U.rgb(p.accent, 0.32); b.beginPath(); b.arc(L.cx, ay, Math.max(0,ar - 12), Math.PI, 2 * Math.PI); b.stroke();
    for (let i = 0; i <= 18; i++) {
      const an = Math.PI + (i / 18) * Math.PI, lit = (i + S2.beatCount) % 3 === 0;
      b.fillStyle = lit ? U.rgb(p.warm, 0.95) : U.rgb(p.accent, 0.3);
      b.beginPath(); b.arc(L.cx + Math.cos(an) * ar, ay + Math.sin(an) * ar, lit ? 4 + 2 * S2.beat : 3, 0, 6.283); b.fill();
    }
    if (P.spot && !RP.perf.reduced) {
      b.save(); b.globalCompositeOperation = 'lighter';
      const cols = [p.accent, p.warm, p.glow], span = (W - L.left - L.right) * 0.34;
      for (let i = -1; i <= 1; i++) {
        const sx = L.cx + i * span, ang = Math.sin(n * 0.5 + i * 1.7) * 0.2 - i * 0.16, len = H * 1.0, wd = H * 0.22;
        const tx = sx + Math.sin(ang) * len, ty = Math.cos(ang) * len;
        const lg = b.createLinearGradient(sx, 0, tx, ty);
        lg.addColorStop(0, U.rgb(cols[i + 1], 0.16 + 0.12 * S2.beat)); lg.addColorStop(1, U.rgb(cols[i + 1], 0));
        b.fillStyle = lg; b.beginPath(); b.moveTo(sx - 8, -10); b.lineTo(sx + 8, -10);
        b.lineTo(tx + wd / 2 * Math.cos(ang), ty - wd / 2 * Math.sin(ang)); b.lineTo(tx - wd / 2 * Math.cos(ang), ty + wd / 2 * Math.sin(ang)); b.closePath(); b.fill();
      }
      b.restore();
    }
    if (!RP.char3d.ready && S2.posterOK) {   // 降级：2D 立绘随节拍弹跳
      const img = S2.poster, hh = Math.min(H * (compact?.36:.66), (W - L.left - L.right) * (compact?.94:L.intro?.52:.75) * img.height / img.width), ww = hh * img.width / img.height;
      const sq = 1 - 0.025 * S2.kick;
      b.save(); b.translate(L.cx, L.cy + hh * 0.46); b.scale(1 + 0.025 * S2.kick, sq); b.rotate(Math.sin((ctx.phase || 0) * Math.PI / 2) * 0.015);
      b.drawImage(img, -ww / 2, -hh - 6 * S2.beat, ww, hh); b.restore();
    }
  }

  function drawFX(n, vNow, dt) {
    const W = S2.W, H = S2.H, h = S2.hw, P = RP.perf.p, lead = RP.notes.lead;
    f.clearRect(0, 0, W, H);
    if (!RP.game.active && document.body.classList.contains('is-idle')) return;
    const uT = 1, uB = -0.09;
    f.beginPath(); f.moveTo(xAt(-0.5, uT), yAt(uT)); f.lineTo(xAt(0.5, uT), yAt(uT)); f.lineTo(xAt(0.5, uB), yAt(uB)); f.lineTo(xAt(-0.5, uB), yAt(uB)); f.closePath();
    const tg = f.createLinearGradient(0, yAt(uT), 0, yAt(uB));
    tg.addColorStop(0, 'rgba(12,8,28,0.25)'); tg.addColorStop(0.25, 'rgba(12,8,28,0.62)'); tg.addColorStop(1, 'rgba(12,8,28,0.82)');
    f.fillStyle = tg; f.fill();
    if (RP.seq.offbeat && RP.game.active) { f.fillStyle = 'rgba(255,211,110,0.07)'; f.fill(); }
    for (let i = 0; i < 4; i++) {
      const g = S2.laneGlow[i]; if (g < 0.02) continue;
      const l0 = -0.5 + i / 4, l1 = l0 + 0.25;
      f.beginPath(); f.moveTo(xAt(l0, 0.5), yAt(0.5)); f.lineTo(xAt(l1, 0.5), yAt(0.5)); f.lineTo(xAt(l1, uB), yAt(uB)); f.lineTo(xAt(l0, uB), yAt(uB)); f.closePath();
      const lg = f.createLinearGradient(0, yAt(0.5), 0, yAt(uB)); lg.addColorStop(0, U.rgb(LANE_COL[i], 0)); lg.addColorStop(1, U.rgb(LANE_COL[i], 0.38 * g));
      f.fillStyle = lg; f.fill();
    }
    f.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const lp = -0.5 + i / 4; f.strokeStyle = i === 0 || i === 4 ? U.rgb(S2.pal.accent, 0.55) : 'rgba(255,255,255,0.1)';
      f.beginPath(); f.moveTo(xAt(lp, uT), yAt(uT)); f.lineTo(xAt(lp, uB), yAt(uB)); f.stroke();
    }
    if (RP.game.active) {
      const recs = RP.seq.records;
      for (let i = 0; i < recs.length; i++) {
        const r = recs[i]; if (r.step % 4) continue;
        const u = (r.t - vNow) / lead; if (u < 0 || u > 1) continue;
        f.strokeStyle = r.step === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.08)'; f.lineWidth = r.step === 0 ? 2 : 1;
        f.beginPath(); f.moveTo(xAt(-0.5, u), yAt(u)); f.lineTo(xAt(0.5, u), yAt(u)); f.stroke();
      }
    }
    const L = RP.notes.list, gpos = {}, glow = P.outline;
    for (let i = 0; i < L.length; i++) {
      const nn = L[i]; if (nn.state === 1) continue;
      const u = (nn.t - vNow) / lead; if (u > 1.02) break; if (u < -0.3) continue;
      const s = sAt(Math.max(u, -0.2)), y = yAt(u), x = xAt((nn.lane - 1.5) / 4, u), w = h.bw / 4 * s * 0.86, hh = Math.max(8, 22 * s);
      const miss = nn.state === 2, col = LANE_COL[nn.lane];
      f.globalAlpha = miss ? 0.35 : Math.min(1, (1.02 - u) * 4);
      if (glow && !miss) { f.shadowColor = U.rgb(col); f.shadowBlur = 12 * s; }
      U.roundRect(f, x - w / 2, y - hh / 2, w, hh, hh / 2); f.fillStyle = miss ? 'rgba(255,122,138,0.85)' : U.rgb(col); f.fill();
      f.shadowBlur = 0;
      if (!miss) { f.fillStyle = 'rgba(255,255,255,0.55)'; U.roundRect(f, x - w / 2 + 3, y - hh / 2 + 2, Math.max(2, w - 6), hh * 0.35, hh * 0.2); f.fill(); }
      if (nn.offbeat && !miss) { f.strokeStyle = '#fff'; f.lineWidth = 2; f.beginPath(); f.arc(x, y, hh * 0.6, 0, 6.283); f.stroke(); }
      if (nn.gid) { const gp = gpos[nn.gid]; if (gp) { f.strokeStyle = 'rgba(255,255,255,0.7)'; f.lineWidth = Math.max(1.5, 3 * s); f.beginPath(); f.moveTo(gp[0], gp[1]); f.lineTo(x, y); f.stroke(); } else gpos[nn.gid] = [x, y]; }
    }
    f.globalAlpha = 1;
    f.textAlign = 'center'; f.textBaseline = 'middle';
    for (let i = 0; i < 4; i++) {
      const x = laneX(i), y = h.bottomY, w = h.bw / 4 * 0.84, hh = 36, g = S2.laneGlow[i], col = LANE_COL[i];
      U.roundRect(f, x - w / 2, y - hh / 2, w, hh, 10); f.fillStyle = U.rgb(col, 0.12 + 0.55 * g); f.fill();
      f.lineWidth = 2; f.strokeStyle = U.rgb(col, 0.55 + 0.45 * g); f.stroke();
      f.fillStyle = g > 0.35 ? '#16102b' : 'rgba(255,255,255,0.88)'; f.font = '700 16px ' + MONO; f.fillText(KEYS[i], x, y + 1);
    }
    for (let i = S2.bursts.length - 1; i >= 0; i--) {
      const q = S2.bursts[i], t = (n - q.t0) / 0.35; if (t >= 1) { S2.bursts.splice(i, 1); continue; }
      f.strokeStyle = U.rgb(q.col, 1 - t); f.lineWidth = 3 * (1 - t) + 1; f.beginPath(); f.ellipse(q.x, q.y, 10 + q.r * t, (10 + q.r * t) * 0.45, 0, 0, 6.283); f.stroke();
    }
    for (let i = 0; i < S2.pops.length; i++) {
      const q = S2.pops[i], t = (n - q.t0) / 0.65; if (t >= 1) continue;
      const sc = t < 0.15 ? 1.35 - t * 2.3 : 1;
      f.save(); f.globalAlpha = t > 0.6 ? (1 - t) / 0.4 : 1; f.translate(h.cx, h.bottomY - 66 - t * 10); f.scale(sc, sc);
      f.font = '800 22px ' + MONO; f.fillStyle = U.rgb(q.col); f.fillText(q.text, 0, 0);
      if (q.sub) { f.font = '600 12px ' + MONO; f.fillStyle = 'rgba(255,255,255,0.75)'; f.fillText(q.sub, 0, 20); }
      f.restore();
    }
    for (let i = S2.parts.length - 1; i >= 0; i--) {
      const q = S2.parts[i]; q.life += dt; if (q.life >= q.max) { S2.parts.splice(i, 1); continue; }
      q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt;
      f.globalAlpha = 1 - q.life / q.max; f.fillStyle = U.rgb(q.col);
      if (q.rect) { q.rot += dt * 4; f.save(); f.translate(q.x, q.y); f.rotate(q.rot); f.fillRect(-q.size, -q.size / 2, q.size * 2, q.size); f.restore(); }
      else { f.beginPath(); f.arc(q.x, q.y, q.size, 0, 6.283); f.fill(); }
    }
    f.globalAlpha = 1;
    const combo = RP.metrics.combo;
    if (combo >= 5 && RP.game.active) {
      f.textAlign = 'left'; f.font = '800 26px ' + MONO; f.fillStyle = 'rgba(255,255,255,0.92)';
      const x = h.cx + h.bw / 2 + 18; f.fillText(String(combo), x, h.bottomY - 26);
      f.font = '600 10px ' + MONO; f.fillStyle = 'rgba(255,255,255,0.55)'; f.fillText('COMBO', x + 2, h.bottomY - 6);
    }
  }

  S2.render = function (n, vNow, dt, ctx) { drawBG(n, ctx); drawFX(n, vNow, dt); };
})(window.RP = window.RP || {});
