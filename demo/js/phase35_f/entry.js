// Check the complete initial URL before loading the viewer or touching storage.
export async function start(){
  if(location.search||location.hash){
    const link=document.createElement('a');
    link.href='./4dgs_gpu_viewer.html';
    link.textContent='指定なしで通常Fを開く';
    document.getElementById('info').replaceChildren(
      'この起動指定は対象外です。旧版は該当Stepの保存版、開発版はStep1完了版で再現してください。 ',link);
    return;
  }
  const {mount}=await import('./viewer.js');
  const app=mount();
  document.getElementById('controls').disabled=false;
  const science=document.getElementById('observeScience');
  if(science)science.onclick=async()=>{
    science.disabled=true;
    try{
      const {observeAso}=await import('./science.js');
      await app.close();
      document.getElementById('controls').hidden=true;
      document.getElementById('scienceView').hidden=false;
      await observeAso();
    }catch(e){
      const active=document.getElementById('controls').hidden;
      document.getElementById(active?'scienceMessage':'info').textContent=String(e);
      if(!active)science.disabled=false;
    }
  };
  return app;
}
