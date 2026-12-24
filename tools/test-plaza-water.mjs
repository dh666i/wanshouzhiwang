import assert from 'node:assert/strict'
import {Vector3,Vector4,Group} from '../game/lib/three.module.min.js'
import {buildExterior} from '../game/exterior.js'
import {jetsPerPool,nozzleCount,waterLifetime,waterScore,waterVoices} from '../game/plaza-water.js'
import {tracks,sample} from '../game/show.js'
import {cityAt,luocheng} from '../game/luocheng.js'
import {isHouseFilm} from '../game/house-cues.js'
import {snowMarks} from '../game/weather-cues.js'
import {earlyLanterns,lanternReleases,lanternClimax} from '../game/sky-cues.js'
import {salvos,gathering} from '../game/concert-cues.js'

// Invert the outer paving independently of the shader. At a corner
// both the radius and arc length limit the room for a splash.
function patch(x,z){
  let r=Math.hypot(x,z)-79
  for(let j=0;j<5;j++){
    const a=94+r,b=64+r,u=(x/a)**2,v=(z/b)**2
    r+=(u+v-1)/(2*(u/a+v/b))
  }
  const angle=Math.atan2(x/(94+r),z/(64+r))*8/Math.PI
  const gate=Math.round(angle),offset=angle-gate
  const flank=(Math.abs(Math.abs(offset)-.215)-.136)*(r+79)*Math.PI/8
  const ends=Math.max(151-r,r-225)
  const wall=Math.hypot(Math.max(0,flank+2.2),Math.max(0,ends+2.2))+
    Math.min(0,Math.max(flank,ends)+2.2)-2.2
  return {gate:(gate+16)%16,side:Math.sign(offset),row:+(r>187.5),
    margin:Math.min(-wall,Math.abs(r-187.5)-3.1)}
}
const root=new Group()
const step=buildExterior(root,{pixel:{value:800},skyStage:{value:new Vector4()}})
const outside=new Vector3(0,18,318),inside=new Vector3(0,13,52)
const at=(id,s)=>id===37?cityAt(s):sample(tracks[id].start+s)
const key='场馆 · 水岸喷泉'
const active=at(24,lanternClimax+1.86)
step(inside,active,true)
assert.equal(root.getObjectByName(key),undefined)
step(outside,active,true)
const jets=root.getObjectByName(key)
const spray=root.getObjectByName('场馆 · 水花与涟漪')
assert.ok(jets.visible&&spray.parent===jets)
const {wave,dye}=jets.material.uniforms
assert.equal(wave,spray.material.uniforms.wave)
assert.equal(dye,spray.material.uniforms.dye)
assert.equal(nozzleCount,832)
assert.equal(jetsPerPool,13)
const {basin,reach,group}=jets.geometry.attributes
for(const key of ['basin','reach','group']){
  const attr=jets.geometry.attributes[key]
  assert.equal(attr,spray.geometry.attributes[key])
  assert.equal(attr.count,2*nozzleCount*waterVoices)
}
for(let j=0;j<basin.count;j++){
  const i=j%nozzleCount
  assert.equal(basin.getW(j),Math.floor(j/(2*nozzleCount)))
  assert.equal(reach.getW(j),Math.floor(j/nozzleCount)%2)
  for(const attr of [basin,reach,group])for(const axis of ['getX','getY','getZ'])
    assert.equal(attr[axis](i),attr[axis](j))
}
const gates=new Set(),pools=new Map()
let margin=Infinity,spacing=Infinity,latest=0
for(let i=0;i<nozzleCount;i++){
  const x=basin.getX(i),z=basin.getZ(i),dx=reach.getX(i),dz=reach.getY(i)
  const site=patch(x,z)
  const pool=[site.gate,site.side,site.row].join('/')
  assert.equal(site.side,group.getY(i))
  assert.equal(site.row,group.getZ(i))
  gates.add(site.gate)
  if(!pools.has(pool))pools.set(pool,[])
  const landings=pools.get(pool)
  for(const [a,b] of landings)spacing=Math.min(spacing,Math.hypot(x+dx-a,z+dz-b))
  landings.push([x+dx,z+dz])
  for(let j=0;j<=52;j++){
    const t=j/52,spot=patch(x+t*dx,z+t*dz)
    assert.equal([spot.gate,spot.side,spot.row].join('/'),pool)
    margin=Math.min(margin,spot.margin)
    assert.ok(spot.margin>1.9,'edge at '+i+' / '+t)
  }
  // Ring is 2.46 m, larger than either the foam or drop travel.
  for(let n=0;n<48;n++){
    const a=n*Math.PI/24
    assert.ok(patch(x+dx+2.46*Math.cos(a),z+dz+2.46*Math.sin(a)).margin>0)
  }
  const b=reach.getZ(i),swell=1-b*b,row=group.getZ(i),p=group.getX(i)
  const delay=Math.max(p*.72+.63*row+.41*(1+b*group.getY(i)),
    .32*p+.91*row+.66*Math.abs(b),.38*(1-p)+.65*(1-row)+.69*swell,.14*row+.09*p)
  const apex=7.6*(.45+.55*swell)*(.92+.085*group.getW(i)-.21*row)
  latest=Math.max(latest,delay+Math.sqrt(8*apex/9.81)+1.16+.67)
}
assert.equal(gates.size,16)
assert.equal(pools.size,64)
for(const group of pools.values())assert.equal(group.length,jetsPerPool)
assert.ok(spacing>1.31,'nearest splash '+spacing)
assert.ok(latest<waterLifetime,'last splash '+latest)
const verify=(q,on=true,eye=outside)=>{
  step(eye,q,on)
  const n=jets.geometry.instanceCount/(2*nozzleCount)
  assert.ok(Number.isInteger(n)&&n>=0&&n<=waterVoices)
  assert.equal(jets.visible,n!==0)
  assert.equal(jets.geometry.instanceCount,spray.geometry.instanceCount)
  for(let k=n;k<waterVoices;k++)assert.deepEqual(wave.value[k].toArray(),[0,0,0,0])
  return wave.value.slice(0,n).map((v,i)=>[...v.toArray(),dye.value[i].getHex()])
}
let count=0,peak=0
for(const [code,events] of Object.entries(waterScore)){
  const id=Number(code),part=id===37?luocheng:tracks[id]
  assert.ok(!isHouseFilm(id))
  assert.equal(verify(at(id,events[0].at-.001)).length,0)
  assert.equal(verify(at(id,0)).length,0)
  for(const [i,event] of events.entries()){
    assert.ok(event.at>0&&event.at<part.duration&&(!i||event.at-events[i-1].at>.15999))
    assert.ok(event.power>0&&event.power<=1&&[0,1,2,3].includes(event.style))
    const q=at(id,event.at)
    const v=verify(q)
    assert.ok(v.length>0,'silent water cue '+id+' '+event.at)
    const row=v.at(-1)
    assert.ok(row[0]<1e-6)
    assert.equal(row[1],event.power)
    assert.equal(row[2],event.style)
    assert.equal(row[4],event.color)
    peak=Math.max(peak,v.length)
    count++
  }
  assert.equal(verify({...at(id,part.duration-.001),s:part.duration}).length,0)
}
assert.equal(count,174)
for(const [id,times] of [[0,[205.78,214.67,223.11]],[6,[204.03,215.6,229.42]],[19,[255.94,273.1,281.98,284.7,295.74]]]){
  for(const at of times)assert.ok(waterScore[id].some(q=>q.at===at))
}
assert.equal(peak,waterVoices)
assert.equal(peak,3)
assert.equal(Object.keys(waterScore).length,31)
assert.deepEqual(waterScore[24].map(e=>e.at),[...earlyLanterns,...lanternReleases])
const salute=salvos[35].find(([,type])=>type==='century')[0]+gathering
assert.ok(waterScore[35].some(e=>e.at===salute))
for(let s=snowMarks.hold;s<snowMarks.release;s+=.1)assert.equal(verify(at(21,s)).length,0)
assert.equal(verify(at(21,snowMarks.release)).length,1)
const saved=verify(active)
for(const mask of [{preview:true},{pattern:true},{recap:1},{hold:1},{houseUp:1},{effect:{dark:1}},{diamond:{blackout:0}}])
  assert.equal(verify({...active,...mask}).length,0)
assert.equal(verify(active,false).length,0)
assert.equal(verify(active,true,inside).length,0)
assert.equal(verify(at(1,102)).length,0)
for(const id of [27,34]){
  const part=tracks[id]
  const fade=verify(at(id,part.duration-.375))
  assert.ok(fade.length>0)
  assert.equal(fade.at(-1)[3],.5)
}
verify(at(35,76.93))
assert.deepEqual(verify(active),saved)
assert.deepEqual(verify({...active,playing:false}),saved)
console.log('OK |',count,'timed water cues,',pools.size,'ponds,',nozzleCount,
  'jets, margins',margin.toFixed(2),'m, impact spacing',spacing.toFixed(2),'m, last foam',latest.toFixed(2),'s')
