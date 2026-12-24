import * as T from './lib/three.module.min.js'

// Flown and hinged screens can both act as LED mesh. Transparent
// sorting by object centre cannot place a single instanced light rig on both
// sides of it. Keep all lights in the base pass, then restore only the part
// lost from *foreground* light at visible screen pixels.
export function configureScrim(display){
  display.renderOrder=2
  display.layers.set(1)
  Object.assign(display.material,{
    transparent:true,depthWrite:true,side:T.FrontSide,
    stencilWrite:true,stencilRef:1,stencilZPass:T.ReplaceStencilOp,
    // The shader returns premultiplied light and transmittance (1-opacity).
    blending:T.CustomBlending,
    blendSrc:T.OneFactor,blendDst:T.SrcAlphaFactor,
    blendSrcAlpha:T.OneFactor,blendDstAlpha:T.ZeroFactor
  })
}

export function restoreFrontLight(source){
  // If L is in front of a panel of opacity a, the base pass retains
  // (1-a)*L. The panel depth now rejects rear fragments. For the surviving
  // foreground fragments the blend unit adds a*L, without changing alpha.
  const base=source.material
  const material=new T.ShaderMaterial({
    uniforms:base.uniforms,defines:base.defines,vertexShader:base.vertexShader,
    fragmentShader:base.fragmentShader,side:base.side,
    transparent:true,depthWrite:false,depthFunc:T.LessDepth,
    stencilWrite:true,stencilFunc:T.EqualStencilFunc,stencilRef:1,
    blending:T.CustomBlending,blendSrc:T.OneMinusDstAlphaFactor,blendDst:T.OneFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor
  })
  material.forceSinglePass=true
  const pass=source.isPoints?new T.Points(source.geometry,material):new T.Mesh(source.geometry,material)
  pass.name='Light in front of LED mesh'
  pass.layers.set(1)
  pass.frustumCulled=source.frustumCulled
  pass.renderOrder=3
  source.add(pass)
  return pass
}
