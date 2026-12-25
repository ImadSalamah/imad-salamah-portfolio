import {initMotion} from './motion.js';
import {initNavigation} from './navigation.js';
const $=s=>document.querySelector(s);
const toggle=$('.nav-toggle');
function menu(open) {
  $('#nav').classList.toggle('is-open',open);
  toggle.setAttribute('aria-expanded',String(open));
  toggle.setAttribute('aria-label',open?'Close menu':'Open menu');
}
toggle.addEventListener('click',event=>{
  const open=toggle.getAttribute('aria-expanded')!=='true';
  menu(open);
  if(open && !event.detail)$('#nav a').focus();
});
document.addEventListener('click',e=>{if(!e.target.closest('.nav-toggle'))menu(false);});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && toggle.getAttribute('aria-expanded')==='true') {menu(false);toggle.focus();}
});
$('.mast').addEventListener('focusout',e=>{if(e.relatedTarget&&!$('.mast').contains(e.relatedTarget))menu(false)});
initNavigation(()=>menu(false));
const clock=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Hebron',hour:'numeric',minute:'2-digit'});
function tick(){
  const now=new Date();$('#clock').dateTime=now.toISOString();
  $('#clock').textContent=clock.format(now);$('#year').textContent=now.getFullYear();
}
tick();setInterval(tick,30000);
let copyTimer;
$('.copy').addEventListener('click',async()=>{
  clearTimeout(copyTimer);
  const address=$('.address a');
  try{
    await navigator.clipboard.writeText(address.textContent);
    $('.copy use').setAttribute('href','#check');$('.copied').textContent='Email copied';
  } catch {
    const range=document.createRange();range.selectNodeContents(address);
    const selection=getSelection();selection.removeAllRanges();selection.addRange(range);
    $('.copied').textContent='Email selected for copying';
  }
  copyTimer=setTimeout(()=>{$('.copy use').setAttribute('href','#copy');$('.copied').textContent=''},2400);
});

initMotion();
