// Non-uniform cubic Hermite channels. A local extremum or a held key
// has a horizontal tangent. The weighted harmonic mean on the other
// knots prevents a short segment from pulling a long one past its marks.
// No history is kept, so scrubbing backwards is identical to playback.
export function cameraCurve(keys,rest=false){
  const last=keys.length-1,size=keys[0]?.length
  if(last<1||size<2||keys.some((k,i)=>k.length!==size||!k.every(Number.isFinite)||i&&k[0]<=keys[i-1][0]))
    throw new RangeError('Invalid camera keys')
  const velocity=keys.map((k,i)=>{
    const prev=keys[i-1],next=keys[i+1]
    return k.map((x,j)=>{
      const a=prev?k[0]-prev[0]:0,b=next?next[0]-k[0]:0
      const left=prev?(x-prev[j])/a:0,right=next?(next[j]-x)/b:0
      if(!prev||!next)return rest?0:left+right
      if(left*right<=0)return 0
      return 3*(a+b)/((a+2*b)/left+(2*a+b)/right)
    })
  })
  return time=>{
    let lo=0,hi=last
    while(hi-lo>1){
      const mid=(lo+hi)>>1
      if(time<keys[mid][0])hi=mid
      else lo=mid
    }
    const a=keys[lo],b=keys[hi],span=b[0]-a[0]
    const t=Math.min(1,Math.max(0,(time-a[0])/span)),r=1-t
    const u=t*t*(3-2*t),v=span*t*r*r,w=span*t*t*r
    const out=[]
    for(let j=1;j<size;j++)
      out.push(a[j]*(1-u)+b[j]*u+v*velocity[lo][j]-w*velocity[hi][j])
    return out
  }
}
export const degree=Math.PI/180
// 36 mm gate cropped to 16:9. Hold the vertical gate when the window is
// resized. Interpolate log focal length to give constant perceived zoom.
export const focalLength=fov=>10.125/Math.tan(fov*degree/2)
export const fieldAngle=mm=>2*Math.atan(10.125/mm)/degree
export const fitLens=(fov,aspect)=>fieldAngle(focalLength(fov)/Math.max(1,16/9/aspect))
export const lerp=(a,b,u)=>a+(b-a)*u
export const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
export const shortest=radians=>Math.atan2(Math.sin(radians),Math.cos(radians))
