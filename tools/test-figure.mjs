import assert from 'node:assert/strict'
import {Group,Vector3} from '../game/lib/three.module.min.js'
import {stageDouble} from '../game/diamond-standin.js'
import {layers,bindPose,palette,hairShade} from '../game/figure-data.js'
import {fitting,outfitFor} from '../game/wardrobe.js'
import {tracks,sample} from '../game/show.js'
import {Desk} from '../game/desk.js'
import {cityAt} from '../game/luocheng.js'
import {court} from '../game/luo-dance.js'
import {cartRise,plinthRise,lecternCue} from '../game/athena.js'
import {deck,deckHeight} from '../game/layout.js'

const floor=new Group(),form=stageDouble(floor),desk=new Desk()
const {body,bones,skeleton}=form,garments=new Set(),ensembles=new Set()
const boneNames=Object.keys(bindPose)
const near=(a,b,eps=.0001)=>assert.ok(Math.abs(a-b)<eps,a+' ≠ '+b)
const point=(bone,p)=>new Vector3(...p).applyQuaternion(bones[bone].quaternion).add(bones[bone].position)
const endpoint=(name,len)=>point(name,[0,-len,0])
const fingerBones=boneNames.filter(k=>/^(thumb|index|middle|ring|little)\.0[123]\.[LR]$/.test(k))
assert.equal(fingerBones.length,30)
function localTo(bone,world){
  return world.clone().sub(bones[bone].position).applyQuaternion(bones[bone].quaternion.clone().invert())
}
function tip(key){
  const [a,,b]=bindPose[key]
  return point(key,b.map((v,i)=>v-a[i]))
}
function checkHands(closed){
  for(const side of ['L','R']){
    const pivot=bones['hand.'+side].position
    for(const name of ['palm','wrist'])near(pivot.distanceTo(bones[name+'.'+side].position),0)
  }
  for(const key of fingerBones){
    const [p,parent]=bindPose[key]
    const at=localTo(parent,bones[key].position)
    near(at.distanceTo(new Vector3(...p).sub(new Vector3(...bindPose[parent][0]))),0,.00001)
    if(!key.endsWith('.L')||!closed)continue
    const local=localTo('hand.L',tip(key))
    const [x,y,z]=bindPose[key][2],wrist=bindPose['hand.L'][0]
    near(local.distanceTo(new Vector3(x-wrist[0],z-wrist[2],wrist[1]-y)),0,.00001)
    if(key.includes('.03.'))near(Math.hypot(local.x+.035,local.z-.046),key.startsWith('thumb')?.027:.024,.002)
  }
}
let poses=0
function frame(id,s,lift=null,close=false){
  const q=desk.frame(id<0?s:tracks[id].start+s,0,.45,id<0?cityAt:sample)
  if(lift!==null)q.lift=lift
  floor.position.y=deckHeight(q.lift)
  form.set(q,undefined,close)
  const look=fitting(q)
  assert.equal(body.visible,!!look)
  if(!look)return
  const outfit=outfitFor(look,id,q.s,close)
  const motion=body.userData.motion
  outfits(outfit,look)
  assert.deepEqual(body.userData.layers,outfit.layers)
  assert.equal(outfit.layers.filter(k=>['locks','sweep','gust','crest','parted'].includes(k)).length,1)
  assert.equal(outfit.layers.includes('parted'),outfit.layers.includes('rose'))
  assert.equal(outfit.layers.includes('rose'),close&&id===21)
  assert.equal(outfit.layers.includes('crest'),outfit.layers.includes('visor'))
  assert.equal(outfit.layers.includes('visor'),close&&(id===32&&q.s>=1010.84||id===33||id===34))
  assert.equal(body.userData.ensemble,outfit.name)
  assert.equal(outfit.layers.includes('regalia'),id===10)
  floor.updateMatrixWorld(true)
  skeleton.update()
  assert.ok(skeleton.boneMatrices.every(Number.isFinite))
  for(const k of ['L','R']){
    const boot=bones['boot.'+k]
    const flight=motion?.run?.126*motion.run*Math.max(0,(k==='R'?-1:1)*Math.cos(motion.stride)):0
    near(boot.position.y,.103+flight)
    const support=id===10?deck.y+cartRise+plinthRise:floor.position.y+(body.userData.dune?.y??q.effect?.seatY??0)
    near(boot.getWorldPosition(new Vector3()).y,support+.103+flight)
    near(endpoint('thigh.'+k,.421).distanceTo(bones['shin.'+k].position),0)
    near(endpoint('shin.'+k,.403).distanceTo(boot.position),0,.001)
    near(endpoint('arm.'+k,.31).distanceTo(bones['fore.'+k].position),0)
    near(endpoint('fore.'+k,.277).distanceTo(bones['hand.'+k].position),0)
    near(bones['cap.'+k].position.distanceTo(bones['arm.'+k].position),0)
  }
  near(form.target.distanceTo(bones.head.getWorldPosition(new Vector3())),0)
  const cap=point('mic',[-.035,.122,.046])
  const cue=id===10?lecternCue(q.s):null
  if(motion?.keys){
    near(cap.distanceTo(new Vector3(0,1.133,.292)),0)
    assert.ok(cap.distanceTo(point('head',[0,.059,.141]))<.135)
    for(const k of ['L','R']){
      const end=tip('middle.03.'+k)
      assert.ok(end.y>.745&&end.y<.819&&end.z>.39&&end.z<.574,'keyboard '+s+' '+end.toArray())
    }
  }else if(!cue||cue.mic.grasp===1){
    near(cap.distanceTo(point('hand.L',[-.035,.122,.046])),0,.00001)
    near(bones.mic.position.distanceTo(bones['hand.L'].position),0,.00001)
  }
  if(cue){
    assert.deepEqual(outfit.layers,close?['base','locks','tailor','suit','sash','regalia','ruff']:
      ['base','sweep','tailor','high','sash','regalia'])
    if(!cue.mic.lift)near(cap.distanceTo(point('lectern',[.015,1.553,.187])),0,.00001)
    if(!cue.wand.lift)near(bones.baton.position.distanceTo(point('lectern',bindPose.baton[0])),0,.00001)
    if(cue.wand.grasp===1)near(bones.baton.position.distanceTo(point('hand.R',[0,-.07425,0])),0,.00001)
  }
  if(!motion?.keys&&!motion?.low&&(!cue||cue.mic.lift===1)&&!q.effect?.micLow&&(!q.diamond||s<155||s>160&&s<237))
    near(cap.distanceTo(point('head',[0,.059,.141])),0,.002)
  if(q.effect?.micLow===1)assert.ok(cap.y<bones.head.position.y-.19)
  if(motion?.low===1)assert.ok(cap.y<bones.head.position.y-.24)
  checkHands(!motion?.keys&&(!cue||cue.mic.grasp===1))
  poses++
  return {q,cap,pose:Array.from(skeleton.boneMatrices)}
}
function outfits(outfit,look){
  ensembles.add(JSON.stringify([outfit.layers,Object.entries(outfit.colors).sort()]))
  for(const layer of outfit.layers){
    assert.ok(layers[layer],layer)
    garments.add(layer)
  }
  assert.notEqual(outfit.layers.includes('belt'),outfit.layers.includes('sash'))
  assert.equal(body.userData.costume,look)
  const visible=body.children.filter(m=>m.isSkinnedMesh&&m.visible).map(m=>m.name.split(' / ')[1])
  assert.deepEqual(new Set(visible),new Set(outfit.layers))
}
for(const t of tracks){
  for(let s=0;s<t.duration;s+=9.125){
    frame(t.id,s)
    frame(t.id,s,null,true)
  }
}
for(let s=0;s<288;s+=1.5)frame(-1,s)
for(let s=147;s<161;s+=1/24)frame(17,s)
for(const t of [0,15,16.22,284,287])assert.equal(frame(-1,t),undefined)
for(const t of [16.23,42,231,283.99])assert.ok(frame(-1,t))
for(const id of [1,7,13,14,20,25,35])assert.equal(frame(id,80),undefined)
assert.equal(frame(17,257),undefined)
assert.ok(frame(17,151.4)&&bones['hand.R'].position.x<-.64)
const raised=frame(17,156.49,1)
assert.ok(raised.cap.y>bones.head.position.y+.08&&bones['hand.L'].position.z>.53)
assert.ok(frame(17,187,0)&&bones.head.position.y<1.3)
for(const t of [20.6,39,78,115,148,163,184.5,210,216,254]){
  frame(10,t,0)
  const head=form.target.clone()
  frame(10,t,1)
  near(head.distanceTo(form.target),0)
}
frame(-1,43)
assert.deepEqual(frame(17,156.49,1).pose,raised.pose)
const handsFree=frame(10,33)
const loose=localTo('palm.L',tip('index.03.L'))
frame(10,64)
assert.ok(loose.distanceTo(localTo('palm.L',tip('index.03.L')))>.07)
const transfer=frame(10,145.21)
assert.ok(point('baton',[0,.34,0]).x>bones.baton.position.x+.23)
frame(2,140)
assert.deepEqual(frame(10,33).pose,handsFree.pose)
assert.deepEqual(frame(10,145.21).pose,transfer.pose)
for(const [a,z] of [[57,60],[90,93],[108,118],[140,164.9],[237,240]]){
  let prev
  for(let i=a*60;i<=z*60;i++){
    frame(10,i/60)
    const joints=['hand.L','fore.L','fore.R','hand.R','baton','mic'].map(k=>bones[k].position.clone())
    if(prev)joints.forEach((p,j)=>assert.ok(p.distanceTo(prev[j])<.045,'hand-off at '+i/60))
    prev=joints
  }
}
assert.deepEqual([...garments].sort(),Object.keys(layers).filter(k=>!k.startsWith('prop_')).sort())

// A hair change should overwrite only the byte mask, even for a jump
// between two inserts with different hair colours. No changing buffers
// while the side relay renders its own level of detail.
const bases=body.children.filter(m=>m.name==='Wardrobe / base')
const masks=bases.map(m=>m.geometry.attributes.hairContact)
const totals={}
const fibreId=Object.keys(palette).indexOf('filament')
const fibreCache=new Map()
for(const [key,id,s,film] of [['parted',21,203.25,true],['crest',33,42.83,true],
    ['locks',10,97,true],['sweep',10,97,false],['gust',17,151,true],['parted',21,203.25,true]]){
  frame(id,s,null,film)
  assert.ok(body.userData.layers.includes(key))
  const locks=body.children.filter(m=>m.name==='Wardrobe / '+key)
  let fibres=0
  for(const mesh of locks){
    const g=mesh.geometry,{lockWidth,fabric,position,ribbon}=g.attributes
    assert.ok(mesh.visible)
    if(!lockWidth){
      assert.ok(!Array.isArray(mesh.material))
      assert.ok(!g.groups.length)
      for(let i=0;i<fabric.count;i++)assert.notEqual(fabric.getX(i),fibreId)
      continue
    }
    assert.ok(lockWidth.array instanceof Int8Array&&!lockWidth.normalized)
    assert.equal(lockWidth.count,position.count)
    assert.equal(lockWidth.itemSize,3)
    const [mass,fine]=mesh.material
    assert.ok(!mass.transparent&&mass.depthWrite)
    assert.ok(fine.transparent&&fine.forceSinglePass&&!fine.depthWrite)
    assert.ok(fine.defines.FINE_FIBRES)
    // The fine pass may start in the middle of a Blender chunk or
    // be followed by another opaque batch. Every index is used once.
    let next=0,groups=0
    for(const {start,count,materialIndex} of g.groups){
      assert.equal(start,next)
      assert.ok(count>0&&count%3===0)
      next+=count
      if(materialIndex===1){
        assert.ok(start>=g.userData.wideCount)
        groups++
        fibres+=count
      }
      for(let i=start;i<next;i++){
        const v=g.index.getX(i)
        assert.equal(+(fabric.getX(v)===fibreId),materialIndex)
        if(!materialIndex)continue
        const w=g.index.getX(i%3===2?i-2:i+1)
        if(ribbon.getY(v)!==ribbon.getY(w))continue
        for(let j=0;j<3;j++)assert.equal(lockWidth.array[v*3+j],lockWidth.array[w*3+j])
      }
    }
    assert.equal(next,g.index.count)
    assert.ok(groups)
    let mid=0,missing=0,peak=0
    for(let i=0;i<position.count;i++){
      const width=Math.hypot(lockWidth.getX(i),lockWidth.getY(i),lockWidth.getZ(i))
      if(fabric.getX(i)!==fibreId){assert.equal(width,0);continue}
      if(ribbon.getY(i)>1/255&&ribbon.getY(i)<1){
        mid++;if(!width)missing++
        peak=Math.max(width,peak)
      }
    }
    assert.ok(mid>0&&missing===0&&peak>8&&peak<127,key+' cross sections '+[mid,missing,peak])
    if(fibreCache.has(mesh))assert.equal(lockWidth,fibreCache.get(mesh))
    fibreCache.set(mesh,lockWidth)
    for(const [close,h] of [[true,720],[false,540],[true,1080]]){
      form.detail(close,h)
      assert.equal(g.attributes.lockWidth,lockWidth)
      assert.equal(g.drawRange.count,close?g.index.count:g.userData.wideCount)
      assert.equal(fine.uniforms.rasterHeight.value,h)
    }
  }
  assert.ok(fibres>0)
  assert.equal(bases.length,hairShade[key].length)
  let brow=0,nape=0,ear=0
  for(const [i,mesh] of bases.entries()){
    const {position,hairContact,fabric}=mesh.geometry.attributes
    assert.equal(hairContact,masks[i])
    assert.ok(hairContact.normalized&&hairContact.itemSize===1)
    assert.equal(hairContact.count,position.count)
    assert.equal(Buffer.from(hairContact.array).toString('base64'),hairShade[key][i])
    for(let j=0;j<position.count;j++){
      const y=position.getY(j),z=position.getZ(j),occlusion=hairContact.getX(j)
      if(y<1.439||fabric.getX(j)>2)assert.equal(occlusion,0)
      if(y>1.62&&y<1.664&&z>.08)brow+=occlusion
      if(y<1.55&&z<-.04)nape+=occlusion
      if(fabric.getX(j)===2)ear+=occlusion
    }
    const version=hairContact.version
    form.detail(false);form.detail(true)
    frame(id,s+.16,null,film)
    assert.equal(hairContact.version,version)
  }
  assert.ok(brow>0&&ear>0&&nape>0,key+' '+[brow,ear,nape])
  if(totals[key])near(totals[key],brow)
  totals[key]=brow
}
assert.equal(new Set(Object.values(totals)).size,5)
assert.ok(totals.gust>totals.crest*2)
console.log('OK | five baked hair masks, forehead, ear, neck and stable buffers across seeks')
console.log('OK | five haircuts,',fibreCache.size,'fibre chunks, shared chords, main/relay pixel coverage and distance culling')

// Clench, unfurl and seek from another costume. A palm-only mesh may
// superficially match the wrist position but fails the fingertip checks.
const rightTip=name=>localTo('palm.R',tip(name+'.03.R'))
const shut=frame(12,246.34)
const closed=rightTip('middle')
assert.ok(closed.y>-.07&&closed.x>.01)
const thumb=rightTip('thumb')
assert.ok(thumb.z<.023&&thumb.y<-.08)
frame(12,246.54)
const opening=rightTip('middle')
assert.ok(opening.y<closed.y-.016&&opening.y>-.16)
frame(12,246.72)
assert.ok(rightTip('middle').y<-.157&&rightTip('thumb').z>.06)
assert.ok(rightTip('index').distanceTo(rightTip('little'))>.08)
frame(17,151.4)
assert.ok(rightTip('middle').y<-.154)
frame(2,135)
assert.deepEqual(shut.pose,frame(12,246.34).pose)
for(const [id,a,z] of [[12,194.5,197],[12,245.7,247],[17,154.9,160],[2,139.1,141.8]]){
  let prev
  for(let i=Math.round(a*60);i<=z*60;i++){
    frame(id,i/60)
    const next=['palm.L','wrist.L','fore.L','bend.L'].map(k=>bones[k].quaternion.clone())
    if(prev)next.forEach((p,j)=>assert.ok(p.angleTo(prev[j])<.37,'arm discontinuity at '+i/60))
    prev=next
  }
}
const skinBones=new Set(),plateBones=new Set()
let vertices=0,triangles=0
const names=Object.keys(palette)
for(const mesh of body.children.filter(m=>m.isSkinnedMesh)){
  const {index,attributes:{position,skinIndex,skinWeight,fabric}}=mesh.geometry
  assert.equal(index.count%3,0)
  vertices+=position.count;triangles+=index.count/3
  for(const i of index.array)assert.ok(i<position.count)
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i)
    assert.ok(fabric.getX(i)<names.length)
    let sum=0
    for(let j=0;j<4;j++){
      const key=boneNames[skinIndex.array[i*4+j]],w=skinWeight.array[i*4+j]
      sum+=w
      if(!w)continue
      assert.ok(key)
      if(names[fabric.getX(i)]==='skin')skinBones.add(key)
      if(/\/ (silver|cuirass)$/.test(mesh.name))plateBones.add(key)
      if(y<.68&&names[fabric.getX(i)]==='trouser'&&/^(shin|thigh)/.test(key))
        assert.ok(key.endsWith(x<0?'.R':'.L'),'crossed leg seam')
    }
    assert.equal(sum,255)
  }
}
for(const key of fingerBones){
  assert.ok(skinBones.has(key),'unweighted finger '+key)
  assert.ok(plateBones.has(key),'unweighted plate '+key)
}
// Deduplicate exported batch boundaries in the fitted pose. Open edges
// at the wrist or below the elbow indicate a missing strip of faces.
const border=new Set(),contacts={}
frame(2,135)
for(const mesh of body.children.filter(m=>m.isSkinnedMesh&&/ (base|knit)$/.test(m.name))){
  const {index,attributes:{position,skinIndex,fabric}}=mesh.geometry
  const ids=[]
  for(let i=0;i<position.count;i++){
    if(names[fabric.getX(i)]!=='skin'||position.getY(i)>1.48)continue
    const key=boneNames[skinIndex.getX(i)]
    if(!/^(arm|cap|bend|fore|wrist|palm|thumb|index|middle|ring|little)\./.test(key))continue
    const side=key.at(-1),p=new Vector3().fromBufferAttribute(position,i)
    if(position.getY(i)<1.235)ids[i]=p.toArray().map(x=>Math.round(x*10000)).join(',')
    if(!fingerBones.includes(key))continue
    const world=mesh.getVertexPosition(i,p)
    const h=localTo('hand.'+side,world)
    const r=side==='L'?Math.hypot(h.x+.035,h.z-.046):Math.hypot(h.x,h.y+.07425)
    const digit=key.replace(/\.0\d/,'')
    contacts[digit]=Math.min(contacts[digit]??1,r)
  }
  for(let j=0;j<index.count;j+=3)for(let k=0;k<3;k++){
    const a=ids[index.array[j+k]],b=ids[index.array[j+(k+1)%3]]
    if(!a||!b||a===b)continue
    const edge=a<b?a+'|'+b:b+'|'+a
    if(!border.delete(edge))border.add(edge)
  }
}
assert.equal(border.size,0,'arm seam')
assert.equal(Object.keys(contacts).length,10)
for(const [name,r] of Object.entries(contacts)){
  assert.ok(r>.012&&r<.019,name+' grip radius '+r)
}
console.log('OK | thirty attached digits, finger plates, grip radii, cuff seams, clench and release')
for(const lift of [0,.42,1]){
  frame(17,128,lift)
  const base=body.children.filter(m=>m.isSkinnedMesh&&m.name.endsWith('/ base'))
  const sole={L:Infinity,R:Infinity}
  for(const mesh of base){
    const {position,skinIndex}=mesh.geometry.attributes
    const v=new Vector3()
    for(let i=0;i<position.count;i++){
      if(position.getY(i)>.01)continue
      const key=boneNames[skinIndex.getX(i)]
      assert.match(key,/^boot\.[LR]$/)
      mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld)
      sole[key.at(-1)]=Math.min(sole[key.at(-1)],v.y)
    }
  }
  for(const y of Object.values(sole))near(y,floor.position.y,.003)
}
// The spectator lens and the side relay share geometry, never draw ranges.
for(const [id,s] of [[17,151],[12,246.8],[10,213],[2,142],[-1,110]]){
  frame(id,s)
  const visible=body.children.filter(m=>m.visible&&m.isSkinnedMesh)
  const count=close=>{
    form.detail(close)
    let n=0
    for(const {geometry:g} of visible){
      assert.equal(g.drawRange.start,0)
      assert.equal(g.drawRange.count%3,0)
      assert.ok(g.drawRange.count>=0&&g.drawRange.count<=g.index.count)
      if(close)assert.equal(g.drawRange.count,g.index.count)
      n+=g.drawRange.count/3
    }
    return n
  }
  const wide=count(false),detail=count(true)
  assert.ok(wide>0&&wide<detail*.8)
  assert.equal(count(false),wide)
  assert.equal(count(true),detail)
}
assert.equal(ensembles.size,37)
console.log('OK |',poses,'visible poses |',ensembles.size,'wardrobe combinations |',garments.size,'layers |',boneNames.length,'bones |',vertices,'vertices |',triangles,'triangles across wardrobe')

// Test the instanced robes separately from the principal's skeleton. The
// first two rings must stay inside the sash at every bow angle.
const arena=new Group(),show=court(arena,{})
const jacket=arena.getObjectByName('斗笠阵 · 上衣')
assert.equal(jacket.count,18)
const cloth=jacket.geometry
for(const pose of cloth.morphAttributes.position){
  for(let i=0;i<pose.count;i++){
    const v=new Vector3().fromBufferAttribute(pose,i)
    if(v.y<.07)assert.ok(Math.hypot(v.x,v.z/.94)<.187)
  }
}
const pair=['飞天','飞天乙'].map(name=>({
  aerial:arena.getObjectByName(name),
  silk:['右袖','左袖','右腰','左腰'].map(k=>arena.getObjectByName(name+' · '+k)),
  pins:['抛花','握篮','右结','左结'].map(k=>arena.getObjectByName(name+' · '+k)),
  basket:arena.getObjectByName(name+' · 花篮')
}))
for(const t of [0,9,26,32,42,52,71,99,100,103,108,116,126,157,179,189,194.84,201,210,230.99,231,231.4,235,241,245,252,259.82,261,277,281,241]){
  show(cityAt(t))
  const weights=jacket.morphTexture.image.data
  for(let i=0;i<18;i++){
    const mix=weights.subarray(i*4,i*4+4)
    assert.ok(mix.every(w=>w>=-1e-6&&w<=1))
    near(mix.reduce((a,b)=>a+b),1)
  }
  for(const [id,{aerial,silk,pins,basket}] of pair.entries()){
    const local=t-id*.43
    assert.equal(aerial.visible,local>99&&local<261)
    for(const [j,m] of silk.entries()){
      assert.equal(m.visible,aerial.visible)
      if(!m.visible)continue
      const pin=pins[j].getWorldPosition(new Vector3())
      const start=new Vector3().fromBufferAttribute(m.geometry.attributes.position,3)
      near(pin.distanceTo(start),0,.0001)
      if(j===1)near(basket.getWorldPosition(new Vector3()).distanceTo(pin),0)
      const data=m.geometry.attributes.position.array
      assert.ok(data.every(Number.isFinite))
      for(let k=1;k<data.length;k+=3)assert.ok(data[k]>=deckHeight(0))
    }
  }
}
show(sample(0))
assert.ok(!jacket.parent.visible)
console.log('OK | 18 instanced robes | waist fit, bows, two aerial turns, baskets and 8 ribbon anchors')
