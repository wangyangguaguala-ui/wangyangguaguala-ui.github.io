/* ============================================================================
 * config.js — 所有「可替换内容」与实验参数都集中在这里
 * ----------------------------------------------------------------------------
 *  姓名/昵称：[你的名字]
 *  目标岗位：用户研究实习生（偏定性访谈/混合研究/游戏或泛娱乐产品）
 *  代表性项目/观察：[填入 1-2 个你做过的调研或小实验结论]
 * ----------------------------------------------------------------------------
 *  改完保存，刷新页面即可；不需要构建工具。
 * ========================================================================== */
(function (RP) {
  'use strict';

  RP.config = {
    candidate: {
      name: '[你的名字]',                    // 姓名/昵称：[你的名字]
      role: '用户研究实习生（偏定性访谈 / 混合研究 / 游戏或泛娱乐产品）', // 目标岗位
      tagline: '把“玩家为什么这么做”变成可验证的假设，再把假设变成更好玩的体验。',
      education: '[学校 · 专业（如 心理学 / 人因工程 / 交互设计）· 年级]',
      availability: '[城市] · 可实习 [x] 个月 · 每周 [x] 天',
      music: '[你的音乐经历：如 合唱团 8 年 / 吉他 / 编曲 / 音游段位]',
      why: '音乐和游戏都在设计“预期”：什么时候满足它，什么时候打破它。我想研究的就是玩家的预期，是怎么被一点点建立起来、又是怎么被打破的。',
      keywords: ['半结构化访谈', '关键事件法 CIT', '可用性测试', '日记研究', '问卷与量表', '被试内实验 / A/B', '行为日志 × 访谈三角验证', '主题分析 / 亲和图'],
      tools: ['Figma', 'SPSS / R', 'Python (pandas)', 'Miro', '腾讯问卷', 'Dovetail / 飞书多维表'],
      contact: {
        email: '[your.email@example.com]',          // 邮箱占位符
        github: '[https://github.com/your-id]',     // GitHub 占位符
        portfolio: '[https://your-portfolio.link]'  // 作品集链接占位符
      }
    },

    // 代表性项目/观察：[填入 1-2 个你做过的调研或小实验结论]
    // 下面是“示例”写法，展示一张项目卡应该包含什么；请替换为你的真实项目。
    projects: [
      {
        title: '[项目一] 音游新手 7 日流失的归因访谈',
        badge: '示例 · 请替换',
        tags: ['定性访谈', '游戏', '归因理论'],
        question: '为什么新手集中在第 3 局前后流失？',
        method: '半结构化访谈 ×[8] + 录像刺激回忆（CIT 关键事件法）+ 埋点漏斗对照',
        sample: '[8] 名 7 日内流失玩家 + [4] 名留存玩家（对照）',
        finding: '[示例结论] 流失玩家把连续失败归因为“我手残”（内部、稳定），而不是“判定线看不清”（外部、可改）。比失败次数更能预测流失的，是玩家怎么解释失败。',
        impact: '[示例] 推动在第 2 次失败后显示“偏早 / 偏晚”的可视化反馈，让归因从“我不行”变成“我可以调”。',
        reflection: '玩家在访谈里会不自觉地美化自己的行为。改用回放录像做刺激回忆以后，回忆偏差明显少了。'
      },
      {
        title: '[项目二] 听歌 App 切歌过渡对“被打断感”的小实验',
        badge: '示例 · 请替换',
        tags: ['混合研究', '被试内实验', '情绪体验'],
        question: '切歌时有没有淡入淡出，会影响情绪的连贯性吗？',
        method: '2（过渡：有 / 无）× 2（风格跨度：近 / 远）被试内实验，拉丁方平衡；7 点量表 + 事后访谈',
        sample: 'n = [16]，每人 8 个试次',
        finding: '[示例结论] 风格跨度大的时候，没有过渡会让“被打断感”评分明显升高（[M = 5.1 vs 3.4]）。访谈里用户形容这种感觉“像被人突然叫醒”。',
        impact: '[示例] 本作品里“切风格有 / 无过渡提示”的实验设计，就是从这里来的。',
        reflection: '量表能告诉我“有多不舒服”，访谈才能告诉我“为什么不舒服”。两者缺一不可。'
      }
    ],

    // 心理学构念 → 游戏中的操作化 → 指标 → 可迁移的用研场景
    methods: [
      { construct: '认知负荷', theory: 'Sweller 认知负荷理论', op: '音符密度 + 双任务 + 切换余波 + 反拍', metric: '负荷 % · 双任务代价', scene: '新手引导信息量、HUD 复杂度' },
      { construct: '心流', theory: 'Csikszentmihalyi 挑战—技能平衡', op: '难度随段落变化，命中/失误更新', metric: 'Flow 值 · 心流时长占比', scene: '关卡难度曲线、匹配机制' },
      { construct: '唤醒 × 效价', theory: 'Russell 情绪环形模型', op: 'BPM、鼓点密度、调式、色温', metric: '环形图轨迹', scene: '音画情绪一致性、活动氛围评估' },
      { construct: '预期违背', theory: '预测编码 / 期望违背理论', op: '无预告切风格、BPM 跳变、反拍段', metric: '违背峰值 · 重校准音符数', scene: '版本更新、规则变化的可预期性' },
      { construct: '习惯与学习', theory: '练习效应 / 程序性记忆', op: '同一风格编排在后段复现', metric: '首次 vs 复现命中率', scene: '熟练度曲线、回流玩家体验' },
      { construct: '刺激—反应一致性', theory: 'Stroop / S-R 兼容性', op: '情绪提示与音乐情绪一致 / 冲突', metric: 'RT 差 · 正确率差', scene: '提示文案与氛围、反馈一致性' },
      { construct: '行为归因', theory: 'Weiner 归因理论', op: '失误按情境自动编码', metric: '归因分布', scene: '区分“玩家问题”与“设计问题”' }
    ],
    pipeline: ['行为数据（定量）', '异常 / 模式', '研究假设', '访谈追问（定性）', '实验验证', '设计建议'],
    probes: [
      '刚才切风格的那一下，你注意到了什么？你是靠听还是靠看来重新找拍子的？',
      '有没有哪一刻你觉得“这不是我的问题”？你当时希望游戏怎么提醒你？',
      '“温柔”应援和当时的音乐对得上吗？对不上的时候，你脑子里在想什么？',
      '你按 Space 标记的那几个时刻，分别发生了什么？',
      '如果要你把这 100 秒讲给朋友听，你会先讲哪一段？'
    ],
    limits: 'n = 1，结论只能当作“值得研究的假设”，不能推广到总体；风格同时改变了 BPM、密度和色彩，这几个变量是混在一起的；还可能有新奇效应和设备延迟的影响。',

    // 双通道意图提示（玩家看到的是“观众应援”）：键位 / 和弦 / 颜色
    intents: {
      soothe:  { label: '温柔', en: 'Soothe',  key: 'Q', chord: [0, 1], chordLabel: 'D+F', color: '#8fd3ff', icon: '🌙', cue: '观众想听温柔一点的' },
      focus:   { label: '专注', en: 'Focus',   key: 'W', chord: [1, 2], chordLabel: 'F+J', color: '#efe9ff', icon: '🎯', cue: '观众屏住呼吸，等你稳稳唱准' },
      release: { label: '燃起', en: 'Release', key: 'E', chord: [2, 3], chordLabel: 'J+K', color: '#ffa063', icon: '🔥', cue: '观众举起荧光棒，想一起嗨' }
    },

    // 四种音乐风格：BPM / 调式 / 鼓型 / 色板 / 编舞 / 情绪基调
    styles: {
      // 开场：温柔的电钢琴 + 黑胶底噪，鼓组一层层进来，先让人放松、想玩
      dawn: {
        id: 'dawn', name: '晨光序曲', en: 'Morning Prelude', bpm: 76, swing: 0.12, mood: 'soothe', valence: 0.45, arousal: 0.08,
        drumDensity: 0.2, density: 0.62, melDensity: 0.72, sixteenth: false, seed: 7, dance: 'sway', fill: false,
        root: 5, scale: [0, 2, 4, 5, 7, 9, 11], melRange: [65, 81],
        palette: { bg1: '#191334', bg2: '#4b3a70', accent: '#ffd29e', glow: '#ffb0cc', warm: '#ffe3b8' },
        chords: [
          { name: 'Fmaj7', q: 'maj', notes: [53, 57, 60, 64], bass: 41 },
          { name: 'Am7', q: 'min', notes: [55, 57, 60, 64], bass: 45 },
          { name: 'Dm9', q: 'min', notes: [53, 57, 60, 64], bass: 38 },
          { name: 'B♭maj7', q: 'maj', notes: [53, 57, 58, 62], bass: 46 }
        ],
        kick:  [.5, 0, 0, 0, 0, 0, 0, 0, 0, 0, .38, 0, 0, 0, 0, 0],
        snare: [0, 0, 0, 0, .55, 0, 0, 0, 0, 0, 0, 0, .55, 0, 0, 0], snareType: 'rim',
        hat:   [.16, 0, .1, 0, .16, 0, .1, .06, .16, 0, .1, 0, .16, 0, .1, 0],
        ohat: null,
        bass:  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        bassType: 'sine', bassLen: 10, leadType: 'keys', leadVol: 0.11, leadLen: 3.2, padType: 'soft', padVol: 0.075, vinyl: 0.05,
        build: { bass: 1, kick: 2, hat: 3, snare: 4 }
      },
      lofi: {
        id: 'lofi', name: 'Lo-fi 夜读', en: 'Lo-fi Night', bpm: 82, swing: 0.16, mood: 'soothe', valence: 0.2, arousal: 0.15,
        drumDensity: 0.3, density: 0.62, melDensity: 0.8, sixteenth: false, seed: 11, dance: 'sway', fill: false,
        root: 2, scale: [0, 2, 3, 5, 7, 9, 10], melRange: [64, 79],
        palette: { bg1: '#120e2a', bg2: '#2d2357', accent: '#9fb8ff', glow: '#7d7cff', warm: '#c9a7ff' },
        chords: [
          { name: 'Dm9', q: 'min', notes: [53, 57, 60, 64], bass: 38 },
          { name: 'G13', q: 'dom', notes: [53, 59, 64, 69], bass: 43 },
          { name: 'Cmaj9', q: 'maj', notes: [52, 55, 59, 62], bass: 36 },
          { name: 'Am9', q: 'min', notes: [60, 64, 67, 71], bass: 45 }
        ],
        kick:  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, .75, 0, 0, 0, 0, 0],
        snare: [0, 0, 0, 0, .8, 0, 0, 0, 0, 0, 0, 0, .8, 0, 0, 0],
        hat:   [.35, 0, .25, 0, .35, 0, .25, .15, .35, 0, .25, 0, .35, 0, .25, 0],
        ohat: null,
        bass:  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0],
        bassType: 'sine', bassLen: 6, leadType: 'keys', leadVol: 0.09, leadLen: 2.4, padType: 'warm', padVol: 0.08, vinyl: 0.04
      },
      citypop: {
        id: 'citypop', name: 'City Pop 霓虹', en: 'Neon City Pop', bpm: 104, swing: 0.05, mood: 'release', valence: 0.65, arousal: 0.5,
        drumDensity: 0.6, density: 0.74, melDensity: 0.95, sixteenth: true, seed: 23, dance: 'step', fill: true,
        root: 5, scale: [0, 2, 4, 5, 7, 9, 11], melRange: [65, 81],
        palette: { bg1: '#1d0f33', bg2: '#5e2363', accent: '#ff8fd0', glow: '#ffb36b', warm: '#ff9bb3' },
        chords: [
          { name: 'B♭maj7', q: 'maj', notes: [58, 62, 65, 69], bass: 34 },
          { name: 'Am7', q: 'min', notes: [57, 60, 64, 67], bass: 45 },
          { name: 'Gm7', q: 'min', notes: [55, 58, 62, 65], bass: 43 },
          { name: 'C7', q: 'dom', notes: [58, 60, 64, 67], bass: 36 }
        ],
        kick:  [1, 0, 0, 0, 0, 0, .7, 0, 1, 0, 0, 0, 0, 0, 0, 0],
        snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        hat:   [.4, .15, .4, .15, .4, .15, .4, .15, .4, .15, .4, .15, .4, .15, .4, .3],
        ohat:  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0],
        bass:  [1, 0, 0, 8, 0, 0, 1, 0, 1, 0, 0, 5, 0, 0, 8, 0],
        bassType: 'sawtooth', bassLen: 1.5, leadType: 'square', leadVol: 0.045, leadLen: 1.4, padType: 'bright', padVol: 0.07
      },
      synthwave: {
        id: 'synthwave', name: 'Synthwave 追光', en: 'Synthwave Drive', bpm: 120, swing: 0, mood: 'focus', valence: -0.05, arousal: 0.65,
        drumDensity: 0.7, density: 0.78, melDensity: 0.85, sixteenth: false, seed: 37, dance: 'drive', fill: true,
        root: 9, scale: [0, 2, 3, 5, 7, 8, 10], melRange: [64, 81],
        palette: { bg1: '#0b0f2b', bg2: '#1b2a6b', accent: '#5ee7ff', glow: '#ff4fd8', warm: '#ff6fa8' },
        chords: [
          { name: 'Am', q: 'min', notes: [57, 60, 64], bass: 33 },
          { name: 'F', q: 'maj', notes: [57, 60, 65], bass: 29 },
          { name: 'C', q: 'maj', notes: [55, 60, 64], bass: 36 },
          { name: 'G', q: 'maj', notes: [55, 59, 62], bass: 31 }
        ],
        kick:  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        hat:   [0, 0, .4, 0, 0, 0, .4, 0, 0, 0, .4, 0, 0, 0, .4, 0],
        ohat:  [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
        bass:  [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 8, 0],
        bassType: 'sawtooth', bassLen: 1.6, leadType: 'sawtooth', leadVol: 0.038, leadLen: 1.8, padType: 'bright', padVol: 0.08
      },
      breakbeat: {
        id: 'breakbeat', name: 'Breakbeat 释放', en: 'Breakbeat Rush', bpm: 132, swing: 0.04, mood: 'release', valence: 0.35, arousal: 0.9,
        drumDensity: 0.9, density: 0.72, melDensity: 0.7, sixteenth: true, seed: 53, dance: 'hype', fill: true,
        root: 4, scale: [0, 2, 3, 5, 7, 9, 10], melRange: [64, 83],
        palette: { bg1: '#1f0b12', bg2: '#5a1730', accent: '#ffb347', glow: '#ff5a5f', warm: '#ffd36e' },
        chords: [
          { name: 'Em7', q: 'min', notes: [52, 55, 59, 62], bass: 28 },
          { name: 'Cmaj7', q: 'maj', notes: [55, 59, 60, 64], bass: 36 },
          { name: 'D', q: 'maj', notes: [54, 57, 62], bass: 38 },
          { name: 'Bm7', q: 'min', notes: [54, 57, 59, 62], bass: 35 }
        ],
        kick:  [1, 0, .8, 0, 0, 0, 0, 0, 0, 0, 1, .6, 0, 0, 0, 0],
        snare: [0, 0, 0, 0, 1, 0, 0, .35, 0, .3, 0, 0, 1, 0, 0, .4],
        hat:   [.5, .2, .5, .2, .5, .2, .5, .2, .5, .2, .5, .2, .5, .2, .5, .25],
        ohat: null,
        bass:  [1, 0, 0, 1, 0, 0, 8, 0, 0, 0, 1, 0, 5, 0, 8, 0],
        bassType: 'square', bassLen: 1.2, leadType: 'square', leadVol: 0.04, leadLen: 1.2, padType: 'bright', padVol: 0.06
      }
    },

    // 100 秒演出流程（段落以小节计）。玩家看到的是“幕”，研究者视角看到 research 标签。
    // 切换点的“有/无过渡提示”由 sequencer 随机平衡分配（被试内设计）。
    protocol: [
      { style: 'dawn',      bars: 8, density: 0.85, prompts: true, promptFrom: 4, chartFrom: 1, label: '第一幕 · 晨光序曲', research: '基线 Baseline（舒缓热身）' },
      { style: 'citypop',   bars: 8, density: 1.0,  prompts: true, label: '第二幕 · 霓虹街角', research: '切换 ①' },
      { style: 'synthwave', bars: 8, density: 1.0,  prompts: true, promptEvery: 2, label: '第三幕 · 午夜公路', research: '双任务高负荷' },
      { style: 'breakbeat', bars: 8, density: 0.95, prompts: true, offbeat: [2, 6], label: '第四幕 · 反拍迷宫', research: '反拍重校准' },
      { style: 'citypop',   bars: 6, density: 1.0,  prompts: true, label: '第五幕 · 再访街角', research: '复现 · 习惯' },
      { style: 'lofi',      bars: 4, density: 0.8,  prompts: false, label: '安可 · 星空晚安', research: '冷却 Cool-down' }
    ]
  };
})(window.RP = window.RP || {});