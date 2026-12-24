import {venue} from './venue.js'
import {loading} from './loading.js'
import {corners,stairs} from './promenade.js'
import {orbitRate,rateStep,ratePosition,rateFromPosition,orbitPeriod,tourBounds,flightSteps,flightSetting,skySeats} from './camera-motion.js'
import {seats,sections,sectionOf,defaultSeat,seatKey,savedView,lampCamera,towerCamera} from './seating.js'
import {tb5,beamAngle} from './lighting.js'
import {createPicker} from './picker.js'
import {createStickPanel} from './lightstick-panel.js'
import {icon} from './icons.js'
import {sample,tracks,total,clock,pad,commands,keys,locate,clamp} from './show.js'
import {Desk,faders} from './desk.js'
import {leadIn,diamondViews} from './pink-diamond.js'
import {preludeViews} from './diamond-prelude.js'
import {seals,finale} from './seals.js'
import {yiwaiViews} from './yiwai.js'
import {tianwaiViews} from './tianwai.js'
import {yexinViews} from './yexin.js'
import {openingViews} from './overture.js'
import {athenaViews} from './athena.js'
import {cageViews} from './cage.js'
import {snowViews,airViews,airViewIndex} from './weather-cues.js'
import {outsideViews,outsideViewIndex} from './horizon-cues.js'
import {linkedViews} from './arena-shots.js'
import {cinemaViews} from './cinema.js'
import {createStudio} from './camera-studio.js'
import {concertViews,castViews} from './concert-cues.js'
import {duneChange} from './dune-cue.js'
import {recallStart} from './recap.js'

import {setupPack} from './pack-panel.js'
import {LiveClock,recording,setRecordings} from './sync.js'
import {linesByPart} from './lyric-times.js'
import {Sound} from './sound.js'
import {luocheng,chapters,cityAt} from './luocheng.js'

let test=false
const mac=navigator.platform.startsWith('Mac')
const fullKey=mac?'⌃⌘F':'F11'
DEV_ONLY: {
  test=new URLSearchParams(location.search).get('test')==='1'
  document.querySelector('#devTag').hidden=!test
}
const $=s=>document.querySelector(s)
const body=document.body,world=$('#world'),sheet=$('#sheet'),info=$('#info')
const creator=$('#creator')
const releaseTag=$('#releaseTag').textContent
$('#creatorTitle span').textContent=releaseTag
document.title+=' · '+releaseTag
const labels=['J','K','L',';'],range=$('#scrub'),preview=$('#preview')
const saved=(k,defaultValue)=>test||localStorage[k]==null?defaultValue:Number(localStorage[k])
const save=(k,v)=>{if(!test)localStorage[k]=v}
let scrubbing=false
const sound=new Sound(notice),desk=new Desk()
await loading(18,'正在检查本地资源包')
const mobile=!!window.concert.mobile,live=new LiveClock(notice)
let pack=await window.concert.pack.info()
let complete=!!pack?.audio,apronText=complete?'歌词':'曲名'
$('[data-do=chapters]').textContent='六字与'+apronText+'屏'
const packPanel=setupPack(pack)
if(complete){
  setRecordings(pack.audio)
  Object.assign(linesByPart,pack.captions)
  $('.showDate').textContent='2026.12.05　·　36 段现场录音　·　3 小时 15 分'
}
await loading(24,'正在初始化三维场景')
const stage=await venue(world,name=>{
  const text='视频无法播放，已恢复原画面 · '+name
  if($('#screen-status'))$('#screen-status').textContent=text
  else notice(text,4000)
},pack?.art??(mobile?window.stageTextures:undefined),loading)
if(mobile)delete window.stageTextures
let eaves=!!saved('eaves',0)
const screenButtons={mainScreens:$('[data-do=mainScreens]'),towerScreens:$('[data-do=towerScreens]')}
function setScreens(name,on){
  const button=screenButtons[name]
  stage[name]=on
  button.setAttribute('aria-pressed',String(on))
  button.title=(on?'关闭':'恢复')+button.getAttribute('aria-label')+(on?'，切到实时舞美':'，跟随当前进度')+' · '+button.getAttribute('aria-keyshortcuts').replace('+',' + ')
}
for(const name of Object.keys(screenButtons))setScreens(name,!!saved(name,1))
let libraryText='',lastMonitor=''
async function readScreenFolder(){
  if(!window.concert?.screens)return
  try{
    const files=complete?pack.screens:await window.concert.screens()
    const loaded=stage.screens.scan(files)
    libraryText=(complete?'完整素材包':'屏幕视频文件夹')+' · '+stage.screens.disk+' 条'+(loaded<files.length?'，跳过 '+(files.length-loaded)+' 个不匹配的文件':'')
  }catch{libraryText='屏幕视频文件夹无法读取'}
  const status=$('#screen-library')
  if(status)status.textContent=libraryText
}
await loading(82,'正在匹配舞台屏幕')
await readScreenFolder()
function monitorScreens(){
  const el=$('#screen-monitor')
  if(!el)return
  const active=stage.screens.active()
  const counts=['long','short','tower1','tower2','tower3','tower4','flip-long','flip-short','deck','apron'].map(id=>active.filter(s=>s.startsWith(id)).length)
  const crop=stage.screens.crops().some(s=>s.startsWith('short'))
  const faces=['long1','short1','tower1a','tower2a','tower3a','tower4a','flip-long1','flip-short1','deck','apron']
  const sources=faces.map(id=>stage.screens.source(id))
  const modes=faces.map(id=>stage.screens.feedMode(id))
  const key=counts.join('')+crop+sources.join('|')+modes.join('|')+view.mark+view.combined+view.wallCue+view.lyric+stage.towerScreens+stage.mainScreens
  if(key===lastMonitor&&el.childElementCount)return
  lastMonitor=key
  el.innerHTML=['长边','短边','塔 1','塔 2','塔 3','塔 4','长翻屏','短翻屏','地屏','台沿'].map((name,i)=>{
    const file=sources[i]
    const tower=faces[i].startsWith('tower'),main=/^(long|short|flip-)/.test(faces[i])
    if((tower&&!stage.towerScreens)||(main&&!stage.mainScreens)){
      const cue=tower?view.mark:view.wallCue
      const dark=!cue&&(view.combined||view.mark)
      sources[i]=dark?'按演出编排熄屏':'按当前曲目和演出进度实时绘制'
      return '<span>'+name+'<b>'+(dark?'熄屏':cue?'舞美 · '+cue:'实时舞美')+'</b></span>'
    }
    if(!counts[i]&&tower&&(view.mark||view.combined)){
      if(view.mark)sources[i]=seals.find(s=>s.name===view.mark).file
      return '<span class="video">'+name+'<b>'+(view.mark?(complete?'实拍 · ':'舞美 · ')+view.mark:'熄屏')+'</b></span>'
    }
    if(!counts[i]&&main&&(view.combined||view.mark))
      return '<span>'+name+'<b>熄屏</b></span>'
    const label=modes[i]||(!counts[i]?'舞美复原':(i===1||i===7)&&stage.screens.crops().includes(i===1?'short1':'flip-short1')?'中央裁切':/-strip@/.test(file)?'翻屏拍摄':/-wall@/.test(file)?'上下联屏':/-live\./.test(file)?'现场取景':
      /-wide@/.test(file)?'现场拍屏':/-portrait@/.test(file)?'现场竖版':'独立视频')
    return '<span class="'+(counts[i]?'video':'')+'">'+name+'<b>'+label+'</b></span>'
  }).join('')
  Array.from(el.children).forEach((node,i)=>{node.title=sources[i]})
  const line=document.createElement('span')
  line.className='lyric-status'+(view.lyric?' singing':'')
  line.textContent='台沿'+apronText+'　'+(view.lyric||'熄屏')
  el.appendChild(line)
}
stage.eaves(eaves)
stage.screens.yexinClose=saved('yexinClose',0)
stage.screens.athenaClose=saved('athenaClose',+stage.screens.athenaClose)
let quality=saved('quality',mobile?.64:mac&&devicePixelRatio>1 ? .83 : 1.34),volume=clamp(saved('volume',.46))
const lightModes=['现场还原','震撼增强','幻想舞台']
const lightNotes=['沿用现场取样的配色、灯位变化和原有演出编排。','加强光雾、节奏、四兽和看台联动，保留原有转场。','增加旋转星河、交织穹顶、钻石折射与粒子悬停，显卡负担稍高。']
let lightMode=saved('lightMode',1),reduceFlash=saved('reduceFlash',0)===1
if(!Number.isInteger(lightMode)||!lightModes[lightMode])lightMode=1
if(mac){
  $('[data-do="full"]').title='全屏 · '+fullKey
  $('[data-do="exit"]').title='退出 · ⌘Q'
}
let time=clamp(saved('time',0),0,total-.1),home=true,ended=false,running=false
let city=false,returnTime=time,returnPlay=true,returnDirector=false,returnArena=false,returnCinema=false
const duration=()=>city?luocheng.duration:total
const current=(t=time)=>city?luocheng:locate(t)
const showFrame=(t,delta,level=0)=>desk.frame(t,delta,level,city?cityAt:sample)
let id=-1,panel='',audioName='',anchor='now',notification=0,frames=0,view,scene,energy=0,free=false,roaming=false
let stamp=performance.now(),menuTime=0,lastSave=time,drag=null
let travelStamp=stamp
const held=new Set()
const qualityOptions=[[.64,'流畅'],[.83,'均衡'],[1,'原生'],[1.34,'超采样']]
const pause=$('#pause')
const orbitPanel=$('#orbitControls'),orbitAuto=$('[data-do=orbitAuto]')
const orbitHint='滚轮调远近　·　上下拖动调高度'
const directorPanel=$('#directorControls'),directorButton=$('[data-do=director]')
const arenaButton=$('[data-do=arenaDirector]')
const filmButton=$('[data-do=film]')
let cinema=false
let arenaDirector=!!saved('arenaDirector',0)
let linkedMenu=false
const beatButton=$('[data-do=beatZoom]'),reverseButton=$('[data-do=reverse]')
let directing=false,beatZoom=!!saved('beatZoom',1),orbitZoom=!!saved('orbitZoom',0)
let speed=orbitRate(saved('orbitSpeed',1)||1),direction=saved('orbitDirection',1)<0?-1:1
const ratePicks=$('#ratePicks'),flightPanel=$('#flightControls'),flightSpeed=$('#flightSpeed')
const turnGain=$('#turnGain')
const guardButtons=document.querySelectorAll('[data-do=flightGuard]')
const currentLens=$('[data-do=restoreLens] span')
let guard=!!saved('flightGuard',1)
const outdoorPicks=$('#outdoorPicks')
turnGain.value=saved('turnGain',1)
let level=!!saved('flightLevel',1),grab=!!saved('flightGrab',0),speedIndex=flightSetting(saved('flightSpeed',3))
const flying=()=>stage.flying&&!stage.following&&!directing&&!roaming
const inAudience=()=>stage.audience&&!stage.following&&!directing&&!roaming
const walking=()=>stage.walking&&!stage.following&&!directing&&!roaming
const singing=()=>stage.singing&&!stage.following&&!directing&&!roaming
const travelling=()=>flying()||walking()
const firstPerson=()=>walking()||singing()||inAudience()
const mouseMode=()=>flying()||firstPerson()
let stepBob=!!saved('stepBob',1),mapOn=!!saved('walkMap',1)
stage.showHand=!!saved('walkHand',1)
const mapPanel=$('#walkMap'),mapPointer=$('#mapPointer'),personPanel=$('#personControls')
const personHelp=$('#personHelp'),walkZone=$('#walkZone'),walkMetres=$('#walkMetres')
const blockGroup=$('#mapBlocks')
for(const {shape:{floor}} of sections){
  if(!floor)continue
  const rect=document.createElementNS('http://www.w3.org/2000/svg','rect')
  for(const [key,n] of Object.entries({x:floor.left,y:floor.top,width:floor.right-floor.left,height:floor.bottom-floor.top}))rect.setAttribute(key,n)
  blockGroup.append(rect)
}
for(const {name,id,x,z,at} of corners){
  const line=document.createElementNS('http://www.w3.org/2000/svg','path')
  const [a,,b]=at(stairs.foot,0),[c,,d]=at(stairs.top,0)
  line.setAttribute('d','M'+a+' '+b+'L'+c+' '+d)
  line.setAttribute('stroke','#f1bb78');line.setAttribute('stroke-width',4)
  blockGroup.append(line)
  const el=document.createElement('button')
  el.textContent=name;el.dataset.corner=id;el.title='前往'+name+'观赏点'
  el.style[x<0?'left':'right']='0';el.style[z<0?'top':'bottom']='0'
  $('#mapCorners').append(el)
}
function personLabel(){
  const on=walking()
  body.classList.toggle('first-person',firstPerson())
  mapPanel.hidden=!on||!mapOn
  personPanel.hidden=!on&&!singing()
  if(personPanel.hidden)return
  for(const id of ['stepBob','map','showHand']){
    const btn=personPanel.querySelector('[data-do='+id+']')
    btn.hidden=!on
    btn.setAttribute('aria-pressed',String(id==='stepBob'?stepBob:id==='map'?mapOn:stage.showHand))
  }
  setText($('[data-do=faceFront]'),on?'面向舞台 · Y':'看向正前 · Y')
  setText(personHelp,on?'WASD 行走　Shift 跑　Ctrl 低身':'点击画面继续转头')
}
function personFeedback(view){
  const p=view.walk
  if(p&&!mapPanel.hidden){
    mapPointer.setAttribute('transform','translate('+p.x.toFixed(2)+' '+p.z.toFixed(2)+') rotate('+(p.yaw*180/Math.PI).toFixed(1)+')')
    setText(walkZone,p.area)
    setText(walkMetres,Math.floor(p.distance)+' m')
  }else if(view.singer)setText(personHelp,view.singer+'　·　'+(mouseLook()?'移动鼠标转头':'点击画面继续转头'))
}
const modeName=()=>stage.following?'人物跟拍':directing?(cinema?'电影导播':'舞美导播'):
  roaming?(stage.outsideTour?'场外航拍':'自动绕场'):flying()?(stage.drone?'无人机':'自由移动'):
  walking()?'场馆漫步':singing()?'主唱视角':
  inAudience()?'观众视角':free?'原地环视':seats[stage.camera][0]
const studio=createStudio({stage,test,notice,command,play:()=>setRun(true),
  status:()=>({time,city,guard,scene,mode:modeName(),song:current().name}),
  adopt:pose=>{
    releaseLook();held.clear();drag=null;stage.aim()
    directing=roaming=cinema=false
    stage.holdPose(pose);free=true;seatLabel()
  },
  adjustLens:mm=>{
    if(!mouseMode()){
      held.clear();drag=null
      directing=roaming=cinema=false
      stage.holdPose(stage.capture());free=true;seatLabel()
    }
    stage.setLens(mm)
  }
})
const watchingOutside=()=>!home&&!stage.following&&(directing?!!view?.arenaShot:stage.outsideTour||stage.outdoorPosition)
const outsideLabel=$('[data-do=outdoor] span')
const updateOutside=()=>setText(outsideLabel,watchingOutside()?'场内绕场':'场外航拍')
const mouseButtons=document.querySelectorAll('[data-do=mouseLook],[data-do=lookPerson]')
const locked=()=>document.pointerLockElement===world
let requestingLook=false,hoverLook=false
const mouseLook=()=>locked()||hoverLook
const canLook=()=>mouseMode()&&!home&&!panel&&!creator.open&&!stick.open
let lookErrorUntil=0
function releaseLook(){
  requestingLook=false
  if(locked())document.exitPointerLock()
  if(hoverLook){hoverLook=false;syncLook()}
}
function noLook(){
  if(!requestingLook)return
  requestingLook=false
  // A host can decline pointer lock. Keep button-free movement on the
  // canvas, leaving menus and the system cursor usable at the edges.
  if(firstPerson()&&canLook()){
    hoverLook=true
    syncLook()
    notice('在画面内移动鼠标即可转头　·　到达窗口边缘时，单击画面重新锁定',4000)
    return
  }
  lookErrorUntil=performance.now()+3200
  notice('当前窗口无法启用鼠标跟随，可按住左键拖动转头。',3200)
}
function lookHint(){
  const controls=walking()?'WASD 走动，Shift 跑步':singing()?'Y 回正':inAudience()?'Shift + L 挥灯':''
  notice('移动鼠标转头　·　'+(controls?controls+'　·　':'')+'Esc 或右键放开鼠标',3500)
}
async function requestLook(){
  if(mobile)return
  if(!canLook()||requestingLook)return
  if(mouseLook()){lookHint();return}
  lookErrorUntil=0
  requestingLook=true
  try{await world.requestPointerLock()}
  catch{noLook()}
}
function toggleLook(){
  if(mouseLook()||requestingLook)releaseLook()
  else requestLook()
}
document.addEventListener('pointerlockerror',noLook)
document.addEventListener('pointerlockchange',()=>{
  if(locked()&&(!requestingLook||!canLook())){releaseLook();return}
  requestingLook=false
  hoverLook=false
  syncLook()
})
function syncLook(){
  const on=mouseLook()
  drag=null;stage.aim()
  for(const button of mouseButtons){
    button.setAttribute('aria-pressed',String(on))
    setText(button,on?'放开鼠标 · Esc':'鼠标跟随 · F2')
  }
  body.classList.toggle('mouse-look',locked())
  if(on){stage.brake();lookHint()}
  else{
    held.clear();stage.brake();wake()
    if(firstPerson()&&canLook()&&!studio.isOpen()&&board.hidden&&document.hasFocus())
      notice('点击画面或按 F2 继续转头',2300)
    else if($('#toast').textContent.includes('放开鼠标')||$('#toast').textContent.includes('重新锁定'))notice('')
  }
}
document.addEventListener('mousemove',e=>{
  if(mouseLook()&&canLook()&&(!hoverLook||e.target===world&&!e.buttons&&!scrubbing)){
    if(held.size&&travelling())advanceFlight()
    stage.drag(e.movementX,e.movementY,true)
  }
})
function updateFlight(persist=true){
  travelStamp=performance.now()
  stage.flightOptions(level,grab,speedIndex,turnGain.valueAsNumber,guard)
  for(const button of guardButtons){
    setText(button,guard?'避障开 · F3':'避障关 · F3')
    button.setAttribute('aria-pressed',String(guard))
  }
  turnGain.ariaValueText=turnGain.valueAsNumber.toFixed(1)+'×'
  turnGain.style.setProperty('--n',pct((turnGain.valueAsNumber-turnGain.min)/(turnGain.max-turnGain.min)))
  setText(turnGain.nextElementSibling,turnGain.ariaValueText)
  setText($('[data-do=flightPath]'),level?'水平漫游':'沿视线飞行')
  setText($('[data-do=flightDrag]'),grab?'拖动画面':'拖动转头')
  $('[data-do=flightDrag]').setAttribute('aria-pressed',String(grab))
  flightSpeed.value=speedIndex
  flightSpeed.ariaValueText=flightSteps[speedIndex]+' m/s'
  flightSpeed.style.setProperty('--n',pct(speedIndex/(flightSteps.length-1)))
  setText(flightSpeed.nextElementSibling,flightSpeed.ariaValueText)
  if(persist){
    save('flightLevel',+level);save('flightGrab',+grab);save('flightSpeed',speedIndex);save('turnGain',turnGain.value)
    save('flightGuard',+guard)
  }
}
flightSpeed.oninput=()=>{speedIndex=flightSetting(flightSpeed.valueAsNumber);updateFlight()}
flightSpeed.onpointerup=flightSpeed.onpointercancel=()=>flightSpeed.blur()
turnGain.oninput=()=>updateFlight()
turnGain.onpointerup=turnGain.onpointercancel=()=>turnGain.blur()
function changeRate(value){
  if(value===speed)return
  setMotion(value,direction)
  save('orbitSpeed',speed)
  if(roaming&&!stage.following)notice('绕场 '+speed+'×　·　'+lapLabel(speed),1550)
}
function setMotion(rate,sign){
  speed=orbitRate(rate);direction=sign
  for(const button of ratePicks.children)button.setAttribute('aria-pressed',String(+button.dataset.rate===speed))
  stage.tourControl('speed',speed);stage.tourControl('direction',direction)
  setText(reverseButton.lastElementChild,direction===1?'逆时针':'顺时针')
  reverseButton.classList.toggle('clockwise',direction===-1)
  reverseButton.title='点击改为'+(direction===1?'顺时针':'逆时针')+'绕场 · 反斜杠键'
}
function zoomFeedback(){
  const on=directing?beatZoom:orbitZoom
  beatButton.setAttribute('aria-pressed',String(on))
  setText(beatButton.lastElementChild,'卡点变焦 · '+(on?'开':'关'))
}
const picker=createPicker(stage,world,()=>stage.resize(quality))
let preferred=test?defaultSeat:savedView(localStorage.ganzhouSeat,saved('preferredSeat',-1))
const stick=createStickPanel({saved,save,notice,seat:()=>preferred,readColour:stage.stickColour})
let lastInput=performance.now()
function wake(){
  lastInput=performance.now()
  body.classList.remove('idle')
}
function autoHide(now){
  if(now-lastInput<4000||home||panel||!running||!board.hidden||studio.isOpen()||drag||scrubbing||creator.open||stick.open||body.classList.contains('clear'))return
  if(!body.classList.contains('idle')&&!orbitPanel.matches(':active')&&!document.querySelector('button:focus-visible,input:focus-visible')){
    preview.hidden=true
    body.classList.add('idle')
  }
}
for(const event of ['pointermove','pointerdown','wheel','keydown'])window.addEventListener(event,wake,{capture:true,passive:true})
window.addEventListener('focus',wake)
creator.addEventListener('close',wake)
$('#stickPanel').addEventListener('close',wake)
$('#picker').addEventListener('cancel',e=>{e.preventDefault();dismiss()})
const heldKeys=['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ShiftLeft','ShiftRight','ControlLeft','ControlRight']
const pct=n=>(n*100).toFixed(3)+'%'
const active=()=>!(mobile&&document.hidden)&&!packPanel.modal.open&&!home&&!ended&&running&&!panel&&!creator.open
const setText=(el,str)=>{if(el.textContent!==str)el.textContent=str}
setMotion(speed,direction)
updateFlight(false)
function notice(text,duration=1650){
  if(panel==='settings'&&$('#file')){if(text)$('#file').textContent=text;return}
  const el=$('#toast')
  clearTimeout(notification)
  el.textContent=text;el.hidden=!text
  if(text)notification=setTimeout(()=>{el.hidden=true},duration)
}
function saveTime(){
  lastSave=time
  if(!city)save('time',ended?0:time)
}
function labelHome(){
  const resume=time>1
  $('#enter').textContent=resume?'继续观看':'进入现场'
  $('#enter').parentElement.title=resume?'从 '+clock(time,true)+' 继续 · '+locate(time).name:'从开场进入'
  $('[data-do=filmHome]').title=(resume?'从 '+clock(time,true)+' 继续':'从开场进入')+'电影导播 · Shift + C'
  $('#resume').hidden=!resume
  $('#resume span').textContent=resume?'上次看到　'+clock(time,true)+'　'+locate(time).name:''
  $('#homeSeat').textContent=seats[preferred][0]
}
function seatLabel(){
  if(mobile)body.classList.toggle('travelling',travelling())
  if(drag?.pivot||drag?.pan)drag=null
  if(!mouseMode())releaseLook()
  personLabel()
  const current=stage.camera
  const following=stage.following,orbit=roaming&&!following,auto=directing&&!following
  const seated=!auto&&sectionOf(current)&&!roaming&&!stage.flying&&!following&&!free
  $('#seat').innerHTML=icon(following?'camera':seated?'seat':free||roaming?'compass':'camera')+
    modeName()+icon('down')
  studio.syncMode()
  updateOutside()
  flightPanel.hidden=!flying()
  ratePicks.hidden=!orbit
  outdoorPicks.hidden=!orbit||!stage.outsideTour
  $('[data-do=tour] span').textContent=orbit?'停止绕场':'自动绕场'
  $('[data-do=tour]').setAttribute('aria-pressed',String(orbit))
  orbitPanel.hidden=!orbit
  directorPanel.hidden=!auto&&!orbit
  $('#shotName').hidden=!auto
  arenaButton.hidden=!auto||cinema
  filmButton.hidden=!auto
  filmButton.setAttribute('aria-pressed',String(auto&&cinema))
  setText(filmButton,cinema?'切回舞美导播':'电影导播')
  arenaButton.setAttribute('aria-pressed',String(arenaDirector))
  setText(arenaButton,arenaDirector?'场内外联动 · 开':'场内外联动 · 关')
  directorButton.setAttribute('aria-pressed',String(auto))
  setText(directorButton.lastElementChild,auto?'退出导播':'舞美导播')
  zoomFeedback()
  if(!roaming&&($('#toast').textContent===orbitHint||$('#toast').textContent.startsWith('绕场 ')))notice('')
  $('[data-do=fly]').hidden=flying()
  $('[data-do=returnSeat] span').textContent=seated&&current===preferred?'面向舞台':'回到座位'
  $('[data-do=returnSeat]').hidden=!auto&&!following&&!free&&!roaming&&current===preferred&&!stage.flying
}
function follow(enabled,angle,radius,shift,subject){
  studio.stop()
  held.clear();stage.brake()
  stage.follow(enabled,angle,radius,shift,subject)
  seatLabel()
  notice(enabled?'人物跟拍　·　拖动环看　·　滚轮调远近　·　E / Q 调构图　·　C 退出':'已恢复原机位',3200)
}
function prepareSeat(i,cut){
  studio.stop();cinema=false
  held.clear()
  directing=false
  roaming=false;stage.tour(false)
  stage.seat(i,cut)
}
function setSeat(i,cut=false){
  prepareSeat(i,cut);free=false;seatLabel()
}
function enterFirstPerson(name){
  if(home)enter()
  studio.open(false)
  consoleVisible(false)
  // Switch directly between eyes without releasing and reacquiring the
  // mouse in the intermediate seat. Request while the input is still active.
  prepareSeat(name==='audience'&&!sectionOf(preferred)?defaultSeat:preferred,true)
  if(name==='walk')stage.onFoot()
  else if(name==='singer')stage.singer()
  else stage.firstPerson()
  free=true;travelStamp=performance.now();seatLabel()
  requestLook()
}
function skySeat(key){
  if(home)enter()
  else if(panel)dismiss()
  setSeat(+key-1,true)
  const [name,pose]=skySeats[key]
  stage.frameShot(pose,key)
  manualView()
  notice(name+'　·　拖动环看　·　F 自由移动　·　Home 回座',2600)
}
function setDirector(enabled,arena=arenaDirector,film=false){
  studio.stop();cinema=enabled&&film
  held.clear();stage.brake()
  if(roaming){stage.tour(false);roaming=false;free=true}
  if(enabled&&arena!==arenaDirector){
    arenaDirector=arena;save('arenaDirector',+arena)
  }
  directing=enabled
  stage.follow(false);seatLabel()
}
function manualView(){
  studio.stop()
  if(directing){
    directing=cinema=false;stage.takeLens();free=true;seatLabel()
  }
  if(roaming){roaming=false;stage.tour(false);free=false}
  if(!free){free=true;seatLabel()}
}
function timeline(){
  range.max=duration()
  $('#transport small').textContent='/　'+clock(duration(),true)
  const starts=city?chapters.map(c=>c[0]):tracks.map(x=>x.start)
  $('#ticks').innerHTML=starts.slice(1).map(s=>`<i style="left:${pct(s/duration())}"></i>`).join('')
}
function drawClock(){
  const part=current()
  if(part.id!==id){
    if(id===12&&stage.insidePreset&&!directing&&!stage.following)setSeat(preferred,true)
    id=part.id
    $('#song').textContent=part.name;$('#song').title=part.name
    $('#counter').textContent=city?'洛阳　/　限定加映':'赣州　/　'+pad(id+1)+'　—　'+tracks.length
    $('[data-do=prev]').title=city?'上一幕':'上一段'
    $('[data-do=next]').title=city?'下一幕':'下一段'
    $('[data-do=prev]').disabled=id===0
    $('[data-do=next]').disabled=id===tracks.length-1
  }
  setText($('#time'),clock(time,true))
  if(!range.matches(':active')&&Math.abs(range.valueAsNumber-time)>.05)range.value=time
  if(city)$('[data-do=next]').disabled=time>=chapters.at(-1)[0]
  range.style.setProperty('--n',pct(time/duration()))
}
function setRun(value){
  running=value
  pause.innerHTML=icon(running?'pause':'play')
  pause.title=(running?'暂停':'继续')+' · 空格'
  if(!running)saveTime()
}
function immersive(set=!body.classList.contains('clear')){
  wake();body.classList.toggle('clear',set)
  if(set){studio.open(false);notice('')}
}
function dismiss(){
  $('#encore')?.pause()
  if(panel==='seat')picker.close()
  wake()

  sheet.hidden=true;panel='';held.clear()
  info.replaceChildren()
}
// A native modal preserves playback and the underlying sheet.
function backFromCreator(){creator.close()}
function showAuthor(view){
  const page=creator.querySelector('[data-author-view="'+view+'"]')
  for(const item of creator.children)item.hidden=item!==page
  creator.setAttribute('aria-labelledby',page.querySelector('h2').id)
  const note=page.querySelector('[id$="Note"],#freeNotice')
  if(note)creator.setAttribute('aria-describedby',note.id)
  else creator.removeAttribute('aria-describedby')
  creator.showModal()
  page.querySelector('button').focus({preventScroll:true})
}
creator.addEventListener('click',e=>{
  if(e.target.closest('button')||e.target===creator)creator.close()
})
const credits=`<div class="credit-link">
  <small>作者 迟迟　·　社区开源版</small>
  <button data-do="creator" aria-haspopup="dialog">项目与贡献者${icon('arrow')}</button>
</div>`
function seek(t){
  time=clamp(t,0,duration())
  studio.seek()
  live.seek()

  desk.clear();stage.aim();energy=0;drawClock();saveTime()
  if(time>=duration())finish()
}
function switchCity(on){
  if(city===on)return
  studio.stop()
  if(on){
    returnTime=ended?0:time
    returnPlay=home||ended||running
    returnDirector=directing
    returnArena=arenaDirector
    returnCinema=cinema
    saveTime()
  }else{
    time=returnTime
    if(directing!==returnDirector||returnDirector&&(arenaDirector!==returnArena||cinema!==returnCinema))
      setDirector(returnDirector,returnArena,returnCinema)
  }
  city=on
  live.stop()

  // The optional imported recording stays bound to the Ganzhou timeline.
  sound.track.pause()
  timeline()
}
function playCity(at=0){
  switchCity(true)
  enter(at)
}
function mainShow(t){
  if(city){switchCity(false);enter(t,returnPlay)}
  else moveTo(t)
}
function enter(t=time,play=true){
  dismiss();immersive(false);notice('')
  const atHome=home
  home=false;ended=false;body.classList.remove('home')
  if(atHome){stage.change(false);setSeat(preferred,true)}
  // Silent mobile playback must work even if the WebView has no Web Audio.
  if(!mobile||complete||sound.url)sound.init()
  if(complete)live.init(sound.ctx)
  seek(t);setRun(play)
  stamp=performance.now()
}
function toHome(){
  releaseLook()
  studio.home()
  consoleVisible(false)
  const done=ended
  dismiss();immersive(false);notice('');held.clear()
  if(city)switchCity(false)
  else if(done)time=0
  id=-1;stage.aim();directing=cinema=roaming=false;stage.tour(false)
  desk.clear();setRun(false)
  home=true;ended=false;menuTime=0
  stage.change(true);body.classList.add('home');labelHome()
}
function finish(){
  ended=true;time=duration()
  setRun(false);immersive(false);notice('');drawClock()
  openSheet('finish')
}
function playOpening(index=0){
  playView(0,openingViews,index)
}
function playView(part,views,index){
  const [at,,pose,mode]=views[index]
  mainShow(tracks[part].start+at)
  if(index===0||mode==='director'){setSeat(preferred,true);setDirector(true)}
  else if(pose){setSeat(2,true);stage.frameShot(pose);manualView()}
  else if(mode==='seat'||directing||roaming||free||stage.following)setSeat(preferred,true)
  setRun(true)
}
function moveTo(t){
  if(home||ended)enter(t)
  else{dismiss();seek(t)}
}
function action(i){
  const q=showFrame(time,0,energy)
  const to=desk.press(i,q)
  stage.hit(i)
  notice([to?'中央方台上升':'中央方台落平',to?'翻转屏立起':'翻转屏放平','追光汇聚','看台灯浪'][i],1120)
}
const board=$('#console')
function consoleVisible(visible){
  if(visible)studio.open(false)
  board.hidden=!visible
  $('#manual').hidden=!visible
  wake()
  $('#deskButton').classList.toggle('on',visible)
}
const orbitInputs=[...orbitPanel.querySelectorAll('input')]
// Use the same wheel stops as the bracket keys. Accumulate short touchpad
// events and discard a partial step on reversal or on leaving the label.
const rateInput=orbitPanel.querySelector('[data-orbit=speed]'),rateLabel=rateInput.closest('label')
let highOrbit=false,lastMotor=-1
function lapLabel(n){
  const total=Math.round(orbitPeriod(n,highOrbit,stage.outsideTour))
  const h=Math.floor(total/3600),m=Math.floor(total/60)%60,s=total%60
  return '每圈约 '+(h?h+'小时':'')+(m?m+'分':'')+(!h&&s?s+'秒':'')
}
// The nonlinear track stores position. Arrow keys still change actual
// speed by one hundredth, and PageUp/Down use the musical viewing stops.
rateInput.onkeydown=e=>{
  const direction={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,PageUp:1,PageDown:-1}[e.code]
  if(!direction)return
  e.preventDefault()
  changeRate(e.code.startsWith('Page')?rateStep(speed,direction):orbitRate((Math.round(speed*100)+direction)/100))
}
let wheelSteps=0,lastWheel=0
rateLabel.addEventListener('wheel',e=>{
  if(!roaming||stage.following||panel||home||!e.deltaY)return
  e.preventDefault()
  const delta=e.deltaY*(e.deltaMode?e.deltaMode===1?20:80:1)
  if(e.timeStamp-lastWheel>250||wheelSteps*delta<0)wheelSteps=0
  lastWheel=e.timeStamp
  wheelSteps+=delta
  if(Math.abs(wheelSteps)>=40){
    changeRate(rateStep(speed,-Math.sign(wheelSteps)))
    wheelSteps=0
  }
},{passive:false})
rateLabel.onpointerleave=()=>{wheelSteps=0}
for(const input of orbitInputs){
  input.oninput=()=>{
    if(input===rateInput)changeRate(rateFromPosition(input.valueAsNumber))
    else stage.tourControl(input.dataset.orbit,input.valueAsNumber)
  }
  input.onpointerup=input.onpointercancel=()=>input.blur()
}
function orbitFeedback(orbit){
  if(!orbit)return
  highOrbit=orbit.high
  const motor=orbit.outside?2:highOrbit?1:0
  if(motor!==lastMotor){
    lastMotor=motor
    rateInput.ariaValueText=''
    for(const button of ratePicks.children)button.title=lapLabel(+button.dataset.rate)
  }
  if(orbit.outside&&outdoorPicks.dataset.active!==orbit.viewpoint){
    outdoorPicks.dataset.active=orbit.viewpoint
    for(const el of outdoorPicks.children)el.setAttribute('aria-pressed',String(el.dataset.viewpoint===orbit.viewpoint))
  }
  for(const input of orbitInputs){
    const field=input.dataset.orbit,isRate=input===rateInput
    const value=isRate?ratePosition(orbit.speed):orbit[field]
    if(!isRate){
      const [min,max]=(orbit.outside?tourBounds.outside:tourBounds.indoor)[field]
      if(+input.min!==min){input.min=min;input.max=max;input.ariaValueText=''}
    }
    if(!input.matches(':active')&&Math.abs(input.valueAsNumber-value)>.049)input.value=value
    const n=input.valueAsNumber,display=isRate?orbit.speed+'×':n.toFixed(1)+' m'
    if(isRate){
      if(rateInput.ariaValueText&&rateInput.dataset.speed===String(orbit.speed)&&rateInput.dataset.position===input.value)continue
      rateInput.dataset.speed=orbit.speed
      rateInput.dataset.position=input.value
      input.ariaValueText=display+'，'+lapLabel(orbit.speed)
      rateLabel.title=input.ariaValueText+'。滚轮或 [ ] 换档，方向键微调 0.01 倍'
    }else{
      if(input.ariaValueText===display)continue
      input.ariaValueText=display
    }
    input.style.setProperty('--n',pct((n-input.min)/(input.max-input.min)))
    setText(input.nextElementSibling,display)
  }
  if(orbitAuto.dataset.manual!==String(orbit.manual)){
    orbitAuto.dataset.manual=String(orbit.manual)
    orbitAuto.title=orbit.manual?'恢复自动推拉与升降，保持当前转速和方向':'固定当前远近与高度，保持绕场。避障和卡点变焦仍生效'
    setText(orbitAuto.lastElementChild,orbit.manual?'恢复自动':'固定构图')
  }
}
const channels=faders.map(([field,name])=>{
  const angle=field==='beamZoom'
  const min=angle?tb5.minAngle:0,max=angle?tb5.maxAngle:100
  const label=document.createElement('label')
  label.innerHTML=`<span>${name}</span><input aria-label="${name}" type="range" min="${min}" max="${max}" step="1"><button title="恢复自动" aria-label="${name}恢复自动" data-release="${field}"></button>`
  $('#faders').appendChild(label)
  const input=label.querySelector('input')
  input.oninput=()=>desk.lock(field,(input.valueAsNumber-min)/(max-min),scene[field])
  input.onchange=()=>input.blur()
  return {field,label,input,angle}
})
const patterns=[...board.querySelectorAll('[data-pattern]')]
let selectedPattern=-1
function feedback(){
  if(!board.hidden&&selectedPattern!==desk.pattern){
    selectedPattern=desk.pattern
    patterns.forEach(el=>el.setAttribute('aria-pressed',String(+el.dataset.pattern===selectedPattern)))
  }
  if(!board.hidden)for(const {field,label,input,angle} of channels){
    const m=desk.locks[field]
    const value=m?m.target:scene[field]
    const n=Math.round(angle?beamAngle(value):100*value)
    if(!input.matches(':active'))input.value=n
    const display=angle?n+'°':field==='spin'?Math.round((n-50)*3.6)+'°':n+'%'
    input.style.setProperty('--n',pct(value))
    if(input.ariaValueText!==display)input.ariaValueText=display
    label.classList.toggle('locked',!!m)
    setText(label.lastElementChild,m||angle?display:'自动')
  }
  ops.forEach((el,i)=>{
    el.classList.toggle('active',!!desk.active[i])
    el.lastElementChild.style.width=pct(scene.boost[i])
  })
}
const wallView=[0,13,74,0,13,0,37]
function chapterTime(t){
  const cs=Math.round(t*100)
  return clock(Math.floor(cs/100),true)+'.'+pad(cs%100)
}
const chapterViews=[
  ...seals.map(c=>({name:c.name+' · '+c.part.name,at:c.up+.04,pose:[34,13,68,66,12,30,32]})),
  {name:'定 · 主屏光阵',at:seals[4].up+.14,pose:wallView},
  {name:'慧 · 上下金幕',at:seals[5].up+.12,pose:[0,16,76,0,14,0,40]},
  {name:'长边'+apronText,at:tracks[31].start+73.7,pose:[23,3.4,43,23,2.02,26.5,24]},
  {name:'金冠 · 六字汇合',at:finale+.8,pose:wallView},
  {name:'短边看合字',at:finale+9,pose:[83,13,2,32,13,0,32]},
  {name:'白字 · 闪红',at:finale+12.55,pose:wallView},
  {name:'六字 · 红字',at:finale+16,pose:wallView},
  {name:'贪 · 红光双塔',at:seals[0].up+.12,pose:[110,16,2,35,13,0,55]},
  {name:'慧 · 金幕双塔',at:seals[5].up+.12,pose:[110,16,2,35,13,0,55]},
  {name:'短边'+apronText,at:tracks[31].start+73.7,pose:[64,3.5,0,46.66,2.02,0,24]},
  {name:'台沿转角',at:tracks[12].start+166,pose:[65,12,44,24,6,8,45]},
  {name:'嗔 · 分区灯海',at:seals[1].up+.12,pose:[0,17,86,0,14,0,51]},
  {name:'慧 · 火光叠入',at:tracks[19].start+2.92,pose:[34,13,68,66,12,30,32]}
]
const highlights=[
  [0,62,2,'狐狸 · 废墟'],[6,34,6,'兽首近景'],[6,108,2,'动物世界'],
  [17,44,2,'粉钻 · 红光'],[21,173,2,'冰裂悬屏'],[26,67,2,'钢琴串烧'],
  [8,127,2,'怪咖 · 双螺旋'],[9,148,6,'渡 · 鲸'],[35,110,2,'谢幕亮场'],
  [6,34,3,'短边 · 兽首'],[17,201,3,'粉钻 · 双屏'],[6,110,3,'动物拱窗'],
  [34,65,10,'顶棚 · 万兽之王'],[0,62,3,'开场 · 檐灯'],[35,110,9,'散场 · 航拍'],
  [0,4,2,'候场 · 四面亮屏'],[0,8.5,2,'开场 · 红字'],[31,213,2,'意外 · 彩灯'],
  [34,548,11,'跃 · 空中题字'],[5,42,12,'丑八怪 · 方台'],[26,194,12,'钢琴 · 平地'],
  [31,213,lampCamera,'五束 · 灯头特写'],[11,117,lampCamera,'五束 · 扇开'],[11,133,lampCamera,'五束 · 交叉'],
  [2,18,2,'野心 · 上屏升起'],[8,228,2,'怪咖 · 四面翻屏'],[8,250,8,'翻屏 · 台口近看'],
  [0,61,3,'竖屏 · 开场字幕'],[8,246,3,'竖屏 · 水幕'],[35,110,towerCamera,'竖屏 · 侧架近看'],
  [17,leadIn,0,'满地粉钻 · 合唱','long'],[17,154,8,'粉钻 · 纸雨近看','close'],[17,186,0,'粉钻 · 间奏','long'],
  [17,leadIn,null,'原座 · 满地粉钻'],[32,431,2,'百场回顾 · 金边主屏'],
  [0,95,0,'狐狸 · 实拍联屏'],[2,101,0,'野心 · 兽瞳'],[2,222,2,'野心 · 蓝白光扇'],
  [14,197,0,'转场 · 海面联屏'],[15,78,0,'造物 · 云海'],[15,210,2,'造物 · 红色方阵'],
  [20,74,0,'转场 · 剪影'],[23,165,0,'媚人 · 绸幕'],[27,26,0,'淘金热 · 金字'],
  [12,76,2,'背过手 · 上下分屏'],[18,303,2,'违背的青春 · 换景'],[31,94,0,'意外 · 双层屏'],
  [31,163,12,'意外 · 方台升起'],[35,80,8,'谢幕 · 平台翻起'],
  [17,151,towerCamera,'粉钻 · 竖屏纸雨'],[11,110,towerCamera,'凤毛麟角 · 吊台'],
  [12,124,towerCamera,'背过手 · 锁链'],[18,164,towerCamera,'违背的青春 · 拍屏'],
  [22,99,0,'其实 · 红幕'],[25,39,0,'乐队介绍 · 主屏'],[31,65,towerCamera,'意外 · 近景'],
  [8,182,towerCamera,'怪咖 · 雨台'],[32,967,towerCamera,'演员 · 近景'],[35,43,0,'谢幕 · 主屏'],
]
const liveMoments=[
  [34,104,2,'跃 · 亮屏入海'],[34,219,2,'跃 · 双层水幕'],[34,336,2,'跃 · 水幕合屏'],
  [15,263,2,'造物 · 红蓝交叉'],[9,156,0,'渡 · 金鲸蓝浪'],[10,165,2,'我的雅典娜 · 红幕'],
  [4,112,0,'互动 · 现场双屏'],[28,785,towerCamera,'点歌 · 四塔'],[29,110,0,'像风一样 · 主屏'],
  [0,8.6,towerCamera,'狐狸 · 开场公告'],[3,87,2,'金斧子银斧子 · 交叉光束'],[3,206,2,'金斧子银斧子 · 金光白网'],
  [18,95,0,'违背的青春 · 冰火切换'],[18,276,0,'违背的青春 · 旧城分屏'],[19,222,2,'骆驼 · 沿台喷射'],
  [21,66,towerCamera,'认真的雪 · 告别字幕'],[21,81,0,'认真的雪 · 蓝光开场'],[21,273,2,'认真的雪 · 落雪'],
  [27,72,towerCamera,'淘金热 · 金框竖屏'],[27,168,2,'淘金热 · 绿光与闪白'],
  [2,238,2,'野心 · 白光交叉'],[11,92,towerCamera,'凤毛麟角 · 交叉红幕'],
  [6,300,0,'动物世界 · 水晶吊灯'],[6,321,2,'动物世界 · 白光扫场'],[6,340,2,'动物世界 · 合屏放射'],
  [11,116,0,'凤毛麟角 · 巨手'],[11,326,2,'凤毛麟角 · 青红灯阵'],
  [16,181.5,towerCamera,'念 · 观众上屏'],[16,186,2,'念 · 放射光束'],[16,271,2,'念 · 金色喷花'],
  [23,101,0,'媚人 · 银幕蓝光'],[23,131,2,'媚人 · 顶棚闪白'],[34,482,towerCamera,'跃 · 蓝色竖屏'],
  [35,85,0,'谢幕 · 动物返场'],[35,117,0,'谢幕 · 海浪合屏'],
  [17,225,2,'粉钻 · 红伞群舞','parasols']
]
const allHighlights=highlights.concat(liveMoments)
const portraits=[
  [17,128,'粉钻 · 银甲',-.44,1.62],[17,156.49,'粉钻 · 举麦',-.98,3.28],
  [12,54,'背过手 · 束带',2.86,2.32],[8,133,'怪咖 · 亮饰',-.42,1.87],
  [21,187,'认真的雪 · 粉装',.41,3.29],[11,85,'凤毛麟角 · 礼服',.19,3.32],
  [10,26.5,'雅典娜 · 肩绣',-.105,1.54,.035],[10,142.92,'雅典娜 · 举杖',.51,2.14,.191],
  [3,83.1,'金斧子 · 黑红肩饰',.31,1.86],[23,48,'媚人 · 黑白马甲',-.38,2.02],
  [26,188,'钢琴 · 双手联奏',1.27,2.67,-.112],[26,110.7,'钢琴 · 冰晶琴架',-1.21,2.55,-.105],
  [31,134.7,'意外 · 抚胸',.25,1.74],[31,255,'意外 · 鞠躬',-.55,3.4],
  [33,33.7,'演员 · 护臂',.27,1.91],[34,465.7,'跃 · 单膝起身',-.51,3.48],
  [34,491.1,'跃 · 奔跑',.69,3.61],[35,13.32,'谢幕 · 最后一躬',-.34,3.52],
  [19,46.4,'骆驼 · 斜披风沙',-.43,2.42,.19],[11,157.58,'凤毛麟角 · 换装',.32,2.37,.21],
  [24,75.9,'在那天 · 赣州橙帽',.16,1.93,.062,'orange'],[24,201,'在那天 · 银羽近景',-.52,2.11],
  [17,197.43,'粉钻 · 红伞展开',-.27,4.48,.02,'parasol'],[37,237.06,'洛城 · 飞天散花',.13,3.77,-.19,'silk'],
  [25,117.18,'乐手 · 电吉他'],[25,41.38,'乐手 · 双层琴键'],
  [25,78.18,'乐手 · 贝斯'],[25,97.14,'乐手 · 架子鼓'],
  [25,112.18,'乐手 · 小提琴'],[25,138.6,'乐手 · 和声'],
  [19,32.8,'骆驼 · 兽冠石座',.14,6.37,.86],[19,309.78,'骆驼 · 赣州卸袍',.21,3.33,.038,'dune'],
  [19,314.26,'骆驼 · 青焰银甲',-.47,1.85,.053,'dune'],
  [25,149.12,'乐手 · 大提琴'],
  [21,203.25,'认真的雪 · 玫红镜片',-.315,.89,.21],
  [33,42.83,'演员 · 后梳金发',.52,.92,.207]
]
function showOutsideChoices(linked){
  linkedMenu=linked
  const views=linked?linkedViews:outsideViews
  const part=current(),s=time-part.start
  const active=!home&&(watchingOutside()||linked&&directing)&&(part.id!==32||s<recallStart)?
    outsideViewIndex(part.id,s,views):-1
  for(const el of info.querySelectorAll('[data-outside-mode]'))
    el.setAttribute('aria-pressed',String(el.dataset.outsideMode===(linked?'linked':'orbit')))
  $('#outsideChoices').innerHTML=views.map(([,at,song,name],i)=>
    `<button data-outside="${i}"${i===active?' class="chosen" aria-current="true"':''} title="${song}　${clock(at)} · ${linked?'场内外自动切镜':'持续航拍'}"><span>${song}</span><small>${name}　${clock(at)}</small></button>`
  ).join('')
  setText($('#outsideHint'),linked?'选段从场内开始。到高空舞美时自动切向场外，随后回到场内。按 Shift + N 切换为场内导播。':
    '选段从场外开始，最后一排直达水岸。按 R 悬停或续转，按 F 自由移动，Shift + R 切换场内外绕场。')
}
const cinemaTopics={
  '满地粉钻':'晶冠 白闪 彩带','檐下交光':'交汇 前奏','伞下回眸':'红伞 群舞',
  '巨手压境':'机械手','锁链收紧':'笼内 手腕 束带 链条','冲破牢笼':'破笼 烟花','随一盏灯远行':'孔明灯 灯海 水岸',
  '飞花过洛城':'天女散花 烟花','风雪穿城':'飘雪 凝雪 极光','迎向初雪':'飘雪',
  '穿过彩喷':'彩带 喷花','蓝雨穿行':'彩带 纸雨 喷花','零点之前':'午夜 钟声',
  '越过夜色':'开场','掠过追光':'开场 灯光秀','鼓点侧写':'鼓手','弦上回声':'贝斯'
}
function cinemaSong({id:part,start}){
  const subSong=[26,28,32].includes(part)?airViews[airViewIndex(part,start)]?.[2].split(' · ')[0]:''
  return subSong||(part===37?'洛城':part===32?'天外来物':tracks[part].name)
}
function cinemaItems(query=''){
  const featured=['满地粉钻','随一盏灯远行','飞花过洛城','风雪穿城','穿过彩喷','冲破牢笼']
  const words=query.trim().toLowerCase().split(/\s+/)
  const s=time-current().start+1e-8
  const item=pass=>{
    const {id:part,name,kind,start,end}=pass
    const song=cinemaSong(pass)
    const now=cinema&&directing&&!stage.following&&!home&&part===id&&s>=start&&s<end
    return `<button data-cinema="${cinemaViews.indexOf(pass)}"${now?' class="chosen" aria-current="true"':''} title="${song}　${kind} · ${clock(start)} – ${clock(end)}"><span>${song} · ${name}</span><small>${kind}　${clock(start)}　/　${Math.round(end-start)} 秒</small></button>`
  }
  if(words[0]){
    const matches=cinemaViews.filter(pass=>{
      const {name,kind,id}=pass
      const label=[cinemaSong(pass),name,kind,cinemaTopics[name],id===37?'洛阳':'赣州',kind==='穿越'?'fpv':''].join(' ')
      return words.every(word=>label.includes(word))
    })
    return matches.length?
      `<p role="status">找到 ${matches.length} 段　·　按演出顺序排列</p><div class="moments">${matches.map(item).join('')}</div>`:
      '<p role="status">没找到匹配的运镜。试试「粉钻」「孔明灯」或「长焦」。</p>'
  }
  const picks=featured.map(name=>item(cinemaViews.find(p=>p.name===name))).join('')
  const rest=['穿越','摇臂','长焦'].map(kind=>{
    const moves=cinemaViews.filter(p=>p.kind===kind&&!featured.includes(p.name))
    const label=kind==='穿越'?'更多穿越':kind
    return `<details><summary>${label}　·　${moves.length} 段</summary><div class="moments">${moves.map(item).join('')}</div></details>`
  }).join('')
  return `<div class="moments">${picks}</div>${rest}`
}
function cinemaList(){
  return `<section class="jump" id="cinemaList">
    <div class="cinemaHead"><h3>电影运镜　·　${cinemaViews.length} 段</h3>
      <input id="cinemaSearch" type="search" maxlength="48" autocomplete="off" spellcheck="false" aria-label="查找电影运镜" aria-controls="cinemaResults" placeholder="搜歌名、镜头或类型"></div>
    <div id="cinemaResults">${cinemaItems()}</div>
    <p>Shift + C 切换导播，F 接管飞行，N 退出导播。按 F4 可打开镜头面板。</p></section>`
}
function filterCinema(query){
  $('#cinemaResults').innerHTML=cinemaItems(query)
  info.scrollTop=0
}
function openSheet(kind){
  releaseLook()
  studio.open(false)
  if(panel===kind&&kind!=='finish'){dismiss();return}
  dismiss()
  held.clear();stage.brake();drag=null;stage.aim();notice('');panel=kind
  if(kind==='seat'){
    picker.open(home||free||roaming?preferred:stage.camera,preferred,home,time,current())
    return
  }
  immersive(false)
  sheet.hidden=false
  $('[data-do=chapters]').hidden=kind!=='list'
  $('#programmeLinks').hidden=kind!=='list'
  $('#sheet h2').textContent=({help:'操作说明',list:'演出节目单',settings:'舞台设置',finish:'谢幕'})[kind]
  if(kind==='list'){
    const buttons=allHighlights.map(([i,t,c,title,pose],j)=>{
      const view=c===null?'保留当前视角':pose==='long'?'百场长边':pose==='close'?'台面近景':
        pose==='parasols'?'短边群舞近景':seats[c][0]
      return `<button data-moment="${j}" title="${tracks[i].name}　${clock(t)} · ${view}">${title}</button>`
    })
    // Preserve the existing shortcut ids for selection and replay.
    const extra=`<section class="luo-list" id="luoList">
      <button class="luo-start" data-do="luo">${icon('play')}<b>洛城</b>洛阳站限定　·　06.12<span class="mono">04:48</span></button>
      <div class="moments">${chapters.map(([s,name],i)=>`<button data-city="${i}" title="${clock(s)}">${name}</button>`).join('')}</div>
      <div class="moments luo-shots">
        <button data-luo-shot="21">斗笠合阵</button><button data-luo-shot="103.25">双飞过场</button>
        <button data-luo-shot="193.38">台沿流金</button><button data-luo-shot="255.9">白衣尾声</button>
      </div>
      <button class="back-main" data-do="aerial">${icon('spark')}天女散花　03:55　·　舞美导播</button>
      ${city?`<button class="back-main" data-do="back-main">${icon('back')} 回到赣州 · ${locate(returnTime).name}　${clock(returnTime,true)}</button>`:''}
    </section>`
    const closeups='<div class="jump" id="peopleList"><h3>人物跟拍　·　C</h3><div class="moments">'+
      portraits.map(([i,t,name],j)=>`<button data-portrait="${j}" title="${i===37?luocheng.name:tracks[i].name}　${clock(t)}">${name}</button>`).join('')+
      '</div><h3>人物与乐队　·　自动导播</h3><div class="moments">'+
      castViews.map(([id,t,name],i)=>`<button data-cast-view="${i}" title="${tracks[id].name}　${clock(t)}">${name}</button>`).join('')+
      '</div></div>'
    const viewGroup=(key,song,description,views)=>'<div class="jump" id="'+key+'List"><h3>'+song+'　·　'+description+'</h3><div class="moments">'+
      views.map(([t,name],j)=>`<button data-${key}="${j}" title="${song}　${clock(t)}">${name}</button>`).join('')+
      '</div></div>'
    const yiwai=viewGroup('yiwai','意外','全场彩喷',yiwaiViews)
    const outside=watchingOutside()
    const localTime=time-current().start
    const skyRow='<div class="inside-return sky-row"><span>看台看全场</span>'+
      Object.entries(skySeats).map(([key,[name]])=>`<button data-sky-seat="${key}" aria-keyshortcuts="Shift+${key}" title="保持进度，从看台同时看舞台和高空舞美">${name} <small>⇧ ${key}</small></button>`).join('')+'</div>'
    const exteriorGroup='<div class="jump" id="outsideList"><h3>场外航拍　·　Shift + R</h3>'+
      (outside?`<div class="inside-return"><span>此刻　${clock(localTime)}</span><button data-do="insideSeat">原座看此刻</button><button data-do="insideDirector">场内导播</button></div>`:'')+
      skyRow+'<div class="inside-return" role="group" aria-label="航拍选段播放方式"><span>选段播放方式</span>'+
      '<button data-outside-mode="orbit" aria-controls="outsideChoices">持续航拍</button>'+
      '<button data-outside-mode="linked" aria-controls="outsideChoices">场内外自动切镜</button></div>'+
      '<p id="outsideHint"></p><div id="outsideChoices" class="moments"></div></div>'
    const currentAir=!city&&!home&&tracks[id]?airViewIndex(id,time-tracks[id].start):-1
    const airGroup='<div class="jump" id="airList"><h3>空中舞美　·　自动导播</h3>'+skyRow+'<div class="moments">'+
      airViews.map(([part,t,name],i)=>{
        const [song,cue]=name.split(' · ')
        return `<button data-air-view="${i}"${i===currentAir?' class="chosen" aria-current="true"':''} title="${tracks[part].name}　${clock(t)}"><span>${song}</span><small>${cue}</small></button>`
      }).join('')+
      '</div></div>'
    const concertGroup='<div class="jump"><h3>舞美彩蛋　·　自动导播</h3><div class="moments">'+
      concertViews.map(([id,t,name],i)=>`<button data-concert-view="${i}" title="${tracks[id].name}　${clock(t)}">${name}</button>`).join('')+
      '</div></div>'
    const openingGroup=viewGroup('overture','开场灯光秀','狐狸尾奏 · 04:39',openingViews)
    const winterGroup=viewGroup('winter','认真的雪','全场飘雪与极光',snowViews)
    const preludeGroup=viewGroup('prelude','粉钻','前奏 · 上下交汇与檐下双星',preludeViews)
    const athenaGroup=viewGroup('athena','我的雅典娜','巡行台、护卫与破屏回环',athenaViews)
    const cageGroup=viewGroup('cage','背过手','悬台链阵、破笼与尾声灯光秀',cageViews)
    const yexin=viewGroup('yexin','野心','王座、白烟与金焰',yexinViews)
    const tianwai=viewGroup('tianwai','天外来物','喷花与蓝色纸雨',tianwaiViews)
    const chapterLinks=chapterViews.map(({name,at},i)=>{
      const part=locate(at),title=part.name+'　'+clock(at-part.start)+'　·　全场 '+chapterTime(at)
      const cue=seals[i]
      if(!cue)return `<button data-seal="${i}" title="${title}">${name}</button>`
      const start=chapterTime(cue.start),span=start+' – '+chapterTime(cue.end)
      return `<div class="seal-card">
        <button data-seal="${i}" title="定格在 ${title}">${name}</button>
        <button class="mono" data-watch="${i}" title="舞美导播　${span}" aria-label="从 ${start} 播放${cue.name}的亮屏过程">${icon('play')}${start}</button>
      </div>`
    })
    const chapterGroup=(title,order)=>'<div class="jump"><h3>'+title+'</h3><div class="moments">'+order.map(i=>chapterLinks[i]).join('')+'</div></div>'
    const chapterButtons='<section id="chapters">'+chapterGroup('贪嗔痴戒定慧　<small>点字定格，点时间从亮屏播放</small>',[0,1,2,3,4,5,13,17,6,7,14,18,9,10,11,12])+
      chapterGroup('台沿'+apronText+'　·　四面六屏',[8,15,16])+'</section>'
    const liveGroup='<div class="jump"><h3>现场屏幕与灯光</h3><div class="moments">'+buttons.slice(highlights.length).join('')+'</div></div>'
    info.innerHTML=openingGroup+preludeGroup+winterGroup+exteriorGroup+airGroup+concertGroup+athenaGroup+cageGroup+extra+yexin+yiwai+tianwai+liveGroup+chapterButtons+closeups+'<div class="jump"><h3>舞台瞬间</h3><div class="moments">'+[buttons[33],...buttons.slice(30,33),...buttons.slice(34,highlights.length),...buttons.slice(0,30)].join('')+
      '</div></div><h3 id="partList">完整节目　·　36 段</h3>'+tracks.map((x,i)=>`<button data-part="${i}" class="part ${current()===x?'chosen':''}"><span class="mono">${pad(i+1)}</span><span>${x.name}</span><span class="mono">${clock(x.start,true)}</span></button>`).join('')
    if(complete){
      info.insertAdjacentHTML('beforeend','<h3>加映 · 百场回顾</h3><audio id="encore" controls preload="none" aria-label="百场回顾"></audio>')
      $('#encore').src=recording(tracks.length)
      $('#encore').volume=volume
    }
    info.insertAdjacentHTML('afterbegin',cinemaList())
    showOutsideChoices(directing&&!stage.following&&(arenaDirector||cinema))

    info.scrollTop=0
    const airChoice=info.querySelector('[data-air-view].chosen')
    if(cinema&&directing&&!stage.following){
      const chosen=$('#cinemaList .chosen')
      if(chosen?.closest('details'))chosen.closest('details').open=true
      chosen?.scrollIntoView({block:'center'})
    }else if(outside){
      const group=info.querySelector('#outsideList')
      group.scrollIntoView({block:'start'})
      group.querySelector('.chosen')?.scrollIntoView({block:'nearest'})
    }else if(!city&&!home&&id===21)
      info.querySelector('[data-winter]').closest('.jump').scrollIntoView({block:'center'})
    else if(airChoice)
      airChoice.scrollIntoView({block:'center'})
    else if(!city&&!home&&id===17)
      info.querySelector('[data-prelude]').closest('.jump').scrollIntoView({block:'center'})
    else if(!city&&!home&&id===10)
      info.querySelector('[data-athena]').closest('.jump').scrollIntoView({block:'center'})
    else if(!city&&!home&&id===12)
      info.querySelector('[data-cage]').closest('.jump').scrollIntoView({block:'center'})
    else if(!city&&!home&&id===2)
      info.querySelector('[data-yexin]').closest('.jump').scrollIntoView({block:'center'})
    else if(!city&&!home&&id===32&&time<tracks[32].start+recallStart)
      info.querySelector('[data-tianwai]').closest('.jump').scrollIntoView({block:'center'})
    else if(!city&&!home&&id>3&&id!==17&&id!==31)info.querySelector('.chosen').scrollIntoView({block:'center'})
    return
  }
  if(kind==='help')info.innerHTML=`
    <h3>电影运镜与摄影</h3><p>从首页点「电影导播」或按 Shift + C 开始观看。有进度时会从上次的位置继续，点「电影开场」可从头看。演出中按 Shift + C 切换电影和舞美导播，按 N 退出。按 G 选「电影运镜」可直达 ${cinemaViews.length} 段穿越、摇臂和长焦。按 F4 打开镜头工具，播放会继续。</p>
    <p>摄影页可以选 8 至 400 毫米镜头、升降机位、调曝光、开景深和构图线。调焦距或高度会接管当前取景。景深默认关闭，打开后用画面中央自动对焦，或点选目标后用距离条微调。虚化会增加显卡负担。按 X 隐藏界面，宽银幕遮罩保留。</p>
    <p>F6 收藏当前机位，F7 加一帧，F8 从当前音乐位置播放或停止轨迹。在「机位收藏」点入轨，也可以按顺序添加。在「运镜轨迹」调秒数、排序、替换或指定切镜。平滑段按时间插值，切镜段在上一帧停留后切换。按空格一起暂停，拖动画面接管。机位和轨迹仅存于本机。</p>
    <p>开启 F3 避障时，飞行与升降会避开场馆和主屏，屏幕打开后可以从空隙穿过。播放轨迹前先检查场馆结构，播放时遇到活动屏幕会停止。可增加中间帧绕开，或把该段改为切镜。</p>
    <h3>场馆漫步与主唱眼位</h3><p>按 F5 从所选一侧的内场通道出发。WASD 走动，按住 Shift 跑步，Ctrl 低身慢走。沿四角带灯的阶梯上看台，在中层转弯可绕场一周。按 F1 收放地图，点击动物名可直达观赏点。按 Shift + L 和附近观众挥灯。可单独收起应援灯或关闭步伐起伏。</p>
    <p>按 F10 进入主唱视角，跟随舞台上原有人偶的眼位、朝向和升降，离场时在台口候场。按 F4 也能切换视角。</p>
    <p>场馆漫步、主唱视角、观众视角都会自动跟随鼠标。移动鼠标就能转头。按 Esc 或右键放开鼠标操作菜单和地图，单击画面继续。F2 可随时切换。Y 回正，Shift + Y 恢复视野，Home 回座。</p>
    <h3>手动无人机与观众视角</h3><p>Shift + V 从当前取景起飞，WASD 和 Q / E 控制移动，转弯轻微侧倾。再按 Shift + V 改成精确移动。按 F2 让鼠标直接转头。按 Esc、F2 或右键放开。按 Shift + Z 从所选票区平视入场，保留自由转头和微弱呼吸，Shift + L 带动邻座挥灯。Home 回到原机位。</p>
    <h3>人物跟拍</h3><p>演出中按 C 跟拍台上的无脸人物，再按 C 恢复原机位。左右拖动或 A / D 绕到背面，上下拖动调俯仰，滚轮或 W / S 调远近，E / Q 上下移动取景中心。人物离场时暂时显示原机位。按 G 选「人物」能直接看衣装、舞者、飞天和乐手。想看《骆驼》卸袍，选「赣州卸袍」会临时切到同场竖屏。</p>
    <h3>选择座位</h3><p>按 Z 打开赣州站选座图。点击票价定位同档区域，或用「按区号找」输入票面区号。内场 C2 和看台 C02 是两个位置，同一区号也可能有两档票价。左右键沿场馆换区，上下键向外或向内切换。回车确认并记住位置，Esc 取消并恢复原视角。换座时演出暂停，返回后延续原来的播放状态。</p><p>票价和区号参考赣州站公开座位图。斜线区域和控台不可选。三维预览取每个票区的代表位置，距离、高度和遮挡为估算，不对应具体排座。模拟器免费使用。</p>
    <h3>观看现场</h3><p>播放时静置 4 秒会收起界面，移动鼠标即可唤回。按 X 或双击舞台可保持隐藏。按 G 选曲，空格暂停或继续，左右键快退或快进 10 秒。M 静音，H 查看帮助，${fullKey} 全屏。Esc 关闭面板、退出沉浸或返回首页。</p>
    <h3>原地环视</h3><p>选座后按住左键拖动画面，能从座位上抬头、低头或转身看后排。A / D 左右转头，W / S 抬头低头，滚轮或 Q / E 变焦。按 Home 回到座位面向舞台。节目单里的「原座 · 满地粉钻」和《意外》的「原座看爆点」都保留当前视角。</p>
    <h3>舞美导播</h3><p>按 N 看自动切镜，按 Y 开关卡点变焦。按 Shift + N 开启场内外联动，镜头会在晶冠、灯海、风雪等段落切到场外，随后回到场内。再按 Shift + N 只看场内。两种导播都跟随舞台时间轴，暂停时定格。按 N 退出，拖动或滚轮可接管当前镜头。</p>
    <p>按 G 选「场外航拍 → 场内外自动切镜」，点「粉钻」从彩喷前看起。想一直留在场外，选「持续航拍」再点曲目。按 G 点「六字与${apronText}屏」，点字名可定格在竖屏近景，空格继续。点字名下方的全场时间，从亮屏开始跟随导播观看。下方另有六字汇合和台沿${apronText}机位。</p>
    <h3>自动绕场与场外航拍</h3><p>按 R 开始或停止绕场。Shift + R 在场外航拍与场内绕场间切换，演出进度不变。在 V 或 0 机位按 R 从高空绕场。用 [ ] 逐档调速，也可直接点选 0.01 至 1 倍慢速或拖动转速条，最高 3 倍。反斜杠键反向，Y 开关卡点变焦，绕场和导播分别记忆。</p><p>滚轮或 W / S 调远近，竖向拖动或 E / Q 调高度，Shift 加速。左右拖动改变方位。点「恢复自动」恢复远近和升降。按 A / D 接管视角，按 Home 回座。</p>
    <h3>自由移动</h3><p>首页点「自由探索」从已选座位出发，演出中按 F 从当前镜头出发。左键拖动转头，中键拖动平移，滚轮变焦。用下方按钮切换拖动方向。按 F2 开启鼠标跟随，直接移动鼠标就能转头。按 Esc、F2 或右键放开鼠标。</p><p>W / S 前后移动，A / D 左右平移，Q / E 升降。默认保持高度，Shift + F 切换沿视线飞行。[ ] 六档调速，按住 Shift 加速或 Ctrl 慢移至十分之一。Y 在原地对准舞台，R 从附近开始绕场，再按 F 回座。</p>
    <p>用中键轻点想看的地方，就能在原地转头对准。中键按住拖动，可按目标距离平移。滚轮围绕指针变焦，Shift + 滚轮向目标推近或退开。Shift + Y 恢复 52° 视野。F2 鼠标跟随时滚轮改用画面中心。</p>
    <p>想绕着某个细节看，先暂停，指向人物或屏幕，按住 Alt 用左键拖动。镜头绕按下时的位置移动，松开左键就能继续自由转头。播放时人物会走开，想一直跟着人物看可按 C。</p>
    <p>镜头默认避开看台、外墙、顶棚、舞台底座和竖屏塔，靠近人物会自动减速。按住 Shift 可快速移开。想飞出场馆，从舞台和看台之间按 E 升到屋顶上方。按 F3 可以关闭或恢复避障。</p>
    <h3>看台广角</h3><p>按 Shift + 1、3 或 4 看正面、斜侧和短边，鲸群、火凤、双蝶和银鱼升空时自动抬镜。拖动或滚轮可接管。Shift + 2 和 Shift + 5 是固定的穹顶全景和对面全景，屋檐挡住视线时可以换边。按 G 选「空中舞美」或「场外航拍」也可切换。进度不变，Home 回座。</p>
    <p>1–9 切换机位，0 看全场，V 看顶棚红字，U 从短边仰视。P 与 O 保留绕屏塔和灯头查看细节的操作。</p>
    <h3>主屏与竖屏</h3><p>顶部「主屏」或 Shift + M 切换四面上下两层悬屏和下翻屏正面的视频。「竖屏」或 Shift + P 切换四座塔八个屏面的视频。关闭视频后，屏幕按曲目实时绘制舞美，重新开启时接回当前进度。两组选择独立记忆，换歌和重启后都保留。</p><p>按 4 从短边同时看两座竖屏。按 P 近看一座屏塔，向左拖动或按 D 可绕到钢架和另一侧屏面。按 P 回到起始角度。按 G 选「竖屏 · 侧架近看」可在亮场中看清底座。</p>
    <h3>舞台操作</h3><p>按 9 近看台口和翻屏，按 I 看中央台面。J 控制方台升降，K 控制翻转屏，再按一次可反向。L 汇聚追光，分号键点亮看台。几秒后恢复节目编排。暂停时也能移动和试操作。</p><h3>舞台控制台</h3><p>按 T 打开控台。道具转角控制摆件或钢琴朝向，地屏亮度独立调节。拖动推杆可锁定独立机关，点击右边的数值可恢复自动。按住右键移动鼠标就能操控追光。</p>
    <h3>五头效果灯</h3><p>按字母 O 看台边的 ACME TB 5 IP。按 G 在「舞台瞬间」里选「五束 · 灯头特写」可直接跳到亮灯时刻。按 T 选择平行、扇开、交叉或聚拢，拖动光束角可在 3° 至 30° 之间变焦。点「自动」恢复灯头动作，点角度数值解除变焦锁定。按 3 看三圈灯的整体效果。</p>
    <h3>声音</h3><p>无素材时默认静音，按 B 打开设置，可导入你有权使用的本地音频。节目单、灯光和镜头共享同一条时间轴。</p>`
  if(kind==='settings')info.innerHTML=`
    <h3>完整演出素材</h3>
    <div class="row"><button class="tab" data-do="pack" aria-haspopup="dialog" aria-controls="pack">${complete?'管理资源包':'导入资源包'}</button></div>
    <p>${complete?'38 段录音、171 个视频和台沿歌词已就绪。':'选择 ZIP 后自动按节目单匹配音乐和各面屏幕。'}</p>
    <h3>舞美模式</h3>
    <div class="row" role="group" aria-label="舞美模式">${lightModes.map((name,i)=>`<button class="tab ${lightMode===i?'chosen':''}" data-light-mode="${i}" aria-pressed="${lightMode===i}">${name}</button>`).join('')}</div>
    <p id="lightNote" aria-live="polite">${lightNotes[lightMode]}</p>
    <div class="row"><button class="tab ${reduceFlash?'chosen':''}" data-reduce-flash aria-pressed="${reduceFlash}">降低频闪　${reduceFlash?'开':'关'}</button></div>
    <p>减弱灯阵闪烁、爆闪与镜头眩光，同时启用宝宝剑柔和模式。现场视频仍可能含有闪光。</p>
    ${stick.supported?`<div class="row"><button class="tab ${stick.active?'linked':''}" data-do="stick" aria-haspopup="dialog">${icon('sword')} 宝宝剑联动　·　F9</button></div>`:''}
    <h3>渲染画质</h3><div class="row">${qualityOptions.map(([k,label])=>`<button class="tab ${quality===k?'chosen':''}" data-quality="${k}">${label}</button>`).join('')}</div>
    <p id="res">实时渲染　${stage.resolution}</p>

    ${complete?`    <h3>《野心》 · 四座竖屏</h3>
    <div class="row">${['赣州原屏','跨场高清近景'].map((name,i)=>`<button class="tab ${stage.screens.yexinClose===!!i?'chosen':''}" aria-pressed="${stage.screens.yexinClose===!!i}" data-yexin-feed="${i}">${name}</button>`).join('')}</div>
    <p>赣州原屏保留现场切镜和竖排歌词，近看受拍摄分辨率限制。高清近景仅替换 01:05.50 至 04:23 的竖屏，服装和动作与赣州场有差异。手动视频优先。</p>
    <h3>《我的雅典娜》 · 四座竖屏</h3>
    <div class="row">${['赣州原屏','跨场高清近景'].map((name,i)=>`<button class="tab ${stage.screens.athenaClose===!!i?'chosen':''}" aria-pressed="${stage.screens.athenaClose===!!i}" data-athena-feed="${i}">${name}</button>`).join('')}</div>
    <p>赣州原屏保留黑色礼服、巡行台和竖排歌词，近看清晰度较低。跨场高清近景使用白领、红腰封造型，覆盖 00:40.40 至 02:16.40 和 02:41.56 至 04:20.56。手动视频优先。</p>`:''}
    <h3>全场 · 独立屏幕</h3>
    <p>用顶部「主屏」「竖屏」分别切换视频。关闭视频后显示按曲目编排的实时舞美，保留演出中的熄屏和转场。</p>
    <div id="screen-monitor" aria-label="各屏当前信号"></div>
    <p id="screen-library">${libraryText}</p>
    <div class="row"><button class="tab" data-do="screen-rescan">重新扫描</button><button class="tab" data-do="screen-load">${icon('folder')} 临时加入</button><button class="tab" data-do="screen-clear" ${stage.screens.size?'':'hidden'}>移除临时</button></div>
    <p id="screen-status" aria-live="polite">${stage.screens.size?'已选 '+stage.screens.size+' 条，仅本次运行有效。':'支持多选 MP4 或 WebM。手动加入的视频优先，移除后恢复'+(complete?'素材包视频':'原画面')+'。'}</p>
    <p>未导入文件时，主屏和竖屏自动使用实时舞美。</p>
    <details><summary>文件命名与对时</summary><p>启动时自动扫描「屏幕视频」文件夹。18-long.mp4 覆盖《粉钻》长边主屏，18-portrait@155.76.mp4 从第 155.76 秒接管四塔八面。all-deck.mp4 覆盖赣州整场地屏。《洛城》单独用 luo-long.mp4、luo-portrait.mp4 等。「现场取景」从观众录像截取，可能有遮挡。「现场竖版」含跨场近景与拍屏。将鼠标放在信号上可查看文件名。</p>
    <p>可用 long、short、flip、portrait、deck、apron。wide 表示校正宽屏，wall 表示上下联屏，strip 表示四面翻屏。live 观众全景只接受手动临时加入。单面可用 long1、short2、flip-long1 或 tower4b 等。请选用裁好的屏幕画面，视频会静音。移除只解除关联。</p></details>
    <h3>万兽之王 · 顶棚题字</h3>
    <div class="row"><button class="tab ${eaves?'':'chosen'}" data-eaves="0">仅顶棚</button><button class="tab ${eaves?'chosen':''}" data-eaves="1">加开檐下字牌</button></div>
    <p>V 看屋面，G →「跃 · 空中题字」看仰视灯阵。小字牌是额外的看台显示。</p>
    <h3>总音量</h3><div class="row"><input type="range" id="volume" aria-label="总音量" value="${Math.round(volume*100)}" style="--n:${pct(volume)}"><span id="gain">${Math.round(volume*100)}%</span></div>
    <h3>声音来源</h3>
    <div class="row" id="localSource"><button class="tab" data-do="load">导入本地音频</button></div>
    <p id="file"></p>
    <div class="row" ${sound.url?'':'hidden'}><button class="tab" data-do="load">${icon('folder')} 更换音频</button><button class="tab" data-do="remove">移除</button></div>
    <div ${sound.url?'':'hidden'}>
    <h3>音频起点</h3>
    <div class="row">${[['zero','整场开场'],['part','本段开头'],['now','当前位置']].map(([k,t])=>`<button class="tab ${anchor===k?'chosen':''}" data-anchor="${k}">${t}</button>`).join('')}</div>
    <p>舞台时间 ${clock(time,true)}。音频仅在本次运行中使用，可在载入后重新对齐。</p></div>
    <h3>舞台进度</h3><div class="row"><button class="tab" data-do="restart">${icon('repeat')} 从开场进入</button></div>`
  if(kind==='settings')$('#file').textContent=sound.url?audioName+'　起点 '+clock(sound.start,true):complete?'跟随素材包。移除单独导入的音频后恢复演出录音。':'默认静音。请只导入你有权使用的音频，文件仅在本机播放。'
  if(kind==='settings'&&city){
    const source=info.querySelector('#localSource')
    while(source.nextElementSibling)source.nextElementSibling.remove()
    source.outerHTML=`<p>洛城使用独立时间轴，返回赣州后恢复本地音频。</p>
      <div class="row"><button class="tab" data-do="luo">重看洛城</button><button class="tab" data-do="back-main">回到赣州</button></div>`
  }
  if(kind==='finish')info.innerHTML=city?`
    <h3>洛阳站　·　洛城</h3><p>赣州正片保留在 ${clock(returnTime,true)}　${locate(returnTime).name}</p>
    <div class="row"><button class="tab chosen" data-do="back-main">回到赣州</button><button class="tab" data-do="luo">重看洛城</button><button class="tab" data-do="home">返回首页</button></div>`:`
    <h3>赣州站　·　第 100 场</h3><p>舞台时间已到 ${clock(total,true)}。</p>
    <div class="row"><button class="tab chosen" data-do="restart">重新开始</button><button class="tab" data-do="home">返回首页</button></div>`
  if(kind==='help'&&mobile)info.innerHTML='<h3>横屏看现场</h3><p>单指滑动环看，双指捏合调远近。自动绕场时上下滑动调高度。点「沉浸」隐藏界面，轻点画面恢复。</p><h3>场馆漫步</h3><p>左手移动摇杆，右手转视角。推到摇杆边缘可以跑步。自由移动时双指上下滑动升降。</p><h3>本机素材</h3><p>点首页「导入资源包」选择配套 ZIP，应用关闭后需重新选择。也可以在设置中临时加入本地文件。建议先在流畅画质下体验。演出有强光和频闪，可在设置中开启降低频闪。</p>'
  if(kind==='help'||kind==='finish')info.insertAdjacentHTML('beforeend',credits)
  info.scrollTop=0
}

function command(name){
  switch(name){
    case 'pack':releaseLook();held.clear();packPanel.show();break
    case 'stick':
      releaseLook();held.clear();stage.brake();drag=null;stage.aim()
      stick.toggle();break
    case 'suggest':case 'support':case 'creator':
      releaseLook()
      held.clear();stage.brake();drag=null;stage.aim();notice('')
      showAuthor(name);break
    case 'min':case 'full':case 'exit':window.concert.send(name);break
    case 'help':case 'settings':case 'seat':case 'list':openSheet(name);break
    case 'chapters':$('#chapters').scrollIntoView({block:'start'});break
    case 'dismiss':ended?toHome():dismiss();break
    case 'enter':enter();break
    case 'filmHome':case 'filmRestart':
      enter(name==='filmRestart'?0:time);command('film');break
    case 'restart':switchCity(false);enter(0);break
    case 'luo':playCity();break
    case 'aerial':playCity(235);setDirector(true);break
    case 'back-main':mainShow(returnTime);break
    case 'home':toHome();break
    case 'pause':setRun(!running);break
    case 'hide':immersive();break
    case 'mainScreens':case 'towerScreens':
      setScreens(name,!stage[name])
      save(name,+stage[name])
      notice((name==='mainScreens'?'主屏':'四座竖屏')+(stage[name]?' · 视频已开启':' · 实时舞美'))
      break
    case 'confirmSeat':{
      preferred=picker.selection;save('ganzhouSeat',seatKey(preferred))
      if(home)enter()
      else{dismiss();setSeat(preferred,true)}
      break
    }
    case 'insideSeat':case 'insideDirector':
      dismiss();setSeat(preferred,true)
      if(name==='insideDirector')setDirector(true,false)
      break
    case 'returnSeat':setSeat(preferred,true);break
    case 'studio':{
      releaseLook();held.clear();drag=null;stage.brake();stage.aim()
      const on=!studio.isOpen()
      if(on){immersive(false);consoleVisible(false)}
      studio.open(on);notice('')
      break
    }
    case 'cinemaList':
      openSheet('list')
      $('#cinemaList').scrollIntoView({block:'start'})
      break
    case 'brake':held.clear();stage.brake();break
    case 'walk':case 'singer':case 'audience':{
      if(name==='walk'?walking():name==='singer'?singing():inAudience())command('returnSeat')
      else enterFirstPerson(name)
      break
    }
    case 'stepBob':stepBob=!stepBob;save('stepBob',+stepBob);personLabel();break
    case 'showHand':stage.showHand=!stage.showHand;save('walkHand',+stage.showHand);personLabel();break
    case 'map':mapOn=!mapOn;save('walkMap',+mapOn);personLabel();break
    case 'faceFront':command('recenter');break
    case 'lookPerson':toggleLook();break
    case 'cheer':
      if(inAudience()||walking()){stage.cheer(time);if(!running)notice('继续播放后，邻座会一起挥灯')}
      break
    case 'drone':{
      if(firstPerson())releaseLook()
      const on=!flying()||!stage.drone,fromFigure=stage.following
      held.clear()
      stage.follow(false);manualView();stage.fly(fromFigure,on)
      travelStamp=performance.now();seatLabel()
      notice(on?'无人机　·　WASD 移动　·　Q / E 升降　·　Shift + V 切换精确移动':'已切回精确移动',3100)
      break
    }
    case 'fly':{
      if(firstPerson())releaseLook()
      const fromFigure=stage.following
      if(flying()){command('returnSeat');break}
      held.clear()
      stage.follow(false)
      manualView();stage.fly(fromFigure);travelStamp=performance.now();seatLabel()
      notice('WASD 移动　·　Q / E 升降　·　中键点选看向目标　·　Alt 拖动绕看　·　Shift + 滚轮推拉　·　F 回座',4400)
      break
    }
    case 'flightPath':level=!level;updateFlight();break
    case 'flightDrag':grab=!grab;updateFlight();break
    case 'flightGuard':
      guard=!guard;updateFlight()
      notice(guard?'镜头避障已开启':'镜头可穿过建筑　·　F3 恢复避障',2300)
      break
    case 'mouseLook':toggleLook();break
    case 'restoreLens':stage.restoreLens();travelStamp=performance.now();break
    case 'recenter':stage.recenter();travelStamp=performance.now();break
    case 'lamp':setSeat(lampCamera,true);break
    case 'explore':
      // Resolve the selected seat before inheriting a lens. Otherwise
      // lookAround() can still capture the previous title-screen camera.
      enter();paint(0,true);command('fly');break
    case 'film':
      setDirector(true,arenaDirector,!cinema||stage.following)
      notice(cinema?'电影导播　·　G 选看长镜头　·　F 接管　·　N 退出':arenaDirector?'场内外联动':'场内导播',2500)
      break
    case 'director':case 'arenaDirector':
      if(name==='arenaDirector')setDirector(true,cinema||!directing||stage.following||!arenaDirector)
      else setDirector(stage.following||!directing)
      notice(directing?(arenaDirector?'场内外联动':'场内导播')+'　·　Shift + N 切换　·　N 退出':'已恢复原视角')
      break
    case 'beatZoom':
      if(directing){beatZoom=!beatZoom;save('beatZoom',+beatZoom)}
      else{orbitZoom=!orbitZoom;save('orbitZoom',+orbitZoom)}
      zoomFeedback()
      break
    case 'reverse':
      setMotion(speed,-direction);save('orbitDirection',direction)
      break
    case 'tour':case 'outdoor':{
      studio.stop()
      held.clear()
      const inAir=watchingOutside()
      const resume=name==='tour'&&!roaming&&!stage.following&&(flying()||inAir||cinema||stage.hasViewPose)
      const outside=name==='outdoor'?!inAir:resume&&inAir
      if(directing&&!stage.following)stage.takeLens()
      directing=cinema=false
      roaming=name==='outdoor'||stage.following||!roaming
      stage.follow(false);stage.tour(roaming,outside,resume);free=!roaming;seatLabel()
      if(roaming)notice(orbitHint,2000)
      break
    }
    case 'orbitAuto':stage.tourControl('hold');break
    case 'desk':
      releaseLook()
      if(home)enter()
      immersive(false);consoleVisible(board.hidden);break
    case 'auto':desk.clear();stage.aim();notice('已恢复自动编排');break
    case 'next':case 'prev':{
      if(city){
        const start=name==='next'?chapters.find(([s])=>s>time):chapters.findLast(([s])=>s<time-1)
        moveTo(start?.[0]??0);break
      }
      const track=tracks[id+(name==='next'?1:-1)]
      if(track)moveTo(track.start)
      break
    }
    case 'radio':if(live.fault){live.stop();break}openSheet('settings');break
    case 'screen-load':$('#screen-files').click();break
    case 'screen-rescan':readScreenFolder();break
    case 'screen-clear':
      stage.screens.clear()
      $('[data-do="screen-clear"]').hidden=true
      $('#screen-status').textContent='临时视频已移除，文件夹内的视频仍可播放。'
      break
    case 'load':$('#audio').click();break
    case 'remove':sound.clear();audioName='';panel='';openSheet('settings');break
  }
}
document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)))
$('#manual').innerHTML=commands.map((name,i)=>`<button data-op="${i}"><kbd>${labels[i]}</kbd>${name}<i></i></button>`).join('')
const ops=[...document.querySelectorAll('[data-op]')]
timeline()
document.addEventListener('click',e=>{
  if(e.target===sheet){command('dismiss');return}
  const el=e.target.closest('button')
  if(!el)return
  if(e.detail!==0||!['creator','suggest','support','pack'].includes(el.dataset.do))el.blur()
  const d=el.dataset
  if(d.corner!=null&&walking()){
    const corner=d.corner==='floor'?undefined:Number(d.corner)
    held.clear();drag=null;stage.aim();stage.onFoot(corner)
    travelStamp=performance.now()
    notice(corner==null?'回到内场通道　·　按住 Shift 跑步':corners[corner].name+'看台　·　沿扶手上下楼，中层可绕场　·　Y 面向舞台',2800)
    return
  }
  if(d.rate!=null){changeRate(+d.rate);return}
  if(d.viewpoint){stage.tourControl('viewpoint',d.viewpoint);return}
  if(d.skySeat){skySeat(d.skySeat);return}
  if(d.section&&panel==='list'){
    const group=document.getElementById(d.section)
    group.scrollIntoView({block:'start'})
    if(!e.detail)(group.querySelector('input[type=search],button')??group.nextElementSibling)?.focus({preventScroll:true})
    return
  }
  if(d.do)command(d.do)
  if(d.release)desk.release(d.release)
  if(d.pattern!=null)desk.pattern=+d.pattern
  if(d.watch!=null){
    mainShow(seals[+d.watch].start)
    setDirector(true);setRun(true)
  }
  if(d.seal!=null){
    const {at,pose}=chapterViews[+d.seal]
    mainShow(at);setSeat(0,true)
    if(+d.seal<seals.length)setRun(false)
    stage.frameShot(pose);manualView()
  }
  if(d.overture!=null)playOpening(+d.overture)
  if(d.cinema!=null){
    const {id:part,start}=cinemaViews[+d.cinema]
    if(part===37)playCity(start)
    else mainShow(tracks[part].start+start)
    setSeat(preferred,true);setDirector(true,arenaDirector,true);setRun(true)
    return
  }
  if(d.outsideMode){showOutsideChoices(d.outsideMode==='linked');return}
  if(d.outside!=null){
    const [id,s,,,viewpoint,accent]=(linkedMenu?linkedViews:outsideViews)[+d.outside]
    if(id===37)playCity(s)
    else mainShow(tracks[id].start+s)
    setSeat(preferred,true)
    if(linkedMenu)setDirector(true,true)
    else{
      command('outdoor')
      if(viewpoint)stage.tourControl('viewpoint',viewpoint,{lead:(accent??s)-s})
    }
    setRun(true)
    return
  }
  if(d.concertView!=null||d.airView!=null||d.castView!=null){
    const [id,t]=d.castView!=null?castViews[+d.castView]:d.airView!=null?airViews[+d.airView]:concertViews[+d.concertView]
    let start=t
    if(d.castView!=null&&id===19){
      // Leave any temporary portrait override before choosing a change.
      stage.follow(false)
      const close=stage.towerScreens&&stage.screens.wardrobeClose(id,duneChange(true))
      start+=duneChange(close)-duneChange(false)
    }
    mainShow(tracks[id].start+start)
    setSeat(preferred,true)
    setDirector(true)
    setRun(true)
  }
  if(d.athena!=null)playView(10,athenaViews,+d.athena)
  if(d.winter!=null)playView(21,snowViews,+d.winter)
  if(d.prelude!=null)playView(17,preludeViews,+d.prelude)
  if(d.cage!=null)playView(12,cageViews,+d.cage)
  if(d.yiwai!=null||d.tianwai!=null||d.yexin!=null){
    const [part,view]=d.yexin!=null?[2,yexinViews[+d.yexin]]:
      d.tianwai!=null?[32,tianwaiViews[+d.tianwai]]:[31,yiwaiViews[+d.yiwai]]
    const [t,,pose]=view
    mainShow(tracks[part].start+t)
    if(pose){setSeat(2,true);stage.frameShot(pose);manualView()}
  }
  if(d.portrait!=null){
    const [i,t,,angle,radius,shift,subject]=portraits[+d.portrait]
    if(i===37){
      const play=home||ended||running
      switchCity(true)
      enter(t,play)
    }else mainShow(tracks[i].start+t)
    follow(true,angle,radius,shift,subject)
    stage.screens.orangeTake=subject==='orange'
  }
  if(d.moment!=null){
    const [i,t,cam,,pose]=allHighlights[+d.moment]
    mainShow(tracks[i].start+t)
    if(cam!==null)setSeat(cam,!!pose)
    if(pose){stage.frameShot(diamondViews[pose]);manualView()}
  }
  if(d.part!=null)mainShow(tracks[+d.part].start)
  if(d.city!=null)playCity(chapters[+d.city][0])
  if(d.luoShot!=null){playCity(+d.luoShot);setDirector(true)}
  if(d.op!=null)action(+d.op)
  if(d.anchor){
    anchor=d.anchor
    if(sound.url){
      sound.start=audioStart()
      $('#file').textContent=audioName+'　起点 '+clock(sound.start,true)
    }
    info.querySelectorAll('[data-anchor]').forEach(b=>b.classList.toggle('chosen',el===b))
  }
  if(d.eaves!=null){
    eaves=!!Number(d.eaves);stage.eaves(eaves);save('eaves',+eaves)
    info.querySelectorAll('[data-eaves]').forEach(b=>b.classList.toggle('chosen',el===b))
  }
  if(d.yexinFeed!=null){
    stage.screens.yexinClose=d.yexinFeed==='1'
    save('yexinClose',+stage.screens.yexinClose)
    info.querySelectorAll('[data-yexin-feed]').forEach(b=>{
      b.classList.toggle('chosen',el===b)
      b.setAttribute('aria-pressed',String(el===b))
    })
  }
  if(d.athenaFeed!=null){
    stage.screens.athenaClose=d.athenaFeed==='1'
    save('athenaClose',+stage.screens.athenaClose)
    info.querySelectorAll('[data-athena-feed]').forEach(b=>{
      b.classList.toggle('chosen',el===b)
      b.setAttribute('aria-pressed',String(el===b))
    })
  }
  if(d.lightMode!=null){
    lightMode=+d.lightMode
    save('lightMode',lightMode)
    info.querySelectorAll('[data-light-mode]').forEach(b=>{
      b.classList.toggle('chosen',b===el)
      b.setAttribute('aria-pressed',String(b===el))
    })
    $('#lightNote').textContent=lightNotes[lightMode]
  }
  if(d.reduceFlash!=null){
    reduceFlash=!reduceFlash
    save('reduceFlash',+reduceFlash)
    el.classList.toggle('chosen',reduceFlash)
    el.setAttribute('aria-pressed',String(reduceFlash))
    el.textContent='降低频闪　'+(reduceFlash?'开':'关')
  }
  if(d.quality){
    quality=+d.quality;stage.resize(quality);save('quality',quality)
    info.querySelectorAll('[data-quality]').forEach(b=>b.classList.toggle('chosen',el===b))
    $('#res').textContent='实时渲染　'+stage.resolution
  }
})
function audioStart(){return anchor==='zero'?0:anchor==='part'?locate(time).start:time}
$('#screen-files').onchange=e=>{
  const files=e.target.files
  if(!files.length)return
  const added=stage.screens.add(files),ignored=files.length-added
  e.target.value=''
  if(panel!=='settings')return
  $('[data-do="screen-clear"]').hidden=!stage.screens.size
  $('#screen-status').textContent='已选 '+stage.screens.size+' 条，仅本次运行有效。'+
    (ignored?ignored+' 个文件名或时间不匹配，请查看命名说明。':'')
}
$('#audio').onchange=e=>{
  const file=e.target.files[0]
  if(!file)return
  e.target.value=''
  audioName=file.name
  sound.load(file,audioStart())
  panel='';openSheet('settings')
}
info.oninput=({target})=>{
  if(target.id==='cinemaSearch'){filterCinema(target.value);return}
  if(target.id!=='volume')return
  volume=target.valueAsNumber/100
  $('#gain').textContent=target.value+'%'
  target.style.setProperty('--n',pct(volume));save('volume',volume);if(volume)save('prevGain',volume)
}
range.onpointerdown=()=>{scrubbing=true}
range.onlostpointercapture=()=>{scrubbing=false}
range.onpointercancel=()=>{scrubbing=false}
range.oninput=()=>moveTo(range.valueAsNumber)
range.onpointermove=e=>{
  const rect=range.getBoundingClientRect(),ratio=clamp((e.clientX-rect.x)/rect.width)
  const t=ratio*duration()
  preview.hidden=false
  preview.textContent=clock(t,true)+'　'+(city?'洛城 · '+chapters.findLast(([s])=>t>=s)[1]:locate(t).name)
  const offset=preview.getBoundingClientRect().width*.5/rect.width
  preview.style.left=pct(clamp(ratio,offset,1-offset))
}
range.onpointerleave=()=>preview.hidden=true
range.onchange=()=>{scrubbing=false;range.blur();preview.hidden=true}
world.onpointerdown=e=>{
  if(home||panel)return
  if(e.button===0&&studio.pick(e.clientX,e.clientY)){e.preventDefault();return}
  if(mouseLook()||requestingLook){
    if(e.button===2)releaseLook()
    else if(hoverLook&&e.button===0){hoverLook=false;requestLook()}
    return
  }
  if(firstPerson()&&e.button===0&&e.pointerType!=='touch'){
    e.preventDefault()
    requestLook()
    return
  }
  if(e.button===1)e.preventDefault()
  drag={x:e.clientX,y:e.clientY,aim:e.button===2,pan:e.button===1&&flying(),id:e.pointerId}
  world.setPointerCapture(e.pointerId)
  if(e.button===0&&e.altKey&&flying()){
    e.preventDefault()
    held.clear()
    drag.pivot=stage.beginInspect(e.clientX,e.clientY)
  }else if(drag.pan){
    drag.tap=true
    drag.start=e.timeStamp
    stage.beginPan(e.clientX,e.clientY)
  }
  else if(drag.aim)stage.aim(e.clientX,e.clientY)
}
function dragCamera(x,y,left,top){
  if(!roaming&&!stage.following)manualView()
  if(travelling()&&held.size)advanceFlight()
  stage.drag(x,y,false,left,top)
}
world.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId||home||panel)return
  if(drag.aim){stage.aim(e.clientX,e.clientY);return}
  const x=e.clientX-drag.x,y=e.clientY-drag.y
  if(drag.pivot)stage.orbitPick(drag.pivot,x,y)
  else if(drag.pan){
    // Accumulate tiny hand tremors at the click origin. Once it becomes
    // a pan, apply the full drag including the first few pixels.
    if(drag.tap&&x*x+y*y<9)return
    drag.tap=false
    stage.pan(x,y)
  }
  else if(x||y)dragCamera(x,y,drag.x,drag.y)
  drag.x=e.clientX;drag.y=e.clientY
}
world.oncontextmenu=e=>e.preventDefault()
world.onmousedown=e=>{if(mouseLook()&&e.button===2)releaseLook()}
world.onpointerup=world.onpointercancel=world.onlostpointercapture=e=>{
  if(drag?.id!==e.pointerId)return
  if(drag.aim)stage.aim()
  if(e.type==='pointerup'&&drag.tap&&e.button===1&&flying()&&!panel&&!home&&
      e.timeStamp-drag.start<420&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<3){
    travelStamp=performance.now()
    stage.pointAt(drag.x,drag.y)
  }
  drag=null
}
world.onwheel=e=>{
  if(home||panel)return
  e.preventDefault()
  if(drag?.pivot||drag?.pan)return
  if(!roaming&&!stage.following)manualView()
  const unit=e.deltaMode?(e.deltaMode===1?16:world.clientHeight):1
  if(e.shiftKey&&flying()){
    advanceFlight()
    stage.approach(mouseLook()?null:e.clientX,e.clientY,(e.deltaY||e.deltaX)*unit)
    return
  }
  stage.zoom(e.deltaY*unit,mouseLook()?null:e.clientX,e.clientY)
}
world.ondblclick=e=>{if(!home&&!panel&&!mouseLook()&&!firstPerson()&&!e.altKey)immersive()}
window.addEventListener('keydown',e=>{
  if(packPanel.modal.open||$('main').inert)return
  const k=e.code
  if(e.defaultPrevented||e.isComposing)return
  if(e.altKey||e.metaKey)return
  if(k==='F9'&&!e.ctrlKey&&stick.supported&&!creator.open&&panel!=='seat'){
    e.preventDefault();if(!e.repeat)command('stick')
    return
  }
  if(stick.open)return
  if(e.target.id==='cinemaSearch'){
    if(k==='Escape'){
      e.preventDefault()
      if(e.target.value){e.target.value='';filterCinema('')}
      else dismiss()
    }else if(k==='ArrowDown'||(k==='Enter'||k==='NumpadEnter')&&e.target.value.trim()){
      e.preventDefault()
      const first=$('#cinemaResults [data-cinema]')
      if(k==='ArrowDown')first?.focus()
      else if(!e.repeat)first?.click()
    }
    return
  }
  const fineKey=k==='ControlLeft'||k==='ControlRight'
  if((e.ctrlKey||fineKey)&&!(travelling()&&heldKeys.includes(k)&&!home&&!panel&&!creator.open))return
  if(creator.open){
    if(k==='Escape'){e.preventDefault();if(!e.repeat)backFromCreator()}
    return
  }
  if(panel==='seat'){
    if(k==='Escape'||k==='KeyZ'){e.preventDefault();if(!e.repeat)dismiss()}
    else if(k==='F11'&&!e.repeat)command('full')
    else picker.key(e)
    return
  }
  if((k==='Enter'||k==='Space')&&e.target.closest?.('button'))return
  if((e.target===flightSpeed||e.target===turnGain||orbitInputs.includes(e.target))&&/^(Arrow|Home|End|Page)/.test(k))return
  if(!home&&!panel&&heldKeys.includes(k)){
    if(travelling())e.preventDefault()
    if(held.has(k))return
    // Advance to the input edge with the previous keys held. A tap may
    // begin and end within one slow render, especially on a live cut.
    if(travelling())advanceFlight()
    // Seats and orbit controls use a discrete first nudge.
    else if(k.startsWith('Key'))moveCamera(1/60,new Set([k]))
    held.add(k);return
  }
  if(e.repeat&&!k.startsWith('Arrow'))return
  if(k==='F11'){e.preventDefault();command('full');return}
  if(k==='Escape'){
    if(mouseLook()||requestingLook){releaseLook();return}
    if(!panel&&mouseMode()&&performance.now()<lookErrorUntil){lookErrorUntil=0;notice('');return}
    if(panel)command('dismiss')
    else if(studio.cancelPick())return
    else if(studio.isOpen())studio.open(false)
    else if(body.classList.contains('clear'))immersive(false)
    else if(!board.hidden)consoleVisible(false)
    else if(!home)toHome()
    return
  }
  if(ended)return
  if(k==='KeyZ'&&e.shiftKey&&!home&&!panel){command('audience');return}
  if(k==='KeyZ'){command('seat');return}
  if(k==='KeyH'){command('help');return}
  if(k==='KeyG'){command('list');return}
  if(panel)return
  if(k==='F5'||k==='F10'){e.preventDefault();command(k==='F5'?'walk':'singer');return}
  if(home){
    if(k==='KeyC'&&e.shiftKey)command('filmHome')
    else if(k==='Enter')enter()
    return
  }
  if(k==='F4'){e.preventDefault();command('studio');return}
  if(k==='F3'&&(flying()||studio.isOpen()||studio.playing)){e.preventDefault();command('flightGuard');return}
  if(['F6','F7','F8'].includes(k)){e.preventDefault();studio.edit({F6:'save',F7:'add',F8:'play'}[k]);return}
  if(e.shiftKey&&k==='KeyC'){command('film');return}
  if(e.shiftKey&&k==='KeyV'){command('drone');return}
  if(e.shiftKey&&k==='KeyL'&&(inAudience()||walking())){e.preventDefault();command('cheer');return}
  if(k==='KeyB'){command('radio');return}
  if(k==='KeyM'&&e.shiftKey){command('mainScreens');return}
  if(k==='KeyM'){
    volume=volume?0:Number(localStorage.prevGain)||.46;save('volume',volume)
    notice(volume?'已恢复声音':'已静音');return
  }
  if(k==='Space'){e.preventDefault();command('pause');return}
  if(k==='KeyC'){follow(!stage.following);return}
  if(k==='KeyN'){command(e.shiftKey?'arenaDirector':'director');return}
  if(k==='KeyR'){command(e.shiftKey?'outdoor':'tour');return}
  if(e.shiftKey&&k.startsWith('Digit')&&Object.hasOwn(skySeats,k.slice(5))){skySeat(k.slice(5));return}
  if(walking()&&k==='F1'){e.preventDefault();command('map');return}
  if(mouseMode()&&k==='F2'){e.preventDefault();command('mouseLook');return}
  if(mouseMode()&&k==='KeyY'){command(e.shiftKey?'restoreLens':'recenter');return}
  if(flying()){
    if(k==='KeyF'&&e.shiftKey){command('flightPath');return}
    if(k==='BracketLeft'||k==='BracketRight'){
      speedIndex=flightSetting(speedIndex+(k==='BracketLeft'?-1:1));updateFlight();return
    }
  }
  if((directing||roaming)&&!stage.following&&k==='KeyY'){command('beatZoom');return}
  if(roaming&&!stage.following){
    if(k==='Backslash'){command('reverse');return}
    if(k==='BracketLeft'||k==='BracketRight'){
      changeRate(rateStep(speed,k==='BracketLeft'?-1:1))
      return
    }
  }
  if(k==='KeyF'){command('fly');return}
  if(k==='Home'){e.preventDefault();command('returnSeat');return}
  if(k==='KeyT'){command('desk');return}
  if(k==='KeyV'){setSeat(10);return}
  if(k==='KeyU'){setSeat(11);return}
  if(k==='KeyI'){setSeat(12);return}
  if(k==='KeyO'){command('lamp');return}
  if(k==='KeyP'&&e.shiftKey){command('towerScreens');return}
  if(k==='KeyP'){setSeat(towerCamera,true);return}
  if(k==='KeyX'){command('hide');return}
  if(/^Digit[0-9]$/.test(k)){setSeat((Number(k.at(-1))+9)%10);return}
  if(keys.includes(k)){e.preventDefault();action(keys.indexOf(k));return}
  if(k==='ArrowLeft'||k==='ArrowRight'){
    e.preventDefault();moveTo(time+(k==='ArrowRight'?10:-10))
  }
})
window.addEventListener('keyup',e=>{
  if(!held.has(e.code))return
  if(travelling())advanceFlight()
  held.delete(e.code)
})
window.addEventListener('blur',()=>{releaseLook();held.clear();stage.brake();drag=null;stage.aim();saveTime()})
window.addEventListener('beforeunload',saveTime)
window.addEventListener('resize',()=>{
  stage.resize(quality)
  if($('#res'))$('#res').textContent='实时渲染　'+stage.resolution
})
const bars=[...document.querySelectorAll('#radio i')]
function radioLabel(use){
  if(use){
    setText($('#radio span'),live.fault?'录音异常 · 重试':!volume?'已静音':!active()?'现场 · 暂停':live.ready?'演出录音':'载入录音…')
    $('#radio').classList.toggle('fault',live.fault)
    $('#radio').title=live.fault?'按 B 重试':'打开声音设置 · B'
    bars.forEach((el,i)=>el.style.transform='scaleY('+(active()&&volume?(.2+.8*live.meter[i]):.2)+')')
    return
  }
  $('#radio').classList.remove('fault')
  const playing=!city&&sound.url&&volume&&!sound.track.paused
  setText($('#radio span'),!city&&sound.url&&volume?'本地音频':'静音')
  $('#radio').title='打开声音设置 · B'
  bars.forEach(el=>el.style.transform='scaleY('+(playing?.2+.8*energy:.2)+')')
}
function advanceFlight(){
  const now=performance.now()
  const dt=(now-travelStamp)/1000
  travelStamp=now
  if(dt>0&&!home&&!panel&&!creator.open&&!stick.open&&!drag?.pivot&&!drag?.pan)moveCamera(dt,held)
}
function moveCamera(dt,buttons){
  const d=Math.min(dt,.1)*(held.has('ShiftLeft')||held.has('ShiftRight')?2.2:1)
  const axis=(pos,neg)=>Number(buttons.has('Key'+pos))-Number(buttons.has('Key'+neg))
  const pad=mobile&&travelling()?window.concert.pad:null
  const x=pad?.x||axis('D','A'),z=pad?.y||axis('S','W'),y=axis('E','Q')
  if(travelling()){
    const fine=buttons.has('ControlLeft')||buttons.has('ControlRight')
    stage.travel(x,z,y,pad?.run||buttons.has('ShiftLeft')||buttons.has('ShiftRight'),dt,fine,stepBob)
    return
  }
  if(x||z||y){
    if(!stage.following&&(!roaming||x))manualView()
    stage.move(x*d*.79,z*d*33,y*d*18)
  }
}

function paint(dt,snap=false){
  const use=complete&&!home&&!ended&&(city||!sound.url)
  if(!use&&live.id>=0)live.stop()

  if(travelling())advanceFlight()
  else if(!home&&!panel&&!creator.open&&held.size)moveCamera(dt,held)
  if(home&&panel==='seat'){
    scene=desk.frame(time,0)
  }else if(home){
    menuTime+=dt
    // The menu uses the same clock range as the overture but its own look.
    scene=sample(292+17*Math.sin(menuTime*.059),undefined,0,true)
    scene.opening=0;scene.wall=0;scene.flip=.98
    scene.spin=.445+.013*Math.sin(menuTime*.15)
  }else{
    const play=active()&&!scrubbing
    if(use&&!scrubbing)time=Math.min(duration(),live.frame(time,current(),play,volume,play?dt:0))
    else if(scrubbing&&live.id>=0)live.stop()
    else if(play)time=Math.min(duration(),time+dt)
    if(play){
      energy=use?live.effect:city?0:sound.power()
      if(Math.abs(time-lastSave)>4)saveTime()
      if(time>=duration())finish()
    }
    scene=showFrame(time,panel?0:dt,energy)
    if(use){scene.spectrum=live.meter;scene.attack=live.attack}
    drawClock();feedback();radioLabel(use)
  }
  if(stage.camera===lampCamera&&!panel&&!board.hidden&&!body.classList.contains('clear'))scene.consoleInset=.23
  scene.playing=active()&&!scrubbing
  scene.lightMode=lightMode
  scene.reduceFlash=reduceFlash
  scene.preview=home
  scene.director=directing&&!home&&panel!=='seat'
  scene.arenaDirector=arenaDirector
  scene.cinema=cinema
  if(!home&&panel!=='seat')scene.photo=studio.frame(time,city,scene)
  scene.beatZoom=directing?beatZoom:orbitZoom
  view=stage.render(dt,scene,snap);frames++
  if(view.walk||view.singer)personFeedback(view)
  if(stick.active)stick.frame(scene,scene.playing&&!document.hidden&&(!use||live.ready&&!live.fault&&live.id===scene.part.id))
  if(!home&&studio.isOpen())studio.syncLens()
  if(flying()){
    updateOutside()
    setText(currentLens,Math.round(view.fov)+'°')
  }
  if(roaming)orbitFeedback(view.orbit)
  if(view.director){
    setText($('#shotName'),view.cinema?view.cinema+' · '+view.director:view.director)
    updateOutside()
  }
  if(panel==='settings')monitorScreens()
  sound.update(scene,view,active()&&!scrubbing,volume)
}
function frame(){
  const now=performance.now(),dt=clamp((now-stamp)/1000,0,1)
  stamp=now;autoHide(now);paint(dt)
  if(packPanel.modal.open)setTimeout(frame,220)
  else if(test)setTimeout(frame,16)
  else requestAnimationFrame(frame)
}
if(mobile)window.concert.attach({
  async apply(next){
    live.stop()
    sound.clear()
    pack=next
    complete=true
    apronText='歌词'
    setRecordings(pack.audio)
    Object.assign(linesByPart,pack.captions)
    stage.setArt(pack.art)
    if(!home){sound.init();live.init(sound.ctx)}
    await readScreenFolder()
    for(const key of Object.keys(screenButtons))setScreens(key,true)
    $('[data-do=chapters]').textContent='六字与歌词屏'
    $('.showDate').textContent='2026.12.05　·　36 段现场录音　·　3 小时 15 分'
    if(panel)dismiss()
    notice('完整演出素材已载入',2400)
  },
  pinch(d,x,y,dy){
    if(home||panel)return
    if(!roaming&&!stage.following)manualView()
    stage.zoom(d*(roaming?1150:stage.following?800:1500),x,y)
    if(flying()||stage.following||roaming)stage.move(0,0,dy*(stage.following?.055:.1))
  },
  suspend(){
    held.clear();drag=null;stage.brake();saveTime()
    live.audio?.pause();sound.track.pause();$('#encore')?.pause()
    if(running)setRun(false)
  },
  reveal(){immersive(false);wake()},
  endDrag(){drag=null;stage.aim()},
  back(){
    if(creator.open)backFromCreator()
    else if(packPanel.modal.open)$('#packBack').click()
    else if(panel)dismiss()
    else if(studio.isOpen())studio.open(false)
    else if(!board.hidden)consoleVisible(false)
    else if(body.classList.contains('clear'))immersive(false)
    else if(!home)toHome()
    else return false
    return true
  }
})
await loading(90,'正在绘制首帧')
stage.resize(quality);setRun(false);seatLabel();labelHome()
paint(0,true)
await loading(100,'现场已就绪')
stamp=performance.now()
requestAnimationFrame(frame)
