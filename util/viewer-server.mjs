// Research viewer only. Importing this module never opens a listener.
import {createServer} from 'node:http';
import {open,realpath,lstat,readFile} from 'node:fs/promises';
import {pipeline} from 'node:stream/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {readManifest,viewerFiles} from '../scripts/sync-demo.mjs';

const project=fileURLToPath(new URL('../',import.meta.url));
const host='127.0.0.1', port=8080;
const prefix='/step21-validation3/publication/';
const normal=new Set(['bundle/population.splat4d','bundle/references/04/runtime.json']);
const retired=new Set(['/4dgs_gpu_reference.html','/demo/4dgs_gpu_viewer.html','/demo/4dgs_gpu_reference.html']);
const guide='現在の入口は /4dgs_gpu_viewer.html です。旧Phase 3は該当Stepの保存版、開発用FはStep1完了版、旧参照画面はStep2 Implement1の記録を参照してください。';
const mime={'.js':'text/javascript','.wgsl':'text/plain','.txt':'text/plain','.html':'text/html',
  '.json':'application/json','.png':'image/png'};

async function local(root,name){
  const file=path.join(root,name);
  if(await realpath(file)!==file || !(await lstat(file)).isFile())throw Error('invalid local file');
  return file;
}

export async function viewerHandler({
  science=process.env.VIEWER_SCIENCE,
  root=path.join(project,'build/viewer'),
  publication=path.resolve(project,'../reports/corrected-4dgs/phase4/step20/step20-implement1/reference-run')
}={}){
  root=path.resolve(root);
  publication=path.resolve(publication);
  const manifest=await readManifest(root,'viewer');
  const pending=await lstat(path.join(root,'.demo-sync-pending')).catch(e=>{if(e.code!=='ENOENT')throw e;});
  if(pending||manifest?.schemaVersion!==2)throw Error('Viewer build incomplete. Run npm run build:viewer');
  const site=new Set(viewerFiles);
  if(manifest.managedFiles.length!==site.size||manifest.managedFiles.some(name=>!site.has(name)))
    throw Error('Viewer file set mismatch');
  for(const name of site){
    const bytes=await readFile(await local(root,name));
    if(createHash('sha256').update(bytes).digest('hex')!==manifest.hashes[name])
      throw Error('Viewer content mismatch: '+name);
  }
  const registered=new Map(),aso='/science/aso/';
  if(science){
    science=path.resolve(science);
    const registry=JSON.parse(await readFile(await local(science,'registration.json'),'utf8'));
    if(registry.schema!=='aso-registration-v1'||!registry.files['manifest.json'])throw Error('incomplete science publication');
    for(const [name,[size,hash]] of Object.entries(registry.files)){
      if(!/^(manifest\.json|(?:0|50)-(?:(?:xyz|pressure|vx|vy|vz|page)-\d+\.bin|pages-\d+\.json))$/.test(name)||
         !Number.isSafeInteger(size)||size<1||size>1048576||!/^[a-f0-9]{64}$/.test(hash))throw Error('invalid publication entry');
      registered.set(aso+name,{name,size,hash});
    }
  }
  async function resolve(url){
    const entry=registered.get(url);
    if(entry)return local(science,entry.name);
    if(site.has(url.slice(1)))return local(root,url.slice(1));
    if(url.startsWith(prefix)&&normal.has(url.slice(prefix.length)))return local(publication,url.slice(prefix.length));
  }
  return async (req,res)=>{
    const end=status=>{res.statusCode=status;res.end();};
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Cross-Origin-Opener-Policy','same-origin');
    res.setHeader('Cross-Origin-Embedder-Policy','require-corp');
    res.setHeader('Cross-Origin-Resource-Policy','same-origin');
    res.setHeader('X-Content-Type-Options','nosniff');
    if(req.headers.host!==host+':'+port)return end(403);
    if(!['GET','HEAD'].includes(req.method))return end(405);
    const url=req.url.split('?',1)[0];
    if(!url.startsWith('/')||url.includes('..')||url.includes('%')||url.includes('\\'))return end(404);
    if(retired.has(url)){
      res.statusCode=410;
      res.setHeader('Content-Type','text/plain; charset=utf-8');
      res.setHeader('Content-Length',Buffer.byteLength(guide));
      return res.end(req.method==='HEAD'?undefined:guide);
    }
    let handle;
    try{
      const file=await resolve(url);
      if(!file)return end(404);
      handle=await open(file,'r');
      const info=await handle.stat();
      if(!info.isFile())return end(404);
      const entry=registered.get(url);
      if(entry){
        if(info.size!==entry.size)return end(409);
        res.setHeader('X-Observation-SHA256',entry.hash);
        if(entry.name==='manifest.json'&&createHash('sha256').update(await readFile(file)).digest('hex')!==entry.hash)return end(409);
      }
      res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');
      res.setHeader('Content-Length',info.size);
      if(req.method==='HEAD'||!info.size)return end(200);
      await pipeline(handle.createReadStream({autoClose:false}),res);
    }catch(e){
      if(res.headersSent||res.destroyed)res.destroy();
      else end(e.code==='ENOENT'?404:500);
    }finally{
      if(handle)await handle.close();
    }
  };
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const handler=await viewerHandler({publication:process.argv[2]});
  const server=createServer((req,res)=>handler(req,res).catch(()=>res.destroy()));
  const shutdown=()=>{server.close();server.closeAllConnections();};
  process.once('SIGINT',shutdown);
  process.once('SIGTERM',shutdown);
  server.listen(port,host,()=>console.log('http://'+host+':'+port+'/4dgs_gpu_viewer.html'));
}
