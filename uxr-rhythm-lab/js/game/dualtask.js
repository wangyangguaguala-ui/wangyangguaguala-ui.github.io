/* dualtask.js — 双通道刺激任务：跟奏（主任务）的同时，回应“温柔 / 专注 / 燃起”观众应援（副任务，研究里叫意图提示） */
(function (RP) {
  'use strict';
  const bus = RP.bus;
  const KEYS = ['soothe', 'focus', 'release'];
  const D = RP.dual = { pending: [], active: null, history: [], uid: 0, KEYS: KEYS };
  D.reset = function () { D.pending.length = 0; D.active = null; D.history.length = 0; };

  // 60% 与当前音乐情绪一致，40% 冲突，用来测一致性效应（类 Stroop）
  D.schedule = function (t, st, beatDur) {
    const congruent = Math.random() < 0.6;
    const others = KEYS.filter((k) => k !== st.mood);
    const intent = congruent ? st.mood : others[Math.floor(Math.random() * others.length)];
    const win = Math.max(1.8, 3.2 * beatDur);
    const p = { id: ++D.uid, intent: intent, congruent: congruent, t: t, win: win, deadline: t + win, styleId: st.id, modality: RP.settings.modality, outcome: null, rt: null, given: null, via: null, shownAt: null, resolvedAt: null };
    D.pending.push(p);
    RP.timeline.push(t, 'promptShow', { pid: p.id });
    if (p.modality !== 'visual') RP.seq.sched(t, (tt) => RP.audio.chime(tt, intent));
  };

  bus.on('promptShow', (e) => {
    let p = null;
    for (let i = 0; i < D.pending.length; i++) if (D.pending[i].id === e.pid) { p = D.pending[i]; break; }
    if (!p) return;
    if (D.active) resolve(D.active, 'timeout');
    D.pending = D.pending.filter((x) => x !== p);
    p.shownAt = e.t; p.deadline = e.t + p.win;
    D.active = p;
    bus.emit('prompt', p);
  });

  D.respond = function (intent, heard, via) {
    const p = D.active;
    if (!p) { bus.emit('intentIdle', { intent: intent, via: via, t: heard }); return null; }
    const rt = Math.max(0, heard - p.shownAt);
    resolve(p, intent === p.intent ? 'correct' : 'wrong', { rt: rt, given: intent, via: via });
    return p;
  };

  function resolve(p, outcome, extra) {
    p.outcome = outcome;
    if (extra) { p.rt = extra.rt; p.given = extra.given; p.via = extra.via; p.resolvedAt = p.shownAt + extra.rt; }
    else p.resolvedAt = p.deadline;
    D.history.push(p);
    if (D.active === p) D.active = null;
    bus.emit('promptResolved', p);
  }
  D.update = function (vNow) { if (D.active && vNow > D.active.deadline) resolve(D.active, 'timeout'); };
})(window.RP = window.RP || {});