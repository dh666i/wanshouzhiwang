// Original spatial cues on the local Ganzhou recordings. Keep the lyric
// entrances separate from measured percussion. All clocks are seekable.
export const weather={snow:1,sea:2,sand:3,gold:4,phoenix:5,grove:6,petals:7,duet:8,lanterns:9,rose:10,
  theatre:11,paper:12,forge:13,ash:14,shards:15,river:16,bubbles:17,silk:18,reef:19,keys:20,
  chime:21,binary:22,fox:23,orchard:24}
export const snowMarks={
  first:159.06,second:241.70,third:280.45,hold:312.03,release:316.46,tail:335
}
export const snowViews=[
  [155.68,'第一场雪'],[238.27,'雪漫看台',null,'director'],
  [277.13,'全场风雪',null,'director'],[306.93,'雪停在半空',null,'director'],
  [280.1,'原座看雪',null,'seat']
]

// Integral of a smooth change in velocity. Both the descent and the
// flutter stop together. Calculating from the score also works in reverse.
export function rampTime(s,a,b){
  if(s<=a)return 0
  if(s>=b)return s-(a+b)*.5
  const x=(s-a)/(b-a)
  return (b-a)*x*x*x*(1-.5*x)
}
export function snowTime(s){
  const {hold,release}=snowMarks
  return s-rampTime(s,hold-.48,hold+.72)+rampTime(s,release,release+.92)
}

// One travelling front. A later attack supersedes the previous wave.
export function waveAt(s,events){
  const mark=events.findLast(([at])=>at<=s+1e-8)
  if(!mark||s-mark[0]>=6)return {age:6,force:0}
  return {age:Math.max(0,s-mark[0]),force:mark[1]}
}
const snowWaves=[
  [89.92,.28],[109.92,.18],[146.23,.34],[snowMarks.first,.68],[164.58,.46],
  [175.34,.48],[186.56,.29],[210.48,.38],[228.79,.51],[snowMarks.second,.83],
  [247.22,.61],[254.78,.55],[266.96,.63],[274.47,.55],[snowMarks.third,1],
  [285.99,.84],[296.18,.93],[303.04,.62],[snowMarks.release,1],[323.04,.62]
]
export function winterCue(s,fade){
  const {first,second,third,hold,release}=snowMarks
  const gate=(a,b,c,d)=>fade(a,b,s)*(1-fade(c,d,s))
  const flash=(at,width)=>1-fade(0,width,Math.abs(s-at))
  const dark=1-fade(81,83,s),blue=gate(81,83,87.3,89.2)+fade(200,218,s)
  const rim=gate(81,83,103,109)+fade(202,221,s)
  const still=gate(hold-.48,hold+.72,release,release+.92)
  // The first refrain starts below the raised LED panels. A short
  // intake of breath separates the second fall from the final refrain.
  const flakes=.16*gate(first,first+.57,181.92,193.22)+.27*gate(first,164.48,181.92,193.22)+
    .25*gate(second,second+.76,260.2,263)+.51*gate(second,246.76,260.2,263)+
    .43*gate(263.06,268.76,277.61,third+1.6)+.35*gate(third,third+.72,305.06,312.75)+
    .65*gate(third,285.9,305.06,312.75)+
    .59*gate(305.06,312.75,326.72,335)+.41*gate(release,318.98,323.04,330.66)
  const storm=Math.min(1,flakes)
  const aurora=.13*gate(89.92,94.5,98,108)+.31*gate(157.07,164.48,181,193)+
    .54*gate(240.19,247.22,258.48,264)+gate(268.04,285.9,322,334)*(.7+.3*still)
  const wind=gate(168,174.56,179,187)*.32+gate(243,252.52,257,263)*.56+
    gate(266.96,285.99,299.62,309.8)*.91+gate(release,319,323.04,333)
  const front=waveAt(s,snowWaves)
  const gleam=front.force*Math.exp(-front.age*2.9)
  const white=flash(88.55,1.3)*.46+flash(276,2.4)*.42+.42*gleam
  const light=(1-dark)*(.39+.25*rim+.18*storm+.19*aurora)*(1-.57*still)
  const wash=(1-dark)*(.16+.29*rim+.24*storm+.11*aurora)*(1-.54*still)
  const power=(.11+.34*fade(81,85,s)+.21*storm)*(1-.98*gate(57,64,81,83))*(1-.62*still)
  const air=s>=81&&s<snowMarks.tail?{kind:weather.snow,density:storm,time:snowTime(s),wind,sky:aurora,still,
    ...front,low:0x4166ea,high:0x90fbff}:null
  return {dark,blue,rim,snow:storm,white,zoom:.21-.12*blue+.044*storm,light,wash,power,air}
}

// P10. Each pass crests on the 3.75 s phrases in the recording.
// Adult and calf have different routes, roll, tail beats and dive times.
export const crossings=[
  {enter:128.16,crest:143.16,dive:150.66,end:157.9,direction:1},
  {enter:191.92,crest:206.92,dive:221,end:235.98,direction:-1}
]
// The return pass rises through the aperture. The cubic's slope drives
// the pitch, so the head leads on ascent and the flukes lead on descent.
export function breachArc(s,start,top,hang,end){
  const climb=s<top,descent=s>hang
  const span=climb?top-start:end-hang
  const u=climb?(s-start)/span:descent?(end-s)/span:1
  if(u<=0)return {lift:0,slope:0}
  return {lift:u*u*(3-2*u),slope:(climb?1:-1)*6*u*(1-u)/span}
}
export function whalePose(s,index,fade){
  const pass=crossings.find(x=>s>=x.enter&&s<x.end)
  if(!pass)return null
  const {enter,crest,dive,end,direction}=pass
  const calf=index===1
  const t=s-crest-(calf?2.73:0)
  // On the second approach the calf waits inside the near end of the
  // oval before following the adult over the lip. Its angular velocity
  // remains positive. Rejoin the original route before submerging.
  const trail=calf?breachArc(s,204.18,214.42,219.96,231.31):null
  const angle=t*.116-(trail?.lift??0)*.57
  const a=calf?78:69,b=calf?56:46
  const rise=fade(enter+(calf?1.64:0),crest-.84,s)
  const fall=fade(dive-(calf?1.35:0),end,s)
  const strength=fade(enter+(calf?1.64:0),enter+(calf?5.8:3.2),s)*(1-fade(dive+1.42,end,s))
  const arc=breachArc(s-(calf?1.91:0),205.04,214.42,216.27,229.4)
  const air=arc.lift
  const scale=(calf?.57:1)*(1+(calf?2.24:2.03)*air)
  const x=direction*a*Math.sin(angle)
  const bend=.37*(s-214.42)
  const bow=calf?-5.9:14.3*(1+Math.sin(bend))
  const z=b*Math.cos(angle)+air*bow
  const wave=t*(calf?1.43:1.16)+index*.93
  const y=28.6+(calf?-.45:1.8)+(calf?2.64:6.5)*rise*(1-fall)+1.46*Math.cos(.43*t)
  // Turn with the tangent of the upper arc, including the change in
  // depth that brings the lit jaw across the long side at the crest.
  const rate=.116-.57*(trail?.slope??0)
  const vx=direction*rate*a*Math.cos(angle)*(1+.11*air)+x*.11*arc.slope
  const vz=-b*rate*Math.sin(angle)+bow*arc.slope+(calf?0:air*5.291*Math.cos(bend))
  const yaw=Math.atan2(-vz,vx)
  const pitch=.28*(1-rise)-.39*fall-.14*Math.sin(t*.43)
  const roll=.47*Math.sin(t*.38+.9)+.15*Math.cos(wave*.4)
  return {x:x*(1+.11*air),y:y+(calf?57:83)*air,z,yaw,
    pitch:pitch+Math.atan(6.2*arc.slope)*.8,roll,wave,scale,strength,air,
    scatter:1-fade(enter,enter+5,s)+fall}
}
// Find each crossing of the light surface once, from the leading edge of
// the same animated body used for rendering. The wake stays at the point
// of contact, even after the animal has travelled to another stand.
export const tideHeight=47.8
export const wakeDuration=5.75
function surfaceContact(i,down){
  let lo=down?218.17:205.04,hi=down?231.31:214.42
  const smooth=(a,b,s)=>{
    const k=Math.max(0,Math.min(1,(s-a)/(b-a)))
    return k*k*(3-2*k)
  }
  let p,at
  for(let k=0;k<25;k++){
    at=(lo+hi)*.5
    p=whalePose(at,i,smooth)
    if((p.y+12.8*p.scale*Math.sin(p.pitch)>tideHeight)===down)lo=at
    else hi=at
  }
  const dx=Math.cos(p.yaw),dz=-Math.sin(p.yaw),reach=12.8*p.scale*Math.cos(p.pitch)
  const x=p.x+reach*dx,z=p.z+reach*dz
  return {at,x,z,dx,dz,down,angle:Math.atan2(x/94,z/64)}
}
export const whaleContacts=[false,true].map(down=>[surfaceContact(0,down),surfaceContact(1,down)])
function oceanWake(s){
  for(const [first,second] of whaleContacts){
    if(s>=first.at&&s<second.at+wakeDuration){
      return {first,second,age:s-first.at,lag:s-second.at}
    }
  }
  return null
}
const tides=[
  [30.66,.18],[53.16,.5],[60.66,.38],[75.66,.49],[94.4,.24],[120.66,.49],
  [128.16,.41],[135.66,.78],[143.16,.86],[150.66,.77],[158.16,.64],
  [165.66,.5],[173.16,.7],[180.66,.63],[191.92,.5],[199.4,.76],
  [203.16,.95],[206.92,1],[214.42,1],[221,.9],[229.4,.59]
]
export function oceanCue(s,fade){
  const gate=(a,b,c,d)=>fade(a,b,s)*(1-fade(c,d,s))
  const wind=gate(128.16,139.4,150.66,158.16)*.8+gate(191.92,203.16,221,236)
  const sky=gate(30.66,53.16,75.66,92)*.34+gate(116,135.66,180.66,189)*.51+
    gate(191.92,206.92,225,245)
  const density=gate(19,46,75.66,94)*.35+gate(108,143.16,150.66,184)*.65+
    gate(188,214.42,222,244)
  const pod=crossings.some(c=>s>=c.enter&&s<c.end)?[whalePose(s,0,fade),whalePose(s,1,fade)]:null
  return {kind:weather.sea,density,wind,sky,time:s,still:0,low:0x075af6,high:0x5ffff2,pod,
    wake:oceanWake(s),...waveAt(s,tides)}
}

export const airViews=[
  [0,131.61,'狐狸 · 林中回望'],[0,200.35,'狐狸 · 琥珀狐火'],
  [3,135.72,'金斧子银斧子 · 河神的考题'],
  [5,178.48,'丑八怪 · 碎镜双面'],
  [6,176.48,'动物世界 · 萤火双鹿'],[6,202.65,'动物世界 · 双鹿越顶'],
  [8,176.34,'怪咖 · 玫瑰色泡影'],[8,233.64,'怪咖 · 水幕破晓'],
  [9,131.92,'渡 · 双鲸过场'],[9,199.4,'渡 · 逆潮回游'],
  [11,255.6,'凤毛麟角 · 浴火重生'],[11,294.34,'凤毛麟角 · 凌空展翅'],
  [15,244,'造物 · 不立不破'],[16,248.9,'念 · 烈火化雪'],
  [17,152.48,'粉钻 · 穹顶结晶'],
  [18,163.05,'违背的青春 · 纸飞机'],[18,253.21,'违背的青春 · 三次起飞'],
  [19,189,'骆驼 · 沙海风暴'],[19,267.85,'骆驼 · 赤霞烟海'],
  [22,159.72,'其实 · 为你盛放'],[22,193.84,'其实 · 穹顶玫瑰'],[22,210.6,'其实 · 花瓣逆流'],
  [23,127.82,'媚人 · 九尾流绸'],[23,169.32,'媚人 · 漫天星辰'],
  [24,96.18,'在那天回不去的路上 · 月升'],
  [24,166.03,'在那天回不去的路上 · 万灯归月'],[25,105.81,'乐队介绍 · 声浪灯柱'],
  [26,44.11,'最好 · 水晶音阶'],[26,156.7,'刚刚好 · 两岸回声'],[26,231.15,'哑巴 · 无声琴键'],
  [26,366.12,'你还要我怎样 · 逐光阶梯'],[26,421.4,'爱好 · 环形琴台'],[26,490.4,'像风一样 · 千层花浪'],
  [27,154.2,'淘金热 · 逆流金瀑'],[28,253.61,'女鞋 · 午夜钟声'],
  [28,674.31,'为了遇见你 · 双星相遇'],[28,1058.9,'点歌 · 追风花海'],
  [30,181.04,'绅士 · 双蝶与雨'],[30,250.97,'绅士 · 擦肩而过'],
  [32,741.08,'深深爱过你 · 一树花开'],[32,1060.27,'演员 · 翻牌开幕'],[33,63.25,'演员 · 金幕散场'],
  [34,132.17,'跃 · 银鱼洄游'],[34,350.67,'跃 · 珊瑚花园']
]

// Resolve sub-songs as well as recording parts. In a multi-highlight
// song keep the most recent cue in view, including across an audio cut.
export function airViewIndex(id,s){
  if(id===29){id=28;s+=1080}
  if(id===0&&s>=274)return -1
  if(id===32&&(s<701||s>=906&&s<958.7))return -1
  if(id===28&&(s<170||s>=282&&s<631||s>=743&&s<1018))return -1
  let from=0,to=Infinity
  const cuts=id===26?[153.7,199.4,295.2,414.5,469.7]:id===28?[631,1018]:id===32?[958.7]:[]
  for(const t of cuts)if(t<=s)from=t
  else{to=t;break}
  const valid=([part,start])=>part===id&&start>=from&&start<to
  const i=airViews.findLastIndex(row=>valid(row)&&row[1]<=s+1e-6)
  return i<0?airViews.findIndex(valid):i
}

// P20 sand travels along the dunes in the first two refrains. The last
// one lifts the crests above the audience, leaving the sky clear at 237.6.
const sands=[[39.7,.23],[64.28,.56],[77.16,.39],[95.56,.26],[115.3,.31],[144.88,.39],
  [159.26,.55],[164.62,.47],[172.42,.58],[192.44,.76],[199.58,.73],[205.93,.81],
  [213.92,.96],[218.06,.74],[221.34,.86],[225.82,.79],[232.42,.93],[237.6,.42],[247.6,.12]]
// P20. The sand settles below the rising upper display. Its next image
// is a continuous pale red ridge. Echo it above the roof on the recorded
// attacks, quieting the foreground through both costume edits.
const ridgeHits=[[255.94,1],[261.24,.33],[270.2,.72],[273.1,1],[276.06,.72],[279.18,.60],
  [281.98,.96],[284.7,1],[292,.61],[295.74,1],[299.61,.47],[307.12,.38],[311.25,.73],
  [321.26,.75],[329.34,.42],[338.71,.36]]
export function desertCue(s,fade){
  if(s>255.3&&s<350.68){
    const ridge=fade(255.3,264.2,s)*(1-fade(337.6,350.68,s))
    const crest=fade(267.85,281.98,s)*(1-fade(295.74,306.91,s))
    const wind=fade(270.2,273.1,s)*(1-fade(299.61,309.64,s))
    return {kind:weather.sand,ridge,crest,wind,sky:ridge*(.43+.57*crest),density:ridge*(.24+.62*crest),
      time:s,still:0,low:0xc51e0c,high:0xffdcdd,...waveAt(s,ridgeHits)}
  }
  if(s<28||s>=254)return null
  const gate=(a,b,c,d)=>fade(a,b,s)*(1-fade(c,d,s))
  const first=gate(30.8,64.28,83.03,97)
  const second=gate(115.3,159.26,172.42,185)
  const last=gate(188.84,213.92,232.42,251)
  const wind=.35*first+.6*second+gate(189,209.4,229,238.16)
  const density=.36*first+.62*second+last
  const sky=.25*gate(62,69,78,91)+.53*gate(154,165.84,176.5,185)+gate(192.44,218.46,229.96,237.6)
  return {kind:weather.sand,density,wind,sky,time:s,still:0,low:0xd33108,high:0xffbe58,...waveAt(s,sands)}
}
const nuggets=[[21.78,.22],[34.46,.58],[40.96,.67],[50.8,.73],[55.12,.42],[69.9,.5],[88.21,.68],
  [93,.74],[96.25,.8],[106.26,.77],[114.33,.66],[119.3,.83],[129,.5],[141.16,.68],
  [150.39,.75],[154.83,.78],[158.48,.88],[164.58,.96],[168.46,.88],[173.25,1],[178.99,.85],[183.11,.98]]
// Descent, hesitation, reversal. The derivative of the clock is the
// signed velocity. Changing speed must never relocate a whole train.
const fountains=[
  [33.98,41.47,45,52,.38],
  [83.72,97.06,112.62,121.47,.7],
  [145.2,164.58,170.58,175.92,1]
]
export function goldFlow(s,fade){
  let time=-s,wind=0
  for(const [a,b,c,d,amount] of fountains){
    wind+=amount*fade(a,b,s)*(1-fade(c,d,s))
    time+=2*amount*(rampTime(s,a,b)-rampTime(s,c,d))
  }
  return {time,wind}
}
export function goldCue(s,fade){
  if(s<15||s>=191)return null
  const gate=(a,b,c,d)=>fade(a,b,s)*(1-fade(c,d,s))
  const first=gate(17.2,35.06,48.04,59.02)
  const rush=gate(71.22,89,119.3,126.24)
  const last=gate(136.4,157.9,180.66,190.24)
  const sky=.38*gate(88.17,93,100.12,106.78)+gate(151.22,164.58,171.22,181.22)
  return {kind:weather.gold,density:.45*first+.66*rush+last,...goldFlow(s,fade),sky,still:0,
    low:0xff641a,high:0xffe293,...waveAt(s,nuggets)}
}
