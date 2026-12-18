import {frameTypes} from './phase35_projection.js';
import {layerChecks} from './phase35_kernels.js';

// The vertex stages and the final check resolve the exact same immutable record.
// A rejected candidate leaves both the retained pixels and their metadata intact.
function selection(writable){
  return frameTypes+`
@group(0) @binding(1) var<storage,read> h:array<u32>;
@group(0) @binding(2) var<uniform> f:Frame;
@group(0) @binding(3) var<storage,${writable?'read_write':'read'}> s:array<u32>;
`+layerChecks+`
fn readyLayer()->u32 {
  let w=writableLayer();
  if(w==0u || s[0]!=1u || any(vec4u(s[1],s[2],s[3],s[4])!=f.ids) ||
     s[15]!=bitcast<u32>(f.values.x) || s[13]!=0u || s[5]!=f.dims.z ||
     s[6]>s[5] || s[7]!=min(s[6],f.dims.w) || s[17]!=s[7] ||
     s[9]!=(f.dims.x+79u)/80u || s[10]!=s[5] || s[8]!=s[11] || s[8]!=s[12] ||
     s[8]>s[7]*115u*s[9] || s[18]!=w || s[19]!=select(0u,w,s[8]>0u)){return 0u;}
  return w;
}
fn chosen()->u32 {
  let p=s[20];
  if(p==0u || readyLayer()!=p){return 0u;}
  return p;
}`;
}
const commit=selection(true)+`
@compute @workgroup_size(1) fn chooseLayer(){s[20]=readyLayer();}
@compute @workgroup_size(1) fn verifyLayer(){
  let p=chosen();
  if(p!=0u){s[14]=certificate(h[0],h[1],p,s[18],s[19]);}
}`;
const display=selection(false)+`
struct Screen {
  @builtin(position) pos:vec4f,
  @location(0) @interpolate(flat) layer:u32,
  @location(1) @interpolate(flat) ok:u32
}
@vertex fn triangle(@builtin(vertex_index) i:u32)->Screen {
  let p=chosen();
  let old=select(0u,h[0],h[0]<=2u);
  return Screen(vec4f(f32((i<<1u)&2u)*2.0-1.0,f32(i&2u)*2.0-1.0,0,1),
    select(old,p,p!=0u),select(0u,1u,p!=0u));
}
@group(0) @binding(0) var source:texture_2d_array<f32>;
@fragment fn picture(input:Screen)->@location(0) vec4f {
  if(input.layer==0u){return vec4f(0,0,0,1);}
  let j=input.layer*8u;
  let xy=vec2i(input.pos.xy*vec2f(f32(h[j+2u])/1280.0,f32(h[j+3u])/720.0));
  return vec4f(textureLoad(source,xy,i32(input.layer-1u),0).rgb,1);
}
// Two decimal digits on either side of a decimal point, then ten digits
// for generation. The status square turns red when the old front is retained.
fn digit(n:u32,p:vec2u)->bool{
  let masks=array<u32,10>(119,36,93,109,46,107,123,37,127,111);
  let x=p.x;let y=p.y;
  let segments=array<bool,7>(y==0u&&x>0u&&x<4u,x==0u&&y>0u&&y<3u,
    x==4u&&y>0u&&y<3u,y==3u&&x>0u&&x<4u,x==0u&&y>3u&&y<6u,
    x==4u&&y>3u&&y<6u,y==6u&&x>0u&&x<4u);
  for(var i=0u;i<7u;i++){if(segments[i] && ((masks[n]>>i)&1u)!=0u){return true;}}
  return false;
}
@fragment fn annotation(input:Screen)->@location(0) vec4f {
  let p=vec2u(input.pos.xy)/2u;
  let jLayer=input.layer*8u;
  let generation=select(0u,h[jLayer],input.layer!=0u);
  if(p.x<5u){return select(vec4f(0.9,0.15,0.1,1),vec4f(0.1,0.8,0.2,1),input.ok==1u);}
  let x=p.x-7u;let slot=x/6u;var lit=false;
  if(generation>0u && slot<4u){
    let t=u32(round(bitcast<f32>(h[jLayer+1u])*100.0));
    let div=array<u32,4>(1000,100,10,1);lit=digit((t/div[slot])%10u,vec2u(x%6u,p.y));
    lit=lit || (slot==1u && x%6u==5u && p.y==6u);
  }else if(slot>=5u && slot<15u){
    var v=generation;for(var j=slot;j<14u;j++){v/=10u;}lit=digit(v%10u,vec2u(x%6u,p.y));
  }
  return select(vec4f(0,0,0,1),vec4f(1),lit);
}`;

export function createPresentation(device,canvas,statusCanvas,buffers,layers,format) {
  const configure=element=>{
    const ctx=element.getContext('webgpu');
    if(!ctx)throw Error('phase35:webgpu-canvas');
    ctx.configure({device,format,alphaMode:'opaque'});return ctx;
  };
  const main=configure(canvas), status=configure(statusCanvas);
  const checks=device.createShaderModule({code:commit});
  const shared=[[1,{buffer:buffers.frontInfo}],[2,{buffer:buffers.frame}],[3,{buffer:buffers.state}]];
  const group=(pipe,resources)=>device.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:resources.map(([binding,resource])=>({binding,resource}))});
  function decision(entryPoint){
    const pipeline=device.createComputePipeline({layout:'auto',compute:{module:checks,entryPoint}});
    const binding=group(pipeline,shared);
    return encoder=>{
      const pass=encoder.beginComputePass({label:'phase35-'+entryPoint});
      pass.setPipeline(pipeline);pass.setBindGroup(0,binding);pass.dispatchWorkgroups(1);pass.end();
    };
  }
  const choose=decision('chooseLayer'),verify=decision('verifyLayer');
  const module=device.createShaderModule({code:display});
  function target(ctx,entry){
    const pipe=device.createRenderPipeline({layout:'auto',vertex:{module,entryPoint:'triangle'},
      fragment:{module,entryPoint:entry,targets:[{format}]},primitive:{topology:'triangle-list'}});
    const entries=shared.slice();
    if(entry==='picture')entries.unshift([0,layers.createView({dimension:'2d-array'})]);
    const bind=group(pipe,entries);
    return encoder=>{
      const pass=encoder.beginRenderPass({label:'phase35-'+entry,colorAttachments:[{view:ctx.getCurrentTexture().createView(),
        clearValue:{r:0,g:0,b:0,a:1},loadOp:'clear',storeOp:'store'}]});
      pass.setPipeline(pipe);pass.setBindGroup(0,bind);pass.draw(3);pass.end();
    };
  }
  const picture=target(main,'picture'),annotation=target(status,'annotation');
  return encoder=>{
    choose(encoder);
    picture(encoder);annotation(encoder);
    verify(encoder);
  };
}
