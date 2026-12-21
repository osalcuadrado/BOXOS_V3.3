import {readdir,readFile,writeFile,mkdir} from 'node:fs/promises';
import {join,resolve,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {deflateRawSync,crc32} from 'node:zlib';

export async function portableZip(root) {
 const entries=new Map();
 async function addDir(dir){
  for(const item of (await readdir(join(root,dir),{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){
   const file=dir+'/'+item.name;
   if(item.isDirectory())await addDir(file);
   else if(item.isFile())entries.set(file,await readFile(join(root,file)));
  }
 }
 await addDir('public');
 for(const file of ['server/portable.mjs','server/feedback.mjs','server/accounts.mjs','scripts/package.mjs','scripts/build-engine.mjs','scripts/render-build.sh','README.md','Dockerfile','.dockerignore','.env.example','render.yaml','.gitignore','engine/Cargo.toml','engine/Cargo.lock','package.json'])entries.set(file,await readFile(join(root,file)));
 for(const name of (await readdir(join(root,'drizzle'))).filter(n=>n.endsWith('.sql')).sort())entries.set('drizzle/'+name,await readFile(join(root,'drizzle',name)));
 await addDir('engine/src');
 await addDir('tests');
 const files=[],directory=[];let offset=0;
 for(const [name,body] of entries){
  const label=Buffer.from(name),packed=deflateRawSync(body,{level:7}),crc=crc32(body),date=(46<<9)|(12<<5)|15;
  const local=Buffer.alloc(30);local.writeUInt32LE(0x04034b50);local.writeUInt16LE(20,4);local.writeUInt16LE(0x800,6);local.writeUInt16LE(8,8);local.writeUInt16LE(date,12);
  local.writeUInt32LE(crc,14);local.writeUInt32LE(packed.length,18);local.writeUInt32LE(body.length,22);local.writeUInt16LE(label.length,26);
  const central=Buffer.alloc(46);central.writeUInt32LE(0x02014b50);central.writeUInt16LE(20,4);local.copy(central,6,4,28);central.writeUInt32LE(offset,42);
  files.push(local,label,packed);directory.push(central,label);offset+=local.length+label.length+packed.length;
 }
 const folder=Buffer.concat(directory),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(entries.size,8);end.writeUInt16LE(entries.size,10);end.writeUInt32LE(folder.length,12);end.writeUInt32LE(offset,16);
 return Buffer.concat([...files,folder,end]);
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const dest=resolve(process.argv[2]||'PIT_Box_OS_V3.zip');await mkdir(dirname(dest),{recursive:true});await writeFile(dest,await portableZip(resolve(import.meta.dirname,'..')));console.log(dest);
}
