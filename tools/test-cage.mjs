import assert from 'node:assert/strict'
import {Group,Vector3,Matrix4,PerspectiveCamera,Line3} from '../game/lib/three.module.min.js'
import {stageDouble} from '../game/diamond-standin.js'
import {cageRig,cagePortrait,portraitFov} from '../game/cage-rig.js'
import {deckHeight,gridY,tower} from '../game/layout.js'
import {tracks,sample} from '../game/show.js'
import {cageMarks as m,cageViews} from '../game/cage.js'
import {cageDrums,cageSticks} from '../game/cage-hits.js'
import {flyingCages,cageLasers,cageRows} from '../game/cage-effects.js'
import {directedShot,punchAt} from '../game/director.js'
import {cinemaViews,followInsert} from '../game/cinema.js'
import {chapterWallAt,sealAt} from '../game/seals.js'
import {portraitCue} from '../game/towers.js'

const part=tracks[12]
const frame=s=>sample(part.start+s),cue=s=>frame(s).effect
assert.equal(part.name,'背过手')
assert.equal(cageViews[0][0],0)
for(const [s,,pose] of cageViews){
  assert.ok(s>=0&&s<part.duration)
  if(pose)assert.ok(pose.length===7&&pose.every(Number.isFinite))
}
for(let j=0;j<part.duration*30;j++){
  const s=j/30,q=frame(s),c=q.effect
  assert.ok(c.cage)
  assert.ok(Object.values(c).every(v=>typeof v==='boolean'||Number.isFinite(v)))
  assert.ok(c.dark>=0&&c.dark<=1&&c.red>=0&&c.red<=1)
  assert.ok(c.transmission>=0&&c.transmission<=1)
  assert.ok(c.downlight>=0&&c.downlight<=1)
  assert.ok(c.drum>=0&&c.drum<=1&&c.stick>=0&&c.stick<=1)
  assert.ok(Number.isInteger(c.bank)&&c.bank>=0&&c.bank<4)
  if(s<246.8||s>282.06)assert.equal(c.drum+c.stick+c.rebound,0)
  if(s<=248.67||s>=282.82)assert.equal(c.downlight,0)
  if(s<=9||c.wall===1||s>=m.out)assert.equal(c.transmission,0)
  assert.ok(q.power>=0&&q.power<=1&&q.beamZoom>=0&&q.beamZoom<=1)
  assert.ok(q.gap>=0&&q.gap<=.19&&q.fly>=0&&q.fly<=.5)
  assert.ok(q.lift>=0&&q.lift<=1)
  if(s>0&&s<39.46)assert.ok(q.lift>frame(s-1/30).lift)
  if(s>=39.46&&s<=251)assert.equal(q.lift,1)
  if(s<=212||s>=258)assert.equal(q.gap,0)
  if(s>=66&&s<=215.7)assert.equal(q.fly,.5)
  if(s>=273)assert.equal(q.lift+q.fly,0)
  assert.ok(q.flip===1&&q.spray===c.arc)
  assert.ok(punchAt(12,s)<=.067)
  if(s<195.66||s>=245.88)assert.equal(c.hand,0)
  if(s<244.48||s>248.03)assert.equal(q.spray,0)
  if(s<244.65||s>283.325)assert.equal(c.laser,0)
  if(s<248.59||s>=m.out)assert.equal(c.rays+c.rake+c.inner+c.tiles+c.closing,0)
  if(s>=249)assert.equal(c.wall,0)
}
assert.ok(frame(37).fly<frame(75).fly&&frame(90).fly===.5)
assert.equal(frame(282).fly,0)
assert.equal(frame(282).gap,0)
const velocity=(s,h)=>(frame(s+h).lift-frame(s).lift)/h
assert.ok(Math.abs(velocity(11.04,.001)-velocity(11.04,-.001))<.00002)
assert.equal(cue(6).dark,1)
assert.equal(cue(13).grid,1)
assert.equal(cue(13).pickup,1)
assert.ok(cue(13).transmission>0&&cue(13).transmission<cue(249).transmission)
assert.ok(cue(248.74).transmission>0&&cue(248.74).transmission<cue(249).transmission)
assert.equal(cue(43).pickup,0)
assert.equal(cue(252).edge,1)
assert.equal(cue(265).edge,0)
assert.equal(cue(m.wall).wall,1)
assert.equal(cue(194).hole,0)
assert.equal(cue(220).hand,1)
assert.equal(cue(224).hole,1)
assert.equal(cue(244.8).crush,1)
assert.equal(cue(246.31).hand,0)
assert.equal(cue(246.31).impact,0)
assert.ok(cue(246.31).dark>.7&&cue(246.31).wall===1)
assert.equal(cue(m.burst).impact,1)
assert.ok(cue(247.74).wall>.97&&cue(248.17).wall<.08)
assert.equal(cue(248.55).wall,0)
assert.ok(cue(248.55).light<.1&&cue(248.55).laser>.2)
assert.ok(cue(248.97).light>.94)
for(const at of [251.46,261.615,271.26,276.675,279.79]){
  assert.ok(cue(at).wave<.0001)
  assert.ok(punchAt(12,at)>punchAt(12,at-.1))
}
assert.ok(cue(247.4).laser>.3&&cue(249.13).laser>.6)
assert.equal(cue(247.41).rebound,0)
assert.equal(cue(247.6).rebound,1)
assert.ok(cue(247.68).rebound<.8&&cue(247.74).rebound>.99)
assert.equal(cue(247.9).rebound,0)
assert.ok(cue(283.7).light===0)
assert.equal(portraitCue(frame(219)).feed,1)
assert.equal(portraitCue(frame(246)).feed,0)
for(const at of [m.grille,m.wall,m.breach,206.305,m.press,m.jets,m.burst,m.finale,255.17,264.96,274.83])
  assert.equal(cue(at).kick,1,at+' attack')
// Measured leading frames on the 30 fps wide camera. Sample inside
// the open shutter rather than on the edge of a frame.
const strobes=[248.769,250.002,251.236,252.469,253.702,254.969,256.202,257.436,
  258.669,259.902,261.136,262.369,263.602,264.836,266.102,267.336,268.569,269.802,
  271.036,272.269,273.502,274.736,275.969,277.236,278.469,279.702,280.936]
for(const s of strobes){
  assert.equal(cue(s+.14).rays,1)
  assert.equal(cue(s+.53).rays,0)
  assert.ok(cue(s+.14).downlight>=.64&&cue(s+.53).downlight>=.15)
  assert.equal(cue(s+.53).rake,s<263?0:1)
}
// The 30 fps eave camera runs ahead of some drum transients. Check
// those beats separately, including events entirely between two flashes.
for(const [field,hits] of [['drum',cageDrums],['stick',cageSticks]]){
  for(const [i,[ms,weight]] of hits.entries()){
    const s=ms/1000,c=cue(s)
    assert.ok(weight>0&&weight<=100&&(!i||ms-hits[i-1][0]>=100))
    assert.ok(Math.abs(c[field]-weight/100)<1e-5,field+' peak at '+s)
    if(field==='stick')assert.equal(c.bank,(i+1)%4)
    else assert.ok(Math.abs(c.delay)<1e-6)
    for(const fps of [24,30,60]){
      const t=Math.ceil(s*fps)/fps
      assert.ok(cue(t)[field]>.94*c[field],field+' at '+fps+'fps '+s)
    }
    assert.deepEqual(cue(s),c)
  }
}
for(const s of [249.465,255.58,260.91,261.35,271.26,273.41,276.675,279.79,281.165])
  assert.ok(cue(s).drum>.9,'Low hit at '+s)
for(const s of [247.595,247.74,248.515,248.655,248.805,248.96,250.215,250.84,
  252.38,252.525,252.68,256.09,256.235,256.395,256.56,257.01,268.715,271.815,277.745])
  assert.ok(cue(s).stick>.46,'Stick at '+s)
for(const [rest,at] of [[249.32,249.465],[255.36,255.58],[271.59,271.82],[276.52,276.675]]){
  const a=cue(rest),b=cue(at)
  assert.equal(a.rays+b.rays,0)
  assert.equal(a.rake,b.rake)
  assert.ok(a.inner>.2&&a.downlight>.14&&a.tiles>.18&&a.laser>.15)
  for(const key of ['light','inner','downlight','tiles','laser','power','rim'])
    assert.ok(b[key]>a[key]+.16,key+' response at '+at)
}
assert.ok(cue(250.84).laser>cue(250.79).laser+.49)
assert.equal(cue(250.84).drum,0)
assert.ok(cue(252.055).drum>.8&&cue(252.055).stick>.6)
assert.deepEqual([252.38,252.525,252.68,252.845].map(t=>cue(t).bank).sort(),[0,1,2,3])
assert.ok(cue(249.89).light<.13&&cue(249.89).drum+cue(249.89).stick===0)
console.log('OK | P13 timing:',cageDrums.length,'low hits,',cageSticks.length,'short hits, 27 eave openings, 24/30/60 fps')
assert.ok(cue(257.46).rays>.9&&cue(280.51).rake>.9)
assert.ok(cue(278.7).tiles>cue(260).tiles*2)
assert.equal(cue(282.5).closing,1)
for(const s of [281.92,282.5])assert.ok(cue(s).downlight>.95)
const floorOnly=cue(282.9)
assert.equal(floorOnly.rays+floorOnly.rake+floorOnly.inner+floorOnly.downlight+floorOnly.closing+floorOnly.laser,0)
assert.ok(floorOnly.tiles>.84&&floorOnly.wash>.17)
assert.equal(floorOnly.transmission,cue(249).transmission)
assert.ok(floorOnly.transmission>.5)
assert.equal(cue(283.1).transmission,0)
assert.equal(cue(283.1).light+cue(283.1).tiles,0)
assert.deepEqual(cue(282.9),floorOnly)
assert.equal(directedShot(part,265.85).name,'红白扇扫')
const roof=cageViews.find(v=>v[1]==='顶光落台')
assert.deepEqual(directedShot(part,roof[0]),{pose:roof[2],name:roof[1],inside:false})
assert.equal(directedShot(part,274.82).name,'顶光落台')
assert.equal(directedShot(part,274.83).name,'地灯收尾')
assert.equal(directedShot(part,281.92).name,'地灯收尾')
assert.equal(directedShot(part,47).name,'看台看升屏')
assert.equal(directedShot(part,67).name,'悬台全景')
assert.equal(directedShot(part,202).name,'机械手探出')
assert.equal(directedShot(part,210).name,'翻腕扣笼')
assert.equal(directedShot(part,247).name,'喷花破笼')
assert.equal(chapterWallAt(part.start+284.31).name,'定')
assert.equal(sealAt(part.start+286.5).cue.name,'定')
assert.equal(sealAt(tracks[13].start+1).cue.name,'定')
assert.ok(!frame(287).effect?.cage)
const scene=new Group(),fly=flyingCages(scene),[cells,embers]=scene.children
const lasers=cageLasers(scene,{}),bank=scene.children[2]
const rows=cageRows(scene,{})
const optical=rows.children.filter(mesh=>mesh.userData.type==='inner')
assert.equal(optical.length,3)
assert.ok(rows.getObjectByName('吊索、桁架和排灯支座').count>480)
assert.equal(rows.visible,false)
for(const bank of optical){
  assert.equal(bank.geometry.instanceCount,125)
  assert.ok(bank.renderOrder<2&&bank.material.depthTest&&!bank.material.depthWrite)
  const at=bank.geometry.getAttribute('nozzle'),seed=bank.geometry.getAttribute('seed')
  const roofRows=[0,0,0]
  let special=0
  for(let j=0;j<at.count;j++){
    assert.ok(at.getY(j)>deckHeight(1,true)&&at.getY(j)<gridY)
    assert.ok(Math.abs(at.getX(j))<32&&Math.abs(at.getZ(j))<16)
    if(seed.getY(j)!==2)continue
    const x=at.getX(j),z=at.getZ(j)
    assert.ok(at.getY(j)>gridY-1.5)
    assert.ok(Math.abs(x)<16||Math.abs(z)>4.5,'Beam head over flying platform')
    roofRows[Math.sign(z)+1]++
    if(!x&&!z)special++
  }
  assert.deepEqual(roofRows,[18,9,18])
  assert.equal(special,1)
}
const read=t=>{
  fly(t,13.2,27.3)
  return cells.instanceMatrix.array.slice(0,cells.count*16)
}
assert.equal(read(-.01).length,0)
const snapshot=read(.78)
assert.ok(cells.visible&&cells.count>80&&embers.visible&&embers.count>100)
assert.ok(snapshot.every(Number.isFinite))
assert.notDeepEqual(read(1.47),snapshot)
assert.equal(read(3.2).length,0)
assert.ok(!cells.visible&&!embers.visible)
assert.deepEqual(read(.78),snapshot)
lasers(cue(265).laser)
assert.ok(bank.visible)
lasers(0)
assert.ok(!bank.visible)
console.log('OK | 背过手 · 8610 frames, hand, four walls, sparks, laser banks, reverse seek and 定')

const platform=new Group(),form=stageDouble(platform),rig=cageRig(platform,form)
const {root,links,curtains,winches}=rig,{bones,body}=form
const launch=root.getObjectByName('脱扣火星')
const pads=root.getObjectByName('绞盘与链节投影')
const near=(a,b,eps=.0001)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b)
const point=(key,x,y,z)=>new Vector3(x,y,z).applyQuaternion(bones[key].quaternion).add(bones[key].position)
const inspect=(s,lift,spin=.5)=>{
  const q=frame(s)
  platform.position.y=deckHeight(lift??q.lift,true)
  q.spin=spin
  form.set(q)
  rig.set(q)
  platform.updateMatrixWorld(true)
  return q.effect
}
const state=t=>{
  inspect(t)
  return [links,curtains,launch,pads].map(g=>g.instanceMatrix.array.slice(0,g.count*16))
}
const after=state(247.04)
assert.ok(links.count>0&&launch.count>0)
inspect(247.4)
assert.ok(pads.count>winches.length)
const frozen=state(108)
assert.ok(links.count>155&&curtains.count>600&&launch.count===0)
assert.ok(winches.every(w=>w.h<.33&&w.guide.length()>3.7))
const trim=platform.getObjectByName('方台沿灯')
assert.ok(trim.visible&&trim.count===96)
assert.equal(root.getObjectByName('链架吊索').geometry.attributes.position.count,16)
assert.ok(bones['hand.L'].position.x>.72&&bones['hand.R'].position.x<-.72)
assert.ok(links.layers.isEnabled(2)&&!curtains.layers.isEnabled(2))
assert.ok(directedShot(part,108).inside)
assert.ok(!directedShot(part,247).inside)
inspect(112)
assert.ok(bones.head.position.y<1.14)
inspect(166)
assert.ok(bones['hand.R'].position.z<bones.head.position.z)
assert.ok(cue(125).clench>.99&&cue(129).clench===0)
assert.ok(cue(246.34).clench===1&&cue(246.72).clench===0)
const pivot=new Matrix4(),link=new Vector3()
const camera=new PerspectiveCamera(portraitFov,tower.width/tower.height,.25,370)
const eye=new Vector3(),look=new Vector3(),projected=new Vector3()
const extremes=[['head',0,.277,.024],['hand.R',0,-.18,.034],['hand.L',-.035,.154,.046],
  ['hand.L',-.035,-.138,.046],['fore.R',0,0,0],['fore.L',0,0,0]]
const sleeve=new Line3(),closest=new Vector3()
const insert=cinemaViews.find(p=>p.name==='锁链收紧')
const movie=new PerspectiveCamera(),rays=[]
const details=[['fore.R',0,-.237,0],['hand.R',0,-.113,0],['hand.L',-.035,.12,.046],['head',0,.271,.018],['hips',0,0,0]]
let insertFrames=0
function checkInsert(s,spin){
  // Use the actual animated joints and hanging links. A locked-off
  // reference at centre would miss occlusion of the outstretched hand.
  for(const [i,[key,x,y,z]] of details.entries()){
    const ray=rays[i]??=new Line3()
    ray.end.set(x,y,z).applyMatrix4(bones[key].matrixWorld)
  }
  for(const aspect of [4/3,16/9,21/9]){
    const shot=directedShot(part,s,false,aspect,true)
    assert.ok(shot.insert&&shot.beatGain===0)
    const pose=followInsert(shot.pose,platform.position.y,spin)
    movie.aspect=aspect
    movie.fov=pose[6]
    movie.near=pose[8]
    movie.updateProjectionMatrix()
    movie.position.fromArray(pose)
    movie.lookAt(look.fromArray(pose,3))
    movie.updateMatrixWorld(true)
    for(const [i,ray] of rays.entries()){
      ray.start.copy(movie.position)
      const p=projected.copy(ray.end).project(movie)
      assert.ok(Math.abs(p.x)<.9&&Math.abs(p.y)<.9&&Math.abs(p.z)<1,'Cage crop '+details[i][0]+' at '+s)
    }
    insertFrames++
  }
  for(let i=0;i<curtains.count;i++){
    link.fromArray(curtains.instanceMatrix.array,i*16+12).applyMatrix4(curtains.matrixWorld)
    for(const ray of rays){
      ray.closestPointToPoint(link,true,closest)
      assert.ok(closest.distanceToSquared(link)>.25**2,'Hanging chain obscures subject at '+s)
    }
  }
}
let portraits=0
for(let j=4*30;j<285*30;j++){
  const s=j/30,inShot=s>=insert.start&&s<insert.end
  const spin=inShot?(j%17)/16:.5+.19*Math.sin(s)
  const c=inspect(s,j%3/2,spin)
  if(inShot)checkInsert(s,spin)
  const mic=point('hand.L',-.035,.122,.046)
  if(c.micLow===0)near(mic.distanceTo(point('head',0,.059,.141)),0,.002)
  if(c.micLow===1)assert.ok(mic.y<bones.head.position.y-.19)
  for(const end of ['L','R']){
    for(const [a,b,l] of [['arm','fore',.31],['fore','hand',.277],['thigh','shin',.421],['shin','boot',.403]])
      near(point(a+'.'+end,0,-l,0).distanceTo(bones[b+'.'+end].position),0,.001)
    near(bones['boot.'+end].position.y,.103)
  }
  if(!root.visible)continue
  near(body.rotation.y,root.rotation.y)
  const suspension=root.getObjectByName('链架吊索')
  near(new Vector3(0,1,0).applyMatrix4(suspension.matrixWorld).y,gridY)
  for(const mesh of root.children)if(mesh.isInstancedMesh)assert.ok(mesh.count<=mesh.instanceMatrix.count,mesh.name)
  const show=frame(s)
  if(portraitCue(show).feed>.001){
    cagePortrait(show,form,eye,look,camera.aspect)
    camera.position.copy(eye)
    camera.lookAt(look)
    camera.updateMatrixWorld(true)
    for(const [bone,x,y,z] of extremes){
      const p=projected.set(x,y,z).applyMatrix4(bones[bone].matrixWorld).project(camera)
      assert.ok(Math.abs(p.x)<.94&&Math.abs(p.y)<.94&&p.z<1&&p.z>0,'Tower crop '+bone+' at '+s)
    }
    portraits++
  }
  // Compare each link against the two moving sleeve segments, excluding
  // the exposed hand. A crossed wrist used to pull through the elbow.
  if(s<m.burst)for(const side of ['R','L']){
    for(const [a,b,r] of [['arm','fore',.078],['fore','hand',.061]]){
      sleeve.set(bones[a+'.'+side].position,bones[b+'.'+side].position)
      for(let i=0;i<links.count;i++){
        link.fromArray(links.instanceMatrix.array,i*16+12)
        if(link.distanceToSquared(sleeve.start)>.17)continue
        sleeve.closestPointToPoint(link,true,closest)
        assert.ok(closest.distanceToSquared(link)>r*r,'Sleeve '+a+'.'+side+' at '+s)
      }
    }
  }
  for(const w of winches){
    if(s<m.burst+w.delay){
      near(w.start.distanceTo(w.joint),0)
      if(w.wrist){
        const bone=w.side<0?'fore.R':'fore.L'
        near(point(bone,0,-.237,0).distanceTo(w.start),.066)
      }else assert.ok(w.side*w.start.clone().sub(bones.hips.position).applyQuaternion(bones.hips.quaternion.clone().invert()).x<0)
    }
  }
  if(j%15===0||Math.abs(s-m.burst)<2){
    for(const mesh of [links,curtains,launch]){
      assert.ok(mesh.instanceMatrix.array.subarray(0,mesh.count*16).every(Number.isFinite))
      for(let n=0;n<mesh.count;n++){
        mesh.getMatrixAt(n,pivot)
        link.setFromMatrixPosition(pivot)
        assert.ok(link.y>.033&&link.y<(mesh===curtains?8.03:6))
      }
    }
  }
}
inspect(249)
assert.equal(links.count+curtains.count+launch.count,0)
assert.equal(pads.count,winches.length)
assert.ok(portraits>7300)
assert.ok(insertFrames>750)
inspect(287)
assert.ok(!body.visible&&!root.visible&&!trim.visible)
assert.deepEqual(state(108),frozen)
assert.deepEqual(state(247.04),after)
console.log('OK | 背过手 · wrist and hip anchors, sleeve clearance, planted boots, release, lift, spin, rewind, '+portraits+' portrait frames and '+insertFrames+' chain close-ups')
