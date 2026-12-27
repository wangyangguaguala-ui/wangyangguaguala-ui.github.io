(function (RP) {
  'use strict';
  const pieces = RP.repertoire = [];
  RP.addScores = rows => {
    for (const [title,composer,mode,bpm,duration,packed] of rows) {
      let events;
      pieces.push({title,composer,mode,bpm,duration,get events(){
        if(events)return events;
        const bytes=atob(packed);
        const word=pos=>bytes.charCodeAt(pos)+256*bytes.charCodeAt(pos+1);
        events=[];
        let time=.12;
        for(let pos=0;pos<bytes.length;pos+=7){
          time+=word(pos)/1000;
          const length=word(pos+2)/1000,velocity=bytes.charCodeAt(pos+5),staff=bytes.charCodeAt(pos+6);
          let pitch=bytes.charCodeAt(pos+4);
          const guitar=mode==='guitar'||(mode==='duet'&&staff===1);
          if(guitar){
            while(pitch<40)pitch+=12;
            while(pitch>83)pitch-=12;
          }
          const part=guitar?'guitar':pitch<60?'left':'right';
          const volume=(guitar?.144:.061)*(velocity/90)*(staff===1?1:.78);
          events.push({time,pitch,length,part,volume});
        }
        return events;
      }});
    }
  };
  function piece(title, composer, mode, bpm, score) {
    const events = [], beat = 60 / bpm;
    function note(at, pitch, length, part, volume) {
      const time = beat * at + .12;
      events.push({ time, pitch, length: length * beat, part, volume });
    }
    score(note);
    events.sort((first, second) => first.time - second.time);
    const duration = Math.max(...events.map(event => event.time + event.length)) + .85;
    pieces.push({ title, composer, mode, bpm, events, duration });
  }

  piece('D 大调卡农', '约翰·帕赫贝尔', 'duet', 72, note => {
    const ground=[38,45,47,42,43,38,43,45];
    const phrases=[
      [78,76,74,73,71,69,71,73],
      [74,73,71,69,67,66,67,64],
      [62,66,69,67,66,62,66,64,62,59,62,69,67,71,69,67],
      [66,62,64,73,74,78,81,69,71,67,69,66,62,74,74,73],
      [74,73,74,62,61,69,64,66,62,74,73,71,73,78,81,83,
       79,78,76,79,78,76,74,73,71,69,67,66,64,67,66,64],
      [62,64,66,67,69,64,69,67,66,71,69,67,69,67,66,64,
       62,59,71,73,74,73,71,69,67,66,64,71,69,71,69,67],
      [78,76,74,73,71,69,71,73],
      [74,73,71,69,67,66,67,64]
    ];
    for(let cycle=0;cycle<11;cycle++){
      const base=cycle*8, dynamics=.82+.18*Math.sin(Math.PI*cycle/10);
      ground.forEach((pitch,beat)=>{
        note(base+beat,pitch,1.22,'left',.055*dynamics);
        if(!cycle)note(base+beat+.045,pitch+12,.98,'guitar',.082);
      });
      ['right','guitar','right'].forEach((part,voice)=>{
        const phrase=phrases[cycle-voice-1];
        if(!phrase)return;
        const step=8/phrase.length;
        phrase.forEach((pitch,slot)=>{
          const volume=[.076,.141,.045][voice]*dynamics*(slot%2?.86:1);
          note(base+slot*step+.016*voice,pitch-(voice===1?12:0),step*1.14,part,volume);
        });
      });
    }
    note(88,38,3.8,'left',.048);
    [57,62,66].forEach((pitch,slot)=>note(88.025+slot*.055,pitch,3,'guitar',.092));
    note(88.19,74,3.5,'right',.064);
  });

  piece('第一号裸体舞曲', '埃里克·萨蒂', 'piano', 75, note => {
    const tune = [78,81,79,78,73,71,73,74,69];
    for (let bar = 0; bar < 20; bar++) {
      const at = bar * 3, odd = bar % 2;
      note(at, odd ? 38 : 43, 2.95, 'left', .065);
      const chord = odd ? [54,57,61] : [59,62,66];
      chord.forEach((pitch,index) => note(at + 1 + index * .019,pitch,1.87,'left',.031));
    }
    for (const start of [13,37]) {
      tune.forEach((pitch,index) => note(start+index,pitch,index===8?6.9:1.06,'right',.076));
    }
    note(57,69,3,'right',.041);
  });

  piece('致爱丽丝', '路德维希·范·贝多芬', 'piano', 72, note => {
    const rows = [
      [76,75,76,75,76,71,74,72],
      [69,0,0,60,64,69],[71,0,0,64,68,71],
      [72,0,0,64,76,75],[76,75,76,71,74,72],
      [69,0,0,60,64,69],[71,0,0,64,72,71],[69,0,0,0,76,75],
      [76,75,76,71,74,72],[69,0,0,60,64,69],[71,0,0,64,68,71],
      [72,0,0,64,76,75],[76,75,76,71,74,72],
      [69,0,0,60,64,69],[71,0,0,64,72,71],[69,0,0,0,0,0]
    ];
    const bass = {69:[45,52,57],71:[40,52,56],72:[45,52,57]};
    let step = 0;
    rows.forEach((row,bar) => {
      const at = step/4;
      if (bass[row[0]]) bass[row[0]].forEach((pitch,index) => note(at+index/4,pitch,1.44-index/4,'left',.049));
      row.forEach((pitch,index) => {
        if (pitch) note(at+index/4,pitch,bar===15?2.5:row[index+1]===0?.78:.29,'right',index===0?.098:.073);
      });
      step += row.length;
    });
  });

  piece('欢乐颂', '路德维希·范·贝多芬', 'guitar', 102, note => {
    const lines = [
      [66,66,67,69,69,67,66,64,62,62,64,66,[66,1.5],[64,.5],[64,2]],
      [66,66,67,69,69,67,66,64,62,62,64,66,[64,1.5],[62,.5],[62,2]],
      [64,64,66,62,64,[66,.5],[67,.5],66,62,64,[66,.5],[67,.5],66,64,62,64,[57,2]]
    ];
    const harmony = [[50,57,62],[45,52,61],[50,57,62],[45,52,61],
      [50,57,62],[45,52,61],[50,57,62],[50,57,62],
      [45,52,61],[50,57,62],[45,52,61],[45,52,61]];
    [0,1,2,1].forEach((line,index) => {
      let at = 16 * index;
      for (const value of lines[line]) {
        const [pitch,length] = Array.isArray(value)?value:[value,1];
        note(at,pitch,length*1.06,'guitar',.21);
        at += length;
      }
      for (let bar=0;bar<4;bar++) {
        const chord = harmony[line*4+bar];
        [0,1,2,1,0,1,2,1].forEach((tone,slot) => {
          if(index===3 && bar===3 && slot>4)return;
          note(index*16+bar*4+slot*.5+.035,chord[tone],tone===0?1.9:.86,'guitar',tone===0?.115:.064);
        });
      }
    });
  });

  piece('C 大调前奏曲', '约翰·塞巴斯蒂安·巴赫', 'duet', 74, note => {
    const harmony = [
      [48,52,55,60,64],[48,50,57,62,65],[47,50,55,62,65],[48,52,55,60,64],
      [48,52,57,64,69],[48,50,54,57,62],[47,50,55,62,67],[47,48,52,55,60],
      [45,48,52,55,60],[38,45,50,54,60],[43,47,50,55,59]
    ];
    harmony.forEach((chord,bar) => {
      for(const half of [0,2]){
        const at=bar*4+half;
        [0,1,2,3,4,2,3,4].forEach((tone,slot) => {
          const guitar=slot>=5;
          note(at+slot/4,chord[tone],tone<2?1.95-slot/4:.53,guitar?'guitar':tone<2?'left':'right',guitar?.158:tone<2?.052:.071);
        });
      }
    });
    harmony.at(-1).forEach((pitch,index) => note(44+index*.07,pitch,2.8,'right',.049));
    note(44.42,67,2.45,'guitar',.164);
  });

  const samples = new Map();
  RP.audio.guitar = function (time, pitch, length, volume) {
    const audio=RP.audio, ctx=audio.ctx;
    if (!samples.has(pitch)) {
      const rate=32000, buffer=ctx.createBuffer(1,rate*4,rate);
      const data=buffer.getChannelData(0), frequency=RP.util.mtof(pitch), random=RP.util.rng(pitch);
      for(let harmonic=1;harmonic<=13;harmonic++) {
        const hz=frequency*harmonic*Math.sqrt(1+.000025*harmonic*harmonic);
        const resonance=1+.6*Math.exp(-Math.pow((hz-196)/70,2));
        const gain=.61*resonance*Math.sin(harmonic*.65)/Math.pow(harmonic,1.2);
        const damping=Math.exp(-(.94+harmonic*.57+hz/1700)/rate);
        const phase=2*Math.PI*hz/rate, coef=2*Math.cos(phase)*damping;
        let prev=0, prior=-gain*Math.sin(phase)/damping;
        for(let index=0;index<Math.min(data.length,rate*9/(1+harmonic*.55));index++){
          const next=coef*prev-damping*damping*prior;
          data[index]+=next;
          prior=prev;prev=next;
        }
      }
      for(let index=0;index<1200;index++)data[index]+=(random()-.5)*.052*Math.exp(-index/220);
      samples.set(pitch,buffer);
    }
    const source=ctx.createBufferSource(), gain=ctx.createGain(), pan=ctx.createStereoPanner?ctx.createStereoPanner():ctx.createGain();
    source.buffer=samples.get(pitch);
    if(pan.pan)pan.pan.value=.26;
    gain.gain.setValueAtTime(0,time);
    gain.gain.linearRampToValueAtTime(volume,time+.003);
    gain.gain.setTargetAtTime(0,time+length,.075);
    source.connect(gain);gain.connect(pan);pan.connect(audio.music);
    source.start(time);source.stop(time+length+.45);
  };
})(window.RP);
