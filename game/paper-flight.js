import * as T from './lib/three.module.min.js'
import {paperSheet} from './paper-planes.js'

// Start the three large folded gliders just inside the clear opening.
// They leave the smaller paper released on the same syllables behind.
// Each curve and its bank is in venue coordinates, independent of camera.
const lifts=[
  [261.92,11.6,[-62,31,9],[-47,76,-13],[36,105,-63],[159,117,32],-.54,0xffaa42],
  [266.33,10.85,[63,33,-5],[44,79,38],[-47,116,30],[-155,104,-53],.66,0xffefbf],
  [271.44,11.54,[2,28,49],[-30,93,37],[-78,114,-34],[62,145,-158],-.79,0xffba56]
]
export const paperStart=lifts[0][0],paperEnd=283.39
export function gliderLights(u){
  return (u.gliders??={value:lifts.map(()=>new T.Vector4(0,0,0,0))}).value
}
const flights=lifts.map(([start,span,...p])=>({
  start,span,curve:new T.CubicBezierCurve3(...p.slice(0,4).map(v=>new T.Vector3(...v))),
  bank:p[4],colour:new T.Color(p[5])
}))
const axis=new T.Vector3(0,1,0),ahead=new T.Vector3(),side=new T.Vector3(),up=new T.Vector3(),origin=new T.Vector3()
const smooth=T.MathUtils.smoothstep
export function paperFrame(i,s,out){
  const {start,span,curve,bank}=flights[i]
  const t=T.MathUtils.clamp((s-start)/span,0,1)
  curve.getPoint(t,origin)
  // The derivative is a quadratic Bezier through the three differences.
  const r=1-t
  ahead.subVectors(curve.v1,curve.v0).multiplyScalar(r*r)
    .addScaledVector(side.subVectors(curve.v2,curve.v1),2*r*t)
    .addScaledVector(side.subVectors(curve.v3,curve.v2),t*t).normalize()
  const roll=bank*(.34+.87*Math.sin(t*6.28+.36))+.13*Math.sin(10.6*t)
  side.crossVectors(ahead,axis).normalize().applyAxisAngle(ahead,roll)
  up.crossVectors(side,ahead)
  const extent=(9.84+i*1.74)*(.26+.74*smooth(t,.02,.37))
  side.multiplyScalar(extent);ahead.multiplyScalar(extent);up.multiplyScalar(extent)
  out.makeBasis(ahead,up,side).setPosition(origin)
  return smooth(t,0,.087)*(1-smooth(t,.78,1))*(1-smooth(s,280.9,paperEnd))
}

// Bake only the tips of the wings. Every sample keeps its own release
// time. The tails fall away under gravity after the glider has left.
function wingDust(u){
  const n=960,positions=[],sparks=[],tones=[]
  const pose=new T.Matrix4(),tip=new T.Vector3()
  let seed=19231
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  for(const [i,flight] of flights.entries()){
    for(let j=0;j<n;j++){
      const t=flight.start+flight.span*(j+.95*rand())/n
      const gain=paperFrame(i,t,pose)
      for(const sign of [-1,1]){
        tip.set(-.92,.23,1.03*sign).applyMatrix4(pose)
        positions.push(tip.x,tip.y,tip.z)
        sparks.push(t,rand(),rand(),gain)
        tones.push(flight.colour.r,flight.colour.g,flight.colour.b)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('spark',new T.Float32BufferAttribute(sparks,4))
  g.setAttribute('glow',new T.Float32BufferAttribute(tones,3))
  const material=new T.ShaderMaterial({
    uniforms:u,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      uniform float media,pixel;
      attribute vec4 spark;
      attribute vec3 glow;
      varying vec3 light;
      void main(){
        gl_Position=vec4(2.,2.,2.,1.);
        float age=media-spark.x,span=1.4+2.1*spark.y;
        if(age<0.||age>=span)return;
        float angle=spark.z*31.7;
        vec3 p=position+age*vec3(cos(angle)*4.,1.7*sin(8.*angle)-2.1*age,sin(angle)*4.8);
        vec4 eye=viewMatrix*vec4(p,1.);
        if(eye.z>=-.5)return;
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(pixel*projectionMatrix[1][1]*(.26+.39*spark.z)/-eye.z,1.6,9.);
        float life=(1.-smoothstep(.12,span,age))*(1.-smoothstep(280.9,283.39,media));
        light=glow*life*spark.w*(.43+.51*pow(.5+.5*cos(angle+age*8.7),2.));
      }`,
    fragmentShader:`
      varying vec3 light;
      void main(){
        vec2 v=2.*gl_PointCoord-1.;
        gl_FragColor=vec4(light,1.-smoothstep(.0,1.,dot(v,v)));
      }`
  })
  return new T.Points(g,material)
}

export function paperLeaders(u){
  const root=new T.Group()
  const lights=gliderLights(u)
  root.name='违背的青春 · 三翼越顶'
  const geometry=paperSheet()
  const group=flights.map(({colour})=>{
    const material=new T.ShaderMaterial({
      uniforms:{tone:{value:colour},light:{value:0},airWave:u.airWave},
      transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
      vertexShader:`
        attribute vec3 fold;
        centroid varying vec3 crease;
        void main(){
          crease=fold;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        uniform vec3 tone;
        uniform vec4 airWave;
        uniform float light;
        centroid varying vec3 crease;
        void main(){
          float d=min(min(crease.x,crease.y),abs(1.-crease.x-crease.y));
          float seam=exp(-27.*max(.0,d));
          float shine=airWave.y*exp(-3.7*airWave.x);
          vec3 colour=mix(tone,vec3(1.,.96,.84),crease.z*.48);
          colour*=crease.z*(.71+.57*crease.x+.51*shine);
          gl_FragColor=vec4(colour+tone*.91*seam,light);
        }`
    })
    const m=new T.Mesh(geometry,material)
    m.matrixAutoUpdate=false
    return m
  })
  root.add(...group,wingDust(u))
  for(const item of root.children){
    item.layers.set(1);item.renderOrder=5;item.frustumCulled=false
  }
  root.userData.pose=s=>{
    for(let i=0;i<group.length;i++){
      const m=group[i],alpha=paperFrame(i,s,m.matrix)
      lights[i].fromArray(m.matrix.elements,12).setW(alpha)
      m.matrixWorldNeedsUpdate=true
      m.material.uniforms.light.value=alpha
      m.visible=alpha>.001
    }
  }
  return root
}
