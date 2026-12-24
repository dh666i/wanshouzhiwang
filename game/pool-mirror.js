import * as T from './lib/three.module.min.js'
import {ponds,pondCentre} from './layout.js'

// All 64 ponds share a horizontal plane. Reflect the eye and invert
// camera up to keep the basis right handed. Sample by reflected ray in
// the ground shader, so a tilted or shifted lens needs no special case.
export const poolLevel=ponds.level
const flipUp=new T.Matrix4().makeScale(1,-1,1)
const reflect=flipUp.clone().setPosition(0,2*poolLevel,0)
const overscan=1.12
const footprints=[]
for(let gate=0;gate<ponds.gates;gate++)for(const sign of [-1,1])for(const row of ponds.rows.keys()){
  const centre=new T.Vector3(...pondCentre(gate,sign,row))
  // Half-diagonal of a rounded pool including the curvature of the walk.
  footprints.push(new T.Sphere(centre,27))
}
export function reflectCamera(lens,virtual){
  lens.updateMatrixWorld()
  virtual.matrixAutoUpdate=false
  virtual.matrix.multiplyMatrices(reflect,lens.matrixWorld).multiply(flipUp)
  virtual.matrix.decompose(virtual.position,virtual.quaternion,virtual.scale)
  virtual.updateMatrixWorld(true)
  virtual.near=lens.near
  virtual.far=lens.far
  virtual.aspect=lens.aspect
  virtual.fov=360/Math.PI*Math.atan(overscan/lens.projectionMatrix.elements[5])
  virtual.projectionMatrix.copy(lens.projectionMatrix)
  const m=virtual.projectionMatrix.elements
  m[0]/=overscan
  m[5]/=overscan
  m[8]/=overscan
  m[9]/=-overscan
  virtual.projectionMatrixInverse.copy(virtual.projectionMatrix).invert()
}
export function pondUniforms(){
  return {poolSky:{value:null},poolView:{value:new T.Matrix4()},poolGain:{value:0}}
}
export function poolMirror(renderer,scene,u){
  const sky=new T.Scene()
  sky.background=new T.Color(0)
  scene.add(sky)
  const uniforms=pondUniforms()
  const virtual=new T.PerspectiveCamera()
  virtual.layers.set(1)
  const frustum=new T.Frustum(),vp=new T.Matrix4()
  let target
  function draw(camera,enabled){
    uniforms.poolGain.value=0
    if(!enabled||!sky.children.some(item=>item.visible))return false
    // Below this radius every reflected ray points out of the grounds.
    const {x,y,z}=camera.position
    const edge=Math.hypot(x/245,z/215)
    if(edge<.94||y<=poolLevel)return false
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    if(!footprints.some(p=>frustum.intersectsSphere(p)))return false
    const height=u.pixel.value
    const scale=Math.min(1/2,768/(height*camera.aspect),504/height)
    const h=Math.max(1,Math.round(height*scale)),w=Math.max(1,Math.round(height*camera.aspect*scale))
    if(!target){
      // Small linear HDR image. No spectator geometry, video textures,
      // bloom chain, MSAA or depth attachment in this pass.
      target=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false,
        stencilBuffer:false,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true})
      target.texture.name='Reflected sky over the plaza'
      uniforms.poolSky.value=target.texture
    }else if(w!==target.width||h!==target.height)target.setSize(w,h)
    reflectCamera(camera,virtual)
    uniforms.poolView.value.multiplyMatrices(virtual.projectionMatrix,virtual.matrixWorldInverse)
    const previous=renderer.getRenderTarget()
    try{
      u.pixel.value=h
      renderer.setRenderTarget(target)
      renderer.render(sky,virtual)
    }finally{
      u.pixel.value=height
      renderer.setRenderTarget(previous)
    }
    uniforms.poolGain.value=T.MathUtils.smoothstep(edge,.94,1.10)
    return true
  }
  return {sky,uniforms,draw}
}
