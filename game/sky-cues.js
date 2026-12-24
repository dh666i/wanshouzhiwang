import {weather,waveAt,rampTime,breachArc} from './weather-cues.js'
import {duetCue} from './duet-cues.js'
import {theatreCue,paperCue} from './encore-air.js'
import {forgeCue,ashCue,mirrorCue} from './metal-cues.js'
import {motionTime} from './song-joins.js'
import {riverCue} from './river-cues.js'
import {bubbleCue,silkCue} from './illusion-cues.js'
import {reefCue} from './reef-cues.js'
import {keyCue} from './key-cues.js'
import {requestCue,foxCue,treeCue} from './story-cues.js'

// Airborne choreography uses the recording clock. The position is sampled
// directly even on a seek into the middle of a bank, glide or downstroke.
const emberHits=[
  [107.97,.57],[117.45,.39],[125.06,.43],[130.73,.6],
  [200.46,.62],[206.29,.56],[215.95,.63],[222.11,.57],[227.82,.61],
  [255.6,.51],[260.35,1],[263.89,.58],[268.49,.97],[272.67,.61],[278.38,.95],[284.07,.79],
  [294.34,.7],[296.7,.85],[301.16,.93],[307.04,.79],[312.54,.67],[318.23,.74],
  [337.22,.55],[342.47,.86],[347.9,.96],[352.41,.75]
]
// start, glow, fade, end, azimuth, angular speed, downbeats.
// Local +Z is the bill, +X the right wing. A slewing flight path shows
// the feather fan from the front as well as in profile from the terraces.
export const flights=[
  [255.6,261.26,282.39,288.59,-1.35,.137,[260.35,263.89,268.49,272.67,276.22,278.38,282.39,285.69]],
  [294.34,297.81,318.23,324.16,1.43,-.151,[295.46,299.49,301.16,303.77,307.04,310.87,313.98,318.23,322.51]],
  [336.75,339.33,349.81,354.34,-1.23,.163,[337.22,339.33,342.47,346.25,350.6,352.41]]
]
function stroke(s,beats){
  let i=beats.findLastIndex(t=>t<=s)
  i=Math.min(beats.length-2,Math.max(0,i))
  const part=(s-beats[i])/(beats[i+1]-beats[i])
  return (i+part)*2*Math.PI
}
export function phoenixAt(s,fade){
  const index=flights.findIndex(([a,,,b])=>s>=a&&s<b)
  if(index<0)return null
  const [start,inAt,outAt,end,origin,speed,beats]=flights[index]
  const rise=fade(start,inAt,s),exit=fade(outAt,end,s)
  const a=origin+(s-start)*speed,sign=Math.sign(speed)
  const wave=stroke(s,beats)
  const turn=fade(inAt,inAt+7,s)
  const y=45+3.4*turn+3*Math.cos(a*2.07)+.94*Math.cos(wave-1.04)
  const x=59*Math.sin(a),z=33*Math.cos(a)-3
  const yaw=Math.atan2(sign*59*Math.cos(a),-sign*33*Math.sin(a))
  const pitch=.15+.48*(1-turn)+.21*exit+.07*Math.cos(wave-.28)
  const roll=sign*(.24+.39*Math.sin(a*1.61+.41))-.11*Math.sin(wave)
  const arc=breachArc(s,299.49,307.04,310.87,320.18)
  const air=arc.lift
  return {x:x*(1+.21*air),y:y-9*(1-rise)+9*exit+52*air,z:z*(1+.18*air),
    yaw,pitch:pitch+Math.atan(5.2*arc.slope)*.71,roll,wave,azimuth:a,air,
    strength:fade(start,inAt-.54,s)*(1-exit),scatter:1-rise+exit,scale:index===1?1.08+1.02*air:1}
}
function flameCue(s,fade){
  const gate=(a,b,c,d)=>fade(a,b,s)*(1-fade(c,d,s))
  const glow=.32*gate(104,107.97,129,138)+.55*gate(195.99,200.46,222.11,231.62)
  const first=gate(252.51,260.35,282.39,290),returning=gate(294.34,299.49,318.23,325.58)
  const last=gate(335.31,339.33,349.81,354.34)
  const sky=first+returning+last
  const flight=phoenixAt(s,fade)
  if(!(sky+glow)&&!flight)return null
  return {kind:weather.phoenix,density:.83*sky+glow,time:s,wind:sky,sky:flight?.strength??0,
    bearing:flight?.azimuth??0,still:0,...waveAt(s,emberHits),low:0xe02c06,high:0xffce60,flight}
}

const groveHits=[
  [78.81,.49],[89.16,.53],[94.28,.43],[109.98,.66],[119.92,.8],[130.63,.79],[142.17,.88],
  [153.94,.6],[164.25,.44],[172.24,.25],[181.28,.4],[186,.84],[188.58,.49],[191.06,.56],
  [196.15,.75],[204.03,.78],[215.6,.96],[220.42,.87],[226,.75],[236.81,.48]
]
// P07. A pair steps out below the suspended prop, acknowledges the bell
// and disintegrates into fireflies before the percussion break.
export function deerAt(s,i,fade){
  const t=s-(i?.54:0)
  if(t<176.48||t>=202.73)return null
  const side=i?1:-1
  const step=fade(177.76,186,t)
  const close=fade(186,189.86,t)
  const stepBack=fade(194.26,199.12,t)
  const form=fade(176.48,181.28,t)
  const dissolve=fade(196.15,202.73,t)
  const pause=fade(184.32,186,t)*(1-fade(194.26,196.15,t))
  const x=side*(20.2-14.84*step-1.64*close+2.04*stepBack)
  const z=13.05+2.67*step+.55*Math.sin(step*3.14)+(i?.66:-.66)
  const gait=fade(177.76,179.64,t)*(1-fade(184.62,186.2,t))+.21*fade(186.2,187.41,t)*(1-fade(189,189.86,t))
  const bow=.62*fade(186.35,188.92,t)*(1-fade(189.86,191.06,t))+
    .36*fade(192.54,194.26,t)*(1-fade(195.32,196.15,t))
  return {x,z,side,scale:i?.94:1,yaw:side*(.25-.13*pause+.42*stepBack)+(i?Math.PI:0),
    phase:Math.abs(x)*2.59,gait,bow,scatter:1-form+dissolve,
    strength:fade(176.48,180.92,t)*(1-dissolve)}
}
// The two silhouettes below the bell disappear first. Their echoes
// follow opposite sides of the ellipse. The body axis follows the
// tangent, with different apex times so a crossing reads from both ends.
export const stagSteps=[201.35,204.03,208.8,212.17,215.6,220.42,224.82,229.42,233.95]
export function stagRun(s,i){
  const t=s-(i?.84:0)
  const {sin,cos,PI}=Math
  const gate=(a,b)=>{
    const k=Math.max(0,Math.min(1,(t-a)/(b-a)))
    return k*k*(3-2*k)
  }
  const rise=gate(201.35,210.2),exit=gate(225.53,233.95)
  const gather=gate(201.35,205.52)*(1-gate(229.42,233.95))
  const j=Math.min(stagSteps.length-2,Math.max(0,stagSteps.findLastIndex(v=>v<=t)))
  const stride=stagSteps[j+1]-stagSteps[j]
  const phase=2*PI*(j+(t-stagSteps[j])/stride)
  const a=(t-215.6)*.228+1.07+i*PI
  const rx=58,rz=35
  const x=rx*cos(a),z=rz*sin(a)
  const y=46+(i?58:47)*rise-41*exit+4.6*cos(phase)+3.4*sin(2*a)
  const yaw=Math.atan2(-rz*cos(a),-rx*sin(a))
  const scale=(i?6.73:7.87)*(.52+rise*.48-.28*exit)
  const tilt=.25*(1-rise)-.29*exit-.18*sin(phase)
  return {x,y,z,yaw,tilt,scale,phase,gather,side:i?1:-1,scatter:1-gather}
}
function groveCue(s,fade){
  const gate=(a,b,c,d)=>fade(a,b,s)*(1-fade(c,d,s))
  const glints=.31*gate(77.4,94.28,116,119.92)+.61*gate(112.74,130.63,153.94,167.91)
  const growth=gate(169.28,183.12,229.25,240.6)
  const focus=gate(176.48,181.28,197.32,204.03)
  if(!(growth+glints))return null
  const run=gate(204.03,215.6,225.25,236.81)
  const herd=s>201.35&&s<234.79?[stagRun(s,0),stagRun(s,1)]:null
  return {kind:weather.grove,density:glints+growth*(.56-.19*focus+.44*run),wind:run,sky:growth,still:focus,
    time:s,low:0x008e77,high:0xffeb7b,...waveAt(s,groveHits),pair:[deerAt(s,0,fade),deerAt(s,1,fade)],herd}
}

// The encore crosses a recording boundary at 1080. Keep one clock for
// the whole phrase, including flutter, the swell and the moving lights.
const windHits=[
  [[470.58,.17],[479.82,.22],[486.28,.3],[491.57,.76],[495.3,.4],[499.18,.78],
    [504.16,.72],[508.22,.92],[513.06,.7],[517.65,.53],[524.48,.77],[529.42,.37],
    [533.01,.86],[540.19,.9],[544.53,.78],[550.33,1],[552.65,.8],[556.96,.74],[562.47,.47],[566.21,.42]],
  [[1018.96,.24],[1027.51,.38],[1039.52,.37],[1043.81,.53],[1056.3,.43],[1060.91,.87],
    [1064.77,.45],[1067.8,.82],[1070.12,.79],[1076.76,.92],[1080.12,.6],[1084.41,.55],
    [1089.44,.52],[1094.02,.47],[1099.25,.8],[1104,.81],[1106.26,.88],[1111.86,.81],
    [1114.66,1],[1119.96,.83],[1123.77,.76],[1131.14,.62],[1134.11,.3]]
]
export function windCue(id,s,fade){
  const reprise=id!==26
  const t=motionTime(id,s)+(id===29?1080:0)
  const [start,open,lift,rise,calm,quiet,restart,crest,peak,fall,end]=reprise?
    [1018,1060.75,1067.8,1076.2,1084.46,1091.51,1099.25,1106.04,1114.65,1123.33,1141]:
    [469.7,492,499.18,508.27,517.44,524.48,533.01,540.17,549.24,558.38,571]
  if(t<start||t>=end)return null
  const gate=(a,b,c,d)=>fade(a,b,t)*(1-fade(c,d,t))
  const verse=gate(start,open-1.5,fall,end)
  const first=gate(open-2,lift,calm,quiet)
  const second=gate(restart-5,restart+1.4,fall,end)
  const wind=.73*gate(open,lift,calm,quiet)+gate(restart,crest,fall,end)
  const sky=.83*gate(lift-2,rise,calm,quiet)+gate(crest-2,peak,fall,end-2)
  const clock=.48*(t-start)+.87*(rampTime(t,open,lift)-rampTime(t,calm,quiet))+
    1.18*(rampTime(t,restart,crest)-rampTime(t,fall,end))
  const front=waveAt(t,windHits[+reprise])
  return {kind:weather.petals,density:.23*verse+.47*first+.77*second,wind,sky,still:0,
    time:clock,...front,low:reprise?0x724bc3:0x3559cd,high:reprise?0xffbecf:0xbffbff}
}

// Two lantern processions. The first follows the cool roof wash. After
// the bridge the terraces answer in two larger sets of staggered banks.
const lanternHits=[
  [76.2,.24],[79.22,.29],[83.92,.4],[89.88,.49],[92.34,.38],[97.4,.77],[101.09,.54],[104.82,.74],
  [107.66,.76],[112.81,.56],[117.92,.62],[120.49,.79],[127.26,.9],[134.29,.48],[138.61,.42],
  [144.98,.77],[148.18,.53],[151.63,.63],[156.17,.44],[160.22,.53],[166.03,.62],[168.83,.59],
  [171.39,.78],[175.53,.83],[179.04,.74],[184.09,.71],[186.56,.94],[190.4,1],[196.9,.88],
  [202.01,.83],[205.56,.65],[209.23,.93],[214.49,.61],[218.62,1],[222.35,.83],[228.37,.42]
]
export const lanternReleases=lanternHits.filter(([s])=>s>=168.83&&s<=222.35).map(([s])=>s)
export const earlyLanterns=[83.92,89.88,97.4,104.82,112.81,117.92,120.49]
export const earlyOut=144.98
// P25: red/blue fan at 190.40, quiet roof at 205.56, turquoise seats
// and amber wall at 218.62, white roof at 222.35. The sky choreography
// is an extension. It spans several hits so it cannot use waveAt's age.
export const lanternClimax=218.62
export function lanternPhrase(s,fade){
  const at=lanternClimax
  return {
    gather:fade(202.01,214.49,s)*(1-fade(at,225.12,s)),
    spread:fade(at,225.12,s),
    flare:fade(at,at+.86,s)*(1-fade(222.35,229.97,s)),
    cool:fade(209.23,at,s)*(1-fade(222.35,229.97,s))
  }
}
export function lanternCue(s,fade){
  if(s<=75.7||s>=242.5)return null
  const gate=(a,b,c,d)=>fade(a,b,s)*(1-fade(c,d,s))
  const warm=.25*gate(75.7,89.88,134,144.98)
  const arc=gate(93.41,117.84,129.98,144.98)
  const last=gate(162.95,190.4,218.62,240.15)
  const sky=gate(97.4,104.82,134.29,144.98)+gate(166.03,179.04,224,242.5)
  const mass=.52*gate(earlyLanterns[0],112.81,134.29,earlyOut)+gate(168.83,191.82,221.82,237.6)
  const density=warm+.47*arc+.19*gate(144.98,152.18,165,176)+last
  return {kind:weather.lanterns,density,sky,time:s,wind:mass,still:arc+last,
    low:0xf02e0b,high:0xffcb63,lantern:lanternPhrase(s,fade),...waveAt(s,lanternHits)}
}

const roseHits=[
  [51.92,.29],[55.88,.27],[61.9,.44],[66.43,.53],[72.1,.45],[77.21,.57],[80.75,.49],
  [84.99,.67],[94.04,.6],[101.76,.75],[106.41,.52],[110.33,.71],[114.62,.51],[117.99,.45],
  [144.29,.29],[149.28,.5],[151.64,.49],[159.01,.78],[164.3,.69],[166.4,.65],[168.49,.88],
  [172.45,.53],[176.93,.66],[182.18,.72],[186.37,.73],[192.95,.56],[198.49,.96],[202.6,.83],
  [206.92,.77],[210.6,.91],[212.17,.65],[213.74,.48],[220.09,1],[222.64,.68],[225.82,.92],[229.3,.38]
]
export function roseCue(s,fade){
  if(s<50.76||s>=236.5||(s>=128.5&&s<143.25))return null
  const gate=(a,b,c,d)=>fade(a,b,s)*(1-fade(c,d,s))
  const last=s>140
  const light=last?gate(143.25,159.01,228.7,236.5):gate(50.76,66.43,114.62,128.5)
  const open=last?.37*fade(159.01,168.49,s)+.27*fade(172.45,182.18,s)+.36*fade(186.37,198.49,s):
    .33*fade(61.9,72.1,s)+.44*fade(80.75,94.04,s)+.17*fade(101.76,110.33,s)
  const scatter=last?gate(211.2,216.8,217.37,220.1)+fade(225.82,234,s):fade(110.33,122.5,s)
  const sky=last?gate(155.61,165,228.7,235.8):gate(59.11,68.14,116.7,125.9)
  const size=last?1:.74
  return {kind:weather.rose,density:light,sky,wind:open,still:scatter,time:s,
    low:0xbe003e,high:0xffac8b,...waveAt(s,roseHits),size}
}

export function skyCue(id,s,fade){
  if(id===0)return foxCue(s,fade)
  if(id===32&&s<906)return treeCue(s,fade)
  if(id===3)return riverCue(s,fade)
  if(id===8)return bubbleCue(s,fade)
  if(id===23)return silkCue(s,fade)
  if(id===34)return reefCue(s,fade)
  if(id===28&&s<1018)return requestCue(s,fade)
  if(id===25||id===26&&s<469.7)return keyCue(id,s,fade)
  if(id===5)return mirrorCue(s,fade)
  if(id===15)return forgeCue(s,fade)
  if(id===16)return ashCue(s,fade)
  if(id===18)return paperCue(s,fade)
  if(id===32||id===33)return theatreCue(id,s,fade)
  if(id===22)return roseCue(s,fade)
  if(id===24)return lanternCue(s,fade)
  if(id===30)return duetCue(s,fade)
  if(id===11)return flameCue(s,fade)
  if(id===6)return groveCue(s,fade)
  if(id===26||id===28||id===29)return windCue(id,s,fade)
  return null
}
