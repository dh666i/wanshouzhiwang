import {deck,flipPanel,ribbonHeight,gridY} from './layout.js'
import {yiwaiBays} from './yiwai.js'

// Shared by the LED meshes and the travelling camera. A change on the
// manual desk must move the collision boundaries on the same frame.
export function screenPose(q){
  const fly=q.fly??.65
  const restingTop=deck.y+flipPanel.height+ribbonHeight
  const clearance=gridY-1.08-restingTop
  const showRise=Math.min(clearance,q.effect?.cage?6.22:5.05)
  const rigTop=restingTop+showRise*Math.min(1,fly*2)+(clearance-showRise)*Math.max(0,fly*2-1)
  const extent=ribbonHeight-(ribbonHeight-4.58)*Math.max(0,fly*2-1)
  const maxGap=q.part?.id===34?3.34:[18,19].includes(q.part?.id)?10.7:yiwaiBays.opening
  const travel=Math.min(maxGap*(q.gap??0),Math.max(0,rigTop-extent-deck.y-flipPanel.height))
  const settle=Math.min(travel,(q.yiwai?.settle??0)*(q.gap??0))
  return {top:rigTop-settle,bottom:rigTop-extent-travel,opening:travel-settle,extent,
    tilt:(1-(q.flip??1))*Math.PI/2}
}

// Test the actual cases, including the reverse side of a folded leaf.
// Both the open slot between bays and the space under them stay flyable.
// Return a fraction along the segment. Clip in each panel's local axes
// rather than marching in fixed steps, so even a corner hit registers.
export function screenContact(from,to,q,allowExit=false,normal=null){
  if(!q||Math.min(from[1],to[1])>gridY||Math.max(from[1],to[1])<deck.y-.7)return Infinity
  const away=(i,r)=>Math.min(from[i],to[i])>r||Math.max(from[i],to[i])< -r
  if(away(0,deck.width/2+6)||away(2,deck.depth/2+6))return Infinity
  const {bottom,top,extent,tilt}=screenPose(q)
  const c=Math.cos(tilt),s=Math.sin(tilt),margin=.14
  let hit=Infinity,lo,hi,axis
  function clip(a,b,left,right,k){
    const d=b-a
    left-=margin;right+=margin
    if(Math.abs(d)<1e-10)return a>=left&&a<=right
    const u=(left-a)/d,v=(right-a)/d
    if(Math.min(u,v)>lo){lo=Math.min(u,v);axis=k}
    hi=Math.min(hi,Math.max(u,v))
    return lo<=hi
  }
  function face(i,j,sign,width,depth){
    const v=sign*from[j]-depth,w=sign*to[j]-depth
    if(Math.max(v,w)<-margin||Math.min(v,w)>flipPanel.height+flipPanel.thickness+margin)return
    const a=from[1]-deck.y,b=to[1]-deck.y
    function panel(y0,y1,z0,z1,e,h,folded=false){
      lo=0;hi=Math.min(1,hit);axis=0
      if(!clip(from[i],to[i],-width,width,0)||!clip(y0,y1,e,e+h,1)||
         !clip(z0,z1,0,flipPanel.thickness,2)||allowExit&&lo===0)return
      hit=lo
      if(normal){
        normal[i]=+(axis===0)
        normal[1]=axis===0?0:!folded?+(axis===1):axis===1?c:-s
        normal[j]=sign*(axis===0?0:!folded?+(axis===2):axis===1?s:c)
      }
    }
    panel(from[1],to[1],v,w,bottom,extent/2)
    panel(from[1],to[1],v,w,top-extent/2,extent/2)
    panel(a*c+v*s,b*c+w*s,v*c-a*s,w*c-b*s,0,flipPanel.height,true)
  }
  for(const sign of [-1,1]){
    face(0,2,sign,deck.width/2,deck.depth/2)
    face(2,0,sign,deck.depth/2,deck.width/2)
  }
  return hit
}
export const crossesScreens=(from,to,q)=>screenContact(from,to,q)<=1
