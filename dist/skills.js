// Native buttons keep the tool names available on touch and with a keyboard.
export function initSkills() {
  const board = document.querySelector('.keypad');
  const keys = Array.from(board?.querySelectorAll('.skill-key')||[]);
  const note = document.querySelector('#skill-note');
  const timeline = document.querySelector('.timeline');
  const entries = Array.from(timeline?.children||[]);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  for (const key of keys) {
    key.addEventListener('click', () => {
      if (key.getAttribute('aria-pressed') === 'true') return;
      for (const item of keys) item.setAttribute('aria-pressed', String(key === item));
      const use = document.createElement('span');
      use.textContent = key.dataset.use;
      note.querySelector('h3').replaceChildren(key.querySelector('.key-face > span').textContent + ' ', use);
      note.querySelector('p').textContent = key.dataset.note;
      if (!reduced.matches) note.animate([{opacity:.45,transform:'translateY(4px)'},{opacity:1,transform:'none'}], {duration:180,easing:'ease-out'});
    });
  }
  // The markers follow the visible jobs as the reader scrolls or opens a role.
  let pending = 0;
  function highlight() {
    pending = 0;
    if(!entries.length)return;
    const rail = timeline.getBoundingClientRect();
    if (rail.bottom < 0 || rail.top > innerHeight) return;
    const positions = entries.map(item => item.getBoundingClientRect().top + 10);
    const length = positions.at(-1) - positions[0];
    const current = reduced.matches ? length : Math.min(length, Math.max(0, innerHeight * .66 - positions[0]));
    timeline.style.setProperty('--rail-height', length + 'px');
    timeline.style.setProperty('--rail-filled', current + 'px');
    entries.forEach((item, i) => item.classList.toggle('reached', positions[i] - positions[0] <= current + .5));
  }
  const schedule = () => { if (!pending) pending = requestAnimationFrame(highlight); };
  addEventListener('scroll', schedule, { passive:true });
  addEventListener('resize', schedule, { passive:true });
  reduced.addEventListener('change',schedule);
  for (const details of timeline?.querySelectorAll('details')||[]) details.addEventListener('toggle',schedule);
  document.fonts.ready.then(schedule);
  highlight();
  if (reduced.matches || !('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(changes => {
    for (const change of changes) {
      if (!change.isIntersecting) continue;
      observer.unobserve(change.target);
      change.target.classList.add('arrived');
    }
  }, {threshold:.08});
  for (const item of [board,...entries,...document.querySelectorAll('.degree,.courses li,.portrait,.bio')].filter(Boolean)) {
    observer.observe(item);
  }
}
