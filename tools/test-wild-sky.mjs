import assert from 'node:assert/strict'
import {Group,Vector3,Vector4} from '../game/lib/three.module.min.js'
import {tracks,sample} from '../game/show.js'
import {stagRun,stagSteps} from '../game/sky-cues.js'
import {streakDuration,streakSteps} from '../game/glow-grove.js'
import {weatherRig} from '../game/weather-field.js'
import {horizonRig} from '../game/horizon.js'
import {horizonCue,outsideViews,outsideViewIndex} from '../game/horizon-cues.js'
import {airViews,airViewIndex} from '../game/weather-cues.js'
import {buildExterior} from '../game/exterior.js'
import {directedShot} from '../game/director.js'
import {duneChange} from '../game/dune-cue.js'
import {skyWeight} from '../game/camera-motion.js'

const root=new Group(),u={pixel:{value:720},skyStage:{value:new Vector4()}}
const high=horizonRig(root,u),low=weatherRig(root,u),outside=buildExterior(root,u)
const eye=new Vector3(176,79,176)
const get=key=>root.getObjectByName(key)
const peaks=['狐狸 · 琥珀狐火','动物世界 · 双鹿越顶','骆驼 · 赤霞烟海']
const read=(id,s)=>sample(tracks[id].start+s)
function play(id,s,on=true){
  const q=read(id,s)
  high(q,on)
  low(on?q.air:null,s)
  outside(eye,q,on)
  for(const v of u.skyPair.value)assert.ok(v.toArray().every(Number.isFinite))
  return q
}
function active(index){
  for(let i=0;i<peaks.length;i++)assert.equal(!!get(peaks[i])?.visible,i===index,peaks[i])
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b)
for(const [index,[id,time,a,b,last]] of [[0,200.35,210.14,223.11,'九焰归林'],[6,202.65,210.28,220.42,'星野奔流'],[19,267.85,276.06,284.7,'长风卷沙']].entries()){
  const [song,label]=peaks[index].split(' · ')
  assert.deepEqual(airViews[airViewIndex(id,time)],[id,time,peaks[index]])
  assert.deepEqual(outsideViews[outsideViewIndex(id,time)],[id,time,song,label])
  for(const close of [false,true]){
    assert.equal(directedShot(tracks[id],a,close).name,label)
    assert.equal(directedShot(tracks[id],b,close).name,last)
  }
  const q=play(id,b)
  active(index)
  near(skyWeight(q.air),1)
  assert.equal(horizonCue(q).key,['fox','grove','sand'][index])
  const obj=get(peaks[index])
  play(id,b,false);active(-1)
  assert.ok(u.skyPair.value.every(v=>v.toArray().every(n=>n===0)))
  play(id,a);active(index)
  assert.equal(get(peaks[index]),obj)
  high({...q,hold:1},true);active(-1)
  high({...q,houseUp:1},true);active(-1)
}

play(0,142.32);active(-1)
assert.ok(get('狐狸 · 林中回望').visible)
for(const s of [202.63,202.65,205.78,218,223.11,239.83,240.11,223.11]){
  play(0,s);active(s>202.64&&s<240.1?0:-1)
}
const fire=get(peaks[0]).geometry.attributes
const fans=new Uint32Array(9)
for(let i=0;i<fire.position.count;i++){
  const lane=fire.position.getX(i)+4
  assert.ok(lane>=0&&lane<9&&Number.isInteger(lane))
  fans[lane]++
  assert.ok(fire.position.getY(i)>0&&fire.position.getY(i)<1)
}
assert.ok(fans.every(n=>n===8216))
assert.equal(fire.position.count,fire.tuft.count)
console.log('OK | paired indoor/outdoor entrances, six camera cuts, nine amber fans, cue gates and seeks')

play(6,188);active(-1)
const lowPair=get('动物世界 · 萤火双鹿')
const highPair=get(peaks[1])
assert.equal(lowPair.children[0].geometry,highPair.children[0].geometry)
assert.equal(highPair.children[0].geometry,highPair.children[2].geometry)
assert.equal(highPair.children[1].geometry,highPair.children[3].geometry)
assert.equal(streakSteps,33)
near(streakDuration,3.82)
for(const i of [0,1])for(const [n,s] of stagSteps.entries()){
  const hit=stagRun(s+(i?.84:0),i)
  near(hit.phase,n*2*Math.PI)
}
for(let k=0;k<=34*60;k++){
  const s=201.35+k/60
  const a=stagRun(s,0),b=stagRun(s,1)
  assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>65)
  for(const [i,v] of [a,b].entries()){
    near((v.x/58)**2+(v.z/35)**2,1)
    assert.ok(v.gather>=0&&v.gather<=1&&v.y>37&&v.y<114)
    const next=stagRun(s+.001,i)
    assert.ok(Math.hypot(next.x-v.x,next.y-v.y,next.z-v.z)<.026)
    assert.ok((next.x-v.x)*Math.cos(v.yaw)-(next.z-v.z)*Math.sin(v.yaw)>0)
  }
}
let replay
for(const s of [201.34,202.26,205.72,215.6,234.1,236.5,238.62,216.81,215.6]){
  const q=play(6,s)
  const show=s>201.35&&s<238.61
  active(show?1:-1)
  const state=[]
  for(const i of [0,1]){
    const site=u.skyPair.value[i]
    const deer=q.air.herd?.[i]
    assert.deepEqual(site.toArray(),deer?[deer.x,deer.y,deer.z,deer.gather]:[0,0,0,0])
    if(!show)continue
    const head=highPair.children[2*i],wake=highPair.children[2*i+1]
    const {route,stride}=head.material.uniforms
    assert.equal(route,wake.material.uniforms.route)
    assert.equal(stride,wake.material.uniforms.stride)
    assert.equal(route.value.length,streakSteps)
    for(let j=0;j<streakSteps;j++){
      const p=stagRun(q.s-j*streakDuration/(streakSteps-1),i)
      const r=route.value[j].toArray(),v=stride.value[j].toArray()
      assert.deepEqual(r,[p.x,p.y,p.z,p.scale])
      assert.deepEqual(v,[p.yaw,p.tilt,p.phase,p.gather*horizonCue(q).density])
      state.push(r,v)
    }
    if(s===236.5)assert.ok(!head.visible&&stride.value.at(-1).w>0)
  }
  if(s===215.6){
    if(replay)assert.deepEqual(state,replay)
    replay=state
  }
}
console.log('OK | shared deer geometry, two offset strides, 33 history samples per wake, exterior light reset and replay')

const smoke=get(peaks[2])
assert.equal(smoke.geometry.instanceCount,4)
const billows=get('骆驼 · 烟峰余雾')
assert.equal(billows.parent,smoke)
assert.equal(billows.geometry.instanceCount,1440)
assert.equal(billows.geometry.attributes.wisp.count,billows.geometry.instanceCount)
assert.deepEqual([...smoke.geometry.attributes.row.array],[0,1,2,3])
for(const s of [212,255.21,263.2,273.1,281.98,284.7,295.74,311.25,321.26,350.7,219.3,284.7]){
  const q=play(19,s)
  active(s>255.3&&s<350.68?2:-1)
  for(const name of ['骆驼 · 飞沙','骆驼 · 流动的沙丘'])assert.equal(!!get(name).visible,s<230)
  if([273.1,281.98,284.7,295.74].includes(s)){
    near(q.air.age,0)
    assert.ok(q.air.force>.95)
  }
}
for(const close of [false,true]){
  const t=duneChange(close)
  assert.equal(directedShot(tracks[19],t,close).name,'卸袍亮甲')
  assert.equal(skyWeight(read(19,t).air),0)
}
play(24,191);active(-1)
console.log('OK | four smoke banks, separate ground storm, measured attacks, two wardrobe edits')
