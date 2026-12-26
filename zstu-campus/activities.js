function setupActivities(){
 const room=friends.room,me=room.id;
 const make=(tag,text,parent)=>{const n=document.createElement(tag);n.textContent=text;if(parent)parent.append(n);return n};
 const button=(text,parent,fn)=>{const n=make('button',text,parent);n.onclick=fn;return n};
 const css=make('style','',document.head);
 css.textContent=`
.activity-hud{position:fixed;top:100px;left:12px;z-index:8;background:#fffdf5e8;color:#1b433c;padding:7px 11px;border-radius:16px;font:12px/1.45 "PingFang SC","Microsoft YaHei",sans-serif;box-shadow:0 4px 18px #18352f20;border:1px solid #fffc;display:flex;align-items:center;gap:8px}
.activity-hud button{margin:0;padding:0 11px;height:28px;border-radius:14px;background:#e6f2dc;color:#164f43;font-size:12px}
.activity-hud button:hover{background:#126654;color:#fff}
.activity-feed{position:fixed;top:148px;left:12px;z-index:12;display:flex;flex-direction:column;gap:6px;max-width:min(300px,84vw);pointer-events:none}
.activity-feed:empty{display:none}
.activity-toast{pointer-events:auto;background:#133b35ec;color:#fff;padding:8px 12px;border-radius:14px;font:13px/1.4 sans-serif;box-shadow:0 4px 16px #0c262340;border:1px solid #ffffff38;transition:opacity .45s,transform .45s;display:flex;flex-direction:column;gap:5px}
.activity-toast.fade{opacity:0;transform:translateY(-6px)}
.activity-toast-head{display:flex;align-items:center;justify-content:space-between;gap:10px}
.activity-toast-close{padding:0;margin:0;width:20px;height:20px;border-radius:50%;background:#ffffff24;color:#fff;font-size:12px;line-height:1}
.activity-toast audio{width:230px;max-width:100%;height:30px}
.activity-modal{width:min(480px,92vw);max-height:85vh;overflow:auto;background:#fffef5;color:#183f36;border:0;border-radius:22px;padding:22px;box-shadow:0 14px 60px #09222040}
.activity-modal button{padding:0 14px;height:36px;margin:3px;background:#e8f0e4;color:#154a3f;border-radius:18px;display:inline-flex}
.activity-modal button:hover{background:#126654;color:#fff}
.activity-modal h2{margin:0 0 10px;font-family:"Songti SC",serif}
.activity-board{display:grid;grid-template-columns:repeat(15,1fr);width:100%;aspect-ratio:1;background:#edcf9a;margin:10px 0;border-radius:6px;overflow:hidden}
.activity-board button{padding:0;margin:0;height:auto;border:1px solid #ad946c;border-radius:0;min-width:0;font-size:17px;background:transparent;display:flex;align-items:center;justify-content:center}
.activity-modal input{width:100%;padding:10px 12px;border:1px solid #b8ccb9;border-radius:10px;font:inherit;margin-bottom:8px;user-select:text}
.spot-pin{position:fixed;left:0;top:0;z-index:7;padding:0 12px;height:32px;border-radius:18px;background:#c7552ef2;color:#fff;border:1.5px solid #fffc;font:600 12px "PingFang SC",sans-serif;box-shadow:0 3px 12px #1a1b1b44;pointer-events:auto;cursor:pointer;white-space:nowrap}
.spot-pin.board{background:#5d4699f2}
.spot-pin:hover{transform:translate(-50%,-100%) scale(1.06)!important}
.race-hud{position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:11;background:#123732ee;color:#fff;border:1px solid #ffffff55;border-radius:20px;padding:8px 16px;display:flex;align-items:center;gap:14px;font:600 13px/1.2 "PingFang SC",sans-serif;box-shadow:0 6px 24px #0a201d48;white-space:nowrap}
.race-hud .race-time{font-variant-numeric:tabular-nums;font-size:16px;color:#ffd87a}
.race-hud .race-quit{height:26px;padding:0 10px;border-radius:13px;background:#ffffff24;color:#fff;font-size:12px}
.race-hud .race-quit:hover{background:#c7552e}
.race-countdown{position:fixed;inset:0;z-index:14;display:grid;place-items:center;pointer-events:none;font:900 96px "Songti SC",serif;color:#fff;text-shadow:0 6px 32px #0f2c27aa}
.race-list p{margin:6px 0;padding:6px 10px;background:#eff5ea;border-radius:10px}
@media(max-width:750px){
 .activity-hud{top:118px;left:12px;padding:5px 9px;font-size:11px;gap:6px}
 .activity-feed{top:160px}
 .race-hud{top:88px;padding:6px 12px;gap:10px;font-size:12px}
 .race-hud .race-time{font-size:14px}
}
`;
 const hud=make('div','',document.body);hud.className='activity-hud';
 const info=make('div','',hud);
 const meter=make('span','',info);
 const sep=make('span',' · ',info);
 const active=make('span','',info);
 button('聊天',hud,()=>open('chat'));

 // Transient chat/voice popup area (auto-hides)
 const feed=make('div','',document.body);feed.className='activity-feed';feed.setAttribute('aria-live','polite');

 // Race HUD (only shown while racing)
 const raceHud=make('div','',document.body);raceHud.className='race-hud';raceHud.hidden=true;
 const raceTimeEl=make('span','00:00.0',raceHud);raceTimeEl.className='race-time';
 const raceStepEl=make('span','0/16',raceHud);
 const raceDirEl=make('span','',raceHud);
 const raceRankEl=make('span','',raceHud);
 const raceQuitBtn=button('退出',raceHud,()=>quitRace());raceQuitBtn.className='race-quit';

 const countdownEl=make('div','',document.body);countdownEl.className='race-countdown';countdownEl.hidden=true;

 const dialog=make('dialog','',document.body);dialog.className='activity-modal';
 dialog.addEventListener('close',()=>{view=''});

 const BOARD_POS={x:422,z:348};
 const RACE_POS={x:720,z:431};
 const TRACK_CENTER={x:707,z:409};
 const CHECKPOINT_COUNT=16;
 const checkpointPos=i=>{
  const a=(i+1)*Math.PI*2/CHECKPOINT_COUNT;
  return {x:TRACK_CENTER.x+52*Math.cos(a),z:TRACK_CENTER.z+27*Math.sin(a),a};
 };

 let total=0,bestRace=0,prev,oldCode='',host='',state={seats:[],moves:[],winner:null,race:{}},rev=0,seen=-1,lastSend=0;
 let view='',recording=null,mic=null;
 let soloRace=null; // {step,start,finish,goAt}
 let countdownTimer=0;

 try{total=Number(localStorage.getItem('campus-distance'))||0}catch{}
 try{bestRace=Number(localStorage.getItem('campus-race-best'))||0}catch{}

 const name=id=>id===me?friends.player.profile.name:room.players.get(id)?.profile?.name||'同行者';
 const live=()=>room.phase==='online';
 const ids=()=>[me,...room.players.keys()].sort();
 const near=(id,x,z,r)=>{const p=id===me?friends.player:room.players.get(id);return p&&Math.hypot(p.x-x,p.z-z)<r};
 const fmtTime=ms=>{
  const s=Math.max(0,ms)/1000;
  const m=Math.floor(s/60);
  const rem=(s%60).toFixed(1).padStart(4,'0');
  return String(m).padStart(2,'0')+':'+rem;
 };

 function line(id,text,audio){
  const box=make('div','',feed);box.className='activity-toast';
  const head=make('div','',box);head.className='activity-toast-head';
  make('span',name(id)+' · '+text,head);
  const close=button('×',head,()=>box.remove());close.className='activity-toast-close';close.setAttribute('aria-label','关闭');
  let dismissMs=audio?15000:5000;
  let timer=setTimeout(dismiss,dismissMs);
  function dismiss(){
   box.classList.add('fade');
   setTimeout(()=>box.remove(),480);
  }
  if(audio){
   const a=make('audio','',box);a.controls=true;a.src=audio;
   a.onplay=()=>{clearTimeout(timer);timer=setTimeout(dismiss,20000)};
   a.onended=()=>{clearTimeout(timer);timer=setTimeout(dismiss,2200)};
  }
  while(feed.children.length>3)feed.firstChild.remove();
 }

 function send(type,data={}){if(!live())return toast('请先创建或加入「一起逛」房间');const e={type,...data};if(host===me)apply(me,e);else room.send(e)}
 function broadcast(){rev++;room.send({type:'state',state,rev})}
 function finish(){
  const m=state.moves.at(-1);if(!m)return;
  const color=(state.moves.length-1)%2;
  for(const [dx,dz]of [[1,0],[0,1],[1,1],[1,-1]]){
   let n=1;for(const sign of [-1,1])for(let k=1;k<5;k++){
    const x=m%15+dx*k*sign,z=Math.floor(m/15)+dz*k*sign;if(x<0||x>14||z<0||z>14)break;
    const index=state.moves.indexOf(z*15+x);if(index<0||index%2!==color)break;n++
   }if(n>=5)state.winner=state.seats[color]
  }
  if(state.moves.length===225&&!state.winner)state.winner='draw';
 }
 function apply(id,e){
  if(!e||typeof e.type!=='string'||![me,...room.players.keys()].includes(id))return;
  if(e.type==='chat'&&typeof e.text==='string'&&e.text.length<=240){line(id,e.text);return}
  if(e.type==='voice'&&typeof e.audio==='string'&&e.audio.length<360000&&/^data:audio\/(webm|ogg|mp4)(;codecs=[a-z0-9-]+)?;base64,[A-Za-z0-9+/=]+$/.test(e.audio)){line(id,'语音消息',e.audio);return}
  if(host!==me)return;
  let changed=true;
  if(e.type==='seat'&&near(id,BOARD_POS.x,BOARD_POS.z,25)&&state.seats.length<2&&!state.seats.includes(id)){state.seats.push(id);state.moves=[];state.winner=null}
  else if(e.type==='leaveBoard'&&state.seats.includes(id)){state.seats=state.seats.filter(x=>x!==id);state.moves=[];state.winner=null}
  else if(e.type==='move'&&state.seats.length===2&&!state.winner&&state.seats[state.moves.length%2]===id&&Number.isInteger(e.cell)&&e.cell>=0&&e.cell<225&&!state.moves.includes(e.cell)){state.moves.push(e.cell);finish()}
  else if(e.type==='raceJoin'&&near(id,RACE_POS.x,RACE_POS.z,95)){state.race[id]={step:0,start:Date.now()+3000,finish:0}}
  else if(e.type==='raceExit'){delete state.race[id]}
  else if(e.type==='checkpoint'&&state.race[id]&&!state.race[id].finish&&Date.now()>=state.race[id].start&&e.step===state.race[id].step&&e.step<CHECKPOINT_COUNT){
   const cp=checkpointPos(e.step);
   if(near(id,cp.x,cp.z,13)){state.race[id].step++;if(e.step===CHECKPOINT_COUNT-1)state.race[id].finish=Date.now()-state.race[id].start}else changed=false
  }else changed=false;
  if(changed){broadcast();if(view==='board'||view==='race')render()}
 }
 room.onEvent((id,e)=>{
  if(e.type==='state'&&id===host&&Number.isSafeInteger(e.rev)&&e.rev>seen&&e.state&&Array.isArray(e.state.seats)&&Array.isArray(e.state.moves)&&e.state.moves.length<=225&&e.state.race){
   state=e.state;seen=e.rev;if(view==='board'||view==='race')render()
  }else apply(id,e)
 });

 function runCountdown(startAt){
  clearInterval(countdownTimer);
  const update=()=>{
   const left=startAt-Date.now();
   if(left<=0){
    countdownEl.textContent='GO!';
    countdownEl.hidden=false;
    clearInterval(countdownTimer);
    setTimeout(()=>{countdownEl.hidden=true},650);
   }else{
    countdownEl.textContent=String(Math.ceil(left/1000));
    countdownEl.hidden=false;
   }
  };
  update();
  countdownTimer=setInterval(update,120);
 }

 function startRace(){
  if(!near(me,RACE_POS.x,RACE_POS.z,95))return toast('请先前往万人体育场入口');
  const goAt=Date.now()+3000;
  if(live()){
   soloRace=null;
   send('raceJoin');
  }else{
   soloRace={step:0,start:goAt,finish:0};
  }
  runCountdown(goAt);
  dialog.close();
  toast('准备起跑！沿发光路标跑满一圈');
 }

 function quitRace(){
  clearInterval(countdownTimer);
  countdownEl.hidden=true;
  if(soloRace)soloRace=null;
  if(live()&&state.race[me])send('raceExit');
  raceHud.hidden=true;
  toast('已退出跑步比赛');
 }

 function onRaceFinish(elapsed){
  let isNewBest=false;
  if(!bestRace||elapsed<bestRace){
   bestRace=elapsed;isNewBest=true;
   try{localStorage.setItem('campus-race-best',String(bestRace))}catch{}
  }
  toast(isNewBest?'新纪录！'+fmtTime(elapsed):'完赛！用时 '+fmtTime(elapsed));
  open('raceResult',{elapsed,isNewBest});
 }

 let resultData=null;
 function open(kind,extra=null){view=kind;resultData=extra;render();dialog.showModal()}

 function render(){
  if(!view)return;dialog.replaceChildren();button('关闭',dialog,()=>dialog.close());
  if(view==='chat'){
   make('h2','房间聊天',dialog);
   make('p','文字消息显示 5 秒后自动消失，语音条播放完自动收起。',dialog);
   const input=make('input','',dialog);input.maxLength=240;input.placeholder='说点什么…';
   input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();sendBtn.click()}};
   const sendBtn=button('发送',dialog,()=>{const text=input.value.trim();if(!text)return;if(!live())return toast('请先创建或加入「一起逛」房间');room.send({type:'chat',text});line(me,text);input.value=''});
   button(recording?'停止录音':'录制语音（最多 8 秒）',dialog,async()=>{
    if(!live())return toast('请先加入房间');
    if(recording){recording.stop();return}
    try{
     mic=await navigator.mediaDevices.getUserMedia({audio:true});
     recording=new MediaRecorder(mic,{audioBitsPerSecond:24000});const chunks=[],rec=recording;
     rec.ondataavailable=e=>chunks.push(e.data);
     rec.onstop=()=>{mic?.getTracks().forEach(t=>t.stop());mic=null;recording=null;
      const reader=new FileReader();reader.onload=()=>{if(reader.result.length<360000&&live()){room.send({type:'voice',audio:reader.result});line(me,'语音消息',reader.result)}};
      reader.readAsDataURL(new Blob(chunks,{type:rec.mimeType}));
      if(view==='chat')render();
     };rec.start();render();toast('录音中，8 秒后自动发送');setTimeout(()=>{if(rec.state==='recording')rec.stop()},8000)
    }catch{mic?.getTracks().forEach(t=>t.stop());recording=null;toast('无法录音，请检查麦克风权限与浏览器支持')}
   })
  }
  if(view==='board'){
   make('h2','图书馆 · 五子棋比赛',dialog);
   make('p',state.seats.map((id,i)=>(i?'白棋 ':'黑棋 ')+name(id)).join(' / ')||'等待玩家入座',dialog);
   button('加入棋局',dialog,()=>{if(!near(me,BOARD_POS.x,BOARD_POS.z,25))toast('请走到图书馆前的棋桌');else send('seat')});
   button('退出棋局',dialog,()=>send('leaveBoard'));
   make('p',state.winner?(state.winner==='draw'?'和棋':name(state.winner)+' 获胜'):state.seats.length===2?'轮到 '+name(state.seats[state.moves.length%2]):'两人入座后开始，其他人可以围观',dialog);
   const board=make('div','',dialog);board.className='activity-board';
   for(let i=0;i<225;i++){const turn=state.moves.indexOf(i);const b=button(turn<0?'':turn%2?'○':'●',board,()=>send('move',{cell:i}));b.setAttribute('aria-label','第'+(Math.floor(i/15)+1)+'行第'+(i%15+1)+'列');b.disabled=turn>=0||state.seats[state.moves.length%2]!==me||state.seats.length!==2||!!state.winner}
   make('small','关闭可退出围观。玩家离开房间时棋局重置。',dialog)
  }
  if(view==='race'){
   make('h2','万人体育场 · 绕圈跑步赛',dialog);
   make('p','沿发光路标依次跑过 16 个检查点，完成一圈计时。支持单人计时挑战和联机对战。点右侧「跑步」或按住 Shift 可加速奔跑。',dialog);
   if(bestRace)make('p','个人最佳纪录：'+fmtTime(bestRace),dialog);
   button(live()?'开始联机比赛':'开始单人计时',dialog,startRace);
   const activeRace=live()?state.race[me]:soloRace;
   if(activeRace&&!activeRace.finish)button('退出当前比赛',dialog,()=>{quitRace();dialog.close()});
   const list=make('div','',dialog);list.className='race-list';
   const entries=Object.entries(state.race).sort((a,b)=>(a[1].finish||Infinity)-(b[1].finish||Infinity));
   if(entries.length){
    make('h3','当前成绩',list);
    for(const [id,r]of entries)make('p',name(id)+' · '+(r.finish?fmtTime(r.finish):r.step+'/'+CHECKPOINT_COUNT+' 检查点'),list);
   }
  }
  if(view==='raceResult'&&resultData){
   make('h2',resultData.isNewBest?'🎉 新纪录完赛！':'🏁 比赛完成！',dialog);
   make('p','本圈用时：'+fmtTime(resultData.elapsed),dialog);
   if(bestRace)make('p','个人最佳：'+fmtTime(bestRace),dialog);
   if(live()){
    const list=make('div','',dialog);list.className='race-list';
    Object.entries(state.race).sort((a,b)=>(a[1].finish||Infinity)-(b[1].finish||Infinity))
     .forEach(([id,r],idx)=>make('p','#'+(idx+1)+' '+name(id)+' · '+(r.finish?fmtTime(r.finish):r.step+'/'+CHECKPOINT_COUNT),list));
   }
   button('再来一局',dialog,startRace);
  }
 }

 // 3D Markers at Library Entrance (Gomoku) & Stadium Entrance (Running Race)
 const tableMat=new T.MeshLambertMaterial({color:0x8e6fb8});
 const table=new T.Group();
 const top=new T.Mesh(new T.BoxGeometry(3,.25,3),tableMat);top.position.y=1;table.add(top);
 for(const x of [-1,1])for(const z of [-1,1]){const leg=new T.Mesh(new T.BoxGeometry(.18,1,.18),tableMat);leg.position.set(x,.5,z);table.add(leg)}
 table.position.set(BOARD_POS.x,groundAt(BOARD_POS.x,BOARD_POS.z),BOARD_POS.z);scene.add(table);

 // Stadium start/finish arch
 const arch=new T.Group();
 const pillarMat=new T.MeshLambertMaterial({color:0xd86035});
 const bannerMat=new T.MeshLambertMaterial({color:0xfff1cc});
 for(const side of [-3.4,3.4]){
  const p=new T.Mesh(new T.BoxGeometry(.55,4.6,.55),pillarMat);p.position.set(side,2.3,0);arch.add(p);
 }
 const crossbar=new T.Mesh(new T.BoxGeometry(7.6,.85,.48),bannerMat);crossbar.position.set(0,4.55,0);arch.add(crossbar);
 arch.position.set(RACE_POS.x,groundAt(RACE_POS.x,RACE_POS.z),RACE_POS.z);
 arch.rotation.y=0.35;
 scene.add(arch);

 // Track checkpoints (ring + vertical glowing beacon on next checkpoint)
 const markers=[];
 const cpIdleMat=new T.MeshBasicMaterial({color:0xb992f0,transparent:true,opacity:.55});
 const cpActiveMat=new T.MeshBasicMaterial({color:0xff7a2f});
 const cpDoneMat=new T.MeshBasicMaterial({color:0x3bbd7c,transparent:true,opacity:.5});
 const beamMat=new T.MeshBasicMaterial({color:0xffb84d,transparent:true,opacity:.28,depthWrite:false});
 for(let i=0;i<CHECKPOINT_COUNT;i++){
  const cp=checkpointPos(i),group=new T.Group();
  const ring=new T.Mesh(new T.CylinderGeometry(1.15,1.15,.22,16),cpIdleMat);ring.position.y=.12;group.add(ring);
  const beam=new T.Mesh(new T.CylinderGeometry(.35,1.0,9,14,1,true),beamMat);beam.position.y=4.6;beam.visible=false;group.add(beam);
  group.position.set(cp.x,groundAt(cp.x,cp.z),cp.z);
  scene.add(group);
  markers.push({group,ring,beam});
 }

 // Floating location sign pins (only shown when nearby in walk mode)
 const boardPin=make('button','♟ 五子棋比赛',document.body);boardPin.className='spot-pin board';boardPin.hidden=true;
 boardPin.onclick=()=>open('board');
 const racePin=make('button','🏃 跑步比赛',document.body);racePin.className='spot-pin';racePin.hidden=true;
 racePin.onclick=()=>open('race');

 function placePin(el,x,y,z,maxDist){
  if(!walk||travel){el.hidden=true;return}
  const dist=Math.hypot(pos.x-x,pos.z-z);
  if(dist>maxDist){el.hidden=true;return}
  const p=new THREE.Vector3(x,y,z).project(cam);
  if(p.z<0||p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1){el.hidden=true;return}
  el.hidden=false;
  el.style.transform='translate('+Math.round((p.x+1)*innerWidth/2)+'px,'+Math.round((1-p.y)*innerHeight/2)+'px) translate(-50%,-100%)';
 }

 let saved=0,checkAt=0,prevRemoteFinish=0;
 function tick(t,dt){
  if(oldCode!==room.code){oldCode=room.code;state={seats:[],moves:[],winner:null,race:{}};host='';seen=-1;feed.replaceChildren()}
  const elected=ids()[0];if(elected!==host){host=elected;seen=-1;rev=0;if(live()&&host===me)broadcast()}
  if(host===me&&live()&&t-lastSend>1500){
   lastSend=t;const valid=ids();if(state.seats.some(id=>!valid.includes(id))){state.seats=[];state.moves=[];state.winner=null}
   for(const id of Object.keys(state.race))if(!valid.includes(id))delete state.race[id];
   broadcast()
  }
  if(prev&&walk&&!travel){const d=Math.hypot(pos.x-prev.x,pos.z-prev.z);if(d<dt*18&&d>0)total+=d}
  prev={x:pos.x,z:pos.z};
  meter.textContent='已行 '+(total/1000).toFixed(3)+' km';
  active.textContent=live()?'在线 '+(room.players.size+1)+' 人':'单人漫游';
  if(t-saved>5000){saved=t;try{localStorage.setItem('campus-distance',String(total))}catch{}}

  // Update physical location pins
  placePin(boardPin,BOARD_POS.x,groundAt(BOARD_POS.x,BOARD_POS.z)+2.8,BOARD_POS.z,45);
  placePin(racePin,RACE_POS.x,groundAt(RACE_POS.x,RACE_POS.z)+5.6,RACE_POS.z,95);

  // Active race state (solo or multiplayer)
  const race=live()?state.race[me]:soloRace;
  const racing=!!race&&!race.finish;
  markers.forEach((m,i)=>{
   m.group.visible=racing;
   if(!racing)return;
   if(i<race.step){m.ring.material=cpDoneMat;m.beam.visible=false;m.ring.scale.setScalar(.8)}
   else if(i===race.step){
    m.ring.material=cpActiveMat;m.beam.visible=true;
    const pulse=1.25+.18*Math.sin(t*.008);
    m.ring.scale.set(pulse,1,pulse);
   }else{m.ring.material=cpIdleMat;m.beam.visible=false;m.ring.scale.setScalar(.7)}
  });

  if(racing){
   raceHud.hidden=false;
   const elapsed=Date.now()-race.start;
   raceTimeEl.textContent=elapsed<0?'准备…':fmtTime(elapsed);
   raceStepEl.textContent=race.step+'/'+CHECKPOINT_COUNT;
   const cp=checkpointPos(race.step);
   const dist=Math.round(Math.hypot(cp.x-pos.x,cp.z-pos.z));
   raceDirEl.textContent='距下个路标 '+dist+'m';
   if(live()){
    const sorted=Object.entries(state.race).sort((a,b)=>(b[1].step-a[1].step)||((a[1].finish||Infinity)-(b[1].finish||Infinity)));
    const idx=sorted.findIndex(([id])=>id===me);
    raceRankEl.textContent=idx>=0?'第 '+(idx+1)+' 名':'';
   }else{
    raceRankEl.textContent=bestRace?'最佳 '+fmtTime(bestRace):'';
   }
   if(walk&&!travel&&elapsed>=0&&t-checkAt>250){
    if(near(me,cp.x,cp.z,13)){
     checkAt=t;
     if(live()){
      send('checkpoint',{step:race.step});
     }else{
      soloRace.step++;
      if(soloRace.step>=CHECKPOINT_COUNT){
       soloRace.finish=Date.now()-soloRace.start;
       raceHud.hidden=true;
       onRaceFinish(soloRace.finish);
      }
     }
    }
   }
  }else{
   raceHud.hidden=true;
   if(live()&&race?.finish&&race.finish!==prevRemoteFinish){
    prevRemoteFinish=race.finish;
    onRaceFinish(race.finish);
   }
  }
 }
 addEventListener('pagehide',()=>{mic?.getTracks().forEach(t=>t.stop());clearInterval(countdownTimer)});
 return {tick,lifted(){return false}}
}
