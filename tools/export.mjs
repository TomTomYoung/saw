// Package this registry and its static, relative ES modules. No external bundler.
import fs from 'node:fs/promises';
import path from 'node:path';
import {works,validateWorks} from '../src/works/index.js';
const root=new URL('../',import.meta.url);
const read=(file,mode='utf8')=>fs.readFile(new URL(file,root),mode);
const output=process.argv[2]||'SAW-Games.html';
validateWorks(works);
const maps={},images={},imports={};
const mime={'.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
async function image(file){
  if(!images[file])images[file]='data:'+mime[path.extname(file)]+';base64,'+await read(file,'base64');
  return images[file];
}
for(const w of works){
  const src=maps[w.map]??=JSON.parse(await read(w.map));
  const world=w.build?w.build(structuredClone(src)):src;
  for(const file of w.images??[])await image(file);
  for(const a of Object.values(world.materials||{}))await image(a.url);
  for(const t of world.targets)for(const file of Object.values(t.art))await image(file);
}
async function scan(file){
  const key='saw/'+file;
  if(Object.hasOwn(imports,key))return;
  const deps=new Set();
  const js=(await read(file)).replace(/(\bfrom\s*|\bimport\s*)(['"])(\.\.?\/[^'"]+)\2/g,(_,part,q,id)=>{
    const dep=path.posix.join(path.posix.dirname(file),id);
    deps.add(dep);
    return part+q+'saw/'+dep+q;
  });
  imports[key]='data:text/javascript;base64,'+Buffer.from(js).toString('base64');
  for(const dep of deps)await scan(dep);
}
await scan('src/main.js');
let html=await read('index.html');
const startWork=process.argv[3];
if(startWork){
  if(!works.some(w=>w.id===startWork))throw Error('Unknown work '+startWork);
  html=html.replace('<body>','<body data-start-work="'+startWork+'">')
    .replace('id="chooseWork" href="?"','id="chooseWork" href="?case="');
}
for(const [tag,src] of html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g))
  {const css=await read(src);html=html.replace(tag,()=>'<style>'+css+'</style>');}
html=html.replace('href="assets/favicon.svg"','href="'+await image('assets/favicon.svg')+'"')
  .replace(/<a href="doc\/">[^<]+<\/a>/g,'')
  .replace('<script type="module" src="src/main.js"></script>',()=>[
    '<script id="packed-files" type="application/json">'+JSON.stringify({maps,images}).replace(/</g,'\\u003c')+'</script>',
    '<script type="importmap">'+JSON.stringify({imports})+'</script>',
    '<script type="module">import "saw/src/main.js";</script>'
  ].join('\n'));
await fs.writeFile(output,html);
console.log('Exported '+works.length+' works to '+output);
