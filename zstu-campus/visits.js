(async function showCampusVisits(){
 const counter=document.getElementById('campus-views');
 if(!counter)return;
 const page='https://wangyangguaguala-ui.github.io/zstu-campus/';
 if(location.origin+location.pathname.replace(/index\.html$/,'')!==page){
  counter.parentElement.title='仅正式校园页统计访问次数';
  return
 }
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),5000);
 try{
  const response=await fetch('https://events.vercount.one/api/v2/log',{
   method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({url:page,isNewUv:false}),
   credentials:'omit',referrerPolicy:'origin',signal:controller.signal
  });
  if(!response.ok)throw new Error('Counter unavailable');
  const result=await response.json();
  const value=result.data?.page_pv;
  const views=typeof value==='string'&&/^\d+$/.test(value)?Number(value):value;
  if(result.status!=='success'||!Number.isSafeInteger(views)||views<0)throw new Error('Invalid count');
  counter.textContent=views.toLocaleString('zh-CN');
  counter.parentElement.title='校园页面累计打开次数，包含刷新';
 }catch{
  counter.parentElement.title='访问量暂时无法获取';
 }finally{clearTimeout(timer)}
})();
