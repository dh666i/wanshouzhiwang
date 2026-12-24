import assert from 'node:assert/strict'
import {Group,Matrix4,Vector3,Vector4} from '../game/lib/three.module.min.js'
import {tracks,fade} from '../game/show.js'
import {deck,support,apronLamps,eaveLamps,lampY as lampHeights} from '../game/layout.js'
import {diamondCue,diamondAccent,fanTime,hitTime} from '../game/pink-diamond.js'
import {diagonalView,preludeViews} from '../game/diamond-prelude.js'
import {barFrames,placeBanks} from '../game/diamond-light.js'
import {diamondAir} from '../game/diamond-air.js'
import {diamondHaze} from '../game/diamond-paper.js'
import {dancers,dancePose,diamondDance} from '../game/diamond-dance.js'
import {directedShot,punchAt} from '../game/director.js'
import {diamondShot} from '../game/diamond-shot.js'
import {screenTracks,faces} from '../game/screen-tracks.js'
import {recorded} from '../game/screen-times.js'

const part=tracks[17],cue=s=>diamondCue(s,fade)
assert.equal(part.name,'粉钻')
const start=s=>cue(s).prelude
assert.equal(start(0).weight,0)
assert.equal(start(3.2).weight,1)
assert.equal(start(60.24).silence,1)
assert.ok(start(61.44).energy<.3&&start(69.34).hit===1)
assert.ok(start(20.5).left>start(20.5).right)
assert.ok(start(21.6).right>start(21.6).left*2)
assert.ok(start(80.43).right>start(21.6).right)
assert.equal(start(54.87).foot,1)
assert.equal(start(60).cold,0)
assert.ok(start(93.94).cold>.8&&start(96).cold===0&&start(100).cold>.9)
assert.equal(start(118.88).pearls,0)
assert.equal(start(119).row,1)
assert.equal(start(119.79).white,0)
assert.equal(start(119.9).white,1)
assert.equal(start(120).pearls,1)
assert.equal(start(118.9).crossing,0)
assert.equal(start(119.9).crossing,0)
assert.ok(start(4.5).height<start(1.35).height&&start(4.5).height<start(11.46).height)
assert.ok(start(4.5).crossing>.9&&start(69.34).crossing>.9)
assert.equal(preludeViews.find(([,title])=>title==='对角看交汇')[2],diagonalView)
for(const s of [0,4.5,11.46,13.9,64,69.34])assert.equal(directedShot(part,s).name,'对角看交汇')
assert.ok(start(122.5).white<.1&&start(122.5).pearls>.45)
assert.equal(start(123.14),null)
assert.equal(cue(123.35).build,1)
const posAt=s=>{
  const {roof,apron}=start(s),pos=new Vector4()
  placeBanks(pos,roof,apron)
  return pos.toArray()
}
for(const t of [20.16,21.54,79.02,80.22]){
  assert.ok(start(t).pair>.47)
  assert.equal(directedShot(part,t).name,'檐下双星')
  assert.ok(Math.abs(Math.abs(posAt(t)[1])-25.72)<1e-5)
}
// Project the two cores onto the long-side video strip. The lit row at
// 119.25 s supplies a scale every fifth bar, including foreshortening.
const scale=[41,59,80,100,119,138,156,174,191,207,223,239,254,269,283,297,310,323,335]
function pixelAt(bar){
  const p=(95-bar)/5,i=Math.floor(p)
  return scale[i]+(scale[i+1]-scale[i])*(p-i)
}
for(const [s,l,r] of [[20.25,65,147],[21.75,72,131],[22.875,79,116],[78.958,65,149],
    [80.083,71,136],[81.208,76,122],[82.333,88,110]]){
  const d=start(s)
  for(const [offset,x] of [[d.leftOffset,l],[d.rightOffset,r]]){
    const bar=(d.roof+offset)*280%140
    assert.ok(Math.abs(pixelAt(bar)-x)<4)
  }
}
const crest=start(79.02)
for(const [s] of preludeViews){
  assert.ok(start(s)&&directedShot(part,s).pose.every(Number.isFinite))
}
let prev=posAt(0)
for(let i=0;i<123.14*25;i++){
  const s=i/25,p=posAt(s)
  assert.ok(Object.values(start(s)).every(Number.isFinite))
  assert.equal(cue(s).paper,0)
  assert.ok(p.every((v,j)=>Math.abs(v-prev[j])<.31))
  assert.ok(punchAt(17,s)>=0&&punchAt(17,s)<.03)
  prev=p
}
assert.deepEqual(start(79.02),crest)
const sky=new Group(),air=diamondAir(sky,{}),haze=diamondHaze(sky,{})
const {position,bar,source,crossFrame}=air.geometry.attributes
const rows=[apronLamps,eaveLamps,eaveLamps]
assert.ok(air.geometry.isInstancedBufferGeometry)
assert.equal(air.geometry.instanceCount,rows.length*barFrames.length)
for(const attr of [source,bar,crossFrame]){
  assert.ok(attr.isInstancedBufferAttribute&&attr.array.every(Number.isFinite))
  assert.equal(attr.count,air.geometry.instanceCount)
}
// Each strip spans just one ray. Its two edges must sample the same depths,
// including the point at which both lamps aim through the shared curve.
assert.ok(position.array.every(Number.isFinite))
assert.equal(position.count,18)
for(let j=0;j<position.count;j+=2){
  assert.equal(position.getX(j),-1)
  assert.equal(position.getX(j+1),1)
  assert.equal(position.getY(j),position.getY(j+1))
  assert.equal(position.getY(j)+.5,1-j/16)
}
const indices=air.geometry.index.array
assert.equal(indices.length,8*6)
for(let j=0;j<indices.length;j+=6){
  const first=j/3
  assert.deepEqual(new Set(indices.subarray(j,j+6)),new Set([first,first+1,first+2,first+3]))
}
assert.equal(haze.geometry.attributes.shape.count,haze.geometry.attributes.position.count)
assert.equal(haze.geometry.attributes.shape.itemSize,4)
assert.ok(air.material.depthTest&&!air.material.depthWrite&&air.material.forceSinglePass)
const outline=air.children[0].geometry
const rim=outline.attributes.position
assert.equal(outline.attributes.rail.count,rim.count)
assert.ok(outline.index.array.every(i=>i<rim.count))
const rimSize=rim.count/rows.length
for(const [lane,row] of rows.entries()){
  assert.equal(row.length,barFrames.length)
  const lip=lane===0?0:.22
  for(const [i,[x,z,nx,nz]] of row.entries()){
    const k=lane*row.length+i
    assert.deepEqual(new Vector3().fromBufferAttribute(source,k).toArray(),
      [x+lip*nx,lampHeights[lane],z+lip*nz].map(Math.fround))
    assert.deepEqual(new Vector4().fromBufferAttribute(bar,k).toArray(),
      [nx,nz,i/row.length,lane].map(Math.fround))
    assert.deepEqual(new Vector4().fromBufferAttribute(crossFrame,k).toArray(),barFrames[i].map(Math.fround))
  }
  // Only the continuous physical rim duplicates its first lamp at the seam.
  for(const axis of ['getX','getY','getZ'])assert.equal(rim[axis](rimSize*lane),rim[axis](rimSize*(lane+1)-1))
}
// Verify the shared origins and motor travel, including the four bends.
// The same curve must be reachable from both centre lenses before their
// independent outer lenses fan out. Check the prelude at 10 Hz.
const wrap=u=>u-.5*Math.floor(2*u+.5)
let crossings=0
for(let tick=0;tick<1189;tick++){
  const d=start(tick/10)
  if(d.crossing<.3)continue
  for(let i=0;i<barFrames.length;i++){
    const u=i/barFrames.length,a=wrap(u-d.apron),b=wrap(u-d.roof)
    const offset=Math.abs(a)<Math.abs(b)?a:b
    if(Math.abs(offset)>.045)continue
    const [x,z,nx,nz]=barFrames[i],q=offset*22
    const reach=d.reach+4.6*q*q+2.2*q*d.roll,side=1.55*q+.78*d.roll
    const tx=x+reach*nx+side*nz,tz=z+reach*nz-side*nx
    const ty=d.height+4.5*d.roll*q-1.85*q*q
    assert.ok(ty>lampHeights[0]&&ty<lampHeights[1])
    for(let lane=0;lane<2;lane++){
      const [xx,zz,ax,az]=(lane?eaveLamps:apronLamps)[i]
      const dx=tx-xx-.22*lane*ax,dz=tz-zz-.22*lane*az
      const dy=ty-lampHeights[lane],distance=Math.hypot(dx,dy,dz)
      assert.ok(dx*ax+dz*az>0)
      assert.ok(Math.abs(Math.asin((dx*az-dz*ax)/distance))<.30)
      assert.ok(distance<38)
    }
    crossings++
  }
}
assert.ok(crossings>100000)
console.log('OK | 粉钻 · 双星、冷光、环场雾光、灯位连续与跳转')
assert.equal(cue(154.6).question,1)
assert.equal(cue(hitTime+.06).flash,1)
assert.equal(cue(hitTime+.24).paper,1)
for(const t of [123.19,155.87,164.1,184.91,196.61,205.96,215.17,fanTime,231.63,235.2,245.86]){
  const {index,hit}=diamondAccent(t)
  assert.equal(hit,1)
  assert.ok(index>diamondAccent(t-.04).index&&diamondAccent(t+.2).hit<.25)
}
assert.equal(cue(225).hit,0)
assert.equal(cue(225).cool,1)
assert.equal(cue(fanTime).fan,1)
assert.ok(cue(231.13).deckDots>1)
assert.ok(cue(232.39).light<.1&&cue(232.39).house<.04&&cue(232.39).deckDots===0)
assert.ok(cue(234).light>.75&&cue(234).slant>.6)
assert.equal(punchAt(17,fanTime),.063)
for(const [at,name] of [[188,'白衣换阵'],[197,'红伞次第开'],[225,'短边举伞'],[fanTime,'高位全景'],[232,'翻伞俯身']])
  assert.equal(directedShot(part,at).name,name)

const scene=new Group(),dance=diamondDance(scene),root=scene.getObjectByName('粉钻 · 白衣群舞')
const mesh=name=>root.getObjectByName('粉钻 · '+name)
const mat=new Matrix4()
function read(name,i){
  mesh(name).getMatrixAt(i,mat)
  return new Vector3().setFromMatrixPosition(mat)
}
function set(s){dance.set({s,diamond:cue(s)})}
function snapshot(s){
  set(s)
  return root.children.filter(m=>m.visible).map(m=>[...m.instanceMatrix.array])
}
assert.equal(root.position.y,deck.y)
assert.equal(mesh('白衣').count,dancers)
set(80)
assert.ok(!root.visible)
set(190)
assert.ok(root.visible&&!mesh('红伞').visible)
const opened=snapshot(225)
assert.equal(dance.headCount,dancers)
for(let i=0;i<dancers;i++){
  const head=mesh('舞者')
  head.getMatrixAt(i,mat)
  const aim=head.localToWorld(new Vector3(0,.017,0).applyMatrix4(mat))
  assert.ok(aim.distanceTo(dance.headAt(new Vector3(),i))<1e-7)
}
const effects=[]
for(const name of ['红伞','伞骨','十二支骨','伞托']){
  const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <clipping_planes_fragment>'}
  mesh(name).material.onBeforeCompile(shader)
  assert.ok(shader.vertexShader.includes('gl_InstanceID==5'))
  assert.equal(shader.uniforms.frontLimit.value,0)
  effects.push(shader.uniforms.frontLimit)
}
assert.notEqual(mesh('金线绣襟').material,mesh('十二支骨').material)
dance.clearPortrait(.67)
assert.ok(effects.every(e=>e.value>.5))
dance.clearPortrait(1.5)
assert.ok(effects.every(e=>e.value===0))
dance.clearPortrait(.75)
assert.deepEqual(snapshot(225),opened)
assert.ok(effects.every(e=>e.value===0))
const height=read('伞托',0).y
assert.ok(height>1.7)
set(232.39)
assert.ok(read('伞托',0).y<height-.73)
const before=read('舞者',0).y
set(234.65)
assert.ok(read('舞者',0).y>before+.5)
set(261)
assert.ok(!root.visible)
assert.deepEqual(snapshot(225),opened)
dance.set({diamond:null,s:225})
assert.ok(!root.visible)
assert.deepEqual(snapshot(225),opened)

let ticks=0
const canopyPoint=new Vector3(),headAt=new Vector3()
const canopyVertices=mesh('红伞').geometry.attributes.position
for(let tick=91*30;tick<261*30;tick++){
  const s=tick/30,d=cue(s)
  dance.set({s,diamond:d})
  if(!d.dance){assert.ok(!root.visible);continue}
  ticks++
  const positions=[]
  for(let i=0;i<dancers;i++){
    const {x,z,open}=dancePose(s,d,i)
    assert.ok(Math.hypot(x-support.x,Math.abs(z)-support.z)>3.3)
    for(const p of positions)assert.ok(Math.hypot(x-p.x,z-p.z)>.91)
    positions.push({x,z})
    let lowest=1
    for(const side of [0,1]){
      const foot=read('舞鞋',i*2+side)
      assert.ok(Math.max(foot.x,Math.abs(foot.z))>deck.half+.27)
      assert.ok(foot.x<deck.width/2-.25&&Math.abs(foot.z)<deck.depth/2-.25)
      assert.ok(foot.y>=-1e-5&&foot.y<.11)
      lowest=Math.min(lowest,foot.y)
    }
    assert.ok(lowest<1e-5)
    if(open>0){
      const hand=read('舞袖手套 R',i)
      headAt.copy(read('舞者',i))
      for(const key of ['伞托','伞骨','红伞'])assert.ok(hand.distanceTo(read(key,i))<1e-5)
      // Check each rib and the sag between it and its neighbour.
      for(let j=0;j<canopyVertices.count;j+=4){
        canopyPoint.fromBufferAttribute(canopyVertices,j).applyMatrix4(mat)
        assert.ok(canopyPoint.distanceToSquared(headAt)>.15**2,'silk and head '+s+' / '+i)
      }
      // Conservative bound on the lowest point including the drooping rim.
      const e=mat.elements
      assert.ok(hand.y-.74*Math.hypot(e[1],e[9])+Math.min(0,.33*e[5])>.05)
      assert.ok(hand.distanceTo(read('舞者',i))>.4)
    }
  }
}
assert.ok(ticks>5000)
console.log('OK | 粉钻 ·',ticks,'dance frames, lift and post clearance, planted feet, grip, bow, fan, rewind')

const bank=screenTracks(8192,assert.fail)
const media=Object.keys(recorded).filter(n=>n.startsWith('18-'))
  .map(name=>({name,size:recorded[name][0],url:'file:///'+name}))
assert.equal(bank.scan(media),media.length)
const route=(t,face='long1')=>bank.route(face,17,t)
const patch=({clip,time})=>diamondShot(clip.diamondCrop,clip.offset,time)
let tracked=0,alternate=0
for(let i=0;i<part.duration*24;i++){
  const t=i/24,shot=route(t)
  if(shot?.dark){assert.ok(shot.tail&&t>266.6);continue}
  assert.ok(shot)
  const data=shot.clip.diamondCrop?patch(shot):shot
  assert.ok(data)
  if(shot.clip.surface==='wide')tracked++
  else {assert.equal(shot.clip.surface,'venue');alternate++}
  const [x,y,w,h]=data.region
  assert.ok(x>=0&&y>=0&&x+w<=1&&y+h<=1&&w>.3&&h>.15)
  assert.ok(data.rig.every(Number.isFinite)&&data.pendant.every(Number.isFinite))
  assert.ok(data.rig[2]>0&&data.rig[3]>0&&data.pendant[2]>0)
  if(i%11===0){
    for(const face of faces)assert.equal(route(t,face).clip,shot.clip)
    for(const face of ['tower1a','tower4b']){
      const tower=route(t,face)
      assert.ok(!tower?.pendant&&!tower?.clip.diamondCrop)
    }
  }
}
assert.ok(tracked>5200&&alternate>1100)
for(const t of [16.67,28,35,91,97])assert.equal(route(t).clip.surface,'venue')
for(const t of [16.7,27.95,46,93.2,99.2,156.08,231])assert.equal(route(t).clip.surface,'wide')
const white=patch(route(156.08))
assert.notDeepEqual(patch(route(155)).rig,white.rig)
assert.deepEqual(patch(route(156.08)),white)
assert.equal(bank.route('long1',16,156.08),null)
const primary=route(156.08).clip.file,venue=route(35).clip.file
bank.scan(media.filter(f=>f!==venue))
assert.equal(patch(route(35)),null)
assert.equal(patch(route(97)),null)
bank.scan([{...primary,size:primary.size+1},venue])
assert.equal(route(156.08).clip.diamondCrop,undefined)
assert.equal(bank.add([primary]),1)
assert.equal(route(156.08).clip.diamondCrop,undefined)
assert.equal(route(156.08).clip.diskURL,undefined)
console.log('OK | 粉钻 ·',tracked,'tracked frames,',alternate,'alternate frames, tower isolation and manual overrides')
