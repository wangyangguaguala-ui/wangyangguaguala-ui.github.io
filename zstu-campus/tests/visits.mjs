import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const script=readFileSync(new URL('../visits.js',import.meta.url),'utf8');
const page='https://wangyangguaguala-ui.github.io/zstu-campus/';
async function visit(url,result){
 const counter={textContent:'—',parentElement:{}};
 const requests=[];
 await vm.runInNewContext(script,{
  location:new URL(url),document:{getElementById:id=>id==='campus-views'?counter:null},
  AbortController,setTimeout,clearTimeout,
  async fetch(endpoint,options){
   requests.push({endpoint,options});
   if(result instanceof Error)throw result;
   return {ok:true,json:async()=>result}
  }
 });
 return {requests,text:counter.textContent}
}
for(const path of [page,page+'index.html?v=2#room=0123456789abcdef0123456789abcdef']){
 const {requests,text}=await visit(path,{status:'success',data:{page_pv:12345,site_pv:80000}});
 assert.equal(text,'12,345');
 assert.equal(requests.length,1);
 const {endpoint,options}=requests[0];
 assert.equal(endpoint,'https://events.vercount.one/api/v2/log');
 assert.equal(options.method,'POST');
 assert.equal(options.credentials,'omit');
 assert.equal(options.referrerPolicy,'origin');
 assert.deepEqual(JSON.parse(options.body),{url:page,isNewUv:false})
}
for(const url of ['file:///tmp/index.html','http://localhost:8000/zstu-campus/',new URL('/',page).href]){
 assert.equal((await visit(url)).requests.length,0)
}
for(const result of [new Error('offline'),{status:'error',data:{page_pv:0}},{status:'success',data:{page_pv:null}}]){
 const {requests,text}=await visit(page,result);
 assert.equal(requests.length,1);
 assert.equal(text,'—')
}
console.log('校园页计数、邀请链接脱敏、本地预览与服务异常测试通过');
