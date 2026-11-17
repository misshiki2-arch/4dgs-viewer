// A shared address accessor; projection, bounds, sorting and compositing math
// remain in their existing shaders. No sampler/filtering/colour conversion.
export function tileInputTextureStoreWgsl() {
  return `let width=textureDimensions(tileOutput).x;
 textureStore(tileOutput,vec2i(i32(index%width),i32(index/width)),value);`;
}

export function tileInputReadWgsl(texture=false) {
  return texture ? `@group(0) @binding(0) var tileInputTexture: texture_2d<f32>;
fn readTileInput(index:u32)->vec4f {
 let width=textureDimensions(tileInputTexture).x;
 return textureLoad(tileInputTexture,vec2i(i32(index%width),i32(index/width)),0);
}` : `@group(0) @binding(0) var<storage, read> tileInputs: array<vec4f>;
fn readTileInput(index:u32)->vec4f {return tileInputs[index];}`;
}
export const tileInputReadLayout = texture => ({binding:0,visibility:GPUShaderStage.COMPUTE,
  ...(texture?{texture:{sampleType:'unfilterable-float',viewDimension:'2d',multisampled:false}}:
    {buffer:{type:'read-only-storage'}})});
export const tileInputReadBinding = resources => ({binding:0,resource:resources.inputTexture
  ?resources.inputTexture.createView():{buffer:resources.inputBuffer}});
