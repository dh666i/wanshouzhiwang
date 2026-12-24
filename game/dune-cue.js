// Local seconds in 骆驼. The two close-up edits are from different shows.
// The wide recording cuts away at 217 s, then reveals a standing figure
// by 269 s. The portrait still shows seated linen during the blue cut.
// The rise, the off-camera change in the second edit and lift travel are
// interpolated in those gaps. All channels can be evaluated out of order.
const fade=(a,b,t)=>{
  const k=Math.max(0,Math.min(1,(t-a)/(b-a)))
  return k*k*(3-2*k)
}
export const duneEnd=372.4
// The wall masks the lift. Keep the horns at least 11 cm below the
// sliding panels until they have moved aside, including on reverse seeks.
export function duneHatch(q){
  if(q.part.id!==19||q.preview)return 0
  return fade(4,5.05,q.s)*(1-fade(371.35,duneEnd,q.s))
}
export function duneChange(close){return close?321.26:311.25}
export function duneCue(q,close=false){
  const t=q.s,change=duneChange(close),rise=close?317.92:245.14
  const wave=(a,b,c,d)=>fade(a,b,t)*(1-fade(c,d,t))
  const sit=1-fade(rise+.43,rise+2.56,t)
  const lean=wave(rise-.38,rise+.77,rise+1.33,rise+2.49)
  const fold=close?wave(231.1,234.62,237.61,242.7)*.62+
    wave(270.1,276.2,297.47,304.3):wave(211.2,215.26,219.7,225.3)*.52
  const pull=wave(change-1.31,change-.44,change-.027,change+.92)
  const throwOut=fade(change-.267,change+.41,t)
  const crystal=fade(change-.12,change+.23,t)
  const blue=close?wave(310.1,313.4,change-.62,change+.83):0
  const leave=fade(367.81,371.35,t)
  const yaw=((q.spin??.5)-.5)*Math.PI*2
  return {sit,fold,lean,pull,throwOut,crystal,blue,change,leave,yaw,
    // Advance the hips above the planted feet before extending the knees.
    step:.431*fade(rise+.07,rise+2.02,t),
    y:.285-3.65*(1-fade(5.05,8.71,t)+leave)}
}
