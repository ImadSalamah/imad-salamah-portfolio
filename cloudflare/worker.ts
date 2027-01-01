import template from '../app/portfolio.html?raw';
import { renderExperience } from '../app/experience';
import {POST as count} from '../app/api/activity/route';
import {POST as contact} from '../app/api/contact/route';
import {serveDashboard} from '../app/dashboard/handler';
import {prepareDb} from './database';
import {access,deny,failed,settings,signedIn,signIn} from './auth';

async function route(r:Request,env:Cloudflare.Env){
  const url=new URL(r.url);
  const path=url.pathname;
  const config=settings(env);
  if(config && path.replace(/\/$/,'')===config.path){
    if(r.method==='POST')return access(r,config);
    if(r.method!=='GET')return deny();
    if(!await signedIn(r,config))return signIn(r,config);
    return serveDashboard(r,true,env.DB,true);
  }
  if(path==='/api/activity'||path==='/api/contact'){
    if(r.method!=='POST'||r.headers.get('Origin')!==url.origin)return deny();
    if(!env.DB) return new Response(null,{status:503});
    await prepareDb(env.DB);
    return path==='/api/activity'?count(r):contact(r);
  }
  if(!['GET','HEAD'].includes(r.method)||path.startsWith('/api/')||path.startsWith('/_'))return deny();
  if(path==='/index.html')return Response.redirect(url.origin+'/'+url.search,301);
  if(path!=='/')return env.ASSETS.fetch(r);
  const ownerLink=config && await signedIn(r,config).catch(()=>false)
    ? `<a class="owner-link" referrerpolicy="no-referrer" href="${config.path}">Dashboard</a>` : '';
  let html=renderExperience(template).replaceAll('__SITE_ORIGIN__',url.origin)
    .replace('__DEGREE_ACTION__',PUBLIC_DEGREE_LINK).replace('<!--owner-tools-->',ownerLink);
  if(!env.DB)html=html.replace('<html lang="en">','<html lang="en" data-static="true">');
  return new Response(r.method==='HEAD'?null:html,{headers:{
    'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store',
    'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin',
    'X-Frame-Options':'DENY','Permissions-Policy':'camera=(), microphone=(), geolocation=()'
  }});
}
export default {
  async fetch(request:Request,env:Cloudflare.Env){
    try{return await route(request,env);}
    catch{return failed();}
  }
};
