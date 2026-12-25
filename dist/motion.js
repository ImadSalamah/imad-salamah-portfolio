import {mountReel,warmReel} from './frames.js';
const $=s=>document.querySelector(s);
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t);};
export const angleFor=t=>Math.round(20+20*clamp(t,-1,1));
export const projectAt=(t,n)=>clamp(Math.round(t),0,n-1);

export function initMotion(){
  const work=$('#work'), panels=$('.panels'), hero=$('.opening');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const small=matchMedia('(max-width: 760px)');
  const economical=Boolean(navigator.connection?.saveData);
  // Screen-space centre of the orange cap sampled every four rendered frames.
  // Position against the frame that actually decoded, even during a fast scroll.
  const key=$('.key-switch');
  const centres=[[49.65,38.42],[49.73,39.14],[49.84,39.44],[49.96,39.34],[50.07,38.87],[50.15,38.02],[50.16,36.79],[50.05,35.18],[49.73,33.19],[49.1,30.84],[48.04,28.17],[46.39,25.27],[44,22.23],[40.72,19.22]];
  const board=mountReel($('#model'),'console',index=>{
    const first=Math.floor(index/4),a=centres[first],b=centres[first+1]||a;
    const f=index/4-first;
    key.style.left=(a[0]+f*(b[0]-a[0]))+'%';
    key.style.top=(a[1]+f*(b[1]-a[1]))+'%';
  });
  const entries=[...document.querySelectorAll('.project')].map((article,n)=>{
    const figure=article.querySelector('.stage');
    const key=article.dataset.reel;
    const stop=article.querySelector('.stop');
    stop.style.setProperty('--n',n);
    return {article,key,figure,stop,info:article.querySelector('.project-info'),draw:mountReel(figure,key),link:document.querySelector('.selector a[href="#'+stop.id+'"]')};
  });
  work.style.setProperty('--count',entries.length);
  let pinned=false,current=-1,frame=0,last=-1000,span=1,offset=0;
  const stamp=$('.stamp');
  function selected(index){
    if(index===current)return;
    current=index;
    entries.forEach(({article,link},i)=>{
      if(i===current)link.setAttribute('aria-current','true');
      else link.removeAttribute('aria-current');
      if(pinned){
        article.classList.toggle('active',current===i);
        article.inert=current!==i;
      }
    });
  }
  function arrange(enable){
    stopTurn();
    pinned=enable;
    work.classList.toggle('pinned',pinned);
    current=-1;
    entries.forEach(({article,stop,figure,info,draw})=>{
      if(pinned)work.append(stop);
      else article.prepend(stop);
      article.inert=false;article.classList.remove('active');
      figure.removeAttribute('style');info.removeAttribute('style');
      article.removeAttribute('style');
      draw(20);
    });
    last=-1000;
  }
  function layout(){
    const allow=entries.length>1&&!reduced.matches&&innerHeight>=(small.matches?635:564);
    if(allow!==pinned)arrange(allow);
    if(pinned){
      const available=panels.clientHeight;
      const spaceOK=entries.every(({info,figure})=>{
        const h=small.matches?info.offsetHeight+figure.offsetHeight+15:Math.max(info.offsetHeight,figure.offsetHeight);
        return h<=available;
      });
      if(!spaceOK)arrange(false);
    }
    if(pinned){
      offset=entries[0].stop.offsetTop;
      span=Math.max(entries[1].stop.offsetTop-offset,1);
    }
    last=-1000;
    paint();
  }
  // Settle back on the front of the selected key when the reader pauses.
  // This never changes the scroll position or intercepts touch/keyboard input.
  let latest=0,velocityFrame=0,lastTick=0,turn=0,goal=0;
  function stopTurn(){
    cancelAnimationFrame(velocityFrame);
    velocityFrame=0;turn=goal=latest=lastTick=0;
  }
  function easeTurn(now) {
    velocityFrame=0;
    if(!pinned||current<0||current>=entries.length)return;
    if(now-latest>125)goal=0;
    const dt=clamp(now-lastTick,1,60);lastTick=now;
    turn+=(goal-turn)*(1-Math.exp(-dt/(goal===0?68:26)));
    if(Math.abs(turn-goal)<.005)turn=goal;
    const {figure,draw,info}=entries[current];
    const f=Math.abs(turn);
    figure.style.opacity=String(1-.41*f);
    figure.style.transform='translate3d('+(-turn*10)+'%,0,0) scale('+(1-.13*f)+')';
    info.style.opacity=String(1-.14*f);
    info.style.transform='translateY('+(-turn*10)+'px)';
    draw(economical?20:angleFor(turn));
    if(goal||turn)velocityFrame=requestAnimationFrame(easeTurn);
  }
  function projectPose(t) {
    if(Math.abs(t-last)<.0001)return;
    last=t;
    const at=projectAt(t,entries.length);
    const delta=t-at;
    latest=performance.now();
    goal=smooth((Math.abs(delta)-.045)/.46)*Math.sign(delta);
    if(at!==current){
      turn=goal;
      selected(at);
    }
    $('.track i').style.transform='translateX('+(t*100)+'%)';
    if(!economical)entries.forEach(({key},i)=>{
      if(i!==at&&Math.abs(t-i)<.85)warmReel(key);
    });
    if(!velocityFrame)easeTurn(latest);
  }
  function paint(){
    frame=0;
    const rect=work.getBoundingClientRect(), top=hero.getBoundingClientRect();
    if(!reduced.matches&&!economical&&top.bottom>0&&top.top<innerHeight){
      // User input moves the camera, and the individual caps lift from their stems.
      const travel=clamp(-top.top/Math.max(310,top.height*.61));
      board(Math.round(52*travel));
    } else if(reduced.matches||economical)board(0);
    if(rect.top<=innerHeight+160&&rect.bottom>=-100){
      if(pinned){
        if(!economical&&rect.top<=innerHeight*.62)warmReel('clinic');
        projectPose(clamp((-rect.top-offset)/span,0,entries.length-1));
      } else {
        const y=innerHeight*.47;
        let index=0;
        entries.forEach(({article,draw},i)=>{
          const pos=article.getBoundingClientRect();
          if(pos.top<y)index=i;
          if(!reduced.matches&&!economical&&pos.top<innerHeight&&pos.bottom>0){
            const center=pos.top+pos.height/2;
            draw(angleFor(clamp((y-center)/(innerHeight*.69),-1,1)));
          }
        });
        selected(index);
      }
    }
    if(!reduced.matches){
      const box=stamp.getBoundingClientRect();
      if(box.top<innerHeight+100&&box.bottom>-100){
        const p=clamp((innerHeight-box.top)/(innerHeight+box.height));
        stamp.style.transform='rotate('+p*120+'deg)';
      }
    }else stamp.style.transform='none';
  }
  function requestPaint(){if(!frame)frame=requestAnimationFrame(paint)}
  const reset=()=>{
    // Recalculate only the geometry on viewport changes. A mobile browser's
    // address bar can raise resize events while the user is still scrolling.
    let r=0;return ()=>{if(!r)r=requestAnimationFrame(()=>{r=0;layout();});};
  };
  const reflow=reset();
  addEventListener('scroll',requestPaint,{passive:true});
  addEventListener('resize',reflow,{passive:true});
  addEventListener('pageshow',reflow);
  reduced.addEventListener('change',reflow);
  layout();
  // Wait for the local font before following a fragment on a cold load.
  const hashAtBoot=location.hash;
  let interrupted=false;
  for(const e of ['wheel','touchstart','pointerdown','keydown']){
    addEventListener(e,()=>{interrupted=true;},{once:true,passive:true});
  }
  document.fonts.ready.then(()=>{
    layout();
    if(hashAtBoot&&location.hash===hashAtBoot&&!interrupted&&performance.getEntriesByType('navigation')[0]?.type!=='back_forward'){
      document.getElementById(hashAtBoot.slice(1))?.scrollIntoView({behavior:'instant'});
      requestPaint();
    }
  });
  if(!reduced.matches&&!economical) {
    const warm=()=>{if(scrollY<hero.offsetHeight)warmReel('console')};
    if(document.readyState==='complete')warm();
    else addEventListener('load',warm,{once:true});
  }
  initViewer(reduced);
}

function initViewer(reduced){
  const dialog=$('#viewer'),slider=$('#scrub'),spin=$('#spin'),btn=$('#playback');
  const minus=$('#zoom-out'),plus=$('#zoom-in');
  const show=mountReel(spin,'console');
  let active=false,time=0,last=0,id,zoom=1;
  const set=(n)=>{slider.value=String(Math.round(n));show(+slider.value)};
  function animate(now){
    if(!active||!dialog.open)return;
    if(last)time+=Math.min(now-last,50)/1000;
    last=now;set(26-26*Math.cos(time*1.13));
    id=requestAnimationFrame(animate);
  }
  function play(flag) {
    active=flag;cancelAnimationFrame(id);last=0;
    btn.querySelector('span').textContent=flag?'Pause':'Play';
    btn.querySelector('use').setAttribute('href',flag?'#pause':'#play');
    if(flag)id=requestAnimationFrame(animate);
  }
  function magnify(value) {
    zoom=clamp(value,.6,1.8);
    spin.style.transform='scale('+zoom+')';
    minus.disabled=zoom<=.601;plus.disabled=zoom>=1.799;
  }
  function reset(){
    play(false);time=0;set(0);magnify(1);
  }
  slider.addEventListener('input',()=>{
    play(false);time=Math.acos(1-(+slider.value)/26)/1.13;show(+slider.value);
  });
  btn.addEventListener('click',()=>play(!active));
  plus.addEventListener('click',()=>magnify(zoom+.2));
  minus.addEventListener('click',()=>magnify(zoom-.2));
  $('#reset').addEventListener('click',reset);
  dialog.addEventListener('show-viewer',()=>{reset();warmReel('console');play(!reduced.matches);});
  dialog.addEventListener('close',()=>play(false));
  reduced.addEventListener('change',()=>{if(reduced.matches)play(false);});
}
