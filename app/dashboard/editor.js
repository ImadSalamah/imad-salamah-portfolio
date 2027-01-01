(() => {
  'use strict';
  const $=s=>document.querySelector(s);
  const root=$('#editor');
  const initial=JSON.parse(root.dataset.state);
  root.removeAttribute('data-state');
  const {artwork,statuses}=initial;
  let {version,cvVersion,cvSize}=initial;
  for(const job of initial.content.jobs) {
    if(job.timing==='starting'&&initial.month>job.start)job.timing='current';
  }
  let saved=initial.content, draft=structuredClone(saved);
  let aboutDisplay=initial.aboutDisplay;
  let busy=false, dirty=false;
  const fields=$('#fields'), publish=$('#publish'), discard=$('#discard');
  const notice=$('#notice'), uploadNotice=$('#upload-notice');
  const upload=$('#upload'), file=$('#cv-file');
  const views=[...document.querySelectorAll('#sections button')];
  let view=views.find(b=>b.dataset.view===location.hash.slice(1))?.dataset.view||'profile';
  const setTheme=light=>{
    document.documentElement.dataset.theme=light?'light':'dark';
    $('#theme').setAttribute('aria-label',light?'Switch to dark mode':'Switch to light mode');
  };
  setTheme(document.documentElement.dataset.theme==='light');
  $('#theme').onclick=()=>{
    setTheme(document.documentElement.dataset.theme!=='light');
    try{localStorage.setItem('imad-theme',document.documentElement.dataset.theme);}catch{}
  };
  window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
  window.addEventListener('beforeunload',event=>{
    if(dirty||busy){event.preventDefault();event.returnValue=true;}
  });
  function node(tag,cls='',text='') {
    const item=document.createElement(tag);
    if(cls)item.className=cls;
    item.textContent=text;
    return item;
  }
  function button(label,cls,fn) {
    const b=node('button',cls,label);
    b.type='button';b.onclick=fn;
    return b;
  }
  function message(target,text,kind='') {
    target.textContent=text;target.dataset.kind=kind;
  }
  function changed() {
    dirty=JSON.stringify(saved)!==JSON.stringify(draft);
    publish.disabled=discard.disabled=!dirty||busy;
    message(notice,dirty?'Unpublished changes':'Up to date');
  }
  function show(name) {
    view=name;
    for(const b of views) b.setAttribute('aria-pressed',String(b.dataset.view===name));
    for(const panel of fields.children)panel.hidden=panel.dataset.section!==name;
    $('#cv').hidden=name!=='cv';
    $('#savebar').hidden=name==='cv'&&!dirty;
    history.replaceState(null,'','#'+name);
  }
  for(const b of views)b.onclick=()=>show(b.dataset.view);
  function group(...children) {
    const box=node('div','form-grid');
    box.append(...children);return box;
  }
  function field(item,key,label,opts={}) {
    const holder=node('label','field',label);
    const input=node(opts.options?'select':opts.rows?'textarea':'input');
    if(opts.options) {
      for(const option of opts.options) {
        const [value,text]=Array.isArray(option)?option:[option,option];
        input.add(new Option(text,value));
      }
    } else if(opts.rows)input.rows=opts.rows;
    else input.type=opts.type||'text';
    input.name=key;
    if(opts.required)input.required=true;
    if(opts.max)input.maxLength=opts.max;
    if(opts.placeholder)input.placeholder=opts.placeholder;
    if(opts.type==='month'){input.pattern='(19|20|21)[0-9]{2}-(0[1-9]|1[0-2])';input.placeholder='YYYY-MM';}
    if(opts.type==='url'){input.pattern='https://.+';input.placeholder='https://';}
    if(opts.type==='number'){input.min='1';input.max='31';}
    if(!opts.type&&!opts.options)input.dir='auto';
    input.value=key==='about'&&item.about===saved.about?aboutDisplay:item[key];
    input.addEventListener('input',()=>{
      input.setCustomValidity('');
      item[key]=input.value;
      opts.onInput?.();
      changed();
    });
    holder.append(input);
    if(opts.help)holder.append(node('span','hint',opts.help));
    return holder;
  }
  function profile(section){
    section.classList.add('panel','profile');
    section.append(node('h2','','Profile'),node('p','hint','Choose what visitors see in your introduction and About me section.'),
      group(field(draft,'headline','Professional title',{required:true,max:64}),field(draft,'status','Availability',{options:statuses})),
      field(draft,'lead','Introduction',{required:true,rows:3,max:300}),
      field(draft,'about','About me',{required:true,rows:11,max:2400,help:'Leave a blank line between paragraphs.'}));
  }
  function jobFields(box,item,refresh) {
    const until=node('div','until');
    const after=field(item,'after','Description after the last day (optional)',{
      rows:3,max:1300,help:'Leave blank to keep the same description.'});
    function dates() {
      const hide=item.timing!=='ending';
      after.hidden=until.hidden=hide;
      for(const control of until.querySelectorAll('input'))control.disabled=hide;
      refresh();
    }
    const day=field(item,'lastDay','Last day (optional)',{type:'number',placeholder:'End of month',onInput:refresh});
    const end=field(item,'end','End month',{type:'month',required:true,onInput:refresh});
    until.append(group(end,day),node('p','hint','The role stays current through the last day, in Palestine time.'));
    box.append(
      group(field(item,'company','Employer',{required:true,max:100,onInput:refresh}),
        field(item,'role','Job title',{required:true,max:100,onInput:refresh})),
      group(field(item,'start','Start month',{type:'month',required:true,onInput:refresh}),
        field(item,'timing','Employment status',{options:[['current','Current'],['starting','Upcoming'],['ending','Set end date']],onInput:dates})),
      node('p','hint','Upcoming shows the start month. Switch to Current when you begin, or it updates automatically the following month.'),
      until,field(item,'description','Description',{rows:4,max:1300,placeholder:'What did you work on?'}),after);
    dates();
  }
  function projectFields(box,item,refresh){
    box.append(
      group(field(item,'title','Project title',{required:true,max:70,onInput:refresh}),
        field(item,'label','Short tab name',{required:true,max:18,placeholder:'e.g. Retail',onInput:refresh})),
      group(field(item,'client','Organization or location',{max:100}),
        field(item,'art','Artwork',{options:artwork.map((key,i)=>[key,['Dental key','Sales key','Plant key','Code keypad'][i]]),onInput:refresh})),
      field(item,'summary','Short summary',{required:true,rows:3,max:360}),
      field(item,'tools','Tools and technologies',{max:160,placeholder:'Flutter · JavaScript · Oracle'}),
      node('h3','','Case study'),
      field(item,'intro','Introduction',{rows:3,max:700,placeholder:'Defaults to the short summary'}),
      field(item,'details','Your contribution',{rows:5,max:3000,placeholder:'Describe the problem, your approach and what changed.'}),
      group(field(item,'result','Key figure',{max:20}),field(item,'outcome','What it means',{max:300})),
      group(field(item,'live','Project URL',{type:'url',max:500}),field(item,'liveLabel','Link label',{max:32,placeholder:'Visit project'})),
      field(item,'code','Source code URL',{type:'url',max:500}));
  }
  function makeItem(jobs) {
    const id=(jobs?'j-':'p-')+crypto.randomUUID().replaceAll('-','').slice(0,16);
    return jobs?{id,visible:true,company:'',role:'',start:'',timing:'current',end:'',lastDay:'',description:'',after:''}
      :{id,visible:true,art:'console',title:'',label:'',client:'',summary:'',tools:'',intro:'',details:'',result:'',outcome:'',live:'',liveLabel:'',code:''};
  }
  function collection(section,key,expanded) {
    const jobs=key==='jobs',name=jobs?'role':'project',items=draft[key];
    section.replaceChildren();
    const head=node('div','row list-head');
    const add=button('+ Add '+name,'secondary',()=>{
      const item=makeItem(jobs);
      items.unshift(item);changed();collection(section,key,item.id);
      section.querySelector('details input:not([type="checkbox"])').focus();
    });
    add.disabled=items.length>=(jobs?40:24);
    head.append(node('h2','',jobs?'Experience':'Projects'),add);
    section.append(head,node('p','hint','Shown in the order below. Turn off visibility to keep an item for later.'));
    if(!items.length)section.append(node('div','panel no-items','This section is hidden until you add a '+name+'.'));
    items.forEach((item,i)=>{
      const entry=node('details','panel entry');
      entry.dataset.id=item.id;entry.open=item.id===expanded;
      const summary=node('summary');
      const thumb=jobs?node('span','idx',String(i+1).padStart(2,'0')):node('img');
      if(!jobs){thumb.alt='';thumb.width=56;thumb.height=56;}
      const title=node('strong'),subtitle=node('span','hint');
      title.dir=subtitle.dir='auto';
      const lines=node('div','entry-lines');lines.append(title,subtitle);
      const status=node('span','badge'),chevron=node('span','chevron','⌄');
      chevron.setAttribute('aria-hidden','true');
      summary.append(thumb,lines,status,chevron);
      function refresh(){
        if(!jobs)thumb.src='/motion/'+item.art+'.webp';
        title.textContent=(jobs?item.company:item.title)||'New '+name;
        if(jobs){
          const format=value=>value?new Date(value+'-01T00:00:00Z').toLocaleString('en-US',{timeZone:'UTC',month:'short',year:'numeric'}):'';
          const period=item.timing==='starting'?'Starting '+format(item.start):
            format(item.start)+(item.timing==='ending'?(item.end?' – '+format(item.end):''):' – Present');
          subtitle.textContent=[item.role,item.start&&period].filter(Boolean).join(' · ')||'Add job details';
        } else subtitle.textContent=item.label||'Add project details';
        status.textContent=item.visible?'Visible':'Hidden';
        status.classList.toggle('off',!item.visible);
      }
      refresh();
      const box=node('div','entry-content');
      const actions=node('div','row edit-actions');
      const visible=node('input');visible.type='checkbox';visible.checked=item.visible;
      const check=node('label','toggle');check.append(visible,'Show on site');
      visible.onchange=()=>{item.visible=visible.checked;refresh();changed();};
      function move(step) {
        items.splice(i,1);items.splice(i+step,0,item);
        collection(section,key,item.id);changed();
        const target=section.querySelector('details[open] summary');
        target.focus();target.scrollIntoView({block:'nearest'});
      }
      const up=button('↑ Move up','minor',()=>move(-1));
      const down=button('↓ Move down','minor',()=>move(1));
      up.disabled=!i;down.disabled=i===items.length-1;
      const order=node('div','actions');order.append(up,down);actions.append(check,order);box.append(actions);
      if(jobs)jobFields(box,item,refresh);else projectFields(box,item,refresh);
      box.append(button('Remove '+name,'remove',()=>{
        if(!confirm('Remove “'+title.textContent+'” from this draft? Publish changes to remove it from the site.'))return;
        items.splice(i,1);changed();collection(section,key);
      }));
      entry.append(summary,box);section.append(entry);
    });
  }
  function draw() {
    fields.replaceChildren();
    for(const key of ['profile','jobs','projects']){
      const section=node('section');
      section.dataset.section=key;
      if(key==='profile')profile(section);
      else collection(section,key);
      fields.append(section);
    }
    show(view);changed();
  }
  discard.onclick=()=>{
    if(!confirm('Discard all unpublished profile, experience and project edits?'))return;
    draft=structuredClone(saved);draw();
  };
  async function send(kind,type,body,revision) {
    const response=await fetch('?change='+kind,{method:'POST',credentials:'same-origin',redirect:'error',
      headers:{'Content-Type':type,'X-Portfolio-Revision':String(revision)},body}).catch(()=>{
        throw Error('Connection interrupted. Check the live site, then sign in again in a new tab if your session expired.');
      });
    if(response.status===404||response.status===401)throw Error('Session expired. Sign in again in a new tab, then retry.');
    const data=await response.json().catch(()=>({}));
    if(!response.ok||!Number.isInteger(data.version))throw Error(data.error||'Could not confirm publication. Check the site and try again.');
    return data;
  }
  function validPDF(pdf){
    return !!pdf && /\.pdf$/i.test(pdf.name) && pdf.size>0 && pdf.size<=5242880;
  }
  function lock(active) {
    busy=active;fields.inert=active;
    file.disabled=active;upload.disabled=active||!validPDF(file.files[0]);
    publish.disabled=discard.disabled=active||!dirty;
    for(const b of views)b.disabled=active;
  }
  publish.onclick=async()=>{
    for(const input of fields.querySelectorAll('input,textarea,select')) {
      if(input.disabled)continue;
      if(input.required&&!input.value.trim()||!input.checkValidity()){
        show(input.closest('section').dataset.section);
        const parent=input.closest('details');
        if(parent)parent.open=true;
        if(input.required&&!input.value.trim())input.setCustomValidity('Please complete this field.');
        input.focus();input.reportValidity();
        message(notice,'Check the highlighted field.','error');return;
      }
    }
    lock(true);message(notice,'Publishing…');
    try {
      const result=await send('content','application/json',JSON.stringify(draft),version);
      aboutDisplay=result.aboutDisplay;
      saved=result.content;draft=structuredClone(saved);version=result.version;
      const open=[...document.querySelectorAll('.entry[open]')].map(item=>item.dataset.id);
      draw();
      for(const item of document.querySelectorAll('.entry'))item.open=open.includes(item.dataset.id);
      message(notice,'Published. Your portfolio is up to date.','success');
      if(view==='cv')$('#savebar').hidden=true;
    } catch(e){message(notice,e.message,'error');}
    finally {lock(false);}
  };
  function currentPDF(){
    $('#current-file').href='/profile/Imad_Salamah_CV.pdf'+(cvVersion?'?v='+cvVersion:'');
    $('#file-info').textContent=cvSize?'Published PDF · '+Math.ceil(cvSize/1024)+' KB':'Original portfolio PDF';
  }
  file.onchange=()=>{
    const pdf=file.files[0];
    upload.disabled=true;message(uploadNotice,'');
    if(!pdf)return;
    if(!validPDF(pdf)){
      message(uploadNotice,'Choose a non-empty PDF up to 5 MB.','error');return;
    }
    upload.disabled=false;
  };
  upload.onclick=async()=>{
    const pdf=file.files[0];
    if(!pdf||!confirm('Publish “'+pdf.name+'” as your public CV and replace the current PDF?'))return;
    lock(true);message(uploadNotice,'Uploading…');
    try {
      const result=await send('cv','application/pdf',pdf,cvVersion);
      cvSize=result.size;cvVersion=result.version;
      file.value='';currentPDF();
      message(uploadNotice,'Published. Both CV links now use this PDF.','success');
    } catch(e){message(uploadNotice,e.message,'error');}
    finally {lock(false);}
  };
  currentPDF();draw();
})();
