// Binary collection, no render/prepare/grant. Persist members without overwrite;
// a separate reader validates candidate/source and independently decodes PNGs.
const check=(v,r)=>{if(!v)throw Error('normal-output-record:'+r);};
export async function packageNormalOutputComparison(N,O,binding) {
  check(N?.caseName==='N'&&O?.caseName==='O'&&
    [N,O].every(x=>x.status==='observed-requires-independent-comparison'&&x.adopted===true&&x.primary===null),'cases');
  check(binding&&['cpu-transport','webgpu'].includes(binding.executionKind)&&binding.candidate&&binding.source,'binding');
  const files={},records=[];
  async function pack(result,prefix) {
    const refs={};
    for(const [key,data] of Object.entries(result.members)) {
      check(['output','present','png','inlineOutput','inlinePresent'].includes(key),'member');
      const bytes=data instanceof Blob?new Uint8Array(await data.arrayBuffer()):new Uint8Array(data);
      check(bytes.byteLength>0&&bytes.byteLength<=8*1024*1024,'member-bound');
      const name=`${prefix}-${key}.${key==='png'?'png':'bin'}`;check(!(name in files),'duplicate-member');
      files[name]=bytes;refs[key]={name,size:bytes.byteLength,
        sha256:Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(v=>v.toString(16).padStart(2,'0')).join('')};
    }
    return {record:result.record,members:refs};
  }
  for(const result of [N,O])records.push({...await pack(result.result,result.caseName),seed:await pack(result.seed,result.caseName+'-seed')});
  return {manifest:{schema:'normal-output-comparison-v1',binding:structuredClone(binding),records,accepted:false},files};
}
