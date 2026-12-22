// Presentation pixels, native pixels and output pixels have distinct units.
export function dimensions(w,h,edge=65535*16){
  if(![w,h].every(v=>Number.isSafeInteger(v)&&v>0&&v<=edge))throw Error('辺は1〜'+edge+'の整数です');
  return [w,h];
}
export function fit([w,h],[x,y],edge=65535*16){
  const k=Math.min(x/w,y/h,edge/w,edge/h);
  return dimensions(Math.max(1,Math.round(w*k)),Math.max(1,Math.round(h*k)),edge);
}
export function lensFor(l,[x,y],w,h,change){
  const k=y/l.height;
  return {width:w,height:h,fx:change?l.fx*k*w/x:l.fx*w/l.width,fy:l.fy*h/l.height,
    cx:change?(x/2+k*(l.cx-l.width/2))*w/x:l.cx*w/l.width,cy:l.cy*h/l.height};
}
export function validateLens(l){
  dimensions(l.width,l.height,0xffffffff);
  if(!(l.fx>0&&l.fy>0&&[l.fx,l.fy,l.cx,l.cy].every(n=>Number.isFinite(n)&&Number.isFinite(Math.fround(n)))))
    throw Error('焦点・主点が範囲外です');
}
export function initial(source,lens){
  const [d,e]=source.color?.active??[0,0];
  return {mode:'auto',change:false,base:[lens.width,lens.height],g:1,h:1,p:0,d,e,off:false,
    period:source.color?.period??33,gray:0,timing:source.time??{range:[0,33],unit:'s',origin:0,divisor:1}};
}
export function applyDisplay(src,lens,opt,scale,exact){
  validateLens(lens);
  const {mode,change,base,g,h,p,d,e,off,gray,period,timing}=opt;
  const [x,y]=dimensions(...base),[D,E]=src.color?.active??[0,0];
  const bounded=(n,lo,hi)=>Number.isFinite(n)&&lo<=n&&n<=hi;
  if(!['auto','fixed'].includes(mode)||typeof change!=='boolean'||typeof off!=='boolean'||
     ![d,e,gray].every(Number.isInteger)||!bounded(d,0,D)||!bounded(e,0,E)||!bounded(gray,0,255)||
     !bounded(g,.25,5)||!bounded(h,.1,5)||!bounded(p,0,2)||!bounded(period,1,100)||
     (off&&src.colorKind!=='cpu')||(src.shape==='static'&&(h!==1||p!==0))||
     ![...timing.range,timing.origin,timing.divisor].every(Number.isFinite)||!(timing.divisor>0)||timing.range[1]<timing.range[0])
    throw Error('形状・SH・時間・背景の範囲を確認してください');
  const pixel=n=>Math.max(mode==='auto'?1:0,Math.round(n*scale));
  const [width,height]=exact?dimensions(...exact):dimensions(pixel(x),pixel(y));
  return {width,height,presentation:[x,y],lens:lensFor(lens,base,width,height,change),
    sh:[off?0:d,off||d<3?0:e],off,period,gray,background:gray?'gray':'black',sigmaScale:h,scalingModifier:g,prefilter:p};
}
export function observe(area,change){
  let box=null,media,observer;
  const rect=()=>{const r=area.getBoundingClientRect();return r.toJSON?.()??r;};
  function density(){
    box=null;
    media?.removeEventListener('change',density);
    media=window.matchMedia?.('(resolution: '+(window.devicePixelRatio||1)+'dppx)');
    media?.addEventListener('change',density);change();
  }
  if(typeof ResizeObserver!=='undefined'){
    observer=new ResizeObserver(([entry])=>{
      const b=entry.devicePixelContentBoxSize?.[0];
      box=b?[b.inlineSize,b.blockSize]:null;change();
    });
    try{observer.observe(area,{box:'device-pixel-content-box'});}catch{observer.observe(area);}
    density();
  }
  window.addEventListener('resize',density);
  return {measure(){
    const {width:w,height:h}=rect(),k=window.devicePixelRatio||1;
    const pixels=box??[Math.round(w*k),Math.round(h*k)];
    return w>0&&h>0&&pixels.every(n=>n>0)?{css:[w,h],pixels}:null;
  },close(){
    observer?.disconnect();media?.removeEventListener('change',density);window.removeEventListener('resize',density);
  }};
}
