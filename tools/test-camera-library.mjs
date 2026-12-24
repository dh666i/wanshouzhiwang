import assert from 'node:assert/strict'
import {Vector3} from '../game/lib/three.module.min.js'
import {cameraCurve,focalLength,fieldAngle,shortest,degree} from '../game/camera-curve.js'
import {readKit,limits,newReel,cleanName,defaultPhoto,copyPoint,validPose,compileReel,reelDuration,liftCamera} from '../game/camera-library.js'
import {screenPose,screenContact,crossesScreens} from '../game/screen-pose.js'
import {droneTurn,glideTurn,seatMotion,audiencePose,flyStep,flightClearance,flightRay,panFlight,moveFlight,inspectionPivot,inspectAround,
  entryLift,indoorEntry,outsideEntry,orbitElapsed,orbitAdvance,tourBounds} from '../game/camera-motion.js'
import {deck,tower,gridY,cameraRange,cameraClearance,support} from '../game/layout.js'
import {cinemaViews} from '../game/cinema.js'
import {sections} from '../game/seating.js'

const close=(a,b,tolerance=1e-7)=>assert.ok(Math.abs(a-b)<tolerance,a+' vs '+b)
const point=(x=0,y=11,z=52)=>({
  name:'看台',pose:[x,y,z,0,.1,-.02,55,.12],photo:defaultPhoto(),seconds:6,cut:false
})
const empty={marks:[],index:0,reels:[newReel()]}
for(const text of [undefined,'','null','{','23','[]','{"marks":true,"reels":[]}', ' '.repeat(1048577)]){
  assert.deepEqual(readKit(text),empty)
}
const mark=point()
for(const v of [null,[],[1,2],mark.pose.concat(1),...[Infinity,NaN,'2',-502].map(n=>point(n).pose)]){
  assert.ok(!validPose(v))
}
for(const invalid of [[],[point()],[mark,null],[mark,{...point(),seconds:0}],Array(49).fill(mark)])
  assert.throws(()=>compileReel(invalid),RangeError)
const kit=readKit(JSON.stringify({index:13,marks:Array(99).fill(mark),
  reels:Array(22).fill({name:'  侧台  ',keys:Array(54).fill(mark)})}))
assert.equal(kit.marks.length,limits.marks)
assert.equal(kit.index,0)
assert.equal(kit.reels.length,limits.reels)
assert.ok(kit.reels.every(r=>r.keys.length===limits.keys&&r.name==='侧台'))
const damaged=readKit(JSON.stringify({marks:[null,{pose:[0]},{
  ...mark,seconds:-.5,cut:'no',photo:{ev:3,iris:-1,focus:666},name:'\u0000\n'}]}))
assert.deepEqual(damaged.marks,[{...mark,name:'机位 3'}])
assert.equal(cleanName('甲'.repeat(32),'x').length,24)
const cloned=copyPoint(mark)
cloned.pose[0]=235
cloned.photo.ev=-1
assert.deepEqual(mark,point())

for(const mm of [8,14,18,35,50,85,135,200,400])close(focalLength(fieldAngle(mm)),mm)
assert.throws(()=>cameraCurve([[1,2],[1,3]]),RangeError)
assert.throws(()=>cameraCurve([[1],[2]]),RangeError)
assert.throws(()=>cameraCurve([[1,7],[2,NaN]]),RangeError)
const curve=cameraCurve([[0,0],[.5,3],[8,4],[8.7,4],[9,-1]],true)
for(let j=0;j<=900;j++){
  const t=j/100,v=curve(t)[0]
  assert.ok(v>=-1.000001&&v<=4.000001)
  if(t>.5&&t<8)assert.ok(v>=3)
  if(t>=8&&t<=8.7)close(v,4)
}
const a=point(0),b=point(6),c=point(-20),d=point(-10)
a.pose[3]=179*degree;b.pose[3]=-179*degree
a.pose[6]=fieldAngle(18);b.pose[6]=fieldAngle(200)
b.photo={ev:2,focus:4,iris:1.4}
const seq=compileReel([a,b])
const mid=seq.sample(3)
close(mid.pose[0],3)
close(Math.abs(mid.pose[3]),Math.PI)
close(focalLength(mid.pose[6]),60)
close(mid.photo.ev,1);close(mid.photo.focus,4);close(mid.photo.iris,1.4)
close(mid.photo.autoMix,.5);close(mid.photo.blurMix,.5)
const saved=readKit(JSON.stringify({marks:[mid]})).marks[0]
assert.deepEqual(saved.photo,mid.photo)
assert.deepEqual(saved.pose,mid.pose)
const manual={...point(),photo:{ev:-2,focus:12,iris:2.8}}
const focus=compileReel([b,manual]).sample(3).photo
close(focus.focus,6);close(focus.iris,1/(.5/1.4+.5/2.8));close(focus.ev,0)
const reverse=compileReel([b,a])
for(let i=0;i<=60;i++){
  const t=i/10,m=seq.sample(t),n=reverse.sample(6-t)
  close(shortest(m.pose[3]-n.pose[3]),0)
  close(m.pose[0],n.pose[0]);close(m.pose[6],n.pose[6])
  close(m.photo.autoMix??+!m.photo.focus,n.photo.autoMix??+!n.photo.focus)
}
b.seconds=1.1;c.seconds=1.2;d.seconds=.5;c.cut=true
const keys=[a,b,c,d],path=compileReel(keys)
assert.equal(reelDuration(keys),2.8)
assert.equal(path.duration,2.8)
assert.deepEqual(path.sample(-1),a)
assert.deepEqual(path.sample(999),d)
assert.deepEqual(path.sample(2.29999),b)
assert.deepEqual(path.sample(11339+2.3-11339),c)
assert.deepEqual(path.sample(1.1),b)
assert.equal(path.continuous(1,2),true)
assert.equal(path.continuous(2.26,2.3),false)
assert.equal(path.continuous(2.3,2.8),true)
assert.equal(path.continuous(.75,0),false)
const checkpoint=path.sample(.677)
path.sample(2.7);path.sample(0)
assert.deepEqual(path.sample(.677),checkpoint)
assert.equal(compileReel([point(0,11,0),point(0,71,0),point()]).obstruction(),1)
const cut={...point(0,71,0),cut:true}
assert.equal(compileReel([point(0,11,0),cut]).obstruction(),null)
assert.equal(compileReel([point(),point(0,81,52),point(0,81,0)]).obstruction(),null)
for(const sx of [-1,1])for(const sz of [-1,1]){
  const x=support.x*sx,z=support.z*sz
  const before=point(x,8,z+5),post=point(x,8,z),after=point(x,8,z-5)
  assert.equal(compileReel([post,after]).obstruction(),0)
  assert.equal(compileReel([before,after]).obstruction(),1)
  assert.equal(compileReel([before,{...post,cut:true}]).obstruction(),1)
  assert.equal(compileReel([before,{...after,cut:true}]).obstruction(),null)
  const eye=new Vector3(x-5,8,z)
  moveFlight(eye,10,0,0,true)
  assert.ok(eye.x<x-support.base/2&&eye.x>x-2)
  moveFlight(eye,5,0,0,false)
  assert.ok(eye.x>x+support.base/2)
}

// Sweep independently against the four physical faces, the moving gap
// and the leaf at each angle. A long frame must not miss a thin screen.
const q={fly:.5,flip:1,gap:1},rig=screenPose(q)
const slot=(rig.bottom+rig.top)/2
assert.ok(rig.opening>1)
for(const side of [1,-1])for(const across of [true,false]){
  const depth=(across?deck.depth:deck.width)/2
  const pose=(r,y)=>across?[0,y,side*r]:[side*r,y,0]
  const pass=(y,scene)=>crossesScreens(pose(depth+5,y),pose(depth-5,y),scene)
  assert.ok(pass(slot,{...q,gap:0}))
  assert.ok(!pass(slot,q))
  assert.ok(pass(rig.bottom+1,q))
  assert.ok(pass(rig.top-1,q))
  assert.ok(!pass(10,q))
  assert.ok(pass(6,q))
  assert.ok(!pass(6,{...q,flip:0}))
  assert.ok(!pass(16,{...q,fly:1}))
  assert.ok(pass(16,{...q,fly:0}))
  for(const flip of [0,.2,.5,.8,1]){
    const tilt=(1-flip)*Math.PI/2,scene={...q,flip}
    const eye=pose(depth+2.5*Math.sin(tilt)+.2*Math.cos(tilt),deck.y+2.5*Math.cos(tilt)-.2*Math.sin(tilt))
    assert.ok(crossesScreens(eye,eye,scene))
  }
  const partial=screenContact(pose(depth-10,15),pose(depth+10,15),q)
  close(partial,(10-.14)/20)
}
assert.ok(crossesScreens([32.09,16,16.58],[32.2,16,16.51],q))
assert.ok(!crossesScreens([32.09,16,16.6],[32.2,16,16.53],q))
const eye=point(0,10,16.2).pose,high=liftCamera(eye,260,true,q)
close(high[1],rig.bottom-.145)
assert.equal(crossesScreens(eye,high,q),false)
assert.ok(crossesScreens(eye,liftCamera(eye,260,false,q),q))
assert.deepEqual(high.slice(2),eye.slice(2))
assert.deepEqual(eye,point(0,10,16.2).pose)
assert.deepEqual(liftCamera(eye,NaN),eye)
const centre=point(0,10,0).pose
assert.ok(liftCamera(centre,260)[1]<gridY)
assert.ok(liftCamera(centre,-50)[1]>deck.y)
close(liftCamera(eye,300,false)[1],260)
close(liftCamera(point().pose,-50)[1],.48)
close(liftCamera(point().pose,150)[1],150)
close(liftCamera(point(0,26,16.2).pose,22,true,q)[1],22)

const pilot=drone=>({eye:new Vector3(0,11,56),velocity:new Vector3(),goal:new Vector3(),
  dolly:new Vector3(),drone,fly:true,pitch:0,roll:0,yaw:0})
for(const sign of [-1,1])for(const flip of [0,.25,.5,.75,1]){
  const scene={...q,flip},angle=screenPose(scene).tilt
  const y=deck.y+2.5*Math.cos(angle)
  const g=pilot(true)
  g.eye.set(0,15,sign*23)
  g.velocity.set(3,0,-sign*8)
  moveFlight(g.eye,6,0,-sign*12,true,g.velocity,scene)
  close(g.eye.z*sign,16.56,.001);close(g.eye.x,6)
  close(g.velocity.x,3);close(g.velocity.z,0)
  moveFlight(g.eye,0,0,sign*7,true,g.velocity,scene)
  assert.ok(g.eye.z*sign>23)
  g.eye.set(sign*41,slot,0)
  moveFlight(g.eye,-sign*18,0,0,true,null,scene)
  close(g.eye.x,sign*23)
  if(flip>0){
    g.eye.set(0,y,sign*23)
    moveFlight(g.eye,0,0,-sign*12,true,null,scene)
    close(g.eye.y,y)
    assert.ok(g.eye.z*sign>16+2.5*Math.sin(angle))
    moveFlight(g.eye,0,0,-sign*12,false,null,scene)
    assert.ok(g.eye.z*sign<11)
  }
}
for(const drone of [false,true]){
  const g=pilot(drone)
  g.eye.set(0,15,19)
  for(let i=0;i<35;i++)flyStep(g,0,-1,0,36,true,1/24,true,40,q)
  close(g.eye.z,16.56,.001)
  close(g.velocity.z,0)
  g.eye.set(0,15,23);g.dolly.set(0,0,-16)
  for(let i=0;i<20;i++)flyStep(g,0,0,0,36,true,1/24,true,40,q)
  close(g.eye.z,16.56,.001)
  g.eye.set(39,15,0);g.panDistance=24
  panFlight(g,500,0,60,720,true,q)
  close(g.eye.x,32.56,.001)
  g.eye.set(0,15,21)
  const pivot=inspectionPivot(g,new Vector3(0,0,-1),21)
  inspectAround(g,pivot,500,0,720,42,true,1,q)
  close(g.eye.z,16.56,.001)
  close(g.eye.lengthSq()-15*15,21*21)
}
function flight(hz,drone){
  const g=pilot(drone)
  for(let j=0;j<hz*2;j++)flyStep(g,0,-1,0,8,true,1/hz)
  const z=g.eye.z
  for(let j=0;j<hz;j++)flyStep(g,0,0,0,8,true,1/hz)
  return [z,g.eye.z]
}
const glide=flight(60,true),fine=flight(60,false)
assert.ok(glide[0]>fine[0]+1&&glide[0]-glide[1]>1&&fine[0]-fine[1]<.2)
for(const rate of [15,24,30,48,120,144])flight(rate,true).forEach((v,i)=>close(v,glide[i]))
const drone=pilot(true)
droneTurn(drone,.8,.45);glideTurn(drone,1/60,1)
assert.ok(drone.pitch>0&&drone.pitch<.45&&drone.roll<0&&drone.yaw<.8)
for(let i=0;i<270;i++)glideTurn(drone,1/60)
close(drone.yaw,.8);close(drone.pitch,.45);close(drone.roll,0)
const viewer={pitch:0,yaw:0,human:true,roll:0}
droneTurn(viewer,.3,100);glideTurn(viewer,.04)
assert.ok(viewer.pitch>0&&viewer.pitch<Math.PI/2)
close(viewer.roll,0)
const breath=seatMotion(31,50)
seatMotion(0,10)
assert.deepEqual(seatMotion(31,50),breath)
for(const area of sections){
  const pose=audiencePose(area)
  assert.ok(validPose(pose))
  const [x,y,z,yaw]=pose
  close(Math.atan2(-x,z),yaw)
  for(const h of [y-.015,y+.015])assert.ok(flightClearance(x,h,z)>0,area.key)
}
for(let s=0;s<60;s+=.1){
  const p=seatMotion(s,62)
  assert.ok(Math.abs(p.rise)<.015&&Math.max(Math.abs(p.yaw),Math.abs(p.pitch),Math.abs(p.roll))<.003)
  for(const v of Object.values(seatMotion(s,6)))close(v,0)
}
const rolled=pilot(true),projection=[]
rolled.roll=Math.PI/2;projection[0]=projection[5]=1;projection[8]=projection[9]=0
const ray=flightRay(rolled,projection,1,0,new Vector3(),new Vector3())
close(ray.x,0);close(ray.y,Math.SQRT1_2);close(ray.z,-Math.SQRT1_2)
panFlight(rolled,1,0,60,500)
close(rolled.eye.x,0);assert.ok(rolled.eye.y<11)

// Sample a join on both sides of a tower, and on every cinematic arc.
// A rail must start at the visible camera, clear fixed scenery and never
// reverse even if the user switches to the slowest turn rate.
const {abs,min,max,hypot,atan2,sin,cos}=Math
const clamp=(v,a,b)=>max(a,min(b,v))
let joins=0
function join([x,y,z,a,b,c],rate,sign){
  const angle=atan2(x,z),r=hypot(x,z)
  const g={eye:{x,y,z},yaw:atan2(a-x,z-c),pitch:atan2(b-y,hypot(a-x,c-z)),roll:.065}
  const outside=y>64||hypot(x/156,z/126)>=1
  const limits=outside?tourBounds.outside:tourBounds.indoor
  const h=clamp(y,...limits.height),radius=clamp(r,...limits.radius)
  const entry=(outside?outsideEntry:indoorEntry)(g,angle,radius,h)
  const {duration,delay}=entry
  close(entry.radius,r);close(entry.height,y);close(entry.roll,g.roll)
  assert.ok(abs(entry.yaw)<=Math.PI)
  let last=0
  for(let j=0;j<=80;j++){
    const progress=j/80,t=progress*duration
    const k=progress**3*(10-15*progress+6*progress**2)
    const elapsed=outside?t:orbitElapsed(t,duration,delay)
    assert.ok(elapsed>=last);last=elapsed
    const theta=angle+orbitAdvance(0,elapsed,rate,sign,outside||h>=76,outside)
    const target=outside?radius:cameraRange(theta,h,radius)
    const dist=r+k*(target-r)
    entry.age=t
    const height=y+k*((outside?h:max(h,cameraClearance(theta,target)))-y)+entryLift(entry)
    if(!j){close(dist,r);close(height,y);close(theta,angle)}
    if(j===80)close(entryLift(entry),0)
    assert.ok(flightClearance(dist*sin(theta),height,dist*cos(theta))>=0)
  }
  joins++
}
for(const sign of [-1,1])for(const rate of [.01,3]){
  join([tower.x-8,5,tower.z,0,10,0],rate,sign)
  for(const pass of cinemaViews)for(const t of [0,.25,.5,.75,.999])
    join(pass.move(pass.start+t*(pass.end-pass.start)),rate,sign)
}
console.log('OK | camera kit, cuts, focus pulls, moving LED panels, height, drone, audience and',joins,'orbit takeovers')
