function setupActivities(){
 const room=friends.room,me=room.id;
 const make=(tag,text,parent)=>{const n=document.createElement(tag);n.textContent=text;if(parent)parent.append(n);return n};
 const button=(text,parent,fn)=>{const n=make('button',text,parent);n.onclick=fn;return n};
 const css=make('style','',document.head);
 css.textContent='.activity-hud{position:fixed;top:100px;left:12px;z-index:8;background:#fffdf5e8;color:#493c64;padding:9px;border-radius:14px;font:13px sans-serif}.activity-hud button{margin:3px;padding:7px;border-radius:10px}.activity-feed{max-width:270px;max-height:130px;overflow:auto}.activity-feed audio{width:235px;height:30px}.activity-modal{width:min(480px,92vw);max-height:85vh;overflow:auto;background:#faf5ff;color:#493c64;border:0;border-radius:22px;padding:20px}.activity-modal button{padding:9px;margin:3px}.activity-board{display:grid;grid-template-columns:repeat(15,1fr);width:100%;aspect-ratio:1;background:#edcf9a}.activity-board button{padding:0;margin:0;border:1px solid #ad946c;border-radius:0;min-width:0;font-size:17px;background:transparent}.activity-modal input{width:95%;padding:10px}.activity-feed p{margin:5px}';
 const hud=make('div','',document.body);hud.className='activity-hud';
 const meter=make('div','',hud),active=make('div','',hud),bar=make('div','',hud);
 const feed=make('div','',hud);feed.className='activity-feed';feed.setAttribute('aria-live','polite');
 const dialog=make('dialog','',document.body);dialog.className='activity-modal';
 let total=0,prev,oldCode='',host='',state={seats:[],moves:[],winner:null,carry:{},race:{}},rev=0,seen=-1,lastSend=0;
 let view='',racing=false,raceStep=0,raceStart=0,recording=null,mic=null;
 try{total=Number(localStorage.getItem('campus-distance'))||0}catch{}
 const name=id=>id===me?friends.player.profile.name:room.players.get(id)?.profile?.name||'同行者';
 const live=()=>room.phase==='online';
 const ids=()=>[me,...room.players.keys()].sort();
 const near=(id,x,z,r)=>{const p=id===me?friends.player:room.players.get(id);return p&&Math.hypot(p.x-x,p.z-z)<r};
 function line(id,text,audio){
  const row=make('p',name(id)+' · '+text,feed);
  if(audio){const a=make('audio','',row);a.controls=true;a.src=audio}
  while(feed.children.length>10)feed.firstChild.remove();feed.scrollTop=feed.scrollHeight;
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
  if(e.type==='liftAsk'&&e.target===me){if(confirm(name(id)+' 想举起你一起跑，是否同意？'))send('liftAccept',{carrier:id});return}
  if(host!==me)return;
  let changed=true;
  if(e.type==='seat'&&near(id,422,348,25)&&state.seats.length<2&&!state.seats.includes(id)){state.seats.push(id);state.moves=[];state.winner=null}
  else if(e.type==='leaveBoard'&&state.seats.includes(id)){state.seats=state.seats.filter(x=>x!==id);state.moves=[];state.winner=null}
  else if(e.type==='move'&&state.seats.length===2&&!state.winner&&state.seats[state.moves.length%2]===id&&Number.isInteger(e.cell)&&e.cell>=0&&e.cell<225&&!state.moves.includes(e.cell)){state.moves.push(e.cell);finish()}
  else if(e.type==='liftAccept'&&e.carrier!==id&&(e.carrier===me||room.players.has(e.carrier))&&near(id,(e.carrier===me?friends.player:room.players.get(e.carrier)).x,(e.carrier===me?friends.player:room.players.get(e.carrier)).z,4)&&!state.carry[id]&&!state.carry[e.carrier]&&!Object.values(state.carry).includes(id)&&!Object.values(state.carry).includes(e.carrier)){state.carry[id]=e.carrier}
  else if(e.type==='drop'){delete state.carry[id];for(const [r,c]of Object.entries(state.carry))if(c===id)delete state.carry[r]}
  else if(e.type==='raceJoin'&&near(id,720,431,90)){state.race[id]={step:0,start:Date.now(),finish:0}}
  else if(e.type==='raceExit'){delete state.race[id]}
  else if(e.type==='checkpoint'&&state.race[id]&&!state.race[id].finish&&e.step===state.race[id].step&&e.step<16){
   const a=(e.step+1)*Math.PI*2/16; if(near(id,707+52*Math.cos(a),409+27*Math.sin(a),12)){state.race[id].step++;if(e.step===15)state.race[id].finish=Date.now()-state.race[id].start}else changed=false
  }else changed=false;
  if(changed){broadcast();render()}
 }
 room.onEvent((id,e)=>{
  if(e.type==='state'&&id===host&&Number.isSafeInteger(e.rev)&&e.rev>seen&&e.state&&Array.isArray(e.state.seats)&&Array.isArray(e.state.moves)&&e.state.moves.length<=225&&e.state.carry&&e.state.race){
   state=e.state;seen=e.rev;if(view==='board'||view==='race')render()
  }else apply(id,e)
 });
 function open(kind){view=kind;render();dialog.showModal()}
 function render(){
  if(!view)return;dialog.replaceChildren();button('关闭',dialog,()=>dialog.close());
  if(view==='chat'){
   make('h2','房间聊天',dialog);const input=make('input','',dialog);input.maxLength=240;input.placeholder='说点什么…';
   button('发送',dialog,()=>{const text=input.value.trim();if(!text||!live())return;room.send({type:'chat',text});line(me,text);input.value=''});
   button('录制 / 停止语音（最多 8 秒）',dialog,async()=>{
    if(!live())return toast('请先加入房间');
    if(recording){recording.stop();return}
    try{
     mic=await navigator.mediaDevices.getUserMedia({audio:true});
     recording=new MediaRecorder(mic,{audioBitsPerSecond:24000});const chunks=[],rec=recording;
     rec.ondataavailable=e=>chunks.push(e.data);
     rec.onstop=()=>{mic?.getTracks().forEach(t=>t.stop());mic=null;recording=null;
      const reader=new FileReader();reader.onload=()=>{if(reader.result.length<360000&&live()){room.send({type:'voice',audio:reader.result});line(me,'语音消息',reader.result)}};
      reader.readAsDataURL(new Blob(chunks,{type:rec.mimeType}));
     };rec.start();toast('录音中，8 秒后自动发送');setTimeout(()=>{if(rec.state==='recording')rec.stop()},8000)
    }catch{mic?.getTracks().forEach(t=>t.stop());recording=null;toast('无法录音，请检查麦克风权限与浏览器支持')}
   })
  }
  if(view==='carry'){
   make('h2','举起同行者',dialog);make('p','需对方同意，距离 4 米内。',dialog);
   for(const [id,p]of room.players)button(p.profile.name,dialog,()=>{if(near(me,p.x,p.z,4))room.send({type:'liftAsk',target:id});else toast('先靠近对方')});
   button('放下 / 跳下',dialog,()=>send('drop'))
  }
  if(view==='board'){
   make('h2','图书馆 · 五子棋',dialog);
   make('p',state.seats.map((id,i)=>(i?'白棋 ':'黑棋 ')+name(id)).join(' / ')||'等待玩家入座',dialog);
   button('加入棋局',dialog,()=>{if(!near(me,422,348,25))toast('请走到图书馆前的棋桌');else send('seat')});
   button('退出棋局',dialog,()=>send('leaveBoard'));
   make('p',state.winner?(state.winner==='draw'?'和棋':name(state.winner)+' 获胜'):state.seats.length===2?'轮到 '+name(state.seats[state.moves.length%2]):'两人入座后开始，其他人可以围观',dialog);
   const board=make('div','',dialog);board.className='activity-board';
   for(let i=0;i<225;i++){const turn=state.moves.indexOf(i);const b=button(turn<0?'':turn%2?'○':'●',board,()=>send('move',{cell:i}));b.setAttribute('aria-label','第'+(Math.floor(i/15)+1)+'行第'+(i%15+1)+'列');b.disabled=turn>=0||state.seats[state.moves.length%2]!==me||state.seats.length!==2||!!state.winner}
   make('small','关闭可退出围观。玩家离开房间时棋局重置。',dialog)
  }
  if(view==='race'){
   make('h2','体育场 · 绕圈计时赛',dialog);make('p','沿紫色路标依次跑过 16 个检查点，完成一圈按用时排名。可随时退出。',dialog);
   button('参赛',dialog,()=>{if(!near(me,720,431,90))return toast('请先前往万人体育场');send('raceJoin');dialog.close()});
   button('退出比赛',dialog,()=>send('raceExit'));
   for(const [id,r]of Object.entries(state.race).sort((a,b)=>(a[1].finish||Infinity)-(b[1].finish||Infinity)))make('p',name(id)+' · '+(r.finish?(r.finish/1000).toFixed(1)+' 秒':r.step+'/16 检查点'),dialog)
  }
 }
 button('聊天',bar,()=>open('chat'));button('举人',bar,()=>open('carry'));button('五子棋',bar,()=>open('board'));button('跑步赛',bar,()=>open('race'));
 // A visible table on the library forecourt.
 const table=new T.Group();const material=new T.MeshLambertMaterial({color:0xc7a3e2});
 const top=new T.Mesh(new T.BoxGeometry(3,.25,3),material);top.position.y=1;table.add(top);
 for(const x of [-1,1])for(const z of [-1,1]){const leg=new T.Mesh(new T.BoxGeometry(.18,1,.18),material);leg.position.set(x,.5,z);table.add(leg)}
 table.position.set(422,groundAt(422,348),348);scene.add(table);
 const markers=[];
 for(let i=0;i<16;i++){const a=(i+1)*Math.PI*2/16,m=new T.Mesh(new T.CylinderGeometry(.6,.6,.15,12),material);m.position.set(707+52*Math.cos(a),.2,409+27*Math.sin(a));m.position.y=groundAt(m.position.x,m.position.z)+.2;scene.add(m);markers.push(m)}
 let saved=0,checkAt=0;
 function tick(t,dt){
  if(oldCode!==room.code){oldCode=room.code;state={seats:[],moves:[],winner:null,carry:{},race:{}};host='';seen=-1;feed.replaceChildren()}
  const elected=ids()[0];if(elected!==host){host=elected;seen=-1;rev=0;if(live()&&host===me)broadcast()}
  if(host===me&&live()&&t-lastSend>1500){
   lastSend=t;const valid=ids();let reset=state.seats.some(id=>!valid.includes(id));if(reset){state.seats=[];state.moves=[];state.winner=null}
   for(const [r,c]of Object.entries(state.carry))if(!valid.includes(r)||!valid.includes(c))delete state.carry[r];
   for(const id of Object.keys(state.race))if(!valid.includes(id))delete state.race[id];broadcast()
  }
  const carrier=state.carry[me],p=carrier&&room.players.get(carrier);
  if(p&&live()){walk=true;travel=null;pos.x=p.x;pos.z=p.z}
  if(prev&&walk&&!travel&&!carrier){const d=Math.hypot(pos.x-prev.x,pos.z-prev.z);if(d<dt*18&&d>0)total+=d}
  prev={x:pos.x,z:pos.z};meter.textContent='已步行 '+(total/1000).toFixed(3)+' km（虚拟）';
  active.textContent=live()?'当前房间活跃 '+(room.players.size+1)+' 人':'单人漫游 · 1 人';
  if(t-saved>5000){saved=t;try{localStorage.setItem('campus-distance',String(total))}catch{}}
  const race=state.race[me];
  markers.forEach((m,i)=>{m.visible=!!race&&!race.finish;m.scale.setScalar(i===race?.step?2:1)});
  if(race&&!race.finish&&!carrier&&walk&&!travel&&t-checkAt>800){
   const a=(race.step+1)*Math.PI*2/16;
   if(near(me,707+52*Math.cos(a),409+27*Math.sin(a),10)){checkAt=t;send('checkpoint',{step:race.step})}
  }
 }
 addEventListener('pagehide',()=>{mic?.getTracks().forEach(t=>t.stop())});
 return {tick,lifted(id){return live()&&!!state.carry[id]}}
}
