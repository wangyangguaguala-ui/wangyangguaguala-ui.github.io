import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const read = name => readFileSync(new URL('../'+name,import.meta.url),'utf8');
const app=read('app.js'),activities=read('activities.js');
const result=vm.runInNewContext(read('campus.js')+
 '\nconst walls=campus[3],groups=campus[1],PI=Math.PI,friends={offset:0,room:{players:new Map()}};'+
 app.slice(app.indexOf('const WORLD='),app.indexOf('function geometry'))+
 app.slice(app.indexOf('const details='),app.indexOf('const layers='))+
 app.slice(app.indexOf('const presets'),app.indexOf('function hint'))+
 app.slice(app.indexOf('function groundAt'),app.indexOf('function pan'))+`
(() => {
 ${activities.slice(activities.indexOf('const RACE_POS='),activities.indexOf('let total='))}
 const bad=[],neighborsBad=[];
 for(let i=1;i<presets.length;i++){
  for(const delta of [0,1.16,-1.16,2.32,-2.32,3.48,-3.48,4.64,-4.64]){
   friends.offset=delta;const p=foot(i);
   if(!free(p.x,p.z))(i<22?bad:neighborsBad).push([presets[i][0],delta]);
  }
 }
 const sample=segs=>{
  const hits=[];
  segs.forEach((pt,k)=>{
   for(let i=1;i<pt.length;i++){
    let [x,z]=pt[i-1],[X,Z]=pt[i];
    for(let l=0;l<=120;l++){
     const a=x+(X-x)*l/120,b=z+(Z-z)*l/120;
     if(!free(a,b)){hits.push([k,+a.toFixed(1),+b.toFixed(1)]);break}
    }
   }
  });
  return hits
 };
 const paths=[
  [[424,527],[396,527],[396,488],[405,488],[405,378],[424,378],[424,300]],
  [[844,329],[807,329]],[[430,137],[430,175]],[[637,140],[637,170]],[[185,360],[218,360]],
  [[637,170],[637,120],[633,120],[633,66]],
  [[636,144],[916,144],[916,81]],
  [[636,144],[1149,144],[1149,112]],
  [[636,144],[1284,144],[1284,127]],
  [[704,143],[704,126]],[[1010,144],[1010,126]]
 ];
 const neighborPaths=[
  [[-95,510],[-95,405]],[[-95,407],[-95,378]],[[-120,325],[-70,325]],[[110,255],[110,160]],
  [[-340,267],[130,267]],[[-95,535],[-95,490]],
  [[-270,-60],[-270,-194]],[[-390,-194],[-110,-194]],[[-270,-300],[-270,-85]],[[-85,-296],[-85,-194]],
  [[498,-60],[498,-137]],[[220,-184],[790,-184]],[[244,-295],[244,-193]],[[300,-137],[760,-137]],
  [[951,-60],[951,-180]],[[942,-209],[951,-180]],[[880,-203],[960,-203]],[[1068,-203],[1115,-203]],
  [[1170,-203],[1300,-203]],[[1226,-295],[1226,-195]],[[1200,-127],[1255,-127]],
  [[846,310],[1033,326]],[[870,310],[1315,310]],[[1141,170],[1141,282]],[[870,383],[960,383]],[[1105,383],[1180,383]]
 ];
 const lap=Array.from({length:CHECKPOINT_COUNT},(_,i)=>checkpointPos(i));
 paths.push([RACE_POS,...lap].map(p=>[p.x,p.z]));
 const crossPaths=[[[185,360],[160,360]],[[844,324],[870,324]],[[498,32],[498,-60]]];
 const barriers=[ [421,348],[202,267],[707,156],[826,301],[521,498],[636,324]].map(p=>!free(...p));
 for(const {gate,entry} of CAMPUSES){
  const [startX,startZ]=presets[entry][2];
  neighborPaths.push([[startX,startZ],[gate.x,gate.z]]);
  for(const side of [-1,1])for(const depth of [-3,0,3]){
   const lateral=side*(gate.half+1.35);
   barriers.push(!free(gate.x+lateral*Math.cos(gate.angle)+depth*Math.sin(gate.angle),gate.z-lateral*Math.sin(gate.angle)+depth*Math.cos(gate.angle)))
  }
 }
 const water=[[-61,419],[-134,413],[-97,350],[517,-213],[1037,-190],[1033,355],[-84,19],[-125,508],[1092,510]].map(p=>free(...p));
 const buildings=[[-95,286],[14,-276],[344,-277],[916,-157],[1262,382],[1033,450]].map(p=>free(...p));
 const ground=[groundAt(-95,510),groundAt(244,-244),groundAt(-263,-60),groundAt(650,330),groundAt(633,90)];
 return {lap,RACE_POS,bad,neighborsBad,hits:sample(paths),neighborHits:sample(neighborPaths),crossHits:sample(crossPaths),barriers,water,buildings,ground}
})()
`);
assert.equal(result.lap.length,16);
assert.deepEqual(result.lap.at(-1),result.RACE_POS);
for(const {x,z} of result.lap)assert.ok(Math.abs(Math.hypot(x-705,Math.max(0,Math.abs(z-405)-28))-30)<.001);
assert.equal(result.bad.length,0,JSON.stringify(result.bad));
assert.equal(result.neighborsBad.length,0,JSON.stringify(result.neighborsBad));
assert.equal(result.hits.length,0,JSON.stringify(result.hits));
assert.equal(result.neighborHits.length,0,JSON.stringify(result.neighborHits));
assert.equal(result.crossHits.length,0,JSON.stringify(result.crossHits));
assert.ok(result.barriers.every(Boolean),JSON.stringify(result.barriers));
assert.ok(result.water.every(v=>!v),JSON.stringify(result.water));
assert.ok(result.buildings.every(v=>!v),JSON.stringify(result.buildings));
assert.ok(Math.abs(result.ground[0]-.045)<.01&&Math.abs(result.ground[1]-.17)<.01&&Math.abs(result.ground[2]+.145)<.01&&Math.abs(result.ground[3]-.105)<.01&&Math.abs(result.ground[4]-.145)<.01,JSON.stringify(result.ground));
console.log('浙理五门、食堂宿舍、周边五校入口与地标、跨校通道、碰撞和联机落脚点均通过');
