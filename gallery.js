'use strict';
(async()=>{
 const box=document.querySelector('.library'), key=box.dataset.section
 const el=(tag,text,cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n}
 try{
  const res=await fetch('content.json',{cache:'no-cache'})
  if(!res.ok)throw Error()
  const data=await res.json()
  const folders=data.folders.filter(f=>f.section===key)
  const posts=data.posts.filter(p=>p.section===key).sort((a,b)=>b.date.localeCompare(a.date))
  const tabs=el('div','','tabs'),list=el('div','','works')
  box.replaceChildren(tabs,list)
  function render(id){
   tabs.replaceChildren();list.replaceChildren()
   if(folders.length)for(const f of [{id:'',name:'全部'},...folders]){
    const b=el('button',f.name,id===f.id?'chosen':'')
    b.onclick=()=>render(f.id);tabs.append(b)
   }
   for(const p of posts.filter(p=>!id||p.folder===id)){
    const card=el('article','','work')
    const label=folders.find(f=>f.id===p.folder)?.name
    card.append(el('small',p.date+(label?' · '+label:'')),el('h2',p.title))
    for(const {path,name} of p.media){
     if(!/^media\/[0-9a-f-]{36}\.(jpg|jpeg|png|gif|webp|mp3|wav|m4a|ogg|mp4|webm|zip)$/.test(path))continue
     if(path.endsWith('.zip')){
      const a=el('a','','soft')
      a.href=path;a.download=name||'作品.zip'
      a.textContent='↓ 下载 ZIP · '+a.download
      a.style.cssText='display:block;white-space:normal;overflow-wrap:anywhere;margin:14px 0;border-radius:14px'
      card.append(a)
     }else if(/\.(jpg|jpeg|png|gif|webp)$/.test(path)){
      const a=el('a',''),img=new Image()
      img.loading='lazy';img.src=path;img.alt=p.title;a.href=path;a.target='_blank';a.rel='noopener';a.append(img);card.append(a)
     }else{
      const media=document.createElement(/\.(mp4|webm)$/.test(path)?'video':'audio')
      media.controls=true;media.preload='none';media.src=path;media.playsInline=true;card.append(media)
     }
    }
    if(p.body)card.append(el('p',p.body))
    if(/^https:\/\//i.test(p.url)){
     const a=el('a','查看作品 ↗','link');a.href=p.url;a.target='_blank';a.rel='noopener noreferrer';card.append(a)
    }
    list.append(card)
   }
   if(!list.children.length)list.append(el('p','这里还没有发布内容。','empty'))
  }
  render('')
 }catch{box.textContent='暂时无法加载作品，请刷新重试。'}
})()
