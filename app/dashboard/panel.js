(() => {
  'use strict';
  const el = query => document.querySelector(query);
  const html = document.documentElement;
  const theme=el('#theme');
  function setTheme(mode) {
    html.dataset.theme=mode==='light'?'light':'dark';
    theme.title=html.dataset.theme==='light'?'Switch to dark mode':'Switch to light mode';
    theme.setAttribute('aria-label',theme.title);
  }
  setTheme(html.dataset.theme);
  theme.onclick=()=>{
    setTheme(html.dataset.theme==='light'?'dark':'light');
    try {localStorage.setItem('imad-theme',html.dataset.theme);} catch {}
  };
  window.addEventListener('storage',e=>{if(e.key==='imad-theme')setTheme(e.newValue);});
  el('#refresh').onclick=()=>location.reload();
  // A dashboard cached in browser history must be re-authorized before reuse.
  window.addEventListener('pageshow', event=>{if(event.persisted)location.reload();});
  for(const button of document.querySelectorAll('[data-copy]')) {
    const address=button.closest('details').querySelector('.person span');
    const output=button.querySelector('span');
    let timer;
    button.addEventListener('click',async ()=>{
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText(address.textContent);
        output.textContent='Email copied';
      } catch {
        const selection=window.getSelection();
        const range=document.createRange();
        range.selectNodeContents(address);
        selection.removeAllRanges();selection.addRange(range);
        output.textContent='Email selected';
      }
      timer=setTimeout(()=>{output.textContent='Copy email';},2500);
    });
  }

  const plot=el('#plot');
  const {points,monthly,metrics,reasons}=JSON.parse(plot.dataset.chart);
  const buttons=Array.from(document.querySelectorAll('.metrics button'));
  let metric=0;
  let index=points.length-1;
  const last=points.length-1;
  const compact=new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1});
  const when = (i,short=false)=>{
    const opts=monthly?{month:'short',year:'2-digit'}:{month:'short',day:'numeric'};
    if(!short) opts.year='numeric';
    return new Date(points[i].date+'T00:00:00Z').toLocaleDateString('en-US',{...opts,timeZone:'UTC'});
  };
  const value=i=>points[i].values[metric];
  function node(parent,tag,attrs={},content) {
    const n=document.createElementNS('http://www.w3.org/2000/svg',tag);
    Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));
    if(content!==undefined)n.textContent=content;
    parent.append(n);
    return n;
  }
  const chart=node(plot,'svg',{width:'100%',height:'100%',focusable:'false','aria-hidden':'true'});
  let left,right,step,base,x,y;
  plot.tabIndex=0;
  if(last){
    plot.setAttribute('role','slider');
    plot.setAttribute('aria-valuemin','1');
    plot.setAttribute('aria-valuemax',String(points.length));
    plot.setAttribute('aria-orientation','horizontal');
  }else plot.setAttribute('role','img');
  function reveal(i,active=true){
    index=Math.max(0,Math.min(last,i));
    const label=when(index)+' · '+value(index).toLocaleString('en-US');
    if(last){
      plot.setAttribute('aria-valuenow',String(index+1));
      plot.setAttribute('aria-valuetext',label);
    }else plot.setAttribute('aria-label',metrics[metric]+', '+label);
    chart.querySelector('g.cursor')?.remove();
    const marker=node(chart,'g',{class:'cursor'});
    const cx=x(index),cy=y(value(index));
    if(active)node(marker,'path',{d:`M${cx} 13V${base}`,class:'cursor-line'});
    node(marker,'circle',{cx,cy,r:5,class:'dot'});
    if(!active)return;
    const width=Math.min(200,Math.max(137,10+label.length*7.5));
    const start=Math.min(right-width+5,Math.max(1,cx-width/2));
    const top=cy>49?cy-43:cy+12;
    node(marker,'rect',{x:start,y:top,width,height:30,rx:7,class:'tip'});
    node(marker,'text',{x:start+width/2,y:top+20,'text-anchor':'middle',class:'tip-label'},label);
  }

  function draw(){
    chart.replaceChildren();
    const w=plot.clientWidth;
    const h=plot.clientHeight;
    if(w<120||h<80)return;
    const max=Math.max(1,...points.map((_,i)=>value(i)));
    const scale=10**Math.floor(Math.log10(max/4));
    const unit=Math.max(1,([1,2,2.5,5,10].find(f=>f*scale>=max/4)??10)*scale);
    const tick=Math.ceil(unit);
    const lines=Math.min(4,Math.max(2,Math.ceil(max/tick)));
    const high=tick*lines;
    left=high>=1000?55:37; right=w-22; base=h-29;
    step=(right-left)/(last||1);
    x=i=>last?left+i*step:(left+right)/2;
    y=n=>base-(n/high)*(base-14);
    const defs=node(chart,'defs');
    const gradient=node(defs,'linearGradient',{id:'fill',x1:0,y1:0,x2:0,y2:1});
    node(gradient,'stop',{offset:'0%','stop-color':'#ff6929','stop-opacity':.38});
    node(gradient,'stop',{offset:'100%','stop-color':'#ff6929','stop-opacity':.025});
    for(let i=0;i<=lines;i++){
      const yy=y(i*tick);
      node(chart,'line',{x1:left,y1:yy,x2:right,y2:yy,class:'guide'});
      node(chart,'text',{x:left-11,y:yy+4,'text-anchor':'end'},compact.format(i*tick));
    }
    const ticks=Math.min(points.length,Math.max(2,Math.floor((right-left)/72)+1));
    for(let n=0;n<ticks;n++){
      const i=Math.round(n*last/(ticks-1||1));
      node(chart,'text',{x:x(i)+(last&&i===last?18:0),y:h-5,'text-anchor':last&&i===last?'end':'middle'},when(i,true));
    }
    const path=points.map((_,i)=>(i?'L':'M')+x(i)+' '+y(value(i))).join(' ');
    if(last){
      node(chart,'path',{d:`${path} L${right} ${base} H${left} Z`,fill:'url(#fill)'});
      node(chart,'path',{d:path,class:'trace'});
    }
    if(last<10)points.forEach((_,i)=>node(chart,'circle',{cx:x(i),cy:y(value(i)),r:3.4,class:'dot'}));
    plot.setAttribute('aria-label',metrics[metric]+(monthly?' by month':' by day'));
    reveal(index,document.activeElement===plot);
  }
  const pointer=e=>{if(x)reveal(Math.round((e.clientX-plot.getBoundingClientRect().left-left)/step));};
  plot.addEventListener('pointermove',pointer);
  plot.addEventListener('pointerdown',pointer);
  plot.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')reveal(last,false);});
  plot.addEventListener('focus',()=>reveal(index));
  plot.addEventListener('blur',()=>reveal(last,false));
  plot.addEventListener('keydown',e=>{
    const next={ArrowRight:index+1,ArrowUp:index+1,ArrowLeft:index-1,ArrowDown:index-1,Home:0,End:last};
    if(Object.hasOwn(next,e.key)){e.preventDefault();reveal(next[e.key]);}
  });
  buttons.forEach((b,i)=>b.addEventListener('click',()=>{
    buttons.forEach((button,k)=>button.setAttribute('aria-pressed',String(i===k)));
    metric=i;index=last;
    el('#metric').textContent=metrics[i];el('#caption').textContent=reasons[i];draw();
  }));
  draw();
  new ResizeObserver(draw).observe(plot);
})();
