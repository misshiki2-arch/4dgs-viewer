import {encodePNG} from './png.js';
self.onmessage=({data:{pixels,width,height}})=>{
  const bytes=encodePNG(pixels,width,height);
  postMessage(bytes,[bytes.buffer]);
};
