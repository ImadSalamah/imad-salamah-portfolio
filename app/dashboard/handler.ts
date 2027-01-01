import { readDashboard } from './data';
import { renderDashboard } from './render';
import css from './panel.css?raw';
import client from './panel.js?raw';

const privateHeaders = {
  'Cache-Control':'private, no-store, max-age=0',
  'X-Robots-Tag':'noindex, nofollow, noarchive, nosnippet',
  'X-Frame-Options':'DENY',
  'Referrer-Policy':'strict-origin',
  'X-Content-Type-Options':'nosniff',
  'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
};
export async function serveDashboard(request: Request, allowed:boolean, db?:D1Database, logout=false) {
  // No inbox data, client script, HTML or queries before the owner check.
  if (!allowed) return new Response('Not found', {status:404, headers:privateHeaders});
  try {
    if (!db) throw Error('Missing database');
    const report = await readDashboard(db,new URL(request.url),new Date());
    const nonce = crypto.randomUUID().replaceAll('-','');
    const html = renderDashboard(report,{nonce,css,client,logout});
    return new Response(html,{headers:{
      ...privateHeaders,
      'Content-Type':'text/html; charset=utf-8',
      'Content-Security-Policy':privateHeaders['Content-Security-Policy'].replace("form-action 'none'", logout ? "form-action 'self'" : "form-action 'none'")+
        "; img-src 'self'; font-src 'self'; script-src 'nonce-"+nonce+"'; style-src 'nonce-"+nonce+"'"
    }});
  } catch {
    return new Response('The dashboard is temporarily unavailable. Please reload in a moment.',{status:503,headers:privateHeaders});
  }
}
