import {focalLength} from './camera-curve.js'
import {flightClearance} from './camera-motion.js'
import {crossesScreens} from './screen-pose.js'
import {limits,kitKey,readKit,defaultPhoto,newReel,cleanName,validPose,copyPoint,compileReel,reelDuration,liftCamera} from './camera-library.js'

const stops=[.7,1,1.4,2,2.8,4,5.6,8,11,16]
const $=selector=>document.querySelector(selector)
const display=(node,value)=>{if(node.textContent!==value)node.textContent=value}
const pressed=(node,on)=>{
  if(node.getAttribute('aria-pressed')!==String(on))node.setAttribute('aria-pressed',String(on))
}
const logScale=(x,a,b)=>a*(b/a)**(x/1000)
const linear=(x,a,b)=>Math.round(1000*Math.log(x/a)/Math.log(b/a))
function range(el,value,readout){
  if(!el.matches(':active')&&Math.abs(el.valueAsNumber-value)>.00001)el.value=value
  if(el.ariaValueText===readout&&el.dataset.pos===el.value)return
  el.ariaValueText=readout
  el.dataset.pos=el.value
  el.style.setProperty('--n',(100*(el.valueAsNumber-el.min)/(el.max-el.min||1))+'%')
  if(el.nextElementSibling?.tagName==='OUTPUT')display(el.nextElementSibling,readout)
}
function element(tag,text,attrs={}){
  const el=document.createElement(tag)
  el.textContent=text
  for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v)
  return el
}
const button=(name,title,op,i)=>element('button',name,{title,'data-kit':op,'data-at':i,'aria-label':title})
const seconds=v=>Number(v.toFixed(2))+' 秒'

export function createStudio({stage,test,notice,status,adopt,adjustLens,command,play}){
  const root=$('#studio'),tabs=$('#studioTabs'),body=$('#studioBody'),trigger=$('#viewTools [data-do=studio]')
  const guide=$('#frameGuide'),focal=$('#focal'),iris=$('#iris'),ev=$('#exposure'),focus=$('#focusRange')
  const height=$('#eyeHeight')
  const mode=$('#modeTools'),info=$('#kitStatus'),title=$('#studioStatus')
  const timeline=$('#reelSeek'),reels=$('#reels'),reelName=$('#reelName'),markName=$('#markName')
  const markList=$('#markList'),keyList=$('#keyList'),lengthLabel=$('#reelDuration')
  const playButton=root.querySelector('[data-kit=play]')
  const presets=[...root.querySelectorAll('[data-mm]')],modes=[...root.querySelectorAll('[data-mode]')]
  const guides=[...root.querySelectorAll('[data-guide]')]
  let photo=defaultPhoto(),irisStop=2,tab='lens',activeMode='',picking=false,kit,clip=null
  let warning=false,confirm=null,expiry,position=0
  try{kit=readKit(test?null:localStorage.getItem(kitKey))}
  catch{kit=readKit();warning=true}
  const current=()=>kit.reels[kit.index]
  const isOpen=()=>!root.hidden
  function message(text){
    if(!isOpen()){notice(text,2600);return}
    display(info,text);info.hidden=!text
  }
  function persist(text=''){
    try{
      if(!test)localStorage.setItem(kitKey,JSON.stringify(kit))
      warning=false
    }catch{warning=true}
    message(warning?'本机存储不可用。此次修改仅在本次打开期间有效。':text)
  }
  function clearConfirm(){
    if(!confirm)return
    clearTimeout(expiry)
    confirm.textContent=confirm.dataset.original
    if(info.textContent===confirm.dataset.prompt)message('')
    confirm=null
  }
  function selectFocus(on){
    picking=on
    document.body.classList.toggle('focus-pick',on)
    pressed($('#pickFocus'),on)
  }
  function guidesOn(){
    guide.hidden=!guide.className.split(' ').some(v=>['thirds','center','scope'].includes(v))
    for(const el of guides)pressed(el,guide.classList.contains(el.dataset.guide))
  }
  function syncPhoto(){
    range(ev,photo.ev,(photo.ev>0?'+':'')+photo.ev.toFixed(1)+' EV')
    pressed($('#defocus'),photo.iris>0)
    pressed($('#autoFocus'),photo.focus===0&&photo.iris>0)
    $('#apertureControls').hidden=!photo.iris
    if(photo.iris){
      irisStop=stops.reduce((j,v,i)=>Math.abs(photo.iris-v)<Math.abs(photo.iris-stops[j])?i:j,irisStop)
      range(iris,irisStop,'f/'+Number(photo.iris.toFixed(2)))
      const readout=photo.autoMix?'移焦中':photo.focus?Number(photo.focus.toFixed(2))+' m':'自动'
      range(focus,photo.focus?linear(photo.focus,.24,600):0,readout)
    }
    guidesOn()
  }
  function syncMode(){
    if(!isOpen())return
    const name=status().mode
    if(!clip)display(title,name)
    if(activeMode===name)return
    activeMode=name
    height.disabled=name==='场馆漫步'||name==='薛之谦视角'
    for(const el of modes)pressed(el,name===el.textContent)
    mode.replaceChildren()
    if(name==='观众视角'||name==='场馆漫步'){
      const cheer=element('button','和邻座挥灯　⇧ L',{'data-mode':'cheer'})
      mode.append(cheer)
    }else if(name==='薛之谦视角'){
      mode.append(element('button','回到主唱朝向　·　Y',{'data-mode':'faceFront'}))
    }else if(name==='电影导播'){
      mode.append(element('button','选看穿越、摇臂和长焦片段',{'data-mode':'cinemaList'}))
    }else if(name==='无人机'){
      mode.append(element('button','立即悬停　·　按住 Ctrl 慢移',{'data-mode':'brake'}))
    }
  }
  function syncLens(){
    if(!isOpen()||tab!=='lens')return
    const pose=stage.capture(),mm=focalLength(pose[6])
    range(height,linear(Math.max(.48,pose[1]),.48,260),Number(pose[1].toFixed(2))+' m')
    range(focal,linear(mm,8,400),Number(mm.toFixed(mm<100?1:0))+' mm')
    for(const el of presets)pressed(el,Math.abs(+el.dataset.mm-mm)<.05)
  }
  function syncDuration(){
    const length=reelDuration(current().keys)
    position=Math.max(0,Math.min(position,length))
    display(lengthLabel,position?Number(position.toFixed(2))+' / '+seconds(length):seconds(length))
    timeline.max=length||1
    timeline.disabled=playButton.disabled=!length
    range(timeline,position,position?seconds(position):'起点')
    display(playButton,clip?'停止 · F8':'播放 · F8')
  }
  function drawLists(){
    clearConfirm()
    markList.replaceChildren()
    for(const [i,m] of kit.marks.entries()){
      const row=element('div','',{class:'kitMark'})
      const recall=button(m.name,'取景 · '+m.name,'recall',i)
      recall.append(element('small',Math.round(focalLength(m.pose[6]))+' mm · '+m.pose[1].toFixed(1)+' m 高'))
      row.append(recall,button('入轨','加入「'+current().name+'」','append',i),
        button('改名','修改机位名称','rename',i),button('×','删除机位','remove',i))
      markList.append(row)
    }
    if(!kit.marks.length)markList.append(element('p','选择一个喜欢的角度，按 F6 收藏。'))
    reels.replaceChildren()
    kit.reels.forEach((r,i)=>reels.append(element('option',r.name,{value:i})))
    reels.value=String(kit.index)
    reelName.value=current().name
    keyList.replaceChildren()
    const keys=current().keys
    for(const [i,m] of keys.entries()){
      const row=element('div','',{class:'kitKey'})
      const top=element('div','',{class:'studioRow'})
      const name=button((i+1)+'　'+m.name,'查看第 '+(i+1)+' 帧','visit',i)
      const up=button('↑','上移一帧','up',i),down=button('↓','下移一帧','down',i)
      up.disabled=i===0;down.disabled=i===keys.length-1
      top.append(name,up,down,button('×','删除这一帧','delete',i))
      const line=element('div','',{class:'studioRow'})
      line.append(button('替换','用当前取景替换这一帧','replace',i))
      if(i){
        const length=element('input','',{type:'number',min:'.5',max:'120',step:'.1',value:m.seconds,
          'data-seconds':i,'aria-label':'到达第 '+(i+1)+' 帧的秒数'})
        const type=button(m.cut?'切镜':'平滑',m.cut?'停留后切镜，点击改为平滑移动':'平滑移动，点击改为停留后切镜','cut',i)
        pressed(type,m.cut)
        line.append(type,length,element('span','秒'))
      }else line.append(element('span','起点'))
      row.append(top,line)
      keyList.append(row)
    }
    syncDuration()
  }
  function select(tabName){
    clearConfirm()
    selectFocus(false)
    tab=tabName
    for(const el of tabs.children)pressed(el,el.dataset.tab===tab)
    for(const page of body.children)page.hidden=page.dataset.page!==tab
    body.scrollTop=0
    syncMode();syncLens();syncPhoto()
    if(tab!=='lens')drawLists()
    message(warning?'本机存储不可用，修改可能无法保留。':'')
  }
  function open(on){
    if(!on){
      if(root.contains(document.activeElement))document.activeElement.blur()
      selectFocus(false);clearConfirm()
    }
    root.hidden=!on
    trigger.setAttribute('aria-expanded',String(on))
    if(on)select(tab)
  }
  function stop(){
    if(!clip)return
    clip=null
    syncDuration();syncPhoto();syncMode()
  }
  function applyPoint(m){
    stop();selectFocus(false)
    adopt(m.pose)
    photo={...m.photo}
    syncPhoto();syncLens()
  }
  function point(name){
    const pose=stage.capture()
    if(!validPose(pose)){message('这个角度超出可保存范围，请换个角度。');return null}
    return {pose,photo:{...photo},name:cleanName(name,status().song),seconds:6,cut:false}
  }
  function check(){
    const keys=current().keys
    if(keys.length<2){message('请先加入至少两帧。');return}
    const path=compileReel(keys)
    const {guard,scene}=status()
    if(guard){
      if(crossesScreens(keys[0].pose,keys[0].pose,scene)){
        message('起点被活动主屏挡住，请调整第一帧，或等屏幕移开后播放。')
        return
      }
      const i=path.obstruction()
      if(i!==null&&flightClearance(...keys[i].pose)<0){
        message('第 '+(i+1)+' 帧位于场馆结构内，请移动镜头并替换这一帧。')
        return
      }
      if(i!==null){message('第 '+i+' 至 '+(i+1)+' 帧会穿过场馆结构，请加一帧绕开，或将第 '+(i+1)+' 帧改为切镜。');return}
    }
    return path
  }
  function togglePlay(){
    if(clip){stop();message('已停在当前画面。');return}
    const path=check()
    if(!path)return
    const {time,city}=status()
    applyPoint(path.sample(0))
    position=0
    clip={path,start:time,city,previous:stage.capture(),jump:false}
    syncDuration()
    play()
    message('跟随演出进度。空格暂停，F8 停止，拖动画面接管。')
  }
  function frame(time,city,scene){
    if(clip){
      const t=time-clip.start
      if(clip.city!==city||t<-.01)stop()
      else{
        const {path}=clip
        const next=Math.max(0,Math.min(Math.round(t*1e8)/1e8,path.duration))
        const m=path.sample(next)
        const from=!clip.jump&&path.continuous(position,next)?clip.previous:m.pose
        clip.jump=false
        if(status().guard&&(flightClearance(...m.pose)<0||crossesScreens(from,m.pose,scene))){
          stop();message('镜头接近场馆结构或主屏，运镜已停。请调整机位或改为切镜。')
          return photo
        }
        position=next
        clip.previous=m.pose
        stage.holdPose(m.pose);photo=m.photo
        if(isOpen()){
          const elapsed=seconds(position)
          display(title,'运镜　'+elapsed)
          range(timeline,position,elapsed)
          if(tab==='reel')display(lengthLabel,Number(position.toFixed(2))+' / '+seconds(path.duration))
          if(tab==='lens')syncPhoto()
        }
        if(position>=path.duration){stop();message('轨迹播放完毕，已停在末帧。')}
      }
    }
    return photo
  }
  function edit(op,i,el){
    if(el!==confirm)clearConfirm()
    if(op==='play'){togglePlay();return}
    const keys=current().keys
    if(op==='save'){
      if(kit.marks.length>=limits.marks){message('已收藏 64 个机位，请先移除一个。');return}
      const mark=point(markName.value)
      if(!mark)return
      markName.value=''
      kit.marks.unshift(mark)
      drawLists()
      persist('已收藏「'+mark.name+'」')
      return
    }
    if(op==='recall'||op==='visit'){
      applyPoint(op==='recall'?kit.marks[i]:keys[i])
      if(op==='visit'){position=reelDuration(keys.slice(0,i+1));syncDuration()}
      message('已取景，按 F 可从这里自由移动。');return
    }
    if(op==='rename'){
      const input=element('input','',{type:'text',maxlength:24,'aria-label':'修改机位名称'})
      input.value=kit.marks[i].name
      const parent=el.parentElement,old=parent.firstElementChild
      old.replaceWith(input)
      input.onblur=()=>{
        if(!input.isConnected)return
        const name=cleanName(input.value,kit.marks[i].name)
        kit.marks[i].name=name
        old.firstChild.nodeValue=name
        old.title='取景 · '+name;old.setAttribute('aria-label',old.title)
        input.replaceWith(old);persist()
      }
      input.onkeydown=e=>{
        if(e.isComposing)return
        if(e.code==='Escape')input.value=kit.marks[i].name
        if(e.code==='Escape'||e.code==='Enter'){e.stopPropagation();e.preventDefault();input.blur()}
      }
      input.focus();input.select();return
    }
    if(['erase','remove','delete','replace'].includes(op)&&el){
      if(confirm!==el||Date.now()>+el.dataset.until){
        clearConfirm()
        confirm=el
        el.dataset.original=el.textContent
        el.dataset.until=Date.now()+4500
        el.dataset.prompt=op==='replace'?'再次点击，用当前取景替换。':'再次点击确认删除。'
        el.textContent='确认'
        expiry=setTimeout(clearConfirm,4500)
        message(el.dataset.prompt)
        return
      }
      clearConfirm()
    }
    if(op!=='remove')stop()
    let text=''
    switch(op){
      case 'remove':kit.marks.splice(i,1);break
      case 'new':
        if(kit.reels.length>=limits.reels){message('最多保存 12 条轨迹。');return}
        kit.reels.push(newReel(kit.reels.length+1));kit.index=kit.reels.length-1
        break
      case 'erase':
        kit.reels.splice(kit.index,1)
        if(!kit.reels.length)kit.reels.push(newReel())
        kit.index=Math.min(kit.index,kit.reels.length-1)
        break
      case 'add':case 'append':{
        if(keys.length>=limits.keys){message('每条轨迹最多 48 帧。');return}
        const key=op==='append'?copyPoint(kit.marks[i]):point()
        if(!key)return
        keys.push(key)
        text='已加入「'+current().name+'」第 '+keys.length+' 帧'
        break
      }
      case 'replace':{
        const key=point()
        if(!key)return
        keys[i]={...key,seconds:keys[i].seconds,cut:keys[i].cut}
        text='已替换第 '+(i+1)+' 帧'
        break
      }
      case 'delete':keys.splice(i,1);break
      case 'up':case 'down':{
        const j=op==='up'?i-1:i+1
        if(!keys[j])return
        const before=keys[i];keys[i]=keys[j];keys[j]=before
        break
      }
      case 'cut':keys[i].cut=!keys[i].cut;break
      default:return
    }
    if(op!=='remove')position=0
    drawLists()
    if(op==='add'&&tab==='reel')body.scrollTop=body.scrollHeight
    persist(text)
  }
  function useLens(mm){
    stop()
    adjustLens(mm);syncLens()
    message('')
  }
  function setDepth(on){
    stop()
    delete photo.blurMix
    photo.iris=on?stops[irisStop]:0
    if(!on)selectFocus(false)
    syncPhoto()
  }
  root.addEventListener('click',e=>{
    const el=e.target.closest('button')
    if(!el||el.dataset.do)return
    e.stopPropagation()
    if(e.detail)el.blur()
    const d=el.dataset
    if(d.tab){select(d.tab);return}
    if(d.mode){selectFocus(false);command(d.mode);syncMode();return}
    if(d.mm){useLens(+d.mm);return}
    if(d.kit){edit(d.kit,+d.at,el);return}
    if(d.guide){guide.classList.toggle(d.guide);guidesOn();return}
    if(el.id==='defocus')setDepth(!photo.iris)
    if(el.id==='autoFocus'){selectFocus(false);delete photo.autoMix;photo.focus=0;setDepth(true);message('自动跟随画面中央的深度。')}
    if(el.id==='pickFocus'){
      selectFocus(!picking)
      message(picking?'点击画面，锁定焦点。Esc 取消。':'')
    }
    if(el.id==='resetLens'){
      selectFocus(false);guide.className='live';photo=defaultPhoto();irisStop=2
      useLens(focalLength(52));syncPhoto()
    }
  })
  root.addEventListener('focusin',e=>{
    if(e.target.matches('input,select'))command('brake')
  })
  root.addEventListener('keydown',e=>{
    if(e.isComposing||e.code==='Process'){e.stopPropagation();return}
    if(!e.target.matches('input,select'))return
    if(e.target.type==='range'&&!/^(Arrow|Home|End|Page)/.test(e.code))return
    e.stopPropagation()
    if(e.code==='Escape'){e.preventDefault();e.target.blur();return}
    if(e.code==='Enter'||e.code==='NumpadEnter'){
      e.preventDefault();e.target.blur()
      if(e.target===markName)edit('save')
    }
  })
  root.addEventListener('change',e=>{
    const el=e.target
    if(el.dataset.seconds!=null){
      stop()
      const key=current().keys[+el.dataset.seconds]
      const n=el.valueAsNumber
      if(Number.isFinite(n))key.seconds=Math.min(120,Math.max(.5,Math.round(n*10)/10))
      el.value=key.seconds
      position=0;syncDuration();persist()
    }
    if(el===reels){
      stop();position=0;kit.index=+reels.value;drawLists();persist();reels.blur()
    }
    if(el===reelName){
      current().name=cleanName(reelName.value,current().name)
      reelName.value=reels.selectedOptions[0].textContent=current().name
      persist()
    }
    if(el.type==='range')el.blur()
  })
  focal.oninput=()=>useLens(logScale(focal.valueAsNumber,8,400))
  height.oninput=()=>{
    stop();selectFocus(false)
    const {guard,scene}=status()
    const y=logScale(height.valueAsNumber,.48,260)
    const next=liftCamera(stage.capture(),y,guard,scene)
    adopt(next);syncLens()
    message(Math.abs(next[1]-y)>.01?'已到达舞台或场馆边缘。可按 F 换位置后继续升降。':'')
  }
  ev.oninput=()=>{stop();photo.ev=ev.valueAsNumber;syncPhoto()}
  iris.oninput=()=>{stop();irisStop=iris.valueAsNumber;setDepth(true)}
  focus.oninput=()=>{stop();selectFocus(false);delete photo.autoMix;photo.focus=logScale(focus.valueAsNumber,.24,600);syncPhoto()}
  timeline.oninput=()=>{
    const t=timeline.valueAsNumber
    const keys=current().keys
    if(keys.length<2)return
    applyPoint(compileReel(keys).sample(t))
    position=t;syncDuration();message('轨迹位置　'+seconds(t)+'　·　演出进度不变')
  }
  return {
    open,isOpen,syncMode,syncLens,stop,frame,edit,
    seek(){if(clip)clip.jump=true},
    get playing(){return !!clip},
    cancelPick(){if(!picking)return false;selectFocus(false);message('');return true},
    pick(x,y){
      if(!picking)return false
      selectFocus(false)
      delete photo.autoMix
      photo.focus=stage.focusAt(x,y)
      setDepth(true)
      message('焦点距离约 '+Number(photo.focus.toFixed(2))+' 米。')
      return true
    },
    home(){
      stop();open(false)
      photo=defaultPhoto();guide.className='live';guidesOn()
    }
  }
}
