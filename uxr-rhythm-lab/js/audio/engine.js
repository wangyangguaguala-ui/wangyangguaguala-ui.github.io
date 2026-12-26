/* engine.js — Web Audio 合成引擎：全部音色实时合成，零音频文件、零网络请求 */
(function (RP) {
  'use strict';
  const U = RP.util;
  const A = RP.audio = { ready: false, failed: false, muted: false, volume: 0.8, ctx: null };
  let ctx = null, verbOn = true;

  function noiseBuf(sec) {
    const len = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  function impulse(sec, decay) {
    const len = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
    return b;
  }

  A.init = function () {
    if (A.ready) return ctx.state === 'suspended' ? ctx.resume() : Promise.resolve();
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { A.failed = true; return Promise.reject(new Error('当前浏览器不支持 Web Audio')); }
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { ctx = new AC(); }
    A.ctx = ctx;
    A.master = ctx.createGain(); A.master.gain.value = A.muted ? 0 : A.volume;
    A.comp = ctx.createDynamicsCompressor();
    A.comp.threshold.value = -14; A.comp.knee.value = 10; A.comp.ratio.value = 4; A.comp.attack.value = 0.004; A.comp.release.value = 0.2;
    A.bus = ctx.createGain(); A.bus.gain.value = 0.9;
    A.drum = ctx.createGain(); A.drum.connect(A.bus);
    A.music = ctx.createGain(); A.music.connect(A.bus);
    A.padBus = ctx.createGain(); A.padBus.connect(A.music);
    A.sfx = ctx.createGain(); A.sfx.gain.value = 0.85; A.sfx.connect(A.master);
    A.bus.connect(A.master); A.master.connect(A.comp); A.comp.connect(ctx.destination);
    A.analyser = ctx.createAnalyser(); A.analyser.fftSize = 1024; A.analyser.smoothingTimeConstant = 0.78; A.comp.connect(A.analyser);
    const sp = ctx.createChannelSplitter(2); A.comp.connect(sp);
    A.anL = ctx.createAnalyser(); A.anR = ctx.createAnalyser(); A.anL.fftSize = A.anR.fftSize = 512;
    sp.connect(A.anL, 0); sp.connect(A.anR, 1);
    A.verbSend = ctx.createGain(); A.verbSend.gain.value = 0.22;
    A.verb = ctx.createConvolver(); A.verb.buffer = impulse(2.3, 2.8);
    A.verbRet = ctx.createGain(); A.verbRet.gain.value = 0.55;
    A.verbSend.connect(A.verb); A.verb.connect(A.verbRet); A.verbRet.connect(A.master);
    A.noise = noiseBuf(2);
    A.ready = true;
    A.setQuality(RP.perf.tier);
    return ctx.resume();
  };

  A.setQuality = function (tier) {
    if (!A.ready) return;
    A.analyser.fftSize = RP.perf.PRESET[tier].fft;
    const want = tier !== 'low';
    if (want !== verbOn) {
      try { if (want) A.verbSend.connect(A.verb); else A.verbSend.disconnect(A.verb); } catch (e) { /* noop */ }
      verbOn = want;
    }
  };
  A.setMuted = function (m) { A.muted = m; if (A.ready) A.master.gain.setTargetAtTime(m ? 0 : A.volume, ctx.currentTime, 0.02); };
  A.setVolume = function (v) { A.volume = U.clamp(v, 0, 1); if (A.ready && !A.muted) A.master.gain.setTargetAtTime(A.volume, ctx.currentTime, 0.03); };
  A.now = () => (ctx ? ctx.currentTime : performance.now() / 1000);

  // 把 performance.now() 时间戳映射为“此刻耳朵听到的音频时间”。按键用事件硬件时间戳判定，掉帧不影响公平性
  A.heardAt = function (perfMs) {
    if (!ctx) return perfMs / 1000;
    if (ctx.getOutputTimestamp) {
      const ts = ctx.getOutputTimestamp();
      if (ts && ts.contextTime > 0 && ts.performanceTime > 0) return ts.contextTime + (perfMs - ts.performanceTime) / 1000;
    }
    const lat = (ctx.outputLatency || 0) + (ctx.baseLatency || 0);
    return ctx.currentTime - (performance.now() - perfMs) / 1000 - lat;
  };

  // ---------- 小工具 ----------
  const G = (v) => { const n = ctx.createGain(); n.gain.value = v == null ? 1 : v; return n; };
  function env(g, t, peak, a, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function panNode(p) { if (ctx.createStereoPanner) { const s = ctx.createStereoPanner(); s.pan.value = p; return s; } return G(1); }
  function osc(type, f, t, stop) { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.start(t); o.stop(stop); return o; }
  function noise(t, dur) { const s = ctx.createBufferSource(); s.buffer = A.noise; s.start(t, Math.random() * 1.2, dur + 0.05); return s; }
  function filt(type, f, q) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q != null) b.Q.value = q; return b; }

  // ---------- 鼓组 ----------
  A.kick = function (t, v) {
    v = v || 1;
    const o = ctx.createOscillator(), e = G(0);
    o.frequency.setValueAtTime(165, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.12);
    env(e, t, 0.95 * v, 0.003, 0.36); o.connect(e); e.connect(A.drum); o.start(t); o.stop(t + 0.42);
    const pg = A.padBus.gain; pg.cancelScheduledValues(t); pg.setValueAtTime(0.45, t); pg.linearRampToValueAtTime(1, t + 0.24); // 侧链压缩感
  };
  A.snare = function (t, v) {
    v = v || 1;
    const n = noise(t, 0.2), f = filt('bandpass', 1900, 0.7), e = G(0);
    env(e, t, 0.55 * v, 0.002, 0.16); n.connect(f); f.connect(e); e.connect(A.drum);
    const o = osc('triangle', 190, t, t + 0.1), e2 = G(0); env(e2, t, 0.3 * v, 0.001, 0.07); o.connect(e2); e2.connect(A.drum);
  };
  A.hat = function (t, v, open) {
    const d = open ? 0.24 : 0.045, n = noise(t, d), f = filt('highpass', 7600), e = G(0), p = panNode(open ? 0.2 : -0.18);
    env(e, t, 0.26 * (v || 0.5), 0.001, d); n.connect(f); f.connect(e); e.connect(p); p.connect(A.drum);
  };
  A.crash = function (t, v) {
    const n = noise(t, 1.5), f = filt('highpass', 3800), e = G(0);
    env(e, t, 0.28 * (v || 1), 0.002, 1.4); n.connect(f); f.connect(e); e.connect(A.drum); e.connect(A.verbSend);
  };

  // ---------- 旋律乐器 ----------
  A.bass = function (t, m, dur, v, type) {
    const o = osc(type || 'sawtooth', U.mtof(m), t, t + dur + 0.1), f = filt('lowpass', 1100, 5), e = G(0);
    f.frequency.setValueAtTime(1100, t); f.frequency.exponentialRampToValueAtTime(240, t + Math.min(dur, 0.4));
    env(e, t, v || 0.5, 0.006, dur); o.connect(f); f.connect(e); e.connect(A.music);
  };
  let padSide = 1;
  A.pad = function (t, notes, dur, v, type) {
    const soft = type === 'soft', hq = RP.perf.tier !== 'low', f = filt('lowpass', soft ? 760 : type === 'warm' ? 950 : 2100, 0.6), e = G(0), p = panNode(0.3 * (padSide = -padSide));
    e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(v || 0.08, t + (soft ? 0.9 : 0.28));
    e.gain.setValueAtTime(v || 0.08, t + Math.max(0.3, dur - 0.4)); e.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.5);
    for (let i = 0; i < notes.length; i++) {
      const fr = U.mtof(notes[i]);
      const o1 = osc(soft ? 'triangle' : 'sawtooth', fr, t, t + dur + 0.6); o1.detune.value = -7; o1.connect(f);
      if (hq) { const o2 = osc(soft ? 'sine' : 'sawtooth', soft ? fr * 2 : fr, t, t + dur + 0.6); o2.detune.value = 8; o2.connect(f); }
    }
    f.connect(e); e.connect(p); p.connect(A.padBus); e.connect(A.verbSend);
  };
  // 电钢琴：正弦基音 + 二次泛音 + 短促的“叮”，听起来像 Rhodes，适合舒缓开场
  A.keys = function (t, m, dur, v) {
    const f = U.mtof(m), e = G(0), p = panNode(U.clamp((m - 72) / 24, -0.35, 0.35)), end = t + dur + 0.9;
    const o1 = osc('sine', f, t, end), o2 = osc('triangle', f * 2, t, end), o3 = osc('sine', f * 4.02, t, t + 0.5);
    const g2 = G(0.16), g3 = G(0); env(g3, t, 0.3, 0.002, 0.3);
    o1.connect(e); o2.connect(g2); g2.connect(e); o3.connect(g3); g3.connect(e);
    e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(v || 0.1, t + 0.008);
    e.gain.exponentialRampToValueAtTime((v || 0.1) * 0.4, t + 0.4); e.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.8);
    e.connect(p); p.connect(A.music); e.connect(A.verbSend);
  };
  // 边击（rim）：比军鼓更轻
  A.rim = function (t, v) {
    const n = noise(t, 0.05), f = filt('bandpass', 2600, 4), e = G(0);
    env(e, t, 0.32 * (v || 1), 0.001, 0.05); n.connect(f); f.connect(e); e.connect(A.drum);
    const o = osc('triangle', 820, t, t + 0.04), e2 = G(0); env(e2, t, 0.12 * (v || 1), 0.001, 0.03); o.connect(e2); e2.connect(A.drum);
  };
  // 黑胶底噪：循环播放的稀疏噼啪声
  let vinylSrc = null, vinylGain = null;
  A.setVinyl = function (level, t) {
    if (!ctx) return;
    t = t || ctx.currentTime;
    if (!vinylSrc && level > 0) {
      const len = ctx.sampleRate * 3, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.06 + (Math.random() < 0.0006 ? (Math.random() * 2 - 1) * 0.9 : 0);
      vinylSrc = ctx.createBufferSource(); vinylSrc.buffer = b; vinylSrc.loop = true;
      const hp = filt('highpass', 1400), lp = filt('lowpass', 7000); vinylGain = G(0);
      vinylSrc.connect(hp); hp.connect(lp); lp.connect(vinylGain); vinylGain.connect(A.music); vinylSrc.start(t);
    }
    if (vinylGain) vinylGain.gain.setTargetAtTime(level || 0, t, 0.6);
  };
  A.lead = function (t, m, dur, v, type) {
    if (type === 'keys') return A.keys(t, m, dur, v);
    const o = osc(type || 'triangle', U.mtof(m), t, t + dur + 0.1), f = filt('lowpass', 3200, 1), e = G(0), p = panNode(0.12);
    env(e, t, v || 0.06, 0.006, dur); o.connect(f); f.connect(e); e.connect(p); p.connect(A.music); e.connect(A.verbSend);
  };

  // ---------- 交互反馈音（即时，不经过侧链） ----------
  A.pluck = function (t, m, v, pan, sparkle) {
    const o = osc('triangle', U.mtof(m), t, t + 0.45), o2 = osc('sine', U.mtof(m + 12), t, t + 0.3), e = G(0), p = panNode(pan || 0);
    env(e, t, 0.22 * (v || 1), 0.002, 0.34); o.connect(e); o2.connect(e); e.connect(p); p.connect(A.sfx);
    if (sparkle) { const s = osc('sine', U.mtof(m + 24), t + 0.02, t + 0.25), e3 = G(0); env(e3, t + 0.02, 0.07, 0.002, 0.2); s.connect(e3); e3.connect(A.sfx); e3.connect(A.verbSend); }
  };
  A.tick = function (t, pan) { const o = osc('sine', 920, t, t + 0.06), e = G(0), p = panNode(pan || 0); env(e, t, 0.06, 0.001, 0.04); o.connect(e); e.connect(p); p.connect(A.sfx); };
  A.thud = function (t) {
    const o = ctx.createOscillator(), e = G(0); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(62, t + 0.12);
    env(e, t, 0.16, 0.002, 0.14); o.connect(e); e.connect(A.sfx); o.start(t); o.stop(t + 0.2);
  };
  A.buzz = function (t) {
    const f = filt('lowpass', 900), e = G(0); env(e, t, 0.09, 0.004, 0.26);
    [150, 159].forEach((fr) => { const o = osc('square', fr, t, t + 0.32); o.connect(f); });
    f.connect(e); e.connect(A.sfx);
  };
  A.swell = function (t, notes) {
    notes.forEach((m, i) => { const o = osc('sine', U.mtof(m + 12), t + i * 0.025, t + 1.1), e = G(0); env(e, t + i * 0.025, 0.07, 0.02, 0.85); o.connect(e); e.connect(A.sfx); e.connect(A.verbSend); });
  };
  A.countTick = function (t, last) { const o = osc('sine', last ? 1760 : 1320, t, t + 0.08), e = G(0); env(e, t, 0.12, 0.001, 0.06); o.connect(e); e.connect(A.sfx); };
  A.riser = function (t, dur) {
    const n = noise(t, dur), f = filt('bandpass', 400, 3), e = G(0);
    f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(6000, t + dur);
    e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(0.18, t + dur); e.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.05);
    n.connect(f); f.connect(e); e.connect(A.sfx);
  };
  A.whoosh = function (t) { A.riser(t, 0.35); };
  // 意图提示音：三种音色对应三种意图（听觉通道）
  A.chime = function (t, intent) {
    if (intent === 'soothe') {
      [69, 78].forEach((m) => { const o = osc('sine', U.mtof(m), t, t + 1.2), e = G(0); env(e, t, 0.11, 0.06, 1.0); o.connect(e); e.connect(A.sfx); e.connect(A.verbSend); });
    } else if (intent === 'focus') {
      [0, 0.12].forEach((dt) => { const o = osc('sine', 1568, t + dt, t + dt + 0.3), e = G(0); env(e, t + dt, 0.12, 0.001, 0.22); o.connect(e); e.connect(A.sfx); });
    } else {
      const o = ctx.createOscillator(), f = filt('bandpass', 800, 2), e = G(0); o.type = 'sawtooth';
      o.frequency.setValueAtTime(260, t); o.frequency.exponentialRampToValueAtTime(1200, t + 0.35);
      env(e, t, 0.08, 0.02, 0.4); o.connect(f); f.connect(e); e.connect(A.sfx); o.start(t); o.stop(t + 0.5);
      A.riser(t, 0.3);
    }
  };
})(window.RP = window.RP || {});