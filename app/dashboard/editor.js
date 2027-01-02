(() => {
  'use strict';
  const nonce=document.currentScript.nonce;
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
    if(dirty||busy||file.files.length){event.preventDefault();event.returnValue=true;}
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
    schedulePreview();
    message(notice,dirty?'Unpublished changes':'Up to date');
  }
  function show(name) {
    if(view!==name&&historyId)closePreview();
    view=name;
    for(const b of views) b.setAttribute('aria-pressed',String(b.dataset.view===name));
    for(const panel of fields.children)panel.hidden=panel.dataset.section!==name;
    $('#cv').hidden=name!=='cv';
    $('#savebar').hidden=['cv','history','alerts'].includes(name)&&!dirty;
    $('#versions').hidden=name!=='history';
    $('#alerts').hidden=name!=='alerts';
    if(name==='history'){$('#history-success').textContent='';listVersions();}
    if(name==='alerts')mail('status');
    section=anchors[view]||'top';
    if(!viewer.hidden&&!historyId)schedulePreview(true);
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
      fileField(draft,true),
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
  function makeItem(key) {
    const jobs=key==='jobs';
    const id=(jobs?'j-':'p-')+crypto.randomUUID().replaceAll('-','').slice(0,16);
    if(key==='skills')return {id:'s-'+id.slice(2),visible:true,name:'',use:'',icon:'code',note:''};
    if(key==='certificates')return {id:'c-'+id.slice(2),visible:true,title:'',issuer:'',dates:'',hours:'',note:'',file:''};
    return jobs?{id,visible:true,company:'',role:'',start:'',timing:'current',end:'',lastDay:'',description:'',after:''}
      :{id,visible:true,art:'console',title:'',label:'',client:'',summary:'',tools:'',intro:'',details:'',result:'',outcome:'',live:'',liveLabel:'',code:''};
  }
  function collection(section,key,expanded) {
    const jobs=key==='jobs',projects=key==='projects',skills=key==='skills';
    const name={jobs:'role',projects:'project',skills:'skill',certificates:'certificate'}[key],items=draft[key];
    section.replaceChildren();
    const head=node('div','row list-head');
    const add=button('+ Add '+name,'secondary',()=>{
      const item=makeItem(key);
      items.unshift(item);changed();collection(section,key,item.id);
      section.querySelector('details[open] input[type=text]').focus();
    });
    add.disabled=items.length>=({jobs:40,projects:24,skills:36,certificates:40})[key];
    if(key==='certificates'){
      const card=node('div','panel degree-entry');
      card.append(node('h2','','University degree'),node('p','hint','Arab American University · Shown under Education'),
        fileField(draft,false,true));
      section.append(card);
    }
    head.append(node('h2','',({jobs:'Experience',projects:'Projects',skills:'Skills',certificates:'Training'})[key]),add);
    section.append(head,node('p','hint','Shown in the order below. Turn off visibility to keep an item for later.'));
    if(!items.length)section.append(node('div','panel no-items','This section is hidden until you add a '+name+'.'));
    items.forEach((item,i)=>{
      const entry=node('details','panel entry');
      entry.dataset.id=item.id;entry.open=item.id===expanded;
      const summary=node('summary');
      const thumb=!projects?node('span','idx',String(i+1).padStart(2,'0')):node('img');
      if(projects){thumb.alt='';thumb.width=56;thumb.height=56;}
      const title=node('strong'),subtitle=node('span','hint');
      title.dir=subtitle.dir='auto';
      const lines=node('div','entry-lines');lines.append(title,subtitle);
      const status=node('span','badge'),chevron=node('span','chevron','⌄');
      chevron.setAttribute('aria-hidden','true');
      summary.append(thumb,lines,status,chevron);
      function refresh(){
        if(projects)thumb.src='/motion/'+item.art+'.webp';
        title.textContent=(jobs?item.company:skills?item.name:item.title)||'New '+name;
        if(jobs){
          const format=value=>value?new Date(value+'-01T00:00:00Z').toLocaleString('en-US',{timeZone:'UTC',month:'short',year:'numeric'}):'';
          const period=item.timing==='starting'?'Starting '+format(item.start):
            format(item.start)+(item.timing==='ending'?(item.end?' – '+format(item.end):''):' – Present');
          subtitle.textContent=[item.role,item.start&&period].filter(Boolean).join(' · ')||'Add job details';
        } else if(skills)subtitle.textContent=item.use||'Skill key';
        else if(!projects)subtitle.textContent=[item.issuer,item.dates].filter(Boolean).join(' · ')||'Add course details';
        else subtitle.textContent=item.label||'Add project details';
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
      if(jobs)jobFields(box,item,refresh);
      else if(projects)projectFields(box,item,refresh);
      else if(skills)box.append(
        group(field(item,'name','Skill name',{required:true,max:24,onInput:refresh}),field(item,'icon','Key icon',{options:initial.icons.map(k=>[k,k.charAt(0).toUpperCase()+k.slice(1)])})),
        field(item,'use','Where you use it',{max:70,onInput:refresh}),
        field(item,'note','Example or description',{rows:3,max:650}));
      else box.append(
        field(item,'title','Course title',{required:true,max:125,onInput:refresh}),
        field(item,'issuer','Issuer',{required:true,max:100,onInput:refresh}),
        group(field(item,'dates','Date or period',{placeholder:'Jan 2027',max:45,onInput:refresh}),
          field(item,'hours','Duration',{placeholder:'40 hours',max:40})),
        field(item,'note','Course details',{rows:3,max:600}),fileField(item,false));
      box.append(button('Remove '+name,'remove',()=>{
        if(!confirm('Remove “'+title.textContent+'” from this draft? Publish changes to remove it from the site.'))return;
        items.splice(i,1);changed();collection(section,key);
      }));
      entry.append(summary,box);section.append(entry);
    });
  }
  function draw() {
    fields.replaceChildren();
    for(const key of ['profile','jobs','projects','skills','certificates']){
      const section=node('section');
      section.dataset.section=key;
      if(key==='profile')profile(section);
      else collection(section,key);
      fields.append(section);
    }
    show(view);changed();
  }
  discard.onclick=()=>{
    if(!confirm('Discard all unpublished portfolio edits, including changes to images and certificates?'))return;
    draft=structuredClone(saved);draw();
  };
  async function send(kind,type,body,revision=version) {
    const response=await fetch('?change='+kind,{method:'POST',credentials:'same-origin',redirect:'error',
      headers:{'Content-Type':type,'X-Portfolio-Revision':String(revision)},body}).catch(()=>{
        throw Error('Connection interrupted. Check the live site, then sign in again in a new tab if your session expired.');
      });
    if((response.status===404&&!response.headers.get('content-type')?.includes('application/json'))||response.status===401)throw Error('Session expired. Sign in again in a new tab, then retry.');
    const data=await response.json().catch(()=>({}));
    if(!response.ok||data.error||(['restore','content','cv'].includes(kind)&&!Number.isInteger(data.version)))throw Error(data.error||'Could not confirm publication. Check the site and try again.');
    return data;
  }
  function validPDF(pdf){
    return !!pdf && /\.pdf$/i.test(pdf.name) && pdf.size>0 && pdf.size<=5242880;
  }
  function lock(active) {
    busy=active;fields.inert=active;$('#versions').inert=active;
    file.disabled=$('#clear-pdf').disabled=active;upload.disabled=active||!validPDF(file.files[0]);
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
      if(['cv','history','alerts'].includes(view))$('#savebar').hidden=true;
    } catch(e){message(notice,e.message,'error');}
    finally {lock(false);}
  };
  function currentPDF(){
    $('#current-file').href='/profile/Imad_Salamah_CV.pdf'+(cvVersion?'?v='+cvVersion:'');
    $('#file-info').textContent=cvSize?'Published PDF · '+Math.ceil(cvSize/1024)+' KB':'Original portfolio PDF';
  }
  let selectedURL='';
  const selectedPDF=$('#selected-pdf'),clearPDF=$('#clear-pdf');
  function resetPDF(){
    if(selectedURL)URL.revokeObjectURL(selectedURL);
    selectedURL='';selectedPDF.removeAttribute('href');
    selectedPDF.hidden=clearPDF.hidden=upload.disabled=true;
    message(uploadNotice,'');
  }
  clearPDF.onclick=()=>{file.value='';resetPDF();};
  file.onchange=()=>{
    const pdf=file.files[0];
    resetPDF();
    if(!pdf)return;
    if(!validPDF(pdf)){
      file.value='';message(uploadNotice,'Choose a non-empty PDF up to 5 MB.','error');return;
    }
    selectedURL=URL.createObjectURL(new Blob([pdf],{type:'application/pdf'}));
    selectedPDF.href=selectedURL;
    selectedPDF.hidden=clearPDF.hidden=upload.disabled=false;
  };
  upload.onclick=async()=>{
    const pdf=file.files[0];
    if(!pdf||!confirm('Publish “'+pdf.name+'” as your public CV and replace the current PDF?'))return;
    lock(true);message(uploadNotice,'Uploading…');
    try {
      const result=await send('cv','application/pdf',pdf,cvVersion);
      cvSize=result.size;cvVersion=result.version;
      file.value='';resetPDF();currentPDF();
      message(uploadNotice,'Published. Both CV links now use this PDF.','success');
    } catch(e){message(uploadNotice,e.message,'error');}
    finally {lock(false);}
  };
  function fileField(item,photo,degree=false){
    const key=photo?'photo':degree?'degree':'file';
    const original=photo?'original':degree?'university':['asal-qa','front-end','javascript'].includes(item.id)?item.id:'';
    const box=node('div','media-box');
    const display=node('div','media-current');
    const controls=node('div','media-controls');
    const chooser=node('label','field',photo?'Profile photo':degree?'University certificate':'Certificate file');
    const input=node('input');
    const imageTypes=['image/jpeg','image/png','image/webp'];
    const allowed=photo?imageTypes:[...imageTypes,'application/pdf'];
    input.type='file';input.accept=allowed.join(',');
    chooser.append(input);
    const status=node('p','notice');status.setAttribute('role','status');
    function updated(){
      refresh();changed();
      if(photo)focusDraft('about');
      if(degree)focusDraft('education');
    }
    const clear=button(photo?'Remove photo':degree?'Remove degree file':'Remove file','minor',()=>{item[key]='';input.value='';updated();});
    const revert=button('Use original','minor',()=>{item[key]=original;input.value='';updated();});
    function refresh(){
      const id=item[key];
      clear.hidden=!id;
      revert.hidden=!original||id===original;
      display.replaceChildren();message(status,'');
      if(!id){display.textContent=photo?'No photo':'No file';return;}
      const url=id==='original'?'/profile/imad-salamah.jpg':id.includes('.')?'/media/'+id:'/certificates/'+id+'.png';
      const link=node('a');
      link.href=url;link.target='_blank';link.rel='noopener';link.setAttribute('aria-label',photo?'View photo':'View file');
      if(url.endsWith('.pdf'))link.textContent='View PDF ↗';
      else {const img=node('img',photo?'headshot':'scan');img.src=url;img.alt=photo?'Profile photo':degree?'University degree':'Certificate';link.append(img);}
      display.append(link);
    }
    input.onchange=async()=>{
      const selected=input.files[0];
      if(!selected)return;
      if(!allowed.includes(selected.type)||selected.size>5242880||!selected.size){
        input.value='';message(status,'Choose a supported file up to 5 MB.','error');return;
      }
      lock(true);message(status,'Preparing file…');
      try{
        if(imageTypes.includes(selected.type)){
          const img=new Image(),src=URL.createObjectURL(selected);
          try{
            img.src=src;await img.decode();
            if(img.naturalWidth*img.naturalHeight>50000000)throw Error('Large image');
          }catch{throw Error('Choose a readable image up to 50 megapixels.');}
          finally{URL.revokeObjectURL(src);}
        }
        const result=await send('media',selected.type,selected);
        item[key]=result.file;updated();
        message(status,'Ready to preview. Publish changes to show this file.','success');
      }catch(e){message(status,e.message,'error');}
      finally{input.value='';lock(false);}
    };
    const row=node('div','actions');row.append(clear,revert);
    controls.append(chooser,node('p','hint',photo?'JPG, PNG or WebP · up to 5 MB. Shown as a square.':'JPG, PNG, WebP or PDF · up to 5 MB. Share only public certificates.'),row,status);
    box.append(display,controls);refresh();return box;
  }

  const viewer=$('#viewer'),frame=viewer.querySelector('iframe');
  const pvStatus=$('#preview-status'),switches=[...document.querySelectorAll('.preview-switch')];
  let historyId=0,timer=0,renderId=0,previewFocus=null;
  const anchors={profile:'top',jobs:'experience',projects:'work',skills:'skills',certificates:'training'};
  let section=anchors[view]||'top',jumpPending=false;
  const narrow=matchMedia('(max-width: 1100px)');
  const siblings=document.querySelectorAll('body > header, #editor > :not(.edit-layout), .edit-layout > :not(#viewer)');
  function syncModal(){
    const modal=!viewer.hidden&&(narrow.matches||document.body.classList.contains('expanded'));
    for(const el of siblings)el.inert=modal;
    if(modal){
      viewer.setAttribute('role','dialog');viewer.setAttribute('aria-modal','true');
    }else{
      viewer.removeAttribute('role');viewer.removeAttribute('aria-modal');
    }
  }
  narrow.addEventListener('change',syncModal);
  function closePreview(){
    ++renderId;clearTimeout(timer);
    historyId=0;jumpPending=false;viewer.hidden=true;frame.onload=null;frame.removeAttribute('srcdoc');syncModal();
    document.body.classList.remove('with-preview','expanded');
    for(const b of switches)b.setAttribute('aria-pressed','false');
    $('#expand').textContent='Expand';$('#expand').setAttribute('aria-pressed','false');
    if(previewFocus?.isConnected)previewFocus.focus({preventScroll:true});
  }
  function schedulePreview(jump=false){
    if(viewer.hidden||historyId)return;
    clearTimeout(timer);++renderId;
    if(jump){section=anchors[view]||'top';jumpPending=true;}
    frame.inert=true;
    message(pvStatus,'Updating…');
    timer=setTimeout(()=>renderFrame(jumpPending),jump?0:390);
  }
  async function renderFrame(jump){
    frame.inert=true;
    const seq=++renderId;
    const previous=frame.contentWindow?.scrollY||0;
    message(pvStatus,'Updating…');
    try {
      const result=await send('preview','application/json',JSON.stringify(historyId?{historyId}:draft));
      if(seq!==renderId)return;
      frame.onload=async()=>{
        if(seq!==renderId)return;
        const doc=frame.contentDocument;
        await doc.fonts.ready;
        if(seq!==renderId)return;
        requestAnimationFrame(()=>{
          if(seq!==renderId)return;
          const target=doc.getElementById(section);
          const y=jump?(target?target.getBoundingClientRect().top+frame.contentWindow.scrollY:0):previous;
          frame.contentWindow.scrollTo({top:y,behavior:'instant'});
          jumpPending=false;frame.inert=false;
          doc.addEventListener('keydown',e=>{
            if(e.key==='Escape'&&!doc.querySelector('dialog[open], .is-open'))closePreview();
          });
          message(pvStatus,historyId?'Archived portfolio · Read only':'Private preview · No analytics or messages');
        });
      };
      // The server returns the same escaped template as the public page.
      // Only the editor nonce allows the template's initialization scripts.
      frame.srcdoc=result.html.replaceAll('<script','<script nonce="'+nonce+'"')
        .replace(/ style="--key-index:\d+"/g,'')
        .replace(/(src|href)="(fonts|profile|motion|certificates)\//g,'$1="/$2/')
        .replace(/(src|href)="(app.js|style.css|mark.svg)"/g,'$1="/$2"');
    }catch(e){
      if(seq!==renderId)return;
      message(pvStatus,'Preview paused. '+e.message,'error');
    }
  }
  function openPreview(id=0){
    previewFocus=document.activeElement;
    clearTimeout(timer);historyId=id;
    if(id)section='top';else if(!['profile','certificates'].includes(view))section=anchors[view]||'top';
    viewer.hidden=false;
    document.body.classList.add('with-preview');
    $('#preview-title').textContent=id?'Version #'+id:'Live preview';
    for(const b of switches)b.setAttribute('aria-pressed',String(!id));
    syncModal();
    if(narrow.matches)$('#close-view').focus();
    renderFrame(true);
  }
  for(const b of switches)b.onclick=()=>viewer.hidden||historyId?openPreview():closePreview();
  $('#close-view').onclick=closePreview;
  $('#phone').onclick=()=>{
    const phone=viewer.classList.toggle('phone');
    $('#phone').setAttribute('aria-pressed',String(phone));
    $('#phone').textContent=phone?'Full width':'Mobile';
  };
  $('#expand').onclick=()=>{
    const expanded=document.body.classList.toggle('expanded');
    syncModal();
    $('#expand').textContent=expanded?'Split view':'Expand';
    $('#expand').setAttribute('aria-pressed',String(expanded));
  };
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!viewer.hidden)closePreview();});
  function focusDraft(next){
    if(historyId)return;
    if(next!==section){section=next;jumpPending=true;}
  }
  fields.addEventListener('input',e=>{
    if(view==='certificates')focusDraft(e.target.closest('.degree-entry')?'education':'training');
    if(view==='profile')focusDraft(e.target.name==='about'||e.target.type==='file'?'about':'top');
  });

  const versionNotice=$('#version-notice'),older=$('#older'),list=$('#versions-list');
  let listId=0;
  async function listVersions(before=0){
    const id=++listId;
    if(!before)list.replaceChildren();
    older.hidden=true;message(versionNotice,'Loading versions…');
    try{
      const result=await send('history','application/json',JSON.stringify({before}));
      if(id!==listId)return;
      message(versionNotice,result.items.length?'':'The current site will be saved here when you next publish.');
      for(const row of result.items){
        const item=node('article','version');
        const time=new Date(row.savedAt*1000).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Hebron'});
        const info=node('div');
        info.append(node('h3','','#'+row.id+' · '+time),node('p','hint','Before '+row.reason.toLowerCase()+' · Palestine time'));
        const actions=node('div','actions');
        const cv=node('a','minor','View CV');
        cv.href='?archive='+row.id;cv.target='_blank';cv.rel='noopener';
        actions.append(cv,button('Preview','minor',()=>openPreview(row.id)),
          button('Restore','secondary',()=>restoreVersion(row.id)));
        item.append(info,actions);list.append(item);
      }
      older.hidden=!result.more;
      older.onclick=()=>listVersions(result.items.at(-1).id);
    }catch(e){message(versionNotice,e.message,'error');}
  }
  async function restoreVersion(id){
    if(busy)return;
    if(dirty||file.files.length){message(versionNotice,'Publish or discard your pending changes and clear any selected PDF before restoring.','error');return;}
    if(!confirm('Restore version #'+id+' to the public site, including its CV and images? The current version will be saved first.'))return;
    if(!viewer.hidden)closePreview();
    lock(true);
    try{
      const result=await send('restore','application/json',JSON.stringify({historyId:id,cvVersion}));
      version=result.version;cvVersion=result.cvVersion;cvSize=result.cvSize;
      saved=result.content;draft=structuredClone(saved);aboutDisplay=result.aboutDisplay||saved.about;
      currentPDF();draw();
      $('#history-success').textContent='Restored version #'+id+'. The previous version is saved below.';
    }catch(e){message(versionNotice,e.message,'error');}
    finally{lock(false);}
  }

  let mailEnabled=false;
  async function mail(action){
    const test=$('#test-mail'),toggle=$('#toggle-mail'),hint=$('#mail-notice');
    test.disabled=toggle.disabled=true;message(hint,action==='test'?'Requesting test email…':'');
    try{
      const info=await send('alerts&action='+action,'application/json','{}');
      mailEnabled=info.enabled;
      $('#recipient').textContent=info.recipient||'No recipient configured';
      $('#enabled').textContent=!info.enabled?'Off':info.attention?'Check delivery':'On';
      if(action==='test')message(hint,info.last,info.attention?'error':'success');
      else message(hint,'');
      $('#latest').textContent=info.last+(info.time?' · '+new Date(info.time*1000).toLocaleString():'');
      toggle.textContent=mailEnabled?'Pause alerts':'Enable alerts';
      test.disabled=!info.enabled;toggle.disabled=!info.recipient;
    }catch(e){
      message(hint,e.message,'error');
      if(mailEnabled)test.disabled=false;
      if($('#recipient').textContent)toggle.disabled=false;
    }
  }
  $('#test-mail').onclick=()=>mail('test');
  $('#toggle-mail').onclick=()=>mail(mailEnabled?'pause':'enable');

  currentPDF();draw();
})();
