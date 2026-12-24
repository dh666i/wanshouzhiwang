import {Lightstick,StickTrack} from './lightstick.js'
import {sector} from './lightstick-score.js'
import {sectionOf,defaultSeat} from './seating.js'

const copy={
  idle:['未连接','打开宝宝剑，放在电脑旁。如果已连手机，请先断开。搜索结果中也可能有其他蓝牙设备。'],
  search:['正在搜索…','只选择你能确认是自己宝宝剑的设备。若附近有同名设备，请先关闭其他设备再试。'],
  connecting:['正在连接…','正在检查灯光接口。请保持宝宝剑开启并靠近电脑。'],
  ready:['已连接 · 等待试灯','请确认这是你的宝宝剑，再点「粉色试灯」。宝宝剑会短暂亮粉色，然后熄灭。'],
  testing:['正在试灯','请观察手里的宝宝剑是否亮起粉色。约两秒后自动熄灯，再确认结果。'],
  confirm:['请确认试灯结果','看到自己的宝宝剑亮粉色后再开始联动。未亮或颜色不对请断开连接。'],
  sync:['已开启联动','关闭面板后继续联动。按 Z 换票区，切镜头不换区。按 F9 可随时调节或熄灯。'],
  off:['已熄灯 · 仍保持连接','演出会照常播放，点击「恢复联动」从当前进度继续。'],
  closing:['正在断开…','正在尝试熄灯并释放蓝牙连接。']
}
const actions={
  idle:['search'],search:['cancel'],connecting:['cancel'],ready:['disconnect','test'],
  testing:['disconnect','off'],confirm:['disconnect','test','start'],
  sync:['disconnect','off'],off:['disconnect','resume'],closing:[]
}
export function createStickPanel({saved,save,notice,seat,readColour}){
  const dialog=document.querySelector('#stickPanel'),$=s=>dialog.querySelector(s)
  const bridge=window.concert?.stick,home=document.querySelector('[data-do=stick]')
  home.hidden=!bridge
  const level=$('#stickLevel'),soft=$('#stickSoft'),list=$('#stickList')
  const state=$('#stickState'),hint=$('#stickHint'),lamp=$('#stickLamp'),label=$('#stickSeat')
  let area,selected,playing=false
  const link=new Lightstick(bridge,update,rgb=>{
    lamp.style.color='rgb('+rgb.join(',')+')'
  })
  const track=new StickTrack(link)
  function position(){
    const current=seat()
    if(current===selected&&area)return
    selected=current
    const picked=sectionOf(current),next=picked??sectionOf(defaultSeat)
    area=sector(next.view)
    label.textContent=(picked?'跟随 ':'默认 ')+next.name+' · '+next.code+' · '+next.price+' 档'
  }
  function status(){
    const text=link.state==='sync'?(playing?'正在联动':'已联动 · 等待播放'):copy[link.state][0]
    if(state.textContent!==text)state.textContent=text
  }
  function candidates(){
    const rows=link.state==='search'?link.devices:[]
    for(const button of [...list.children]){
      if(!rows.some(row=>row.key===Number(button.dataset.candidate)))button.remove()
    }
    for(const {key,name} of rows){
      let button=list.querySelector('[data-candidate="'+key+'"]')
      if(!button){
        button=document.createElement('button')
        button.dataset.candidate=key
        button.append(document.createElement('span'),document.createElement('b'))
        button.lastChild.textContent='选择连接'
        list.append(button)
      }
      button.firstChild.textContent=key+'　'+name
    }
  }
  function update(){
    status()
    if(link.state!=='sync'){track.previous=null;playing=false}
    if(!dialog.open&&link.message)notice(link.message,4200)
    hint.textContent=link.message||copy[link.state][1]
    candidates()
    const buttons=actions[link.state]
    for(const b of dialog.querySelectorAll('.stick-actions button')){
      b.hidden=!buttons.includes(b.dataset.stick)
      b.classList.toggle('primary',buttons.at(-1)===b.dataset.stick&&['search','start','test','resume'].includes(b.dataset.stick))
    }
    $('[data-stick=cancel]').textContent=link.state==='search'?'取消搜索':'取消连接'
    for(const button of document.querySelectorAll('[data-do=stick]')){
      button.classList.toggle('linked',link.state==='sync')
      button.title=copy[link.state][0]+' · 宝宝剑联动 · F9'
    }
  }
  function brightness(){
    level.style.setProperty('--n',level.value+'%')
    $('#stickPercent').textContent=level.value+'%'
  }
  level.value=saved('stickLevel',50)
  soft.checked=!!saved('stickSoft',1)
  brightness()
  level.oninput=()=>{brightness();save('stickLevel',level.valueAsNumber)}
  soft.onchange=()=>save('stickSoft',Number(soft.checked))
  dialog.addEventListener('click',e=>{
    e.stopPropagation()
    const button=e.target.closest('button')
    if(!button)return
    if(button.dataset.candidate){link.select(+button.dataset.candidate);return}
    switch(button.dataset.stick){
      case 'close':dialog.close();break
      case 'search':link.search(navigator.bluetooth);break
      case 'cancel':case 'disconnect':link.disconnect();break
      case 'test':link.test();break
      case 'start':case 'resume':link.start();break
      case 'off':link.off();break
    }
  })
  dialog.addEventListener('close',()=>{
    if(!['sync','off','idle'].includes(link.state))link.disconnect()
  })
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden)return
    if(link.state==='sync'){track.frame(null,false);playing=false;status()}
    if(link.state==='testing')link.off()
  })
  return {
    get supported(){return !!bridge},
    get active(){return link.state==='sync'},
    get open(){return dialog.open},
    toggle(){
      if(!bridge)return
      if(dialog.open){dialog.close();return}
      position();update();dialog.showModal()
    },
    frame(scene,on){
      position()
      if(on!==playing){playing=on;status()}
      track.frame(scene,on,area,readColour,level.valueAsNumber/100,soft.checked||!!scene?.reduceFlash)
    }
  }
}
