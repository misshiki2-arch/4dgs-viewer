import {blocks} from './phase35_scene.js';
import {kernels} from './phase35_kernels.js';

// Bind explicit layouts: sumBand shares the frame uniform layout even when
// its runtime element count comes from storage. Indirect args are bound as
// writable storage only in the distinct passes that generate them.
export function createFrameGraph(device,buffers,texture,alignment) {
  const pipelines=new Map(), groups=new Map(), views=texture.createView({dimension:'2d-array'});
  for(const [name,{code,bindings}] of Object.entries(kernels)) {
    const layout=device.createBindGroupLayout({entries:bindings.map((key,binding)=>{
      const entry={binding,visibility:GPUShaderStage.COMPUTE};
      if(key==='image')return {...entry,storageTexture:{access:'write-only',format:'rgba8unorm',viewDimension:'2d-array'}};
      const readOnly=(key==='frontInfo'&&name!=='reserveLayer')||['bank','src'].includes(key) || (key==='projected'&&name!=='evaluate');
      return {...entry,buffer:{type:['frame','param'].includes(key)?'uniform':readOnly?'read-only-storage':'storage'}};
    })});
    const module=device.createShaderModule({label:'phase35-'+name,code});
    pipelines.set(name,device.createComputePipeline({label:'phase35-'+name,
      layout:device.createPipelineLayout({bindGroupLayouts:[layout]}),compute:{module,entryPoint:name}}));
  }
  const paramData=new Uint32Array(buffers.parameters.size/4);
  for(let band=0;band<8;band++)for(let digit=0;digit<11;digit++){
    const index=(band*11+digit)*alignment/4;
    paramData[index]=band;paramData[index+1]=digit<8?digit*4:15+(digit-8)*4;
  }
  device.queue.writeBuffer(buffers.parameters,0,paramData);
  return function encode(encoder,binding,ids,observation) {
    const {width,height}=binding.output;
    const k=binding.selection.candidateCount,m=binding.selection.visibleLimit;
    const cols=Math.ceil(width/16),rows=Math.ceil(height/16),bands=Math.ceil(cols/5);
    const uniform=new ArrayBuffer(256),floats=new Float32Array(uniform),words=new Uint32Array(uniform);
    const projection=binding.camera.projectionValues;
    if(projection.length!==44 || projection[0]!==1 || !projection.every(Number.isFinite))throw Error('phase35:camera-projection');
    floats.set(projection);words.set([width,height,k,m,...ids],44);
    floats.set([binding.time.effective,binding.config.scalingModifier,binding.config.sigmaScale,0],52);
    words.set([binding.selection.stride/8,cols,rows,bands],56);
    device.queue.writeBuffer(buffers.frame,0,uniform);
    let band=0,digit=0;
    function dispatch(name,count,aliases={},indirect=false) {
      const keys=kernels[name].bindings, names=keys.map(key=>aliases[key]??({depth:'depth0',pairs:'pairs0',hist:'histogram',args:'indirect'}[key]??key));
      const offset=keys.includes('param')?(band*11+digit)*alignment:0;
      const cacheKey=name+'|'+names.join(',')+'|'+offset;
      const pipeline=pipelines.get(name);
      if(!groups.has(cacheKey))groups.set(cacheKey,device.createBindGroup({layout:pipeline.getBindGroupLayout(0),
        entries:names.map((key,binding)=>({binding,resource:key==='image'?views:key==='param'?
          {buffer:buffers.parameters,offset,size:16}:{buffer:buffers[key]}}))}));
      const timestampWrites=observation?.timestamp(name,band,digit);
      const pass=encoder.beginComputePass({label:'phase35-'+name,...(timestampWrites?{timestampWrites}:{})});
      pass.setPipeline(pipeline);pass.setBindGroup(0,groups.get(cacheKey));
      if(indirect)pass.dispatchWorkgroupsIndirect(buffers.indirect,count);
      else if(Array.isArray(count))pass.dispatchWorkgroups(...count);
      else pass.dispatchWorkgroups(count);
      pass.end();
    }
    function radix(suffix,first,count,arg,src,dst){
      for(digit=first;digit<first+count;digit++){
        dispatch('hist'+suffix,arg,{src},true);
        dispatch('prefix'+suffix,16);
        dispatch('scatter'+suffix,arg,{src,dst},true);
        [src,dst]=[dst,src];
      }
    }
    // The previous selection survives until its certificate is checked on the GPU.
    encoder.copyBufferToBuffer(buffers.state,20*4,buffers.frontInfo,2*4,4);
    dispatch('reserveLayer',1);
    encoder.clearBuffer(buffers.state);
    dispatch('clearImage',[Math.ceil(width/8),Math.ceil(height/8)]);
    dispatch('evaluate',blocks(k));dispatch('scanValid',blocks(k));dispatch('sumValid',1);
    dispatch('compact',blocks(k));radix('Depth',0,8,0,'depth0','depth1');
    for(band=0;band<bands;band++){
      digit=10;
      dispatch('bandCount',0,{},true);dispatch('scanBand',0,{},true);dispatch('sumBand',1);
      dispatch('bandOffsets',0,{},true);dispatch('emit',12,{},true);
      radix('Tile',8,2,12,'pairs0','pairs1');
      encoder.clearBuffer(buffers.tiles);
      dispatch('ranges',12,{},true);dispatch('listTiles',1);dispatch('compose',24,{},true);
    }
    dispatch('terminal',1);
  };
}
