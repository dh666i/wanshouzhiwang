import {weather,rampTime,snowMarks} from './weather-cues.js'
import {lanternClimax} from './sky-cues.js'
import {hitTime,fanTime} from './pink-diamond.js'
import {yiwaiHit,yiwaiBeat} from './yiwai.js'
import {yexinMarks} from './yexin.js'
import {cageMarks} from './cage.js'
import {openingMarks} from './overture.js'
import {tianwaiMarks} from './tianwai.js'
import {effects,gathering,finaleBreak} from './concert-cues.js'
import {casts} from './luo-cues.js'

// Start slightly before the lift so each shot has a lead-in.
export const outsideViews=[
  [24,181.4,'在那天回不去的路上','万灯归月'],
  [17,152.48,'粉钻','漫天粉钻'],
  [31,192.5,'意外','全场彩喷'],
  [21,278.3,'认真的雪','雪漫穹顶'],
  [9,201.34,'渡','浪过屋檐'],
  [37,235,'洛城','天女散花'],
  [11,295.46,'凤毛麟角','飞火流羽'],
  [27,154.2,'淘金热','逆流金瀑'],
  [30,246.58,'绅士','双蝶掠过穹顶'],
  [34,353.82,'跃','银鱼跃出海面'],
  [22,193.84,'其实','穹顶玫瑰'],
  [18,259.88,'违背的青春','三翼越顶'],
  [12,247.3,'背过手','破笼尾声'],
  [32,186.42,'天外来物','星蓝礼花'],
  [35,62.14,'谢幕','金色焰火'],
  [0,200.35,'狐狸','琥珀狐火'],
  [6,202.65,'动物世界','双鹿越顶'],
  [19,267.85,'骆驼','赤霞烟海'],
  [24,216.6,'在那天回不去的路上','水岸 · 万灯齐放','water',lanternClimax],
  [21,313.8,'认真的雪','水岸 · 冰雪消融','water',snowMarks.release],
  [35,70.37,'谢幕','水岸 · 金泉焰火','water',finaleBreak]
]
// Several views share a track. Select the last entrance reached, even
// when the audience comes back to the programme after a backward seek.
export function outsideViewIndex(id,s,views=outsideViews){
  const hit=views.findLastIndex(([part,start])=>part===id&&start<=s+1e-7)
  return hit<0?views.findIndex(([part])=>part===id):hit
}

// Timings are local to each recording. A lift may start on the attack or
// the previous bar. Never launch into the spoken pause before the release.
// [ignition, three breaks relative to ignition, colour, shape, strength]
export const canopySalvos={
  0:[[openingMarks.jets,[1.35,2.1,2.985],0xffaa28,2,.9]],
  2:yexinMarks.sparks.map((t,i)=>[t,[1.32,1.94,2.49],i?0xff9131:0xf34717,2,.89]),
  12:[[cageMarks.finale,[1.24,1.81,2.48],0xdbedff,3,.72],
    [cageMarks.answer,[1.53,2.08,2.75],0xf21907,1,.84]],
  17:[[hitTime,[1.2,1.9,2.69],0xff288a,3,1],
    [fanTime,[1.12,1.98,3.36],0xff9ace,2,.91]],
  31:[[yiwaiHit,[2,3,4].map(n=>yiwaiBeat*n),0xff883a,4,1],
    [yiwaiHit+16*yiwaiBeat,[2,4,5].map(n=>yiwaiBeat*n),0xdc94ff,1,.71],
    [269.74,[1.41,2.31,3.02],0xffac3d,2,1]],
  32:[[tianwaiMarks.sparks,[1,1.5,2].map(n=>tianwaiMarks.beat*n),0x439cff,3,.95]],
  37:[[103.32,[1.13,2.09,4.12],0xff9c24,2,.73],
    [194.84,[1.3,2.36,3.74],0xff6437,1,.84],
    [238.5,[1.61,3.06,4.92],0xffb637,2,1]]
}
const clamp=x=>Math.max(0,Math.min(1,x))
const ramp=(a,b,t)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}
const live=q=>!q.preview&&!q.pattern&&!q.recap&&q.houseUp<.995&&q.hold<.99
// The motif changes the physical distribution of sparks. It never rotates
// toward the camera. The second pink hit trails down instead of repeating
// the faceted first hit. Leave the central '100' at its original height.
export const motifs={round:0,facet:1,prism:2,planet:3,peony:4,diadem:5,fan:6}
const finaleBeats=[gathering,gathering+1.06,gathering+2.36]
function motifAt(id,shape){
  if(id===17)return shape===3?motifs.facet:motifs.diadem
  if(id===31)return shape===4?motifs.prism:shape===2?motifs.diadem:motifs.round
  if(id===32||id===34&&shape===1)return motifs.planet
  if(id===37)return motifs.peony
  if(id===35&&shape===1||id===27)return motifs.diadem
  return motifs.round
}
export function highBreak(q){
  if(!live(q))return null
  const {s,part,salvo}=q
  const dim=(1-q.houseUp)*(1-q.hold)*clamp(1-(q.effect?.dark??0))
  if(salvo?.type===effects.century[0]){
    const {age,strength,color}=salvo
    return {age,bursts:finaleBeats,color,shape:2,motif:motifs.fan,strength:strength*dim}
  }
  if(salvo?.bursts){
    const {bursts,color,strength,age}=salvo
    const shape=salvo.type===effects.willow[0]?2:1
    return {age,bursts,color,shape,motif:motifAt(part.id,shape),strength:strength*dim}
  }
  const cue=canopySalvos[part.id]?.findLast(([start])=>s>=start-1e-7)
  if(!cue)return null
  const [start,bursts,color,shape,strength]=cue
  const age=Math.max(0,s-start),last=bursts[2]+(shape===2?4.27:3.26)
  if(age>=last)return null
  return {age,bursts,color,shape,motif:motifAt(part.id,shape),strength:strength*dim*(1-ramp(last-.64,last,age))}
}

// Travel: falling through the oculus, rolling crests, helix, fountains,
// floating flocks, reeds following the music, expanding paper, or orbit.
// Cut: flake, spray, spark, leaf, petal, butterfly, kite, card, diamond,
// iridescent bubble or fish. Count is a cap, the score opens each bank.
export const profiles={
  snow:    [1,1,31920,.25,.66],
  sea:     [2,2,15040,.47,.86],
  sand:    [3,3,13860,.29,.58],
  gold:    [4,3,20480,.43,.88],
  phoenix: [3,4, 5240,.86,.74],
  grove:   [8,3, 9820,.48,.83],
  petals:  [5,5,10120,.51,.66],
  duet:    [5,6, 2100,1.24,.74],
  rose:    [5,5,13240,.78,.76],
  theatre: [5,8, 3990,.9,.62],
  paper:   [5,7, 2040,1.7,.85],
  forge:   [6,3,13744,.34,.75],
  ash:     [1,1,16810,.37,.7],
  shards:  [8,9, 5340,.71,.87],
  river:   [2,2,12400,.45,.71],
  bubbles: [8,10,3460,1.09,.61],
  silk:    [3,3,11920,.43,.79],
  reef:    [2,11,4620,1.07,.82],
  keys:    [6,8, 5900,.62,.62],
  chime:   [8,9, 6110,.68,.84],
  binary:  [3,3, 9180,.48,.76],
  fox:     [8,4, 5360,.57,.56],
  orchard: [5,5, 9090,.65,.67],
  diamond: [7,9,13800,.56,.62],
  colour:  [7,8,18420,.57,.7],
  bloom:   [5,5,14840,.76,.73],
  crown:   [6,3,11400,.37,.83],
  stars:   [8,3, 6350,.38,.73]
}
const profileNames=Object.fromEntries(Object.keys(profiles).filter(k=>weather[k]).map(k=>[weather[k],k]))
export function horizonCue(q){
  if(!live(q))return null
  const {s,air,part,luo,diamond,yiwai,effect}=q
  const gate=(a,b,c,d)=>ramp(a,b,s)*(1-ramp(c,d,s))
  const gain=(1-q.houseUp)*(1-q.hold)*clamp(1-(effect?.dark??0))
  function field(key,amount,low,high,time=s,wind=0,phase=0,signal=0){
    const [motion,cut,count,size,light]=profiles[key]
    const density=clamp(amount)*gain
    if(density<.001)return null
    return {key,motion,cut,count,size,light,density,low,high,time,wind,phase,signal}
  }
  if(air){
    if(air.kind===weather.lanterns)return null
    const key=profileNames[air.kind]
    if(!key)return null
    const {time,low,high,wind,sky,density,force,age}=air
    // air.time already includes pauses and reversals. Travel the very
    // same integral at altitude so a seek has no warm-up or state.
    const strength=key==='snow'?density:key==='phoenix'?sky*.75+density*.25:
      key==='rose'?density*(.3+.56*wind+.14*sky):Math.max(density*.91,sky)
    const phase=key==='gold'||key==='duet'?sky:key==='reef'?air.surf?.u??0:
      key==='sea'?air.pod?.[0].air??0:air.bearing??air.still??0
    const travel=key==='ash'?time-2*rampTime(time,255.83,258.37):time
    return field(key,strength,low,high,travel,wind,phase,force*Math.exp(-age*2.4))
  }
  if(diamond){
    const age=s-hitTime,late=s>=fanTime
    const amount=gate(hitTime,hitTime+.44,174.08,186.4)+gate(fanTime,fanTime+.57,239.2,246.3)
    return field('diamond',amount*diamond.blackout,0xfe0646,0xffacda,late?s-fanTime:age,.6,late?1:0,diamond.hit)
  }
  if(yiwai){
    const tail=s>=269.74
    const amount=gate(yiwaiHit,yiwaiHit+.48,218.6,236)+gate(269.74,271.15,279,287.58)
    return field('colour',amount,tail?0xff7521:0xc137ff,tail?0xffe882:0x68e4ff,
      tail?s-269.74:yiwai.age,.83,tail?1:0,yiwai.pulse)
  }
  if(luo){
    const t=casts.findLast(a=>a<=s)
    const petals=.41*gate(104.45,108.14,154,163)+.73*gate(174.44,181,188,194.84)+gate(194.84,197,250,261)
    return field('bloom',petals,0xf62713,0xffc66c,s,luo.rain,luo.gold,t==null?0:Math.exp((t-s)*1.38))
  }
  if(effect?.tianwai){
    const age=s-tianwaiMarks.paper
    return field('colour',gate(tianwaiMarks.paper,190,204.7,226.15),0x156afd,0xb1fcff,age,.56,2,effect.pulse)
  }
  if(effect?.athena){
    // Floating sparks only, preserving the unobstructed circular carriage.
    return field('stars',effect.live*(.32*effect.gold+.59*effect.chorus+.35*effect.ocean),0xff5a21,0xf5eaff,s,.2,0,effect.bass)
  }
  if(effect?.cage){
    return field('crown',gate(cageMarks.finale,251.1,279.4,cageMarks.out),0x870a06,0xffd3ae,s,.7,0,effect.pulse)
  }
  if(effect?.yexin){
    return field('crown',gate(211.1,212.8,223.4,231)+gate(yexinMarks.sparks[1],261,264.1,267.53),0xed2508,0xffc653,s,.65,0,effect.gold)
  }
  if(effect?.overture){
    return field('crown',gate(openingMarks.fan,324,325.4,327)+gate(openingMarks.jets,339.47,343.1,346.8),0xf7220e,0xffe897,s,.94,0,effect.pulse)
  }
  if(part.id===35||part.id===34&&s>580){
    const local=part.id===34?s-628:s
    const start=ramp(-40,-31,local)*(1-ramp(20.1,43,local))
    const encore=ramp(61.82,64.06,local)*(1-ramp(68,72,local))
    return field('stars',.61*start+.85*encore,0x7e4cff,0xffe3bf,local,.4)
  }
  return null
}
