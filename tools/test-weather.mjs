import assert from 'node:assert/strict'
import * as T from '../game/lib/three.module.min.js'
import {tracks,sample,fade} from '../game/show.js'
import {Desk} from '../game/desk.js'
import {cityAt} from '../game/luocheng.js'
import {seals} from '../game/seals.js'
import {directedShot,punchAt,zoomLens} from '../game/director.js'
import {linesByPart} from '../game/lyric-times.js'
import {monitors,terrace} from '../game/layout.js'
import {flightClearance} from '../game/camera-motion.js'
import {weather,airViews,snowViews,snowMarks,snowTime,goldFlow,whalePose,crossings} from '../game/weather-cues.js'
import {tideHeight,whaleContacts,wakeDuration} from '../game/weather-cues.js'
import {phoenixAt,flights,windCue,deerAt} from '../game/sky-cues.js'
import {butterflyAt} from '../game/duet-cues.js'
import {weatherRig} from '../game/weather-field.js'
import {theatreCue} from '../game/encore-air.js'
import {questions} from '../game/river-cues.js'
import {releases} from '../game/illusion-cues.js'
import {breaches} from '../game/reef-cues.js'
import {keyLevel} from '../game/key-cues.js'
import {airViewIndex} from '../game/weather-cues.js'
import {horizonCue} from '../game/horizon-cues.js'
import {recorded} from '../game/screen-times.js'
import {screenTracks,followRecording} from '../game/screen-tracks.js'

const near=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<eps,`${a} vs ${b}`)
const frame=(i,s)=>sample(tracks[i].start+s)
const at=(i,s)=>frame(i,s).air
const checkFinite=obj=>{
  if(typeof obj==='number')assert.ok(Number.isFinite(obj))
  if(obj&&typeof obj==='object')for(const v of Object.values(obj))checkFinite(v)
}
const used=new Set()
let samples=0
for(const part of tracks){
  const {start,duration,id}=part
  for(let n=0;n<duration*10;n++){
    const t=start+n/10
    const air=sample(t).air
    if(!air)continue
    used.add(air.kind)
    samples++
    checkFinite(air)
    for(const k of ['wind','density','sky','still','force']){
      assert.ok(air[k]>=0&&air[k]<=1+1e-8,`${part.name} ${n/10} ${k} ${air[k]}`)
    }
    assert.ok(air.age>=0&&air.age<=6)
    assert.ok(air.low>0&&air.high>0&&air.low!==air.high)
    if(n%50===0){
      assert.equal(sample(t,undefined,0,true).air,null)
      assert.deepEqual(air,sample(t,[0,0,1,1],.88).air)
    }
  }
}
assert.deepEqual(used,new Set(Object.values(weather)))
for(const {start,end} of seals)for(const t of [start,(start+end)/2,end-.01])assert.equal(sample(t).air,null)
for(const s of [0,152,236,287])assert.equal(cityAt(s).air??null,null)
for(const [id,s] of [...airViews,...snowViews.map(([s])=>[21,s])]){
  assert.ok(s>=0&&s<tracks[id].duration)
  const q=frame(id,s)
  assert.equal(q.part.id,id)
  assert.equal(directedShot(q.part,q.s).name,directedShot(tracks[id],s).name)
  if(id===17){
    assert.equal(horizonCue(q),null)
    assert.equal(horizonCue(frame(id,s+4)).key,'diamond')
    assert.equal(directedShot(tracks[id],s+10).name,'穹顶结晶')
    continue
  }
  assert.ok(q.air)
  assert.ok(at(id,s+4)?.density>0)
}

const {first,second,third,release,tail}=snowMarks
const lyrics=linesByPart[22].filter(([s,text])=>text&&[first,second,third].includes(s)).map(([s])=>s)
assert.deepEqual(lyrics,[first,second,third])
for(const [i,t] of lyrics.entries()){
  const a=at(21,t)
  near(a.age,0)
  assert.ok(a.force>.6)
  assert.ok(at(21,t+.6).density>a.density+.08)
  near(at(21,t+6).density,[.43,.76,1][i])
}
for(const t of [81,155,198,234,263])near(at(21,t).density,0)
for(const s of [312.75,313,314.71,316.4,release]){
  near(snowTime(s),snowTime(312.75))
  near(at(21,s).still,1)
  near(at(21,s).wind,0)
}
assert.ok(snowTime(317)>snowTime(release))
assert.equal(at(21,release).force,1)
assert.equal(at(21,tail),null)
assert.equal(directedShot(tracks[21],release-.01).name,'凝雪')
assert.equal(directedShot(tracks[21],release).name,'冰晶散落')
assert.equal(snowViews.at(-1)[3],'seat')

for(const {enter,crest,direction,end} of crossings){
  assert.equal(whalePose(enter-.01,0,fade),null)
  assert.equal(whalePose(end,1,fade),null)
  const a=whalePose(crest,0,fade),b=whalePose(crest,1,fade)
  near(a.x,0)
  assert.ok(a.scale>b.scale&&b.z>a.z&&a.strength>.99)
  assert.ok(direction*whalePose(crest+1,0,fade).x>0)
}
for(const [start,up,down,end,,,beats] of flights){
  assert.equal(phoenixAt(start-.001,fade),null)
  near(at(11,start).flight.strength,0)
  near(at(11,up).flight.strength,1)
  near(at(11,down).flight.strength,1)
  assert.equal(phoenixAt(end,fade),null)
  for(const t of beats)near(Math.cos(phoenixAt(t,fade).wave),1)
}
for(const t of [329.3,355.3])assert.ok(!at(11,t)?.flight)
for(const i of [0,1]){
  assert.ok(deerAt(189.61,i,fade).bow>.55)
  assert.ok(deerAt(200,i,fade).scatter>.26)
  assert.equal(deerAt(204.03,i,fade),null)
}
assert.equal(at(6,241),null)
assert.equal(at(19,254),null)
near(at(19,237.6).sky,0)
near(frame(27,173.25).effect.white,1)
assert.ok(frame(27,173.25).effect.whiteLight<.6)
for(const s of [20,40,50,97,118,150,164.58,173.25,175.92,180.66]){
  const dt=1e-4
  const velocity=(goldFlow(s+dt,fade).time-goldFlow(s-dt,fade).time)/(2*dt)
  near(velocity,2*goldFlow(s,fade).wind-1)
}
assert.equal(at(27,191),null)
assert.deepEqual(windCue(28,1080,fade),windCue(29,0,fade))
assert.deepEqual(directedShot(tracks[28],1080),directedShot(tracks[29],0))
near(punchAt(28,1080),punchAt(29,0))
near(at(28,1079.999).time+.00135,at(29,.001).time)
for(const [id,actual] of [[28,1079.8933333],[32,1078.6133333]]){
  assert.deepEqual(at(id,actual),at(id+1,0))
  near(frame(id,actual).arrangement.phase,frame(id+1,0).arrangement.phase)
  const first=directedShot(tracks[id+1],0)
  const last=directedShot(tracks[id],actual)
  assert.equal(first.name,last.name)
  first.pose.forEach((n,i)=>near(n,last.pose[i]))
  for(let s=actual-3;s<actual;s+=.02){
    const delta=at(id,s+.02).time-at(id,s).time
    assert.ok(delta>=0&&delta<.032)
  }
}
assert.equal(at(26,469.69),null)
assert.equal(at(29,61),null)
assert.notEqual(at(26,508).high,at(29,1).high)
for(const s of [80.56,198.24]){
  const dx=i=>Math.abs(at(30,s+1.62).duet[i].x-at(30,s).duet[i].x)
  assert.ok(dx(1)>5&&dx(0)<.7)
}
for(const t of [102.63,219.64]){
  near(at(30,t).wind,0)
  assert.ok(at(30,t+3).wind>.59)
}
assert.ok(at(30,266.88).duet[0].x<0&&at(30,275.67).duet[0].x>0)
assert.equal(at(30,285),null)
assert.equal(at(22,216.8).still,1)
assert.equal(at(22,220.1).still,0)
assert.equal(at(22,236.5),null)
assert.equal(at(24,104.82).sky,1)
assert.equal(at(24,196.9).wind,1)
assert.equal(at(24,242.5),null)
assert.deepEqual(theatreCue(32,1079,fade),theatreCue(33,0,fade))
const prior=directedShot(tracks[32],1079),next=directedShot(tracks[33],0)
assert.equal(prior.name,next.name)
prior.pose.forEach((v,i)=>near(v,next.pose[i],1e-9))
near(punchAt(32,1079),punchAt(33,0))
assert.equal(at(32,932),null)
assert.equal(at(33,115.35),null)
for(const t of [261.92,266.33,271.44]){
  assert.equal(at(18,t).force,1)
  near(at(18,t).age,0)
  assert.ok(linesByPart[19].some(([s,text])=>s===t&&text))
}
assert.equal(at(18,283.39),null)
near(at(5,184.15).wind,1)
near(at(5,195.12).still,0)
near(at(5,198.4).still,1)
assert.equal(at(5,218),null)
near(at(15,258.38).still,1)
near(at(15,276).sky,1)
near(at(16,255.83).still,0)
near(at(16,258.52).sky,1)
assert.equal(at(16,271.49),null)
for(const [id,s] of [[15,263.35],[16,273.55]])assert.equal(directedShot(tracks[id],s+2).name,'六束升空')
assert.equal(directedShot(tracks[21],277.13).name,'风雪环场')
for(const t of questions){
  assert.ok(linesByPart[4].some(([s,line])=>s===t&&line))
  near(at(3,t).age,0)
  near(at(3,t).pair[0].lift,1)
  near(at(3,t+1.35).pair[1].lift,1)
}
near(at(3,155.38).still,1)
near(at(3,169.63).still,0)
assert.equal(at(3,236),null)
for(const t of releases){
  assert.ok(linesByPart[9].some(([s,line])=>s===t&&line))
  assert.equal(at(8,t-.01).elapsed,-1)
  near(at(8,t).elapsed,0)
  near(at(8,t+2).elapsed,2)
}
assert.equal(at(8,259).elapsed,-1)
assert.equal(at(8,270.56),null)
near(at(23,177.38).sky,0)
near(at(23,192.62).sky,1)
assert.equal(at(23,231.1),null)
for(const {entry,top,land} of breaches){
  assert.ok(linesByPart[35].some(([s,line])=>s===entry&&line))
  near(at(34,entry).sky,0)
  near(at(34,top).sky,1)
  near(at(34,land).sky,0)
  assert.equal(directedShot(tracks[34],top).name,'跃出海面')
}
near(at(34,363.88).still,1)
assert.equal(at(34,374.52),null)
for(const id of [25,26])for(let i=0;i<24;i++){
  const point=t=>keyLevel(id===25,t,i)
  near(point(68.775),.5*(point(68.75)+point(68.8)))
  near(at(id,68.775).level[i],point(68.775))
}
assert.ok(at(26,247).level.every(x=>x===0))
assert.ok(at(26,255.05).level.some(x=>x>.5))
assert.equal(at(26,465),null)
assert.equal(at(25,166),null)
near(at(28,269.52).wind,1)
near(at(0,142.32).wind,1)
near(at(0,223.11).force,1)
assert.equal(at(0,244),null)
assert.equal(at(0,279),null)
near(at(32,758.78).wind,1)
near(at(32,770.62).sky,1)
assert.equal(at(32,900),null)
for(const s of [689.22,722.37])near(at(28,s).wind,1)
for(const s of [140,285,490,810,991]){
  assert.equal(at(28,s),null)
  assert.equal(airViewIndex(28,s),-1)
}
assert.equal(airViewIndex(29,1),airViewIndex(28,1079))
for(const [i,[id,s]] of airViews.entries())assert.equal(airViewIndex(id,s),i)
const screens=screenTracks(8192,assert.fail)
for(const initial of [-.132,-.095,-.071,.073,.095,.149]){
  for(const fps of [24,30,60]){
    let delta=initial
    for(let i=0;i<fps*3;i++){
      const rate=followRecording(delta)
      assert.ok(rate>.91&&rate<1.09)
      delta+=(1-rate)/fps
    }
    assert.ok(Math.abs(delta)<.018)
    assert.equal(followRecording(delta),1)
  }
}
screens.scan(Object.entries(recorded).map(([name,[size]])=>({name,size,url:'file:///fixture/'+name})))
for(const i of [28,32]){
  for(const face of ['long1','long2','short1','short2','tower1a','tower2b','tower3a','tower4b']){
    const r=screens.route(face,i,tracks[i].duration-.001)
    assert.ok(r.hold&&!r.dark&&r.time<r.clip.duration)
    assert.equal(r.clip.part,i)
    const next=screens.route(face,i+1,0)
    assert.ok(!next.hold&&!next.dark&&next.time===0)
    assert.equal(next.clip.part,i+1)
  }
}

// Sample the actual objects and their sharing across direct jumps. No
// renderer or audio device is needed for this part of the regression.
const scene=new T.Scene(),rig=weatherRig(scene,{})
const view=(id,s)=>{
  rig(at(id,s),s)
  return scene.children.filter(item=>item.visible)
}
assert.deepEqual(view(2,121),[])
assert.equal(scene.children.length,0)
const snow=view(21,315)
assert.equal(snow.length,3)
assert.equal(scene.getObjectByName('认真的雪 · 看台极光').geometry.instanceCount,2)
const flakes=snow[0].geometry.attributes
assert.equal(flakes.position.count,94800)
const banks=[0,0,0,0],outer=[0,0,0,0]
const rows=Array.from({length:56},(_,i)=>terrace(i))
const counts=new Map(rows.map(row=>[Math.fround(row.y),0]))
for(let i=0;i<flakes.position.count;i++){
  const elevation=flakes.tierY.getX(i)
  if(flakes.flake.getX(i)<1){
    assert.equal(elevation,0)
    continue
  }
  assert.ok(counts.has(elevation))
  counts.set(elevation,counts.get(elevation)+1)
  const x=flakes.position.getX(i),z=flakes.position.getZ(i)
  const sector=Math.abs(x/94)>Math.abs(z/64)?(x<0?0:2):(z<0?1:3)
  const r=Math.hypot(x/94,z/64)
  banks[sector]++
  if(r>1.45)outer[sector]++
}
assert.ok(banks.every(n=>n>3000)&&outer.every(n=>n>200))
assert.ok([...counts.values()].every(n=>n>190))
assert.equal(banks.reduce((a,b)=>a+b,0),16200)
assert.equal(view(21,335).length,0)
const showCases=[
  [21,314,3],[6,189.9,2],[9,142,2],[11,268.49,1],[19,231,2],[22,221,1],
  [24,196.9,1],[26,523,2],[27,173.25,1],[28,1079.9,2],[29,.1,2],[30,225,2],
  [18,273,1],[32,1064,1],[33,68.38,1],[5,189.12,1],[15,258.38,1],[16,258.52,1],[3,158,1],[8,245.28,1],
  [23,192.62,1],[34,363.88,1],[25,117.76,1],[26,375.59,1],[28,264,1],[28,690,1],
  [0,142.32,1],[32,770.62,1]
]
const firstPass=showCases.map(([id,s,n])=>{
  const items=view(id,s)
  assert.equal(items.length,n)
  for(const obj of items)obj.traverse(child=>{
    if(!child.geometry)return
    assert.equal(child.layers.mask,2)
    for(const attribute of Object.values(child.geometry.attributes)){
      const values=attribute.array
      assert.ok(values.every(Number.isFinite),child.name)
    }
  })
  return items.map(x=>x.uuid)
})
const count=scene.children.length
// Ribbons follow actual forewing tips. The whole history must be rebuilt
// by a direct seek, even when entering from another act or the first bar.
const ribbon=(s)=>view(30,s)[0].getObjectByName('绅士 · 翼尖流光')
const dust=ribbon(267.5)
const trails=dust.material.uniforms.ribbons.value
assert.equal(trails.length,4*19)
assert.equal(dust.geometry.attributes.position.count,6800)
const points=s=>{
  assert.equal(ribbon(s),dust)
  assert.ok(dust.visible)
  const xyz=trails.map(v=>v.toArray())
  assert.ok(xyz.flat().every(Number.isFinite))
  return xyz
}
const approaching=points(267.5)
const departing=points(275.67)
const centreX=(p,i)=>(p[i*38][0]+p[i*38+19][0])/2
assert.ok(centreX(approaching,0)<centreX(approaching,1))
assert.ok(centreX(departing,0)>centreX(departing,1))
for(const k of [0,19,38,57]){
  const delayed=points(267.5-3.1)[k]
  delayed.forEach((c,i)=>near(c,approaching[k+18][i]))
}
assert.ok(!ribbon(246.56).visible)
const startPoints=points(247.1)
for(const k of [0,19,38,57]){
  assert.equal(startPoints[k+18][3],0)
  assert.ok(Math.hypot(...startPoints[k+18].slice(0,3))>40)
}
assert.deepEqual(view(30,285),[])
view(21,313)
assert.deepEqual(points(267.5),approaching)
assert.deepEqual(points(267.5),approaching)
console.log('OK | four forewing paths, full 3.1 s history, no stale trails on pause, entry or seek')
const phoenixWake=time=>view(11,time)[0].getObjectByName('凤毛麟角 · 四道余焰')
const wake=phoenixWake(307.04)
assert.ok(wake.visible)
const trail=s=>{
  const object=phoenixWake(s)
  assert.equal(object,wake)
  const p=object.material.uniforms.firePath.value
  assert.equal(p.length,92)
  return p.map(v=>v.toArray())
}
const gold=trail(310.87)
assert.ok(gold.flat().every(Number.isFinite))
for(const n of [0,23,46,69]){
  const leader=gold[n]
  assert.ok(leader[1]>53&&leader[3]>.8)
  const past=trail(310.87-4.2)[n]
  past.forEach((v,i)=>near(v,gold[n+22][i]))
}
for(const s of [260.35,295.46,346.25])assert.ok(!phoenixWake(s).visible)
assert.deepEqual(trail(310.87),gold)
const surf=s=>view(34,s)[0].getObjectByName('跃 · 凌空银鱼')
for(const [i,{entry,top,land,end}] of breaches.entries()){
  assert.equal(at(34,entry-.01).surf,null)
  near(at(34,entry).surf.u,0)
  near(at(34,top).surf.u,1)
  near(at(34,land).surf.u,2)
  near(at(34,land).surf.release,0)
  const schools=2+2*i,fish=surf(top)
  assert.ok(fish.visible)
  assert.equal(fish.geometry.instanceCount,schools*312)
  const seeds=fish.geometry.attributes.shoal
  const foam=fish.getObjectByName('跃 · 浪尖银雾').geometry
  assert.equal(foam.drawRange.count,schools*5500)
  const lanes=(attr,n)=>{
    const total=[0,0,0,0]
    for(let i=0;i<n;i++)total[attr.getW(i)]++
    return total
  }
  const paths=i?[1,1,1,1]:[1,1,0,0]
  assert.deepEqual(lanes(seeds,fish.geometry.instanceCount),paths.map(n=>n*312))
  assert.deepEqual(lanes(foam.attributes.shoal,foam.drawRange.count),paths.map(n=>n*5500))
  assert.ok(!surf(end-.01).visible)
  assert.ok(!surf(232.78).visible)
  assert.equal(surf(top),fish)
}
assert.equal(surf(192.53).geometry.instanceCount,624)
assert.ok(!surf(350.67).visible)
console.log('OK | phoenix plume positions, 4.2 s analytic wake, two then four schools, fish and spray across seeks')
for(let i=showCases.length-1;i>=0;i--){
  const [id,s]=showCases[i]
  assert.deepEqual(view(id,s).map(x=>x.uuid),firstPass[i])
  rig(null,0)
  assert.ok(scene.children.every(o=>!o.visible))
}
assert.equal(scene.children.length,count)
// A jump into a splash must keep the impact in place as the body swims
// away. Include the leading edge in world space, not only the body pivot.
const spray=scene.getObjectByName('渡 · 双潮入水')
const foamAt=s=>{
  view(9,s)
  if(!spray.visible)return null
  const {fronts,timing}=spray.material.uniforms
  return [...fronts.value.map(v=>v.toArray()),timing.value.toArray()]
}
for(const events of whaleContacts){
  const [lead,calf]=events
  assert.equal(foamAt(lead.at-.01),null)
  for(const [i,hit] of events.entries()){
    const p=whalePose(hit.at,i,fade)
    const nose=new T.Vector3(12.8*p.scale,0,0)
      .applyEuler(new T.Euler(p.roll,p.yaw,p.pitch,'YZX')).add(p)
    near(nose.y,tideHeight,.00001)
    near(nose.x,hit.x)
    near(nose.z,hit.z)
    const dt=.005
    const a=whalePose(hit.at-dt,i,fade),b=whalePose(hit.at+dt,i,fade)
    near(Math.sin(p.yaw-Math.atan2(a.z-b.z,b.x-a.x)),0,.0001)
  }
  const once=foamAt(lead.at+.2)
  assert.ok(once[2][0]>0&&once[2][1]<0)
  const both=foamAt(calf.at+1.25)
  near(both[2][1],1.25,.00001)
  assert.deepEqual(once.slice(0,2),both.slice(0,2))
  assert.equal(foamAt(calf.at+wakeDuration+.01),null)
  view(24,218.62)
  assert.ok(!spray.visible)
  assert.deepEqual(foamAt(calf.at+1.25),both)
  assert.deepEqual(foamAt(lead.at+.2),once)
}
console.log('OK | whale waterline, four independent contacts, both jets, radial wake, cut and reverse seek')
assert.equal(view(21,314)[0],snow[0])
const masks=view(5,189.12)[0].children
assert.equal(masks.length,2)
assert.equal(masks[0].geometry,masks[1].geometry)
assert.equal(masks[0].geometry.attributes.position.count*2/3,1584)
for(const s of [120,190,201.07,204.69,258.38,264.1,276]){
  const gears=view(15,s)[0].children
  const wheel=gears.find(mesh=>mesh.geometry?.attributes.bearing)
  const {drive,driven}=wheel.material.uniforms
  const gap=driven.value.x-drive.value.x-7.424
  assert.ok(gap>=-1e-6)
  assert.equal(gears.find(child=>child.isPoints).visible,gap<.3)
  near(drive.value.w*40+driven.value.w*24,Math.PI)
  if(s===201.07||s===258.38||s===276)near(gap,0)
  const hubs=gears.filter(x=>x.isGroup)
  assert.equal(hubs.length,4)
  for(const [i,hub] of hubs.entries()){
    const axis=i%2?driven.value:drive.value
    near(Math.abs(hub.position.x),axis.x)
    near(hub.position.y,axis.y)
    near(hub.rotation.z,Math.sign(hub.position.x)*axis.w)
  }
}
const flowers=view(29,22)[1].geometry
assert.equal(flowers.instanceCount,9600)
const site=flowers.attributes.site
for(let i=0;i<site.count;i++)if(Math.abs(Math.abs(site.getZ(i))-monitors.z)<.8)
  assert.ok(monitors.x.every(x=>Math.abs(Math.abs(site.getX(i))-x)>1.23))
const desk=new Desk()
for(const [id,s] of showCases){
  const time=tracks[id].start+s
  const a=desk.frame(time,0).air
  for(const k of ['power','beamZoom','wash','spotlight'])desk.lock(k,0,0)
  const q=desk.frame(time,0)
  assert.deepEqual(q.air,a)
  for(const k of ['power','beamZoom','wash','spotlight'])near(q[k],0)
  desk.release()
  desk.frame(tracks[35].start+77,.03)
  assert.deepEqual(desk.frame(time,.03).air,a)
}

// Project the actual rim of each bent wing at 25 Hz, including the beat zoom.
const camera=new T.PerspectiveCamera(45,16/9,.1,500)
const {position,piece,uv}=view(30,196)[0].children[1].geometry.attributes
const point=new T.Vector3(),turn=new T.Euler(),centre=new T.Vector3()
// Exercise the lens that gets used on screen. Include the calf, both
// flukes and downbeat wing tips. A check of the animal's pivot alone
// cannot catch a missing tail or the upward whip at the start of a climb.
for(const [id,start,end] of [[9,203.16,227.54],[11,294.34,324.16]]){
  let last
  for(let frame=0;frame<(end-start)*50-1e-7;frame++){
    const s=start+frame/50,{name,pose}=directedShot(tracks[id],s)
    const [x,y,z,tx,ty,tz,fov]=pose
    assert.ok(flightClearance(x,y,z)>1,name+' at '+s)
    camera.position.set(x,y,z)
    camera.lookAt(tx,ty,tz)
    camera.fov=zoomLens(fov,punchAt(id,s))
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const axis=Math.atan2(tx-x,z-tz)
    if(last?.name===name)assert.ok(Math.cos(axis-last.axis)>Math.cos(20*Math.PI/180/50),name+' at '+s)
    last={name,axis}
    const pod=id===9?[whalePose(s,0,fade),whalePose(s,1,fade)]:[phoenixAt(s,fade)]
    const outlines=[]
    for(const q of pod){
      if(q.strength<.44)continue
      centre.set(q.x,q.y,q.z)
      if(id===9)turn.set(q.roll,q.yaw,q.pitch,'YZX')
      else turn.set(-q.pitch,q.yaw,q.roll,'YXZ')
      function inside(a,b,c){
        point.set(a,b,c).applyEuler(turn).multiplyScalar(q.scale).add(centre).project(camera)
        assert.ok(Math.abs(point.x)<.86&&Math.abs(point.y)<.91&&point.z<1,name+' at '+s)
      }
      if(id===9){
        inside(13.1,.27,0)
        for(const sign of [-1,1])inside(-15,3.62*Math.sin(q.wave-2.3),5*sign)
        if(name==='双鲸潜落'){
          // Test the projected body sections and flukes as discs. A shot
          // can include both pivots yet put one head inside the other.
          const disc=(x,y,z,r)=>{
            const rear=Math.min(1,Math.max(0,(3-x)/16))
            const dy=rear**2*(3+.62*Math.max(0,(-x-9)/5))*Math.sin(q.wave-2.3*rear)
            point.set(x,y+dy,z).applyEuler(turn).multiplyScalar(q.scale).add(centre)
              .applyMatrix4(camera.matrixWorldInverse)
            const gain=-camera.projectionMatrix.elements[5]/point.z
            return [gain*point.x,gain*point.y,gain*q.scale*r]
          }
          outlines.push([disc(-14,.5,-4,1.6),disc(-14,.5,4,1.6),disc(-8,.3,0,1.5),
            disc(-4,.3,0,2.2),disc(0,.2,0,2.8),disc(4,.1,0,3),disc(8,.1,0,2.6),disc(12,.1,0,1.3)])
        }
      }else{
        inside(0,4,7.8)
        inside(0,-4,-34)
        const h=19/21,phase=q.wave-1.15*h-.04
        const a=.29+.65*Math.sin(phase+.66)+.26*q.scatter,b=a-.53*Math.cos(phase)*h
        for(const sign of [-1,1]){
          inside(sign*(1+9*Math.cos(a)+10*Math.cos(b)),5.3+9*Math.sin(a)+10*Math.sin(b),
            3.67-h*(.86+2.48*h)*Math.cos(phase-.72))
          inside(sign*5+5.4*Math.sin(.93*s-5),-5+4.5*Math.cos(.8*q.wave-5.76),-33)
        }
      }
    }
    if(outlines.length===2)for(const [x,y,r] of outlines[0])for(const [u,v,h] of outlines[1]){
      assert.ok(Math.hypot(x-u,y-v)>r+h+.02,'whale overlap at '+s)
    }
  }
}
console.log('OK | second ascent, whale separation, flukes, wings, tail and tracking speed at 50 Hz')
for(const [a,b] of [[72.9,86.44],[190.1,204.48],[261.33,280.34]]){
  for(let s=a;s<b;s+=.04){
    const {pose}=directedShot(tracks[30],s)
    camera.position.fromArray(pose)
    camera.lookAt(...pose.slice(3,6))
    camera.fov=zoomLens(pose[6],punchAt(30,s))
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    for(const side of [0,1]){
      const q=butterflyAt(s,side,fade)
      centre.set(q.x,q.y,q.z)
      turn.set(q.pitch,q.yaw,q.roll,'YXZ')
      for(let i=15;i<position.count&&piece.getX(i)<1.5;i+=16){
        const {x,y,z}=point.fromBufferAttribute(position,i)
        const angle=.39+q.flap*(1-.22*piece.getX(i))+.09*Math.sin(uv.getX(i)*6.28+q.flap*2)
        const c=Math.cos(angle),k=Math.sin(angle)*Math.sign(x)
        point.set(x*c-k*z,y+.18*q.flap,x*k+c*z).multiplyScalar(q.scale).applyEuler(turn).add(centre).project(camera)
        assert.ok(Math.abs(point.x)<.9&&Math.abs(point.y)<.9)
      }
    }
  }
}
console.log('OK | Airborne scenes:',used.size,'looks,',samples,'active samples,',count,'reusable groups,',airViews.length+snowViews.length,'programme jumps')
