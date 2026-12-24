// Independent implementation of the public RGB command only. The chooser
// filters on the advertised service. Never write before an explicit lamp test.
const SERVICE=0xffe0,RGB=0xffe1,BLACK=[0,0,0]
export const cadence=80
export function crc32(bytes){
  let v=-1
  for(const byte of bytes){
    v^=byte
    for(let i=0;i<8;i++)v=(v>>>1)^((v&1)?0xedb88320:0)
  }
  return (~v)>>>0
}
export function colourPacket(sequence,rgb){
  const bytes=new Uint8Array(12),data=new DataView(bytes.buffer)
  data.setUint32(0,sequence,true)
  bytes.set(rgb,5)
  data.setUint32(8,crc32(bytes.subarray(0,8)),true)
  return bytes
}
const same=(a,b)=>a&&b&&a.every((v,i)=>v===b[i])
const lost='宝宝剑连接已中断。请检查电量，靠近电脑后重新搜索。'
const missing='没有选中设备。请开启电脑蓝牙，断开手机连接后重试。'
const unsupported='这台设备没有兼容的灯光接口。请确认选择的是自己的宝宝剑。'

export class Lightstick {
  constructor(bridge,update,display){
    this.bridge=bridge
    this.update=update
    this.display=display
    this.state='idle'
    this.sequence=1
    bridge?.listen((token,devices)=>{
      if(this.session?.token!==token||this.state!=='search')return
      if(!devices){this.reset(missing);return}
      this.devices=devices
      this.update()
    },()=>this.disconnect())
  }
  change(state,message=''){
    this.state=state;this.message=message
    this.update()
  }
  async search(bluetooth){
    if(this.session)return
    if(!this.bridge||!bluetooth?.requestDevice){
      this.change('idle','请在支持低功耗蓝牙的电脑版中使用，并允许本程序访问蓝牙。')
      return
    }
    const s=this.session={}
    this.devices=[]
    this.change('search')
    s.deadline=setTimeout(()=>this.reset(missing),27000)
    try{
      const token=await this.bridge.arm()
      if(this.session!==s){if(token)this.bridge.choose(token,0);return}
      if(!token){this.reset('蓝牙选择器暂时不可用，请重试。');return}
      s.token=token
      const device=await bluetooth.requestDevice({filters:[{services:[SERVICE]}]})
      if(this.session!==s)return
      if(!s.chosen){this.reset('请从列表中手动选择自己的宝宝剑。');return}
      clearTimeout(s.deadline)
      s.token=0
      this.devices=[]
      s.device=device
      s.dropped=()=>{if(this.session===s)this.reset(this.state==='closing'?'':lost)}
      device.addEventListener('gattserverdisconnected',s.dropped)
      this.change('connecting')
      s.deadline=setTimeout(()=>this.reset('连接超时。请断开其他应用与宝宝剑的连接后重试。'),15000)
      const server=await device.gatt.connect()
      if(this.session!==s){
        if(this.session?.device!==device)server.disconnect()
        return
      }
      const service=await server.getPrimaryService(SERVICE)
      if(this.session!==s)return
      const light=await service.getCharacteristic(RGB)
      if(this.session!==s)return
      clearTimeout(s.deadline)
      const props=light.properties
      if(props.writeWithoutResponse&&light.writeValueWithoutResponse){
        s.write=data=>light.writeValueWithoutResponse(data)
      }else if(props.write&&light.writeValueWithResponse){
        s.write=data=>light.writeValueWithResponse(data)
      }else{this.reset(unsupported);return}
      this.bridge.linked(true)
      this.change('ready')
    }catch(error){
      if(this.session!==s)return
      const denied=['SecurityError','NotAllowedError'].includes(error.name)
      this.reset(denied?'请在系统设置中允许蓝牙访问，再重新搜索。':
        !s.device?missing:error.name==='NotFoundError'?unsupported:'连接失败。请检查设备是否被手机或其他应用占用。')
    }
  }
  select(key){
    const s=this.session
    if(!s?.token||this.state!=='search'||!this.devices.some(d=>d.key===key))return
    s.chosen=true
    this.bridge.choose(s.token,key)
    this.change('connecting')
  }
  test(){
    if(!['ready','confirm'].includes(this.state))return
    clearTimeout(this.session.testEnd)
    this.change('testing')
    this.send([100,7,37],()=>{
      if(this.state!=='testing')return
      // Do not replace the test button with a live confirmation underneath
      // a double click. Only enable confirmation after the full test cycle.
      const s=this.session
      s.testEnd=setTimeout(()=>{
        if(this.session!==s||this.state!=='testing')return
        this.send(BLACK,()=>{if(this.state==='testing')this.change('confirm')})
      },2200)
    })
  }
  start(){
    if(this.state!=='confirm'&&this.state!=='off')return
    clearTimeout(this.session.testEnd)
    this.send(BLACK)
    this.change('sync')
  }
  off(){
    if(!['sync','confirm','testing'].includes(this.state))return
    clearTimeout(this.session.testEnd)
    this.change(this.state==='sync'?'off':'ready')
    this.send(BLACK)
  }
  send(rgb,done){
    const s=this.session
    if(!s?.write||this.state==='closing')return
    if(!done&&same(rgb,s.pending?.rgb??s.sent))return
    s.pending={rgb,done}
    this.flush(s)
  }
  // No FIFO. An outstanding low-energy write must finish before the latest
  // colour can replace it. An old session must never affect a new device.
  async flush(s){
    if(s.busy||s.timer||!s.pending||s!==this.session)return
    const delay=(s.next??0)-performance.now()
    if(delay>1){
      s.timer=setTimeout(()=>{s.timer=null;this.flush(s)},delay)
      return
    }
    const {rgb,done}=s.pending
    s.pending=null
    if(!done&&same(s.sent,rgb))return
    s.busy=true
    s.next=performance.now()+cadence
    s.sent=rgb
    s.timeout=setTimeout(()=>this.reset('宝宝剑响应超时，已停止联动。请重新连接。'),2500)
    try{
      await s.write(colourPacket(this.sequence++,rgb))
    }catch{
      if(this.session===s)this.reset('发送灯色失败，已断开。请检查宝宝剑和电脑蓝牙。')
      return
    }
    if(this.session!==s)return
    clearTimeout(s.timeout)
    s.busy=false
    this.display(rgb)
    done?.()
    this.flush(s)
  }
  disconnect(){
    const s=this.session
    if(this.state==='closing')return
    if(!s?.sent){this.reset();return}
    clearTimeout(s.testEnd)
    this.change('closing')
    s.deadline=setTimeout(()=>this.reset(),450)
    s.pending={rgb:BLACK,done:()=>this.reset()}
    this.flush(s)
  }
  reset(message=''){
    const s=this.session
    if(s){
      this.session=null
      for(const key of ['deadline','testEnd','timeout','timer'])clearTimeout(s[key])
      if(s.token)this.bridge.choose(s.token,0)
      if(s.device){
        s.device.removeEventListener('gattserverdisconnected',s.dropped)
        try{s.device.gatt.disconnect()}catch{}
      }
      if(s.write)this.bridge.linked(false)
    }
    this.devices=[]
    this.display(BLACK)
    this.change('idle',message)
  }
}

// Run on the presentation clock only while linked. Limit Bluetooth traffic
// independently of FPS. Never interpolate through a seek or into a new song.
export class StickTrack {
  constructor(link){this.link=link}
  frame(q,playing,area,readColour,brightness,soft,now=performance.now()){
    if(this.link.state!=='sync')return
    if(!playing){
      if(this.previous)this.link.send(BLACK)
      this.previous=null
      return
    }
    const last=this.previous
    const cut=!last||last.part!==q.part.id||last.area!==area||last.s>q.s||
      q.s-last.s>.45||now-last.now>500
    if(!cut&&now-last.now<cadence-1)return
    const amount=soft&&!cut?1-Math.exp(-(now-last.now)/205):1
    const colour=readColour(area).map((value,i)=>{
      const old=last?.colour[i]??0
      return old+(value-old)*amount
    })
    this.previous={now,part:q.part.id,s:q.s,area,colour}
    this.link.send(colour.map(v=>Math.round(Math.min(1,Math.max(0,v))*brightness*255)))
  }
}
