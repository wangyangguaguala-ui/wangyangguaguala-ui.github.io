function setupFriends(){
 const pick=n=>Math.floor(Math.random()*n);
 let profile={name:['桂花','小舟','梧桐','青柠','云朵','半夏','可可'][pick(7)]+(100+pick(900)),tone:0,cut:pick(4),color:pick(6),glasses:false};
 try{
  const saved=JSON.parse(localStorage.getItem('gg-wardrobe-v1'));
  if(saved&&typeof saved.name==='string'&&Wardrobe.shirts[saved.color]&&Wardrobe.tones[saved.tone]&&[0,1,2,3].includes(saved.cut))profile=saved
 }catch{}
 let findSpace=false,hallOff=false;
 try{hallOff=localStorage.getItem('gg-hall-off')==='1'}catch{}
 const muted=new Set();
 let player={x:424,z:527,yaw:0,speed:0,wave:false,profile},waveEnd=0,draft,offset=0;
 const others=new Map();
 function create(p,mine=false){
  const tag=document.createElement('span');tag.className='tag'+(mine?' mine':'');$('tags').append(tag);
  const actor={tag,x:p.x,z:p.z,yaw:p.yaw,mine};dress(actor,p.profile);return actor
 }
 function dress(actor,look){
  actor.model?.dispose();actor.model=Wardrobe.make(look);scene.add(actor.model.root);
  actor.key=JSON.stringify(look);actor.tag.textContent=(actor.mine?'我 · ':'')+look.name
 }
 const self=create(player,true);
 const incoming=()=>location.hash.slice(1).match(/^room=([0-9a-f]{32})$/)?.[1]||'';
 const room=campusRoom((people,changed)=>{
  if(findSpace&&people.size&&walk&&!travel&&active===1&&Math.abs(pos.z-527)<.3){
   const open=[1.16,-1.16,2.32,-2.32,3.48,-3.48,4.64,-4.64].find(x=>[...people.values()].every(p=>Math.hypot(424+x-p.x,527-p.z)>1.02));
   if(open){offset=open;self.x=player.x=pos.x=424+open;player.yaw=0}
   findSpace=false
  }
  for(let [id,a] of others)if(!people.has(id)){a.model.dispose();a.tag.remove();others.delete(id)}
  for(let [id,p] of people){
   let actor=others.get(id);
   if(!actor){actor=create(p);others.set(id,actor)}
   actor.goal=p;actor.id=id;
   if(JSON.stringify(p.profile)!==actor.key)dress(actor,p.profile)
  }
  if(changed)lobby()
 },()=>lobby());
 function lobby(){
  let s=room.phase,n=room.players.size+1,live=s==='online',busy=s==='joining'||s==='retry',hall=room.public,invite=live&&!hall;
  $('meetTitle').textContent=hall?'公共大厅':room.code||incoming()?'邀请房':'一起逛校园';
  $('count').textContent=live?(hall?'大厅 ':'房间 ')+n+' 人':busy?'连接中':s==='failed'?'重试联机':incoming()?'加入房间':'一起逛';
  $('state').textContent=({
   offline:incoming()?'朋友邀请你来下沙高教园区，加入后你们就能互相看见。':'你正在单人漫游。进入公共大厅能看到其他访客，也可以创建邀请房只和朋友一起逛。',
   joining:hall?'正在进入公共大厅…':'正在连接邀请房…',
   retry:'暂时连不上中转服务，正在重试。你仍然可以单人漫游。',
   failed:'连接失败。请确认使用 HTTPS 访问，或换一个网络重试。',
   online:hall?(n===1?'你在公共大厅，暂时只有你一人。其他访客进入后会出现在校园里。':n+' 人在公共大厅 · 点「去会合」就能来到对方身边。'):(n===1?'你已进入邀请房，把下方链接发给朋友吧。':n+' 人在邀请房 · 点「去会合」就能来到朋友身边。')
  })[s];
  $('privacy').textContent=hall||!room.code&&!incoming()?'公共大厅对所有访客开放，昵称、造型、位置和文字消息会被大厅里的人看到。请使用昵称，不要透露个人信息。语音消息只在邀请房开放。':'邀请房只对持有链接的人开放。浏览器通过 EMQX 公共测试服务中转加密的昵称、造型、位置和动作，建议使用昵称。';
  $('join').textContent=invite?'复制邀请链接':s==='failed'?'重新连接':incoming()?'加入邀请房':'创建邀请房';
  $('join').hidden=busy;
  $('hall').hidden=hall||!!room.code||!!incoming();
  $('leave').textContent=hall?'离开大厅':room.code?'退出邀请房':'暂不加入';
  $('leave').hidden=!room.code&&!incoming();
  $('sharepanel').hidden=!invite;
  $('link').value=invite?location.href:'';
  $('list').replaceChildren();
  for(let [id,p] of room.players){
   const row=document.createElement('div'),b=document.createElement('button'),mute=document.createElement('button');
   row.append(document.createTextNode(p.profile.name));b.textContent='去会合';mute.textContent=muted.has(id)?'取消屏蔽':'屏蔽消息';
   mute.onclick=()=>{muted.has(id)?muted.delete(id):muted.add(id);lobby()};
   b.onclick=()=>{const friend=room.players.get(id);if(!friend)return;
    $('meet').close();meetAt(friend)
   };row.append(mute,b);$('list').append(row)
  }
 }
 function meetAt(p){
  for(const a of [Math.PI/2,-Math.PI/2,0,Math.PI,.76,-.76]){
   const x=p.x+1.22*Math.sin(a),z=p.z+1.22*Math.cos(a);
   if(!free(x,z))continue;
   walk=true;active=-1;const heading=a-PI/2;fly({x,z,a:heading,b:.07,y:1.82,d:0});updateUI();player.yaw=heading;return
  }
  toast('附近没有空地，请朋友走到路上')
 }
 function openLobby(){lobby();$('meet').showModal()}
 function enterHall(){
  if(location.protocol==='file:'||hallOff||incoming())return;
  if(walk&&active===1&&Math.abs(pos.z-527)<1)findSpace=true;
  room.start(PUBLIC_ROOM)
 }
 function setHallOff(value){hallOff=value;try{value?localStorage.setItem('gg-hall-off','1'):localStorage.removeItem('gg-hall-off')}catch{}}
 $('invite').onclick=openLobby;$('done').onclick=()=>$('meet').close();
 $('link').onclick=()=>$('link').select();
 $('join').onclick=async()=>{
  if(room.phase==='online'&&!room.public){
   try{await navigator.clipboard.writeText(location.href);$('state').textContent='邀请链接已复制，发给朋友就可以了。'}
   catch{$('link').select();$('state').textContent='已选中邀请链接，请复制分享。'}
   return
  }
  if(location.protocol==='file:'){$('state').textContent='本地文件支持单人换装漫游。请从阳呱呱网站打开校园页面再联机。';return}
  if(room.phase==='failed'&&room.code){room.start(room.code);return}
  const joining=!!incoming(),token=incoming()||roomToken();
  history.replaceState(null,'','#room='+token);
  if(joining&&walk&&active===1&&Math.abs(pos.z-527)<1){findSpace=true;offset=1.16;self.x=player.x=pos.x=424+offset;player.yaw=0}
  room.start(token)
 };
 $('hall').onclick=()=>{
  if(location.protocol==='file:'){$('state').textContent='本地文件支持单人换装漫游。请从阳呱呱网站打开校园页面再联机。';return}
  setHallOff(false);enterHall();lobby()
 };
 $('leave').onclick=()=>{
  const wasHall=room.public;
  history.replaceState(null,'',location.pathname+location.search);room.leave();offset=0;findSpace=false;
  if(wasHall)setHallOff(true);else enterHall();
  lobby();$('meet').close();toast(wasHall?'已离开公共大厅，正在单人漫游':hallOff?'已退出邀请房':'已回到公共大厅')
 };
 window.addEventListener('hashchange',()=>{room.leave();if(incoming()){if(!$('meet').open)openLobby()}else enterHall();lobby()});
 if(incoming())openLobby();else enterHall();
 function face(wave){
  if(!walk){walk=true;active=-1;pos={...foot(1),x:player.x,z:player.z};travel=null;updateUI()}
  player.yaw=pos.a;if(wave)waveEnd=performance.now()+2150
 }
 $('wave').onclick=()=>face(true);$('face').onclick=()=>face(false);
 function picks(el,key,options,labels){
  $(el).replaceChildren();
  options.forEach((value,i)=>{
   let b=document.createElement('button');b.type='button';b.setAttribute('aria-pressed',String(draft[key]===i));
   if(labels){b.style.background=value;b.title=labels[i];b.setAttribute('aria-label',labels[i])}else b.textContent=value;
   b.onclick=()=>{draft[key]=i;picks(el,key,options,labels);dress(self,draft)};$(el).append(b)
  })
 }
 $('look').onclick=()=>{
  if(travel){pos={...travel.to};travel=null}
  face(false);draft={...profile};$('nickname').value=draft.name;$('glasses').checked=draft.glasses;
  picks('cuts','cut',['短发','丸子头','齐肩发','棒球帽']);
  picks('tones','tone',Wardrobe.tones,['浅杏','小麦','棕褐','深棕']);
  picks('shirts','color',Wardrobe.shirts,['松绿','橘红','蓝色','紫藤','明黄','玫红']);
  $('stylist').showModal();$('nickname').blur()
 };
 $('glasses').onchange=()=>{draft.glasses=$('glasses').checked;dress(self,draft)};
 $('cancelStyle').onclick=()=>$('stylist').close();
 $('stylist').onclose=()=>{dress(self,profile);draft=null};
 $('styleForm').onsubmit=e=>{
  e.preventDefault();
  draft.name=Array.from($('nickname').value.replace(/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,12).join('')||profile.name;
  profile={...draft};player.profile=profile;try{localStorage.setItem('gg-wardrobe-v1',JSON.stringify(profile))}catch{}
  $('stylist').close();face(true)
 };
 function drawActor(a,p,dt,t){
  const dist=Math.hypot(a.x-p.x,a.z-p.z),mix=a.mine||dist>6?1:1-Math.exp(-dt*10);
  a.x+=mix*(p.x-a.x);a.z+=mix*(p.z-a.z);
  const dy=p.yaw-a.yaw;a.yaw+=Math.atan2(Math.sin(dy),Math.cos(dy))*(1-Math.exp(-dt*15));
  const mesh=a.model.root;
  mesh.position.set(a.x,floorAt(a.x,a.z)+(a.mine?jumpY:0),a.z);mesh.rotation.y=a.yaw;
  mesh.visible=cam.position.distanceTo(mesh.position)<250&&(!a.mine||!travel);
  if(mesh.visible)a.model.pose(dt,t*.001,p.speed,p.wave);
  const projected=mesh.position.clone();projected.y+=2.29;projected.project(cam);
  const visible=mesh.visible&&projected.z>0&&projected.z<1&&Math.abs(projected.x)<1&&Math.abs(projected.y)<1&&cam.position.distanceTo(mesh.position)<66;
  a.tag.hidden=!visible;
  if(visible)a.tag.style.transform='translate('+Math.round((projected.x+1)*innerWidth/2)+'px,'+Math.round((1-projected.y)*innerHeight/2)+'px) translate(-50%,-100%)'
 }
 function floorAt(x,z){
  return groundAt(x,z)
 }
 function draw(t,dt){
  const dx=pos.x-player.x,dz=pos.z-player.z,len=Math.hypot(dx,dz);
  player.speed=0;
  if(walk&&!travel){
   if(len>.0001&&len<2&&dt>0){player.speed=Math.min(16,len/dt);if(t>waveEnd)player.yaw=Math.atan2(dx,dz)}
   if(len>=2&&CAMPUSES.some(campus=>campus.entry===active))player.yaw=pos.a;
   player.x=pos.x;player.z=pos.z
  }
  player.wave=t<waveEnd;
  room.pose({...player,yaw:player.yaw%(2*PI)});
  drawActor(self,player,dt,t);
  others.forEach(a=>drawActor(a,a.goal,dt,t))
 }
 function camera(){
  if(cam.view?.enabled)cam.clearViewOffset();
  if(!walk||travel)return;
  const editing=$('stylist').open,portrait=editing?matchMedia('(max-width:840px) and (orientation:portrait)').matches:innerWidth/innerHeight<.91;
  const {a,x,z}=pos;
  let b=editing?.065:pos.b,dist=editing?3.9:portrait?5.9:5.7;
  const nearGate=active===1&&Math.abs(x-424)<6&&z>518;
  if(!editing&&nearGate)dist=portrait?8.1:7.25;
  if(!editing){
   for(const {gate} of CAMPUSES){
    const distance=Math.hypot(x-gate.x,z-gate.z);
    if(distance>=35)continue;
    const approach=(x-gate.x)*Math.sin(gate.angle)+(z-gate.z)*Math.cos(gate.angle);
    const blend=T.MathUtils.smoothstep(approach,0,10)*(1-T.MathUtils.smoothstep(distance,25,35));
    dist+=blend*(portrait?4:2.65);
    b-=blend*.123
   }
  }
  const indoors=[[633,84,25,31],[916,92,28,24],[1149,114,30,15]].some(([cx,cz,w,r])=>Math.abs(x-cx)<w&&Math.abs(z-cz)<r);
  if(indoors)b=Math.min(.22,b);
  let h=(editing?1.14:1.77)+floorAt(x,z)+jumpY*.55-.105;
  const vx=Math.sin(a),vz=Math.cos(a);
  for(let r=.45;r<dist;r+=.23){
   const X=x+vx*r,Z=z+vz*r;
   if(hitsWall(X,Z,.18)){
    if(indoors){dist=Math.max(.48,r-.27);b=Math.min(.23,b)}else b=Math.max(b,Math.acos(Math.min(1,(r-.29)/dist)));break
   }
  }
  const d=dist*Math.cos(b);
  cam.position.set(x+d*vx,h+dist*Math.sin(b),z+d*vz);cam.rotation.set(-b,a,0,'YXZ');
  cam.fov=editing?portrait?78:47:portrait?63:nearGate?60:52;
  if(editing&&portrait)cam.setViewOffset(innerWidth,innerHeight,0,innerHeight*.19,innerWidth,innerHeight)
 }
 lobby();
 return {draw,camera,room,player,others,muted,get offset(){return offset}}
}
