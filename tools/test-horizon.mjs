import assert from 'node:assert/strict'
import {Vector3,Vector4,Group} from '../game/lib/three.module.min.js'
import {orbitRate,orbitStops,rateStep,ratePosition,rateFromPosition,orbitPeriod,flightSteps,flightTarget,flyStep,panFlight,moveFlight,flightClearance,orbitAdvance,
  outsidePoses,outdoorAim,outdoorOrbit,tourBounds,moonFrame,aerialFrame,skyWeight,panDepth,flightRate,turnPerPixel,skySeats,
  actorGapSq,actorRange,dollyTo,grabView,zoomView,zoomTarget} from '../game/camera-motion.js'
import {standPoint,apron,canopy,tower,towers,cameraRange,cameraClearance,moonGeometry} from '../game/layout.js'
import {sections,cameras} from '../game/seating.js'
import {buildExterior,roofHeight} from '../game/exterior.js'
import {horizonRig} from '../game/horizon.js'
import {lanterns,lanternCount,lanternReleases} from '../game/lanterns.js'
import {highBreak,horizonCue,profiles,canopySalvos,outsideViews,outsideViewIndex,motifs} from '../game/horizon-cues.js'
import {shellCount} from '../game/sky-fire.js'
import {eaveBays} from '../game/eave-rain.js'
import {tracks,sample} from '../game/show.js'
import {cityAt,luocheng} from '../game/luocheng.js'
import {layers,palette,bindPose} from '../game/figure-data.js'
import {rigidPart} from '../game/garment.js'
const near=(a,b,eps=.0001)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b)
const state=()=>({eye:new Vector3(0,50,0),yaw:.42,pitch:.75,fly:true,velocity:new Vector3(),goal:new Vector3(),dolly:new Vector3()})
for(let n=1;n<=300;n++){
  assert.equal(rateFromPosition(ratePosition(n/100)),n/100)
}
assert.equal(ratePosition(.01),0)
assert.equal(ratePosition(3),1000)
assert.ok(ratePosition(.25)>280&&ratePosition(.25)<290)
for(let n=1;n<=1000;n++){
  const step=rateFromPosition(n)-rateFromPosition(n-1)
  assert.ok(step>=0&&step<.01001)
}
for(let j=0;j<orbitStops.length;j++){
  const s=orbitStops[j]
  near(rateStep(s,-1),orbitStops[Math.max(0,j-1)])
  near(rateStep(s,1),orbitStops[Math.min(j+1,orbitStops.length-1)])
  for(const outside of [false,true])for(const up of [false,true]){
    const delta=orbitAdvance(0,10,s,1,up,outside)
    near(delta,-orbitAdvance(0,10,s,-1,up,outside))
    let integrated=0
    for(let n=0;n<600;n++)integrated+=orbitAdvance(n*s/60,1/60,s,1,up,outside)
    near(delta,integrated)
    near(delta,orbitAdvance(0,10*s,1,1,up,outside))
    const cycle=orbitPeriod(s,up,outside)
    near(orbitAdvance(0,cycle*50,s,1,up,outside)/50,Math.PI*2,.0025)
  }
}
assert.deepEqual([orbitRate(-2),orbitRate(9),orbitRate(NaN)],[.01,3,1])
for(const speed of flightSteps){
  const g=state(),v=new Vector3()
  near(flightTarget(v,g,1,-1,0,speed,true).length(),speed)
  near(v.y,0)
  near(flightTarget(v,g,0,-1,0,speed,false).y,Math.sin(g.pitch)*speed)
  near(flightTarget(v,g,1,-1,1,speed,false).length(),speed)
  let old
  for(const fps of [20,30,60,120]){
    const frame=state()
    for(let i=0;i<fps;i++)flyStep(frame,-1,-1,0,speed,true,1/fps)
    const h=frame.eye.clone()
    for(let i=0;i<fps;i++)flyStep(frame,0,0,0,speed,true,1/fps)
    assert.ok(h.distanceTo(frame.eye)<=speed*.02901)
    near(frame.velocity.length(),0)
    if(old)near(old.distanceTo(frame.eye),0)
    old=frame.eye
  }
  g.eye.y=.49
  flyStep(g,0,0,-1,speed,true,.1)
  near(g.eye.y,.48)
  assert.ok(g.velocity.y===0)
  const p=state(),h=state()
  panFlight(p,40,17,50,720);panFlight(h,80,34,50,1440)
  near(p.eye.distanceTo(h.eye),0)
}
console.log('OK | 20 orbit rates, 6 flight speeds, 20–120 Hz, pitch, pan, braking, bounds and downbeat travel')

// Keep a subject at a given distance moving the same number of pixels
// per second when tightening the lens. Through-the-lens travel stays at
// full speed. Even a downward-facing level walk must remain horizontal.
for(const speed of flightSteps)for(const pitch of [-1.55,-.8,0,.3,1.55]){
  const g=state(),v=new Vector3()
  g.pitch=pitch
  const norm=Math.tan(18*Math.PI/180)
  for(const fov of [4,8,13.2,22,35,36,52,84,105]){
    const ratio=Math.min(1,Math.tan(fov*Math.PI/360)/norm)
    near(flightTarget(v,g,1,0,0,speed,true,fov).length(),speed*ratio)
    near(flightTarget(v,g,0,-1,0,speed,false,fov).length(),speed)
    const walk=flightTarget(v,g,0,-1,0,speed,true,fov)
    near(walk.y,0)
    assert.ok(walk.length()<=speed+.0001&&walk.length()>=speed*ratio-.0001)
    const side=flightTarget(v,g,1,-1,0,speed,true,fov).normalize()
    near(side.dot(flightTarget(new Vector3(),g,1,-1,0,speed,true).normalize()),1)
  }
  const tight=state(),open=state()
  for(const g of [tight,open])for(let i=0;i<60;i++)flyStep(g,1,0,0,speed,true,1/60,true,g===tight?4:36)
  const start=state().eye
  near(tight.eye.distanceTo(start)/open.eye.distanceTo(start),Math.tan(2*Math.PI/180)/norm)
}
console.log('OK | focal-length scaled strafing, constant forward flight, level walks and diagonals')

const valid=p=>assert.ok(flightClearance(p.x,p.y,p.z)>=0,p.toArray().join(','))
for(const [,a,r,h] of [...cameras,...sections.map(s=>s.view)]){
  const distance=cameraRange(a,h,r)
  valid(new Vector3(distance*Math.sin(a),Math.max(h,cameraClearance(a,distance)),distance*Math.cos(a)))
}
const guest=new Vector3(10,18,53)
moveFlight(guest,0,0,61)
valid(guest)
assert.ok(guest.z>83&&guest.z<92)
near(guest.y,18)
const fixed=guest.clone()
moveFlight(guest,0,0,0)
assert.deepEqual(guest,fixed)
guest.set(10,18,53)
moveFlight(guest,0,0,61,false)
near(guest.z,114)
assert.ok(flightClearance(...guest.toArray())<0)
moveFlight(guest,0,0,-.15)
near(guest.z,113.85)
moveFlight(guest,0,0,-77)
valid(guest)
near(guest.z,36.85)
const ride=state()
ride.eye.set(0,20,52);ride.yaw=Math.PI/2;ride.pitch=0
panFlight(ride,-3600,0,86,540)
valid(ride.eye)
assert.ok(ride.eye.z>90&&ride.eye.z<95)
ride.eye.set(0,20,52)
panFlight(ride,-3600,0,86,540,false)
assert.ok(ride.eye.z>200)
for(const t of towers)for(const side of [-1,1]){
  const p=new Vector3(...t.at(0,12,13*side))
  const centre=new Vector3(...t.at(0,12,0))
  moveFlight(p,...centre.clone().sub(p).multiplyScalar(2).toArray())
  valid(p)
  near(p.distanceTo(centre),tower.gap+.33,.01)
}
const stage=new Vector3(0,15,0)
moveFlight(stage,0,-15,0)
assert.ok(stage.y>apron.y&&stage.y<apron.y+.5)
moveFlight(stage,0,150,0)
assert.ok(stage.y>29&&stage.y<32)
moveFlight(stage,0,-12,47)
valid(stage)
moveFlight(stage,0,90,0)
assert.ok(stage.y>90)
moveFlight(stage,0,0,135)
moveFlight(stage,0,-150,0)
near(stage.y,.48)
moveFlight(stage,0,0,-280)
assert.ok(stage.z>126)
stage.set(0,150,0)
moveFlight(stage,0,-140,0)
assert.ok(stage.y>canopy.height&&stage.y<canopy.height+.5)
for(let i=0;i<180;i++){
  const a=i*Math.PI/90
  const top=new Vector3(...standPoint(a,30,110))
  moveFlight(top,0,-95,0)
  near(top.y,roofHeight(a,.5)+.34,.001)
  const seat=new Vector3(...standPoint(a,-6,21))
  moveFlight(seat,82*Math.sin(a),0,82*Math.cos(a))
  valid(seat)
  assert.ok(Math.hypot(seat.x/144,seat.z/114)<1)
  near(seat.y,21)
}
let slide
for(const fps of [10,20,30,60,120,240]){
  const g=state()
  g.eye.set(0,12,68);g.yaw=g.pitch=0
  for(let n=0;n<3*fps;n++){
    flyStep(g,1,1,0,22,true,1/fps)
    valid(g.eye)
  }
  near(g.eye.y,12)
  assert.ok(g.eye.x>36&&g.eye.z>74)
  if(slide)near(slide.distanceTo(g.eye),0,.06)
  slide=g.eye.clone()
}
console.log('OK | free flight, tower faces, tiers, stage, roof, exterior, long pan, sliding at 10–240 Hz')

// Keep the grabbed point in the intended screen position at every FOV.
for(const tower of towers)for(const panel of tower.faces){
  const [x,y,z]=panel.origin,[nx,nz]=panel.normal
  const normal=new Vector3(-nx,0,-nz)
  const distance=2.4
  const eye=new Vector3(x+distance*nx,y,z+distance*nz)
  near(panDepth(eye,normal,normal,distance),distance)
  const slant=new Vector3(nz*.47,.28,-nx*.47).add(normal)
  const range=slant.length()*distance
  near(panDepth(eye,slant.normalize(),normal,range),distance)
}
const towards=new Vector3(0,0,-1)
const headAt=new Vector3(0,5.31,0)
for(const [,pose] of Object.values(skySeats))valid(new Vector3().fromArray(pose))
for(const fov of [4,35,49,64,101])for(const gain of [.4,1,1.7]){
  const step=turnPerPixel(fov,720,gain)
  near(step*720,turnPerPixel(fov,1080,gain)*1080)
  near(step,-turnPerPixel(fov,720,gain,true))
  near(step,turnPerPixel(fov,720,gain,true,true))
}
{
  const ray=({pitch:p,yaw:a},x,y)=>{
    const z=Math.cos(p)-y*Math.sin(p)
    return new Vector3(x*Math.cos(a)+z*Math.sin(a),Math.sin(p)+y*Math.cos(p),
      x*Math.sin(a)-z*Math.cos(a)).normalize()
  }
  for(const fov of [4,36,57,73,105])for(const pitch of [-.4,0,.36]){
    const g=state(),scale=Math.tan(fov*Math.PI/360)
    g.pitch=pitch
    for(const x of [-.85,-.55,.08,.63,.87]){
      const u=x*scale*1.74,v=.25*scale
      const saved=ray(g,u,v),yaw=g.yaw
      for(let k=0;k<41;k++)grabView(g,u*(1-k/41),v*(1-k/41),-u/41,-v/41)
      near(ray(g,0,0).distanceTo(saved),0,1e-7)
      grabView(g,0,0,u,v)
      near(g.yaw,yaw,1e-7);near(g.pitch,pitch,1e-7)
    }
  }
  for(const side of [-1,1]){
    const g=state()
    g.pitch=side*(Math.PI/2-.001)
    for(let i=0;i<200;i++){
      const a=g.yaw
      grabView(g,(i-100)/91,.43*side,1/91,0)
      assert.ok(Math.abs(g.yaw-a)<.04&&Math.abs(g.pitch)<Math.PI/2)
    }
  }
  console.log('OK | panorama drag pins off-axis rays under the pointer and stays upright near the poles')
  const half=f=>Math.tan(f*Math.PI/360)
  for(const lens of [6,36,65,105])for(const pitch of [-.46,.13,.48]){
    const target=zoomTarget(lens,-221)
    near(half(target)/half(lens),Math.exp(-.00132*221),1e-7)
    near(zoomTarget(target,221),lens,1e-7)
    for(const [x,y] of [[0,0],[1.49,.56],[-.67,-.41],[.4,.11]]){
      const g=state()
      g.pitch=pitch
      const axis=ray(g,x*half(lens),y*half(lens))
      const oldYaw=g.yaw
      for(let j=0;j<40;j++){
        const a=lens+(target-lens)*j/40,b=lens+(target-lens)*(j+1)/40
        zoomView(g,x,y,a,b)
        near(ray(g,x*half(b),y*half(b)).distanceTo(axis),0,1e-7)
      }
      zoomView(g,x,y,target,lens)
      near(g.yaw,oldYaw,1e-7);near(g.pitch,pitch,1e-7)
    }
  }
  for(const dir of [-1,1]){
    const g=state()
    g.pitch=dir*(Math.PI/2-.001)
    for(let i=0;i<100;i++){
      const a=g.yaw
      zoomView(g,1.55,.7*dir,105-i,104-i)
      assert.ok(Math.abs(g.yaw-a)<.05&&Math.abs(g.pitch)<Math.PI/2)
    }
  }
  near(zoomTarget(105,100),105);near(zoomTarget(4,-100),4)
  near(zoomTarget(zoomTarget(113,-145,113),145,113),113)
  near(zoomTarget(113,8,113),113)
  near(zoomTarget(49,NaN),49)
  console.log('OK | wheel anchored to cursor through every intermediate angle, fixed magnification ratio, pole limits')
}
for(const speed of flightSteps){
  const eye=new Vector3(0,headAt.y,.85)
  const close=flightRate(eye,headAt,speed)
  assert.ok(close>.5&&close<.75)
  near(flightRate(eye,headAt,speed,true),speed*2.5)
  near(flightRate(eye,headAt,speed,false,true),close*.1)
  near(flightRate(eye,headAt,speed,false,false,false),speed)
  near(flightRate(eye,null,speed),speed)
  for(const h of [0,-1.4]){
    eye.y=headAt.y+h
    let last=0
    for(let d=0;d<12;d+=.01){
      eye.z=d
      const actual=flightRate(eye,headAt,speed)
      assert.ok(actual>=last&&actual<=speed&&actual>0)
      last=actual
    }
    near(last,speed)
  }
}
for(let i=0;i<360;i+=2){
  const angle=i*Math.PI/180,r=81+32*Math.abs(Math.sin(angle))
  const wide=aerialFrame(angle,r,18,15,43,1)
  assert.deepEqual(aerialFrame(angle,r,18,15,43,0),{aimY:15,fov:43})
  assert.ok(wide.fov>76&&wide.fov<103.001&&wide.aimY>40)
  const aim=Math.atan2(wide.aimY-18,r)
  assert.ok(aim-wide.fov*Math.PI/360 < Math.atan2(apron.y-18,r))
}
for(const [id,a,b,c,d] of [[11,295.2,303.77,313.98,324],[9,199.4,214.42,221,233],
  [34,183,192.53,196.61,205],[34,350.67,359.97,363.47,372],[30,246.57,255,275.67,285]]){
  const lift=s=>skyWeight(sample(tracks[id].start+s).air)
  near(lift(a),0);near(lift(b),1);near(lift(c),1);near(lift(d),0)
  for(let s=a;s<d;s+=.025)assert.ok(Math.abs(lift(s+.025)-lift(s))<.011)
}
console.log('OK | shared look sensitivity, portrait precision speed and overhead butterfly framing')
{
  const eye=new Vector3(0,5.31,.91)
  const hit=actorRange(eye,towards,headAt)
  near(hit,.60)
  near(panDepth(eye,towards,towards,Infinity,hit),.84)
  near(panDepth(eye,towards,towards,.49,hit),.49)
  const down=new Vector3(0,-1,0)
  eye.set(0,11.31,0)
  near(actorRange(eye,down,headAt),6-.095-.31)
  assert.equal(actorRange(eye,towards,headAt),Infinity)
  eye.x=.22
  near(actorRange(eye,down,headAt),6-.095-Math.sqrt(.31**2-.22**2))
  eye.x=.311
  assert.equal(actorRange(eye,down,headAt),Infinity)
  eye.set(0,4,.12)
  near(actorRange(eye,towards,headAt),0)
  near(actorGapSq(eye,headAt),.12**2)
  assert.equal(actorRange(eye,towards.clone().negate(),headAt),Infinity)
  for(let i=0;i<180;i++){
    const ray=new Vector3(Math.sin(.14*i),Math.sin(.31*i)*2.3,Math.cos(.14*i)).normalize()
    eye.copy(headAt).addScaledVector(ray,-7)
    const d=actorRange(eye,ray,headAt)
    assert.ok(d>5&&d<7)
    near(actorGapSq(eye.addScaledVector(ray,d),headAt),.31**2)
  }
}
// Several small trackpad deltas and a single wheel tick should end up
// in the same place, even if some are delivered between frames.
const settle=(g,hz)=>{for(let i=0;i<hz;i++)flyStep(g,0,0,0,13,true,1/hz)}
for(const hz of [12,24,30,60,90,144,240]){
  for(const ticks of [1,5,25,100]){
    const g=state(),start=g.eye.clone(),ray=new Vector3(.39,.16,-1).normalize()
    const focus=start.clone().addScaledVector(ray,24)
    for(let j=0;j<ticks;j++){
      dollyTo(g,ray,g.eye.distanceTo(focus),-120/ticks)
      if(j%2)flyStep(g,0,0,0,13,true,1/hz)
    }
    settle(g,hz)
    near(g.dolly.length(),0)
    near(start.distanceTo(g.eye),(24-.24)*(1-Math.exp(-.198)))
    near(focus.clone().sub(g.eye).normalize().distanceTo(ray),0)
    near(g.yaw,.42);near(g.pitch,.75)
    dollyTo(g,ray,g.eye.distanceTo(focus),120)
    settle(g,hz)
    near(g.eye.distanceTo(start),0)
  }
}
{
  const g=state(),start=g.eye.clone()
  dollyTo(g,towards,14,-100)
  flyStep(g,0,0,0,1,true,.01)
  const z=g.eye.z
  dollyTo(g,towards,14+z,120)
  flyStep(g,0,0,0,1,true,.01)
  assert.ok(g.eye.z>z,'reverse cancels an unfinished glide')
  flyStep(g,1,0,0,1,true,.02)
  near(g.dolly.length(),0);assert.ok(g.velocity.length()>.2)
  dollyTo(g,towards,14,-80)
  near(g.velocity.length(),0)
  dollyTo(g,towards,.41,-120)
  assert.ok(g.dolly.length()<=.17,'new near target clips old travel')
  dollyTo(g,towards,.18,-100)
  near(g.dolly.length(),0)
  for(const delta of [0,NaN,Infinity])dollyTo(g,towards,14,delta)
  near(g.dolly.length(),0)
  g.eye.copy(start)
  for(let i=0;i<36;i++)dollyTo(g,towards,1.3,-275)
  settle(g,60)
  near(g.eye.distanceTo(start),1.3-.24)
  for(const tower of towers)for(const panel of tower.faces){
    const [nx,nz]=panel.normal,normal=new Vector3(nx,0,nz)
    g.eye.fromArray(panel.origin).addScaledVector(normal,2.4)
    dollyTo(g,normal.negate(),42,-220)
    settle(g,30)
    valid(g.eye)
    assert.ok(g.eye.distanceTo(new Vector3(...panel.origin))<.42)
  }
}
console.log('OK | capsule hits, cursor travel, 12–240 Hz, trackpad, reverse, stop and all tower faces')
near(panDepth(new Vector3(0,132,0),new Vector3(0,-1,0),new Vector3(0,-1,0)),96,.17)
for(const fov of [4,35,59,105])for(const z of [.8,2.4,24,96]){
  const g=state()
  g.eye.set(0,24,z)
  g.panDistance=z
  const before=g.eye.clone()
  panFlight(g,100,-21,fov,720,false)
  const units=2*Math.tan(fov*Math.PI/360)*z/720
  near(before.distanceTo(g.eye)/units,Math.hypot(100,21))
}
console.log('OK | pan depth for 8 tower faces, head and roof, 4–105 degree zoom')

// Project the near plinth, eave and high salvos at the two extreme
// elevations of the outer bowl. Check both wide and 4:3 framing.
for(let n=0;n<360;n++){
  const angle=n*Math.PI/180,sa=Math.sin(angle),ca=Math.cos(angle)
  for(const shot of [...Object.values(outsidePoses),outdoorOrbit(n*1.2,angle,{})]){
    const {radius:r,height:h,fov}=shot
    for(const [k,[min,max]] of Object.entries(tourBounds.outside))assert.ok(shot[k]>=min&&shot[k]<=max)
    const pitch=Math.atan2(h-outdoorAim(angle,r,h,+(shot===outsidePoses.water)),r),sp=Math.sin(pitch),cp=Math.cos(pitch)
    for(let k=0;k<60;k++){
      const t=k*Math.PI/30,x=Math.sin(t)*156,z=Math.cos(t)*126,d=r-x*sa-z*ca
      for(const y of [1,55,155]){
        const u=h-y
        for(const aspect of [16/9,4/3]){
          const half=(d*cp+u*sp)*Math.tan(fov*Math.PI/360)*Math.max(1,1.72/aspect)
          assert.ok(Math.abs(x*ca-z*sa)<half*aspect*.965&&Math.abs(d*sp-u*cp)<half*.965)
        }
      }
    }
  }
}
// The two lantern wings extend well beyond the fireworks. Exercise the
// silhouette in the distant lens including the magnified near edge.
{
  const {radius:r,height:h,fov}=outsidePoses.skyline
  for(let i=0;i<360;i++){
    const angle=i*Math.PI/180,aim=outdoorAim(angle,r,h)
    near(aim,88)
    const pitch=Math.atan2(h-aim,r),cp=Math.cos(pitch),sp=Math.sin(pitch)
    const depth=r-255*Math.cos(angle)
    for(const y of [92,181]){
      const half=(depth*cp+(h-y)*sp)*Math.tan(fov*Math.PI/360)
      assert.ok(Math.abs(depth*sp-(h-y)*cp)<half*.94)
      assert.ok(Math.abs(255*Math.sin(angle))<half*1.72*.95)
    }
  }
}
console.log('OK | exterior plinth, eave, distant lantern wings and shell framing, 360 headings, 16:9 and 4:3')

for(let n=0;n<360;n++){
  const theta=n*Math.PI/180
  for(const [r,h,base] of [[65,19,43],[76,14,39],[86,21,43],[94,19,42],[108,25,63],[120,18.5,46]]){
    const y=moonGeometry.y+moonGeometry.lift-h,depth=r-moonGeometry.z*Math.cos(theta)
    const top=Math.atan2(y,depth)+Math.asin((moonGeometry.radius+moonGeometry.growth)/Math.hypot(depth,y))
    const edge=apron.radius+(apron.width*.5-apron.radius)*Math.abs(Math.sin(theta))+
      (apron.depth*.5-apron.radius)*Math.abs(Math.cos(theta))
    const bottom=Math.atan2(apron.y-h,r-edge)
    const {aimY,fov}=moonFrame(theta,r,h,15,base,1)
    const aim=Math.atan2(aimY-h,r),half=fov*Math.PI/360
    assert.ok(aim+half-top>.06)
    if(top-bottom+.10<=Math.PI/2)assert.ok(bottom-aim+half>.038)
    else{
      near(fov,90)
      assert.ok(Math.atan2(apron.y-h,r)-aim+half>.038)
    }
    assert.ok(fov>=base-.0001&&fov<90.001)
    assert.deepEqual(moonFrame(theta,r,h,15,base,0),{aimY:15,fov:base})
    const early=moonFrame(theta,r,h,15,base,.0001)
    near(early.fov,base);near(early.aimY,15)
  }
  assert.ok(moonFrame(theta,65,32,15,43,1).fov<=90.001)
}
assert.deepEqual(moonFrame(0,44,4.5,10,59,1),{aimY:10,fov:59})
console.log('OK | moon tangent and apron edge, 360 headings, 6 distances, close-up and fade')

const names=Object.keys(palette)
for(const key of ['gust','locks','sweep','crest','parted']){
  let total=0,roots=0,tips=0
  for(const [vertices,,wide,flow] of layers[key]){
    const v=Buffer.from(vertices,'base64'),uv=Buffer.from(flow,'base64')
    assert.equal(uv.length*4,v.length)
    assert.ok(wide%3===0)
    const directions=new Set()
    for(let i=0;i<uv.length;i+=4){
      const name=names[v[i*4+14]]
      if(key==='crest'||key==='sweep'){
        const k=i*4,x=v.readInt16LE(k)/10000,y=v.readInt16LE(k+2)/10000,z=v.readInt16LE(k+4)/10000
        if(y>1.58&&y<1.72&&z<-.023){
          // A long diagonal guide can have plausible X and Z limits
          // separately but hang several centimetres off the occiput.
          assert.ok(Math.hypot(x/.113,(z-.005)/.141)<1.23,key+' detached lock at '+[x,y,z])
        }
      }
      if(name==='roots'){assert.equal(uv[i+1],0);continue}
      directions.add(uv.readUInt16LE(i+2))
      assert.ok(uv[i+1]>0)
      roots+=+(uv[i+1]===1)
      tips+=+(uv[i+1]===255)
      total++
    }
    if(uv.length>=4096)assert.ok(directions.size>60,'missing growth axis in '+key)
  }
  assert.ok(total>40000&&roots>900&&tips>850,key+' '+[total,roots,tips])
}
// The sun glasses have two inclined lens planes. Allow ample room for
// run/beat tip sway plus quantisation of the fitted meshes.
let closestLens=1,farthestLock=-1
const head=Object.keys(bindPose).indexOf('head')
for(const key of ['visor','crest','orange']){
  for(const [s] of layers[key]){
    const bytes=Buffer.from(s,'base64')
    for(let j=0;j<bytes.length;j+=16){
      const x=Math.abs(bytes.readInt16LE(j))*.0001,y=bytes.readInt16LE(j+2)*.0001,z=bytes.readInt16LE(j+4)*.0001
      const depth=z+.275*x+.435*(y-1.75)
      if(key==='crest'){
        if(x<.006||x>.099||y<1.718||y>1.782||z<0)continue
        farthestLock=Math.max(farthestLock,depth)
      }else if(key==='visor'&&names[bytes[j+14]]==='jet'){
        closestLens=Math.min(closestLens,depth)
      }
      assert.equal(bytes[j+9],head)
      assert.equal(bytes[j+12]+bytes[j+13],0)
    }
  }
}
const clearance=(closestLens-farthestLock)/Math.hypot(1,.275,.435)
assert.ok(clearance>.013&&clearance<.022,'lens clearance '+clearance)
// Check the outer arms as well as the lenses. The last centimetres of
// the hook are intentionally hidden. Allow for the arm's cross-section,
// spline, maximum run + beat deflection and the compressed skinning data.
const sides=[0,0],armClear=[1,1]
const route=[[.096,1.77,.108],[.108,1.755,.086],[.112,1.714,.045],[.11,1.673,.008],[.103,1.646,-.022]]
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
for(const [s,,,flow] of layers.crest){
  const b=Buffer.from(s,'base64'),f=Buffer.from(flow,'base64')
  for(let j=0;j<b.length;j+=16){
    const u=b.readInt16LE(j)/1e4,x=Math.abs(u),y=b.readInt16LE(j+2)/1e4,z=b.readInt16LE(j+4)/1e4
    if(x<.08||y<1.63||y>1.77)continue
    for(let i=0;i<route.length-1;i++){
      const [ax,ay,az]=route[i],[bx,by,bz]=route[i+1]
      const dy=by-ay,dz=bz-az
      const w=((y-ay)*dy+(z-az)*dz)/(dy*dy+dz*dz)
      if(w<0||w>1||Math.hypot(y-ay-w*dy,z-az-w*dz)>.008)continue
      const contact=smooth(.061,.091,x)*(1-smooth(.018,.049,Math.abs(y-1.665-.94*z)))*smooth(-.057,-.025,z)
      const furthest=.0058*1.43*.81*(1-.965*contact)*smooth(.45,.99,f[j/4+1]/255)
      const side=+(u>0)
      armClear[side]=Math.min(armClear[side],ax+w*(bx-ax)-x-furthest)
      sides[side]++
    }
  }
}
for(const i of [0,1]){
  assert.ok(sides[i]>500,'missing side section '+i)
  assert.ok(armClear[i]>.0034,'frame through moving hair '+armClear[i])
}
console.log('OK | temple arm centres clear the moving comb by',armClear.map(n=>(n*1000).toFixed(2)).join(' / '),'mm')
// Decode the shipped mesh rather than the loft used by Blender. The two
// fine pendants are intentionally different lengths, the lenses symmetric.
const lenses=[new Set(),new Set()],drops=[1.62,1.62]
let frameTop=0,fringeBottom=2
for(const key of ['rose','parted'])for(const [s] of layers[key]){
  const b=Buffer.from(s,'base64')
  for(let j=0;j<b.length;j+=16){
    const raw=b.readInt16LE(j),x=Math.abs(raw),side=+(raw>0)
    const y=b.readInt16LE(j+2),z=b.readInt16LE(j+4),role=names[b[j+14]]
    if(key==='rose'){
      assert.equal(b[j+9],head)
      assert.equal(b[j+12]+b[j+13],0)
      if(role==='roseGlass')lenses[side].add([x,y,z].join(','))
      if(role==='chain')drops[side]=Math.min(drops[side],y/10000)
      if(z>1030)frameTop=Math.max(frameTop,y/10000)
    }else if(z>1030&&x<743)fringeBottom=Math.min(fringeBottom,y/10000)
  }
}
assert.equal(lenses[0].size,337)
assert.deepEqual(lenses[0],lenses[1])
assert.ok(fringeBottom-frameTop>.004,'Low fringe touches the frame')
near(drops[0]-drops[1],.012,.0002)
assert.ok(drops[1]>1.53&&drops[0]<1.56)
console.log('OK | mirrored rose lens discs, rigid hinge, pendants, fringe gap in mm',Math.round((fringeBottom-frameTop)*10000)/10)
for(const key of ['silkHead','courtHead','bandHead','bandPart','bandBound','bandCrew','bandLocks','flight']){
  const g=rigidPart(key)
  assert.ok(g.attributes.position.count>800)
  assert.ok(g.attributes.position.array.every(Number.isFinite))
  assert.ok(g.attributes.color.array.every(Number.isFinite))
  const ribbon=g.attributes.ribbon
  assert.equal(ribbon.count,g.attributes.position.count)
  const axis=new Set()
  let face=0
  for(let i=0;i<ribbon.count;i++){
    if(ribbon.getY(i)>0)axis.add(ribbon.array[i*4+2]+256*ribbon.array[i*4+3])
    else if(ribbon.getX(i)===1)face++
  }
  assert.ok(axis.size>120,key+' strand axes '+axis.size)
  if(key!=='bandLocks')assert.ok(face>500,key+' skin vertices '+face)
}
console.log('OK | ribbon coordinates, five haircuts, two ensemble hairpins, headdress and band')

const root=new Group(),u={pixel:{value:800},skyStage:{value:new Vector4()}}
const exterior=buildExterior(root,u),eye=new Vector3(0,24,100)
assert.equal(exterior(eye),false)
assert.equal(root.getObjectByName('场馆 · 环路车辆'),undefined)
assert.equal(exterior(eye.set(200,18,128)),true)
const motors=root.getObjectByName('场馆 · 环路车辆')
const reflections=root.getObjectByName('场馆 · 路面反光')
const pedestrians=root.getObjectByName('场馆 · 入口观众')
assert.equal(motors.geometry.instanceCount,74)
assert.equal(reflections.geometry.attributes.place,motors.geometry.attributes.place)
assert.equal(pedestrians.material.uniforms.plazaClock,motors.material.uniforms.plazaClock)
assert.equal(motors.material.uniforms.plazaClock,reflections.material.uniforms.plazaClock)
const positions=pedestrians.geometry.attributes.place
const gates=new Set(),lanes=new Map()
for(let i=0;i<positions.count;i++){
  const a=positions.getX(i)/Math.PI*8,walk=positions.getW(i)
  assert.ok(Math.abs(a-Math.round(a))<.098)
  gates.add(Math.round(a))
  if(!walk)assert.ok(positions.getY(i)>65&&positions.getY(i)<120)
}
assert.equal(gates.size,16)
const cars=motors.geometry.attributes.place
for(let i=0;i<cars.count;i++){
  const r=cars.getY(i),a=cars.getX(i)
  if(!lanes.has(r))lanes.set(r,[])
  assert.ok(r>124&&r<138&&(r-131)*cars.getW(i)>0)
  lanes.get(r).push(a)
}
assert.equal(lanes.size,4)
for(const [r,list] of lanes){
  list.push(list[0]+Math.PI*2)
  for(let i=1;i<list.length;i++)assert.ok((r+64)*(list[i]-list[i-1])>5.4)
}
for(const t of [180,190.4,218.62,180]){
  const q=sample(tracks[24].start+t)
  exterior(eye,q,true)
  near(motors.material.uniforms.plazaClock.value,tracks[24].start+t)
}
exterior(new Vector3(0,2,41))
assert.ok(!motors.parent.visible)
assert.ok(pedestrians.geometry.instanceCount>490)
for(let i=0;i<=176;i++){
  const a=Math.PI*2*i/176
  for(let j=0;j<=50;j++){
    const v=j/50,lift=5*Math.cos(2*a)+2*Math.cos(4*a)
    assert.ok(roofHeight(a,v)>=46+lift*(1-v)+v*3+2.2)
  }
}
const garden=lanterns(u)
assert.equal(lanternReleases.length,14)
const count=garden.children.reduce((sum,m)=>sum+(m.geometry.instanceCount??0),0)
assert.equal(count,lanternCount)
const lift=garden.children[3].geometry
const {launch,first,second}=lift.attributes
assert.equal(launch.count,second.count)
assert.equal(first.count,launch.count)
for(const [i,t] of [83.92,89.88,97.4,104.82,112.81,117.92,120.49].entries()){
  const quadrants=[0,0,0,0]
  for(let j=i;j<first.count;j+=7){
    assert.ok(first.getX(j)>=t-.00001&&first.getX(j)<=t+6)
    quadrants[Math.floor(launch.getX(j)*4)]++
  }
  assert.ok(quadrants.every(n=>n>325))
}
for(let i=0;i<launch.count;i++)assert.ok(second.getX(i)-launch.getW(i)>19)
for(const time of [76.21,83.92,94,119,142,144.98,154,lanternReleases[0],180,224,241,242.3]){
  garden.userData.pose({time,sky:1,density:1})
  assert.equal(garden.children[3].visible,time>83.92&&time<144.98||time>lanternReleases[0]&&time<242)
}
root.add(garden)
const run=horizonRig(root,u)
const cue=(id,s)=>id===37?cityAt(s):sample(tracks[id].start+s)
for(const s of [198.49,211.9,217,220.09,232,116.6,151.4,163,236.5,198.49]){
  const q=cue(22,s)
  run(q,true)
  const rose=root.getObjectByName('其实 · 穹顶玫瑰')
  assert.equal(rose.visible,s>155.61&&s<235.8)
  assert.equal(rose.geometry.instanceCount,61)
  assert.equal(rose.geometry.attributes.leaf.count,61)
  run(q,false)
  assert.equal(rose.visible,false)
  run({...q,pattern:1},true)
  assert.equal(rose.visible,false)
}
assert.equal(root.children.filter(m=>m.name==='其实 · 穹顶玫瑰').length,1)
near(skyWeight(cue(22,198.49).air),1)
near(skyWeight(cue(22,117).air),0)
for(const s of [262.1,268.4,273.7,279.9,283.45,212,273.7]){
  const q=cue(18,s)
  const enabled=s>261.92&&s<283.39
  run(q,true)
  const planes=root.getObjectByName('违背的青春 · 三翼越顶')
  assert.equal(planes.visible,enabled)
  assert.equal(planes.children[3].geometry.attributes.position.count,5760)
  assert.equal(u.gliders.value.some(v=>v.w>.001),enabled)
  for(const [i,p] of u.gliders.value.entries()){
    if(!enabled)continue
    assert.ok(planes.children[i].matrix.elements.every(Number.isFinite))
    const m=planes.children[i]
    near(p.w,m.material.uniforms.light.value)
    near(p.y,m.matrix.elements[13])
    assert.ok(p.w>=0&&p.w<=1)
  }
  run(q,false)
  assert.equal(planes.visible,false)
  assert.ok(u.gliders.value.every(v=>v.w===0))
}
near(skyWeight(cue(18,268).air),1)
const scenes=new Set()
const types=new Set()
let frames=0,shots=0
for(const p of [...tracks,luocheng]){
  for(let s=.037;s<p.duration;s+=.2){
    const q=cue(p.id,s),eff=horizonCue(q),burst=highBreak(q)
    const sample=run(q,true)
    if(eff){
      assert.equal(eff.key,sample.profile)
      scenes.add(eff.key)
      assert.ok(eff.density>0&&eff.density<=1)
      for(const [name,x] of Object.entries(eff))if(name!=='key')assert.ok(Number.isFinite(x),p.name+' / '+s+' / '+name)
    }
    if(burst){
      types.add(burst.motif)
      assert.ok(burst.age>=0&&burst.strength>=0&&burst.strength<=1)
      assert.ok(burst.bursts[0]<burst.bursts[1]&&burst.bursts[1]<burst.bursts[2])
      shots++
    }
    assert.equal(u.fireOn.value,+(!!burst&&u.shellPoint.value.some(v=>v.w>0)))
    const rain=burst&&(burst.shape===2||burst.motif===motifs.diadem)&&burst.age>=burst.bursts[0]&&burst.strength>.001
    assert.equal(u.eaveClock.value.w>0,!!rain)
    if(rain){
      const [a,b,c]=burst.bursts
      near(u.eaveClock.value.x,burst.age-a)
      near(u.eaveClock.value.y,b-a)
      near(u.eaveClock.value.z,c-a)
    }
    for(let i=0;i<shellCount;i++){
      const {w}=u.shellPoint.value[i]
      assert.ok(Number.isFinite(w)&&w>=0&&w<=1.28)
      if(!burst||burst.age<burst.bursts[Math.floor(i/4)])assert.equal(w,0)
    }
    assert.ok(u.skyStage.value.toArray().every(Number.isFinite))
    frames++
  }
}
assert.deepEqual([...scenes].sort(),Object.keys(profiles).sort())
assert.deepEqual([...types].sort(),Object.values(motifs).sort())
const skin=root.getObjectByName('场馆 · 曲面顶棚与外廊')
const shells=root.getObjectByName('场馆 · 高空礼花')
assert.equal(skin.material.uniforms.skyPair,u.skyPair)
const pairLight=(id,s,on=true)=>{
  const q=cue(id,s)
  exterior(eye,q,on)
  return u.skyPair.value.map((p,i)=>{
    const v=on&&(q.air?.flock??q.air?.pod)?.[i]
    const expected=v?[v.x,v.y,v.z,v.gather??v.air]:[0,0,0,0]
    assert.deepEqual(p.toArray(),expected)
    return p.toArray()
  })
}
const leftRight=pairLight(30,267.5)
assert.ok(leftRight[0][0]<0&&leftRight[1][0]>0)
assert.ok(pairLight(30,275.67)[0][0]>0)
pairLight(30,220)
pairLight(30,267.5,false)
const crest=pairLight(9,214.42)
assert.ok(crest[1][0]-crest[0][0]>50&&crest[0][1]-crest[1][1]>30)
assert.ok(crest[0][3]===1&&crest[1][3]>.8)
pairLight(9,214.42,false)
pairLight(9,90)
assert.deepEqual(pairLight(9,214.42),crest)
pairLight(24,190.4)
assert.deepEqual(pairLight(30,267.5),leftRight)
for(const name of ['shellPoint','shellLight','fireOn','eaveClock','eaveDye']){
  assert.equal(skin.material.uniforms[name],shells.material.uniforms[name])
}
const rain=root.getObjectByName('场馆 · 双檐流金')
const {rail,grain}=rain.geometry.attributes
assert.equal(rain.geometry.instanceCount,eaveBays*(54+90))
assert.equal(rail.count,grain.count)
const banks=[new Set(),new Set()]
for(let i=0;i<rail.count;i++){
  const id=rail.getW(i),a=Math.abs(id)-.01,outer=id>0
  const [x,y,z]=standPoint(a,outer?60.8:4.9,outer?49.04:roofHeight(a,0)-1.33)
  near(rail.getX(i),x);near(rail.getY(i),y);near(rail.getZ(i),z)
  const layer=Math.floor(grain.getX(i))
  assert.ok(layer>=0&&layer<3)
  banks[+outer].add(Math.floor(eaveBays*a/(2*Math.PI))*3+layer)
}
for(const bays of banks)assert.equal(bays.size,eaveBays*3)
for(const [id,s] of [[35,77.04],[17,235.28],[31,274.25],[37,244.92],[34,508.33]]){
  const q=cue(id,s)
  run(q,true)
  const snapshot=()=>[...u.eaveClock.value.toArray(),...u.eaveDye.value.toArray()]
  const start=snapshot()
  assert.ok(rain.visible&&shells.visible&&start[3]>.1)
  run(cue(35,81.08),true)
  assert.equal(u.eaveClock.value.w,0)
  assert.equal(shells.visible,false)
  run(q,true);assert.deepEqual(snapshot(),start)
  run(q,false);assert.equal(u.eaveClock.value.w,0)
  run(cue(17,158.94),true)
  assert.ok(shells.visible&&!rain.visible&&u.eaveClock.value.w===0)
}
console.log('OK | coordinated interior and facade spark curtains, 176 bays, three breaks and seek reset')
for(const [id,time,motif] of [[17,158.94,'facet'],[31,197.89,'prism'],[32,191.69,'planet'],
  [37,244.26,'peony'],[35,67.41,'diadem'],[35,75.83,'fan']]){
  const q=cue(id,time)
  const evaluate=()=>{
    run(q,true)
    assert.equal(u.fireOn.value,1)
    assert.equal(shells.material.uniforms.motif.value,motifs[motif])
    return u.shellPoint.value.map((v,i)=>[...v.toArray(),...u.shellLight.value[i].toArray()])
  }
  const first=evaluate()
  run(cue(21,289),true)
  assert.equal(u.fireOn.value,0)
  assert.ok(u.shellPoint.value.every(v=>v.w===0))
  assert.deepEqual(evaluate(),first)
  run(q,false)
  assert.equal(u.fireOn.value,0)
  assert.ok(u.shellPoint.value.every(v=>v.w===0))
}
console.log('OK | 7 aerial patterns, mirrored shell banks and scrub/blackout')
assert.ok(shots>420)
for(const [id,rows] of Object.entries(canopySalvos)){
  for(const [start,breaks] of rows){
    assert.ok(!highBreak(cue(+id,start-.04)))
    const burst=highBreak(cue(+id,start+.04))
    near(burst.age,.04)
    assert.deepEqual(burst.bursts,breaks)
    const first=cue(+id,start+breaks[0])
    near(highBreak(first).age,breaks[0])
    const fireworks=root.getObjectByName('场馆 · 高空礼花')
    const smoke=root.getObjectByName('场馆 · 礼花余烟')
    assert.equal(smoke.geometry.instanceCount,108)
    assert.equal(smoke.material.uniforms,fireworks.material.uniforms)
    for(const delta of [-.05,.15,-.05]){
      run(cue(+id,start+breaks[0]+delta),true)
      assert.ok(fireworks.visible)
      assert.equal(smoke.visible,delta>0)
      near(smoke.material.uniforms.age.value,breaks[0]+delta)
    }
    for(const flag of ['preview','pattern','recap','houseUp','hold']){
      const masked={...first,[flag]:1}
      assert.equal(highBreak(masked),null)
      assert.equal(horizonCue(masked),null)
    }
  }
}
for(const [index,[id,s,,,viewpoint]] of outsideViews.entries()){
  assert.equal(outsideViewIndex(id,s),index)
  if(viewpoint)assert.ok(outsidePoses[viewpoint])
  let found=false
  for(let d=0;d<10;d+=.2){
    const q=cue(id,s+d)
    if(horizonCue(q)||highBreak(q)||q.air?.kind===9)found=true
  }
  assert.ok(found,id+' at '+s)
}
near(horizonCue(cue(21,313.6)).time,horizonCue(cue(21,315.8)).time)
assert.ok(horizonCue(cue(27,165)).time>horizonCue(cue(27,164.6)).time)
assert.equal(horizonCue(cue(17,155.4)),null)
assert.equal(horizonCue(cue(31,192.3)),null)
const previous=run(cue(17,159),true),before=u.skyStage.value.clone()
run(cue(27,163),true)
assert.deepEqual(previous,run(cue(17,159),true))
near(before.distanceTo?.(u.skyStage.value)??before.clone().sub(u.skyStage.value).length(),0)
assert.deepEqual(run(cue(17,159),false),{profile:null,shell:0})
assert.ok(!root.getObjectByName('全场 · 空中编排').visible)
assert.ok(!root.getObjectByName('场馆 · 高空礼花').visible)
assert.deepEqual(u.skyStage.value.toArray(),[0,0,0,0])
let meshes=0
root.traverse(m=>{
  if(!m.geometry)return
  meshes++
  assert.ok(m.layers.isEnabled(1)&&!m.layers.isEnabled(0)&&!m.layers.isEnabled(2))
  const count=m.geometry.attributes.position.count
  for(const a of Object.values(m.geometry.attributes))assert.ok(a.array.every(Number.isFinite))
  if(m.geometry.index)assert.ok(m.geometry.index.array.every(i=>i<count))
  if(m.isInstancedMesh)assert.ok(m.instanceMatrix.array.every(Number.isFinite))
})
assert.ok(meshes>=10)
console.log('OK |',frames,'score samples,',scenes.size,'horizon profiles,',shots,'shell samples,',count,'lamp sites,',outsideViews.length,'exterior jumps')
