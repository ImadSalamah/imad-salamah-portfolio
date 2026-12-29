import { DatabaseSync } from 'node:sqlite';
import { readFileSync as read } from 'node:fs';
import { strict as assert } from 'node:assert';
import { readDashboard } from '../app/dashboard/data.ts';
import { renderDashboard } from '../app/dashboard/render.ts';

const db=new DatabaseSync(':memory:');
for(const name of ['0000_redundant_maestro','0001_portfolio_activity'])
  db.exec(read('drizzle/'+name+'.sql','utf8'));
const adapter={
  batch: async statements=>Promise.all(statements.map(s=>s.all())),
  prepare(sql){
    const prepared=db.prepare(sql);
    return {bind:(...params)=>({all:async()=>({results:prepared.all(...params)})})};
  }
};
const now=new Date('2027-01-02T19:40:00Z');
const load=q=>readDashboard(adapter,new URL('https://example.org/?'+q),now);
const empty=await load('');
assert.equal(empty.points.length,7);
assert.deepEqual(empty.totals,[0,0,0,0]);
assert.equal((await load('days=all')).points.length,1);
const activity=db.prepare('INSERT INTO portfolio_activity VALUES(?,?,?)');
for(const values of [
 ['2026-12-26','page',100],['2026-12-27','page',3],['2027-01-02','page',1],
 ['2027-01-02','cv-download',3],['2027-01-02','clinic',4],['2027-01-01','nursery',1],
 ['2026-12-30','retail',2],['2027-01-03','page',7],['2026-06-12','page',10],
]) activity.run(...values);
const save=db.prepare('INSERT INTO contact_messages VALUES(?,?,?,?,?)');
const body='نص تجريبي <img src=x> & </script><script>alert(1)</script>';
for(let i=0;i<12;i++) save.run('id-'+i,'<b>Test</b>','test+tag@example.org',body,'2027-01-02 02:'+String(i).padStart(2,'0')+':00');
save.run('old','old','old@example.org','old','2026-12-26 23:59:59');
const report=await load('days=7');
assert.equal(report.from,'2026-12-27');
assert.deepEqual(report.totals,[4,7,3,12]);
assert.equal(report.pages,2);
assert.equal(report.messages.length,10);
assert.ok(report.messages[0].received_at.endsWith('02:11:00'));
assert.equal((await load('days=30')).points.length,30);
assert.equal((await load('days=90')).points.length,90);
assert.deepEqual((await load('days=30')).totals,[104,7,3,13]);
assert.deepEqual((await load('days=all')).totals,[114,7,3,13]);
assert.equal((await load('days=all')).monthly,true);
assert.equal((await load('page=2')).messages.length,2);
assert.equal((await load('days=other&page=-3')).page,1);
assert.equal((await load('page=22')).page,2);
const html=renderDashboard(report,{css:'',client:'',nonce:'testing'});
assert.ok(html.includes('نص تجريبي &lt;img src=x&gt;'));
assert.ok(html.includes('&lt;b&gt;Test&lt;/b&gt;'));
assert.ok(html.includes('mailto:test%2Btag@example.org'));
assert.ok(!html.includes('<script>alert(1)'));
assert.ok(!html.includes('old@example.org'));
db.close();
console.log('Dashboard aggregation, UTC boundaries, pagination, escaping and Arabic text passed.');
