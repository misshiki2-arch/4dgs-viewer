import {chunksOf,decode,windowSize} from './input.js';

let waiting,remaining=2;
const returned=[];
let accept;
function acquire(meta){
  if(returned.length)return returned.pop();
  if(remaining){remaining--;return new ArrayBuffer(windowSize(meta));}
  return new Promise(resolve=>{waiting=resolve;});
}
self.onmessage=async({data})=>{
  if(data.accept){accept();return;}
  if(data.credit){
    if(waiting){const next=waiting;waiting=null;next(data.credit);}
    else returned.push(data.credit);
    return;
  }
  try{
    let origin;
    const result=await decode(chunksOf(data.source,value=>{origin=value;},data.prefix),{
      profile:data.profile,
      header:meta=>new Promise(resolve=>{accept=resolve;postMessage({header:{...meta,...origin}});}),
      acquire,send:win=>postMessage({win},[win.buffer])
    });
    postMessage({done:{...result,...origin}});
  }catch(e){postMessage({error:String(e)});}
};
