import {weather,waveAt} from './weather-cues.js'
import {band,piano} from './key-levels.js'

// Crossfade 20 Hz samples at the **recorded** time. No dependence on
// device latency, the last rendered frame, audio output level or seeks.
let mixed,keys
export function keyLevel(bandShow,t,n){
  const data=bandShow?(mixed??=atob(band)):(keys??=atob(piano))
  const frame=Math.min(data.length/12-1,Math.max(0,t*20))
  const i=Math.floor(frame),k=frame-i,b=i*12+(n>>1),shift=n%2?0:4
  const a=data.charCodeAt(b)>>shift&15
  const c=data.charCodeAt(b+12)>>shift&15
  return (a+(c-a)*k)/15
}

const sets=[
  [6.1,19.8,154.96,165.92,0x3c3ec7,0xffa548],
  [13.8,35.92,74.25,86.9,0x124fe1,0x74e6ff],
  [88.2,101.61,139.56,151.2,0x2940a9,0xc7e3ff],
  [154.63,165.47,191.41,198,0x5c3dad,0xffb5ee],
  [205.72,218.57,287,296.4,0x7226d3,0xc6bcff],
  [332.18,356.26,406.91,414,0x1e44ac,0x9cf6ff],
  [416.31,429.25,452.31,465,0x153d88,0x71ffdb]
]
const solos=[
  [11.88,.47],[15.3,.51],[19.8,.57],[24.16,.64],[27.77,.6],[31.83,.74],[37.82,.67],[43.34,.63],
  [46.93,.53],[51.17,.59],[53.54,.81],[57.24,.63],[61.38,.96],[66.17,.71],[70.97,.62],
  [74.55,.49],[78.15,.6],[84.09,.58],[87.08,.56],[93.68,.78],[99.45,.82],[103.82,.61],
  [109.21,.87],[112.81,.79],[117.76,.54],[124.97,.71],[128.55,.59],[133.81,.76],[138.18,.5],
  [145.35,.67],[148.97,.69],[151.27,1],[154.96,.8],[159.63,.57]
]
const medley=[
  [20.93,.35],[23.77,.42],[29.34,.46],[36.3,.61],[44.5,.6],[52.41,.72],[59.74,.71],[63.27,.56],
  [66.88,.71],[70.46,.67],[74.26,.79],[89.61,.32],[92.8,.52],[98.66,.6],[102.83,.63],[110.26,.76],
  [116.92,.45],[123.37,.51],[129.87,.64],[133.67,.57],[138.11,.73],[141.57,.49],[147.6,.36],
  [160.3,.51],[162.94,.48],[165.87,.63],[172.94,.56],[176.58,.62],[180.55,.71],[183.77,.59],
  [189.7,.63],[193.62,.52],[195.54,.42],[209.04,.43],[215.1,.56],[219.01,.61],[225.61,.59],
  [229.89,.63],[236.4,.51],[251.2,.77],[255.05,.7],[262.35,.56],[268.74,.66],[273.16,.84],
  [276.46,.66],[281.11,.53],[285.68,.41],[337.64,.37],[344.18,.47],[347.94,.61],[354.18,.56],
  [357.96,.64],[365.4,.66],[370.14,.59],[375.59,.82],[380.45,.56],[385.44,.61],[390.13,.72],
  [395.65,.63],[400.13,.54],[405.71,.66],[410.42,.32],[418.33,.39],[421.64,.42],[426.8,.59],
  [433.34,.52],[436.72,.67],[442.2,.46],[445.77,.54],[451.91,.73],[456.52,.48]
]
export function keyCue(id,s,fade){
  const bandShow=id===25
  const movement=bandShow?0:sets.findIndex(([a,,,b],i)=>i&&s>a&&s<b)
  if(movement<0)return null
  const [a,b,c,d,low,high]=sets[movement]
  const density=fade(a,b,s)*(1-fade(c,d,s))
  if(!density)return null
  const gate=(a,b,c,d)=>fade(a,b,s)*(1-fade(c,d,s))
  // Back away from the piano in the rests. For 哑巴 the bars fall to
  // silence and resume on the sung return, before the next note attack.
  const quiet=movement===4?gate(235.86,239,251.2,252.06)+gate(270.63,272.17,273.16,274.59):0
  const level=Array.from({length:24},(_,n)=>keyLevel(bandShow,s,n)*(1-quiet))
  const wind=level.reduce((sum,x)=>sum+x,0)/level.length
  const sky=bandShow?gate(15,24.16,38,45)+gate(49.32,61.38,70,79)+gate(97,112.81,134,144)+
    gate(145,151.27,159,165.92):gate(b,(b+c)*.5,c,d)*(1-quiet)
  return {kind:weather.keys,time:s,density,wind,sky,still:quiet,level,movement,
    low,high,...waveAt(s,bandShow?solos:medley)}
}
