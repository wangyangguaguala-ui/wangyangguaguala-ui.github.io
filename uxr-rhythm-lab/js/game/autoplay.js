/* autoplay.js — 模拟被试：给不想玩的招聘官看“一个真实感的被试”如何产生数据
 * 行为模型（刻意内置几个可被发现的模式，供报告识别）：
 *  - 无预告切换后 2 秒：失误率 +42%，偏差离散度 ×2.3，且按旧 BPM 惯性偏早/偏晚
 *  - 反拍段：前几个音符被强拍习惯牵引（偏早、易失误），逐渐重校准
 *  - 双任务期间：主任务失误 +10%；冲突提示反应慢约 300ms
 */
(function (RP) {
  'use strict';
  const U = RP.util;
  const B = RP.bot = { on: false, plan: new Set(), presses: [], promptPlan: null, persona: null, marked: {} };
  B.reset = function () {
    B.plan.clear(); B.presses.length = 0; B.promptPlan = null; B.marked = {};
    B.persona = { bias: -0.016 + Math.random() * 0.012, sigma: 0.022 + Math.random() * 0.008, base: 0.035 };
  };
  B.reset();
  B.update = function (vNow) {
    if (!B.on || !RP.game.active) return;
    const per = B.persona, L = RP.notes.list;
    for (let i = 0; i < L.length; i++) {
      const n = L[i];
      if (n.t > vNow + 0.35) break;
      if (n.state !== 0 || B.plan.has(n.id)) continue;
      B.plan.add(n.id);
      const c = RP.metrics.contextAt(n.t);
      let pMiss = per.base, sig = per.sigma, bias = per.bias;
      if (c.sinceSwitch < 2) {
        if (c.cued) { pMiss += 0.08; sig *= 1.25; }
        else { pMiss += 0.42; sig *= 2.3; bias += 0.035 * Math.sign(c.bpmDelta || 1); }
      }
      if (c.inPrompt) { pMiss += 0.1; sig *= 1.3; }
      if (n.offbeat) { const k = c.offbeatIdx; pMiss += Math.max(0, 0.38 - 0.05 * k); bias -= Math.max(0, 0.05 - 0.007 * k); }
      if (c.progress > 0.75) sig *= 1.15;
      if (Math.random() < pMiss) continue;
      B.presses.push({ t: n.t + bias + U.gauss() * sig, lane: n.lane });
    }
    if (B.presses.length) {
      B.presses.sort((a, b) => a.t - b.t);
      while (B.presses.length && B.presses[0].t <= vNow) { const p = B.presses.shift(); RP.input.lanePress(p.lane, p.t + (RP.settings.offset || 0) / 1000, 'bot'); }
    }
    const act = RP.dual.active;
    if (act && (!B.promptPlan || B.promptPlan.pid !== act.id)) {
      const rt = 0.6 + Math.random() * 0.35 + (act.congruent ? 0 : 0.3) + (act.modality === 'audio' ? 0.22 : 0) + (RP.metrics.load > 0.6 ? 0.15 : 0);
      const correct = Math.random() < (act.congruent ? 0.9 : 0.7);
      const others = RP.dual.KEYS.filter((k) => k !== act.intent);
      B.promptPlan = { pid: act.id, at: act.shownAt + rt, intent: correct ? act.intent : others[Math.floor(Math.random() * others.length)], done: false };
    }
    if (B.promptPlan && !B.promptPlan.done && act && act.id === B.promptPlan.pid && vNow >= B.promptPlan.at) {
      B.promptPlan.done = true; RP.input.intent(B.promptPlan.intent, vNow, 'bot');
    }
    const sw = RP.seq.lastSwitch;   // 模拟“出声思维”：无预告切换后有时会标记此刻
    if (sw && !sw.cued && !B.marked[sw.t] && vNow > sw.t + 0.9) { B.marked[sw.t] = true; if (Math.random() < 0.7) RP.input.mark('bot'); }
  };
})(window.RP = window.RP || {});
