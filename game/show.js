import {lightSample} from './live-light.js'
import {machinery} from './machinery.js'
import {diamondCue} from './pink-diamond.js'
import {yiwaiCue} from './yiwai.js'
import {venueCue} from './venue-cues.js'
import {recallStart,recallEnd} from './recap.js'
import {programmeAt} from './programme.js'
import {concertCue,salvoAt,localTime} from './concert-cues.js'
import {bowAt} from './curtain-cue.js'
import {skyCue} from './sky-cues.js'
// The order and part lengths are transcribed from the public Ganzhou 100th-show list.
// Following artistic cues are an approximation, not the touring desk's show file.
const programme=`
05:50 ember fox 0.74 52 81 16 72 狐狸
02:59 lunar mask 0.39 80 31 88 04 转场 01
04:29 flame mask 1.08 86 91 46 14 野心
04:12 honey bars 1.25 47 88 41 64 金斧子银斧子
03:14 pearl talk 0.38 68 12 89 32 互动
03:59 bruise mask 0.57 94 54 28 68 丑八怪
05:52 moss fox 0.88 54 87 52 94 动物世界
03:13 cyan bars 0.45 45 15 24 86 转场 02
04:35 bruise mask 0.63 68 73 12 74 怪咖
04:13 blue tide 0.45 61 11 85 34 渡
04:23 honey crown 0.93 76 87 44 81 我的雅典娜
06:30 flame crown 1.10 36 86 12 95 凤毛麟角
04:47 pearl tide 0.61 14 43 69 12 背过手
01:58 lunar bars 0.54 83 92 45 16 转场 03
03:46 moss mask 0.43 82 28 39 74 转场 04
04:58 flame bars 1.18 37 94 68 38 造物
06:27 blue tide 0.65 13 57 14 82 念
04:27 rose diamond 0.91 41 78 55 98 粉钻
06:06 bruise bars 1.13 14 54 96 24 违背的青春
06:41 ember tide 0.66 75 38 72 86 骆驼
03:17 blue mask 0.41 67 43 81 12 转场 05
05:55 ice snow 0.55 16 69 37 94 认真的雪
04:59 blue tide 0.48 31 13 65 74 其实
03:58 flame bars 0.84 87 49 17 76 媚人
04:28 rose tide 0.50 54 46 14 82 在那天回不去的路上
02:48 honey talk 0.85 23 79 47 19 乐队介绍
09:56 pearl piano 0.37 75 12 21 86 最好 / 刚刚好 / 哑巴 / 你还要我怎样 / 爱好 / 像风一样
03:15 honey bars 1.14 41 72 91 28 淘金热
18:00 ember piano 0.54 41 58 82 15 点歌 · 女鞋 / 为了遇见你
03:18 lunar piano 0.51 31 14 51 76 点歌 · 像风一样
05:06 pearl piano 0.46 64 14 69 28 绅士
04:52 flame mask 1.19 38 92 61 32 意外
17:59 blue stars 0.67 58 91 43 66 天外来物 / 百场回顾 / 互动 / 深深爱过你 / 演员
02:01 pearl stars 0.43 12 58 86 34 演员
10:28 honey crown 0.86 64 36 82 96 跃
02:21 honey finale 0.94 95 87 74 21 谢幕
`
export const colors={
 chalk:[0x91725e,0xffeee2],dusk:[0x421f28,0xf9c299],forest:[0x066044,0xb4f8af],ruby:[0x99001e,0xff8e69],opal:[0x3268bc,0xe7fffc],
 ember:[0xf46622,0xffdf95],flame:[0xff1504,0xff964d],honey:[0xff982d,0xffe8b8],
 lunar:[0x3936e2,0xb3b2ff],blue:[0x124deb,0x82dfff],ice:[0x2d9ada,0xe4ffff],cyan:[0x0577b6,0x73fffa],
 rose:[0xec207d,0xffd7f3],bruise:[0x8d28ce,0xff83b8],pearl:[0x7990c2,0xffffed],moss:[0x039489,0xe2ff80]
}
export const pad=n=>String(n).padStart(2,'0')
export const clock=(t,full=false)=>[...((t>=3600||full)?[Math.floor(t/3600)]:[]),Math.floor(t/60)%60,Math.floor(t)%60].map(pad).join(':')
export let total=0
export const tracks=programme.trim().split('\n').map((row,id)=>{
  const [ms,hue,scene,pace,a,b,c,d,...name]=row.split(' ')
  const duration=ms.split(':').reduce((s,n)=>s*60+Number(n),0)
  const data={id,start:total,duration,name:name.join(' '),hue,scene,pace:+pace,levels:[a,b,c,d].map(v=>v/100)}
  total+=duration
  return data
})
export const clamp=(x,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x))
export const fade=(l,r,x)=>{const t=clamp((x-l)/(r-l));return t*t*(3-2*t)}
export function locate(t){let i=0;while(i<tracks.length-1&&tracks[i+1].start<=t)i++;return tracks[i]}
export const commands=['中台升降','翻转屏','聚光灯','看台灯']
export const keys=['KeyJ','KeyK','KeyL','Semicolon']
// Scenic palettes change within each number. The whole-second programme
// and the composition at 01:01 of the opening are based on the public record.
// Cue points beyond those observations are estimates for this simulation.
const looks=[
 'chalk dusk ember','opal lunar cyan','ruby flame ember','pearl ruby honey',
 'pearl honey pearl','opal forest flame','dusk ember honey','cyan lunar blue',
 'bruise ruby lunar','blue cyan opal','ember ember honey','ruby flame honey',
 'pearl dusk pearl','lunar cyan pearl','forest moss cyan','blue flame ruby',
 'blue lunar opal','ruby opal rose','bruise flame honey','dusk ember honey',
 'blue opal ice','ice opal ice','blue lunar pearl','ruby pearl flame',
 'rose pearl dusk','honey flame honey','pearl honey blue','honey ember honey',
 'dusk honey rose','lunar blue opal','pearl dusk pearl','ruby flame lunar',
 'blue lunar pearl','pearl honey pearl','honey ember opal','opal ice pearl'
].map(s=>s.split(' '))
const curtains=[0,.85,.18,.52,.05,.31,.27,.87,.19,.51,.35,.64,.24,.84,.86,.44,.38,.15,.37,.42,.8,.1,.32,.52,.22,.08,.03,.46,.04,.04,.07,.43,.25,.05,.18,.04]
export const motorsAt=machinery(tracks)
// Accumulate the motor clock in both directions from the measured P18 cue.
// Keep the audience and desk reactions independent of the motor's phase.
const origins=[]
origins[17]=0
for(let i=16;i>=0;i--)origins[i]=origins[i+1]-tracks[i].duration*tracks[i].pace
for(let i=18;i<tracks.length;i++)origins[i]=origins[i-1]+tracks[i-1].duration*tracks[i-1].pace
// Use the actual two neighbouring half-second traces. A chapter boundary
// is not necessarily a blackout. The levels are estimates from wide shots.
const joins=tracks.map((p,i)=>{
  if(!i)return 0
  const previous=tracks[i-1]
  const level=(id,s)=>{
    const c=lightSample(id,s,new Float32Array(9))
    return Math.max(...c.slice(0,3),...c.slice(3,6).map(x=>x*.58),...c.slice(6).map(x=>x*.62))
  }
  return fade(3,72,Math.min(level(i,.25),level(i-1,previous.duration-.35)))
})
export function rigTime(id,s){return origins[id]+s*tracks[id].pace}

export function sample(t,boost=[0,0,0,0],beat=0,preview=false){
  const part=locate(t),s=clamp(t-part.start,0,part.duration),r=s/part.duration
  const {id,scene,pace,levels}=part
  const opening=id<=1?1:id===2?1-fade(20,53,s):0
  const act=r<.34?0:r<.68?1:2
  const diamond=id===17?diamondCue(s,fade):null
  const yiwai=id===31?yiwaiCue(s,fade):null
  const effect=preview?null:venueCue(id,s,fade)
  const cue=programmeAt(id,s)
  const recap=id===32?fade(recallStart,recallStart+1,s)*(1-fade(recallEnd-1,recallEnd,s)):0
  const hue=diamond?.hues??looks[id][act]
  const phase=s*pace
  const spot=scene==='talk'||scene==='piano'
  const song=scene==='fox'||scene==='diamond'||scene==='crown'||scene==='piano'||scene==='finale'
  const step=Math.min(2,Math.floor(r*3)),w=fade(.08,.82,r*3-step)
  const rise=levels[step]*(1-w)+levels[step+1]*w
  const energy=clamp(.12+rise*.43+pace*.23+Math.sin(phase*.29)*.11+beat*.25+boost[2]*.42,.05,1.25)
  const bar=phase/19+id*.47,cycle=bar-Math.floor(bar)
  const gate=fade(0,.18,cycle)*(1-fade(.62,.95,cycle))
  const intro=fade(0,id===0?8:3.2,s),exit=1-fade(part.duration-4,part.duration,s)
  const enter=fade(0,2.8,s),leave=fade(0,3.7,part.duration-s)
  const concertActive=!preview&&!recap
  const arrangement=concertActive?concertCue(id,s,fade):null
  const salvo=concertActive?salvoAt(id,s):null
  const air=concertActive?(effect?.air??skyCue(id,localTime(s),fade)):null
  // The recording is split in the middle of 像风一样 and 演员. Keep
  // both joins continuous. Elsewhere return to the shared transition.
  if(arrangement){
    if(id!==29&&id!==33)arrangement.gain*=enter
    if(id!==28&&id!==32)arrangement.gain*=leave
  }
  const blend=(base,key)=>arrangement?base+(arrangement[key]-base)*arrangement.gain:base
  const inLight=id===0?.18:joins[id]
  const outLight=id===tracks.length-1?.92:joins[id+1]
  // The spotlight follows the walk out. The surrounding banks stay low
  // until the cards illuminate for 演员.
  const walk=id===32?fade(907,912,s)*(1-fade(955,965,s)):0
  // Come out of the preceding blackout at the film's low house level.
  const fadeIntoFilm=id===32&&s>=recallStart&&s<recallStart+1
  const onstage=fadeIntoFilm?.038*recap:(spot?.64:1)*(1-.962*recap)*(1-.927*walk)
  const light=blend(yiwai?.light??diamond?.light??(inLight*(1-enter)+outLight*(1-leave)+(effect?.light??onstage)*enter*leave),'light')
  const rigPhase=rigTime(id,s)
  // Reorient from the preceding fan while the new rig comes up.
  let handoff=null
  if(id&&s<2.4&&!diamond){
    const prev=tracks[id-1]
    handoff={previous:programmeAt(id-1,prev.duration-.005).beams,travel:fade(0,2.4,s)}
  }
  const motors=motorsAt(t)
  const lift=clamp(motors.lift+boost[0])
  const snow=id===10?0:scene==='snow'?(effect?.snow??0):scene==='crown'&&rise>.66&&id!==34&&id!==11?2:0
  const slot=(a,b,c,d)=>fade(a,b,s)*(1-fade(c,d,s))
  // Prominent changes visible in the Ganzhou recording, blended across a few seconds.
  const houseUp=id===35?fade(84,87,s):0
  const enclosure=effect?.athena?effect.wall:0
  // DNA, water and the final blue band share the same physical lower panels.
  // A change of video content does not imply a new mechanical cue.
  const linkage=id===8?1:id===19?slot(67,94,167,216):0
  const flip=clamp(motors.flip+boost[1])
  const panelMoment=effect?.cage?effect.wall:id===15?slot(147,189,230,251):id===23?slot(16,53,139,191):
    yiwai?yiwai.chase:id===32?slot(11,37,138,167):id===3?slot(13,35,122,147):id===5?slot(66,97,138,166):
    id===8?linkage:id===9?slot(24,56,219,244):id===10?enclosure:id===21?slot(103,138,214,260):diamond?1:
    id===35?fade(0,6,s):id===2?slot(0,5,31,62):id===26?slot(0,8,136,172):
    id===6?slot(55,91,202,241):id===34?fade(403,448,s):0
  const theatre=opening+(1-opening)*clamp(curtains[id]*(1.02-.62*gate))
  const reveal=fade(0,7,s)*(1-fade(part.duration-7,part.duration-1,s))
  const wall=clamp(Math.max(theatre,panelMoment*.97,houseUp)+(1-reveal)*.16)
  const spray=effect?.arc??0
  // The touring standby card dissolves during the first bars. Everything stays
  // on the same Ganzhou clock, including when the viewer scrubs to the opening.
  const hold=id===0?1-fade(10,13,s):0
  const flare=id===0?fade(6,8,s)*(1-fade(11,14,s)):0
  // TB 5 IP zoom. Keep the shafts narrow in the large fan cues and
  // soften them for intimate sections. The desk can take over at any time.
  const beamZoom=blend(yiwai?.zoom??diamond?.zoom??effect?.zoom??(spot?.23+.19*(1-gate):(.008+.072*(1-gate)**2)*(1-panelMoment)),'zoom')
  const house=blend(yiwai?.house??diamond?.house??effect?.power??(.16+energy*.47),'house')
  const autoSpot=effect?.athena ? 0 : effect?.cage ? .11*effect.chorus+.06*effect.wall :
    effect?.tianwai ? .67*effect.fan+.12*effect.chorus : diamond?0:gate*.2
  return {yiwai,diamond,effect,recap,cue,handoff,rigPhase,beamZoom,hold,flare,houseUp,enclosure,linkage,part,scene,hue,pace,s,t,phase,r,energy,light,gate,spot,rise,opening,wall,spray,act,panelMoment,
    ...motors,lift,flip,snow,arrangement,salvo,air,curtain:concertActive?bowAt(id,s,fade):null,
    power:clamp(house*(fadeIntoFilm?.34*recap:1-.66*recap)*(1-.83*walk)+boost[3]*1.1),
    spotlight:clamp((yiwai?.rail??autoSpot)*(1-recap)+boost[2]),
    focus:clamp((song?.81:.18)+gate*.32+boost[0]*.55)*intro*exit,
    beams:diamond?(id+Math.floor(phase/16))%5:cue.beams,boost,beat}
}
