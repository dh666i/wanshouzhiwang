import * as T from './lib/three.module.min.js'
import {airUniforms} from './weather-light.js'
import {deck} from './layout.js'

// Two trees tell the same story from opposite sides of the walkway.
// The trunk forks in 3D, the canopy opens only after the branch reaches
// its end. Each blossom is anchored to its own twig in world space.
function garden(){
  let state=5431
  const rng=()=>(state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296
  const pos=[], bark=[], indices=[],centres=[],seed=[]
  function branch(start,bearing,tilt,distance,width,level){
    const z=Math.sin(bearing),x=Math.cos(bearing)
    const axis=new T.Vector3(x*Math.sin(tilt),Math.cos(tilt),z*Math.sin(tilt))
    const n=new T.Vector3(-z,0,x)
    const m=new T.Vector3().crossVectors(n,axis)
    const end=start.clone().addScaledVector(axis,distance)
    const bend=.16*distance*(rng()-.5)
    const point=new T.Vector3()
    for(let i=0;i<=5;i++){
      const v=i*.2,b=pos.length/3
      const r=width*(1-v*(level===6?.96:.37))
      for(let j=0;j<7;j++){
        const a=j*2*Math.PI/7
        point.copy(start).lerp(end,v)
        point.addScaledVector(n,r*Math.cos(a)+bend*Math.sin(v*Math.PI))
        point.addScaledVector(m,r*Math.sin(a)+bend*Math.sin(v*2*Math.PI)*.62)
        pos.push(point.x,point.y,point.z)
        bark.push((level+v)/7,.52+.45*Math.cos(a-.98),rng())
        const k=b+j,l=b+(j+1)%7
        if(i)indices.push(k-7,k,l,k-7,l,l-7)
      }
    }
    if(level>=4){
      for(let i=0;i<14;i++){
        const a=Math.PI*2*rng(),u=rng(),r=.71*rng()
        const v=.47+.53*rng()
        point.copy(start).lerp(end,v)
        centres.push(point.x+r*Math.cos(a),point.y+.82*(u-.41),point.z+r*Math.sin(a))
        seed.push((level+v)/7,rng(),rng(),rng())
      }
    }
    if(level>=6)return
    const count=level<3?3:2
    for(let i=0;i<count;i++){
      const a=bearing+i*2*Math.PI/count+1.36*(rng()-.5)
      const pitch=Math.min(1.86,Math.abs(tilt)*.65+.16+rng()*.86)
      branch(end,a,pitch,distance*(.66+rng()*.24),width*.65,level+1)
    }
  }
  for(const side of [-1,1])
    branch(new T.Vector3(11.87*side,deck.y-.023,2.8),side>0?0:Math.PI,.23,2.87,.52,0)
  const tree=new T.BufferGeometry(),petals=new T.BufferGeometry()
  tree.setIndex(indices)
  tree.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  tree.setAttribute('bark',new T.Float32BufferAttribute(bark,3))
  petals.setAttribute('position',new T.Float32BufferAttribute(centres,3))
  petals.setAttribute('seed',new T.Float32BufferAttribute(seed,4))
  return {tree,petals}
}
const motion=`
  ${airUniforms}
  vec3 wind(vec3 p){
    float h=max(0.,p.y-${deck.y});
    p.x+=.0061*h*h*sin(p.x*.39+p.z*.13+air.y*.83);
    p.z+=.0024*h*h*cos(p.y*.11+p.x*.27+air.y*.96);
    return p;
  }
`
export function orchard(u){
  const {tree,petals}=garden()
  const trunk=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      ${motion}
      attribute vec3 bark;
      varying vec3 wood;
      varying float coverage;
      void main(){
        vec3 p=wind(position);
        float progress=air.z*1.12-bark.x;
        coverage=smoothstep(.0,.12,progress)*air.x;
        float edge=1.-smoothstep(.0,.24,progress);
        float stroke=airWave.y*exp(-abs(airWave.x-bark.x*1.42)*4.);
        wood=mix(vec3(.064,.012,.006),airHigh,bark.y*.17+.035*bark.z+.47*edge+.23*stroke);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader:`
      varying vec3 wood;
      varying float coverage;
      void main(){gl_FragColor=vec4(wood,coverage);}
    `})
  const bloom=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
    vertexShader:`
      ${motion}
      uniform float pixel;
      attribute vec4 seed;
      varying vec4 tint;
      varying float turn;
      void main(){
        float s=air.y;
        vec3 p=wind(position);
        float start=seed.x*.44+.41*seed.y;
        float bud=smoothstep(start,start+.15,air.w)*smoothstep(seed.x,seed.x+.13,air.z*1.14);
        float scatter=smoothstep(.09+.61*seed.y,.39+.61*seed.y,airWave.z);
        float a=seed.z*6.2831853;
        float mid=scatter*(1.-scatter);
        p.x+=scatter*(31.*cos(a)+14.*sin(.34*s+a));
        p.y+=mid*(9.+17.*seed.w)-scatter*6.28;
        p.z+=scatter*(29.*sin(a)+8.41*cos(s*.68+a));
        float beat=airWave.y*exp(-abs(airWave.x-.063*abs(p.x))*3.8);
        vec4 mv=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        float glow=pow(.5+.5*sin(2.37*s+a*11.+p.z),7.);
        float size=pixel*projectionMatrix[1][1]*(.027+.088*seed.w+.042*glow)/max(1.,-mv.z);
        gl_PointSize=clamp(size*bud,1.43,17.);
        vec3 petal=mix(airLow,airHigh,.08+.58*seed.z+.22*beat);
        float alpha=bud*air.x*smoothstep(3.72,4.28,p.y)*smoothstep(2.,8.,-mv.z);
        tint=vec4(petal*(.44+.68*glow+.18*beat),alpha);
        turn=s*(.57+2.09*scatter)+a;
      }
    `,
    fragmentShader:`
      varying vec4 tint;
      varying float turn;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float a=atan(p.y,p.x+.0001);
        float r=length(p);
        float edge=.69+.17*cos(5.*a+turn);
        float shape=1.-smoothstep(edge-.19,edge+.04,r);
        vec3 c=tint.rgb+vec3(.37,.17,.061)*exp(-r*6.);
        gl_FragColor=vec4(c,tint.a*shape);
      }
    `})
  const group=new T.Group()
  group.name='深深爱过你 · 一树花开'
  group.add(new T.Mesh(tree,trunk),new T.Points(petals,bloom))
  group.traverse(x=>{x.layers.set(1);x.frustumCulled=false;x.renderOrder=x.isPoints?5:4})
  return group
}
