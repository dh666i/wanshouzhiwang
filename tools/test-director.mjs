import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {tracks,locate} from '../game/show.js'
import {cameraRange,cameraClearance,apron,deck,deckHeight} from '../game/layout.js'
import {luocheng} from '../game/luocheng.js'
import {directedShot,punchAt,zoomLens,shots} from '../game/director.js'
import {hitTime} from '../game/pink-diamond.js'
import {yiwaiDownbeat,yiwaiHit} from '../game/yiwai.js'
import {lyricAt,lyricPanels} from '../game/apron-lyrics.js'
import {linesByPart} from '../game/lyric-times.js'
import {seals,sealAt,sealLighting,finale,finaleActive,chapterWallAt} from '../game/seals.js'
import {recorded} from '../game/screen-times.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b)
const used=new Set()
let tested=0
for(const part of [...tracks,luocheng]){
  for(let i=0;i<part.duration*10;i++){
    const s=i/10,{name,pose,inside}=directedShot(part,s)
    used.add(name)
    assert.ok(pose.length===7&&pose.every(Number.isFinite))
    const [x,y,z,,,,fov]=pose,r=Math.hypot(x,z),angle=Math.atan2(x,z)
    if(name==='幕内灯阵'||name==='顶光落台'){
      assert.equal(part.id,12)
      assert.ok(!inside&&r>deck.half+2&&Math.abs(x)<deck.width/2-2&&Math.abs(z)<deck.depth/2-2)
      assert.ok(y>deckHeight(1,true)+1.7&&y<14)
    }else if(inside&&part.id===19){
      assert.ok(name==='卸袍亮甲'||name==='兽冠坐台')
      assert.ok(z>2.3&&r<6&&y>1.2&&y<2.4)
      assert.ok(pose[4]>1.05&&pose[4]<1.9)
    }else if(inside){
      assert.equal(part.id,12)
      assert.ok(r>1.5&&r<3.6&&y>.62&&y<5.7)
      assert.ok(Math.abs(x)<2&&Math.abs(z)<3.6&&pose[4]>.7&&pose[4]<1.6)
    }else{
      near(r,cameraRange(angle,y,r))
      assert.ok(y>=cameraClearance(angle,r)-1e-7)
    }
    const power=punchAt(part.id,s)
    assert.ok(power>=0&&power<=.067)
    const minFov=name==='王座近景'?5.5:10
    assert.ok(zoomLens(fov,power)>minFov&&zoomLens(fov,power)<=fov+1e-6)
    tested++
  }
}
assert.deepEqual(used,new Set(Object.keys(shots)))
for(const [part,s] of [[17,hitTime],[31,yiwaiHit]]){
  assert.equal(directedShot(tracks[part],s).name,'彩喷全景')
  assert.notEqual(directedShot(tracks[part],s-.01).name,'彩喷全景')
}
near(punchAt(31,yiwaiDownbeat),.066)
near(punchAt(17,hitTime),.061)
assert.equal(directedShot(luocheng,235).name,'高位全景')
console.log('OK | Director:',used.size,'shots,',tested,'programme samples, safe framing and timed zoom')

assert.equal(seals.map(c=>c.name).join(''),'贪嗔痴戒定慧')
let joins=0
for(const c of seals){
  const file=readFileSync(new URL('../game/media/'+c.file,import.meta.url))
  assert.equal(file.toString('ascii',8,12),'WEBP')
  assert.ok(c.start<=c.up&&c.up<c.down&&c.down<c.end)
  assert.equal(sealAt(c.start-.01),null)
  assert.equal(sealAt(c.end),null)
  assert.equal(sealAt(c.start).cue,c)
  near(sealAt(c.up).ink,1)
  near(sealAt(c.down).ink,1)
  near(sealAt((c.down+c.end)/2).ink,.5)
  for(let t=c.start;t<c.end;t+=.1){
    const part=locate(t)
    assert.ok(sealLighting(t)>.7)
    assert.equal(lyricAt(part.id,t-part.start),'')
    assert.equal(sealAt(t).cue,c)
  }
  const next=tracks[c.part.id+1]
  if(c.end>next.start){
    const a=directedShot(c.part,c.part.duration),b=directedShot(next,0)
    assert.equal(a.name,b.name)
    b.pose.forEach((v,i)=>near(a.pose[i],v))
    near(punchAt(c.part.id,c.part.duration),punchAt(next.id,0))
    joins++
  }
}
assert.equal(joins,5)
for(const [i,cue] of seals.entries()){
  if(i<4){assert.equal(chapterWallAt(cue.up),undefined);continue}
  const cut=tracks[cue.part.id+1].start
  const wall=chapterWallAt(cut)
  assert.equal(wall.name,cue.name)
  assert.ok(wall.start<cue.start&&wall.end>cue.end)
  assert.equal(chapterWallAt(cut-.01),chapterWallAt(cut+.01))
  assert.equal(chapterWallAt(wall.start-.01),undefined)
  assert.equal(chapterWallAt(wall.end),undefined)
}
assert.equal(chapterWallAt(finale).name,'六字')
assert.equal(chapterWallAt(finale+17.62).name,'六字')
assert.equal(chapterWallAt(finale+17.63),undefined)
assert.ok(!finaleActive(finale-.01)&&finaleActive(finale))
assert.ok(finaleActive(tracks[21].start-.01)&&!finaleActive(tracks[21].start))
assert.equal(directedShot(tracks[20],185.47).name,'主屏正面')
near(punchAt(20,185.47),.045)
for(const [name,duration] of Object.entries({
  '13-wall@284.mp4':3,'14-wall@0.mp4':5,'19-wide@363.mp4':3,'19-strip@363.mp4':3,
  '20-wide@0.mp4':7,'20-strip@0.mp4':7,'21-wall@170.47.mp4':17.63
})){
  assert.ok(recorded[name][0]>0)
  near(recorded[name][1],duration)
}
console.log('OK | Six tower cards, five uninterrupted edits across parts, seven wall clips, finale blackout')

assert.equal(lyricPanels.length,6)
for(const side of [-1,1]){
  const long=lyricPanels.filter(p=>p[2]===side*(apron.depth/2+.16))
  assert.equal(long.length,2)
  assert.equal(long[0][0],-long[1][0])
  const short=lyricPanels.filter(p=>p[0]===side*(apron.width/2+.16))
  assert.equal(short.length,1)
  assert.equal(short[0][2],0)
  for(const [x,,z,yaw] of [...short,...long])assert.ok(x*Math.sin(yaw)+z*Math.cos(yaw)>0)
}
let sung=0
for(const [key,lines] of Object.entries(linesByPart)){
  const id=+key-1,part=id===luocheng.id?luocheng:tracks[id]
  let previous=-1
  assert.equal(lyricAt(id,-.001),'')
  for(const [time,line] of lines){
    assert.ok(time>previous&&time>=0&&time<part.duration)
    assert.equal(lyricAt(id,time),line)
    if(line)sung++
    previous=time
  }
}
assert.ok(lyricAt(31,73.7).includes('意外')&&lyricAt(12,166)===tracks[12].name)
assert.ok(!lyricAt(31,182)&&!lyricAt(4,192))
for(const s of [291,301,314,325,338,350])assert.ok(lyricAt(18,s))
for(const s of [296,309,321,333,342,354])assert.equal(lyricAt(18,s),'')
assert.ok(sung>=990&&linesByPart[luocheng.id+1]?.length)
console.log('OK | Six apron displays,',Object.keys(linesByPart).length,'parts,',sung,'caption cues and rests')
