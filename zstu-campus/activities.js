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
.spot-pin.gate{background:#126654f2}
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
 const GATE_POS={x:424,z:513};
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
 let soloBoard=null; // {moves,winner}
 let countdownTimer=0,pendingUntil=0,countedStart=0;
 let gateOpen=0,gateDir=1,gateScanning=false;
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
 function checkWin(moves){
  const m=moves.at(-1);if(m==null)return null;
  const color=(moves.length-1)%2;
  for(const [dx,dz]of [[1,0],[0,1],[1,1],[1,-1]]){
   let n=1;for(const sign of [-1,1])for(let k=1;k<5;k++){
    const x=m%15+dx*k*sign,z=Math.floor(m/15)+dz*k*sign;if(x<0||x>14||z<0||z>14)break;
    const index=moves.indexOf(z*15+x);if(index<0||index%2!==color)break;n++
   }if(n>=5)return color;
  }
  return moves.length===225?'draw':null;
 }
 function finish(){
  const res=checkWin(state.moves);
  if(res==='draw')state.winner='draw';
  else if(res===0||res===1)state.winner=state.seats[res];
 }
 function aiMove(moves){
  const used=new Set(moves);
  let best=-1,bestScore=-1;
  const scoreCell=(cell,color)=>{
   const cx=cell%15,cz=Math.floor(cell/15);
   let total=0;
   for(const [dx,dz]of [[1,0],[0,1],[1,1],[1,-1]]){
    let n=1,open=0;
    for(const sign of [-1,1]){
     for(let k=1;k<5;k++){
      const x=cx+dx*k*sign,z=cz+dz*k*sign;if(x<0||x>14||z<0||z>14)break;
      const idx=moves.indexOf(z*15+x);
      if(idx<0){open++;break}
      if(idx%2!==color)break;
      n++;
     }
    }
    if(n>=5)total+=100000;
    else if(n===4)total+=open?10000:1200;
    else if(n===3)total+=open===2?2000:250;
    else if(n===2)total+=open===2?120:20;
   }
   return total;
  };
  for(let i=0;i<225;i++){
   if(used.has(i))continue;
   const x=i%15,z=Math.floor(i/15);
   const centerBias=(14-Math.abs(x-7)-Math.abs(z-7))*.1;
   const s=scoreCell(i,1)*1.05+scoreCell(i,0)+centerBias;
   if(s>bestScore){bestScore=s;best=i}
  }
  return best;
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
  if(!live()&&view==='board'){
   make('h2','图书馆 · 五子棋（单人人机）',dialog);
   if(!soloBoard)soloBoard={moves:[],winner:null};
   make('p','单人人机对战：你执黑棋 ●，电脑执白棋 ○',dialog);
   button('重新开始',dialog,()=>{soloBoard={moves:[],winner:null};render()});
   const statusText=soloBoard.winner==='draw'?'和棋！':soloBoard.winner===0?'恭喜你获胜！':soloBoard.winner===1?'电脑获胜，再来一局！':'轮到你落子';
   make('p',statusText,dialog);
   const board=make('div','',dialog);board.className='activity-board';
   const myTurn=!soloBoard.winner&&soloBoard.moves.length%2===0;
   for(let i=0;i<225;i++){
    const turn=soloBoard.moves.indexOf(i);
    const b=button(turn<0?'':turn%2?'○':'●',board,()=>{
     if(turn>=0||!myTurn)return;
     soloBoard.moves.push(i);
     soloBoard.winner=checkWin(soloBoard.moves);
     render();
     if(!soloBoard.winner){
      setTimeout(()=>{
       const ai=aiMove(soloBoard.moves);
       if(ai>=0){soloBoard.moves.push(ai);soloBoard.winner=checkWin(soloBoard.moves);if(view==='board')render()}
      },260);
     }
    });
    b.setAttribute('aria-label','第'+(Math.floor(i/15)+1)+'行第'+(i%15+1)+'列');
    b.disabled=turn>=0||!myTurn;
   }
   button('一起逛 · 选择大厅或邀请房',dialog,()=>{dialog.close();$('invite').click()});
   make('small','加入「一起逛」联机房间后可与同学实时对弈。',dialog);
   return
  }
  if(!live()&&view==='chat'){
   make('h2','房间聊天',dialog);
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

 // Refined ZSTU Xiasha Campus Details: Indoor Pool, Luckin Coffee, FamilyMart & Signboards
 (function buildCampusDetails(){
  function makeSign(title,sub,bg,fg,accent,w=4.6,h=1.35){
   const cv=document.createElement('canvas');cv.width=512;cv.height=160;
   const g=cv.getContext&&cv.getContext('2d');
   if(!g)return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:0xffffff}));
   g.fillStyle=bg;g.fillRect(0,0,512,160);
   g.strokeStyle=accent;g.lineWidth=10;g.strokeRect(5,5,502,150);
   g.textAlign='center';g.textBaseline='middle';
   g.fillStyle=fg;g.font='700 54px "PingFang SC","Microsoft YaHei",sans-serif';
   g.fillText(title,256,sub?62:80,468);
   if(sub){g.font='500 28px "PingFang SC","Microsoft YaHei",sans-serif';g.fillStyle=accent;g.fillText(sub,256,118,468)}
   const tex=new T.CanvasTexture(cv);tex.encoding=T.sRGBEncoding;
   const mat=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});
   return new T.Mesh(new T.PlaneGeometry(w,h),mat);
  }
  function addSignpost(x,z,rotY,title,sub,bg,fg,accent,w=4.4,h=1.25){
   const grp=new T.Group();
   const poleMat=new T.MeshLambertMaterial({color:0x4b5c5b});
   const pole=new T.Mesh(new T.BoxGeometry(.18,2.9,.18),poleMat);
   pole.position.y=1.45;grp.add(pole);
   const board=makeSign(title,sub,bg,fg,accent,w,h);
   board.position.y=3.15;grp.add(board);
   grp.position.set(x,groundAt(x,z),z);grp.rotation.y=rotY;scene.add(grp);
  }
  function addStore(x,z,rotY,brand,sub,bodyCol,signBg,signFg,accent,stripeCol){
   const grp=new T.Group();
   const body=new T.Mesh(new T.BoxGeometry(7.2,3.4,4.2),new T.MeshLambertMaterial({color:bodyCol}));
   body.position.y=1.7;grp.add(body);
   const awning=new T.Mesh(new T.BoxGeometry(7.5,.28,1.5),new T.MeshLambertMaterial({color:stripeCol}));
   awning.position.set(0,2.65,2.55);awning.rotation.x=.18;grp.add(awning);
   const winMat=new T.MeshBasicMaterial({color:0xcfe8ef,transparent:true,opacity:.85});
   const glass=new T.Mesh(new T.PlaneGeometry(5.6,1.8),winMat);
   glass.position.set(0,1.15,2.12);grp.add(glass);
   const sign=makeSign(brand,sub,signBg,signFg,accent,6.8,1.25);
   sign.position.set(0,3.45,2.14);grp.add(sign);
   // Small outdoor table & two stools
   const tMat=new T.MeshLambertMaterial({color:0xe8e0d0});
   const tbl=new T.Mesh(new T.CylinderGeometry(.55,.55,.08,12),tMat);
   tbl.position.set(2.2,.75,3.2);grp.add(tbl);
   const leg=new T.Mesh(new T.CylinderGeometry(.06,.08,.75,8),new T.MeshLambertMaterial({color:0x444c4d}));
   leg.position.set(2.2,.375,3.2);grp.add(leg);
   grp.position.set(x,groundAt(x,z),z);grp.rotation.y=rotY;scene.add(grp);
  }

  // Indoor Swimming Pool (游泳馆室内化顶棚与玻璃幕墙) over (646..726, 237..313) -> center (686, 275)
  const poolGrp=new T.Group();
  const px=686,pz=275,pw=76,pd=72;
  const roofMat=new T.MeshPhongMaterial({color:0xdceff5,transparent:true,opacity:.72,shininess:60,side:T.DoubleSide});
  const roofGeo=new T.CylinderGeometry(pw*.52,pw*.52,pd,20,1,false,0,Math.PI);
  roofGeo.rotateZ?.(Math.PI/2);roofGeo.rotateY?.(Math.PI/2);
  const roof=new T.Mesh(roofGeo,roofMat);
  roof.scale?.set(1,.28,1);roof.position.y=7.6;poolGrp.add(roof);
  const wallMat=new T.MeshLambertMaterial({color:0xe9f1f4,transparent:true,opacity:.55,side:T.DoubleSide});
  for(const sx of [-1,1]){
   const w=new T.Mesh(new T.BoxGeometry(.8,7.6,pd),wallMat);w.position.set(sx*pw*.49,3.8,0);poolGrp.add(w);
  }
  const backW=new T.Mesh(new T.BoxGeometry(pw,7.6,.8),wallMat);backW.position.set(0,3.8,-pd*.49);poolGrp.add(backW);
  const frontW=new T.Mesh(new T.BoxGeometry(pw,7.6,.8),wallMat);frontW.position.set(0,3.8,pd*.49);poolGrp.add(frontW);
  const poolSign=makeSign('游泳馆 · 室内泳池','ZSTU NATATORIUM','#164c63','#ffffff','#63d2ff',14,3.2);
  poolSign.position.set(0,6.2,pd*.5+0.2);poolGrp.add(poolSign);
  poolGrp.position.set(px,groundAt(px,pz),pz);
  scene.add(poolGrp);

  // Luckin Coffee (瑞幸咖啡 · 10号楼/学林街旁)
  addStore(615,127,0,'luckin coffee','瑞幸咖啡 · 教学区店',0xf5f7fa,'#0e2b5c','#ffffff','#7cb7ff',0x19468d);

  // FamilyMart (全家便利店 · 生活一区桂花园旁)
  addStore(651,127,0,'FamilyMart','全家便利店 · 桂花园旁',0xfafaf5,'#0b7a3e','#ffffff','#29b6f6',0x109148);

  // Campus Landmark Signposts (图书馆 / 2号楼 / 3号楼 / 万人体育场)
  addSignpost(430,348,0,'图书馆','图书信息中心','#123f38','#fff7de','#e6c76e',4.8,1.3);
  addSignpost(548,328,Math.PI/2,'2 号楼','综合教学楼','#174740','#ffffff','#8fd4bc',4.4,1.25);
  addSignpost(548,286,Math.PI/2,'3 号楼','教学实验楼','#174740','#ffffff','#8fd4bc',4.4,1.25);
  addSignpost(714,424,0.35,'万人体育场','绕圈跑道 · 跑步赛','#9e3e22','#fff7e2','#ffd37d',4.8,1.3);

  // Reusable helpers for patrolling guards, zebra crossings, bikes/ebikes, buses, booths, barriers
  const patrollingGuards=[];
  function addGuard(x,z,rotY=0,traffic=false,patrolDist=0,axis='x'){
   const g=new T.Group();
   const uniform=new T.MeshLambertMaterial({color:traffic?0x264860:0x1e354d});
   const vest=new T.MeshLambertMaterial({color:0xb8e62e});
   const skin=new T.MeshLambertMaterial({color:0xf2c8a0});
   const cap=new T.MeshLambertMaterial({color:0x182a3d});
   const legGeo=new T.BoxGeometry(.16,.68,.18);
   const legs=[];
   for(const sx of [-.11,.11]){const l=new T.Mesh(legGeo,uniform);l.position.set(sx,.34,0);g.add(l);legs.push(l)}
   const torso=new T.Mesh(new T.BoxGeometry(.44,.62,.26),traffic?vest:uniform);torso.position.y=.99;g.add(torso);
   const head=new T.Mesh(new T.BoxGeometry(.28,.3,.28),skin);head.position.y=1.48;g.add(head);
   const hat=new T.Mesh(new T.BoxGeometry(.34,.1,.36),cap);hat.position.set(0,1.66,.03);g.add(hat);
   if(traffic){
    const baton=new T.Mesh(new T.CylinderGeometry(.03,.03,.55,8),new T.MeshBasicMaterial({color:0xff4d2e}));
    baton.position.set(.32,1.28,.12);baton.rotation.z=-.5;g.add(baton);
   }
   const baseY=groundAt(x,z);
   g.position.set(x,baseY,z);g.rotation.y=rotY;scene.add(g);
   if(patrolDist>0)patrollingGuards.push({g,legs,baseX:x,baseZ:z,baseY,rotY,dist:patrolDist,axis,phase:Math.random()*6.28,traffic});
  }
  function addBooth(x,z,rotY=0){
   const b=new T.Group();
   const body=new T.Mesh(new T.BoxGeometry(2.6,2.7,2.4),new T.MeshLambertMaterial({color:0xeee8d8}));
   body.position.y=1.35;b.add(body);
   const roof=new T.Mesh(new T.BoxGeometry(3.0,.28,2.8),new T.MeshLambertMaterial({color:0x2b504a}));
   roof.position.y=2.82;b.add(roof);
   const glass=new T.Mesh(new T.PlaneGeometry(1.9,1.15),new T.MeshBasicMaterial({color:0x6fa8b8,side:T.DoubleSide}));
   glass.position.set(0,1.65,1.22);b.add(glass);
   b.position.set(x,groundAt(x,z),z);b.rotation.y=rotY;scene.add(b);
  }
  function addCarBarrier(x,z,rotY=0,width=4.6){
   const g=new T.Group();
   const post=new T.Mesh(new T.BoxGeometry(.42,1.15,.42),new T.MeshLambertMaterial({color:0xe89c28}));
   post.position.set(-width/2,.575,0);g.add(post);
   const bar=new T.Mesh(new T.BoxGeometry(width,.14,.14),new T.MeshBasicMaterial({color:0xe6492d}));
   bar.position.set(0,.98,0);g.add(bar);
   g.position.set(x,groundAt(x,z),z);g.rotation.y=rotY;scene.add(g);
  }
  function addTurnstile(x,z,rotY=0){
   const tg=new T.Group();
   const metal=new T.MeshLambertMaterial({color:0xd8dde0});
   const scr=new T.MeshBasicMaterial({color:0x2b7cb8});
   const arm=new T.MeshLambertMaterial({color:0xe86c3a,transparent:true,opacity:.88});
   for(const s of [-1,1]){
    const p=new T.Mesh(new T.BoxGeometry(.36,1.18,.82),metal);p.position.set(s*1.5,.59,0);tg.add(p);
    const sc=new T.Mesh(new T.BoxGeometry(.22,.18,.05),scr);sc.position.set(s*1.5,1.28,.16);tg.add(sc);
    const a=new T.Mesh(new T.BoxGeometry(1.2,.2,.07),arm);a.position.set(s*.72,.75,0);tg.add(a);
   }
   tg.position.set(x,groundAt(x,z),z);tg.rotation.y=rotY;scene.add(tg);
  }
  function addZebra(x,z,width,length,rotY=0){
   const g=new T.Group();
   const mat=new T.MeshBasicMaterial({color:0xf7f7f2});
   const count=Math.floor(width/1.15);
   for(let i=0;i<count;i++){
    const stripe=new T.Mesh(new T.PlaneGeometry(.58,length),mat);
    stripe.rotation.x=-Math.PI/2;
    stripe.position.set((i-(count-1)/2)*1.15,.03,0);
    g.add(stripe);
   }
   g.position.set(x,groundAt(x,z)+.02,z);g.rotation.y=rotY;scene.add(g);
  }
  function addBikeCluster(x,z,cols,rows,rotY=0,mix='mixed'){
   const g=new T.Group();
   const colors=mix==='qingju'?[0x15b89a,0x15b89a,0x2bc4a8,0x3ca360]:
                mix==='campus'?[0x1d9e58,0x15b89a,0x324759,0xbf4d3a]:
                [0x15b89a,0x1d9e58,0x2d4354,0xc94a38,0xd99b26,0x5b6c7a];
   const wheelGeo=new T.CylinderGeometry(.26,.26,.08,8);wheelGeo.rotateZ?.(Math.PI/2);
   const wheelMat=new T.MeshLambertMaterial({color:0x222629});
   for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const bike=new T.Group();
    const col=colors[(r*cols+c*3)%colors.length];
    const isEbike=col===0x1d9e58||(r+c)%4===0;
    const frame=new T.Mesh(new T.BoxGeometry(.12,isEbike?.52:.42,isEbike?1.25:1.05),new T.MeshLambertMaterial({color:col}));
    frame.position.y=.48;bike.add(frame);
    const w1=new T.Mesh(wheelGeo,wheelMat);w1.position.set(0,.26,.42);bike.add(w1);
    const w2=new T.Mesh(wheelGeo,wheelMat);w2.position.set(0,.26,-.42);bike.add(w2);
    const handle=new T.Mesh(new T.BoxGeometry(.52,.07,.07),wheelMat);handle.position.set(0,isEbike?.92:.82,.35);bike.add(handle);
    if(isEbike){const box=new T.Mesh(new T.BoxGeometry(.28,.22,.28),new T.MeshLambertMaterial({color:0x223036}));box.position.set(0,.8,-.42);bike.add(box)}
    bike.position.set((c-(cols-1)/2)*.95,0,(r-(rows-1)/2)*1.65);
    bike.rotation.y=((r+c)%3-1)*.08;
    g.add(bike);
   }
   g.position.set(x,groundAt(x,z),z);g.rotation.y=rotY;scene.add(g);
  }
  function addBusModel(color,roofText){
   const bus=new T.Group();
   const body=new T.Mesh(new T.BoxGeometry(2.7,2.45,7.2),new T.MeshLambertMaterial({color}));
   body.position.y=1.65;bus.add(body);
   const roof=new T.Mesh(new T.BoxGeometry(2.55,.22,6.8),new T.MeshLambertMaterial({color:0xf4f7f2}));
   roof.position.y=2.95;bus.add(roof);
   const winMat=new T.MeshBasicMaterial({color:0x243b4a});
   for(const sx of [-1.36,1.36]){
    const w=new T.Mesh(new T.PlaneGeometry(5.8,.95),winMat);w.position.set(sx,2.05,0);w.rotation.y=sx>0?Math.PI/2:-Math.PI/2;bus.add(w);
   }
   const front=new T.Mesh(new T.PlaneGeometry(2.25,1.05),winMat);front.position.set(0,2.05,3.62);bus.add(front);
   const wGeo=new T.CylinderGeometry(.45,.45,.28,12);wGeo.rotateZ?.(Math.PI/2);
   const wMat=new T.MeshLambertMaterial({color:0x1b1f22});
   for(const sx of [-1.3,1.3])for(const sz of [-2.15,2.15]){const w=new T.Mesh(wGeo,wMat);w.position.set(sx,.45,sz);bus.add(w)}
   if(roofText){
    const s=makeSign(roofText,'下沙校区接驳',color===0x2e8c57?'#1f6b40':'#165480','#ffffff','#e6f5b0',3.6,.72);
    s.position.set(0,3.45,0);bus.add(s);
   }
   return bus;
  }

  // 南大门 (424, 513): 左岗亭+人行门闸, 中间双车道车门闸, 右人行门闸+右岗亭, 2名巡逻保安
  addBooth(392,513,0);
  addTurnstile(401,513,0);
  addCarBarrier(417,513,0,5.2);
  addCarBarrier(431,513,0,5.2);
  addTurnstile(447,513,0);
  addBooth(456,513,0);
  addGuard(401,516.2,0,false,2.4,'x');
  addGuard(447,516.2,0,false,2.4,'x');

  // 小北门 (636, 156): 斑马线到桂花园 + 指挥交通保安 + 门外2名巡逻保安 + 双向刷脸门闸
  addZebra(636,144,10,16,0);
  addTurnstile(636,156,0);
  addGuard(636-4.2,158.2,0,false,2.2,'x');
  addGuard(636+4.2,158.2,0,false,2.2,'x');
  addGuard(636+5.6,133,Math.PI,true,1.4,'x');

  // 北大门 (424, 156): 斑马线到公园 + 左岗亭+双车门闸 + 右刷脸门闸+右岗亭 + 邮政收发室(右连着大门) + 绿色大巴(左留空车位)
  addZebra(424,144,12,16,0);
  addBooth(403,156,0);
  addCarBarrier(412,156,0,4.6);
  addCarBarrier(420,156,0,4.6);
  addTurnstile(434,156,0);
  addBooth(444,156,0);
  addGuard(412,158.4,0,false,2.2,'x');
  addGuard(434,158.4,0,false,2.2,'x');
  // 邮政收发室 (连着北大门右侧)
  addStore(440,163,Math.PI,'邮政收发室','中国邮政 · 北大门',0xf4f7f2,'#0d7a3c','#ffffff','#ffd84d',0x0d7a3c);
  // 校园绿色大巴 (左侧停2辆较小的，留出大片空车位)
  const parkedBus1=addBusModel(0x2e8c57,'校园大巴');parkedBus1.scale?.setScalar(.72);parkedBus1.position.set(405,groundAt(405,168),168);parkedBus1.rotation.y=Math.PI*.5;scene.add(parkedBus1);
  const parkedBus2=addBusModel(0x2e8c57,'');parkedBus2.scale?.setScalar(.72);parkedBus2.position.set(405,groundAt(405,172.5),172.5);parkedBus2.rotation.y=Math.PI*.5;scene.add(parkedBus2);

  // 东门 (826, 324): 2名巡逻保安 + 双向刷脸门闸
  addTurnstile(826,324,Math.PI/2);
  addGuard(828.2,324-4.6,-Math.PI/2,false,2.2,'z');
  addGuard(828.2,324+4.6,-Math.PI/2,false,2.2,'z');

  // 浙江理工大学大剧院入口 (351, 454)
  const theaterDoor=new T.Group();
  const doorGlass=new T.Mesh(new T.BoxGeometry(8.2,3.4,.35),new T.MeshBasicMaterial({color:0x1f3a4d,transparent:true,opacity:.85}));
  doorGlass.position.y=1.7;theaterDoor.add(doorGlass);
  const doorFrame=new T.Mesh(new T.BoxGeometry(9.0,.35,1.6),new T.MeshLambertMaterial({color:0xefe5d0}));
  doorFrame.position.set(0,3.5,.6);theaterDoor.add(doorFrame);
  const doorSign=makeSign('大剧院入口','浙江理工大学剧院','#1a3c59','#ffffff','#ffd87a',5.6,1.1);
  doorSign.position.set(0,4.2,.9);theaterDoor.add(doorSign);
  theaterDoor.position.set(362,groundAt(362,473),473);theaterDoor.rotation.y=0.55;scene.add(theaterDoor);

  // 西门 (202, 361): Small permanently closed gate, no turnstile/security
  const westGate=new T.Group();
  const barMat=new T.MeshLambertMaterial({color:0x3d464a});
  for(let i=-4;i<=4;i++){
   const bar=new T.Mesh(new T.CylinderGeometry(.07,.07,2.8,6),barMat);
   bar.position.set(0,1.4,i*.7);westGate.add(bar);
  }
  const rail=new T.Mesh(new T.BoxGeometry(.16,.14,6.4),barMat);rail.position.set(0,2.6,0);westGate.add(rail);
  const westSign=makeSign('西门 · 常年关闭','禁止通行','#8c2820','#ffffff','#ffd0c7',4.2,1.15);
  westSign.position.set(.2,3.4,0);westSign.rotation.y=Math.PI/2;westGate.add(westSign);
  westGate.position.set(202,groundAt(202,361),361);scene.add(westGate);

  // 图书馆一层高台阶 + 二楼入口平台 + 两侧电动车/自行车
  const libSteps=new T.Group();
  const stepMat=new T.MeshLambertMaterial({color:0xe8dec8});
  const stepCount=10,stepW=14,stepD=.85,stepH=.34;
  for(let i=0;i<stepCount;i++){
   const st=new T.Mesh(new T.BoxGeometry(stepW,stepH*(i+1),stepD),stepMat);
   st.position.set(0,stepH*(i+1)/2,-i*stepD);libSteps.add(st);
  }
  const landing=new T.Mesh(new T.BoxGeometry(stepW+2,stepH*stepCount,3.6),stepMat);
  landing.position.set(0,(stepH*stepCount)/2,-stepCount*stepD-1.5);libSteps.add(landing);
  libSteps.position.set(424,groundAt(424,299),299);scene.add(libSteps);
  addBikeCluster(412,300,5,2,0,'mixed');
  addBikeCluster(436,300,5,2,0,'mixed');

  // 教学区 & 宿舍楼下共享单车/电动车停放区 (2号楼两边与正前方最多!)
  addBikeCluster(556,338,8,3,0,'qingju'); // 2号楼外最多滴滴青桔
  addBikeCluster(538,322,4,2,Math.PI/2,'campus'); // 2号楼南侧/左侧停放区
  addBikeCluster(574,322,4,2,Math.PI/2,'qingju'); // 2号楼北侧/右侧停放区
  addBikeCluster(556,280,6,2,0,'qingju'); // 3号楼外
  addBikeCluster(704,132,7,2,0,'mixed');  // 一区宿舍楼下
  addBikeCluster(1010,132,7,2,0,'mixed'); // 二区宿舍楼下
  addBikeCluster(1284,132,7,2,0,'mixed'); // 三区宿舍楼下

  // 荷花池塘美化 (370, 389): 荷叶、荷花、木质小栈道与立牌
  const lotusGrp=new T.Group();
  const padMat=new T.MeshLambertMaterial({color:0x4b9450});
  const pinkMat=new T.MeshLambertMaterial({color:0xf28db2});
  const whiteMat=new T.MeshLambertMaterial({color:0xfff5fa});
  for(let i=0;i<26;i++){
   const a=i*2.399,r=3+Math.sqrt(i)*2.7;
   const px=Math.cos(a)*r,pz=Math.sin(a)*r;
   const pad=new T.Mesh(new T.CylinderGeometry(.9+(i%3)*.28,.9+(i%3)*.28,.08,10),padMat);
   pad.position.set(px,.06,pz);lotusGrp.add(pad);
   if(i%3===0){
    const flower=new T.Mesh(new T.ConeGeometry(.38,.45,6),i%2?pinkMat:whiteMat);
    flower.position.set(px,.28,pz);lotusGrp.add(flower);
   }
  }
  const bridge=new T.Mesh(new T.BoxGeometry(3.2,.24,10),new T.MeshLambertMaterial({color:0xa87c54}));
  bridge.position.set(0,.42,14);lotusGrp.add(bridge);
  lotusGrp.position.set(370,groundAt(370,389)+.12,389);scene.add(lotusGrp);
  addSignpost(370,411,0,'荷花池','蚕学馆水系景观','#1a5c4c','#ffffff','#f5a6c7',4.2,1.15);

  // 动态校园微公交接驳车 (玫瑰园 → 紫薇阁 → 东门 → 宝铎楼/2号楼钟楼站)
  const shuttle=addBusModel(0x2d80b8,'校园微公交');
  scene.add(shuttle);
  const routePts=[
   [916,130],[1149,130],[844,130],[844,324],[826,324],[662,324],[654,324],
   [662,324],[826,324],[844,324],[844,130],[1149,130],[916,130]
  ];
  let segIdx=0,segT=0,waitUntil=0;
  if(typeof window!=='undefined')window.__tickShuttle=(now,dt)=>{
   for(const pg of patrollingGuards){
    const s=Math.sin(now*.0012+pg.phase);
    const offset=s*pg.dist;
    const stride=Math.sin(now*.006+pg.phase)*.35;
    if(pg.axis==='x')pg.g.position.x=pg.baseX+offset;
    else pg.g.position.z=pg.baseZ+offset;
    pg.legs[0].rotation.x=stride;pg.legs[1].rotation.x=-stride;
    pg.g.position.y=pg.baseY+Math.abs(stride)*.06;
   }
   if(now<waitUntil)return;
   const a=routePts[segIdx],b=routePts[(segIdx+1)%routePts.length];
   const len=Math.max(1,Math.hypot(b[0]-a[0],b[1]-a[1]));
   const speed=18; // m/s
   segT+=dt*speed/len;
   if(segT>=1){
    segT=0;segIdx=(segIdx+1)%routePts.length;
    // Pause at 宝铎楼/2号楼钟楼站 or 玫瑰园
    if(segIdx===6||segIdx===0)waitUntil=now+3000;
   }
   const x=a[0]+(b[0]-a[0])*segT,z=a[1]+(b[1]-a[1])*segT;
   shuttle.position.set(x,groundAt(x,z),z);
   shuttle.rotation.y=Math.atan2(b[0]-a[0],b[1]-a[1]);
  };
 })();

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

 // South Gate bidirectional face-recognition turnstile
 const gateGroup=new T.Group();
 const metalMat=new T.MeshLambertMaterial({color:0xd8dde0});
 const screenIdleMat=new T.MeshBasicMaterial({color:0x2b7cb8});
 const screenOkMat=new T.MeshBasicMaterial({color:0x29c97a});
 const armMat=new T.MeshLambertMaterial({color:0xe86c3a,transparent:true,opacity:.88});
 const gateScreens=[];
 const gateArms=[];
 for(const side of [-1,1]){
  const post=new T.Mesh(new T.BoxGeometry(.42,1.25,.95),metalMat);
  post.position.set(side*3.2,.625,0);gateGroup.add(post);
  const head=new T.Mesh(new T.BoxGeometry(.34,.28,.34),metalMat);
  head.position.set(side*3.2,1.38,0);gateGroup.add(head);
  for(const faceDir of [-1,1]){
   const scr=new T.Mesh(new T.BoxGeometry(.24,.2,.05),screenIdleMat);
   scr.position.set(side*3.2,1.38,faceDir*.19);gateGroup.add(scr);gateScreens.push(scr);
  }
  const pivot=new T.Group();
  pivot.position.set(side*2.95,.78,0);
  const arm=new T.Mesh(new T.BoxGeometry(2.7,.22,.08),armMat);
  arm.position.set(-side*1.35,0,0);
  pivot.add(arm);
  gateGroup.add(pivot);
  gateArms.push({pivot,side});
 }
 gateGroup.position.set(GATE_POS.x,groundAt(GATE_POS.x,GATE_POS.z),GATE_POS.z);
 scene.add(gateGroup);

 function scanGate(){
  if(gateScanning)return;
  gateScanning=true;
  const entering=pos.z>GATE_POS.z;
  gateDir=entering?-1:1;
  toast('正在人脸识别…');
  setTimeout(()=>{
   gateScanning=false;
   gateOpen=Date.now()+6000;
   toast(entering?'识别成功 · 欢迎进校':'识别成功 · 祝您一路顺风');
  },450);
 }

 // Floating location sign pins (only shown when nearby in walk mode)
 const boardPin=make('button','♟ 五子棋比赛',document.body);boardPin.className='spot-pin board';boardPin.hidden=true;
 boardPin.onclick=()=>open('board');
 const racePin=make('button','🏃 跑步比赛',document.body);racePin.className='spot-pin';racePin.hidden=true;
 racePin.onclick=()=>open('race');
 const gatePin=make('button','🙂 刷脸开门',document.body);gatePin.className='spot-pin gate';gatePin.hidden=true;
 gatePin.onclick=scanGate;

 function placePin(el,x,y,z,maxDist,fallbackTop=false){
  if(!walk||travel||!raceHud.hidden){el.hidden=true;return}
  const dist=Math.hypot(pos.x-x,pos.z-z);
  if(dist>maxDist){el.hidden=true;return}
  if(dist<9){el.hidden=false;el.style.transform='translate(-50%,-50%)';el.style.left='50%';el.style.top='32%';return}
  const p=new THREE.Vector3(x,y,z).project(cam);
  if(p.z<0||p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1){
   if(fallbackTop){
    el.hidden=false;el.style.left='0';el.style.top='0';
    el.style.transform='translate('+Math.round(innerWidth/2)+'px,96px) translate(-50%,0)';
   }else el.hidden=true;
   return;
  }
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
  if(typeof window!=='undefined')window.__tickShuttle?.(t,dt);
  prev={x:pos.x,z:pos.z};
  meter.textContent='已行 '+(total/1000).toFixed(3)+' km';
  if(t-saved>5000){saved=t;try{localStorage.setItem('campus-distance',String(total))}catch{}}

  // Update physical location pins
  placePin(boardPin,BOARD_POS.x,groundAt(BOARD_POS.x,BOARD_POS.z)+2.8,BOARD_POS.z,45);
  placePin(racePin,RACE_POS.x,groundAt(RACE_POS.x,RACE_POS.z)+5.6,RACE_POS.z,95);
  const nearGate=Math.hypot(pos.x-GATE_POS.x,pos.z-GATE_POS.z)<14;
  const isGateOpen=Date.now()<gateOpen;
  placePin(gatePin,GATE_POS.x,groundAt(GATE_POS.x,GATE_POS.z)+2.2,GATE_POS.z,14,nearGate&&!isGateOpen);
  if(isGateOpen)gatePin.hidden=true;
  gateScreens.forEach(s=>s.material=isGateOpen?screenOkMat:screenIdleMat);
  for(const {pivot,side} of gateArms){
   const targetAngle=isGateOpen?side*gateDir*1.45:0;
   pivot.rotation.y+=(targetAngle-pivot.rotation.y)*Math.min(1,dt*8);
  }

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
