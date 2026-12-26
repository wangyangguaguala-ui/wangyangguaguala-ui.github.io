/* viz.js — 侧边实时频谱、VU 表、节拍脉冲灯、情绪环形图 */
(function (RP) {
  'use strict';
  const U = RP.util, bus = RP.bus;
  const V = RP.viz = { last: 0, peaks: [], vu: [-60, -60], hold: [-60, -60], holdT: [0, 0], trail: [], lastTrail: 0 };
  let sc, sx, vc, vx, ac, ax, freq = null, tdL = null, tdR = null, beatLamps = [], lamps = {};
  function hidpi(c) { const r = Math.min(2, window.devicePixelRatio || 1), w = c.width, h = c.height; c.width = w * r; c.height = h * r; const x = c.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); c._w = w; c._h = h; return x; }
  const COLORS = { kick: '#ff8a8a', snare: '#ffd36e', chord: '#8fd3ff', prompt: '#b6ff9a' };
  function flash(el, col, dur) {
    if (!el) return;
    if (el.animate) el.animate([{ background: col, boxShadow: '0 0 14px ' + col }, { background: 'rgba(255,255,255,0.08)', boxShadow: '0 0 0 transparent' }], { duration: dur || 240, easing: 'ease-out' });
  }
  V.init = function () {
    sc = U.el('specCanvas'); vc = U.el('vuCanvas'); ac = U.el('avCanvas');
    sx = hidpi(sc); vx = hidpi(vc); ax = hidpi(ac);
    beatLamps = Array.prototype.slice.call(document.querySelectorAll('.lamp.beat'));
    lamps = { kick: U.el('lampKick'), snare: U.el('lampSnare'), chord: U.el('lampChord'), prompt: U.el('lampPrompt') };
    bus.on('beat', (e) => { beatLamps.forEach((l, i) => l.classList.toggle('on', i === e.beat)); U.el('beatInfo').textContent = (e.beat + 1) + ' / 4'; });
    bus.on('kick', () => flash(lamps.kick, COLORS.kick, 200));
    bus.on('snare', () => flash(lamps.snare, COLORS.snare, 200));
    bus.on('chord', () => flash(lamps.chord, COLORS.chord, 420));
    bus.on('prompt', () => flash(lamps.prompt, COLORS.prompt, 900));
    bus.on('tier', () => { U.el('specInfo').textContent = 'FFT ' + RP.perf.p.fft; });
  };

  function drawSpectrum(n) {
    const w = sc._w, h = sc._h, A = RP.audio, P = RP.perf.p, N = P.bars, pal = RP.stage.pal;
    sx.clearRect(0, 0, w, h);
    let vals;
    if (A.ready) {
      const an = A.analyser, len = an.frequencyBinCount;
      if (!freq || freq.length !== len) freq = new Uint8Array(len);
      an.getByteFrequencyData(freq);
      const ny = A.ctx.sampleRate / 2; vals = [];
      for (let i = 0; i < N; i++) {
        const f0 = 40 * Math.pow(400, i / N), f1 = 40 * Math.pow(400, (i + 1) / N);
        const b0 = Math.min(len - 1, Math.floor(f0 / ny * len)), b1 = Math.min(len, Math.max(b0 + 1, Math.floor(f1 / ny * len)));
        let m = 0; for (let k = b0; k < b1; k++) if (freq[k] > m) m = freq[k];
        vals.push(m / 255);
      }
    } else { vals = []; for (let i = 0; i < N; i++) vals.push(0.08 + 0.06 * Math.sin(n * 2 + i * 0.6) ** 2); }
    if (V.peaks.length !== N) V.peaks = new Array(N).fill(0);
    const gw = w / N, g = sx.createLinearGradient(0, h, 0, 0);
    g.addColorStop(0, U.rgb(pal.accent)); g.addColorStop(1, U.rgb(pal.glow));
    sx.fillStyle = g;
    for (let i = 0; i < N; i++) {
      const v = Math.pow(vals[i], 1.4), bh = Math.max(2, v * (h - 4));
      sx.fillRect(i * gw + 1, h - bh, gw - 2, bh);
      V.peaks[i] = Math.max(V.peaks[i] - 0.012, v);
    }
    sx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < N; i++) sx.fillRect(i * gw + 1, h - V.peaks[i] * (h - 4) - 3, gw - 2, 2);
    sx.fillStyle = 'rgba(255,255,255,0.35)'; sx.font = '9px ui-monospace, monospace';
    sx.fillText('40', 2, 10); sx.fillText('1k', w * 0.54, 10); sx.fillText('16k', w - 18, 10);
  }

  function rmsDb(an, buf) {
    if (an.getFloatTimeDomainData) an.getFloatTimeDomainData(buf);
    let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
    return 20 * Math.log10(Math.sqrt(s / buf.length) + 1e-6) + 6;
  }
  function drawVU(dt) {
    const w = vc._w, h = vc._h, A = RP.audio;
    vx.clearRect(0, 0, w, h);
    const db = [-60, -60];
    if (A.ready && A.anL.getFloatTimeDomainData) {
      if (!tdL || tdL.length !== A.anL.fftSize) { tdL = new Float32Array(A.anL.fftSize); tdR = new Float32Array(A.anR.fftSize); }
      db[0] = rmsDb(A.anL, tdL); db[1] = rmsDb(A.anR, tdR);
    }
    const now = performance.now() / 1000;
    for (let c = 0; c < 2; c++) {
      V.vu[c] = db[c] > V.vu[c] ? V.vu[c] + (db[c] - V.vu[c]) * 0.6 : Math.max(db[c], V.vu[c] - 24 * dt);
      if (V.vu[c] > V.hold[c] || now - V.holdT[c] > 1.2) { V.hold[c] = V.vu[c]; V.holdT[c] = now; }
    }
    const segs = 30, lo = -48, hi = 3, bw = (w - 18) / segs, rows = [6, 28];
    vx.font = '9px ui-monospace, monospace'; vx.fillStyle = 'rgba(255,255,255,0.45)'; vx.fillText('L', 2, rows[0] + 10); vx.fillText('R', 2, rows[1] + 10);
    for (let c = 0; c < 2; c++) {
      const lvl = (V.vu[c] - lo) / (hi - lo), hold = Math.floor(U.clamp((V.hold[c] - lo) / (hi - lo), 0, 1) * segs);
      for (let i = 0; i < segs; i++) {
        const on = i / segs < lvl, frac = i / segs;
        const col = frac > 0.9 ? '255,110,120' : frac > 0.72 ? '255,211,110' : '126,240,195';
        vx.fillStyle = 'rgba(' + col + ',' + (on ? 0.95 : 0.12) + ')';
        if (i === hold - 1) vx.fillStyle = 'rgba(255,255,255,0.95)';
        vx.fillRect(14 + i * bw, rows[c], bw - 1.5, 14);
      }
    }
    vx.fillStyle = 'rgba(255,255,255,0.35)';
    [-40, -20, -10, -3, 0].forEach((d) => { const x = 14 + (d - lo) / (hi - lo) * (w - 18); vx.fillText(String(d), x - 6, h - 2); });
    const peak = Math.max(V.vu[0], V.vu[1]);
    U.el('vuDb').textContent = peak <= -59 ? '-∞ dB' : peak.toFixed(1) + ' dB';
  }

  function drawAV(n) {
    const w = ac._w, h = ac._h, M = RP.metrics, pal = RP.stage.pal;
    ax.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2, rx = w / 2 - 6, ry = h / 2 - 6;
    ax.strokeStyle = 'rgba(255,255,255,0.12)'; ax.lineWidth = 1;
    ax.beginPath(); ax.ellipse(cx, cy, rx, ry, 0, 0, 6.283); ax.stroke();
    ax.beginPath(); ax.moveTo(cx - rx, cy); ax.lineTo(cx + rx, cy); ax.moveTo(cx, cy - ry); ax.lineTo(cx, cy + ry); ax.stroke();
    ax.fillStyle = 'rgba(255,255,255,0.38)'; ax.font = '9.5px -apple-system, "PingFang SC", sans-serif';
    ax.textAlign = 'right'; ax.fillText('兴奋', w - 6, 12); ax.fillText('放松', w - 6, h - 5);
    ax.textAlign = 'left'; ax.fillText('紧张', 6, 12); ax.fillText('低落', 6, h - 5);
    ax.textAlign = 'center'; ax.fillText('唤醒 ↑', cx, 10); ax.fillText('效价 →', w - 30, cy - 4);
    const x = cx + M.valence * rx * 0.92, y = cy - (M.arousal * 2 - 1) * ry * 0.92;
    if (n - V.lastTrail > 0.25) { V.lastTrail = n; V.trail.push([x, y]); if (V.trail.length > 40) V.trail.shift(); }
    for (let i = 1; i < V.trail.length; i++) {
      ax.strokeStyle = U.rgb(pal.accent, i / V.trail.length * 0.8); ax.lineWidth = 2;
      ax.beginPath(); ax.moveTo(V.trail[i - 1][0], V.trail[i - 1][1]); ax.lineTo(V.trail[i][0], V.trail[i][1]); ax.stroke();
    }
    ax.fillStyle = U.rgb(RP.stage.resp); ax.shadowColor = U.rgb(RP.stage.resp); ax.shadowBlur = 10;
    ax.beginPath(); ax.arc(x, y, 5 + 2 * RP.stage.beat, 0, 6.283); ax.fill(); ax.shadowBlur = 0;
  }

  V.draw = function (n, dt) {
    if ((n - V.last) * 1000 < RP.perf.p.viz) return;
    const d = V.last ? n - V.last : dt; V.last = n;
    try { drawAV(n); } catch (e) { /* 小图出错不影响主循环 */ }
    if (document.body.clientWidth <= 1040) return;   // 侧栏隐藏时不画
    drawSpectrum(n); drawVU(d);
  };
})(window.RP = window.RP || {});
