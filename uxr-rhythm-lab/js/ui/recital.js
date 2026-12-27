(function(RP){
  'use strict';
  const audio=RP.audio, byId=RP.util.el, pieces=RP.repertoire;
  const labels={piano:'钢琴独奏',guitar:'吉他指弹',duet:'钢琴与吉他',vocal:'持麦演唱'};
  const player=RP.recital={active:false,focused:false,playing:false,mode:'piano',time:0,keys:[],left:0,right:0,pick:0,fret:.37,leftX:.21,rightX:-.21};
  const format=seconds=>Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
  const local=new Audio(), waveform=new Float32Array(256);
  let index=0,offset=0,startAt=0,cursor=0,version=0,continuous=false,ensure,previewState,media;
  let queue=[];
  function filterList(){
    const query=byId('songSearch').value.trim().toLowerCase(), type=byId('songType').value;
    queue=[];
    pieces.forEach((piece,slot)=>{
      const match=(type==='all'||(type==='local'?piece.local:piece.mode===type))&&
        (piece.title+' '+piece.composer).toLowerCase().includes(query);
      byId('recitalList').children[slot].hidden=!match;
      if(match)queue.push(slot);
    });
    byId('recitalList').scrollTop=0;
    byId('songCount').textContent=queue.length+' 首 · 点歌即听';
    byId('noSongs').hidden=!!queue.length;
    byId('trackPrev').disabled=byId('trackNext').disabled=!queue.length;
  }
  function advance(direction){
    if(!queue.length)return;
    const position=queue.indexOf(index);
    select(queue[position<0?(direction>0?0:queue.length-1):(position+direction+queue.length)%queue.length]);
  }
  const current=()=>pieces[index];
  const elapsed=()=>current().local ? local.currentTime : player.playing ? Math.max(0,audio.now()-startAt) : offset;

  function drawList(){
    const list=byId('recitalList');
    list.replaceChildren();
    pieces.forEach((piece,slot)=>{
      const button=document.createElement('button');
      button.type='button';
      button.innerHTML='<em></em><span><b></b><small></small></span><time></time>';
      button.querySelector('b').textContent=piece.title;
      button.querySelector('small').textContent=piece.composer+' · '+labels[piece.mode];
      button.querySelector('time').textContent=piece.duration?format(piece.duration):'—';
      button.onclick=()=>select(slot);
      list.append(button);
    });
    filterList();
  }
  function refresh(){
    const piece=current();
    byId('trackName').textContent=piece.title;
    byId('trackState').textContent=(player.playing?'演出中':'已暂停')+' · '+labels[piece.mode];
    byId('trackPlay').textContent=player.playing?'Ⅱ':'▶';
    byId('trackPlay').setAttribute('aria-label',player.playing?'暂停':'播放');
    byId('trackDuration').textContent=format(piece.duration);
    byId('trackSeek').max=piece.duration;
    byId('trackSeek').disabled=!piece.duration;
    [...byId('recitalList').children].forEach((button,slot)=>{
      button.setAttribute('aria-current',String(index===slot));
      button.querySelector('em').textContent=slot===index&&player.playing?'♫':String(slot+1).padStart(2,'0');
    });
  }
  function pause(){
    version++;
    offset=elapsed();
    local.pause();
    if(player.playing && !current().local)audio.releaseMusic();
    player.playing=false;
    refresh();
  }
  function schedule(){
    if(!player.playing || current().local)return;
    const events=current().events, now=audio.now();
    while(cursor<events.length && events[cursor].time+startAt<now+.23){
      const event=events[cursor++], time=event.time+startAt;
      if(time<now-.1)continue;
      const instrument=event.part==='guitar'?audio.guitar:audio.piano;
      instrument(Math.max(now,time),event.pitch,event.length,event.volume);
    }
  }
  async function play(){
    const token=++version;
    try{
      await ensure();
      if(token!==version || !player.active)return;
      if(current().local){
        if(!media){media=audio.ctx.createMediaElementSource(local);media.connect(audio.bus)}
        if(local.ended)local.currentTime=0;
        await local.play();
        if(token!==version)return;
      }else{
        if(offset>=current().duration-.05)offset=0;
        startAt=audio.now()-offset+.035;
        cursor=current().events.findIndex(event=>event.time>=offset-.001);
        if(cursor<0)cursor=current().events.length;
      }
      player.playing=true;
      schedule();
      refresh();
    }catch(error){
      if(token!==version)return;
      pause();
      byId('musicMessage').textContent='暂时无法播放，请检查音频格式或浏览器声音设置。';
    }
  }
  function select(slot){
    pause();
    index=(slot+pieces.length)%pieces.length;
    offset=0;
    if(current().local){
      if(local.src!==current().url)local.src=current().url;
      else if(local.readyState)local.currentTime=0;
      byId('localMode').value=current().mode;
    }
    player.mode=current().mode;
    byId('musicMessage').textContent=current().local?'本地伴演根据音量起伏动作，不上传文件。':'本地音频只在当前页面播放，不会上传。';
    refresh();
    const list=byId('recitalList'), row=list.children[index];
    if(row.offsetTop<list.scrollTop || row.offsetTop+row.offsetHeight>list.scrollTop+list.clientHeight)
      list.scrollTop=row.offsetTop-(list.clientHeight-row.offsetHeight)/2;
    play();
  }
  function finished(){
    if(continuous&&queue.length)advance(1);
    else{
      pause();
      offset=current().duration;
      byId('trackState').textContent='演出结束 · '+labels[player.mode];
    }
  }
  function animate(time){
    player.keys.length=0;
    player.left=player.right=player.pick=0;
    if(current().local){
      if(audio.analyser)audio.analyser.getFloatTimeDomainData(waveform);
      const intensity=Math.sqrt(waveform.reduce((total,value)=>total+value*value,0)/waveform.length);
      const motion=player.playing?Math.min(1,intensity*10):0;
      player.voice=motion*(.63+.37*Math.sin(time*16));
      player.left=motion*(.5+.5*Math.cos(time*5));
      player.right=motion*(.5+.5*Math.cos(time*8));
      player.pick=motion*(.5+.5*Math.cos(time*13));
      player.leftX=.23+.08*Math.cos(time*2);
      player.rightX=-.21+.085*Math.sin(time*2.5);
      player.fret=.38+.04*Math.sin(time);
      return;
    }
    let low=54,high=69,guitar=62;
    for(const event of current().events){
      if(event.time>time)break;
      const age=time-event.time, pressure=Math.max(0,1-age/.26);
      if(event.part==='guitar'){
        guitar=event.pitch;
        player.pick=Math.max(player.pick,pressure);
      }else{
        if(age<Math.min(.5,event.length))player.keys.push(event.pitch);
        player[event.part]=Math.max(player[event.part],pressure);
        if(event.part==='left')low=event.pitch;
        else high=event.pitch;
      }
    }
    player.leftX=RP.util.clamp((61-low)*.023,.085,.35);
    player.rightX=RP.util.clamp((61-high)*.023,-.35,-.085);
    player.fret=.365+.055*Math.sin(guitar*.53);
  }
  player.update=ctx=>{
    const time=Math.min(elapsed(),current().duration||Infinity);
    if(player.playing && !current().local && time>=current().duration){finished();return}
    player.time=time;
    ctx.phase=time*current().bpm/60;
    animate(time);
    const slider=byId('trackSeek');
    if(!slider.matches(':active'))slider.value=time;
    const label=format(time);
    if(byId('trackAt').textContent!==label)byId('trackAt').textContent=label;
  };
  function focusStage(focused){
    player.focused=focused;
    byId('recitalProgram').hidden=focused;
    byId('stageOnly').setAttribute('aria-expanded',String(!focused));
    byId('stageOnly').textContent=focused?'打开曲单':'只看舞台';
    RP.char3d.resetView();
    RP.stage.resize();
  }
  player.close=()=>{
    pause();
    player.active=false;
    byId('recital').hidden=true;
    document.body.classList.remove('in-recital');
    focusStage(false);
    byId('openRecital').focus();
  };
  player.init=(ensureAudio,setPreview)=>{
    ensure=ensureAudio;previewState=setPreview;
    drawList();
    byId('openRecital').onclick=()=>{
      if(RP.game.active)return;
      if(RP.seq.running){RP.seq.stop();audio.releaseMusic();previewState(false)}
      player.active=true;
      document.body.classList.add('in-recital');
      byId('recital').hidden=false;
      if(RP.char3d.state==='sleep'){RP.char3d.ready=true;RP.char3d.state='ready';document.body.classList.add('gl-ready')}
      if(RP.char3d.state==='idle')RP.char3d.load();
      RP.char3d.resetView();
      RP.stage.resize();
      select(index);
      byId('trackPlay').focus({preventScroll:true});
    };
    byId('leaveRecital').onclick=player.close;
    byId('stageOnly').onclick=()=>focusStage(!player.focused);
    byId('trackPlay').onclick=()=>player.playing?pause():play();
    byId('songSearch').oninput=filterList;
    byId('songType').onchange=filterList;
    byId('trackPrev').onclick=()=>advance(-1);
    byId('trackNext').onclick=()=>advance(1);
    byId('continuous').onclick=()=>{
      continuous=!continuous;
      byId('continuous').setAttribute('aria-pressed',String(continuous));
    };
    byId('trackSeek').oninput=event=>{
      const next=Number(event.target.value);
      if(current().local){local.currentTime=next;return}
      const resume=player.playing;
      pause();offset=next;
      if(resume)play();
    };
    byId('chooseMusic').onclick=()=>byId('musicFile').click();
    let backgroundPause=false;
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden){
        backgroundPause=player.active&&player.playing&&current().local;
        if(backgroundPause)pause();
      }else if(backgroundPause){
        backgroundPause=false;
        if(player.active&&current().local)play();
      }
    });
    byId('musicFile').onchange=event=>{
      const files=Array.from(event.target.files);
      if(!files.length)return;
      event.target.value='';
      const first=pieces.length;
      for(const file of files){
        pieces.push({title:file.name.replace(/\.[^.]+$/,''),composer:'本地音乐',url:URL.createObjectURL(file),local:true,mode:byId('localMode').value,duration:0,bpm:80});
      }
      byId('songSearch').value='';
      byId('songType').value='local';
      drawList();
      select(first);
    };
    local.onloadedmetadata=()=>{
      if(!Number.isFinite(local.duration)||current().url!==local.currentSrc)return;
      current().duration=local.duration;
      byId('recitalList').children[index].querySelector('time').textContent=format(local.duration);
      refresh();
    };
    local.onended=()=>{if(current().local&&player.playing)finished()};
    byId('localMode').onchange=event=>{
      if(!current().local)return;
      current().mode=event.target.value;
      player.mode=current().mode;
      drawList();refresh();
    };
    setInterval(schedule,50);
  };
})(window.RP);
