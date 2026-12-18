import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {context,load,root} from './step123_interactive_fixture.mjs';
import {spl4Fixture} from './step21_adopted_bundle_fixture.mjs';
import {cpuDevice} from './phase35_cpu_transport.mjs';
import {transport,deferred} from './step123_gpu_transport_fixture.mjs';

transport();
const {openPhase35}=await load(root+'/phase35_backend.js');
const {parseSplat4DV2}=await load(root+'/splat4d_parser_v2.js');
const {restoreQuality,readQuality,storeDefaultQuality}=await load(root+'/phase35_scene.js');
const raw=parseSplat4DV2(spl4Fixture()),results=[];
async function rejectAt(stage,prepare,pattern){
  const t=cpuDevice(context),before=deferred(),release=deferred();let current=true;
  prepare(t,before,release);
  const canvas={getContext:t.gpuContext};
  const opening=openPhase35({raw,scene:1,canvas,statusCanvas:canvas,isCurrent:()=>current,onLost(){}});
  const reject=assert.rejects(opening,pattern);
  if(stage==='scene changed during upload'){
    await before.promise;current=false;
    assert.ok(t.resources.every(r=>r.destroyCount===0));release.resolve();
  }
  await reject;assert.ok(t.resources.every(r=>r.destroyCount===1));
  results.push({stage,owned:t.resources.length,everyResourceReclaimedOnce:true});
}
await rejectAt('adapter limit',t=>{t.gpu.limits.maxComputeWorkgroupSizeX=64;},/unsupported-maxComputeWorkgroupSizeX/);
await rejectAt('small scene tile binding',t=>{t.gpu.limits.maxStorageBufferBindingSize=1024;},/unsupported-maxStorageBufferBindingSize/);
await rejectAt('small scene save buffer',t=>{t.gpu.limits.maxBufferSize=524288;},/unsupported-maxBufferSize/);
await rejectAt('partial allocation',t=>{
  const allocate=t.gpu.createBuffer;t.gpu.createBuffer=d=>{if(d.label==='phase35-offsets')throw Error('modeled allocation failure');return allocate(d);};
},/allocation failure/);
await rejectAt('scene changed during upload',(t,before,release)=>{t.hooks.wait=()=>{before.resolve();return release.promise;};},/phase35-scene/);
await rejectAt('unknown queue completion',t=>{t.hooks.wait=()=>{throw Error('unknown queue');};},/unknown queue/);
const ui={};
for(const field of ['strideSlider','maxVisibleSlider','renderScaleSlider','interactionStrideInput',
  'interactionMaxVisibleInput','interactionRenderScaleInput','playbackStrideInput','playbackMaxVisibleInput',
  'playbackRenderScaleInput','useInteractionOverrideCheck','usePlaybackOverrideCheck'])ui[field]={value:'prior',checked:false};
const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
data.set('gpuViewerUiStateStep29',JSON.stringify({playbackStride:3}));
assert.throws(()=>restoreQuality(ui,storage),/stride/);
assert.ok(Object.values(ui).every(field=>field.value==='prior'));
storeDefaultQuality(storage);restoreQuality(ui,storage);
assert.equal(readQuality(ui).base.maxVisible,30000);assert.ok(readQuality(ui).playbackEnabled);
results.push({invalidRestorationRefusedBeforeApplication:true,explicitDefaultsRestored:true});
await writeFile(process.argv[2],JSON.stringify(results,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(results));
