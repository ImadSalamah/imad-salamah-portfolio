import {skillIcons} from './skills';
import {defaults,filePath,type Skill,type Certificate, escapeText as esc, type Content, type Project, type Job} from './content';

const localDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone:'Asia/Hebron',year:'numeric',month:'2-digit',day:'2-digit'
});
const month = new Intl.DateTimeFormat('en-US',{timeZone:'UTC',month:'short',year:'numeric'});
const label = (value:string) => month.format(new Date(value+'-01T00:00:00Z'));
const finished = (job:Job,today:string) => job.timing==='ending' && (job.lastDay
  ? today>job.end+'-'+job.lastDay.padStart(2,'0') : today.slice(0,7)>job.end);
const paras = (s:string) => s.split(/\n\s*\n/).filter(Boolean).map(p=>'<p dir="auto">'+esc(p).replaceAll('\n','<br>')+'</p>').join('');

export function aboutText(content:Content,now=new Date()) {
  const retail=content.jobs.find(job=>job.id==='tgm');
  if(!retail || !finished(retail,localDate.format(now)))return content.about;
  const sentence=defaults.about.split('\n\n').at(-1)!;
  return content.about.replace(sentence,sentence.replace('I check sales','I checked sales').replace('and automate daily','and automated daily'));
}
function jobHtml(job:Job,today:string,expanded:boolean) {
  const past=finished(job,today);
  const start='<time datetime="'+job.start+'">'+label(job.start)+'</time>';
  const end=job.end+(job.lastDay?'-'+job.lastDay.padStart(2,'0'):'');
  const starting=job.timing==='starting' && today.slice(0,7)<=job.start;
  const period=starting?'Starting '+start:start+' – '+(past?'<time datetime="'+end+'">'+label(job.end)+'</time>':'Present');
  const text=past&&job.after?job.after:job.description;
  const heading='<span class="job-date">'+period+'</span><strong>'+esc(job.company)+'</strong> <span class="role">'+esc(job.role)+'</span>';
  if(!text)return '<li class="position">'+heading+'</li>';
  return '<li><details'+(expanded?' open':'')+'><summary>'+heading+'<span class="disclosure" aria-hidden="true"></span></summary>'+paras(text)+'</details></li>';
}

const alt = {
  clinic:'A porcelain molar on a graphite key with an orange orbit.',
  retail:'A small metal and orange bar chart on a graphite key.',
  nursery:'A flowering jasmine plant in an orange pot on a graphite key.',
  console:'A mechanical keypad with an orange code key.'
};
function card(p:Project,index:number) {
  const name=esc(p.title);
  return `<article class="project${index===0?' active':''}" data-reel="${p.id}" data-art="${p.art}" aria-labelledby="${p.id}-name">
    <div id="${p.id}" class="stop" aria-hidden="true"></div>
    <figure class="stage"><img src="motion/${p.art}.webp" alt="${alt[p.art]}" width="1000" height="1000" loading="lazy" draggable="false">
      <canvas class="angle" width="510" height="510" aria-hidden="true"></canvas>
    </figure>
    <div class="project-info">
      <h3 id="${p.id}-name" dir="auto">${name.replace('Al-Sham','<span class="keep">Al-Sham</span>')}</h3>
      <p class="summary" dir="auto">${esc(p.summary)}</p>
      <p class="stack">${esc(p.tools)}</p>
      <button class="btn project-open" type="button" data-dialog="${p.id}-case" aria-label="View ${name} case study">View case study<svg aria-hidden="true"><use href="#plus"/></svg></button>
    </div></article>`;
}
function caseStudy(p:Project) {
  const anchor=(href:string,icon:string,label:string)=>href?`<a href="${esc(href)}" target="_blank" rel="noopener noreferrer"><svg aria-hidden="true"><use href="#${icon}"/></svg>${esc(label)}</a>`:'';
  const links=anchor(p.live,'world',p.liveLabel||'Visit project')+anchor(p.code,'github','View code');
  return `<dialog class="case" id="${p.id}-case" aria-labelledby="${p.id}-title">
    <button type="button" class="icon-btn close" aria-label="Close case study" autofocus><svg aria-hidden="true"><use href="#close"/></svg></button>
    <div class="case-head">
      <div>${p.client?'<p dir="auto">'+esc(p.client)+'</p>':''}<h2 id="${p.id}-title" dir="auto">${esc(p.title)}<span aria-hidden="true">.</span></h2></div>
      <img src="motion/${p.art}.webp" width="168" height="168" loading="lazy" alt="">
    </div>
    <div class="case-body" role="region" aria-labelledby="${p.id}-title" tabindex="0">
      <p class="case-intro" dir="auto">${esc(p.intro||p.summary)}</p>${paras(p.details)}
      ${p.result||p.outcome?'<p class="case-result"><strong>'+esc(p.result)+'</strong> <span>'+esc(p.outcome)+'</span></p>':''}
      ${p.tools?'<p class="case-tools">'+esc(p.tools)+'</p>':''}
      ${links?'<div class="nursery-links">'+links+'</div>':''}
      <div class="share-row"><button type="button" class="copy-project"><svg aria-hidden="true"><use href="#link"/></svg><span aria-live="polite">Copy project link</span></button></div>
    </div></dialog>`;
}

function keypad(items:Skill[]) {
  const first=items[0];
  if(!first)return '';
  return `<div class="keypad" role="group" aria-label="Choose a tool to see how I use it">
    ${items.map((s,i)=>`<button type="button" class="skill-key${s.name.length>10?' compact':''}" data-skill="${s.id}" aria-controls="skill-note" aria-pressed="${i===0}" data-use="${esc(s.use)}" data-note="${esc(s.note)}" style="--key-index:${i}">
    <span class="key-face">${skillIcons[s.icon]}<span dir="auto">${esc(s.name)}</span></span></button>`).join('')}
    </div><div class="skill-note" id="skill-note" aria-live="polite" aria-atomic="true">
    <h3>${esc(first.name)} <span>${esc(first.use)}</span></h3><p dir="auto">${esc(first.note)}</p></div>`;
}
function openCertificate(file:string,title:string,degree=false) {
  if(!file)return '';
  const pdf=file.endsWith('.pdf');
  const label=degree?(pdf?'Open degree PDF':'View degree certificate'):(pdf?'Open certificate PDF':'View certificate');
  const inner=`<svg aria-hidden="true"><use href="#award"/></svg>${label}`;
  const attrs=`class="credential" aria-label="${label} for ${esc(title)}"`;
  return pdf?`<a ${attrs} href="${filePath(file)}" target="_blank" rel="noopener">${inner}</a>`:
    `<button type="button" ${attrs} data-dialog="certificate" data-file="${file}" data-title="${esc(title)}">${inner}</button>`;
}
function credential(c:Certificate) {
  const title=esc(c.title);
  return `<li><div class="course-line"><h3 dir="auto">${title}</h3><span class="course-date">${esc(c.dates)}</span></div>
    <p dir="auto">${esc(c.issuer)}${c.hours?' <span>'+esc(c.hours)+'</span>':''}</p>
    ${c.note?'<p class="course-note" dir="auto">'+esc(c.note)+'</p>':''}${openCertificate(c.file,c.title)}</li>`;
}
export function renderExperience(html:string,now=new Date(),content:Content=defaults) {
  const today=localDate.format(now);
  const jobs=content.jobs.filter(job=>job.visible);
  const projects=content.projects.filter(p=>p.visible);
  if(!projects.length) html=html.replace(/  <section id="work"[\s\S]*?<\/section>/,'')
    .replace('<a href="#work">Work</a>','').replace(/<a href="#work" class="btn primary">.*?<\/a>/,'').replace('href="#work" class="scroll"','href="#about" class="scroll"');
  if(!jobs.length)html=html.replace(/<section class="experience"[\s\S]*?<\/section>/,'').replace('<a href="#experience">Experience</a>','');
  const skills=content.skills.filter(s=>s.visible);
  const certificates=content.certificates.filter(c=>c.visible);
  for(const [name,empty] of [['skills',!skills.length],['training',!certificates.length]] as const) {
    if(empty)html=html.replace(new RegExp('<section id="'+name+'"[\\s\\S]*?</section>'),'')
      .replace(new RegExp('<a href="#'+name+'">[^<]+</a>'),'');
  }
  const first=jobs.findIndex(job=>job.description||(finished(job,today)&&job.after));
  const slots:Record<string,string>={
    DEGREE_ACTION:openCertificate(content.degree,'Bachelor’s in Computer Systems Engineering',true),
    PORTRAIT:content.photo?`<figure class="portrait"><img src="${filePath(content.photo)}" alt="Imad Salamah" width="1254" height="1254" decoding="async" loading="lazy"></figure>`:'',
    SKILLS:keypad(skills), TRAINING:certificates.map(credential).join(''),
    HEADLINE:esc(content.headline), LEAD:esc(content.lead), ABOUT:paras(aboutText(content,now)),
    STATUS:content.status==='Hidden'?'<span class="status" aria-hidden="true"></span>':
      '<span class="status'+(content.status==='Employed'||content.status==='Not available'?' quiet':'')+(content.status.length>15?' long':'')+'"><i></i>'+esc(content.status)+'</span>',
    JOBS:jobs.map((job,i)=>jobHtml(job,today,i===first)).join(''),
    TABS:'<nav aria-label="Select a project" class="selector">'+projects.map((p,i)=>'<a href="#'+p.id+'"'+(i===0?' aria-current="true"':'')+'>'+esc(p.label)+'</a>').join('')+'</nav>',
    CARDS:projects.map(card).join(''), CASES:projects.map(caseStudy).join('\n')
  };
  return html.replace(/__(HEADLINE|LEAD|ABOUT|STATUS|JOBS|TABS|CARDS|CASES|SKILLS|TRAINING|PORTRAIT|DEGREE_ACTION)__/g,(_,key)=>slots[key]);
}
