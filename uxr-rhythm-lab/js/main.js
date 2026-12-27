/* main.js — 启动、游戏状态、主循环（各模块独立容错）、降级策略、反馈音 */
(function (RP) {
  'use strict';
  const U = RP.util, bus = RP.bus, A = RP.audio, $ = U.el;
  RP.settings = Object.assign({ adaptive: true, cueMode: 'balanced', modality: 'av', offset: 0, volume: 0.8, muted: false, view: 'play', arrangement: 'ensemble' }, U.store.get('settings', {}));
  RP.saveSettings = () => U.store.set('settings', RP.settings);
  const G = RP.game = { active: false, mode: 'idle', lastMode: 'session', lastBot: false, chord: null };
  const clock = { lastBeatT: 0, beatIdx: 0, bpm: 82 };
  const LABEL = { balanced: '随机平衡', always: '总是', never: '从不', av: '视听', visual: '仅视觉', audio: '仅听觉' };

  RP.feedbackNote = function (lane) {
    const st = RP.seq.style || RP.seq.styles.lofi, ch = G.chord || st.chords[0];
    const ns = ch.notes.slice().sort((a, b) => a - b);
    return ns[lane % ns.length] + 12 + (lane >= ns.length ? 12 : 0);
  };

  // ---------- 即时反馈音 ----------
  bus.on('styleChange',e => { G.currentStyle = e.to; });
  bus.on('chord', (e) => { G.chord = e.chord; });
  bus.on('judge', (e) => {
    if (!A.ready) return;
    const t = A.now();
    if (!RP.seq.challenge) {
      if (e.grade !== 'miss') A.piano(t, e.note.pitch || RP.feedbackNote(e.lane), .56, .043);
      return;
    }
    if (e.grade === 'miss') A.thud(t);
    else A.pluck(t, RP.feedbackNote(e.lane), e.grade === 'perfect' ? 1 : e.grade === 'great' ? 0.8 : 0.6, (e.lane - 1.5) * 0.3, e.grade === 'perfect');
  });
  bus.on('stray', (e) => { if (A.ready) A.piano(A.now(), RP.feedbackNote(e.lane),.38,.026); });
  bus.on('promptResolved', (p) => {
    if (!A.ready) return;
    if (p.outcome === 'correct') A.swell(A.now(), (G.chord || RP.seq.style.chords[0]).notes);
    else if (p.outcome === 'wrong') A.buzz(A.now());
  });
  bus.on('intentIdle', (e) => { if (A.ready) A.chime(A.now(), e.intent); });
  bus.on('beat', (e) => { clock.lastBeatT = e.t; clock.beatIdx = e.bar * 4 + e.beat; clock.bpm = e.bpm; });
  bus.on('sessionEnd', () => G.finish('end'));

  // ---------- 玩家视角（默认，像一场演出）/ 研究者视角（V，给面试官看研究设计） ----------
  G.setView = function (v, silent) {
    RP.settings.view = v === 'lab' ? 'lab' : 'play'; RP.saveSettings();
    document.body.classList.toggle('view-lab', RP.settings.view === 'lab');
    document.body.classList.toggle('view-play', RP.settings.view === 'play');
    const b = $('btnView'); if (b) b.innerHTML = (RP.settings.view === 'lab' ? '玩家视角' : '研究者视角') + '<kbd>V</kbd>';
    RP.stage.resize();
    if (!silent && G.active) RP.hud.toast(RP.settings.view === 'lab' ? '🔬 研究者视角' : '🎤 玩家视角', RP.settings.view === 'lab' ? '左边是实时研究指标，右边是音频可视化和研究日志；把鼠标移到虚线框上可以看到解释。' : '切换视角不会改变本轮玩法。');
  };
  G.toggleView = function () { G.setView(RP.settings.view === 'lab' ? 'play' : 'lab'); };
  // 待机音乐：舒缓的晨光序曲，游戏没开始时也在轻轻放着
  function previewState(on) {
    $('introMusic').textContent = on ? '停止试听' : '试听';
    $('preview').setAttribute('aria-pressed', String(on));
  }
  async function preview() {
    try {
      await ensureAudio();
      if (G.active || RP.recital.active) return;
      if (RP.seq.running) {
        RP.seq.stop(); A.releaseMusic(); previewState(false);
      } else {
        if (RP.settings.muted) G.toggleMute();
        RP.seq.startAmbient(); previewState(true);
      }
    } catch (e) { RP.hud.toast('无法试听', e.message); }
  }
  function arrangement(id) {
    RP.settings.arrangement = id === 'solo' ? 'solo' : 'ensemble';
    document.querySelectorAll('[data-mix]').forEach(b => b.setAttribute('aria-pressed',String(b.dataset.mix===RP.settings.arrangement)));
    RP.saveSettings();
  }
  async function ensureAudio() {
    await A.init();
    A.setVolume(RP.settings.volume); A.setMuted(RP.settings.muted);
  }
  G.start = async function (mode, opts) {
    if (RP.recital.active) return;
    opts = opts || {};
    try { await ensureAudio(); } catch (e) { RP.hud.toast('无法启动音频', String(e.message || e)); return; }
    if (RP.recital.active) return;
    if (RP.report.open) RP.report.hide(true);
    if (RP.panels.drawerOpen) RP.panels.toggleDrawer(false);
    if (RP.panels.guide) RP.panels.toggleGuide(false);
    RP.notes.reset(); RP.dual.reset(); RP.bot.reset(); RP.bot.on = !!opts.bot;
    previewState(false); A.releaseMusic();
    $('intro').inert = true;
    RP.seq.start(mode);
    G.chord = null;
    G.currentStyle = RP.seq.styleId;
    G.hadBot = !!opts.bot;
    document.body.classList.toggle('challenge', RP.seq.challenge);
    $('endFree').hidden = $('songs').hidden = mode !== 'free';
    $('promptCard').hidden = true;
    RP.char3d.resetView();
    RP.metrics.begin(mode, RP.seq.t0);
    G.active = true; G.mode = mode; G.lastMode = mode; G.lastBot = !!opts.bot;
    clock.beatIdx = 0; clock.lastBeatT = RP.seq.t0; clock.bpm = RP.seq.bpm;
    document.body.classList.add('is-playing'); document.body.classList.remove('is-idle');
    RP.panels.hideIntro(); RP.stage.resize();
    RP.hud.setMode(opts.bot ? '自动演示' : mode === 'session' ? '演出中' : '自由点歌');
    bus.emit('log', { kind: 'sys', text: (opts.bot ? '自动演示（模拟玩家）' : '玩家') + '开始 · ' + (mode === 'session' ? '100 秒演出（6 段实验流程）' : '自由模式（1–5 切风格，Esc 结束）') + ' · 过渡提示：' + LABEL[RP.settings.cueMode] + ' · 提示模态：' + LABEL[RP.settings.modality] });
  };
  G.finish = function (why) {
    if (!G.active) return;
    G.active = false; G.mode = 'ended'; $('intro').inert = false;
    $('endFree').hidden = $('songs').hidden = true;
    $('cue').hidden = true; $('promptCard').hidden = true;
    RP.metrics.playTime = RP.seq.elapsed();
    RP.metrics.finish();
    RP.dual.active = null; RP.dual.pending.length = 0;
    document.body.classList.remove('is-playing');
    RP.hud.setMode('已结束');
    bus.emit('log', { kind: 'sys', text: why === 'abort' ? '本局提前结束，生成阶段性回顾' : '演出结束，正在生成回顾…' });
    setTimeout(() => { if (!RP.report.open && !G.active) RP.report.show(); }, why === 'abort' ? 300 : 1700);
  };
  G.abort = function () { if (!G.active) return; RP.seq.stop(); if (A.ready) A.releaseMusic(); G.finish('abort'); };
  G.toggleBot = function () {
    if (!G.active) { G.start('session', { bot: true }); return; }
    RP.bot.on = !RP.bot.on; if (RP.bot.on) { G.hadBot = true; RP.bot.reset(); }
    RP.hud.setMode(RP.bot.on ? '自动演示' : (G.mode === 'session' ? '演出中' : '自由点歌'));
    bus.emit('log', { kind: 'sys', text: RP.bot.on ? '自动演示接管' : '交还给玩家' });
  };
  G.style = function (id) {
    if (!G.active) { RP.seq.styleId = id; G.start('free'); return; }
    if (RP.seq.mode !== 'free') { RP.hud.toast('演出进行中', '曲目按演出流程走；自由点歌（按 0 开始）可以随时换歌。'); return; }
    RP.seq.requestStyle(id);
  };
  G.toggleMute = function () {
    RP.settings.muted = !RP.settings.muted; A.setMuted(RP.settings.muted); RP.saveSettings();
    $('btnMute').textContent = RP.settings.muted ? '🔇' : '🔊';
  };
  G.cycleTier = function () { const m = RP.perf.cycle(); RP.hud.toast('画质', ({ auto: '自动（掉帧时自动降级）', high: '高', mid: '中', low: '低（省电 / 弱网）' })[m]); };
  G.nudgeOffset = function (d) { RP.settings.offset = U.clamp(RP.settings.offset + d, -120, 120); RP.saveSettings(); RP.panels.syncLab(); RP.hud.toast('个人延迟校准', (RP.settings.offset > 0 ? '+' : '') + RP.settings.offset + 'ms（正值 = 你习惯按晚）'); };
  G.nudgeVolume = function (d) { RP.settings.volume = U.clamp(RP.settings.volume + d, 0, 1); A.setVolume(RP.settings.volume); RP.saveSettings(); RP.panels.syncLab(); };

  function updateTierBtn() { $('btnTier').textContent = RP.perf.auto ? 'AUTO' : ({ high: 'HQ', mid: 'MQ', low: 'LQ' })[RP.perf.tier]; $('btnTier').title = '画质：' + (RP.perf.auto ? '自动 · 当前 ' : '') + ({ high: '高', mid: '中', low: '低' })[RP.perf.tier] + '（L 切换）'; }

  // ---------- 主循环：每个模块独立 try/catch，单点故障不会拖垮整页 ----------
  const errs = {};
  function safe(name, fn) {
    if (errs[name] > 30) return;
    try { fn(); } catch (e) {
      errs[name] = (errs[name] || 0) + 1;
      if (errs[name] === 1) console.error('[' + name + ']', e);
      if (errs[name] === 31) bus.emit('log', { kind: 'sys', text: '模块 ' + name + ' 连续出错，已停用以保证页面不卡死' });
    }
  }
  function musicPhase(vNow, n) {
    if (A.ready && clock.lastBeatT && (G.active || RP.seq.running)) return clock.beatIdx + U.clamp((vNow - clock.lastBeatT) / (60 / clock.bpm), 0, 1.2);
    return n * 82 / 60;
  }
  let last = performance.now(), lowStreak = 0, lastPerfInfo = 0;
  function frame(ts) {
    requestAnimationFrame(frame);
    const dtMs = ts - last; last = ts;
    RP.perf.sample(dtMs, ts);
    const dt = Math.min(0.1, Math.max(0.0001, dtMs / 1000)), n = ts / 1000;
    const vNow = A.ready ? A.heardAt(performance.now()) : n;
    safe('seq', () => RP.seq.tick());
    safe('timeline', () => RP.timeline.dispatch(vNow));
    safe('notes', () => RP.notes.update(vNow));
    safe('dual', () => RP.dual.update(vNow));
    safe('bot', () => RP.bot.update(vNow));
    safe('metrics', () => RP.metrics.update(dt, vNow));
    const M = RP.metrics;
    const ctx = { phase: musicPhase(vNow, n), running: G.active, flow: M.flow / 100, arousal: M.arousal, valence: M.valence, accent: RP.stage.pal.accent, glow: RP.stage.pal.glow };
    if (RP.recital.active) safe('recital', () => RP.recital.update(ctx));
    safe('stage', () => RP.stage.update(dt, ctx));
    safe('char3d', () => { RP.char3d.update(dt, ctx); RP.char3d.render(); });
    safe('render2d', () => RP.stage.render(n, vNow, dt, ctx));
    safe('viz', () => RP.viz.draw(n, dt));
    safe('hud', () => RP.hud.update(n));
    if (!RP.recital.active && ts - lastPerfInfo > 1000) {
      lastPerfInfo = ts;
      // 极端低帧：低画质下仍 < 24fps 持续 6 秒，则让 3D 休眠，回到 2D 立绘
      if (RP.perf.auto && RP.perf.tier === 'low' && RP.perf.fps < 24 && RP.char3d.ready) { if (++lowStreak >= 6) { RP.char3d.ready = false; RP.char3d.state = 'sleep'; document.body.classList.remove('gl-ready'); bus.emit('log', { kind: 'sys', text: '持续低帧率：3D 角色休眠，改用 2D 立绘（切到高画质可恢复）' }); } } else lowStreak = 0;
      const pi = $('perfInfo');
      if (pi) pi.textContent = '当前 ' + Math.round(RP.perf.fps) + ' fps · 画质 ' + ({ high: '高', mid: '中', low: '低' })[RP.perf.tier] + (RP.perf.auto ? '（自动）' : '') + ' · 3D：' + ({ idle: '未加载', loading: '加载中', ready: '已就绪', failed: '不可用 → 2D', sleep: '休眠 → 2D' })[RP.char3d.state] + (A.ready ? ' · 输出延迟 ≈ ' + Math.round(((A.ctx.outputLatency || 0) + (A.ctx.baseLatency || 0)) * 1000) + 'ms' : '') + (RP.perf.weak ? ' · 检测到省流 / 弱网' : '');
    }
  }

  function boot() {
    RP.perf.init();
    RP.seq.init();
    RP.stage.init();
    RP.viz.init();
    RP.hud.init();
    RP.panels.init();
    RP.report.init();
    RP.input.init();
    RP.recital.init(ensureAudio, previewState);
    $('btnMute').textContent = RP.settings.muted ? '🔇' : '🔊';
    $('btnMute').onclick = () => G.toggleMute();
    $('btnView').onclick = () => G.toggleView();
    G.setView('play', true);
    $('btnTier').onclick = () => { G.cycleTier(); updateTierBtn(); };
    arrangement(RP.settings.arrangement);
    document.querySelectorAll('[data-mix]').forEach(b => b.onclick = () => arrangement(b.dataset.mix));
    $('endFree').onclick = () => G.abort();
    $('preview').onclick = preview;
    $('heartBtn').onclick = () => RP.input.mark('mouse');
    ['lofi','citypop','synthwave','breakbeat','dawn'].forEach((id,i) => {
      const b = document.createElement('button');
      b.className = 'btn'; b.textContent = (i+1)+' '+RP.config.styles[id].name;
      b.onclick = () => G.style(id); $('songs').appendChild(b);
    });
    $('btnStart').onclick = () => G.start('session');
    $('btnDemo').onclick = () => G.start('session', { bot: true });
    $('btnFree').onclick = () => G.start('free');
    bus.on('tier', (e) => { updateTierBtn(); A.setQuality(e.tier); RP.panels.syncLab(); if (e.tier === 'high' && RP.char3d.state === 'sleep') { RP.char3d.ready = true; RP.char3d.state = 'ready'; document.body.classList.add('gl-ready'); } });
    bus.on('tierMode', updateTierBtn);
    updateTierBtn();
    window.addEventListener('resize', () => { clearTimeout(boot._rt); boot._rt = setTimeout(() => RP.stage.resize(), 120); });
    const unlock = () => { if (!A.ready && !A.failed) ensureAudio().catch(() => {}); };
    window.addEventListener('pointerdown', unlock, true); window.addEventListener('keydown', unlock, true);
    document.addEventListener('visibilitychange', () => {
      if (!A.ready) return;
      if (document.hidden) { if (A.ctx.state === 'running') { A.ctx.suspend(); G.pausedByHide = true; bus.emit('log', { kind: 'sys', text: '页面切到后台：音频与实验时钟已暂停' }); } }
      else if (G.pausedByHide) { G.pausedByHide = false; A.ctx.resume(); }
    });
    setInterval(() => safe('seqInterval', () => RP.seq.tick()), 25);   // 低帧率时也保证音序器按时排程
    // 3D 懒加载 + 降级
    const loader = $('loader'), lt = $('loaderText');
    bus.on('char3d', (e) => {
      if (e.state === 'ready') { document.body.classList.add('gl-ready'); lt.textContent = '3D 角色已就绪（' + e.ms + 'ms）· 拖拽旋转 / 滚轮缩放'; loader.classList.remove('fail'); loader.classList.add('done'); bus.emit('log', { kind: 'sys', text: '3D 角色加载完成 · ' + e.ms + 'ms' }); }
      else if (e.state === 'failed') { loader.classList.add('fail'); lt.textContent = '3D 不可用（' + e.error + '），已降级为 2D 立绘'; setTimeout(() => loader.classList.add('done'), 5000); bus.emit('log', { kind: 'sys', text: '3D 降级：' + e.error }); }
    });
    if (RP.perf.weak) {
      lt.textContent = '检测到省流 / 弱网：先用 2D 立绘，点这里加载 3D（约 2.9 MB）';
      loader.style.cursor = 'pointer'; loader.querySelector('i').style.animation = 'none';
      loader.onclick = () => { loader.onclick = null; lt.textContent = '3D 角色加载中…'; RP.char3d.load(); };
    } else {
      setTimeout(() => RP.char3d.load(), 250);
      setTimeout(() => { if (RP.char3d.state === 'loading') lt.textContent = '3D 加载较慢，先用 2D 立绘继续玩…'; }, 12000);
    }
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
    requestAnimationFrame(frame);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window.RP = window.RP || {});
