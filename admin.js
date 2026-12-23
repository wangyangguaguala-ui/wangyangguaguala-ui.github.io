// Authentication stays in this closure. No token in URLs, storage or page markup.
'use strict';
(()=>{
const $=id=>document.getElementById(id)
const channels={portfolio:'作品集',sing:'唱歌日常',art:'画画',study:'学习',notes:'日常思考'}
const root='/repos/wangyangguaguala-ui/wangyangguaguala-ui.github.io'
let token='', head='', tree='', data, busy=false, current='', selected='', draft=[], editing, mode
const error=message=>{throw new Error(message)}
const el=(tag,text,cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n}
function button(text,action,cls){
 const b=el('button',text,cls); b.type='button'; b.onclick=action;return b
}
async function api(path,body,method=body?'POST':'GET'){
 const result=await fetch('https://api.github.com'+path,{
  method,cache:'no-store',redirect:'error',credentials:'omit',signal:AbortSignal.timeout(90000),
  headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json',...(body?{'Content-Type':'application/json'}:{})},
  body:body&&JSON.stringify(body)
 })
 if(!result.ok){
  if(result.status===401)error('令牌无效或已过期，请重新登录。')
  if([403,404].includes(result.status))error('无法访问。请检查令牌的仓库范围、Contents 读写权限或 GitHub 请求限额。')
  if([409,422].includes(result.status))error('GitHub 拒绝了这次提交。请先复制未保存的文字，刷新后核对最新版本。')
  error('GitHub 暂时无法处理请求（'+result.status+'）。请稍后核对。')
 }
 return result.json()
}
const repo=(path,...rest)=>api(root+path,...rest)
const message=e=>e instanceof TypeError||e.name==='TimeoutError'?'连接中断或请求超时，请检查网络，重新登录核对发布结果。':e.message
const latest=async()=> (await repo('/git/ref/heads/main')).object.sha
function lock(value){
 busy=value
 document.querySelectorAll('button, input, select, textarea').forEach(n=>n.disabled=value)
 $('fields').disabled=false
}
function clearSession(){
 token='';data=null;head='';tree='';$('key').value='';$('posts').replaceChildren()
 $('edit').reset();draft=[];$('attachments').replaceChildren();$('editor').close()
 $('logout').hidden=$('desk').hidden=true;$('gate').hidden=false;$('error').textContent=''
}
window.addEventListener('pagehide',clearSession)
$('logout').onclick=clearSession
$('key').onkeydown=e=>{if(e.key==='Enter'&&!busy)$('login').click()}
$('login').onclick=async()=>{
 if(busy)return
 if(window.self!==window.top || location.origin!=='https://wangyangguaguala-ui.github.io'){
  $('error').textContent='请直接在小站的 HTTPS 管理页登录。';return
 }
 lock(true);$('error').textContent='正在核对站主身份…'
 try{
  token=$('key').value.trim();$('key').value=''
  if(!/^github_pat_[a-zA-Z0-9_]+$/.test(token))error('请使用 github_pat_ 开头的细粒度令牌。')
  const user=await api('/user')
  if(String(user.id)!=='244341067'||user.login!=='wangyangguaguala-ui')error('此账号不是小站站主。')
  const info=await repo('')
  if(!info.permissions?.push||info.owner.id!==user.id)error('当前账号没有小站写入权限。')
  head=await latest()
  tree=(await repo('/git/commits/'+head)).tree.sha
  const file=await repo('/contents/content.json?ref='+head)
  const raw=new TextDecoder().decode(Uint8Array.from(atob(file.content),c=>c.charCodeAt(0)))
  data=JSON.parse(raw)
  if(!Array.isArray(data.folders)||!Array.isArray(data.posts))error('目录格式异常，已停止编辑。')
  $('gate').hidden=true;$('desk').hidden=$('logout').hidden=false
  switchTo(Object.hasOwn(channels,location.hash.slice(1))?location.hash.slice(1):'portfolio')
 }catch(e){clearSession();$('error').textContent=message(e)}
 finally{lock(false)}
}
function switchTo(id){
 current=id;selected='';$('status').textContent='';history.replaceState(null,'','#'+id);render()
}
const folders=()=>data.folders.filter(f=>f.section===current)
const folderName=id=>data.folders.find(f=>f.id===id)?.name||'未分类'
function render(){
 $('visit').href=current+'.html'
 $('channels').replaceChildren(...Object.entries(channels).map(([key,title])=>button(title,()=>switchTo(key),key===current?'chosen':'')))
 const items=data.posts.filter(p=>p.section===current)
 const groups=[{name:'全部作品',id:''},...folders()]
 $('folders').replaceChildren(...groups.map(f=>button(f.name+'  ·  '+items.filter(p=>!f.id||p.folder===f.id).length,()=>{selected=f.id;render()},selected===f.id?'chosen':'')))
 $('folderActions').hidden=!selected
 const visible=items.filter(p=>!selected||p.folder===selected).sort((a,b)=>b.date.localeCompare(a.date))
 $('count').textContent='作品（'+visible.length+'）'
 $('posts').replaceChildren(...visible.map(p=>{
  const row=el('div','','entry'),desc=el('div','')
  desc.append(el('strong',p.title),el('small',p.date+'  ·  '+folderName(p.folder)+'  ·  '+p.media.length+' 个附件'))
  row.append(desc,button('编辑',()=>openEditor('post',p),'soft'),button('删除',()=>remove(p),'danger'))
  return row
 }))
 if(!visible.length)$('posts').append(el('p','这里还没有作品。可以上传文件，也可以直接写一篇随笔。','blank'))
}
const supported=/^media\/[0-9a-f-]{36}\.(jpg|jpeg|png|gif|webp|mp3|wav|m4a|ogg|mp4|webm|zip)$/
function attachmentList(){
 $('attachments').replaceChildren(...draft.map((m,i)=>{
  const row=el('div','','entry')
  const desc=el('div',m.file?.name||m.name||'已上传 · '+m.path.split('.').pop().toUpperCase())
  if(!m.file&&supported.test(m.path)){
   const a=el('a',' 查看 ↗','link');a.href=m.path;a.target='_blank';a.rel='noopener'
   if(m.path.endsWith('.zip')){a.download=m.name||'作品.zip';a.textContent=' 下载 ZIP ↓'}
   desc.append(a)
  }
  row.append(desc,button('移除',()=>{draft.splice(i,1);attachmentList()},'danger'));return row
 }))
}
$('files').onchange=()=>{
 const files=[...$('files').files];$('files').value=''
 const added=files.map(file=>({file,path:'media/'+crypto.randomUUID()+'.'+file.name.split('.').pop().toLowerCase()}))
 for(const m of added){
  if(!supported.test(m.path))return alert(m.file.name+' 格式不支持。请选择 JPG、PNG、GIF、WebP、MP3、WAV、M4A、OGG、MP4、WebM 或 ZIP。')
  if(!m.file.size)return alert(m.file.name+' 是空文件。')
  if(m.file.size>20*1024**2)return alert(m.file.name+' 超过单个文件 20 MB 的限制。')
  if(m.path.endsWith('.zip'))m.name=m.file.name
 }
 if([...draft,...added].reduce((n,m)=>n+(m.file?.size||0),0)>40*1024**2)return alert('本次新增文件超过 40 MB，请分几次添加。')
 draft.push(...added);attachmentList()
}
function openEditor(kind,item){
 mode=kind;editing=item;$('edit').reset();$('progress').textContent=''
 const post=kind==='post'
 $('title').textContent=(item?'编辑':'新建')+(post?'作品':'文件夹')
 $('caption').textContent=post?'作品标题':'文件夹名称'
 $('fields').hidden=!post;$('date').required=post
 $('name').value=item?.title||item?.name||''
 $('folder').replaceChildren(new Option('未分类',''),...folders().map(f=>new Option(f.name,f.id)))
 $('folder').value=item?.folder??selected
 const now=new Date()
 $('date').value=item?.date||new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,10)
 $('body').value=item?.body||'';$('url').value=item?.url||''
 draft=[...(item?.media||[])];attachmentList()
 $('editor').showModal();$('editor').scrollTop=0;$('name').focus()
}
$('addFolder').onclick=()=>openEditor('folder')
$('create').onclick=()=>openEditor('post')
$('rename').onclick=()=>openEditor('folder',folders().find(f=>f.id===selected))
$('drop').onclick=()=>remove(folders().find(f=>f.id===selected))
$('cancel').onclick=()=>$('editor').close()
$('editor').oncancel=e=>{if(busy)e.preventDefault()}
// Each publication uses an immutable base tree and fast-forward only.
async function publish(next,files,removed,selection){
 if(busy)return
 const output=$('editor').open?$('progress'):$('status')
 lock(true)
 try{
  output.textContent='正在检查最新版本…'
  if(await latest()!==head)error('其他设备已更新小站。请复制未保存的文字，刷新后再编辑。')
  const json=JSON.stringify(next,null,2)+'\n'
  if(new Blob([json]).size>950000)error('文字目录已接近容量上限，需先扩展存储。')
  const entry=(path,extra)=>({path,type:'blob',mode:'100644',...extra})
  const changes=[entry('content.json',{content:json})]
  for(const m of removed){
   if(!supported.test(m.path))error('文件路径异常。')
   changes.push(entry(m.path,{sha:null}))
  }
  for(const [i,m] of files.entries()){
   output.textContent='正在上传 '+(i+1)+' / '+files.length+'，请保持页面打开…'
   const content=await new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=()=>reject(Error('文件读取失败'))
    reader.readAsDataURL(m.file)
   })
   const blob=await repo('/git/blobs',{content,encoding:'base64'})
   changes.push(entry(m.path,{sha:blob.sha}))
  }
  output.textContent='正在发布…'
  const t=await repo('/git/trees',{base_tree:tree,tree:changes})
  const c=await repo('/git/commits',{message:'更新'+channels[current],tree:t.sha,parents:[head]})
  await repo('/git/refs/heads/main',{sha:c.sha,force:false},'PATCH')
  tree=t.sha;head=c.sha;data=next;selected=selection
  $('editor').close();draft=[];render()
  $('status').textContent='已保存到 GitHub。公开页面需要几分钟更新，请稍后刷新查看。'
 }catch(e){output.textContent=message(e)}
 finally{lock(false)}
}
function remove(item){
 const post=!!item.title
 if(!post&&data.posts.some(p=>p.folder===item.id))return alert('请先编辑作品，将它们移到其他文件夹。')
 if(!confirm('确定从小站删除「'+(item.title||item.name)+'」'+(post?'和它的附件':'')+'？历史提交中仍可能保留副本。'))return
 const next=structuredClone(data),list=post?'posts':'folders'
 next[list]=next[list].filter(x=>x.id!==item.id)
 publish(next,[],item.media||[],post?selected:'')
}
$('edit').onsubmit=e=>{
 e.preventDefault()
 const name=$('name').value.trim(),id=editing?.id||crypto.randomUUID()
 if(!name)return alert('请填写名称。')
 const next=structuredClone(data)
 if(mode==='folder'){
  if(folders().some(f=>f.id!==id&&f.name===name))return alert('此栏目已有同名文件夹。')
  next.folders=next.folders.filter(f=>f.id!==id)
  next.folders.push({section:current,id,name})
  return publish(next,[],[],id)
 }
 const body=$('body').value.trim(),url=$('url').value.trim(),folder=$('folder').value
 if(url&&!/^https:\/\//i.test(url))return alert('链接请使用 https:// 开头的完整网址。')
 if(!body&&!url&&!draft.length)return alert('请写入正文、填写链接或添加文件。')
 const removed=(editing?.media||[]).filter(m=>!draft.includes(m))
 if(removed.length&&!confirm('发布后会从小站移除 '+removed.length+' 个旧附件，确认继续？'))return
 next.posts=next.posts.filter(p=>p.id!==id)
 next.posts.unshift({id,section:current,title:name,folder,date:$('date').value,body,url,media:draft.map(({path,name})=>({path,name}))})
 publish(next,draft.filter(m=>m.file),removed,folder)
}
window.addEventListener('beforeunload',e=>{if(busy||$('editor').open){e.preventDefault();e.returnValue=''}})
})()
