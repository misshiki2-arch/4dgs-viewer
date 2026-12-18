import {radix} from './radix.js';

export const slots={
  prepare:['bank','coeff','window'],
  project:['frame','coeff','projected','rawKeys'],
  admit:['frame','radix_compactCount','admitted','args'],
  blend:['frame','admitted','values','projected'],
  convert:['frame','mid','native'],present:['frame','native'],
  init:[null,null,'radix_compactCount',null,'cursor'],
  countDepth:['frame','rawKeys',null,'bins','cursor'],
  chooseDepth:[null,null,null,'bins','cursor']
};

export async function shader(file){
  const response=await fetch(new URL('./'+file+'.wgsl',import.meta.url),{mode:'same-origin'});
  if(!response.ok)throw Error(file+' shader '+response.status);
  return response.text();
}

export function compile(device,format,detail,load=shader){
  const modules=new Map(),pipes={};
  async function install(key,file=key,entryPoint=key,bindings=null){
    if(!modules.has(file))modules.set(file,load(file).then(code=>device.createShaderModule({label:file,code})));
    const module=await modules.get(file);
    const layout='auto',label=key;
    const mix={operation:'add',srcFactor:'one',dstFactor:'one-minus-src-alpha'};
    const target=key==='blend'?{format:'rgba16float',blend:{color:mix,alpha:mix}}:{format};
    const pipe=key==='blend'||key==='present'?
      await device.createRenderPipelineAsync({label,layout,vertex:{module,entryPoint:key==='blend'?'quad':'screen'},
        fragment:{module,entryPoint,targets:[target]}}):
      await device.createComputePipelineAsync({label,layout,compute:{module,entryPoint}});
    if(!bindings){
      const list=slots[key].slice();
      if(key==='project'&&detail)list.push('trace');
      bindings=list.map((name,i)=>[i,name]).filter(([,name])=>name);
    }
    pipes[key]={pipe,bindings};
  }
  const prepare=install('prepare');
  const ready=Promise.all([prepare,install('project',detail?'project-detail':'project'),install('admit'),
    install('blend','surface'),install('convert','output'),install('present','output'),
    ...radix.map(r=>install(r.key,r.key,'main',r.slots))]);
  const focus=Promise.all(['init','countDepth','chooseDepth'].map(k=>install(k,'focus')));
  return {pipes,prepare,ready,focus};
}
