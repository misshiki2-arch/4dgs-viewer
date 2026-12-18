import {chunksOf,decode,windowRows,rowBytes} from './input.js';

let waiting,remaining=2;
const returned=[];
function acquire(){
  if(returned.length)return returned.pop();
  if(remaining){remaining--;return new ArrayBuffer(windowRows*rowBytes);}
  return new Promise(resolve=>{waiting=resolve;});
}
self.onmessage=async({data})=>{
  if(data.credit){
    if(waiting){const next=waiting;waiting=null;next(data.credit);}
    else returned.push(data.credit);
    return;
  }
  try{
    let origin;
    const start=performance.timeOrigin+performance.now();
    const result=await decode(chunksOf(data.source,value=>{origin=value;}),{
      header:header=>postMessage({header,origin,start}),
      acquire,send:win=>postMessage({win},[win.buffer])
    });
    postMessage({done:{...result,...origin},end:performance.timeOrigin+performance.now()});
  }catch(e){postMessage({error:String(e)});}
};
