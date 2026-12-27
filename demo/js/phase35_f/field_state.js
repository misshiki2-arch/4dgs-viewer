import {displayKey,reopenScience} from './science_state.js';
// Local decoding of legacy records only. Opening a save never acquires field data.
const arithmetic='A0-f64-row-component-neumaier-proven-zero-1';
// f64 words are little endian, including the sign of zero.
function check(ok,message='場の版・形式が一致しません'){
  if(!ok)throw Error(message);
}
const hash=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
function word(v){
  check(Number.isFinite(v),'有限の原座標・数値を指定してください');
  const data=new DataView(new ArrayBuffer(8));
  data.setFloat64(0,v,true);
  return Array.from(new Uint8Array(data.buffer),x=>x.toString(16).padStart(2,'0')).join('');
}
function value(w){
  check(typeof w==='string'&&/^[0-9a-f]{16}$/.test(w));
  const n=new DataView(Uint8Array.from(w.match(/../g),s=>parseInt(s,16)).buffer).getFloat64(0,true);
  check(Number.isFinite(n));
  return n;
}
function positions(a,b,count){
  const end=b?.map(value),start=a.map(value);
  check(start.length===3);
  if(!end)return [{xyz:a,distance:word(0)}];
  check(end.length===3&&[9,17,33].includes(count));
  const length=Math.hypot(...end.map((v,j)=>v-start[j]));
  check(length>0,'両端が同じです。点で照会してください');
  return Array.from({length:count},(_,i)=>{
    const t=i/(count-1);
    return {xyz:i===0?a:i===count-1?b:start.map((v,j)=>word((1-t)*v+t*end[j])),distance:word(length*t)};
  });
}

const same=(a,b)=>a===b||!!a&&!!b&&typeof a==='object'&&typeof b==='object'&&
  Array.isArray(a)===Array.isArray(b)&&Object.keys(a).length===Object.keys(b).length&&
  Object.keys(a).every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]));
const positive=x=>Number.isSafeInteger(x)&&x>0;
function validateKey(m,k){
  const f=m.frames.find(a=>a.time.label===k.label);
  check(f&&f.frameRef===k.frameRef&&f.time.ordinal===k.ordinal&&f.source.file===k.file&&f.source.sha256===k.fileRef&&
    f.rows===k.N&&f.rowMapRef===k.rowMapRef&&k.observationRef===m.observationRef&&k.dictionary===m.dictionary&&
    k.timeTableRef===m.timeTableRef&&k.caseSourceRef===m.caseRef&&k.arithmetic===arithmetic&&
    [k.fieldRef,k.fitRef,k.PRef,k.methodRef,k.representationRef,k.archiveRef,k.blocksRef,k.unitRef,k.transformRef,k.fieldCaseRef].every(hash));
  const pressure=k.quantity==='pressure';
  check((pressure||k.quantity==='velocity')&&same(k.columns,pressure?['pressure']:['vx','vy','vz'])&&
    k.unit===(pressure?'Pa':'m/s')&&['I1','M2','M3','D1'].includes(k.method)&&Array.isArray(k.points));
  if(k.engine==='worker'){
    check(k.division==='inclusive-linear-v1'&&[1,2].includes(k.endpoints.length));
    for(const {xyz,record:r} of k.endpoints){
      if(!r)continue;
      check(r.frameRef===k.frameRef&&Number.isSafeInteger(r.row)&&r.row>=0&&r.row<k.N&&
        Number.isSafeInteger(r.slot)&&r.slot>=0&&r.slot<k.N&&r.indexRef===f.indices[Math.floor(r.row/32768)].sha256&&hash(r.pageRef)&&
        same(r.sourceKey,[k.label,k.file,f.target,r.row])&&same(r.sKey,[m.dataset,k.label,k.file,r.row])&&
        r.strings.length===9&&r.strings.every(s=>typeof s==='string')&&/^\+?\d+$/.test(r.strings[1])&&
        r.strings[0]===r.initialId&&BigInt(r.strings[1]).toString()===r.initialId&&
        r.states.length===7&&r.states.every((x,i)=>Number.isInteger(x)&&x>=0&&x<=4&&(x||Number.isFinite(Number(r.strings[i+2]))))&&
        r.states.slice(0,3).every(x=>x===0)&&same(r.strings.slice(2,5).map(s=>word(Number(s))),xyz));
    }
    check(same(k.points,positions(k.endpoints[0].xyz,k.endpoints[1]?.xyz,k.points.length)));
  }else{
    check((k.points.length===1||k.label==='50'&&k.ids[0]===72)&&k.engine==='saved-cpu'&&[k.sampleRef,k.QRef,k.evaluationRef].every(hash)&&
      [1,17].includes(k.points.length)&&k.ids.length===k.points.length&&k.ids.every((id,i)=>
        Number.isSafeInteger(id)&&id>=0&&id<(k.label==='50'?89:8)&&(!i||id===k.ids[i-1]+1)));
    for(const p of k.points){
      check(p.xyz.length===3&&p.xyz.map(value).every(Number.isFinite));
      if(p.distance!==null)value(p.distance);
    }
  }
}
function validateNext(m,n){
  if(!n)return;
  check(n.autoRun===false&&(n.key.quantity==='pressure'?n.component==='pressure':
    ['vx','vy','vz','speed','vector'].includes(n.component)));
  validateKey(m,n.key);
}
function validateResult(m,q,image){
  if(q.status==='none'){check(same(q,{status:'none'}));return;}
  const item=image.parent??image,a=image.state.source,display=image.parent??image.presented;
  const expected={...displayKey(a,item),frameRef:a.frameRef,sequence:display.sequence,status:display.status};
  const {key:k,results,done,total,status}=q;
  validateKey(m,k);
  check(same(q.owner,expected)&&q.origin.scene===a.scene&&q.origin.frameRef===a.frameRef&&k.frameRef===a.frameRef&&
    positive(q.origin.sequence)&&q.origin.sequence<=expected.sequence&&positive(q.request)&&positive(q.generation)&&positive(q.subscription)&&
    (q.origin.sequence!==expected.sequence||same(q.origin,expected))&&
    ['loading','running','complete','partial','unavailable','cancelled'].includes(status)&&
    total===(k.engine==='worker'?Math.ceil(k.N/8192):1)&&Number.isInteger(done)&&done>=0&&done<=total);
  if(results==null){
    check(!['complete','partial'].includes(status));
    return;
  }
  check(done===total&&results.length===k.points.length);
  const entries=[];
  results.forEach((r,i)=>{
    check(same(r.xyz,k.points[i].xyz)&&r.distance===k.points[i].distance);
    for(const field of ['W','G','delta']){
      check(r[field].length===k.columns.length&&r.errors[field].length===k.columns.length);
      r[field].forEach((v,j)=>{
        if(v===null)check(typeof r.errors[field][j]==='string'&&r.errors[field][j].length);
        else{value(v);check(r.errors[field][j]===null);}
        entries.push(v);
      });
    }
    for(let j=0;j<k.columns.length;j++){
      const diff=r.W[j]===null||r.G[j]===null?null:value(r.G[j])-value(r.W[j]);
      check(r.delta[j]===(Number.isFinite(diff)?word(diff):null));
    }
    if(k.quantity==='velocity'){
      for(const name of ['speed_W','speed_G','speed_difference','vector_error','direction_degrees']){
        if(r.derived[name]!==null)value(r.derived[name]);
        else check(typeof r.reason==='string'&&r.reason.length);
      }
      check((r.derived.direction_degrees===null)===(r.reason!==null));
    }
  });
  check(status===(entries.every(x=>x===null)?'unavailable':entries.includes(null)?'partial':'complete'));
}

export function wrap(image,snapshot,nextQuery){
  const settings=image.schema==='science-settings-v1';
  const v2=nextQuery||(!settings&&(snapshot.query.status!=='none'||snapshot.historyRef));
  const doc=v2?{schema:image.schema.replace(/v1$/,'v2'),image,nextQuery,
    ...(settings?{}:{query:snapshot.query,historyRef:snapshot.historyRef})}:image;
  const text=JSON.stringify(doc);
  check(new TextEncoder().encode(text).length<=1048576,'科学JSONが1 MiBを超えました');
  return text;
}
function validRef(ref){
  return ref&&Object.keys(ref).length===4&&typeof ref.session==='string'&&ref.session.trim()&&positive(ref.save)&&
    (ref.schema==='science-save-v2'&&ref.kind==='display'||
     ref.schema==='science-export-v2'&&ref.kind==='parent');
}

export function reopenField(m,doc){
  if(!['science-settings-v2','science-save-v2','science-export-v2'].includes(doc.schema))
    return {image:reopenScience(m,doc),next:null};
  check(doc.image.schema===doc.schema.replace(/v2$/,'v1'),'外側と画像の版が一致しません');
  const image=reopenScience(m,doc.image),warnings=[];
  const opened={image,next:null,warnings};
  try{
    check(doc.nextQuery===null&&image.first||doc.nextQuery&&typeof doc.nextQuery==='object');
    validateNext(m,doc.nextQuery);
    opened.next=doc.nextQuery;
  }catch{warnings.push('次回研究条件の帰属不明。再保存から除外します。');}
  if(!image.first){
    if('query' in doc||'historyRef' in doc)warnings.push('設定の照会・履歴欄は無効です。');
    return opened;
  }
  const {session,save,parent}=doc.image;
  const ref={schema:doc.schema,session,save,kind:parent?'parent':'display'};
  if(validRef(ref))opened.inputRef=ref;
  else warnings.push('保存元の識別不明。再保存には参照を付けられません。');
  if(doc.historyRef!==null){
    if(validRef(doc.historyRef)&&!same(doc.historyRef,ref))opened.priorRef=doc.historyRef;
    else warnings.push('先行参照が欠落・不正または循環しています。');
  }
  try{
    validateResult(m,doc.query,doc.image);
    opened.history=doc.query;
  }catch{warnings.push('保存時照会の帰属不明。原本を確認してください。');}
  return opened;
}

const statusText={none:'照会なし',complete:'完了',partial:'一部欠測',unavailable:'取得不能',
  loading:'読込み途中',running:'計算途中',cancelled:'取消'};
const identify=ref=>(ref.kind==='parent'?'固定親':'通常保存')+' '+ref.session+' / '+ref.save;
function locationText(p){
  return '('+p.xyz.map(value).join(', ')+')';
}
export function historyText({history:q,inputRef,priorRef,warnings=[],next},name){
  const lines=[...warnings];
  if(inputRef)lines.push('保存元 '+identify(inputRef));
  if(priorRef)lines.push('先行参照 '+identify(priorRef)+'（原本との対応は未照合）');
  if(q){
    lines.push('当時の照会　'+statusText[q.status]);
    if(q.status!=='none'){
      const {label,method,quantity,points,unit}=q.key;
      const point=points.length===1;
      lines.push('出力 '+label+'　'+(quantity==='pressure'?'圧力':'速度 XYZ')+' '+unit+'　'+method+
        '　進捗 '+q.done+'/'+q.total);
      lines.push('原座標 '+locationText(points[0])+(point?'':' ～ '+locationText(points.at(-1))+'　'+points.length+'点'));
      if(point&&q.results){
        for(const [key,title] of [['W','参照場'],['G','近似場'],['delta','差（近似−参照）']]){
          lines.push(title+' '+q.results[0][key].map(w=>w===null?'欠測':value(w)).join(' / ')+' '+unit);
        }
      }
    }
  }
  if(next)lines.push('次回研究条件は休止中です。自動実行しません。');
  if(!lines.length)return '';
  lines.unshift('以前の保存　'+name);
  if(inputRef||q||priorRef)lines.push('詳細は原本を参照してください。再保存は直前の画像記録だけを参照します。元の一式を残してください。');
  return lines.join('\n');
}
