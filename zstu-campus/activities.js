function setupActivities(){
 const room=friends.room,me=room.id;
 const make=(tag,text,parent)=>{const n=document.createElement(tag);n.textContent=text;if(parent)parent.append(n);return n};
 const button=(text,parent,fn)=>{const n=make('button',text,parent);n.onclick=fn;return n};
 const css=make('style','',document.head);
 css.textContent=`
.activity-hud{position:fixed;top:166px;left:25px;z-index:8;background:#fffdf5e8;color:#1b433c;padding:7px 11px;border-radius:16px;font:12px/1.45 "PingFang SC","Microsoft YaHei",sans-serif;box-shadow:0 4px 18px #18352f20;border:1px solid #fffc;display:flex;align-items:center;gap:8px}
.activity-hud button{margin:0;padding:0 11px;height:28px;border-radius:14px;background:#e6f2dc;color:#164f43;font-size:12px}
.activity-hud button:hover{background:#126654;color:#fff}
.activity-stats{display:flex;align-items:center;white-space:nowrap;font-variant-numeric:tabular-nums}
.activity-visits{margin-left:9px;padding-left:9px;border-left:1px solid #1b433c38}
.activity-visits strong{color:#126654}
@media(max-width:480px){.activity-stats{flex-direction:column;align-items:flex-start}.activity-visits{margin:0;padding:0;border:0}}
.activity-feed{position:fixed;top:218px;left:25px;z-index:12;display:flex;flex-direction:column;gap:6px;max-width:min(300px,84vw);pointer-events:none}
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
.spot-pin:hover{filter:brightness(1.1)}
.race-hud{position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:11;background:#123732ee;color:#fff;border:1px solid #ffffff55;border-radius:20px;padding:8px 16px;display:flex;align-items:center;gap:14px;font:600 13px/1.2 "PingFang SC",sans-serif;box-shadow:0 6px 24px #0a201d48;white-space:nowrap}
.race-hud .race-time{font-variant-numeric:tabular-nums;font-size:16px;color:#ffd87a}
.race-hud .race-quit{height:26px;padding:0 10px;border-radius:13px;background:#ffffff24;color:#fff;font-size:12px}
.race-hud .race-quit:hover{background:#c7552e}
.race-countdown{position:fixed;inset:0;z-index:14;display:grid;place-items:center;pointer-events:none;font:900 96px "Songti SC",serif;color:#fff;text-shadow:0 6px 32px #0f2c27aa}
.race-list p{margin:6px 0;padding:6px 10px;background:#eff5ea;border-radius:10px}
@media(max-width:750px){
 .activity-hud{top:128px;left:12px;padding:5px 9px;font-size:11px;gap:6px}
 .activity-feed{top:174px}
 .race-hud{top:128px;padding:6px 8px;gap:6px;font-size:11px;max-width:96vw;flex-wrap:wrap;justify-content:center}
 .race-hud .race-time{font-size:14px}
}
.activity-modal button{float:none}
.activity-modal>button:first-child{float:right}
.activity-board{grid-template-rows:repeat(15,1fr)}
.activity-board button{line-height:1;font-size:clamp(13px,4vw,20px)}
.activity-board button:disabled{opacity:1;cursor:default}
.activity-board button:disabled:hover{background:transparent}
.activity-toast-head span{overflow-wrap:anywhere}
body:has(.race-hud:not([hidden])) .activity-hud,body:has(#stylist[open]) .activity-hud{display:none}
@media(max-height:550px){.activity-hud{top:auto;bottom:82px;left:10px}.activity-feed{top:112px}.race-hud{top:115px}}
`;
 const hud=make('div','',document.body);hud.className='activity-hud';
 const info=make('div','',hud);info.className='activity-stats';
 const meter=make('span','',info);
 const visits=make('span','累计访问 ',info);visits.className='activity-visits';
 const count=make('strong','—',visits);count.id='campus-views';
 make('span',' 次',visits);
 button('活动',hud,()=>open('menu'));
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
 dialog.addEventListener('close',()=>{if(!dialog.open){view='';cancelVoice()}});

 const BOARD_POS={x:421,z:348};
 const RACE_POS={x:735,z:405};
 const CHECKPOINT_COUNT=16;
 function checkpointPos(index){
  const step=(index+1)%CHECKPOINT_COUNT,section=step%8;
  const angle=(section-2)*Math.PI/4;
  const side=step<8?1:-1;
  if(section===0)return {x:705+side*30,z:405};
  if(section===1||section===7)return {x:705+side*(section===1?30:-30),z:405-side*14};
  return {x:705+side*30*Math.cos(angle),z:405-side*(28+30*Math.sin(angle))}
 }

 let total=0,bestRace=0,prev,oldCode='',host='',state={seats:[],moves:[],winner:null,race:{}},rev=0,seen=-1,lastSend=0;
 let view='',voice=null,lastChat=0;
 const chatSeen=new Map();
 function cancelVoice(){
  const pending=voice;voice=null;
  if(!pending)return;
  clearTimeout(pending.timer);
  if(pending.recorder?.state==='recording')pending.recorder.stop();
  pending.stream?.getTracks().forEach(track=>track.stop())
 }
 let soloRace=null; // {step,start,finish,goAt}
 let countdownTimer=0,pendingUntil=0,countedStart=0;
 const currentRace=()=>soloRace||(live()?state.race[me]:null);
 const inRace=()=>!!pendingUntil||!!(currentRace()&&!currentRace().finish);

 try{total=Number(localStorage.getItem('campus-distance'))||0}catch{}
 try{bestRace=Number(localStorage.getItem('campus-race-best'))||0}catch{}

 const name=id=>id===me?friends.player.profile.name:room.players.get(id)?.profile?.name||'同行者';
 const live=()=>room.phase==='online';
 const joined=id=>id===me?room.joinedAt:room.players.get(id)?.joinedAt;
 const ids=()=>[me,...room.players.keys()].sort((left,right)=>(joined(left)||0)-(joined(right)||0)||left.localeCompare(right));
 const near=(id,x,z,r)=>{const p=id===me?pos:room.players.get(id);return p&&Math.hypot(p.x-x,p.z-z)<r};
 const fmtTime=ms=>{
  const s=Math.round(Math.max(0,ms)/100)/10;
  const m=Math.floor(s/60);
  const rem=(s%60).toFixed(1).padStart(4,'0');
  return String(m).padStart(2,'0')+':'+rem;
 };

 function line(id,text,audio){
  if(friends.muted?.has(id))return;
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

 function send(type,data={}){if(!live())return toast('请先进入公共大厅或邀请房');const e={type,...data};if(host===me)apply(me,e);else if(type==='seat'||type==='raceJoin'||type==='checkpoint')room.send(e,{...friends.player,x:pos.x,z:pos.z});else room.send(e)}
 function broadcast(){rev++;room.send({type:'state',state,rev})}
 function finish(){
  const m=state.moves.at(-1);if(m===undefined)return;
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
  if(e.type==='chat'&&typeof e.text==='string'&&e.text.length<=240){
   const now=Date.now();if(room.public&&now-(chatSeen.get(id)||0)<1200)return;
   chatSeen.set(id,now);line(id,e.text);return
  }
  if(e.type==='voice'&&!room.public&&typeof e.audio==='string'&&e.audio.length<360000&&/^data:audio\/(webm|ogg|mp4)(;codecs=[a-z0-9-]+)?;base64,[A-Za-z0-9+/=]+$/.test(e.audio)){line(id,'语音消息',e.audio);return}
  if(host!==me)return;
  let changed=true;
  if(e.type==='seat'&&near(id,BOARD_POS.x,BOARD_POS.z,25)&&state.seats.length<2&&!state.seats.includes(id)){state.seats.push(id);state.moves=[];state.winner=null}
  else if(e.type==='leaveBoard'&&state.seats.includes(id)){state.seats=state.seats.filter(x=>x!==id);state.moves=[];state.winner=null}
  else if(e.type==='rematch'&&state.winner&&state.seats.includes(id)){state.moves=[];state.winner=null;state.seats.reverse()}
  else if(e.type==='move'&&state.seats.length===2&&!state.winner&&state.seats[state.moves.length%2]===id&&Number.isInteger(e.cell)&&e.cell>=0&&e.cell<225&&!state.moves.includes(e.cell)){state.moves.push(e.cell);finish()}
  else if(e.type==='raceJoin'&&near(id,RACE_POS.x,RACE_POS.z,95)){state.race[id]={step:0,start:Date.now()+3000,finish:0}}
  else if(e.type==='raceExit'){delete state.race[id]}
  else if(e.type==='checkpoint'&&state.race[id]&&!state.race[id].finish&&Date.now()>=state.race[id].start&&e.step===state.race[id].step&&e.step<CHECKPOINT_COUNT){
   const cp=checkpointPos(e.step);
   if(near(id,cp.x,cp.z,9)){state.race[id].step++;if(e.step===CHECKPOINT_COUNT-1)state.race[id].finish=Date.now()-state.race[id].start}else changed=false
  }else changed=false;
  if(changed){broadcast();if(view==='board'||view==='race')render()}
 }
 room.onEvent((id,e)=>{
  if(!e||!room.players.has(id)||!live())return;
  if(e.type==='state'&&id===host&&Number.isSafeInteger(e.rev)&&e.rev>seen){
   const next=e.state;
   if(!next||!Array.isArray(next.seats)||next.seats.length>2||!Array.isArray(next.moves)||next.moves.length>225||
    next.moves.some(cell=>!Number.isInteger(cell)||cell<0||cell>=225)||new Set(next.moves).size!==next.moves.length||
    !next.race||typeof next.race!=='object'||Object.values(next.race).some(result=>!result||!Number.isInteger(result.step)||result.step<0||result.step>16||!Number.isFinite(result.start)||!Number.isFinite(result.finish)||(result.step===16)!==(result.finish>0)))return;
   if(JSON.stringify(next)===JSON.stringify(state)){seen=e.rev;return}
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
  countdownTimer=setInterval(update,120);update();
 }

 function startRace(){
  if(inRace())return;
  walk=true;go(6,true);
  soloRace=null;
  checkAt=0;prevRemoteFinish=0;countedStart=0;
  if(live()){
   delete state.race[me];
   pendingUntil=Date.now()+6000;
   send('raceJoin')
  }else soloRace={step:0,start:Date.now()+3000,finish:0};
  dialog.close();
  toast('准备起跑！沿发光路标跑满一圈');
 }

 function quitRace(){
  clearInterval(countdownTimer);
  countdownEl.hidden=true;
  if(!soloRace&&live())send('raceExit');
  pendingUntil=0;soloRace=null;delete state.race[me];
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
  if(view==='menu'){
   make('h2','校园活动',dialog);
   make('p','选一项活动，直接前往场地。',dialog);
   function visit(index,kind){
    walk=true;go(index,true);view=kind;render()
   }
   button('体育场 · 跑一圈',dialog,()=>visit(6,'race'));
   button('图书馆 · 五子棋',dialog,()=>visit(4,'board'))
  }
  if(!live()&&(view==='chat'||view==='board')){
   make('h2',view==='chat'?'房间聊天':'双人五子棋',dialog);
   make('p','进入公共大厅和其他访客一起玩，或创建邀请房只和朋友一起逛。',dialog);
   button('一起逛 · 选择大厅或邀请房',dialog,()=>{dialog.close();$('invite').click()});
   return
  }
  if(view==='chat'){
   make('h2',room.public?'大厅聊天':'房间聊天',dialog);
   make('p',room.public?'大厅里的所有访客都能看到你的消息。请友善发言，不要透露个人信息。可在「一起逛」名单里屏蔽某人的消息。':'文字消息显示 5 秒后自动消失，语音条播放完自动收起。',dialog);
   const input=make('input','',dialog);input.maxLength=240;input.placeholder='说点什么…';
   input.onkeydown=event=>{if(event.key==='Enter'&&!event.isComposing){event.preventDefault();sendBtn.click()}};
   const feedback=make('p','',dialog);
   const sendBtn=button('发送',dialog,async()=>{
    const text=input.value.trim(),code=room.code;
    if(!text)return;
    if(room.public&&Date.now()-lastChat<1500){feedback.textContent='发得有点快，稍等一下再发';return}
    sendBtn.disabled=true;
    const sent=await room.send({type:'chat',text});
    sendBtn.disabled=false;
    if(!sent||code!==room.code){feedback.textContent='发送失败，请检查房间连接';return}
    lastChat=Date.now();
    line(me,text);feedback.textContent='已发送';
    if(input.value.trim()===text)input.value=''
   });
   if(room.public){make('small','语音消息只在邀请房开放。',dialog);return}
   const label='录制语音（最多 8 秒）';
   const voiceBtn=button(label,dialog,async()=>{
    if(voice){if(voice.recorder?.state==='recording')voice.recorder.stop();return}
    if(!live()){feedback.textContent='连接已断开';return}
    const session=voice={code:room.code};
    const valid=()=>voice===session&&dialog.open&&view==='chat'&&live()&&room.code===session.code;
    try{
     voiceBtn.disabled=true;
     const stream=await navigator.mediaDevices.getUserMedia({audio:true});
     if(!valid()){stream.getTracks().forEach(track=>track.stop());return}
     session.stream=stream;
     const recorder=session.recorder=new MediaRecorder(stream,{audioBitsPerSecond:24000}),chunks=[];
     recorder.ondataavailable=event=>chunks.push(event.data);
     recorder.onstop=()=>{
      clearTimeout(session.timer);stream.getTracks().forEach(track=>track.stop());
      if(!valid())return;
      voiceBtn.disabled=true;
      const reader=new FileReader();
      reader.onloadend=async()=>{
       if(!valid())return;
       const audio=reader.result;
       const sent=typeof audio==='string'&&audio.length<360000&&await room.send({type:'voice',audio});
       if(!valid())return;
       if(sent)line(me,'语音消息',audio);
       feedback.textContent=sent?'语音已发送':'语音发送失败，请缩短录音或检查连接';
       voice=null;voiceBtn.disabled=false;voiceBtn.textContent=label
      };
      reader.readAsDataURL(new Blob(chunks,{type:recorder.mimeType}))
     };
     recorder.start();voiceBtn.disabled=false;voiceBtn.textContent='停止并发送';
     feedback.textContent='录音中，8 秒后自动发送。关闭可取消。';
     session.timer=setTimeout(()=>{if(recorder.state==='recording')recorder.stop()},8000)
    }catch{
     if(voice===session){cancelVoice();feedback.textContent='无法录音，请检查麦克风权限';voiceBtn.disabled=false}
    }
   })
  }
  if(view==='board'){
   make('h2','图书馆 · 五子棋比赛',dialog);
   make('p',state.seats.map((id,i)=>(i?'白棋 ':'黑棋 ')+name(id)).join(' / ')||'等待玩家入座',dialog);
   if(state.seats.includes(me))button('退出棋局',dialog,()=>send('leaveBoard'));
   else if(state.seats.length<2)button('加入棋局',dialog,()=>send('seat'));
   if(state.winner&&state.seats.includes(me))button('再来一局',dialog,()=>send('rematch'));
   make('p',state.winner?(state.winner==='draw'?'和棋':name(state.winner)+' 获胜'):state.seats.length===2?'轮到 '+name(state.seats[state.moves.length%2]):'两人入座后开始，其他人可以围观',dialog);
   const board=make('div','',dialog);board.className='activity-board';
   for(let i=0;i<225;i++){const turn=state.moves.indexOf(i);const b=button(turn<0?'':turn%2?'○':'●',board,()=>send('move',{cell:i}));b.setAttribute('aria-label','第'+(Math.floor(i/15)+1)+'行第'+(i%15+1)+'列');b.disabled=turn>=0||state.seats[state.moves.length%2]!==me||state.seats.length!==2||!!state.winner}
   make('small',room.public?'大厅里任何靠近棋桌的访客都可以入座。关闭可退出围观，玩家离开时棋局重置。':'关闭可退出围观。玩家离开房间时棋局重置。',dialog)
  }
  if(view==='race'){
   make('h2','万人体育场 · 绕圈跑步赛',dialog);
   make('p','沿发光路标依次跑过 16 个检查点，完成一圈计时。支持单人计时挑战和联机对战。点右侧「跑步」或按住 Shift 可加速奔跑。',dialog);
   if(bestRace)make('p','个人最佳纪录：'+fmtTime(bestRace),dialog);
   const activeRace=currentRace();
   if(!inRace())button(live()?'开始联机比赛':'开始单人计时',dialog,startRace);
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
 arch.rotation.y=0;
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
  if(!walk||travel||!raceHud.hidden){el.hidden=true;return}
  const dist=Math.hypot(pos.x-x,pos.z-z);
  if(dist>maxDist){el.hidden=true;return}
  if(dist<9){el.hidden=false;el.style.transform='translate(-50%,-50%)';el.style.left='50%';el.style.top='32%';return}
  const p=new THREE.Vector3(x,y,z).project(cam);
  if(p.z<0||p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1){el.hidden=true;return}
  el.style.left='0';el.style.top='0';el.hidden=false;
  el.style.transform='translate('+Math.round((p.x+1)*innerWidth/2)+'px,'+Math.round((1-p.y)*innerHeight/2)+'px) translate(-50%,-100%)';
 }

 let saved=0,checkAt=0,prevRemoteFinish=0;
 function tick(t,dt){
  if(voice&&!live()){cancelVoice();if(dialog.open)dialog.close()}
  if(oldCode!==room.code){
   if(soloRace?.finish)soloRace=null;
   cancelVoice();
   oldCode=room.code;state={seats:[],moves:[],winner:null,race:{}};host='';seen=-1;feed.replaceChildren();
   chatSeen.clear();
   pendingUntil=0;prevRemoteFinish=0;
   if(!soloRace){clearInterval(countdownTimer);countdownEl.hidden=true}
   if(dialog.open)dialog.close()
  }
  const elected=live()?ids()[0]:'';if(elected!==host){host=elected;seen=-1;rev=0;if(live()&&host===me)broadcast()}
  if(host===me&&live()&&t-lastSend>1500){
   lastSend=t;const valid=ids();if(state.seats.some(id=>!valid.includes(id))){state.seats=[];state.moves=[];state.winner=null;if(view==='board')render()}
   for(const id of Object.keys(state.race))if(!valid.includes(id))delete state.race[id];
   broadcast()
  }
  if(prev&&walk&&!travel){const d=Math.hypot(pos.x-prev.x,pos.z-prev.z);if(d<dt*18&&d>0)total+=d}
  prev={x:pos.x,z:pos.z};
  meter.textContent='已行 '+(total/1000).toFixed(3)+' km';
  if(t-saved>5000){saved=t;try{localStorage.setItem('campus-distance',String(total))}catch{}}

  // Update physical location pins
  placePin(boardPin,BOARD_POS.x,groundAt(BOARD_POS.x,BOARD_POS.z)+2.8,BOARD_POS.z,45);
  placePin(racePin,RACE_POS.x,groundAt(RACE_POS.x,RACE_POS.z)+5.6,RACE_POS.z,95);

  // Active race state (solo or multiplayer)
  if(!live()&&!soloRace){pendingUntil=0;clearInterval(countdownTimer);countdownEl.hidden=true}
  const race=currentRace();
  if(race)pendingUntil=0;
  if(pendingUntil&&Date.now()>pendingUntil){quitRace();toast('未收到开赛确认，请重试')}
  if(race&&!race.finish&&countedStart!==race.start){countedStart=race.start;runCountdown(race.start)}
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
   const relative=Math.atan2(cp.x-pos.x,pos.z-cp.z)+pos.a;
   const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(relative*4/Math.PI)%8+8)%8];
   raceDirEl.textContent=arrow+' '+dist+' m';
   if(!soloRace&&live()){
    const sorted=Object.entries(state.race).sort((a,b)=>(b[1].step-a[1].step)||((a[1].finish||Infinity)-(b[1].finish||Infinity)));
    const idx=sorted.findIndex(([id])=>id===me);
    raceRankEl.textContent=idx>=0?'第 '+(idx+1)+' 名':'';
   }else{
    raceRankEl.textContent=bestRace?'最佳 '+fmtTime(bestRace):'';
   }
   if(walk&&!travel&&elapsed>=0&&t-checkAt>250){
    if(Math.hypot(pos.x-cp.x,pos.z-cp.z)<5){
     checkAt=t;
     if(!soloRace&&live()){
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
   if(!soloRace&&live()&&race?.finish&&race.finish!==prevRemoteFinish){
    prevRemoteFinish=race.finish;
    onRaceFinish(race.finish);
   }
  }
 }
 addEventListener('pagehide',()=>{cancelVoice();clearInterval(countdownTimer)});
 return {tick,lifted(){return false},get waiting(){return !!pendingUntil||Date.now()<currentRace()?.start},onTravel(){if(inRace())quitRace();prev=null}}
}
