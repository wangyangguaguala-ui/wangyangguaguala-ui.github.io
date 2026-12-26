/* panels.js — 首屏、折叠抽屉（档案 / 项目 / 方法论 / 实验条件）、导览模式、快捷键帮助 */
(function (RP) {
  'use strict';
  const U = RP.util, esc = U.esc, $ = U.el;
  const PN = RP.panels = { drawerOpen: false, guide: false };

  PN.init = function () {
    const C = RP.config.candidate;
    $('brandName').textContent = '阳呱呱'; $('introName').textContent = C.name; $('introTagline').textContent = C.tagline;
    document.title = '星光合奏夜 · 阳呱呱 Rhythm Lab';
    renderProfile(); renderProjects(); renderMethods(); renderLab(); renderHelp();
    Array.prototype.forEach.call(document.querySelectorAll('.tabs button'), (b) => b.addEventListener('click', () => PN.tab(b.dataset.tab)));
    $('btnDrawer').onclick = () => PN.drawerOpen ? PN.toggleDrawer(false) : PN.tab('methods');
    $('btnDrawerClose').onclick = () => PN.toggleDrawer(false);
    $('btnIntroDrawer').onclick = () => PN.tab('methods');
    $('btnGuide').onclick = () => PN.toggleGuide();
    $('btnIntroGuide').onclick = () => PN.toggleGuide(true);
    $('btnGuideClose').onclick = () => PN.toggleGuide(false);
    $('btnHelpClose').onclick = () => PN.help(false);
    $('help').addEventListener('click', (e) => { if (e.target.id === 'help') PN.help(false); });
  };
  PN.toggleDrawer = function (v) {
    PN.drawerOpen = v == null ? !PN.drawerOpen : !!v;
    document.body.classList.toggle('drawer-open', PN.drawerOpen);
    $('drawer').setAttribute('aria-hidden', String(!PN.drawerOpen));
  };
  PN.tab = function (t) {
    Array.prototype.forEach.call(document.querySelectorAll('.tabs button'), (b) => b.classList.toggle('on', b.dataset.tab === t));
    Array.prototype.forEach.call(document.querySelectorAll('.pane'), (p) => p.classList.toggle('on', p.dataset.pane === t));
    if (!PN.drawerOpen) PN.toggleDrawer(true);
  };
  PN.toggleGuide = function (v) {
    PN.guide = v == null ? !PN.guide : !!v;
    document.body.classList.toggle('guide', PN.guide);
    if (PN.guide && RP.settings.view !== 'lab') RP.game.setView('lab', true);   // 导览需要看到研究指标
    $('guidePanel').hidden = !PN.guide;
  };
  PN.help = function (v) { $('help').hidden = !v; };
  PN.hideIntro = function () { document.body.classList.add('intro-hidden'); };
  PN.showIntro = function () { document.body.classList.remove('intro-hidden'); document.body.classList.add('is-idle'); RP.stage.resize(); };

  function tags(a) { return a.map((t) => '<span class="tag">' + esc(t) + '</span>').join(''); }
  function contact() { const c = RP.config.candidate.contact; return '<div class="contact"><span>✉️ ' + esc(c.email) + '</span><span>🐙 ' + esc(c.github) + '</span><span>🔗 ' + esc(c.portfolio) + '</span></div>'; }

  function renderProfile() {
    const C = RP.config.candidate;
    $('paneProfile').innerHTML =
      '<h3>' + esc(C.name) + '</h3><p class="role">🎯 ' + esc(C.role) + '</p><p>' + esc(C.tagline) + '</p>' +
      '<dl class="kv"><dt>教育</dt><dd>' + esc(C.education) + '</dd><dt>时间</dt><dd>' + esc(C.availability) + '</dd><dt>音乐</dt><dd>' + esc(C.music) + '</dd></dl>' +
      '<h4>为什么是「音乐 × 用研」</h4><p>' + esc(C.why) + '</p>' +
      '<h4>方法关键词</h4><div>' + tags(C.keywords) + '</div>' +
      '<h4>工具</h4><div>' + tags(C.tools) + '</div>' +
      '<h4>这个作品本身就是一份研究</h4><p>玩家看到的是一场轻松的演出；切到研究者视角（V），每一秒都是一个试次。左侧指标是构念的操作化，结束时生成的“假设卡”，就是我做研究时的思考路径：先看数据，再提假设，然后设计实验和访谈去验证。</p>' +
      '<h4>联系</h4>' + contact();
  }
  function renderProjects() {
    $('paneProjects').innerHTML = '<p>下面是 1–2 个代表性项目（示例占位，请在 <code>js/config.js</code> 替换为你的真实项目）。</p><br>' +
      RP.config.projects.map((p) =>
        '<div class="card"><h5>' + esc(p.title) + ' <span class="tag">' + esc(p.badge || '') + '</span></h5><div>' + tags(p.tags) + '</div>' +
        '<p><b>研究问题：</b>' + esc(p.question) + '</p><p class="finding">' + esc(p.finding) + '</p>' +
        '<details class="fold"><summary>展开方法 · 样本 · 影响 · 反思</summary><dl><dt>方法</dt><dd>' + esc(p.method) + '</dd><dt>样本</dt><dd>' + esc(p.sample) + '</dd><dt>影响</dt><dd>' + esc(p.impact) + '</dd><dt>反思</dt><dd>' + esc(p.reflection) + '</dd></dl></details></div>'
      ).join('');
  }
  function renderMethods() {
    const cfg = RP.config;
    $('paneMethods').innerHTML =
      '<h3>实验方法论</h3><p>钢琴独奏和弦乐合奏，哪一种更能让新玩家愿意继续弹？先看首次命中和主动标记的片段，再请玩家回忆当时听到了什么、为什么想参与。</p>' +
      '<h4>混合研究流程</h4><div class="pipeline">' + cfg.pipeline.map((s, i) => (i ? '<em>→</em>' : '') + '<span>' + esc(s) + '</span>').join('') + '</div>' +
      '<h4>心理学构念 → 游戏操作化 → 指标 → 可迁移场景</h4><table class="maptable"><thead><tr><th>构念</th><th>操作化</th><th>指标</th><th>用研场景</th></tr></thead><tbody>' +
      cfg.methods.map((m) => '<tr><td title="' + esc(m.theory) + '">' + esc(m.construct) + '</td><td>' + esc(m.op) + '</td><td>' + esc(m.metric) + '</td><td>' + esc(m.scene) + '</td></tr>').join('') + '</tbody></table>' +
      '<h4>实验设计要点</h4><ul class="probes">' +
      '<li><b>被试内平衡</b>：5 次风格切换随机分配“有 / 无过渡提示”，每个人都是自己的对照组。</li>' +
      '<li><b>确定性刺激</b>：两版编曲在轻松跟奏下使用相同的音符和时间。双任务版单独分析。</li>' +
      '<li><b>一致 / 冲突</b>：研究者开场时，预计 60% 的意图提示与音乐情绪一致、40% 冲突，用来测类 Stroop 效应。</li>' +
      '<li><b>公平的计时</b>：用按键事件的时间戳映射到音频时钟，帧率高低不影响判定结果。</li>' +
      '<li><b>出声思维替代</b>：按 Space 标记“此刻有感觉”，事后访谈直接从这些锚点问起。</li></ul>' +
      '<h4>玩完之后我会这样访谈（关键事件法 CIT）</h4><ol class="probes">' + cfg.probes.map((q) => '<li>' + esc(q) + '</li>').join('') + '</ol>' +
      '<h4>研究局限</h4><p>' + esc(cfg.limits) + '</p>';
  }
  function renderLab() {
    const s = RP.settings;
    $('paneLab').innerHTML =
      '<h3>实验条件（可操纵的自变量）</h3><p>先固定玩法。若比较两版编曲，需平衡体验顺序，控制音量和练习效应。自主选曲只能反映本次选择。</p>' +
      '<div class="setting"><div><label for="setAdaptive">自适应容错</label><small>负荷高时放宽判定窗口（最多 +30%）</small></div><label class="switch"><input type="checkbox" id="setAdaptive"' + (s.adaptive ? ' checked' : '') + '><i></i></label></div>' +
      '<div class="setting"><div><label for="setCue">切换过渡提示</label><small>下一局生效</small></div><select id="setCue"><option value="balanced">随机平衡（被试内）</option><option value="always">总是提示</option><option value="never">从不提示</option></select></div>' +
      '<div class="setting"><div><label for="setModality">意图提示模态</label><small>下一次提示生效</small></div><select id="setModality"><option value="av">视觉 + 听觉</option><option value="visual">仅视觉</option><option value="audio">仅听觉</option></select></div>' +
      '<div class="setting"><div><label for="setOffset">个人延迟校准</label><small>也可以按 [ 和 ] 微调；正值表示你习惯按晚</small></div><div><input type="range" id="setOffset" min="-120" max="120" step="5"> <b id="setOffsetV" class="mono"></b></div></div>' +
      '<div class="setting"><div><label for="setVol">音量</label><small>M 静音 · - / = 调节</small></div><input type="range" id="setVol" min="0" max="100"></div>' +
      '<div class="setting"><div><label for="setTier">画质</label><small>自动：低于 42fps 自动降级</small></div><select id="setTier"><option value="auto">自动</option><option value="high">高</option><option value="mid">中</option><option value="low">低（省电 / 弱网）</option></select></div>' +
      '<p class="muted" id="perfInfo" style="margin-top:10px;font-size:12px"></p>';
    $('setCue').value = s.cueMode; $('setModality').value = s.modality;
    $('setTier').value = RP.perf.auto ? 'auto' : RP.perf.tier;
    PN.syncLab();
    $('setAdaptive').onchange = (e) => { s.adaptive = e.target.checked; RP.saveSettings(); RP.bus.emit('log', { kind: 'sys', text: '条件：自适应容错 ' + (s.adaptive ? '开' : '关') }); };
    $('setCue').onchange = (e) => { s.cueMode = e.target.value; RP.saveSettings(); };
    $('setModality').onchange = (e) => { s.modality = e.target.value; RP.saveSettings(); RP.bus.emit('log', { kind: 'sys', text: '条件：提示模态 → ' + e.target.selectedOptions[0].text }); };
    $('setOffset').oninput = (e) => { s.offset = +e.target.value; RP.saveSettings(); PN.syncLab(); };
    $('setVol').oninput = (e) => { s.volume = +e.target.value / 100; RP.audio.setVolume(s.volume); RP.saveSettings(); };
    $('setTier').onchange = (e) => {
      const v = e.target.value;
      if (v === 'auto') { RP.perf.auto = true; RP.perf.downgrades = 0; } else { RP.perf.auto = false; RP.perf.set(v); }
      U.store.set('tier', v); RP.bus.emit('tierMode', { mode: v });
    };
  }
  PN.syncLab = function () {
    const s = RP.settings;
    if ($('setOffset')) { $('setOffset').value = s.offset; $('setOffsetV').textContent = (s.offset > 0 ? '+' : '') + s.offset + 'ms'; }
    if ($('setVol')) $('setVol').value = Math.round(s.volume * 100);
    if ($('setTier')) $('setTier').value = RP.perf.auto ? 'auto' : RP.perf.tier;
  };
  function renderHelp() {
    const K = [
      ['D F J K / ← ↓ ↑ →', '四条轨道跟奏（也可以点击轨道底部）'],
      ['Q / W / E', '研究者开局时回应观众应援：温柔 / 专注 / 燃起'],
      ['D+F / F+J / J+K', '用和弦回应同样的三种应援'],
      ['Space', '开始 100 秒演出；演出中按下 = 留一个 💗 心动时刻'],
      ['A', '自动演示（演出中按下 = 接管 / 交还）'],
      ['0', '自由点歌；之后用 1–5 换歌'],
      ['V', '玩家视角 ⇄ 研究者视角（实时研究指标、音频可视化、研究日志）'],
      ['R', '演出回顾 + 洞察报告（不打断音乐）'],
      ['P / G / H', '关于我 / 面试官 2 分钟导览 / 本帮助'],
      ['[ ]', '个人延迟校准 ±5ms'],
      ['M  ·  - =', '静音 · 音量'],
      ['L', '画质：自动 → 高 → 中 → 低'],
      ['Esc', '关闭面板；没有面板时结束本局并出报告'],
      ['鼠标拖拽 / 滚轮 / 双击', '旋转镜头 / 缩放 / 复位；角色的目光会跟随鼠标']
    ];
    $('helpBody').innerHTML = '<dl class="keys">' + K.map((k) => '<dt><kbd>' + esc(k[0]) + '</kbd></dt><dd>' + esc(k[1]) + '</dd>').join('') + '</dl>';
  }
})(window.RP = window.RP || {});