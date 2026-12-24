import {cameras,cameraKeys,prices,defaultSeat,sections,closed,sectionOf,atPrice,adjacent,point} from './seating.js'
import {clock,locate} from './show.js'
import {towers} from './layout.js'

function path({inner,outer,a,b,cx,cy,w,h}){
  if(w)return `M${cx-w/2} ${cy-h/2}h${w}v${h}h-${w}Z`
  return `M${point(outer,a)} A${outer} 0 0 0 ${point(outer,b)} L${point(inner,b)} A${inner} 0 0 1 ${point(inner,a)}Z`
}
// Print one label per block. Move it to the selected price when split.
const labels=new Map()
for(const area of sections){
  if(!labels.has(area.code)||!area.isFloor)labels.set(area.code,area.id)
}
const ticket=area=>`${area.name} ${area.code} 区 · ${area.part} · ¥${area.price}`
function sector(area){
  const {id,code,price,shape,level}=area
  const {cx,cy}=shape
  const kind=level<2?'floor':level===6?'upper':'lower'
  return `<g data-seat="${id}" data-price="${price}" data-code="${code}" class="${kind}" role="button" tabindex="-1" aria-label="${ticket(area)}">
    <path d="${path(shape)}"/><text x="${cx}" y="${cy}">${code}</text></g>`
}
function venueMap(){
  const restricted=closed.map(s=>`<g class="${s.control?'control':'restricted'}"><path d="${path(s)}"/>
    <text x="${s.cx}" y="${s.cy}">${s.label}</text></g>`)
  // Use the gaps in the ticket diagram, with the same handedness as the 3D towers.
  const screens=towers.map(({sx,sz,yaw})=>`<g transform="translate(${260*sx} ${115*sz}) rotate(${-yaw*180/Math.PI})">
    <title>双面竖屏</title><rect x="-31" y="-8" width="62" height="16" rx="2"/>
    <path d="M-29 -7h58M-29 7h58"/></g>`)
  return `<svg viewBox="-610 -425 1220 850" role="group" aria-label="赣州站票区图，方向键切换区域">
    <defs><pattern id="blocked" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
      <rect width="13" height="13" fill="#29282d"/><path d="M2 0v13" stroke="#4e4b51" stroke-width="4"/></pattern></defs>
    ${restricted.join('')}${sections.map(sector).join('')}
    <g class="mapStage"><g class="mapTowers">${screens.join('')}</g>
    <rect x="-212" y="-74" width="424" height="148" rx="10"/>
    <path d="M-175 -61h350M-175 61h350M-198 -48v28m0 40v28M198 -48v28m0 40v28"/>
    <text x="0" y="0" id="stageName">舞　台</text>
    <text x="0" y="26" id="hoverName"></text></g>
  </svg>`
}

const sortedAreas=[...sections].sort((a,b)=>b.isFloor-a.isFloor||a.code.localeCompare(b.code)||b.price-a.price)
function searchTickets(input){
  const q=input.normalize('NFKC').toUpperCase().replace(/[\s区元¥]/g,'')
  const key=q.replace(/内场|看台/g,'')
  const result=sortedAreas.filter(a=>
    (!q.includes('内场')||a.isFloor)&&(!q.includes('看台')||!a.isFloor)&&
    (a.code.startsWith(key)||String(a.price)===key||a.code+a.price===key))
  // Typing C2 is an exact match for the floor, even though C20–C29 exist.
  const exact=result.filter(a=>a.code===key)
  return exact.length?exact:result
}

const cameraNotes=[
  '从长边看主屏和舞台全貌','靠近台口，仰看悬屏和灯架','斜看舞台纵深与两块侧屏',
  '从场馆一端看两座屏塔','换到另一侧看主舞台','从斜上方俯看舞台和观众席',
  '看清舞台中央的道具和光影','从侧面看翻转屏与机械结构','靠近台口，聚焦舞台中央',
  '从正上方俯看场馆布局','从空中看顶棚上的「万兽之王」','仰看两侧竖屏和舞台上空',
  '跟随中台高度，近看升降与乐器','近看台边五束光和灯头外圈的 RGB 灯珠',
  '左右拖动，绕到竖屏侧面和另一面'
]
export function createPicker(stage,canvas,resize){
  const dialog=document.querySelector('#picker')
  const get=s=>dialog.querySelector(s)
  const map=get('#map'),query=get('#query'),matches=get('#matches')
  map.innerHTML=venueMap()
  get('#legend').innerHTML=[['内场',prices.slice(0,3)],['看台',prices.slice(3)]].map(([name,values])=>
    `<div><span>${name}</span>${values.map(price=>`<button data-price="${price}" aria-label="${name} ${price} 元"><i></i>¥${price}</button>`).join('')}</div>`).join('')
  get('#cameras').innerHTML=cameras.map(([name],i)=>
    `<button data-seat="${i}"><kbd>${cameraKeys[i]}</kbd>${name}</button>`).join('')
  const choices=[...dialog.querySelectorAll('[data-seat]')]
  let selection,zone,shot,restore,opener
  function showSpace(space){
    get('#audience').hidden=space!=='audience'
    get('#cameras').hidden=space!=='camera'
    get('#finder').hidden=space!=='find'
    for(const btn of dialog.querySelectorAll('[data-space]')){
      btn.setAttribute('aria-pressed',String(btn.dataset.space===space))
    }
    get('#pickHint').textContent=space==='camera'?'演出中可用对应快捷键切换机位':
      space==='find'?'区号保留前导零　·　点选结果可在场馆图定位':
      '点票价看同档区域　·　金色双线表示竖屏　·　斜线区域不可选'
  }
  function select(i,focus=false){
    selection=i
    const area=sectionOf(i)
    if(area)zone=i
    else shot=i
    showSpace(area?'audience':'camera')
    for(const btn of get('#legend').querySelectorAll('button')){
      btn.setAttribute('aria-pressed',String(+btn.dataset.price===area?.price))
    }
    for(const el of choices){
      const current=+el.dataset.seat===i
      el.setAttribute('aria-pressed',String(current))
      if(el.tagName==='g'){
        el.setAttribute('tabindex',current?'0':'-1')
        el.classList.toggle('samePrice',+el.dataset.price===area?.price)
        const label=el.dataset.code===area?.code?i:labels.get(el.dataset.code)
        el.classList.toggle('noLabel',+el.dataset.seat!==label)
      }
      if(current&&focus)el.focus({preventScroll:true})
    }
    get('.selection').dataset.price=area?.price??''
    get('#sectionCode').textContent=area?.code??cameraKeys[i]
    get('#viewName').textContent=area?area.name+' · '+area.part:cameras[i][0]
    get('#faceValue').textContent=area?'¥'+area.price:''
    get('#viewDetail').textContent=area?'距舞台中心约 '+Math.round(area.view[2])+' 米　/　视点高约 '+Math.round(area.view[3])+' 米':cameraNotes[i]
    stage.seat(i,true)
  }
  function find(){
    const result=searchTickets(query.value)
    matches.innerHTML=result.map(a=>
      `<button data-result="${a.id}" data-price="${a.price}" aria-label="${ticket(a)}" aria-pressed="${a.id===selection}">
       <span>${a.name} <b>${a.code}</b></span><small>${a.part}</small><strong>¥${a.price}</strong></button>`).join('')
    matches.scrollTop=0
    get('#noMatch').hidden=result.length>0
  }
  query.addEventListener('input',find)
  function hover(area){
    get('#stageName').setAttribute('y',area?'-20':'0')
    get('#hoverName').textContent=area?ticket(area):''
  }
  map.addEventListener('pointerover',e=>hover(sectionOf(+e.target.closest('[data-seat]')?.dataset.seat)))
  map.addEventListener('pointerleave',()=>hover())
  dialog.addEventListener('click',event=>{
    const target=event.target.closest('[data-seat],#legend button,[data-space],[data-result]')
    if(!target)return
    const {seat,price,space,result}=target.dataset
    hover()
    if(space==='find'){
      showSpace('find')
      find();query.focus();query.select()
    }else if(result!=null)select(+result,true)
    else if(seat!=null)select(+seat)
    else if(price)select(atPrice(sectionOf(zone),+price))
    else select(space==='audience'?zone:shot)
  })
  return {
    get selection(){return selection},
    open(current,preferred,home,t,part=locate(t)){
      opener=document.activeElement
      restore=stage.preview()
      zone=sectionOf(preferred)?preferred:defaultSeat
      shot=sectionOf(preferred)?9:preferred
      get('#previewTrack').textContent=part.name
      get('#previewTime').textContent=clock(t,true)
      get('[data-do=confirmSeat] b').textContent=home?(t>1?'从这里继续':'从这里入场'):'确认换座'
      dialog.showModal()
      get('#seatView').append(canvas)
      query.value='';hover()
      select(current)
      resize()
    },
    close(){
      restore()
      document.body.prepend(canvas)
      dialog.close()
      resize()
      opener?.focus({preventScroll:true})
    },
    key(event){
      // The number pad produces Arrow* keys with Numpad* scan codes on Windows.
      const k=event.key?.startsWith('Arrow')?event.key:event.code
      if(!get('#finder').hidden){
        if((k==='Enter'||k==='NumpadEnter'||k==='ArrowDown')&&event.target===query&&!event.isComposing){
          event.preventDefault()
          if(k==='ArrowDown')matches.firstElementChild?.focus()
          else matches.firstElementChild?.click()
        }
        return
      }
      if(k==='Enter'||k==='NumpadEnter'||k==='Space'){
        const button=event.target.closest?.('button')
        if(button&&button.matches(':focus-visible')&&+button.dataset.seat!==selection)return
        event.preventDefault()
        if(!event.repeat)get('[data-do=confirmSeat]').click()
        return
      }
      if(!k.startsWith('Arrow'))return
      event.preventDefault()
      const area=sectionOf(selection)
      const up=k==='ArrowUp',down=k==='ArrowDown',left=k==='ArrowLeft'
      if(area){
        hover();select(adjacent(area,k),true)
      }else{
        const step=up?-3:down?3:left?-1:1
        select((selection+cameras.length+step)%cameras.length,true)
      }
    }
  }
}
