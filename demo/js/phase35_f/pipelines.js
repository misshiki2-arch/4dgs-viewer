import {radix} from './radix.js';

export const slots={
  prepare:['mother','derived','window'],
  project:['frame','mother','derived','projected','rawKeys'],
  admit:['frame','radix_compactCount','admitted','args'],
  blend:['frame','admitted','values','projected'],
  convert:['frame','mid','native'],present:['frame','native'],
  init:[null,null,'radix_compactCount',null,'cursor'],
  countDepth:['frame','rawKeys',null,'bins','cursor'],
  chooseDepth:[null,null,null,'bins','cursor']
};

export async function shader(file,signal){
  const response=await fetch(new URL('./'+file+'.wgsl',import.meta.url),{mode:'same-origin',signal});
  if(!response.ok)throw Error(file+' shader '+response.status);
  return response.text();
}

// Specialize once at scene creation. Optional bindings match the selected shader.
export function specialize(file,code,{shape='cuda',colorKind,L=1,multi,split,science},color){
  code=code.replace('const SHAPE=0u;', 'const SHAPE='+['cuda','js','static','timed'].indexOf(shape)+'u;')
    .replace('const CPU_COLOR=false;', 'const CPU_COLOR='+(colorKind==='cpu')+';');
  if(file==='project'){
    if(science)code=code.replace('// COLOR',color).replace('weight*off.w','tf[2].w')
      .replace(/var rgb=p\.dcTime[\s\S]*?(?=if\(!all\(rgb)/,'let rgb=attributeColor(local);\n ');
    if(multi)code=code.replace('// INTERVAL', '@group(0) @binding(6) var<uniform> interval:vec4u;')
      .replace('first=0u;let end=f.ids.y','first=interval.x;let end=min(interval.y,f.ids.y)');
    if(L>1)code=code.replace('// COLOR',color.replace('REST=0u','REST='+(L-1)+'u')).replace('// EVALUATE',`
      let d=f.geom.z&3u;let e=(f.geom.z>>2u)&3u;
      if(d>0u){
        if((d+1u)*(d+1u)+16u*e>p.source.w){return;}
        var ray=pos-bitcast<vec3f>(f.side.xyz);
        if(!CPU_COLOR){ray=p.pos.xyz+view0*f.projection[3].w+view1*f.projection[4].w+view2*f.projection[5].w;}
        let norm=dot(ray,ray);
        if(CPU_COLOR&&norm<1e-12){ray=vec3f(0,0,1);}
        else if(!(norm>0.0&&norm<=bitcast<f32>(0x7f7fffffu))){return;}
        rgb=higher(local,normalize(ray),d,e,dt,rgb);
      }`);
    if(split)code=code.replace(', color:vec3f, depth:f32','')
      .replace('vec4f(conic,opacity),rgb,depth);',`vec4f(conic,opacity));
     let j=arrayLength(&projected)+4u*i;
     raw[j]=bitcast<u32>(rgb.x);raw[j+1u]=bitcast<u32>(rgb.y);
     raw[j+2u]=bitcast<u32>(rgb.z);raw[j+3u]=bitcast<u32>(depth);`);
  }
  if(file==='surface'&&split)code=code.replace('struct Splat',`struct Short { ctr:vec2f, rect:vec2u, ellipse:vec4f }
@group(0) @binding(4) var<storage,read> payload:array<u32>;
struct Splat`).replace('splats:array<Splat>','splats:array<Short>')
    .replace('result.rgb=p.color;',`let j=arrayLength(&splats)+4u*order[rank];
 result.rgb=bitcast<vec3f>(vec3u(payload[j],payload[j+1u],payload[j+2u]));`);
  if(science&&file==='surface'){
    code=code.replace('result.rank=rank;', 'result.rank=order[rank]*f.ids.x+1u;')+
      `struct Pick { @location(0) color:vec4f, @location(1) number:u32 }
@fragment fn blendPick(v:V)->Pick{
 let xy=vec2u(v.xy.xy);let b=bounds(v.rect);
 if(any(xy<b.xy*16u)||any(xy>=b.zw*16u)){discard;}
 let alpha=shade(Splat(v.ctr,v.rect,v.ellipse,v.rgb,0.0),xy);
 if(alpha==0.0){discard;}
 return Pick(vec4f(v.rgb*alpha,alpha),v.rank);
}`;
  }
  if(science&&file==='output')code=code.replace('vec2u(pos.xy*vec2f(size)/vec2f(frame[14].xy))',
    '((2u*vec2u(pos.xy)+vec2u(1u))*size)/(2u*frame[14].xy)');
  return code;
}
export function compile(device,format,load=shader,plan={}){
  const modules=new Map(),pipes={};
  async function install(key,file=key,entryPoint=key,bindings=null){
    if(!modules.has(file))modules.set(file,load(file).then(async code=>device.createShaderModule({label:file,code:specialize(file,code,plan,
      file==='project'&&plan.science?await load('science'):file==='project'&&plan.L>1?await load('color'):null)})));
    const module=await modules.get(file);
    const layout='auto',label=key;
    const mix={operation:'add',srcFactor:'one',dstFactor:'one-minus-src-alpha'};
    const blending=key==='blend'||key==='blendPick';
    const target=blending?{format:'rgba16float',blend:{color:mix,alpha:mix}}:{format};
    const pipe=blending||key==='present'?
      await device.createRenderPipelineAsync({label,layout,vertex:{module,entryPoint:blending?'quad':'screen'},
        fragment:{module,entryPoint,targets:key==='blendPick'?[target,{format:'r32uint'}]:[target]}}):
      await device.createComputePipelineAsync({label,layout,compute:{module,entryPoint}});
    if(!bindings){
      const list=slots[blending?'blend':key].slice();
      if(key==='project'){
        if(plan.science){list[5]='attribute';list[7]='tf';}
        if(plan.L>1)list[5]='coefficients';
        if(plan.multi)list[6]='interval';
      }
      if(blending&&plan.split)list.push('rawKeys');
      bindings=Array.from(list).map((name,i)=>[i,name]).filter(([,name])=>name);
    }
    pipes[key]={pipe,bindings};
  }
  const prepare=install('prepare');
  const ready=Promise.all([prepare,install('project'),install('admit'),
    install('blend','surface'),install('convert','output'),install('present','output'),
    ...radix.map(r=>install(r.key,r.key,'main',r.slots))]);
  const focus=Promise.all(['init','countDepth','chooseDepth'].map(k=>install(k,'focus')));
  const picking=plan.pick?install('blendPick','surface').then(()=>null,e=>String(e)):Promise.resolve(null);
  return {pipes,prepare,ready,focus,picking};
}
