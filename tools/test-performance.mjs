import assert from 'node:assert/strict'
import {Color,Vector3,Vector4,Group,Matrix4} from '../game/lib/three.module.min.js'
import {tracks,sample} from '../game/show.js'
import {cityAt,luocheng} from '../game/luocheng.js'
import {accents} from '../game/audio-accents.js'
import {houseTracks} from '../game/house-light-data.js'
import {readHouse,syncHouse} from '../game/house-light.js'
import {houseCues,houseCueAt} from '../game/house-cues.js'
import {recorded} from '../game/screen-times.js'
import {screenTracks} from '../game/screen-tracks.js'
import {outfitFor} from '../game/wardrobe.js'
import {Desk} from '../game/desk.js'
import {deckDrop,dropHeight} from '../game/curtain-cue.js'
import {castViews} from '../game/concert-cues.js'
import {directedShot} from '../game/director.js'
import {performanceAt,gestures} from '../game/performance.js'
import {stageDouble} from '../game/diamond-standin.js'
import {bandPerformance,playerAt,drumHits,drumTip,rackToms,kitMount} from '../game/band.js'
import {puppetAt} from '../game/bow.js'
import {duneChange,duneEnd} from '../game/dune-cue.js'
import {duneSeat} from '../game/dune-seat.js'

const frame=(id,t)=>id===37?cityAt(t):sample(tracks[id].start+t)
const close=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b)
const parts=[...tracks,luocheng],modes=new Set()
const u={trims:{color:new Color()},sides:{color:new Color()}}
for(const key of ['houseRun','houseFocus','houseRoof','houseRail','houseSeats'])u[key]={value:new Vector4()}
for(const key of ['bowlTint','rigTint','houseDye'])u[key]={value:new Color()}
const scratch=new Float32Array(12)
const sync=(q,gate=1)=>{
  u.trims.color.setRGB(.21,.08,.11)
  u.sides.color.setScalar(0)
  u.bowlTint.value.setScalar(1)
  u.rigTint.value.setScalar(.16)
  syncHouse(u,q,gate,scratch)
  assert.ok(Math.max(...u.trims.color.toArray())<=.2100001)
  assert.equal(u.sides.color.getHex(),0,'never reopen black strips')
  return [...u.houseRun.value.toArray(),...u.houseDye.value.toArray(),...u.houseFocus.value.toArray()]
}
assert.equal(parts.length,37)
assert.equal(houseTracks.length,parts.length)
let readings=0,valid=0,changes=0,attacks=0
for(const [n,{id,duration}] of parts.entries()){
  const take=atob(houseTracks[n]),ticks=take.length/11
  const name=(id===37?'luo':String(id+1).padStart(2,'0'))+'-venue@0.mp4'
  assert.ok(Number.isInteger(ticks))
  close(ticks/4,recorded[name][1],.26)
  for(let i=0;i<ticks;i++){
    readHouse(id,(i+.5)/4,scratch)
    assert.ok(scratch.every(v=>v>=0&&v<=1))
    readings++
    if(take.charCodeAt(11*i+9)||take.charCodeAt(11*i+10))valid++
  }
  const plan=houseCues[id]
  let last=-1
  for(const t of plan.slice(5)){
    const cue=houseCueAt(id,t)
    assert.equal(cue.age,0)
    assert.ok(t>=last&&t+plan[4]*3.96<duration)
    assert.ok(cue.strength>0&&cue.strength<=1)
    assert.ok(cue.mode>=0&&cue.mode<=8)
    if(cue.mode===8)assert.equal(id,19)
    modes.add(cue.mode)
    last=t+plan[4]*3.96
    assert.equal(houseCueAt(id,last+.001),null)
    const at=frame(id,t+.72)
    const state=sync(at)
    assert.ok(state.every(Number.isFinite))
    assert.equal(sync(at,0)[3],0)
    assert.equal(sync({...at,power:0})[3],0)
    assert.deepEqual(sync(at),state)
    let peak=0
    for(let x=.04;x<3.95;x+=.18)peak=Math.max(peak,sync(frame(id,t+plan[4]*x))[3])
    assert.ok(peak>.05,'muted window '+id+' / '+t)
    if(accents[n].some(([tick])=>Math.abs(tick-t*50)<.001))attacks++
    changes++
  }
}
assert.equal(modes.size,9)
assert.equal(changes,137)
assert.equal(attacks,100)
for(const id of [1,7,13,14,20]){
  const q=frame(id,.13)
  const offEvent=sync(q)
  assert.equal(offEvent[1],10)
  assert.equal(offEvent[3],0)
  assert.equal(u.rigTint.value.r,.16)
}
assert.equal(readHouse(32,316)[11],0)
assert.equal(readHouse(32,560)[11],0)
assert.equal(readHouse(35,95)[11],0)
for(const [id,t] of [[32,923],[34,416.13],[34,467],[34,610],[35,3.4],[35,18.9]]){
  assert.equal(readHouse(id,t)[11],0)
  const state=sync(frame(id,t))
  assert.equal(state.at(-1),0)
  if(houseCueAt(id,t))assert.ok(state[3]>.1)
}
for(const id of [-1,36,38])assert.ok(readHouse(id,28).every(x=>x===0))
assert.ok(readHouse(11,262)[0]>4*readHouse(11,262)[2])
assert.ok(readHouse(5,104)[2]>5*readHouse(5,104)[0])
assert.ok(readHouse(17,156)[3]>readHouse(17,154.1)[3]+.25)
assert.equal(sync(frame(16,154.2))[3],0)
assert.ok(sync(frame(16,155.89))[3]>.1)
for(const s of [3,11,21,24,35])assert.equal(houseCueAt(17,s),null)
for(const s of [177.6,184,190,193.8])assert.equal(houseCueAt(31,s),null)
console.log('OK | Local takes',parts.length,'ticks',readings,'usable',valid,'house waves',changes,'recording attacks',attacks)

const bank=screenTracks(4096,assert.fail)
const files=Object.entries(recorded).map(([name,[size]])=>({name,size,url:'file:///'+name}))
const outfit=(id,s)=>outfitFor('',id,s,bank.wardrobeClose(id,s)).name
bank.scan(files)
for(const s of [444,444.5,444.91,447.15,447.81,449,452.7,455.89,458.44,459.16]){
  const main=bank.route('long1',34,s)
  const side=bank.route('tower1a',34,s)
  assert.equal(side.clip.file.name,'35-venue@0.mp4')
  assert.ok(!side.mirror)
  assert.equal(main.clip,side.clip)
  assert.equal(main.time,side.time)
  assert.ok(side.region[0]<.09||side.region[0]>.82)
  if(s===444.91)assert.ok(main.region[1]<.39&&main.region[1]>.32)
}
for(const [t,x] of [[1.1,362],[6.92,560],[9.28,93],[11.4,256],[14.8,384],[17.4,338],[20,306]]){
  const pan=bank.route('tower3b',35,t)
  close(640*(pan.region[0]+pan.region[2]/2),x,1)
  assert.equal(!!pan.mirror,t!==6.92)
}
assert.equal(outfit(2,85),'绯红钉珠')
bank.yexinClose=true
assert.equal(outfit(2,85),'暗金兽纹')
assert.equal(outfit(10,82),'白领红腰封')
bank.athenaClose=false
assert.equal(outfit(10,82),'玄黑肩绣')
assert.equal(outfit(11,158.97),'墨蓝金线')
assert.equal(outfit(11,159.37),'黑背心白腰封')
for(let t=163.56;t<265.54;t+=.23)assert.equal(outfit(18,t),'银甲暖砂')
assert.equal(outfit(19,318),'风沙披巾')
assert.equal(outfit(19,322),'青焰银甲')
bank.duneTake=true
assert.equal(outfit(19,310.9),'黄沙长衫')
assert.equal(outfit(19,311.54),'青焰银甲')
for(const t of [225,246,257,290,311.51,317,338,360.65]){
  const shot=bank.route('tower1a',19,t)
  assert.equal(shot.clip.file.name,'20-venue@0.mp4')
  assert.ok(shot.region[0]>.81&&shot.region[0]+shot.region[2]<1&&!shot.mirror)
  assert.ok(shot.region[2]*1920>115&&shot.region[3]*1080>170)
}
bank.duneTake=false
assert.equal(outfit(19,318),'风沙披巾')
for(const [s,close] of [[96.919,false],[96.92,true],[203.25,true],[310.919,true],[310.92,false],[203.25,true]]){
  assert.equal(bank.wardrobeClose(21,s),close)
  assert.equal(outfit(21,s),close?'粉晶礼服':'黑色雪绒')
  const look=outfitFor('',21,s,close)
  assert.equal(look.layers.includes('rose'),close)
  assert.equal(look.layers.includes('parted'),close)
  assert.equal(outfitFor('',21,s,false).name,'黑色雪绒')
}
bank.scan(files.filter(f=>!f.name.startsWith('22-portrait')))
assert.equal(outfit(21,203.25),'黑色雪绒')
bank.scan(files)
assert.equal(outfit(24,76),'墨银羽饰')
bank.orangeTake=true
assert.equal(outfit(24,73.84),'黑白马甲')
assert.equal(outfit(24,76),'橙帽黑马甲')
assert.equal(outfit(24,244.74),'黑白马甲')
bank.orangeTake=false
for(const t of [1010.841,1036,1077.83,1077.95,1078.98])
  assert.equal(outfit(32,t),'白色分片护臂')
assert.equal(outfit(33,0),'白色分片护臂')
assert.equal(outfit(32,1000),'深灰长外套')
bank.scan(files.filter(f=>!f.name.startsWith('34-portrait')))
assert.equal(bank.wardrobeClose(32,1078),false)
bank.scan(files.map(f=>({...f,size:f.size+1})))
assert.equal(bank.wardrobeClose(24,76),false)
bank.scan([])
assert.equal(bank.wardrobeClose(10,114),false)

const stage=new Group(),form=stageDouble(stage),desk=new Desk()
function pose(id,s){
  const q=desk.frame(tracks[id].start+s,0,.48)
  form.set(q)
  assert.ok(form.body.visible)
  form.body.updateMatrixWorld(true)
  return Object.values(form.bones).map(b=>b.getWorldPosition(new Vector3()))
}
for(const [id,last] of [[28,1079.89333],[32,1078.61333],[34,627.99999]]){
  const end=pose(id,last),next=pose(id+1,0)
  assert.ok(end.every((v,i)=>v.distanceTo(next[i])<.00025))
}
const arm=pose(31,137)
pose(35,18.3)
assert.deepEqual(pose(31,137),arm)
const updateDune=duneSeat(stage,form)
const duneFrame=(s,clip=false)=>{
  const q=desk.frame(tracks[19].start+s,0,.48)
  form.set(q,undefined,clip)
  updateDune(q)
  form.body.updateMatrixWorld(true)
  return form.body.userData.dune
}
for(const clip of [false,true]){
  const zero=clip?317.92:245.14,change=duneChange(clip)
  assert.equal(houseCueAt(19,change+.4,clip).mode,8)
  assert.equal(houseCueAt(19,change+.4,!clip),null)
  assert.equal(directedShot(tracks[19],change-.5,clip).name,'卸袍亮甲')
  assert.equal(directedShot(tracks[19],change+.89,clip).name,'青光过场')
  assert.equal(duneFrame(212,clip).sit,1)
  assert.equal(duneFrame(269,clip).sit,+clip)
  assert.equal(duneFrame(294,clip).fold,+clip)
  const seated=duneFrame(zero-.5,clip)
  const shoe=k=>form.bones['boot.'+k].getWorldPosition(new Vector3()).applyAxisAngle(new Vector3(0,1,0),-form.body.rotation.y)
  const left=shoe('L'),right=shoe('R')
  close(left.y,seated.y+.103)
  let prev
  for(let i=-60;i<=240;i++){
    const d=duneFrame(zero+i/60,clip)
    assert.equal(d.y,.285)
    assert.ok(left.distanceTo(shoe('L'))<.00001&&right.distanceTo(shoe('R'))<.00001)
    const now=['head','hand.L','hand.R','shin.R','shin.L'].map(k=>form.bones[k].getWorldPosition(new Vector3()))
    if(prev)assert.ok(now.every((v,j)=>prev[j].distanceTo(v)<.061))
    prev=now
  }
  const before=duneFrame(change-.17,clip)
  assert.equal(before.sit,0)
  assert.equal(before.crystal,0)
  assert.equal(duneFrame(change+.24,clip).crystal,1)
  assert.deepEqual(duneFrame(change-.17,clip),before)
  for(let t=change;t<367.8;t+=.065){
    duneFrame(t,clip)
    for(const k of ['L','R']){
      const shin=form.bones['shin.'+k]
      const end=new Vector3(0,-.403,0).applyQuaternion(shin.quaternion).add(shin.position)
      assert.ok(end.distanceTo(form.bones['boot.'+k].position)<.00002,'desert boot '+t+' '+k)
    }
  }
  assert.ok(duneFrame(371,clip).y<-2)
  assert.equal(duneFrame(duneEnd+.1,clip),null)
  assert.equal(form.body.visible,false)
}
pose(31,137)
updateDune(frame(31,137))
assert.ok(!stage.getObjectByName('骆驼 / 兽冠').visible)
assert.ok(!form.body.getObjectByName('骆驼 / 沙色披布').visible)
console.log('OK | Desert throne, two takes, seated linen, planted rise, change and reverse seek')
const motion=(i,s)=>performanceAt(frame(i,s))
assert.equal(motion(31,137).heart,1)
assert.ok(motion(31,257).bow>.8)
assert.ok(motion(34,465.8).knees>.35)
assert.ok(motion(35,16).bow>1.25)
assert.ok(motion(35,9.3).track< -5)
assert.equal(motion(35,13).track,0)
assert.ok(motion(34,491).run>.95)
assert.ok(motion(34,491).yaw>1.43)
assert.ok(motion(34,506).yaw< -1.43)
assert.equal(motion(34,500).run,0)
assert.notDeepEqual(motion(26,188).keys,motion(26,188.5).keys)
for(const [i,list] of Object.entries(gestures)){
  const id=+i
  for(const [t] of list){
    const m=motion(id,t)
    assert.ok(Object.values(m).every(Number.isFinite),'motion '+id+' / '+t)
  }
}
for(const t of [491,494,506]){
  let before
  for(let j=0;j<=120;j++){
    pose(34,t+j/120)
    const ankle=form.bones['boot.R'].getWorldPosition(new Vector3())
    if(before&&ankle.y<=.10301&&before.y<=.10301)assert.ok(ankle.distanceTo(before)<.0001)
    before=ankle
  }
}
const lift=s=>desk.frame(tracks[35].start+s,0)
assert.equal(deckDrop(lift(16.91)),0)
close(deckDrop(lift(20.76)),dropHeight)
assert.equal(lift(18.58).curtain.smoke,0)
assert.ok(lift(20.2).curtain.smoke>.99)
assert.equal(deckDrop(lift(48.51)),0)
assert.equal(lift(66).curtain,null)
desk.lock('lift',.47,.47)
assert.equal(deckDrop(lift(21)),0)
desk.release()
close(deckDrop(lift(21)),dropHeight)
for(let j=-620;j<980;j++){
  const scene=[]
  for(let i=0;i<10;i++){
    const a=puppetAt(j/20,i)
    assert.ok(Object.values(a).every(Number.isFinite))
    if(a.dim<=.12)continue
    for(const b of scene)assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>2)
    scene.push(a)
  }
}
const players=new Group(),play=bandPerformance(players)
const leads=new Set()
for(let t=0;t<168;t+=.375){
  const {name,i}=playerAt(t)
  leads.add(i)
  if(t===99)assert.equal(name,'drums')
  play(t)
  for(const obj of players.children)if(obj.isInstancedMesh)
    assert.ok(obj.instanceMatrix.array.every(Number.isFinite))
}
assert.equal(leads.size,12)
for(const [t,name] of [[20.95,'keys'],[21.42,'drums'],[41.38,'keys'],[77.94,'keys'],[78.18,'bass'],
  [96.89,'bass'],[97.14,'drums'],[106.77,'drums'],[107.1,'cello'],[112.18,'violin'],[117.18,'electric'],
  [138.6,'voice'],[149.12,'cello'],[154.63,'drums'],[161.29,'cello']])assert.equal(playerAt(t).name,name)
const matrix=new Matrix4()
function point(shape,i,p=[0,0,0]){
  const mesh=players.children.find(m=>m.name===shape)
  mesh.getMatrixAt(i,matrix)
  return new Vector3(...p).applyMatrix4(matrix)
}
{
  const shapes=['bandHead','bandCrew','bandBound','bandPart']
  const counts=shapes.map(key=>players.getObjectByName(key).count)
  assert.deepEqual(counts,[3,4,2,3])
  assert.equal(play.headCount,counts.reduce((n,i)=>n+i,0))
  assert.equal(players.getObjectByName('bandShades').count,1)
  assert.equal(players.getObjectByName('bandSpecs').count,2)
  players.position.set(1,3.5,-.7)
  players.scale.setScalar(1.09)
  players.rotation.y=.17
  function headsAt(t){
    play(t)
    const active=play.headAt(new Vector3())
    const drawn=shapes.flatMap((shape,j)=>Array.from({length:counts[j]},(_,i)=>
      players.localToWorld(point(shape,i,[0,.01,0]))))
    const positions=[]
    for(let i=0;i<play.headCount;i++){
      const p=play.headAt(new Vector3(),i)
      const match=drawn.findIndex(x=>x.distanceTo(p)<.00001)
      assert.ok(match>=0,'head missing for musician '+i)
      drawn.splice(match,1)
      if(i===playerAt(t).i)close(active.distanceTo(p),0)
      positions.push(p.toArray())
    }
    return positions
  }
  const frozen=headsAt(97.14)
  for(const t of [41.38,78.18,149.12,117.18,138.6])assert.notDeepEqual(headsAt(t),frozen)
  assert.deepEqual(frozen,headsAt(97.14))
  players.position.set(0,0,0);players.rotation.y=0;players.scale.setScalar(1)
  console.log('OK | 12 head pivots, four hairstyles, glasses, risers and backward seeks')
}
const origin=playerAt(97.14),up=new Vector3(0,1,0)
const drumPoint=(p)=>p.applyAxisAngle(up,origin.yaw)
  .add(new Vector3(origin.x/1.09-kitMount.x,0,origin.z/1.09-kitMount.z))
  .applyAxisAngle(up,-kitMount.yaw)
for(const row of drumHits){
  for(const [i,t] of row.entries()){
    const j=i%2
    const [x,y,z,r,h,tilt]=rackToms[j]
    const local=s=>{
      const p=drumPoint(drumTip(new Vector3(),s,j))
      p.y/=kitMount.height
      return p.sub(new Vector3(x,y,z)).applyAxisAngle(new Vector3(1,0,0),-tilt)
    }
    const p=local(t)
    close(p.y,h*.5+.021+.015/2)
    assert.ok(Math.hypot(p.x,p.z)<r-.02,'tip clear of rim')
    assert.ok(local(t-.046).y>p.y+.036&&local(t+.046).y>p.y+.036,'tip approaches, hits, rebounds')
  }
}
for(const s of [149.12,150.27,108.4,111.93,97.29,117.55,84.19,149.12]){
  play(s)
  close(point('cello',0).y,0)
  for(const [shape,no,id] of [['cello',0,10],['violin',0,4],['violin',1,6],['electric',0,3],['electric',1,5],['bass',0,2]]){
    // Transform a real fingertip from the instance back into the neck frame.
    const fingertip=point('bandPalmL',id,[-.01064,-.032,.134])
    point(shape,no)
    fingertip.applyMatrix4(matrix.invert())
    const cello=shape==='cello',bow=cello||shape==='violin'
    const z=cello?.154-(fingertip.y-.647)*.067/.632:bow?.07:.071
    close(fingertip.z,z+.006,.00001)
    assert.ok(Math.abs(cello?fingertip.x:fingertip.y)<.008)
    if(bow){
      const k=cello?2:no
      assert.ok(point('bandPalmR',id,[0,0,.079]).distanceTo(point('stringBow',k))<.004)
      const contact=point(shape,no,cello?[0,.706,.147]:[.053,0,.074])
      point('stringBow',k)
      contact.applyMatrix4(matrix.invert())
      assert.ok(contact.y>.047&&contact.y<.627)
      close(contact.z,-.028)
      close(contact.x,0)
    }
  }
}
console.log('OK | 12 musicians, moving bow hair and fingerboard contacts,',drumHits.flat().length,'rack tom strokes')
const cast=['贝斯独奏','鼓组独奏','琴架银光','围台致意','最后一躬','卸袍亮甲']
assert.deepEqual(castViews.map(([id,t])=>directedShot(tracks[id],t).name),cast)
console.log('OK | Wardrobe edits, 3 song joins, planted steps, ten puppets, manual lift and end reveal')
