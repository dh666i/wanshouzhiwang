import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from '../game/lib/three.module.min.js'
import {tracks,sample} from '../game/show.js'
import {luocheng,cityAt} from '../game/luocheng.js'
import {directedShot,punchAt,zoomLens} from '../game/director.js'
import {arenaCuts,arenaShot,linkedViews} from '../game/arena-shots.js'
import {standPoint,roofHeight,pondCentre,canopy} from '../game/layout.js'
import {horizonCue,highBreak,outsideViews,outsideViewIndex} from '../game/horizon-cues.js'
import {outsideEntry} from '../game/camera-motion.js'
import {waterScore} from '../game/plaza-water.js'
import {skyLights} from '../game/sky-fire.js'
import {yiwaiBeat,yiwaiDownbeat,yiwaiHit} from '../game/yiwai.js'
import {hitTime,fanTime} from '../game/pink-diamond.js'
import {lanternClimax} from '../game/sky-cues.js'
import {snowMarks} from '../game/weather-cues.js'
import {cageMarks} from '../game/cage.js'
import {finaleBreak} from '../game/concert-cues.js'

const camera=new PerspectiveCamera(50,16/9,.24,1080)
const coord=new Vector3()
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-7,x+' vs '+y)
const project=v=>coord.fromArray(v).project(camera)
const corners=[-1,1].flatMap(x=>[-1,1].map(z=>[x*canopy.width/2,canopy.height,z*canopy.depth/2]))
// Project world geometry through the actual perspective matrix. Test
// the near entrance steps as well as the far side of the curved rim.
const envelope=[]
for(let n=0;n<64;n++){
  const a=n*Math.PI/32
  envelope.push(standPoint(a,64.31,-.2),standPoint(a,59.6,46.6),
    standPoint(a,54,51.54),standPoint(a,6,roofHeight(a,0)),
    [128*Math.sin(a),155,94*Math.cos(a)])
}
for(const p of skyLights({}).shellPoint.value)envelope.push([p.x,p.y,p.z])
const parts=[...tracks,luocheng]
const lens=(id,t,aspect=16/9)=>directedShot(parts.find(p=>p.id===id),t,false,aspect)
const schedule=Object.entries(arenaCuts)
assert.equal(schedule.length,18)
assert.equal(schedule.flatMap(([,list])=>list).length,21)
assert.equal(linkedViews.length,outsideViews.length)
assert.equal(new Set(linkedViews.map(v=>v[3])).size,linkedViews.length)
for(const [i,[id,t,song,name]] of linkedViews.entries()){
  const cut=arenaCuts[id].find(c=>c.name===name)
  assert.ok(cut&&t<=cut.start-2.5&&cut.start-t<20,name)
  assert.equal(outsideViews[i][2],song)
  assert.equal(outsideViewIndex(id,t,linkedViews),i)
  assert.equal(outsideViewIndex(id,cut.start,linkedViews),i)
  assert.ok(!lens(id,t).exterior)
}
let frames=0
for(const [key,cuts] of schedule){
  const id=+key,part=parts.find(p=>p.id===id)
  for(const [i,cut] of cuts.entries()){
    const {start,end,name,bank,roof}=cut
    assert.ok(start>(cuts[i-1]?.end??0)+3&&end<=part.duration&&end-start>=4.5,name)
    assert.ok(outsideViews.some(([pid,s])=>pid===id&&s<=start&&start-s<20),name)
    const first=lens(id,start)
    assert.equal(first.name,name)
    assert.equal(first.exterior,true)
    assert.equal(lens(id,end-.00001).name,name)
    assert.equal(arenaShot(id,start-.00001),null)
    assert.equal(arenaShot(id,end),null)
    for(const close of [true,false]){
      for(const t of [start-.00001,end]){
        assert.deepEqual(directedShot(part,t,close,16/9),directedShot(part,t,close))
      }
    }
    // No fractional beat of a different indoor camera at either splice.
    for(const [t,sign] of [[start,-1],[end,1]]){
      const indoor=lens(id,t+sign*.00001)
      assert.ok(!indoor.exterior)
      for(let f=1;f<=90;f++)assert.equal(lens(id,t+sign*f/60).name,indoor.name,name)
    }
    const mid=(start+end)/2
    const q=id===luocheng.id?cityAt(mid):sample(part.start+mid)
    assert.ok(horizonCue(q)||q.air?.lantern||highBreak(q),name)
    if(bank)assert.ok(waterScore[id].some(c=>Math.abs(c.at-bank.at)<.00001),name)
    for(const aspect of [4/3,920/540,16/9,21/9]){
      const steps=Math.ceil(24*(end-start))
      let previous
      for(let k=0;k<=steps;k++){
        const t=k===steps?end-.00001:start+(end-start)*k/steps
        const shot=lens(id,t,aspect)
        assert.equal(shot.name,name)
        const [x,y,z,tx,ty,tz,f]=shot.pose
        assert.ok(shot.pose.every(Number.isFinite)&&f>30&&f<100)
        if(previous){
          assert.ok(Math.hypot(x-previous[0],y-previous[1],z-previous[2])<1.5,name)
          assert.ok(Math.abs(f-previous[6])<.2,name)
        }
        previous=shot.pose
        camera.position.set(x,y,z)
        camera.lookAt(tx,ty,tz)
        camera.aspect=aspect
        camera.fov=zoomLens(f,shot.beatGain*punchAt(id,t))
        camera.updateProjectionMatrix()
        camera.updateMatrixWorld()
        if(bank){
          const p=project(pondCentre(bank.angle,bank.side,1))
          assert.ok(p.z<1&&p.y>-.87&&p.y<-.3&&Math.abs(p.x)<.56,name)
        }else{
          let span=0
          for(const v of roof?corners:envelope){
            const p=project(v)
            assert.ok(p.z<1&&p.z>0&&Math.abs(p.x)<.91&&Math.abs(p.y)<.91,name)
            span=Math.max(span,Math.abs(p.x))
          }
          if(aspect===16/9)assert.ok(span>(roof?.14:.5),name)
        }
        frames++
      }
    }
    // Playback order, pause duration and seeking must have no effect.
    assert.deepEqual(lens(id,start),first)
    if(bank){
      const [x,,z]=lens(id,bank.at).pose
      const [px,,pz]=pondCentre(bank.angle,bank.side,1)
      near(Math.atan2(x,z),Math.atan2(px,pz))
    }
  }
}
for(const [id,t,expected] of [
  [17,hitTime,'彩喷全景'],[17,159.51,'穹顶结晶'],[17,162.17,'晶冠全景'],[17,fanTime,'高位全景'],
  [31,yiwaiHit,'彩喷全景'],[31,yiwaiDownbeat+8*yiwaiBeat,'彩雾满城'],[31,yiwaiDownbeat+16*yiwaiBeat,'高位全景'],
  [12,cageMarks.finale-.01,'喷花破笼'],[12,253.605,'幕内灯阵'],[12,268.72,'顶光落台'],
  [21,snowMarks.hold,'凝雪'],[21,snowMarks.release,'冰晶散落'],[24,lanternClimax,'万灯映水'],
  [35,finaleBreak,'百场星阵'],[35,finaleBreak+2.36,'金瀑映水'],[37,241.56,'飞天跟拍']
])assert.equal(lens(id,t).name,expected)
const frozen=lens(21,snowMarks.hold+.72)
for(let f=0;f<=222;f++){
  const shot=lens(21,snowMarks.release-f/60)
  assert.equal(shot.beatGain,0)
  shot.pose.forEach((v,i)=>near(v,frozen.pose[i]))
}
assert.ok(lens(21,snowMarks.release+.2).pose[6]>frozen.pose[6])
assert.notDeepEqual(directedShot(tracks[21],314).pose,frozen.pose)
for(const rate of [-17,-1,0,1,17]){
  for(const [id,s] of [[24,195.51],[24,222.35],[17,166.2],[21,323.04]]){
    const [x,y,z,,aim]=lens(id,s).pose
    const angle=Math.atan2(x,z),r=Math.hypot(x,z)
    const yaw=-angle+rate*2*Math.PI+.231
    const pitch=Math.atan2(aim-y,r)
    const entry=outsideEntry({eye:{x,y,z},yaw,pitch},angle,Math.max(170,r),y)
    near(entry.yaw,.231);near(entry.pitch,pitch)
    near(entry.radius,r);near(entry.height,y)
    assert.ok(entry.duration>=1.35&&entry.duration<5)
  }
}
console.log('OK | 18 programmes, 21 exterior cuts,',frames,'projected views, protected indoor cues and pool alignments')
