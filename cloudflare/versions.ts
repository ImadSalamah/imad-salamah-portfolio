import {aboutText} from '../app/experience';
import {defaults,filesOf,uploaded,validateContent,type Content} from '../app/content';
import {deny} from './auth';

export const privateFile={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex','Referrer-Policy':'no-referrer','X-Frame-Options':'SAMEORIGIN'};
export const reject=(error:string,status=400)=>Response.json({error},{status,headers:privateFile});
export const conflict=()=>reject('A newer version was published. Reload before editing again.',409);
export const validPDF=(bytes:Uint8Array)=>{
  const decode=new TextDecoder('latin1');
  return /^%PDF-(1\.\d|2\.0)\s/.test(decode.decode(bytes.subarray(0,12))) &&
    /startxref\s+\d+\s+%%EOF\s*$/.test(decode.decode(bytes.subarray(-4096)));
};

export function parts(bytes:Uint8Array) {
  const chunks:string[]=[],block=384*1024;
  for(let i=0;i<bytes.length;i+=block){
    const chunk=bytes.subarray(i,i+block);
    let binary='';
    for(let j=0;j<chunk.length;j+=8192)binary+=String.fromCharCode(...chunk.subarray(j,j+8192));
    chunks.push(btoa(binary));
  }
  return chunks;
}
export function download(r:Request,results:{data:string}[],type:string,filename:string) {
  const file=new Blob(results.map(row=>{
    const data=atob(row.data);
    const part=new Uint8Array(data.length);
    for(let i=0;i<data.length;i++)part[i]=data.charCodeAt(i);
    return part;
  }),{type});
  return new Response(r.method==='HEAD'?null:file,{headers:{
    ...privateFile,'Content-Type':type,'Content-Length':String(file.size),
    'Content-Disposition':'inline; filename="'+filename+'"'
  }});
}
const types:Record<string,string>={png:'image/png',jpg:'image/jpeg',webp:'image/webp',pdf:'application/pdf'};
function extension(bytes:Uint8Array) {
  const at=(n:number,...v:number[])=>v.every((b,i)=>bytes[i+n]===b);
  if(bytes.length<24)return '';
  if(at(0,137,80,78,71,13,10,26,10)&&at(12,73,72,68,82))return 'png';
  if(at(0,255,216,255)&&at(bytes.length-2,255,217))return 'jpg';
  if(at(0,82,73,70,70)&&at(8,87,69,66,80)&&at(12,86,80,56))return 'webp';
  return validPDF(bytes)?'pdf':'';
}
export async function stage(db:D1Database,bytes:Uint8Array,mime:string){
  const ext=extension(bytes);
  if(!ext||types[ext]!==mime)return reject('Choose a valid JPEG, WebP, PNG or PDF.');
  const key=crypto.randomUUID().replaceAll('-','')+'.'+ext;
  const writes=parts(bytes).map((data,i)=>db.prepare('INSERT INTO portfolio_media(file,part,data) VALUES (?,?,?)').bind(key,i,data));
  await db.batch([db.prepare('DELETE FROM portfolio_media WHERE linked=0 AND created<unixepoch()-172800'),...writes]);
  return Response.json({file:key},{headers:privateFile});
}
export async function media(r:Request,db:D1Database,id:string,content:Content,isOwner:()=>Promise<boolean>) {
  if(!uploaded(id)||(!filesOf(content,true).includes(id)&&!await isOwner()))return deny();
  const rows=await db.prepare('SELECT data FROM portfolio_media WHERE file=? ORDER BY part').bind(id).all<{data:string}>();
  const ext=id.split('.')[1];
  return rows.results.length?download(r,rows.results,types[ext],'Portfolio.'+ext):deny();
}
export async function checkFiles(db:D1Database,content:Content){
  const keys=filesOf(content);
  if(!keys.length)return true;
  const row=await db.prepare('SELECT COUNT(*) AS total FROM portfolio_media WHERE part=0 AND file IN ('+keys.map(()=>'?').join(',')+')').bind(...keys).first<{total:number}>();
  return row?.total===keys.length;
}
export function attach(db:D1Database,content:Content,version:number){
  const keys=filesOf(content);
  if(!keys.length)return [];
  return [db.prepare('UPDATE portfolio_media SET linked=1 WHERE file IN ('+keys.map(()=>'?').join(',')+
    ') AND EXISTS(SELECT 1 FROM portfolio_content WHERE id=1 AND version=?)').bind(...keys,version)];
}

// The same revision guard applies to every statement in a D1 transaction.
// Snapshot the replaced state, including the original bundled version.
export function snapshot(db:D1Database,reason:string,where:string,args:number[]) {
  return [
    db.prepare(`INSERT INTO portfolio_history(version,payload,cv_version,cv_size,reason,saved_at)
      SELECT version,COALESCE(payload,?),cv_version,cv_size,?,unixepoch() FROM portfolio_content WHERE id=1 AND ${where}`)
      .bind(JSON.stringify(defaults),reason,...args),
    db.prepare(`INSERT INTO portfolio_cv_versions(revision,part,data)
      SELECT cv_version,part,data FROM portfolio_cv,portfolio_content WHERE id=1 AND ${where}
      AND NOT EXISTS (SELECT 1 FROM portfolio_cv_versions WHERE revision=cv_version)`).bind(...args)
  ];
}
type Row={id:number;version:number;payload:string;cv_version:number;cv_size:number};
export async function history(db:D1Database,before:number) {
  const list=await db.prepare(`SELECT id,version,cv_version AS cvVersion,cv_size AS cvSize,reason,saved_at AS savedAt
    FROM portfolio_history WHERE id < ? ORDER BY id DESC LIMIT 21`).bind(before||Number.MAX_SAFE_INTEGER).all<{id:number}>();
  return Response.json({items:list.results.slice(0,20),more:list.results.length>20},{headers:privateFile});
}
export async function revision(db:D1Database,id:number){
  if(!Number.isSafeInteger(id)||id<=0)return null;
  return db.prepare('SELECT * FROM portfolio_history WHERE id=?').bind(id).first<Row>();
}
export async function oldCV(r:Request,db:D1Database,assets:Fetcher,id:number) {
  const row=await revision(db,id);
  if(!row)return deny();
  if(!row.cv_size) {
    const asset=await assets.fetch(new URL('/profile/Imad_Salamah_CV.pdf',r.url));
    return new Response(asset.body,{status:asset.status,headers:{...privateFile,'Content-Type':'application/pdf'}});
  }
  const chunks=await db.prepare('SELECT data FROM portfolio_cv_versions WHERE revision=? ORDER BY part')
    .bind(row.cv_version).all<{data:string}>();
  return chunks.results.length?download(r,chunks.results,'application/pdf','Imad_Salamah_CV.pdf'):deny();
}
export async function restore(db:D1Database,row:Row,v:number,cv:number) {
  if(!Number.isSafeInteger(cv)||cv<0)return reject('Reload the editor.');
  const content=validateContent(JSON.parse(row.payload));
  if(!await checkFiles(db,content))return reject('An archived file is unavailable.',409);
  if(row.cv_size && !await db.prepare('SELECT 1 FROM portfolio_cv_versions WHERE revision=? AND part=0').bind(row.cv_version).first())
    return reject('The archived PDF is unavailable.',409);
  const guard='version=? AND cv_version=?';
  const exists='EXISTS(SELECT 1 FROM portfolio_content WHERE id=1 AND '+guard+')';
  const batch=await db.batch([
    ...snapshot(db,'Restore #'+row.id,guard,[v,cv]),
    db.prepare('DELETE FROM portfolio_cv WHERE '+exists).bind(v,cv),
    db.prepare('INSERT INTO portfolio_cv(part,data) SELECT part,data FROM portfolio_cv_versions WHERE revision=? AND '+exists).bind(row.cv_version,v,cv),
    db.prepare('UPDATE portfolio_content SET version=version+1,payload=?,cv_version=cv_version+1,cv_size=? WHERE id=1 AND '+guard)
      .bind(JSON.stringify(content),row.cv_size,v,cv)
  ]);
  if(batch.at(-1)?.meta.changes!==1)return conflict();
  return Response.json({version:v+1,cvVersion:cv+1,cvSize:row.cv_size,content,aboutDisplay:aboutText(content)},{headers:privateFile});
}
