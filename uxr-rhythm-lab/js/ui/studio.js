(function () {
  const RP = window.RP = window.RP || {};
  const L = RP.looper;
  const el = (id) => document.getElementById(id);

  // 一组好上手的钢琴键（C4 到 C5）+ 常用键盘映射
  const KEYS = [
    { m: 60, n: 'C4', k: 'A' }, { m: 61, n: 'C#', b: true, k: 'W' },
    { m: 62, n: 'D4', k: 'S' }, { m: 63, n: 'D#', b: true, k: 'E' },
    { m: 64, n: 'E4', k: 'D' },
    { m: 65, n: 'F4', k: 'F' }, { m: 66, n: 'F#', b: true, k: 'T' },
    { m: 67, n: 'G4', k: 'G' }, { m: 68, n: 'G#', b: true, k: 'Y' },
    { m: 69, n: 'A4', k: 'H' }, { m: 70, n: 'A#', b: true, k: 'U' },
    { m: 71, n: 'B4', k: 'J' },
    { m: 72, n: 'C5', k: 'K' }
  ];
  const DRUM_PADS = [
    { m: 36, n: '底鼓 Kick' },
    { m: 38, n: '军鼓 Snare' },
    { m: 42, n: '踩镲 Hat' }
  ];

  const ST = RP.studio = { open: false, lessonIdx: 0, showLesson: true };

  function renderLesson() {
    const box = el('stLesson');
    if (!box) return;
    if (!ST.showLesson) { box.hidden = true; return; }
    box.hidden = false;
    const ls = L.LESSONS[ST.lessonIdx];
    box.innerHTML = `
      <div class="st-lesson-head">
        <b>🎓 作曲入门引导：${ls.title}</b>
        <div>
          <button type="button" class="btn ghost" id="stLsPrev" ${ST.lessonIdx === 0 ? 'disabled' : ''}>上一步</button>
          <button type="button" class="btn ghost" id="stLsNext" ${ST.lessonIdx === L.LESSONS.length - 1 ? 'disabled' : ''}>下一步</button>
          <button type="button" class="btn icon" id="stLsClose" aria-label="收起引导">✕</button>
        </div>
      </div>
      <p class="st-lesson-tip">${ls.tip}</p>
      <div class="st-lesson-acts">
        <button type="button" class="btn primary" id="stLsFill">✨ 填入本步示范到新音轨</button>
      </div>
    `;
    el('stLsPrev').onclick = () => { if (ST.lessonIdx > 0) { ST.lessonIdx--; renderLesson(); } };
    el('stLsNext').onclick = () => { if (ST.lessonIdx < L.LESSONS.length - 1) { ST.lessonIdx++; renderLesson(); } };
    el('stLsClose').onclick = () => { ST.showLesson = false; renderLesson(); };
    el('stLsFill').onclick = () => {
      const trk = L.addTrack({ name: `示范·${ls.title.split('·')[1].trim()}`, inst: ls.inst, events: ls.demo });
      L.activeTrackId = trk.id;
      renderTracks();
      if (!L.playing) L.play();
      syncTransport();
    };
  }

  function renderTracks() {
    const list = el('stTracks');
    if (!list) return;
    list.innerHTML = L.tracks.map(trk => {
      const active = trk.id === L.activeTrackId;
      const instOpts = L.INSTRUMENTS.map(i =>
        `<option value="${i.id}" ${trk.inst === i.id ? 'selected' : ''}>${i.name}</option>`
      ).join('');
      return `
        <div class="st-track ${active ? 'active' : ''}" data-id="${trk.id}">
          <div class="st-track-main" data-act="select">
            <span class="st-dot"></span>
            <b title="点击设为当前录制/弹奏音轨">${trk.name}</b>
            <small class="mono">${trk.events.length} 音符</small>
          </div>
          <select class="st-inst" data-act="inst">${instOpts}</select>
          <input class="st-vol" data-act="vol" type="range" min="0" max="100" value="${Math.round(trk.vol * 100)}" title="音量" />
          <button type="button" class="btn ghost st-sm ${trk.muted ? 'on-warn' : ''}" data-act="mute">M</button>
          <button type="button" class="btn ghost st-sm ${trk.solo ? 'on-good' : ''}" data-act="solo">S</button>
          <button type="button" class="btn ghost st-sm" data-act="clear" title="清空音符">清</button>
          <button type="button" class="btn icon st-sm" data-act="del" title="删除轨道">✕</button>
        </div>
      `;
    }).join('');

    list.querySelectorAll('.st-track').forEach(row => {
      const id = row.dataset.id;
      const trk = L.getTrack(id);
      if (!trk) return;
      row.querySelector('[data-act="select"]').onclick = () => {
        L.activeTrackId = id; renderTracks(); renderKeys();
      };
      row.querySelector('[data-act="inst"]').onchange = (e) => {
        trk.inst = e.target.value; renderKeys();
      };
      row.querySelector('[data-act="vol"]').oninput = (e) => {
        trk.vol = Number(e.target.value) / 100;
      };
      row.querySelector('[data-act="mute"]').onclick = () => { trk.muted = !trk.muted; renderTracks(); };
      row.querySelector('[data-act="solo"]').onclick = () => { trk.solo = !trk.solo; renderTracks(); };
      row.querySelector('[data-act="clear"]').onclick = () => { L.clearTrack(id); renderTracks(); };
      row.querySelector('[data-act="del"]').onclick = () => { L.removeTrack(id); renderTracks(); renderKeys(); };
    });
  }

  function renderKeys() {
    const box = el('stKeys');
    if (!box) return;
    const trk = L.getTrack(L.activeTrackId);
    const isDrums = trk && trk.inst === 'drums';
    if (isDrums) {
      box.innerHTML = `<div class="st-pads">${DRUM_PADS.map(p =>
        `<button type="button" class="st-pad" data-m="${p.m}">${p.n}</button>`
      ).join('')}</div>`;
      box.querySelectorAll('.st-pad').forEach(btn => {
        btn.addEventListener('pointerdown', () => {
          L.triggerNote(Number(btn.dataset.m), 0.25);
          renderTracks();
        });
      });
      return;
    }
    box.innerHTML = `<div class="st-piano">${KEYS.map(k =>
      `<button type="button" class="st-key ${k.b ? 'black' : 'white'}" data-m="${k.m}">
        <span>${k.n}</span><kbd>${k.k}</kbd>
      </button>`
    ).join('')}</div>`;
    box.querySelectorAll('.st-key').forEach(btn => {
      btn.addEventListener('pointerdown', () => {
        btn.classList.add('hit');
        L.triggerNote(Number(btn.dataset.m), 0.45);
        setTimeout(() => btn.classList.remove('hit'), 140);
        renderTracks();
      });
    });
  }

  function renderPatterns() {
    const box = el('stPatterns');
    if (!box) return;
    box.innerHTML = L.PATTERNS.map(p =>
      `<button type="button" class="btn ghost st-sm" data-pat="${p.id}">+ ${p.name}</button>`
    ).join('');
    box.querySelectorAll('button').forEach(btn => {
      btn.onclick = () => {
        L.applyPattern(btn.dataset.pat);
        renderTracks();
        renderKeys();
      };
    });
  }

  function syncTransport() {
    const btnPlay = el('stPlay');
    const btnPause = el('stPause');
    const btnRec = el('stRec');
    if (btnPlay) btnPlay.textContent = (L.playing && !L.paused) ? '⏹ 停止' : '▶ 播放循环';
    if (btnPause) {
      btnPause.disabled = !L.playing;
      btnPause.textContent = L.paused ? '▶ 继续' : '⏸ 暂停';
    }
    if (btnRec) btnRec.classList.toggle('is-rec', L.recording);
  }

  ST.toggle = function (force) {
    const modal = el('studioModal');
    if (!modal) return;
    ST.open = typeof force === 'boolean' ? force : !ST.open;
    modal.hidden = !ST.open;
    if (ST.open) {
      // 进创作台时先停掉游戏背景音乐，保持纯创作环境
      if (RP.seq && RP.seq.running) RP.seq.stop();
      if (L.tracks.length === 0) L.addTrack({ name: '音轨 1（钢琴）', inst: 'piano' });
      renderLesson();
      renderPatterns();
      renderTracks();
      renderKeys();
      syncTransport();
    } else {
      L.stop();
    }
  };

  ST.init = function () {
    const btnOpen = el('btnStudio');
    const btnIntro = el('btnIntroStudio');
    const btnClose = el('stClose');
    if (btnOpen) btnOpen.onclick = () => ST.toggle(true);
    if (btnIntro) btnIntro.onclick = () => ST.toggle(true);
    if (btnClose) btnClose.onclick = () => ST.toggle(false);

    if (el('stAddTrack')) el('stAddTrack').onclick = () => {
      const trk = L.addTrack();
      L.activeTrackId = trk.id;
      renderTracks(); renderKeys();
    };
    if (el('stPlay')) el('stPlay').onclick = () => {
      if (L.playing && !L.paused) L.stop();
      else L.play();
      syncTransport();
    };
    if (el('stPause')) el('stPause').onclick = () => {
      if (L.paused) L.play();
      else L.pause();
      syncTransport();
    };
    if (el('stRec')) el('stRec').onclick = () => {
      L.recording = !L.recording;
      if (L.recording && !L.playing) L.play();
      syncTransport();
    };
    if (el('stMetro')) el('stMetro').onclick = (e) => {
      L.metroOn = !L.metroOn;
      e.target.classList.toggle('on-good', L.metroOn);
    };
    if (el('stBpm')) el('stBpm').onchange = (e) => {
      L.bpm = Math.max(50, Math.min(180, Number(e.target.value) || 92));
    };
    if (el('stLessonToggle')) el('stLessonToggle').onclick = () => {
      ST.showLesson = !ST.showLesson; renderLesson();
    };
    if (el('stExportAudio')) el('stExportAudio').onclick = (e) => {
      const started = L.toggleExportRecord(() => { e.target.textContent = '● 完整录制作品'; });
      e.target.textContent = started ? '■ 停止并下载音频' : '● 完整录制作品';
    };
    if (el('stExportJson')) el('stExportJson').onclick = () => L.exportJSON();
    if (el('stImportJson')) el('stImportJson').onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const fr = new FileReader();
      fr.onload = () => {
        try { L.importJSON(fr.result); renderTracks(); renderKeys(); }
        catch (err) { alert('导入失败：' + err.message); }
      };
      fr.readAsText(file);
    };

    L.onStep = (s, total) => {
      const bar = el('stPlayhead');
      if (bar) bar.style.width = ((s + 1) / total * 100) + '%';
    };

    // 创作台打开时支持电脑键盘弹奏
    window.addEventListener('keydown', (e) => {
      if (!ST.open || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === 'Escape') { ST.toggle(false); return; }
      const hit = KEYS.find(k => 'Key' + k.k === e.code);
      if (hit) {
        e.preventDefault();
        L.triggerNote(hit.m, 0.45);
        renderTracks();
      }
    });
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ST.init);
  else ST.init();
})();
