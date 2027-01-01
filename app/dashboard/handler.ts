import { readDashboard } from './data';
import { renderDashboard } from './render';
import type {Published} from '../content';
import {renderEditor} from './editor';
import editorCss from './editor.css?raw';
import editorJs from './editor.js?raw';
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
export async function serveDashboard(request: Request, allowed:boolean, db?:D1Database, logout=false,state?:Published) {
  // No inbox data, client script, HTML or queries before the owner check.
  if (!allowed) return new Response('Not found', {status:404, headers:privateHeaders});
  try {
    if (!db) throw Error('Missing database');
    const url=new URL(request.url);
    const nonce = crypto.randomUUID().replaceAll('-','');
    const html = state && url.searchParams.get('edit')==='1'
      ? renderEditor(state,nonce,css+'\n'+editorCss,editorJs)
      : renderDashboard(await readDashboard(db,url,new Date()),{nonce,css,client,logout,content:state?.content});
    return new Response(html,{headers:{
      ...privateHeaders,
      'Content-Type':'text/html; charset=utf-8',
      'Content-Security-Policy':privateHeaders['Content-Security-Policy'].replace("form-action 'none'", logout ? "form-action 'self'" : "form-action 'none'")+
        "; img-src 'self' blob:; connect-src 'self'; font-src 'self'; frame-src 'self'; script-src 'self' 'nonce-"+nonce+"'; style-src 'self' 'nonce-"+nonce+"'"
    }});
  } catch {
    return new Response('The dashboard is temporarily unavailable. Please reload in a moment.',{status:503,headers:privateHeaders});
  }
}
