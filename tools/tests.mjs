import assert from 'node:assert/strict'
import './test-figure.mjs'
import './test-lightstick.mjs'
import './test-walk-light.mjs'
import './test-promenade.mjs'
import './test-media-pack.mjs'
import './test-light-score.mjs'
import './test-luo.mjs'
import './test-diamond.mjs'
import './test-yexin.mjs'
import './test-yiwai.mjs'
import './test-tianwai.mjs'
import './test-overture.mjs'
import './test-athena.mjs'
import './test-cage.mjs'
import './test-director.mjs'
import './test-cinema.mjs'
import './test-camera-library.mjs'
import './test-arena.mjs'
import './test-concert.mjs'
import './test-weather.mjs'
import './test-performance.mjs'
import './test-horizon.mjs'
import './test-wild-sky.mjs'
import './test-plaza-water.mjs'
import './test-pool-mirror.mjs'
import './test-inspection.mjs'
import {readFileSync,readdirSync} from 'node:fs'
import {tracks,total,clock,locate,sample,colors} from '../game/show.js'
import {Desk,faders} from '../game/desk.js'
import {hitTime,leadIn} from '../game/pink-diamond.js'
import {wallFrame,wallWidth,wallHeight} from '../game/diamond-wall.js'
import {sections as musicSections} from '../game/audio-sections.js'
import {programme,programmeAt} from '../game/programme.js'
import {chapters,cityAt,luocheng} from '../game/luocheng.js'
import {accentAt} from '../game/accents.js'
import {accents} from '../game/audio-accents.js'
assert.equal(accents.length,tracks.length+1)
for(const [i,cues] of accents.entries()){
  const duration=(tracks[i]??luocheng).duration
  assert.ok(cues.length>0)
  for(const [j,[tick,amount]] of cues.entries()){
    assert.ok(tick>0&&tick<duration*50&&(!j||tick>cues[j-1][0]))
    const a=accentAt(i,tick/50+.05)
    assert.ok(a.pulse>0&&a.strength===amount/100&&a.bank===j%8)
  }
}
for(const [i,[at]] of chapters.entries()){
  const d=new Desk(),frame=t=>d.frame(t,0,0,cityAt)
  const start=frame(at)
  assert.equal(start.luo.cut,i)
  assert.equal(start.part.name,'洛城')
  frame(at+2);frame(0)
  assert.deepEqual(start,frame(at))
  for(const [key] of faders)assert.ok(start[key]>=0&&start[key]<=1,key)
}
assert.equal(new URL(luocheng.recording).protocol,'file:')
console.log('OK | Luoyang,',chapters.length,'chapters and',accents.flat().length,'measured musical accents')
assert.equal(musicSections.length,tracks.length)
assert.equal(programme.length,tracks.length)
for(const {id,duration} of tracks){
  const markers=musicSections[id]
  assert.ok(markers.length>1&&markers[0][0]===0)
  for(const [i,[tick]] of markers.entries()){
    assert.ok(tick<duration*10&&(!i||tick>markers[i-1][0]))
    const cue=programmeAt(id,tick/10)
    assert.ok(cue.energy>=0&&cue.energy<=1&&cue.beams>=0&&cue.beams<=4)
    assert.ok(Object.values(cue).every(Number.isFinite))
    assert.deepEqual(sample(tracks[id].start+tick/10+.02).cue,programmeAt(id,tracks[id].start+tick/10+.02-tracks[id].start))
  }
}
console.log('OK | automatic screen and lighting changes',musicSections.flat().length)
import {traceShot} from '../game/diamond-traces.js'
import {matchScreen,screenClip,screenTracks} from '../game/screen-tracks.js'
import {lightSample,blendSample} from '../game/live-light.js'
import {fitting} from '../game/wardrobe.js'
import {swatches} from '../game/live-colours.js'
const costumes=new Set()
for(const p of tracks){
  assert.ok(Math.abs(atob(swatches[p.id]).length/18-p.duration)<1.5)
  const form=fitting(sample(p.start+73))
  if(form)costumes.add(form)
  for(const s of [0,24.6,p.duration,73,0]){
    const values=lightSample(p.id,s,new Float32Array(9))
    const c=new T.Color()
    for(const i of [0,3,6])blendSample(c,values,i,.93)
    assert.ok(c.toArray().every(x=>x>=0&&x<=1))
  }
}
assert.equal(costumes.size,8)
console.log('OK | 36 independent colour tracks and 8 concert costumes plus Luoyang')

for(const [tick,shot] of [[3749,''],[3750,'flare'],[4084,'flare'],[4085,'rain'],[4274,'rain'],[4275,'slant'],[4464,'']])
  assert.equal(traceShot(tick),shot)
for(const name of ['00-long.mp4','37-long.mp4','18-tower5.mp4','18-x.webm','18-long@999.mp4','18-long.mkv'])
  assert.equal(screenClip({name}),null)
const testClips=new Map()
for(const name of ['all-long.mp4','18-long.mp4','18-long2@10.5.webm','18-portrait.mp4','18-tower2.mp4','18-tower2b@-2.mp4']){
  const clip=screenClip({name})
  if(clip.offset===10.5)clip.duration=3
  testClips.set(clip.part+'-'+clip.surface,[clip])
}
for(const t of tracks){
  const match=matchScreen(testClips,'long1',t.id,1)
  assert.equal(match.time,t.id===17?1:t.start+1)
}
const lookup=(face,s)=>matchScreen(testClips,face,17,s)
assert.equal(lookup('long2',10.4).clip.surface,'long')
assert.equal(lookup('long2',10.5).time,0)
assert.equal(lookup('long2',13.5).clip.surface,'long')
assert.equal(lookup('tower1a',0).clip.surface,'portrait')
assert.equal(lookup('tower2a',0).clip.surface,'tower2')
assert.equal(lookup('tower2b',0).time,2)
assert.equal(lookup('flip-long2',0),null)
for(const name of ['38-long.mp4','luo-long@288.mp4','luo-tower5a.webm','LUO-apron@289.mp4'])
  assert.equal(screenClip({name}),null)
assert.equal(matchScreen(testClips,'long1',37,1),null)
for(const name of ['luo-long@3.5.mp4','洛城-short.webm','LUO-portrait.m4v','luo-tower3b.mp4']){
  const c=screenClip({name})
  assert.equal(c.part,37)
  testClips.set(c.part+'-'+c.surface,[c])
}
assert.equal(matchScreen(testClips,'long1',37,3.4),null)
assert.equal(matchScreen(testClips,'long1',37,6).time,2.5)
assert.equal(matchScreen(testClips,'tower3b',37,6).clip.surface,'tower3b')
assert.equal(matchScreen(testClips,'tower3a',37,6).clip.surface,'portrait')
assert.equal(matchScreen(testClips,'short1',17,6),null)
const registry=screenTracks(8192,()=>{})
assert.equal(registry.add([{name:'18-short.mp4'},{name:'18-short.WEBM'},{name:'18-short@81.mp4'}]),3)
assert.equal(registry.size,2)
registry.clear()
assert.equal(registry.size,0)
registry.scan([{name:'luo-short.mp4',url:'file:///local.mp4'},{name:'luo-long.mp4',url:'https://example.com/not-local.mp4'}])
assert.equal(registry.disk,1)
registry.clear()
assert.equal(registry.disk,1)
registry.scan([])
assert.equal(registry.disk,0)
console.log('OK | 36-part and continuous screen timing, independent cuts, mapping, priority and fallback')

assert.equal(total,11720)
assert.equal(tracks.length,36)
for(const [s,value] of [[277,0],[280,1],[431,1],[462,0],[360,1],[125,0]])
  assert.equal(sample(tracks[32].start+s).recap,value)
assert.equal(clock(total,true),'03:15:20')
assert.equal(tracks[0].name,'狐狸')
assert.equal(tracks.at(-1).name,'谢幕')
import {tower,towers,cameraRange,cameraClearance,rigCount,profiles,support,deck,deckHeight,terrace,apron,canopy,flipPanel,pit,apronCutout,gridY,lampY,ribbonHeight,closeUpBar} from '../game/layout.js'
import * as T from '../game/lib/three.module.min.js'
import {buildRoofSteel,buildApron,buildSupports} from '../game/structure.js'
import {floorMesh} from '../game/deck.js'
import {scenery} from '../game/scenery.js'
import {buildTowers,portraitCue} from '../game/towers.js'
import {towerView,hatchHalf,aroundOpening} from '../game/layout.js'
import {towerCamera} from '../game/seating.js'
import {LiveClock,recording} from '../game/sync.js'
const desk=new Desk()
import {seats,cameras,cameraKeys,lampCamera,sections,defaultSeat,prices,sectionOf,validSeat,seatKey,savedView,adjacent,atPrice} from '../game/seating.js'
import {lightingRig,expandHeads,tb5,beamAngle} from '../game/lighting.js'
import {icon} from '../game/icons.js'
assert.equal(cameras.length,15)
assert.equal(cameras.length,cameraKeys.length)
assert.equal(new Set(cameraKeys).size,15)
assert.deepEqual(cameraKeys,['1','2','3','4','5','6','7','8','9','0','V','U','I','O','P'])
assert.equal(seatKey(lampCamera),'cam-O')
assert.deepEqual(prices,[1717,1517,1317,917,717,517,317])
assert.equal(seats.length,cameras.length+sections.length)
assert.equal(new Set(sections.map(s=>s.key)).size,sections.length)
assert.equal(new Set(sections.map(s=>s.code)).size,143)
assert.deepEqual(prices.map(p=>sections.filter(s=>s.price===p).length),[8,12,4,63,56,32,8])
assert.equal(seatKey(defaultSeat),'C05-917')
for(const bad of [-1,NaN,.5,seats.length,Infinity,undefined,null])assert.ok(!validSeat(bad))
for(const bad of [13,37,'37',52,undefined,NaN,Infinity,-1])assert.equal(savedView(null,bad),defaultSeat)
for(const key of ['E1-1717','C02-1717','A2-3','cam-Z','B37-317','B02-717','E08-717'])assert.equal(savedView(key),defaultSeat)
for(let i=0;i<cameras.length;i++){
  assert.equal(savedView(null,i),i<13?i:defaultSeat)
  assert.equal(savedView(seatKey(i)),i)
}
// The identical letters used on the floor and stands must not collapse.
const bands=code=>sections.filter(s=>s.code===code).map(s=>s.price)
for(const side of ['A','C'])for(let n=1;n<=4;n++)assert.deepEqual(bands(side+n),[1717,1517])
for(const side of ['B','D'])for(let n=1;n<=4;n++)assert.deepEqual(bands(side+n),[n<=2?1517:1317])
for(const code of ['A2-1','A2-3','C02','A02','B01','B09','E01','E09'])assert.deepEqual(bands(code),[917])
for(const code of ['A22','A31','C29','C38','B31','E38'])assert.deepEqual(bands(code),[717,517])
for(const code of ['B34','B35','E34','E35'])assert.deepEqual(bands(code),[517,317])
for(const [n,area] of sections.entries()){
  const {view,id:i,code,price,shape:{cx,cy},isFloor,side}=area
  assert.equal(i,cameras.length+n)
  assert.ok(validSeat(i))
  assert.equal(sectionOf(i),area)
  assert.equal(seats[i],view)
  assert.equal(savedView(seatKey(i)),i)
  assert.equal(isFloor,price>=1317)
  const [name,a,r,h,f]=view
  assert.ok(name.includes(code)&&name.includes(price)&&f>=30&&f<=70)
  assert.ok(Math.abs(cameraRange(a,h,r)-r)<.001,'Obstruction near '+code)
  assert.ok(cameraClearance(a,r)<=h,'Tower near '+code)
  const x=r*Math.sin(a),z=r*Math.cos(a)
  const {floor,stand}=area.shape
  if(isFloor){
    assert.ok(x>floor.left&&x<floor.right&&z>floor.top&&z<floor.bottom)
    assert.ok(x*x/84**2+z*z/56**2<1)
    for(const other of sections.slice(0,n).filter(s=>s.isFloor)){
      const b=other.shape.floor
      assert.ok(floor.left>=b.right||floor.right<=b.left||floor.top>=b.bottom||floor.bottom<=b.top,'Floor overlap '+code)
    }
  }else{
    const row=Array.from({length:stand.last-stand.first},(_,k)=>terrace(stand.first+k)).find(row=>Math.abs(row.y+3.15-h)<.001)
    assert.ok(row,'Height outside stand '+code)
    const mid=(stand.start+stand.end)/2
    assert.ok(Math.abs(x-(94+row.r)*Math.sin(mid))<.001&&Math.abs(z-(64+row.r)*Math.cos(mid))<.001)
  }
  assert.ok(x*cx>=-1e-6&&z*cy>=-1e-6,'Map reversed '+code)
  assert.ok(({A:z<0,C:z>0,B:x<0,D:x>0,E:x>0})[side])
  assert.equal(adjacent(sectionOf(adjacent(area,'ArrowLeft')),'ArrowRight'),i)
  for(const key of ['ArrowUp','ArrowDown'])assert.notEqual(sectionOf(adjacent(area,key)).level,area.level)
  for(const p of prices){
    const dest=sectionOf(atPrice(area,p))
    assert.equal(dest.price,p)
    if(bands(code).includes(p))assert.equal(dest.code,code)
    if(dest.code===code&&p!==price)assert.equal(dest.view[2]>r,p<price)
  }
}
const sx=key=>sectionOf(savedView(key)).shape.cx
assert.ok(sx('A4-1717')<sx('A1-1717')&&sx('C1-1717')<sx('C4-1717'))
assert.ok(sx('A22-717')<sx('A31-717')&&sx('C38-517')<sx('C29-517'))
console.log('OK | Ganzhou chart: 7 prices, 143 blocks, '+sections.length+' views, 15 camera shortcuts, saved seat migration')
for(const track of tracks){
  const {id,start,duration,hue}=track
  assert.equal(locate(start),track)
  if(id)assert.equal(locate(start-.01),tracks[id-1])
  assert.equal(locate(start+duration-.0001),track)
  assert.ok(colors[hue])
}
for(let t=0;t<=total;t+=.25){
  const q=desk.frame(t,.25)
  for(const [k,v] of Object.entries(q)){
    if(typeof v==='number')assert.ok(Number.isFinite(v),k+' @ '+t)
  }
  for(const [name] of faders)assert.ok(q[name]>=0&&q[name]<=1,name+' @ '+t)
  if(![5,12,31,35].includes(q.part.id))assert.equal(q.lift,0,'Unexpected automatic lift at '+t)
  assert.ok(q.s>=0&&q.s<=q.part.duration)
}
for(let i=0;i<4;i++){
  for(const t of [2,41,710,5029,11100,total-10]){
    const q=desk.frame(t,0)
    const to=desk.press(i,q)
    const r=desk.frame(t,1.5)
    const field=['lift','flip','spotlight','power'][i]
    assert.ok(Math.abs(r[field]-to)<1e-6)
    if(i<2){
      desk.press(i,r)
      const reversed=desk.frame(t,1.5)
      assert.ok(Math.abs(reversed[field]-(1-to))<1e-6)
    }
    const s=desk.frame(t,8)
    assert.equal(s[field],sample(t)[field])
    assert.deepEqual(s.boost,[0,0,0,0])
  }
}
for(const [field] of faders)desk.lock(field,.23,1)
for(const [field] of faders)assert.ok(Math.abs(desk.frame(130,4)[field]-.23)<1e-5)
desk.clear()
assert.equal(desk.frame(130,0).lift,sample(130).lift)
assert.deepEqual([0,.5,1].map(beamAngle),[3,16.5,30])
assert.equal(tb5.ledsPerHead,24)
for(const pattern of [1,2,3,4]){
  desk.pattern=pattern
  desk.lock('beamZoom',1.1,0)
  assert.ok(beamAngle(desk.frame(130,5).beamZoom)>29.99)
  desk.release('beamZoom')
  assert.equal(desk.frame(130,0).pattern,pattern)
  assert.equal(desk.frame(130,0).beamZoom,sample(130).beamZoom)
  desk.clear()
  assert.equal(desk.frame(130,0).pattern,0)
}
// The stage follows the local player, including seeks, pauses and the
// fractional end of each source. A bad file must never block the next part.
let warning=''
const live=new LiveClock(s=>warning=s)
function fakeAudio(duration){
  return {src:'',duration,currentTime:0,paused:true,ended:false,readyState:4,
    pause(){this.paused=true},async play(){this.paused=false},
    removeAttribute(){this.src=''},load(){}}
}
live.audio=fakeAudio(349.098667);live.next=fakeAudio(178.816)
live.measure=()=>{}
const tick=(time,when,play=true,vol=.6)=>live.frame(time,locate(time),play,vol,.16,when)
assert.equal(tick(11,0),11)
assert.equal(live.audio.currentTime,11)
assert.ok(live.ready)
live.audio.currentTime=11.3
assert.equal(tick(11,250),11.3)
assert.equal(tick(11.3,3100,false),11.3)
assert.ok(live.audio.paused)
live.seek()
assert.equal(tick(5,3500),5)
assert.equal(live.audio.currentTime,5)
live.audio.currentTime=346
assert.equal(tick(5,3720,true,.35),346)
assert.equal(live.audio.volume,.35)
assert.equal(live.next.src,recording(1))
const preloaded=live.next
live.audio.ended=true
assert.equal(tick(346,3800),350)
tick(350,3890)
assert.equal(live.audio,preloaded)
assert.equal(live.id,1)
tick(350,14600)
assert.ok(warning.includes('重试')&&live.fault)
assert.equal(tick(350,14800,false),350)
assert.equal(tick(350,14900),350.16)
live.seek()
assert.equal(tick(388,15000),388)
assert.ok(!live.fault)
assert.equal(live.audio.currentTime,38)
live.audio.error={code:4}
tick(388,15050)
assert.ok(live.fault&&live.audio.paused)
live.stop()
assert.equal(live.audio.src,'')
assert.equal(live.id,-1)
for(let i=0;i<=tracks.length;i++){
  const file=new URL(recording(i))
  assert.equal(file.protocol,'file:')
  assert.ok(file.pathname.endsWith('.m4a'))
}
const look=(i,t)=>desk.frame(tracks[i].start+t,0)
for(const [id,s,key] of [[2,245,'rim'],[11,331,'blue'],[16,185,'laser'],[16,274,'arc'],
  [16,276,'mist'],[20,38,'red'],[23,135,'rim'],[3,7,'white'],[3,130,'red'],[3,201,'gold'],[9,214,'breach'],
  [10,191,'iris'],[15,260,'laser'],[18,93,'red'],[18,102,'blue'],[18,249,'gold'],
  [19,234,'fire'],[19,237,'mist'],[19,237,'crest'],[21,86,'rim'],[34,350,'blue']]){
  assert.ok(look(id,s).effect[key]>.97,'P'+(id+1)+' '+s+' '+key)
}
assert.equal(look(2,245).spray,0)
assert.equal(look(6,270).flip,0)
assert.ok(look(6,284).flip>0&&look(6,284).flip<look(6,300).flip)
assert.equal(look(6,319).flip,1)
assert.ok(look(6,319).fly>0&&look(6,319).fly<look(6,300).fly)
assert.equal(look(6,340).fly,0)
assert.equal(look(7,0).flip,1)
assert.equal(look(7,0).fly,0)
assert.equal(look(6,301).effect.red,1)
assert.equal(look(6,306).effect.blue,1)
assert.equal(look(6,324).effect.white,1)
assert.equal(look(6,324).spray,0)
assert.ok(look(6,333).effect.white>.8)
assert.equal(look(6,345).effect.fan,1)
assert.equal(look(6,348.5).effect.dark,1)
assert.equal(look(11,273).snow,0)
assert.equal(look(11,273).spray,0)
assert.equal(look(16,273.5).spray,0)
assert.equal(look(16,274).spray,1)
assert.equal(look(16,275).spray,0)
assert.equal(look(19,214).spray,0)
assert.equal(look(19,236).spray,1)
assert.equal(look(19,255).spray,0)
assert.equal(look(21,263).snow,0)
assert.ok(look(21,267).snow>0&&look(21,267).snow<1)
assert.equal(look(21,286).snow,1)
assert.equal(look(21,336).snow,0)
assert.equal(look(27,96).effect.green,1)
assert.equal(look(27,140).effect.green,0)
assert.equal(look(27,173.25).effect.white,1)
assert.ok(look(32,921).light<.09&&look(32,966).light>.9)
assert.equal(look(0,287).opening,1)
assert.equal(look(0,337).opening,1)
for(const [id,until] of [[0,349],[1,178],[2,250],[8,230]]){
  for(let s=0;s<=until;s+=.5){
    const q=look(id,s)
    assert.equal(q.flip,1)
    if(id<2)assert.equal(q.fly,0)
  }
}
assert.ok(look(8,20).fly>0&&look(8,20).fly<look(8,45).fly)
assert.equal(look(8,127).fly,.5)
assert.equal(look(2,227).fly,.5)
for(const [id,from,next] of [[2,253,8],[8,231,7]]){
  let angle=1
  const end=tracks[id+1].start+next
  for(let at=tracks[id].start+from;at<=end;at+=.125){
    const q=desk.frame(at,0)
    assert.equal(q.fly,.5)
    assert.ok(q.flip<=angle&&angle-q.flip<.006,'Drop stepped at '+at)
    angle=q.flip
  }
  assert.equal(angle,0)
}
for(const [id,s] of [[3,12],[5,22],[6,133],[9,38],[15,125],[21,77],[31,194]])assert.equal(look(id,s).flip,0)
const waterTimes=[228,238,242,246,250,254,257,260,264,268]
const water=waterTimes.map(s=>look(8,s).flip)
assert.equal(water[0],1)
assert.ok(water.every((v,i)=>!i||v<water[i-1]))
assert.ok(water.at(-1)>.18&&water.at(-1)<.31)
for(const i of [3,8,1,6,9,0,4])assert.equal(look(8,waterTimes[i]).flip,water[i])
console.log('OK | closed opening and separated ribbons | two continuous drops across track boundaries | seek recovery')
assert.equal(look(8,127).flip,1)
assert.equal(look(9,148).panelMoment,1)
assert.equal(look(15,215).spray,0)
assert.equal(look(17,44).panelMoment,1)
assert.equal(look(21,173).panelMoment,1)
assert.equal(look(26,67).panelMoment,1)
assert.equal(look(35,110).houseUp,1)
assert.equal(look(35,110).spray,0)
assert.equal(look(35,121).flip,1)
assert.equal(look(31,182).lift,1)
assert.equal(look(12,120).flip,1)
assert.equal(look(19,21).flip,1)
assert.equal(look(20,72).flip,1)
assert.equal(look(31,120).gap,1)
for(const part of tracks.slice(1)){
  const a=desk.frame(part.start-.00001,0),b=desk.frame(part.start+.00001,0)
  for(const key of ['flip','lift','platform','fly','gap'])
    assert.ok(Math.abs(a[key]-b[key])<.00002,key+' at '+part.name)
}
// Inset and surround meet on the same LED coordinates and never overlap.
const near=(a,b,epsilon=1e-5)=>assert.ok(Math.abs(a-b)<epsilon,a+' differs from '+b)
const areas=[false,true].map(insert=>{
  const g=floorMesh(insert)
  const {position:p,uv}=g.attributes
  let area=0
  for(let j=0;j<p.count;j++){
    near(p.getY(j),0)
    near(uv.getX(j),.5+p.getX(j)/deck.width)
    near(uv.getY(j),.5-p.getZ(j)/deck.depth)
    if(insert){
      near(Math.abs(p.getX(j)),deck.half)
      near(Math.abs(p.getZ(j)),deck.half)
    }
  }
  for(let j=0;j<g.index.count;j+=3){
    const xyz=[0,1,2].map(i=>new T.Vector3().fromBufferAttribute(p,g.index.getX(j+i)))
    if(!insert)assert.ok(['x','z'].some(key=>[1,-1].some(sign=>xyz.every(v=>v[key]*sign>=deck.half-1e-5))))
    const triangle=new T.Triangle(...xyz)
    near(triangle.getNormal(new T.Vector3()).y,1)
    area+=triangle.getArea()
  }
  g.dispose()
  return area
})
near(areas[1],4*deck.half**2)
near(areas[0]+areas[1],deck.width*deck.depth)
assert.deepEqual(faders.map(([key])=>key),['lift','spin','wash','fly','platform','flip','spotlight','power','beamZoom'])
const scene=new T.Scene()
const wallLimits=new T.Vector2()
const wallGap={value:0}
const stage=scenery(scene,{tone1:{value:new T.Color()},tone2:{value:new T.Color()},weather:{value:0},wallLimits:{value:wallLimits},wallGap})
const platform=stage.floor.platform
assert.deepEqual([apron.width,apron.depth,canopy.height],[93,53,36])
assert.deepEqual([flipPanel.width,flipPanel.height],[64,5])
const parts=name=>scene.getObjectsByProperty('name',name)
const hinges=parts('Folding LED panel'),walls=parts('Flown screen')
assert.equal(parts('Sliding landing').length,0)
assert.ok(support.x+support.base/2<deck.width/2&&support.z+support.base/2<deck.depth/2,'Clear moving corners')
const screenLines=parts('Screen cables'),cradleLines=parts('Cradle cables')
assert.deepEqual([hinges,walls,screenLines,cradleLines].map(a=>a.length),[4,4,4,2])
assert.equal(apron.y,deck.y)
assert.equal(apronCutout().length,12)
assert.equal(parts('Leaf chord').length,4)
assert.ok(pit.depth>flipPanel.thickness)
assert.ok(Math.hypot(flipPanel.height,flipPanel.thickness)<flipPanel.height+pit.gap)
near(pit.edge,flipPanel.axis+flipPanel.height)
const checkLines=()=>{
  for(const line of [...screenLines,...cradleLines]){
    assert.ok(line.scale.y>0)
    near(line.position.y+line.scale.y,gridY-.05)
  }
  for(const [i,wall] of walls.entries()){
    const top=wall.position.y+ribbonHeight*wall.scale.y/2
    near(wallLimits.y,top)
    near(wallLimits.x,wall.position.y-ribbonHeight*wall.scale.y/2)
    assert.ok(top<=gridY-1&&wall.scale.y>0)
    near(top,screenLines[i].position.y+.07)
    near(wall.position.z,(i%2===0?deck.depth/2:deck.width/2)+flipPanel.thickness)
  }
}
for(const [id,at] of [[0,4],[0,62],[0,337],[1,150],[2,18],[8,0],[10,72],[35,123]]){
  stage.set(look(id,at))
  checkLines()
  for(const wall of walls){
    near(wall.scale.y,1)
    near(wall.position.y-ribbonHeight/2,deck.y+flipPanel.height)
  }
}
for(const [id,at] of [[2,65],[8,127],[8,228],[8,250],[8,268],[9,8]]){
  stage.set(look(id,at))
  checkLines()
  for(const wall of walls){
    near(wall.scale.y,1)
    const slot=wall.position.y-ribbonHeight/2-deck.y-flipPanel.height
    assert.ok(slot>4.9&&slot<5.2)
  }
}
for(const [sec,gap] of [[0,0],[22.1,1.125],[43,2.25],[84,2.25],[174,2.25],[183.9,1.90],
  [194.9,1.55],[218.6,1.55],[278,1.55],[287,1.55],[291.8,0],[63.2,2.25]]){
  const q=look(31,sec)
  stage.set(q)
  scene.updateMatrixWorld()
  checkLines()
  near(wallGap.value,gap)
  if(q.gap===1)near(wallLimits.x,deck.y+flipPanel.height+5.05-2.25)
  for(const wall of walls){
    const lower=wall.getObjectByName('Lower LED bay'),upper=wall.getObjectByName('Upper LED bay')
    const edge=(bay,sign)=>bay.localToWorld(new T.Vector3(0,sign*ribbonHeight/4,0)).y
    near(edge(lower,-1),wallLimits.x)
    near(edge(upper,1),wallLimits.y)
    near(edge(upper,-1)-edge(lower,1),gap)
    for(const bay of [lower,upper])near(edge(bay,1)-edge(bay,-1),ribbonHeight/2)
  }
}
// Both physical rows travel together across a track boundary. Seek
// backwards from a different show cue to test the same physical edges.
for(const [id,t,gap] of [[18,271,0],[18,304.5,5.35],[18,350,10.7],[18,365.8,10.7],
  [19,0,10.7],[19,220,null],[19,242,5.35],[19,264,0],[34,220,3.34],[34,343,1.67],
  [34,350,0],[19,242,5.35],[18,350,10.7],[18,271,0]]){
  const q=look(id,t)
  stage.set(q)
  scene.updateMatrixWorld()
  checkLines()
  if(gap===null){
    // The descending bottom row stops just above the hinge.
    near(wallLimits.x,deck.y+flipPanel.height)
    assert.ok(wallGap.value>8.9&&wallGap.value<9)
  }else near(wallGap.value,gap)
  assert.ok(wallLimits.x>=deck.y+flipPanel.height-1e-6)
  for(const wall of walls){
    const edge=(name,sign)=>wall.getObjectByName(name+' LED bay').localToWorld(new T.Vector3(0,sign*ribbonHeight/4,0)).y
    near(edge('Upper',-1)-edge('Lower',1),wallGap.value)
    near(edge('Lower',-1),wallLimits.x)
    near(edge('Upper',1),wallLimits.y)
  }
}
for(const fly of [0,.05,.1,.165,.25,.37,.5,.76,1]){
  stage.set({...look(31,213),fly})
  checkLines()
  assert.ok(wallLimits.x>=deck.y+flipPanel.height-1e-6)
  assert.ok(wallGap.value>=0&&wallGap.value<=1.55+1e-6)
}
for(let step=0;step<=100;step++){
  const flip=step/100
  stage.set({...look(8,127),flip,fly:1-flip,platform:flip})
  scene.updateMatrixWorld()
  checkLines()
  for(const [i,hinge] of hinges.entries()){
    const [face,back]=hinge.children
    const {height:h,thickness:d}=flipPanel
    const toe=y=>back.localToWorld(new T.Vector3(0,y,0))
    const foot=toe(-h/2),tip=toe(h/2)
    const out=new T.Vector3(Math.sin(i*Math.PI/2),0,Math.cos(i*Math.PI/2))
    const normal=face.getWorldDirection(new T.Vector3())
    const axis=i%2?deck.width/2:deck.depth/2
    const tilt=(1-flip)*Math.PI/2
    near(face.geometry.parameters.width,i%2?deck.depth:flipPanel.width)
    near(foot.y,deck.y)
    near(foot.dot(out),axis)
    near(tip.distanceTo(foot),h)
    near(tip.dot(out),axis+h*Math.sin(tilt))
    near(tip.y,deck.y+h*Math.cos(tilt))
    near(normal.y,-Math.sin(tilt))
    near(normal.dot(out),Math.cos(tilt))
    near(face.localToWorld(new T.Vector3(0,h/2,0)).distanceTo(tip),d)
    assert.equal(face.material.side,T.FrontSide)
    assert.equal(back.material.side,T.BackSide)
    if(step===0){
      near(tip.y,deck.y)
      if(i%2===0)near(tip.dot(out),pit.edge)
      assert.equal(back.material.uniforms.floorBlend.value,1)
    }
    if(step===100){
      near(face.localToWorld(new T.Vector3(0,h/2,0)).dot(out),walls[i].position.z)
      assert.equal(back.material.uniforms.floorBlend.value,0)
    }
    assert.ok(walls[i].position.y-ribbonHeight*walls[i].scale.y/2>=tip.y-1e-6)
    const corner=(leaf,sign,y)=>leaf.localToWorld(new T.Vector3(sign*leaf.geometry.parameters.width/2,y,0))
    const adjacent=hinges[(i+1)%4].children[1]
    near(corner(back,1,-h/2).distanceTo(corner(adjacent,-1,-h/2)),0)
    near(corner(back,1,h/2).distanceTo(corner(adjacent,-1,h/2)),Math.SQRT2*h*Math.sin(tilt))
  }
}
console.log('OK | flush apron and hinge wells | 101 angles × 4 rigid panels | fixed feet, separating corners and flush floor | 6 cable sets')
for(const [s,v] of [[0,0],[2.5,.5],[42,1],[146,1],[154,.5],[162,0],[180,0]]){
  const q=look(5,s)
  near(q.lift,v)
  stage.set(q)
  near(platform.position.y,deckHeight(v))
  near(scene.getObjectByName('Fixed LED floor').position.y,deck.y)
}
// P13. Raycast the actual 4 hinged leaves and 8 rigid bays, including
// the joins. A high trim should reveal the figure from the stands, but
// still mask the feet in the pit and the head during the final squeeze.
{
  const ray=new T.Raycaster()
  ray.layers.enableAll()
  const litFaces=hinges.map(h=>h.children[0]).concat(walls.flatMap(w=>w.children.map(b=>b.children[0])))
  assert.equal(litFaces.length,12)
  const visible=(seat,y,z=0)=>{
    const [,angle,radius,h]=cameras[seat]
    const eye=new T.Vector3(radius*Math.sin(angle),h,radius*Math.cos(angle))
    const target=new T.Vector3(0,platform.position.y+y,z)
    ray.far=eye.distanceTo(target)
    ray.set(eye,target.sub(eye).normalize())
    return !ray.intersectObjects(litFaces,false).length
  }
  const at=(s,overrides={})=>{
    const q={...look(12,s),...overrides}
    stage.set(q)
    scene.updateMatrixWorld()
    checkLines()
    near(platform.position.y,deckHeight(q.lift,true))
    near(q.spin,.5)
    for(const [i,w] of walls.entries()){
      const edge=(name,d)=>w.getObjectByName(name+' LED bay').localToWorld(new T.Vector3(0,d*ribbonHeight/4,0)).y
      const lip=hinges[i].children[0].localToWorld(new T.Vector3(0,flipPanel.height/2,0)).y
      near(lip,deck.y+flipPanel.height)
      near(edge('Lower',-1),wallLimits.x)
      near(edge('Upper',1),wallLimits.y)
      near(edge('Upper',-1)-edge('Lower',1),wallGap.value)
      for(const name of ['Upper','Lower'])near(edge(name,1)-edge(name,-1),ribbonHeight/2)
      assert.ok(edge('Lower',-1)>=lip-1e-6)
    }
    return wallLimits.x-deck.y-flipPanel.height
  }
  near(at(0),0)
  near(platform.position.y,deck.y)
  near(at(20),1.61,.05)
  assert.ok(visible(0,-.083,deck.half))
  assert.ok(!visible(0,1.7))
  const first=platform.position.y
  at(30)
  assert.ok(platform.position.y>first+.85&&platform.position.y<deckHeight(1,true)-.4)
  assert.ok(visible(0,-.083,deck.half)&&!visible(0,0))
  at(38)
  assert.ok(visible(0,0,deck.half)&&!visible(0,0))
  at(42)
  assert.ok(visible(0,0)&&!visible(0,1.7))
  at(55)
  assert.ok(visible(0,1.7))
  for(const s of [66,106,197,208]){
    near(at(s),6.22)
    near(wallGap.value,0)
    for(const seat of [0,2,3,4,6,7,11]){
      for(const y of [.03,.95,1.81])assert.ok(visible(seat,y),cameras[seat][0]+' at '+s+' height '+y)
    }
    assert.ok(!visible(1,.03)&&visible(1,1.7))
  }
  at(222)
  near(wallGap.value,.4275)
  near(at(246.68),2.9935)
  assert.ok(!visible(0,1.7))
  near(at(273),0)
  near(platform.position.y,deck.y)
  // The base must pass light through all four upright leaves during
  // the coda. A manual fold should still reveal an opaque LED floor.
  const checkMesh=(wall,leaf=wall)=>{
    for(const [i,hinge] of hinges.entries()){
      const [front,back]=hinge.children
      const mesh=hinge.getObjectByName('Hinged LED mesh')
      assert.equal(mesh.visible,leaf>0)
      assert.equal(front.visible,leaf===0)
      assert.equal(back.visible,leaf===0)
      assert.equal(mesh.material.side,T.DoubleSide)
      assert.equal(mesh.geometry,front.geometry)
      near(mesh.material.uniforms.meshPass.value,leaf)
      for(const bay of walls[i].children)near(bay.children[0].material.uniforms.meshPass.value,wall)
    }
  }
  const tail=look(12,282.9),pass=tail.effect.transmission
  for(const s of [13,68,245.2,265.8,282.9,283.1,282.9]){
    at(s)
    checkMesh(look(12,s).effect.transmission)
  }
  stage.set({...tail,flip:.95})
  checkMesh(pass,pass*.5)
  stage.set({...tail,flip:0})
  checkMesh(pass,0)
  for(const hinge of hinges)near(hinge.children[1].material.uniforms.floorBlend.value,1)
  stage.set(tail)
  checkMesh(pass)
  stage.set(look(13,6))
  checkMesh(0)
  const arms=scene.getObjectByName('Scissor links'),link=new T.Matrix4()
  for(const lift of [1,.45,.003,0,.35,1]){
    at(108,{lift})
    assert.equal(arms.parent.visible,lift>0)
    assert.equal(visible(0,1.7),lift>.3)
    if(!lift)continue
    assert.equal(arms.count,64)
    for(let i=0;i<arms.count;i++){
      arms.getMatrixAt(i,link)
      near(new T.Vector3().setFromMatrixColumn(link,0).length(),2.42)
    }
  }
  stage.set(look(5,42))
  near(platform.position.y,deckHeight(1))
  assert.equal(arms.count,16)
  assert.ok(!scene.getObjectByName('方台沿灯').visible)
  near(at(106),6.22)
  assert.ok(visible(0,1.7)&&scene.getObjectByName('方台沿灯').visible)
}
console.log('OK | 背过手 · moving insert, 12 physical LED panels, 8 audience sightlines, manual travel and seek')
// Rule out a permanent round riser or a row of bars in the open centre.
// P20 has a removable, three-step prop contained within the square lift.
// The supports for the two flown side platforms start outside this region.
const matrix=new T.Matrix4(),bounds=new T.Box3(),size=new T.Vector3(),center=new T.Vector3()
for(const [w,d,half] of [[deck.width,deck.depth,deck.half],[deck.width+10.2,deck.depth+10.2,deck.half],[deck.half*2,deck.half*2,hatchHalf]]){
  const panels=aroundOpening(w,d,0,.6,half)
  near(panels.reduce((sum,[x,,z,a,,b])=>{
    assert.ok(Math.max(Math.abs(x)-a/2,Math.abs(z)-b/2)>=half-1e-6)
    return sum+a*b
  },0),w*d-4*half**2)
}
for(const part of tracks){
  stage.set(look(part.id,part.duration*.46))
  assert.equal(scene.getObjectByName('Star sphere').visible,part.scene==='stars')
  scene.updateMatrixWorld()
  const saddle=scene.getObjectByName('骆驼 / 兽冠')
  assert.equal(!!saddle?.visible,part.id===19)
  const well=scene.getObjectByName('骆驼 / 升降井')
  assert.equal(!!well?.visible,part.id===19)
  let discs=0
  scene.traverseVisible(o=>{
    const cylinder=o.geometry?.type==='CylinderGeometry'
    if(cylinder&&!o.isInstancedMesh){
      const {radiusBottom,radiusTop,height}=o.geometry.parameters
      if(saddle&&o.parent===saddle){
        assert.equal(part.id,19)
        assert.equal(saddle.parent,platform)
        near(radiusTop,1.62+.247*discs)
        near(radiusBottom,radiusTop+.018)
        near(height,.095)
        near(o.position.y,-.049-.095*discs)
        bounds.setFromObject(o)
        assert.ok(bounds.min.y>=platform.position.y-.002&&bounds.max.y<=platform.position.y+.286)
        assert.ok(bounds.max.x<deck.half&&bounds.min.x>-deck.half&&bounds.max.z<deck.half&&bounds.min.z>-deck.half)
        discs++
      }else if(o.name==='骆驼 / 内壁'){
        assert.equal(part.id,19)
        assert.equal(o.parent,well)
        assert.equal(well.parent,platform)
        assert.equal(o.geometry.parameters.openEnded,true)
        near(radiusTop,2.175);near(radiusBottom,radiusTop);near(height,3.67)
        near(o.position.y+height/2,-.046)
        assert.ok(radiusTop>2.132&&radiusTop<hatchHalf)
      }else assert.ok(radiusBottom<1,'Large central cylinder')
    }
    if(o.geometry?.type==='TorusGeometry')assert.ok(o.geometry.parameters.radius<8,'Overhead circular truss')
    if(!o.isInstancedMesh)return
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,matrix)
      bounds.copy(o.geometry.boundingBox).applyMatrix4(matrix.premultiply(o.matrixWorld))
      if(cylinder){
        // A unit cylinder may supply both a spool and a 5 cm wrist cuff.
        // Measure the radial axes after each instance's scale and rotation.
        const radial=Math.max(size.setFromMatrixColumn(matrix,0).length(),size.setFromMatrixColumn(matrix,2).length())
        assert.ok(radial*Math.max(o.geometry.parameters.radiusBottom,o.geometry.parameters.radiusTop)<1,'Large central cylinder '+o.name)
      }
      bounds.getSize(size);bounds.getCenter(center)
      if(Math.abs(center.x)<15&&Math.abs(center.z)<14&&center.y>deck.y&&center.y<30){
        assert.ok(size.x>.45||size.z>.45||size.y<3.5,'Bar in centre at '+part.name)
      }
    }
  })
  assert.equal(discs,part.id===19?3:0)
}
for(const [i,t,shown] of [[19,45,true],[19,373,false],[19,292,true],[17,145,false],[19,2,false],[37,120,false]]){
  stage.set(i===37?cityAt(t):look(i,t))
  assert.equal(scene.getObjectByName('骆驼 / 兽冠').visible,shown)
  assert.equal(stage.double.body.getObjectByName('骆驼 / 沙色披布').visible,shown)
  if(i===19)assert.equal(stage.mic.visible,false)
}
{
  const root=scene.getObjectByName('骆驼 / 升降井'),rock=scene.getObjectByName('骆驼 / 兽冠')
  const leaves=parts('骆驼 / 滑盖')
  const bed=scene.getObjectByName('Lift bed'),cover=scene.getObjectByName('Lift bed cover')
  assert.equal(leaves.length,2)
  const deckRay=new T.Raycaster()
  const hit=(x,z)=>{
    const panels=[]
    platform.traverseVisible(o=>{if(o.isMesh&&o.material.defines?.DECK)panels.push(o)})
    deckRay.set(new T.Vector3(x,deck.y+6,z),new T.Vector3(0,-1,0))
    return deckRay.intersectObjects(panels,false)[0]?.point.y
  }
  for(const s of [3,4.525,5.54,8.72,369,371.875,373,371.875,8.72,4.525,3]){
    stage.set(look(19,s))
    scene.updateMatrixWorld()
    assert.equal(root.visible,s>4&&s<372.4)
    if(root.visible){
      assert.equal(hit(0,0),undefined)
      assert.equal(leaves[0].visible,s<5.05||s>371.35)
      if(leaves[0].visible){
        near(leaves[0].position.x,-hatchHalf)
        near(leaves[1].position.x,hatchHalf)
        assert.ok(hit(1.8,0)<deck.y)
        assert.ok(new T.Box3().setFromObject(rock).max.y<deck.y-.1)
      }else assert.equal(hit(1.8,0),undefined)
    }else near(hit(0,0),deck.y)
    near(hit(3.2,.5),deck.y)
  }
  for(const s of [18.27,20.76,26,42.2,48.6]){
    stage.set(look(35,s));scene.updateMatrixWorld()
    assert.ok(!bed.visible&&!cover.visible&&!root.visible)
    for(const x of [-4,-1,0,1,4])near(hit(x,2),platform.position.y)
  }
  stage.set({...look(19,32),lift:1})
  assert.ok(root.visible&&bed.visible&&!cover.visible)
  stage.set(look(5,42))
  assert.ok(!root.visible&&bed.visible&&cover.visible)
}
console.log('OK | continuous LED floor | square lift and return | 36 open centre checks')
{
  const cue=t=>look(17,t)
  const dark=cue(154.78),white=cue(155.79),burst=cue(156.87),solo=cue(201.11),cool=cue(218.78)
  assert.ok(leadIn<153&&hitTime>155.7&&hitTime<155.8)
  assert.equal(dark.diamond.flash,0)
  assert.equal(dark.diamond.paper,0)
  assert.equal(dark.diamond.deckDots,0)
  assert.ok(dark.power<.02&&dark.diamond.question>.99)
  assert.equal(white.diamond.flash,1)
  assert.equal(burst.diamond.flash,0)
  assert.ok(burst.diamond.deckDots>.8&&burst.diamond.paper===1)
  assert.ok(burst.beamZoom>.22)
  assert.equal(portraitCue(burst).text,'满地粉钻')
  assert.equal(portraitCue(cue(61)).performer,1)
  assert.equal(portraitCue(solo).edge,1)
  assert.equal(solo.diamond.slant,1)
  assert.equal(cue(188.78).diamond.slant,0)
  assert.equal(cool.diamond.slant,0)
  assert.equal(cool.diamond.cool,1)
  assert.equal(cool.diamond.deckDots,0)
  assert.equal(portraitCue(cue(252)).blackout,0)
  const paper=parts('Red foil shower')[0],mist=parts('Apron haze')[0]
  assert.ok(paper.geometry.instanceCount>10000)
  const streamers=parts('Stadium streamers')[0]
  const stadium=parts('Stadium confetti')[0]
  for(const net of [streamers,stadium]){
    assert.ok(net.layers.isEnabled(1)&&!net.layers.isEnabled(2))
    const {land,start,apex}=net.geometry.attributes
    const seen=new Set()
    for(let i=0;i<land.count;i++){
      const y=land.getY(i)
      seen.add([Math.sign(land.getX(i)),Math.sign(land.getZ(i)),y<1?0:y<16?1:2].join('/'))
      assert.ok(start.getW(i)>0&&land.getW(i)>0&&apex.getX(i)>y)
      assert.ok(apex.getX(i)<=40.5)
    }
    assert.equal(seen.size,12)
  }
  assert.equal(streamers.geometry.instanceCount+stadium.geometry.instanceCount,104320)
  assert.ok(paper.layers.isEnabled(2)&&!mist.layers.isEnabled(2))
  for(const s of [157,150,201,154.78,161,201,157,248,153,249.5]){
    const q=cue(s)
    stage.set(q)
    assert.equal(q.platform,1)
    assert.equal(q.fly,.5)
    assert.equal(q.flip,0)
    assert.equal(q.spray,0)
    assert.equal(paper.visible,s>hitTime&&s<249.4)
    assert.equal(stage.double.body.visible,s<249.1)
    checkLines()
  }
  assert.deepEqual(cue(156.87),burst)
  stage.set(look(18,3))
  assert.ok(!mist.visible&&!paper.visible&&!stage.double.body.visible)
  desk.lock('flip',1,0);desk.lock('platform',0,1)
  const manual=desk.frame(tracks[17].start+157,2)
  assert.ok(manual.flip>.99&&manual.platform<.01)
  desk.clear()
  console.log('OK | Pink Diamond: call, white hit, red foil, portrait, interlude, dropout, manual controls and repeated seeks')
}
// A tower has one face toward each neighbouring stand. Verify the normal
// against the line of sight and check all camera paths near the steel.
assert.equal(towers.length,4)
{
  const edges=[],shadows=[],displays=[],braces=[]
  buildTowers({edges,shadows,face(...info){displays.push(info)},rail(a,b,d){braces.push([a,b,d])},
    box(x,y,z,w,h,d,c,yaw,batch,tilt=0){
      assert.ok([x,y,z,w,h,d,c,yaw,tilt].every(Number.isFinite)&&w>0&&h>0&&d>0)
      if(batch)batch.push({x,y,z,w,h,yaw,tilt})
    }})
  assert.equal(shadows.length,4)
  assert.equal(displays.length,8)
  assert.equal(edges.length,16)
  for(const {faces} of towers)for(const {origin,angle,side,normal:[nx,nz]} of faces){
    const [x,y,z]=origin
    assert.ok(displays.some(([p,a,s])=>p===origin&&a===angle&&s===side))
    const local=([a,b,c])=>[(a-x)*nz-(c-z)*nx,b-y,(a-x)*nx+(c-z)*nz]
    const pair=edges.filter(e=>e.yaw===angle&&Math.hypot(e.x-x,e.z-z)<tower.width)
    assert.equal(pair.length,2)
    let balance=0
    for(const e of pair){
      const [across,up,out]=local([e.x,e.y,e.z])
      balance+=across
      near(up,0)
      assert.ok(Math.abs(across)-e.w/2>=tower.width/2&&out>0&&out<.15)
      assert.ok(e.h<=tower.height&&e.h>tower.height-.1)
    }
    near(balance,0)
    // Clip each support segment to the active Y interval and inspect both ends.
    for(const [a,b,d] of braces){
      let [u,v]=[local(a),local(b)]
      if(Math.abs(u[0])>18||Math.abs(u[2])>12)continue
      if(u[1]>v[1])[u,v]=[v,u]
      const dy=v[1]-u[1]
      const half=(tower.height+d)/2
      if(u[1]>half||v[1]<-half)continue
      for(const s of dy?[Math.max(0,(-half-u[1])/dy),Math.min(1,(half-u[1])/dy)]:[0,1]){
        const depth=u[2]+s*(v[2]-u[2])
        assert.ok(depth+d*.5<0,'Brace enters active tower display')
      }
    }
  }
  const [,start,r,h,fov]=cameras[towerCamera],corner=towers.find(t=>t.sx===1&&t.sz===1)
  const cam=new T.PerspectiveCamera(fov,16/9,.24,660)
  for(let i=0;i<360;i++){
    const lens=towerView(start+Math.PI*i/180,r,h,fov)
    cam.position.set(lens.x,lens.y,lens.z)
    cam.lookAt(corner.x,lens.aim,corner.z)
    cam.fov=lens.fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()
    for(const top of [0,1])for(const sx of [-1,1])for(const sz of [-1,1]){
      const p=corner.at(sx*(tower.width/2+(top?.19:.74)),top*(tower.base+tower.height+.12),
        sz*(tower.gap+(top?.08:1.04)))
      const v=new T.Vector3(...p).project(cam)
      assert.ok(Math.abs(v.y)<.99&&Math.abs(v.x)<.99&&v.z<1,'Clipped P orbit at '+i+'° '+v.y)
    }
  }
  const cue=(i,t)=>portraitCue(look(i,t))
  assert.equal(cue(0,4).edge,1)
  assert.equal(cue(0,8.5).edge,0)
  assert.equal(cue(0,61).text,'情到深处')
  assert.equal(cue(0,61).ink,1)
  assert.equal(cue(0,70).text.split('|').length,2)
  assert.equal(cue(0,100).text,'')
  assert.equal(cue(2,69).red,1)
  assert.equal(cue(2,120).edge,0)
  assert.equal(cue(8,246).feed,0)
  assert.equal(cue(8,246).blackout,1)
  for(const [id,t] of [[9,153],[17,201],[26,67]])assert.equal(cue(id,t).feed,1)
  for(const k of ['edge','feed','ink','blackout'])assert.equal(cue(35,110)[k],0)
  for(const [id,t] of [[0,8.5],[0,61],[0,68],[2,69],[8,246],[9,153],[17,201],[35,123]]){
    const reference=cue(id,t)
    cue(35,67);cue(0,11)
    for(const flip of [0,.5,1]){
      assert.deepEqual(portraitCue({...look(id,t),flip,fly:1-flip,wall:flip}),reference)
    }
  }
  console.log('OK | 8 clear displays, 16 directional rails | full 360° P orbit | independent portrait cues and seeks')
}
assert.equal(rigCount*3,840)
assert.equal(profiles,120)
{
  const lamps=new T.Scene(),rig=[]
  const check=(...p)=>assert.ok(p.flat().every(Number.isFinite))
  const helpers={rail:check,strip:check,box:(x,y,z,w,h,d,c,yaw=0,list,tilt=0)=>{
    check(x,y,z,w,h,d,c,yaw,tilt)
    assert.ok(w>0&&h>0&&d>0&&y<=canopy.height)
  },glow:check,loop:(path,y,r,c)=>check(...path,y,r,c)}
  buildRoofSteel(helpers,rig)
  buildSupports(helpers)
  const rim=buildApron(lamps,helpers)
  assert.equal(rim.length,rigCount)
  assert.equal(rig.length,rigCount*3+profiles)
  assert.deepEqual(rig.find(r=>r[5]===0&&r[6]===36).slice(0,3),[closeUpBar[0],lampY[0],closeUpBar[1]])
  for(const [layer,count] of [rigCount,rigCount,rigCount,profiles].entries()){
    const row=rig.filter(p=>p[5]===layer)
    assert.equal(row.length,count)
    const shape=layer?canopy:apron
    const offset=[-.52,.22,.22,-4.5][layer]
    for(const [index,[x,y,z,nx,nz,,i,n]] of row.entries()){
      near(y,lampY[layer]);near(Math.hypot(nx,nz),1)
      assert.equal(index,i);assert.equal(n,count)
      const dx=Math.abs(x)-shape.width/2+shape.radius,dz=Math.abs(z)-shape.depth/2+shape.radius
      near(Math.hypot(Math.max(0,dx),Math.max(0,dz)),shape.radius+offset)
      near(nx,Math.sign(x)*Math.max(0,dx)/(shape.radius+offset))
      near(nz,Math.sign(z)*Math.max(0,dz)/(shape.radius+offset))
      if(layer<3){
        const [a,,b]=row[(i+1)%count],pitch=Math.hypot(x-a,z-b)
        assert.ok(pitch>.95&&pitch<1.02,'Bar overlap or gap at '+i)
      }
    }
  }
  const heads=expandHeads(rig)
  assert.equal(heads.length,4200)
  for(const [j,[x,y,z,nx,nz,layer,i,count]] of rig.slice(0,840).entries()){
    const bar=heads.slice(j*5,j*5+5)
    assert.deepEqual(bar.map(head=>head[8]),[-2,-1,0,1,2])
    for(const [a,b,c,u,v,ring,id,n,k] of bar){
      assert.deepEqual([b,u,v,ring,id,n],[y,nx,nz,layer,i,count])
      assert.ok(Math.abs((a-x)*nx+(c-z)*nz)<1e-6)
      assert.ok(Math.abs((a-x)*nz-(c-z)*nx-k*tb5.pitch)<1e-6)
    }
  }
  lightingRig(lamps,{},rig)
  const passes=lamps.children.filter(m=>m.geometry.instanceCount===4320)
  assert.equal(passes.length,2)
  for(const attr of ['anchor','outward','slot']){
    const [lens,shaft]=passes.map(m=>m.geometry.getAttribute(attr))
    assert.equal(lens.count,4320)
    assert.deepEqual(lens.array,shaft.array)
  }
  const pools=lamps.children.filter(m=>m.material.transparent&&m.geometry.instanceCount===120)
  assert.equal(pools.length,1)
  console.log('OK | 4200 independent TB 5 IP heads and 120 profiles | matched lens and beam anchors | 3°–30° zoom')
}
let clearanceCases=0
for(const {x,z,sx,sz,faces,at} of towers){
  const facing=faces.map(({normal:[u,v],angle,origin})=>{
    assert.ok(Math.abs(Math.sin(angle)-u)<.00001 && Math.abs(Math.cos(angle)-v)<.00001)
    assert.ok((origin[0]-x)*u+(origin[2]-z)*v>1)
    return [[sx*116,0],[0,sz*86]].map(([a,b])=>((a-x)*u+(b-z)*v)/Math.hypot(a-x,b-z))
  })
  assert.ok(facing.some(([a,b])=>a>.9&&b<-.9))
  assert.ok(facing.some(([a,b])=>a<-.9&&b>.9))
  for(let i=-8;i<=8;i++){
    for(let j=-4;j<=4;j++){
      const [a,,b]=at((tower.width/2+1)*i/8,0,(tower.gap+.61)*j/4)
      assert.ok(cameraClearance(Math.atan2(a,b),Math.hypot(a,b))>tower.height+tower.base+1)
      clearanceCases++
    }
  }
}
for(let i=0;i<3600;i++){
  const a=i*Math.PI/1800
  const y=cameraClearance(a,85)
  assert.ok(Number.isFinite(y)&&y>=0)
  assert.ok(Math.abs(y-cameraClearance(a+.001,85))<.4)
}
console.log('OK | 4 towers | 8 face directions | '+clearanceCases+' camera clearances | 840 effect bars | 120 profiles')
import {formation} from '../game/formation.js'
import {roof,membraneY,lettering,eaves,marquees,footlights} from '../game/roof.js'
import {inscription} from '../game/lettering.js'
assert.equal(new Set(inscription.map(s=>s[0])).size,4)
assert.equal(inscription.reduce((n,g)=>n+g.length-2,0),5)
assert.equal(eaves.length,4)
for(const [i,{at,yaw}] of eaves.entries()){
  const [x,,z]=at(0,gridY-1.14)
  assert.ok(x*Math.sin(yaw)+z*Math.cos(yaw)>24)
  assert.equal(marquees.filter(m=>m.side===i).length,i%2?12:20)
}
const relief=lettering(),p=relief.attributes.position
near(membraneY(0,0)-membraneY(0,roof.halfDepth),canopy.rise)
relief.computeBoundingBox()
near(relief.boundingBox.max.y,canopy.height,.0001)
console.log('OK | 93 x 53 m | actual top of lettering',relief.boundingBox.max.y,'m')
for(let j=0;j<p.count;j++){
  const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
  assert.ok(Math.abs(x)<roof.halfWidth && Math.abs(z)<roof.halfDepth)
  assert.ok(y>membraneY(x,z)+.05 && y<membraneY(x,z)+.47)
}
console.log('OK | 4 raised letters | '+(p.count/3)+' triangles | 4 marquees | 64 edge clusters')
const dots=formation()
assert.ok(dots.length>700&&dots.some(([,y,crest])=>y>95&&crest))
for(const [i,[a,b]] of dots.entries()){
  assert.ok(Math.abs(a)<26&&b>55&&b<101)
  for(let k=0;k<i;k++)assert.ok(Math.hypot(a-dots[k][0],b-dots[k][1])>.419)
}
assert.equal(footlights.length,106)
for(const {center:[x,y,z],yaw} of footlights){
  const r=Math.hypot(Math.max(Math.abs(x)-38.9,0),Math.max(Math.abs(z)-18.9,0))
  assert.ok(Math.abs(r-7.85)<.001&&Math.abs(y-apron.y-.011)<.001)
  assert.ok(x*Math.sin(yaw)+z*Math.cos(yaw)>26)
}
assert.equal(sample(0).flip,1)
assert.equal(sample(4).hold,1)
assert.equal(sample(8.5).flare,1)
assert.equal(sample(13).hold,0)
for(const {start} of tracks.slice(1)){
  assert.equal(sample(start+4).hold,0)
  assert.equal(sample(start+8.5).flare,0)
}
console.log('OK | '+dots.length+' formation points | 106 apron clusters | opening transitions')
const index=readFileSync(new URL('../game/index.html',import.meta.url),'utf8')
assert.doesNotMatch(index,/<(video|iframe|webview|embed)\b/i)
assert.doesNotMatch(index,/https?:\/\//)
const media=new URL('../game/media/',import.meta.url)
// Match the 8:5 web title even before a media pack has been imported.
const titleArt=readFileSync(new URL('title.webp',media))
assert.equal(titleArt.toString('ascii',12,16),'VP8L')
const dimensions=titleArt.readUInt32LE(21)
assert.deepEqual([(dimensions&0x3fff)+1,((dimensions>>>14)&0x3fff)+1],[1600,1000])
assert.match(index,/<h1><img src="media\/title\.webp"[^>]*alt="万兽之王"/)
assert.match(index,/<div id="boot"[^>]*>\s*<img src="media\/title\.webp"/)
assert.match(index,/<script type="module" src="boot\.js">/)
assert.match(index,/id="bootProgress"[^>]*role="progressbar"[^>]*aria-valuemax="100"[^>]*aria-valuenow="0"/)
assert.match(index,/id="bootPhase" role="status"/)
assert.match(index,/id="bootRetry" hidden/)
const desktopMain=readFileSync(new URL('../game/main.cjs',import.meta.url),'utf8')
assert.match(desktopMain,/win\.maximize\(\)\s+await win\.loadFile\(file\)/,'Maximize before painting the splash')
const homeActions=index.split('<div class="actions">')[1].split('</div>')[0]
assert.deepEqual([...homeActions.matchAll(/data-do="([^"]+)"/g)].slice(0,2).map(m=>m[1]),['enter','pack'])
assert.match(homeActions,/id="packButton"[^>]*aria-controls="pack"[^>]*>\s*<span><b id="packLabel">导入资源包<\/b><small id="packHint">/)
assert.match(index,/<dialog id="pack"[^>]*>[\s\S]*?id="packGo"[\s\S]*?id="packLink"/)
assert.deepEqual(readdirSync(media).filter(name=>!name.endsWith('.webp')).sort(),
  ['appreciation.png','douyin.png','wechat.png'])
for(const [view,label,code] of [['support','请作者喝杯咖啡','appreciation'],['suggest','提建议','wechat']]){
  const button=index.split('<header>')[1].split('</header>')[0].match(new RegExp('<button [^>]*data-do="'+view+'"[^>]*>[^<]*</button>'))?.[0]
  assert.ok(button?.includes('aria-controls="creator"')&&button.includes(label)&&!button.includes('class="start"'),view)
  const panel=index.split('data-author-view="'+view+'"')[1]?.split('</section>')[0]
  assert.ok(panel?.includes('id="'+view+'Title"')&&panel.includes('id="'+view+'Note"'),view)
  assert.deepEqual([...panel.matchAll(/<img src="([^"]+)"/g)].map(m=>m[1]),['media/'+code+'.png'])
  assert.doesNotMatch(panel,/<(?:form|input|textarea)\b/)
}
for(let i=0;i<6288;i++){
  const frame=wallFrame(i/24)
  assert.equal(frame.page*120+frame.y/wallHeight*10+frame.x/wallWidth,i)
  assert.equal(frame.tick,i)
}
assert.equal(wallFrame(262),null)
assert.equal(wallFrame(-1),null)
console.log('OK | 6288 LED frames at 24 Hz | 4 quadrants x 3 seating heights | 104320 audience pieces')
for(const [,key] of index.matchAll(/data-icon="([^"]+)"/g))assert.ok(!icon(key).includes('undefined'),key+' icon missing')
for(const file of ['index.html','style.css','app.js','desk.js','show.js']){
  assert.doesNotMatch(readFileSync(new URL('../game/'+file,import.meta.url),'utf8'),/挑战|游戏|计分|连击|challenge|#timing|#points|score/i,file)
}
console.log('OK | 36 parts | 46881 show samples | 9 faders | 4 actions | mocked sync, seek and fallback | local visuals')
