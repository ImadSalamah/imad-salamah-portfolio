import { strict as assert } from 'node:assert';
import { Miniflare } from 'miniflare';
import { randomUUID, pbkdf2Sync, createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const origin='https://portfolio.test',owner='owner@example.org',route='/test-console',setup=route+'?setup=1';
const script=readFileSync('cloudflare-dist/_worker.js','utf8');
const opts={outboundService:()=>{throw Error('Unexpected external request')},modules:true,script,
  compatibilityDate:'2026-05-12',serviceBindings:{ASSETS:()=>new Response('Missing',{status:404})}};
const mf=new Miniflare({...opts,d1Databases:['DB'],bindings:{OWNER_ROUTE:route,OWNER_EMAIL:owner}});
const post=(url,body={},headers={})=>mf.dispatchFetch(origin+url,{method:'POST',headers:{
  Origin:origin,'Content-Type':'application/json','Sec-Fetch-Site':'same-origin',...headers
},body:JSON.stringify(body),redirect:'manual'});
const get=(url,headers={})=>mf.dispatchFetch(origin+url,{headers});
const cookies=(r,name)=>({Cookie:r.headers.get('set-cookie').match(new RegExp('__Host-portfolio-'+name+'=[a-f0-9]{64}'))[0]});
const sha=s=>createHash('sha256').update(s).digest('hex');
async function device() {
  const gate=await get(setup),html=await gate.text();
  const ref=html.match(/id="device-ref">([a-f0-9]{64})</)[1];
  assert.ok(html.includes('data-mode="pending"')&&!html.includes(owner));
  return {headers:cookies(gate,'setup'),ref};
}
try{
  const home=await (await get('/')).text();
  assert.ok(home.includes(origin+'/profile/imad-salamah-preview.jpg'));
  assert.ok(!home.includes('data-static="true"')&&!home.includes('>Dashboard</a>')&&!home.includes('accounts.google.com/gsi'));
  assert.ok(!home.includes('degree.png')&&!home.includes('__DEGREE_ACTION__'));
  assert.match(home,/Palestinian Land Authority \(PLA\)<\/strong>\s*<span class="role">Computer Engineer/);
  assert.match(home,/<time datetime="2027-01">Jan 2027<\/time>/);
  assert.doesNotMatch(home,/__(?:PLA|TGM|RETAIL)_/);
  const result=await get(route);
  const gate=await result.text();
  assert.match(gate,/Owner sign-in/);
  assert.ok(!gate.includes('Inbox')&&!gate.includes(owner)&&!gate.includes('google.com'));
  assert.match(result.headers.get('cache-control'),/no-store/);
  assert.equal((await get('/api/contact')).status,404);
  assert.equal((await get('/api/diploma')).status,404);
  assert.equal((await post(route,{credential:'not-a-credential'})).status,401);
  assert.equal((await post('/api/activity',{}, {'X-Portfolio-Event':'page'})).status,204);
  assert.equal((await post('/api/activity',{}, {'X-Portfolio-Event':'page',DNT:'1'})).status,204);
  assert.equal((await post('/api/activity',{}, {'X-Portfolio-Event':'page',Origin:'https://other.test'})).status,404);
  const test={id:randomUUID(),name:'Local tester',email:'demo@example.org',message:'رسالة اختبار <b>local</b>'};
  assert.equal((await post('/api/contact',test)).status,201);
  assert.equal((await post('/api/contact',test)).status,201);
  const db=await mf.getD1Database('DB');
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM contact_messages').first()).n,1);
  assert.equal((await db.prepare('SELECT total FROM portfolio_activity').first()).total,1);
  const a=await device(),b=await device();
  assert.notEqual(a.ref,b.ref);
  const checkAccount=()=>db.prepare('SELECT * FROM portfolio_owner').first();
  const before=await checkAccount();
  const phrase=randomUUID()+' مرحبا';
  const pass={email:owner,proof:pbkdf2Sync(phrase,'portfolio-v1:'+before.salt,600000,32,'sha256').toString('hex')};
  assert.equal((await post(setup,pass,a.headers)).status,403);
  assert.equal((await post(route,pass)).status,401);
  const approve=(seconds)=>db.prepare('UPDATE portfolio_owner SET setup_device=?, setup_expires=unixepoch()+? WHERE id=1 AND verifier IS NULL').bind(a.ref,seconds).run();
  await approve(-1);
  assert.equal((await post(setup,pass,a.headers)).status,403);
  await approve(7200);
  assert.equal((await post(setup,pass,b.headers)).status,403);
  assert.equal((await post(setup,pass,{Cookie:'__Host-portfolio-setup='+a.ref})).status,403);
  assert.equal((await post(setup,pass,{...a.headers,Origin:'https://wrong.example'})).status,404);
  assert.equal((await post(setup,{...pass,email:'other@example.com'},a.headers)).status,403);
  const approved=await (await get(setup,a.headers)).text();
  assert.match(approved,/data-mode="setup"/);
  assert.ok(approved.includes(owner)&&!approved.includes(a.ref));
  assert.ok(!(await (await get(setup,b.headers)).text()).includes(owner));
  // Exercise the actual form script against Web Crypto, without any real credentials.
  const code=Array.from(approved.matchAll(/<script nonce="[^"]+">([\s\S]*?)<\/script>/g)).at(-1)[1];
  const el=()=>({addEventListener(){},setAttribute(){},querySelector(){return {};}});
  const context={crypto,TextEncoder,document:{getElementById:el,body:{dataset:{mode:'setup'}}}};
  vm.runInNewContext(code,context);
  assert.equal(await context.derive(phrase),pass.proof);
  const enrollment=await post(setup,pass,a.headers);
  assert.equal(enrollment.status,204);
  assert.match(enrollment.headers.get('set-cookie'),/Secure; HttpOnly/);
  const after=await checkAccount();
  assert.equal(after.setup_device,null);
  assert.equal(after.setup_expires,0);
  assert.notEqual(after.verifier,pass.proof);
  assert.notEqual(after.verifier,phrase);
  assert.equal((await post(setup,{email:owner,proof:sha('invalid')},a.headers)).status,403);
  assert.equal((await approve(7200)).meta.changes,0);
  assert.ok(!(await (await get(setup,a.headers)).text()).includes(owner));
  const initial=cookies(enrollment,'session');
  const body=await (await get(route+'?days=all',initial)).text();
  assert.match(body,/رسالة اختبار &lt;b&gt;local&lt;\/b&gt;/);
  assert.match(body,/>Sign out</);
  assert.match(await (await get('/',initial)).text(),/>Dashboard<\/a>/);
  assert.equal((await post(route+'?logout=1',{},initial)).status,303);
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM owner_sessions').first()).n,0);
  assert.match(await (await get(route,initial)).text(),/Owner sign-in/);
  assert.equal((await post(route,{...pass,email:'other@example.com'})).status,401);
  assert.equal((await post(route,{...pass,proof:sha('wrong')})).status,401);
  const login=await post(route,{...pass,email:owner.toUpperCase()});
  assert.equal(login.status,204);
  const headers=cookies(login,'session');
  const panel=await get(route,headers);
  assert.match(await panel.text(),/Portfolio dashboard/);
  assert.match(panel.headers.get('content-security-policy'),/form-action 'self'/);
  assert.equal((await post(route+'?logout=1',{}, {...headers,Origin:'https://foreign.example'})).status,404);
  await db.prepare('UPDATE owner_sessions SET expires=0').run();
  assert.match(await (await get(route,headers)).text(),/Owner sign-in/);
  for(let i=0;i<5;i++)assert.equal((await post(route,{...pass,proof:sha('wrong')})).status,401);
  assert.equal((await post(route,pass)).status,429);
  console.log('Pages, D1, counts, contact deduplication, Arabic rendering, one-device activation, expiry, replay protection, password sign-in, logout and throttling passed.');
}finally{await mf.dispose();}
const bare=new Miniflare(opts);
try{
  assert.match(await (await bare.dispatchFetch(origin+'/')).text(),/data-static="true"/);
  assert.equal((await bare.dispatchFetch(origin+route)).status,404);
  console.log('Missing bindings keep the portfolio available with email drafts and no dashboard.');
}finally{await bare.dispose();}
