import * as T from './lib/three.module.min.js'
import {airUniforms} from './weather-light.js'

// Faceted comedy and tragedy masks. CPU builds the shell and each
// shard's hinge only once. The triangle itself stays rigid in flight.
function shards(){
  const vertex=[],centre=[],random=[],bary=[],face=[]
  let seed=17189
  function next(){return (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296}
  const nx=18,ny=22
  const point=(i,j)=>{
    const x=2*(i+(next()-.5)*.68)/nx-1
    const y=2*(j+(next()-.5)*.61)/ny-1
    const width=(.98+.13*y)*Math.sqrt(Math.max(.034,1-.84*y*y))
    const nose=Math.exp(-x*x*52.-8.*(y+.04)**2)
    const eye=Math.exp(-28*(Math.abs(x)-.41)**2-57*(y-.19)**2)
    const z=1.4-.97*x*x-.33*y*y+.75*nose-.37*eye
    return [3.17*x*width,3.91*y,z,x,y]
  }
  function triangle(a,b,c){
    const fragment=[next(),next(),next(),next()]
    const hub=a.slice(0,3).map((n,i)=>(n+b[i]+c[i])/3)
    for(const [index,p] of [a,b,c].entries()){
      vertex.push(...p.slice(0,3))
      face.push(...p.slice(3))
      random.push(...fragment)
      bary.push(+(index===0),+(index===1),+(index===2))
      centre.push(...hub)
    }
  }
  const grid=Array.from({length:ny+1},(_,j)=>Array.from({length:nx+1},(_,i)=>point(i,j)))
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const a=grid[j][i],b=grid[j][i+1],c=grid[j+1][i],d=grid[j+1][i+1]
    if(next()<.5){triangle(a,b,d);triangle(d,c,a)}
    else{triangle(a,b,c);triangle(c,b,d)}
  }
  const g=new T.BufferGeometry()
  for(const [k,arr,n] of [['position',vertex,3],['centre',centre,3],['seed',random,4],['bary',bary,3],['face',face,2]])
    g.setAttribute(k,new T.Float32BufferAttribute(arr,n))
  return g
}

const vertexShader=`
  ${airUniforms}
  attribute vec3 centre,bary;
  attribute vec2 face;
  attribute vec4 seed;
  uniform float side;
  varying vec3 edges,world;
  varying vec2 uvFace;
  varying float spread,opacity,flash;
  mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
  void main(){
    float t=air.y,form=air.z,crack=airWave.z;
    float delay=seed.z*.47;
    float blur=1.-smoothstep(delay,.53+delay,form);
    float r=length(centre.xy);
    float launch=smoothstep(.04+.22*seed.w,.72+.28*seed.w,crack);
    float breakUp=max(blur,launch);
    float yaw=side*(.26-.83*air.w+.15*sin(t*.65));
    float pitch=-side*(.13+.06*cos(.69*t));
    float age=breakUp*breakUp;
    vec3 q=position-centre;
    q.xy=rot(age*(seed.x-.5)*12.56)*q.xy;
    q.yz=rot(age*(seed.z-.5)*18.84)*q.yz;
    q.xz=rot(age*(seed.w-.5)*15.08)*q.xz;
    vec3 axis=normalize(centre+vec3(.01,0.,0.));
    vec3 noise=vec3(cos(seed.x*61.+t),sin(seed.y*57.+t*.72),cos(seed.w*8.+t));
    vec3 origin=centre+.041*(seed.w-.5)*axis;
    vec3 p=origin+q*.96+age*noise*(2.3+seed.w*2.1);
    p.xy=rot(pitch)*p.xy;
    p.xz=rot(yaw)*p.xz;
    p.x+=side*(9.71+blur*7.44-1.67*air.w);
    p.y+=8.45+.36*sin(t*.84+side);
    p.z+=6.42+side*.85;
    p+=age*axis*vec3(4.2,1.4,5.4);
    float travel=launch*(1.-smoothstep(206.2,218.,t)*.41);
    p.x+=side*travel*(3.61+21.9*seed.y);
    p.y+=travel*(2.31+13.1*seed.z);
    p.z+=travel*(seed.x-.5)*44.;
    vec4 mv=viewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*mv;
    float glow=airWave.x-.114*r;
    flash=airWave.y*exp(-glow*glow*8.);
    edges=bary;
    world=p;
    uvFace=face;
    spread=breakUp;
    opacity=air.x*(1.-.44*blur+.3*launch)*smoothstep(3.71,4.69,p.y)*smoothstep(2.,8.,-mv.z);
  }
`
const fragmentShader=`
  ${airUniforms}
  uniform float side;
  varying vec3 edges,world;
  varying vec2 uvFace;
  varying float spread,opacity,flash;
  void main(){
    vec2 p=uvFace;
    vec3 n=normalize(cross(dFdx(world),dFdy(world)));
    vec3 eye=normalize(cameraPosition-world);
    float x=abs(p.x),y=p.y;
    float brow=abs(y-.46+side*.37*(x-.41));
    float eyeLine=length(vec2((x-.414)*3.61,(y-.197-side*(x-.41)*.23)*8.));
    float smile=-.52-side*.73*(p.x*p.x-.12);
    float lip=length(vec2((y-smile)*11.,p.x*1.97));
    float hole=min(lip,eyeLine);
    if(hole<.88)discard;
    float ridge=1.-smoothstep(.88,1.17,hole);
    float border=1.-smoothstep(.013,.062,min(1.-x,1.-abs(y)));
    float crease=1.-smoothstep(.012,.051,brow);
    float edge=min(min(edges.x,edges.y),edges.z);
    float sharp=1.-smoothstep(.011,.019+.49*fwidth(edge),edge);
    vec3 reflected=reflect(-eye,n);
    float sweep=pow(.5+.5*cos(7.7*reflected.x+6.1*reflected.y+air.y*.95),9.);
    float spec=pow(abs(dot(n,normalize(eye+vec3(.71,.73,.52)))),17.);
    float shell=.78-.36*x+.36*sweep+.41*spec;
    vec3 tint=mix(airLow,airHigh,.34+.56*spec+.09*side);
    vec3 glass=tint*shell*.53+airHigh*(.22*sharp+.31*sweep+.38*flash);
    float mask=1.-.86*crease*smoothstep(.08,.26,x)*(1.-smoothstep(.62,.78,x));
    glass*=mask;
    glass+=vec3(.69,.94,1.)*(.82*ridge+.61*border+.28*spread)*(.58+.59*spec);
    gl_FragColor=vec4(glass,opacity);
  }
`
export function mirrorMasks(u){
  const g=shards(),pair=new T.Group()
  pair.name='丑八怪 · 碎镜双面'
  for(const side of [-1,1]){
    const m=new T.ShaderMaterial({uniforms:{...u,side:{value:side}},vertexShader,fragmentShader,
      side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false})
    const mask=new T.Mesh(g,m)
    mask.layers.set(1)
    mask.frustumCulled=false
    mask.renderOrder=5
    pair.add(mask)
  }
  return pair
}
