import {openPhase35} from './phase35_backend.js';
import {readQuality,restoreQuality,persistQuality,storeDefaultQuality} from './phase35_scene.js';
import {buildEffectiveGpuQualityConfig} from './gpu_quality_override_utils.js';
import {InteractiveSuperseded} from './common_4dgs_interactive_operations.js';

// Serializes scene replacement, including a previous scene still uploading.
export async function createPhase35Entry({ui,canvas,document,storage,onNear}) {
  const fragment=document.location.hash;
  const evaluation=fragment.startsWith('#phase35-eval')?
    await (await import('./phase35_evaluation.js')).createEvaluation({document,onNear,timestampRequested:fragment==='#phase35-eval-on'}):null;
  let last=Promise.resolve(),current=null;
  const panel=document.getElementById('continuousPanel'),status=document.getElementById('continuousStatus');
  const line=document.createElement('div');
  line.textContent='GPU提示　時刻（秒）／世代　緑：正常　赤：前画像を保持';
  const badge=document.createElement('canvas');badge.width=196;badge.height=16;
  badge.setAttribute?.('aria-label','GPU提示時刻と世代');
  line.appendChild(badge);panel.appendChild(line);
  // The ordinary UI keeps its natural placement. The evaluation connector
  // positions the badge once per screenshot, after scrolling the panel.
  evaluation?.bindBadge?.(badge);
  const feedback=document.createElement('div');panel.appendChild(feedback);
  function begin(){
    return last=last.catch(()=>{}).then(async()=>{const old=current;current=null;await old?.retire();});
  }
  function attach({session,scene,isCurrent}){
    return last=last.then(async()=>{
      if(!isCurrent())throw new InteractiveSuperseded('phase35-scene');
      try{
        try{restoreQuality(ui,storage);}
        catch(error){
          const reset=document.createElement('button');reset.textContent='stride 8・30000点・scale 0.5 で開き直す';
          reset.addEventListener('click',()=>{storeDefaultQuality(storage);document.location.reload();});
          feedback.replaceChildren(reset);throw error;
        }
        const graph=await openPhase35({raw:session.raw,scene,canvas,statusCanvas:badge,isCurrent,evaluation,
          onLost:error=>{session.fail(error);status.textContent=String(error);}});
        current=graph;
        if(!isCurrent()){await graph.retire();throw new InteractiveSuperseded('phase35-scene');}
        const observe=session.observe;
        session.observe=(camera,controls,reset=false,quality=buildEffectiveGpuQualityConfig({ui}))=>{
          let configured;
          try{configured=readQuality(ui);}
          catch(error){
            feedback.textContent=String(error);restoreQuality(ui,storage);configured=readQuality(ui);
            quality=buildEffectiveGpuQualityConfig({ui,interactionState:{dragActive:quality.interactionOverride.active},
              isPlaying:quality.playbackOverride.active});
          }
          return observe(camera,controls,reset,{...quality,configured});
        };
        persistQuality(ui,storage);
        let settings=JSON.stringify(readQuality(ui));
        session.phase35={...graph,evaluation,settingsChanged(){
          let now;
          try{now=JSON.stringify(readQuality(ui));}
          catch(error){feedback.textContent=String(error);restoreQuality(ui,storage);return false;}
          if(now===settings)return false;
          feedback.textContent='';persistQuality(ui,storage);settings=now;return true;
        }};
        session.displayState=()=>{
          const frame=graph.display();
          return {selectedTime:session.getTime(),presentedTime:frame?.presentedTime??null,
            quality:frame?.request.binding.quality,confirmed:!!frame,gpuTime:true};
        };
      }catch(error){
        evaluation?.failure(error);
        if(isCurrent()){panel.hidden=false;status.textContent=String(error);}
        throw error;
      }
    });
  }
  return {begin,attach};
}
