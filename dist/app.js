import {initSkills} from './skills.js';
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
initSkills();
initMotion();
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

let themeTimer;
const themeSwitch = $('.theme-switch');
function applyTheme(theme) {
  const light = theme === 'light';
  const label = light ? 'Switch to dark mode' : 'Switch to light mode';
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  $('meta[name=theme-color]').content = light ? '#f7f6f2' : '#101011';
  themeSwitch.title = label;
  themeSwitch.setAttribute('aria-label', label);
}
applyTheme(document.documentElement.dataset.theme);
themeSwitch.addEventListener('click', () => {
  const theme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  const root = document.documentElement;
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    root.classList.add('changing-theme');
    clearTimeout(themeTimer);
    themeTimer = setTimeout(() => root.classList.remove('changing-theme'), 320);
  }
  applyTheme(theme);
  try { localStorage.setItem('imad-theme', theme); } catch {}
});
window.addEventListener('storage', e => {
  if (e.key === 'imad-theme') applyTheme(e.newValue);
});

const privatePreview = document.documentElement.hasAttribute('data-preview');
if(privatePreview){
  document.addEventListener('click',event=>{
    const link=event.target.closest('a');
    if(!link)return;
    const href=link.getAttribute('href');
    if(href?.startsWith('#')){
      event.preventDefault();
      document.getElementById(href.slice(1))?.scrollIntoView();
    }else if(!link.matches('.original, .credential[href^="/media/"]'))event.preventDefault();
  },true);
  for(const el of document.querySelectorAll('#contact-form button,.copy-project'))el.disabled=true;
}
const staticPreview = document.documentElement.dataset.static === 'true';
const form = $('#contact-form');
const submit = form.querySelector('.send');
const status = $('#form-status');
let lastSubmission;
if (staticPreview) submit.querySelector('span').textContent = 'Open email app';
form.addEventListener('input', event => {
  event.target.setCustomValidity('');
  if (!submit.disabled) status.textContent = '';
});
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (privatePreview || submit.disabled) return;
  for (const el of form.querySelectorAll('[required]')) {
    if (!el.value.trim()) el.setCustomValidity(el.type === 'textarea' ? 'Please enter a message.' : 'Please enter your name.');
    if (el.type === 'email' && !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(el.value.trim()))
      el.setCustomValidity('Please enter a valid email address.');
    if (!el.reportValidity()) return;
  }
  const data = Object.fromEntries(new FormData(form));
  if (staticPreview) {
    const text = data.message + '\n\n' + data.name + '\n' + data.email;
    location.href = $('.address a').getAttribute('href') + '?subject=Portfolio%20message&body=' + encodeURIComponent(text);
    status.textContent = 'Send the draft in your email app, or use my email address directly.';
    return;
  }
  const snapshot = JSON.stringify(data);
  if (lastSubmission?.snapshot !== snapshot)
    lastSubmission = { snapshot, id: crypto.randomUUID() };
  submit.disabled = true;
  submit.querySelector('span').textContent = 'Sending…';
  status.textContent = '';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(form.action, {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({...data, id: lastSubmission.id}),
      signal: controller.signal,
    });
    const result = await response.json();
    if (response.ok && result.ok === true) {
      if (snapshot === JSON.stringify(Object.fromEntries(new FormData(form)))) form.reset();
      lastSubmission = null;
      status.textContent = 'Thanks! I received your message.';
    } else {
      status.textContent = result.error || 'Please try again or email me directly.';
    }
  } catch {
    status.textContent = 'Delivery unconfirmed. Please retry or email me directly.';
  } finally {
    clearTimeout(timeout);
    submit.disabled = false;
    submit.querySelector('span').textContent = 'Send message';
  }
});

// First-party totals only. Never send a visitor ID, URL, referrer or form data.
if (!privatePreview && !staticPreview && navigator.doNotTrack !== '1' && !navigator.globalPrivacyControl) {
  const count = event => {
    fetch('/api/activity', {
      method:'POST', referrerPolicy:'no-referrer',
      keepalive:true, headers:{'X-Portfolio-Event':event}
    }).catch(()=>{});
  };
  if (document.visibilityState === 'visible') count('page');
  else document.addEventListener('visibilitychange',()=>{
    if (document.visibilityState === 'visible') count('page');
  },{once:true});
  for (const dialog of document.querySelectorAll('dialog.case')) {
    new MutationObserver(() => {
      if (dialog.open) count(dialog.id.replace('-case',''));
    }).observe(dialog, {attributes:true,attributeFilter:['open']});
  }
  for(const key of document.querySelectorAll('.skill-key[data-skill]')) {
    key.addEventListener('click',()=>count('skill-'+key.dataset.skill));
  }
  $('.download').addEventListener('click',()=>count('cv-download'));
}
