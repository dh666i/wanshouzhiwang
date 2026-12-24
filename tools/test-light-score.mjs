// Lighting-only, with local timing data. No sound, movie playback or radio.
import assert from 'node:assert/strict'
import {Color,Vector4,Scene} from '../game/lib/three.module.min.js'
import {sample,tracks} from '../game/show.js'
import {cityAt,luocheng} from '../game/luocheng.js'
import {designs,lightPlan,musicAt,suspension} from '../game/light-score.js'
import {lightControl,lightUniforms} from '../game/light-control.js'
import {seatResponse} from '../game/stand-patterns.js'
import {canopyShow} from '../game/sky-canopy.js'
import {motifs} from '../game/stage-motifs.js'
import {sector,stickColour} from '../game/lightstick-score.js'
import {sections} from '../game/seating.js'
import {dynamics} from '../game/dynamics-data.js'
import {Desk} from '../game/desk.js'

const show=[...tracks,luocheng]
const frame=(id,s,lightMode=2,reduceFlash=false)=>({
  ...(id===37?cityAt(s):sample(tracks[id].start+s)),lightMode,reduceFlash
})
const at=(...a)=>lightPlan(frame(...a))
const stages=['drive','strength','glow','prep','cut','release','peak','join','highlights','palace']
const sky=['dome','galaxy','prism','offset']
function off(p){
  for(const key of [...stages,...sky])assert.equal(p[key],0,key+' in '+p.name)
  assert.ok(p.beasts.every(x=>x===0))
}
assert.equal(dynamics.length,show.length)
assert.equal(new Set(designs.filter(Boolean).map(x=>x.name)).size,show.length)
assert.equal(lightPlan(sample(100)).mode,1)
let checks=0,events=0,hits=0
const patterns=new Set()
for(const [index,{id,name,duration}] of show.entries()){
  const {marks}=designs[id]
  const [levels,onsets]=dynamics[index].map(s=>atob(s))
  assert.ok(Math.abs(levels.length/20-duration)<1.5,name)
  assert.ok(marks.length>0&&marks.every((t,i)=>t>=0&&t<duration&&(!i||t>marks[i-1])),name)
  const classes=new Set()
  let last=-1
  for(let i=0;i<onsets.length;i+=3){
    const tick=onsets.charCodeAt(i)+256*onsets.charCodeAt(i+1)
    const kind=onsets.charCodeAt(i+2)>>6
    assert.ok(tick>=last&&tick<=duration*50+5&&kind<3,name)
    last=tick;classes.add(kind);hits++
  }
  assert.equal(classes.size,3,name)
  const times=[0,duration-.001,...marks.flatMap(t=>[t-.22,t,t+.18,t+4.41])]
  for(let t=.13;t<duration;t+=.75)times.push(t)
  let active=false
  for(const s of times){
    if(s<0||s>=duration)continue
    const q=frame(id,s)
    const p=lightPlan(q),soft=lightPlan({...q,reduceFlash:true})
    assert.equal(q.part.id,id)
    assert.ok(Number.isInteger(p.tint)&&p.name,name)
    for(const v of [p,soft]){
      for(const k of [...stages,'dome','galaxy','prism','progress','kick','snare','voice','bass','high','piano'])
        assert.ok(v[k]>=0&&v[k]<=1.000001,name+' '+s+' '+k+' '+v[k])
      assert.ok([...Object.values(v),...Object.values(v.music),...v.beasts].every(x=>typeof x!=='number'||Number.isFinite(x)))
      if(v.film)assert.equal(v.drive+v.dome+v.galaxy,0)
      if(v.glow>.01)patterns.add(v.pattern)
      if(v.strength>0)active=true
    }
    for(const key of ['age','elapsed','offset','pattern','tint','progress'])assert.equal(p[key],soft[key])
    assert.ok(soft.music.kick<=.441&&soft.music.snare<=.441&&soft.music.high<=.441)
    off(lightPlan({...q,lightMode:0}))
    off(lightPlan({...q,pattern:2}))
    off(lightPlan(q,false))
    const enhanced=lightPlan({...q,lightMode:1})
    for(const k of sky)assert.equal(enhanced[k],0)
    checks++
  }
  assert.ok(active,name)
  events+=marks.length
}
assert.deepEqual([...patterns].sort((a,b)=>a-b),[1,2,3,4,5,6,7,8,9,10])
// Uninterrupted house chases across the two file splits.
for(const id of [29,33]){
  const end=at(id-1,tracks[id-1].duration-.001),start=at(id,0)
  for(const k of ['tint','pattern','strength','name','drive'])assert.equal(end[k],start[k])
  for(const k of ['age','elapsed'])assert.ok(Math.abs(start[k]-end[k]-.001)<1e-7)
}
for(const id of [17,21,31,37]){
  let min=0,last=0,held=0
  for(let i=0;i<=18000;i++){
    const s=i/50,offset=suspension(id,s)
    assert.ok(s+offset>=last-1e-8&&s+offset<=s+1e-8)
    if(i&&Math.abs(s+offset-last)<1e-7)held++
    last=s+offset;min=Math.min(min,offset)
  }
  assert.ok(min<-.9&&held>10&&last===360)
}
const red=at(10,177)
assert.equal(red.tint,0xff3018)
off(at(10,150))
off(at(17,232,0))
assert.ok(at(17,156.1).prism>.8&&at(17,154.8).peak<.1)
assert.ok(at(6,278.15).beasts.every(x=>x>.9))
assert.ok(at(31,196).highlights>.8&&at(0,322.1).highlights>.5)
assert.ok(at(37,219).palace>.9&&at(37,265).palace===0)
assert.ok(at(33,118).cut>.9)
const first=musicAt(17,156.1)
musicAt(17,209.1)
musicAt(12,266.1)
assert.deepEqual(first,musicAt(17,156.1))
const areas=sections.map(s=>sector(s.view))
for(let mode=1;mode<=10;mode++){
  const run={x:mode,y:102,z:1.8,w:.8},clock={x:27,y:.5,z:.34}
  const values=areas.map(a=>seatResponse(a,run,clock))
  assert.ok(values.every(x=>x>=0&&x<=.8))
  assert.ok(Math.max(...values)-Math.min(...values)>.6)
  assert.equal(seatResponse(areas[0],{...run,w:0},clock),0)
}
// Verify that changing modes releases all visible meshes, including lazy
// high-altitude objects, without depending on a WebGL context.
const scene=new Scene(),backdrop=new Scene(),u={}
const values={}
lightUniforms(values)
for(const [name,value] of Object.entries(values))u[name]={value}
const canopy=canopyShow(scene,backdrop,u),banks=motifs(scene,u)
for(const [id,s] of [[37,219],[6,278.15],[17,156.6],[12,266.1]]){
  const q=frame(id,s),p=lightPlan(q)
  canopy(p,1.3);banks(p,q)
  assert.ok([...scene.children,...backdrop.children].some(x=>x.visible))
  const baseline=lightPlan({...q,lightMode:0})
  canopy(baseline,.7);banks(baseline,q)
  assert.ok([...scene.children,...backdrop.children].every(x=>!x.visible))
}
assert.equal(backdrop.children.length,3)
assert.ok(backdrop.children.find(x=>x.isPoints).geometry.drawRange.count<18000)
// Evaluate the same controls as the renderer. Preserve time fields, signed
// sentinel values, bank selectors and manual faders even when smoothing.
for(const name of ['bank','scoreMix','volley','react','liveCue','pinkLight','pinkDance','pinkAir',
  'yiLight','yiTime','yiSweep','openDrum','openBeat','cageBeat','cageState','cageRhythm','athenaBeat',
  'luoLight','twCue','twLight','houseRun','score','houseSeats','houseFocus','seatWave','air'])
  u[name]={value:new Vector4(0,0,0,0)}
for(const name of ['tone1','bowlTint','scoreHigh','volleyColor','houseDye'])u[name]={value:new Color(.2,.1,.6)}
for(const name of ['trims','sides'])u[name]={color:new Color()}
const conduct=lightControl(u)
const apply=(q,snap=false)=>{
  const ambient={intensity:.6},key={intensity:1.5},spot={intensity:7}
  u.house={value:q.power};u.sealBlocks={value:0}
  u.level={value:1};u.wash={value:q.wash??.86}
  u.air.value.y=q.air?.time??0
  u.scoreMix.value.set(.5,.92,6,-1)
  u.bank.value.set(.37,.89,.82,4)
  u.cageRhythm.value.set(.99,.93,3,.24)
  u.yiTime.value.set(-1,.77,.86,.42)
  u.athenaBeat.value.set(106.8,.5,.7,3)
  u.react.value.w=.51
  u.houseRun.value.set(.34,6,1,.6)
  const p=lightPlan(q)
  conduct(p,q,snap,null,ambient,key,spot,false)
  return {spot:spot.intensity,deck:u.showDeck.value.toArray(),drive:u.showDrive.value.x}
}
const controls=new Desk(),clock=tracks[17].start+156.1
for(const field of ['beamZoom','spotlight','wash','power'])controls.lock(field,.3,.3)
const manual=controls.frame(clock,.1)
const controlled=apply({...manual,reduceFlash:true})
assert.deepEqual(controlled.deck.slice(0,3),[0,0,0])
assert.deepEqual([u.wash.value,u.house.value,controlled.spot,u.seatRun.value.w],[.3,.3,7,0])
assert.equal(u.showSubject.value.w,0)
assert.equal(u.scoreMix.value.w,-1)
assert.equal(u.scoreMix.value.z,6)
assert.ok(u.scoreMix.value.y<.46)
assert.equal(u.bank.value.x,.37)
assert.equal(u.bank.value.w,4)
assert.deepEqual(u.cageRhythm.value.toArray().slice(2),[3,.24])
assert.equal(u.athenaBeat.value.x,106.8)
assert.equal(u.athenaBeat.value.w,3)
assert.equal(u.yiTime.value.x,-1)
assert.equal(u.react.value.w,.51)
controls.release()
const normal=apply({...controls.frame(clock+.02,.02),reduceFlash:true})
assert.ok(normal.deck.every(x=>x>.9)&&normal.spot>0&&u.house.value>.3)
const idle=apply(frame(17,156.1,0))
assert.deepEqual(idle.deck,[0,0,0,0])
assert.equal(idle.drive,0)
assert.equal(u.level.value,1)
assert.equal(u.scoreMix.value.y,.92)
for(const pos of [17,6,21,37,12,31]){
  const s=designs[pos].marks.at(-2)+.28
  const q=frame(pos,s,2,true)
  apply(q,true)
  const a=u.showMix.value.toArray()
  for(const area of areas)assert.ok(stickColour(q,u,area).every(x=>x>=0&&x<=1))
  apply(frame(pos,s+.05,2,true))
  apply(q)
  assert.deepEqual(a,u.showMix.value.toArray())
  assert.equal(u.fxOffset.value,suspension(pos,q.s))
}
apply(frame(21,279.5,2))
assert.ok(u.air.value.y<279.2)
apply(frame(21,279.5,0))
assert.equal(u.air.value.y,279.5)
console.log('OK | lighting',show.length,'parts',events,'cues',hits,'detected transients',checks,'samples and',areas.length,'areas')
