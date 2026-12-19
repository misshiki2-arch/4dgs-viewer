import {openDevice,backend} from './gpu.js';
import {cameraInput} from './camera.js';

async function cameraData(source,signal){
  if(typeof source!=='string')return JSON.parse(await source.text());
  const response=await fetch(source,{mode:'same-origin',signal});
  if(!response.ok)throw Error('camera '+response.status);
  return response.json();
}

// Worker buffers are returned only after the corresponding upload is complete.
// This bounds in-flight staging, including when the reader outruns GPU preparation.
export function loadScene({source,camera,canvases,scene,onError,gpu=navigator.gpu,
  worker=new Worker(new URL('./read_worker.js',import.meta.url),{type:'module'}),load}){
  let closed=false,graph,rejectInput,fail,stream;
  const device=openDevice(gpu).then(d=>{
    if(closed){d.destroy();throw Error('retired');}
    try{
      graph=backend({device:d,canvases,scene,onError,format:gpu.getPreferredCanvasFormat(),load});
      return graph;
    }catch(e){d.destroy();throw e;}
  });
  const abort=new AbortController();
  const pose=cameraData(camera,abort.signal).then(data=>{
    const reference=cameraInput(data);
    return {reference,time:data.camera.frame.effective_time};
  });
  const input=new Promise((resolve,reject)=>{
    rejectInput=reject;
    fail=e=>{worker.terminate();reject(e);};
    worker.onerror=e=>fail(Error(e.message));
    worker.onmessageerror=()=>fail(Error('input transfer'));
    const jobs=[];
    worker.onmessage=({data})=>{
      if(closed)return;
      if(data.error)return fail(Error(data.error));
      if(data.header){
        stream=device.then(g=>g.initialize(data.header));
        stream.catch(fail);
      }else if(data.win){
        const win=data.win;
        // Enqueue on the same initialization promise, in worker message order.
        const job=stream.then(()=>{
          if(closed)throw Error('retired');
          // Only credit waits on completion. The first draw follows the last submit in queue order.
          graph.upload(win).then(()=>{if(!closed)worker.postMessage({credit:win.buffer},[win.buffer]);},fail);
        });
        jobs.push(job);job.catch(fail);
      }else if(data.done){
        worker.terminate();
        Promise.all([stream,...jobs]).then(()=>resolve(data.done),fail);
      }
    };
    worker.postMessage({source});
  });
  const ready=Promise.all([device,pose,input]).then(async([g,view,meta])=>{
    await g.finish(meta);
    if(closed)throw Error('retired');
    const origin=typeof camera==='string'?camera:camera.name;
    return {graph:g,...view,source:Object.freeze({...meta,camera:origin,scene})};
  });
  let closing;
  return {ready,close(){
    if(!closed){
      closed=true;abort.abort();worker.terminate();rejectInput(Error('retired'));
      closing=graph?graph.close():device.catch(()=>{});
    }
    return closing;
  }};
}
