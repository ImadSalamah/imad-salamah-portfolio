import {createRemoteJWKSet,jwtVerify, type JWTPayload} from 'jose';
import {prepareDb} from './database';
import loginPage from './signin.html?raw';

const keys=createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
const nonceName='__Host-portfolio-nonce';
const sessionName='__Host-portfolio-session';
const sessionAge=60*60*6;
const sensitive={
  'Cache-Control':'private, no-store', 'X-Robots-Tag':'noindex, nofollow, noarchive',
  'X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'
};
export const deny=()=>new Response('Not found',{status:404,headers:sensitive});
export const failed=()=>new Response('Sign-in unavailable. Please try again later.',{status:503,headers:sensitive});
const cookie=(name:string,value:string,age:number)=>name+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+age;
function getCookie(r:Request,name:string){
  return r.headers.get('Cookie')?.split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='))?.slice(name.length+1);
}
const random=()=>crypto.randomUUID().replaceAll('-','')+crypto.randomUUID().replaceAll('-','');
async function digest(value:string) {
  const result=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
  return Array.from(new Uint8Array(result),n=>n.toString(16).padStart(2,'0')).join('');
}
export function settings(env:Cloudflare.Env) {
  const segment=env.OWNER_ROUTE?.trim().replace(/^\/|\/$/g,'')||'';
  const email=env.OWNER_EMAIL?.trim().toLowerCase()||'';
  const client=env.GOOGLE_CLIENT_ID?.trim()||'';
  if(!env.DB||!/^[a-z][a-z0-9-]{3,80}$/.test(segment)||/^(api|fonts|profile|motion|keys|certificates|licences)$/.test(segment)
     || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(client)) return;
  return {path:'/'+segment,email,client,subject:env.OWNER_GOOGLE_SUB?.trim(),db:env.DB};
}
export type Config=NonNullable<ReturnType<typeof settings>>;

export function permitted(payload:JWTPayload,config:Config,challenge:string) {
  return !!challenge && payload.nonce===challenge && typeof payload.sub==='string' && payload.sub.length>0 &&
    (!config.subject||payload.sub===config.subject) && payload.email_verified===true &&
    typeof payload.email==='string' && payload.email.toLowerCase()===config.email &&
    (config.email.endsWith('@gmail.com') || !!payload.hd || !!config.subject);
}
export async function signedIn(r: Request, config:Config) {
  const key=getCookie(r,sessionName);
  if(!key || !/^[a-f0-9]{64}$/.test(key)) return false;
  await prepareDb(config.db);
  const record=await config.db.prepare('SELECT subject FROM owner_sessions WHERE digest = ? AND owner = ? AND expires > ?')
    .bind(await digest(key),config.email,Date.now()).first<{subject:string}>();
  return !!record && (!config.subject || config.subject===record.subject);
}
export function signIn(config:Config) {
  const challenge=random(),nonce=random();
  const html=loginPage.replaceAll('__CSP_NONCE__',nonce).replace('__GOOGLE_CLIENT__',config.client).replace('__CHALLENGE__',challenge);
  return new Response(html,{headers:{
    ...sensitive,'Content-Type':'text/html; charset=utf-8','Set-Cookie':cookie(nonceName,challenge,600),
    'Referrer-Policy':'strict-origin-when-cross-origin','Cross-Origin-Opener-Policy':'same-origin-allow-popups',
    'Content-Security-Policy':`default-src 'none'; script-src 'nonce-${nonce}' https://accounts.google.com/gsi/client; style-src 'nonce-${nonce}' https://accounts.google.com/gsi/style; frame-src https://accounts.google.com/gsi/; connect-src 'self' https://accounts.google.com/gsi/; font-src 'self'; img-src 'self' https://*.googleusercontent.com; base-uri 'none'; frame-ancestors 'none'; form-action 'self'`
  }});
}
export async function access(r:Request,config:Config) {
  const url=new URL(r.url);
  if(r.headers.get('Origin')!==url.origin || r.headers.get('Sec-Fetch-Site')==='cross-site')return deny();
  if(url.searchParams.has('logout')){
    const current=getCookie(r,sessionName);
    if(current && /^[a-f0-9]{64}$/.test(current)) {
      await prepareDb(config.db);
      await config.db.prepare('DELETE FROM owner_sessions WHERE digest = ?').bind(await digest(current)).run();
    }
    return new Response(null,{status:303,headers:{...sensitive,'Set-Cookie':cookie(sessionName,'',0),Location:'/'}});
  }
  const challenge=getCookie(r,nonceName);
  if(!challenge || !/^[a-f0-9]{64}$/.test(challenge) ||
    r.headers.get('Content-Type')?.split(';')[0] !== 'application/json' || Number(r.headers.get('Content-Length'))>8192)return deny();
  const body=await r.json<{credential?:unknown}>().catch(()=>null);
  if(typeof body?.credential!=='string'||body.credential.length>8100)return deny();
  let payload;
  try {
    ({payload}=await jwtVerify(body.credential,keys,{
      algorithms:['RS256'],issuer:['https://accounts.google.com','accounts.google.com'],
      audience:config.client,requiredClaims:['iat','exp','sub','nonce'],maxTokenAge:'10 minutes',clockTolerance:15
    }));
  }catch{return deny();}
  if(!permitted(payload,config,challenge))return deny();
  await prepareDb(config.db);
  const token=random(),time=Date.now();
  await config.db.batch([
    config.db.prepare('DELETE FROM owner_sessions WHERE expires <= ?').bind(time),
    config.db.prepare('INSERT INTO owner_sessions (digest,owner,subject,expires) VALUES(?,?,?,?)')
       .bind(await digest(token),config.email,payload.sub!,time+sessionAge*1000)
  ]);
  const headers=new Headers(sensitive);
  headers.append('Set-Cookie',cookie(sessionName,token,sessionAge));
  headers.append('Set-Cookie',cookie(nonceName,'',0));
  return new Response(null,{status:204,headers});
}
