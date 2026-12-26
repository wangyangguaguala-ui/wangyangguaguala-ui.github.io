/* hud.js — 左侧研究指标、提示卡、切换预告、横幅、研究日志、线索 toast（DOM 更新按画质档位节流） */
(function (RP) {
  'use strict';
  const U = RP.util, bus = RP.bus, $ = U.el;
  const H = RP.hud = { last: 0, lastPitch: null, chord: null, cueLeft: 0, promptId: 0, attrDirty: true };
  const E = {};
  const IDS = ['vFlow', 'ringFlow', 'flowBand', 'vTiming', 'ringTiming', 'timingSub', 'vInsight', 'ringInsight', 'insightSub', 'mLoad', 'barLoad', 'loadWhy', 'mAV', 'mEV', 'barEV', 'evWhy', 'mTol', 'mRT', 'mBias', 'mCombo', 'mMiss', 'attrBars', 'sPitch', 'sDrum', 'sChord', 'sHue', 'chipMode', 'chipStyle', 'chipBpm', 'chipTime', 'segBar', 'logList', 'toasts', 'promptCard', 'pIcon', 'pLabel', 'pHint', 'pTimer', 'cue', 'cueNum', 'cueNext', 'banner', 'marker', 'srLive', 'pgFlow', 'pgFlowBar', 'pgTiming', 'pgTimingBar', 'pgInsight', 'pgInsightBar', 'pScore', 'pCombo', 'pHeart'];
  const isLab = () => document.body.classList.contains('view-lab');
  H.score = 0; H.hearts = 0; H.shownScore = 0;

  H.init = function () {
    IDS.forEach((id) => { E[id] = $(id); });
    E.sw = Array.prototype.slice.call(document.querySelectorAll('#swatches i'));
    E.attr = {};
    E.attrBars.innerHTML = Object.keys(RP.metrics.CAUSES).map((k) => '<div class="row" data-k="' + k + '"><span>' + RP.metrics.CAUSES[k] + '</span><i><b style="width:0"></b></i><em>0</em></div>').join('');
    Array.prototype.forEach.call(E.attrBars.querySelectorAll('.row'), (r) => { E.attr[r.dataset.k] = { b: r.querySelector('b'), em: r.querySelector('em') }; });
    bus.on('log', H.log);
    bus.on('clue', (c) => { if (isLab()) H.toast('🔍 研究线索 · Insight +5', c.text); });
    // 玩家视角的计分：只做正反馈，失误不扣分
    bus.on('judge', (e) => {
      if (e.grade === 'miss') return;
      const base = e.grade === 'perfect' ? 100 : e.grade === 'great' ? 70 : 40;
      H.score += Math.round(base * (1 + Math.min(RP.metrics.combo, 50) / 50));
    });
    bus.on('promptResolved', (p) => { if (p.outcome === 'correct') H.score += 150 + Math.round(Math.max(0, 1.6 - (p.rt || 1.6)) * 100); });
    bus.on('mark', () => { H.hearts++; });
    bus.on('styleChange', onStyle);
    bus.on('cue', (e) => { H.cueLeft = 5; E.cueNext.textContent = '→ ' + e.next; E.cueNum.textContent = '4'; E.cue.hidden = false; H.log({ kind: 'switch', text: '过渡提示：4 拍后切换到 ' + e.next }); });
    bus.on('beat', () => {
      if (H.cueLeft <= 0) return;
      H.cueLeft--;
      if (H.cueLeft >= 1 && H.cueLeft <= 4) { E.cueNum.textContent = String(H.cueLeft); restart(E.cueNum); } else if (H.cueLeft < 1) E.cue.hidden = true;
    });
    bus.on('prompt', showPrompt);
    bus.on('promptResolved', resolvePrompt);
    bus.on('segProgress', onSeg);
    bus.on('sessionStart', onStart);
    bus.on('chord', (e) => { H.chord = e.chord.name; });
    bus.on('lead', (e) => { H.lastPitch = e.m; });
    bus.on('judged', () => { H.attrDirty = true; });
  };
  function restart(el) { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
  H.setMode = function (t) { E.chipMode.textContent = t; };

  function onStart(e) {
    E.logList.innerHTML = '';
    E.pScore.textContent = '0'; H.score = 0; H.shownScore = 0; H.hearts = 0;
    if (e.mode === 'session') E.segBar.innerHTML = RP.config.protocol.map((s) => '<i title="' + U.esc(s.label + ' · ' + RP.config.styles[s.style].name) + '"><b></b></i>').join('');
    else E.segBar.innerHTML = '';
    H.attrDirty = true; H.cueLeft = 0; E.cue.hidden = true;
  }
  function onSeg(e) {
    const segs = E.segBar.children;
    for (let i = 0; i < segs.length; i++) segs[i].firstChild.style.width = (i < e.segIdx ? 100 : i === e.segIdx ? ((e.segBar + 1) / e.bars) * 100 : 0) + '%';
  }
  function onStyle(e) {
    const st = RP.config.styles[e.to];
    E.chipStyle.textContent = st.name; E.chipBpm.textContent = st.bpm + ' BPM';
    E.cue.hidden = true; H.cueLeft = 0;
    const S = RP.seq, act = e.label || (S.mode === 'session' && S.protocol ? S.protocol[0].label : S.mode === 'ambient' ? '♪ 开场音乐 · ' + st.name : '');
    E.banner.innerHTML = isLab()
      ? U.esc(st.name) + ' · ' + st.bpm + ' BPM<small>' + (e.source === 'start' ? '开始' : e.source === 'manual' ? '自主切换' : e.cued ? '有预告切换' : '无预告切换') + '</small>'
      : U.esc(act || st.name) + '<small>' + U.esc(st.en) + ' · ' + st.bpm + ' BPM</small>';
    E.banner.hidden = S.mode==='ambient'; restart(E.banner);
    clearTimeout(H._bt); H._bt = setTimeout(() => { E.banner.hidden = true; }, 1800);
    if (e.source !== 'start') H.log({ kind: 'switch', text: '切换 → ' + st.name + '（' + (e.source === 'manual' ? '自主' : e.cued ? '有预告' : '无预告') + '，' + e.bpmFrom + '→' + e.bpmTo + ' BPM）' });
  }

  function showPrompt(p) {
    const d = RP.config.intents[p.intent], audioOnly = p.modality === 'audio';
    H.promptId = p.id;
    E.promptCard.className = 'prompt' + (audioOnly ? ' audio-only' : '');
    E.promptCard.style.setProperty('--pc', audioOnly ? '#ffffff' : d.color);
    E.pIcon.textContent = audioOnly ? '🎧' : d.icon;
    E.pLabel.textContent = audioOnly ? '听！观众在喊什么？' : '观众想要「' + d.label + '」';
    E.pHint.textContent = audioOnly ? 'Q 温柔 · W 专注 · E 燃起（或相邻两键和弦）' : '按 ' + d.key + '（或 ' + d.chordLabel + '）· ' + d.cue;
    E.promptCard.hidden = false; restart(E.promptCard);
    if (E.pTimer.animate) E.pTimer.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: p.win * 1000, easing: 'linear', fill: 'forwards' });
    E.srLive.textContent = audioOnly ? '观众应援，请听音判断' : '观众应援：' + d.label;
  }
  function resolvePrompt(p) {
    const d = RP.config.intents[p.intent];
    H.log({ kind: 'prompt', text: d.label + '提示（' + (p.congruent ? '一致' : '冲突') + (p.modality === 'audio' ? '·仅听觉' : p.modality === 'visual' ? '·仅视觉' : '') + '）→ ' + ({ correct: '正确', wrong: '错误', timeout: '超时' })[p.outcome] + (p.rt != null ? ' ' + Math.round(p.rt * 1000) + 'ms' : '') });
    if (H.promptId !== p.id) return;
    E.promptCard.classList.add(p.outcome);
    if (p.outcome === 'correct') E.pLabel.textContent = '✓ 应援成功！' + (p.rt * 1).toFixed(2) + 's';
    else if (p.outcome === 'wrong') E.pLabel.textContent = '差一点～观众想要「' + d.label + '」';
    else E.pLabel.textContent = '⌛ 这次应援错过了，没关系';
    const id = p.id;
    setTimeout(() => { if (H.promptId === id) E.promptCard.hidden = true; }, 750);
  }

  H.toast = function (title, text) {
    const el = document.createElement('div'); el.className = 'toast';
    el.innerHTML = '<b>' + U.esc(title) + '</b>' + U.esc(text);
    E.toasts.appendChild(el);
    while (E.toasts.children.length > 3) E.toasts.removeChild(E.toasts.firstChild);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, 5200);
  };
  H.log = function (e) {
    const li = document.createElement('li'); li.className = 'k-' + (e.kind || 'sys');
    li.innerHTML = '<time>' + U.fmtTime(RP.seq.elapsed()) + '</time>' + U.esc(e.text);
    E.logList.insertBefore(li, E.logList.firstChild);
    while (E.logList.children.length > 8) E.logList.removeChild(E.logList.lastChild);
  };
  H.marker = function () { E.marker.hidden = false; restart(E.marker); clearTimeout(H._mt); H._mt = setTimeout(() => { E.marker.hidden = true; }, 1200); };

  function updateAttr() {
    H.attrDirty = false;
    const cc = RP.metrics.causeCount; let mx = 1;
    Object.keys(cc).forEach((k) => { if (cc[k] > mx) mx = cc[k]; });
    Object.keys(E.attr).forEach((k) => { E.attr[k].b.style.width = ((cc[k] || 0) / mx) * 100 + '%'; E.attr[k].em.textContent = cc[k] || 0; });
  }

  H.update = function (n) {
    if ((n - H.last) * 1000 < RP.perf.p.hud) return;
    H.last = n;
    const M = RP.metrics, S = RP.seq, st = S.styles[RP.game.currentStyle] || S.style;
    const fl = Math.round(M.flow);
    E.vFlow.textContent = fl; E.ringFlow.style.setProperty('--v', fl);
    E.flowBand.textContent = M.active ? M.band : (RP.game.mode === 'ended' ? '已结束' : '待机');
    const tm = M.timing;
    E.vTiming.textContent = isNaN(tm) ? '—' : Math.round(tm); E.ringTiming.style.setProperty('--v', isNaN(tm) ? 0 : Math.round(tm));
    E.timingSub.textContent = '偏差 ' + U.ms(M.bias, true);
    const ins = Math.round(M.insight);
    E.vInsight.textContent = ins; E.ringInsight.style.setProperty('--v', Math.min(100, ins)); E.insightSub.textContent = '线索 ' + M.clues.length + ' 条';
    const ld = Math.round(M.load * 100);
    E.mLoad.textContent = ld + '%'; E.barLoad.style.width = ld + '%';
    const lp = M.loadParts, why = [];
    if (lp.densN > 0.45) why.push('音符密集'); if (lp.prompt) why.push('双任务'); if (lp.post > 0.25) why.push('切换余波'); if (lp.offbeat) why.push('反拍'); if (lp.missRate > 0.3) why.push('连续失误');
    E.loadWhy.textContent = M.active ? (why.length ? why.join(' · ') : '负荷平稳') : '音符密度 · 双任务 · 切换余波';
    const quad = M.arousal >= 0.5 ? (M.valence >= 0 ? '兴奋' : '紧张') : (M.valence >= 0 ? '放松' : '低落');
    E.mAV.textContent = quad + ' ' + M.arousal.toFixed(2) + '/' + (M.valence >= 0 ? '+' : '') + M.valence.toFixed(2);
    E.mEV.textContent = Math.round(M.ev * 100); E.barEV.style.width = Math.min(100, (M.ev / 1.2) * 100) + '%'; E.evWhy.textContent = M.evWhy;
    E.mTol.textContent = '±' + Math.round(RP.notes.W.good * RP.notes.mult() * 1000) + 'ms' + (M.saved ? ' · 救' + M.saved : '');
    E.mRT.textContent = M.rtLast == null ? '—' : Math.round(M.rtLast * 1000) + 'ms';
    E.mBias.textContent = U.ms(M.bias, true);
    let miss = 0; Object.keys(M.causeCount).forEach((k) => { miss += M.causeCount[k]; });
    const nj = M.judges.length;
    E.mCombo.textContent = M.combo + ' · ' + (nj ? Math.round((1 - miss / nj) * 100) + '%' : '—');
    E.mMiss.textContent = miss;
    if (H.attrDirty) updateAttr();
    E.sPitch.textContent = H.lastPitch ? U.noteName(H.lastPitch) : '—';
    E.sDrum.textContent = Math.round(RP.seq.drumDensity(st) * 100) + '%' + (S.offbeat ? ' · 反拍' : '');
    E.sChord.textContent = H.chord || '—';
    const hsl = U.rgb2hsl(RP.stage.resp);
    E.sHue.textContent = (M.valence >= 0.05 ? '暖 ' : M.valence <= -0.05 ? '冷 ' : '中 ') + Math.round(hsl[0]) + '°';
    const pal = RP.stage.pal, rs = document.documentElement.style;
    rs.setProperty('--accent', U.rgb(pal.accent)); rs.setProperty('--glow', U.rgb(pal.glow)); rs.setProperty('--resp', U.rgb(RP.stage.resp));
    E.sw[0].style.background = U.rgb(pal.bg2); E.sw[1].style.background = U.rgb(pal.accent); E.sw[2].style.background = U.rgb(pal.glow); E.sw[3].style.background = U.rgb(RP.stage.resp);
    E.chipTime.textContent = S.mode === 'session' ? U.fmtTime(S.elapsed()) + ' / ' + U.fmtTime(S.totalDur) : S.mode === 'ambient' ? '♪ 待机' : U.fmtTime(S.elapsed());
    // 玩家 HUD
    E.pgFlow.textContent = fl; E.pgFlowBar.style.width = fl + '%';
    E.pgTiming.textContent = isNaN(tm) ? '—' : Math.round(tm); E.pgTimingBar.style.width = (isNaN(tm) ? 0 : Math.round(tm)) + '%';
    E.pgInsight.textContent = ins; E.pgInsightBar.style.width = Math.min(100, ins) + '%';
    if (H.shownScore !== H.score) {
      H.shownScore = H.score > H.shownScore + 2000 ? H.score : Math.min(H.score, H.shownScore + Math.max(7, Math.ceil((H.score - H.shownScore) * 0.35)));
      E.pScore.textContent = H.shownScore.toLocaleString(); E.pScore.classList.remove('bump'); void E.pScore.offsetWidth; E.pScore.classList.add('bump');
    }
    E.pCombo.textContent = M.combo >= 5 ? M.combo + ' 连击' + (M.combo >= 30 ? ' 🔥' : M.combo >= 15 ? ' ✨' : '') : (M.active ? '' : RP.game.mode === 'ended' ? '演出结束' : '');
    E.pHeart.textContent = H.hearts ? '💗 × ' + H.hearts : '';
  };
})(window.RP = window.RP || {});