const theme=document.querySelector('#theme')
function dark(on){document.body.classList.toggle('dark',on);theme.setAttribute('aria-pressed',on)}
try{dark(localStorage.yangTheme==='dark')}catch{}
theme.onclick=()=>{dark(!document.body.classList.contains('dark'));try{localStorage.yangTheme=document.body.classList.contains('dark')?'dark':'light'}catch{}}

const random = document.querySelector('#random')
if(random) random.onclick=()=>{
 const links=document.querySelectorAll('.cards a')
 location.assign(links[Math.floor(Math.random()*links.length)].href)
}
