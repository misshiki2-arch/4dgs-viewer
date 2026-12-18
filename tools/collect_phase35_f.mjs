// Node-side receiver only. The caller owns session isolation, source attribution and lifetime.
// Retain each incoming part before attempting to assemble that file. No browser/device startup.
import {writeFileSync,readFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';

export function receiver(dir){
  mkdirSync(dir);
  const files=new Map();
  function write(name,bytes){
    writeFileSync(join(dir,name),bytes,{flag:'wx',flush:true});
  }
  function receive({name,off,size,part}){
    if(!/^[a-zA-Z0-9-]{1,110}\.(json|png|bin|rgba)$/.test(name)||
       !Number.isSafeInteger(off)||off<0||!Number.isSafeInteger(size)||size<=0||size>64*1024**2)
      throw Error('invalid part envelope');
    const bytes=Buffer.from(part,'base64');
    if(!bytes.length||bytes.length>524288||off+bytes.length>size)throw Error('invalid part length');
    const piece=name+'.'+off+'.'+size+'.part';
    write(piece,bytes);
    const file=files.get(name)??{size,off:0,parts:[]};
    files.set(name,file);
    if(file.bad||size!==file.size||file.off!==off){file.bad=true;return false;}
    file.parts.push(piece);file.off+=bytes.length;
    if(file.off===size){
      const output=join(dir,name);
      for(const [index,path] of file.parts.entries()){
        writeFileSync(output,readFileSync(join(dir,path)),{flag:index?'a':'wx',flush:true});
      }
      file.parts=[];
    }
    return true;
  }
  return receive;
}
