import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const read = name => readFileSync(new URL('../'+name,import.meta.url),'utf8');
const app=read('app.js');
const result=vm.runInNewContext(read('campus.js')+
 '\nconst walls=campus[3],PI=Math.PI,friends={offset:0,room:{players:new Map()}};'+
 app.slice(app.indexOf('const presets'),app.indexOf('function hint'))+
 app.slice(app.indexOf('function free'),app.indexOf('map.onclick'))+`
(() => {
 const bad=[];
 for(let i=1;i<presets.length;i++){
   for(const delta of [0,1.16,-1.16,2.32,-2.32,3.48,-3.48,4.64,-4.64]){friends.offset=delta; const p=foot(i); if(!free(p.x,p.z))bad.push([presets[i][0],delta])}
 }
 const paths=[[[424,527],[396,527],[396,488],[405,488],[405,378],[424,378],[424,300]],
 [[844,329],[807,329]],[[430,137],[430,175]],[[637,140],[637,170]],[[185,360],[218,360]],
 [[637,170],[637,120],[633,120],[633,66]],
 [[636,144],[916,144],[916,81]],
 [[636,144],[1149,144],[1149,112]],
 [[636,144],[1284,144],[1284,127]],
 [[704,143],[704,126]],[[1010,144],[1010,126]]];
 const hits=[];
 paths.forEach((pt,k)=>{
 for(let i=1;i<pt.length;i++){
 let [x,z]=pt[i-1],[X,Z]=pt[i];
 for(let l=0;l<=60;l++){let a=x+(X-x)*l/60,b=z+(Z-z)*l/60;if(!free(a,b)) {hits.push([k,a,b]);break}}
 }});
 return {bad,hits,barriers:[[202,267],[707,156],[826,301],[521,498],[636,324]].map(p=>!free(...p))}
})()
`);
assert.equal(result.bad.length,0,JSON.stringify(result.bad));
assert.equal(result.hits.length,0,JSON.stringify(result.hits));
assert.ok(result.barriers.every(Boolean));
console.log('五处校门、三座食堂、宿舍路线、围墙碰撞和地标落脚点均通过');
