import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {decode,windowRows} from '../demo/js/phase35_f/input.js';
import {cameraInput,centered,move,snapshot} from '../demo/js/phase35_f/camera.js';
import {timeline,scheduler} from '../demo/js/phase35_f/operations.js';
import {gate} from './phase35_f_model.mjs';
import {sizes,indexData,frameWords} from '../demo/js/phase35_f/gpu.js';
import {encodePNG} from '../demo/js/phase35_f/png.js';
const [population,camera,previous,out]=process.argv.slice(2);
const raw=await readFile(previous+'/bank.bin');
const results=[],seen=[];
const window=new ArrayBuffer(windowRows*96);
const source=await decode(createReadStream(population,{highWaterMark:1048573}),{
  header:h=>assert.deepEqual(h.dims,[3,4,4,3,3,45,1,1,1]),acquire:()=>window,
  send({first,count,buffer}){
    const actual=new Uint32Array(buffer),base=new Uint32Array(raw.buffer,raw.byteOffset+first*96,count*24);
    for(let i=0;i<count;i++){
      const start=i*24;
      for(let k=0;k<22;k++)if(actual[start+k]!==base[start+k])assert.fail('pack '+(first+i)+' word '+k);
      assert.equal(actual[start+22],1);
    }
    seen.push([first,count]);
  }});
assert.equal(source.N,3248901);assert.equal(source.partial,false);
assert.equal(seen.length,13);assert.equal(seen.at(-1)[1],12897);
const view=cameraInput(JSON.parse(await readFile(camera)));
const ui={strideSlider:{value:8},maxVisibleSlider:{value:30000},renderScaleSlider:{value:.5},
  usePlaybackOverrideCheck:{checked:true},useInteractionOverrideCheck:{checked:true}};
for(const name of ['interaction','playback']){
  for(const [key,value] of Object.entries({Stride:8,MaxVisible:30000,RenderScale:.5}))ui[name+key+'Input']={value};
}
const state=snapshot(source,view,16.6,{},ui,false,false);
const prior=JSON.parse(await readFile(previous+'/requests.json'))[0].binding;
// JSON serializes both signs of zero as 0. Separately check every signed view word from the camera.
assert.deepEqual(JSON.parse(JSON.stringify(state.projection)),prior.camera.projectionValues);
const rawView=JSON.parse(await readFile(camera)).camera.values.world_view_transform;
for(let y=0;y<4;y++)for(let x=0;x<4;x++)assert.equal(state.projection[12+y*4+x],Math.fround(rawView[x][y]));
assert.equal(state.effective,Math.fround(16.6));
assert.deepEqual(state.projection.slice(10,12),[319.5,179.5]);
assert.equal(state.render.K,406113);
const w=frameWords(state);assert.deepEqual([...w.slice(44,52)],[640,360,406113,30000,1,406113,40,23]);
const plan=sizes(source.N),steady=Object.values(plan).reduce((a,b)=>a+b)+640*360*16;
assert.equal(steady,64300888);assert.equal(plan.coeff,raw.length);
assert.equal(indexData().length,6144);assert.deepEqual([...indexData().slice(-6)],[4092,4093,4094,4094,4093,4095]);
ui.interactionStrideInput.value=24;ui.interactionMaxVisibleInput.value=0;ui.playbackRenderScaleInput.value=.25;
const changed=snapshot(source,view,33,{},ui,true,true);
assert.deepEqual([...frameWords(changed).slice(44,52)],[320,180,Math.ceil(source.N/24),1,3,406113,20,12]);
const orbit=centered(view,72),right=move(orbit,'orbit',28,0,720);
assert(right.position[1]<orbit.position[1]);assert.deepEqual(right.target,orbit.target);
const up=move(right,'orbit',0,50,720),turn=move(up,'orbit',50,0,720);
assert(Math.abs(up.position[2]-turn.position[2])<1e-9);
const pan=move(turn,'pan',15,3,720),zoom=move(pan,'zoom',0,-1,720);
assert.deepEqual(zoom.target,pan.target);
for(let i=0;i<3;i++)assert(Math.abs((pan.position[i]-turn.position[i])-(pan.target[i]-turn.target[i]))<1e-9);
assert.deepEqual(move(view,'orbit',32,0,720).position,view.position);
assert.equal(move(view,'zoom',0,1,720).target,null);
assert.equal(centered(view,null),view);
const clock=timeline();clock.play(1000);assert.equal(clock.value(3567),21.73);
clock.stop(5100);assert.equal(clock.value(6150),24.8);clock.select(33);assert.equal(clock.value(7000),33);
clock.play(8000);assert.equal(clock.value(8100),.2);
const blocked=gate(),published=[],drawn=[];
const ops=scheduler({draw:async r=>{drawn.push(r.id);await blocked.promise;return {slot:1};},
  publish:(_,r,confirmed)=>published.push([r.id,confirmed]),error:e=>{throw e;}});
ops.offer({},'move',true);ops.offer({},'move',true);ops.offer({},'stop');ops.offer({},'seek');
blocked.resolve();await ops.idle();
assert.deepEqual(drawn,[1,4]);assert.deepEqual(published,[[4,true]]);
const png=encodePNG(new Uint8Array(640*360*4),640,360);
assert.equal(png.length,922098);await writeFile(out+'/black.png',png,{flag:'wx'});
console.log(JSON.stringify({source,windows:seen,steady,windowBytes:window.byteLength,bank:raw.length,
  inputBytes:raw.length+seen.length*16+indexData().byteLength+w.byteLength,
  pose:state.pose,projection:state.projection,drawn,published,png:png.length,shaderExecuted:false}));
