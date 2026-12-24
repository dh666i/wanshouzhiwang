import assert from 'node:assert/strict'
import {Group,Vector3,Line3} from '../game/lib/three.module.min.js'
import {tracks,sample} from '../game/show.js'
import {deckHeight,gridY,flipPanel} from '../game/layout.js'
import {Desk} from '../game/desk.js'
import {stageDouble} from '../game/diamond-standin.js'
import {directedShot,punchAt} from '../game/director.js'
import {yexinMarks as m,yexinViews} from '../game/yexin.js'
import {ports,yexinEffects} from '../game/yexin-effects.js'
import {throneRig} from '../game/yexin-throne.js'
import {inCut,wideCuts,insertTime} from '../game/venue-camera.js'

const desk=new Desk(),part=tracks[2],scene=new Group(),floor=new Group()
scene.add(floor)
const form=stageDouble(floor),rig=throneRig(floor,form),fx=yexinEffects(scene,{})
const near=(n,target,eps=1e-6)=>assert.ok(Math.abs(n-target)<eps,n+' vs '+target)
const frame=s=>desk.frame(part.start+s,0,.17)
const banks=()=>fx.group.children.filter(m=>m.visible).map(m=>m.userData.type)
const line=rig.lines.children[0],point=new Vector3(),hand=new Vector3()
const rail=rig.root.getObjectByName('王座 · 前护栏')
const arm=rig.root.getObjectByName('王座 · 持杖侧扶手').geometry.parameters
const armPoints=arm.path.getPoints(60)
const fabrics=rig.root.children.filter(m=>m.name==='王座 · 腰侧垂布'||m.name==='王座 · 条纹袖饰')
assert.equal(fabrics.length,3)
const clothPose=()=>fabrics.map(m=>{
  const {position,normal}=m.geometry.attributes
  assert.ok(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite))
  return [m.matrixWorld.toArray(),position.array.slice()]
})
const staff=new Line3()
function render(s,lift=0,spin=.5){
  const q={...frame(s),lift,spin}
  floor.position.y=deckHeight(lift)
  form.set(q)
  rig.set(q)
  fx.set(q.effect)
  scene.updateMatrixWorld(true)
  assert.equal(rig.root.visible,s>=41&&s<267)
  if(!rig.root.visible)return
  near(line.localToWorld(point.set(0,.5,0)).y,gridY-.05)
  near(line.localToWorld(point.set(0,-.5,0)).y,floor.position.y+q.effect.seatY)
  const ferrule=rig.staff.localToWorld(point.set(0,-.91,0))
  assert.ok(ferrule.y>=floor.position.y+q.effect.seatY)
  assert.ok(Math.hypot(ferrule.x,ferrule.z)<1.77)
  const pin=form.bones['hand.R'].localToWorld(hand.set(0,-.07425,0))
  near(rig.staff.getWorldPosition(point).distanceTo(pin),0)
  const shaft=rig.staff.localToWorld(point.set(0,.05,0))
  const palm=form.bones['palm.R'],axis=palm.localToWorld(new Vector3(0,0,.05)).sub(palm.getWorldPosition(new Vector3()))
  near(shaft.sub(pin).distanceTo(axis),0)
  // Both fittings and the staff use coordinates relative to the suspended deck.
  staff.start.copy(rig.staff.position)
  staff.end.set(0,-.91,0).applyQuaternion(rig.staff.quaternion).add(staff.start)
  const f=(rail.position.y-staff.start.y)/(staff.end.y-staff.start.y)
  if(f>=0&&f<=1)assert.ok(staff.at(f,point).z+.04<rail.position.z,'Front rail at '+s)
  for(const p of armPoints){
    staff.closestPointToPoint(p,true,point)
    assert.ok(p.distanceTo(point)>arm.radius+.04,'Armrest at '+s)
  }
  if(s>=70&&s<=265){
    assert.ok(q.effect.seatY>flipPanel.height)
    assert.ok(q.effect.seatY+2.9<flipPanel.height+5.05)
  }
  return [rig.root.matrixWorld.toArray(),rig.staff.matrixWorld.toArray(),banks(),q.effect]
}
for(let i=0;i<part.duration*30;i++){
  const q=frame(i/30),e=q.effect
  for(const v of Object.values(e))if(typeof v==='number')assert.ok(Number.isFinite(v))
  for(const k of ['white','dark','glow','sit','fan','rim','laser','gold','smoke','bow','tilt','crimson','forward','slump','micLow','liftStaff'])
    assert.ok(e[k]>=0&&e[k]<=1,k+' at '+i/30)
  render(i/30)
}
for(const s of [101.58,103.65,131.52,139.87])near(frame(s).effect.sit,1)
assert.ok(frame(130.6).effect.slump>.9&&frame(140.2).effect.forward>.95)
assert.ok(frame(140.75).effect.sit>0&&frame(140.75).effect.sit<.6)
near(frame(141.4).effect.sit,0)
for(const a of m.smoke){
  render(a-.02)
  assert.ok(!banks().includes('plumes'))
  render(a)
  assert.ok(banks().includes('plumes'))
  near(frame(a).effect.smokeAge,0)
}
assert.equal(new Set(ports.map(([x,z])=>[x,z].join(','))).size,28)
assert.ok(ports[0][2]<ports[9][2]&&ports[0][3]>ports[4][3])
near(Math.min(...ports.map(p=>p[2])),.09)
near(Math.min(...ports.map(p=>p[3])),.31)
for(const t of [211.03,259.54]){
  render(t)
  assert.ok(banks().includes('flare')&&!banks().includes('spark'))
}
for(const a of m.sparks){
  render(a-.02)
  assert.ok(!banks().includes('spark'))
  render(a)
  near(frame(a).effect.sparkAge,0)
  assert.ok(banks().includes('spark')&&banks().includes('flare')&&banks().includes('spill'))
  render(a+2.17)
  assert.ok(banks().includes('spark')&&!banks().includes('spill'))
  render(a+2.5)
  assert.ok(!banks().includes('spark')&&banks().includes('afterglow'))
}
for(const t of [211.69,260.78]){
  assert.ok(Number.isFinite(insertTime(2,t,'flip-short1')))
  for(const f of ['long1','short1','tower1a'])assert.equal(insertTime(2,t,f),undefined)
}
for(const t of [211.39,212.53,260.15,261.56])assert.equal(insertTime(2,t,'flip-long1'),undefined)
near(insertTime(2,260.16,'flip-long1'),258.72)
assert.ok(!inCut(wideCuts,2,207)&&inCut(wideCuts,2,212)&&!inCut(wideCuts,2,228))
for(const [t,name] of [[71,'王座近景'],[130.48,'台沿白烟'],[140.45,'王座近景'],[211.65,'喷花全景'],[260.67,'金焰追喷']])
  assert.equal(directedShot(part,t).name,name)
assert.equal(punchAt(2,211.55),.055)
assert.equal(yexinViews.length,9)
for(const t of [74.3,102.3,103.6,132,140.4,141.2,181.7,211.7,217,237.06,245,260.8]){
  const pose=render(t,1,.72)
  const cloth=clothPose()
  render(114.5)
  const other=sample(tracks[3].start+40)
  form.set(other)
  fx.set(other.effect)
  rig.set(other)
  assert.ok(!fx.group.visible&&!rig.root.visible)
  assert.deepEqual(render(t,1,.72),pose)
  assert.deepEqual(clothPose(),cloth)
}
console.log('OK | Yexin, 8070 frames, hoist and grip, two smoke passes, two spark chases, LED cuts and seeks')
