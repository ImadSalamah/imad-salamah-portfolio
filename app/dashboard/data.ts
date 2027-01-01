import {skillNames,isProjectKey,isSkillKey} from '../content';
export const ranges = ['7', '30', '90', 'all'] as const;
export type Range = (typeof ranges)[number];
export const pageSize = 10;
export type Totals = [number, number, number, number];
export type Point = { date: string, values: Totals };
export type EventRow = { day: string, event: string, total: number };
export type Letter = { name: string, email: string, message: string, received_at: string };

const dayMS = 86400000;
const dayString = (ms:number) => new Date(ms).toISOString().slice(0,10);
const dayStamp = (date:string) => Date.parse(date + 'T00:00:00Z');
const blank = (): Totals => [0,0,0,0];

export function filters(url: URL, now: Date) {
  const params = url.searchParams;
  const range = ranges.find(value=>value===params.get('days')) ?? '7';
  const today = dayString(now.getTime());
  const start = range === 'all' ? '0001-01-01' : dayString(dayStamp(today)-(Number(range)-1)*dayMS);
  const end = dayString(dayStamp(today)+dayMS);
  const page = Number(params.get('page'));
  return {range, today, start, end, page:Number.isSafeInteger(page) && page>0 && page<=1000000 ? page : 1};
}

export function summarize(rows: EventRow[], dates: ReturnType<typeof filters>) {
  const {range,start,today}=dates;
  const valid = rows.filter(row => /^\d{4}-\d{2}-\d{2}$/.test(row.day) && row.day>=start && row.day<=today && Number.isFinite(dayStamp(row.day)) && Number.isSafeInteger(row.total) && row.total > 0);
  const from = range==='all' ? valid.reduce((first,row)=>row.day < first ? row.day : first, today) : start;
  const monthly = dayStamp(today)-dayStamp(from) >= 90*dayMS;
  const values = new Map<string,Totals>();
  const projects:Record<string,number> = {};
  const skills:Record<string,number> = Object.fromEntries(Object.keys(skillNames).map(id=>[id,0]));
  const totals=blank();
  const dateKey = (d:string) => monthly ? d.slice(0,7)+'-01' : d;
  // Fill days with no events so a quiet week is drawn on the right scale.
  for (const d=new Date(dayStamp(dateKey(from))); d.getTime()<=dayStamp(today);) {
    values.set(dayString(d.getTime()),blank());
    if (monthly) d.setUTCMonth(d.getUTCMonth()+1);
    else d.setUTCDate(d.getUTCDate()+1);
  }
  for (const {event,day,total} of valid) {
    const point=values.get(dateKey(day));
    if (!point) continue;
    let index:number;
    if (event==='page') index=0;
    else if (event==='cv-download') index=2;
    else if (event==='messages') index=3;
    else {
      if(event.startsWith('skill-')&&isSkillKey(event.slice(6))) {
        skills[event.slice(6)]=(skills[event.slice(6)]||0)+total;
        continue;
      }
      if(!isProjectKey(event))continue;
      projects[event]=(projects[event]||0)+total;
      index=1;
    }
    totals[index]+=total;
    point[index]+=total;
  }
  const points:Point[] = Array.from(values,([date,values])=>({date,values}));
  return { from, monthly, points, projects, skills, totals };
}

export async function readDashboard(db:D1Database, url: URL, now: Date) {
  const dates=filters(url,now);
  const {start,end,page}=dates;
  const inbox = (n:number) => db.prepare(
    'SELECT name, email, message, received_at FROM contact_messages WHERE received_at >= ? AND received_at < ? ORDER BY received_at DESC, id DESC LIMIT ? OFFSET ?'
  ).bind(start,end,pageSize,(n-1)*pageSize);
  const [activity,counts,letters] = await db.batch([
    db.prepare('SELECT day, event, total FROM portfolio_activity WHERE day >= ? AND day < ?').bind(start,end),
    db.prepare("SELECT substr(received_at,1,10) AS day, 'messages' AS event, COUNT(*) AS total FROM contact_messages WHERE received_at >= ? AND received_at < ? GROUP BY 1").bind(start,end),
    inbox(page),
  ]);
  const summary=summarize([...activity.results,...counts.results] as EventRow[],dates);
  const pages=Math.max(1,Math.ceil(summary.totals[3]/pageSize));
  const current=Math.min(page,pages);
  const messages=page===current ? letters.results as Letter[] : (await inbox(current).all<Letter>()).results;
  return { ...summary,range:dates.range,today:dates.today,now,pages,page:current,messages };
}
export type Report = Awaited<ReturnType<typeof readDashboard>>;
