import assert from 'node:assert/strict'
import {Scene,Vector3} from '../game/lib/three.module.min.js'
import {standPoint,terrace,towers} from '../game/layout.js'
import {sections} from '../game/seating.js'
import {buildAnimals} from '../game/stand-animals.js'
import {corners,stairs,groundAt,walk,startWalk,stopWalk,entrance,walkArea,balconyRadius,rise,buildAisles,upperParapet} from '../game/promenade.js'

const tau=2*Math.PI,noop=()=>{}
const near=(a,b,t=.0001)=>assert.ok(Math.abs(a-b)<t,a+' vs '+b)
function person([x,y,z,yaw=0]){
  const g={eye:new Vector3(x,y,z),yaw}
  startWalk(g)
  assert.notEqual(g.walk.ground,null)
  return g
}
function run(g,frames,sign=-1){
  for(let i=0;i<frames;i++)walk(g,0,sign,true,false,1/60,true)
}
for(const area of [...sections,null]){
  const g=person(entrance(area))
  assert.equal(g.walk.ground,0)
  run(g,230,1)
  assert.equal(walkArea(g.walk),'环场跑道')
}
for(const {x,z} of towers)assert.equal(groundAt(x,z),null)
for(const [x,z] of [[0,0],[47,0],[3.1,36],[-46,37],[0,64],[11,42],[78.48,2.17],[140,80]])
  assert.equal(groundAt(x,z),null,'obstacle at '+x+','+z)
assert.equal(groundAt(79,2.17),0)
const g=person(entrance())
run(g,480)
near(g.walk.z,27.68,.11)
const travel=(boost,fine,diagonal=false)=>{
  const g=person(entrance())
  if(diagonal)g.yaw=-Math.PI/4
  for(let i=0;i<60;i++)walk(g,+diagonal,-1,boost,fine,1/60,false)
  near(g.eye.y,fine?1.32:1.65)
  near(g.roll,0)
  stopWalk(g.walk)
  assert.equal(g.walk.vx,0)
  assert.equal(g.walk.vz,0)
  return g.walk.distance
}
const pace=travel(false,false),sprint=travel(true,false)
assert.ok(pace>2&&sprint>2*pace&&travel(true,true)<1)
near(sprint,travel(true,false,true))

const scene=new Scene()
buildAnimals(scene,{},noop,noop)
assert.deepEqual(scene.children.map(m=>m.name),['雄狮','巨鹰','大象','巨鲸'])
const rails=[],collect=(a,b)=>rails.push([a,b])
buildAisles(noop,collect,noop)
const row=terrace(28)
for(let i=0;i<64;i++)upperParapet(i*tau/64,(i+1)*tau/64,row.r-.42,row.y,collect)
const mid=(stairs.inner+stairs.outer)/2
for(const c of corners){
  const statue=scene.children[c.id],{geometry,position}=statue
  const toStage=new Vector3(-position.x,0,-position.z).normalize()
  assert.ok(statue.getWorldDirection(new Vector3()).distanceTo(toStage)<1e-7,c.name+' must face stage centre')
  assert.ok(geometry.index.count>5000)
  for(const attr of Object.values(geometry.attributes))assert.ok(attr.array.every(Number.isFinite))
  const [x,y,z,yaw,pitch]=entrance(null,c.id)
  near(y,groundAt(x,z)+1.65)
  const toAnimal=position.clone().add(new Vector3(0,4,0)).sub(new Vector3(x,y,z)).normalize()
  assert.ok(toAnimal.dot(new Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)))>.982)
  const heading=Math.atan2(c.s,-c.c)
  const g=person([...c.at(stairs.foot-3,1.65),heading])
  run(g,650)
  near(g.walk.ground,rise(stairs.top-.46),.1)
  run(g,650,1)
  assert.equal(g.walk.ground,0)
  // Check the actual rail segments in addition to the navigation surface.
  const horizontal=([x,,z])=>(x-c.ox)*c.c-(z-c.oz)*c.s
  for(const [a,b] of rails){
    if(horizontal(a)*horizontal(b)>0)continue
    const r=((a[0]+b[0])/2-c.ox)*c.s+((a[2]+b[2])/2-c.oz)*c.c
    if(r>0&&r<stairs.top-.45)assert.ok((a[1]+b[1])/2<=rise(r),c.name+' railing at '+r)
  }
  // Crossing slightly diagonally must not magnetize the walker to a rail.
  for(const r of [stairs.inner+.53,mid,stairs.outer-.53])for(const dir of [-1,1]){
    const p=standPoint(Math.atan2(c.s,c.c)+dir*.05,r,0)
    const g=person([...p,Math.atan2(-dir*c.c,-dir*c.s)])
    run(g,130)
    assert.ok(g.walk.distance>11.6)
    assert.equal(g.walk.ground,stairs.landing)
  }
}
// Run a continuous lap in either direction, including all four junctions.
for(const dir of [-1,1]){
  const g=person(standPoint(0,mid,stairs.landing+1.65))
  let angle=0
  for(let frame=0;frame<7200&&Math.abs(angle)<tau;frame++){
    const [x,,z]=standPoint(angle+dir*.021,mid,0),w=g.walk
    g.yaw=Math.atan2(x-w.x,w.z-z)
    run(g,1)
    assert.equal(w.ground,stairs.landing)
    const r=balconyRadius(w.x,w.z)
    const delta=Math.atan2(w.x/(94+r),w.z/(64+r))-angle
    angle+=Math.atan2(Math.sin(delta),Math.cos(delta))
  }
  assert.ok(dir*angle>=tau)
  near(g.walk.distance,651.6,.5)
}
// The running track bends outwards around the rectangular video towers.
for(let i=0;i<3600;i++){
  const a=i*tau/3600,b=Math.acos(Math.abs(Math.cos(a)))*180/Math.PI
  const r=-7+3.7*Math.exp(-(((b-51.1)/6.2)**2))
  const [x,,z]=standPoint(a,r,0)
  assert.equal(groundAt(x,z),0)
}
console.log('OK: entrances, movement, obstacles, four statues and stairs, track and both balcony laps')
