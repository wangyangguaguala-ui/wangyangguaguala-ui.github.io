/* metrics.js — 把心理学构念实时操作化：Flow / Timing / Insight / 认知负荷 / 唤醒×效价 / 预期违背 / 行为归因 */
(function (RP) {
  'use strict';
  const U = RP.util, bus = RP.bus;
  const M = RP.metrics = {};
  const CAUSES = { switch_uncued: '无提示切换后', switch_cued: '有提示切换后', dual: '双任务中', offbeat: '反拍段', density: '高密度', fatigue: '后段疲劳', unknown: '未归因' };
  M.CAUSES = CAUSES;
  const hitRate = (a) => (a.length ? a.filter((j) => j.grade !== 'miss').length / a.length : NaN);

  M.reset = function (mode) {
    Object.assign(M, {
      mode: mode || 'idle', active: false, t0: 0, judges: [], strays: [], marks: [], clues: [], spontaneous: [], series: [], recal: [],
      combo: 0, maxCombo: 0, flow: 45, peakFlow: 45, flowTime: 0, flowSum: 0, flowN: 0, playTime: 0, insight: 0,
      load: 0, loadParts: { densN: 0, prompt: 0, post: 0, offbeat: false, missRate: 0 }, arousal: 0.25, valence: 0.15,
      ev: 0, evWhy: '等待刺激…', recent: [], recentHits: [], timing: NaN, bias: NaN, rtLast: null, saved: 0,
      offbeatOn: false, offbeatIdx: 0, releasePulse: 0, soothePulse: 0, missPulse: 0, hitPulse: 0,
      clueFlags: {}, pendingSwitch: [], causeCount: {}, lastSample: 0, band: '待机'
    });
    Object.keys(CAUSES).forEach((k) => { M.causeCount[k] = 0; });
  };
  M.reset();
  M.begin = function (mode, t0) { M.reset(mode); M.active = true; M.t0 = t0; };
  M.finish = function () { M.active = false; };

  M.contextAt = function (t) {
    const sws = RP.seq.switches; let sw = null;
    for (let i = sws.length - 1; i >= 0; i--) if (sws[i].t <= t + 1e-6) { sw = sws[i]; break; }
    let inPrompt = false;
    const act = RP.dual.active;
    if (act && act.shownAt != null && t >= act.shownAt && t <= act.deadline) inPrompt = true;
    if (!inPrompt) {
      const H = RP.dual.history;
      for (let i = H.length - 1; i >= 0 && i >= H.length - 6; i--) { const p = H[i]; if (p.shownAt != null && t >= p.shownAt && t <= (p.resolvedAt || p.deadline)) { inPrompt = true; break; } }
    }
    return {
      sinceSwitch: sw ? t - sw.t : Infinity, cued: sw ? sw.cued : null, switchTo: sw ? sw.to : null, bpmDelta: sw ? sw.bpmTo - sw.bpmFrom : 0,
      inPrompt: inPrompt, offbeatIdx: M.offbeatIdx, progress: RP.seq.totalDur ? (t - RP.seq.t0) / RP.seq.totalDur : 0
    };
  };

  function attribute(r) {
    if (r.sinceSwitch != null && r.sinceSwitch < 2) return r.cued ? 'switch_cued' : 'switch_uncued';
    if (r.inPrompt) return 'dual';
    if (r.offbeat) return 'offbeat';
    if (r.load > 0.62) return 'density';
    if (r.progress > 0.72) return 'fatigue';
    return 'unknown';
  }
  function bumpEV(amt, why) { M.ev = Math.min(1.5, M.ev + amt); M.evWhy = why; }
  function clue(key, text) {
    if (M.clueFlags[key]) return;
    M.clueFlags[key] = true;
    const t = RP.audio.heardAt(performance.now()) - M.t0;
    M.clues.push({ t: t, key: key, text: text });
    M.insight += 5;
    bus.emit('clue', { key: key, text: text });
    bus.emit('log', { kind: 'clue', text: '线索：' + text });
  }
  M.clue = clue;

  bus.on('judge', (e) => {
    if (!M.active) return;
    const n = e.note, c = M.contextAt(n.t);
    const rec = {
      t: +(n.t - M.t0).toFixed(3), at: n.t, lane: n.lane, grade: e.grade, err: e.err, saved: !!e.saved, src: e.src,
      style: n.styleId, seg: n.seg, offbeat: !!n.offbeat, sinceSwitch: isFinite(c.sinceSwitch) ? +c.sinceSwitch.toFixed(3) : null,
      cued: c.cued, inPrompt: c.inPrompt, load: +M.load.toFixed(3), progress: +c.progress.toFixed(3), cause: null
    };
    if (n.offbeat) M.offbeatIdx++;
    const hit = e.grade !== 'miss';
    if (!hit) {
      rec.cause = attribute(rec); M.causeCount[rec.cause]++;
      M.combo = 0; M.flow -= 7; M.missPulse = 1;
    } else {
      M.combo++; M.maxCombo = Math.max(M.maxCombo, M.combo);
      M.flow += ({ perfect: 3.2, great: 2.2, good: 1.0 })[e.grade] * (0.7 + M.load * 0.9);
      M.recentHits.push(e.err); if (M.recentHits.length > 20) M.recentHits.shift();
      if (e.saved) M.saved++;
      M.hitPulse = 1;
      if (e.grade === 'good' && Math.abs(e.err) > 0.09) rec.cause = attribute(rec);
    }
    M.recent.push(hit ? 1 : 0); if (M.recent.length > 12) M.recent.shift();
    M.flow = U.clamp(M.flow, 0, 100);
    M.judges.push(rec);
    // 重校准追踪：从扰动开始，第几个音符起连续 3 次 |偏差| < 70ms
    for (let i = 0; i < M.recal.length; i++) {
      const r = M.recal[i];
      if (r.done || n.t < r.t) continue;
      r.n++;
      if (hit && Math.abs(e.err) < 0.07) r.streak++; else r.streak = 0;
      if (r.streak >= 3) {
        r.done = true; r.notes = Math.max(1, r.n - 2);
        if (r.type === 'offbeat') clue('recal', '反拍段第 ' + r.notes + ' 个音符完成重校准' + (r.notes >= 5 ? '：偏慢，说明强拍习惯在牵引你。' : '：适应很快。'));
      } else if (r.n >= 24) { r.done = true; r.notes = null; if (r.type === 'offbeat') clue('recal', '反拍段 24 个音符后仍没有稳定：缺少节拍锚点。'); }
    }
    bus.emit('judged', rec);
  });

  bus.on('styleChange', (e) => {
    if (!M.active || e.source === 'start') return;
    const d = e.bpmTo - e.bpmFrom;
    bumpEV((e.cued ? 0.35 : 0.85) + Math.abs(d) / 90, (e.cued ? '有预告' : '无预告') + '切换 · ' + (d > 0 ? '+' : '') + d + ' BPM');
    M.recal.push({ type: 'switch', t: e.t, cued: e.cued, n: 0, streak: 0, done: false, notes: null });
    M.pendingSwitch.push(e);
  });
  bus.on('offbeatStart', (e) => {
    if (!M.active) return;
    M.offbeatOn = true; M.offbeatIdx = 0; bumpEV(0.6, '反拍段开始');
    M.recal.push({ type: 'offbeat', t: e.t, n: 0, streak: 0, done: false, notes: null });
  });
  bus.on('offbeatEnd', () => { M.offbeatOn = false; });
  bus.on('prompt', (p) => { if (M.active && !p.congruent) bumpEV(0.25, '情绪冲突提示'); });
  bus.on('promptResolved', (p) => {
    if (!M.active) return;
    if (p.outcome === 'correct') {
      let s = 6; if (p.rt < 0.8) s += 4; else if (p.rt < 1.2) s += 2; if (!p.congruent) s += 3;
      M.insight += s; M.flow = U.clamp(M.flow + 2, 0, 100);
      if (p.intent === 'release') M.releasePulse = 1;
      if (p.intent === 'soothe') M.soothePulse = 1;
    } else if (p.outcome === 'wrong') { M.insight = Math.max(0, M.insight - 2); M.flow = U.clamp(M.flow - 3, 0, 100); }
    if (p.rt != null) M.rtLast = p.rt;
  });
  bus.on('stray', (e) => { if (M.active) M.strays.push({ t: +(e.t - M.t0).toFixed(3), lane: e.lane, src: e.src }); });
  bus.on('intentIdle', (e) => { if (M.active) { M.spontaneous.push({ t: +(e.t - M.t0).toFixed(3), intent: e.intent }); if (e.intent === 'release') M.releasePulse = 0.6; if (e.intent === 'soothe') M.soothePulse = 0.6; } });

  M.mark = function (heard, src) {
    if (!M.active) return null;
    const c = M.contextAt(heard);
    const m = { t: +(heard - M.t0).toFixed(2), src: src, style: RP.game.currentStyle, flow: Math.round(M.flow), load: +M.load.toFixed(2), sinceSwitch: isFinite(c.sinceSwitch) ? +c.sinceSwitch.toFixed(2) : null, cued: c.cued, inPrompt: c.inPrompt };
    M.marks.push(m);
    return m;
  };

  function checkClues(vNow) {
    for (let i = M.pendingSwitch.length - 1; i >= 0; i--) {
      const sw = M.pendingSwitch[i];
      if (vNow < sw.t + 2.2) continue;
      M.pendingSwitch.splice(i, 1);
      const win = M.judges.filter((j) => j.at >= sw.t && j.at < sw.t + 2), miss = win.filter((j) => j.grade === 'miss').length;
      bus.emit('log', { kind: 'switch', text: '切换后 2s：' + miss + '/' + win.length + ' 失误（' + (sw.cued ? '有' : '无') + '提示）' });
      if (!sw.cued && miss >= 2) clue('switch_uncued', '无预告切换后 2 秒内失误 ×' + miss + '：可能缺少过渡线索，你还在沿用旧 BPM。');
      if (sw.cued && miss === 0 && win.length >= 2) clue('switch_cued', '有倒数预告的切换后 2 秒零失误：过渡提示可能有效。');
    }
    if (M.recentHits.length >= 16 && Math.abs(M.bias) > 0.022) {
      clue('bias', M.bias < 0 ? '你系统性偏早 ' + Math.round(-M.bias * 1000) + 'ms：更像在靠内部预期打拍（习惯驱动）。' : '你系统性偏晚 ' + Math.round(M.bias * 1000) + 'ms：更像在等视听线索再反应（反应驱动）。');
    }
    if (!M.clueFlags.stroop) {
      const H = RP.dual.history.filter((p) => p.outcome === 'correct');
      const con = H.filter((p) => p.congruent).map((p) => p.rt), inc = H.filter((p) => !p.congruent).map((p) => p.rt);
      if (con.length >= 2 && inc.length >= 2) { const d = U.mean(inc) - U.mean(con); if (d > 0.08) clue('stroop', '情绪冲突提示比一致提示慢 ' + Math.round(d * 1000) + 'ms：类 Stroop 的一致性效应。'); }
    }
    if (!M.clueFlags.dual && M.judges.length >= 30) {
      const a = M.judges.filter((j) => j.inPrompt), b = M.judges.filter((j) => !j.inPrompt);
      if (a.length >= 10 && b.length >= 15) { const d = hitRate(b) - hitRate(a); if (d > 0.1) clue('dual', '提示出现期间命中率下降 ' + Math.round(d * 100) + '%：双任务在抢注意力资源。'); }
    }
    if (M.flow >= 78) clue('flow', '进入心流区：挑战和技能刚好匹配，这时候被打断的代价最高。');
  }

  M.update = function (dt, vNow) {
    const k = Math.exp(-dt / 1.2);
    M.releasePulse *= k; M.soothePulse *= k; M.missPulse *= k; M.hitPulse *= k;
    M.ev *= Math.exp(-dt / 1.5);
    if (!M.active) { M.load = U.damp(M.load, 0, 2, dt); M.arousal = U.damp(M.arousal, 0.22, 1, dt); M.valence = U.damp(M.valence, 0.2, 1, dt); return; }
    M.playTime = RP.seq.elapsed();   // 以音频时钟为准，低帧率下 dt 被截断也不会少算
    let cnt = 0; const L = RP.notes.list;
    for (let i = 0; i < L.length; i++) { const n = L[i]; if (n.t < vNow) continue; if (n.t > vNow + 2) break; cnt++; }
    const densN = U.clamp(cnt / 2 / 4.5, 0, 1);
    const prompt = RP.dual.active ? 1 : 0;
    const sw = RP.seq.lastSwitch, post = sw && vNow >= sw.t ? Math.exp(-(vNow - sw.t) / 1.6) : 0;
    const missRate = M.recent.length ? 1 - U.mean(M.recent) : 0;
    const loadT = U.clamp(0.4 * densN + 0.22 * prompt + 0.22 * post + 0.14 * (M.offbeatOn ? 1 : 0) + 0.22 * missRate, 0, 1);
    M.load = U.damp(M.load, loadT, 3, dt);
    M.loadParts = { densN: densN, prompt: prompt, post: post, offbeat: M.offbeatOn, missRate: missRate };
    const st = RP.seq.styles[RP.game.currentStyle] || RP.seq.style;
    const hr = M.recent.length ? U.mean(M.recent) : 0.7;
    const bpmN = U.clamp((st.bpm - 70) / 70, 0, 1);
    const arT = U.clamp(0.12 + 0.32 * bpmN + 0.22 * RP.seq.drumDensity(st) + 0.14 * Math.min(M.combo / 30, 1) + 0.25 * M.releasePulse - 0.12 * M.soothePulse + 0.1 * M.missPulse, 0, 1);
    const vaT = U.clamp(0.55 * st.valence + 0.6 * (hr - 0.65) + 0.3 * M.soothePulse + 0.15 * M.releasePulse - 0.35 * M.missPulse, -1, 1);
    M.arousal = U.damp(M.arousal, arT, 1.6, dt); M.valence = U.damp(M.valence, vaT, 1.6, dt);
    M.flow = U.clamp(M.flow + (45 - M.flow) * 0.02 * dt, 0, 100);
    M.peakFlow = Math.max(M.peakFlow, M.flow);
    if (M.flow >= 70) M.flowTime += dt;
    M.flowSum += M.flow * dt; M.flowN += dt;
    const ch = M.load;
    M.band = hr > 0.78 && ch > 0.42 ? '心流区' : hr < 0.55 && ch > 0.45 ? '焦虑区' : hr > 0.8 && ch < 0.28 ? '无聊区' : hr >= 0.6 && ch <= 0.42 ? '放松区' : '唤醒区';
    if (M.recentHits.length >= 4) {
      M.timing = U.clamp(100 - (U.mean(M.recentHits.map(Math.abs)) * 1000 - 12) * 1.05, 0, 100);
      M.bias = U.mean(M.recentHits);
    }
    checkClues(vNow);
    if (vNow - M.lastSample >= 0.25) {
      M.lastSample = vNow;
      M.series.push({ t: +(vNow - M.t0).toFixed(2), flow: +M.flow.toFixed(1), load: +M.load.toFixed(3), ar: +M.arousal.toFixed(3), va: +M.valence.toFixed(3), ev: +M.ev.toFixed(3) });
      if (M.series.length > 2400) M.series.shift();
    }
  };
})(window.RP = window.RP || {});
