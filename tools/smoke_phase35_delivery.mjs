// Exercise the actual sync and HTTP handler entirely in-process, with no socket.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {Writable} from 'node:stream';
import {createHash} from 'node:crypto';
import {syncDemo,readManifest} from '../scripts/sync-demo.mjs';
import {viewerHandler} from '../util/viewer-server.mjs';

const [scratch,publication,v1Demo,v2Demo]=process.argv.slice(2);
await fs.mkdir(scratch);
const source=path.join(scratch,'source'),root=path.join(scratch,'build/viewer');
await fs.cp('demo',source,{recursive:true});
const manifestName='.demo-sync-manifest.json';
const digest=b=>createHash('sha256').update(b).digest('hex');
const migrations=[];
for(const [i,oldDemo] of [v1Demo,v2Demo].entries()){
  const demo=path.join(scratch,'old'+i);
  await fs.cp(oldDemo,demo,{recursive:true});
  const old=await readManifest(demo);
  assert.equal(old.schemaVersion,i+1);
  const migrate=()=>syncDemo({root:demo,source});
  const other=path.join(demo,'personal.splat4d'),manifest=path.join(demo,manifestName);
  await fs.writeFile(other,'keep',{flag:'wx'});
  const legacy=path.join(demo,'4dgs_gpu_viewer.html');
  const previous=await fs.readFile(legacy);
  if(!i){
    // v1 had no hashes. A name outside the known set proves no ownership.
    await fs.writeFile(manifest,JSON.stringify({...old,managedFiles:old.managedFiles.concat('unknown.js')}));
    await fs.writeFile(path.join(demo,'unknown.js'),'unverified');
    await assert.rejects(migrate,/unknown.js/);
    assert.equal(await fs.readFile(path.join(demo,'unknown.js'),'utf8'),'unverified');
    await fs.writeFile(manifest,JSON.stringify(old));
  }else{
    const changed=Buffer.from(previous);changed[0]^=1;
    await fs.writeFile(legacy,changed);
    await assert.rejects(migrate,/modified/);
    assert.deepEqual(await fs.readFile(legacy),changed);
    await fs.writeFile(legacy,previous);
  }
  for(const n of old.managedFiles)await fs.access(path.join(demo,n));
  const result=await migrate();
  const current=await readManifest(demo);
  assert.deepEqual(current,await readManifest('build/demo'));
  const obsolete=old.managedFiles.filter(k=>!current.managedFiles.includes(k));
  for(const n of obsolete)await assert.rejects(fs.stat(path.join(demo,n)),{code:'ENOENT'});
  assert.equal(result.removed,obsolete.length);
  assert.equal(await fs.readFile(other,'utf8'),'keep');
  migrations.push(result);
}

const file=n=>path.join(root,n);
const sync=()=>syncDemo({target:'viewer',root,source});
const first=await sync();
assert.equal((await sync()).copied,0);
const entry='js/phase35_f/entry.js';
const src=path.join(source,entry),prior=await fs.stat(src);
const edit=(await fs.readFile(src,'utf8')).replace('initial','INITIAL');
assert.notEqual(edit,await fs.readFile(file(entry),'utf8'));
await fs.writeFile(src,edit);
await fs.utimes(src,prior.atime,prior.mtime);
assert.equal((await sync()).copied,1);
assert.equal(await fs.readFile(file(entry),'utf8'),edit);
const manifest=file(manifestName);
const valid=await fs.readFile(manifest),m=JSON.parse(valid);
const serve=()=>viewerHandler({root,publication});
for(const corrupt of ['{',JSON.stringify({...m,managedFiles:['../escape']}),
    JSON.stringify({...m,destinationRoot:'build/demo'}),JSON.stringify({...m,schemaVersion:1})]){
  await fs.writeFile(manifest,corrupt);
  await assert.rejects(sync);
  await assert.rejects(serve);
}
await fs.writeFile(manifest,JSON.stringify({...m,managedFiles:m.managedFiles.filter(n=>n!==entry)}));
await assert.rejects(serve,/set mismatch/);
await assert.rejects(sync,/unmanaged/); // even when source and destination match
await fs.writeFile(manifest,JSON.stringify({...m,managedFiles:[...m.managedFiles,'out.js'],hashes:{...m.hashes,'out.js':m.hashes[entry]}}));
await assert.rejects(serve,/set mismatch/);
await fs.writeFile(manifest,valid);
const pending=file('.demo-sync-pending');
await fs.writeFile(pending,'incomplete');await assert.rejects(sync);await assert.rejects(serve);await fs.unlink(pending);
const unmanaged=file('js/out.js');
await fs.writeFile(unmanaged,'mine',{flag:'wx'});
const extra=await viewerHandler({root,publication});
await fs.writeFile(file(entry),'modified');
await assert.rejects(serve,/content mismatch/);
await assert.rejects(sync,/modified/);
await fs.unlink(file(entry));await assert.rejects(serve);
await fs.symlink(unmanaged,file(entry));
await assert.rejects(sync,/unsafe/);await assert.rejects(serve);
assert.equal(await fs.readFile(unmanaged,'utf8'),'mine');

const viewerRoot=process.env.VIEWER_CPU_DEMO_ROOT??'build/viewer';
const handler=await viewerHandler({root:viewerRoot,publication});
const prefix='/step21-validation3/publication/';
async function request(url,method='GET',host='127.0.0.1:8080',serve=handler,abort=false){
  const headers={},chunks=[];
  const res=new Writable({write(bytes,_,done){
    chunks.push(bytes);
    if(abort)this.destroy(Error('fixture disconnect'));
    done();
  }});
  res.statusCode=200; // Node ServerResponse initial status before streaming.
  res.setHeader=(k,v)=>headers[k.toLowerCase()]=v;
  await serve({url,method,headers:{host}},res);
  assert.ok(res.writableEnded||res.destroyed);
  return {status:res.statusCode,headers,body:Buffer.concat(chunks),ended:res.writableEnded};
}
for(const [url,status] of [['/personal.splat4d',404],['/../package.json',404],['/%2e%2e/x',404],
    ['/js/phase35_entry.js',404],['/js/AGENTS.md',404],['/index.html',404],[prefix+'reader.stdout.log',404]]){
  assert.equal((await request(url)).status,status);
}
assert.equal((await request('/4dgs_gpu_viewer.html','GET','other')).status,403);
assert.equal((await request('/4dgs_gpu_viewer.html','POST')).status,405);
assert.equal((await request('/js/out.js','GET',undefined,extra)).status,404);
for(const url of ['/4dgs_gpu_reference.html','/demo/4dgs_gpu_viewer.html','/demo/4dgs_gpu_reference.html']){
  const r=await request(url+'?a=b');
  assert.equal(r.status,410);
  assert(!r.headers.location);
  assert.match(r.headers['content-type'],/utf-8/);
  assert.match(r.body.toString(),/4dgs_gpu_viewer\.html.*Step1.*Implement1/);
  assert.equal((await request(url,'HEAD')).body.length,0);
}
for(const n of ['science/field/manifest.json','science/field/50-samples.json','science/field/50-x-0.bin',
  ...['panel','worker','data','query','math'].map(s=>'js/phase35_f/field_'+s+'.js'),
  'js/viewer_app_gpu.js','js/phase35_f/evidence.js','js/phase35_f/project-detail.wgsl',
  'gpu_transform_single_item_check.html','lib/OrbitControls.js',manifestName,'demo/index.html'])
  assert.equal((await request('/'+n)).status,404);
for(const n of ['result.json','receipt.json','worker-exit.json','reader-exit.json','bundle/index.json',
  'bundle/population.json','bundle/references/03/runtime.json','bundle/references/04/gt.png'])
  assert.equal((await request(prefix+n,'HEAD')).status,404);
const prod=await readManifest(viewerRoot,'viewer');
const page='4dgs_gpu_viewer.html',base='js/phase35_f/';
const html=(await fs.readFile('demo/'+page,'utf8'));
const imports=JSON.parse(html.match(/<script type="importmap">([^<]+)<\/script>/)[1]).imports;
assert.deepEqual(imports,{three:'./lib/three.module.js'});
const site=new Set([page,base+'NOTICE.txt','lib/three-LICENSE.txt']);
const thirdParty={'lib/three-LICENSE.txt':'LICENSE','lib/three.module.js':'build/three.module.js'};
for(const name of site){
  const r=await request('/'+name);
  assert.equal(r.status,200,name);
  assert.equal(digest(r.body),prod.hashes[name],name);
  const original=thirdParty[name]?path.join(process.env.VIEWER_THREE_ROOT||'node_modules/three',thirdParty[name]):'demo/'+name;
  assert.deepEqual(r.body,await fs.readFile(original));
  assert.equal(r.headers['content-type'],name===page?'text/html':name.endsWith('.js')?'text/javascript':'text/plain');
  if(!thirdParty[name]&&(name===page||name.endsWith('.js'))){
    for(const [,spec] of r.body.toString().matchAll(/(?:\bfrom\s+|\bimport\(|new URL\()['"]([^'"]+)['"]/g)){
      if(spec==='three')site.add(imports.three.slice(2));
      else if(spec.endsWith('.js'))site.add(path.posix.join(path.dirname(name),spec));
    }
  }
  if(name===base+'pipelines.js'){
    const {compile}=await import('../demo/js/phase35_f/pipelines.js');
    const fake={createShaderModule:()=>({}),createRenderPipelineAsync:async()=>({}),createComputePipelineAsync:async()=>({})};
    const science=compile(fake,'bgra8unorm',async file=>{site.add(base+file+'.wgsl');return '';},{science:true,pick:true,L:1});
    await Promise.all([science.ready,science.focus,science.picking]);
    assert(site.has(base+'science.wgsl'));
    for(const L of [1,9]){
      const programs=compile(fake,'bgra8unorm',async file=>{site.add(base+file+'.wgsl');return '';},{L});
      await Promise.all([programs.ready,programs.focus]);
      assert.equal(site.has(base+'color.wgsl'),L>1);
    }
  }
}
assert.deepEqual([...site].sort(),prod.managedFiles);
assert.equal((await request('/'+page+'?a=b')).status,200);
const openPopulation=async()=>{const matches=[];
  for(const fd of await fs.readdir('/proc/self/fd')){
    const link=await fs.readlink('/proc/self/fd/'+fd).catch(()=>null);
    if(link?.endsWith('population.splat4d'))matches.push(fd);
  }
  return matches;
};
const before=await openPopulation();
const population=prefix+'bundle/population.splat4d',camera=prefix+'bundle/references/04/runtime.json';
const head=await request(population,'HEAD');
assert.equal(head.status,200);
assert.equal(head.headers['content-length'],844714388);
assert.equal(head.body.length,0);
assert.equal(head.headers.etag,undefined);
assert.equal(head.headers['last-modified'],undefined);
const cam=await request(camera);
assert.equal(cam.status,200);
assert.equal(cam.headers['content-type'],'application/json');
assert.equal(JSON.parse(cam.body).camera.frame.effective_time,16.6);
const aborted=await request(population,'GET',undefined,handler,true);
assert.ok(!aborted.ended&&aborted.body.length>0&&aborted.body.length<844714388);
assert.deepEqual(await openPopulation(),before);
const independent=path.join(scratch,'unpublished');
await fs.mkdir(path.join(independent,'bundle/references/04'),{recursive:true});
// Use synthetic input so the normal path is exercised without any index or production data copy.
await fs.writeFile(path.join(independent,'bundle/population.splat4d'),'mock');
await fs.writeFile(path.join(independent,'bundle/references/04/runtime.json'),'{}');
const isolated=await viewerHandler({root:viewerRoot,publication:independent});
assert.equal((await request(population,'GET',undefined,isolated)).body.toString(),'mock');
assert.equal((await request(camera,'GET',undefined,isolated)).status,200);
assert.equal((await request(prefix+'bundle/manifest.json','GET',undefined,isolated)).status,404);
console.log(JSON.stringify({first,site:site.size,migrations,contentCheck:true,disconnect:aborted.body.length,independent:true}));
