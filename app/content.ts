import {defaultSkills,skillIcons} from './skills';
export type Job = {
  id:string; visible:boolean; company:string; role:string; start:string;
  timing:'starting'|'current'|'ending'; end:string; lastDay:string;
  description:string; after:string;
};
export const artwork = ['clinic','retail','nursery','console'] as const;
export type Project = {
  id:string; visible:boolean; art:typeof artwork[number]; label:string; title:string; client:string;
  summary:string; tools:string; intro:string; details:string; result:string; outcome:string;
  live:string; liveLabel:string; code:string;
};
export const statuses = ['Open to work','Open to collaboration','Employed','Not available','Hidden'];
export type Skill = typeof defaultSkills[number];
export type Certificate = {
  id:string; visible:boolean; title:string; issuer:string; dates:string; hours:string; note:string; file:string;
};
export type Content = {
  photo:string; degree:string; skills:Skill[]; certificates:Certificate[];
  status:string; headline:string; lead:string; about:string; jobs:Job[]; projects:Project[];
};
export type Published = {version:number;content:Content;cvVersion:number;cvSize:number};
export const skillNames = {
  cypress:'Cypress', pytest:'Pytest', postman:'Postman', jira:'Jira',
  flutter:'Flutter', javascript:'JavaScript', git:'Git', docker:'Docker',
  python:'Python', sql:'SQL', sheets:'Sheets', tableau:'Tableau'
};
export const isProjectKey = (s:string) => /^(clinic|retail|nursery|p-[a-f0-9]{16})$/.test(s);
const job = {visible:true,after:'',end:'',lastDay:'',description:''};
const project = {visible:true,result:'',outcome:'',live:'',liveLabel:'',code:''};
export const defaults:Content = {
  photo:'original', degree:'university', skills:defaultSkills,
  certificates:[
    {id:'asal-qa',title:'QA Engineering Training',issuer:'ASAL Technologies',dates:'Nov – Dec 2025',hours:'315 hours',note:'Practical training in manual testing, browser automation and API testing.',file:'asal-qa',visible:true},
    {id:'front-end',title:'Front-End Web Development',issuer:'Arab American University',dates:'Oct 2023',hours:'',note:'Responsive layouts with HTML5, CSS3, Bootstrap and JavaScript (ES6).',file:'front-end',visible:true},
    {id:'javascript',title:'Advanced JavaScript Bootcamp',issuer:'Gaza Sky Geeks',dates:'Aug 6–10, 2023',hours:'30 hours',note:'',file:'javascript',visible:true}
  ],
  status:'Open to work',headline:'Computer Systems Engineer',
  lead:'I test web apps and APIs. I also built the system my university’s dental clinic uses to track patient care.',
  about:'I’m a computer systems engineer from Jenin, Palestine. I led development of the dental clinic system at Arab American University and stayed on after launch to support the staff.\n\nAt ORAPEX and ASAL Technologies, I learned to turn requirements into test cases, reproduce bugs and test APIs. I used Cypress to automate browser tests and Postman to check API responses.\n\nAt The Giving Movement, I check sales and stock figures against the source data and automate daily and weekly reports for the merchandising team.',
  jobs:[
    {...job,id:'pla',company:'Palestinian Land Authority (PLA)',role:'Computer Engineer',
      start:'2027-01',timing:'starting'},
    {...job,id:'tgm',company:'The Giving Movement',role:'Merchandising AI Intern',
      start:'2026-10',timing:'ending',end:'2027-01',lastDay:'18',
      description:'I automate weekly reporting and daily sales updates in Google Sheets using Apps Script. I also build Tableau reports to track sales, stock and sell-through by store and product.',
      after:'I automated the weekly trade report and daily sales updates in Google Sheets using Apps Script. I also built Tableau reports to track sales, stock and sell-through by store and product.'},
    {...job,id:'aaup',company:'Arab American University',role:'Software Engineer, part-time',
      start:'2025-12',end:'2026-04',timing:'ending',description:'I kept the dental clinic system running on university servers and helped staff resolve issues.'},
    {...job,id:'asal',company:'ASAL Technologies',role:'QA Engineering Trainee',
      start:'2025-11',end:'2026-01',timing:'ending',description:'I turned requirements into test plans, automated browser checks in Cypress and tested APIs using Postman and Pytest.'},
    {...job,id:'orapex',company:'ORAPEX',role:'Manual QA Trainee',
      start:'2025-08',end:'2025-12',timing:'ending',description:'I wrote manual test cases and documented what I expected, what actually happened and how to reproduce each bug.'}
  ],
  projects:[
    {...project,id:'clinic',art:'clinic',label:'Clinic',title:'Dental Clinic System',client:'Arab American University',
      summary:'At Arab American University, I led development of an app that brings patient records, dental charts and treatment history together.',
      tools:'Flutter · JavaScript · Oracle',
      intro:'At a follow-up visit, staff need to know what happened last time. The app puts the patient’s chart and treatment history together, so the team can pick up where it left off.',
      details:'I led development of the Flutter app, API and database. I set up permissions for each role and checked that the API returned the right records. After launch, I maintained the system on the university’s servers.',
      result:'50–70%',outcome:'Estimated reduction in time spent on routine clinic tasks after launch.'},
    {...project,id:'retail',art:'retail',label:'Retail',title:'Retail Reporting',client:'The Giving Movement',
      summary:'I automated daily and weekly trade reports so the merchandising team could compare sales, targets and stock across stores and online.',
      tools:'Google Apps Script · Sheets · Tableau',
      intro:'When a style sells less than expected, the first question is whether it was in stock. Sales, targets and inventory came from separate sources.',
      details:'I used Apps Script to bring the data into Google Sheets, check that the sources were up to date and compare sales with the previous week and last year. The team could narrow the report to a category, style or colour and check which sizes were available.\n\nI also built Tableau reports to identify slow sellers and products that were in stock but had no sales.'},
    {...project,id:'nursery',art:'nursery',label:'Nursery',title:'Yasmeen Al-Sham Nursery',client:'Aqqaba, Tubas · Palestine',
      summary:'Customers at this nursery in Aqqaba order on WhatsApp. I built an Arabic shop that turns their cart into a single message.',
      tools:'JavaScript · Cloudflare Workers · D1',
      intro:'A customer might want several kinds of seedlings and a different quantity of each. I wanted them to be able to send that order without typing out the whole list.',
      details:'I built the right-to-left catalogue and cart. Customers review the plants, supplies and quantities before sending a WhatsApp message. The nursery team manages orders and accounts from a separate dashboard.',
      live:'https://yasmeen-alsham-aqqaba.eamdasalamah.chatgpt.site/',liveLabel:'Visit store',code:'https://github.com/ImadSalamah/yasmeen-alsham'}
  ]
};

export const escapeText = (s:string) => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const invalid = (msg:string):never => {throw new Error(msg)};
function record(input:unknown) {
  if(!input || typeof input!=='object'||Array.isArray(input))invalid('Invalid content.');
  return input as Record<string,unknown>;
}
function field(input:unknown,label:string,limit:number,required=false) {
  if(typeof input!=='string')return invalid('Invalid '+label+'.');
  const value=input.trim();
  if(required&&!value)invalid('Please enter '+label+'.');
  if(value.length>limit || /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(value))invalid('Check '+label+' (maximum '+limit+' characters).');
  return value;
}
function link(input:unknown) {
  const url=field(input,'project link',500);
  if(!url)return '';
  let dest:URL;
  try {dest=new URL(url)}catch{return invalid('Enter a full HTTPS project link.')}
  if(dest.protocol!=='https:'||dest.username||dest.password||!/^https:\/\//i.test(url))
    invalid('Use an HTTPS link without login details.');
  // Keep the validated spelling. Percent-encoding non-ASCII text can
  // otherwise push a previously accepted link past the limit on reload.
  return url;
}
function month(input:unknown) {
  const value=field(input,'month',7,true);
  if(!/^(19|20|21)\d\d-(0[1-9]|1[012])$/.test(value))invalid('Use a valid month in YYYY-MM format.');
  return value;
}
function visible(input:unknown) {
  if(typeof input!=='boolean')return invalid('Invalid visibility.');
  return input;
}
export const isSkillKey=(id:string)=>Object.hasOwn(skillNames,id)||/^s-[a-f0-9]{16}$/.test(id);
export const uploaded=(id:string)=>/^[0-9a-f]{32}\.(?:webp|png|jpg|pdf)$/.test(id);
export function filesOf(content:Content,visibleOnly=false){
  return [...new Set([content.photo,content.degree,...content.certificates.filter(c=>!visibleOnly||c.visible).map(c=>c.file)].filter(uploaded))];
}
export function filePath(id:string){
  return uploaded(id)?'/media/'+id:id==='original'?'profile/imad-salamah.jpg':'certificates/'+id+'.png';
}
function fileRef(v:unknown,photo=false){
  const id=field(v,'file',42);
  if(!id || (photo?id==='original':['asal-qa','front-end','javascript'].includes(id)))return id;
  if(!uploaded(id)||(photo&&id.endsWith('.pdf')))invalid('Choose a supported file.');
  return id;
}
export function validateContent(value:unknown):Content {
  const raw=record(value);
  const status=field(raw.status,'availability',32,true);
  if(!statuses.includes(status))invalid('Select an availability option.');
  const ids=new Set<string>();
  function id(input:unknown,project:boolean) {
    const key=field(input,'item ID',22,true);
    if(ids.has(key)||!(project?isProjectKey(key):/^(pla|tgm|aaup|asal|orapex|j-[a-f0-9]{16})$/.test(key)))invalid('Invalid or duplicate item.');
    ids.add(key);
    return key;
  }
  if(!Array.isArray(raw.jobs)||!Array.isArray(raw.projects)||raw.jobs.length>40||raw.projects.length>24)
    return invalid('Use up to 40 roles and 24 projects.');
  const jobs=raw.jobs.map((item:unknown):Job=>{
    const j=record(item),start=month(j.start),timing=j.timing;
    if(timing!=='starting'&&timing!=='current'&&timing!=='ending')return invalid('Select the employment dates.');
    const end=timing==='ending'?month(j.end):'';
    const lastDay=end?field(j.lastDay,'last day',2):'';
    if(end && end<start)invalid('A role cannot end before it starts.');
    if(lastDay&&(!/^(0?[1-9]|[12]\d|3[01])$/.test(lastDay)||Number(lastDay)>new Date(Date.UTC(+end.slice(0,4),+end.slice(5),0)).getUTCDate()))
      invalid('Check the last day of the job for this month.');
    return {id:id(j.id,false),visible:visible(j.visible),company:field(j.company,'employer',100,true),
      role:field(j.role,'job title',100,true),start,timing,end,lastDay,description:field(j.description,'job description',1300),
      after:end?field(j.after,'completed role description',1300):''};
  });
  const projects=raw.projects.map((item:unknown):Project=>{
    const p=record(item),art=artwork.find(a=>a===p.art);
    if(!art)return invalid('Choose project artwork.');
    return {id:id(p.id,true),visible:visible(p.visible),art,label:field(p.label,'tab name',18,true),
      title:field(p.title,'project title',70,true),client:field(p.client,'organization',100),
      summary:field(p.summary,'project summary',360,true),tools:field(p.tools,'tools',160),
      intro:field(p.intro,'case study introduction',700),details:field(p.details,'project details',3000),
      result:field(p.result,'result',20),outcome:field(p.outcome,'outcome',300),
      live:link(p.live),liveLabel:field(p.liveLabel,'link text',32),code:link(p.code)};
  });
  // Existing publications predate the media and skill fields.
  const rawSkills=raw.skills===undefined?defaults.skills:raw.skills;
  const rawCerts=raw.certificates===undefined?defaults.certificates:raw.certificates;
  if(!Array.isArray(rawSkills)||!Array.isArray(rawCerts)||rawSkills.length>36||rawCerts.length>40)
    return invalid('Use up to 36 skills and 40 certificates.');
  const skillIds=new Set<string>(),certIds=new Set<string>();
  const skills=rawSkills.map((item:unknown):Skill=>{
    const s=record(item),id=field(s.id,'skill ID',20,true),icon=field(s.icon,'icon',24,true);
    if(!isSkillKey(id)||skillIds.has(id)||!Object.hasOwn(skillIcons,icon))invalid('Choose a valid skill and icon.');
    skillIds.add(id);
    return {id,name:field(s.name,'skill name',24,true),icon,use:field(s.use,'skill area',70),
      note:field(s.note,'skill explanation',650),visible:visible(s.visible)};
  });
  const certificates=rawCerts.map((item:unknown):Certificate=>{
    const c=record(item),id=field(c.id,'certificate ID',20,true);
    if(!/^(asal-qa|front-end|javascript|c-[a-f0-9]{16})$/.test(id)||certIds.has(id))invalid('Invalid or duplicate certificate.');
    certIds.add(id);
    return {id,title:field(c.title,'course title',125,true),issuer:field(c.issuer,'issuer',100,true),
      dates:field(c.dates,'course dates',45),hours:field(c.hours,'duration',40),note:field(c.note,'course details',600),
      file:fileRef(c.file),visible:visible(c.visible)};
  });
  const photo=raw.photo===undefined?defaults.photo:fileRef(raw.photo,true);
  const degree=raw.degree===undefined?defaults.degree:field(raw.degree,'degree file',42);
  if(degree&&degree!=='university'&&!uploaded(degree))invalid('Choose a valid university certificate.');
  return {photo,degree,skills,certificates,status,headline:field(raw.headline,'headline',64,true),lead:field(raw.lead,'intro',300,true),
    about:field(raw.about,'About me',2400,true),jobs,projects};
}
