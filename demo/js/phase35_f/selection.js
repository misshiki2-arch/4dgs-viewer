import {adopted,layout,legacySpec,sceneSpec} from './input.js';
import {cameraInput,snapshot,validateView} from './camera.js';
import {settingsFile,inspect,adjustments,profileFor,conflicts,explain,validSeconds} from './description.js';
import {normalized,fromLegacy,checkResume,defaults} from './settings.js';
import {effectiveQuality} from '../gpu_quality_override_utils.js';
import {initial} from './display.js';
import {qualitySettings} from './quality.js';

function sameValues(a,b){
  return Array.isArray(a)&&a.length===b.length&&b.every((v,i)=>v===a[i]);
}

const schemas=['phase35-f-save-v1','phase35-f-save-v2','phase35-f-save-v3'];
const regular='phase35-f-save-v4',output='phase35-f-export-v1';
const latest='phase35-f-save-v5',exported='phase35-f-export-v2';
const timed=['phase35-f-save-v6','phase35-f-export-v3'];
const withResume=[latest,exported,...timed];
const known=[...schemas,regular,output,...withResume];
const positive=n=>Number.isSafeInteger(n)&&n>0;
function same(a,b){
  if(a===b)return true;
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
  const keys=Object.keys(a);
  return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]));
}

function checkSave(d){
  if([regular,output,...withResume].includes(d.schema))return currentRecord(d);
  const s=d.state,src=s.source,r=s.render,c=d.copy;
  const modern=d.schema===schemas[2],full=d.schema===schemas[1];
  const mode=full?'full':'light';
  const stem=(modern?d.session+'-':'')+'scene'+d.scene+'-frame'+d.write+'-save'+d.save;
  if(!schemas.includes(d.schema)||src.scene!==d.scene||d.device!==d.scene||
     ![d.scene,d.id,d.write,d.save].every(positive)||!Number.isSafeInteger(d.epoch)||d.epoch<0||
     typeof d.preview!=='boolean'||typeof d.confirmed!=='boolean'||(d.preview&&d.confirmed)||
     ![0,1].includes(d.slot)||d.texture!=='native'+d.slot||
     !['png','json'].every(k=>d.names?.[k]===stem+'.'+k)||
     c?.width!==r.width||c.height!==r.height||!sameValues(c.origin,[0,0,0])||
     c.pitch!==256*Math.ceil(r.width/64)||c.topDown!==true||c.alpha!=='opaque-only')
    throw Error('保存元と出力の帰属が不正です');
  if(modern){
    const p=d.presented,q=s.quality.activity;
    if(!/^[a-f0-9-]{36}$/.test(d.session)||!positive(d.allocation)||!positive(d.readId)||
       src.readId!==d.readId||!same(d.derived,{scene:d.scene,readId:d.readId,...src.geometry})||
       !positive(p?.sequence)||p.id!==d.id||p.selected!==s.selected||p.effective!==s.effective||
       p.status!==(s.restore?'restored':d.confirmed?'confirmed':'intermediate')||
       typeof d.pendingAtPress!=='boolean'||typeof q.interaction!=='boolean'||typeof q.playback!=='boolean'||
       d.preview!==(q.interaction||q.playback)||s.restore&&(d.confirmed||d.preview))
      throw Error('v3提示世代が不正です');
  }else if((s.mode??'light')!==mode||(d.mode??'light')!==mode||
    (src.base??8)!==(full?1:8)||full&&(!positive(d.setId)||!positive(d.readId)||src.readId!==d.readId)||
    (src.readId!==undefined||d.readId!==undefined)&&(!positive(d.setId)||!positive(d.readId)||src.readId!==d.readId))throw Error('旧F保存の帰属が不正です');
}

function legacySettings(config){
  for(const key of ['base','interaction','playback']){
    const base=key==='base',{stride,maxVisible,renderScale}=config[key];
    if(!positive(stride)||stride%8||stride>(base?256:9992)||!Number.isInteger(maxVisible)||
       maxVisible<(base?1000:0)||maxVisible>30000||base&&maxVisible%1000||
       !Number.isFinite(renderScale)||renderScale>0.5||base&&Math.abs(20*renderScale-Math.round(20*renderScale))>1e-8)
      throw Error('旧版の品質範囲外です');
  }
  return qualitySettings(config,true);
}

// A v2 free camera can have a non-unit f64 tail that was exactly 1 in
// the saved f32 projection. Keep the original pose on the restored image.
// Only validation and subsequent controls need the affine representative.
export function poseForControls({pose,restore}){
  const image=restore?.image;
  if(!image||pose.source!=='free-three'||!known.includes(restore.from)||
     !Array.isArray(pose.view)||pose.view.length!==4)return pose;
  const v2=schemas[1];
  if(image.legacySchema!==undefined&&image.legacySchema!==v2)return pose;
  if(image.schema!==v2&&!([exported,timed[1]].includes(image.schema)&&image.legacyConfigured&&image.legacySchema===v2))return pose;
  const row=pose.view[3];
  if(!Array.isArray(row)||row.length!==4||row[3]===1||!Number.isFinite(row[3])||
     Math.fround(row[3])!==1||row[0]!==0||row[1]!==0||row[2]!==0)return pose;
  return {...pose,view:[...pose.view.slice(0,3),[0,0,0,1]]};
}

// The saved effective view and the next normal configuration have distinct owners.
export function restoredSettings(data,source,reference){
  checkSave(data);
  if(!schemas.includes(data.schema))return currentRecord(data,source);
  if(source.shape&&(source.shape!=='cuda'||source.L!==1||source.colorKind!=='dc'||!source.dims[7]))
    throw Error('旧保存の形状・色規約ではありません');
  const state=data.state,{pose,selected,quality,source:old}=state;
  const modern=data.schema===schemas[2],full=data.schema===schemas[1];
  const fields=['name','N','version','camera','modified','rows','stride','partial','flags','dims','origin'];
  for(const k of ['format','bytes','expectedBytes','tail','cameraVersion','versionKind','invalidLight'])
    if(modern||full||Object.hasOwn(old,k))fields.push(k);
  const bad=modern||full?source.invalidSelected:source.invalidLight??source.invalidSelected;
  if(!fields.every(k=>same(old[k],source[k]))||old.invalidSelected!==bad||
     !Number.isSafeInteger(old.rows)||old.rows<0||old.rows>old.N||old.expectedBytes!==128+old.N*old.stride||
     typeof old.partial!=='boolean'||(!old.partial&&(old.rows!==old.N||old.bytes!==old.expectedBytes)))
    throw Error('復元元の入力版・範囲が一致しません');
  if(modern){
    const spec=legacySpec(source);
    if(!Object.hasOwn(old,'cameraVersionKind')||old.cameraVersionKind!==source.cameraVersionKind)
      throw Error('カメラの版種別が一致しません');
    for(const k of ['geometry','color','time','layout','calibration','identity','interpretation','excess'])
      if(!same(old[k],spec[k]))throw Error('保存規約が不正です '+k);
  }
  const vector=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite);
  if(!Number.isFinite(selected)||selected<0||selected>33||Math.round(selected*100)/100!==selected||
      !pose||!['attached-runtime','free-three'].includes(pose.source)||![pose.position,pose.forward,pose.screenUp,pose.target??[0,0,0]].every(v=>vector(v,3))||
      !Math.hypot(...pose.forward)||!Math.hypot(...pose.screenUp)||!sameValues(pose.axis,[0,0,1])||!Array.isArray(pose.view)||pose.view.length!==4||
      !pose.view.every(r=>vector(r,4))||
      !Object.keys(reference.lens).every(k=>pose.lens?.[k]===reference.lens[k]))
    throw Error('保存姿勢・時刻が不正です');
  const config=quality?.configured, effective=quality?.effectiveConfig;
  if(!config?.base||!config.interaction||!config.playback||!effective)
    throw Error('保存した品質設定が不足しています');
  if(![config.interactionEnabled,config.playbackEnabled].every(v=>typeof v==='boolean'))throw Error('上書き指定が不正です');
  const settings=modern?qualitySettings(config):legacySettings(config);
  const prior=modern?state.restore?.image:null;
  const schema=prior?.schema??data.schema;
  const activity=prior?.activity??(modern?quality.activity:
    {interaction:effective.interactionActive,playback:effective.playbackActive});
  if(!schemas.includes(schema)||prior&&(!positive(state.restore.scene)||!positive(state.restore.write)||
     !positive(state.restore.save)||!['intermediate','confirmed'].includes(prior.status)||
     !['matching-version','unverified'].includes(state.restore.identity))||typeof activity.interaction!=='boolean'||typeof activity.playback!=='boolean'||
     modern&&state.restore&&(!prior||!schemas.includes(state.restore.from)))throw Error('復元由来が不正です');
  const base=snapshot(source,pose,selected,settings,activity.interaction,activity.playback);
  const expected=schema===schemas[1]?{...snapshot(source,pose,selected,settings,false,false).quality.effectiveConfig,
    stride:1,maxVisible:null,renderScale:1}:base.quality.effectiveConfig;
  if(modern){
    if(!same(settings,config)||!same(expected,effective)||prior&&!same(prior.effectiveConfig,expected))
      throw Error('画像の適用条件と設定が一致しません');
  }else{
    if(effective.stride!==expected.stride||effective.maxVisible!==(full?source.rows:expected.maxVisible)||
       effective.renderScale!==expected.renderScale||effective.qualityOverrideActive!==expected.qualityOverrideActive||
       !same(quality.baseConfig,config.base))throw Error('旧版の実効設定が不正です');
    for(const key of ['interaction','playback']){
      const ov=quality[key+'Override'];
      if(ov?.active!==(!full&&activity[key])||ov.enabled!==settings[key+'Enabled']||
          ov.active&&!ov.enabled)throw Error('旧版の上書きが不正です');
    }
  }
  const restore={from:data.schema,scene:data.scene,write:data.write,save:data.save,
    identity:old.version!=null&&old.cameraVersion!=null&&source.version!=null&&source.cameraVersion!=null?'matching-version':'unverified',
    image:{schema,activity,activityBasis:schema===schemas[0]?'applied-only':'recorded',effectiveConfig:expected,status:prior?.status??data.presented?.status??
      (data.confirmed?'confirmed':'intermediate')}};
  if(schema===schemas[1]&&pose.source==='free-three')validateView(poseForControls({pose,restore}));
  const rebuilt=snapshot(source,pose,selected,settings,false,false,restore);
  const r=rebuilt.render;
  if(!modern){
    const legacy={...r,maxVisible:full?source.rows:expected.maxVisible};
    delete legacy.M;delete legacy.n;
    if(full)legacy.rect='u8x4';
    else{delete legacy.budget;delete legacy.truncation;delete legacy.rect;}
    for(const [k,v] of Object.entries(legacy)){
      if((full||['width','height','K','stride','renderScale','maxVisible','method'].includes(k)||
        Object.hasOwn(state.render,k))&&!same(state.render[k],v))throw Error('旧版の描画条件が不正です '+k);
    }
  }else if(!same(r,state.render))throw Error('保存した描画条件が不正です');
  const words=state.projectionWords;
  if(!['effective','coordinate','unit','duration','divisor'].every(k=>state[k]===rebuilt[k])||
     !sameValues(state.projection,rebuilt.projection)||
     (modern||full||words!==undefined)&&(!Array.isArray(words)||words.length!==44||
       !words.every((v,i)=>v===rebuilt.projectionWords[i]||(rebuilt.projection[i]===0&&(v===0||v===0x80000000)))))
    throw Error('保存した実効時刻・投影と復元条件が一致しません');
  if(source.shape){
    const options={...initial(source,pose.lens),mode:'fixed',base:[1280,720],
      timing:{range:[0,33],unit:'s',origin:0,divisor:1,from:'legacy'}};
    const normalized=snapshot(source,pose,selected,settings,false,false,restore,options);
    return Object.freeze({...normalized,projectionWords:words?Object.freeze(words.slice()):normalized.projectionWords});
  }
  return words?Object.freeze({...rebuilt,projectionWords:Object.freeze(words.slice())}):rebuilt;
}

function currentRecord(d,live){
  const s=d.state,r=s.render,src=s.source,q=s.quality,isOutput=[output,exported,timed[1]].includes(d.schema);
  const fresh=withResume.includes(d.schema),resume=fresh?s.resume:null;
  const v=d.presented,a=q.activity,old=s.restore?.image,activity=old?.activity??a;
  const config=qualitySettings(q.configured);
  const stem=d.session+'-scene'+d.scene+(isOutput?'-export'+d.save:'-frame'+d.write+'-save'+d.save);
  const bad=()=>{throw Error('保存の入力版・実効条件・帰属が不整合です');};
  if(!/^[a-f0-9-]{36}$/.test(d.session)||![d.scene,d.readId,d.save,d.allocation,d.write].every(positive)||
     d.scene!==d.device||src.scene!==d.scene||src.readId!==d.readId||![0,1].includes(d.slot)||
     d.texture!=='native'+d.slot||!same(d.names,{png:stem+'.png',json:stem+'.json'})||
     !same(d.copy,{width:r.width,height:r.height,pitch:256*Math.ceil(r.width/64),origin:[0,0,0],topDown:true,alpha:'opaque-only'})||
     !same(d.derived,{scene:d.scene,readId:d.readId,formula:src.geometry.formula,g:s.options.g,h:s.options.h})||
     !same(config,q.configured)||![a.interaction,a.playback,activity.interaction,activity.playback].every(v=>typeof v==='boolean')||
     !Number.isSafeInteger(src.rows)||src.rows<0||src.rows>src.N||src.expectedBytes!==128+src.N*src.stride||
     (!src.partial&&(src.N!==src.rows||src.bytes!==src.expectedBytes)))bad();
  if(isOutput){
    const p=d.parent;
    if(!s.output||v||'confirmed' in d||d.save!==d.outputId||p.scene!==d.scene||p.readId!==d.readId||
       ![p.write,p.sequence,p.id,p.allocation].every(positive)||p.write>=d.write||p.selected!==s.selected||
       !same(s.output.lens,p.lens)||!same(p.effectiveConfig,q.effectiveConfig)||p.effective!==s.effective)bad();
  }else if(!positive(d.id)||!positive(v.sequence)||v.id!==d.id||v.selected!==s.selected||v.effective!==s.effective||
    !Number.isSafeInteger(d.epoch)||d.epoch<0||typeof d.pendingAtPress!=='boolean'||typeof d.confirmed!=='boolean'||
    d.preview!==(a.interaction||a.playback)||d.confirmed&&(d.preview||s.restore)||
    v.status!==(s.restore?'restored':d.confirmed?'confirmed':'intermediate')||s.output&&!s.restore)bad();
  if(s.restore&&(!old||![s.restore.scene,s.restore.write,s.restore.save].every(positive)||
    !known.includes(old.schema)||!same(old.effectiveConfig,q.effectiveConfig)))bad();
  if(timed.includes(d.schema)&&(!['origin','divisor','unit'].every(k=>src.time[k]===s.options.timing[k])||
     live&&live.origin!==src.origin))bad();
  if(fresh){
    const pref=resume.display;
    checkResume(pref,src);
    validateView(resume.initial);
    if(!same(Object.keys(pref).sort(),Object.keys(defaults(src)).sort())||
       !same(normalized(pref),config)||!same(resume.basis,s.options.base)||!Number.isFinite(resume.initialTime)||
       (s.restore&&(!known.includes(s.restore.from)||!isOutput&&(a.interaction||a.playback)))||
       (isOutput&&'preview' in d))bad();
    const o=s.options,b=pref.resolution,t=b.rounding;
    if((src.baseColor==='legacy-off')!==o.off||pref.shape.g!==o.g||(pref.timeShape?.h??1)!==o.h||(pref.timeShape?.p??0)!==o.p||
       pref.backgroundGray!==o.gray||(pref.shDegree==='input'?src.color.active[0]:pref.shDegree)!==o.d||
       (pref.timeColor?.degree??0)!==o.e||(pref.timeColor?.period??33)!==o.period||
       !old?.legacyConfigured&&(b.mode==='fit')!==(o.mode==='auto')||(b.framing!=='input')!==o.change||
       b.mode==='fixed'&&!same(t?.basis??[b.width,b.height],o.base))bad();
    if(isOutput){
      const p=d.parent;
      const parent=snapshot(src,s.pose,s.selected,config,a.interaction,a.playback,s.restore,o,p.output,resume);
      if(!same(parent.render.lens,p.lens)||!same(p.size,[parent.render.width,parent.render.height])||
         ![0,1].includes(p.slot)||!Number.isSafeInteger(p.epoch)||p.epoch<0||
         !['confirmed','intermediate','restored'].includes(p.status)||p.projectionWords.length!==44||
         parent.projectionWords.some((w,i)=>p.projectionWords[i]!==w&&!(parent.projection[i]===0&&[0,2147483648].includes(p.projectionWords[i]))))bad();
    }
  }
  const spec=sceneSpec(src);
  for(const k of ['geometry','identity','layout'])if(!same(spec[k],src[k]))bad();
  if(!same({...spec.color,period:src.color.period},src.color))bad();
  if(live)for(const key of ['name','N','stride','rows','bytes','size','modified','version','versionKind','camera','cameraVersion',
    'cameraVersionKind','flags','dims','declared','time','layout','geometry','color','partial','tail','excess','stats','calibration'])
    if(!same(live[key],src[key]))bad();
  validateView(poseForControls(s));
  if(!sameValues(s.pose.axis,[0,0,1])||![s.pose.forward,s.pose.screenUp,s.pose.target??[0,0,0]].every(v=>v.length===3&&v.every(Number.isFinite)))bad();
  if(src.shape==='static'&&s.selected!==0)bad();
  const basis=old?.legacyConfigured?qualitySettings(old.legacyConfigured):config;
  const normal=effectiveQuality(basis,activity.interaction,activity.playback);
  const expected=(old?.legacySchema??old?.schema)===schemas[1]?{...effectiveQuality(basis,false,false).effectiveConfig,
    stride:1,maxVisible:null,renderScale:1}:normal.effectiveConfig;
  if(!same(expected,q.effectiveConfig))bad();
  const rebuilt=snapshot(src,s.pose,s.selected,config,a.interaction,a.playback,s.restore,s.options,s.output,resume);
  if(!same(rebuilt.quality,q)||!same(rebuilt.render,r)||!same(rebuilt.projection,s.projection)||
    !['selected','effective','dataset','unit','duration','divisor','origin','coordinate'].every(k=>rebuilt[k]===s[k])||
    s.projectionWords.length!==44||rebuilt.projectionWords.some((x,i)=>s.projectionWords[i]!==x&&
    !(rebuilt.projection[i]===0&&[0,0x80000000].includes(s.projectionWords[i]))))bad();
  if(!live)return;
  const restore={from:d.schema,session:d.session,scene:d.scene,write:d.write,save:d.save,
    identity:src.version&&src.cameraVersion?'matching-version':'unverified',
    image:isOutput?{schema:d.schema,activity,effectiveConfig:expected,status:'export',parent:d.parent,
      ...(old?.legacyConfigured?{legacyConfigured:old.legacyConfigured,legacySchema:old.legacySchema}:{}),child:s.output}:
      old??{schema:d.schema,activity,effectiveConfig:expected,status:v.status}};
  const result=snapshot(live,s.pose,s.selected,config,false,false,restore,s.options,s.output,resume);
  return Object.freeze({...result,projectionWords:Object.freeze(s.projectionWords.slice())});
}

// The old validator sees the original units. Convert only after checking its image.
export function reopen(data,raw,reference,notify=()=>{}){
  const saved=data.state.source;
  const a=saved.adjustments??{},clock=a.clock,modern=timed.includes(data.schema);
  if(!modern&&clock&&'secondsPerUnit' in clock.value)throw Error('旧形式の時間説明が不正です');
  const src=explain(raw,a);
  if(saved.baseColor==='legacy-off'&&raw.colorKind==='cpu'&&!saved.adjustments?.baseColor)src.baseColor='legacy-off';
  if(data.state.resume&&(!same(src.original,saved.original)||!same(src.adjustments,saved.adjustments)))throw Error('元資料と訂正が不一致です');
  const first=restoredSettings(data,src,reference);
  if(first.resume){
    const invalid=clock&&'secondsPerUnit' in clock.value&&(
      !validSeconds(clock.value)||typeof clock.source!=='string'||!clock.source.trim()||
      clock.value.secondsPerUnit===null&&!clock.corrected&&explain(raw,{}).timeScale.kind==='adopted');
    if(modern&&(invalid||saved.timeScale!==undefined&&!same(saved.timeScale,src.timeScale))){
      if(raw.shape==='static')notify('静的入力の時間説明を修復');
      else{
        const {range,origin,divisor,unit}=src.time;
        const corrected={source:'換算不一致・単位不明（'+(clock?.source??raw.time.from)+'）',corrected:true,
          value:{range,origin,divisor,unit,secondsPerUnit:null,
            ...(clock?.value.initialDataset!==undefined?{initialDataset:clock.value.initialDataset}:{})}};
        const source=explain(raw,{...a,clock:corrected});
        notify(corrected.source);
        return Object.freeze({...first,source});
      }
    }else if(modern&&!saved.timeScale)notify('元資料から秒換算を再構成');
    return first;
  }
  const resume=fromLegacy(first,reference,src.time.initial);
  const restore={...first.restore,image:{...first.restore.image,legacyConfigured:first.quality.configured,
    legacySchema:first.restore.image.schema}};
  const source={...src,baseColor:first.options.off?'legacy-off':'sh'};
  const held=snapshot(source,first.pose,first.selected,normalized(resume.display),false,false,restore,
    first.options,first.output,resume);
  return Object.freeze({...held,projectionWords:first.projectionWords});
}

export const hasTransport=schema=>timed.includes(schema);
export function suppliedClock(camera){
  if(!camera)return;
  const {time_origin:origin,time_divisor:divisor,time_unit:unit,time_duration:duration,frame}=camera;
  return {origin,divisor,unit,range:duration==null?undefined:[origin??0,(origin??0)+duration],initialDataset:frame?.effective_time};
}
export async function selection(files,isCurrent,live,prior={}){
  let {population,camera,parsed,restore,settings,reference}=prior;
  for(const file of files){
    if(file.name.endsWith('.splat4d')&&!population){population=file;continue;}
    if(!file.name.endsWith('.json'))throw Error(file.name+' 未対応または重複です。SPL4・設定・カメラ・F保存JSONを確認してください');
    try{
      const data=JSON.parse(await file.text());
      if(!isCurrent())return;
      if('kind' in data&&!settings){
        settings=settingsFile(data);
      }else if(!('kind' in data)&&known.includes(data.schema)&&!restore){
        if('camera' in data||'transport' in data||'display' in data||'input' in data||!data.state?.source)throw Error('保存の形式が不正です');
        checkSave(data);restore=data;
      }else if(data.camera&&!camera&&(!('schema' in data)||data.schema==='adopted-view-runtime-v1')&&
        !['kind','state','display','input','transport','copy','presented','save','write','outputId'].some(k=>k in data)){
        reference=cameraInput(data);
        parsed={data,version:file.lastModified,kind:'file-modified'};camera=file;
      }else throw Error('未対応または重複したJSON。設定・カメラ・対応するF保存JSONを各一つまで選んでください');
    }catch(e){throw Error(file.name+' '+e.message);}
  }
  if(settings&&restore)throw Error('設定は再開後に適用してください');
  const bundle={population,camera,parsed,restore,settings,reference};
  const old=restore?.state.source;
  const profile=old&&!schemas.includes(restore.schema)?old.interpretation:{};
  if(!population){
    if(!old&&live?.source&&!live.lost)return {...bundle,modify:true};
    if(old&&!camera){
      if(live?.source&&!live.lost&&live.source.name===old.name&&live.source.camera===old.camera){
        const m=live.source;
        if(['version','cameraVersion','modified','size','bytes','rows','N'].some(k=>old[k]!=null&&old[k]!==m[k]))
          return {pending:bundle};
        return {population:live.population,camera:live.camera,parsed:live.parsed,prefix:live.prefix,profile,restore};
      }
      if(old.name===adopted.population&&old.camera===adopted.camera&&old.origin==='response')
        return {...adopted,restore,profile};
    }
    return {pending:bundle};
  }
  if(old?.camera&&!camera)return {pending:bundle};
  const bytes=await population.slice(0,128).arrayBuffer();
  if(!isCurrent())return;
  const prefix=new Uint8Array(bytes);
  const a=adjustments(settings?.input,{N:new DataView(bytes).getUint32(8,true),size:population.size,name:population.name});
  if(!old&&settings?.version===2&&a.clock){
    try{
      if(layout(prefix,profileFor(a)).shape==='static')throw Error('静的入力では時計は対象外です');
      conflicts({clock:a.clock},null,suppliedClock(parsed?.data.camera));
    }catch(e){
      delete a.clock;settings.clockWarning='時間説明は未適用 '+e.message;
    }
  }
  const meta=old?sceneSpec(layout(prefix,profile)):inspect(prefix,a);
  if(old&&(old.name!==population.name||old.modified!==population.lastModified||old.N!==meta.N||old.stride!==meta.stride||
     old.camera!==(camera?.name??null)||!same(old.dims,meta.dims)||!same(old.flags,meta.flags)||
     old.cameraVersion!=null&&old.cameraVersion!==camera?.lastModified||
     old.size!=null&&old.size!==population.size))throw Error('保存元の入力を確認してください');
  if(!old)conflicts(a,reference,suppliedClock(parsed?.data.camera),parsed?.data.camera.sh_period);
  return {...bundle,prefix,profile:old?profile:profileFor(a),adjustments:a};
}
