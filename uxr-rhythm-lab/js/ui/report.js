/* report.js — 本次试玩洞察摘要：画像雷达、时间轴（切换 / 提示 / 反拍 / 标记 / 心流）、假设卡、复制与导出 */
(function (RP) {
  'use strict';
  const U = RP.util, esc = U.esc, $ = U.el;
  const RPT = RP.report = { open: false, data: null };

  RPT.init = function () {
    $('btnReport').onclick = () => RPT.show();
    $('btnReportClose').onclick = () => RPT.hide();
    $('btnCopy').onclick = () => RPT.copy();
    $('btnExportMd').onclick = () => RPT.exportMd();
    $('btnExportJson').onclick = () => download('uxr-session-' + stamp() + '.json', RP.insights.rawJSON(), 'application/json');
    $('btnReplay').onclick = () => { RPT.hide(true); RP.game.start(RP.game.lastMode === 'free' ? 'free' : 'session', { bot: RP.game.lastBot }); };
    $('report').addEventListener('click', (e) => { if (e.target.id === 'report') RPT.hide(); });
  };
  function stamp() { const d = new Date(), p = (x) => String(x).padStart(2, '0'); return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()); }
  function download(name, text, type) {
    const blob = new Blob([text], { type: type + ';charset=utf-8' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function flashBtn(id, text) { const b = $(id), old = b.innerHTML; b.innerHTML = text; setTimeout(() => { b.innerHTML = old; }, 1500); }

  RPT.copy = function () {
    if (!RPT.data) return;
    const text = RPT.data.md;
    const fallback = () => {
      const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove(); flashBtn('btnCopy', ok ? '已复制 ✓' : '复制失败，请导出 .md');
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(() => flashBtn('btnCopy', '已复制 ✓'), fallback);
    else fallback();
  };
  RPT.exportMd = function () { if (RPT.data) { download('uxr-insight-' + stamp() + '.md', RPT.data.md, 'text/markdown'); flashBtn('btnExportMd', '已导出 ✓'); } };

  RPT.show = function () {
    let d;
    try { d = RPT.data = RP.insights.build(); } catch (e) { console.error(e); RP.hud.toast('报告生成失败', String(e.message || e)); return; }
    const C = RP.config.candidate, m = d.meta;
    $('repMeta').textContent = m.when + ' · ' + m.mode + (m.bot ? '（模拟被试）' : '') + ' · 时长 ' + U.fmtTime(m.dur) + (m.partial ? ' · 实验进行中（中途生成，音乐不中断）' : '') + ' · 候选人 ' + C.name;
    $('repBody').innerHTML =
      '<div class="rep-grid">' +
        '<div class="persona"><div class="emoji">' + d.persona.emoji + '</div><p class="eyebrow">被试行为画像</p><h3>' + esc(d.persona.name) + '</h3><p>' + esc(d.persona.desc) + '</p><canvas id="radarCanvas" width="268" height="210"></canvas></div>' +
        '<div><div class="kpis">' + d.kpis.map((k) => '<div class="kpi"><small>' + esc(k.k) + '</small><b>' + esc(k.v) + '</b><em>' + esc(k.sub) + '</em></div>').join('') + '</div>' +
          '<div class="timeline-wrap"><canvas id="tlCanvas" width="680" height="210"></canvas>' +
          '<div class="legend"><span><i style="background:#ffec8c"></i>Perfect</span><span><i style="background:#7fd0ff"></i>Great</span><span><i style="background:#c4aaff"></i>Good</span><span><i style="background:#ff7a8a"></i>Miss（顶部 ×）</span><span><i style="background:rgba(143,211,255,.35)"></i>意图提示窗口</span><span><i style="background:rgba(255,211,110,.3)"></i>反拍段</span><span><i style="background:#fff"></i>有预告切换（实线）</span><span><i style="background:#ffb36b"></i>无预告切换（虚线）</span><span><i style="background:#b6ff9a"></i>自我标记 ▲</span><span><i style="background:#7ef0c3"></i>心流曲线</span></div></div>' +
        '</div>' +
      '</div>' +
      '<div class="rep-section"><h4>观察（行为数据）</h4><ul class="findings">' + d.findings.map((f) => '<li>' + f + '</li>').join('') + '</ul></div>' +
      '<div class="rep-section"><h4>假设卡 · 观察 → 假设 → 实验设计 → 访谈追问</h4><div class="cards">' +
        d.cards.map((c, i) => '<div class="hcard" style="--hc:' + c.color + '"><div class="hc-top"><b>' + (i + 1) + '. ' + esc(c.title) + '</b><span>' + esc(c.ev) + '</span></div><dl>' +
          '<dt>观察</dt><dd class="obs">' + esc(c.obs) + '</dd><dt>假设</dt><dd>' + esc(c.hyp) + '</dd><dt>实验</dt><dd>' + esc(c.exp) + '</dd><dt>追问</dt><dd>' + esc(c.probe) + '</dd><dt>建议</dt><dd>' + esc(c.design) + '</dd></dl></div>').join('') +
      '</div></div>' +
      '<div class="rep-section"><h4>研究局限</h4><p class="limits">' + esc(RP.config.limits) + '</p></div>' +
      '<div class="rep-section"><h4>联系我</h4><div class="contact"><span>✉️ ' + esc(C.contact.email) + '</span><span>🐙 ' + esc(C.contact.github) + '</span><span>🔗 ' + esc(C.contact.portfolio) + '</span></div></div>';
    $('report').hidden = false; RPT.open = true;
    requestAnimationFrame(() => { try { drawRadar(d); drawTimeline(); } catch (e) { console.warn(e); } });
  };
  RPT.hide = function (silent) {
    $('report').hidden = true; RPT.open = false;
    if (!silent && !RP.game.active) RP.panels.showIntro();
  };

  function ctx2d(c) { const r = Math.min(2, window.devicePixelRatio || 1), w = c.width, h = c.height; c.width = w * r; c.height = h * r; const x = c.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); return { x: x, w: w, h: h }; }
  function drawRadar(d) {
    const cv = $('radarCanvas'); if (!cv) return;
    const o = ctx2d(cv), x = o.x, cx = o.w / 2, cy = o.h / 2 + 6, R = Math.min(o.w, o.h) / 2 - 34, n = d.traits.length;
    const pt = (i, r) => [cx + Math.sin((i / n) * Math.PI * 2) * r, cy - Math.cos((i / n) * Math.PI * 2) * r];
    x.strokeStyle = 'rgba(255,255,255,0.14)'; x.lineWidth = 1;
    for (let k = 1; k <= 4; k++) { x.beginPath(); for (let i = 0; i <= n; i++) { const p = pt(i % n, (R * k) / 4); i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); } x.stroke(); }
    for (let i = 0; i < n; i++) { const p = pt(i, R); x.beginPath(); x.moveTo(cx, cy); x.lineTo(p[0], p[1]); x.stroke(); }
    const acc = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#b79bff';
    x.beginPath(); d.traits.forEach((t, i) => { const p = pt(i, R * U.clamp(t[1], 0.04, 1)); i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); }); x.closePath();
    x.fillStyle = acc; x.globalAlpha = 0.35; x.fill(); x.globalAlpha = 1; x.strokeStyle = acc; x.lineWidth = 2; x.stroke();
    x.fillStyle = 'rgba(255,255,255,0.8)'; x.font = '11px -apple-system, "PingFang SC", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    d.traits.forEach((t, i) => { const p = pt(i, R + 18); x.fillText(t[0] + ' ' + Math.round(t[1] * 100), p[0], p[1]); });
  }
  function drawTimeline() {
    const cv = $('tlCanvas'); if (!cv) return;
    const o = ctx2d(cv), x = o.x, W = o.w, H = o.h, M = RP.metrics, t0 = M.t0, J = M.judges;
    const T = Math.max(10, M.playTime, J.length ? J[J.length - 1].t + 1 : 0);
    const L = 34, Rr = 8, top = 12, mid = 140, bot = H - 18;
    const X = (t) => L + (t / T) * (W - L - Rr), Y = (e) => top + 10 + (1 - (U.clamp(e, -0.15, 0.15) + 0.15) / 0.3) * (mid - top - 20);
    x.fillStyle = 'rgba(255,255,255,0.03)'; x.fillRect(L, top, W - L - Rr, mid - top); x.fillRect(L, mid + 8, W - L - Rr, bot - mid - 8);
    RP.dual.history.forEach((p) => { if (p.shownAt == null) return; const a = X(p.shownAt - t0), b = X((p.resolvedAt || p.deadline) - t0); x.fillStyle = 'rgba(143,211,255,0.16)'; x.fillRect(a, top, Math.max(2, b - a), mid - top); });
    const off = J.filter((j) => j.offbeat);
    if (off.length) { const a = X(off[0].t), b = X(off[off.length - 1].t); x.fillStyle = 'rgba(255,211,110,0.13)'; x.fillRect(a, top, Math.max(2, b - a), mid - top); }
    x.strokeStyle = 'rgba(255,255,255,0.15)'; x.setLineDash([]); x.beginPath(); x.moveTo(L, Y(0)); x.lineTo(W - Rr, Y(0)); x.stroke();
    x.fillStyle = 'rgba(255,255,255,0.4)'; x.font = '9px ui-monospace, monospace'; x.textAlign = 'right'; x.textBaseline = 'middle';
    x.fillText('+150', L - 4, Y(0.15)); x.fillText('0ms', L - 4, Y(0)); x.fillText('-150', L - 4, Y(-0.15)); x.fillText('心流', L - 4, (mid + bot) / 2 + 4);
    RP.seq.switches.forEach((s) => {
      const xx = X(s.t - t0); x.strokeStyle = s.cued ? 'rgba(255,255,255,0.85)' : '#ffb36b'; x.lineWidth = 1.5; x.setLineDash(s.cued ? [] : [4, 3]);
      x.beginPath(); x.moveTo(xx, top); x.lineTo(xx, bot); x.stroke(); x.setLineDash([]);
      x.fillStyle = s.cued ? '#fff' : '#ffb36b'; x.textAlign = 'left'; x.fillText((RP.config.styles[s.to].en || s.to).split(' ')[0], xx + 3, top + 6);
    });
    const COL = { perfect: '#ffec8c', great: '#7fd0ff', good: '#c4aaff' };
    J.forEach((j) => {
      const xx = X(j.t);
      if (j.grade === 'miss') { x.strokeStyle = '#ff7a8a'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(xx - 3, top + 3); x.lineTo(xx + 3, top + 9); x.moveTo(xx + 3, top + 3); x.lineTo(xx - 3, top + 9); x.stroke(); }
      else { x.fillStyle = COL[j.grade]; x.beginPath(); x.arc(xx, Y(j.err), 2.3, 0, 6.283); x.fill(); }
    });
    M.marks.forEach((m) => { const xx = X(m.t); x.fillStyle = '#b6ff9a'; x.beginPath(); x.moveTo(xx, mid - 10); x.lineTo(xx - 5, mid - 1); x.lineTo(xx + 5, mid - 1); x.closePath(); x.fill(); });
    const S = M.series;
    if (S.length > 1) {
      x.beginPath(); S.forEach((s, i) => { const xx = X(s.t), yy = bot - (s.load) * (bot - mid - 10); i ? x.lineTo(xx, yy) : x.moveTo(xx, yy); });
      x.lineTo(X(S[S.length - 1].t), bot); x.lineTo(X(S[0].t), bot); x.closePath(); x.fillStyle = 'rgba(255,122,138,0.14)'; x.fill();
      x.beginPath(); S.forEach((s, i) => { const xx = X(s.t), yy = bot - (s.flow / 100) * (bot - mid - 10); i ? x.lineTo(xx, yy) : x.moveTo(xx, yy); });
      x.strokeStyle = '#7ef0c3'; x.lineWidth = 1.8; x.stroke();
    }
    x.fillStyle = 'rgba(255,255,255,0.4)'; x.textAlign = 'center';
    for (let s = 0; s <= T; s += 20) x.fillText(U.fmtTime(s), X(s), H - 6);
  }
})(window.RP = window.RP || {});
