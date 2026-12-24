import {pans} from './live-pan.js'

// The camera to audience-left also sees the return and the near tower.
// Each row gives top and bottom of the flown wall and the nominal pan.
// Explicit per-screen recordings always bypass these audience crops.
const angles=[
  [232,320,66],[232,321,90],[196,282,42],[192,278,41],
  [196,284,43],[193,280,44],[193,281,46],[230,321,79],
  [196,284,60],[187,275,72],[228,315,56],[229,316,43],
  [205,293,42],[232,320,76],[231,321,74],[194,282,72],
  [193,281,40],[193,280,36],[193,281,40],[199,285,37],
  [226,350,94],[173,261,40],[173,261,72],[179,261,54],
  [179,264,44],[171,262,43],[171,260,45],[170,260,43],
  [171,260,43],[171,260,46],[169,259,72],[171,261,40],
  [174,262,45],[176,264,62],[170,258,48],[171,260,50]
]
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x))
export function audienceCrop(slot,face,id,time){
  const tower=face.startsWith('tower')
  const flip=face.startsWith('flip-')
  const short=face.includes('short')
  // Corners in video coordinates. In the shader a projective division
  // restores the horizon before cropping to the width of a short face.
  const window=(x,w,t,b,rt=t,rb=b)=>{
    slot.localRect.value.set(x/852,1-b/480,w/852,(b-t)/480)
    slot.localKeystone.value.set((b-rb)/480,(rb-rt)/(b-t))
  }
  // Map the slanted strip of real floor lights back onto the deck. The
  // audience master sees a much shallower area than it does on the wall.
  if(face==='deck'||face==='apron'){
    const outer=face==='apron'
    if(id===37)return outer?window(109,490,370,403,372,397):window(137,423,348,372,346,369)
    if(id===32&&time>283&&time<470)return window(108,579,334,366,328,350)
    if(id===20||id===32&&time>470&&time<633)return window(284,360,381,405,355,372)
    if(id===34&&time>415||id===35&&time<60)return window(165,480,340,367,318,338)
    return outer?window(289,460,361,380,322,337):window(358,313,322,352,302,324)
  }
  if(id===37){
    if(tower)return window(704,116,113,307)
    if(flip)return window(63,414,263,297)
    if(short)return window(447,125,139,255,162,262)
    return window(75,350,144,254,134,252)
  }
  const n=id+1,keys=pans[id]
  const k=clamp((time-.25)/1.5,0,keys.length-1),i=Math.floor(k)
  const x=keys[i]+(k-i)*((keys[i+1]??keys[i])-keys[i])
  let [t,b,pan]=angles[id],left=366+clamp((x-pan)*.54,-28,25),w=322
  // Different lens / view for interstitials, encores and the moving riser.
  const zoom=n===33&&time>283&&time<470
  if(n===21){left=250;w=426}
  if(zoom){left=104;w=629;t=116;b=373}
  if(n===33&&time>=470&&time<633){left=165;w=552;t=141;b=310}
  if(n===35&&time>=415||n===36&&time<60){left=251;w=485;t=191;b=331}
  if(n===11&&time<46){t=187;b=275}
  if(n===16&&time>126||n===17&&time<184){t=204;b=292}
  if(n===20&&time<213){t=244;b=331}
  if(n===13&&time<100){t+=9;b+=9}
  if(tower){
    if(zoom||n===33&&time>=470&&time<633||n===36&&time<60)
      return window(left+w*.37,w*.26,t-23,b+23)
    if([2,8,21].includes(n)||n===7&&time>313||n===1&&time<42)
      return window(left+w*.397,w*.206,t-3,b+3)
    const shift=n>=22?-8:0
    return window(x+7,96,257+shift,428+shift,255+shift,399+shift)
  }
  if(flip)return window(left,w,b+28,b+54,b+12,b+35)
  if(short)return window(left+w*.25,w*.5,t+2,b-2,t+4,b-5)
  return window(left,w,t,b,t+5,b-9)
}
