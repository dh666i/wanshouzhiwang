import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3,Scene,Group,HalfFloatType,Matrix4} from '../game/lib/three.module.min.js'
import {reflectCamera,poolMirror,poolLevel} from '../game/pool-mirror.js'
import {ponds,pondCentre} from '../game/layout.js'
import {waterEntryAngle,orbitAdvance,orbitStops} from '../game/camera-motion.js'
import {outsideViews} from '../game/horizon-cues.js'
import {waterScore} from '../game/plaza-water.js'

const near=(a,b,eps=1e-8)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b)
const water=outsideViews.filter(v=>v[4]==='water')
assert.equal(water.length,3)
for(const [id,at,,,,peak] of water){
  assert.ok(peak>at&&peak<at+4)
  assert.ok(waterScore[id].some(e=>e.at===peak))
  for(const dir of [-1,1])for(const speed of orbitStops){
    const lead=peak-at
    let theta=waterEntryAngle(lead,speed,dir)
    for(let i=0;i<133;i++)theta+=orbitAdvance(i*speed*lead/133,lead/133,speed,dir,true,true)
    const [x,,z]=pondCentre(0,dir,1)
    near(Math.atan2(x,z),theta)
    near(theta,-waterEntryAngle(0,speed,-dir))
    for(const row of [0,1]){
      const [x,,z]=pondCentre(0,dir,row)
      assert.ok(Math.abs(x*Math.cos(theta)-z*Math.sin(theta))<.5)
    }
  }
}

// Check that a ray from the virtual eye through the water hits the
// projection of the physical sky. The reflection reverses vertical NDC
// including off-axis shift, while horizontal shift keeps its sign.
const lens=new PerspectiveCamera(76,16/9,.05,1800),virtual=new PerspectiveCamera()
const points=[]
for(let i=0;i<ponds.gates;i++)for(const side of [-1,1])for(const row of [0,1])
  points.push(new Vector3(...pondCentre(i,side,row)))
assert.equal(points.length,64)
for(const [w,h] of [[920,540],[1440,1080],[3840,2160],[3440,1440],[1080,1920]]){
  lens.aspect=w/h
  for(const shift of [false,true]){
    if(shift)lens.setViewOffset(2*w,2*h,.143*w,.733*h,w,h)
    else lens.clearViewOffset()
    for(const p of points){
      lens.position.copy(p).multiplyScalar(1.25)
      lens.position.y=23
      lens.lookAt(0,53,0)
      lens.rotateZ(.175)
      const original=lens.projectionMatrix.clone()
      reflectCamera(lens,virtual)
      assert.deepEqual(lens.projectionMatrix,original)
      near(virtual.position.y,2*poolLevel-lens.position.y)
      near(virtual.position.x,lens.position.x)
      near(virtual.position.z,lens.position.z)
      near(virtual.matrixWorld.determinant(),1)
      const straight=p.clone().project(lens)
      const reflected=p.clone().sub(virtual.position).multiplyScalar(4).add(virtual.position)
      const q=reflected.clone().project(virtual)
      near(straight.x,q.x*1.12)
      near(straight.y,-q.y*1.12)
      near(q.unproject(virtual).distanceTo(reflected),0,1e-6)
    }
  }
}
console.log('OK | water entry on 3 accents in both directions, 64 pools, 5 aspect ratios, roll and lens shift')

const u={pixel:{value:1080}},scene=new Scene()
let previous={name:'relay'},current=previous,pass=0,target,throwOnRender=false
const renderer={
  getRenderTarget(){return current},
  setRenderTarget(t){current=t},
  render(s,c){
    pass++
    assert.equal(s,sky)
    assert.ok(c.layers.isEnabled(1)&&!c.layers.isEnabled(0)&&!c.layers.isEnabled(2))
    assert.equal(current.height,u.pixel.value)
    assert.equal(current.texture.type,HalfFloatType)
    assert.ok(current.texture.generateMipmaps&&!current.depthBuffer&&!current.stencilBuffer)
    assert.ok(current.height<=504&&current.width<=768)
    assert.ok(Math.abs(current.width-current.height*lens.aspect)<2.3)
    assert.equal(uniforms.poolSky.value,current.texture)
    assert.deepEqual(uniforms.poolView.value,new Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse))
    if(target)assert.equal(target,current)
    target=current
    if(throwOnRender)throw Error('injected render failure')
  }
}
const {sky,uniforms,draw}=poolMirror(renderer,scene,u)
const view=(x,y,z,at=[0,44,0])=>{
  lens.clearViewOffset()
  lens.aspect=16/9;lens.fov=72;lens.updateProjectionMatrix()
  lens.position.set(x,y,z);lens.lookAt(...at)
}
assert.equal(sky.parent,scene)
view(0,18,318)
assert.equal(draw(lens,true),false)
const item=new Group()
sky.add(item)
item.visible=false
assert.equal(draw(lens,true),false)
item.visible=true
assert.equal(draw(lens,false),false)
assert.equal(uniforms.poolSky.value,null)
for(const pose of [[0,18,88],[0,130,5],[0,-1,318],[0,40,380,[0,52,490]],[330,82,0,[330,185,25]]]){
  view(...pose)
  assert.equal(draw(lens,true),false)
}
assert.equal(pass,0)
for(const p of points){
  view(p.x*1.45,11,p.z*1.45,p.toArray())
  lens.fov=9;lens.updateProjectionMatrix()
  assert.ok(draw(lens,true))
  assert.equal(uniforms.poolGain.value,1)
  assert.equal(current,previous)
  assert.equal(u.pixel.value,1080)
}
assert.equal(pass,64)
for(const [w,h] of [[960,540],[1920,1080],[3840,2160],[5120,1440],[1440,1920]]){
  view(0,18,318)
  u.pixel.value=h;lens.aspect=w/h;lens.updateProjectionMatrix()
  assert.equal(draw(lens,true),true)
  assert.equal(u.pixel.value,h)
  assert.ok(target.width<=w/2+1&&target.height<=h/2+1)
}
view(0,12,218)
assert.ok(draw(lens,true))
assert.ok(uniforms.poolGain.value>0&&uniforms.poolGain.value<1)
throwOnRender=true
assert.throws(()=>draw(lens,true),/injected render failure/)
assert.equal(uniforms.poolGain.value,0)
assert.equal(current,previous)
assert.equal(u.pixel.value,1920)
throwOnRender=false
view(0,18,318)
assert.equal(draw(lens,true),true)
assert.equal(draw(lens,false),false)
assert.equal(uniforms.poolGain.value,0)
target.dispose()
console.log('OK | reflection pass culling, shared HDR buffer, resize, early returns and render state recovery')
