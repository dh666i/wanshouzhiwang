import assert from 'node:assert/strict'
import {Color,PerspectiveCamera,Scene,Vector3,Vector4} from '../game/lib/three.module.min.js'
import {walkLight} from '../game/walk-light.js'
import {handleRadius} from '../game/baobao-sword.js'
import {sector,stickColour} from '../game/lightstick-score.js'

const scene=new Scene(),camera=new PerspectiveCamera(65,16/9,.065,660)
const draw=walkLight(scene),arm=scene.children[0]
const vec=()=>({value:new Vector4(0,0,0,0)}),colour=()=>({value:new Color(.015,.1,1)})
const u={houseSeats:vec(),houseRun:vec(),houseFocus:vec(),house:{value:1},tone1:colour(),
  bowlTint:colour(),scoreMix:vec(),scoreHigh:colour(),houseDye:colour(),volley:vec(),
  volleyColor:colour(),sealBlocks:{value:0},seatWave:vec()}
const w={x:0,z:26,ground:0,step:0,sway:0},q={houseUp:0}
draw(camera,w,q,u,0,false)
assert.equal(arm.children.length,0)
draw(camera,w,q,u,0,true)
const [sword,hand,cuff]=arm.children
const {lamp,lens}=sword.material.uniforms
assert.equal(arm.children.length,3)
assert.deepEqual(lamp.value.toArray(),stickColour(q,u,sector(['',0,26,1.65])))
assert.ok(lamp.value.b>lamp.value.r*6)
for(const item of arm.children){
  assert.equal(item.layers.mask,2)
  assert.equal(item.material.uniforms.lamp,lamp)
  for(const a of Object.values(item.geometry.attributes))assert.ok(a.array.every(Number.isFinite))
  const n=item.geometry.attributes.position.count
  assert.ok(item.geometry.index.array.every(i=>i<n))
}
const {position:p,skinTone}=hand.geometry.attributes
let pads=0,nails=0
for(let i=0;i<p.count;i++){
  const d=Math.hypot(p.getX(i),p.getZ(i))-handleRadius
  assert.ok(d>-.08)
  if(d<.08)pads++
  if(skinTone.getY(i)>.7)nails++
}
assert.ok(pads>120&&nails>140)
const tip=new Vector3(),matrix=camera.matrixWorldInverse
camera.position.set(48,6.3,-27)
camera.rotation.set(-.64,-2.9,.1,'YXZ')
for(const aspect of [1,4/3,16/9,21/9]){
  camera.aspect=aspect
  for(const fov of [4,65,105]){
    camera.fov=fov
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    for(let i=0;i<=56;i++){
      w.step=.83*i;w.sway=1;w.ground=i%2?8:0
      draw(camera,w,q,u,i*.05,true)
      arm.updateMatrixWorld(true)
      for(const [x,y] of [[0,295],[0,-93],[74,78],[-74,78]]){
        tip.set(x,y,0).applyMatrix4(sword.matrixWorld).applyMatrix4(matrix)
        assert.ok(-tip.z>camera.near)
        assert.ok(Math.abs(tip.x*lens.value.x/tip.z)<.98)
        assert.ok(Math.abs(tip.y*lens.value.y/tip.z)<.98)
      }
    }
  }
}
draw(camera,w,{...q,houseUp:1},u,0,true)
assert.deepEqual(lamp.value.toArray(),[0,0,0])
draw(camera,null,q,u,0,true)
assert.ok(!arm.visible)
draw(camera,w,q,u,0,true)
assert.equal(arm.children[2],cuff)
console.log('OK | first-person grip, clearance, wave framing, lamp colour and blackout')
