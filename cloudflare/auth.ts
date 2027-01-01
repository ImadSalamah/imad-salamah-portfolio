import { prepareDb } from './database';
import template from './signin.html?raw';

type Config = { path:string; email:string; db:D1Database };
type Account = {
  email:string; salt:string; verifier:string|null;
  setup_device:string|null; setup_expires:number;
};
const session = '__Host-portfolio-session';
const device = '__Host-portfolio-setup';
const lifetime = 6 * 60 * 60;
const deviceLifetime = 2 * 60 * 60;
const hex64 = /^[a-f0-9]{64}$/;
const encoder = new TextEncoder();
const sensitive = {
  'Cache-Control':'private, no-store',
  'X-Robots-Tag':'noindex, nofollow, noarchive',
  'X-Frame-Options':'DENY',
  'X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'strict-origin'
};
export const deny = () => new Response('Not found',{status:404,headers:sensitive});
export const failed = () => new Response('Temporarily unavailable. Please try again later.',{status:503,headers:sensitive});
function reject(status=401){
  return new Response(null,{status,headers:sensitive});
}
function hex(data:ArrayBuffer){
  return Array.from(new Uint8Array(data),n=>n.toString(16).padStart(2,'0')).join('');
}
function random(){return hex(crypto.getRandomValues(new Uint8Array(32)).buffer);}
async function digest(value:string){
  return hex(await crypto.subtle.digest('SHA-256',encoder.encode(value)));
}
function cookie(name:string,value:string,age:number){
  return name+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+age;
}
function readCookie(r:Request,name:string){
  const raw=r.headers.get('Cookie')?.split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='))?.slice(name.length+1);
  return raw && hex64.test(raw) ? raw : null;
}

export function settings(env:Cloudflare.Env): Config|undefined {
  const route=env.OWNER_ROUTE?.trim().replace(/^\/|\/$/g,'')||'';
  const email=env.OWNER_EMAIL?.trim().toLowerCase()||'';
  if(!env.DB||!/^[a-z][a-z0-9-]{3,80}$/.test(route)||/^(api|fonts|profile|motion|keys|certificates|licences)$/.test(route)
     || !/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email))return;
  return {path:'/'+route,email,db:env.DB};
}

async function account({email,db}:Config) {
  await prepareDb(db);
  const lookup=db.prepare('SELECT email,salt,verifier,setup_device,setup_expires FROM portfolio_owner WHERE id=1');
  let row=await lookup.first<Account>();
  if(!row){
    // This never enrolls a browser. First-use authorization is a separate
    // action in the owner's authenticated Cloudflare account.
    await db.prepare('INSERT OR IGNORE INTO portfolio_owner(id,email,salt) VALUES(1,?,?)')
      .bind(email,random()).run();
    row=await lookup.first<Account>();
  }
  if(!row || row.email!==email || !hex64.test(row.salt))throw Error('Account configuration mismatch');
  return row;
}

export async function signedIn(r:Request,{db,email}:Config) {
  const id=readCookie(r,session);
  if(!id)return false;
  await prepareDb(db);
  return !!await db.prepare(`SELECT 1 AS ok FROM owner_sessions AS s
      JOIN portfolio_owner AS p ON p.id=1 AND p.email=s.owner AND p.salt=s.subject
      WHERE s.digest=? AND s.owner=? AND s.expires>? AND p.verifier IS NOT NULL`)
    .bind(await digest(id),email,Date.now()).first();
}

const reference = (value:string,salt:string) => digest('enroll:'+salt+':'+value);
const approved = (a:Account,ref:string) =>
  !a.verifier && !!ref && ref===a.setup_device && a.setup_expires>Math.floor(Date.now()/1000);

export async function signIn(r:Request,config:Config) {
  const a=await account(config);
  const setup=!a.verifier && new URL(r.url).searchParams.get('setup')==='1';
  const handle=setup ? readCookie(r,device)||random() : '';
  const ref=handle ? await reference(handle,a.salt) : '';
  const mode=setup ? (approved(a,ref)?'setup':'pending') : 'login';
  const title=mode==='setup'?'Create your password':mode==='pending'?'Approve this browser':'Owner sign-in';
  const nonce=random();
  const html=template.replaceAll('__CSP_NONCE__',nonce).replaceAll('__TITLE__',title)
    .replace('__MODE__',mode).replace('__SALT__',a.salt)
    .replace('__DEVICE_ID__',mode==='pending'?ref:'')
    .replace('__OWNER__',mode==='setup'?'value="'+config.email+'" readonly':'')
    .replace('__PASSWORD_KIND__',mode==='setup'?'new-password':'current-password')
    .replace('__BUTTON__',mode==='setup'?'Save and open dashboard':'Sign in');
  const headers=new Headers({
    ...sensitive,'Content-Type':'text/html; charset=utf-8',
    'Content-Security-Policy':`default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; connect-src 'self'; font-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'`
  });
  if(setup)headers.set('Set-Cookie',cookie(device,handle,deviceLifetime));
  return new Response(html,{headers});
}

// Fixed-window counters on the owner login only. No raw addresses are stored.
// The same limit applies regardless of whether the account name was right.
async function limit(r:Request,db:D1Database) {
  const until=(Math.floor(Date.now()/600000)+1)*600;
  const ip=r.headers.get('CF-Connecting-IP')||'local';
  const slot=await digest('signin:'+until+':'+ip);
  const tick=(key:string,max:number)=>db.prepare(`INSERT INTO login_attempts(bucket,attempts,until_time)
    VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET attempts=attempts+1
    WHERE attempts<? RETURNING attempts`).bind(key,until,max);
  const [,one,all]=await db.batch([
    db.prepare('DELETE FROM login_attempts WHERE until_time<=unixepoch()'),
    tick(slot,8),tick('all:'+until,60)
  ]);
  return !!one.results.length && !!all.results.length;
}

// Web Crypto performs the expensive, per-account PBKDF2 step in the owner's
// browser. Treat its 256-bit output as a password. Only persist this second,
// independently salted verifier in D1. Never record either input.
async function verifier(proof:string,salt:string) {
  const key=await crypto.subtle.importKey('raw',encoder.encode(proof),'PBKDF2',false,['deriveBits']);
  return hex(await crypto.subtle.deriveBits({
    name:'PBKDF2',hash:'SHA-256',salt:encoder.encode('server-v1:'+salt),iterations:12000
  },key,256));
}

async function startSession(config:Config,salt:string,setup:boolean) {
  const token=random();
  const now=Date.now();
  await config.db.batch([
    config.db.prepare('DELETE FROM owner_sessions WHERE expires<=?').bind(now),
    config.db.prepare('INSERT INTO owner_sessions (digest,owner,subject,expires) VALUES(?,?,?,?)')
      .bind(await digest(token),config.email,salt,now+lifetime*1000)
  ]);
  const headers=new Headers(sensitive);
  headers.append('Set-Cookie',cookie(session,token,lifetime));
  if(setup)headers.append('Set-Cookie',cookie(device,'',0));
  return new Response(null,{status:204,headers});
}

export async function access(r:Request,config:Config) {
  const url=new URL(r.url);
  const site=r.headers.get('Sec-Fetch-Site');
  if(r.headers.get('Origin')!==url.origin || (site && site!=='same-origin'))return deny();
  const {db,email}=config;
  if(url.searchParams.has('logout')){
    const current=readCookie(r,session);
    if(current) {
      await prepareDb(db);
      await db.prepare('DELETE FROM owner_sessions WHERE digest=?').bind(await digest(current)).run();
    }
    return new Response(null,{status:303,headers:{...sensitive,'Set-Cookie':cookie(session,'',0),Location:'/'}});
  }
  if(r.headers.get('Content-Type')?.split(';')[0]!=='application/json' ||
      !r.body || Number(r.headers.get('Content-Length'))>1024)return deny();
  let body:{email?:unknown; proof?:unknown};
  try{
    const reader=r.body.getReader();
    let bytes=0, json='';
    const decoder=new TextDecoder();
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      bytes+=value.byteLength;
      if(bytes>1024){await reader.cancel();return deny();}
      json+=decoder.decode(value,{stream:true});
    }
    body=JSON.parse(json+decoder.decode());
  }catch{return reject();}
  if(typeof body?.email!=='string'||typeof body.proof!=='string'||!hex64.test(body.proof))return reject();
  const a=await account(config);
  const setup=url.searchParams.get('setup')==='1';
  const address=body.email.trim().toLowerCase();
  if(setup) {
    const handle=readCookie(r,device);
    if(!handle || address!==email)return reject(403);
    const ref=await reference(handle,a.salt);
    if(!approved(a,ref))return reject(403);
    // Approval and first password are consumed in one guarded update. A
    // concurrent request, stale cookie or second enrollment cannot replace it.
    const changed=await db.prepare(`UPDATE portfolio_owner SET verifier=?,setup_device=NULL,setup_expires=0
      WHERE id=1 AND email=? AND salt=? AND verifier IS NULL AND setup_device=? AND setup_expires>unixepoch()
      RETURNING id`).bind(await verifier(body.proof,a.salt),email,a.salt,ref).first();
    if(!changed)return reject(403);
  }else{
    if(!a.verifier)return reject();
    if(!await limit(r,db))return reject(429);
    const test=await verifier(body.proof,a.salt);
    if(!hex64.test(a.verifier)||!crypto.subtle.timingSafeEqual(encoder.encode(test),encoder.encode(a.verifier)) ||
        address!==email)return reject();
  }
  return startSession(config,a.salt,setup);
}
