import {accents} from './audio-accents.js'

// Stateless response to a local onset. Preserve exact timing during scrubbing,
// including with the audio graph suspended or muted.
export function accentAt(id,seconds){
  const list=accents[id],tick=seconds*50
  let lo=0,hi=list.length
  while(lo<hi){
    const mid=(lo+hi)>>1
    if(list[mid][0]<=tick)lo=mid+1
    else hi=mid
  }
  if(!lo)return {age:10,strength:0,pulse:0,bank:0}
  const [at,amount]=list[lo-1],age=(tick-at)/50,strength=amount/100
  const pulse=(1-Math.exp(-age*40))*Math.exp(-age*4.1)*strength
  return {age,strength,pulse,bank:(lo-1)%8}
}
