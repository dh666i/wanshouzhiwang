import {openPack} from './pack.mjs'

const world=document.querySelector('#world'),pad={x:0,y:0,run:false}
let actions,current
const picker=document.createElement('input')
picker.type='file'
picker.accept='.zip,application/zip,application/x-zip-compressed'
picker.hidden=true
document.body.append(picker)
function panel({modal,button,go,link,back,status,bar}){
  const hint=document.querySelector('#packHint')
  link.hidden=true
  hint.textContent='本机 ZIP'
  const copy=modal.querySelectorAll('p')
  copy[0].textContent='选择完整演出素材 ZIP 原文件。应用按需读取，请保留本地文件。关闭应用后需重新选择。'
  copy[1].textContent='请使用已获授权的素材。无需解压，系统文件选择器可能为文件创建临时副本。'
  const label=()=>current?'已关联 38 段录音和 171 个视频。':'也可以直接进入现场，体验静音舞美。'
  let controller
  modal.addEventListener('click',e=>e.stopPropagation())
  modal.oncancel=e=>{e.preventDefault();back.click()}
  back.onclick=()=>controller?controller.abort():modal.close()
  go.onclick=()=>{picker.value='';picker.click()}
  picker.onchange=async()=>{
    const file=picker.files[0]
    if(!file||controller)return
    controller=new AbortController()
    go.disabled=true;back.textContent='取消';bar.hidden=false;bar.value=0
    let next
    try{
      next=await openPack(file,p=>{
        bar.value=p
        status.textContent='正在检查素材目录　'+Math.round(p*100)+'%'
      },controller.signal)
      if(controller.signal.aborted)throw new DOMException('Cancelled','AbortError')
      await actions.apply(next)
      current?.dispose()
      current=next
      button.classList.add('ready')
      hint.textContent='完整素材已载入'
      modal.close()
    }catch(e){
      next?.dispose()
      status.textContent=e.name==='AbortError'?'已取消。':'无法读取。请在本机选择完整、未经重新压缩的配套 ZIP。'
    }finally{
      controller=null;bar.hidden=true;go.disabled=false;back.textContent='关闭'
    }
  }
  return {modal,show(){
    go.textContent=current?'换一份 ZIP':'选择 ZIP'
    status.textContent=label()
    modal.showModal()
  }}
}

const joystick=document.querySelector('#joystick')
let finger
function reset(){
  finger=null;pad.x=pad.y=0;pad.run=false
  joystick.firstElementChild.style.transform=''
}
function move(e){
  if(e.pointerId!==finger)return
  const box=joystick.getBoundingClientRect(),dx=e.clientX-box.left-box.width/2,dy=e.clientY-box.top-box.height/2
  const length=Math.hypot(dx,dy),radius=box.width*.34
  pad.x=dx/Math.max(length,radius)
  pad.y=dy/Math.max(length,radius)
  pad.run=length>radius*1.14
  joystick.firstElementChild.style.transform='translate('+pad.x*radius+'px,'+pad.y*radius+'px)'
}
joystick.onpointerdown=e=>{if(finger==null){finger=e.pointerId;joystick.setPointerCapture(finger);move(e)}}
joystick.onpointermove=move
joystick.onpointerup=joystick.onpointercancel=joystick.onlostpointercapture=e=>{if(e.pointerId===finger)reset()}
const touches=new Map()
let pinch=false
function touch(e){
  if(e.pointerType!=='touch'||!actions)return
  const id=e.pointerId,x=e.clientX,y=e.clientY
  if(e.type==='pointerdown'){
    if(!touches.size)actions.reveal()
    touches.set(id,{x,y});world.setPointerCapture(id)
    if(touches.size>1)pinch=true
  }
  if(pinch)e.stopImmediatePropagation()
  if(e.type==='pointermove'&&touches.size===2&&touches.has(id)){
    const a=touches.get(id),b=[...touches.values()].find(t=>t!==a)
    const from=Math.hypot(a.x-b.x,a.y-b.y),to=Math.hypot(x-b.x,y-b.y)
    if(Math.min(from,to)>10)actions.pinch(Math.log(from/to),(x+b.x)/2,(y+b.y)/2,a.y-y)
  }
  if(e.type==='pointermove'&&touches.has(id))touches.set(id,{x,y})
  if(!['pointerdown','pointermove'].includes(e.type)){
    touches.delete(id)
    if(!touches.size){pinch=false;actions.endDrag()}
  }
}
for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])world.addEventListener(type,touch,true)
function suspend(){reset();touches.clear();pinch=false;actions?.suspend()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()})
window.addEventListener('pagehide',suspend)
window.addEventListener('blur',reset)
window.concert={mobile:true,pad,panel,suspend,attach(handler){actions=handler},back:()=>actions?.back()||false,
  screens:async()=>[],pack:{info:async()=>null},send:key=>{if(key==='retry')location.reload()}}
