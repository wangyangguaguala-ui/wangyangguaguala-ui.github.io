/* notes.js — 谱面存储与判定：用“音频时钟上的按键时刻”判定，和帧率无关 */
(function (RP) {
  'use strict';
  const U = RP.util, bus = RP.bus;
  const N = RP.notes = {
    list: [], uid: 0, lead: 1.6,                        // lead：音符从轨道远端到判定线的时间
    W: { perfect: 0.045, great: 0.09, good: 0.14 },     // 基础判定窗口（秒）
    lastLaneT: [-9, -9, -9, -9]
  };
  N.reset = function () { N.list.length = 0; N.lastLaneT = [-9, -9, -9, -9]; };
  N.add = function (t, lanes, meta) {
    const gid = lanes.length > 1 ? ++N.uid : 0;
    for (let i = 0; i < lanes.length; i++) {
      const lane = lanes[i];
      if (t - N.lastLaneT[lane] < 0.105) continue;      // 同轨最小间隔，避免不可能的连打
      N.lastLaneT[lane] = t;
      N.list.push({ id: ++N.uid, t: t, lane: lane, gid: gid, offbeat: !!meta.offbeat, styleId: meta.styleId, seg: meta.seg, pitch: meta.pitch, state: 0, err: null, grade: null });
    }
  };
  N.cutAfter = function (t) {
    N.list = N.list.filter((n) => n.t < t || n.state !== 0);
    N.lastLaneT = [-9, -9, -9, -9];
    N.list.forEach((n) => { if (n.t > N.lastLaneT[n.lane]) N.lastLaneT[n.lane] = n.t; });
  };
  // 自适应容错：认知负荷越高，窗口越宽（最多 +30%），可在“实验条件”中关闭做 A/B
  N.mult = () => (RP.settings.adaptive ? 1 + 0.3 * RP.metrics.load : 1);
  N.press = function (lane, heard, src) {
    const tj = heard - (RP.settings.offset || 0) / 1000;
    const m = N.mult(), win = N.W.good * m;
    let best = null, bd = 1e9;
    for (let i = 0; i < N.list.length; i++) {
      const n = N.list[i];
      if (n.t > tj + win) break;
      if (n.state || n.lane !== lane) continue;
      const d = Math.abs(n.t - tj); if (d < bd) { bd = d; best = n; }
    }
    if (best && bd <= win) {
      const err = tj - best.t, ae = Math.abs(err);
      const grade = ae <= N.W.perfect * m ? 'perfect' : ae <= N.W.great * m ? 'great' : 'good';
      best.state = 1; best.err = err; best.grade = grade;
      bus.emit('judge', { note: best, err: err, grade: grade, saved: ae > N.W.good, lane: lane, src: src });
      if (RP.audio && RP.audio.keyTap && src !== 'bot') {
        RP.audio.keyTap(RP.audio.now(), lane, grade, best.pitch);
      }
      return best;
    }
    bus.emit('stray', { lane: lane, t: tj, src: src });
    if (RP.audio && RP.audio.keyTap && src !== 'bot') {
      RP.audio.keyTap(RP.audio.now(), lane, 'stray', null);
    }
    return null;
  };
  N.update = function (vNow) {
    const tj = vNow - (RP.settings.offset || 0) / 1000, win = N.W.good * N.mult();
    for (let i = 0; i < N.list.length; i++) {
      const n = N.list[i];
      if (n.t > tj) break;
      if (n.state === 0 && tj - n.t > win) { n.state = 2; n.grade = 'miss'; bus.emit('judge', { note: n, err: null, grade: 'miss', lane: n.lane, src: 'timeout' }); }
    }
    while (N.list.length && N.list[0].state !== 0 && N.list[0].t < vNow - 1.0) N.list.shift();
  };
})(window.RP = window.RP || {});
