import {defaults,validateContent,type Content,type Published} from '../app/content';
import {aboutText} from '../app/experience';
import {snapshot,attach,checkFiles,conflict,reject as error,parts,validPDF,stage,download,history,revision as lookupRevision,restore} from './versions';
import template from '../app/portfolio.html?raw';
import {renderExperience} from '../app/experience';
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
  if(kind==='media') {
    const file=await readBytes(r,maxPDF);
    if(!file)return error('Choose a file of up to 5 MB.',413);
    return stage(db,file,type||'');
  }
  if(['content','preview','history','restore'].includes(kind)&&type==='application/json') {
    const bytes=await readBytes(r,maxContent);
    if(!bytes)return error('Portfolio content is too large.',413);
    let content:Content;
    try{
      const value=JSON.parse(new TextDecoder().decode(bytes));
      if(kind==='history')return history(db,Number.isSafeInteger(value?.before)?value.before:0);
      if(kind==='restore'||(kind==='preview'&&value?.historyId)){
        const row=await lookupRevision(db,value?.historyId);
        if(!row)return error('This version is not available.',404);
        if(kind==='restore')return restore(db,row,v,value.cvVersion);
        content=validateContent(JSON.parse(row.payload));
      }else content=validateContent(value);
    }
    catch(e){return error(e instanceof SyntaxError?'Invalid content.':(e as Error).message);}
    if(kind==='preview'){
      const shell=template.replaceAll('__SITE_ORIGIN__',url.origin).replace('__DEGREE_ACTION__',PUBLIC_DEGREE_LINK)
        .replace('<!--owner-tools-->','').replace('<html lang="en">','<html lang="en" data-preview="true">');
      return Response.json({html:renderExperience(shell,new Date(),content)},{headers});
    }
    if(!await checkFiles(db,content))return error('An upload expired. Please select that file again.',409);
    const result=await db.batch([
      ...snapshot(db,'Portfolio update','version=?',[v]),...attach(db,content,v),
      db.prepare('UPDATE portfolio_content SET payload=?,version=version+1 WHERE id=1 AND version=?')
        .bind(JSON.stringify(content),v)
    ]);
    if(result.at(-1)?.meta.changes!==1)return conflict();
    return Response.json({version:v+1,content,aboutDisplay:aboutText(content)},{headers});
  }
  if(kind!=='cv'||type!=='application/pdf')return deny();
  const bytes=await readBytes(r,maxPDF);
  if(!bytes)return error('Choose a PDF up to 5 MB.',413);
  if(!validPDF(bytes))return error('The file does not look like a complete PDF. Please export it again.');
  const guard='EXISTS (SELECT 1 FROM portfolio_content WHERE id=1 AND cv_version=?)';
  const writes=[
    ...snapshot(db,'CV upload','cv_version=?',[v]),
    db.prepare('DELETE FROM portfolio_cv WHERE '+guard).bind(v),
    ...parts(bytes).map((data,i)=>db.prepare('INSERT INTO portfolio_cv (part,data) SELECT ?,? WHERE '+guard).bind(i,data,v))
  ];
  writes.push(db.prepare('UPDATE portfolio_content SET cv_size=?,cv_version=cv_version+1 WHERE id=1 AND cv_version=?').bind(bytes.length,v));
  const result=await db.batch(writes);
  if(result.at(-1)?.meta.changes!==1)return conflict();
  return Response.json({version:v+1,size:bytes.length},{headers});
}

export async function pdf(r:Request,db:D1Database,assets:Fetcher) {
  await prepareDb(db);
  const {results}=await db.prepare('SELECT data FROM portfolio_cv ORDER BY part').all<{data:string}>();
  if(!results.length)return assets.fetch(r);
  return download(r,results,'application/pdf','Imad_Salamah_CV.pdf');
}
