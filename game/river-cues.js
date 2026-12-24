import {weather,waveAt} from './weather-cues.js'
import {deck} from './layout.js'

// Keep the four sung questions separate from the attacks in the kick
// and cymbals. On each answer the metallic reflections trade places.
export const questions=[70.44,141.47,155.38,169.63]
const riverHits=[
  [56.84,.52],[60.14,.52],[63.51,.73],[67.25,.58],[69.7,.52],[70.44,.78],[71.53,.65],
  [74.65,.66],[77.88,.57],[80.05,.55],[82.31,.42],[85.96,.45],
  [127.65,.49],[131.57,.62],[135.72,.72],[139.18,.77],[141.47,.89],[142.74,.78],[145.76,.58],
  [147.2,.56],[150.63,.82],[152.88,.56],[155.38,.93],[159.97,.59],[161.74,.63],[164.12,.57],
  [168.41,.71],[169.63,1],[170.36,.69],[173.06,.72],[176.71,.78],[180.21,.83],[183.03,1],
  [187.95,.72],[191.29,.52],[198.61,.38],[201.21,.52],[208.14,.78],[215.71,.73],[219.95,.6],
  [224.84,.76],[228.14,.87],[231.71,.55]
]
export function riverCue(s,fade){
  const gate=(a,b,c,d)=>fade(a,b,s)*(1-fade(c,d,s))
  const first=gate(55.73,67.25,82.31,93.06)
  const last=gate(123.36,138.18,183.03,198.61)
  const tail=gate(199.7,211.67,227.62,236)
  const density=first+last+.72*tail
  if(!density)return null
  const swap=gate(151.16,155.38,165.99,169.63)
  const flood=gate(176.71,183.03,192.59,198.61)+gate(205.71,215.71,229.29,236)
  const tide=gate(63.51,70.44,79.68,87.89)*.74+gate(131.57,141.47,180.21,187.95)+tail*.65
  const pair=[-1,1].map((side,i)=>{
    const delay=i*1.35
    const lift=gate(63.51+delay,70.44+delay,80.05+delay,86.81+delay)+
      gate(134.58+delay,141.47+delay,180.21+delay,185.28+delay)
    const turn=Math.PI*(fade(151.16,155.38,s)+fade(165.99,169.63,s))
    const bow=gate(70.44,76.86,79.68,85.96)*.5+gate(141.47,147.2,151.16,155.38)*.75+
      gate(155.38,161.74,164.12,169.63)+gate(169.63,173.92,176.71,182.73)
    const v=s*.94+.77*side
    const glint=.5+.5*Math.sin(v)
    return {x:side*(14.43-4.93*bow+1.88*swap),z:5.9+1.37*side*Math.sin(turn)+.72*Math.cos(v*.49),
      y:deck.y-5.84+lift*(10.11+.34*glint),yaw:side*(.23*Math.cos(v*.53)+turn),
      roll:-side*(.28+.44*bow+.052*Math.cos(v)),lift}
  })
  return {kind:weather.river,density,wind:tide,sky:flood,still:swap,time:s,pair,
    low:0xffa021,high:0xadddff,...waveAt(s,riverHits)}
}
