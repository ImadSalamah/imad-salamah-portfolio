import template from '../app/portfolio.html?raw';
import { renderExperience } from '../app/experience';
import {POST as count} from '../app/api/activity/route';
import {POST as contact} from '../app/api/contact/route';
import {serveDashboard} from '../app/dashboard/handler';
import {published,update,pdf} from './content';
import {notify,alertPanel,retryOnce} from './alerts';
import {oldCV,media} from './versions';
import {prepareDb} from './database';
import {access,deny,failed,settings,signedIn,signIn} from './auth';

async function route(r:Request,env:Cloudflare.Env,ctx:ExecutionContext){
  const url=new URL(r.url);
  const path=url.pathname;
  const config=settings(env);
  if(config && path.replace(/\/$/,'')===config.path){
    if(url.searchParams.has('change')){
      if(r.method!=='POST'||!(await signedIn(r,config)))return deny();
      if(url.searchParams.get('change')==='alerts')return alertPanel(r,env,url.searchParams.get('action')||'status');
      return update(r,config.db,url.searchParams.get('change')!);
    }
    if(r.method==='POST')return access(r,config);
    if(r.method!=='GET')return deny();
    if(!await signedIn(r,config))return signIn(r,config);
    if(url.searchParams.has('archive'))return oldCV(r,config.db,env.ASSETS,Number(url.searchParams.get('archive')));
    return serveDashboard(r,true,config.db,true,await published(config.db));
  }
  if(path==='/api/activity'||path==='/api/contact'){
    if(r.method!=='POST'||r.headers.get('Origin')!==url.origin)return deny();
    if(!env.DB) return new Response(null,{status:503});
    await prepareDb(env.DB);
    if(path==='/api/activity'){
      const key=r.headers.get('X-Portfolio-Event')||'';
      if(key.startsWith('skill-')){
        const skills=(await published(env.DB)).content.skills;
        if(!skills.some(s=>s.visible && s.id===key.slice(6)))return new Response(null,{status:400});
        return count(r,true);
      }
      if(key.startsWith('p-')||['clinic','retail','nursery'].includes(key)){
        if(!(await published(env.DB)).content.projects.some(p=>p.visible&&p.id===key))return deny();
        return count(r,true);
      }
      return count(r);
    }
    return contact(r,id=>{
      if(config)ctx.waitUntil(notify(env,url,id).catch(()=>{}));
    });
  }
  if(!['GET','HEAD'].includes(r.method)||path.startsWith('/api/')||path.startsWith('/_'))return deny();
  if(path==='/index.html')return Response.redirect(url.origin+'/'+url.search,301);
  if(path.startsWith('/media/')&&env.DB)
    return media(r,env.DB,path.slice(7),(await published(env.DB)).content,async()=>!!config&&await signedIn(r,config));
  if(path==='/profile/Imad_Salamah_CV.pdf' && env.DB)return pdf(r,env.DB,env.ASSETS);
  if(path!=='/')return env.ASSETS.fetch(r);
  const ownerLink=config && await signedIn(r,config).catch(()=>false)
    ? `<a class="owner-link" referrerpolicy="no-referrer" href="${config.path}">Dashboard</a>` : '';
  const state=env.DB?await published(env.DB):undefined;
  if(config&&r.method==='GET')ctx.waitUntil(retryOnce(env,url).catch(()=>{}));
  const shell=template.replaceAll('__SITE_ORIGIN__',url.origin)
    .replace('__DEGREE_ACTION__',PUBLIC_DEGREE_LINK).replace('<!--owner-tools-->',ownerLink);
  let html=renderExperience(shell,new Date(),state?.content);
  if(state?.cvVersion)html=html.replaceAll('href="profile/Imad_Salamah_CV.pdf"', 'href="profile/Imad_Salamah_CV.pdf?v='+state.cvVersion+'"');
  if(!env.DB)html=html.replace('<html lang="en">','<html lang="en" data-static="true">');
  return new Response(r.method==='HEAD'?null:html,{headers:{
    'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store',
    'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin',
    'X-Frame-Options':'DENY','Permissions-Policy':'camera=(), microphone=(), geolocation=()'
  }});
}
export default {
  async fetch(request:Request,env:Cloudflare.Env,ctx:ExecutionContext){
    try{return await route(request,env,ctx);}
    catch{return failed();}
  }
};
