import {cameraCurve,focalLength,fieldAngle,shortest,lerp,smooth} from './camera-curve.js'
import {flightClearance,moveFlight} from './camera-motion.js'
import {screenContact} from './screen-pose.js'

export const kitKey='beast.cameraKit.v1'
export const limits={marks:64,reels:12,keys:48}
export const defaultPhoto=()=>({ev:0,focus:0,iris:0})
export const newReel=(i=1)=>({name:'运镜 '+i,keys:[]})
export const cleanName=(value,fallback)=>typeof value==='string'&&value.trim()?
  value.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,24)||fallback:fallback
const between=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b
export const validPose=p=>Array.isArray(p)&&p.length===8&&p.every(Number.isFinite)&&
  Math.abs(p[0])<=390&&between(p[1],-5,265)&&Math.abs(p[2])<=390&&
  Math.abs(p[3])<=10000&&Math.abs(p[4])<=Math.PI/2+.00001&&Math.abs(p[5])<=Math.PI+.00001&&
  between(p[6],2,165)&&between(p[7],.005,1)
function readPoint(m,i){
  if(!m||!validPose(m.pose))return null
  const {ev,focus,iris,autoMix,blurMix}=m.photo??{}
  const photo={ev:between(ev,-2,2)?ev:0,focus:between(focus,.24,600)?focus:0,iris:between(iris,.7,16)?iris:0}
  // A bookmark may be captured halfway through a focus pull.
  if(photo.focus&&between(autoMix,0,1)&&autoMix>0)photo.autoMix=autoMix
  if(photo.iris&&between(blurMix,0,1)&&blurMix<1)photo.blurMix=blurMix
  return {name:cleanName(m.name,'机位 '+(i+1)),pose:m.pose.slice(),photo,
    seconds:between(m.seconds,.5,120)?m.seconds:6,cut:m.cut===true}
}
const readList=(items,n)=>Array.isArray(items)?items.slice(0,n).map(readPoint).filter(Boolean):[]
export function readKit(raw){
  let data
  try{if(raw&&raw.length<=1024*1024)data=JSON.parse(raw)}catch{}
  const marks=readList(data?.marks,limits.marks)
  const reels=Array.isArray(data?.reels)?data.reels.slice(0,limits.reels).map((item,i)=>({
    name:cleanName(item?.name,'运镜 '+(i+1)),keys:readList(item?.keys,limits.keys)
  })):[]
  if(!reels.length)reels.push(newReel())
  const index=Number.isInteger(data?.index)&&between(data.index,0,reels.length-1)?data.index:0
  return {marks,reels,index}
}
export const copyPoint=m=>({...m,pose:m.pose.slice(),photo:{...m.photo}})
// Lift on the world vertical, preserving roll, framing and the near plane.
// A shot already against a panel may leave its margin, but not enter another.
export function liftCamera(pose,height,guard=true,scene){
  const next=pose.slice()
  if(!Number.isFinite(height))return next
  const eye={x:pose[0],y:pose[1],z:pose[2]}
  moveFlight(eye,0,height-eye.y,0,guard)
  next[1]=eye.y
  const distance=eye.y-pose[1]
  if(guard&&distance&&scene){
    const hit=screenContact(pose,next,scene,true)
    if(hit<=1)next[1]=pose[1]+Math.sign(distance)*Math.max(0,Math.abs(distance)*hit-.005)
  }
  return next
}
// The playback time is a difference of two absolute concert timestamps.
// Round the knots and the lookup to the same precision, especially at cuts.
const tick=s=>Math.round(s*1e8)/1e8
export const reelDuration=keys=>keys.reduce((n,k,i)=>i?tick(n+k.seconds):n,0)

// Store exactly the rendered eye, yaw, pitch, bank, vertical FOV and near
// plane. Take the short way across ±180°. A cut is a timed hold followed
// by a discontinuity. No velocity from the next move leaks into the hold.
export function compileReel(points){
  if(!Array.isArray(points)||points.length<2||points.length>limits.keys||
    points.some(m=>!validPose(m?.pose)||!between(m.seconds,.5,120)))
    throw new RangeError('Invalid camera track')
  const keys=points.map(readPoint),times=[],curves=[]
  let at=0,rows=[]
  const finish=()=>{
    if(rows.length<2)return
    const curve=cameraCurve(rows,true)
    for(let i=times.length-rows.length;i<times.length-1;i++)curves[i]=curve
  }
  for(let i=0;i<keys.length;i++){
    const {pose,photo,cut,seconds}=keys[i]
    if(i&&cut){
      finish()
      rows=[]
    }
    if(i)at=tick(at+seconds)
    times.push(at)
    const [x,y,z,yaw,pitch,roll,fov,near]=pose,last=rows.at(-1)
    const unwrap=(v,j)=>last?last[j]+shortest(v-last[j]):v
    rows.push([at,x,y,z,unwrap(yaw,4),pitch,unwrap(roll,6),
      Math.log(focalLength(fov)),near,photo.ev,photo.focus>0?1/photo.focus:0,photo.iris>0?1/photo.iris:0])
  }
  finish()
  const sample=t=>{
    t=tick(t)
    if(!(t>0))return copyPoint(keys[0])
    if(t>=at)return copyPoint(keys.at(-1))
    const n=times.findLastIndex(edge=>edge<=t),curve=curves[n]
    if(t===times[n]||!curve)return copyPoint(keys[n])
    const [x,y,z,yaw,pitch,roll,mm,near,ev,diopter,iris]=curve(t)
    const a=keys[n].photo,b=keys[n+1].photo
    const k=smooth((t-times[n])/(times[n+1]-times[n]))
    // A zero focus distance means the depth at the centre of the frame.
    // Keep the manual target and interpolate the two powers in the shader.
    const auto=p=>p.focus?p.autoMix??0:1
    const blur=p=>p.iris?p.blurMix??1:0
    const autoMix=lerp(auto(a),auto(b),k),blurMix=lerp(blur(a),blur(b),k)
    const focus=a.focus&&b.focus?Math.max(.24,Math.min(600,1/diopter)):a.focus||b.focus
    const stop=a.iris&&b.iris?Math.max(.7,Math.min(16,1/iris)):a.iris||b.iris
    const photo={ev:Math.max(-2,Math.min(2,ev)),focus,iris:stop}
    if(focus&&autoMix>0)photo.autoMix=autoMix
    if(stop&&blurMix<1)photo.blurMix=blurMix
    return {pose:[x,y,z,shortest(yaw),pitch,shortest(roll),fieldAngle(Math.exp(mm)),near],photo}
  }
  function obstruction(){
    // The monotone cubic moves at most three times the secant speed.
    // Check spatial distance, independent of the user's segment length.
    if(flightClearance(...keys[0].pose)<0)return 0
    for(let i=1;i<keys.length;i++){
      const {pose,cut}=keys[i],prev=keys[i-1].pose
      if(flightClearance(...pose)<0)return i
      if(!cut){
        const length=Math.hypot(pose[0]-prev[0],pose[1]-prev[1],pose[2]-prev[2])
        const steps=Math.ceil(length/.082)
        for(let j=1;j<steps;j++){
          const [x,y,z]=curves[i-1](lerp(times[i-1],times[i],j/steps))
          if(flightClearance(x,y,z)<0)return i
        }
      }
    }
    return null
  }
  // Scrubbing and deliberate cuts may jump across a physical screen.
  // Only sweep between neighbouring frames of a continuous move.
  const continuous=(a,b)=>a<=b&&!times.some((edge,i)=>keys[i].cut&&edge>a&&edge<=b)
  return {duration:at,sample,obstruction,continuous}
}
