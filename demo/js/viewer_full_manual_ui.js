// Ordinary UI only. No diagnostic runner, render math or GPU access.
export function bindFullManualUi({document,ui,session,operations,save,onFailure}) {
  const panel=document.getElementById('fullManualPanel'),status=document.getElementById('fullManualStatus');
  panel.hidden=false;ui.timeSlider.disabled=false;ui.timeSlider.min='0';ui.timeSlider.max='33';ui.timeSlider.step='.01';
  const refresh=()=>{const state=operations.state(),d=session.displayState();
    const label=v=>v===null?'未到達':String(v);
    status.textContent=`選択 ${d.selectedTime}（実効 ${Math.fround(d.selectedTime)}） / 処理 ${label(d.processingTime)} / 提示 ${label(d.presentedTime)}${d.currentPresentation?'':'（旧表示・保存不可）'} / ${state.phase}`;};
  const finish=()=>{operations.end('time');refresh();};
  const cancel=()=>{operations.cancelInput('blur');ui.timeSlider.value=String(session.getTime());refresh();};
  ui.timeSlider.addEventListener('change',finish);ui.timeSlider.addEventListener('blur',cancel);
  const button=document.getElementById('fullManualSave');
  const click=async()=>{
    if(button.disabled)return;button.disabled=true;
    try{
      const naming={work:document.getElementById('fullManualWork').value,
        run:Number(document.getElementById('fullManualRun').value),purpose:document.getElementById('fullManualPurpose').value};
      await save({naming});status.textContent+=' / JSON・PNG保存要求済み（両ファイルを確認）';
    }catch(error){onFailure(error);status.textContent=`保存不可: ${String(error.message).slice(0,180)}`;}
    finally{button.disabled=false;}
  };
  button.addEventListener('click',click);refresh();
  return {refresh,dispose(){ui.timeSlider.removeEventListener('change',finish);ui.timeSlider.removeEventListener('blur',cancel);
    button.removeEventListener('click',click);panel.hidden=true;}};
}
