import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3,Matrix4} from '../game/lib/three.module.min.js'
import {tracks,sample,fade} from '../game/show.js'
import {luocheng,cityAt} from '../game/luocheng.js'
import {apron,perimeter,pondCentre,support,deck} from '../game/layout.js'
import {playerAt} from '../game/band.js'
import {directedShot,punchAt,zoomLens} from '../game/director.js'
import {cinemaViews,cinemaShot} from '../game/cinema.js'
import {degree,focalLength} from '../game/camera-curve.js'
import {flightClearance} from '../game/camera-motion.js'
import {crossesScreens,screenPose} from '../game/screen-pose.js'
import {lanternAt} from '../game/lantern-route.js'
import {stagRun,phoenixAt} from '../game/sky-cues.js'
import {whalePose,snowMarks} from '../game/weather-cues.js'
import {paperFrame} from '../game/paper-flight.js'
import {paperSheet} from '../game/paper-planes.js'
import {breaches,surfCue} from '../game/reef-cues.js'
import {railPose,travelAt} from '../game/athena.js'
import {hitTime,fanTime,diamondCue} from '../game/pink-diamond.js'
import {dancers,dancePose} from '../game/diamond-dance.js'
import {cageMarks} from '../game/cage.js'
import {yiwaiHit} from '../game/yiwai.js'
import {flightAt} from '../game/luo-cues.js'

const {abs,hypot,sin,cos,PI}=Math
const near=(x,y)=>assert.ok(abs(x-y)<1e-7,x+' vs '+y)
const parts=[...tracks,luocheng]
const allModes=['穿越','摇臂','长焦']
assert.deepEqual(allModes.map(k=>cinemaViews.filter(p=>p.kind===k).length),[24,22,8])
assert.deepEqual(new Set(cinemaViews.map(p=>p.id)),new Set(parts.map(p=>p.id)))
assert.equal(new Set(cinemaViews.map(p=>p.name)).size,cinemaViews.length)
const base=16/9
let samples=0,projected=0
// Check the transitions and music-driven shots between the authored
// passes too. A short accent must not squeeze in a full rail traverse.
let programmeSamples=0
const eye=new Vector3(),target=new Vector3(),prevEye=new Vector3(),prevTarget=new Vector3()
for(const part of parts){
  let prev
  for(let i=0;i<part.duration*30;i++){
    const s=i/30,shot=directedShot(part,s,false,base,true),p=shot.pose
    eye.fromArray(p)
    target.fromArray(p,3).sub(eye).normalize()
    assert.ok(shot.name&&p.every(Number.isFinite)&&p[6]>0&&target.lengthSq()>.99)
    if(prev===shot.name){
      const speed=prevEye.distanceTo(eye)*30,pan=prevTarget.angleTo(target)*30/degree
      assert.ok(speed<34&&pan<16.1&&pan/p[6]<(shot.kind?.76:.45),part.name+' '+shot.name+' '+s)
      if(part.id===17&&s>=fanTime&&s<231.52||part.id===21&&s<1.6)
        assert.ok(speed<6&&pan<4)
      if(shot.name==='王座近景')assert.ok(speed<1.2&&pan<2)
    }
    prev=shot.name;prevEye.copy(eye);prevTarget.copy(target)
    programmeSamples++
  }
}
console.log('OK | Full film edit,',programmeSamples,'samples including camera speed and pan')
for(const [id,at,before,after] of [
  [2,267.57,'金焰追喷','双塔同框'],[12,285.4,'地灯收尾','双塔同框'],
  [17,fanTime,'短边举伞','高位全景'],
  [18,241.63,'金雨落台','纸翼掠台']
]){
  const edit=t=>directedShot(tracks[id],t,false,base,true).name
  for(const s of [at-2,at-1,at-.001])assert.equal(edit(s),before)
  assert.equal(edit(at),after)
}
for(const part of parts){
  let endOfLast=-1
  for(const p of cinemaViews.filter(c=>c.id===part.id)){
    const {id,start,end,name,kind}=p
    const get=(t,close=false)=>directedShot(part,t,close,base,true)
    assert.ok(start>endOfLast&&end<=part.duration&&end-start>6)
    endOfLast=end
    assert.equal(cinemaShot(id,start-1e-5),null)
    assert.equal(cinemaShot(id,end),null)
    assert.equal(get(start).name,name)
    assert.equal(get(end-1e-5).name,name)
    assert.notEqual(get(end).name,name)
    assert.equal(get(start+part.start-part.start).name,name)
    // The surviving piece of an adjacent edit should be long enough to read.
    for(const close of [false,true])for(const side of [-1,1]){
      const edge=side<0?start:end
      for(const offset of [.1,.75,1.5]){
        const at=edge+side*offset
        if(at>0&&at<part.duration)assert.equal(get(at,close).name,get(edge+side*.0001,close).name,name)
      }
    }
    let prev,prevV,axis,priorPan,lastF,lastR
    for(let j=0;j<(end-start)*60-1e-6;j++){
      const s=start+j/60
      const {pose,beatGain,distance}=cinemaShot(id,s)
      assert.ok(pose.length===9&&pose.every(Number.isFinite))
      const [x,y,z,a,b,c,f,roll,nearPlane]=pose
      assert.ok(nearPlane>0&&f>2&&f<105&&abs(roll)<=8&&distance>10,name)
      assert.ok(beatGain>=0&&beatGain<=.5)
      assert.ok(flightClearance(x,y,z)>.5,name+' at '+s)
      const eye=new Vector3(x,y,z),dir=new Vector3(a,b,c).sub(eye).normalize()
      if(prev){
        const v=eye.clone().sub(prev).multiplyScalar(60)
        assert.ok(v.length()<34,name+' speed')
        if(prevV)assert.ok(v.distanceTo(prevV)*60<22,name+' acceleration')
        assert.ok(dir.angleTo(axis)*60<16*degree,name+' pan')
        // A continuous flight may still have a visible jolt when a
        // tracked subject enters a new Bézier span or changes its pitch.
        const pan=dir.clone().sub(axis).multiplyScalar(60)
        if(priorPan)assert.ok(pan.distanceTo(priorPan)*60<25*degree,name+' pan acceleration '+s)
        priorPan=pan
        assert.ok(abs(f-lastF)*60<16&&abs(roll-lastR)*60<6,name+' lens/bank')
        prevV=v
      }
      if(kind==='长焦'&&id===10){
        const car=railPose(travelAt(s))
        near(car.x,a);near(car.z,c)
      }
      if(j%35===0){
        const q=id===37?cityAt(s):sample(part.start+s)
        if(q.luo)q.fly=q.luo.fly
        assert.equal(crossesScreens(pose,pose,q),false)
        assert.deepEqual(get(s).pose,pose)
        assert.equal(get(s).kind,kind)
        for(const aspect of [4/3,16/10,21/9]){
          const other=directedShot(part,s,true,aspect,true)
          const adjusted=other.pose
          near(focalLength(adjusted[6])*Math.max(1,base/aspect),focalLength(f))
          assert.deepEqual(adjusted.slice(0,6),pose.slice(0,6))
        }
      }
      axis=dir;prev=eye;lastF=f;lastR=roll;samples++
    }
    const mid=(start+end)/2,still=get(mid)
    get(end-.01);get(start);get(end)
    assert.deepEqual(get(mid),still)
  }
}

function cameraAt(id,s,aspect=base){
  const {pose,beatGain}=cinemaShot(id,s,aspect)
  const [x,y,z,a,b,c,f,r,n]=pose
  const cam=new PerspectiveCamera(zoomLens(f,punchAt(id,s)*beatGain),aspect,n,1080)
  cam.position.set(x,y,z);cam.lookAt(a,b,c);cam.rotateZ(r*degree);cam.updateMatrixWorld()
  return cam
}
const check=(cam,point,limit=.92)=>{
  const p=point.project(cam)
  assert.ok(abs(p.x)<limit&&abs(p.y)<limit&&abs(p.z)<1,p.toArray().join(','))
  projected++
}
// Verify the whole lip at the hits. Then follow the airborne subjects.
// Project in Three's camera, independently of the authoring curves.
const lip=perimeter(apron,84)
for(const aspect of [4/3,16/9,21/9]){
  for(const [id,at,before,after] of [
    [12,cageMarks.finale,'冲破牢笼','银焰破夜'],[12,253.605,'银焰破夜','幕内灯阵'],
    [21,318.78,'风雪穿城','冰蓝水幕'],[21,326.56,'冰蓝水幕','正面推轨']
  ]){
    const edit=s=>directedShot(tracks[id],s,false,aspect,true).name
    assert.equal(edit(at-.0001),before)
    assert.equal(edit(tracks[id].start+at-tracks[id].start),after)
  }
  const pool=directedShot(tracks[21],323.04,false,aspect,true)
  const [px,,pz]=pondCentre(0,-1,1)
  assert.ok(pool.water)
  near(Math.atan2(px,pz),Math.atan2(pool.pose[0],pool.pose[2]))
  for(let s=185.2;s<201.57;s+=.12){
    const d=diamondCue(s,fade),cam=cameraAt(17,s,aspect)
    for(let i=0;i<dancers;i++){
      const {x,z}=dancePose(s,d,i)
      // Allow for the whole umbrella, including the sideways swivel.
      for(const dx of [-1.05,1.05])for(const dz of [-1.05,1.05])
        for(const y of [apron.y,apron.y+3.1])check(cam,new Vector3(x+dx,y,z+dz))
    }
  }
  for(let s=cageMarks.breach;s<206.305;s+=.1){
    const cam=cameraAt(12,s,aspect)
    const {bottom,top}=screenPose(sample(tracks[12].start+s))
    assert.ok(cam.position.y<9)
    for(const x of [-19,19])for(const y of [bottom,top])check(cam,new Vector3(x,y,16))
  }
  for(let s=242.8;s<cageMarks.finale;s+=.1){
    const cam=cameraAt(12,s,aspect)
    for(const [x,z] of lip)for(const y of [apron.y,32])check(cam,new Vector3(x,y,z))
  }
  for(const [id,hit] of [[17,hitTime],[31,yiwaiHit],[12,240.8]]){
    for(let i=0;i<=16;i++){
      const cam=cameraAt(id,hit+i*.12,aspect)
      for(const [x,z] of lip)for(const y of [apron.y,32])check(cam,new Vector3(x,y,z))
    }
  }
  for(let s=166.72;s<171.39;s+=.08){
    const cam=cameraAt(24,s,aspect)
    check(cam,new Vector3(...lanternAt(s)),.25)
    // Leave the centre clear even on a wider monitor.
    const post=new Vector3(support.x,7,support.z-1).project(cam)
    assert.ok(post.x<-.75)
  }
  for(let s=201.06;s<205;s+=.08){
    const cam=cameraAt(2,s,aspect),q=sample(tracks[2].start+s)
    for(const h of [.12,1.24,2.24]){
      const target=new Vector3(0,deck.y+q.effect.seatY+h,0)
      assert.equal(crossesScreens(cam.position.toArray(),target.toArray(),q),false)
      check(cam,target)
    }
  }
  for(const [a,b,name] of [[78.05,86.3,'bass'],[97.06,106.98,'drums']]){
    for(let s=a;s<b-1e-7;s+=.08){
      const cam=cameraAt(25,s,aspect),player=playerAt(s)
      assert.equal(player.name,name)
      for(const dx of [-.63,.63])for(const dy of [-.56,.38])
        check(cam,new Vector3(player.x+dx,player.y+dy,player.z+.13))
    }
  }
  const lampCam=cameraAt(24,222.35,aspect)
  const [x,,z]=pondCentre(0,1,1)
  near(Math.atan2(x,z),Math.atan2(lampCam.position.x,lampCam.position.z))
  for(let s=171.39;s<181.99;s+=.2)check(cameraAt(24,s,aspect),new Vector3(...lanternAt(s)),.001)
  for(let s=232.7;s<240;s+=.2){
    const lead=flightAt(s,0)
    check(cameraAt(37,s,aspect),new Vector3(lead.x,lead.y,lead.z),.55)
  }
  // Stay in front of the steel on the low piano crossing. Neither
  // moving wall nor the two front posts should mask the keyboard.
  for(let s=421.4;s<446.79;s+=.09){
    const cam=cameraAt(26,s,aspect),eye=cam.position.toArray()
    const q=sample(tracks[26].start+s)
    for(const x of [-1.2,1.2])for(const y of [deck.y,deck.y+2.1]){
      check(cam,new Vector3(x,y,0))
      assert.ok(!crossesScreens(eye,[x,y,0],q),'piano wall at '+s)
    }
    for(const side of [-1,1]){
      const post=new Vector3(side*support.x,5.1,support.z).project(cam)
      assert.ok(post.z>1||Math.abs(post.x)>.39,'piano post at '+s)
    }
  }
  // Leave room for the illuminated rim until both hands reach midnight.
  for(let s=263.43;s<=269.52+1e-8;s+=.07){
    const cam=cameraAt(28,s,aspect),y=49.7+.67*sin(s*.53)
    for(let j=0;j<32;j++){
      const a=j*PI/16
      check(cam,new Vector3(13.3*sin(a),y+13.3*cos(a),0),.84)
    }
  }
}
for(const [id,start,end] of [[21,snowMarks.hold+.72,snowMarks.release],[26,241,251.2]]){
  const hold=cinemaShot(id,start)
  for(let s=end;s>start;s-=.05){
    const shot=cinemaShot(id,s)
    assert.equal(shot.beatGain,0)
    shot.pose.forEach((x,i)=>near(x,hold.pose[i]))
  }
}

// The extremities move outside the body centres. Include antlers,
// flukes, wing and tail tips at the same poses as the show.
const yAxis=new Vector3(0,1,0),zAxis=new Vector3(0,0,1)
for(let s=202.2;s<224.82;s+=.07){
  const cam=cameraAt(6,s)
  for(const i of [0,1]){
    const p=stagRun(s,i)
    if(p.gather<.1)continue
    for(const side of [-1,1]){
      for(const [x,y,z] of [[-.31,6.48,1.45],[.58,6.62,1.38],[2.51,5.58,.96],[-1.17,.08,.44]]){
        const point=new Vector3(x,y-2.23,side*z)
        if(y>5){
          const neck=new Vector3(1.37,.3,0)
          point.sub(neck).applyAxisAngle(zAxis,.097*sin(p.phase-.43)+.04).add(neck)
        }
        point.applyAxisAngle(zAxis,p.tilt).applyAxisAngle(yAxis,p.yaw).multiplyScalar(p.scale)
        check(cam,point.add(new Vector3(p.x,p.y,p.z)))
      }
    }
  }
}
for(let s=199.4;s<227.54;s+=.08){
  const cam=cameraAt(9,s)
  for(const i of [0,1]){
    const p=whalePose(s,i,fade)
    for(const side of [-1,1]){
      for(const [x,y,z] of [[13.1,.27,.06],[-15.68,.75+3.62*sin(p.wave-2.3),5.78],[-3.32,-4.67,7.42]]){
        const point=new Vector3(x,y,z*side)
        point.applyAxisAngle(new Vector3(1,0,0),p.roll).applyAxisAngle(zAxis,p.pitch)
        check(cam,point.applyAxisAngle(yAxis,p.yaw).multiplyScalar(p.scale).add(new Vector3(p.x,p.y,p.z)))
      }
    }
  }
}
for(let s=294.34;s<324.16;s+=.07){
  const cam=cameraAt(11,s),p=phoenixAt(s,fade)
  const body=new Vector3(p.x,p.y,p.z)
  const project=(x,y,z)=>{
    const pt=new Vector3(x,y,z).applyAxisAngle(zAxis,p.roll)
    pt.applyAxisAngle(new Vector3(1,0,0),-p.pitch).applyAxisAngle(yAxis,p.yaw)
    check(cam,pt.multiplyScalar(p.scale).add(body))
  }
  for(const side of [-1,1]){
    const phase=p.wave-1.06,a=.29+.65*sin(phase+.66)+.26*p.scatter
    const b=a-.49*cos(phase)
    project(side*(1+9*cos(a)+10*cos(b)),5.3+9*sin(a)+10*sin(b),3.67-3*sin(phase))
    project(1.06*side+5.41*sin(.93*s-5.18),-2.43+4.48*cos(.8*p.wave-5.82),-34.43)
  }
}
for(let s=356.83;s<363.9;s+=.07){
  const cam=cameraAt(34,s)
  const cue=surfCue(s,breaches[1])
  for(let i=0;i<cue.schools;i++){
    const second=+(i>=2),side=1-2*(i%2),u=cue.u-1-.067*second-.06*(i%2)
    if(abs(u)>.93)continue
    const x=-(79-21*second)*u*side,z=(19-sin(u*PI)*(13+8*second))*side
    const y=36+(1-u*u)*(cue.height-36-20*second)
    check(cam,new Vector3(second?-z:x,y,second?x:z))
  }
}
const wing=paperSheet().attributes.position,mat=new Matrix4()
for(let s=261.92;s<283.39;s+=.06){
  const cam=cameraAt(18,s)
  for(let i=0;i<3;i++){
    if(paperFrame(i,s,mat)<.05)continue
    for(let j=0;j<wing.count;j++)check(cam,new Vector3().fromBufferAttribute(wing,j).applyMatrix4(mat))
  }
}
for(let s=162.17;s<=168.35;s+=.07){
  const cam=cameraAt(17,s),t=s-hitTime
  for(const [n,r,h,offset] of [[16,51,0,0],[8,37,13,.5],[8,26,20,0],[1,0,-43,0]]){
    for(let j=0;j<n;j++){
      const a=(j+offset)*PI*2/n+.154*t+.23*sin(.63*t)
      const point=new Vector3(sin(a)*r,h,cos(a)*r).applyAxisAngle(zAxis,-.094*sin(.48*t))
      point.applyAxisAngle(new Vector3(1,0,0),-.13*cos(.74*t))
      point.y+=98+2.5*sin(1.06*t)
      check(cam,point)
    }
  }
}
console.log('OK |',cinemaViews.length,'camera moves on',parts.length,'programmes,',samples,'timed poses and',projected,'framing checks')
