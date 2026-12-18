export function route(location){
  const query=new URLSearchParams(location.search);
  if(query.get('adoptedProfile')!=='adopted-b-continuous'||
     !['#phase35','#phase35-eval','#phase35-eval-on'].includes(location.hash))return null;
  if(query.size!==1)throw Error('adopted-b-continuous の起動指定が重複または競合しています');
  return {evaluation:location.hash!=='#phase35',timing:location.hash==='#phase35-eval-on'};
}

export async function start(){
  const mode=route(location);
  if(!mode)return import('../viewer_app_gpu.js');
  const {mount}=await import('./viewer.js');
  const observe=mode.evaluation?(await import('./evidence.js')).observation:null;
  return mount({observe,timing:mode.timing,detail:mode.evaluation&&globalThis.phase35Detail===true});
}
