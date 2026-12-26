const T=THREE,$=id=>document.getElementById(id),canvas=$('scene'),PI=Math.PI,clamp=T.MathUtils.clamp,V=T.Vector3;
T.ColorManagement.legacyMode=false;
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
renderer.outputEncoding=T.sRGBEncoding;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate=false;
const scene=new T.Scene,cam=new T.PerspectiveCamera(43,1,.18,3500),world=new T.Group;
world.rotation.x=-PI/2;scene.add(world);
const sun=new T.DirectionalLight(0xfff0d8,.79),sky=new T.HemisphereLight(0xf4f9ff,0xbcc7e2,.535);
scene.add(sun,sun.target,sky);
const sh=sun.shadow,sz=Math.min(renderer.capabilities.maxTextureSize,innerWidth<750?2048:4096);
sun.castShadow=true;sh.mapSize.set(sz,sz);sh.normalBias=.12;sh.bias=-.00016;
function shadow(x,z,r){
 sun.position.set(x-364,539,z+302);sun.target.position.set(x,0,z);
 Object.assign(sh.camera,{left:-r,right:r,bottom:-r,top:r,near:25,far:1500});sh.camera.updateProjectionMatrix();
 renderer.shadowMap.needsUpdate=true
}
shadow(505,320,397);
const fog=scene.fog=new T.FogExp2(0xfff6eb,.00066);
const clouds=new T.Mesh(new T.SphereGeometry(3200,40,30),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{night:{value:0}},
 vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 dir;uniform float night;float h(vec2 p){return fract(sin(dot(p,vec2(73.25,91.37)))*1374.38);}float n(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}void main(){vec3 v=normalize(dir);float y=max(v.y,0.);vec3 col=mix(vec3(1.,.92,.8),vec3(.22,.61,.93),smoothstep(-.04,.47,y));vec2 p=v.xz/(y+.04)*1.4;float f=n(p)*.64+n(p*2.)*.24+n(p*6.)*.12;col=mix(col,vec3(1.,.99,.97),smoothstep(.52,.75,f)*smoothstep(.0,.24,y)*.73);col+=vec3(.7,.61,.43)*pow(max(dot(v,normalize(vec3(-.6,.38,.61))),0.),15.);vec3 dark=mix(vec3(.64,.33,.32),vec3(.042,.101,.205),smoothstep(-.02,.29,y));dark+=vec3(.9)*step(.998,h(floor(v.xy*630.)))*smoothstep(.16,.56,y);gl_FragColor=vec4(mix(col,dark,night),1.);}'
}));scene.add(clouds);
const [geo,groups,texts,walls]=campus;
function geometry([pos,faces]){
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos.flat(),3));
 let indices=[];
 for(const f of faces)for(let i=1;i<f.length-1;i++)indices.push(f[0],f[i],f[i+1]);
 g.setIndex(indices);g=g.toNonIndexed();g.computeVertexNormals();return g
}
let lit=new T.MeshPhongMaterial({shininess:5,specular:0x080808}),win=lit.clone(),water=lit.clone(),paving=lit.clone();
water.specular.set(0x7c999c);water.shininess=36;
const dining=lit.clone();dining.emissive.set(0x594c39);
const layers={},tmp=new T.Object3D,clr=new T.Color;
for(let [name,parts] of Object.entries(groups)){
 for(let p of parts){
 let [type,c]=p,kind= ['447799','4a7387','7aa8b1','6197ac','fff6bb','ffdda0','ffde47'].includes(c)?'window':c==='53b6be'?'lake':(['e7dbc2','e3d8bf','e2d3bb','f5e3c5','eddfc6','d9c7a8','f7e9ce','d3cdb3'].includes(c)&&p[7]<.35)?'paving':'matte';
 if(name.startsWith('31 ')&&kind==='matte'&&p[4]<4.15)kind='dining';
 let id=type+kind;
 if(!layers[id])layers[id]=[type,kind,[]];
 layers[id][2].push(p)
 }}
const materials={matte:lit,window:win,lake:water,paving,dining};
paving.onBeforeCompile=s=>{
 s.vertexShader='varying vec3 vPos;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvPos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
 s.fragmentShader='varying vec3 vPos;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec2 uvp=vPos.xz*vec2(.75,1.25);vec2 edge=abs(fract(uvp+.5)-.5);float fine=1.-smoothstep(.012,.029,min(edge.x,edge.y));diffuseColor.rgb*=1.-(.12*fine+.058*fract(sin(dot(floor(uvp),vec2(44.,22.)))*124.7))*(1.-smoothstep(6.,40.,length(vPos-cameraPosition)));');
};
for(let [type,kind,parts] of Object.values(layers)){
 const mesh=new T.InstancedMesh(geometry(geo[type]),materials[kind],parts.length);
 mesh.castShadow=kind!=='paving';mesh.receiveShadow=true;mesh.frustumCulled=false;
 parts.forEach((p,i)=>{
 let [n,c,x,y,z,w,d,h,a]=p;
 tmp.position.set(x,y,z);tmp.scale.set(w,d,h);
 if(typeof a==='number')tmp.rotation.set(0,0,a);else tmp.quaternion.set(a[1],a[2],a[3],a[0]);
 tmp.updateMatrix();mesh.setMatrixAt(i,tmp.matrix);mesh.setColorAt(i,clr.set('#'+c))
 });world.add(mesh)
}
for(let [c,v,f] of texts){let o=new T.Mesh(geometry([v,f]),new T.MeshLambertMaterial({color:'#'+c,side:T.DoubleSide}));o.castShadow=o.receiveShadow=true;world.add(o)}
// walking students
const people=new T.InstancedMesh(new T.BoxGeometry(),lit,7*48);people.frustumCulled=false;scene.add(people);
const routes=[[653,126,815,126],[639,115,639,172],[864,129,1080,129],[1105,128,1354,128],[666,45,666,123],[974,49,974,128],[1254,38,1254,127],[405,371,405,494],[443,370,443,494],[396,502,396,526],[453,502,453,526],[332,361,526,361],[311,288,311,351],[502,324,613,324],[545,367,545,420],[636,187,636,293],[386,321,418,302],[432,306,459,332],[454,347,419,354],[402,338,408,319],[691,383,723,425],[458,487,539,487],[383,338,350,323]];
function moveCrowd(time){
 let j=0;
 for(let i=0;i<48;i++){
 let [x,z,X,Z]=routes[i%routes.length],r=(time*(1.3+i%4*.34)/Math.hypot(x-X,z-Z)+i*.7141)%2,a=Math.atan2(X-x,Z-z)+(r>1?PI:0),u=1-Math.abs(1-r);
 x+=(X-x)*u+(i%5-2)*.91;z+=(Z-z)*u+(i%3-1)*.78;
 let walk=Math.sin(time*6+i),hop=Math.abs(walk)*.064,level=.14+hop;
 function part(dx,y,dz,w,h,d,c){
 tmp.position.set(x+Math.cos(a)*dx+Math.sin(a)*dz,level+y,z-Math.sin(a)*dx+Math.cos(a)*dz);
 tmp.rotation.set(0,a,0);tmp.scale.set(w,h,d);tmp.updateMatrix();people.setMatrixAt(j,tmp.matrix);
 if(!time)people.setColorAt(j,clr.set(c));j++}
 part(0,1.05,0,.48,.71,.31,[0xffeed5,0xe56b41,0xf8c451,0x587ba1,0xb14340,0x264646][i%6]);
 part(0,1.57,0,.32,.36,.34,0xffc49b);part(0,1.75,-.021,.38,.2,.39,0x473537);
 for(let s of [-1,1]){part(s*.128,.39,s*walk*.19,.17,.7,.2,0x354154);part(s*.29,1.02,-s*walk*.16,.13,.57,.17,0xecb990)}
 }
 people.instanceMatrix.needsUpdate=true
}
moveCrowd(0);
// Soft contact shadows under trees and buildings
const groundAO=document.createElement('canvas');groundAO.width=2688;groundAO.height=1344;
const ao=groundAO.getContext('2d');
ao.fillStyle='white';ao.fillRect(0,0,2688,1344);ao.scale(2,2);ao.translate(-80,42);
for(let [x,z,w,d] of walls){
 for(let i=0;i<8;i++){ao.fillStyle='rgba(0,0,0,.075)';ao.fillRect(x-w/2-i,z-d/2-i,w+2*i,d+2*i)}
}
for(let [n,c,x,y,z,w] of groups['16 绿化 · 林荫大道']){
 if(c!=='78563f'&&c!=='785846')continue;
 let rad=11*w,g=ao.createRadialGradient(x,-y,0,x,-y,rad);
 g.addColorStop(0,'rgba(0,0,0,.58)');g.addColorStop(1,'rgba(0,0,0,0)');ao.fillStyle=g;ao.fillRect(x-rad,-y-rad,2*rad,2*rad)
}
let aoTex=new T.CanvasTexture(groundAO);aoTex.flipY=false;
for(const m of [lit,paving]){
 const prev=m.onBeforeCompile;
 m.customProgramCacheKey=()=>m===lit?'baseAO':'paveAO';
 m.onBeforeCompile=function(s){
 prev.call(this,s);
 s.uniforms.groundMap={value:aoTex};
 s.vertexShader='varying vec3 baseP;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nbaseP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
 s.fragmentShader='varying vec3 baseP;uniform sampler2D groundMap;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat contact=texture2D(groundMap,(baseP.xz-vec2(80.,-42.))/vec2(1344.,672.)).r;diffuseColor.rgb*=mix(contact,1.,smoothstep(.0,4.4,baseP.y));');
 };
}
let friends;
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
let night=false,walk=true,active=1,travel=null,keys={},joy=[0,0],timer,touched=false;
const presets=[
 ['全景',[492,2,330, .27,.695,630],[424,532,0,.045]],
 ['南大门',[424,4.4,502,0,.076,42],[424,527,0,.046],[424,6,503]],
 ['大剧院',[351,8,454,.65,.31,95],[386,485,.83,.14],[351,21,454]],
 ['世纪广场',[424,5,319,-.5,.51,109],[424,354,0,.085],[424,12,326]],
 ['图书馆',[424,16,265,.38,.185,126],[422,348,-.02,.2],[424,47,261]],
 ['2 号楼',[540,7,325,1.25,.41,108],[592,324,PI/2,.13],[551,23,343]],
 ['万人体育场',[705,1,405,.61,.65,149],[720,431,1.21,.095],[707,6,409]],
 ['宝铎楼',[636,10.2,324,1.51,.15,60],[683,324,PI/2,.02],[636,27,324]],
 ['东门',[826,2,324,1.85,.15,39],[844,329,PI/2,.04],[826,6,324]],
 ['北大门',[424,2.2,156,2.95,.17,47],[430,137,PI,.04],[424,6,156]],
 ['小北门',[636,2,156,3.44,.135,31],[637,140,PI,.04],[636,5,156]],
 ['西门',[202,2,361,-1.31,.14,35],[185,360,-PI/2,.04],[202,5,361]],
 ['桂花园',[633,6,90,.16,.25,78],[633,134,0,.06],[633,15,109]],
 ['玫瑰园',[916,6,95,.12,.24,84],[916,135,0,.06],[916,15,110]],
 ['紫薇阁',[1149,6,112,-.12,.25,81],[1149,147,0,.06],[1149,15,124]],
 ['一区宿舍',[739,5,84,.44,.66,185],[704,144,0,.1],[710,24,85]],
 ['二区宿舍',[1035,6,80,.29,.67,182],[1010,144,0,.09],[1046,23,83]],
 ['三区宿舍',[1263,7,80,.28,.66,202],[1284,144,0,.11],[1270,23,83]],
 ['研究生楼',[872,24,57,.44,.27,98],[868,118,0,.09],[872,54,55]],
 ['友谊楼',[1118,18,51,-.55,.31,91],[1114,103,0,.1],[1118,44,51]],
 ['高教西公园',[378,0,76,.12,.65,166],[381,113,0,.09],[377,5,68]],
 ['南门通道',[448,3,501,-.39,.25,45],[452,526,0,.06],null]
];
let pos={},labels=[],buttons=[],districtFocus=null;
function districtFrame(center){
 const tall=innerHeight>innerWidth, ratio=innerWidth/innerHeight;
 if(center)return {x:center.x,z:center.z,y:3,b:.88,a:.12,d:Math.max(560,Math.min(1350,715/ratio))};
 return {x:475,y:2,z:128,a:tall?Math.PI/2:0,b:tall?1.12:1.01,d:tall?Math.min(2480,Math.max(1930,1130/ratio)):Math.max(1470,Math.min(2180,2220/ratio))}
}
function district(center=null){
 walk=false;touched=false;active=-2;districtFocus=center;
 fly(districtFrame(center));updateUI();
 toast(center?'周边简模 · 点「周边」返回园区':'下沙高教园区 · 点击校名拉近')
}
function frame(i){
 let [x,y,z,a,b,d]=presets[i][1],ar=innerWidth/innerHeight;
 if(!i){x=501;z=344;d=ar<1?Math.min(1260,Math.max(807,535/ar)):Math.max(631,1030/ar);if(ar<1){a=1.43;b=.93;z=361}}
 else d*=Math.max(1,Math.min(1.94,1.17/ar));
 return {x,y,z,a,b,d}
}
function foot(i){
 const [x,z,a]=presets[i][2], shift=friends?.offset||0;
 // Spread companions across the view, keeping the gate lane walkable.
 const peers=Array.from(friends?.room.players.values()||[]);
 for(const r of [shift,0,1.16,-1.16,2.32,-2.32,3.48,-3.48,4.64,-4.64]){
  const X=x+r*Math.cos(a),Z=z-r*Math.sin(a);
  if(free(X,Z)&&peers.every(p=>Math.hypot(p.x-X,p.z-Z)>1))
   return {x:X,y:1.77,z:Z,a,b:i===1||i===21?.046:i===7?-.108:i>=15&&i<=19?-.156:i>=12?-.09:i>=8?.039:.102,d:0}
 }
 return {x,y:1.77,z,a,b:.046,d:0}
}
function hint(){
 $('hint').innerText=walk?(touch?'左侧摇杆行走 · 拖动环顾':'WASD 行走  ·  拖动环顾  ·  E 挥手'):(touch?'拖动旋转 · 双指缩放 · 左滑选择地标':'拖动旋转  ·  滚轮缩放  ·  右键平移');
 $('hint').style.opacity=1;clearTimeout(timer);timer=setTimeout(()=>$('hint').style.opacity=0,6500)
}
let statusTimer;
function toast(s){$('status').innerText=s;$('status').style.opacity=1;clearTimeout(statusTimer);statusTimer=setTimeout(()=>$('status').style.opacity=0,1900)}
function fly(to,instant=false){
 const from={...pos};to.a=from.a+Math.atan2(Math.sin(to.a-from.a),Math.cos(to.a-from.a));
 const distance=Math.hypot(from.x-to.x,from.z-to.z);
 if(instant||matchMedia('(prefers-reduced-motion: reduce)').matches){pos=to;travel=null}
 else travel={from,to,time:performance.now(),duration:distance>140?1550:1100,height:Math.min(157,distance*.51)};
}
function updateUI(){
 document.body.classList.toggle('walk',walk);
 $('mode').innerHTML=walk?'切回鸟瞰':'<svg viewBox="0 0 24 24"><circle cx="14" cy="4" r="2"/><path d="m5 12 3-4 5-1 3 5 4 1m-7-6-3 8-5 6m6-8 4 3 2 6"/></svg>进入漫游';
 buttons.forEach((b,j)=>b.classList.toggle('on',j===active));
 $('overview').classList.toggle('on',active===0);$('region').classList.toggle('on',active===-2);
 if(walk){shadowX=pos.x;shadowZ=pos.z;shadow(pos.x,pos.z,149)}else if(active===-2){shadow(districtFocus?.x??475,districtFocus?.z??128,districtFocus?450:1160)}else if(active>=12){const target=presets[active][1];shadow(target[0],target[2],220)}else shadow(505,320,397);
}
function go(i,instant=false){
 if(i===0)walk=false;touched=false;
 active=i;fly(walk?foot(i):frame(i),instant);updateUI();hint()
}
presets.forEach(([name,_,__,anchor],i)=>{
 let b=document.createElement('button');b.textContent=name;b.onclick=()=>{$('jump').close();go(i)};buttons.push(b);$('places').append(b);
 if(anchor){let l=b.cloneNode(true);l.onclick=()=>go(i);$('labels').append(l);labels.push([l,new V(...anchor),i])}
});
$('region').onclick=()=>district();
for(const [name,x,z] of [['浙江理工大学',504,324],['杭州电子科技大学',-104,324],['浙江警官职业学院',1083,320],['浙江传媒学院',-106,-171],['杭州职业技术大学',500,-172],['中国计量大学',1080,-168]]){
 const pin=document.createElement('button');pin.textContent=name;pin.className='neighbor'+(x===504?' homePin':'');
 pin.onclick=()=>x===504?go(0):district({x,z});
 $('labels').append(pin);labels.push([pin,new V(x,26,z),-2])
}
$('overview').onclick=()=>go(0);
$('exitJump').onclick=()=>$('jump').close();
function choose(title,caption,ids){
 $('sectionTitle').textContent=title;$('explain').textContent=caption;
 buttons.forEach((b,i)=>{b.hidden=!ids.includes(i);b.style.order=ids.indexOf(i)});
 $('jump').showModal()
}
$('gates').onclick=()=>choose('五处校门','选「南门通道」可直接往前走进校园。东门和北大门有门廊。',[1,21,8,9,10,11]);
$('life').onclick=()=>choose('学林街 · 生活区','从小北门过街到桂花园，向东可到玫瑰园和紫薇阁。食堂一楼开放漫游。',[12,15,13,16,14,17,18,19,20]);
$('learn').onclick=()=>choose('教学与运动区','选择地标，切换鸟瞰可以查看建筑全貌。',[4,3,5,7,2,6]);
$('mode').onclick=()=>{
 walk=!walk;
 if(walk&&active<=0){active=-1;fly({...foot(1),x:friends.player.x,z:friends.player.z});updateUI();hint()}else if(walk)go(active);
 else if(active>0)go(active);else{fly({...pos,y:2,b:.68,d:151});updateUI();hint()}
};
$('light').onclick=()=>{
 night=!night;
 sky.intensity=night?.35:.535;sun.intensity=night?.44:.79;
 sky.color.set(night?0x719dd7:0xf4f9ff);sun.color.set(night?0xb1b3eb:0xfff0d8);
 fog.color.set(night?0x534464:0xfff6eb);clouds.material.uniforms.night.value=+night;
 win.emissive.set(night?0xffb65c:0);win.emissiveIntensity=.88;
 $('light').classList.toggle('on',night);toast(night?'暮色 · 下沙':'午后 · 下沙');
};
$('compass').onclick=()=>fly({...pos,a:0});
$('info').onclick=()=>$('help').showModal();
$('photo').onclick=()=>{renderer.render(scene,cam);let a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download='重返浙理·'+(active<0?'校园':presets[active][0])+'.png';a.click();toast('已拍下这片风景')};
const map=$('mini'),ctx=map.getContext('2d');
function drawMap(){
 if($('map').style.display!=='block')return;
 ctx.fillStyle='#aed099';ctx.fillRect(0,0,1220,550);ctx.save();ctx.translate(-160,0);ctx.fillStyle="#ccc3ad";ctx.fillRect(170,134,1200,20);ctx.fillStyle="#75baca";ctx.fillRect(184,12,1180,14);ctx.fillRect(298,46,166,46);
 ctx.fillStyle='#76bdd3';ctx.fillRect(183,499,660,32);
 for(let [n,c,x,y,z,w,d,h] of groups['02 林荫道路'])if(n==='b'&&w*d>110){ctx.fillStyle='#'+c;ctx.fillRect(x-w/2,-y-d/2,w,d)}
 for(let [X,Z,W,D] of [[633,84,43,49],[916,92,50,35],[1149,114,55,19]]){ctx.fillStyle='#ffc466';ctx.fillRect(X-W/2,Z-D/2,W,D)}
 ctx.fillStyle='#ebdcc3';ctx.beginPath();ctx.arc(424,326,54,0,PI*2);ctx.fill();
 ctx.fillStyle='#b77250';for(let [x,z,w,d] of walls)if(w>2&&d>2)ctx.fillRect(x-w/2,z-d/2,w,d);
 for(let [x,z,rx,rz,c] of [[370,389,21,22,'#56b1c2'],[350,454,32,22,'#b97046'],[705,405,35,63,'#c86143'],[705,405,26,54,'#71a441'],[769,231,29,54,'#c86143'],[769,231,21,46,'#71a441']]){
    ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,z,rx,rz,0,0,PI*2);ctx.fill()
 }
 ctx.fillStyle='#498a8d';ctx.fillRect(646,237,80,76);ctx.fillRect(771,392,39,36);
 ctx.fillStyle='#c78d51';ctx.fillRect(771,437,39,36);
 ctx.strokeStyle='#52654d';ctx.lineWidth=3;ctx.strokeRect(202,156,624,342);
 for(let [x,z] of [[424,156],[636,156],[202,361],[826,324],[424,498]]){
  ctx.fillStyle='#ffdb86';ctx.fillRect(x-9,z-7,18,14)
 }
 ctx.font='bold 22px system-ui';ctx.textAlign='center';ctx.fillStyle='#183a31';ctx.lineWidth=6;ctx.lineJoin='round';ctx.strokeStyle='#fffbed';
 for(let [name,_,__,anchor] of presets)if(anchor)ctx.strokeText(name,clamp(anchor[0],202,1341),anchor[2]+4);
 for(let [name,_,__,anchor] of presets)if(anchor)ctx.fillText(name,clamp(anchor[0],202,1341),anchor[2]+4);
 for(const p of friends.room.players.values()){ctx.beginPath();ctx.arc(p.x,p.z,9,0,2*PI);ctx.fillStyle='#524cb5';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=3;ctx.stroke()}
 ctx.translate(pos.x,pos.z);ctx.rotate(-pos.a);ctx.fillStyle='#de4722';ctx.strokeStyle='white';ctx.lineWidth=3;
 ctx.beginPath();ctx.moveTo(0,-20);ctx.lineTo(12,12);ctx.lineTo(0,7);ctx.lineTo(-12,12);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()
}
$('mapbtn').onclick=()=>{$('map').style.display=$('mapbtn').classList.toggle('on')?'block':'none';drawMap()};
function free(x,z){
 if(x<182||x>1365||z<29||z>533||x>848&&z>153||((x-380)/92)**2+((z-68)/29)**2<1||((x-318)/34)**2+((z-81)/24)**2<1||((x-429)/43)**2+((z-56)/22)**2<1||(z>499&&Math.abs(x-424)>33.5)||((x-371)/20)**2+((z-388)/21)**2<1&&Math.abs(z-388)>2.4)return false;
 if(Math.hypot(x-424,z-279)<14&&z<=283)return false;
 if(Math.hypot(x-636,z-324)<15.24)return false;
 if(Math.abs(x-424)<5.76&&z>378&&z<418||Math.abs(x-424)<9.4&&z>440&&z<452||Math.abs(x-424)<10&&z>473&&z<481)return false;
 const radius=Math.hypot(x-424,z-326), diagonal=Math.min(Math.abs(x-424),Math.abs(z-326));
 if(diagonal>radius*.197&&((radius>25&&radius<33)||(radius>42&&radius<48)))return false;
 return !walls.some(([X,Z,w,d])=>Math.abs(x-X)<w*.5+.61&&Math.abs(z-Z)<d*.5+.61)
}
map.onclick=e=>{
 let r=map.getBoundingClientRect(),x=160+(e.clientX-r.left)*1220/r.width,z=(e.clientY-r.top)*550/r.height;
 for(let i=1;i<presets.length;i++){let a=presets[i][3];if(Math.hypot(a[0]-x,a[2]-z)<26){go(i);return}}
 if(walk&&!free(x,z)){toast('这里无法落脚，试试附近的道路');return}
 active=-1;fly({...pos,x,z,d:walk?0:129});updateUI()
};

function pan(dx,dz){
 const x=pos.x+Math.cos(pos.a)*dx+Math.sin(pos.a)*dz,z=pos.z-Math.sin(pos.a)*dx+Math.cos(pos.a)*dz;
 if(!walk||free(x,pos.z))pos.x=clamp(x,walk?182:-440,1365);
 if(!walk||free(pos.x,z))pos.z=clamp(z,walk?29:-322,walk?535:723)
}
let pointers=new Map;
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);if(travel&&walk){pos=travel.to;travel=null}else travel=null;touched=true};
canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
canvas.onpointermove=e=>{
 let q=pointers.get(e.pointerId);if(!q)return;
 let dx=e.clientX-q[0],dy=e.clientY-q[1];pointers.set(e.pointerId,[e.clientX,e.clientY]);
 if(!walk&&pointers.size===2){
 let v=[...pointers.entries()].find(it=>it[0]!==e.pointerId)[1],x=q[0]-v[0],y=q[1]-v[1];
 pos.d=clamp(pos.d*Math.hypot(x,y)/Math.max(1,Math.hypot(x+dx,y+dy)),14,2250)
 }else if(!walk&&(e.buttons===2||e.shiftKey))pan(-dx*pos.d/innerHeight,-dy*pos.d/innerHeight);
 else{pos.a-=dx*.005;pos.b=walk?clamp(pos.b+dy*.004,-.18,1.19):clamp(pos.b+dy*.004,.043,1.535)}
};
canvas.onwheel=e=>{e.preventDefault();if(!walk){travel=null;touched=true;pos.d=clamp(pos.d*Math.exp(e.deltaY*.0015),14,2250)}};
$('stick').onpointerdown=e=>{$('stick').setPointerCapture(e.pointerId);joystick(e)};
function joystick(e){
 if(!$('stick').hasPointerCapture(e.pointerId))return;
 let r=$('stick').getBoundingClientRect(),x=(e.clientX-r.left-52)/33,y=(e.clientY-r.top-52)/33,d=Math.max(1,Math.hypot(x,y));
 joy=[x/d,y/d];$('knob').style.transform='translate('+joy[0]*33+'px,'+joy[1]*33+'px)'
}
$('stick').onpointermove=joystick;$('stick').onlostpointercapture=()=>{joy=[0,0];$('knob').style.transform=''};
onkeydown=e=>{
 if(document.querySelector('dialog[open]'))return;
 if(e.code==='KeyE'||e.code==='KeyF'){if(!e.repeat)$(e.code==='KeyE'?'wave':'face').click();return}
 if(e.code==='Space'||e.code==='Escape'){e.preventDefault();if(!e.repeat)e.code==='Escape'?go(0):$('mode').click();return}
 keys[e.code]=1
};onkeyup=e=>keys[e.code]=0;onblur=()=>{keys={};joy=[0,0];pointers.clear()};
function resize(){
 renderer.setPixelRatio(Math.min(1.65,devicePixelRatio,Math.sqrt(3000000/innerWidth/innerHeight)));renderer.setSize(innerWidth,innerHeight);
 cam.aspect=innerWidth/innerHeight;
 if(active===-2&&!touched){pos=districtFrame(districtFocus);travel=null}
 if(!walk&&!touched&&active>=0){pos=frame(active);travel=null}
}
onresize=resize;
let last=0,shadowX=0,shadowZ=0;
function tick(t){
 const dt=Math.min(.09,(t-last)/1000);last=t;
 if(travel){
 let {from,to,time,duration,height}=travel,u=clamp((t-time)/duration,0,1),v=u*u*(3-2*u);
 for(let k in to)pos[k]=from[k]+v*(to[k]-from[k]);
 pos.y+=4*height*v*(1-v);
 if(u===1){travel=null;pos={...to}}
 }else if(!document.querySelector('dialog[open]')){
 const k=(a,b)=>keys[a]||keys[b]||0,dx=k('KeyD','ArrowRight')-k('KeyA','ArrowLeft')+joy[0],dz=k('KeyS','ArrowDown')-k('KeyW','ArrowUp')+joy[1];
 const speed=dt*(walk?k('ShiftLeft','ShiftRight')?14:6:Math.max(19,pos.d*.51))/Math.max(1,Math.hypot(dx,dz));
 if(dx||dz){pan(dx*speed,dz*speed);touched=true}
 }
 const {a,b,x,y,z,d}=pos;
 if(walk&&!travel&&Math.hypot(shadowX-x,shadowZ-z)>67){shadowX=x;shadowZ=z;shadow(x,z,149)}
 cam.position.set(x+d*Math.sin(a)*Math.cos(b),y+d*Math.sin(b),z+d*Math.cos(a)*Math.cos(b));
 cam.rotation.set(-b,a,0,'YXZ');cam.fov=43+(innerWidth<innerHeight?37:19)*(1-clamp(d/48,0,1));cam.near=Math.max(.13,d*.034);friends.camera();cam.updateProjectionMatrix();cam.updateMatrixWorld();
 fog.density=d>0?.00051*Math.min(1,640/d):.0022;
 clouds.position.copy(cam.position);moveCrowd(t*.001);friends.draw(t,dt);renderer.render(scene,cam);
 $('compass').lastElementChild.style.transform='rotate('+a+'rad)';
 const boxes=[];
 for(let [label,anchor,i] of labels){
 let ok=!walk&&d>270&&!travel&&(active===-2?i===-2:i!==-2);
 if(ok){let p=anchor.clone().project(cam),u=(p.x+1)*innerWidth*.5,v=(1-p.y)*innerHeight*.5-12;
 if(i===-2&&innerWidth<600)u=clamp(u,59,innerWidth-59);
 if(i===4&&innerWidth<650)u+=16;
 if(i===9&&innerWidth>=850)u-=47;
 ok=p.z<1&&u>33&&u<innerWidth-33&&v>107&&v<innerHeight-109&&!boxes.some(([X,Z])=>Math.abs(u-X)<(innerWidth<650?61:88)&&Math.abs(v-Z)<39);
 if(ok){boxes.push([u,v]);label.style.transform='translate('+Math.round(u)+'px,'+Math.round(v)+'px) translate(-50%,-100%)'}}
 label.style.display=ok?'flex':'none'
 }
 drawMap();requestAnimationFrame(tick)
}
pos=foot(1);resize();friends=setupFriends();updateUI();hint();tick(performance.now());$('load').remove();
