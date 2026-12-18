// Ordinary controls for the explicitly quality-limited profile.
export function bindContinuousUi({document,ui,session,operations,save,onFailure}) {
  const panel=document.getElementById('continuousPanel'),status=document.getElementById('continuousStatus');
  const button=document.getElementById('continuousSave');panel.hidden=false;
  for(const key of ['playBtn','timeSlider','renderScaleSlider','strideSlider','maxVisibleSlider'])ui[key].disabled=false;
  ui.timeSlider.min='0';ui.timeSlider.max='33';ui.timeSlider.step='.01';
  const link=document.getElementById('continuousExact');
  const url=new URL(document.location.href);url.searchParams.set('adoptedProfile','adopted-b-manual-full');link.href=url.href;
  let saving=false,saveError='';
  const refresh=()=>{
    const s=operations.state(),d=session.displayState(),q=d.quality?.effectiveConfig;
    button.disabled=saving||!d.confirmed||s.phase!=='idle'||session.captureBusy();
    const time=d.presentedTime??(d.gpuTime?'GPU提示欄':'未到達');
    status.textContent=`選択時刻 ${d.selectedTime} / 提示 ${time} / ${s.phase} / ${d.confirmed?'確定':'途中・保存不可'}`+
      (q?` / 提示品質 stride ${q.stride}, MaxVisible ${q.maxVisible}, scale ${q.renderScale}`:'')+
      (s.primary?' / '+s.primary.message:'')+(saveError?' / '+saveError:'');
  };
  const finish=()=>{operations.end('time');refresh();};
  const cancel=()=>{operations.cancelInput();ui.timeSlider.value=String(session.getTime());refresh();};
  ui.timeSlider.addEventListener('change',finish);ui.timeSlider.addEventListener('blur',cancel);
  const click=async()=>{
    if(button.disabled)return;saving=true;saveError='';refresh();
    try{await save({naming:{work:document.getElementById('continuousWork').value,
      run:Number(document.getElementById('continuousRun').value)}});}
    catch(error){onFailure(error);saveError=`保存不可: ${String(error.message).slice(0,180)}`;}
    finally{saving=false;refresh();}
  };
  button.addEventListener('click',click);refresh();
  return {refresh,dispose(){ui.timeSlider.removeEventListener('change',finish);ui.timeSlider.removeEventListener('blur',cancel);
    button.removeEventListener('click',click);panel.hidden=true;}};
}
