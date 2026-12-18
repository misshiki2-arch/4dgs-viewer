// All sizes are bytes. Frame scratch is shared by the eight disjoint bands.
export const BANK_STRIDE = 8;
export const MAX_ROWS = 3248901;
export const MAX_VISIBLE = 30000;
export const BUDGET = 128 * 1024 ** 2;
export const UPLOAD_WINDOW = 4 * 1024 ** 2;
export const blocks = n => Math.ceil(n / 256);

export function allocation(rows, alignment = 256) {
  if (!Number.isSafeInteger(rows) || rows < 0 || rows > MAX_ROWS) throw Error('phase35:source-count');
  const bankRows = Math.ceil(rows / BANK_STRIDE);
  const slots = Math.max(1, bankRows);
  const cap = Math.max(1, Math.min(bankRows, MAX_VISIBLE));
  const pairs = cap * 115;
  const histBlocks = blocks(pairs);
  const sizes = {
    bank: slots * 96, projected: slots * 64, rank: slots * 4, block: Math.max(1,blocks(slots))*4,
    depth0: cap*8, depth1: cap*8, offsets: cap*4,
    pairs0: pairs*4, pairs1: pairs*4, histogram: (16*histBlocks+32)*4,
    tiles: 115*16, state: 128, indirect: 48, frame: 256,
    parameters: Math.max(256,alignment)*8*11, terminal: 64, frontInfo: 96
  };
  const normal = Object.values(sizes).reduce((a,b)=>a+b,0) + 2*640*360*4;
  const saveOverlap = normal + 2560*360;
  if (saveOverlap + UPLOAD_WINDOW > BUDGET) throw Error('phase35:allocation-budget');
  return {bankRows,cap,pairs,histBlocks,sizes,normal,saveOverlap};
}

export function packBank(raw, first, count, buffer) {
  const floats = new Float32Array(buffer);
  const words = new Uint32Array(buffer);
  for (let i=0;i<count;i++) {
    const row=(first+i)*BANK_STRIDE, p=i*24;
    floats.set(raw.xyz.subarray(row*3,row*3+3),p);
    floats[p+3]=raw.opacity[row];
    floats.set(raw.rotation.subarray(row*4,row*4+4),p+4);
    floats.set(raw.rotation_r.subarray(row*4,row*4+4),p+8);
    floats.set(raw.scale_xyz.subarray(row*3,row*3+3),p+12);
    floats[p+15]=raw.scale_t[row];
    floats.set(raw.f_dc.subarray(row*3,row*3+3),p+16);
    floats[p+19]=raw.t[row];
    words[p+20]=row;
    // Match the legacy fallback's single f32 rounding after the CPU mean.
    floats[p+21]=Math.max(1e-6,(floats[p+12]+floats[p+13]+floats[p+14])/3);
  }
}

const qualityFields = [
  ['base','strideSlider','maxVisibleSlider','renderScaleSlider'],
  ['interaction','interactionStrideInput','interactionMaxVisibleInput','interactionRenderScaleInput'],
  ['playback','playbackStrideInput','playbackMaxVisibleInput','playbackRenderScaleInput']
];
const storageKey='phase35-continuous-quality-v1';
export function storeDefaultQuality(storage){
  const defaults={stride:8,maxVisible:30000,renderScale:.5};
  storage.setItem(storageKey,JSON.stringify({base:defaults,interaction:defaults,playback:defaults,
    interactionEnabled:true,playbackEnabled:true}));
}
function validSet(q,base) {
  const scaleMin=base ? 0.1 : 0.05;
  if (!q || !Number.isSafeInteger(q.stride) || q.stride<8 || q.stride%8 ||
      q.stride>(base?256:9999) || !Number.isSafeInteger(q.maxVisible) ||
      q.maxVisible<(base?1000:0) || q.maxVisible>MAX_VISIBLE || (base && q.maxVisible%1000) ||
      !Number.isFinite(q.renderScale) || q.renderScale<scaleMin || q.renderScale>.5 ||
      (base && Math.abs(q.renderScale*20-Math.round(q.renderScale*20))>1e-8))
    throw Error('phase35: strideは8の倍数、MaxVisibleは30000以下、scaleは0.5以下のUI有効値を選択してください');
}

export function readQuality(ui) {
  const q={};
  for (const [name,stride,max,scale] of qualityFields) {
    q[name]={stride:Number(ui[stride].value),maxVisible:Number(ui[max].value),renderScale:Number(ui[scale].value)};
    validSet(q[name],name==='base');
  }
  return {...q,interactionEnabled:ui.useInteractionOverrideCheck.checked,playbackEnabled:ui.usePlaybackOverrideCheck.checked};
}

export function restoreQuality(ui, storage) {
  const defaults={stride:8,maxVisible:30000,renderScale:.5};
  const text=storage.getItem(storageKey);
  const saved=text===null?{}:JSON.parse(text);
  // The legacy UI persisted overrides but never persisted the three base sliders.
  const legacy=text===null?JSON.parse(storage.getItem('gpuViewerUiStateStep29') || '{}'):{};
  const values=[];
  for (const [name,stride,max,scale] of qualityFields) {
    const legacySet=name==='base'?{}:{
      stride:legacy[name+'Stride']??defaults.stride,
      maxVisible:legacy[name+'MaxVisible']??defaults.maxVisible,
      renderScale:legacy[name+'RenderScale']??defaults.renderScale
    };
    const q=saved[name]??{...defaults,...legacySet};
    validSet(q,name==='base');
    values.push([stride,'value',String(q.stride)],[max,'value',String(q.maxVisible)],[scale,'value',String(q.renderScale)]);
  }
  for (const name of ['interaction','playback']) {
    const key='use'+name[0].toUpperCase()+name.slice(1)+'Override';
    const enabled=saved[name+'Enabled']??legacy[key]??true;
    if (typeof enabled!=='boolean') throw Error('phase35:quality-enabled');
    values.push([key+'Check','checked',enabled]);
  }
  for(const [,stride,max,scale] of qualityFields){
    ui[stride].min='8';ui[stride].step='8';ui[max].max='30000';ui[scale].max='0.5';
  }
  for(const [key,field,value] of values)ui[key][field]=value;
}
export function persistQuality(ui,storage) {
  const settings=readQuality(ui);
  storage.setItem(storageKey,JSON.stringify(settings));
  return settings;
}
