import fs from 'node:fs/promises';
import path from 'node:path';
import {validateWorks,works} from '../src/works/index.js';
import {validateWorld} from '../src/core/validation.js';
const root=new URL('../',import.meta.url);
validateWorks(works);
const errors=[], assets=new Set();
for(const work of works){
  for(const file of work.images??[])assets.add(file);
  const source=JSON.parse(await fs.readFile(new URL(work.map,root),'utf8'));
  const world=work.build?work.build(source):source;
  errors.push(...validateWorld(world,work).map(e=>work.id+': '+e));
  for(const m of Object.values(world.materials||{}))assets.add(m.url);
  for(const t of world.targets)for(const asset of Object.values(t.art))assets.add(asset);
}
for(const asset of assets)try{await fs.access(new URL(asset,root));}catch{errors.push('Missing asset: '+asset);}
async function imports(dir){for(const entry of await fs.readdir(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory())await imports(file);else if(file.endsWith('.js')){const source=await fs.readFile(file,'utf8');for(const m of source.matchAll(/(?:from|import)\s*['"]([^'"]+)['"]/g)){if(m[1].startsWith('.'))try{await fs.access(path.resolve(dir,m[1]));}catch{errors.push('Missing import: '+file+' '+m[1]);}}}}}
await imports(new URL('src',root).pathname);
if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}else console.log(`Validated ${works.length} works, event commands and ${assets.size} asset paths.`);
