import {adopted,layout} from './input.js';
import {cameraInput,snapshot} from './camera.js';
import {qualitySettings} from './quality.js';

function sameValues(a,b){
  return Array.isArray(a)&&a.length===b.length&&b.every((v,i)=>v===a[i]);
}

// Check saved semantics before changing the controls or publishing a new request.
export function restoredSettings(state,source,reference){
  const {pose,selected,quality}=state;
  const fields=['name','N','version','camera','modified','rows','stride','partial'];
  if(!fields.every(k=>state.source[k]===source[k]))throw Error('復元元の場面が一致しません');
  const vector=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite);
  if(!Number.isFinite(selected)||selected<0||selected>33||Math.round(selected*100)/100!==selected||
      !pose||![pose.position,pose.forward,pose.screenUp,pose.target??[0,0,0]].every(v=>vector(v,3))||
      !sameValues(pose.axis,[0,0,1])||!Array.isArray(pose.view)||pose.view.length!==4||
      !pose.view.every(r=>vector(r,4))||
      !Object.keys(reference.lens).every(k=>pose.lens?.[k]===reference.lens[k]))
    throw Error('保存姿勢・時刻が不正です');
  const config=quality?.configured, effective=quality?.effectiveConfig;
  if(!config?.base||!config.interaction||!config.playback||!effective)
    throw Error('保存した品質設定が不足しています');
  const settings=qualitySettings(config);
  const rebuilt=snapshot(source,pose,selected,settings,null,effective.interactionActive,effective.playbackActive);
  if(!['effective','coordinate','unit','duration','divisor'].every(k=>state[k]===rebuilt[k])||
      !['stride','maxVisible','renderScale','K','width','height','method'].every(k=>state.render?.[k]===rebuilt.render[k])||
      !['stride','maxVisible','renderScale','interactionActive','playbackActive','qualityOverrideActive']
        .every(k=>effective[k]===rebuilt.quality.effectiveConfig[k])||
      !sameValues(state.projection,rebuilt.projection))
    throw Error('保存した実効設定・投影と復元条件が一致しません');
  // Older F saves may omit constants. Reject explicit contradictions only.
  for(const key of ['rowStart','rowRule','background','sh','presentation','filter']){
    if(!Object.hasOwn(state.render,key))continue;
    const expected=rebuilt.render[key],given=state.render[key];
    if(Array.isArray(expected)?!sameValues(given,expected):given!==expected)
      throw Error('保存した描画条件が通常Fと異なります（'+key+'）');
  }
  return settings;
}

// Only a complete selection can retire the current scene. No URL is read from a saved file.
export async function selection(files,isCurrent){
  let population,camera,restore,reference;
  for(const file of files){
    if(file.name.endsWith('.splat4d')&&!population){
      population=file;
      continue;
    }
    if(!file.name.endsWith('.json'))throw Error('SPL4とカメラJSON、または対応するF保存JSONを選択してください（未対応・重複）');
    const data=JSON.parse(await file.text());
    if(!isCurrent())return;
    if(data?.schema==='phase35-f-save-v1'&&data.state?.source&&!restore){
      restore=data.state;
    }else if(data?.state||(typeof data?.schema==='string'&&data.schema.includes('save'))){
      throw Error('対応するF保存JSONを選択してください。旧保存は作成時の版で再現してください');
    }else if(data?.camera&&!camera){
      reference=cameraInput(data);
      camera=file;
    }else throw Error('未対応または重複したJSONです');
  }
  if(!population&&!camera&&restore){
    if(restore.source.name!==adopted.population||restore.source.camera!==adopted.camera)
      throw Error('保存元のSPL4 と runtime.json も選択してください');
    restoredSettings(restore,restore.source,{lens:restore.pose.lens});
    return {...adopted,restore};
  }
  if(!population||!camera)throw Error('SPL4 と runtime.json を一緒に選択してください');
  const bytes=await population.slice(0,128).arrayBuffer();
  if(!isCurrent())return;
  const meta=layout(new Uint8Array(bytes));
  if(restore)restoredSettings(restore,{...restore.source,N:meta.N,stride:meta.stride,
    name:population.name,modified:population.lastModified,camera:camera.name,version:null},reference);
  return {population,camera,restore};
}
