(function () {
  const RP = window.RP = window.RP || {};

  // 通用 MIDI 转频率
  const m2f = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // 可选音色（不限制轨道只能录某种类型）
  const INSTRUMENTS = [
    { id: 'piano',  name: '原声钢琴' },
    { id: 'epiano', name: '电钢琴' },
    { id: 'pluck',  name: '拨弦吉他' },
    { id: 'pad',    name: '柔和 Pad' },
    { id: 'bass',   name: '贝斯' },
    { id: 'drums',  name: '轻鼓组' }
  ];

  // 常见节奏型模板（步长按 16 分音符，1 小节 = 16 步）
  const PATTERNS = [
    {
      id: 'pop', name: '流行四拍', inst: 'drums',
      events: [
        { s: 0, m: 36 }, { s: 4, m: 38 }, { s: 8, m: 36 }, { s: 10, m: 36 }, { s: 12, m: 38 },
        { s: 0, m: 42 }, { s: 2, m: 42 }, { s: 4, m: 42 }, { s: 6, m: 42 },
        { s: 8, m: 42 }, { s: 10, m: 42 }, { s: 12, m: 42 }, { s: 14, m: 42 }
      ]
    },
    {
      id: 'reggae', name: '雷鬼反拍', inst: 'drums',
      events: [
        { s: 8, m: 36 }, { s: 8, m: 38 },
        { s: 2, m: 42 }, { s: 6, m: 42 }, { s: 10, m: 42 }, { s: 14, m: 42 }
      ]
    },
    {
      id: 'vapor', name: '蒸汽波和弦', inst: 'pad',
      events: [
        { s: 0, m: 57, d: 1.8 }, { s: 0, m: 60, d: 1.8 }, { s: 0, m: 64, d: 1.8 },
        { s: 16, m: 53, d: 1.8 }, { s: 16, m: 57, d: 1.8 }, { s: 16, m: 60, d: 1.8 },
        { s: 32, m: 50, d: 1.8 }, { s: 32, m: 53, d: 1.8 }, { s: 32, m: 57, d: 1.8 },
        { s: 48, m: 52, d: 1.8 }, { s: 48, m: 55, d: 1.8 }, { s: 48, m: 59, d: 1.8 }
      ]
    },
    {
      id: 'rnb', name: 'R&B 切分', inst: 'epiano',
      events: [
        { s: 0, m: 60, d: 0.7 }, { s: 6, m: 64, d: 0.5 }, { s: 12, m: 67, d: 0.6 },
        { s: 16, m: 59, d: 0.7 }, { s: 22, m: 62, d: 0.5 }, { s: 28, m: 67, d: 0.6 }
      ]
    },
    {
      id: 'kids', name: '儿歌进行曲', inst: 'piano',
      events: [
        { s: 0, m: 60, d: 0.35 }, { s: 4, m: 60, d: 0.35 }, { s: 8, m: 67, d: 0.35 }, { s: 12, m: 67, d: 0.35 },
        { s: 16, m: 69, d: 0.35 }, { s: 20, m: 69, d: 0.35 }, { s: 24, m: 67, d: 0.75 }
      ]
    }
  ];

  // 嵌套学习模式：以经典 C-G-Am-F 四小节为例
  const LESSONS = [
    {
      step: 1, title: '第 1 步 · 定速度与鼓点',
      tip: '打开节拍器，先录一段稳定的 4 拍底鼓与军鼓，作为整首歌的骨架。',
      inst: 'drums',
      demo: [
        { s: 0, m: 36 }, { s: 4, m: 38 }, { s: 8, m: 36 }, { s: 12, m: 38 },
        { s: 16, m: 36 }, { s: 20, m: 38 }, { s: 24, m: 36 }, { s: 28, m: 38 },
        { s: 32, m: 36 }, { s: 36, m: 38 }, { s: 40, m: 36 }, { s: 44, m: 38 },
        { s: 48, m: 36 }, { s: 52, m: 38 }, { s: 56, m: 36 }, { s: 60, m: 38 }
      ]
    },
    {
      step: 2, title: '第 2 步 · 铺和弦情绪（C–G–Am–F）',
      tip: '新建第 2 条轨道，用柔和 Pad 或电钢琴按小节铺底，决定整首歌的明暗色彩。',
      inst: 'pad',
      demo: [
        { s: 0, m: 60, d: 1.9 }, { s: 0, m: 64, d: 1.9 }, { s: 0, m: 67, d: 1.9 },
        { s: 16, m: 59, d: 1.9 }, { s: 16, m: 62, d: 1.9 }, { s: 16, m: 67, d: 1.9 },
        { s: 32, m: 57, d: 1.9 }, { s: 32, m: 60, d: 1.9 }, { s: 32, m: 64, d: 1.9 },
        { s: 48, m: 53, d: 1.9 }, { s: 48, m: 57, d: 1.9 }, { s: 48, m: 60, d: 1.9 }
      ]
    },
    {
      step: 3, title: '第 3 步 · 叠加贝斯根音',
      tip: '新建第 3 条轨道，跟着和弦根音（C–G–A–F）弹低音，让音乐瞬间变厚实。',
      inst: 'bass',
      demo: [
        { s: 0, m: 48, d: 0.7 }, { s: 8, m: 48, d: 0.7 },
        { s: 16, m: 43, d: 0.7 }, { s: 24, m: 43, d: 0.7 },
        { s: 32, m: 45, d: 0.7 }, { s: 40, m: 45, d: 0.7 },
        { s: 48, m: 41, d: 0.7 }, { s: 56, m: 41, d: 0.7 }
      ]
    },
    {
      step: 4, title: '第 4 步 · 自由写主旋律',
      tip: '新建第 4 条轨道，换原声钢琴在 C 大调白键上即兴哼弹，录好就是你的第一首完整 Loop。',
      inst: 'piano',
      demo: [
        { s: 0, m: 72, d: 0.45 }, { s: 4, m: 71, d: 0.45 }, { s: 8, m: 67, d: 0.45 }, { s: 12, m: 69, d: 0.45 },
        { s: 16, m: 67, d: 0.9 }, { s: 28, m: 64, d: 0.45 },
        { s: 32, m: 69, d: 0.6 }, { s: 40, m: 72, d: 0.6 },
        { s: 48, m: 71, d: 0.8 }, { s: 56, m: 67, d: 0.8 }
      ]
    }
  ];

  const L = RP.looper = {
    INSTRUMENTS,
    PATTERNS,
    LESSONS,
    ctx: null,
    out: null,
    recDest: null,
    mediaRec: null,
    recChunks: [],
    isExportRec: false,

    bpm: 92,
    beatsPerBar: 4,
    bars: 4,
    metroOn: true,
    metroVol: 0.35,

    playing: false,
    paused: false,
    recording: false,
    timer: null,
    stepIdx: 0,
    nextStepTime: 0,

    activeTrackId: null,
    tracks: [],
    uid: 0
  };

  function ensureAudio() {
    if (L.ctx) return L.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    L.ctx = (RP.audio && RP.audio.ctx) ? RP.audio.ctx : new AC();
    L.out = L.ctx.createGain();
    L.out.gain.value = 0.85;
    L.out.connect(L.ctx.destination);
    if (L.ctx.createMediaStreamDestination) {
      L.recDest = L.ctx.createMediaStreamDestination();
      L.out.connect(L.recDest);
    }
    return L.ctx;
  }

  L.playTone = function (inst, midi, time, dur, vol) {
    const ctx = ensureAudio();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const t = time || ctx.currentTime;
    const d = dur || 0.42;
    const v = Math.max(0.01, Math.min(1, vol == null ? 0.65 : vol));

    if (inst === 'drums') {
      const g = ctx.createGain();
      g.connect(L.out);
      if (midi <= 37) {
        // Kick
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.setValueAtTime(150, t);
        o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(v * 0.85, t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
        o.connect(g); o.start(t); o.stop(t + 0.24);
      } else if (midi <= 40) {
        // Snare (短噪声 + 三角体)
        const buf = ctx.createBuffer(1, ctx.sampleRate * 0.12, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        const n = ctx.createBufferSource(); n.buffer = buf;
        const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800;
        g.gain.setValueAtTime(v * 0.55, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
        n.connect(f); f.connect(g); n.start(t); n.stop(t + 0.13);
      } else {
        // Hi-hat
        const buf = ctx.createBuffer(1, ctx.sampleRate * 0.05, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        const n = ctx.createBufferSource(); n.buffer = buf;
        const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7200;
        g.gain.setValueAtTime(v * 0.28, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
        n.connect(f); f.connect(g); n.start(t); n.stop(t + 0.055);
      }
      return;
    }

    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    const o = ctx.createOscillator();
    const hz = m2f(midi);

    if (inst === 'epiano') {
      o.type = 'sine'; f.frequency.value = 2200;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(v * 0.42, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.28);
    } else if (inst === 'pluck') {
      o.type = 'sawtooth'; f.frequency.value = 1600;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(v * 0.26, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(d, 0.35));
    } else if (inst === 'pad') {
      o.type = 'triangle'; f.frequency.value = 950;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(v * 0.22, t + 0.14);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.45);
    } else if (inst === 'bass') {
      o.type = 'triangle'; f.frequency.value = 520;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(v * 0.62, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.15);
    } else {
      // 原声钢琴默认
      o.type = 'triangle'; f.frequency.value = 3200;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(v * 0.45, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.22);
    }

    o.frequency.setValueAtTime(hz, t);
    o.connect(f); f.connect(g); g.connect(L.out);
    o.start(t);
    o.stop(t + d + 0.55);
  };

  function metroClick(time, accent) {
    if (!L.metroOn || L.metroVol <= 0.01) return;
    const ctx = ensureAudio();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(accent ? 1320 : 880, time);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(L.metroVol * (accent ? 0.35 : 0.18), time + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);
    o.connect(g); g.connect(L.out);
    o.start(time); o.stop(time + 0.055);
  }

  L.totalSteps = () => L.bars * L.beatsPerBar * 4;
  L.stepDur = () => 60 / L.bpm / 4;

  L.addTrack = function (opts) {
    const id = 'trk_' + (++L.uid);
    const t = {
      id,
      name: (opts && opts.name) || `音轨 ${L.tracks.length + 1}`,
      inst: (opts && opts.inst) || 'piano',
      vol: 0.78,
      muted: false,
      solo: false,
      events: (opts && opts.events) ? opts.events.map(e => ({ ...e })) : []
    };
    L.tracks.push(t);
    if (!L.activeTrackId) L.activeTrackId = id;
    return t;
  };

  L.getTrack = (id) => L.tracks.find(t => t.id === id) || null;
  L.removeTrack = (id) => {
    L.tracks = L.tracks.filter(t => t.id !== id);
    if (L.activeTrackId === id) L.activeTrackId = L.tracks[0] ? L.tracks[0].id : null;
  };
  L.clearTrack = (id) => {
    const t = L.getTrack(id);
    if (t) t.events = [];
  };

  // 用户手动弹奏（若正在播放+录制，自动量化写入当前选中音轨）
  L.triggerNote = function (midi, dur) {
    const trk = L.getTrack(L.activeTrackId) || L.tracks[0];
    const inst = trk ? trk.inst : 'piano';
    const vol = trk ? trk.vol : 0.75;
    L.playTone(inst, midi, null, dur || 0.45, vol);
    if (L.playing && !L.paused && L.recording && trk) {
      const total = L.totalSteps();
      const s = ((L.stepIdx - 1) % total + total) % total;
      trk.events.push({ s, m: midi, d: dur || 0.45, inst });
    }
  };

  L.applyPattern = function (patternId) {
    const p = PATTERNS.find(x => x.id === patternId);
    if (!p) return;
    const trk = L.getTrack(L.activeTrackId) || L.addTrack({ name: p.name, inst: p.inst });
    trk.inst = p.inst;
    const total = L.totalSteps();
    const span = p.events.some(e => e.s >= 16) ? 64 : 16;
    const evs = [];
    for (let base = 0; base < total; base += span) {
      p.events.forEach(e => {
        if (base + e.s < total) evs.push({ s: base + e.s, m: e.m, d: e.d || 0.4, inst: p.inst });
      });
    }
    trk.events = evs;
  };

  function tick() {
    if (!L.playing || L.paused) return;
    const ctx = ensureAudio();
    const lookahead = 0.12;
    const total = L.totalSteps();
    const sd = L.stepDur();
    const hasSolo = L.tracks.some(t => t.solo);

    while (L.nextStepTime < ctx.currentTime + lookahead) {
      const s = L.stepIdx % total;
      if (s % 4 === 0) metroClick(L.nextStepTime, (s / 4) % L.beatsPerBar === 0);

      L.tracks.forEach(trk => {
        if (trk.muted) return;
        if (hasSolo && !trk.solo) return;
        trk.events.forEach(ev => {
          if (ev.s === s) {
            L.playTone(ev.inst || trk.inst, ev.m, L.nextStepTime, ev.d || 0.4, trk.vol);
          }
        });
      });

      if (L.onStep) L.onStep(s, total);
      L.stepIdx++;
      L.nextStepTime += sd;
    }
  }

  L.play = function () {
    const ctx = ensureAudio();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    if (L.playing && L.paused) {
      L.paused = false;
      L.nextStepTime = ctx.currentTime + 0.05;
      return;
    }
    if (L.playing) return;
    L.playing = true;
    L.paused = false;
    L.stepIdx = 0;
    L.nextStepTime = ctx.currentTime + 0.06;
    clearInterval(L.timer);
    L.timer = setInterval(tick, 25);
  };

  L.pause = function () {
    if (!L.playing) return;
    L.paused = true;
  };

  L.stop = function () {
    L.playing = false;
    L.paused = false;
    L.recording = false;
    clearInterval(L.timer);
    L.timer = null;
    L.stepIdx = 0;
    if (L.onStep) L.onStep(0, L.totalSteps());
  };

  // 完整录制作品为 .webm 音频
  L.toggleExportRecord = function (onDone) {
    ensureAudio();
    if (!L.recDest || typeof MediaRecorder === 'undefined') {
      alert('当前浏览器不支持 MediaRecorder 音频录制。');
      return false;
    }
    if (L.isExportRec && L.mediaRec) {
      L.isExportRec = false;
      L.mediaRec.stop();
      return false;
    }
    L.recChunks = [];
    L.mediaRec = new MediaRecorder(L.recDest.stream);
    L.mediaRec.ondataavailable = (e) => { if (e.data.size > 0) L.recChunks.push(e.data); };
    L.mediaRec.onstop = () => {
      const blob = new Blob(L.recChunks, { type: 'audio/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `starlight-loop-${Date.now()}.webm`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      if (onDone) onDone();
    };
    L.mediaRec.start();
    L.isExportRec = true;
    if (!L.playing) L.play();
    return true;
  };

  L.exportJSON = function () {
    const data = {
      version: 1,
      bpm: L.bpm,
      beatsPerBar: L.beatsPerBar,
      bars: L.bars,
      tracks: L.tracks
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `starlight-project-${Date.now()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  L.importJSON = function (jsonText) {
    const data = JSON.parse(jsonText);
    if (!data || !Array.isArray(data.tracks)) throw new Error('无效的工程文件');
    L.bpm = data.bpm || 92;
    L.beatsPerBar = data.beatsPerBar || 4;
    L.bars = data.bars || 4;
    L.tracks = data.tracks;
    L.activeTrackId = L.tracks[0] ? L.tracks[0].id : null;
  };
})();
