import assert from 'node:assert/strict'
import {Group,Matrix4,Vector3} from '../game/lib/three.module.min.js'
import {deck,flipPanel,support} from '../game/layout.js'
import {cityAt,luocheng} from '../game/luocheng.js'
import {court} from '../game/luo-dance.js'
import {casts,flightAt,luoLights} from '../game/luo-cues.js'
import {releaseAt} from '../game/luo-flight.js'
import {directedShot} from '../game/director.js'

const arena=new Group(),render=court(arena,{})
const get=name=>arena.getObjectByName(name)
const hats=get('斗笠阵 · 斗笠'),coats=get('斗笠阵 · 上衣')
const xyz=Array.from({length:18},()=>new Vector3())
const m=new Matrix4()
let closest=Infinity
for(let k=0;k<2880;k++){
  const t=k/10,state=cityAt(t),{pair,solo}=state.luo
  render(state)
  for(const [id,p] of pair.entries()){
    if(!p.weight)continue
    const node=get(id?'飞天乙':'飞天')
    assert.ok(node.position.distanceTo(new Vector3(p.x,p.y,p.z))<1e-6)
    assert.ok(p.y>=deck.y+1&&p.y+1.08<deck.y+flipPanel.height+5.05)
    assert.ok(Math.abs(p.x)<support.x-1.5&&Math.abs(p.z)<support.z-1.5)
    assert.ok(Math.hypot(p.x-pair[1-id].x,p.z-pair[1-id].z)>9)
  }
  for(const [i,hat] of xyz.entries()){
    hats.getMatrixAt(i,m)
    hat.setFromMatrixPosition(m)
    for(let j=0;j<i;j++)closest=Math.min(closest,hat.distanceTo(xyz[j]))
    coats.getMatrixAt(i,m)
    if(solo.weight>.25)assert.ok(Math.hypot(m.elements[12]-solo.x,m.elements[14]-solo.z)>.71)
  }
  if(directedShot(luocheng,t).name==='飞天跟拍')assert.equal(pair[0].weight,1)
}
assert.ok(closest>.69,String(closest))
assert.ok(flightAt(108,0).x<0&&flightAt(110,0).x>0)
assert.ok(flightAt(226,0).x>0&&flightAt(227,0).x<0)
assert.ok(flightAt(235,0).y+1.5<flightAt(235,1).y)
assert.ok(flightAt(239,0).x<0&&flightAt(240,0).x>0)
assert.equal(luoLights(194.84).hit,1)
assert.equal(luoLights(214).ring,1)
assert.equal(luoLights(249).ring,0)
assert.equal(luoLights(249).cross,0)
const rain=get('洛城 · 手抛花瓣').geometry
const emit=rain.attributes.nozzle
let j=0
for(const id of [0,1])for(const mark of casts){
  const t=mark+id*.43
  render(cityAt(t))
  const hand=get((id?'飞天乙':'飞天')+' · 抛花').getWorldPosition(new Vector3())
  assert.ok(releaseAt(t,id).distanceTo(hand)<1e-5)
  assert.ok(new Vector3().fromBufferAttribute(emit,j).distanceTo(hand)<1e-5)
  assert.ok(Math.abs(emit.getW(j)-t)<.0001)
  j+=mark<194?112:186
}
assert.equal(j,rain.instanceCount)
assert.equal(render.headCount,21)
const focus=new Vector3()
function headSample(t){
  render(cityAt(t))
  const result=[]
  for(const [id,name] of ['飞天','飞天乙','白衣'].entries()){
    const bun=get(name+' · 发髻'),figure=get(name)
    const pos=render.headAt(focus,id)
    if(!figure.visible){assert.equal(pos,null);continue}
    assert.equal(bun.parent,figure)
    assert.ok(pos.distanceTo(bun.localToWorld(new Vector3(0,.065,0)))<1e-7)
    result.push(pos.toArray(),bun.quaternion.toArray())
    for(const side of ['左坠','右坠']){
      const pin=get(name+' · '+side)
      assert.equal(pin.parent,bun)
      assert.ok(Math.abs(pin.position.x)>.122)
      assert.ok(pin.quaternion.toArray().every(Number.isFinite))
      result.push(pin.quaternion.toArray())
    }
  }
  const hair=get('斗笠阵 · 低髻')
  for(let i=0;i<18;i++){
    const p=render.headAt(focus,3+i)
    if(!hair.visible){assert.equal(p,null);continue}
    hair.getMatrixAt(i,m)
    assert.ok(p.distanceTo(hair.localToWorld(new Vector3(0,.014,0).applyMatrix4(m)))<1e-7)
  }
  return result
}
const tossed=headSample(237.06)
assert.ok(tossed.length>=8)
const turned=headSample(238.42)
for(let i=1;i<4;i++)assert.notDeepEqual(turned[i],tossed[i])
headSample(285);headSample(0);headSample(127.29)
assert.deepEqual(tossed,headSample(237.06))
console.log('OK | 18 hair buns, three aerialists, articulated crown, left/right pendants and reverse seek')
for(const layer of get('洛城 · 飞花').children){
  const attrs=layer.geometry.attributes
  for(const name of ['nozzle','impulse','seed']){
    assert.equal(attrs[name].count,layer.geometry.instanceCount)
    assert.ok(attrs[name].array.every(Number.isFinite))
  }
}
function snapshot(s){
  render(cityAt(s))
  return [hats.instanceMatrix.array.slice(),coats.morphTexture.image.data.slice(),
    ...['飞天','飞天乙'].map(name=>get(name+' · 左袖').geometry.attributes.position.array.slice()),
    get('洛城 · 飞花').children.map(c=>c.visible)]
}
const first=snapshot(243.42)
snapshot(266.8);snapshot(22);snapshot(194.84)
assert.deepEqual(first,snapshot(243.42))
assert.deepEqual(first,snapshot(243.42))
snapshot(42)
assert.ok(!get('洛城 · 飞花').visible)
console.log('OK | Luoyang, 2880 poses,',casts.length*2,'casts,',rain.instanceCount,'hand petals, nearest hat centres',closest.toFixed(3),'m, seek/replay')
