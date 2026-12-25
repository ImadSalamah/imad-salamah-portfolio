// The same destinations serve pointer, keyboard and assistive navigation.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const palette = document.querySelector('#shortcuts');
const entries = [...palette.querySelectorAll('nav a')];
const byKey = new Map(entries.map(link => [link.querySelector('kbd').textContent.toLowerCase(), link]));
const single = document.querySelector('#single-keys');
const model = document.querySelector('#model');
const keyboard = document.querySelector('.shortcuts');
const switchButton = document.querySelector('.key-switch');
const storageKey = 'portfolio-single-keys';
let pressTimers = [];

function press() {
  if (reduced.matches || model.dataset.frame !== '0' || model.getBoundingClientRect().bottom < 0) return;
  pressTimers.forEach(clearTimeout);
  model.dataset.press = 'half';
  pressTimers = [
    setTimeout(() => { model.dataset.press = 'down'; }, 42),
    setTimeout(() => { model.dataset.press = 'half'; }, 153),
    setTimeout(() => { delete model.dataset.press; }, 207)
  ];
}

function openPalette() {
  if (document.querySelector('dialog[open]')) return;
  if (!model.hasAttribute('data-press')) press();
  const top = innerHeight * .3;
  let current = entries[0];
  for (const link of entries) {
    link.removeAttribute('aria-current');
    if (document.querySelector(link.hash).getBoundingClientRect().top <= top) current = link;
  }
  if (location.hash==='#experience' && current.hash==='#skills') current=byKey.get('e');
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) current = entries.at(-1);
  current.setAttribute('aria-current','location');
  palette.showModal();
  palette.scrollTop = 0;
  current.focus({preventScroll:true});
  current.scrollIntoView({block:'nearest',behavior:'instant'});
}

function registerShortcuts(closeMenu) {
  if (/Mac|iPhone|iPad/.test(navigator.platform)) keyboard.querySelector('kbd').textContent = '⌘ K';
  try { single.checked = localStorage.getItem(storageKey) !== 'off'; } catch {}
  function sync() {
    byKey.forEach((link,key) => {
      if (single.checked) link.setAttribute('aria-keyshortcuts',key.toUpperCase());
      else link.removeAttribute('aria-keyshortcuts');
    });
  }
  sync();
  single.addEventListener('change', () => {
    sync();
    try { localStorage.setItem(storageKey,single.checked?'on':'off'); } catch {}
  });
  switchButton.addEventListener('pointerdown',e=>{if (e.button===0) press();});
  entries.forEach(link => {
    link.addEventListener('click', e => {
      if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey) return;
      if (palette.open) palette.close();
      closeMenu();
      const destination = document.querySelector(link.hash);
      destination.setAttribute('tabindex','-1');
      destination.focus({preventScroll:true});
    });
  });
  document.addEventListener('keydown', e => {
    if(e.defaultPrevented || e.isComposing || e.altKey || e.shiftKey || e.repeat) return;
    if(e.target.closest('textarea, select, input:not([type="checkbox"]), [contenteditable="true"], [role="textbox"]')) return;
    const dialog = document.querySelector('dialog[open]');
    if (dialog && dialog !== palette) return;
    const key = e.key.toLowerCase();
    if (e.metaKey || e.ctrlKey) {
      if (key === 'k' || e.code === 'KeyK') {
        e.preventDefault();
        closeMenu();
        if (palette.open) palette.close();
        else openPalette();
      }
      return;
    }
    if (palette.open && (key === 'arrowdown' || key === 'arrowup')) {
      e.preventDefault();
      const index = entries.indexOf(document.activeElement);
      const step = key === 'arrowdown' ? 1 : -1;
      entries[(index + step + entries.length) % entries.length].focus();
      return;
    }
    if (!single.checked || e.target.matches('input')) return;
    const letter = /^[\u0600-\u06ff]$/.test(key) ? e.code.slice(3).toLowerCase() : key;
    const link = byKey.get(letter);
    if (link) {
      e.preventDefault();
      if (!palette.open) press();
      link.click();
    }
  });
}

// Share the actual project key between the gallery and the open summary.
// Fall back to a normal native dialog on small screens and reduced motion.
let transition;
function changeCase(dialog, button, open) {
  const source = button.closest('.project').querySelector('.stage');
  const project = source.querySelector(source.classList.contains('has-frame')?'canvas':'img');
  const thumbnail = dialog.querySelector('.case-head img');
  const apply = () => {
    if(open && !dialog.open) { dialog.showModal(); dialog.scrollTop=0; }
    if(!open && dialog.open) dialog.close();
  };
  if (transition) transition.skipTransition();
  if (reduced.matches || !document.startViewTransition || innerWidth <= 370 ||
      (project.tagName==='IMG' && !project.complete) ||
      (!open && !thumbnail.complete)) {
    apply();
    return;
  }
  const [from,to] = open ? [project,thumbnail] : [thumbnail,project];
  document.documentElement.classList.add('switching');
  from.style.viewTransitionName='project-key';
  const active = document.startViewTransition(()=>{
    from.style.removeProperty('view-transition-name');
    apply();
    to.style.viewTransitionName='project-key';
  });
  transition=active;
  active.finished.finally(()=>{
    if (transition !== active) return;
    transition=null;
    document.documentElement.classList.remove('switching');
    [project,thumbnail].forEach(el=>el.style.removeProperty('view-transition-name'));
  });
}

export function initNavigation(closeMenu) {
  registerShortcuts(closeMenu);
  for(const dialog of document.querySelectorAll('dialog')) {
    const openers = document.querySelectorAll('[data-dialog="'+dialog.id+'"]');
    const study=dialog.classList.contains('case');
    const close = () => study ? changeCase(dialog,openers[0],false) : dialog.close();
    for(const button of openers) {
      button.setAttribute('aria-haspopup','dialog');
      button.setAttribute('aria-controls',dialog.id);
      button.addEventListener('click',()=>{
        closeMenu();
        if(dialog === palette) return openPalette();
        if(study) return changeCase(dialog,button,true);
        dialog.showModal();
        dialog.scrollTop=0;
        if(dialog.id==='viewer') dialog.dispatchEvent(new Event('show-viewer'));
      });
    }
    dialog.querySelector('.close').addEventListener('click',close);
    if(study) dialog.addEventListener('cancel',e=>{ e.preventDefault();close(); });
    dialog.addEventListener('click',e=>{
      if(e.target!==dialog) return;
      const b=dialog.getBoundingClientRect();
      if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close();
    });
  }
}
