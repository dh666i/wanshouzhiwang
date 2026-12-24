import assert from 'node:assert/strict'
import {Group} from '../game/lib/three.module.min.js'
import {Desk,faders} from '../game/desk.js'
import {tracks} from '../game/show.js'
import {recallStart} from '../game/recap.js'
import {lyricAt} from '../game/apron-lyrics.js'
import {directedShot,punchAt} from '../game/director.js'
import {tianwaiMarks as marks,tianwaiViews} from '../game/tianwai.js'
import {paperSites,sparkSites,tianwaiEffects} from '../game/tianwai-paper.js'
import {cueBanks} from '../game/particle-bank.js'
import {deck,apron} from '../game/layout.js'

const desk=new Desk(),part=tracks[32]
const at=(s,dt=0)=>desk.frame(part.start+s,dt)
const cue=s=>at(s).effect
assert.ok(part.name.startsWith('天外来物'))
assert.equal(tianwaiViews.length,6)
assert.deepEqual(tianwaiViews.filter(v=>!v[2]).map(v=>v[0]),[185.8])
for(const [s,,pose] of tianwaiViews)assert.ok(s>=0&&s<recallStart&&(!pose||pose.every(Number.isFinite)))
assert.ok(!cue(-1)?.tianwai)
assert.ok(!cue(recallStart)?.tianwai)
assert.ok(!cue(732)?.tianwai)
assert.ok(!cue(part.duration)?.tianwai)
assert.ok(cue(47.43).taps>.99&&cue(110).blue===1)
assert.ok(cue(186).hold===1&&cue(186).roof===0)
assert.ok(cue(187.9).fan===1&&cue(187.9).foot===0)
assert.ok(cue(5660/30).white===0&&cue(5664/30).white===1)
assert.equal(cue(5665/30).age,0)
assert.equal(cue(5671/30).gold,0)
assert.equal(cue(5674/30).gold,1)
assert.ok(cue(190).gold===0&&cue(190).fan===0)
assert.ok(cue(227).chorus===1&&cue(227).white===0&&cue(227).gold===0)
assert.ok(cue(246).flare>.7&&cue(251).flare===0)
assert.ok(cue(267.37).roof>.99&&cue(267.22).roof<.05)
assert.ok(cue(267.4).foot>.89&&cue(267.1).foot<.18)
assert.ok(cue(marks.blackout).light<.02&&cue(276).chorus===0)
assert.ok(at(recallStart+.5).light<.03&&at(recallStart+1).recap===1)
for(let i=1;i<=42;i++){
  const s=marks.downbeat+marks.beat*i
  assert.ok(cue(s).pulse>.999&&cue(s-1/30).pulse<.01)
}
for(let i=0;i<recallStart*30;i++){
  const s=i/30,q=at(s)
  assert.ok(q.effect.tianwai&&q.light>=0&&q.light<1.2)
  for(const [field] of faders)assert.ok(q[field]>=0&&q[field]<=1,field+' at '+s)
  if(s>=185.8&&s<191.88)assert.equal(directedShot(part,s).name,'喷花全景')
  if(s>=191.88&&s<197.22)assert.equal(directedShot(part,s).name,'蓝色纸雨')
  if(s>=190)assert.equal(q.effect.gold,0)
}
assert.equal(punchAt(32,marks.peak),.052)
for(const t of [187.92,200.7,215,225.5,254.8,265.3])assert.equal(lyricAt(32,t),'')
for(const t of [188,195.3,201.94,214.5,216.5,224.9,226.83,248.2,255.5,265])assert.ok(lyricAt(32,t))
const base=at(189.3)
for(const field of ['spotlight','wash','beamZoom','power']){
  desk.lock(field,0,base[field])
  assert.ok(at(189.3,2)[field]<.001)
  desk.release(field)
  assert.equal(at(189.3)[field],base[field])
}

const group=new Group()
tianwaiEffects(group,{})
const banks=s=>{
  cueBanks(group,cue(s)?.age??-Infinity)
  const active=group.children.filter(b=>b.visible).map(b=>b.userData.type)
  assert.equal(group.visible,active.length>0)
  return active
}
const fan=['fan'],rain=['paper','ribbons'],blue=[...rain,'blue'],smoke=[...blue,'smoke']
const all=[...fan,...rain,'sparks','blue','smoke']
const frames=[[5619,[]],[5620,fan],[5664,fan],[5665,[...fan,...blue]],[5671,[...fan,...blue]],
  [5672,all],[5680,all],[5700,all.slice(1)],[5715,smoke],[6050,rain],[6500,[]],[6810,[]],[8400,[]]]
for(const [frame,expected] of [...frames,...frames.slice().reverse()])assert.deepEqual(banks(frame/30),expected)
assert.deepEqual(at(189.3).effect,base.effect)
assert.equal(paperSites.length,64)
assert.equal(sparkSites.length,20)
assert.ok(sparkSites.every(([x,y,z])=>y>apron.y&&Math.abs(x)<apron.width/2&&Math.abs(z)<apron.depth/2))
const key=(x,y,z)=>[x,y,z].map(v=>Math.round(v*1000)).join(',')
for(const mesh of group.children){
  const {nozzle,impulse,seed}=mesh.geometry.attributes
  const {start,stop,type}=mesh.userData
  const sites=type==='fan'?[[0,deck.y+.29,0]]:['sparks','smoke'].includes(type)?sparkSites:paperSites
  const origins=new Set(sites.map(s=>key(...s))),seen=new Set()
  assert.equal(origins.size,sites.length)
  assert.ok(start<stop&&stop<=27.6)
  assert.equal(mesh.geometry.instanceCount,nozzle.count)
  assert.equal(nozzle.count,seed.count)
  assert.equal(nozzle.count,impulse.count)
  assert.ok(mesh.material.depthTest)
  assert.equal(mesh.material.depthWrite,rain.includes(type))
  for(let i=0;i<nozzle.count;i++){
    seen.add(key(nozzle.getX(i),nozzle.getY(i),nozzle.getZ(i)))
    const delay=nozzle.getW(i)
    assert.ok(delay>=start-1e-6&&delay<stop)
    if(type==='sparks')assert.ok(delay<start+.75)
  }
  assert.deepEqual(seen,origins)
  mesh.geometry.dispose()
  mesh.material.dispose()
}
console.log('Tianwai — 30 fps, 42 beats, 64 blue jets, 20 spark fountains, apron rests and reverse seeks OK')
