import {readFile, readdir, mkdir, writeFile, copyFile} from 'node:fs/promises';
import {join, extname} from 'node:path';
const assets={};
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml'};
async function collect(dir, prefix='') {
  for(const entry of await readdir(dir,{withFileTypes:true})) {
    const key=prefix+'/'+entry.name;
    if(entry.isDirectory()) await collect(join(dir,entry.name),key);
    else { const type=mime[extname(entry.name)]; if(!type) throw Error(`Unsupported asset: ${key}`); assets[key]={type,body:await readFile(join(dir,entry.name),'utf8')}; }
  }
}
await collect('dist/client');
await mkdir('dist/server',{recursive:true});
await mkdir('dist/.openai',{recursive:true});
const worker=await readFile('worker/index.js','utf8');
await writeFile('dist/server/index.js',worker+'\nconst assets='+JSON.stringify(assets)+';\nexport default createWorker(assets);\n');
await copyFile('.openai/hosting.json','dist/.openai/hosting.json');
console.log('Built country-aware Worker with bundled React assets.');
