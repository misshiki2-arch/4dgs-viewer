import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';

const project = fileURLToPath(new URL('../',import.meta.url));
const library = {
  'lib/three.module.js':'build/three.module.js',
  'lib/three-LICENSE.txt':'LICENSE'
};
const demoFiles = [
  ...'index bonsai dropin dynamic_dropin dynamic_scenes garden stump truck vr'.split(' ').map(k=>k+'.html'),
  'js/util.js',
  ...'bonsai dynamic_scenes garden stump truck'.split(' ').map(k=>'assets/images/'+k+'.png'),
  ...Object.keys(library)
];
export const viewerFiles = Object.freeze([
  '4dgs_gpu_viewer.html',
  'js/common_4dgs_projection_contracts.js','js/gpu_quality_override_utils.js',
  ...'entry viewer panel settings description quality selection display camera operations loader read_worker input gpu pipelines radix save png_worker png observation observation_worker science science_pool science_state field_state'
    .split(' ').map(k=>'js/phase35_f/'+k+'.js'),
  ...['prepare','science','color','project','admit','focus','surface','output',...Array.from({length:16},(_,i)=>'fixed'+i)]
    .map(k=>'js/phase35_f/'+k+'.wgsl'),
  'js/phase35_f/NOTICE.txt',...Object.keys(library)
]);
const manifest = '.demo-sync-manifest.json';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const validName = name => typeof name==='string' && !/[\\:\0]/.test(name) &&
  name!==manifest && name!=='.demo-sync-pending' && name.split('/').every(part=>part && part!=='.' && part!=='..');

async function stat(file) {
  try { return await fs.lstat(file); }
  catch(e) { if(e.code!=='ENOENT')throw e; }
}

// A symlink anywhere in a managed destination could redirect a write or removal.
async function checked(root,name) {
  if(!validName(name))throw Error('invalid managed path: '+name);
  const dest=path.join(root,name);
  let cur=root;
  for(const part of name.split('/')){
    cur=path.join(cur,part);
    const info=await stat(cur);
    if(!info)break;
    if(cur===dest?!info.isFile():!info.isDirectory())throw Error('unsafe destination: '+cur);
  }
  return dest;
}

export async function readManifest(root,target='demo') {
  const file=path.join(root,manifest);
  const info=await stat(file);
  if(!info)return null;
  if(!info.isFile())throw Error('unsafe manifest');
  const m=JSON.parse(await fs.readFile(file,'utf8'));
  if(!['viewer','demo'].includes(target)||(m.schemaVersion!==2&&!(target==='demo'&&m.schemaVersion===1))||
     m.sourceRoot!=='demo'||m.destinationRoot!=='build/'+target||
     !Array.isArray(m.managedFiles)||new Set(m.managedFiles).size!==m.managedFiles.length||
     !m.managedFiles.every(validName)||
     (m.schemaVersion===2&&!m.managedFiles.every(n=>/^[0-9a-f]{64}$/.test(m.hashes?.[n]))))
    throw Error('invalid demo manifest');
  return m;
}

async function replace(dest,bytes) {
  await fs.mkdir(path.dirname(dest),{recursive:true});
  const tmp=dest+'.'+randomUUID()+'.tmp';
  await fs.writeFile(tmp,bytes,{flag:'wx'});
  await fs.rename(tmp,dest);
}

export async function syncDemo({target='demo',source=path.join(project,'demo'),root=path.join(project,'build',target),
    three=process.env.VIEWER_THREE_ROOT||path.join(project,'node_modules/three')}={}){
  if(!['viewer','demo'].includes(target))throw Error('unknown target');
  root=path.resolve(root);
  for(const dir of [path.dirname(root),root]){
    const info=await stat(dir);
    if(info&&!info.isDirectory())throw Error('unsafe build directory: '+dir);
  }
  const old=await readManifest(root,target);
  const v1=old?.schemaVersion===1?JSON.parse(await fs.readFile(new URL('demo-v1-viewer.json',import.meta.url))):null;
  const owned=new Set(old?.managedFiles);
  const files=new Map();
  for(const name of target==='viewer'?viewerFiles:demoFiles){
    files.set(name,library[name]?path.join(three,library[name]):path.join(source,name));
  }
  const pkg=JSON.parse(await fs.readFile(path.join(three,'package.json')));
  if(pkg.name!=='three'||pkg.version!=='0.160.0')throw Error('Viewer requires Three 0.160.0');
  const hashes=Object.create(null), writes=[], removals=[];
  // Preflight every collision before mutating the old build. v1 had no content hashes.
  for(const name of new Set([...owned,...files.keys()])){
    const dest=await checked(root,name);
    const actual=await stat(dest)?sha(await fs.readFile(dest)):null;
    const next=files.has(name)?sha(await fs.readFile(files.get(name))):null;
    if(next)hashes[name]=next;
    if(actual){
      const expected=old?.schemaVersion===1?v1[name]:old?.hashes[name];
      if(!owned.has(name)||expected!==actual||name.endsWith('.splat4d'))
        throw Error('unmanaged or modified file: '+name);
    }
    if(next===actual)continue;
    if(next)writes.push([name,dest]);
    else removals.push(dest);
  }
  const managedFiles=[...files.keys()].sort();
  const record={schemaVersion:2,sourceRoot:'demo',destinationRoot:'build/'+target,managedFiles,hashes};
  await fs.mkdir(root,{recursive:true});
  // No valid manifest while a partial update is visible to a new viewer process.
  const marker=path.join(root,'.demo-sync-pending');
  await fs.writeFile(marker,'sync in progress\n',{flag:'wx'});
  for(const [name,dest] of writes){
    const bytes=await fs.readFile(files.get(name));
    if(sha(bytes)!==hashes[name])throw Error('source changed during sync: '+name);
    await replace(dest,bytes);
  }
  for(const file of removals)await fs.unlink(file);
  await replace(path.join(root,manifest),JSON.stringify(record,null,2)+'\n');
  await fs.unlink(marker);
  return {copied:writes.length,skipped:files.size-writes.length,removed:removals.length,managedFileCount:files.size};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))
  console.log(JSON.stringify(await syncDemo({target:process.argv[2]})));
