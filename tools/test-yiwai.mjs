import assert from 'node:assert/strict'
import {Group} from '../game/lib/three.module.min.js'
import {tracks} from '../game/show.js'
import {Desk} from '../game/desk.js'
import {yiwaiViews,yiwaiHit,yiwaiBeat,yiwaiDownbeat,yiwaiDelay,yiwaiFade} from '../game/yiwai.js'
import {yiwaiNozzles,yiwaiEffects} from '../game/yiwai-paper.js'
import {recorded} from '../game/screen-times.js'

const desk=new Desk(),track=tracks[31]
const at=t=>desk.frame(track.start+t,0)
const y=t=>at(t).yiwai
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b)
assert.equal(track.name,'意外')
assert.equal(yiwaiViews.length,11)
assert.deepEqual(yiwaiViews.filter(v=>!v[2]).map(v=>v[0]),[192.5])
for(const [t,,pose] of yiwaiViews)assert.ok(t>=0&&t<track.duration&&(!pose||pose.every(Number.isFinite)))
assert.equal(y(-.01),null)
assert.equal(y(track.duration),null)
assert.equal(at(9).gap,0)
near(y(174).settle,0)
near(y(183.9).settle,.35)
near(y(193).settle,.7)
near(y(285).settle,.7)
near(y(291.8).settle,0)
assert.ok(at(23).gap>0&&at(23).gap<1)
assert.equal(y(25).upper,1)
assert.equal(y(25).lower,0)
assert.equal(y(27).lower,1)
assert.equal(y(119).violet,1)
assert.ok(y(175.9).rail<.04)
assert.ok(at(157).lift>0&&at(157).lift<1)
assert.equal(at(182).lift,1)
assert.equal(at(226).lift,0)
assert.equal(y(193).warm,1)
assert.equal(y(193).chase,0)
assert.equal(y(yiwaiHit).age,0)
assert.ok(y(yiwaiHit-1/30).age<0)
assert.ok(y(yiwaiHit+.14).white>.99)
assert.ok(y(194.57).upper>.6&&y(194.57).lower===0)
assert.equal(y(194.8).lower,1)
assert.equal(at(194.9).gap,1)
assert.ok(y(194.58).pulse===0&&y(194.87).pulse<.15)
for(const t of [190,194.4,205,225,271,286])assert.deepEqual(y(t).glints,[0,0,0])
for(let i=0;i<4;i++){
  near(y(196.08+19.98*i).glints[1],1)
  near(y(202.47+19.98*i).glints[0],1)
  near(y(209.88+19.98*i).glints[2],.72)
}
for(let i=0;i<=100;i++){
  const t=yiwaiDownbeat+i*yiwaiBeat
  assert.equal(y(t).pulse,1,'downbeat '+i)
  assert.ok(y(t-1/30).pulse<.01)
}
assert.equal(y(280).end,1)
assert.equal(y(289).rail,0)
assert.equal(at(291.8).gap,0)
const cues=[193.9,194.59,198.3,218.6,270.11,289].map(t=>[t,y(t)])
for(const [t,expected] of cues.reverse()){
  assert.deepEqual(y(t),expected)
  assert.equal(at(t).spray,0)
}
const group=new Group(),sites=yiwaiNozzles()
yiwaiEffects(group,{})
assert.deepEqual([0,1,2,3,4].map(r=>sites.filter(s=>s[6]===r).length),[24,24,32,36,36])
assert.equal(group.children.length,6)
const key=(x,y,z)=>[x,y,z].map(n=>Math.round(n*1000)).join(',')
const origins=new Map(sites.map(s=>[key(...s),s]))
assert.equal(origins.size,152)
for(const mesh of group.children){
  const {nozzle,impulse,seed}=mesh.geometry.attributes
  const {start,stop,type,refill}=mesh.userData
  assert.equal(nozzle.count,mesh.geometry.instanceCount)
  assert.equal(seed.count,nozzle.count)
  assert.equal(impulse.count,nozzle.count)
  assert.ok(start<stop&&stop<=yiwaiFade)
  if(refill)near(start,yiwaiDelay+4*yiwaiBeat)
  const active=new Set(),rounds=new Set()
  for(let i=0;i<nozzle.count;i++){
    const p=key(nozzle.getX(i),nozzle.getY(i),nozzle.getZ(i))
    const site=origins.get(p)
    assert.ok(site)
    active.add(p)
    const delay=nozzle.getW(i)
    assert.ok(delay>=start-1e-6&&delay<stop)
    if(type==='sparks'){
      assert.equal(site[6],0)
      const age=delay-yiwaiDelay-site[7],round=Math.round(age/(2*yiwaiBeat))
      assert.ok(age-2*round*yiwaiBeat>=-1e-6&&age-2*round*yiwaiBeat<.231)
      rounds.add(round)
    }
    if(site[6]>=3)assert.ok(site[1]+impulse.getZ(i)<=38.601)
  }
  if(type==='sparks'){
    assert.equal(active.size,24)
    assert.deepEqual([...rounds],[0,1])
  }
  if(type==='paper')assert.equal(active.size,sites.length)
  mesh.geometry.dispose()
  mesh.material.dispose()
}
// A stale cut would silently pre-empt a newer continuous edit.
for(const kind of ['wide','portrait']){
  const clips=Object.entries(recorded).filter(([file])=>file.startsWith('32-'+kind+'@'))
    .map(([file,[,duration]])=>[parseFloat(file.split('@')[1]),duration]).sort((a,b)=>a[0]-b[0])
  let end=0
  for(const [offset,duration] of clips){
    assert.ok(offset>=end-.001&&duration>0)
    end=offset+duration
  }
  assert.ok(end<track.duration)
}
assert.ok(recorded['32-portrait@192.22.mp4'][1]>51.54)
for(const [a,b] of [[147.2,177.6],[177.6,189.03],[189.03,192.22],[192.22,243.79]])
  near(a+recorded['32-portrait@'+a+'.mp4'][1],b)
assert.ok(recorded['32-wide@194.53.mp4'][1]>94)
console.log('YiWai — timed bays, 101 beats, 152 sites, 2 apron volleys and reverse seeks OK')
