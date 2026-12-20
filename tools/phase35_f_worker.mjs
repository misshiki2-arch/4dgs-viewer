// Node adapter for the two browser workers, including transferred (detached) storage.
import {parentPort,workerData} from 'node:worker_threads';
globalThis.self=globalThis;
globalThis.postMessage=(value,transfer)=>parentPort.postMessage(value,transfer);
globalThis.fetch=async url=>{
  if(url!=='/step21-validation3/publication/bundle/population.splat4d')throw Error('no external fetch');
  return new Response(workerData.bytes,{headers:workerData.headers});
};
await import(workerData.url);
parentPort.on('message',data=>{
  if(data.fileMetadata)Object.assign(data.source,data.fileMetadata);
  self.onmessage({data});
});
