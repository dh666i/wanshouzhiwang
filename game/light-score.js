import {dynamics} from './dynamics-data.js'
import {houseCues,isHouseFilm} from './house-cues.js'
import {openingMarks} from './overture.js'
import {cageMarks} from './cage.js'
import {yiwaiDownbeat,yiwaiHit} from './yiwai.js'
import {hitTime,fanTime} from './pink-diamond.js'
import {tianwaiMarks} from './tianwai.js'
import {snowMarks,rampTime} from './weather-cues.js'
import {yexinMarks} from './yexin.js'

const limit=x=>Math.max(0,Math.min(1,x))
function ease(a,b,x){
  const k=limit((x-a)/(b-a))
  return k*k*(3-2*k)
}
const decoded=[]
function decode(i){
  const [bed,hits]=dynamics[i].map(x=>atob(x))
  const sides=new Uint8Array(hits.length/3)
  let side=0
  for(let j=0;j<sides.length;j++){
    if((hits.charCodeAt(3*j+2)>>6)===1)side^=1
    sides[j]=side
  }
  return {bed,hits,sides}
}
// A ten Hz bed and three independent fifty Hz onset lanes. Read only the
// current neighbourhood, so pausing, reverse seeks and direct starts agree.
export function musicAt(id,s,soft=false){
  const i=id===37?36:id
  const {bed,hits,sides}=decoded[i]??=decode(i)
  const now=Math.max(0,s*50),frame=Math.min(bed.length/2-1,now/5)
  const t=Math.floor(frame),k=frame-t
  function lane(n){
    const j=t*2+(n>>1),shift=(1-n%2)*4
    return ((bed.charCodeAt(j)>>shift&15)*(1-k)+(bed.charCodeAt(j+2)>>shift&15)*k)/15
  }
  const tick=i=>hits.charCodeAt(i*3)+256*hits.charCodeAt(i*3+1)
  let a=0,b=hits.length/3
  while(a<b){
    const mid=(a+b)>>1
    if(tick(mid)<=now+1)a=mid+1
    else b=mid
  }
  const pulse=[0,0,0]
  let side=0
  for(let j=a-1;j>=0;j--){
    const dt=(now-tick(j))/50
    if(dt>.85)break
    const value=hits.charCodeAt(j*3+2),group=value>>6
    const energy=(value&63)/63
    const weight=soft?.44*ease(-.02,.124,dt)*(1-ease(.14,.82,dt)):
      ease(-.02,.016,dt)*Math.exp(-Math.max(0,dt)*[5.3,8,10][group])
    if(group===1&&energy*weight>pulse[1])side=sides[j]
    pulse[group]=Math.max(energy*weight,pulse[group])
  }
  return {kick:pulse[0],snare:pulse[1],high:pulse[2],bass:lane(0),sustain:lane(1),shine:lane(2),mid:lane(3),side}
}

// Pattern, colour, level, selected musical releases. Omitted times use the
// corresponding audience take. Transitions illuminate seats and scenery only.
export const designs=[
  ['matrix',0xff4936,.92,[113.52,149.48,openingMarks.chase,openingMarks.fan,openingMarks.jets,openingMarks.curtain]],
  ['iris',0x9da9ff,.34],['crown',0xffab33,1,[70.16,yexinMarks.eye,139.67,181.7,211.1,yexinMarks.fan]],
  ['split',0xff6926,.92],['reply',0xffdf9c,.3],['echo',0x54cfff,.65],
  ['jungle',0xffb54a,.96],['fall',0x56deff,.33],['rain',0x9952ff,.83],
  ['tide',0x268eff,.68,[53.16,96.58,188.16,203.16,214.42]],
  ['parade',0xffb147,.96,[38.99,91.58,119.46,163.34,184.5,193.435,218.2,236.55,245.4]],
  ['wings',0xff7123,1],['chains',0xff3936,.99,[26.58,cageMarks.breach,cageMarks.burst,cageMarks.finale,263.8,278.7]],
  ['tunnel',0x75c5ff,.36],['grove',0x69f7a8,.35],['forge',0xff2011,.98],
  ['candles',0xffb234,.84,[105.74,154.92,209,263.79,273.55]],
  ['diamond',0xff57b7,1,[126.12,hitTime,184.9,202.1,fanTime]],
  ['embers',0xff522d,.97],['sunset',0xff9135,.76],['ice',0x80deff,.27],
  ['snow',0xb3edff,.82,[89.92,snowMarks.first,snowMarks.second,snowMarks.third,snowMarks.release]],
  ['lagoon',0x84a6ff,.64],['silk',0xff275b,.85],['lantern',0xff9c38,.78],
  ['solo',0xff9f44,.74,[24.16,61.38,84.09,112.81,151.27]],
  ['keys',0x9cd8ff,.61,[36.3,74.26,129.87,165.87,218.57,251.2,273.16,356.26,375.44,443.53]],
  ['gold',0xffbc34,.97,[50.8,93,119.3,159.18,189.14]],
  ['request',0xffb881,.5,[209.14,243.48,678.98,701.42,720.4,1063.16]],
  ['wind',0x7cffe0,.62,[9.32,23.98]],['portrait',0xffdaa5,.61,[88.88,116.52,182.34,251.28]],
  ['fire',0xff3318,1,[20.12,124.03,yiwaiHit,yiwaiDownbeat,229.29,264.71]],
  ['cosmos',0x689aff,.92,[62.2,96.92,tianwaiMarks.downbeat,272.72,735.48,774.56,813.04,850.34,998,1063]],
  ['fade',0xdcefff,.48,[41.5,63.78,90.62]],['ocean',0x31caff,1,[103.72,173.56,232.68,255.92,415.14,441.74,531.97,611.2]],
  ['bow',0xffba4c,1,[6.62,22.9,44.54,73.9]],null,
  ['palace',0xff932a,.94,[67.58,102.72,121,154.65,176.53,194.9,218.66,246.28]]
].map((row,id)=>row&&{name:row[0],tint:row[1],power:row[2],marks:row[3]??houseCues[id].slice(5)})

const pauses={
  17:[[216.95,219.22],[229.26,fanTime]],
  21:[[278.92,snowMarks.third],[snowMarks.hold,snowMarks.release]],
  31:[[223.22,224.45]],37:[[216.82,218.66],[244.91,246.28]]
}
// Integrate velocity and return smoothly to programme time without crossing
// backwards or shifting the next pressurised launch.
export function suspension(id,s){
  for(const [stop,go] of pauses[id]??[]){
    if(s<stop-.5||s>=go+(go-stop)+.95)continue
    const end=go+(go-stop)+.68
    const held=rampTime(s,stop-.5,stop+.22)-rampTime(s,go-.14,go+.34)
    return -held*(1-ease(go+.34,end,s))
  }
  return 0
}
const animalOrder={2:[1,3,2,0],6:[0,1,2,3],15:[2,3,0,1],34:[0,2,1,3],35:[3,2,1,0]}
const medleyColors=[0x78d4ff,0xc7e5ff,0xffa9cc,0xa29afa,0xffd5a9,0x70ffd9]
const namedPatterns={crown:7,diamond:8,bow:5,palace:6,silk:6,lantern:6,request:6,snow:2,tide:2,cosmos:4,
  ocean:2,jungle:5,forge:5,parade:9,iris:10,portrait:4,keys:4,fade:4,reply:9,fall:2,tunnel:3,grove:10,ice:4}
// Each of these songs straddles two files. Carry the lighting clock and
// preceding accent through the split, including when entering on a seek.
const joins={29:1080,33:1079}
export function lightPlan(q,allowed=true){
  const {part:{id},s,diamond:d,yiwai:y,effect:e,air}=q
  const elapsed=s+(joins[id]??0)
  const mode=q.lightMode??1,soft=!!q.reduceFlash,film=isHouseFilm(id)
  const m=musicAt(id,s,soft),plan=designs[id]
  const span=(a,b,c,f)=>ease(a,b,s)*(1-ease(c,f,s))
  let {name,tint,power,marks}=plan
  let hush=Math.max(q.hold,q.recap,q.houseUp,e?.dark??0,e?.black??0,e?.hush??0,d?.dip??0,d?.prelude?.silence??0)
  if(id===0&&s<280){name='fox';tint=0xe61d12;power*=.68}
  if(e?.athena){
    if(e.red>.42)tint=0xff3018
    else if(e.cloud+e.ocean>.5)tint=0x4dbfff
    else if(e.intro+e.silver>.5)tint=0xe7ecff
  }
  if(id===17){
    hush=Math.max(hush,1-d.blackout,d.cool*.82,.94*d.question)
    if(d.prelude){tint=d.prelude.cold>.51?0x93caff:0xff6c85;power*=.32}
  }
  if(id===26){
    const i=air?.movement??0
    tint=medleyColors[Math.max(0,i-1)]
    if(i===6)name='wind'
    hush=Math.max(hush,air?.still??0)
    if(!i)name='reply'
  }
  if(id===28||id===29){
    if(id===28&&s>=170&&s<283)tint=0xff829a
    else if(id===28&&s>=629&&s<743)tint=0xffcea9
    else if(elapsed>=1018&&elapsed<1141){name='wind';tint=0x7cffe0;power=designs[29].power}
    else name='reply'
  }
  if(id===32){
    if(s>=461&&s<701)name='reply'
    else if(s>=701&&s<906){name='heart';tint=0xff759e}
    else if(s>=906){name='fade';tint=0xdcefff;power=.48}
  }
  const talk=name==='reply',quiet=film||talk||['keys','fade','portrait','request','wind'].includes(name)
  const solo=name==='fade'||name==='portrait'
  const last=id===33?ease(101,118,s):0
  if(id===32&&s>=906&&s<961)hush=Math.max(hush,.93)
  if(y)hush=Math.max(hush,span(175.69,175.81,176.11,176.32))
  const gate=allowed&&!q.pattern&&!q.preview?limit(1-hush)*ease(.025,.33,q.light):0
  const on=mode?gate:0,scale=on*power*(talk?.44:1)*(1-last)
  const i=marks.findLastIndex(t=>t<=s+1e-7)
  const prev=joins[id]?designs[id-1].marks.at(-1)-joins[id]:-100
  const age=Math.max(0,s-(marks[i]??prev)),next=(marks[i+1]??Infinity)-s
  const prep=quiet||next<0||age<1.5?0:ease(0,2.65,2.65-next)*(1-ease(-.16,0,-next))
  const impact=soft?ease(0,.29,age)*(1-ease(.36,2.3,age))*.5:
    ease(0,.036,age)*(1-ease(.09,1.46,age))
  const wave=ease(0,.23,age)*(1-ease(3.4,5.6,age))
  const lift=ease(0,1.4,age)*(1-ease(6.1,10,age))
  const velocity=soft?.22:1
  const hit=limit(Math.max(m.kick,velocity*Math.max(e?.drum??0,e?.bass??0,d?.hit??0,y?.pulse??0,q.luo?.lights.hit??0)))
  const tap=limit(Math.max(m.snare,velocity*Math.max(e?.stick??0,e?.crack??0,e?.athena?e.edge:0)))
  const response=quiet?(talk||film?0:.21):1
  const keys=air?.level
  const piano=keys?Math.max(...keys):q.spot&&!talk?m.mid*.78:0
  const voice=talk?0:ease(.36,.89,m.sustain)*(.94-.4*m.shine)
  const beat=limit(impact+.47*hit+.24*tap)
  const peak=scale*limit(.31+.25*m.bass+.31*lift+.45*beat)*(1-.62*prep)
  const gathering=scale*(1-.74*prep)*limit(.25+.3*m.bass+.5*wave+.15*lift)
  let pattern=namedPatterns[name]??(name==='heart'?6:1+((id+Math.max(0,i))%5))
  if(age<3.65&&!quiet)pattern=id===10?9:id===34?2:3
  else if(age>11||i<0)pattern=talk?9:[1,4,10,9,2][(id+Math.max(0,i))%5]
  if(name==='wind')pattern=1
  if(name==='fade')pattern=4
  if(id===35&&s>61)pattern=10
  const assemble=i<0?elapsed:age>11?age-11:age
  const progress=id===35?ease(61,80,s):ease(0,8,pattern===10?assemble:age)
  // Ease a drawing away before the next pattern takes its place.
  let blend=1
  if(id!==35&&name!=='fade'&&name!=='wind'){
    if(!quiet)blend*=ease(0,.54,Math.abs(age-3.65))
    blend*=ease(0,.7,Math.abs(age-11))
    blend*=ease(0,.3,Math.max(0,next))*ease(0,.16,age)
  }
  const order=animalOrder[id],beasts=[0,0,0,0]
  const gather=order?ease(4.8,6.8,age)*(1-ease(10.4,13.7,age)):0
  if(order)for(let j=0;j<4;j++){
    const index=order[(j+Math.max(i,0))%4]
    const rise=ease(j*1.23,j*1.23+1.2,age)*(1-ease(j*1.23+1.36,j*1.23+3.73,age))
    beasts[index]=scale*Math.max(rise,gather,id===35?ease(28,56,s):0,id===34&&index===3?.76*(e?.sea??0):0)
  }
  const fantasy=mode===2&&!film&&!talk&&!solo?scale:0
  const space=limit(lift+.68*wave+.32*(air?.sky??0))
  const prism=id===17?fantasy*Math.max(d.chorus,d.coda)*(.52+.48*space):0
  const galaxy=fantasy*limit(space*.66+(['cosmos','snow','lantern','ocean','bow','palace'].includes(name)?.56:0))
  const dome=fantasy*limit(.14+.66*space+.47*beat)*(1-prep)*(d?.prelude?0:1)
  // The confetti keeps moving through the short house-light dip at 231.97.
  const offset=mode===2&&allowed&&!q.pattern&&!q.preview&&!q.recap?suspension(id,s):0
  const release=limit(impact+wave*.4)
  const score=mode?scale*(1-.52*prep):0
  const palace=q.luo?score*Math.max(.81*q.luo.border,.69*q.luo.rain,q.luo.gold):0
  return {mode,soft,name,tint,film,quiet,age,pattern,beasts,prism,galaxy,dome,elapsed,offset,
    palace,highlights:score*(y?.burst??(e?.overture?.72*e.fan:0)),
    glow:gathering*blend,join:scale*gather,peak,prep:score*prep,cut:on*last,release:score*release,
    strength:score,drive:film?0:score,kick:hit*response,snare:tap*response,
    side:e?.bank??m.side,high:response*(.32*m.shine+.68*m.high),voice,bass:m.bass,piano,
    solo:+solo,music:m,progress}
}
