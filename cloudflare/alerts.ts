import {deny} from './auth';
import {privateFile} from './versions';

const labels:Record<string,string>={
  pending:'Delivery requested',accepted:'Accepted by the mail service',activation:'Check your email to confirm your ShipMyForm address',
  temporary:'Mail service temporarily unavailable. One retry is pending.',
  failed:'Delivery not confirmed. Check your inbox or try a test.',
  declined:'The mail service did not accept the notification.',
  origin:'The service could not verify the public site address.',
  unexpected:'The mail service returned an unexpected response.',
  network:'No response from the mail service. Check your inbox before trying again.',
  limited:'Rate limit reached. The message is saved in your inbox.'
};
function statusText(raw:string){
  const status=raw.replace(/^retried-/,'');
  if(/^temporary-5\d\d$/.test(status))return 'Mail service returned HTTP '+status.slice(-3)+
    (raw!==status?'. Message saved.':'. One retry is pending.');
  if(status==='http-429')return 'The mail service is rate-limiting requests (HTTP 429). Your inbox still receives messages. Try a test later.';
  if(/^http-[1-5]\d\d$/.test(status))return 'Mail service returned HTTP '+status.slice(5)+'.';
  return labels[status]||labels.failed;
}
function recipient(env:Cloudflare.Env,url:URL) {
  // Forks and preview domains must not send mail to the production site owner.
  if(env.ALERT_EMAIL)return env.ALERT_EMAIL.trim().toLowerCase();
  return url.hostname==='imad-salamah.pages.dev'?'eamdasalamah@gmail.com':'';
}
async function deliver(to:string,site:string,test:boolean) {
  // Send only a fixed notification. The sender, message, IDs, owner route and
  // cookies never leave the portfolio's database or reach the mail provider.
  const subject=test?'Portfolio email alerts · Test':'New portfolio message · Imad Salamah';
  const body=test?'This is a test of your portfolio email alerts.':
    'Someone used your portfolio contact form. Sign in to your private dashboard and open Inbox to read the message.';
  const res=await fetch('https://shipmyform.com/to/'+encodeURIComponent(to),{
    method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json','Origin':site,'Referer':site+'/'},
    redirect:'manual',signal:AbortSignal.timeout(10000),
    body:JSON.stringify({name:'Portfolio',_subject:subject,message:body,site:site+'/',time:new Date().toISOString()})
  });
  // Store only a delivery category. Do not persist provider pages or tokens.
  const data=await res.json().catch(()=>null) as {success?:boolean;ok?:boolean;message?:string;claimRequired?:boolean}|null;
  if(data?.claimRequired||/claim your|check your inbox|verify your email/i.test(data?.message||''))return 'activation';
  if(res.ok&&data&&data.ok!==false&&data.success!==false)return 'accepted';
  if(/web server|html file|referer|origin/i.test(data?.message||''))return 'origin';
  if(res.status>=500)return 'temporary-'+res.status;
  if(!res.ok)return 'http-'+res.status;
  return data?'declined':'unexpected';
}
async function send(db:D1Database,to:string,url:URL,id:string,test:boolean,retry=false){
  let status='network';
  try{status=await deliver(to,url.origin,test);}catch{/* Never lose a saved message to mail outages. */}
  await db.prepare('UPDATE portfolio_alerts SET status=? WHERE id=?').bind((retry?'retried-':'')+status,id).run();
}

// Pages has no scheduled trigger. When the site gets a visit, pick up one
// recent temporary failure at most every five minutes per isolate. Claim the
// row atomically, skip paused alerts and never retry an accepted request.
let nextCheck=0;
export async function retryOnce(env:Cloudflare.Env,url:URL){
  const db=env.DB,to=recipient(env,url);
  if(!db||!to||Date.now()<nextCheck)return;
  nextCheck=Date.now()+300000;
  // A notification from the previous provider that ended with a 5xx can
  // move to the new transport once. Never migrate uncertain or accepted sends.
  const eligible=`(status='retried-temporary' OR status GLOB 'temporary-5[0-9][0-9]')
    AND requested BETWEEN unixepoch()-86400 AND unixepoch()-60`;
  const row=await db.prepare(`SELECT id FROM portfolio_alerts WHERE ${eligible} ORDER BY requested LIMIT 1`).first<{id:string}>();
  if(!row)return;
  const claim=await db.prepare(`UPDATE portfolio_alerts SET status='pending',requested=unixepoch()
    WHERE id=? AND ${eligible} AND NOT EXISTS(SELECT 1 FROM portfolio_alerts WHERE id='paused')
    AND (SELECT COUNT(*) FROM portfolio_alerts WHERE requested>unixepoch()-3600 AND status!='limited')<30`).bind(row.id).run();
  if(claim.meta.changes===1)await send(db,to,url,row.id,row.id.startsWith('test-'),true);
}
export async function notify(env:Cloudflare.Env,url:URL,id:string,test=false) {
  const db=env.DB,to=recipient(env,url);
  if(!db||!to)return;
  const entry=await db.prepare(`INSERT OR IGNORE INTO portfolio_alerts(id,status,requested)
    SELECT ?, CASE WHEN (SELECT COUNT(*) FROM portfolio_alerts WHERE requested>unixepoch()-3600 AND status!='limited')>=30
      THEN 'limited' ELSE 'pending' END,unixepoch()
    WHERE NOT EXISTS(SELECT 1 FROM portfolio_alerts WHERE id='paused')
    RETURNING status`).bind(id).first<{status:string}>();
  if(entry?.status!=='pending')return;
  await send(db,to,url,id,test);
}
export async function alertPanel(r:Request,env:Cloudflare.Env,action:string) {
  const url=new URL(r.url),db=env.DB,to=recipient(env,url);
  if(!db||!['status','enable','pause','test'].includes(action)||
     r.headers.get('origin')!==url.origin||r.headers.get('sec-fetch-site')!=='same-origin'||
     !r.headers.has('X-Portfolio-Revision'))return deny();
  if(action==='pause')await db.prepare("INSERT OR IGNORE INTO portfolio_alerts VALUES('paused','paused',0)").run();
  if(action==='enable')await db.prepare("DELETE FROM portfolio_alerts WHERE id='paused'").run();
  if(action==='test')await notify(env,url,'test-'+crypto.randomUUID(),true);
  const paused=!!await db.prepare("SELECT 1 FROM portfolio_alerts WHERE id='paused'").first();
  const latest=await db.prepare("SELECT status,requested FROM portfolio_alerts WHERE id!='paused' ORDER BY requested DESC,rowid DESC LIMIT 1")
    .first<{status:string;requested:number}>();
  return Response.json({enabled:!!to&&!paused,recipient:to,
    attention:!!latest&&!['accepted','pending'].includes(latest.status.replace(/^retried-/,'')),
    last:latest?statusText(latest.status):'No alerts requested yet.',time:latest?.requested||0},{headers:privateFile});
}
