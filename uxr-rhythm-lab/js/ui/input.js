/* input.js — 键盘优先、鼠标 / 触屏补充：所有交互都有即时的视听反馈 */
(function (RP) {
  'use strict';
  const U = RP.util;
  const I = RP.input = { recent: [], down: {}, drag: null };
  const LANE = { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3 };
  const INTENT = { KeyQ: 'soothe', KeyW: 'focus', KeyE: 'release' };
  const STYLE_KEYS = { Digit1: 'lofi', Digit2: 'citypop', Digit3: 'synthwave', Digit4: 'breakbeat', Digit5: 'dawn' };

  I.lanePress = function (lane, heard, src) {
    RP.stage.laneGlow[lane] = 1;
    if (!RP.game.active) { if (RP.audio.ready) RP.audio.piano(RP.audio.now(), RP.feedbackNote(lane), .58, .055); return; }
    RP.notes.press(lane, heard, src);
    if (src === 'bot' || !RP.dual.active) return;
    // 和弦回应：80ms 内按下相邻两轨，且附近没有谱面上的和弦音符（避免和跟奏混淆）
    I.recent = I.recent.filter((r) => heard - r.t < 0.08); I.recent.push({ lane: lane, t: heard });
    if (I.recent.length < 2) return;
    const set = I.recent.map((r) => r.lane);
    for (let i = 0; i < RP.dual.KEYS.length; i++) {
      const k = RP.dual.KEYS[i], c = RP.config.intents[k].chord;
      if (set.indexOf(c[0]) >= 0 && set.indexOf(c[1]) >= 0) {
        const chartChord = RP.notes.list.some((n) => n.gid && Math.abs(n.t - heard) < 0.2 && (n.lane === c[0] || n.lane === c[1]));
        I.recent.length = 0;
        if (!chartChord) RP.dual.respond(k, heard, 'chord');
        break;
      }
    }
  };
  I.intent = function (intent, heard, src) { if (!RP.game.active) { if (RP.audio.ready) RP.audio.chime(RP.audio.now(), intent); return; } RP.dual.respond(intent, heard, src); };
  I.mark = function (src) {
    if (!RP.game.active || !RP.audio.ready) return;
    const m = RP.metrics.mark(RP.audio.heardAt(performance.now()), src);
    if (!m) return;
    RP.audio.piano(RP.audio.now(), RP.feedbackNote(2),.8,.046);
    RP.hud.marker();
    RP.bus.emit('mark', m);
    RP.bus.emit('log', { kind: 'mark', text: '💗 心动标记' + (m.sinceSwitch != null && m.sinceSwitch < 3 ? '（切换后 ' + m.sinceSwitch.toFixed(1) + 's）' : m.inPrompt ? '（提示中）' : '') + (src === 'bot' ? ' · 自动演示' : '') });
  };

  function onKey(e) {
    if (e.target.id==='openRecital' && e.code==='Space') return;
    if (RP.recital.active) {
      if(e.target.id==='songSearch')return;
      if (e.code === 'Escape') RP.recital.close();
      if (e.code === 'KeyM' && !e.repeat && !e.metaKey && !e.ctrlKey) RP.game.toggleMute();
      if (e.code === 'Space' && !e.repeat && !e.target.closest('button,select,input')) {
        e.preventDefault(); U.el('trackPlay').click();
      }
      return;
    }
    const tag = (e.target && e.target.tagName) || '';
    if (/INPUT|SELECT|TEXTAREA/.test(tag)) { if (e.key === 'Escape') e.target.blur(); return; }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const code = e.code, G = RP.game, PN = RP.panels;
    if (RP.report.open) {
      if (code === 'Escape') { e.preventDefault(); RP.report.hide(); }
      else if (code === 'KeyC') RP.report.copy();
      else if (code === 'KeyE') RP.report.exportMd();
      else if ((code === 'Space' || code === 'Enter') && !G.active) { e.preventDefault(); RP.report.hide(true); G.start(G.lastMode === 'free' ? 'free' : 'session', { bot: G.lastBot }); }
      else if (code === 'KeyR') { e.preventDefault(); RP.report.hide(); }
      return;
    }
    if (!U.el('help').hidden) { if (code === 'Escape' || code === 'KeyH' || e.key === '?') { e.preventDefault(); PN.help(false); } return; }
    if (tag === 'BUTTON' && (code === 'Enter' || (code === 'Space' && !G.active && e.target.matches(':focus-visible') && e.target.id !== 'preview'))) return;
    if (code in LANE) {
      e.preventDefault();
      if (e.repeat || I.down[code]) return;
      I.down[code] = true;
      I.lanePress(LANE[code], RP.audio.heardAt(e.timeStamp), 'key');
      return;
    }
    if (e.repeat) return;
    if (code in INTENT) { if (!RP.seq.challenge && RP.settings.view !== 'lab') return; e.preventDefault(); I.intent(INTENT[code], RP.audio.heardAt(e.timeStamp), 'key'); return; }
    if (code in STYLE_KEYS) { G.style(STYLE_KEYS[code]); return; }
    switch (code) {
      case 'Space': e.preventDefault(); if (G.active) I.mark('key'); else G.start('session'); break;
      case 'Enter': if (!G.active) G.start('session'); break;
      case 'KeyA': G.toggleBot(); break;
      case 'Digit0': case 'Numpad0': if (!G.active) G.start('free'); break;
      case 'KeyP': PN.toggleDrawer(); break;
      case 'KeyG': PN.toggleGuide(); break;
      case 'KeyV': G.toggleView(); break;
      case 'KeyR': RP.report.show(); break;
      case 'KeyH': PN.help(true); break;
      case 'KeyM': G.toggleMute(); break;
      case 'KeyL': G.cycleTier(); break;
      case 'BracketLeft': G.nudgeOffset(-5); break;
      case 'BracketRight': G.nudgeOffset(5); break;
      case 'Minus': G.nudgeVolume(-0.1); break;
      case 'Equal': G.nudgeVolume(0.1); break;
      case 'Escape':
        if (PN.drawerOpen) PN.toggleDrawer(false);
        else if (PN.guide) PN.toggleGuide(false);
        else if (G.active) G.abort();
        break;
      default: if (e.key === '?') PN.help(true);
    }
  }

  I.init = function () {
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', (e) => { if (e.code in LANE) I.down[e.code] = false; });
    window.addEventListener('blur', () => { I.down = {}; });
    const fx = U.el('fx'), lanePtr = {};
    fx.addEventListener('pointerdown', (e) => {
      const lane = RP.recital.active ? -1 : RP.stage.laneAt(e.clientX, e.clientY);
      if (lane >= 0) { e.preventDefault(); lanePtr[e.pointerId] = lane; I.lanePress(lane, RP.audio.heardAt(e.timeStamp), 'mouse'); return; }
      I.drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      try { fx.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
      fx.classList.add('dragging');
    });
    fx.addEventListener('pointermove', (e) => {
      const L = RP.stage.lay;
      RP.char3d.look((e.clientX - L.cx) / (innerWidth * 0.35), (e.clientY - L.cy) / (innerHeight * 0.45));
      if (I.drag && I.drag.id === e.pointerId) { RP.char3d.drag(e.clientX - I.drag.x, e.clientY - I.drag.y); I.drag.x = e.clientX; I.drag.y = e.clientY; }
    });
    const end = (e) => { delete lanePtr[e.pointerId]; if (I.drag && I.drag.id === e.pointerId) { I.drag = null; fx.classList.remove('dragging'); } };
    fx.addEventListener('pointerup', end); fx.addEventListener('pointercancel', end);
    fx.addEventListener('dblclick', () => RP.char3d.resetView());
    fx.addEventListener('wheel', (e) => RP.char3d.wheel(e.deltaY), { passive: true });
    Array.prototype.forEach.call(document.querySelectorAll('.pchips button'), (b) => b.addEventListener('click', (e) => I.intent(b.dataset.intent, RP.audio.heardAt(e.timeStamp), 'mouse')));
  };
})(window.RP = window.RP || {});
