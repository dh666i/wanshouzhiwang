import * as T from './lib/three.module.min.js'
import {restoreFrontLight} from './scrim.js'
import {inscription} from './lettering.js'

// Red dotted strokes and the small light crest above the short side in
// the Taiyuan cover photo. The performance timing and motion are estimates.
// Sample the curves by arc length so the small diagonals have even spacing.
export function formation(){
  const dots=[]
  function route(points,spacing,crest=false){
    const curve=new T.CurvePath()
    for(let i=1;i<points.length;i++)curve.add(new T.LineCurve(new T.Vector2(...points[i-1]),new T.Vector2(...points[i])))
    const n=Math.max(2,Math.round(curve.getLength()/spacing))
    for(let i=0;i<=n;i++){
      const {x,y}=curve.getPoint(i/n)
      if(dots.some(([a,b])=>(x-a)**2+(y-b)**2<.42**2))continue
      dots.push([x,y,crest?1:0])
    }
  }
  for(const [, ...rings] of inscription)for(const ring of rings){
    const pts=Array.from({length:ring.length/2},(_,i)=>[(ring[2*i]-1408)*.033,72+(576-ring[2*i+1])*.032])
    route([...pts,pts[0]],.82)
  }
  for(const s of [-1,1]){
    route([[0,90.4],[3.2*s,93.6],[6.6*s,94.8],[4.5*s,99.7],[0,96.4]],.91,true)
    route([[0,93.8],[2.5*s,95.15],[4.5*s,98.95]],.91,true)
  }
  return dots
}
export function skyLights(scene,u){
  const dots=formation()
  const plane=new T.PlaneGeometry(2,2)
  const g=new T.InstancedBufferGeometry()
  g.index=plane.index
  g.setAttribute('position',plane.attributes.position)
  g.setAttribute('slot',new T.InstancedBufferAttribute(new Float32Array(dots.flat()),3))
  g.instanceCount=dots.length
  const mat=new T.ShaderMaterial({
    uniforms:u,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      uniform float media;
      uniform vec4 react;
      attribute vec3 slot;
      varying vec2 uvLamp;
      varying vec3 tint;
      void main(){
        float phase=slot.x*.135+slot.y*.18;
        float time=media+.9*sin(phase);
        float settle=smoothstep(526.,541.,time);
        float depart=smoothstep(568.,583.,time);
        float show=smoothstep(526.,534.,time)*(1.-smoothstep(573.,583.,time));
        float drift=cos(phase+media*.76);
        float a=slot.x;
        float y=slot.y;
        vec3 target=vec3(-a*a*.005+.19*drift,y,-a);
        vec3 initial=vec3(-8.+(y-74.)*1.28,66.+(y-55.)*.22+4.*sin(a*.12),-a*1.48);
        vec3 end=vec3((y-72.)*.47-16.,y+8.+abs(a)*.39,-a*1.86);
        vec3 world=mix(mix(initial,target,settle),end,depart);
        vec4 mv=viewMatrix*vec4(world,1.);
        uvLamp=position.xy;
        mv.xy+=uvLamp*.72;
        gl_Position=projectionMatrix*mv;
        float sweep=smoothstep(.48,1.,.5+.5*cos(.188*a-media*1.46+.13*y));
        tint=mix(vec3(1.,.03,.096),vec3(1.,.68,.36),slot.z);
        tint*=show*(1.25+.72*sweep+react.w*.36+.12*drift);
      }`,
    fragmentShader:`
      varying vec2 uvLamp;
      varying vec3 tint;
      void main(){
        float d=dot(uvLamp,uvLamp);
        float halo=exp(-d*8.)*.128+exp(-d*2.)*.022;
        float core=1.-smoothstep(.009,.032+fwidth(d)*.54,d);
        gl_FragColor=vec4(tint*(core*1.76+halo)*(1.-smoothstep(.47,1.,d)),1.);
      }`
  })
  const mesh=new T.Mesh(g,mat)
  mesh.layers.set(1)
  restoreFrontLight(mesh)
  mesh.frustumCulled=false
  mesh.visible=false
  scene.add(mesh)
  return mesh
}
