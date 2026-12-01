// External DOM event surface only; camera/controls/session remain real product code.
export class Surface {
  constructor(){this.events=new Map();this.style={};this.clientWidth=640;this.clientHeight=360;this.width=1280;this.height=720;this.captured=new Set();}
  addEventListener(k,f){if(!this.events.has(k))this.events.set(k,new Set());this.events.get(k).add(f);}
  removeEventListener(k,f){this.events.get(k)?.delete(f);}
  setPointerCapture(id){this.captured.add(id);}hasPointerCapture(id){return this.captured.has(id);}
  releasePointerCapture(id){this.captured.delete(id);this.emit('lostpointercapture',{pointerId:id});}
  getBoundingClientRect(){return {left:0,top:0,width:640,height:360};}
  emit(type,values={}){for(const f of [...(this.events.get(type)||[])])f({type,pointerId:1,pointerType:'mouse',button:0,
    clientX:0,clientY:0,ctrlKey:false,metaKey:false,shiftKey:false,preventDefault(){},stopPropagation(){},...values});}
  drag(button,dx,dy){this.emit('pointerdown',{button});this.emit('pointermove',{button,clientX:dx,clientY:dy});this.emit('pointerup',{button});}
}
