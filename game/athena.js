import {athenaDrums,athenaEdges} from './athena-hits.js'
import {deck} from './layout.js'

// Rotate a long-side composition around the stage without mirroring the cast.
export function oppositeStand([x,y,z,tx,ty,tz,lens]){
  return [0-x,y,0-z,0-tx,ty,0-tz,lens]
}

export const athenaViews=[
  [0,'完整舞台',null],
  [20.1,'白光伸手',[1,14,77,0,13.3,9,37]],
  [34,'三台并行',null,'director'],
  [78.4,'转角跟拍',null,'director'],
  [105.4,'云中双瞳',[-13,16,81,0,13,8,37]],
  [148,'碎镜独白',null,'director'],
  [184.1,'冰海流金',oppositeStand([14,14,90,0,15,9,43])],
  [209.8,'护卫齐舞',null,'director'],
  [214.72,'掌心光环',oppositeStand([0,14,71,0,13.1,12,31])],
  [222.6,'破屏回环',oppositeStand([0,14,68,0,13,11,34])],
  [232,'对侧停靠',[6,8,-53,2.4,5,-22,18]],
  [238.8,'尾奏合击',oppositeStand([-19,18,86,0,14,7,45])],
  [24,'原座看出发',null]
]

// Metres along the centreline, from the middle of the long side facing +Z.
// Local +X is always forward. Each separate cart samples its own tangent.
const X=40.3,Z=22.09,R=6.36,A=X-R,B=Z-R,C=Math.PI*R/2
export const routeLength=4*(A+B+C)
export const cartOffset=2.36
export const cartRise=.248,plinthRise=.293
export function railPose(d){
  const lap=routeLength
  let u=((d+A)%lap+lap)%lap
  const back=u>=lap/2
  if(back)u-=lap/2
  let x,z,a
  if(u<2*A){
    x=u-A;z=Z;a=0
  }else if(u<2*A+C){
    a=(u-2*A)/R;x=A+R*Math.sin(a);z=B+R*Math.cos(a)
  }else if(u<2*A+C+2*B){
    a=Math.PI/2;x=X;z=B-(u-2*A-C)
  }else{
    a=Math.PI/2+(u-2*A-C-2*B)/R
    x=A+R*Math.sin(a);z=-B+R*Math.cos(a)
  }
  return back?{x:-x,z:-z,yaw:a+Math.PI}:{x,z,yaw:a}
}
// Ganzhou P11: front to right bend, then behind the LED wall. Shenzhen
// 45:49–47:04 shows the opposite approach and stop. The obscured short
// side is interpolated. The rail is a loop but this cue only runs half of it.
const stop=routeLength/2,firstExit=A+C,secondExit=stop-A
// Recording seconds, metres along the rail, tangent speed in metres/second.
// Each ramp travels at half the adjacent straight's average speed.
const start=24.5,launch=6.5,enter=79.5,leave=184.5,brake=6,dock=241
const outbound=A/(enter-start-launch/2),inbound=A/(dock-leave-brake/2)
const timing=[
  [start,0,0],[start+launch,launch*outbound/2,outbound],[enter,A,outbound],
  [95.5,firstExit,.56],[165.5,firstExit+2*B,.48],[leave,secondExit,inbound],
  [dock-brake,stop-brake*inbound/2,inbound],[dock,stop,0]
]
export function travelAt(s){
  if(s<=timing[0][0])return 0
  for(let i=1;i<timing.length;i++){
    const [b,y,v]=timing[i]
    if(s>b)continue
    const [a,x,w]=timing[i-1],t=(s-a)/(b-a)
    return x+(y-x)*t*t*(3-2*t)+(b-a)*t*(1-t)*((1-t)*w-t*v)
  }
  return stop
}
export function cartShot(s,high=false){
  const {x,z,yaw}=railPose(travelAt(s)),y=deck.y+1.38
  if(high){
    // Dolly parallel to the long edge inside the tower. Orbiting on the
    // tangent here would swing into the tower's camera clearance envelope.
    const eyeZ=Math.sign(z)*35.5,range=Math.hypot(10.5,14-y,eyeZ-z)
    return [x+10.5,14,eyeZ,x,y,z,360/Math.PI*Math.atan(3.25/range)]
  }
  const nx=Math.sin(yaw),nz=Math.cos(yaw),side=2.5*Math.sin(s*.35),reach=13.9
  return [x+reach*nx+side*nz,6.78,z+reach*nz-side*nx,x,y,z,17.35]
}

function hitAt(table,s,tau){
  let lo=0,hi=table.length
  while(lo<hi){
    const mid=(lo+hi)>>1
    if(table[mid][0]<=1000*s+.0001)lo=mid+1
    else hi=mid
  }
  const age=lo?Math.max(0,s-table[lo-1][0]/1000):10
  const power=lo?table[lo-1][1]/100:0
  return {age,index:lo,pulse:power*Math.exp(-age/tau)}
}
export function athenaCue(s,fade){
  const f=(a,b)=>fade(a,b,s),slot=(a,b,c,d)=>f(a,b)*(1-f(c,d))
  const drum=hitAt(athenaDrums,s,.132),snap=hitAt(athenaEdges,s,.085)
  const phase=(s-58.56)*110/60
  const live=slot(20.24,20.44,257.4,258.47)
  const intro=slot(20.24,20.47,38.91,39.14)
  const silver=slot(40.61,41.06,61.64,62.08)
  const cloud=slot(105.59,106.15,119.15,120.05)
  const hush=slot(147.65,149.46,162.89,163.57)
  const ocean=slot(186.6,186.94,189.28,189.7)
  const gold=slot(189.26,189.82,193.96,194.25)
  const glitch=slot(223.43,224.1,236.18,236.75)
  const red=live*Math.max(0,1-intro-silver-hush-cloud-ocean-gold)*(1-.48*glitch)
  const chorus=slot(90.6,91.58,104.8,106)+slot(163.24,163.92,182.48,183.9)+slot(184.06,184.78,254.8,255.74)
  const open=live*(1-.97*hush)
  const bass=drum.pulse*open,edge=snap.pulse*open
  const flash=(t,width=.58)=>f(t-.055,t)*(1-f(t,t+width))
  const white=Math.max(flash(20.32,1.29),flash(38.99),flash(40.82),flash(58.56),flash(91.58),
    flash(106,1.18),flash(119.46),flash(129.08),flash(131.52),flash(147.58),
    flash(163.34,.86),flash(184.5),flash(193.435),flash(210.5),flash(218.2,1.31),
    flash(224.31),flash(236.55),flash(245.4),flash(255.5,1.15))
  const fan=(.21*open+.64*intro+.37*silver+.48*cloud+.53*chorus)*(.69+.31*f(40,48))
  const rim=open*(.13+.57*intro+.51*chorus+.28*silver+.14*cloud+.31*bass)
  const bow=slot(146.8,148.1,149.7,151.1)*.59+slot(158.3,160.1,161.4,163.3)*.8+
    slot(210.42,212.12,212.66,213.51)*.48
  const reach=Math.max(slot(24,31,37.8,40.28),slot(88,91.61,95,97.6),
    slot(117.76,119.58,122.95,125),slot(163,164.8,172,175),
    slot(208.26,210.45,211.2,212.56),slot(213.15,214.93,219.1,221.55),
    slot(238.83,241.3,244.63,246.4),slot(249,251.21,255.4,257.32))
  const distance=travelAt(s),car=railPose(distance)
  return {athena:true,live,intro,silver,cloud,hush,ocean,gold,glitch,red,chorus,
    white,fan,rim,phase,bass,edge,bank:snap.index%8,age:drum.age,
    distance,car,reach,bow,iris:Math.max(intro,cloud,chorus),dark:1-live,
    wall:live,zoom:.11+.25*fan+.12*bass-.09*white,
    light:.025+live*(.54-.39*hush+.21*chorus+.14*bass+.14*intro)+.17*white,
    power:.035+open*(.22+.38*intro+.26*chorus+.18*cloud+.21*bass+.1*edge)+.23*white,
    wash:.05+live*(.34+.14*intro+.24*chorus-.22*hush+.16*bass),
    mist:open*(.061+.28*intro+.11*chorus+.23*cloud+.26*white)}
}

// Cue windows for an original two-prop drill. Contact begins before lift,
// ends after landing and is independent of the previous playback frame.
export function lecternCue(t){
  const step=(a,b)=>{
    const u=Math.min(1,Math.max(0,(t-a)/(b-a)))
    return u*u*(3-2*u)
  }
  const pulse=(a,b,c,d)=>step(a,b)-step(c,d)
  const pickup=(a,b,c,d)=>{
    const near=pulse(a-.86,a-.18,d+.2,d+.94)
    const grasp=pulse(a-.18,a,d,d+.2)
    return {near,grasp,lift:pulse(a,b,c,d)}
  }
  const combine=(one,two)=>({near:one.near+two.near,grasp:one.grasp+two.grasp,lift:one.lift+two.lift})
  const mic=combine(pickup(58.38,59.16,90.58,91.56),pickup(163.69,164.52,237.82,238.68))
  const wand=combine(pickup(109.68,110.91,115.1,116.45),pickup(141.3,142.48,146.1,147.21))
  const sweep=pulse(142.55,144.78,145.68,146.49)
  const turn=pulse(40.19,42.68,46.07,47.69)-pulse(48.29,50.65,51.9,53.04)
  const chest=pulse(151.43,153.53,158.63,160.2)
  const palms=pulse(29.31,31.4,36.94,39.58)+pulse(102.93,105.98,108.58,110.1)+sweep
  const aside=pulse(146.02,146.94,162.7,163.65)
  return {mic,wand,sweep,turn,chest,palms,aside}
}
