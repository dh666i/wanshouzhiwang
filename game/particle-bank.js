import * as T from './lib/three.module.min.js'

// One draw per material. Position is evaluated at the recording time on
// the GPU. Opaque foil writes depth, additive light respects the LED depth.
export function particleBank(group,u,{name,type,start,stop,segments=1,glow=false,
  vertexShader,fragmentShader,defines={},refill=false},origins,force,seeds){
  const base=new T.PlaneGeometry(1,1,1,segments)
  const g=new T.InstancedBufferGeometry()
  g.index=base.index
  g.setAttribute('position',base.attributes.position)
  for(const [attr,values] of [['nozzle',origins],['impulse',force],['seed',seeds]])
    g.setAttribute(attr,new T.InstancedBufferAttribute(new Float32Array(values),4))
  g.instanceCount=origins.length/4
  const material=new T.ShaderMaterial({uniforms:u,defines,side:T.DoubleSide,
    transparent:glow,depthWrite:!glow,blending:glow?T.AdditiveBlending:T.NormalBlending,
    vertexShader,fragmentShader})
  material.forceSinglePass=true
  const mesh=new T.Mesh(g,material)
  mesh.name=name
  mesh.layers.set(1)
  mesh.frustumCulled=false
  if(glow)mesh.renderOrder=4
  mesh.userData={type,start,stop,refill}
  group.add(mesh)
}

export function cueBanks(group,age){
  group.visible=false
  for(const bank of group.children){
    bank.visible=age>=bank.userData.start&&age<bank.userData.stop
    if(bank.visible)group.visible=true
  }
}
