import {clamp,fade} from './show.js'
import {deck} from './layout.js'

// Luoyang, 12 June. X/Z are estimated from the long side and the cutaway
// in the seven-camera recording. Y is clearance above the deck, in metres.
// Non-uniform Hermite keys keep the hoist moving through intermediate marks
// while braking to rest at a landing or reversal.
function track(keys){
  const slope=(i,c)=>(keys[i+1][c]-keys[i][c])/(keys[i+1][0]-keys[i][0])
  const rate=keys.map((row,i)=>row.map((_,c)=>{
    if(!i||i===keys.length-1)return 0
    const a=slope(i-1,c),b=slope(i,c)
    return a*b>0?2*a*b/(a+b):0
  }))
  return t=>{
    const i=clamp(keys.findLastIndex(r=>r[0]<=t),0,keys.length-2)
    const a=keys[i],b=keys[i+1],dt=b[0]-a[0],u=clamp((t-a[0])/dt)
    const f=u*u*(3-2*u)
    const at=c=>a[c]+(b[c]-a[c])*f+dt*u*(1-u)*((1-u)*rate[i][c]-u*rate[i+1][c])
    return [at(1),at(2),at(3)]
  }
}
const path=track([
  [99,-21,0,5],[103.25,-12,0,6],[105,-9,.8,6.3],[108.5,-1,4.1,5.5],
  [112,9,6.5,4.3],[118,22,7.65,2],[126,26,7.25,-2],[136,27,6.7,-5],
  [145,26,4,-7],[151,24,.2,-7.4],[153,24,.1,-7.4],[158,25,4.5,-5],
  [166,26,7.8,1],[174,25,4.8,5],[177,23,3.7,7.7],[182,19,6.5,9.3],
  [185,17,5.5,10],[189,14,0,10.6],[194.8,14,0,10.6],[197.4,15,2.2,10],
  [201,18,5.1,8],[205,20,7.3,6],[212,21,7.85,4.6],[219,15,7.4,5],
  [223,8,6.65,6.1],[226.7,0,4.4,8.5],[230,-5.8,1.05,10.8],
  [233,-7.2,.16,11],[235,-6.7,.04,11],[237,-4.4,2.45,9.7],
  [239.1,0,5.5,7.6],[241.55,7.2,7.62,5.7],[244,15.6,7.15,4.7],
  [247.28,23,3.8,3.5],[250,26,.14,2.8],[251.2,26,.08,2.8],[256,27,6.3,2],[261,27,7.7,1]
])
export const windowAt=(t,a,b,c,d)=>fade(a,b,t)*(1-fade(c,d,t))
export const casts=[104.45,107.44,111.05,114.8,118.57,123.04,127.7,133.2,140.1,148.3,
  155.4,159.6,163.57,168.5,174.44,178.82,183.3,186.7,196.14,199.24,202.7,205.9,
  208.4,211.62,215,218.66,221.85,225.86,229,236.73,239.18,241.56,243.42,246.28,253.7,256.1]
export function flightAt(s,id){
  const sign=id?-1:1,t=s-id*.43
  const [x,h,z]=path(t)
  const high=fade(.1,3.2,h),weight=windowAt(t,99,102,256.6,261)
  const y=h+1.02+id*windowAt(t,222,227,235,239)*1.96
  const speed=(path(t+.1)[0]-path(t-.1)[0])*5
  const spin=fade(105.3,111.1,t)+fade(155,162,t)+fade(177,183,t)+fade(200,208,t)+fade(223,230,t)+fade(237,242,t)
  const yaw=sign*(.54*Math.sin(t*.61)+spin*Math.PI*2+.14*speed)+id*.34
  const bank=sign*high*(.16*Math.sin(t*.93)-.153*speed-.08)
  // Wind up at the basket, open the free arm, release at the apex, follow through.
  let cast=0,scoop=0
  for(const at of casts){
    const dt=t-at
    if(dt< -1.25||dt>1.5)continue
    scoop=Math.max(scoop,windowAt(dt,-1.24,-.87,-.54,-.06))
    cast=Math.max(cast,windowAt(dt,-.51,-.04,.18,1.42))
  }
  return {x:x*sign,y:y+deck.y,z:z*sign,high,weight,yaw,bank,pitch:high*(.09+.15*Math.sin(t*.85)),cast,scoop}
}
// Separate dancer in white on the floor. The last tableaux leave her
// beyond the right end of the line, out of the flying pair's corridors.
const solo=track([[0,-18,0,8],[8,-14,0,6],[18,-8,0,4.5],[29,-3.5,0,3.1],
  [41,9,0,8],[53,11,0,7],[62,7,0,6],[71,2,0,3.93],[79,-3.3,0,3.81],
  [90,-15,0,2],[150,20,0,3],[158,10,0,5],[173,8,0,4.5],[182,5,0,3.8],
  [194,6,0,4.2],[205,7,0,4],[215,15,0,3],[249,18,0,4],[256,11,0,3],
  [262,6,0,2.5],[265.6,5.4,0,2.5],[268,5.7,0,3]])
export function soloAt(t){
  const [x,,z]=solo(t)
  const fall=fade(265.55,267.32,t)
  return {x,y:deck.y+1.02-.79*fall,z,weight:windowAt(t,.2,3,85,91)+windowAt(t,149,154,207,215)+windowAt(t,250,254,279,283),
    high:0,bank:fall*1.55,yaw:Math.atan2(-x,-z)+.48*Math.sin(.69*t)+6.28*fade(255,259.9,t),pitch:.18*fade(262,265.9,t),cast:0,scoop:0}
}
export function luoLights(t){
  const gate=(...args)=>windowAt(t,...args)
  const hits=[103.32,105.19,110.5,114.8,119.9,194.84,196.14,199.24,201.54,204.98,208.4,211.62,214.94,216.42,219.22,223.28,226.7,228.96,232.7,235.82,238.5,241.56,243.42,246.28,248.42]
  let hit=0
  for(const a of hits)if(t>a-.1&&t<a+1.15)hit=Math.max(hit,gate(a-.09,a,a+.12,a+1.14))
  const sweep=gate(103.23,103.42,120.2,121.45)+gate(194.64,194.91,207.8,209.6)
  const ring=gate(16,20,29,32)*.28+gate(100.3,101.5,103.15,103.41)*.73+gate(155.2,155.95,156.6,157.5)*.58+
    gate(177.4,178.6,188.5,190)*.81+gate(212.54,213.14,248.46,248.94)
  const cross=gate(164,167,194.6,194.94)*.43+gate(208.24,209,248.36,248.86)*(.26+.74*hit)
  return {hit,sweep,ring,cross}
}
