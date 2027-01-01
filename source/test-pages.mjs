import { strict as assert } from 'node:assert';
import { Miniflare } from 'miniflare';
import { randomUUID } from 'node:crypto';
import { SignJWT, generateKeyPair, exportJWK } from 'jose';
import { readFileSync } from 'node:fs';

const origin='https://portfolio.test';
const owner='owner@example.org';
const route='/test-console';
const script=readFileSync('cloudflare-dist/_worker.js','utf8');
// An isolated mock identity provider signs test accounts for this run only.
const pair=await generateKeyPair('RS256');
const key={...await exportJWK(pair.publicKey),kid:'local',alg:'RS256',use:'sig'};
const client='12345-test.apps.googleusercontent.com';
function identity(email,nonce,verified=true){
  return new SignJWT({email,nonce,email_verified:verified,hd:'example.org'})
    .setProtectedHeader({alg:'RS256',kid:'local'}).setSubject('fixture')
    .setIssuer('https://accounts.google.com').setAudience(client)
    .setIssuedAt().setExpirationTime('1m').sign(pair.privateKey);
}
const opts={outboundService:async request=>{
  assert.equal(request.url,'https://www.googleapis.com/oauth2/v3/certs');
  return Response.json({keys:[key]});
},modules:true,script,compatibilityDate:'2026-05-12',serviceBindings:{
  ASSETS:()=>new Response('Missing',{status:404})
}};
const mf = new Miniflare({...opts,d1Databases:['DB'],bindings:{
  OWNER_ROUTE:route,OWNER_EMAIL:owner,GOOGLE_CLIENT_ID:client
}});
const post=(url,body={},headers={})=>mf.dispatchFetch(origin+url,{method:'POST',headers:{
  Origin:origin,'Content-Type':'application/json','Sec-Fetch-Site':'same-origin',...headers
},body:JSON.stringify(body),redirect:'manual'});
try {
  const home=await (await mf.dispatchFetch(origin+'/')).text();
  assert.ok(home.includes(origin+'/profile/imad-salamah-preview.jpg'));
  assert.ok(!home.includes('data-static="true"')&&!home.includes('>Dashboard</a>')&&!home.includes('accounts.google.com/gsi'));
  assert.ok(!home.includes('degree.png')&&!home.includes('__DEGREE_ACTION__'));
  const result=await mf.dispatchFetch(origin+route);
  const gate=await result.text();
  assert.match(gate,/Owner sign-in/);
  assert.ok(!gate.includes('Inbox')&&!gate.includes(owner));
  assert.match(result.headers.get('cache-control'),/no-store/);
  assert.match(result.headers.get('set-cookie'),/HttpOnly/);
  assert.equal((await mf.dispatchFetch(origin+'/api/contact')).status,404);
  assert.equal((await mf.dispatchFetch(origin+'/api/diploma')).status,404);
  assert.equal((await post(route,{credential:'not-a-credential'})).status,404);
  assert.equal((await post('/api/activity',{}, {'X-Portfolio-Event':'page'})).status,204);
  assert.equal((await post('/api/activity',{}, {'X-Portfolio-Event':'page',DNT:'1'})).status,204);
  assert.equal((await post('/api/activity',{}, {'X-Portfolio-Event':'page',Origin:'https://other.test'})).status,404);
  const test={id:randomUUID(),name:'Local tester',email:'demo@example.org',message:'رسالة اختبار <b>local</b>'};
  assert.equal((await post('/api/contact',test)).status,201);
  assert.equal((await post('/api/contact',test)).status,201);
  const db=await mf.getD1Database('DB');
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM contact_messages').first()).n,1);
  assert.equal((await db.prepare('SELECT total FROM portfolio_activity').first()).total,1);
  const nonce=gate.match(/nonce:'([a-f0-9]{64})'/)[1];
  const cookies={Cookie:result.headers.get('set-cookie').split(';')[0]};
  for(const credential of [await identity('other@example.org',nonce),await identity(owner,nonce,false),await identity(owner,'mismatch')]){
    assert.equal((await post(route,{credential},cookies)).status,404);
  }
  const realTest=await identity(owner,nonce);
  assert.equal((await post(route,{credential:realTest})).status,404);
  const success=await post(route,{credential:realTest},cookies);
  assert.equal(success.status,204);
  const auth=success.headers.get('set-cookie').match(/__Host-portfolio-session=[a-f0-9]{64}/)[0];
  const headers={Cookie:auth};
  assert.match(success.headers.get('set-cookie'),/Secure; HttpOnly/);
  const panel=await mf.dispatchFetch(origin+route+'?days=all',{headers});
  const body=await panel.text();
  assert.equal(panel.status,200);
  assert.match(body,/رسالة اختبار &lt;b&gt;local&lt;\/b&gt;/);
  assert.match(body,/>Sign out</);
  assert.match(panel.headers.get('content-security-policy'),/form-action 'self'/);
  assert.match(await (await mf.dispatchFetch(origin+'/',{headers})).text(),/>Dashboard<\/a>/);
  assert.equal((await post(route+'?logout=1',{},headers)).status,303);
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM owner_sessions').first()).n,0);
  assert.match(await (await mf.dispatchFetch(origin+route,{headers})).text(),/Owner sign-in/);
  console.log('Pages worker, local D1, activity, privacy preference, deduplication, mock identity checks, owner session, logout and Arabic inbox passed.');
}finally{await mf.dispose();}
const bare=new Miniflare(opts);
try{
  const homepage=await (await bare.dispatchFetch(origin+'/')).text();
  assert.ok(homepage.includes('data-static="true"'));
  assert.equal((await bare.dispatchFetch(origin+route)).status,404);
  console.log('Missing bindings keep the portfolio available with email drafts and no dashboard.');
}finally{await bare.dispose();}
