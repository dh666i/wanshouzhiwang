import * as T from './lib/three.module.min.js'
import {airUniforms} from './weather-light.js'
import {canopy} from './layout.js'

// Dense points follow a tapered skull, muzzle, ear triangles and tufts.
// Both eyes sit in the hollow above the cheek. A look to the side
// reveals the depth of the pointed muzzle, not a flat projection.
function constellation(){
  const pos=[],fur=[]
  let state=17462
  const rng=()=>(state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296
  const add=(x,y,z,tone,light,eye=0)=>{pos.push(x,y,z);fur.push(tone,light,rng(),eye)}
  const nose=z=>Math.max(0,z-4.4)
  for(let i=0;i<19500;i++){
    const a=rng()*Math.PI*2,v=rng()*2-1,h=Math.sqrt(1-v*v)
    const x=h*Math.sin(a)*(7.91+1.42*v)
    const y=7.27*v
    const r=Math.abs(x)
    const forward=Math.cos(a)
    const bridge=Math.exp(-x*x*.168-.07*(y+2)**2)
    const socket=Math.exp(-((r-3.8)**2+(y-.43)**2)*.47)
    const z=h*forward*7.1+Math.max(0,forward)*(1.46*bridge-socket)
    if(z>0&&socket>.42)continue
    const tuft=.87*Math.exp(-.16*(y+.52)**2)*(1+.67*Math.sin(y*3.6))
    const border=y+1.66-.072*r*r
    const chin=border<-.21&&r>2.16+.58*Math.max(0,-y-1.5)
    const shade=.21+.12*Math.sin(3.2*r+.53*y)+.37*bridge+.18*v
    add(x*(1.+tuft*.18),y,z,chin?.84:shade,.26+.59*rng()**5)
  }
  for(const side of [-1,1]){
    for(let j=0;j<4520;j++){
      const u=1-Math.sqrt(rng()),w=(rng()-.5)*2
      const width=(1-u)*3.68,depth=rng()-.5
      const y=4.12+u*9.06
      const x=side*(5.28+u*3.79+width*w)
      const z=1.22-u*1.83+width*(.43*Math.abs(w)+.28*depth)
      const rim=Math.abs(w)>.84||u>.92
      const dark=u>.29&&Math.abs(w)<.67
      add(x,y,z,rim?.87:.32,dark?.062:rim?.91:.41)
    }
    for(let i=0;i<980;i++){
      const v=rng()*2-1,t=rng()-.5
      const x=side*(3.65+1.68*v)
      const y=.69+.79*v+1.31*t*(1-v*v)
      const z=6.49-.94*v-.19*v*v
      if(Math.abs(v)<.1&&Math.abs(t)<.36)continue
      add(x,y,z,.98,.77+.24*rng(),1)
    }
    for(let i=0;i<1440;i++){
      const v=rng(),d=rng()
      const x=side*(2.8+5.12*v)
      const y=1.66+1.77*v+.54*d
      add(x,y,6.87-3.5*v,.75,.49)
    }
    for(let i=0;i<2460;i++){
      const v=rng(),w=rng()-.5
      const x=side*(1.17+8.74*v)
      const y=-6.53+5.67*v+2.67*w*Math.sin(v*Math.PI)
      const z=7.9-5.04*v+2.45*w
      add(x,y,z,.71+.26*rng(),.4+.23*rng())
    }
  }
  for(let i=0;i<4650;i++){
    const u=rng(),a=rng()*Math.PI*2
    const z=4.4+u*6.89,d=nose(z)
    const x=(3.47-.36*d)*Math.sin(a)
    const y=-2.65-.48*d+(3.14-.37*d)*Math.cos(a)
    if(y> -5.43||z<10.04)add(x,y,z,Math.cos(a)<0?.92:.26,.34+.24*rng())
  }
  for(let j=0;j<1160;j++){
    const a=rng()*Math.PI*2,v=Math.sqrt(rng())
    const y=.86*Math.cos(a)*v
    if(v>.86||y>.51)add(1.43*v*Math.sin(a)*(1+.37*y),-5.61+y,11.38,.81,.79)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('fur',new T.Float32BufferAttribute(fur,4))
  return g
}
export function foxSky(u){
  const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      ${airUniforms}
      attribute vec4 fur;
      uniform float pixel;
      varying vec3 tint;
      void main(){
        float f=fur.z;
        float t=air.y;
        float wind=airWave.z;
        float yaw=.57*(1.-air.z)*cos(t*.19);
        float lift=air.z*.29-.14;
        float a=6.2831853*f;
        float gust=smoothstep(.0,.94,wind+.28*(f-.5));
        float scatter=1.-smoothstep(.0,.61,air.w);
        float blink=1.-smoothstep(.0,.18,abs(t-154.07))-.87*(1.-smoothstep(.0,.21,abs(t-205.78)));
        vec3 p=position;
        p.y=mix(p.y,.69+(abs(p.x)-3.65)*.47,fur.w*blink);
        p.yz=mat2(cos(lift),-sin(lift),sin(lift),cos(lift))*p.yz;
        p.xz=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*p.xz;
        p*=1.27+.047*sin(t*1.28);
        p.y+=49.8+.83*cos(t*.91);
        p+=scatter*vec3(47.*cos(a),13.*sin(7.*a+t),27.*sin(a));
        vec3 outwards=vec3(sin(a)*(48.+37.*sin(63.*f)),27.+23.*cos(37.*a),44.*cos(a));
        p=mix(p,outwards,gust);
        p.y+=gust*(1.-gust)*17.4;
        float beat=airWave.y*exp(-abs(airWave.x-.11*length(position))*5.67);
        float star=pow(.5+.5*sin(31.8*a+2.96*t),7.);
        float weight=mix(.87,1.53,fur.w)*fur.y*(.23+.51*star+.27*beat);
        weight*=mix(.42,1.,air.w)*(1.-.14*gust);
        vec3 sight=p-cameraPosition;
        if(sight.y<-.01){
          float h=(${canopy.height.toFixed(1)}-cameraPosition.y)/sight.y;
          vec2 edge=abs(cameraPosition.xz+h*sight.xz)-vec2(29.,15.);
          float cover=1.-smoothstep(-4.,12.,max(edge.x,edge.y));
          weight*=1.-cover*smoothstep(.94,1.03,h);
        }
        vec4 mv=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        float size=pixel*projectionMatrix[1][1]*(.081+.063*star+.023*beat+.031*gust)/max(1.,-mv.z);
        gl_PointSize=clamp(size,1.33,8.);
        vec3 hue=mix(airLow,airHigh,clamp(fur.x,0.,1.));
        tint=hue*weight*air.x*smoothstep(2.5,7.,-mv.z);
      }
    `,
    fragmentShader:`
      varying vec3 tint;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        gl_FragColor=vec4(tint*exp(-4.1*dot(p,p)),1.);
      }
    `})
  const fox=new T.Points(constellation(),m)
  fox.name='狐狸 · 林中回望'
  fox.layers.set(1)
  fox.frustumCulled=false
  fox.renderOrder=5
  return fox
}
