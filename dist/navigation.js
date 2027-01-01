const reduced = matchMedia('(prefers-reduced-motion: reduce)');

// Share the actual project key between the gallery and the open summary.
// Fall back to a normal native dialog on small screens and reduced motion.
function showCase(dialog) {
  dialog.showModal();
  dialog.querySelector('.case-body').scrollTop = 0;
}
let transition;
function changeCase(dialog, button, open) {
  const source = button.closest('.project').querySelector('.stage');
  const project = source.querySelector(source.classList.contains('has-frame')?'canvas':'img');
  const thumbnail = dialog.querySelector('.case-head img');
  const apply = () => {
    if(open && !dialog.open) showCase(dialog);
    if(!open && dialog.open) dialog.close();
  };
  if (transition) transition.skipTransition();
  if (reduced.matches || !document.startViewTransition || innerWidth <= 370 || innerHeight <= 560 ||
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
  const cases = new Map();
  for(const dialog of document.querySelectorAll('dialog')) {
    const openers = document.querySelectorAll('[data-dialog="'+dialog.id+'"]');
    const study=dialog.classList.contains('case');
    if (study) {
      const id = openers[0].closest('.project').dataset.reel;
      cases.set(id,{dialog,button:openers[0]});
      initCopyLink(dialog,id);
    }
    const close = () => {
      if (!study) return dialog.close();
      const url = new URL(location.href);
      if (url.searchParams.has('project')) {
        url.searchParams.delete('project');
        history.replaceState(history.state,'',url);
      }
      changeCase(dialog,openers[0],false);
    };
    for(const button of openers) {
      button.setAttribute('aria-haspopup','dialog');
      button.setAttribute('aria-controls',dialog.id);
      button.addEventListener('click',()=>{
        closeMenu();
        if(study) return changeCase(dialog,button,true);
        displayCertificate(dialog, button);
        dialog.showModal();
        dialog.scrollTop=0;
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
  // A shared URL opens on the correct project, even before its art has loaded.
  const project = new URL(location.href).searchParams.get('project');
  const target = cases.get(project);
  if (target) document.fonts.ready.then(() => requestAnimationFrame(() => {
    if (new URL(location.href).searchParams.get('project') !== project ||
        document.querySelector('dialog[open]')) return;
    document.getElementById(project).scrollIntoView({behavior:'instant'});
    requestAnimationFrame(() => {
      target.button.focus({preventScroll:true});
      if (!target.dialog.open) showCase(target.dialog);
    });
  }));
}

function initCopyLink(dialog,id) {
  const copy = dialog.querySelector('.copy-project');
  const text = copy.querySelector('span');
  let reset;
  copy.addEventListener('click', async () => {
    const url = new URL('./', location.href);
    url.searchParams.set('project',id);
    url.hash = id;
    clearTimeout(reset);
    try {
      await navigator.clipboard.writeText(url.href);
      text.textContent = 'Link copied';
      reset = setTimeout(() => { text.textContent = 'Copy project link'; },2400);
    } catch {
      const field = dialog.querySelector('.link-field') || document.createElement('input');
      field.type = 'text';
      field.className = 'link-field';
      field.readOnly = true;
      field.value = url.href;
      field.setAttribute('aria-label','Project link');
      copy.after(field);
      field.focus();
      field.select();
    }
  });
  dialog.addEventListener('close', () => {
    clearTimeout(reset);
    dialog.querySelector('.link-field')?.remove();
    text.textContent = 'Copy project link';
  });
}

// Only request the original scan once the visitor chooses a credential.
function displayCertificate(dialog, button) {
  const {file, title} = button.dataset;
  const frame = dialog.querySelector('.certificate-image');
  const status = document.createElement('p');
  const image = new Image();
  const url = /^[0-9a-f]{32}\.(png|jpg|webp)$/.test(file) ? '/media/' + file : 'certificates/' + file + '.png';
  dialog.querySelector('h2').textContent = title;
  dialog.querySelector('.original').href = url;
  frame.style.aspectRatio = file === 'university' ? '1940/1376' : '1964/1412';
  status.setAttribute('role', 'status');
  status.textContent = 'Loading certificate…';
  frame.replaceChildren(status);
  image.alt = title + ' certificate awarded to Imad Salamah';
  image.addEventListener('load', () => {
    if(!status.isConnected)return;
    frame.style.aspectRatio=image.naturalWidth+'/'+image.naturalHeight;
    status.replaceWith(image);
  });
  image.addEventListener('error', () => {
    status.textContent = 'Preview unavailable. Please open the full-size image.';
  });
  image.src = url;
}
