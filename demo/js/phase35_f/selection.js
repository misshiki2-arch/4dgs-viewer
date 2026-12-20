import {adopted,layout,sceneSpec} from './input.js';
import {cameraInput,snapshot} from './camera.js';
import {qualitySettings} from './quality.js';

function sameValues(a,b){
  return Array.isArray(a)&&a.length===b.length&&b.every((v,i)=>v===a[i]);
}

const schemas=['phase35-f-save-v1','phase35-f-save-v2','phase35-f-save-v3'];
const positive=n=>Number.isSafeInteger(n)&&n>0;
function same(a,b){
  if(a===b)return true;
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
  const keys=Object.keys(a);
  return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]));
}

function checkSave(d){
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

// The saved effective view and the next normal configuration have distinct owners.
export function restoredSettings(data,source,reference){
  checkSave(data);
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
    const spec=sceneSpec(source);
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
  return words?Object.freeze({...rebuilt,projectionWords:Object.freeze(words.slice())}):rebuilt;
}

// Only a complete selection can retire the current scene. No URL is read from a saved file.
export async function selection(files,isCurrent,live){
  let population,camera,restore,reference;
  for(const file of files){
    if(file.name.endsWith('.splat4d')&&!population){
      population=file;
      continue;
    }
    if(!file.name.endsWith('.json'))throw Error('SPL4とカメラJSON、または対応するF保存JSONを選択してください（未対応・重複）');
    const data=JSON.parse(await file.text());
    if(!isCurrent())return;
    if(schemas.includes(data?.schema)&&data.state?.source&&!restore){
      checkSave(data);
      restore=data;
    }else if(data?.state||(typeof data?.schema==='string'&&data.schema.includes('save'))){
      throw Error('対応するF保存JSONを選択してください。旧保存は作成時の版で再現してください');
    }else if(data?.camera&&!camera){
      reference=cameraInput(data);
      camera=file;
    }else throw Error('未対応または重複したJSONです');
  }
  if(!population&&!camera&&restore){
    if(live?.source&&!live.lost&&live.source.name===restore.state.source.name&&live.source.camera===restore.state.source.camera)
      return {population:live.population,camera:live.camera,restore};
    if(restore.state.source.name!==adopted.population||restore.state.source.camera!==adopted.camera)
      throw Error('保存元のSPL4 と runtime.json も選択してください');
    restoredSettings(restore,restore.state.source,{lens:restore.state.pose.lens});
    return {...adopted,restore};
  }
  if(!population||!camera)throw Error('SPL4 と runtime.json を一緒に選択してください');
  const bytes=await population.slice(0,128).arrayBuffer();
  if(!isCurrent())return;
  const prefix=new Uint8Array(bytes),meta=layout(prefix);
  if(restore)restoredSettings(restore,{...restore.state.source,N:meta.N,stride:meta.stride,
    name:population.name,origin:'file',modified:population.lastModified,camera:camera.name,cameraVersion:camera.lastModified,cameraVersionKind:'file-modified',version:null,flags:meta.flags,dims:meta.dims},reference);
  return {population,camera,restore,prefix};
}
