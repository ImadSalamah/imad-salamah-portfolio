import {defaults,validateContent,type Content,type Published} from '../app/content';
import {aboutText} from '../app/experience';
import {prepareDb} from './database';
import {deny} from './auth';

export async function published(db:D1Database):Promise<Published> {
  await prepareDb(db);
  const row=await db.prepare('SELECT version, payload, cv_version, cv_size FROM portfolio_content WHERE id=1')
    .first<{version:number;payload:string|null;cv_version:number;cv_size:number}>();
  if(!row)throw Error('Missing portfolio settings');
  return {version:row.version,content:row.payload?validateContent(JSON.parse(row.payload)):defaults,
    cvVersion:row.cv_version,cvSize:row.cv_size};
}
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex'};
const error=(message:string,status=400)=>Response.json({error:message},{status,headers});
const conflict=()=>error('A newer version was published. Reload before editing again.',409);
const maxPDF=5*1024*1024;
const maxContent=256*1024;

async function readBytes(request:Request,limit:number) {
  if(!request.body||Number(request.headers.get('content-length'))>limit)return;
  const reader=request.body.getReader();
  const chunks:Uint8Array[]=[];
  let size=0;
  for(;;) {
    const {value,done}=await reader.read();
    if(done)break;
    size+=value.byteLength;
    if(size>limit){await reader.cancel();return;}
    chunks.push(value);
  }
  const all=new Uint8Array(size);
  let offset=0;
  for(const value of chunks){all.set(value,offset);offset+=value.length;}
  return all;
}

// Only called after the dashboard's owner-session check. Use separate revisions
// so publishing a PDF never overwrites an unfinished edit to the profile.
export async function update(r:Request,db:D1Database,kind:string) {
  const url=new URL(r.url);
  const revision=r.headers.get('X-Portfolio-Revision');
  if(r.method!=='POST'||r.headers.get('origin')!==url.origin||
     r.headers.get('sec-fetch-site')!=='same-origin'||!revision||!/^\d{1,12}$/.test(revision))return deny();
  const v=Number(revision);
  const type=r.headers.get('content-type')?.split(';')[0];
  if(kind==='content'&&type==='application/json') {
    const bytes=await readBytes(r,maxContent);
    if(!bytes)return error('Portfolio content is too large.',413);
    let content:Content;
    try{content=validateContent(JSON.parse(new TextDecoder().decode(bytes)));}
    catch(e){return error(e instanceof SyntaxError?'Invalid content.':(e as Error).message);}
    const result=await db.prepare('UPDATE portfolio_content SET payload=?,version=version+1 WHERE id=1 AND version=?')
      .bind(JSON.stringify(content),v).run();
    if(result.meta.changes!==1)return conflict();
    return Response.json({version:v+1,content,aboutDisplay:aboutText(content)},{headers});
  }
  if(kind!=='cv'||type!=='application/pdf')return deny();
  const bytes=await readBytes(r,maxPDF);
  if(!bytes)return error('Choose a PDF up to 5 MB.',413);
  const decode=new TextDecoder('latin1');
  const head=decode.decode(bytes.subarray(0,12)),tail=decode.decode(bytes.subarray(-4096));
  if(!/^%PDF-(1\.\d|2\.0)\s/.test(head)||!tail.includes('startxref')||!/%{2}EOF\s*$/.test(tail))
    return error('The file does not look like a complete PDF. Please export it again.');
  // Keep each row well below D1's row limit. A single transactional batch
  // makes the change atomic and leaves the previous PDF intact on failure.
  const guard='EXISTS (SELECT 1 FROM portfolio_content WHERE id=1 AND cv_version=?)';
  const writes=[db.prepare('DELETE FROM portfolio_cv WHERE '+guard).bind(v)];
  const block=384*1024;
  for(let i=0;i<bytes.length;i+=block){
    const chunk=bytes.subarray(i,i+block);
    let binary='';
    for(let j=0;j<chunk.length;j+=8192)binary+=String.fromCharCode(...chunk.subarray(j,j+8192));
    writes.push(db.prepare('INSERT INTO portfolio_cv (part,data) SELECT ?,? WHERE '+guard)
      .bind(i/block,btoa(binary),v));
  }
  writes.push(db.prepare('UPDATE portfolio_content SET cv_size=?,cv_version=cv_version+1 WHERE id=1 AND cv_version=?').bind(bytes.length,v));
  const result=await db.batch(writes);
  if(result.at(-1)?.meta.changes!==1)return conflict();
  return Response.json({version:v+1,size:bytes.length},{headers});
}

export async function pdf(r:Request,db:D1Database,assets:Fetcher) {
  await prepareDb(db);
  const {results}=await db.prepare('SELECT data FROM portfolio_cv ORDER BY part').all<{data:string}>();
  if(!results.length)return assets.fetch(r);
  const chunks=results.map(row=>{
    const data=atob(row.data);
    const part=new Uint8Array(data.length);
    for(let i=0;i<data.length;i++)part[i]=data.charCodeAt(i);
    return part;
  });
  const file=new Blob(chunks,{type:'application/pdf'});
  return new Response(r.method==='HEAD'?null:file,{headers:{
    ...headers,'Content-Type':'application/pdf','Content-Length':String(file.size),
    'Content-Disposition':'inline; filename="Imad_Salamah_CV.pdf"',
    'Referrer-Policy':'no-referrer','X-Frame-Options':'SAMEORIGIN'
  }});
}
