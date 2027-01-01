import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { cpSync, mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { resolve, extname } from 'node:path';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const out='cloudflare-dist';
rmSync(out,{recursive:true,force:true});
mkdirSync(out);
// Copy just browser assets. Never deploy repository-root uploads, settings,
// test fixtures, credentials, database files or private account metadata.
for(const name of ['certificates','fonts','keys','licences','motion','profile','mark.svg','style.css','app.js','frames.js','motion.js','navigation.js','skills.js']) {
  cpSync('dist/'+name,resolve(out,name),{recursive:true});
}
for(const name of readdirSync(out,{recursive:true})) {
  if(/(university|degree|diploma|UN Cer|\.env|\.sqlite|\.ts$|^qa-)/i.test(name))
    throw new Error('Unexpected content in public assets: '+name);
}
const text=path=>readFileSync(path,'utf8');
const requestLink=text('app/route.ts').match(/^const requestCopy = '([^']+)';/m)?.[1];
if (!requestLink) throw new Error('Missing public degree contact link');
const schema=['0000_redundant_maestro','0001_portfolio_activity'].map(name=>
  text('drizzle/'+name+'.sql').trim().replace(/^CREATE TABLE /,'CREATE TABLE IF NOT EXISTS '));
const options={
  entryPoints:['cloudflare/worker.ts'], outfile:out+'/_worker.js',
  bundle:true, format:'esm', target:'es2022', platform:'neutral',
  conditions:['workerd','worker','browser'],external:['cloudflare:workers'],
  minify:true,legalComments:'none',alias:{'@':resolve('.')},
  define:{PUBLIC_DEGREE_LINK:JSON.stringify(requestLink),BASE_TABLES:JSON.stringify(schema)},
  plugins:[{name:'private-templates',setup(builder){
    builder.onResolve({filter:/\?raw$/},item=>({path:resolve(item.resolveDir,item.path.slice(0,-4)),namespace:'source-text'}));
    builder.onLoad({filter:/.*/,namespace:'source-text'},item=>({contents:text(item.path),loader:'text'}));
  }}],
};
await build(options);
const worker=text(options.outfile);
if(/oai-authenticated-user|__DASHBOARD_SEGMENT__|\.openai\/hosting|appgprj_/.test(worker)) throw new Error('Unexpected deployment-specific dependency');
// Static assets are handled by the Pages CDN, including the WebP sequences.
writeFileSync(out+'/_routes.json',JSON.stringify({version:1,include:['/*'],exclude:[
 '/motion/*','/keys/*','/profile/imad-salamah.jpg','/profile/imad-salamah-preview.jpg','/certificates/*','/fonts/*','/licences/*',
 ...readdirSync(out).filter(s=>['.svg','.css','.js'].includes(extname(s))&&!s.startsWith('_')).map(s=>'/'+s)
]},null,2));
writeFileSync(out+'/_headers','/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n');
writeFileSync(out+'/404.html','<!doctype html><html lang="en"><meta charset="utf-8"><title>Page not found</title><p>Page not found. <a href="/">View the portfolio</a></p></html>');
console.log('Built the Pages project in '+out);
