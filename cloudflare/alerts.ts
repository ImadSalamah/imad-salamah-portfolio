import {deny} from './auth';
import {privateFile} from './versions';

const labels:Record<string,string>={
  pending:'Delivery requested',accepted:'Accepted by the mail service',activation:'Check your email to activate alerts',
  failed:'Delivery not confirmed. Check your inbox or try a test.',limited:'Rate limit reached. The message is saved in your inbox.'
};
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
  const res=await fetch('https://formsubmit.co/ajax/'+to,{
    method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json','Referer':site+'/'},
    redirect:'manual',signal:AbortSignal.timeout(10000),
    body:JSON.stringify({name:'Portfolio',_subject:subject,message:body,site:site+'/',time:new Date().toISOString()})
  });
  const data=await res.json() as {success?:boolean|string;message?:string};
  if(/activat|confirm your email/i.test(data.message||''))return 'activation';
  return res.ok&&(data.success===true||data.success==='true')?'accepted':'failed';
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
  let status='failed';
  try{status=await deliver(to,url.origin,test);}catch{/* Keep every contact even when mail is unavailable. */}
  await db.prepare('UPDATE portfolio_alerts SET status=? WHERE id=?').bind(status,id).run();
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
    last:latest?labels[latest.status]:'No alerts requested yet.',time:latest?.requested||0},{headers:privateFile});
}
