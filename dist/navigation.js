const reduced = matchMedia('(prefers-reduced-motion: reduce)');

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
  for(const dialog of document.querySelectorAll('dialog')) {
    const openers = document.querySelectorAll('[data-dialog="'+dialog.id+'"]');
    const study=dialog.classList.contains('case');
    const close = () => study ? changeCase(dialog,openers[0],false) : dialog.close();
    for(const button of openers) {
      button.setAttribute('aria-haspopup','dialog');
      button.setAttribute('aria-controls',dialog.id);
      button.addEventListener('click',()=>{
        closeMenu();
        if(study) return changeCase(dialog,button,true);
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
}
