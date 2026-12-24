import {weather,waveAt} from './weather-cues.js'

// The vocal pickup and the drum hits have slightly different clocks.
// Paths use the vocal cues. Light and wing shimmer use the recording.
const notes=[
  [63.99,.37],[73.18,.5],[77.14,.38],[82.36,.69],[86.44,.44],[91.39,.57],
  [101.92,.31],[104.3,.54],[109.16,.48],[116.56,.38],[117.11,.74],[126.47,.31],
  [181.04,.68],[185.27,.42],[190.54,.72],[193.7,.48],[199.05,.87],[203.15,.67],
  [213.7,.68],[220,.79],[225.27,.65],[233.08,.53],[236.85,.73],[241.59,.45],
  [246.58,.67],[250.5,.7],[253.68,.82],[258.95,.66],[261.33,.51],[265.28,.58],
  [267.12,.93],[271.84,.79],[275.28,.55],[275.79,.61],[279.41,.82]
]
const phrases=[
  // enter, offer, recoil, after, stay, return, touch, drift, leave
  [60.18,72.9,80.56,85.57,90.17,109.16,117.12,129.97,137.73],
  [177.12,190.1,198.24,202.89,207.22,224.96,233.08,241.47,249.18]
]
const last=[246.58,250.97,258.78,266.88,271.42,278.75,285]

// World-space movements. The near wing on each side hovers above the
// piano line. During the crossover the two paths separate in depth.
export function butterflyAt(s,index,fade){
  const side=index?1:-1
  if(s<60.18||s>=285||(s>=137.73&&s<177.12))return null
  const second=s>=177.12
  const [enter,offer,step,after,stay,back,touch,drift,leave]=phrases[+second]
  const t=s-enter
  const join=fade(enter,offer,s)
  const hold=fade(offer,offer+4.1,s)*(1-fade(step+.16,after,s))
  const shy=fade(step,step+(index?1.52:3.74),s)*(1-fade(after,stay+1,s))
  const round=fade(after,stay+4.32,s)*(1-fade(back-4,back+2,s))
  const meet=fade(back-5,touch,s)*(1-fade(touch+2,drift,s))
  const go=fade(touch+3,leave,s)
  const span=second?21.5:16.4
  const separation=span*(1-join)+join*(4.48-1.65*hold)+
    shy*(index?5.7:.46)+round*6.35-meet*1.51+go*(second?9.6:16.7)
  let x=side*separation
  let z=9.4+1.47*side+2.23*Math.sin(t*.31+side*.69)*(1-.62*hold)+round*3.1
  let y=8.59+.47*side+.97*Math.sin(t*.77+side)*(.79-.48*hold)+
    .81*Math.sin(join*3.14)-.96*shy+.58*meet+go*.71
  let tilt=side*(-.41+.16*hold+.75*shy+.26*round+.62*go)
  const [rise,hand,road,brow,pass,apart,end]=last
  const converge=fade(rise,hand+2.54,s)
  const circle=fade(hand,road+2.78,s)
  const cross=fade(brow,pass+2.31,s)
  const distance=fade(pass,apart+2.34,s)
  if(second&&s>rise){
    const reach=3.16+Math.sin(circle*Math.PI)*3.61-.52*fade(road,brow,s)
    const fly=side*reach*Math.cos(cross*Math.PI)-side*(26*distance)
    const loop=side*Math.sin(cross*Math.PI)
    const h=8.72+.52*Math.sin((s-hand)*.97+side)+1.29*loop+.86*distance
    const d=9.27+3.74*loop+side*(1.53+2.13*Math.sin(circle*2*Math.PI))+3.*distance
    x+=(fly-x)*converge
    y+=(h-y)*converge
    z+=(d-z)*converge
    tilt+=(-side*(.29+.45*Math.sin(cross*Math.PI))+.25*Math.sin(circle*6.28)-tilt)*converge
  }
  const fadeOut=second?fade(apart,end,s):fade(drift,leave,s)
  const strength=fade(enter,enter+5.23,s)*(1-fadeOut)
  const phase=t*(index?6.45:6.03)+side*.75+.83*Math.sin(1.55*t+index)
  const flap=.41*Math.sin(phase)+.08*Math.cos(phase*2.+.31)
  const size=(second?1.04:.89)*(index?.96:1)*(1-.43*(1-strength))
  const flutter=.19*Math.sin(phase-.9)
  return {x,y:y+flutter,z,yaw:tilt+.21*Math.sin(t*1.27),pitch:-.53+.22*Math.sin(.83*t+index),
    roll:side*(.23-.14*shy)+.18*Math.cos(t*.81+side),flap,scale:size,strength}
}

// Echo the final verse at a second elevation. Cross at different depths
// then depart for opposite ends of the bowl, even on a direct seek.
export function aerialButterfly(s,index,fade){
  const [rise,hand,road,brow,pass,apart,end]=last
  if(s<=rise||s>=end)return null
  const side=index?1:-1
  const climb=fade(rise+index*.79,253.68+index*.6,s)
  const meet=fade(hand,road,s)
  const cross=fade(brow,pass+2.31,s)
  const leave=fade(pass,apart+2.34,s)
  const gather=fade(rise+.32,hand+1.57,s)*(1-fade(apart-1.37,end,s))
  const a=(s-hand)*.34+side*.57
  const roll=side*.22*Math.cos(a*.51)+.15*Math.sin(a)
  const x=side*((72-36*meet+4.6*Math.cos(a))*Math.cos(Math.PI*cross)-52*leave)
  // Leave vertical headroom for a fully extended forewing. Near the
  // crossing, separate the bodies in depth as well as in elevation.
  const y=58+50*climb+4*Math.cos(a)+side*(5+16*Math.sin(Math.PI*cross))-8*leave
  const z=side*(11+24*Math.sin(Math.PI*cross))+8*Math.sin(a*.72)
  const wing=(s-hand)*2.23+side*.58+.42*Math.sin(a)
  const flap=.36*Math.sin(wing)+.031*Math.cos(2*wing)
  const scale=(index?11.6:12.7)*(.69+.31*climb)
  // Open the pair into opposite banks. Stagger the turn and limit the
  // yaw through the close pass so the upper wing stays readable from
  // both diagonals. The geometry is independent of the viewer.
  const yaw=side*(-.205+.36*cross)+.128*Math.sin(a*.69)+.124*Math.sin(a+index*.92)
  const pitch=-.17+.23*Math.cos(a+side)
  return {x,y,z,yaw,pitch,roll,flap,gather,scale}
}

export function duetCue(s,fade){
  const left=butterflyAt(s,0,fade)
  if(!left)return null
  const duet=[left,butterflyAt(s,1,fade)]
  const gate=(a,b,c,d)=>fade(a,b,s)*(1-fade(c,d,s))
  const rain=.62*gate(102.63,104.3,111.56,117.12)+gate(219.64,222.1,233.08,241.47)
  const sky=gate(246.58,253.68,275.79,283.4)
  const pulse=gate(80.56,82.36,85.57,90.17)+gate(198.24,199.05,202.89,207.22)
  const flock=s>last[0]?[aerialButterfly(s,0,fade),aerialButterfly(s,1,fade)]:null
  return {kind:weather.duet,density:left.strength,wind:rain,sky,time:s,still:pulse,flock,
    ...waveAt(s,notes),low:0x35acff,high:0xffae4e,duet}
}
