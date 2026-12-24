import {weather,waveAt,rampTime} from './weather-cues.js'
import {motionTime} from './song-joins.js'

// Clock zero is the split in the second refrain of 演员. Offsets from
// the two recordings share the same phase and camera motion at the cut.
const turns=[
  [-107.8,.24],[-94.71,.31],[-86.85,.32],[-78.99,.69],[-73.68,.42],[-68.46,.54],
  [-63.18,.63],[-57.86,.55],[-52.77,.4],[-47.38,.56],[-42.14,.44],[-35.86,.27],
  [-26.58,.32],[-18.73,.62],[-15.17,.73],[-10.42,.52],[-5.63,.48],[.77,.61],[5.17,.53],
  [10.43,.71],[15.68,.75],[20.9,.59],[26.36,.51],[32.37,.32],[37.51,.43],[42.84,.48],
  [48.09,.71],[53.88,.66],[58.88,.74],[63.25,.52],[68.38,.79],[70.03,.86],[76.15,.64],
  [83.87,.98],[89.2,.84],[95.22,.74],[100.8,.72],[105.71,1],[110.31,.49]
]
export function theatreCue(id,s,fade){
  const t=Math.round((motionTime(id,s)-(id===32?1079:0))*1e7)/1e7
  if(t<=-109||t>=115.35)return null
  const gate=(a,b,c,d)=>fade(a,b,t)*(1-fade(c,d,t))
  const verse=gate(-109,-94.71,-47.38,-33.5)
  const second=gate(-28.8,-15.73,21.19,33.8)
  const final=gate(27.2,48.09,100.53,115.35)
  const open=gate(-80.6,-73.68,-52.53,-37.31)*.64+
    gate(-18.73,-10.42,15.68,27.2)*.82+gate(48.08,68.38,89.38,100.53)
  const rise=gate(68.38,84.17,95.22,108.65)
  const leave=fade(89.38,106.04,t)
  // Eight beats between banks, local offsets keep the turn cascading.
  let flip=0
  for(const [a,b] of [[-81.62,-74.17],[-58.18,-51.54],[-17.44,-11.04],[-3.47,4.63],[9.1,16.62],
    [27.2,33.82],[47.12,53.88],[57.24,64.3],[67.12,72.98],[76.15,83.87],[84.41,90.87]]){
    flip+=fade(a,b,t)
  }
  const density=.74*verse+.91*second+final
  return {kind:weather.theatre,time:t,density,wind:open,sky:rise,still:leave,
    low:0x4144ce,high:0xffc475,flip,...waveAt(t,turns)}
}

const flights=[
  [68.5,.43],[73,.48],[77.34,.53],[98.55,.43],[102.95,.47],[108.41,.38],[116.61,.43],[120.34,.68],
  [127.9,.39],[152.05,.33],[163.05,.64],[168.49,.63],[174.54,.69],[180.28,.73],[183.81,.61],
  [190.63,.57],[196.25,.62],[202.3,.54],[207.72,.56],[213.18,.43],[218.64,.57],
  [224.42,.8],[228.96,.71],[233.13,.85],[236.2,.96],[241.63,.68],[243.1,.74],[246.58,.81],
  [253.21,.77],[257.38,.93],[261.92,1],[266.33,1],[271.44,1],[274.94,.72],[278.21,.43]
]
export function paperCue(s,fade){
  if(s<=65||s>=283.39)return null
  const gate=(a,b,c,d)=>fade(a,b,s)*(1-fade(c,d,s))
  const first=.23*gate(65,73,78,85.34)+.37*gate(98.55,108.41,123.07,133.68)
  const middle=.63*gate(151.8,168.49,196.25,211.6)
  const last=gate(213.18,241.63,271.44,283.39)
  const density=first+middle+last
  if(density<=0)return null
  const sky=.51*gate(168.49,180.28,190.63,207.72)+gate(224.42,246.58,271.44,280.5)
  const wind=gate(98.55,116.61,123.07,132)*.31+gate(163.05,174.54,190.63,207.72)*.51+
    gate(218.64,236.2,257.38,266.33)
  // At each repeated vocal the three groups take off in turn.
  const launch=gate(261.92,266.33,274.94,283.39)
  const clock=.76*s+.59*(rampTime(s,218.64,236.2)-rampTime(s,257.38,263.91))-
    .57*(rampTime(s,261.92,266.33)-rampTime(s,271.44,277.72))
  const warm=s>212
  const climb=gate(259.88,265.36,277.23,283.39)
  return {kind:weather.paper,time:clock,density,wind,sky,still:launch,climb,low:warm?0xf16012:0x1c66d8,
    high:warm?0xffce7a:0x8fffff,...waveAt(s,flights)}
}
