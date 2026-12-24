// The camera follows a real instanced lantern from the right-hand
// procession. Both the vertex shader and CPU use these same control points.
import {smooth} from './camera-curve.js'
import {deck} from './layout.js'
// Match the handle vectors divided by the duration on either side of
// each knot. A change of speed here shows up as a jolt in the long lens.
const spans=[
  [0,.32,[[9,3.81,6],[24,4.52,6],[40,2.8,-5.4],[52,10,1]]],
  [.32,.62,[[52,10,1],[63.25,16.75,7],[70.5,34.5,11.5],[57,45,7]]],
  [.62,1,[[57,45,7],[39.9,58.3,1.3],[18,48,-8],[3,59,-6]]]
]
const num=v=>Number.isInteger(v)?v+'.':String(v)
export const riverCurves=spans.map(([lo,hi,points],i)=>{
  const curve=points.map(p=>'vec3('+p.map(num).join(',')+')').join(',')
  const branch=i===2?'else':(i?'else ':'')+'if(f<'+num(hi)+')'
  return branch+'{p=curve('+curve+',(f-'+num(lo)+')/'+num(+(hi-lo).toFixed(2))+');}'
}).join('\n')
export function lanternSeed(){
  let seed=984384
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
}
const rand=lanternSeed()
export const leadLantern=261
for(let i=0;i<leadLantern*3;i++)rand()
const phase=Math.fround(rand()),seed=Math.fround(rand())*2*Math.PI,w=Math.fround(rand())
export function lanternAt(t){
  const turn=phase+(t-76.2)*(.035+.009*w)
  const f=turn-Math.floor(turn)
  const [lo,hi,[a,b,c,d]]=spans.find(([,hi])=>f<hi)
  const v=(f-lo)/(hi-lo),u=1-v
  const [x,y,z]=a.map((p,i)=>u*u*u*p+3*u*u*v*b[i]+3*u*v*v*c[i]+v*v*v*d[i])
  const gust=Math.sin(seed+t*.76+w*.41),rim=1.2+w*w*6,spread=smooth((f-.16)/.28)
  // Track the middle of the paper after wind shear, not the bottom hoop.
  const h=.46*(.66+w*1.31)
  return [x+rim*Math.sin(seed+9*f+t*.38)*spread+h*.15*gust,
    Math.max(deck.y+.11,y+.44*gust+.32+spread*rim*Math.cos(seed+f*19+t*.47))+h,
    z+Math.sin(f*12)*3.8+Math.cos(seed+3*f+.26*t)*rim+.63*gust+h*.08*Math.cos(1.6*seed+.61*t)]
}
