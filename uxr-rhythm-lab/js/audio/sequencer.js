/* sequencer.js — 前瞻式音序器：生成鼓 / 贝斯 / 和弦 / 旋律 / 谱面 / 实验流程，并负责风格切换与过渡提示 */
(function (RP) {
  'use strict';
  const U = RP.util, A = RP.audio, bus = RP.bus, TL = RP.timeline;
  const STY = {};
  const S = RP.seq = {
    mode: 'idle', running: false, style: null, styleId: 'lofi', bpm: 82, stepDur: 60 / 82 / 4,
    step: 0, bar: 0, loopBar: 0, genTime: 0, t0: 0, totalDur: 0,
    queue: [], records: [], switches: [], lastSwitch: null,
    protocol: null, segIdx: 0, segBar: 0, cuePlan: [], density: 1, promptsOn: false, promptEvery: 0, offbeat: false,
    chartOn: true, nextPromptBar: 2, endAt: null,
    horizon: 2.4,   // 谱面需要提前 ~1.6s 出现在轨道上，所以音序要往前多算一点
    ahead: 0.14,    // 真正交给 Web Audio 排程的提前量（可被风格切换截断）
    styles: STY
  };

  S.init = function () {
    const cfg = RP.config.styles;
    Object.keys(cfg).forEach((id) => { const st = Object.assign({}, cfg[id]); st.pool = buildPool(st); st.mel = buildMelody(st); STY[id] = st; });
    S.style = STY.dawn || STY.lofi; S.styleId = S.style.id;
  };
  function buildPool(st) {
    const out = [];
    for (let m = st.melRange[0]; m <= st.melRange[1]; m++) if (st.scale.indexOf((((m - st.root) % 12) + 12) % 12) >= 0) out.push(m);
    return out;
  }
  // 每个风格一段固定的 4 小节旋律（确定性随机），音高决定谱面落在哪条轨道
  function buildMelody(st) {
    const r = U.rng(st.seed * 7919), mel = [];
    let idx = Math.floor(st.pool.length / 2);
    for (let b = 0; b < 4; b++) {
      const row = new Array(16).fill(0), pcs = st.chords[b].notes.map((n) => n % 12);
      for (let s = 0; s < 16; s++) {
        let p = s % 4 === 0 ? 0.6 : s % 2 === 0 ? 0.38 : (st.sixteenth ? 0.16 : 0.04);
        p *= st.melDensity;
        if (r() >= p) continue;
        idx = U.clamp(idx + [-2, -1, -1, 0, 1, 1, 2][Math.floor(r() * 7)], 0, st.pool.length - 1);
        if (s % 4 === 0) {
          let best = idx, bd = 99;
          for (let k = Math.max(0, idx - 3); k <= Math.min(st.pool.length - 1, idx + 3); k++) {
            if (pcs.indexOf(st.pool[k] % 12) >= 0 && Math.abs(k - idx) < bd) { bd = Math.abs(k - idx); best = k; }
          }
          idx = best;
        }
        row[s] = st.pool[idx];
      }
      mel.push(row);
    }
    return mel;
  }

  // 音频事件队列（保持时间有序）
  function sched(t, fn) { const q = S.queue; let i = q.length; while (i > 0 && q[i - 1].t > t) i--; q.splice(i, 0, { t: t, fn: fn }); }
  S.sched = sched;

  function makeCuePlan() {
    const n = RP.config.protocol.length, mode = RP.settings.cueMode, plan = [null];
    if (mode === 'always') { for (let i = 1; i < n; i++) plan.push(true); }
    else if (mode === 'never') { for (let i = 1; i < n; i++) plan.push(false); }
    else { const b = []; for (let i = 1; i < n; i++) b.push(i % 2 === 0); U.shuffle(b); plan.push.apply(plan, b); }
    return plan;
  }

  // 待机背景音乐：一进页面（第一次点击 / 按键后）就响起舒缓的晨光序曲，没有谱面、没有提示
  S.startAmbient = function () {
    if (S.running || !A.ready) return;
    const now = A.ctx.currentTime;
    S.queue.length = 0; S.records.length = 0; TL.clear();
    S.mode = 'ambient'; S.running = true; S.chartOn = false; S.step = 0; S.bar = 0; S.loopBar = 0; S.segIdx = 0; S.segBar = 0; S.curSegBar = 0;
    S.offbeat = false; S.endAt = null; S.promptsOn = false; S.totalDur = 0; S.protocol = null;
    S.genTime = now + 0.3; S.t0 = S.genTime; S.style = null;
    applyStyle('dawn', S.genTime, { source: 'start' });
  };
  S.start = function (mode) {
    const now = A.ctx.currentTime;
    S.chartOn = true;
    S.queue.length = 0; S.records.length = 0; S.switches.length = 0; TL.clear();
    S.mode = mode; S.running = true; S.step = 0; S.bar = 0; S.loopBar = 0; S.segIdx = 0; S.segBar = 0;
    S.offbeat = false; S.lastSwitch = null; S.endAt = null; S.promptEvery = 0;
    S.genTime = now + 0.45; S.t0 = S.genTime;
    S.nextPromptBar = mode === 'session' ? 2 : 3;
    S.protocol = mode === 'session' ? RP.config.protocol : null;
    S.cuePlan = makeCuePlan();
    S.totalDur = mode === 'session' ? S.protocol.reduce((s, g) => s + g.bars * 240 / STY[g.style].bpm, 0) : 0;
    const first = mode === 'session' ? S.protocol[0].style : (S.styleId || 'lofi');
    S.style = null;
    applyStyle(first, S.genTime, { source: 'start' });
    TL.push(S.genTime, 'sessionStart', { mode: mode, cuePlan: S.cuePlan.slice() });
  };
  S.stop = function () { if (S.running && !S.endAt) S.endAt = A.ctx.currentTime; S.running = false; S.mode = 'idle'; S.queue.length = 0; TL.clear(); };

  function applyStyle(id, t, info) {
    const prev = S.style, st = STY[id];
    S.style = st; S.styleId = id; S.bpm = st.bpm; S.stepDur = 60 / st.bpm / 4; S.loopBar = 0;
    sched(t, (tt) => { if (A.setVinyl) A.setVinyl(st.vinyl || 0, tt); });
    if (info.source === 'start') { TL.push(t, 'styleChange', { to: id, from: null, cued: false, source: 'start', bpmTo: st.bpm }); return; }
    const sw = { t: t, from: prev ? prev.id : null, to: id, cued: !!info.cued, source: info.source, bpmFrom: prev ? prev.bpm : st.bpm, bpmTo: st.bpm, label: info.label || '' };
    S.switches.push(sw); S.lastSwitch = sw;
    sched(t, (tt) => A.crash(tt, 0.7));
    TL.push(t, 'styleChange', Object.assign({}, sw));
  }

  // 自由模式手动切换：在下一拍切入，并截掉已经生成但还没播放的旧风格内容
  S.requestStyle = function (id) {
    if (!STY[id] || S.mode !== 'free' || !S.running || id === S.styleId) return false;
    const now = A.ctx.currentTime;
    let rec = null;
    for (let i = 0; i < S.records.length; i++) { const r = S.records[i]; if (r.step % 4 === 0 && r.t >= now + 0.22) { rec = r; break; } }
    const tb = rec ? rec.t : S.genTime;
    S.queue = S.queue.filter((e) => e.t < tb - 0.001);
    RP.notes.cutAfter(tb - 0.001);
    TL.cutAfter(tb - 0.001, ['promptShow', 'cue']);
    S.records = S.records.filter((r) => r.t < tb - 0.001);
    S.genTime = tb; S.step = 0; S.bar = (rec ? rec.bar : S.bar) + 1;
    applyStyle(id, tb, { cued: true, source: 'manual' });
    A.whoosh(now);
    return true;
  };

  function endSession(t) {
    S.running = false; S.endAt = t;
    const st = S.style, ch = st.chords[0];
    sched(t, (tt) => { A.crash(tt, 0.9); A.kick(tt, 1); A.pad(tt, ch.notes.concat([ch.notes[0] + 12]), 3.4, 0.12, st.padType); A.bass(tt, ch.bass, 2.6, 0.5, st.bassType); });
    TL.push(t, 'sessionEnd', {});
  }

  function onBarStart() {
    const t = S.genTime;
    if (S.mode === 'session') {
      let seg = S.protocol[S.segIdx];
      if (S.segBar >= seg.bars) {
        S.segIdx++; S.segBar = 0;
        if (S.segIdx >= S.protocol.length) { endSession(t); return; }
        seg = S.protocol[S.segIdx];
        applyStyle(seg.style, t, { cued: !!S.cuePlan[S.segIdx], source: 'protocol', label: seg.label });
      }
      const b = S.segBar;
      S.curSegBar = b; S.build = seg.build === false ? null : (STY[seg.style].build || null); S.chartFrom = seg.chartFrom || 0;
      S.density = seg.density; S.promptsOn = seg.prompts && b >= (seg.promptFrom || 0); S.promptEvery = seg.promptEvery || 0;
      const was = S.offbeat;
      S.offbeat = !!(seg.offbeat && b >= seg.offbeat[0] && b < seg.offbeat[1]);
      if (S.offbeat && !was) TL.push(t, 'offbeatStart', {});
      if (!S.offbeat && was) TL.push(t, 'offbeatEnd', {});
      const next = S.protocol[S.segIdx + 1];
      if (next && b === seg.bars - 1 && S.cuePlan[S.segIdx + 1]) {
        const beat = 60 / S.bpm;
        TL.push(t, 'cue', { next: STY[next.style].name, beats: 4, beatDur: beat });
        sched(t, (tt) => A.riser(tt, beat * 4));
        for (let i = 0; i < 4; i++) { const last = i === 3; sched(t + i * beat, (tt) => A.countTick(tt, last)); }
      }
      TL.push(t, 'segProgress', { segIdx: S.segIdx, segBar: b, bars: seg.bars });
      S.segBar++;
    } else if (S.mode === 'ambient') {
      S.curSegBar = S.bar; S.build = { bass: 2, kick: 1e9, hat: 1e9, snare: 1e9 }; S.promptsOn = false;
    } else if (S.mode === 'free') {
      S.curSegBar = 99; S.build = null; S.chartFrom = 0;
      S.density = 1; S.promptsOn = S.bar >= 2; S.promptEvery = 0;
      const was = S.offbeat, lb = S.loopBar % 16;
      S.offbeat = S.style.id === 'breakbeat' && lb >= 8 && lb < 12;
      if (S.offbeat && !was) TL.push(t, 'offbeatStart', {});
      if (!S.offbeat && was) TL.push(t, 'offbeatEnd', {});
    }
    if (S.promptsOn && S.bar >= S.nextPromptBar && RP.dual) {
      RP.dual.schedule(t, S.style, 60 / S.bpm);
      S.nextPromptBar = S.bar + (S.promptEvery || (2 + (Math.random() < 0.5 ? 1 : 0)));
    }
  }

  function genStep() {
    if (S.step === 0) { onBarStart(); if (!S.running) return; }
    const st = S.style, s = S.step, base = S.genTime;
    const t = base + (s % 2 === 1 ? st.swing * S.stepDur : 0);
    const lb = S.loopBar % 4, chord = st.chords[lb];
    let kick = st.kick[s], snare = st.snare[s];
    const bl = S.build, sb = S.curSegBar || 0, layer = (k) => !bl || bl[k] == null || sb >= bl[k];
    if (!layer('kick')) kick = 0;
    if (!layer('snare')) snare = 0;
    if (S.offbeat) kick = s % 4 === 2 ? 0.9 : (s === 0 ? 0.8 : 0);
    if (st.fill && lb === 3 && s >= 12 && U.hash(st.seed, S.bar, s) < 0.6) snare = Math.max(snare, 0.55);
    if (kick) { sched(t, (tt) => A.kick(tt, kick)); TL.push(t, 'kick', { v: kick, skippable: true }); }
    if (snare) { const rim = st.snareType === 'rim'; sched(t, (tt) => (rim ? A.rim(tt, snare) : A.snare(tt, snare))); TL.push(t, 'snare', { v: snare, skippable: true }); }
    const hv = layer('hat') ? st.hat[s] : 0;
    if (hv) { const open = !!(st.ohat && st.ohat[s]); sched(t, (tt) => A.hat(tt, hv, open)); }
    const bv = layer('bass') ? st.bass[s] : 0;
    if (bv) { const m = chord.bass + (bv === 5 ? 7 : bv === 8 ? 12 : 0), dur = S.stepDur * st.bassLen; sched(t, (tt) => A.bass(tt, m, dur, 0.5, st.bassType)); }
    if (s === 0) {
      const dur = S.stepDur * 16 * 0.98;
      sched(t, (tt) => A.pad(tt, chord.notes, dur, st.padVol, st.padType));
      TL.push(t, 'chord', { chord: chord, styleId: st.id });
    }
    const m = st.mel[lb][s];
    if (m) {
      const dur = S.stepDur * st.leadLen;
      sched(t, (tt) => A.lead(tt, m, dur, st.leadVol, st.leadType));
      TL.push(t, 'lead', { m: m, norm: (m - st.melRange[0]) / (st.melRange[1] - st.melRange[0]), skippable: true });
    }
    if (s % 4 === 0) TL.push(t, 'beat', { beat: s / 4, bar: S.bar, bpm: S.bpm });
    if (S.chartOn && (S.mode !== 'session' || (S.curSegBar || 0) >= (S.chartFrom || 0))) chartStep(st, t, s, lb, m, kick, snare);
    S.records.push({ t: t, step: s, bar: S.bar });
    S.genTime += S.stepDur;
    S.step = (s + 1) % 16;
    if (S.step === 0) { S.bar++; S.loopBar++; }
  }

  // 谱面：强拍 / 底鼓 / 军鼓 / 旋律音越多，越可能出音符；旋律音高 → 轨道（高音偏右）
  function chartStep(st, t, s, lb, m, kick, snare) {
    const dens = st.density * S.density;
    const r = U.hash(st.seed, lb, s, S.offbeat ? 7 : 1);
    let p;
    if (S.offbeat) p = (s % 4 === 2 ? 0.92 : s % 4 === 0 ? 0.1 : 0) * Math.min(1.1, dens + 0.15);
    else {
      p = s % 4 === 0 ? 0.7 : s % 2 === 0 ? 0.28 : (st.sixteenth ? 0.08 : 0);
      if (p > 0) { if (kick) p += 0.12; if (snare) p += 0.12; if (m) p += 0.16; }
      p *= dens;
    }
    if (r >= p) return;
    let lane;
    if (m) lane = U.clamp(Math.floor((m - st.melRange[0]) / ((st.melRange[1] - st.melRange[0] + 1) / 4)), 0, 3);
    else if (snare) lane = 2 + ((lb + (s >> 2)) & 1);
    else lane = (s >> 2) & 1;
    const lanes = [lane];
    if (s === 0 && !S.offbeat && U.hash(st.seed, lb, 99) < 0.42 * dens) lanes.push(lane < 3 ? lane + 1 : lane - 1);
    RP.notes.add(t, lanes, { offbeat: S.offbeat, styleId: st.id, seg: S.segIdx, pitch: m || 0 });
  }

  S.tick = function () {
    if (!A.ready) return;
    const now = A.ctx.currentTime;
    if (S.running) {
      if (S.genTime < now - 0.03) { // 主线程被卡住过：直接跳到现在，不补发堆积的音
        S.genTime = now + 0.06;
        bus.emit('log', { kind: 'sys', text: '检测到主线程卡顿，音序器已重新同步' });
      }
      let guard = 0;
      while (S.running && S.genTime < now + S.horizon && guard++ < 64) genStep();
    }
    const q = S.queue; let n = 0;
    while (n < q.length && q[n].t < now + S.ahead) n++;
    if (n) {
      const due = q.splice(0, n);
      for (let i = 0; i < due.length; i++) { const e = due[i]; if (e.t < now - 0.04) continue; try { e.fn(Math.max(e.t, now)); } catch (err) { console.warn(err); } }
    }
    const lim = now - 2; while (S.records.length && S.records[0].t < lim) S.records.shift();
  };
  S.beatDur = () => 60 / S.bpm;
  S.elapsed = () => {
    if (!(A.ready && S.t0)) return 0;
    let e = Math.max(0, A.heardAt(performance.now()) - S.t0);
    if (S.endAt && !S.running) e = Math.min(e, Math.max(0, S.endAt - S.t0));
    if (S.mode === 'session' && S.totalDur) e = Math.min(e, S.totalDur);
    return e;
  };
})(window.RP = window.RP || {});