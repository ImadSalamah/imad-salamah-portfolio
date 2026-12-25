// Usage: node source/pack.mjs /path/to/rendered-frames [asset...]
import {readFileSync,writeFileSync,copyFileSync,mkdirSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const home=dirname(fileURLToPath(import.meta.url));
const root=process.argv[2]||join(home,'art/frames'),out=join(home,'../dist/motion');
const keys=process.argv.length>3?process.argv.slice(3):['console','clinic','retail','nursery'];
mkdirSync(out,{recursive:true});
for(const name of keys){
  copyFileSync(join(root,name+'.webp'),join(out,name+'.webp'));
  if(name==='console')continue;
  const count=41,first=20;
  const table=Buffer.alloc(4*(count+1));let offset=table.length;
  const body=Array.from({length:count},(_,index)=>{
    table.writeUInt32LE(offset,index*4);
    if(index===first)return Buffer.alloc(0);
    const bytes=readFileSync(join(root,name+String(index).padStart(2,'0')+'.webp'));
    if(bytes.toString('ascii',8,12)!=='WEBP')throw Error('Invalid asset '+name);
    offset+=bytes.length;return bytes;
  });
  table.writeUInt32LE(offset,count*4);
  writeFileSync(join(out,name+'.bin'),Buffer.concat([table,...body]));
  console.log(name,count+' views',offset);
}
