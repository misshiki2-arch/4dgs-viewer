import {asset,expand} from './observation.js';

self.onmessage=async({data:{first,sigma,xyz,attribute}})=>{
  try{
    const result={first},transfer=[];
    if(xyz)transfer.push(result.mother=expand(first,(await asset(xyz)).data,sigma));
    if(attribute)transfer.push(result.attribute=(await asset(attribute)).data);
    self.postMessage(result,transfer);
  }catch(e){self.postMessage({error:String(e)});}
};
