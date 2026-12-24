import {terrace,standPoint,closeUpBar,closeUpRange,lampY} from './layout.js'

const pi=Math.PI
const [barX,barZ]=closeUpBar
const lensZ=barZ+closeUpRange
// Keep the original 1–9, 0, V, U and I shortcuts and programme highlights stable.
export const cameras=[
  ['正面看台',-.08,86,21,43],['内场前排',.01,44,4.5,59],['侧方看台',.705,108,25,63],
  ['短边看台',pi/2,120,18.5,46],['对面看台',pi,94,19,42],['高空俯瞰',-.59,76,59,68],
  ['舞台近景',-.05,53,12,31],['侧台近景',1.49,72,14,36],['台口特写',.225,42,12.6,37],
  ['全场总览',0,64,58,51],['顶棚题字',-.28,54,96,45],['短边仰视',pi/2,116,16,55],
  ['中央台面',-.42,38,16,20],['五头灯特写',Math.atan2(barX,lensZ),Math.hypot(barX,lensZ),lampY[0]+.22,6.1],
  // Polar coordinates about the C / D tower, not the stage origin.
  ['竖屏近景',.075,29,16,57]
]

export const cameraKeys=['1','2','3','4','5','6','7','8','9','0','V','U','I','O','P']
export const lampCamera=cameraKeys.indexOf('O')
export const towerCamera=cameraKeys.indexOf('P')
export const apronCamera=cameraKeys.indexOf('9')

// Ganzhou, 4–6 Dec 2026. Codes and price boundaries follow the public seating
// plan (sources in README). Each coloured piece has its own preview point.
// Coordinates on the schematic run right (+X) and down (+Z), as in the model.
export const prices=[1717,1517,1317,917,717,517,317]
export const sections=[]
export const closed=[]
function add(code,price,level,side,part,shape,x,y,z,fov){
  const isFloor=level<2
  const name=isFloor?'内场':'看台'
  const radius=Math.hypot(x,z)
  sections.push({
    code,price,level,side,part,shape,isFloor,name,
    id:cameras.length+sections.length,key:code+'-'+price,
    view:[`${code} · ¥${price}`,Math.atan2(x,z),radius,y,fov]
  })
}

function floorBlock(code,price,side,level,shape,[x1,x2],[z1,z2],fov){
  shape.floor={left:Math.min(x1,x2),right:Math.max(x1,x2),top:Math.min(z1,z2),bottom:Math.max(z1,z2)}
  add(code,price,level,side,level?'后段':'靠舞台',shape,
    (x1+x2)/2,level?4.2:3.6,(z1+z2)/2,fov)
}
// A and C are opposite long edges. Both ticket bands belong to the same
// numbered block. The outer two blocks on each edge stop earlier.
for(const [side,sign] of [['A',-1],['C',1]]){
  for(let k=0;k<4;k++){
    const end=k===0||k===3
    const code=side+(sign>0?k+1:4-k)
    const cx=(k-1.5)*100,front=end?42:57
    const xs=(end?[24.4,44.8]:[3.6,22.8]).map(x=>Math.sign(cx)*x)
    const split=sign*(end?41:44)
    floorBlock(code,1717,side,0,{cx,cy:sign*(88+front/2),w:84,h:front},
      xs,[sign*31.4,split],end?69:66)
    floorBlock(code,1517,side,1,{cx,cy:sign*(88+front+14),w:84,h:28},
      xs,[split,sign*(end?47:53)],end?61:57)
  }
}
// D labels the floor on the right, E labels the stand behind it.
for(const [side,sign] of [['B',-1],['D',1]]){
  for(const half of [-1,1]){
    const k=sign===half?1:2
    const zs=[half*2.8,half*23.6]
    floorBlock(side+k,1517,side,0,{cx:sign*254,cy:half*43,w:50,h:74},
      [sign*52,sign*65],zs,58)
    floorBlock(side+(k+2),1317,side,1,{cx:sign*315,cy:half*43,w:50,h:74},
      [sign*66.5,sign*79],zs,48)
  }
}

// Each band follows the numbering direction printed on that part of the plan.
// Offset 0 is the middle of that edge. Positive angles go from C to E to A to B.
// The chart is schematic. Project each open arc onto the actual mesh, leaving
// the four sightline gaps around the towers. Row indices are model samples only.
const centre={C:0,E:90,A:180,B:270}
const rows=[6,14,23,34,48]
const boundaries=[0,10,19,28,41,56]
const rad=pi/180
const rings=[[401,216],[441,256],[481,296],[521,336],[561,376],[601,416]]
export function point([rx,ry],degrees){
  return [rx*Math.sin(degrees*rad),ry*Math.cos(degrees*rad)]
}
const bandNames=['下层前段','下层中段','下层后段','上层前段','上层后段']
function arc(side,band,from,to,code,price){
  const axis=centre[side],a=axis+from,b=axis+to
  const inner=rings[band],outer=rings[band+1]
  const mid=inner.map((r,i)=>(r+outer[i])/2)
  const [cx,cy]=point(mid,(a+b)/2)
  const shape={cx,cy,inner,outer,a,b}
  if(!code){
    closed.push({...shape,control:side==='A',label:side==='A'&&band===0?'控台':''})
    return
  }
  const short=side==='B'||side==='E'
  const offset=(from+to)/2
  const project=value=>(axis+value*(short?.88:.86))*rad
  shape.stand={start:project(from),end:project(to),first:boundaries[band],last:boundaries[band+1]}
  const angle=project(offset)
  const row=terrace(rows[band])
  const [x,y,z]=standPoint(angle,row.r,row.y+3.15)
  // The two near towers subtend a much wider angle than the main screen.
  const fov=(short?[68,62,56,46,39]:[49,47,45,43,41])[band]+Math.abs(offset)*.075+(short&&!offset&&band===0?2:0)
  add(code,price,2+band,side,bandNames[band],shape,x,y,z,fov)
}
function span(side,band,from,to,codes,price){
  const list=codes.split(' ')
  const step=(to-from)/list.length
  list.forEach((code,i)=>arc(side,band,from+i*step,from+(i+1)*step,code,price))
}

// The A stand is split by the control desk and the unpriced centre bays.
span('A',0,-46,-16,'E09 A01 A02 A03',917)
arc('A',0,-16,-4,'A2-1',917)
arc('A',0,-4,4)
arc('A',0,4,16,'A2-3',917)
span('A',0,16,46,'A04 A05 A06 B01',917)
span('A',1,-46,-16,'E10 A12 A11 A10',917)
arc('A',1,-16,16)
span('A',1,16,46,'A09 A08 A07 B19',917)
span('A',2,-46,46,'E30 A13 A14 A15 A16 A17 A18 A19 A20 A21 B20',917)
span('C',0,-46,46,'B09 C01 C02 C03 C04 C05 C06 C07 C08 C09 E01',917)
span('C',1,-46,46,'B10 C19 C18 C17 C16 C15 C14 C13 C12 C11 C10 E19',917)
span('C',2,-46,46,'B30 C20 C21 C22 C23 C24 C25 C26 C27 C28 E20',917)
for(const [band,price] of [[3,717],[4,517]]){
  span('A',band,-46,46,'E31 A31 A30 A29 A28 A27 A26 A25 A24 A23 A22 B38',price)
  span('C',band,-46,46,'B31 C38 C37 C36 C35 C34 C33 C32 C31 C30 C29 E38',price)
}

// Only the light parts of the short ends are selectable. The outermost two
// bands share the same block numbers and stop either side of an aisle.
for(const side of ['B','E']){
  const codes=list=>list.map(n=>side+String(n).padStart(2,'0')).join(' ')
  for(const band of [0,1,2,3,4]){
    const edge=band<3?26:24
    arc(side,band,-44,-edge)
    arc(side,band,edge,44)
    if(band===0)span(side,band,-edge,edge,codes([3,4,5,6,7]),717)
    if(band===1)span(side,band,-edge,edge,codes([17,16,15,14,13,12]),717)
    if(band===2)span(side,band,-edge,edge,codes([23,24,25,26,27]),717)
    if(band>=3){
      const price=band===3?517:317
      arc(side,band,-edge,-19,side+'36',price)
      arc(side,band,-19,-5,side+'35',price)
      arc(side,band,5,19,side+'34',price)
      arc(side,band,19,edge,side+'33',price)
    }
  }
}

export const seats=[...cameras,...sections.map(area=>area.view)]
export const sectionOf=i=>sections[i-cameras.length]
export const validSeat=i=>Number.isInteger(i)&&i>=0&&i<seats.length
const byKey=new Map(sections.map(area=>[area.key,area.id]))
export const defaultSeat=byKey.get('C05-917')
export const seatKey=i=>sectionOf(i)?.key??'cam-'+cameraKeys[i]
export function savedView(key,legacy){
  // Never read an index for the old A1–E8 grid as a Ganzhou ticket.
  if(key==null)return Number.isInteger(legacy)&&legacy>=0&&legacy<13?legacy:defaultSeat
  const cam=cameraKeys.findIndex(k=>'cam-'+k===key)
  return cam<0?byKey.get(key)??defaultSeat:cam
}
const levels=Array.from({length:7},(_,level)=>
  sections.filter(area=>area.level===level).sort((a,b)=>a.view[1]-b.view[1]))
function nearest(area,group){
  const rank=s=>s.code===area.code?-1:1-Math.cos(s.view[1]-area.view[1])
  return group.reduce((a,b)=>rank(b)<rank(a)?b:a).id
}
export function atPrice(area,price){
  return nearest(area,sections.filter(s=>s.price===price))
}
export function adjacent(area,key){
  const {level}=area
  if(key==='ArrowUp'||key==='ArrowDown'){
    const next=level+(key==='ArrowUp'?1:-1)
    return nearest(area,levels[(next+levels.length)%levels.length])
  }
  const ring=levels[level],step=key==='ArrowRight'?1:-1
  return ring[(ring.indexOf(area)+step+ring.length)%ring.length].id
}
