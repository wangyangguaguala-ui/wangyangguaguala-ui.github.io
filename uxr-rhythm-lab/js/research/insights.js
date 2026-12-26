/* insights.js — 结束后生成：关键指标、观察、被试行为画像、假设卡（观察 → 假设 → 实验设计 → 访谈追问）、可导出的摘要 */
(function (RP) {
  'use strict';
  const U = RP.util;
  const I = RP.insights = {};
  const hitRate = (a) => (a.length ? a.filter((j) => j.grade !== 'miss').length / a.length : NaN);
  const meanAbs = (a) => { const h = a.filter((j) => j.grade !== 'miss' && j.err != null).map((j) => Math.abs(j.err)); return h.length ? U.mean(h) : NaN; };
  const pct = (x) => U.pct(x, 0), ms = (x, s) => U.ms(x, s);
  const num = (x) => (x == null || isNaN(x) ? null : x);

  const PERSONAS = {
    pilot: { emoji: '🧪', name: '预实验样本 · Pilot', desc: '数据还不够画像。完整玩一次 100 秒实验，画像会可信得多。这也是用研里“先做预实验”的好习惯。' },
    tunnel: { emoji: '🎧', name: '单通道沉浸型 · Tunnel Diver', desc: '节奏主任务很稳，但意图提示一出现，两条线总有一条掉线。注意力像隧道一样集中，提示设计要考虑换个通道（听觉 / 触觉）。' },
    feeler: { emoji: '💗', name: '情绪共鸣型 · Feeler', desc: '音乐情绪会明显“启动”你的判断：提示和氛围一致时反应很快，冲突时会犹豫。你对音画氛围很敏感。' },
    habit: { emoji: '🔁', name: '惯性节拍型 · Habit Keeper', desc: '节拍一旦建立，你会牢牢守住它，这是优势。但遇到没有预告的切换，你会在 2 秒内集中失误。过渡提示对这类玩家最有价值。' },
    conductor: { emoji: '🎼', name: '多线程指挥家 · Conductor', desc: '节奏校准和意图判断两条线都很稳。这类玩家能接受更高的信息密度，也可以作为难度上限的参考样本。' },
    anticipator: { emoji: '⏩', name: '预判先行型 · Anticipator', desc: '你习惯提前一点按键，说明在靠内部预期而不是外部线索打拍。熟悉段落里这是优势，遇到反拍和切换时容易被惯性带偏。' },
    explorer: { emoji: '🧭', name: '探索试探型 · Explorer', desc: '空按比较多：你在用按键“试探”节奏和系统反馈。这可能是探索，也可能是用动作缓解不确定感，访谈里值得追问。' },
    adapter: { emoji: '🌱', name: '稳步适应型 · Adapter', desc: '没有特别极端的模式，表现随段落平稳变化，是很好的“基线样本”，适合拿来和极端用户做对比访谈。' }
  };

  I.build = function () {
    const M = RP.metrics, S = RP.seq, D = RP.dual, cfg = RP.config, C = cfg.candidate;
    const J = M.judges.slice(), n = J.length, hits = J.filter((j) => j.grade !== 'miss');
    const grades = { perfect: 0, great: 0, good: 0, miss: 0 }; J.forEach((j) => { grades[j.grade]++; });
    const dur = M.playTime, acc = hitRate(J), mabs = meanAbs(J), bias = hits.length ? U.mean(hits.map((j) => j.err)) : NaN;

    const postC = J.filter((j) => j.sinceSwitch != null && j.sinceSwitch < 2 && j.cued === true);
    const postU = J.filter((j) => j.sinceSwitch != null && j.sinceSwitch < 2 && j.cued === false);
    const base = J.filter((j) => j.sinceSwitch == null || j.sinceSwitch >= 2);
    const missC = 1 - hitRate(postC), missU = 1 - hitRate(postU), missB = 1 - hitRate(base);
    const inP = J.filter((j) => j.inPrompt), outP = J.filter((j) => !j.inPrompt);
    const dualCost = inP.length >= 5 && outP.length >= 5 ? hitRate(outP) - hitRate(inP) : NaN;

    const PR = D.history.slice(), pc = PR.filter((p) => p.outcome === 'correct');
    const promptAcc = PR.length ? pc.length / PR.length : NaN;
    const rtCon = pc.filter((p) => p.congruent).map((p) => p.rt), rtInc = pc.filter((p) => !p.congruent).map((p) => p.rt);
    const congEff = rtCon.length && rtInc.length ? U.mean(rtInc) - U.mean(rtCon) : NaN;
    const rtAll = pc.length ? U.mean(pc.map((p) => p.rt)) : NaN;
    const byIntent = {};
    D.KEYS.forEach((k) => { const a = PR.filter((p) => p.intent === k), c = a.filter((p) => p.outcome === 'correct'); byIntent[k] = { n: a.length, acc: a.length ? c.length / a.length : NaN, rt: c.length ? U.mean(c.map((p) => p.rt)) : NaN }; });
    const timeouts = PR.filter((p) => p.outcome === 'timeout').length;

    const offJ = J.filter((j) => j.offbeat), onJ = J.filter((j) => !j.offbeat);
    const offR = M.recal.filter((r) => r.type === 'offbeat');
    const recalNotes = offR.length ? offR[0].notes : undefined;
    let habit = null;
    const segStyles = (S.protocol || []).map((s) => s.style);
    for (let i = 0; i < segStyles.length && !habit; i++) for (let k = i + 1; k < segStyles.length && !habit; k++) {
      if (segStyles[i] !== segStyles[k]) continue;
      const a = J.filter((j) => j.seg === i), b = J.filter((j) => j.seg === k);
      if (a.length >= 6 && b.length >= 6) habit = { style: S.styles[segStyles[i]].name, first: hitRate(a), again: hitRate(b) };
    }
    let fat = null;
    if (n >= 24) { const T = J[n - 1].t; const f = J.filter((j) => j.t < T / 3), l = J.filter((j) => j.t >= 2 * T / 3); if (f.length >= 6 && l.length >= 6) fat = { first: hitRate(f), last: hitRate(l) }; }
    const bins = [[0, 0.35, '低'], [0.35, 0.6, '中'], [0.6, 1.01, '高']].map((b) => { const x = J.filter((j) => j.load >= b[0] && j.load < b[1]); return { label: b[2], n: x.length, acc: hitRate(x) }; });
    const byStyle = Object.keys(S.styles).map((id) => { const x = J.filter((j) => j.style === id); return { id: id, name: S.styles[id].name, n: x.length, acc: hitRate(x), abs: meanAbs(x) }; }).filter((s) => s.n);
    const strayRate = dur > 5 ? M.strays.length / (dur / 60) : 0;
    const flowAvg = M.flowN ? M.flowSum / M.flowN : M.flow;
    const causes = Object.keys(M.CAUSES).map((k) => ({ key: k, label: M.CAUSES[k], n: M.causeCount[k] || 0 })).filter((c) => c.n).sort((a, b) => b.n - a.n);

    // ---------- 特质雷达 ----------
    const postAll = postC.concat(postU);
    const traits = [
      ['节奏稳定', isNaN(M.timing) ? 0.3 : M.timing / 100],
      ['切换适应', postAll.length ? hitRate(postAll) : 0.5],
      ['多任务', isNaN(promptAcc) ? 0.4 : U.clamp(promptAcc - Math.max(0, num(dualCost) || 0) * 1.5, 0, 1)],
      ['情绪敏感', isNaN(congEff) ? 0.4 : U.clamp(0.3 + congEff / 0.4, 0, 1)],
      ['抗疲劳', fat ? U.clamp(0.6 + (fat.last - fat.first) * 2.5, 0, 1) : 0.5],
      ['克制', 1 - U.clamp(strayRate / 30, 0, 1)]
    ];

    // 未出现过双任务时，不给缺失的多任务表现虚构分数。
    if (!PR.length) traits.splice(2,2,['命中比例',n ? acc : 0],['连击占比',n ? M.maxCombo/n : 0]);

    // ---------- 画像 ----------
    let pk = 'adapter';
    if (n < 12) pk = 'pilot';
    else if (!isNaN(dualCost) && dualCost > 0.18 && !(promptAcc >= 0.6)) pk = 'tunnel';
    else if (!isNaN(congEff) && congEff > 0.15) pk = 'feeler';
    else if (postU.length >= 3 && missU - (isNaN(missB) ? 0 : missB) > 0.2) pk = 'habit';
    else if (M.timing > 75 && promptAcc >= 0.75) pk = 'conductor';
    else if (bias < -0.022) pk = 'anticipator';
    else if (strayRate > 18) pk = 'explorer';
    const persona = Object.assign({ key: pk }, PERSONAS[pk]);

    // ---------- 假设卡 ----------
    const cards = [];
    const evid = (k) => (k >= 12 ? '证据：中（单被试 · ' + k + ' 个试次）' : '证据：低（' + k + ' 个试次）');
    const refMiss = !isNaN(missC) ? missC : missB;
    if (postU.length >= 3 && !isNaN(missU) && (missU - (isNaN(refMiss) ? 0 : refMiss) >= 0.12 || missU >= 0.3)) cards.push({
      key: 'switch', s: 0.9 + missU, color: '#ffb36b', title: '风格切换缺少过渡提示',
      obs: '无提示切换后 2 秒失误率 ' + pct(missU) + '（有提示 ' + pct(missC) + '，切换外基线 ' + pct(missB) + '）。',
      hyp: '风格切换缺少过渡提示：玩家还在沿用旧 BPM 的内部节拍（习惯 / 预期驱动），重校准被推迟了。',
      exp: '单因素被试内 A/B，三水平：无提示 / 1 小节视听倒数 / 节拍器预听。因变量看切换后 2 秒失误率、重校准音符数和主观“被打断感”（7 点量表）。拉丁方平衡顺序，n ≈ 12–16，用重复测量 ANOVA 或混合效应模型分析。',
      probe: '切换那一刻你注意到了什么？你是靠听还是靠看重新找到拍子的？',
      design: '切换前 1 小节给出视听双通道倒数；或者保留 hi-hat 做节拍锚点，平滑过渡。', ev: evid(postU.length + postC.length)
    });
    if (!isNaN(dualCost) && inP.length >= 8 && outP.length >= 12 && dualCost >= 0.08) cards.push({
      key: 'dual', s: 0.75 + dualCost, color: '#8fd3ff', title: '意图提示占用了视觉注意',
      obs: '提示出现期间命中率 ' + pct(hitRate(inP)) + '，其余时间 ' + pct(hitRate(outP)) + '，双任务代价 ' + pct(dualCost) + '。',
      hyp: '提示和音符抢的是同一个视觉通道（Wickens 多资源理论），所以主任务掉线。',
      exp: '自变量：提示模态（视觉 / 听觉 / 视听，可在“实验条件”里切换）。因变量：双任务代价、提示反应时、NASA-TLX。被试内设计，n ≈ 12。',
      probe: '提示出现时你的眼睛先看哪里？有没有“顾此失彼”的感觉？',
      design: '把意图提示移到听觉通道或屏幕边缘的余光区，音符区保持干净。', ev: evid(inP.length)
    });
    if (rtCon.length >= 2 && rtInc.length >= 2 && congEff >= 0.08) cards.push({
      key: 'stroop', s: 0.7 + congEff, color: '#ff9bd6', title: '情绪一致性影响意图识别',
      obs: '冲突提示的平均反应时比一致提示慢 ' + Math.round(congEff * 1000) + 'ms（一致 ' + ms(U.mean(rtCon)) + ' / 冲突 ' + ms(U.mean(rtInc)) + '）。',
      hyp: '音乐情绪先“启动”了对应的意图，提示和氛围冲突时需要额外抑制，类似 Stroop 效应。',
      exp: '2（音乐情绪：舒缓 / 激昂）× 3（提示意图）被试内设计，因变量是反应时和正确率；加一组中性音乐作为对照，排除“激昂本身更好认”的解释。',
      probe: '“温柔”应援出现在很燃的段落里时，你脑子里在想什么？',
      design: '游戏里的情绪化提示（任务、NPC 台词）要和 BGM 情绪对齐；需要冲突时就给更长的反应时间。', ev: evid(rtCon.length + rtInc.length)
    });
    if (offJ.length >= 6 && ((recalNotes != null && recalNotes >= 4) || recalNotes === null || hitRate(onJ) - hitRate(offJ) >= 0.15)) cards.push({
      key: 'offbeat', s: 0.65, color: '#ffd36e', title: '反拍段缺少节拍锚点',
      obs: '反拍段命中率 ' + pct(hitRate(offJ)) + '，正拍 ' + pct(hitRate(onJ)) + '；' + (recalNotes ? '第 ' + recalNotes + ' 个音符才重新稳定。' : '整段都没有稳定下来。'),
      hyp: '玩家被强拍习惯牵引（偏早），反拍段又缺少可以依附的节拍锚点。',
      exp: '自变量：反拍段开头有没有 hi-hat 预示，音符有没有异形标记。因变量：重校准音符数、反拍段偏差分布。可以先做 5 人走查式可用性测试，再做定量。',
      probe: '反拍段刚开始时，你觉得是自己出错了，还是谱面“怪”？',
      design: '反拍段前 1 小节先引入反拍 hi-hat，让玩家先“听到”再“打到”。', ev: evid(offJ.length)
    });
    if (hits.length >= 16 && Math.abs(bias) >= 0.02) cards.push({
      key: 'bias', s: 0.55 + Math.abs(bias) * 4, color: '#7fd0ff', title: bias < 0 ? '预期驱动的系统性偏早' : '反应驱动的系统性偏晚',
      obs: '命中的平均偏差为 ' + ms(bias, true) + '（n = ' + hits.length + '）。',
      hyp: bias < 0 ? '玩家靠内部节拍预期按键，而不是等视听线索，属于习惯性的预期驱动。' : '玩家在等视觉线索出现才反应；也可能是设备的音频延迟没有校准。',
      exp: '先排除设备因素：用 [ ] 键做个人延迟校准，比较校准前后的偏差；再操纵视觉提前量（音符速度），看偏差会不会跟着变。',
      probe: '你是“听”着按，还是“看”着按？',
      design: '加一个 10 秒的首次校准流程；判定反馈显示偏早 / 偏晚的方向，而不只是一个 Miss。', ev: evid(hits.length)
    });
    if (fat && fat.first - fat.last >= 0.1) cards.push({
      key: 'fatigue', s: 0.5 + (fat.first - fat.last), color: '#b79bff', title: '后段注意衰减',
      obs: '前 1/3 命中率 ' + pct(fat.first) + ' → 后 1/3 ' + pct(fat.last) + '。',
      hyp: '持续的高负荷耗尽了注意资源，或者新奇感消退了。',
      exp: '用拉丁方随机化段落顺序，把“位置效应”和“段落难度”分开；在中段插入 8 秒低密度“呼吸段”作对照。',
      probe: '你从哪一段开始觉得累？是手累还是脑子累？',
      design: '难度曲线要有张有弛，高负荷段之后接一个低密度的恢复段。', ev: evid(n)
    });
    if (habit && Math.abs(habit.again - habit.first) >= 0.08) {
      const up = habit.again > habit.first;
      cards.push({
        key: 'habit', s: 0.45, color: '#8cf5b0', title: up ? '固定编排可以被习得' : '复现没有带来提升',
        obs: habit.style + ' 首次命中率 ' + pct(habit.first) + ' → 复现 ' + pct(habit.again) + '。',
        hyp: up ? '谱面是确定的，玩家在形成程序性记忆（练习效应），而不只是临场反应。' : '疲劳或前一段的反拍干扰（负迁移）抵消了练习效应。',
        exp: '复现段改用“同风格、新谱面”作对照，拆开“风格熟悉”和“谱面记忆”两种解释。',
        probe: '第二次听到这首的时候，有没有“我知道接下来是什么”的感觉？',
        design: up ? '回流和重复关卡可以给“熟悉度奖励”；新内容要控制首次难度。' : '复现前安排一个缓冲段，减少负迁移。', ev: '证据：低（单次复现对比）'
      });
    }
    if (M.saved >= 3) cards.push({
      key: 'tolerance', s: 0.4, color: '#7ef0c3', title: '自适应容错在“暗中”保护心流',
      obs: '高负荷时放宽的判定窗口救回了 ' + M.saved + ' 次命中。',
      hyp: '在负荷高峰放宽判定，可以减少挫败、保住心流，而且玩家不一定察觉得到。',
      exp: 'A/B：自适应容错开 / 关（“实验条件”里可切换）。因变量：心流值、主观公平感、“游戏在帮我”的察觉率；事后访谈问一句“你觉得判定严格吗？”。',
      probe: '你觉得哪一段的判定比较“宽容”？',
      design: '容错可以做，但要避免被察觉成“放水”，否则会伤害成就感。', ev: evid(M.saved)
    });
    if (strayRate >= 18) cards.push({
      key: 'stray', s: 0.35, color: '#ff9bd6', title: '空按频繁：试探还是焦虑？',
      obs: '平均每分钟空按 ' + strayRate.toFixed(0) + ' 次。',
      hyp: '玩家用按键填补不确定感，可能是在探索系统，也可能是焦虑的外显。',
      exp: '把空按与负荷曲线、失误时刻做时间对齐分析，再在访谈中用录像刺激回忆区分两种动机。',
      probe: '那些没有音符时的按键，你是在“试”什么吗？',
      design: '给空按也设计轻量的正反馈（音色变化），把焦虑转成表达。', ev: evid(M.strays.length)
    });
    cards.sort((a, b) => b.s - a.s);
    const top = cards.slice(0, 3);
    if (!S.challenge && n && !RP.game.hadBot) {
      const first = hits.length ? '首次命中在第 ' + hits[0].t.toFixed(1) + ' 秒。' : '本局没有命中记录。';
      top.unshift({
        key:'opening', color:'#ffcc98', title:'什么让人想加入演奏？',
        obs:first + '主动标记 ' + M.marks.length + ' 次。玩家选择了' + (S.arrangement==='solo' ? '钢琴独奏' : '钢琴与弦乐') + '。',
        hyp:'开场的旋律和音色可能影响跟奏意愿。只听不按也可能是主动选择。',
        exp:'固定音量、速度和谱面，随机平衡两版编曲的播放顺序。比较主动再玩意愿，结合首次跟奏和访谈解释差异。',
        probe:M.marks.length ? '你在 ' + U.fmtTime(M.marks[0].t) + ' 留了标记。那一刻吸引你的是什么？' : '开头你更想听一会儿，还是马上弹？当时有什么让你犹豫？',
        design:'结合访谈决定是否延长试听或提前展示琴键。', ev:'访谈线索 · 单局自选'
      });
      top.splice(3);
    }
    if (top.length < 3) top.push({
      key: 'pilot', s: 0, color: '#bcaedc', title: '数据不足 → 先做预实验',
      obs: '本轮记录了 ' + n + ' 个音符。单局表现只能作为后续访谈的线索。',
      hyp: '目前的模式可能只是噪声；预实验的目的，是检验任务难度和指标本身是否灵敏。',
      exp: '先比较新手与熟悉音游的玩家在开场和首次加速时的表现，结合回访判断难度是否合适。',
      probe: '刚才哪个部分让你最困惑？',
      design: '在正式研究前，先用 3–5 名被试跑预实验来校准任务难度。', ev: '证据：不足'
    });
    top.push({
      key: 'confound', s: -1, color: '#9fb8ff', title: '混淆变量提醒：风格 ≠ 单一自变量',
      obs: byStyle.length ? byStyle.map((s) => s.name + ' ' + pct(s.acc)).join(' · ') : '各风格的命中率会显示在这里。',
      hyp: '风格同时改变了 BPM、鼓点密度、调式和色彩，表现差异没法归因到其中任何一个。',
      exp: '拆成单因素实验：固定风格只改 BPM；或者固定 BPM 只换色板（检验“色彩影响”）。每个因素 3 个水平，被试内设计。',
      probe: '你觉得哪种风格“难”？难在快，还是难在不熟？',
      design: '做设计决策前，先确认到底是哪个因素在起作用。', ev: '方法论提醒'
    });

    // ---------- 观察 ----------
    const findings = ['<b>解读提示</b>　心流与负荷是根据游戏事件估算的指标，情绪和失误原因需要结合访谈确认。'];
    if (RP.game.hadBot) findings.push('<b>含模拟操作</b>　仅供演示，不纳入真实玩家分析。');
    if (n) findings.push('<b>主任务</b>：' + n + ' 个音符，命中率 ' + pct(acc) + '（Perfect ' + grades.perfect + ' / Great ' + grades.great + ' / Good ' + grades.good + ' / Miss ' + grades.miss + '），平均偏差 ' + ms(mabs) + '，系统偏差 ' + ms(bias, true) + '。');
    findings.push('<b>心流</b>：平均 ' + Math.round(flowAvg) + '，峰值 ' + Math.round(M.peakFlow) + '，在心流区（≥70）停留 ' + M.flowTime.toFixed(1) + ' 秒' + (dur ? '（占 ' + pct(M.flowTime / dur) + '）' : '') + '。');
    if (postAll.length) findings.push('<b>风格切换</b>：切换后 2 秒失误率，无提示 ' + pct(missU) + ' / 有提示 ' + pct(missC) + '，基线 ' + pct(missB) + '。');
    if (!isNaN(dualCost)) findings.push('<b>双任务</b>：提示期间命中率 ' + pct(hitRate(inP)) + '，其余时间 ' + pct(hitRate(outP)) + '。');
    if (PR.length) findings.push('<b>意图回应</b>：' + PR.length + ' 次提示，正确率 ' + pct(promptAcc) + '，平均 RT ' + ms(rtAll) + '，超时 ' + timeouts + ' 次；一致 / 冲突 RT：' + ms(U.mean(rtCon)) + ' / ' + ms(U.mean(rtInc)) + '。');
    if (offJ.length) findings.push('<b>反拍段</b>：命中率 ' + pct(hitRate(offJ)) + '（正拍 ' + pct(hitRate(onJ)) + '），重校准：' + (recalNotes ? '第 ' + recalNotes + ' 个音符' : '未完成') + '。');
    if (causes.length) findings.push('<b>失误归因</b>：' + causes.slice(0, 3).map((c) => c.label + ' ' + c.n).join('，') + '。');
    if (bins.some((b) => b.n)) findings.push('<b>负荷分层</b>：' + bins.filter((b) => b.n).map((b) => b.label + '负荷 ' + pct(b.acc) + '（n=' + b.n + '）').join('，') + '。');
    if (M.marks.length) findings.push('<b>自我标记时刻</b>：' + M.marks.slice(0, 6).map((m) => U.fmtTime(m.t) + (m.sinceSwitch != null && m.sinceSwitch < 3 ? '（切换后 ' + m.sinceSwitch.toFixed(1) + 's）' : m.inPrompt ? '（提示中）' : '')).join('、') + '。这是事后访谈的锚点。');
    if (M.spontaneous.length) findings.push('<b>自发意图表达</b>：没有提示时也主动按了 ' + M.spontaneous.length + ' 次意图键，可以追问当时的操作意图。');

    const kpis = [
      { k: 'Flow 心流', v: Math.round(flowAvg), sub: '峰值 ' + Math.round(M.peakFlow) + ' · 心流区 ' + M.flowTime.toFixed(0) + 's' },
      { k: 'Timing 校准', v: isNaN(M.timing) ? '—' : Math.round(M.timing), sub: '偏差 ' + ms(bias, true) },
      { k: 'Insight 洞察', v: Math.round(M.insight), sub: '研究线索 ' + M.clues.length + ' 条' },
      { k: '命中率', v: pct(acc), sub: '最高连击 ' + M.maxCombo },
      { k: '意图正确率', v: pct(promptAcc), sub: 'RT ' + ms(rtAll) },
      { k: '切换后失误', v: pct(missU), sub: '无提示 · 有提示 ' + pct(missC) },
      { k: '双任务代价', v: isNaN(dualCost) ? '—' : pct(dualCost), sub: '提示期间命中率下降' },
      { k: '自我标记', v: M.marks.length, sub: '空按 ' + M.strays.length + ' 次' }
    ];

    const condition = (S.challenge ? '双任务' : '轻松跟奏') + ' · ' + (S.arrangement === 'solo' ? '钢琴独奏' : '钢琴与弦乐');
    const meta = {
      name: C.name, role: C.role, when: new Date().toLocaleString('zh-CN', { hour12: false }),
      mode: (({ session: '100 秒演出', free: '自由点歌' })[M.mode] || '—') + ' · ' + condition, bot: !!RP.game.hadBot, dur: dur, partial: M.active,
      settings: Object.assign({}, S.initialSettings || RP.settings), tier: RP.perf.tier
    };
    const data = { meta: meta, persona: persona, traits: traits, kpis: kpis, findings: findings, cards: top, byIntent: byIntent, byStyle: byStyle, causes: causes, grades: grades, flowAvg: flowAvg };
    data.md = toMarkdown(data);
    return data;
  };

  function strip(h) { return String(h).replace(/<b>/g, '**').replace(/<\/b>/g, '**').replace(/<[^>]+>/g, ''); }
  function toMarkdown(d) {
    const C = RP.config.candidate, L = [];
    L.push('# 本次试玩洞察摘要 · UXR Rhythm Lab');
    L.push('');
    if (!C.name.startsWith('[')) L.push('> 候选人：' + C.name + ' ｜ 目标岗位：' + C.role);
    L.push('> 生成时间：' + d.meta.when + ' ｜ 模式：' + d.meta.mode + (d.meta.bot ? '（模拟被试）' : '') + ' ｜ 时长：' + U.fmtTime(d.meta.dur) + (d.meta.partial ? ' ｜ 中途生成' : ''));
    L.push('');
    L.push('## 被试行为画像');
    L.push('**' + d.persona.emoji + ' ' + d.persona.name + '**：' + d.persona.desc);
    L.push('');
    L.push('特质：' + d.traits.map((t) => t[0] + ' ' + Math.round(t[1] * 100)).join(' · '));
    L.push('');
    L.push('## 关键指标');
    L.push('| 指标 | 数值 | 说明 |');
    L.push('|---|---|---|');
    d.kpis.forEach((k) => L.push('| ' + k.k + ' | ' + k.v + ' | ' + k.sub + ' |'));
    L.push('');
    L.push('## 观察');
    d.findings.forEach((f) => L.push('- ' + strip(f)));
    L.push('');
    L.push('## 假设卡（观察 → 假设 → 实验设计 → 访谈追问）');
    d.cards.forEach((c, i) => {
      L.push('### ' + (i + 1) + '. ' + c.title + '（' + c.ev + '）');
      L.push('- **观察**：' + c.obs);
      L.push('- **假设**：' + c.hyp);
      L.push('- **实验设计**：' + c.exp);
      L.push('- **访谈追问**：' + c.probe);
      L.push('- **设计建议**：' + c.design);
      L.push('');
    });
    L.push('## 研究局限');
    L.push(RP.config.limits);
    L.push('');
    for (const contact of Object.values(C.contact)) {
      if (contact && !contact.startsWith('[')) L.push(contact);
    }
    L.push('_由 UXR Rhythm Lab 自动生成：行为数据只用来提出假设，结论需要访谈和实验验证。_');
    return L.join('\n');
  }

  I.rawJSON = function () {
    const M = RP.metrics;
    const step = Math.max(1, Math.floor(M.series.length / 600));
    return JSON.stringify({
      generator: 'UXR Rhythm Lab', version: 1, candidate: RP.config.candidate.name, generatedAt: new Date().toISOString(),
      mode: M.mode, bot: !!RP.game.hadBot, challenge: !!RP.seq.challenge, settings: RP.seq.initialSettings || RP.settings, durationSec: +M.playTime.toFixed(2),
      switches: RP.seq.switches.map((s) => Object.assign({}, s, { t: +(s.t - M.t0).toFixed(3) })),
      prompts: RP.dual.history.map((p) => ({ intent: p.intent, congruent: p.congruent, modality: p.modality, outcome: p.outcome, rt: p.rt, given: p.given, via: p.via, shownAt: p.shownAt != null ? +(p.shownAt - M.t0).toFixed(3) : null })),
      judges: M.judges.map((j) => Object.assign({}, j, { at: undefined })), strays: M.strays, marks: M.marks, clues: M.clues, spontaneous: M.spontaneous,
      recalibration: M.recal, series: M.series.filter((_, i) => i % step === 0)
    }, null, 2);
  };
})(window.RP = window.RP || {});