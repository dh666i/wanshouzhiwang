import * as T from './lib/three.module.min.js'
import {airUniforms} from './weather-light.js'

// Folded gliders. Model axes are nose +X, paper normal +Y, wing +Z.
// Derive the tangent analytically on the GPU, including turn and bank.
// A seek to any of the three launches puts every plane on its own path.
export function paperSheet(g=new T.BufferGeometry()){
  const vertices=[],crease=[]
  const facet=(shade,a,b,c)=>{
    vertices.push(...a,...b,...c)
    crease.push(.12,.11,shade,1,0,shade,.04,1,shade)
  }
  const nose=[1.29,.03,0],keel=[-.68,-.4,0]
  for(const side of [-1,1]){
    const ridge=[-.83,.09,.15*side],tip=[-.92,.23,1.03*side],tail=[-.51,.05,.18*side]
    const edge=[.05,.16,.61*side]
    facet(.29,nose,keel,ridge)
    facet(.92,nose,ridge,edge)
    facet(.79,ridge,edge,tip)
    facet(.38,tail,ridge,keel)
    facet(.53,tip,[-.87,.32,.98*side],edge)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('fold',new T.Float32BufferAttribute(crease,3))
  return g
}
function origami(){
  const g=paperSheet(new T.InstancedBufferGeometry())
  const n=936
  const data=new Float32Array(n*4)
  let seed=371854
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  for(let i=0;i<n;i++){
    // A close pass, two circulating streams and three staggered releases.
    const kind=i<12?0:i<336?1:2+i%3
    data.set([kind,kind===0?(i+.5)/12:rand(),rand(),rand()],4*i)
  }
  g.instanceCount=n
  g.setAttribute('glide',new T.InstancedBufferAttribute(data,4))
  return g
}
const vertexShader=`
  ${airUniforms}
  uniform float media;
  attribute vec4 glide;
  attribute vec3 fold;
  varying vec3 paper,tint;
  varying float power;
  const float tau=6.283185;
  void main(){
    float kind=glide.x,s=media,t=air.y;
    float seed=glide.w,side=glide.z<.5?1.:-1.,a=seed*tau;
    float alpha=air.x,scale,bank;
    vec3 p,velocity;
    if(kind<.5){
      float f=fract(glide.y+t*.069);
      float x=86.*(f-.5);
      float path=f*10.+a;
      float z=14.+6.*sin(path*.61)+1.7*sin(a);
      float y=8.02+1.54*sin(path)+.45*cos(a);
      p=vec3(x,y,z);
      velocity=vec3(86.,15.4*cos(path),36.6*cos(path*.61));
      bank=.47*sin(path*.61)+.42*cos(path);
      alpha*=smoothstep(0.,.15,f)*(1.-smoothstep(.82,1.,f))*(.38+.62*seed);
      scale=.43+1.08*seed;
    }else if(kind<1.5){
      float convoy=(floor(glide.y*9.)+.5+.52*(fract(glide.y*9.)-.5))/9.;
      float b=side*(convoy*tau+t*.141+.27*seed);
      float offset=7.3*cos(7.*glide.z)+3.2*sin(b*3.+a);
      vec2 ring=vec2(73.,45.)+offset;
      float roll=b*3.+a;
      float h=7.3+7.8*seed+16.*air.w+4.4*sin(roll)+5.6*sin(2.*b)*air.z;
      p=vec3(ring.x*sin(b),h,ring.y*cos(b));
      velocity=side*vec3(ring.x*cos(b)+9.6*cos(roll)*sin(b),13.2*cos(roll)+11.2*cos(2.*b)*air.z,
                         -ring.y*sin(b)+9.6*cos(roll)*cos(b));
      bank=.41*sin(roll)+.62*side;
      float post=length((abs(p.xz)-vec2(66.,30.))/vec2(8.,7.));
      alpha*=max(smoothstep(.76,1.44,post),smoothstep(21.,26.,h));
      alpha*=smoothstep(.81*fract(glide.z*2.),.81*fract(glide.z*2.)+.24,air.x);
      alpha*=.77-.41*airWave.z;
      scale=.44+.66*seed;
    }else{
      float at=kind<2.5?261.92:kind<3.5?266.33:271.44;
      float age=s-at-.67*glide.y;
      if(age<=0.||age>=10.4){gl_Position=vec4(2.,2.,2.,1.);return;}
      float f=age*.09615;
      float b=tau*glide.z+f*.68*side;
      float drift=sin(f*3.14);
      vec2 radial=vec2(sin(b),cos(b));
      vec2 ring=vec2(99.,70.)+seed*27.-f*57.;
      vec2 pos=ring*radial;
      // Clear the inner edge of the canopy before flying over it.
      float y=3.7+seed*19.+f*47.+7.3*drift;
      p=vec3(pos.x,y,pos.y);
      vec2 tangent=side*.68*ring*vec2(radial.y,-radial.x)-57.*radial;
      velocity=vec3(tangent.x,47.+22.92*cos(f*3.14),tangent.y);
      bank=side*(.57+.54*cos(a+f*6.28));
      alpha*=smoothstep(.0,.074,f)*(1.-smoothstep(.77,1.,f));
      scale=.53+.71*seed;
    }
    vec3 eye=p-cameraPosition;
    float distanceToEye=length(eye);
    alpha*=smoothstep(4.,16.,distanceToEye)*(1.-smoothstep(146.,216.,distanceToEye));
    scale*=.56+.44*smoothstep(10.,30.,distanceToEye);
    if(kind>.5){
      vec3 target=vec3(0.,19.,0.)-cameraPosition;
      float ratio=dot(eye,target)/max(.01,dot(eye,eye));
      float overlap=length((target-eye*ratio)/vec3(38.,16.,27.));
      alpha*=1.-.83*smoothstep(1.,1.43,ratio)*(1.-smoothstep(.79,1.41,overlap));
    }
    if(alpha<.002){gl_Position=vec4(2.,2.,2.,1.);return;}
    vec3 ahead=normalize(velocity);
    vec3 across=normalize(cross(ahead,vec3(0.,1.,0.)));
    vec3 up=cross(across,ahead);
    vec3 local=position;
    local.yz=mat2(cos(bank),sin(bank),-sin(bank),cos(bank))*local.yz;
    vec3 q=p+mat3(ahead,up,across)*local*scale;
    gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
    float gap=airWave.x-.017*length(p.xz)-.011*p.y;
    float flash=airWave.y*exp(-gap*gap*9.);
    float shimmer=pow(.5+.5*sin(a+t*1.77),4.);
    vec3 base=mix(airHigh,vec3(1.,.98,.91),.21+.51*glide.y);
    tint=base*(.62+.40*flash+.24*shimmer)*(.81+.19*glide.z);
    paper=fold;
    power=alpha;
  }
`
const fragmentShader=`
  varying vec3 paper,tint;
  varying float power;
  void main(){
    float seam=exp(-paper.x*24.)+.54*exp(-paper.y*26.);
    float edge=exp(-abs(paper.x+paper.y-1.)*22.);
    float fold=paper.z*(.68+.28*paper.x+.11*paper.y);
    gl_FragColor=vec4(tint*(fold+.19*seam+.13*edge),power);
  }
`
export function paperPlanes(u){
  const mat=new T.ShaderMaterial({uniforms:u,vertexShader,fragmentShader,
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
  const planes=new T.Mesh(origami(),mat)
  planes.name='违背的青春 · 三次起飞'
  planes.layers.set(1)
  planes.frustumCulled=false
  planes.renderOrder=5
  return planes
}
