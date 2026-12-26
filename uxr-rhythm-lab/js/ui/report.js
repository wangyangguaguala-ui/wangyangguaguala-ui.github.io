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
    const m = d.meta;
    $('repMeta').textContent = m.when + ' · ' + m.mode + (m.bot ? '（自动演示）' : '') + ' · 时长 ' + U.fmtTime(m.dur) + (m.partial ? ' · 演出进行中（中途查看，音乐不中断）' : '');
    const lab = RP.settings.view === 'lab';
    $('report').classList.toggle('compact-report', !lab);
    $('repBody').innerHTML = playerSummary(d) +
      '<details class="lab-details"' + (lab ? ' open' : '') + '><summary>研究者视角　<small>行为记录 · 时间轴 · 研究假设</small></summary>' +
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
      '<div class="rep-section"><h4>研究局限</h4><p class="limits">' + esc(RP.config.limits) + '</p></div></details>';
    $('report').hidden = false; RPT.open = true;
    const draw = () => requestAnimationFrame(() => { try { drawRadar(d); drawTimeline(); } catch (e) { console.warn(e); } });
    const det = document.querySelector('#repBody .lab-details');
    if (det) det.addEventListener('toggle', () => { $('report').classList.toggle('compact-report', !det.open); if (det.open && !det._drawn) { det._drawn = true; draw(); } });
    if (lab) { det._drawn = true; draw(); }
  };

  // ---------- 玩家视角的演出总结：评级、亮点、一句话 ----------
  function playerSummary(d) {
    const M = RP.metrics, J = M.judges, n = J.length, hits = J.filter((j) => j.grade !== 'miss').length;
    const perf = J.filter((j) => j.grade === 'perfect').length;
    const PR = RP.dual.history.filter((p) => p.outcome), pc = PR.filter((p) => p.outcome === 'correct').length;
    const acc = n ? hits / n : 0, pa = PR.length ? pc / PR.length : acc, sc = 0.75 * acc + 0.25 * pa;
    const g = !n ? ['—', '', '还没开始演出'] : sc >= 0.9 ? ['S', '★★★', '全场沸腾'] : sc >= 0.78 ? ['A', '★★★', '观众在跟着唱'] : sc >= 0.62 ? ['B', '★★☆', '越唱越顺'] : ['C', '★☆☆', '热身完毕，下一场会更好'];
    const proto = RP.seq.protocol || RP.config.protocol, segs = {};
    J.forEach((j) => { if (j.seg == null) return; const s = segs[j.seg] || (segs[j.seg] = { n: 0, h: 0 }); s.n++; if (j.grade !== 'miss') s.h++; });
    let best = null; Object.keys(segs).forEach((k) => { const s = segs[k]; if (s.n >= 5 && (!best || s.h / s.n > best.acc)) best = { seg: +k, acc: s.h / s.n }; });
    const bestName = M.mode==='session' && best && proto[best.seg] ? proto[best.seg].label : null;
    const hearts = M.marks.length, score = RP.hud.score || 0;
    const lines = [];
    if (bestName) lines.push('你在「' + bestName + '」最稳，命中 ' + Math.round(best.acc * 100) + '%。');
    if (PR.length) lines.push('观众应援回应对了 ' + pc + ' / ' + PR.length + ' 次' + (pa >= 0.8 ? '，台下很买账～' : '。'));
    if (M.maxCombo >= 20) lines.push('最长连击 ' + M.maxCombo + '，那一段配合得真好。');
    if (hearts) lines.push('你留下了 ' + hearts + ' 个 💗，阳呱呱会记得这些时刻。');
    if (!RP.seq.challenge) {
      const title = d.meta.bot ? '阳呱呱的独家演出' : hits ? '我们一起弹响了 ' + hits + ' 个音符' : '谢谢你来听琴';
      if (d.meta.bot) {
        lines.length = 0;
        lines.push('这场演出含自动演奏。想亲自试试？关闭回顾，选好编曲后点「开始演出」。');
      }
      const spots = M.marks.slice(0,5).map(m => U.fmtTime(m.t) + '　' + RP.seq.styles[m.style].name);
      return '<div class="souvenir"><p class="overture">✦　ENCORE</p><h3>' + title + '</h3><p>' +
        esc(lines.join('') || '从一颗星开始，下次也一起弹吧。') +
        '</p><div class="moments">' + (spots.length ? spots.map(x=>'<span>♡　'+esc(x)+'</span>').join('') :
          '<span>最长连击　'+M.maxCombo+'</span><span>点亮星光　'+score.toLocaleString()+'</span>') + '</div></div>';
    }
    if (!lines.length) lines.push('按 Space 开始一场完整的演出，结束后这里会写下你的高光时刻。');
    return '<div class="player-sum">' +
      '<div class="grade"><div><b>' + g[0] + '</b><span>' + g[1] + '</span><small>' + esc(g[2]) + '</small></div></div>' +
      '<div class="pstats">' +
        '<div><small>得分</small><b>' + score.toLocaleString() + '</b><em>失误不扣分</em></div>' +
        '<div><small>命中率</small><b>' + (n ? Math.round(acc * 100) + '%' : '—') + '</b><em>' + hits + ' / ' + n + ' · Perfect ' + perf + '</em></div>' +
        '<div><small>最长连击</small><b>' + (M.maxCombo || 0) + '</b><em>combo</em></div>' +
        '<div><small>观众应援</small><b>' + (PR.length ? pc + '/' + PR.length : '—') + '</b><em>温柔 · 专注 · 燃起</em></div>' +
        '<div><small>心流</small><b>' + Math.round(M.peakFlow || M.flow) + '</b><em>最高值</em></div>' +
        '<div><small>心动时刻</small><b>' + (hearts ? '💗 × ' + hearts : '—') + '</b><em>Space 留下的</em></div>' +
      '</div>' +
      '<div class="pnote"><div class="who"><i>' + d.persona.emoji + '</i>你是「' + esc(d.persona.name) + '」</div><p>' + esc(lines.join('')) + '</p>' +
        '<p class="best">想知道这个称号是怎么判断出来的？展开下面的研究者视角 ↓</p></div>' +
    '</div>';
  }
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