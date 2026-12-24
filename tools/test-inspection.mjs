import assert from 'node:assert/strict'
import {Vector3,PerspectiveCamera} from '../game/lib/three.module.min.js'
import {inspectionPivot,inspectAround,flightClearance,flightRay,pointTurn,advanceTurn} from '../game/camera-motion.js'
import {towers} from '../game/layout.js'

// Use Three's own projection, independent of the trigonometry in the
// input handler. Test targets near both edges and down a long lens.
const near=(a,b,eps=1e-7)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b)
const sync=(cam,g)=>{
  cam.position.copy(g.eye)
  cam.rotation.set(g.pitch,-g.yaw,0,'YXZ')
  cam.updateMatrixWorld(true)
}
let samples=0
for(const lens of [4,36,54,105])for(const aspect of [1,16/9,21/9]){
  const cam=new PerspectiveCamera(lens,aspect,.055,512)
  for(const pitch of [-.54,.21])for(const yaw of [-3.13,1.6,4.61]){
    for(const [x,y] of [[0,0],[.84,.34],[-.75,-.71]]){
      const g={eye:new Vector3(0,98,33),pitch,yaw,fly:true}
      sync(cam,g)
      const ray=new Vector3(x,y,0).unproject(cam).sub(g.eye).normalize()
      const original=g.eye.clone()
      for(const range of [.81,12,34]){
        const target=original.clone().addScaledVector(ray,range)
        const pivot=inspectionPivot(g,ray,range)
        for(const sign of [1,-1]){
          inspectAround(g,pivot,127*sign,86*sign,720,lens)
          sync(cam,g)
          const ndc=target.clone().project(cam)
          near(ndc.x,x);near(ndc.y,y)
          near(g.eye.distanceTo(target),range)
          if(sign>0)assert.ok(g.eye.distanceTo(original)>.01)
          samples++
        }
        near(g.eye.distanceTo(original),0)
        near(g.pitch,pitch);near(g.yaw,yaw)
      }
    }
  }
}
assert.equal(inspectionPivot({fly:false},null,1),null)
assert.equal(inspectionPivot({fly:true},null,Infinity),null)
const {origin,normal}=towers[3].faces[1]
const eye=new Vector3(...origin),dir=new Vector3(-normal[0],0,-normal[1])
eye.addScaledVector(dir,-2.4)
const g={eye,yaw:Math.atan2(dir.x,-dir.z),pitch:0,fly:true}
const pivot=inspectionPivot(g,dir,2.4)
const start=g.yaw
inspectAround(g,pivot,490,0,720,47)
const gap=flightClearance(eye.x,eye.y,eye.z)
assert.ok(gap>=0&&gap<.001,'guard '+gap)
assert.ok(Math.abs(start-g.yaw)>1&&Math.abs(start-g.yaw)<Math.PI/2)
near(eye.distanceTo(new Vector3(...origin)),2.4)
inspectAround(g,pivot,-20,0,720,47)
assert.ok(flightClearance(eye.x,eye.y,eye.z)>.15)
console.log('OK |',samples,'independent pivot projections, return drags, tower and reverse')

// A fast second input may arrive after a turn but before a new frame.
// Compare against Three's unprojection, including lens shifts and poles.
let clicks=0
for(const lens of [4,27,52,105])for(const aspect of [4/3,16/9,21/9]){
  const cam=new PerspectiveCamera(lens,aspect,.055,512)
  for(const shift of [0,.136]){
    cam.projectionMatrix.elements[8]=shift
    cam.projectionMatrix.elements[9]=-shift/3
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    for(const pitch of [-1.49,-.67,0,.45,1.52])for(const yaw of [-9.42,3.13,10.7]){
      for(const [x,y] of [[-.94,.69],[.28,-.34],[.87,.9]]){
        const eye=new Vector3(-.23,66,178)
        const g={eye:eye.clone(),pitch,yaw,fly:true}
        const fwd=new Vector3(),actual=new Vector3()
        flightRay(g,cam.projectionMatrix.elements,x,y,fwd,actual)
        sync(cam,g)
        near(fwd.distanceTo(cam.getWorldDirection(new Vector3())),0)
        const expected=new Vector3(x,y,0).unproject(cam).sub(eye).normalize()
        near(actual.distanceTo(expected),0)
        assert.equal(pointTurn(g,fwd),null)
        for(const hz of [12,30,120,240]){
          const state={...g,turn:pointTurn(g,actual)}
          assert.ok(Math.abs(state.turn.yaw)<=Math.PI)
          let progress=0
          while(state.turn){
            advanceTurn(state,1/hz)
            const arc=Math.hypot(state.yaw-yaw,state.pitch-pitch)
            assert.ok(arc>=progress-1e-10)
            progress=arc
          }
          sync(cam,state)
          near(expected.distanceTo(cam.getWorldDirection(new Vector3())),0)
          near(state.eye.distanceTo(eye),0)
          clicks++
        }
      }
    }
  }
}
console.log('OK |',clicks,'live look directions and eased middle clicks at 12–240 Hz')
