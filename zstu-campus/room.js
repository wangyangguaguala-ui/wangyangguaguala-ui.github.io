// Transient sessions: one shared public hall plus invite rooms whose key stays in the URL fragment.
const PUBLIC_ROOM='0f1e2d3c4b5a69788796a5b4c3d2e1f0';
function roomToken(){
 return Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
}
function campusRoom(onPlayers,onStatus){
 const id=roomToken(),enc=new TextEncoder(),dec=new TextDecoder();
 const players=new Map(),lastSeq=new Map();
 const listeners=new Set();let eventSeq=0;const events=new Map();
 let joinedAt=0,channel,code='',phase='offline',pose,seq=0,revision=0,dirty=true,last=0;
 function change(s){if(phase!==s){phase=s;onStatus(s)}}
 function clear(){
  players.clear();lastSeq.clear();events.clear();onPlayers(players,true)
 }
 function leave(){
  revision++;const old=channel;channel=null;code='';
  if(old){old.client.end(true)}
  clear();change('offline')
 }
 function valid(p){
  const a=p?.profile;
  return a&&typeof a.name==='string'&&a.name.trim()&&a.name.length<=24&&!/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/.test(a.name)&&
   [a.cut,a.color,a.tone].every(Number.isInteger)&&a.cut>=0&&a.cut<=3&&a.color>=0&&a.color<=5&&a.tone>=0&&a.tone<=3&&typeof a.glasses==='boolean'&&
   ['x','z','yaw','speed'].every(k=>Number.isFinite(p[k]))&&p.x>=-440&&p.x<=1365&&p.z>=-322&&p.z<=560&&p.speed>=0&&p.speed<25&&typeof p.wave==='boolean'
 }
 async function seal(key,msg){
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(msg)));
  const out=new Uint8Array(12+cipher.byteLength);out.set(iv);out.set(new Uint8Array(cipher),12);return out
 }
 async function receive(net,data){
  if(net!==channel||data.length<30||data.length>400000)return;
  try{
   const bytes=new Uint8Array(data);
   const p=JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(0,12)},net.key,bytes.subarray(12))));
   if(net!==channel||!p||p.id===id||typeof p.id!=='string'||!/^[\da-f]{32}$/.test(p.id))return;
   if(p.event){
    if(!Number.isSafeInteger(p.seq)||p.seq<=(events.get(p.id)||0)||!Number.isFinite(p.time)||Math.abs(Date.now()-p.time)>30000)return;
    if(p.position&&valid(p.position)&&Number.isSafeInteger(p.positionSeq)&&p.positionSeq>(lastSeq.get(p.id)||0)){
     const old=players.get(p.id);
     if(!old&&players.size>=15)return;
     lastSeq.set(p.id,p.positionSeq);
     players.set(p.id,{...p.position,id:p.id,joinedAt:p.joinedAt,seen:Date.now()});
     if(!old)dirty=true;
     onPlayers(players,!old||old.profile.name!==p.position.profile.name)
    }
    events.set(p.id,p.seq);for(const fn of listeners)fn(p.id,p.event);return
   }
   if(p.bye){if(players.delete(p.id))onPlayers(players,true);return}
   if(!valid(p)||!Number.isSafeInteger(p.seq)||p.seq<=(lastSeq.get(p.id)||0)||!Number.isFinite(p.time)||Math.abs(Date.now()-p.time)>180000)return;
   const old=players.get(p.id);
   if(!old&&players.size>=15)return;
   lastSeq.set(p.id,p.seq);players.set(p.id,{...p,seen:Date.now()});
   if(!old)dirty=true;
   onPlayers(players,!old||old.profile.name!==p.profile.name)
  }catch{} // Ignore unrelated publications, including unauthenticated data.
 }
 async function start(token){
  leave();if(!/^[a-f0-9]{32}$/.test(token))return;
  const gen=revision;joinedAt=Date.now();code=token;change('joining');
  try{
   const raw=Uint8Array.from(token.match(/../g),s=>parseInt(s,16));
   const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
   const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',raw));
   const topic='gg-xs/4/'+Array.from(hash,v=>v.toString(16).padStart(2,'0')).join('');
   const bye=await seal(key,{id,bye:true});
   if(gen!==revision)return;
   const client=mqtt.connect('wss://broker.emqx.io:8084/mqtt',{
    clientId:'ggxs_'+id.slice(0,17),clean:true,keepalive:25,reconnectPeriod:3800,connectTimeout:11500,
    resubscribe:false,queueQoSZero:false,will:{topic,payload:bye,retain:false,qos:0}
   });
   const net=channel={client,topic,key};
   client.on('connect',()=>{
    if(net!==channel)return;
    client.subscribe(topic,{qos:0},(error,grants)=>{
     if(net!==channel)return;
     if(error||!grants?.length||grants[0].qos>=128){change('failed');return}
     dirty=true;change('online')
    })
   });
   let inbox=Promise.resolve();
   client.on('message',(topicName,data)=>{
    if(topicName===topic)inbox=inbox.then(()=>receive(net,data))
   });
   client.on('error',()=>{if(net===channel)change('retry')});
   client.on('close',()=>{if(net===channel){clear();change('retry')}})
  }catch{if(gen===revision)change('failed')}
 }
 setInterval(async()=>{
  const net=channel;
  if(!net||!net.client.connected||phase!=='online')return;
  let removed=false;
  for(const [k,p] of players)if(Date.now()-p.seen>18000){players.delete(k);lastSeq.delete(k);removed=true}
  if(removed)onPlayers(players,true);
  if(!pose||!dirty&&Date.now()-last<3600)return;
  dirty=false;last=Date.now();
  try{
   const packet=await seal(net.key,{id,seq:++seq,time:last,joinedAt,...pose});
   if(channel===net&&net.client.connected)net.client.publish(net.topic,packet,{qos:0,retain:false})
  }catch{dirty=true}
 },140);
 addEventListener('pagehide',leave);
 return {id,get joinedAt(){return joinedAt},onEvent(fn){listeners.add(fn)},async send(event,position){
  const net=channel;if(!net||phase!=='online')return false;
  try{
   const packet=await seal(net.key,{id,seq:++eventSeq,time:Date.now(),event,position,positionSeq:position?++seq:undefined,joinedAt});
   if(packet.length>400000||channel!==net||phase!=='online'||!net.client.connected)return false;
   net.client.publish(net.topic,packet,{qos:1,retain:false});return true
  }catch{return false}
 },start,leave,players,get phase(){return phase},get code(){return code},get public(){return code===PUBLIC_ROOM},pose(p){
  if(!pose||pose.profile!==p.profile||pose.wave!==p.wave||pose.x!==p.x||pose.z!==p.z||pose.yaw!==p.yaw||pose.speed!==p.speed)dirty=true;
  pose=p
 }}
}
