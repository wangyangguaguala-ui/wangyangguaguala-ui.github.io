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
const WORLD={minX:-440,maxX:1365,minZ:-322,maxZ:560};
const CAMPUSES=[
 {id:'hdu',name:'杭州电子科技大学',short:'杭电',center:[-104,324],entry:22,spots:[22,23,24],note:'主楼广场、林荫道与东西两座田径场',gate:{x:-95,z:500,angle:0,half:10,accent:'#c56a43',stone:'c2a58a',trim:'ead9bb',roof:'5e6e71',bounds:[-416,177,155,499]}},
 {id:'zc',name:'浙江传媒学院',short:'浙传',center:[-106,-171],entry:25,spots:[25,26,27],note:'南门主轴、圆形广场与运动场',gate:{x:-270,z:-78,angle:0,half:9,accent:'#3f8dba',stone:'d3c2a8',trim:'f0e3c9',roof:'6a7a7b',bounds:[-418,184,-312,-78]}},
 {id:'hzvtc',name:'杭州职业技术大学',short:'杭职大',center:[500,-172],entry:28,spots:[28,29,30],note:'中心广场、湖畔与田径场',gate:{x:498,z:-84,angle:0,half:8,accent:'#c78a3e',stone:'c5a07b',trim:'e9d0ac',roof:'6b7775',bounds:[199,823,-312,-84]}},
 {id:'cjlu',name:'中国计量大学',short:'中计量',center:[1080,-168],entry:31,spots:[31,32,33],note:'南门主轴、圆广场与双田径场',gate:{x:951,z:-82,angle:0,half:10,accent:'#5e8db6',stone:'d6bd9a',trim:'eee0c3',roof:'687c87',bounds:[852,1349,-307,-82]}},
 {id:'police',name:'浙江警官职业学院',short:'浙警院',center:[1083,320],entry:34,spots:[34,35,36],note:'西门轴线、圆形广场与运动场',gate:{x:860,z:310,angle:-PI/2,half:9.5,accent:'#6c7f9c',stone:'c5b6a1',trim:'e5d7bd',roof:'657480',bounds:[855,1340,154,498]}}
];
const districtGeo={walls:[],water:[],roads:[],walks:[],greens:[],avenues:[],tracks:[[110,207,68,100],[-331,347,70,136],[-333,78,52,90],[-85,-244,66,110],[244,-244,62,105],[1226,-245,71,108],[1226,-127,71,108],[1141,225,68,121]],axes:[[-95,452,35],[-95,380,24],[88,83,17],[-263,-194,35],[496,-137,23],[942,-209,27],[1033,376,34]],bridges:[[-97,509,38,31,.045],[1033,509,38,31,.045]],approaches:[[-270,-72.2,3.4,11.8,-.058],[498,-74.5,3.4,16,-.058],[951,-73.3,3.4,14,-.058],[855.15,310,11.7,3.4,-.058]]};
for(const [name,parts] of Object.entries(groups)){
 const g=name.slice(0,2);
 if(g==='33'){
  for(const p of parts){
   const [type,color,x,ny,z,w,d]=p,Z=-ny;
   if(type!=='b')continue;
   if(color==='77848a')districtGeo.roads.push([x,Z,w,d,p[4]+p[7]/2]);
   else if(color==='cbc5b8')districtGeo.walks.push([x,Z,w,d,p[4]+p[7]/2]);
   else if(color==='5ba7b3')districtGeo.water.push({x,z:Z,w,d,round:false});
   else if(color==='91b36b')districtGeo.greens.push([x,Z,w,d]);
  }
 }else if(g>='34'&&g<='38'){
  for(const p of parts){
   const [type,color,x,ny,z,w,d,h,a]=p,Z=-ny;
   if(type==='b'&&color==='d4cbb4')districtGeo.avenues.push([x,Z,w,d,p[4]+p[7]/2]);
   if((type==='b'||type==='o')&&h>=8)districtGeo.walls.push({x,z:Z,w,d,type,a:typeof a==='number'?a:0});
   if(type==='o'&&color==='589eab')districtGeo.water.push({x,z:Z,w,d,round:true});
  }
 }
}
function geometry([pos,faces]){
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos.flat(),3));
 let indices=[];
 for(const f of faces)for(let i=1;i<f.length-1;i++)indices.push(f[0],f[i],f[i+1]);
 g.setIndex(indices);g=g.toNonIndexed();g.computeVertexNormals();return g
}
let lit=new T.MeshPhongMaterial({shininess:5,specular:0x080808}),win=lit.clone(),water=lit.clone(),paving=lit.clone();
water.specular.set(0x7c999c);water.shininess=36;
const dining=lit.clone();dining.emissive.set(0x594c39);
const boulevard='16 绿化 · 林荫大道';
groups[boulevard]=groups[boulevard].filter(([, ,x,ny])=>Math.abs(x-856)>7||Math.abs(ny+310)>14);
const details=[];
const districtSolids=[];
function districtBox(color,x,z,up,width,depth,height,angle=0,collide=false){
 const part=['b',color,x,-z,up,width,depth,height,angle];details.push(part);
 if(collide)districtSolids.push(part)
}
function boundaryGate(id,z,angle=0){
 const x=id==='hdu'?(z<300?177:-272):id==='zc'?-263:id==='hzvtc'?635:id==='cjlu'?1100:855;
 return {x,z,angle,half:id==='hdu'?6:7,accent:'#77868b',secondary:true}
}
for(const campusInfo of CAMPUSES){
 const [left,right,south,north]=campusInfo.gate.bounds.map((value,index)=>index===0&&campusInfo.id==='police'?campusInfo.gate.x:value);
 campusInfo.gates=[campusInfo.gate,boundaryGate(campusInfo.id,campusInfo.id==='police'?324:360,PI/2),boundaryGate(campusInfo.id,north)].filter(gate=>gate===campusInfo.gate||Math.hypot(gate.x-campusInfo.gate.x,gate.z-campusInfo.gate.z)>8);
 if(campusInfo.id==='hdu')campusInfo.gates[1].x=right;
 if(campusInfo.id==='police')campusInfo.gates[1].x=left;
 if(campusInfo.id==='zc')campusInfo.gates[campusInfo.gates.length-1].x=-270;
 campusInfo.buildingCount=0;
 const boundaries=[
  [south,left,right,'x'],[north,left,right,'x'],
  [left,south,north,'z'],[right,south,north,'z']
 ];
 for(const [fixed,start,end,axis] of boundaries){
 const gates=campusInfo.gates.filter(gate=>Math.abs((axis==='x'?gate.z:gate.x)-fixed)<2).sort((a,b)=>(axis==='x'?a.x-b.x:a.z-b.z));
  let cursor=start;
  for(const gate of [...gates,null]){
   const edge=gate?(axis==='x'?gate.x:gate.z)-gate.half-2.3:end;
   if(edge>cursor){
    const length=edge-cursor,center=(edge+cursor)/2;
    const x=axis==='x'?center:fixed,z=axis==='z'?center:fixed;
    districtBox(campusInfo.gate.stone,x,z,1.05,axis==='x'?length:1.25,axis==='z'?length:1.25,2.2,0,true);
    districtBox(campusInfo.gate.trim,x,z,2.22,axis==='x'?length:1.4,axis==='z'?length:1.4,.2);
   }
   if(gate)cursor=(axis==='x'?gate.x:gate.z)+gate.half+2.3;
  }
  for(let offset=start;offset<=end;offset+=12){
   const x=axis==='x'?offset:fixed,z=axis==='z'?offset:fixed;
   if(gates.some(gate=>Math.abs((axis==='x'?x:z)-(axis==='x'?gate.x:gate.z))<gate.half+4.8))continue;
   districtBox(campusInfo.gate.trim,x,z,1.4,1.2,1.2,2.9,0,true);
   districtBox(campusInfo.gate.roof,x,z,2.9,1.5,1.5,.18);
  }
 }
 for(const gate of campusInfo.gates.filter(g=>g.secondary&&!(['hdu','police'].includes(campusInfo.id)&&g.z!==north))){
  const {x,z,angle,half}=gate,base=groundAt(x,z),cos=Math.cos(angle),sin=Math.sin(angle);
  function place(color,across,up,along,width,depth,height){
   districtBox(color,x+across*cos+along*sin,z+across*sin-along*cos,base+up,width,depth,height,angle,true)
  }
  for(const side of [-1,1]){
   place(campusInfo.gate.stone,side*(half+1),2,0,1.7,1.9,4);
   place(campusInfo.gate.trim,side*(half+1),4.1,0,2.1,2.3,.24)
  }
  place(campusInfo.gate.trim,0,4.35,0,half*2+4,1.8,.4,false);
  place(campusInfo.gate.roof,0,4.7,0,half*2+4.6,2.3,.32,false)
 }
}
for(const {gate} of CAMPUSES){
 const {x,z,angle,half,accent}=gate;
 const base=groundAt(x,z),cos=Math.cos(angle),sin=Math.sin(angle);
 function place(type,color,across,up,along,width,depth,height){
  details.push([type,color,x+across*cos+along*sin,-z+across*sin-along*cos,base+up,width,depth,height,angle])
 }
 place('b',accent.slice(1),0,9.12,0,half*2+5.1,2.5,.24);
 place('b','eedfc9',0,8.94,0,half*2+4.8,2.1,.18);
 for(const side of [-1,1]){
  const axis=side*(half+1.35);
  place('b',accent.slice(1),axis,3.1,.97,.56,.08,4.6);
  for(const line of [-.47,.47])place('b','eadac2',axis+line,3.1,.97,.13,.13,4.7);
  for(const level of [.65,5.5])place('b','eee2ce',axis,level,0,2.15,2.12,.18);
  for(const along of [-3,3]){
   place('b','af8061',axis,.19,along,4.4,1.65,.58);
   place('b','f4dfba',axis,.5,along,4.55,1.78,.14);
   for(let index=0;index<13;index++){
    const offset=axis+(index-6)*.32;
    place('i',index%2?'58844a':'769c52',offset,.7,along,.85,1.55,.75);
    for(let row=-1;row<=1;row++)place('i',['f68769','fff0ba','e99aad'][(index+row+1)%3],offset,1+.13*Math.sin(index*7+row),along+.42*row,.35,.36,.32)
   }
  }
 }
}
for(const [name,parts] of Object.entries(groups)){
 if(!/^3[3-8] /.test(name))continue;
 groups[name]=parts.filter(([type,color,x,ny,up,width,depth,height,angle])=>{
  if(type==='i'||color==='975437'){
   if(CAMPUSES.some(({gate})=>{
    const across=(x-gate.x)*Math.cos(gate.angle)+(ny+gate.z)*Math.sin(gate.angle);
    const along=(x-gate.x)*Math.sin(gate.angle)-(ny+gate.z)*Math.cos(gate.angle);
    return Math.abs(across)<gate.half+4&&along>-18&&along<32
   }))return false;
   if(type==='i'){
    for(const side of [-1,1])details.push(['i',side<0?'52844d':'91b555',x+side*width*.24,ny+depth*.16,up+height*.18,width*.64,depth*.67,height*.69,angle])
   }
  }
  if(color==='6d929e'&&type==='b'&&typeof angle==='number'){
   const count=Math.round(width/2.6);
   for(let index=1;index<count;index++){
    const offset=width*(index/count-.5);
    details.push(['b',index%3?'e7d8bf':'bd9875',x+offset*Math.cos(angle),ny+offset*Math.sin(angle),up,index%3?.13:.38,depth+.14,height+.04,angle])
   }
  }
  if(type==='b'&&typeof angle==='number'&&height>=8&&!['975437','fff3d9','6d929e','eadbc6','b0aaa0','52898c'].includes(color)){
   const cos=Math.cos(angle),sin=Math.sin(angle),floors=Math.max(1,Math.round(height/4));
   const floorHeight=height/floors,stoneColor=['6d929e','eadbc6','b0aaa0','52898c'].includes(color)?'d3c1a6':color;
   function place(color,across,up,along,width,depth,height){
    details.push(['b',color,x+across*cos+along*sin,ny+across*sin-along*cos,up,width,depth,height,angle])
   }
   place('ede2cc',0,up+.3,0,width+1.15,depth+1.15,.6);
   for(let floor=1;floor<floors;floor++)place('d6c4a8',0,up+floor*floorHeight,0,width+.65,depth+.65,.18);
   for(const side of [-1,1]){
    const along=side*(depth/2+.09),count=Math.max(2,Math.round(width/4.2));
    for(let index=0;index<count;index++){
     const across=(index-(count-1)/2)*width/count;
     for(let floor=0;floor<floors;floor++){
      const center=up+floor*floorHeight+floorHeight*.43;
      place('decfb7',across,center,along,1.85,floorHeight*.56+.22,.15);
      place('63828d',across,center,along+side*.09,1.5,floorHeight*.5,.08);
      place('e3d5be',across,center-floorHeight*.29,along+side*.14,1.96,.12,.3);
     }
    }
   }
   if(stoneColor===color&&width>22&&up<.1){
    place('cdbfa6',0,up+.15,depth/2+.8,Math.min(9,width*.32),1.6,.3);
    place('4a6774',0,up+1.5,depth/2+1.65,Math.min(7,width*.26),.12,2.2);
    for(const side of [-1,1])place('e5d6b9',side*4,up+1.65,depth/2+1.5,.45,.5,3.3);
    place('b7aaa0',0,up+3.35,depth/2+1.45,9.6,2.3,.35);
   }
   if(up<.1&&width>50&&depth>20&&height>26){
    place('939b99',0,up+height+1.65,0,width*.25,depth*.27,1.65);
    place('bac0b7',0,up+height+2.55,0,width*.27,depth*.29,.18);
    for(const side of [-1,1])place('c3b69f',side*width*.34,up+height+.8,side*depth*.3,width*.11,depth*.18,.75)
   }
  }
  return true
 })
}
groups['园区景观']=details;
const layers={},tmp=new T.Object3D,clr=new T.Color;
for(let [name,parts] of Object.entries(groups)){
 for(let p of parts){
 let [type,c]=p,kind= ['447799','4a7387','7aa8b1','6197ac','fff6bb','ffdda0','ffde47'].includes(c)?'window':c==='53b6be'?'lake':(['e7dbc2','e3d8bf','e2d3bb','f5e3c5','eddfc6','d9c7a8','f7e9ce','d3cdb3'].includes(c)&&p[7]<.35)?'paving':'matte';
 if(c==='6d929e')kind='window';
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
const gateLamps=[];
function signBoard(name,accent){
 const cv=document.createElement('canvas');cv.width=1536;cv.height=256;
 const g=cv.getContext('2d');
 g.fillStyle='#123f38';g.fillRect(0,0,1536,256);
 g.strokeStyle=accent;g.lineWidth=10;g.strokeRect(14,14,1508,228);
 g.strokeStyle='#f4df9c88';g.lineWidth=2;g.strokeRect(30,30,1476,196);
 g.textAlign='center';g.textBaseline='middle';
 const chars=Array.from(name),size=Math.min(128,Math.floor(1320/Math.max(1,chars.length)));
 g.font='700 '+size+'px "Songti SC",STSong,serif';
 g.shadowColor='#0008';g.shadowBlur=10;g.shadowOffsetY=4;
 g.fillStyle='#fff4cf';g.fillText(name,768,112,844);
 g.shadowBlur=0;g.shadowOffsetY=0;
 g.font='600 24px "PingFang SC",system-ui,sans-serif';g.fillStyle='#d8c89a';g.fillText('HANGZHOU · XIASHA  /  下沙高教园区',768,204);
 const tex=new T.CanvasTexture(cv);tex.encoding=T.sRGBEncoding;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return tex
}
const stoneMat=new T.MeshPhongMaterial({color:0xc49b7c,shininess:5,specular:0x12100e});
const capMat=new T.MeshPhongMaterial({color:0xe6d9c3,shininess:6,specular:0x161210});
const pathMat=new T.MeshPhongMaterial({color:0xe6dcc3,shininess:4,specular:0x090909});
for(const camp of CAMPUSES){
 const gate=camp.gate,base=groundAt(gate.x,gate.z),half=gate.half,h=5.8,g=new T.Group();
 const wallColor=camp.gate.stone,trimColor=camp.gate.trim,roofColor=camp.gate.roof;
 const gateParts=new Map(),gateMatrix=new T.Matrix4(),gateQuaternion=new T.Quaternion(),gateVector=new T.Vector3();
 function build(color,x,z,up,width,depth,height,angle=0,collide=true){
  const part=['b',color,x,-z,base+up,width,depth,height,angle];
  if(collide)districtSolids.push(part);
  if(!gateParts.has(color))gateParts.set(color,[]);
  gateQuaternion.setFromAxisAngle(new T.Vector3(0,1,0),angle);
  gateMatrix.compose(new T.Vector3(x,base+up,z),gateQuaternion,gateVector.set(width,height,depth));
  gateParts.get(color).push(gateMatrix.clone())
 }
 function local(color,across,up,along,width,depth,height,collide=true){
  build(color,gate.x+across*Math.cos(gate.angle)+along*Math.sin(gate.angle),gate.z+across*Math.sin(gate.angle)-along*Math.cos(gate.angle),up,width,depth,height,gate.angle,collide)
 }
 for(const side of [-1,1]){
  const center=side*(half+6.5),width=8.4;
  local(wallColor,center,1.8,-1.4,width,5.6,3.6);
  local(trimColor,center,3.72,-1.4,width+.7,6.3,.26,false);
  local(roofColor,center,4,-1.4,width+1,6.6,.34,false);
  local(trimColor,center,.17,1.45,width+.35,.6,.34,false);
  local('4e6872',center,1.9,1.44,width-1.1,.1,1.65,false);
  for(const offset of [-2.8,0,2.8])local(trimColor,center+offset,1.9,1.53,.16,.2,1.85,false);
  local('354b52',center,1.35,-4.25,2.1,.1,2.7,false);
  local(trimColor,center,3,-4.28,2.45,.2,.18,false);
  local('71837d',center+side*1.6,4.65,-2,1.6,1.8,1,false);
  local(trimColor,center,2.9,2.4,width,.75,.22,false);
 }
 for(const side of [-1,1]){
  for(let row=0;row<7;row++)local(row%2?trimColor:wallColor,side*(half+1.35),.55+row*.72,0,1.94,1.95,.07,false);
  local(roofColor,side*(half+1.35),6.18,0,2.5,2.5,.16,false)
 }
 if(camp.id==='zc'||camp.id==='cjlu'){
  for(const side of [-1,1])local(trimColor,side*half*.55,4.25,-1.6,.58,1.25,8.5);
 }
 if(camp.id==='hzvtc'){
  for(const side of [-1,1])local(wallColor,side*half*.6,4.45,0,1.35,2.3,8.9);
 }
 if(camp.id==='police'){
  for(const side of [-1,1])local(trimColor,side*(half+1.35),6.75,0,1.5,1.5,1.05,false)
 }
 const postGeo=new T.BoxGeometry(1.9,h,1.9),capGeo=new T.BoxGeometry(2.35,.38,2.35),plinthGeo=new T.BoxGeometry(2.45,.5,2.45);
 for(const side of [-1,1]){
  const post=new T.Mesh(postGeo,stoneMat);post.position.set(side*(half+1.35),base+h*.5-.05,0);post.castShadow=post.receiveShadow=true;g.add(post);
  const cap=new T.Mesh(capGeo,capMat);cap.position.set(side*(half+1.35),base+h+.14,0);cap.castShadow=cap.receiveShadow=true;g.add(cap);
  const plinth=new T.Mesh(plinthGeo,capMat);plinth.position.set(side*(half+1.35),base+.2,0);plinth.castShadow=plinth.receiveShadow=true;g.add(plinth);
  const lampMat=new T.MeshPhongMaterial({color:0xfff3c2,emissive:0x6b5a2c,shininess:70});gateLamps.push(lampMat);
  const lamp=new T.Mesh(new T.SphereGeometry(.36,16,10),lampMat);lamp.position.set(side*(half+1.35),base+h+.72,0);g.add(lamp)
 }
 const width=2*half+4.3,height=2.88,signMat=new T.MeshPhongMaterial({map:signBoard(camp.name,gate.accent),shininess:18,specular:0x242018});
 gateLamps.push(signMat);signMat.emissiveMap=signMat.map;
 const board=new T.Mesh(new T.BoxGeometry(width,height,1.15),[capMat,capMat,capMat,capMat,signMat,signMat]);
 board.position.set(0,base+h+height*.5+.18,0);board.castShadow=board.receiveShadow=true;g.add(board);
 g.position.set(gate.x,0,gate.z);g.rotation.y=gate.angle;scene.add(g)
 for(const [color,matrices] of gateParts){
  const material=new T.MeshPhongMaterial({color:'#'+color,shininess:color===roofColor?28:6,specular:color===roofColor?0x4e5552:0x141414});
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),material,matrices.length);
  matrices.forEach((matrix,index)=>mesh.setMatrixAt(index,matrix));
  mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh)
 }
}
for(const [x,z,w,d,top] of districtGeo.approaches){
 const mesh=new T.Mesh(new T.BoxGeometry(w,top+.39,d),pathMat);mesh.position.set(x,(top-.39)*.5,z);mesh.receiveShadow=true;scene.add(mesh)
}
renderer.shadowMap.needsUpdate=true;
// walking students
const crowdCount=84;
const people=new T.InstancedMesh(new T.BoxGeometry(),lit,7*crowdCount);people.frustumCulled=false;scene.add(people);
const routes=[[653,126,815,126],[639,115,639,172],[864,129,1080,129],[1105,128,1354,128],[666,45,666,123],[974,49,974,128],[1254,38,1254,127],[405,371,405,494],[443,370,443,494],[396,502,396,526],[453,502,453,526],[332,361,526,361],[311,288,311,351],[502,324,613,324],[545,367,545,420],[636,187,636,293],[386,321,418,302],[432,306,459,332],[454,347,419,354],[402,338,408,319],[691,383,723,425],[458,487,539,487],[383,338,350,323],
 [-95,505,-95,405],[-380,410,-175,410],[-340,267,130,267],[-95,407,-95,378],[-120,325,-70,325],[110,255,110,160],[-272,170,-272,450],[60,290,135,290],[-380,80,10,80],[-300,28,-20,28],
 [-390,-194,-110,-194],[-270,-300,-270,-85],[-85,-296,-85,-194],[-115,-160,-65,-160],[-263,-194,-120,-194],
 [220,-184,790,-184],[498,-180,498,-62],[244,-295,244,-193],[300,-137,760,-137],[600,-184,760,-184],
 [880,-203,960,-203],[1068,-203,1115,-203],[1170,-203,1300,-203],[942,-186,942,-209],[952,-180,952,-86],[1010,-170,1090,-170],[1226,-295,1226,-195],[1200,-127,1255,-127],
 [870,310,1315,310],[1033,489,1033,465],[1033,336,1033,180],[1141,170,1141,282],[870,383,960,383],[1105,383,1180,383]];
function moveCrowd(time){
 let j=0;
 for(let i=0;i<crowdCount;i++){
 let [x,z,X,Z]=routes[i%routes.length],r=(time*(1.3+i%4*.34)/Math.hypot(x-X,z-Z)+i*.7141)%2,a=Math.atan2(X-x,Z-z)+(r>1?PI:0),u=1-Math.abs(1-r);
 x+=(X-x)*u+(i%5-2)*.91;z+=(Z-z)*u+(i%3-1)*.78;
 let walk=Math.sin(time*6+i),hop=Math.abs(walk)*.064,level=groundAt(x,z)+.035+hop;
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
let night=false,walk=true,running=false,jumpY=0,jumpV=0,active=1,travel=null,keys={},joy=[0,0],timer,touched=false;
const presets=[
 ['全景',[492,2,330, .27,.695,630],[424,532,0,.045]],
 ['南大门',[424,4.4,502,0,.076,42],[424,527,0,.046],[424,6,503]],
 ['大剧院',[351,8,454,.65,.31,95],[386,485,.83,.14],[351,21,454]],
 ['世纪广场',[424,5,319,-.5,.51,109],[424,354,0,.085],[424,12,326]],
 ['图书馆',[424,16,265,.38,.185,126],[421,352,0,.2],[424,47,261]],
 ['2 号楼',[540,7,325,1.25,.41,108],[592,324,PI/2,.13],[551,23,343]],
 ['万人体育场',[705,1,405,.61,.65,149],[735,405,0,.095],[707,6,409]],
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
 ['南门通道',[448,3,501,-.39,.25,45],[452,526,0,.06],null],
 ['杭电 · 南门',[-95,5.5,500,0,.34,150],[-95,518,0,.06],[-95,14,503],'hdu'],
 ['杭电 · 主楼广场',[-95,5,380,0,.34,130],[-95,380,0,.06],[-95,14,380],'hdu'],
 ['杭电 · 体育场',[110,5,207,.35,.42,142],[110,207,0,.06],[110,12,207],'hdu'],
 ['浙传 · 南门',[-270,5.5,-78,0,.34,145],[-270,-60,0,.06],[-270,14,-80],'zc'],
 ['浙传 · 圆广场',[-263,5,-194,0,.34,125],[-270,-194,0,.06],[-263,14,-194],'zc'],
 ['浙传 · 运动场',[-85,5,-244,.35,.42,138],[-85,-244,0,.06],[-85,12,-244],'zc'],
 ['杭职大 · 南门',[498,5.5,-84,0,.34,140],[498,-60,0,.06],[498,14,-86],'hzvtc'],
 ['杭职大 · 中心广场',[496,5,-137,0,.34,120],[496,-137,0,.06],[496,14,-137],'hzvtc'],
 ['杭职大 · 湖畔运动场',[270,5,-235,.35,.42,145],[244,-244,0,.06],[244,12,-244],'hzvtc'],
 ['中计量 · 南门',[945,5.5,-82,0,.34,140],[951,-60,0,.06],[951,14,-84],'cjlu'],
 ['中计量 · 圆广场',[942,5,-209,0,.34,125],[942,-209,0,.06],[942,14,-209],'cjlu'],
 ['中计量 · 运动场',[1226,5,-245,.35,.42,140],[1226,-245,0,.06],[1226,12,-245],'cjlu'],
 ['浙警院 · 西门',[862,5.5,310,-PI/2,.34,140],[842,310,-PI/2,.06],[864,14,310],'police'],
 ['浙警院 · 中心广场',[1033,5,342,PI,.34,125],[1033,326,PI,.06],[1033,14,330],'police'],
 ['浙警院 · 运动场',[1141,5,225,.35,.42,138],[1141,225,0,.06],[1141,12,225],'police']
];
let pos={},labels=[],buttons=[],districtFocus=null,walkZone='';
function districtFrame(center){
 const tall=innerHeight>innerWidth, ratio=innerWidth/innerHeight;
 if(center)return {x:center.x,z:center.z,y:3,b:.88,a:.12,d:Math.max(560,Math.min(1350,715/ratio))};
 return {x:475,y:2,z:128,a:tall?Math.PI/2:0,b:tall?1.12:1.01,d:tall?Math.min(2480,Math.max(1930,1130/ratio)):Math.max(1470,Math.min(2180,2220/ratio))}
}
function district(center=null){
 walk=false;touched=false;active=-2;districtFocus=center;
 fly(districtFrame(center));updateUI();
 toast(center?'周边简模 · 点「周边」返回园区':'下沙高教园区 · 点击校名或下方按钮进入校园')
}
function frame(i){
 let [x,y,z,a,b,d]=presets[i][1],ar=innerWidth/innerHeight;
 if(!i){x=501;z=344;d=ar<1?Math.min(1260,Math.max(807,535/ar)):Math.max(631,1030/ar);if(ar<1){a=1.43;b=.93;z=361}}
 else d*=Math.max(1,Math.min(1.94,1.17/ar));
 return {x,y,z,a,b,d}
}
function foot(i){
 const [x,z,a,fb]=presets[i][2], shift=friends?.offset||0;
 // Spread companions across the view, keeping the gate lane walkable.
 const peers=Array.from(friends?.room.players.values()||[]);
 for(const r of [shift,0,1.16,-1.16,2.32,-2.32,3.48,-3.48,4.64,-4.64]){
  const X=x+r*Math.cos(a),Z=z-r*Math.sin(a);
  if(free(X,Z)&&peers.every(p=>Math.hypot(p.x-X,p.z-Z)>1))
   return {x:X,y:1.77,z:Z,a,b:fb??(i===1||i===21?.046:i===7?-.108:i>=15&&i<=19?-.156:i>=12?-.09:i>=8?.039:.102),d:0}
 }
 return {x,y:1.77,z,a,b:fb??.046,d:0}
}
function hint(){
 $('hint').innerText=walk?(touch?'左侧摇杆行走 · 拖动环顾':'WASD 行走  ·  拖动环顾  ·  E 挥手'):(touch?'拖动旋转 · 双指缩放 · 左滑选择地标':'拖动旋转  ·  滚轮缩放  ·  右键平移');
 $('hint').style.opacity=1;clearTimeout(timer);timer=setTimeout(()=>$('hint').style.opacity=0,6500)
}
let statusTimer;
function toast(s){$('status').innerText=s;$('status').style.opacity=1;clearTimeout(statusTimer);statusTimer=setTimeout(()=>$('status').style.opacity=0,1900)}
function fly(to,instant=false){
 activities?.onTravel();
 const from={...pos};to.a=from.a+Math.atan2(Math.sin(to.a-from.a),Math.cos(to.a-from.a));
 const distance=Math.hypot(from.x-to.x,from.z-to.z);
 if(instant||matchMedia('(prefers-reduced-motion: reduce)').matches){pos=to;travel=null}
 else travel={from,to,time:performance.now(),duration:distance>140?1550:1100,height:Math.min(157,distance*.51)};
}
function zoneOf(x,z){
 if(x>-415&&x<177&&z>156&&z<499||x>-415&&x<170&&z>24&&z<135)return CAMPUSES[0];
 if(x>-418&&x<184&&z>-312&&z<-72)return CAMPUSES[1];
 if(x>199&&x<823&&z>-312&&z<-77)return CAMPUSES[2];
 if(x>852&&x<1349&&z>-307&&z<-74)return CAMPUSES[3];
 if(x>855&&x<1340&&z>154&&z<498)return CAMPUSES[4];
 return null
}
function currentCampus(){
 if(walk&&!travel)return zoneOf(pos.x,pos.z)||CAMPUSES.find(({gate})=>Math.hypot(pos.x-gate.x,pos.z-gate.z)<29);
 if(active===-2)return null;
 if(active>=0){const id=presets[active]?.[4];return id?CAMPUSES.find(c=>c.id===id)||null:null}
 return zoneOf(pos.x,pos.z)
}
const headerName=$('brand'),headerSub=$('sub'),districtBar=$('districts'),stopsBtn=$('stops');
function updateUI(){
 const c=currentCampus();
 document.body.classList.toggle('walk',walk);
 document.body.classList.toggle('region',active===-2);
 document.body.classList.toggle('neighbor',!!c);
 $('mode').innerHTML=walk?'切回鸟瞰':'<svg viewBox="0 0 24 24"><circle cx="14" cy="4" r="2"/><path d="m5 12 3-4 5-1 3 5 4 1m-7-6-3 8-5 6m6-8 4 3 2 6"/></svg>进入漫游';
 buttons.forEach((b,j)=>b.classList.toggle('on',j===active));
 $('overview').classList.toggle('on',active===0);$('region').classList.toggle('on',active===-2);
 if(c){headerName.textContent=c.name;headerSub.textContent='下沙高教园区 · '+c.note}
 else if(active===-2){headerName.textContent='下沙高教园区';headerSub.textContent='六所高校 · 点击校名进入漫游'}
 else if(walk&&(pos.x<182||pos.x>848||pos.z<29||pos.z>535)){headerName.textContent='下沙高教园区';headerSub.textContent='街道与河网 · 周边校园漫游'}
 else{headerName.textContent='浙江理工大学';headerSub.textContent='下沙校区 · 重返浙理'}
 stopsBtn.hidden=!c;
 if(active===-2){
  if(districtBar.dataset.ready!=='1'){
   districtBar.replaceChildren();
   for(const camp of CAMPUSES){const b=document.createElement('button');b.textContent=camp.short;b.title='进入'+camp.name;b.onclick=()=>enterCampus(camp);districtBar.append(b)}
   districtBar.dataset.ready='1'
  }
 }else if(districtBar.dataset.ready==='1'){districtBar.replaceChildren();districtBar.dataset.ready='0'}
 walkZone=walk?c?.id||'':'';
 if(walk){shadowX=pos.x;shadowZ=pos.z;shadow(pos.x,pos.z,149)}else if(active===-2){shadow(districtFocus?.x??475,districtFocus?.z??128,districtFocus?450:1160)}else if(active>=12){const target=presets[active]?.[1]||[505,0,320];shadow(target[0],target[2],active>=22?190:220)}else shadow(505,320,397);
}
function go(i,instant=false){
 if(i===0)walk=false;touched=false;
 active=i;fly(walk?foot(i):frame(i),instant);updateUI();hint()
}
function enterCampus(c,spot=c.entry){
 walk=true;touched=false;districtFocus=null;
 go(spot)
}
presets.forEach(([name,_,__,anchor],i)=>{
 let b=document.createElement('button');b.textContent=name;b.onclick=()=>{$('jump').close();go(i)};buttons.push(b);$('places').append(b);
 if(anchor){let l=b.cloneNode(true);l.onclick=()=>go(i);$('labels').append(l);labels.push([l,new V(...anchor),i])}
});
$('region').onclick=()=>district();
{
 const pin=document.createElement('button');pin.textContent='浙江理工大学';pin.className='neighbor homePin';pin.title='返回浙理全景';pin.onclick=()=>go(0);
 $('labels').append(pin);labels.push([pin,new V(504,26,324),-2]);
}
for(const c of CAMPUSES){
 const pin=document.createElement('button');pin.textContent=c.name;pin.className='neighbor';pin.title='进入'+c.name;
 pin.onclick=()=>enterCampus(c);
 $('labels').append(pin);labels.push([pin,new V(c.center[0],26,c.center[1]),-2])
}
$('overview').onclick=()=>go(0);
stopsBtn.onclick=()=>{const c=currentCampus();if(!c)return;choose(c.name+' · 校园地标',c.note+'。选一个位置继续漫游，或点「周边」回到高教园区。',c.spots)};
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
 gateLamps.forEach(m=>{m.emissive.set(night?0xffb65c:0x6b5a2c);m.emissiveIntensity=night?1.45:.28});
 $('light').classList.toggle('on',night);toast(night?'暮色 · 下沙':'午后 · 下沙');
};
$('compass').onclick=()=>fly({...pos,a:0});
$('info').onclick=()=>$('help').showModal();
$('photo').onclick=()=>{renderer.render(scene,cam);let a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download='重返浙理·'+(active<0?'校园':presets[active][0])+'.png';a.click();toast('已拍下这片风景')};
const map=$('mini'),ctx=map.getContext('2d'),MAP={w:1220,h:596,x0:-455,z0:-338,x1:1380,z1:562};
const mx=x=>(x-MAP.x0)/(MAP.x1-MAP.x0)*MAP.w,mz=z=>(z-MAP.z0)/(MAP.z1-MAP.z0)*MAP.h;
let mapBase=null;
function buildMapBase(){
 const c=document.createElement('canvas');c.width=MAP.w;c.height=MAP.h;const g=c.getContext('2d'),sx=MAP.w/(MAP.x1-MAP.x0),sz=MAP.h/(MAP.z1-MAP.z0);
 const rect=(x,z,w,d,color)=>{g.fillStyle=color;g.fillRect(mx(x-w*.5),mz(z-d*.5),w*sx,d*sz)};
 g.fillStyle='#a9c999';g.fillRect(0,0,MAP.w,MAP.h);
 for(const [x,z,w,d] of districtGeo.greens)rect(x,z,w,d,'#b8d49b');
 g.fillStyle='#b0c98a';g.fillRect(mx(202),mz(156),624*sx,342*sz);
 rect(513,516,641,32,'#82c4d0');rect(184,19,1180,14,'#82c4d0');rect(298,69,166,46,'#82c4d0');
 for(const w of districtGeo.water){
  if(w.round){g.beginPath();g.ellipse(mx(w.x),mz(w.z),w.w*.5*sx,w.d*.5*sz,0,0,PI*2);g.fillStyle='#82c4d0';g.fill()}
  else rect(w.x,w.z,w.w,w.d,'#82c4d0')
 }
 for(const [x,z,w,d] of districtGeo.roads)rect(x,z,w,d,'#929b98');
 for(const [x,z,w,d] of districtGeo.walks)rect(x,z,w,d,'#b9b4a6');
 for(const [n,c,x,ny,z,w,d] of groups['02 林荫道路'])if(n==='b'&&w*d>110)rect(x,-ny,w,d,'#'+c);
 for(const [x,z,w,d] of districtGeo.tracks){
  g.beginPath();g.ellipse(mx(x),mz(z),w*.5*sx,d*.5*sz,0,0,PI*2);g.fillStyle='#c86b52';g.fill();
  g.beginPath();g.ellipse(mx(x),mz(z),w*.4*sx,d*.4*sz,0,0,PI*2);g.fillStyle='#8db66e';g.fill()
 }
 for(const [x,z,rx,rz,col] of [[705,405,35,63,'#c86143'],[705,405,26,54,'#71a441'],[769,231,29,54,'#c86143'],[769,231,21,46,'#71a441'],[350,454,32,22,'#b97046'],[370,389,21,22,'#56b1c2']]){
  g.beginPath();g.ellipse(mx(x),mz(z),rx*sx,rz*sz,0,0,PI*2);g.fillStyle=col;g.fill()
 }
 for(const [x,z,r] of districtGeo.axes){g.beginPath();g.arc(mx(x),mz(z),r*sx,0,PI*2);g.fillStyle='#eadfc6';g.fill();g.strokeStyle='#cbb99c';g.lineWidth=1;g.stroke()}
 g.beginPath();g.arc(mx(424),mz(326),54*sx,0,PI*2);g.fillStyle='#ebdcc3';g.fill();
 g.fillStyle='#498a8d';g.fillRect(mx(646),mz(237),80*sx,76*sz);g.fillRect(mx(771),mz(392),39*sx,36*sz);
 g.fillStyle='#c78d51';g.fillRect(mx(771),mz(437),39*sx,36*sz);
 g.fillStyle='#c99274';
 for(const b of districtGeo.walls){
  g.save();g.translate(mx(b.x),mz(b.z));
  if(b.type==='o'){g.beginPath();g.ellipse(0,0,b.w*.5*sx,b.d*.5*sz,0,0,PI*2);g.fill()}
  else{g.rotate(-b.a);g.fillRect(-b.w*.5*sx,-b.d*.5*sz,b.w*sx,b.d*sz)}
  g.restore()
 }
 g.fillStyle='#b57f63';for(const [x,z,w,d] of walls)if(w>2&&d>2)g.fillRect(mx(x-w*.5),mz(z-d*.5),Math.max(1,w*sx),Math.max(1,d*sz));
 g.strokeStyle='#52654d';g.lineWidth=2;g.strokeRect(mx(202),mz(156),624*sx,342*sz);
 g.fillStyle='#fffdf2';g.strokeStyle='#173b36';g.lineWidth=1.5;
 for(let i=1;i<presets.length;i++){const a=presets[i][3];if(!a)continue;g.beginPath();g.arc(mx(a[0]),mz(a[2]),3.2,0,PI*2);g.fill();g.stroke()}
 g.font='700 30px "Songti SC",STSong,serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
 const label=(t,x,z,color='#143c34')=>{const u=mx(x),v=mz(z);g.lineWidth=8;g.strokeStyle='#fff7e4';g.strokeText(t,u,v);g.fillStyle=color;g.fillText(t,u,v)};
 label('浙江理工大学',504,330,'#7a2d14');
 label('杭州电子科技大学',-104,270);
 label('浙江警官职业学院',1083,282);
 label('浙江传媒学院',-106,-238);
 label('杭州职业技术大学',500,-238);
 label('中国计量大学',1080,-238);
 return c
}
function drawMap(){
 if($('map').style.display!=='block')return;
 if(!mapBase)mapBase=buildMapBase();
 ctx.drawImage(mapBase,0,0);
 for(const p of friends.room.players.values()){ctx.beginPath();ctx.arc(mx(p.x),mz(p.z),6.5,0,PI*2);ctx.fillStyle='#524cb5';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=2.5;ctx.stroke()}
 ctx.save();ctx.translate(mx(pos.x),mz(pos.z));ctx.rotate(-pos.a);ctx.fillStyle='#de4722';ctx.strokeStyle='white';ctx.lineWidth=2.5;
 ctx.beginPath();ctx.moveTo(0,-12);ctx.lineTo(7.5,7.5);ctx.lineTo(0,4.5);ctx.lineTo(-7.5,7.5);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()
}
$('mapbtn').onclick=()=>{$('map').style.display=$('mapbtn').classList.toggle('on')?'block':'none';drawMap()};
map.onclick=e=>{
 let r=map.getBoundingClientRect(),x=MAP.x0+(e.clientX-r.left)*MAP.w/r.width,z=MAP.z0+(e.clientY-r.top)*MAP.h/r.height;
 for(let i=1;i<presets.length;i++){let a=presets[i][3];if(a&&Math.hypot(a[0]-x,a[2]-z)<22){go(i);return}}
 if(Math.hypot(x-504,z-324)<42){go(0);return}
 for(const c of CAMPUSES)if(Math.hypot(x-c.center[0],z-c.center[1])<40){enterCampus(c);return}
 if(walk&&!free(x,z)){toast('这里无法落脚，试试附近的道路');return}
 active=-1;fly({...pos,x,z,d:walk?0:129});updateUI()
};
function groundAt(x,z){
 if(x>=182&&x<=1365&&z>=29&&z<134){
  if(Math.abs(x-633)<22&&z>=59&&z<109||Math.abs(x-916)<25&&z>=74&&z<110||Math.abs(x-1149)<28&&z>=104&&z<124)return .145;
  return .075
 }
 if(x>=182&&x<=1365&&z>=134&&z<156){
  if(z>147&&(Math.abs(x-424)<16||Math.abs(x-636)<9))return .103;
  return -.158
 }
 if(x>=182&&x<=202&&z>=156&&z<=540){
  if(x>193&&Math.abs(z-361)<9)return .103;
  return -.158
 }
 if(x>=826&&x<=848&&z>=156&&z<=540){
  if(x<835&&Math.abs(z-324)<12)return .103;
  return -.158
 }
 if(x>=202&&x<=826&&z>=156&&z<=498){
  if(Math.hypot(x-424,z-326)<52)return .29;
  if(Math.abs(x-424)<13.8&&Math.abs(z-460)<20)return .35;
  if(Math.hypot(x-705,z-405)<53||Math.hypot(x-769,z-231)<51)return .27;
  return .105
 }
 if(x>=182&&x<=848&&z>498&&z<=560)return .105;
 for(const [bx,bz,bw,bd,top] of districtGeo.bridges)if(Math.abs(x-bx)<=bw*.5&&Math.abs(z-bz)<=bd*.5)return top;
 for(const [bx,bz,bw,bd,top] of districtGeo.approaches)if(Math.abs(x-bx)<=bw*.5&&Math.abs(z-bz)<=bd*.5)return top;
 for(const [rx,rz,rw,rd,top] of districtGeo.roads)if(Math.abs(x-rx)<rw*.5&&Math.abs(z-rz)<rd*.5)return top;
 for(const [rx,rz,rw,rd,top] of districtGeo.walks)if(Math.abs(x-rx)<rw*.5&&Math.abs(z-rz)<rd*.5)return top;
 for(const [rx,rz,rw,rd,top] of districtGeo.avenues)if(Math.abs(x-rx)<rw*.5&&Math.abs(z-rz)<rd*.5)return top;
 for(const [rx,rz,rw,rd] of districtGeo.tracks)if(Math.abs(x-rx)<rw*.5&&Math.abs(z-rz)<rd*.5)return .17;
 for(const [rx,rz,r] of districtGeo.axes)if(Math.hypot(x-rx,z-rz)<r)return .115;
 for(const [gx,gz,gw,gd] of districtGeo.greens)if(Math.abs(x-gx)<gw*.5&&Math.abs(z-gz)<gd*.5)return -.074;
 return -.39
}
function hitBox(x,z,b,pad=0){
 const dx=x-b.x,dz=z-b.z;
 if(b.type==='o')return (dx/(b.w*.5+pad))**2+(dz/(b.d*.5+pad))**2<1;
 const c=Math.cos(b.a),s=Math.sin(b.a),lx=dx*c-dz*s,lz=dx*s+dz*c;
 return Math.abs(lx)<b.w*.5+pad&&Math.abs(lz)<b.d*.5+pad
}
function hitsWall(x,z,pad=0){
 if(Math.abs(x-421)<1.5+pad&&Math.abs(z-348)<1.5+pad)return true;
 for(const {gate} of CAMPUSES){
  const dx=x-gate.x,dz=z-gate.z;
  if(Math.abs(dx)>17||Math.abs(dz)>17)continue;
  const lateral=Math.abs(dx*Math.cos(gate.angle)-dz*Math.sin(gate.angle));
  const depth=Math.abs(dx*Math.sin(gate.angle)+dz*Math.cos(gate.angle));
  const offset=Math.abs(lateral-gate.half-1.35);
  if(offset<1.23+pad&&depth<1.23+pad||offset<2.28+pad&&Math.abs(depth-3)<.89+pad)return true
 }
 for(const [X,Z,w,d] of walls)if(Math.abs(x-X)<w*.5+pad&&Math.abs(z-Z)<d*.5+pad)return true;
 for(const b of districtGeo.walls)if(hitBox(x,z,b,pad))return true;
 for(const [type,color,X,ny,up,width,depth,height,angle] of districtSolids)if(hitBox(x,z,{x:X,z:-ny,w:width,d:depth,type,a:angle},pad))return true;
 return false
}
function inDistrictWater(x,z){
 for(const w of districtGeo.water){
  if(w.round){const dx=(x-w.x)/(w.w*.5+.8),dz=(z-w.z)/(w.d*.5+.8);if(dx*dx+dz*dz<1)return true}
  else{
   if(districtGeo.bridges.some(([bx,bz,bw,bd])=>Math.abs(x-bx)<=bw*.5&&Math.abs(z-bz)<=bd*.5))continue;
   if(Math.abs(x-w.x)<w.w*.5&&Math.abs(z-w.z)<w.d*.5)return true
  }
 }
 return false
}
function free(x,z){
 if(x<WORLD.minX||x>WORLD.maxX||z<WORLD.minZ||z>WORLD.maxZ)return false;
 if(x>180&&x<1400&&z>28&&z<140&&(((x-380)/92)**2+((z-68)/29)**2<1||((x-318)/34)**2+((z-81)/24)**2<1||((x-429)/43)**2+((z-56)/22)**2<1))return false;
 if(x>182&&x<848&&z>499&&z<560&&Math.abs(x-424)>33.5)return false;
 if(((x-371)/20)**2+((z-388)/21)**2<1&&Math.abs(z-388)>2.4)return false;
 if(Math.hypot(x-424,z-279)<14&&z<=283)return false;
 if(Math.hypot(x-636,z-324)<15.24)return false;
 if(Math.abs(x-424)<5.76&&z>378&&z<418||Math.abs(x-424)<9.4&&z>440&&z<452||Math.abs(x-424)<10&&z>473&&z<481)return false;
 const radius=Math.hypot(x-424,z-326),diagonal=Math.min(Math.abs(x-424),Math.abs(z-326));
 if(diagonal>radius*.197&&((radius>25&&radius<33)||(radius>42&&radius<48)))return false;
 if(inDistrictWater(x,z)&&!districtGeo.approaches.some(([bx,bz,bw,bd])=>Math.abs(x-bx)<=bw*.5&&Math.abs(z-bz)<=bd*.5))return false;
 return !hitsWall(x,z,.61)
}

function pan(dx,dz){
 const x=pos.x+Math.cos(pos.a)*dx+Math.sin(pos.a)*dz,z=pos.z-Math.sin(pos.a)*dx+Math.cos(pos.a)*dz;
 if(!walk||free(x,pos.z))pos.x=clamp(x,walk?WORLD.minX:-440,1365);
 if(!walk||free(pos.x,z))pos.z=clamp(z,walk?WORLD.minZ:-322,walk?WORLD.maxZ:723)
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
$('jumpBtn').onclick=()=>{
 if(!walk||travel||document.querySelector('dialog[open]'))return;
 if(jumpY<=.01){jumpV=8.5;jumpY=.02}
};
$('run').onclick=()=>{
 running=!running;
 $('run').classList.toggle('on',running);
 $('run').setAttribute('aria-pressed',String(running));
 toast(running?'已切换为跑步':'已切换为行走')
};
onkeydown=e=>{
 if(document.querySelector('dialog[open]'))return;
 if(e.code==='KeyR'){if(!e.repeat)$('run').click();return}
 if(e.code==='KeyE'||e.code==='KeyF'){if(!e.repeat)$(e.code==='KeyE'?'wave':'face').click();return}
 if(e.code==='Space'){e.preventDefault();if(walk){$('jumpBtn').click()}else if(!e.repeat){$('mode').click()}return}
 if(e.code==='Escape'){e.preventDefault();if(!e.repeat)go(0);return}
 keys[e.code]=1
};onkeyup=e=>keys[e.code]=0;onblur=()=>{keys={};joy=[0,0];pointers.clear()};
function resize(){
 renderer.setPixelRatio(Math.min(1.65,devicePixelRatio,Math.sqrt(3000000/innerWidth/innerHeight)));renderer.setSize(innerWidth,innerHeight);
 cam.aspect=innerWidth/innerHeight;
 if(active===-2&&!touched){pos=districtFrame(districtFocus);travel=null}
 if(!walk&&!touched&&active>=0){pos=frame(active);travel=null}
}
onresize=resize;
let activities;let last=0,shadowX=0,shadowZ=0;
function tick(t){
 const dt=Math.min(.09,(t-last)/1000);last=t;
 if(jumpY>0||jumpV>0){jumpV-=22*dt;jumpY+=jumpV*dt;if(jumpY<=0){jumpY=0;jumpV=0}}
 if(travel){
 let {from,to,time,duration,height}=travel,u=clamp((t-time)/duration,0,1),v=u*u*(3-2*u);
 for(let k in to)pos[k]=from[k]+v*(to[k]-from[k]);
 pos.y+=4*height*v*(1-v);
 if(u===1){travel=null;pos={...to}}
 }else if(!document.querySelector('dialog[open]')){
 const k=(a,b)=>keys[a]||keys[b]||0,dx=k('KeyD','ArrowRight')-k('KeyA','ArrowLeft')+joy[0],dz=k('KeyS','ArrowDown')-k('KeyW','ArrowUp')+joy[1];
 const speed=dt*(walk?(running||activities?.running||k('ShiftLeft','ShiftRight'))?14:6:Math.max(19,pos.d*.51))/Math.max(1,Math.hypot(dx,dz));
 if((dx||dz)&&!activities?.waiting){pan(dx*speed,dz*speed);touched=true}
 }
 if(walk&&!travel&&(currentCampus()?.id||'')!==walkZone)updateUI();
 const {a,b,x,y,z,d}=pos;
 if(walk&&!travel&&Math.hypot(shadowX-x,shadowZ-z)>67){shadowX=x;shadowZ=z;shadow(x,z,149)}
 cam.position.set(x+d*Math.sin(a)*Math.cos(b),y+d*Math.sin(b),z+d*Math.cos(a)*Math.cos(b));
 cam.rotation.set(-b,a,0,'YXZ');cam.fov=43+(innerWidth<innerHeight?37:19)*(1-clamp(d/48,0,1));cam.near=Math.max(.13,d*.034);friends.camera();cam.updateProjectionMatrix();cam.updateMatrixWorld();
 fog.density=d>0?.00051*Math.min(1,640/d):.0022;
 activities?.tick(t,dt);clouds.position.copy(cam.position);moveCrowd(t*.001);friends.draw(t,dt);renderer.render(scene,cam);
 $('compass').lastElementChild.style.transform='rotate('+a+'rad)';
 const boxes=[];
 const viewCampus=active===-2?null:active>=0?(presets[active]?.[4]||'zstu'):(zoneOf(pos.x,pos.z)?.id||'zstu');
 for(let [label,anchor,i] of labels){
 let ok=!walk&&d>270&&!travel&&(active===-2?i===-2:i!==-2&&(presets[i][4]||'zstu')===viewCampus);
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
pos=foot(1);resize();friends=setupFriends();activities=setupActivities();updateUI();hint();tick(performance.now());$('load').remove();
