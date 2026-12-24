// No radio, audio or browser required. Run with node tools/test-lightstick.mjs.
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {crc32 as referenceCRC} from 'node:zlib'
import {setTimeout as wait} from 'node:timers/promises'
import {Lightstick,StickTrack,cadence,colourPacket,crc32} from '../game/lightstick.js'
import installPicker from '../game/lightstick-picker.cjs'
import {sector,echo,stickColour} from '../game/lightstick-score.js'
import {Color,Vector4} from '../game/lib/three.module.min.js'
import {sample,tracks} from '../game/show.js'
import {cityAt,luocheng} from '../game/luocheng.js'
import {syncHouse} from '../game/house-light.js'
import {accentAt} from '../game/accents.js'
import {sections,defaultSeat,sectionOf} from '../game/seating.js'

assert.equal(crc32(Buffer.from('123456789')),0xcbf43926)
assert.equal(crc32(Buffer.from('02000000100004ff020c0610','hex')),0x525e6a4c)
assert.equal(Buffer.from(colourPacket(1,[100,7,37])).toString('hex'),'01000000006407258bfe13e2')
assert.equal(Buffer.from(colourPacket(2,[0,0,0])).toString('hex'),'020000000000000014d80727')

const areas=sections.map(s=>sector(s.view)),centre=sector(sectionOf(defaultSeat).view)
assert.equal(areas.length,183)
for(let mode=0;mode<=8;mode++){
  for(const z of [1,-1]){
    const peaks=areas.map(area=>{
      let peak=0,at=0
      for(let i=0;i<=99;i++){
        const run={x:i*.04,y:mode,z,w:1}
        const value=echo(area,run)
        assert.ok(value>=0&&value<=1.01)
        assert.equal(echo(area,{...run,y:mode+10}),value)
        if(value>peak){peak=value;at=i}
      }
      assert.ok(peak>.96)
      return at
    })
    assert.ok(new Set(peaks).size>8,'lamp wave must propagate')
  }
}
const vec=()=>({value:new Vector4()}),colour=()=>({value:new Color(1,.05,.12)})
const u={houseSeats:vec(),houseRun:vec(),houseFocus:vec(),houseRail:vec(),houseRoof:vec(),
  house:{value:0},tone1:colour(),bowlTint:colour(),rigTint:colour(),scoreMix:vec(),scoreHigh:colour(),
  houseDye:colour(),volley:vec(),volleyColor:colour(),sealBlocks:{value:0},seatWave:vec(),
  trims:{color:new Color()},sides:{color:new Color()}}
const scratch=new Float32Array(12)
function at(part,s,area=centre){
  const city=part===37
  const q=city?cityAt(s):sample(tracks[part].start+s)
  u.house.value=q.power
  u.bowlTint.value.copy(u.tone1.value)
  u.scoreMix.value.y=accentAt(city?36:part,s).pulse
  syncHouse(u,q,1,scratch)
  return stickColour(q,u,area)
}
let count=0
for(const p of [...tracks,luocheng]){
  let min=1,max=0
  for(let s=0;s<p.duration;s+=.25){
    const c=at(p.id,s,areas[count++%areas.length])
    assert.ok(c.every(v=>Number.isFinite(v)&&v>=0&&v<=1),p.name+' '+s)
    min=Math.min(min,...c);max=Math.max(max,...c)
  }
  assert.ok(max>min+.1,p.name+' has no light variation')
}
const peak=c=>Math.max(...c)
assert.ok(peak(at(17,154.8))<.12&&peak(at(17,155.84))>.89)
assert.ok(peak(at(17,232.35))<peak(at(17,230.82))*.27)
assert.ok(peak(at(12,248.61))<.06&&peak(at(12,249.02))>.8)
assert.deepEqual(at(21,313),at(21,315))
assert.ok(at(21,313)[2]>at(21,313)[0]*3)
assert.ok(at(24,219.8)[0]>at(24,219.8)[2]*3)
assert.ok(peak(at(31,194.6))>.98)
assert.ok(peak(at(32,189))>.87)
assert.ok(at(37,219)[0]>at(37,219)[2]*3)
assert.equal(peak(at(35,100)),0)
u.sealBlocks.value=1
assert.equal(new Set(areas.map(a=>{const rgb=at(4,40,a);return rgb.indexOf(peak(rgb))})).size,3)
assert.equal(new Set(areas.map(a=>a.zone.toString())).size,4)
console.log('OK | '+count+' light cues sampled | 183 areas | 9 wave patterns and 4 colour zones')

// Exercise the actual chooser with repeated updates, stale choices and
// cancellation. No device identifier may be echoed back over IPC.
{
  const entry='file:///stage/index.html',events=[],choices=[]
  const win=new EventEmitter(),wc=win.webContents=new EventEmitter(),ipc=new EventEmitter()
  ipc.handle=(name,fn)=>ipc.arm=fn
  ipc.removeHandler=()=>{assert.ok(ipc.arm);ipc.arm=null}
  wc.isDestroyed=()=>false;wc.mainFrame={};wc.getURL=()=>entry
  wc.send=(...args)=>events.push(args)
  const e={sender:wc,senderFrame:wc.mainFrame}
  installPicker(ipc,win,entry)
  assert.equal(ipc.arm({...e,senderFrame:{}}),0)
  const a=ipc.arm(e)
  function list(ids){
    let prevented=false
    wc.emit('select-bluetooth-device',{preventDefault(){prevented=true}},
      ids.map(deviceId=>({deviceId,deviceName:'lamp'})),id=>choices.push(id))
    assert.ok(prevented)
  }
  list(['private1','private2']);list(['private2'])
  assert.deepEqual(events.at(-1),['stick-list',a,[{key:2,name:'lamp'}]])
  assert.ok(!JSON.stringify(events).includes('private'))
  ipc.emit('stick-choose',e,a,1)
  ipc.emit('stick-choose',{...e,senderFrame:{}},a,2)
  assert.deepEqual(choices,[])
  ipc.emit('stick-choose',e,a,2)
  assert.deepEqual(choices,['private2'])
  const b=ipc.arm(e)
  list(['other'])
  ipc.emit('stick-choose',e,a,1)
  ipc.emit('stick-choose',e,b,0)
  assert.deepEqual(choices,['private2',''])
  win.emit('closed')
  assert.equal(ipc.arm,null)
  assert.equal(ipc.listenerCount('stick-choose'),0)
  assert.equal(ipc.listenerCount('stick-linked'),0)
  wc.emit('destroyed')
}

const black=[0,0,0],writes=[],seen=[]
let token=0,scan,blocking,disconnects=0
const bridge={arm:async()=>++token,linked:on=>seen.push(on),listen(list){this.list=list},
  choose(t,key){if(t===token&&scan)key?scan.resolve(device):scan.reject(new Error('cancelled'))}}
const device=new EventTarget()
const tx=async bytes=>{
  const packet=Buffer.from(bytes)
  assert.equal(packet.length,12)
  assert.equal(packet[4],0)
  assert.equal(packet.readUInt32LE(0),writes.length+1)
  assert.equal(referenceCRC(packet.subarray(0,8)),packet.readUInt32LE(8))
  writes.push(Array.from(bytes.slice(5,8)))
  if(blocking)await blocking.promise
}
const light={properties:{writeWithoutResponse:true},writeValueWithoutResponse:tx}
device.gatt={
  disconnect(){disconnects++},async connect(){return this},
  async getPrimaryService(id){
    assert.equal(id,0xffe0)
    return {async getCharacteristic(c){assert.equal(c,0xffe1);return light}}
  }
}
const radio={requestDevice(opts){
  assert.deepEqual(opts,{filters:[{services:[0xffe0]}]})
  scan=Promise.withResolvers()
  return scan.promise
}}
const link=new Lightstick(bridge,()=>{},()=>{})
const choose=async()=>{
  const p=link.search(radio)
  await wait(0)
  bridge.list(token,[{key:1,name:'Test lamp'}])
  link.select(1)
  await p
}
const eventually=async (f,timeout=1000)=>{
  const until=performance.now()+timeout
  while(!f()&&performance.now()<until)await wait(9)
  assert.ok(f(),link.state+' '+(link.message||''))
}
await link.search(null)
assert.equal(link.state,'idle')
await link.search({requestDevice:async()=>device})
assert.equal(link.state,'idle')
assert.match(link.message,/手动选择/)
const pending=link.search(radio)
await wait(0);link.disconnect();await pending
assert.equal(link.state,'idle')
await choose()
assert.equal(link.state,'ready')
link.start()
assert.equal(link.state,'ready')
assert.deepEqual(writes,[])
link.test()
await wait(90)
link.start()
assert.equal(link.state,'testing')
await eventually(()=>link.state==='confirm',3000)
assert.deepEqual(writes,[[100,7,37],black])
link.start()
await eventually(()=>writes.length===2)
assert.deepEqual(writes[1],black)
const track=new StickTrack(link)
const drive=(now,s,rgb,playing=true)=>track.frame({s,part:{id:0}},playing,centre,()=>rgb,.5,true,now)
blocking=Promise.withResolvers()
drive(0,0,[1,0,0])
await eventually(()=>writes.length===3)
drive(cadence,1,[0,1,0]);drive(cadence*2,2,[0,0,1])
await wait(105)
assert.equal(writes.length,3)
blocking.resolve();blocking=null
await eventually(()=>writes.length===4)
assert.deepEqual(writes[3],[0,0,128])
drive(175,2.02,[1,0,0])
assert.equal(track.previous.now,160)
drive(240,2.08,[1,0,0])
assert.ok(track.previous.colour[0]<.5&&track.previous.colour[2]>.5)
drive(246,2.09,black,false)
await eventually(()=>writes.length===5)
assert.deepEqual(writes.at(-1),black)
link.off()
assert.equal(link.state,'off')
link.start()
drive(400,5,[0,1,0])
await eventually(()=>writes.length===6)
link.disconnect()
await eventually(()=>link.state==='idle')
assert.deepEqual(writes.at(-1),black)
assert.deepEqual(seen,[true,false])
light.properties={write:true}
light.writeValueWithResponse=tx
await choose()
link.test()
await eventually(()=>writes.length===8)
assert.equal(link.state,'testing')
device.dispatchEvent(new Event('gattserverdisconnected'))
assert.equal(link.state,'idle')
assert.match(link.message,/中断/)
await choose()
assert.equal(link.state,'ready')
blocking=Promise.withResolvers()
link.test()
await eventually(()=>link.state==='idle',3200)
assert.match(link.message,/超时/)
blocking.resolve();blocking=null
await wait(0)
assert.equal(link.state,'idle')
light.properties={}
await choose()
assert.equal(link.state,'idle')
assert.match(link.message,/接口/)
assert.equal(disconnects,4)
console.log('OK | chooser | RGB and CRC | test gate | rate limit | latest colour | disconnect, timeout and retry')
