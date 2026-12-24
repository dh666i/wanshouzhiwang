import {swatches} from './live-colours.js'

// Audience-camera colour is not calibrated RGB from a lighting console.
// Blend most strongly where the source has a clear dominant hue.
const rows=swatches.map(s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)))
export function lightSample(id,time,output){
  const row=rows[id]
  if(!row)return output.fill(0)
  const t=Math.max(0,Math.min(row.length/9-1,time*2-.5))
  const a=Math.floor(t)*9,b=Math.min(row.length-9,a+9),k=t%1
  for(let i=0;i<9;i++)output[i]=row[a+i]+(row[b+i]-row[a+i])*k
  return output
}
export function blendSample(color,values,index,weight){
  const r=values[index],g=values[index+1],b=values[index+2]
  const peak=Math.max(r,g,b),delta=peak-Math.min(r,g,b)
  const strength=weight*Math.min(1,peak/26)*Math.min(1,.27+delta/42)
  if(!strength)return
  color.r+=((r/peak)**1.72-color.r)*strength
  color.g+=((g/peak)**1.72-color.g)*strength
  color.b+=((b/peak)**1.72-color.b)*strength
}
