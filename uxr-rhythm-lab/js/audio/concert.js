/* 星光合奏夜 · 原创谱。每小节八格，0 延续前音，第二乐句回应第一乐句。 */
(function (RP) {
  'use strict';
  const A = RP.audio, U = RP.util;
  const score = {
    dawn: [
      [69,0,72,0,77,76,0,72], [0,69,67,0,64,0,0,67],
      [69,0,0,72,76,0,74,72], [65,0,0,0,62,65,67,0],
      [69,72,0,77,81,0,79,77], [76,0,72,0,69,67,0,64],
      [65,69,74,0,0,76,77,0], [74,0,72,70,69,0,0,0]
    ],
    citypop: [
      [0,70,74,0,77,0,81,77], [76,0,0,72,79,76,0,72],
      [70,0,67,70,74,0,77,0], [0,76,74,72,70,0,67,0],
      [65,0,70,74,0,81,0,77], [79,76,0,72,69,0,0,72],
      [74,0,77,0,79,77,74,0], [76,0,72,70,67,0,64,0]
    ],
    synthwave: [
      [69,0,72,0,76,0,0,79], [81,0,79,77,0,72,69,0],
      [67,0,71,72,76,0,0,72], [74,0,0,71,67,0,0,0],
      [0,69,72,76,0,81,0,79], [77,0,72,69,0,72,77,0],
      [76,0,79,0,76,72,0,67], [71,74,79,0,0,74,71,0]
    ],
    breakbeat: [
      [76,0,71,0,67,0,71,74], [76,0,79,76,0,72,0,67],
      [0,69,0,74,0,78,0,81], [0,78,0,74,0,71,0,69],
      [0,67,0,71,0,76,0,79], [0,83,0,79,0,76,0,72],
      [74,78,81,0,0,78,74,0], [71,0,74,69,66,0,0,0]
    ],
    lofi: [
      [69,0,72,0,77,76,0,72], [71,0,69,0,67,0,0,64],
      [67,0,72,0,76,74,0,71], [69,0,0,0,64,0,0,0],
      [65,0,69,72,76,0,74,0], [0,71,69,67,64,0,0,62],
      [64,67,72,0,0,71,67,0], [64,0,0,60,57,0,0,0]
    ]
  };
  // 大提琴及中高弦的分句，后半小节有独立进行。
  const strings = {
    dawn: [[48,57,60],[45,60,64],[50,53,65,64],[46,57,62,60]],
    lofi: [[50,53,60,65],[43,59,64,62],[48,55,59,62],[45,55,60]],
    citypop: [[46,57,65,62],[45,55,64,60],[43,58,62,65],[48,58,64,67]],
    synthwave: [[45,60,64],[41,57,65],[48,55,64,60],[43,59,62]],
    breakbeat: [[40,55,62],[48,55,64],[50,57,66],[47,54,62]]
  };
  const buffers = new Map();
  // 钢琴击弦模型。每三半音缓存一个琴键，泛音随弦刚度拉伸，高频比基音更快衰减。
  function hammer(key) {
    if (buffers.has(key)) return buffers.get(key);
    const rate = 32000, buf = A.ctx.createBuffer(1, rate * 5, rate), data = buf.getChannelData(0);
    const f = U.mtof(key), low = U.clamp((67-key)/30,0,1);
    const partials = [1, .46+.45*low, .29+.23*low, .13, .13, .075, .022, .029, .026, .02, .01, .009];
    const stiffness = .00012 + .00024 * Math.pow((key-50)/35,2);
    for (let i=0; i<partials.length; i++) {
      const k=i+1, hz=f*k*Math.sqrt(1+stiffness*(k*k-1));
      const fall = (.85 + (key-52)*.018) * (1 + i*.54);
      const damp = Math.exp(-fall/rate), step = 2*Math.PI*hz/rate;
      const gain = partials[i]*.63, a = 2*Math.cos(step)*damp, b = damp*damp;
      let x=0, y=-gain*Math.sin(step)/damp;
      const len=Math.min(data.length, Math.floor(8*rate/fall));
      for (let j=0; j<len; j++) { const z=a*x-b*y; y=x; x=z; data[j]+=z; }
    }
    const rand = U.rng(key);
    for (let j=0; j<rate*.08; j++) data[j] = data[j]*Math.min(1,j/115) + .023*(rand()-.5)*Math.exp(-j/260);
    buffers.set(key,buf);
    return buf;
  }
  function output(t, pan, vol, hold, tail, attack) {
    const c=A.ctx, g=c.createGain(), e=g.gain;
    e.setValueAtTime(0,t);
    e.linearRampToValueAtTime(vol,t+attack);
    e.linearRampToValueAtTime(vol*.85,t+hold);
    e.setTargetAtTime(0,t+hold,tail/6);
    const p=c.createStereoPanner ? c.createStereoPanner() : c.createGain();
    if (p.pan) p.pan.value=pan;
    g.connect(p); p.connect(A.music);
    return g;
  }
  A.piano = function (t, m, dur, vol) {
    const key=Math.round(m/3)*3, buf=hammer(key), c=A.ctx;
    const g=output(t,U.clamp((m-60)*.014,-.42,.42),vol,dur,.56,.006);
    for (const cents of [-1.5,1.5]) {
      const s=c.createBufferSource(); s.buffer=buf;
      s.playbackRate.value=Math.pow(2,(m-key+cents/100)/12);
      s.connect(g); s.start(t); s.stop(t+dur+.56);
    }
  };
  // 弓弦声部用错开的起弓、慢揉弦和轻微音准差模拟小型弦乐组。
  const waves = new Map();
  function stringWave(m) {
    if (waves.has(m)) return waves.get(m);
    const real = new Float32Array(22), imag = new Float32Array(22);
    for (let i=1; i<real.length; i++) {
      const hz = U.mtof(m)*i;
      const body = .55 + .7*Math.exp(-Math.pow((hz-460)/210,2)) + .28*Math.exp(-Math.pow((hz-1350)/480,2));
      imag[i] = body/Math.pow(i,1.14);
    }
    const wave = A.ctx.createPeriodicWave(real,imag);
    waves.set(m,wave);
    return wave;
  }
  function bow(t, m, dur, vol, pan) {
    const c=A.ctx, g=output(t,pan,vol,dur,.64,Math.min(.42,dur*.48));
    const body=c.createBiquadFilter(); body.type='lowpass'; body.Q.value=-3;
    body.frequency.value=m<53?850:1450; body.connect(g);
    const vibrato=c.createOscillator(), depth=c.createGain();
    vibrato.frequency.value=4.6+(m%7)*.11; depth.gain.value=5;
    vibrato.connect(depth); vibrato.start(t); vibrato.stop(t+dur+.65);
    for (const cents of [-6,0,6]) {
      const osc=c.createOscillator(); osc.setPeriodicWave(stringWave(m)); osc.frequency.value=U.mtof(m);
      osc.detune.value=cents; depth.connect(osc.detune); osc.connect(body);
      osc.start(t+.009*(cents+6)); osc.stop(t+dur+.65);
    }
  }
  RP.concert = {
    score,
    step(st, bar, s, ch, unit, t, schedule) {
      if (s % 2) return 0;
      const id=st.id, calm=id==='dawn'||id==='lofi', row=score[id][bar%8], slot=s/2;
      const m=row[slot], beat=unit*4;
      if (m) {
        let length=1;
        while (slot+length<8 && !row[slot+length]) length++;
        const v=(slot===0 ? .099 : slot%2 ? .073 : .086)*(bar%8===4?1.1:1);
        schedule(t, tt=>A.piano(tt,m,(length+.44)*2*unit,v));
      }
      const [a,b,c,d]=ch.notes, bass=ch.bass < 34 ? ch.bass+12 : ch.bass;
      // 以不同的左手织体区分曲风。安可留白，副歌加入八度和弦。
      const figure = {
        dawn: bar%2 ? [bass,0,b,c,0,a,d||c,0] : [bass,a,b,0,c,0,b,0],
        lofi: [bass,0,a,0,c,0,bar===3?0:b,0],
        citypop: [bass,0,0,b,bass+12,0,c,0],
        synthwave: [bass,a,c,b,bass+12,a,c,b],
        breakbeat: [bass,0,b,0,bass+12,0,a,c]
      };
      const left = figure[id];
      if (!calm && bar%8 >= 4 && slot===0 && m) {
        schedule(t,tt=>A.piano(tt+.018,m-12,beat*1.75,.044));
      }
      if (id==='citypop' && slot===3) schedule(t,tt=>A.piano(tt+.015,d,beat*.69,.038));
      if (left[slot]) {
        const pitch=left[slot], hold=slot===0?beat*3.6:beat*1.55;
        schedule(t,tt=>A.piano(tt+(slot ? .014 : 0),pitch,hold,slot===0 ? .069 : .037));
      }
      if (s===0) {
        const [lo,mid,hi,answer]=strings[id][bar%4];
        schedule(t,tt=>{
          if (RP.settings.arrangement==='solo' || (id==='dawn' && bar<2)) return;
          const v = calm ? .029 : .032;
          bow(tt,lo,beat*3.86,v,-.48);
          if (id==='dawn' && bar<4) return;
          bow(tt+.04,mid,beat*3.65,v*.61,.22);
          bow(tt+.08,hi,beat*(answer?1.82:3.7),v*.61,.48);
          if (answer) bow(tt+beat*2,answer,beat*1.87,v*.65,.48);
        });
      }
      return m;
    },
    end(t) {
      [41,48,57,60,65,69,77].forEach((m,i)=>A.piano(t+.055*i,m,3,.061-i*.003));
    }
  };
})(window.RP);
