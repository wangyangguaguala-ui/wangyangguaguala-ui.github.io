/* perf.js — 帧率监测与三档画质自动升降级（弱网 / 低帧率下保证不卡死） */
(function (RP) {
  'use strict';
  const U = RP.util;
  const ORDER = ['low', 'mid', 'high'];
  const P = RP.perf = {
    tier: 'high', auto: true, ema: 16.7, fps: 60, lastEval: 0, good: 0, downgrades: 0, freezes: 0, weak: false,
    reduced: !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches),
    PRESET: {
      high: { dpr: 2,    glDpr: 1.75, outline: true,  aa: true,  grad: true,  particles: 140, spot: true,  stars: 70, viz: 33,  hud: 90,  glEvery: 1, fft: 1024, bars: 36 },
      mid:  { dpr: 1.35, glDpr: 1.1,  outline: false, aa: false, grad: true,  particles: 60,  spot: true,  stars: 40, viz: 50,  hud: 140, glEvery: 1, fft: 512,  bars: 26 },
      low:  { dpr: 1,    glDpr: 0.75, outline: false, aa: false, grad: false, particles: 14,  spot: false, stars: 16, viz: 100, hud: 240, glEvery: 2, fft: 256,  bars: 16 }
    },
    get p() { return this.PRESET[this.tier]; },
    init() {
      const c = navigator.connection || {};
      this.weak = !!(c.saveData || /(^|-)2g/.test(c.effectiveType || ''));
      let t = 'high';
      if ((navigator.deviceMemory && navigator.deviceMemory <= 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4)) t = 'mid';
      if (this.weak) t = 'low';
      const saved = U.store.get('tier');
      if (saved && saved !== 'auto' && this.PRESET[saved]) { t = saved; this.auto = false; }
      this.set(t, true);
    },
    set(t, silent) {
      if (!this.PRESET[t]) return;
      this.tier = t;
      document.body.classList.remove('tier-high', 'tier-mid', 'tier-low');
      document.body.classList.add('tier-' + t);
      RP.bus.emit('tier', { tier: t, silent: !!silent });
    },
    // 手动循环：自动 → 高 → 中 → 低 → 自动
    cycle() {
      const seq = ['auto', 'high', 'mid', 'low'];
      const cur = this.auto ? 'auto' : this.tier;
      const next = seq[(seq.indexOf(cur) + 1) % seq.length];
      if (next === 'auto') { this.auto = true; this.downgrades = 0; } else { this.auto = false; this.set(next); }
      U.store.set('tier', next);
      RP.bus.emit('tierMode', { mode: next });
      return next;
    },
    sample(dtMs, now) {
      if (dtMs > 400) { this.freezes++; return; }       // 切后台 / 卡死后的大间隔不计入
      this.ema += (dtMs - this.ema) * 0.06;
      this.fps = 1000 / this.ema;
      if (!this.auto || now - this.lastEval < 2000) return;
      this.lastEval = now;
      const i = ORDER.indexOf(this.tier);
      if (this.fps < 42 && i > 0) {
        this.set(ORDER[i - 1]); this.downgrades++; this.good = 0;
        RP.bus.emit('log', { kind: 'sys', text: '帧率 ' + Math.round(this.fps) + 'fps，自动降级到「' + ({ low: '低', mid: '中', high: '高' })[ORDER[i - 1]] + '」画质' });
      } else if (this.fps > 57 && i < 2 && this.downgrades < 2) {
        this.good += 2; if (this.good >= 10) { this.set(ORDER[i + 1]); this.good = 0; }
      } else this.good = 0;
    }
  };
})(window.RP = window.RP || {});
