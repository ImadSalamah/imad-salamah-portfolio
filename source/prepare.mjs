import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const text=file=>readFileSync(file,'utf8');
const html=text('app/portfolio.html');
const route=text('app/route.ts');
const copy=route.match(/^const requestCopy = '([^']+)';/m)?.[1];
if (!copy) throw new Error('Missing degree request link');
if(!process.argv.includes('--site')) {
  const { renderExperience }=await import('../app/experience.ts');
  const preview=renderExperience(html)
    .replace('<html lang="en">','<html lang="en" data-static="true">')
    .replace('__DEGREE_ACTION__',copy)
    .replace('<!--owner-tools-->','')
    .replace(/^.*(?:rel="canonical"|property="og:url").*\n/gm,'')
    .replace('"url":"__SITE_ORIGIN__/",','')
    .replaceAll('__SITE_ORIGIN__/','./');
  if(preview.includes('__SITE_')||!preview.includes('data-static="true"'))throw new Error('Invalid static preview');
  writeFileSync('dist/index.html',preview);
  console.log('Updated the static preview in dist.');
} else {
  const segment=process.env.OWNER_ROUTE;
  const project=process.env.OWNER_PROJECT_ID;
  const email=process.env.OWNER_EMAIL?.trim().toLowerCase();
  if(!segment || !/^[a-z][a-z0-9-]{3,80}$/.test(segment) || ['dashboard','owner','public','admin'].includes(segment))
    throw new Error('Set OWNER_ROUTE to a private path segment without slashes.');
  if(!project || !/^[a-zA-Z0-9_-]{6,100}$/.test(project) || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw new Error('Supply OWNER_PROJECT_ID and OWNER_EMAIL for the owner-only Site.');
  // A unique build directory prevents a previous route from surviving a rename.
  const out=resolve('.site-build',String(Date.now()));
  mkdirSync(out,{recursive:true});
  for(const item of ['app','db','drizzle']) cpSync(item,resolve(out,item),{recursive:true});
  cpSync('dist',resolve(out,'public'),{recursive:true,filter:file=>basename(file)!=='index.html'});
  mkdirSync(resolve(out,'app',segment));
  cpSync('source/owner-route.ts.in',resolve(out,'app',segment,'route.ts'));
  const owner=text('source/owner.ts.in')
    .replace('__OWNER_PROJECT__',()=>JSON.stringify(project))
    .replace('__OWNER_EMAIL__',()=>JSON.stringify(email));
  writeFileSync(resolve(out,'app/owner.ts'),owner);
  writeFileSync(resolve(out,'app/route.ts'),route.replace('__DASHBOARD_SEGMENT__',segment));
  console.log('Prepared the application for the Sites Vinext starter under '+out);
}
