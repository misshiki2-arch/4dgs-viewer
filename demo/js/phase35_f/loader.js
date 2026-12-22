import {openDevice,backend} from './gpu.js';
import {shader} from './pipelines.js';
import {sceneSpec,adopted} from './input.js';
import {cameraInput,estimate} from './camera.js';

async function cameraData(source,signal){
  if(typeof source!=='string')return {data:JSON.parse(await source.text()),version:source.lastModified,kind:"file-modified"};
  const response=await fetch(source,{mode:'same-origin',signal});
  if(!response.ok)throw Error('camera '+response.status);
  const tag=response.headers?.get('etag'),version=tag||response.headers?.get('last-modified')||null;
  return {data:await response.json(),version,kind:tag?'etag':version?'last-modified':null};
}

function timeInfo(meta,view){
  const supplied=view?.clock;
  if(meta.shape==='static')return {range:[0,0],origin:0,divisor:1,unit:'静的',from:'static',initial:0};
  if(meta.origin==='response'&&meta.name===adopted.population&&meta.camera===adopted.camera)
    return {range:[0,33],origin:0,divisor:1,unit:'s',from:'runtime / B',initial:view.time};
  const {stats}=meta;
  const divisor=supplied?.divisor??1,origin=supplied?.origin??0;
  if(!Number.isFinite(origin)||!Number.isFinite(divisor)||!(divisor>0))throw Error('時刻の規約が不正です');
  const provided=Number.isFinite(supplied?.duration)&&supplied.duration>=0;
  let a=provided?origin:origin+(stats.min[3]??0)*divisor;
  let b=provided?a+supplied.duration:origin+(stats.max[3]??0)*divisor;
  const initial=view?.time==null?(a+b)/2:origin+view.time*divisor;
  a=Math.min(a,initial);b=Math.max(b,initial);
  return {range:[a,b],origin,divisor,initial,unit:supplied?.unit??'単位不明',from:provided?'runtime':'centers'};
}
export function loadScene({source,camera,prefix,profile,parsed,canvases,scene,onError,gpu=navigator.gpu,load}){
  let closed=false,graph,opening,closing,cancelRead;
  const abort=new AbortController();
  const adapter=Promise.resolve().then(()=>gpu.requestAdapter({powerPreference:'high-performance'}));
  const pose=camera?(parsed?Promise.resolve(parsed):cameraData(camera,abort.signal)).then(({data,version,kind})=>{
    const c=data.camera;
    return {reference:cameraInput(data),time:c.frame?.effective_time,cameraVersion:version,cameraVersionKind:kind,
      clock:{origin:c.time_origin,divisor:c.time_divisor,duration:c.time_duration,unit:c.time_unit},period:c.sh_period};
  }):null;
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
        opening=stream=adapter.then(a=>{active();return openDevice(a,spec);}).then(d=>{
          if(closed){d.destroy();active();}
          try{graph=backend({device:d,canvases,scene,onError,format:gpu.getPreferredCanvasFormat(),
            load:load??(key=>shader(key,abort.signal))});}
          catch(e){d.destroy();throw e;}
          return graph.initialize(spec).then(()=>{active();worker.postMessage({accept:true});});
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
          const meta={...spec,...data.done,scene,readId:1,camera:typeof camera==='string'?camera:camera?.name??null};
          const {terminal}=await graph.finish(meta);
          terminal.catch(e=>{if(!closed)onError(e);});
          active();resolve(meta);
        }).catch(reject);
      }
      stream?.catch(fail);
    };
    try{worker.postMessage({source,prefix,profile});}catch(e){fail(e);}
  });
  const ready=Promise.all([pose,read,adapter]).then(([view,meta])=>{
    active();
    const reference=view?.reference??estimate(meta),time=timeInfo(meta,view);
    if(meta.temporal&&view?.period!=null)meta.color.period=view.period;
    const calibration={lens:reference.lens,from:reference.source,worldUp:[0,0,1]};
    return {graph,reference,providedPeriod:view?.period,time:time.initial,source:Object.freeze({...meta,time,calibration,
      interpretation:profile??{geometry:'auto',color:'auto'},providedTime:view?.time??null,
      cameraVersion:view?.cameraVersion??null,cameraVersionKind:view?.cameraVersionKind??null})};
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
  return {ready,pose:source===adopted.population?pose:null,close};
}
