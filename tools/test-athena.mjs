import assert from 'node:assert/strict'
import * as T from '../game/lib/three.module.min.js'
import {tracks,sample} from '../game/show.js'
import {deck,apron,monitors,flipPanel,pit} from '../game/layout.js'
import {routeLength,railPose,travelAt,cartOffset,athenaViews} from '../game/athena.js'
import {athenaRig} from '../game/athena-rig.js'
import {automaton} from '../game/athena-automaton.js'
import {directedShot} from '../game/director.js'
import {athenaDrums,athenaEdges} from '../game/athena-hits.js'
import {portraitCue} from '../game/towers.js'
const part=tracks[10],at=s=>sample(part.start+s)
const scene=new T.Scene(),show=athenaRig(scene)
assert.equal(show.cars.length,3)
assert.equal(show.guards.length,4)
for(const s of [27.4,34,40,49.21,51.4,36]){
  show.set(at(s))
  assert.equal(scene.getObjectByName('掌心交叉光'),undefined)
  show.group.traverse(node=>assert.notEqual(node.userData.type,'laser'))
}
function rectangle({x,z,yaw},w,d){
  const s=Math.sin(yaw),c=Math.cos(yaw)
  return {x,z,w,d,axes:[[c,-s],[s,c]]}
}
function clearance(a,b){
  const support=(p,u,v)=>p.axes.reduce((sum,[x,z],i)=>sum+.5*(i?p.d:p.w)*Math.abs(x*u+z*v),0)
  return Math.max(...[...a.axes,...b.axes].map(([x,z])=>
    Math.abs((a.x-b.x)*x+(a.z-b.z)*z)-support(a,x,z)-support(b,x,z)))
}
const gear=[]
for(const sign of [-1,1]){
  for(const x of monitors.x)for(const e of [-1,1])gear.push(rectangle({x:e*x,z:sign*monitors.z,yaw:0},1.63,1.09))
  gear.push(rectangle({x:0,z:sign*(pit.edge-flipPanel.height/2),yaw:0},deck.width,flipPanel.height+2*pit.gap))
  gear.push(rectangle({x:sign*(deck.width+flipPanel.height)/2,z:0,yaw:0},flipPanel.height+2*pit.gap,deck.depth))
}
let gap=Infinity,margin=Infinity
for(let i=0;i<=12000;i++){
  const d=i*routeLength/12000
  const carts=show.cars.map(({side,w,d:depth})=>rectangle(railPose(d+side*cartOffset),w+.01,depth+.015))
  for(const c of carts){
    for(const item of gear)margin=Math.min(margin,clearance(c,item))
    assert.ok(Math.abs(c.x)+2<apron.width/2&&Math.abs(c.z)+2<apron.depth/2)
  }
  gap=Math.min(gap,clearance(carts[0],carts[1]),clearance(carts[1],carts[2]))
}
console.log('Minimum cart separation',gap.toFixed(4),'m, minimum clearance to monitors and hinge wells',margin.toFixed(4),'m')
assert.ok(gap>.08&&margin>.09)
assert.equal(at(0).flip,1)
assert.ok(at(0).fly>at(14).fly&&at(14).fly>0&&at(20.24).fly===0)
const dt=1/32,stop=routeLength/2
let previous=0,speed=0,peak=0
for(let t=0;t<part.duration;t+=dt){
  const q=at(t),e=q.effect
  const v=(e.distance-previous)/dt
  assert.ok(e.athena&&e.distance<=stop+1e-7&&v>=-1e-7&&v<.7,'cart speed / position at '+t)
  assert.ok(Math.abs(v-speed)/dt<.12,'acceleration at '+t)
  if(t>=31&&t<235)assert.ok(v>.35,'unexpected stop at '+t)
  speed=v;peak=Math.max(peak,v)
  previous=e.distance
  for(const v of [e.phase,e.car.x,e.car.z,e.car.yaw,e.white,e.fan,e.bass,e.edge])assert.ok(Number.isFinite(v))
  assert.equal(q.snow,0)
  if(e.live>.01)assert.ok(q.flip===1&&q.fly===0)
  if(t>20.5&&t<257)assert.ok(portraitCue(q).blackout>.98)
}
assert.equal(previous,stop)
assert.equal(travelAt(24),0)
assert.equal(travelAt(241),stop)
assert.equal(travelAt(257),stop)
assert.ok(at(80).effect.car.yaw<.12&&at(88).effect.car.yaw>.7)
assert.ok(Math.abs(at(129).effect.car.z)<1&&at(129).effect.car.x>40)
assert.ok(at(172).effect.car.yaw>Math.PI/2&&at(172).effect.car.yaw<Math.PI)
assert.ok(at(199).effect.car.x>20&&at(199).effect.car.z<0)
assert.ok(at(232).effect.car.x>3&&at(238).effect.car.x>0)
for(const side of [-1,0,1]){
  const from=railPose(side*cartOffset),to=railPose(stop+side*cartOffset)
  assert.ok(Math.hypot(from.x+to.x,from.z+to.z)<1e-6)
  assert.ok(Math.abs(to.yaw-from.yaw-Math.PI)<1e-6)
}
console.log('Half lap',stop.toFixed(2),'m, peak',peak.toFixed(3),'m/s')
assert.equal(portraitCue(at(214)).feed,1)
assert.equal(portraitCue(at(242)).feed,0)
assert.equal(directedShot(part,216.4).name,'主屏正面')
assert.equal(directedShot(part,213.8).name,'护卫齐舞')
for(const s of [35,78.4,82,91,95.8,155,171,214]){
  const {pose}=directedShot(part,s),p=railPose(travelAt(s))
  assert.ok(Math.hypot(p.x-pose[3],p.z-pose[5])<.001)
}
for(const [a,b] of [[78.4,96.08],[169.4,174.67]]){
  let last
  for(let s=a;s<b;s+=dt){
    const {pose,name}=directedShot(part,s)
    assert.equal(name,'转角跟拍')
    if(last)assert.ok(Math.hypot(...pose.slice(0,3).map((x,i)=>x-last[i]))<dt,'camera jerk at '+s)
    last=pose
  }
}
for(const s of [185,200,214,216.4,228,241,253])assert.ok(directedShot(part,s).pose[2]<0)
assert.ok(athenaViews.find(([,name])=>name==='对侧停靠')[2][2]<0)
for(const [s,name] of athenaViews)assert.ok(s>=0&&s<part.duration&&name)
for(const [hits,key] of [[athenaDrums,'bass'],[athenaEdges,'edge']]){
  let count=0
  for(const [ms,amp] of hits){
    const s=ms/1000
    if(s<21||s>256||s>=147&&s<=164)continue
    const hit=at(s).effect[key]
    assert.ok(Math.abs(hit-amp/100)<.0001)
    assert.ok(at(s+.059).effect[key]<hit)
    count++
  }
  assert.ok(count>275)
}
function pose(s){
  show.set(at(s))
  const matrices=[]
  show.group.traverseVisible(mesh=>{
    if(!mesh.isInstancedMesh)return
    assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
    matrices.push(mesh.instanceMatrix.array.slice())
  })
  return matrices
}
for(const t of [28,34,44.5,71.9,74,88,110,157,172,181.45,181.97,182.7,213.75,232,241,256]){
  const expect=pose(t)
  assert.ok(expect.length>5)
  pose(225.1);pose(20.4)
  assert.deepEqual(pose(t),expect)
  show.set(at(-1));assert.ok(!show.group.visible)
  show.set(at(264));assert.ok(!show.group.visible)
}
assert.equal(pose(260).length,0)
show.set(at(217))
const worn=show.group.children.filter(m=>m.isInstancedMesh&&m.geometry.userData.wideCount!=null)
assert.equal(worn.length,15)
assert.deepEqual(Object.fromEntries(worn.map(m=>[m.name,m.count])),{
  tunic:4,scarf:4,helm:4,tasset:64,mantle:8,sleeve:8,bracer:8,cuisse:8,greave:8,sabatons:8,
  gauntlet_L:4,gauntlet_R:4,lance:4,roundel:4,finial:1
})
show.detail(false)
for(const {geometry:g} of worn){
  assert.equal(g.attributes.alloy.count,g.attributes.position.count)
  assert.equal(g.attributes.alloy.itemSize,2)
  assert.ok(g.drawRange.count>0&&g.drawRange.count<g.index.count)
}
show.detail(true)
for(const {geometry:g} of worn)assert.equal(g.drawRange.count,g.index.count)
// Contact on the moving weapons before release, clearance after stowing.
const armLine=new T.Line3(),nearest=new T.Vector3(),samplePoint=new T.Vector3()
const spear=new T.Vector3(),deskBox=new T.Box3(),down=new T.Vector3(0,-1,0)
const shaft=new T.Line3(),inverse=new T.Quaternion(),local=new T.Vector3()
let poleMargin=Infinity,deskMargin=Infinity,maxKnee=0
for(let i=20*60;i<=259*60;i++){
  const q=at(i/60)
  if(q.effect.live<=.001)continue
  show.set(q)
  for(const {feet,hips,boots,props,side,outer} of show.guards){
    const {lance,shield,socket,hands}=props
    shaft.start.copy(lance.position)
    shaft.end.set(0,2.044,0).applyQuaternion(lance.quaternion).add(lance.position)
    if(q.s>183)assert.ok(lance.position.distanceTo(socket)<1e-6)
    inverse.copy(shield.quaternion).invert()
    for(const {thigh,knee,ankle,shoe} of boots){
      const end=(joint,length)=>down.clone().applyQuaternion(joint.quaternion).multiplyScalar(length).add(joint.position)
      assert.ok(end(thigh,.405).distanceTo(knee.position)<1e-6)
      assert.ok(end(knee,.388).distanceTo(ankle)<1e-6)
      assert.equal(shoe.position.y,0)
      assert.equal(shoe.position.x,ankle.x)
      assert.equal(shoe.position.z,ankle.z)
      assert.equal(thigh.position.y,hips.position.y)
      maxKnee=Math.max(maxKnee,knee.position.z)
      if(q.s>=176&&q.s<184){
        // Measure a shin against the domed face, including the rolled rim.
        for(let n=0;n<=10;n++){
          local.copy(knee.position).lerp(ankle,n/10).sub(shield.position).applyQuaternion(inverse)
          const r=Math.hypot(local.x,local.y)
          const z=.086+.062*(1-Math.min(1,r/.22)**2)
          assert.ok(Math.hypot(Math.max(0,r-.223),local.z-z)>.091,'shield/shin at '+q.s)
        }
      }
    }
    spear.set(socket.x,0,socket.z)
    deskBox.setFromCenterAndSize(new T.Vector3(-.896*side,1.28,.526),new T.Vector3(.9,.24,.444))
    for(const {arm,elbow,fist,contact,spear:holdingLance} of hands){
      if(q.s<181.2){
        const grip=feet.worldToLocal(fist.localToWorld(contact.clone()))
        const handle=holdingLance?shaft.closestPointToPoint(grip,true,nearest):shield.position
        assert.ok(grip.distanceTo(handle)<1e-5,'grip slipped at '+q.s)
      }
      const points=[arm.getWorldPosition(new T.Vector3()),elbow.getWorldPosition(new T.Vector3()),
        fist.localToWorld(new T.Vector3(0,-.09,0))].map(v=>feet.worldToLocal(v))
      for(let j=0;j<2;j++){
        armLine.set(points[j],points[j+1])
        const r=j?.081:.085
        if(!outer)for(let u=0;u<=8;u++){
          armLine.at(u/8,samplePoint)
          deskMargin=Math.min(deskMargin,deskBox.distanceToPoint(samplePoint)-r)
        }
        if(q.s<=183)continue
        armLine.start.y=armLine.end.y=0
        armLine.closestPointToPoint(spear,true,nearest)
        poleMargin=Math.min(poleMargin,nearest.distanceTo(spear)-r)
      }
    }
  }
}
assert.ok(poleMargin>.028&&deskMargin>.04&&maxKnee>.13)
console.log('OK | four guards, fixed leg lengths, grounded soles, spear and lectern clearance',poleMargin.toFixed(3),deskMargin.toFixed(3))
// Exercise the articulated screen model without a GL context. Direct
// seeking must not inherit a wrist angle, zoom or palm from another cue.
const draw=automaton(),palm=new T.Vector2()
let frames
const target={previous:true}
const renderer={
  getRenderTarget:()=>target,getClearAlpha:()=>1,
  getClearColor(c){c.set(0)},setClearColor(){},setRenderTarget(next){this.active=next},
  render(scene,camera){
    frames=[camera.zoom,camera.position.toArray()]
    for(const mesh of scene.children){
      const values=mesh.instanceMatrix.array
      assert.ok(values.every(Number.isFinite))
      frames.push(values.slice())
    }
  }
}
function still(t){
  draw(renderer,t,at(t).effect,palm)
  assert.equal(renderer.active,target)
  return [palm.toArray(),...frames]
}
for(const s of [21.7,37,76,91,114,148,158,207,216.4,254,256.6]){
  const result=still(s)
  if(s===216.4)assert.ok(palm.x<-.14&&palm.x>-.75&&palm.y>0&&palm.y<.3)
  else assert.deepEqual(palm.toArray(),[0,0])
  still(256.9);still(22.5)
  assert.deepEqual(still(s),result)
}
console.log('OK | P11 cart path, motion, lighting, audio transients, relay, repeatability, cross-song reset')
