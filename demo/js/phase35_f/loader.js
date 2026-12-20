import {openDevice,backend} from './gpu.js';
import {shader} from './pipelines.js';
import {sceneSpec} from './input.js';
import {cameraInput} from './camera.js';

async function cameraData(source,signal){
  if(typeof source!=='string')return {data:JSON.parse(await source.text()),version:source.lastModified,kind:"file-modified"};
  const response=await fetch(source,{mode:'same-origin',signal});
  if(!response.ok)throw Error('camera '+response.status);
  const tag=response.headers?.get('etag'),version=tag||response.headers?.get('last-modified')||null;
  return {data:await response.json(),version,kind:tag?'etag':version?'last-modified':null};
}

export function loadScene({source,camera,prefix,canvases,scene,onError,gpu=navigator.gpu,load}){
  let closed=false,graph,opening,closing,cancelRead;
  const abort=new AbortController();
  const adapter=Promise.resolve().then(()=>gpu.requestAdapter({powerPreference:'high-performance'}));
  const pose=cameraData(camera,abort.signal).then(({data,version,kind})=>({
    reference:cameraInput(data),time:data.camera.frame.effective_time,cameraVersion:version,cameraVersionKind:kind
  }));
  function active(){if(closed)throw Error('読取り取消');}
  const read=new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./read_worker.js',import.meta.url),{type:'module'});
    let stream,ended=false,spec;
    function fail(e){
      if(ended)return;
      ended=true;worker.terminate();reject(e);
    }
    cancelRead=()=>fail(Error('読取り取消'));
    worker.onerror=e=>fail(Error(e.message));
    worker.onmessageerror=()=>fail(Error('input transfer'));
    worker.onmessage=({data})=>{
      if(closed||ended)return;
      if(data.error)return fail(Error(data.error));
      if(data.header){
        spec=sceneSpec(data.header);
        opening=stream=adapter.then(a=>{active();return openDevice(a,spec.N);}).then(d=>{
          if(closed){d.destroy();active();}
          try{graph=backend({device:d,canvases,scene,onError,format:gpu.getPreferredCanvasFormat(),
            load:load??(key=>shader(key,abort.signal))});}
          catch(e){d.destroy();throw e;}
          return graph.initialize(spec);
        });
      }else if(data.win){
        const win=data.win;
        stream=stream.then(()=>{
          active();
          graph.upload(win).then(()=>{
            if(!ended&&!closed)worker.postMessage({credit:win.buffer},[win.buffer]);
          }).catch(fail);
        });
      }else if(data.done){
        ended=true;worker.terminate();
        stream.then(async()=>{
          active();
          const meta={...spec,...data.done,scene,readId:1,camera:typeof camera==='string'?camera:camera.name};
          const {terminal}=await graph.finish(meta);
          terminal.catch(e=>{if(!closed)onError(e);});
          active();resolve(meta);
        }).catch(reject);
      }
      stream?.catch(fail);
    };
    try{worker.postMessage({source,prefix});}catch(e){fail(e);}
  });
  const ready=Promise.all([pose,read,adapter]).then(([view,meta])=>{
    active();
    return {graph,...view,source:Object.freeze({...meta,cameraVersion:view.cameraVersion,cameraVersionKind:view.cameraVersionKind})};
  }).catch(e=>{close();throw e;});
  function close(force=false){
    if(!closed){
      closed=true;abort.abort();cancelRead?.();
      // An opening device which arrives after cancellation is destroyed
      // before allocation. Do not defer explicit shutdown behind compilation.
      const drain=graph?.close(force);
      closing=Promise.all([Promise.allSettled([opening]),drain]);
    }
    return closing;
  }
  return {ready,pose,close};
}
