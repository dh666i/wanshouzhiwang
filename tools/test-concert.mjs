import assert from 'node:assert/strict'
import {tracks,sample,fade} from '../game/show.js'
import {Desk} from '../game/desk.js'
import {directedShot,punchAt,zoomLens} from '../game/director.js'
import {seals,sealAt,finaleActive} from '../game/seals.js'
import {concertCue,concertViews,effects,patterns,salvos,salvoAt,gathering} from '../game/concert-cues.js'

const frame=(id,s)=>sample(tracks[id].start+s)
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' vs '+b)
let count=0,aerial=0
const used=new Set(),modes=new Set()
for(const [part,events] of Object.entries(salvos)){
  const id=+part,{duration,start}=tracks[id]
  for(const [j,[at,name,color,power,bursts]] of events.entries()){
    const [type,life]=effects[name]
    assert.ok(at>=0&&at+life<=(events[j+1]?.[0]??duration))
    assert.ok(color>0&&power>0&&power<=1)
    assert.equal(salvoAt(id,at-.0001),null)
    assert.equal(frame(id,at).salvo.age,0)
    assert.equal(frame(id,at).salvo.type,type)
    assert.equal(frame(id,at+life).salvo,null)
    assert.equal(sample(start+at,undefined,0,true).salvo,null)
    for(const age of [0,life/2,life-.01]){
      const q=frame(id,at+age)
      assert.ok(!q.recap&&!sealAt(q.t)&&!finaleActive(q.t))
      assert.ok(q.salvo.strength>0&&q.salvo.strength<=1)
      assert.ok(q.salvo.flash>=0&&q.salvo.flash<=1)
      assert.deepEqual(q.salvo,salvoAt(id,at+age))
    }
    if(bursts){
      aerial++
      assert.ok(bursts.length===3&&bursts[0]>1&&bursts[2]<life-2.5)
      assert.equal(salvoAt(id,at+bursts[0]-.001).flash,0)
      for(const [i,delay] of bursts.entries()){
        assert.ok(!i||delay>bursts[i-1])
        assert.ok(frame(id,at+delay).salvo.flash>.4)
        const shot=directedShot(tracks[id],at+delay)
        assert.equal(shot.name,'六束升空')
        assert.ok(shot.pose.every(Number.isFinite))
        assert.ok(zoomLens(shot.pose[6],punchAt(id,at+delay))>52)
      }
    }
    used.add(type)
    count++
  }
}
assert.equal(used.size,Object.keys(effects).length)
assert.ok(count>=160&&aerial>=13)
for(const {id,duration} of tracks){
  for(const s of [0,12,30,72,120,201,245,335,450,725,981,duration-.1]){
    if(s>=duration)continue
    const q=frame(id,s),v=q.arrangement
    if(!v)continue
    assert.ok(!q.recap&&!sealAt(q.t)&&!finaleActive(q.t))
    assert.ok(Number.isFinite(v.phase))
    for(const x of [v.mix,v.strength,v.open,v.fog,v.gain,v.zoom,v.house,v.wash])assert.ok(x>=0&&x<=1)
    assert.ok(q.power>=0&&q.power<=1&&q.beamZoom>=0&&q.beamZoom<=1)
    modes.add(v.mode)
  }
}
assert.equal(modes.size,Object.keys(patterns).length)
for(const id of [28,32]){
  const left=concertCue(id,tracks[id].duration,fade),right=concertCue(id+1,0,fade)
  for(const k of ['phase','strength','mode','open','zoom','house','wash','light'])near(left[k],right[k])
}
for(const {start,end} of seals)for(const t of [start,(start+end)/2,end-.01]){
  assert.equal(sample(t).arrangement,null)
  assert.equal(sample(t).salvo,null)
}
for(const s of [279,315,452,921,955]){
  const q=frame(32,s)
  assert.equal(q.arrangement,null)
  assert.equal(q.salvo,null)
}
for(const id of [0,2,10,12,17,31]){
  assert.equal(salvos[id],undefined)
  assert.equal(concertCue(id,130,fade),null)
}
assert.equal(frame(35,87).arrangement,null)
assert.equal(frame(35,87).salvo,null)
assert.equal(salvoAt(35,70.36+gathering).wave,0)
for(const s of [70.36,73,76,80.1]){
  const {name,pose}=directedShot(tracks[35],s)
  assert.equal(name,'百场星阵')
  const [x,y,z,tx,ty,tz,lens]=pose
  near(x,0);near(tx,0)
  const pitch=Math.atan2(ty-y,z-tz)
  const halfView=zoomLens(lens,punchAt(35,s))*Math.PI/360
  for(const h of [37.6,49.8])assert.ok(Math.abs(Math.atan2(h-y,z-27)-pitch)<halfView)
  assert.ok((z-27)*Math.cos(pitch)*Math.tan(halfView)*16/9>14)
}
for(const [id,at] of concertViews){
  const q=frame(id,at)
  assert.equal(q.part.id,id)
  assert.ok(salvos[id].some(([s])=>s>=at&&s<at+8))
  assert.equal(directedShot(q.part,q.s).name,directedShot(q.part,at).name)
}
const desk=new Desk(),t=tracks[8].start+244.7
const first=desk.frame(t,0)
for(const key of ['power','wash','beamZoom','spotlight'])desk.lock(key,0,0)
const locked=desk.frame(t,.1)
for(const key of ['power','wash','beamZoom','spotlight'])assert.equal(locked[key],0)
desk.release()
desk.frame(tracks[35].start+74,0)
assert.deepEqual(desk.frame(t,0).salvo,first.salvo)
near(desk.frame(t,0).wash,first.wash)
console.log('Concert lighting OK',count,'cues,',aerial,'aerial sequences,',modes.size,'motions')
