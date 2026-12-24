import assert from 'node:assert/strict'
import {Group} from '../game/lib/three.module.min.js'
import {Desk,faders} from '../game/desk.js'
import {tracks,sample} from '../game/show.js'
import {openingMarks as m,openingViews,openingJets} from '../game/overture.js'
import {openingHits} from '../game/overture-hits.js'
import {openingEffects} from '../game/overture-effects.js'
import {directedShot,punchAt} from '../game/director.js'

const desk=new Desk(),part=tracks[0]
const cue=t=>desk.frame(t,0).effect
assert.equal(part.name,'狐狸')
assert.equal(openingViews[0][0],279)
assert.equal(openingViews.at(-1)[0],279)
for(const [time,,pose] of openingViews){
  assert.ok(time>=279&&time<part.duration&&(!pose||pose.every(Number.isFinite)))
}
assert.equal(sample(298,undefined,0,true).effect,null)
assert.ok(!cue(part.duration)?.overture)
assert.equal(cue(m.cold-.04).cold,0)
assert.equal(cue(m.cold+.18).cold,1)
assert.equal(cue(290).laser,0)
assert.ok(openingHits.length>200)
for(const [i,[ms,lo,hi,main]] of openingHits.entries()){
  const hit=cue(ms/1000)
  assert.ok(hit.bass>=lo*.01)
  assert.ok((main?hit.crack:hit.fill)>=hi*.01)
  assert.equal(hit.tick,i)
  if(main)assert.ok(hit.beatAge<1e-6)
}
for(const t of openingJets)assert.ok(openingHits.some(([ms])=>ms/1000===t))
assert.equal(cue(293.52).pulse,0)
assert.ok(cue(293.78).pulse>.99&&cue(293.78).bass>.99)
assert.ok(cue(295.28).fill>.9&&cue(295.28).bass<.15)
assert.ok(cue(308.775).crack>.95&&cue(309.09).fill>.42)
assert.ok(cue(338.48).crack>.95&&cue(338.7).crack===0)
for(const t of [340.58,340.78,340.98,341.18,341.38,341.58])assert.ok(cue(t).fill>.75)
assert.ok(cue(319).laser>.98&&cue(321.7).laser===0)
assert.equal(cue(m.fan-.2).fan,0)
assert.equal(cue(m.fan+.12).fan,1)
assert.equal(cue(325.91).fan,0)
assert.equal(cue(323.9).red,1)
for(const t of [326.83,328.96,330.98])assert.equal(cue(t).redBeat,1)
assert.equal(cue(m.jets-.01).arc,0)
assert.equal(cue(m.jets+.07).arc,1)
assert.ok(cue(341.73).black===1&&cue(341.73).light<.05)
assert.equal(cue(m.curtain+.16).curtain,1)
assert.equal(cue(345).gild,1)
assert.equal(cue(345.915).wave,0)
assert.equal(directedShot(part,m.fan).name,'四塔合冠')
assert.equal(directedShot(part,m.jets).name,'喷花全景')
assert.equal(directedShot(part,346).name,'金翼掠场')
assert.ok(punchAt(0,m.fan)>.05)

const scene=new Group(),update=openingEffects(scene,{})
const visible=t=>{
  update(cue(t))
  const names=[]
  scene.traverseVisible(obj=>{if(obj.name)names.push(obj.name)})
  return names
}
assert.deepEqual(visible(346),['四塔天光','空中金冠','金翼掠场'])
assert.deepEqual(visible(341.7),[])
assert.deepEqual(visible(309),['台沿激光'])
assert.deepEqual(visible(322),['台沿激光','四塔天光','空中金冠'])
assert.deepEqual(visible(350),[])
assert.deepEqual(visible(346),['四塔天光','空中金冠','金翼掠场'])
for(let i=0;i<part.duration*30;i++){
  const q=desk.frame(i/30,0)
  assert.ok(Object.values(q.effect).every(x=>x===true||Number.isFinite(x)))
  for(const [field] of faders)assert.ok(q[field]>=0&&q[field]<=1,field+' at '+i/30)
}
console.log('OK | Opening, 10500 frames, timed fan, sparks, blackout and reversible particle cues')
