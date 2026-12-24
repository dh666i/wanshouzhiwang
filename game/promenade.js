import {apron,towers,tower,standPoint} from './layout.js'
import {sections} from './seating.js'

const rad=Math.PI/180,clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const blocks=sections.filter(s=>s.isFloor).map(s=>s.shape.floor)
const half=1.76,foot=-5,top=47.4
const landing=16,inner=22.85,outer=25.46
// The radial paths use metres along the ellipse's parameter rays, not polar bearings.
// Keep sight lines clear of both the animal plinths and the sold blocks.
export const corners=[
  ['雄狮',-53,-43],['巨鹰',-127,-137],['大象',127,137],['巨鲸',53,43]
].map(([name,bay,path],id)=>{
  const a=bay*rad,b=path*rad,[x,,z]=standPoint(a,9.5,10)
  const [ox,,oz]=standPoint(b,0,0),s=Math.sin(b),c=Math.cos(b)
  const at=(r,y,d=0)=>[ox+r*s+d*c,y,oz+r*c-d*s]
  return {name,id,x,z,yaw:a+Math.PI,ox,oz,s,c,at}
})
export const stairs={foot,top,half,landing,inner,outer}
export function rise(r){
  if(r<=foot)return 0
  if(r<inner)return (r-foot)*landing/(inner-foot)
  if(r<=outer)return landing
  return landing+(Math.min(top,r)-outer)*.782
}
// Trim the pre-existing front rail of the upper tier at the actual staircase
// edges. A 64th of the stadium is wider than an entire flight of stairs.
export function upperParapet(a,b,r,y,rail){
  const post=t=>rail(standPoint(t,r,y),standPoint(t,r,y+.9),.093,0x595757)
  const beam=(lo,hi)=>{
    if(hi-lo<.0001)return
    rail(standPoint(lo,r,y+.9),standPoint(hi,r,y+.9),.089,0x7f716b)
    post(lo)
  }
  for(const {s,c} of corners){
    const t=(Math.atan2(s,c)+Math.PI*2)%(Math.PI*2)
    const gap=(half+.19)/(r+94*c*c+64*s*s)
    if(t+gap<=a||t-gap>=b)continue
    beam(a,t-gap)
    if(t-gap>a)post(t-gap)
    beam(t+gap,b)
    return
  }
  beam(a,b)
}
// Use the unsold space between rows 27 and 28. All four stair flights
// open to the same continuous concourse, with no barriers across landings.
function balcony(box,rail,strip){
  const count=480,mid=(inner+outer)/2
  for(let i=0;i<count;i++){
    const a=i*Math.PI*2/count,b=(i+1)*Math.PI*2/count,t=(a+b)/2
    const [x,,z]=standPoint(t,mid,landing)
    const p=standPoint(a,mid,0),q=standPoint(b,mid,0)
    const angle=Math.atan2(p[2]-q[2],q[0]-p[0])
    const width=Math.hypot(p[0]-q[0],p[2]-q[2])
    box(x,landing-.94,z,width+.11,1.88,outer-inner+.05,0x393a43,angle)
    const lane=aisle(x,z)
    if(lane&&Math.abs(lane.d)<half+.29)continue
    for(const r of [inner,outer]){
      const y=landing+(r===inner?1.01:.31)
      rail(standPoint(a,r,y),standPoint(b,r,y),.068,0x9f9585)
      rail(standPoint(a,r,landing),standPoint(a,r,y),.052,0x74675f)
      if(i%4===0)strip(standPoint(a,r,landing+.11),standPoint(b,r,landing+.11),.038,.95)
    }
  }
}
// The geometry, handrail and navigation use the same profile. Smooth the eye
// over individual treads so descending the upper tier never jitters the view.
export function buildAisles(box,rail,strip){
  balcony(box,rail,strip)
  for(const {s,c,at} of corners){
    const yaw=Math.atan2(s,c)
    const n=168,run=(top-foot)/n
    for(let j=0;j<n;j++){
      const a=foot+j*run,b=a+run,y=rise(b)
      box(...at((a+b)/2,y-.28),half*2+.2,.56,run+.015,0x393a43,yaw)
      if(a>inner-.47&&b<outer+.47)continue
      for(const k of [-1,1]){
        const d=k*half
        if(j%4===0)rail(at(a,rise(a)-.1,d),at(a,rise(a)+1.04,d),.052,0xa78666)
        rail(at(a,rise(a)+1.04,d),at(b,y+1.04,d),.075,0xe0bb96)
        if(j%3===0)strip(at(a,y+.016,d*.64),at(a,y+.016,d*.94),.034,1.3)
      }
    }
    rail(at(top,rise(top)+1.04,-half),at(top,rise(top)+1.04,half),.08,0xcfa57d)
  }
}
// Solve the same family of offset ellipses used by standPoint. Two
// Newton iterations give sub-millimetre agreement across the landing.
export function balconyRadius(x,z){
  let r=24
  for(let i=0;i<2;i++){
    const a=94+r,b=64+r,px=(x/a)**2,pz=(z/b)**2
    r+=(px+pz-1)/Math.max(.0001,2*(px/a+pz/b))
  }
  return r
}
function aisle(x,z){
  for(const g of corners){
    const dx=x-g.ox,dz=z-g.oz,r=dx*g.s+dz*g.c
    if(r<foot||r>top+.8)continue
    const d=dx*g.c-dz*g.s
    if(Math.abs(d)<half+.32)return {g,d,r}
  }
}
export function groundAt(x,z){
  const X=Math.abs(x),Z=Math.abs(z)
  // Rounded pit rail, then the four screen towers in their own local axes.
  const a=Math.max(0,X-apron.width/2+apron.radius),b=Math.max(0,Z-apron.depth/2+apron.radius)
  if(a*a+b*b<(apron.radius+1.18)**2)return null
  const lane=aisle(x,z)
  if((X/111)**2+(Z/81)**2>1){
    const r=balconyRadius(x,z)
    if(r>inner+.31&&r<outer-.31)return landing
  }
  if(lane){
    if(Math.abs(lane.d)>half-.35||lane.r>top-.45)return null
    return rise(lane.r)
  }
  if((x/93.65)**2+(z/63.65)**2>1)return null
  for(const t of towers){
    const dx=x-t.x,dz=z-t.z
    if(Math.abs(dx)>9||Math.abs(dz)>9)continue
    const c=Math.cos(t.yaw),s=Math.sin(t.yaw)
    if(Math.abs(dx*c-dz*s)<tower.width/2+.9&&Math.abs(dx*s+dz*c)<tower.gap+1.2)return null
  }
  // Only the ellipse-clipped portions of the seating rectangles have people.
  if((X/84.6)**2+(Z/56.6)**2<1){
    for(const p of blocks)if(x>p.left-.48&&x<p.right+.48&&z>p.top-.48&&z<p.bottom+.48)return null
  }
  if(X>=2.6&&X<45.5&&Z>30.17&&Z<31.24||
     X>=2.6&&X<3.59&&Z>31&&Z<53.2||
     X>45.48&&X<46.55&&Z>30.24&&Z<44.72||
     X>50.8&&X<51.86&&Z>2.45&&Z<24.7||
     X>51.1&&X<79&&Z>1.85&&Z<2.84)return null
  return 0
}
export function entrance(area,corner){
  if(corner!=null&&corners[corner]){
    const g=corners[corner],r=[13.7,11.7,15.5,16][corner],[x,,z]=g.at(r,0)
    return [x,rise(r)+1.65,z,Math.atan2(g.x-x,z-g.z),[.24,.34,.14,.12][corner],0,[54,56,57,54][corner],.065]
  }
  const side=area?.side
  const x=side==='B'?-68:side==='D'||side==='E'?68:0,z=x?0:side==='A'?-44:44
  return [x,1.65,z,Math.atan2(-x,z),.14,0,65,.065]
}
export function startWalk(g){
  g.walk={x:g.eye.x,z:g.eye.z,vx:0,vz:0,distance:0,step:0,sway:0,height:1.65,ground:groundAt(g.eye.x,g.eye.z)}
}
export function stopWalk(w){
  w.vx=w.vz=w.sway=0
}
function move(w,x,z){
  const y=groundAt(x,z)
  if(y===null||Math.abs(w.ground-y)>.26)return false
  w.distance+=Math.hypot(x-w.x,z-w.z)
  w.x=x;w.z=z;w.ground=y
  return true
}
export function walk(g,right,back,run,fine,elapsed,bob){
  const w=g.walk,s=Math.sin(g.yaw),c=Math.cos(g.yaw)
  const speed=(fine?.83:run?5.95:2.32)/Math.max(1,Math.hypot(right,back))
  const vx=(right*c-back*s)*speed,vz=(right*s+back*c)*speed
  const dt=Math.min(.25,Math.max(0,elapsed)),n=Math.max(1,Math.ceil(dt*60)),h=dt/n
  const gain=1-Math.exp(-h*(right||back?13:21))
  const before=w.distance
  for(let i=0;i<n;i++){
    w.vx+=(vx-w.vx)*gain;w.vz+=(vz-w.vz)*gain
    const dx=w.vx*h,dz=w.vz*h
    if(Math.abs(dx)+Math.abs(dz)<1e-6)continue
    if(move(w,w.x+dx,w.z+dz))continue
    const lane=aisle(w.x,w.z)
    // At an open junction the intended motion determines which railing
    // to slide along. Never pull a runner sideways into the staircase.
    const crossing=lane&&Math.abs(dx*lane.g.c-dz*lane.g.s)>Math.abs(dx*lane.g.s+dz*lane.g.c)
    if(w.ground===landing&&(!lane||crossing||Math.abs(lane.d)>half-.35)){
      const x=w.x+dx,z=w.z+dz,r=balconyRadius(x,z)
      const a=Math.atan2(x/(94+r),z/(64+r))
      const [px,,pz]=standPoint(a,clamp(r,inner+.32,outer-.32),landing)
      move(w,px,pz)
    }else if(lane&&!(w.ground===0&&crossing)){
      const {g,d,r}=lane
      const next=clamp(r+dx*g.s+dz*g.c,foot-.2,top-.46)
      const [x,,z]=g.at(next,0,clamp(d+dx*g.c-dz*g.s,-half+.36,half-.36))
      move(w,x,z)
    }else{
      move(w,w.x+dx,w.z);move(w,w.x,w.z+dz)
    }
  }
  const distance=w.distance-before
  const pace=distance/Math.max(dt,1e-6)
  w.step+=distance*(4.38-.35*Math.min(5.95,pace))
  w.sway+=((bob?Math.min(1,pace/4):0)-w.sway)*(1-Math.exp(-dt*12))
  w.height+=((fine?1.32:1.65)-w.height)*(1-Math.exp(-dt*10))
  const offset=.026*Math.sin(w.step)*w.sway
  g.eye.set(w.x+offset*c,w.ground+w.height+.036*w.sway*Math.sin(2*w.step),w.z+offset*s)
  g.roll=.0045*Math.sin(w.step)*w.sway
}
export function walkArea(w){
  if(w.ground===landing)return '看台环廊'
  const l=aisle(w.x,w.z)
  if(l)return l.g.name+' · '+(l.r>25?'上层看台':'看台阶梯')
  if((w.x/82)**2+(w.z/54)**2>1)return '环场跑道'
  return Math.abs(w.z)>27?'内场长边':'内场短边'
}
