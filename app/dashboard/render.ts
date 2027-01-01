import {defaults,type Content} from '../content';
import { ranges, pageSize, type Letter, type Report } from './data';

const metrics = ['Page views','Project opens','CV downloads','Messages'];
const reasons = [
  'Includes repeat views of the portfolio.',
  'Each time a project summary was opened.',
  'Clicks on the Download CV button.',
  'Messages saved through the contact form.',
];
const shapes = {
  views:'<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  projects:'<path d="m12 3 10 5-10 5L2 8Zm-10 9 10 5 10-5M2 16l10 5 10-5"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v3q0 2 2 2h12q2 0 2-2v-3"/>',
  mail:'<rect x="2.5" y="4.5" width="19" height="15" rx="3"/><path d="m3 6 9 7 9-7"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  moon:'<path d="M20.8 14a9 9 0 1 1-11-10.8A9 9 0 0 0 20.8 14Z"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
  refresh:'<path d="M20 10a8 8 0 1 0-1.8 7.4M20 4v6h-6"/>',
  caret:'<path d="m6 9 6 6 6-6"/>',
  copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 4V3H3v12h1"/>',
  inbox:'<path d="M3 15 6 5h12l3 10v4H3v-4Zm0-1h6a3 3 0 0 0 6 0h6"/>',
};
function icon(key: keyof typeof shapes) {
  return `<svg class="icon ${key}" viewBox="0 0 24 24" aria-hidden="true">${shapes[key]}</svg>`;
}
export function dashboardHeader(editing=false){
  return `<header><div class="wrap row">
      <div class="brand"><svg viewBox="0 0 70 40" role="img" aria-label="Imad Salamah"><path fill="currentColor" d="M1 2h18v7h-5v22h5v7H1v-7h5V9H1zM31 2h25l-6 8H32.5a3 3 0 0 0-3 3 3 3 0 0 0 3 3H44c7.6 0 12 4.5 12 10.9S51.5 38 44 38H20l6-8h18a3 3 0 0 0 0-6H33c-7.6 0-12-4.5-12-10.9C21 7 25.2 2 31 2Z"/><rect x="60" y="29" width="9" height="9" rx="1.8" fill="#ff6228"/></svg>
      <span>${icon('lock')}Private</span></div>
      <nav aria-label="Dashboard actions"><button type="button" id="theme" aria-label="Switch theme">${icon('sun')}${icon('moon')}</button><a href="/" ${editing?'target="_blank" rel="noopener"':''} class="site">View portfolio</a></nav>
    </div></header>`;
}
const keys = ['views','projects','download','mail'] as const;
const fmt = (n:number)=>n.toLocaleString('en-US');
const esc = (value:string) => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const date = (day:string,withYear=true) => new Date(day+'T00:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:withYear?'numeric':undefined,timeZone:'UTC'});

function letter({name,email,message,received_at}: Letter) {
  const sent = received_at.slice(0,10);
  const reply = encodeURIComponent(email).replace('%40','@');
  return `<details class="letter">
    <summary>
      <span class="person"><bdi>${esc(name)}</bdi><span dir="ltr">${esc(email)}</span></span>
      <bdi class="excerpt">${esc(message.slice(0,200))}</bdi>
      <time datetime="${esc(received_at.replace(' ','T'))}Z">${date(sent)} · ${esc(received_at.slice(11,16))}</time>${icon('caret')}
    </summary>
    <div class="read"><p dir="auto">${esc(message)}</p>
      <div class="tools"><a href="mailto:${esc(reply)}">${icon('mail')}Reply by email</a>
      <button type="button" data-copy>${icon('copy')}<span aria-live="polite">Copy email</span></button></div>
    </div>
  </details>`;
}

function inbox(report: Report) {
  const { messages, page, pages, range, totals } = report;
  const total=totals[3];
  const jump=(n:number,title:string)=>`<a href="?days=${range}&amp;page=${n}#inbox">${title}</a>`;
  return `<section id="inbox" aria-labelledby="mail-title">
    <div class="row inbox-top"><h2 id="mail-title">Inbox <span>${fmt(total)}</span></h2>
    ${range==='all'?'<small>Newest first · UTC</small>':'<a href="?days=all#inbox">All messages</a>'}</div>
    <div class="panel mail-list">
    ${total?messages.map(letter).join(''):`<div class="empty">${icon('inbox')}<div><h3>${range==='all'?'No messages yet':'No messages in this period'}</h3>
    <p>Messages from your portfolio’s contact form will appear here.</p></div></div>`}
    ${pages>1 ? `<div class="row pages"><span>${fmt((page-1)*pageSize+1)}–${fmt((page-1)*pageSize+messages.length)} of ${fmt(total)}</span><div>${page>1?jump(page-1,'Previous'):''}${page<pages?jump(page+1,'Next'):''}</div></div>`:''}
    </div>
  </section>`;
}

function projects(report:Report,content:Content) {
  const {projects,totals}=report;
  const items=content.projects.filter(p=>p.visible||projects[p.id]);
  const archived=totals[1]-items.reduce((n,p)=>n+(projects[p.id]||0),0);
  const rows=items.map(p=>({art:p.art,title:p.title+(p.visible?'':' (hidden)'),count:projects[p.id]||0}));
  if(archived)rows.push({art:'console',title:'Removed projects',count:archived});
  return `<aside class="panel breakdown" aria-labelledby="project-title"><div class="row"><h2 id="project-title">Project opens</h2><small>${fmt(totals[1])} total</small></div>
    <ul>${rows.map(p=>`<li>
      <img src="/motion/${p.art}.webp" alt="" width="60" height="60">
      <div><div class="row"><span dir="auto">${esc(p.title)}</span><strong>${fmt(p.count)}</strong></div>
      <progress aria-label="${esc(p.title)}" max="${totals[1]||1}" value="${p.count}"></progress></div>
    </li>`).join('')}</ul></aside>`;
}
function skills(report:Report,content:Content){
  const labels=new Map(content.skills.map(s=>[s.id,s.name+(s.visible?'':' (hidden)')]));
  const entries=Array.from(labels,([id,label])=>({label:esc(label),count:report.skills[id]||0}));
  const archived=Object.entries(report.skills).reduce((n,[id,count])=>n+(labels.has(id)?0:count),0);
  if(archived)entries.push({label:'Removed skills',count:archived});
  entries
    .sort((a,b)=>b.count-a.count);
  const total=entries.reduce((sum,entry)=>sum+entry.count,0);
  return `<section class="panel ranking" aria-labelledby="ranking-title">
    <div class="row"><h2 id="ranking-title">Skill clicks</h2><small>${fmt(total)} total</small></div>
    ${total?`<ol>${entries.filter(e=>e.count).map(e=>`<li><div class="row"><span>${e.label}</span><strong>${fmt(e.count)}</strong></div><progress aria-label="${e.label}" max="${entries[0].count}" value="${e.count}"></progress></li>`).join('')}</ol>
      <p class="reason">Ranked by clicks in this period. Each tap counts, including repeats. The initial highlight is not counted.</p>`:
      '<p class="reason">No skill clicks in this period. The ranking starts with the first click on a skill key.</p>'}
  </section>`;
}

export function renderDashboard(report:Report,assets:{nonce:string,css:string,client:string,logout?:boolean,content?:Content}) {
  const { range, totals, from, today, monthly, points, now }=report;
  const { nonce, css, client }=assets;
  const label = from===today ? date(today) : date(from,from.slice(0,4)!==today.slice(0,4))+' – '+date(today);
  const section = ranges.map(r=>`<a href="?days=${r}" ${r===range?'aria-current="page"':''}>${r==='all'?'All time':r+' days'}</a>`).join('');
  const data = esc(JSON.stringify({monthly,points,metrics,reasons}));
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex,nofollow,noarchive">
    <title>Portfolio dashboard · Imad Salamah</title><link rel="icon" href="/mark.svg">
    <script nonce="${nonce}">try{if(localStorage.getItem('imad-theme')==='light')document.documentElement.dataset.theme='light'}catch{}</script>
    <style nonce="${nonce}">${css}</style></head>
    <body>${dashboardHeader()}
    <main class="wrap">
      ${assets.content?'<nav class="dash-nav" aria-label="Dashboard sections"><a aria-current="page" href="?">Overview</a><a href="?edit=1">Edit portfolio</a></nav>':''}
      <div class="row top"><div><h1>Overview<span>.</span></h1><p>${label} · UTC</p></div>
        <div class="toolbar"><nav aria-label="Time period" class="segments">${section}</nav><button type="button" title="Refresh dashboard" aria-label="Refresh dashboard" id="refresh">${icon('refresh')}</button></div>
      </div>
      <div class="panel metrics" role="group" aria-label="Select a metric to chart">
        ${metrics.map((metric,i)=>`<button type="button" aria-pressed="${i===0}" aria-controls="trend"><span>${icon(keys[i])}${metric}</span><strong>${fmt(totals[i])}</strong></button>`).join('')}
      </div>
      <div class="charts">
        <section class="panel trend" id="trend" aria-labelledby="metric"><div class="row"><h2 id="metric">Page views</h2><small>${monthly?'Monthly':'Daily'}</small></div>
          <div id="plot" data-chart="${data}"><noscript>Enable JavaScript to view the chart.</noscript></div>
          <p class="reason" id="caption">${reasons[0]}</p>
        </section>
        ${projects(report,assets.content||defaults)}
      </div>
      ${skills(report,assets.content||defaults)}
      ${inbox(report)}
      <footer class="row">${assets.logout?'<form method="post" action="?logout=1"><button class="sign-out" type="submit">Sign out</button></form>':'<span>Imad Salamah</span>'}<span>Updated ${now.toISOString().slice(11,16)} UTC</span></footer>
    </main><script nonce="${nonce}">${client}</script></body></html>`;
}
