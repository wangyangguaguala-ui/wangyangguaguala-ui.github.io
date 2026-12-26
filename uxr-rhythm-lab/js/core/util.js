/* util.js — 数学工具、确定性随机、事件总线、音频时间轴、本地存储 */
(function (RP) {
  'use strict';
  const U = RP.util = {};
  U.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.damp = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));
  U.frac = (x) => x - Math.floor(x);
  U.mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const NOTE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  U.noteName = (m) => NOTE[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);

  // 确定性哈希：同一风格同一小节同一拍，永远生成同样的谱面（复现段才能测“习惯”）
  U.hash = function () {
    let h = 0x811c9dc5;
    for (let i = 0; i < arguments.length; i++) {
      let a = arguments[i];
      if (typeof a === 'string') { let s = 7; for (let j = 0; j < a.length; j++) s = (s * 31 + a.charCodeAt(j)) | 0; a = s; }
      h ^= Math.imul((a | 0) + 0x9e3779b9, 2654435761);
      h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
      h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
      h ^= h >>> 15;
    }
    return (h >>> 0) / 4294967296;
  };
  U.rng = function (seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  U.gauss = function (r) { r = r || Math.random; let u = 0, v = 0; while (u === 0) u = r(); while (v === 0) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  U.shuffle = function (a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  U.mean = (a) => (a && a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
  U.median = (a) => { if (!a || !a.length) return NaN; const b = a.slice().sort((x, y) => x - y); const m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
  U.fmtTime = (s) => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  U.pct = (x, d) => (x == null || isNaN(x) ? '—' : (x * 100).toFixed(d || 0) + '%');
  U.ms = (x, signed) => (x == null || isNaN(x) ? '—' : (signed && x > 0 ? '+' : '') + Math.round(x * 1000) + 'ms');
  U.hex2rgb = (h) => { h = String(h).replace('#', ''); if (h.length === 3) h = h.split('').map((c) => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  U.rgb = (c, a) => (a == null ? 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')' : 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + a + ')');
  U.mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  U.rgb2hsl = (c) => { const r = c[0] / 255, g = c[1] / 255, b = c[2] / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2; if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return [h, s, l]; };
  U.el = (id) => document.getElementById(id);
  U.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  U.store = {
    get(k, d) { try { const v = localStorage.getItem('uxr-rhythm:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('uxr-rhythm:' + k, JSON.stringify(v)); } catch (e) { /* 隐私模式下忽略 */ } }
  };
  U.loadScript = (src) => new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = src; s.async = true;
    s.onload = () => res(); s.onerror = () => rej(new Error('无法加载 ' + src));
    document.head.appendChild(s);
  });
  U.roundRect = function (ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  };

  // ---------- 事件总线 ----------
  const H = {};
  RP.bus = {
    on(ev, fn) { (H[ev] = H[ev] || []).push(fn); },
    emit(ev, d) { const l = H[ev]; if (!l) return; for (let i = 0; i < l.length; i++) { try { l[i](d); } catch (e) { console.error('[bus:' + ev + ']', e); } } }
  };

  // ---------- 音频时间轴：把“将来某个音频时刻”要发生的视觉事件排队，到点再派发 ----------
  RP.timeline = {
    q: [],
    push(t, type, data) { const q = this.q; let i = q.length; while (i > 0 && q[i - 1].t > t) i--; q.splice(i, 0, { t: t, type: type, data: data || {} }); },
    dispatch(now) {
      const q = this.q; let n = 0; while (n < q.length && q[n].t <= now) n++;
      if (!n) return;
      const due = q.splice(0, n);
      for (let i = 0; i < due.length; i++) {
        const e = due[i]; const late = now - e.t;
        if (late > 0.6 && e.data.skippable) continue; // 卡顿后丢弃过期的纯视觉事件，避免一次性爆发
        RP.bus.emit(e.type, Object.assign({ t: e.t, late: late }, e.data));
      }
    },
    cutAfter(t, keep) { this.q = this.q.filter((e) => e.t < t || (keep && keep.indexOf(e.type) >= 0)); },
    clear() { this.q.length = 0; }
  };
})(window.RP = window.RP || {});
