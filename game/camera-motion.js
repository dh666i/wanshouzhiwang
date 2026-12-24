import {apron,canopy,gridY,tower,terrace,roofHeight,openingRadius,moonGeometry,pondCentre,cameraRange,support} from './layout.js'
import {weather} from './weather-cues.js'
import {screenContact} from './screen-pose.js'

// World units are metres. Moving by a normalised vector keeps diagonals
// and diagonals with Shift from travelling faster than the selected rate.
const {sin,cos,hypot,min,max,PI}=Math
const clamp=(n,lo,hi)=>min(hi,max(lo,n))
export const orbitStops=[.01,.02,.03,.05,.07,.1,.15,.2,.25,.5,.75,1,1.25,1.5,1.75,2,2.25,2.5,2.75,3]
export const orbitRate=n=>Number.isFinite(n)?clamp(n,.01,3):1
// Map the native range to hundredths of real speed. Slow speeds occupy
// the first 28% of the track instead of the first 8%. A 1000-step scale
// gives every hundredth, even where this quadratic is steepest.
export const ratePosition=rate=>Math.round(1000*Math.sqrt((orbitRate(rate)-.01)/2.99))
export const rateFromPosition=x=>(1+Math.round(299*(clamp(x,0,1000)/1000)**2))/100
export function rateStep(n,direction){
  return direction<0?orbitStops.findLast(v=>v<n-1e-6)??.01:orbitStops.find(v=>v>n+1e-6)??3
}
export const flightSteps=[1.5,4,8,13,22,36]
export const flightSetting=n=>Number.isInteger(n)?clamp(n,0,flightSteps.length-1):3
// One mouse mapping for a seat, a held travelling lens and free flight.
// Relative (locked) mouse motion always looks in the direction of travel.
export const turnFactor=1.29
export const turnPerPixel=(fov,height,gain=1,grab=false,relative=false)=>
  turnFactor*gain*fov*PI/(180*max(1,height))*(grab&&!relative?-1:1)
// Pinhole coordinates (x,y,-1), including an off-centre projection.
// Preserve the picked ray's elevation, then solve its azimuth. There
// is no exact solution at the poles without rolling the horizon. Ease
// back to ordinary panning before reaching the singularity there.
export function grabView(g,x,y,dx,dy,gain=1){
  const u=x+dx*gain,v=y+dy*gain
  const h=g.pitch
  const a=cos(h)-y*sin(h)
  const elevation=(sin(h)+y*cos(h))/hypot(1,x,y)
  const pitch=Math.asin(clamp(elevation*hypot(1,u,v)/hypot(1,v),-1,1))-Math.atan(v)
  const b=cos(pitch)-v*sin(pitch)
  const k=clamp((min(a/hypot(1,y),b/hypot(1,v))-.12)/.26,0,1)
  const w=k*k*(3-2*k)
  const yaw=Math.atan2(x,a)-Math.atan2(u,b)
  g.yaw+=w*yaw+(1-w)*(Math.atan(x)-Math.atan(u))
  g.pitch=clamp(w*pitch+(1-w)*(h+Math.atan(y)-Math.atan(v)),-PI/2+.001,PI/2-.001)
}
// Scale focal length, rather than the field angle. One notch then changes
// the projected size by the same ratio with a wide or a very long lens.
export function zoomTarget(fov,delta,maxFov=105,minFov=4){
  if(!Number.isFinite(delta)||!delta)return fov
  return clamp(360/PI*Math.atan(Math.tan(fov*PI/360)*Math.exp(clamp(.00132*delta,-.49,.49))),minFov,maxFov)
}
// x and y are the cursor offset from the optical axis in half-heights.
// Reproject on every eased frame. No depth guess or scene raycast needed
// because the viewpoint is stationary. Roll stays zero, even at the poles.
export function zoomView(g,x,y,from,to){
  if(from===to||(!x&&!y))return
  const a=Math.tan(from*PI/360),d=Math.tan(to*PI/360)-a
  grabView(g,x*a,y*a,x*d,y*d)
}
// The display may be narrower than the base composition. Inherit its
// actual lens, then keep the wheel target under the pointer in all three
// in-place modes (seat, held shot, flight). Keyboard zoom stays centred.
export function zoomAnchor(x,y,box,aspect,m){
  if(x==null||y==null||!box.width||!box.height)return {x:0,y:0}
  return {x:(2*(x-box.left)/box.width-1+m[8])*aspect,
    y:1-2*(y-box.top)/box.height+m[9]}
}
export function advanceZoom(g,from,to,dt,snap=false){
  if(!g?.zoom)return from
  let next=from+(to-from)*(snap?1:-Math.expm1(-Math.max(0,dt)*15))
  if(Math.abs(to-next)<.0001)next=to
  zoomView(g,g.zoom.x,g.zoom.y,from,next)
  if(next===to)g.zoom=null
  return next
}
// Pointer events can arrive between frames. Build the world ray from the
// live input angles, with the current lens shift, without touching the
// last rendered camera. A second input after a fast turn must use that turn.
export function flightRay(g,m,x,y,front,ray){
  const u=(x+m[8])/m[0],v=(y+m[9])/m[5],roll=g.roll??0
  const a=u*cos(roll)-v*sin(roll),b=u*sin(roll)+v*cos(roll)
  const sy=sin(g.yaw),cy=cos(g.yaw),sp=sin(g.pitch),cp=cos(g.pitch)
  front.set(sy*cp,sp,-cy*cp)
  const flat=cp-b*sp
  return ray.set(sy*flat+cy*a,sp+b*cp,-cy*flat+sy*a).normalize()
}
// A middle click is a short, interruptible look at the selected ray.
// The entire motion is angular. There is no position target or orbit
// centre to chase when the subject moves or the user touches a key.
export function pointTurn(g,ray){
  const span=hypot(ray.x,ray.z)
  const a=span>1e-7?Math.atan2(ray.x,-ray.z)-g.yaw:0
  const yaw=Math.atan2(sin(a),cos(a))
  const pitch=clamp(Math.atan2(ray.y,span),-PI/2+.001,PI/2-.001)-g.pitch
  const arc=hypot(yaw*cos(g.pitch+.5*pitch),pitch)
  if(arc<1e-7)return null
  return {x:g.yaw,y:g.pitch,yaw,pitch,elapsed:0,seconds:.155+min(.23,Math.sqrt(arc)*.178)}
}
export function advanceTurn(g,dt){
  const turn=g?.turn
  if(!turn||dt<=0||!Number.isFinite(dt))return
  turn.elapsed+=dt
  const t=min(1,turn.elapsed/turn.seconds)
  const k=t*t*t*(10-15*t+6*t*t)
  g.yaw=turn.x+k*turn.yaw
  g.pitch=turn.y+k*turn.pitch
  if(t===1)g.turn=null
}
const bodyRadius=.31,bodyTop=.095,bodyLength=1.42
export function actorGapSq(eye,head){
  const y=eye.y-clamp(eye.y,head.y-bodyLength,head.y+bodyTop)
  return (eye.x-head.x)**2+(eye.z-head.z)**2+y*y
}
// Ray against the union of a vertical cylinder and two spherical caps.
// Projecting only in plan view misses the head and feet from a high lens.
// Rays from the inside can still move away from the subject.
export function actorRange(eye,ray,head){
  const x=head.x-eye.x,y=head.y-eye.y,z=head.z-eye.z
  const r2=bodyRadius*bodyRadius
  const a=ray.x**2+ray.z**2,b=x*ray.x+z*ray.z,c=x*x+z*z-r2
  const lo=y-bodyLength,hi=y+bodyTop
  const reach=b+ray.y*clamp(0,lo,hi)
  if(c+clamp(0,lo,hi)**2<=0)return reach>0?0:Infinity
  let nearest=Infinity
  const disc=b*b-a*c
  if(a>1e-12&&disc>=0){
    const t=(b-Math.sqrt(disc))/a
    if(t>=0&&t*ray.y>=lo&&t*ray.y<=hi)nearest=t
  }
  for(const level of [lo,hi]){
    const u=b+level*ray.y,v=u*u-c-level*level
    if(u>=0&&v>=0)nearest=min(nearest,u-Math.sqrt(v))
  }
  return nearest
}
// An eye close to a performer needs centimetre-scale taps. Slow
// continuously near the capsule, even when the lens is aimed down at the
// costume. Shift deliberately ignores the limit. Never steer the camera.
export function flightRate(eye,head,rate,boost=false,fine=false,guard=true){
  if(boost&&!fine)return rate*2.5
  if(head&&guard){
    const range=Math.sqrt(actorGapSq(eye,head))
    // From .85 m the default speed is about .60 m/s. Recover the full
    // selected speed on the way out, without changing the stored slider.
    if(range<8)rate=min(rate,.32+.40*range*range+.036*range*range*range)
  }
  return rate*(fine?.1:1)
}
export const tourBounds={
  indoor:{radius:[34,129],height:[3.6,111]},
  outside:{radius:[170,382],height:[10,235]}
}
export const outsidePoses={
  plaza:{radius:286,height:14,fov:63},
  water:{radius:318,height:18,fov:76},
  above:{radius:192,height:230,fov:73},
  skyline:{radius:380,height:157,fov:62}
}
// The visible position can be inside the normal outside rail during an
// overhead pass. Join from the actual yaw and pitch, taking the shorter
// turn even when the free camera has already turned several revolutions.
export function outsideEntry(g,angle,radius,height){
  const r=hypot(g.eye.x,g.eye.z)
  const yaw=Math.atan2(sin(g.yaw+angle),cos(g.yaw+angle))
  const duration=1.35+max(Math.abs(r-radius)/23,Math.abs(g.eye.y-height)/16,Math.abs(yaw)/1.1)
  return {radius:r,height:g.eye.y,yaw,pitch:g.pitch,roll:g.roll??0,age:0,duration}
}
// Close to a tower, rise before rotating. At an eave, move towards the
// opening on the same side of the steel as the pilot. The vertical probe
// is run once on entry, never per frame. Both ends have zero offset.
export function indoorEntry(g,angle,radius,height){
  const entry=outsideEntry(g,angle,radius,height)
  const {x,y,z}=g.eye
  const nearTower=y<25&&hypot(Math.abs(x)-tower.x,Math.abs(z)-tower.z)<14
  const atRoof=y>35&&hypot(x/openingRadius[0],z/openingRadius[1])>.96
  let lift=0
  if(nearTower)lift=25-y
  if(atRoof&&y<61){
    let above=y>=46
    for(let h=y;above&&h<=60;h+=.5)above=flightClearance(x,h,z)>=0
    lift=(above?61:35)-y
  }
  const range=cameraRange(angle,height,radius)
  entry.duration+=max(Math.abs(range-entry.radius)/27,Math.abs(lift)/12)
  entry.lift=lift
  entry.delay=entry.duration*(nearTower?.71:atRoof?.68:0)
  return entry
}
export function entryLift(entry){
  if(!entry.lift)return 0
  const ease=t=>t<=0?0:t>=1?1:t*t*t*(t*(6*t-15)+10)
  const u=entry.age/entry.duration
  return entry.lift*ease(u/.31)*(1-ease((u-.71)/.29))
}
// Fixed, elevated sight lines below the steel, with the low apron and
// the air above the hanging displays inside the same lens. These do not
// replace the seat saved on the ticket or change the show clock.
export const skySeats={
  1:['正面广角',[0,18,81,0,39,0,76]],
  2:['穹顶全景',[0,11,72,0,64,0,101]],
  3:['斜侧广角',[-41,19,76,0,40,0,75]],
  4:['短边广角',[115,20,4,0,39,0,65]],
  5:['对面全景',[0,10.8,-69,0,52,0,94]]
}
// Start moving before the ascent. Do not chase individual wing beats
// or flip the lens on every school. Normalised intervals are local to
// the same recordings that drive the flight paths.
export function skyWeight(air){
  if(!air)return 0
  const t=air.time
  const smooth=(a,b)=>{
    const k=clamp((t-a)/(b-a),0,1)
    return k*k*(3-2*k)
  }
  if(air.flock)return air.sky
  if(air.kind===weather.fox)return smooth(201.73,213.5)*(1-smooth(229.4,240.23))
  if(air.kind===weather.grove)return smooth(200.12,209.67)*(1-smooth(227.93,237.8))
  if(air.ridge)return smooth(260.42,274.88)*(1-smooth(298.17,306.9))
  if(air.kind===weather.phoenix)return smooth(295.46,302.9)*(1-smooth(315.5,323.84))
  if(air.kind===weather.sea)return smooth(200,208.92)*(1-smooth(222.4,232.1))
  if(air.kind===weather.rose)return smooth(180.6,194.9)*(1-smooth(224,235.8))
  if(air.kind===weather.paper)return air.climb??0
  if(air.breach){
    const {entry,land,end}=air.breach
    return smooth(entry-5,entry+.76)*(1-smooth(land+.3,end))
  }
  return 0
}
export function aerialFrame(theta,distance,height,aimY,fov,sky,kind=weather.duet){
  if(sky<=0||distance<=47)return {aimY,fov}
  const side=sin(theta)**2,fade=clamp((distance-47)/17,0,1)
  const k=fade*fade*(3-2*fade)*sky*sky*(3-2*sky)
  const lower=Math.atan2(apron.y-height,max(16,distance-26-19*side))-.052
  const near=kind===weather.duet?54+37*side:kind===weather.reef?52+18*side:
    kind===weather.rose?37+13*side:kind===weather.fox?28+25*side:kind===weather.sand?24+26*side:
    kind===weather.grove?44+26*side:71+26*side
  const upper=Math.atan2(154-height,max(4,distance-near))+.046
  const base=Math.atan2(aimY-height,distance)
  const half=max(fov*PI/360,min(103*PI/360,(upper-lower)/2))
  const target=max(base,upper-half)
  return {aimY:height+distance*Math.tan(base+k*(target-base)),fov:fov+k*(half*360/PI-fov)}
}
// Physical moon in lanterns.js. Use the tangent to the sphere, not its
// geocentric height, when fitting a low, off-axis view across the bowl.
export function moonFrame(theta,distance,height,aimY,fov,sky){
  if(sky<=0||distance<=47)return {aimY,fov}
  const depth=distance-moonGeometry.z*cos(theta)
  const dy=moonGeometry.y+moonGeometry.lift*sky-height
  const radius=moonGeometry.radius+moonGeometry.growth*sky
  const upper=Math.atan2(dy,depth)+Math.asin(radius/hypot(depth,dy))+.061
  const edge=min(distance-12,apron.radius+(apron.width*.5-apron.radius)*Math.abs(sin(theta))+
    (apron.depth*.5-apron.radius)*Math.abs(cos(theta)))
  const lower=Math.atan2(apron.y-height,distance-edge)-.039
  const base=Math.atan2(aimY-height,distance)
  const fit=(upper-lower)*.5
  const half=max(fov*PI/360,min(PI/4,fit))
  // At a low stand-off above a corner the entire stage can span more
  // than 100 degrees. Crop the near edge before stretching the picture.
  const target=max(upper-half,min(base,lower+half))
  const fade=clamp((distance-47)/18,0,1)
  const k=fade*fade*(3-2*fade)*sky*sky*(3-2*sky)
  return {aimY:height+distance*Math.tan(base+k*(target-base)),fov:fov+k*(half*360/PI-fov)}
}
// Fit the near entrance plinth and a high break to the same shot. Looking
// down the long axis of the ellipse needs greater stand-off. At street
// height, allow headroom for the shell above the near-facing eave.
export function outdoorAim(angle,radius,height,water=0){
  const edge=hypot(156*sin(angle),126*cos(angle))
  const base=Math.atan2(height-1,radius-edge)
  const peak=Math.atan2(height-155,radius+(height<155?-edge:edge))
  const pitch=(base+peak)*.5
  const target=clamp(height-radius*Math.tan(pitch),18,119)
  const u=clamp((radius-171)/91,0,1)
  const overhead=clamp((height-164)/63,0,1)
  const centre=51-26*overhead*overhead*(3-2*overhead)
  const normal=centre+(target-centre)*u*u*(3-2*u)
  // Past the city ring, frame the spread above the oculus rather than
  // the near eave. Blend with distance, so a wheel nudge or a held
  // panorama keeps the same optical axis all the way around the bowl.
  const blend=clamp((radius-345)/35,0,1)
  const skyline=normal+(88-normal)*blend*blend*(3-2*blend)
  return skyline+(54-skyline)*water
}
export function outdoorOrbit(time,angle,out){
  const long=sin(angle)**2
  const h=139+24*sin(time*.098+.28)
  const r=290+11*cos(time*.128)+16*long
  const edge=hypot(156*sin(angle),126*cos(angle))
  const target=Math.atan2(h-outdoorAim(angle,r,h),r)
  const low=Math.atan2(h-1,r-edge)
  const high=Math.atan2(h-155,r+(h<155?-edge:edge))
  out.radius=r;out.height=h
  out.fov=Math.max(47.2+2.35*sin(time*.073),360/PI*max(low-target,target-high)+3.8)
  return out
}
export function flightTarget(out,g,x,z,y,speed,level,fov=36){
  const pitch=level?0:g.pitch
  const forward=-z*cos(pitch),rise=y*.83-z*sin(pitch)
  const length=max(1,hypot(x,forward,rise))
  // A 4-degree telephoto shot magnifies lateral movement by about 9x.
  // Limit the projected travel, not the forward speed. This also handles
  // a horizontal walk while looking down from the roof, and does not
  // steer diagonal input or introduce vertical drift in level mode.
  let v=speed/length
  if(fov<36){
    const magnification=Math.tan(18*PI/180)/Math.tan(max(4,fov)*PI/360)
    const across=hypot(x,rise*cos(g.pitch)-forward*sin(g.pitch))/length
    v/=Math.sqrt(1+(magnification*magnification-1)*across*across)
  }
  out.x=v*(cos(g.yaw)*x+sin(g.yaw)*forward)
  out.y=v*rise
  out.z=v*(sin(g.yaw)*x-cos(g.yaw)*forward)
  return out
}
const lower=terrace(27),upper=terrace(28)
const innerEdge=openingRadius[0]-94
const towerCos=cos(tower.yaw),towerSin=sin(tower.yaw)
function footprint(x,z,shape){
  const a=x-shape.width*.5+shape.radius,b=z-shape.depth*.5+shape.radius
  return hypot(max(0,a),max(0,b))+min(0,max(a,b))-shape.radius
}
// Signed space around the fixed shells only. Leave the performance space,
// including the moving screens and centre lift, accessible for close-ups.
// A small lens margin prevents a wide near plane from peeking through.
export function flightClearance(px,y,pz){
  const x=Math.abs(px),z=Math.abs(pz)
  if(y>60)return y-59
  let gap=30
  if(x<48&&z<28){
    const crown=canopy.height-canopy.rise*min(1,(z/20.55)**2)
    gap=min(max(footprint(x,z,apron),y-apron.y),
      max(footprint(x,z,canopy),gridY-.11-y,y-crown))-.29
    // Each corner has a permanent steel post inside the moving walls.
    // Its foot and cap are wider than the four vertical chords.
    const column=max(Math.abs(x-support.x),Math.abs(z-support.z))
    gap=min(gap,max(column-support.base/2,apron.y-y,y-gridY)-.19)
  }
  if(Math.abs(x-tower.x)<9&&Math.abs(z-tower.z)<9){
    const a=x-tower.x,b=z-tower.z
    gap=min(gap,max(Math.abs(a*towerCos+b*towerSin)-tower.width*.5,
      Math.abs(b*towerCos-a*towerSin)-tower.gap,y-tower.base-tower.height)-.33)
  }
  // Invert standPoint, whose two semi-axes grow by an equal number of
  // metres. Uniformly scaling a single ellipse misses diagonal seat blocks.
  if(hypot(x/93,z/63)<1||hypot(x/160,z/130)>1)return gap
  let r=hypot(x,z)-79
  for(let i=0;i<4;i++){
    const a=94+r,b=64+r,u=(x/a)**2,v=(z/b)**2
    r+=(u+v-1)/(2*(u/a+v/b))
  }
  const angle=Math.atan2(x/(94+r),z/(64+r))
  const span=clamp((r-innerEdge)/48,0,1)
  const top=roofHeight(angle,span)+.34
  const steel=roofHeight(angle,0)-6.54
  const truss=steel+(45-steel)*span-.43
  // A continuous ramp just above the steps avoids a bump at every row.
  // The upper bank is steeper and starts beyond the service aisle.
  const floor=r<lower.r?1.65+(r-1)*.415/.776:
    r<upper.r?lower.y+(r-lower.r)*(upper.y-lower.y)/(upper.r-lower.r):
    upper.y+(r-upper.r)*.585/.776
  const seatSpace=max(.02-r,y-floor-1.57)
  const overhead=max(innerEdge-.5-r,truss-y)
  const inside=min(seatSpace,overhead,48.08-r)
  // Leave room to fly around the outside and to descend over the open
  // centre. Include the entrance steps at ground level.
  const outside=r-62.12
  const steps=max(r-64.72,y-1.8)
  return min(gap,max(inside,y-top,min(outside,steps)))
}
// Subdivide by distance, including a single long pointer event. On contact
// slide in the requested plane. Horizontal travel never drifts vertically
// at sloped seats, and a straight lift never drifts sideways at the roof.
export function moveFlight(eye,dx,dy,dz,guard=true,velocity=null,panels=null){
  const x=clamp(eye.x+dx,-387,387),y=clamp(eye.y+dy,.48,260),z=clamp(eye.z+dz,-387,387)
  if(velocity){
    if(x!==eye.x+dx)velocity.x=0
    if(y!==eye.y+dy)velocity.y=0
    if(z!==eye.z+dz)velocity.z=0
  }
  dx=x-eye.x;dy=y-eye.y;dz=z-eye.z
  const distance=hypot(dx,dy,dz)
  if(!distance)return
  if(!guard||min(y,eye.y)>60){eye.x=x;eye.y=y;eye.z=z;return}
  const steps=Math.ceil(distance/.26)
  dx/=steps;dy/=steps;dz/=steps
  const clips=panels&&Math.min(y,eye.y)<gridY+.26
  const normal=clips?[]:null
  // F can take over a directed lens already inside the safety margin.
  // Allow it to exit without snapping, then resume normal protection.
  let free=flightClearance(eye.x,eye.y,eye.z)>=0
  for(let i=0;i<steps;i++){
    let a=eye.x+dx,b=eye.y+dy,c=eye.z+dz
    let gap=flightClearance(a,b,c)
    if(gap<0&&free){
      const h=.001,flat=dx!==0||dz!==0
      for(let pass=0;pass<3&&gap<0;pass++){
        const nx=flat?(flightClearance(a+h,b,c)-flightClearance(a-h,b,c))/(2*h):0
        const ny=dy?(flightClearance(a,b+h,c)-flightClearance(a,b-h,c))/(2*h):0
        const nz=flat?(flightClearance(a,b,c+h)-flightClearance(a,b,c-h))/(2*h):0
        const length=nx*nx+ny*ny+nz*nz
        if(length<1e-8)break
        const k=(.000005-gap)/length
        a+=k*nx;b+=k*ny;c+=k*nz
        if(velocity){
          const inward=min(0,velocity.x*nx+velocity.y*ny+velocity.z*nz)/length
          velocity.x-=inward*nx;velocity.y-=inward*ny;velocity.z-=inward*nz
        }
        gap=flightClearance(a,b,c)
      }
      if(gap<0||hypot(a-eye.x,b-eye.y,c-eye.z)>distance/steps+.00001)break
    }
    if(clips&&Math.abs(a)<39&&Math.abs(c)<23){
      const from=[eye.x,eye.y,eye.z]
      const hit=screenContact(from,[a,b,c],panels,true,normal)
      if(hit<=1){
        // Keep the tangent when hitting a wall diagonally. A pilot
        // moving in level mode must not ride up a tilting screen.
        const flat=dx!==0||dz!==0
        const nx=flat?normal[0]:0,ny=dy?normal[1]:0,nz=flat?normal[2]:0
        const n=nx*nx+ny*ny+nz*nz
        if(n<1e-9)break
        const dot=(a-eye.x)*nx+(b-eye.y)*ny+(c-eye.z)*nz
        const slide=(1-hit)*dot+Math.sign(dot)*Math.min(.0001,hit*Math.abs(dot))
        a-=nx*slide/n;b-=ny*slide/n;c-=nz*slide/n
        if(velocity){
          const along=(velocity.x*nx+velocity.y*ny+velocity.z*nz)/n
          velocity.x-=nx*along;velocity.y-=ny*along;velocity.z-=nz*along
        }
        gap=flightClearance(a,b,c)
        if(free&&gap<0||screenContact(from,[a,b,c],panels,true)<=1)break
      }
    }
    eye.x=a;eye.y=b;eye.z=c
    free=gap>=0
  }
}
// Wheel travel is measured along the cursor ray. Reserve a small viewing
// distance for the near plane. Integrating wheel impulses in log space
// makes a fine trackpad and a detented wheel agree for the same travel.
export function dollyTo(g,ray,range,delta){
  if(!g?.fly||!Number.isFinite(range)||!Number.isFinite(delta)||!delta)return
  const d=g.dolly
  g.velocity.set(0,0,0)
  const projected=d.dot(ray)
  const rest=Math.sign(projected)===-Math.sign(delta)?min(projected,max(0,range-.24)):0
  const travel=-Math.expm1(clamp(delta*.00165,-.47,.47))
  const left=range-rest
  const step=(travel>0?max(0,left-.24):max(.26,left-.24))*travel
  d.copy(ray).multiplyScalar(clamp(rest+step,-32,32))
}
// A distinct inertial flight mode. Integrate in seconds, retaining the
// original fine controls for inspection. The pilot's target and the
// displayed heading are separate so a burst of mouse events cannot bank
// the horizon by an amount proportional to the frame rate.
export function droneTurn(g,dx,dy){
  g.turn=null
  g.turnX=clamp((g.turnX??0)+dx,-PI,PI)
  g.turnY=clamp(g.pitch+(g.turnY??0)+dy,-PI/2+.001,PI/2-.001)-g.pitch
}
export function glideTurn(g,dt,x=0){
  if(!(g.drone||g.human)||!(dt>0))return
  const t=min(.1,dt),k=-Math.expm1(-t/(g.human?.049:.097)),dx=(g.turnX??0)*k,dy=(g.turnY??0)*k
  g.yaw+=dx
  g.pitch=clamp(g.pitch+dy,-PI/2+.001,PI/2-.001)
  g.turnX=(g.turnX??0)-dx
  g.turnY=(g.turnY??0)-dy
  if(g.human)return
  const bank=clamp(-.114*dx/t-.057*x,-.172,.172)
  g.roll=(g.roll??0)+(bank-(g.roll??0))*(-Math.expm1(-t/.19))
  if(Math.abs(g.roll)<1e-6)g.roll=0
}
// The picker sees over the row from 3.15 m up. Lower the seated eye
// to 1.62 m, leaving space for breathing above the navigation margin.
export function audiencePose(area){
  const [,theta,r,y]=area.view,h=area.isFloor?1.73:y-1.53
  return [r*sin(theta),h,r*cos(theta),-theta,Math.atan2(13-h,r),0,61,.066]
}
// Micro-movements are evaluated on the show clock and never fed back
// into the viewer's own aim. Fade them away on a long lens.
export function seatMotion(time,fov){
  const k=clamp((fov-10)/48,0,1)
  const air=sin(time*1.48+.23)+.17*sin(time*2.96)
  return {rise:k*.012*air,yaw:k*(.0017*sin(time*.84)+.00075*sin(time*1.67)),
    pitch:k*(.0019*air+.0006*sin(2.23*time)),roll:k*.00135*sin(.92*time+.2)}
}
export function flyStep(g,x,z,y,speed,level,dt,guard=true,fov=36,panels=null){
  if(!g?.fly||!Number.isFinite(dt)||dt<=0)return
  const glide=g.dolly
  if(glide?.lengthSq()){
    if(x||z||y)glide.set(0,0,0)
    else{
      const w=glide.lengthSq()<1e-8?1:-Math.expm1(-min(dt,.1)/.058)
      moveFlight(g.eye,w*glide.x,w*glide.y,w*glide.z,guard,null,panels)
      glide.multiplyScalar(1-w)
      return
    }
  }
  const v=g.velocity,d=flightTarget(g.goal,g,x,z,y,speed,level,fov)
  // Integrate the exponential, including distance covered within the frame.
  // Braking is firmer than acceleration. Releasing at close range should
  // stop within a few centimetres on the slowest setting.
  const tau=g.drone?(x||y||z)?.34:.26:(x||y||z)?.032:.022
  const t=min(.10,dt),k=-Math.expm1(-t/tau)
  const dx=d.x*t+(v.x-d.x)*tau*k,dy=d.y*t+(v.y-d.y)*tau*k,dz=d.z*t+(v.z-d.z)*tau*k
  for(const axis of ['x','y','z']){
    v[axis]+=(d[axis]-v[axis])*k
    if(Math.abs(v[axis])<.0003)v[axis]=0
  }
  moveFlight(g.eye,dx,dy,dz,guard,v,panels)
}
// Find a pan plane once on pointer-down. Depth in camera space (rather
// than ray length) keeps off-centre picks under the cursor. The fixed
// shells use the navigation field and the head and torso use a capsule.
export function panDepth(eye,ray,front,surface=Infinity,body=Infinity){
  const dot=ray.x*front.x+ray.y*front.y+ray.z*front.z
  const limit=min(236,surface,body+.24,ray.y<-.0001?-eye.y/ray.y:Infinity)
  let depth=0,found=false
  for(let i=0;i<104&&depth<limit;i++){
    const x=eye.x+ray.x*depth,y=eye.y+ray.y*depth,z=eye.z+ray.z*depth
    let step=flightClearance(x,y,z)
    if(step<.008){
      // The navigation field has extra room around hard surfaces.
      // On a panel use the exact hit instead of its clearance margin.
      if(surface-depth<1.42)depth=surface
      else depth+=.24
      found=true
      break
    }
    depth+=clamp(step*.74,.038,42)
  }
  if(!found)depth=limit<236?limit:clamp(hypot(eye.x,eye.z,eye.y-12)*.57,2,94)
  return clamp(min(depth,limit)*dot,.19,165)
}
export function panFlight(g,x,y,fov,height,guard=true,panels=null){
  const scale=2*Math.tan(fov*PI/360)/max(1,height)
  const distance=g.panDistance??clamp(hypot(g.eye.x,g.eye.z,g.eye.y-12)*.49,1.35,52)
  const roll=g.roll??0
  const u=(-x*cos(roll)-y*sin(roll))*scale*distance,v=(y*cos(roll)-x*sin(roll))*scale*distance
  moveFlight(g.eye,u*cos(g.yaw)-v*sin(g.pitch)*sin(g.yaw),v*cos(g.pitch),
    u*sin(g.yaw)+v*sin(g.pitch)*cos(g.yaw),guard,null,panels)
}
// Keep the selected point at its original pixel while looking around it.
// Resolve the ray into the camera's right, up and forward axes just once
// at pointer-down. A plain lookAt() would snap an off-axis point to centre.
export function inspectionPivot(g,ray,range){
  if(!g?.fly||!Number.isFinite(range)||range<=0)return null
  const ca=cos(g.yaw),sa=sin(g.yaw),cp=cos(g.pitch),sp=sin(g.pitch)
  const x=ray.x*range,y=ray.y*range,z=ray.z*range
  const flat=sa*x-ca*z
  return {x:g.eye.x+x,y:g.eye.y+y,z:g.eye.z+z,
    right:ca*x+sa*z,up:y*cp-flat*sp,forward:flat*cp+y*sp,range}
}
export function inspectAround(g,pivot,dx,dy,height,fov,guard=true,gain=1,panels=null){
  if(!g?.fly||!pivot||!(height>0)||(!dx&&!dy))return
  const k=clamp(Math.tan(fov*PI/360)/.37,.23,1.25)*gain/height
  const yaw=g.yaw,pitch=g.pitch
  const da=clamp(4.2*dx*k,-PI,PI)
  const db=clamp(pitch-2.65*dy*k,-PI/2+.001,PI/2-.001)-pitch
  const {x,y,z,right,up,forward,range}=pivot
  // Trace the arc, not the chord. Sliding along an obstruction would
  // displace the target and make reversing direction feel unpredictable.
  const count=Math.max(1,Math.ceil((Math.abs(da)+Math.abs(db))*range/(guard?.22:1.75)))
  let free=guard&&flightClearance(g.eye.x,g.eye.y,g.eye.z)>=0
  function advance(t){
    const a=yaw+t*da,b=pitch+t*db,flat=forward*cos(b)-up*sin(b)
    const px=x-(right*cos(a)+flat*sin(a)),py=y-up*cos(b)-forward*sin(b),pz=z-right*sin(a)+flat*cos(a)
    if(Math.abs(px)>387||Math.abs(pz)>387||py<.48||py>260)return false
    if(guard){
      const next=flightClearance(px,py,pz)>=0
      if(free&&!next)return false
      if(panels&&screenContact([g.eye.x,g.eye.y,g.eye.z],[px,py,pz],panels,true)<=1)return false
      free=next
    }
    g.eye.x=px;g.eye.y=py;g.eye.z=pz
    g.yaw=a;g.pitch=b
    return true
  }
  for(let i=1;i<=count;i++){
    if(advance(i/count))continue
    let lo=(i-1)/count,hi=i/count
    for(let j=0;j<10;j++){
      const mid=(lo+hi)*.5
      if(advance(mid))lo=mid
      else hi=mid
    }
    break
  }
}
const motors=[[.099,.026,.211],[.077,.012,.26],[.048,.004,.129]]
const motor=(high,outside)=>motors[outside?2:high?1:0]
// The crane has its own continuous clock. With a 0.01x pan a complete
// 44-second rise/fall would otherwise take over an hour. Limit its speed
// at the other extreme too. No phase jumps when the turn rate changes.
export const craneRate=rate=>Math.min(1.08,Math.sqrt(orbitRate(rate)*.94+.06))
export function orbitFrame(t,theta,high,outside,out){
  if(outside)return outdoorOrbit(t,theta,out)
  if(high){
    out.height=93+11*sin(t*.175+.29)
    out.radius=54+6.8*sin(t*.175)
    out.fov=51-3.5*cos(t*.24)+16*sin(theta)**2
  }else{
    out.height=17+10*sin(t*.144)+4.2*sin(t*.43)
    out.radius=71+21*sin(t*.144+.68)+7*cos(t*.45)
    out.fov=46+6.4*sin(t*.193)+3.5*cos(t*.312)
  }
  return out
}
// Mean lap duration. The cosine modulation is bounded, not cumulative.
export const orbitPeriod=(rate,high,outside)=>2*PI/(motor(high,outside)[0]*orbitRate(rate))
// Integrate the same smootherstep that blends a banked takeover onto
// the rail. Full angular speed before the lift can clip a corner tower.
export function orbitElapsed(time,duration,delay=0){
  const span=duration-delay,u=clamp((time-delay)/span,0,1)
  return span*u**4*(2.5-3*u+u*u)+max(0,time-duration)
}
export function orbitAdvance(t,dt,rate,direction,high,outside){
  const end=t+dt*rate
  const [base,amp,freq]=motor(high,outside)
  // Integrate the travelling shot's azimuth between two local times.
  return direction*(base*(end-t)+amp*(sin(end*freq)-sin(t*freq))/freq)
}
// Rewind the motor from the outer pool centre at the musical attack.
// Counter-clockwise travel frames its partner across the same entrance.
export function waterEntryAngle(lead,rate,direction){
  const [x,,z]=pondCentre(0,direction,1)
  return Math.atan2(x,z)-orbitAdvance(0,lead,rate,direction,true,true)
}
