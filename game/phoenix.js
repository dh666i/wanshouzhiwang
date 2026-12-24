import * as T from './lib/three.module.min.js'
import {phoenixAt} from './sky-cues.js'
import {fade} from './show.js'

// Source locations on the last primary and fourth tail pair. Both the
// feather mesh and the wake take their rest positions from these guides.
function primary(side,t){
  const reach=3.14+19.06*t-2.4*Math.pow(Math.max(0,t-.84)*6,2)
  const rear=-7.2-3.98*Math.sin(4.2*t)+7.4*t*t
  return [side*reach,1.58+3.72*t*t,rear]
}
function streamer(side,u){
  return [side*(.32+10.9*u),-4.38+4.49*Math.sin(7.1*u),-34.8+19.8*u**1.46]
}

// The primary feathers have distinct shafts, a cambered vane and split
// barbs. Rows of shorter coverts overlap them back towards the shoulder.
function plumage(){
  const xyz=[],uv=[],info=[],indices=[],seeds=[],heat=[]
  let seed=73241
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  const {cos,sin,PI}=Math
  function surface(part,tone,L,W,shape,fuzz=0){
    const start=xyz.length/3,luck=rand()
    for(let i=0;i<=L;i++)for(let j=0;j<=W;j++){
      const t=i/L,h=j*2/W-1
      const p=shape(t,h)
      xyz.push(...p)
      uv.push(t,h)
      info.push(part,tone,luck)
      if(i<L&&j<W){
        const k=start+i*(W+1)+j
        indices.push(k,k+1,k+W+1,k+W+1,k+1,k+W+2)
      }
    }
    for(let i=0;i<fuzz;i++){
      const t=rand(),h=rand()*2-1
      const p=shape(t,h)
      seeds.push(...p)
      heat.push(part,tone,rand(),rand())
    }
  }
  function quill(part,shade,root,mid,tip,w,bend,fuzz=44){
    const tail=part===2
    surface(part,shade,tail?55:19,6,(t,h)=>{
      const c=1-t
      const a=root.map((v,i)=>v*c*c+2*t*c*mid[i]+t*t*tip[i])
      const width=w*(.16+.84*sin(PI*t**(tail?1.86:.99))**.66)*(1-t**12)
      const twist=(tail?.89:.26)*sin(t*5.14+root[0])
      return [a[0]+width*h*bend[0],a[1]+width*(.27*(1-h*h)+h*twist+bend[1]*h),a[2]+width*h*bend[2]]
    },fuzz)
  }
  for(const side of [-1,1]){
    // Fingered primaries and trailing secondaries share the wrist.
    for(let i=0;i<21;i++){
      const t=i/20
      const root=2.05+8.84*t
      const tip=primary(side,t),reach=Math.abs(tip[0]),rear=tip[2]
      quill(1,.42+.32*t,[side*root,1.07,2.5*t+.1],
        [side*(.45*reach+.55*root+1.7),1+2.2*t,1.2+rear*.47],
        tip,1.24-.72*t**3,[side*(1-t*.78),-.24,-.08-.95*t],75)
    }
    for(let row=0;row<3;row++)for(let i=0;i<17;i++){
      const t=i/16
      const x=1.27+(10.1-1.38*row)*t
      const z=1.51+2.36*t
      const tip=x+1.07+(4.72-row)*t
      const end=z-(7.92-1.72*row)*(1-t**2.76)
      quill(1,.52+.125*row,[side*x,1.12+.22*row,z],
        [side*(x+1.73),1.73+row*.4+1.25*t,z+.16],
        [side*tip,1.12+.27*row+1.82*t,end],.95-.18*row,[side*(1-.72*t),-.13,-t*.84],26)
    }
    // A narrow ridge joins the leading feathers to the back.
    surface(1,.78,23,14,(t,h)=>{
      const a=h*PI,r=(1-t**2)*.83
      return [side*(1.08+11.95*t),1.1+1.27*t+sin(a)*r,1.37+2.03*t+1.4*r*cos(a)]
    },160)
    // Long paired plumes split into curved tracks behind the bird.
    for(let i=0;i<7;i++){
      const u=(i+.5)/7.5
      const length=34.8-19.8*u**1.46
      quill(2,.72-.35*u,[side*u,-.11,-2.3],
        [side*(.97+6.5*u),-5.87+6.5*u,-length*.71],
        streamer(side,u),.92-.38*u,[side,.43,.22],192)
    }
    // Tapered crest, cheek plumage and neck ruff.
    for(let i=0;i<4;i++){
      const a=i/4
      quill(3,.75-.27*a,[side*.32,4.25,5.02],[side*.72,6.63,4.17],
        [side*(.4+1.85*a),7.42-3.22*a,-3.41+4.7*a],.26,[side,.45,0])
    }
    for(let j=0;j<9;j++){
      const u=j/9
      quill(3,.58+.34*u,[side*.52,3.72,4.28],[side*1.73,3.43,3.13],
        [side*(3.43-u),.22+2.67*u,-2.74+3.61*u],.41,[side,.94,0],19)
    }
  }
  // Elliptical cross sections along the spine, neck, head and curved bill.
  const profile=[[-6,-.5,.09,.12],[-4.7,-.3,.83,.92],[-2,.12,1.62,1.34],[0,.34,1.94,1.68],
    [1.92,.75,1.85,1.56],[2.96,1.28,1.6,1.26],[3.35,2.31,1.34,.96],
    [3.84,3.28,1.01,.82],[4.66,4.13,1.13,1.06],[5.56,4.21,1.04,.93],
    [6.12,4.04,.53,.55],[7.03,3.93,.33,.33],[7.8,3.48,.03,.03]]
  surface(0,1,profile.length-1,24,(t,h)=>{
    const [z,y,w,d]=profile[Math.round(t*(profile.length-1))]
    const a=h*PI
    return [d*sin(a),y+w*cos(a),z]
  },1100)
  const g=new T.BufferGeometry(),motes=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('quill',new T.Float32BufferAttribute(info,3))
  g.setIndex(indices)
  motes.setAttribute('position',new T.Float32BufferAttribute(seeds,3))
  motes.setAttribute('ember',new T.Float32BufferAttribute(heat,4))
  return [g,motes]
}

const motion=`
  uniform float media;
  uniform vec4 flight,scoreMix;
  vec3 deform(vec3 p,float part){
    float beat=flight.x;
    if(part==1.){
      float d=abs(p.x);
      float t=clamp((d-1.)/21.,0.,1.);
      float phase=beat-1.15*t-.038*max(0.,-p.z);
      float a=.29+.65*sin(phase+.66)+.26*flight.z;
      float b=a-.53*cos(phase)*t;
      float arm=clamp(d-1.,0.,9.),hand=max(0.,d-10.);
      p.x=sign(p.x)*(min(1.,d)+arm*cos(a)+hand*cos(b));
      p.y+=arm*sin(a)+hand*sin(b)+.065*p.z*sin(phase);
      p.z-=t*(.86+2.48*t)*cos(phase-.72);
    }else if(part==2.){
      float d=max(0.,-p.z-2.);
      float t=d/32.;
      p.x+=t*(5.41*sin(.93*media-.16*d)+2.1*sin(.65*media-.21*d+sign(p.x)));
      p.y+=t*(4.48*cos(.8*beat-.18*d)+1.73*sin(1.43*media-.21*d+.42*p.x));
    }else{
      p.x+=smoothstep(.9,4.4,p.y)*.52*sin(.36*media);
      p.y+=.18*sin(beat-1.)*smoothstep(.9,4.4,p.y);
    }
    return p;
  }
`
const feathers=motion+`
  attribute vec3 quill;
  varying vec2 st;
  varying vec3 feature,local;
  varying float farField;
  void main(){
    vec3 p=deform(position,quill.x);
    farField=smoothstep(111.,273.,distance(cameraPosition,modelMatrix[3].xyz));
    local=position;
    st=uv;
    feature=quill;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`
const fire=`
  uniform vec4 flight,scoreMix;
  uniform float media;
  varying vec2 st;
  varying vec3 feature,local;
  varying float farField;
  void main(){
    float part=feature.x,k=feature.y,u=st.x,v=abs(st.y);
    float shift=feature.z*17.;
    float rush=cos(5.*u+shift-media*2.6);
    float flick=.5+.5*sin(media*3.7-5.43*local.y+local.z*2.+shift);
    float stroke=pow(.5+.5*cos((u-.13*v)*130.+shift),4.);
    float rachis=exp(-v*19.);
    float edge=exp(-abs(v-.87)*9.);
    float light=k*(.78+.3*rush+.12*flick);
    float tide=pow(.5+.5*cos(media*3.32+local.z*.56-abs(local.x)*.47),4.);
    float shaft=.17+.4*rachis+.14*edge;
    float fringe=.5+.31*stroke+.19*flick;
    float strength=fringe*(shaft+.17*tide)+.1*scoreMix.y;
    float ember=smoothstep(.24,.95,u);
    float base=1.-smoothstep(.79+.043*stroke,1.,v);
    vec3 amber=mix(vec3(.87,.038,.002),vec3(1.,.51,.062),smoothstep(.34,1.02,light+.43*rachis));
    amber=mix(amber,vec3(1.,.069,.004),.59*ember);
    if(part>1.5&&part<2.5){
      // An elongated, dark ocellus set in two hot gold rims on each plume.
      float eye=length(vec2(v*1.4,10.8*(u-.84)));
      float rim=exp(-abs(eye-.71)*10.);
      float heart=1.-smoothstep(.16,.6,eye);
      amber=mix(amber,vec3(1.,.57,.09),rim);
      strength+=.76*rim+.13*rachis;
      strength*=1.-.9*heart;
    }
    if(part<.5){
      float pupil=length(vec2(9.*(u-.726),4.*(v-.44)));
      float eye=1.-smoothstep(.11,.21,pupil);
      float neck=smoothstep(.28,.73,u);
      float scale=pow(.5+.5*sin((u-.057*cos(st.y*12.))*90.+shift),4.);
      amber=mix(vec3(.97,.071,.003),vec3(1.,.66,.16),.12+.62*neck+.19*scale);
      amber=mix(amber,vec3(.83,.96,1.),eye);
      strength=.34+.23*neck+.15*scale+.24*tide+eye*1.32;
      base=1.;
    }
    float gone=smoothstep(.11,.88,flight.z+.26*(feature.z-.5)+.11*ember);
    float opacity=flight.y*base*(1.-gone);
    // Far field glows integrate several overlapping layers into a
    // pixel. Hold the upper edge below white and keep the barbs red.
    opacity*=1.-.33*farField;
    amber.g*=1.-.31*farField*(.51+.49*ember);
    gl_FragColor=vec4(amber*strength*1.18,opacity);
  }
`
const sparks=motion+`
  attribute vec4 ember;
  uniform float pixel;
  varying vec3 glow;
  void main(){
    float seed=ember.w*6.283185;
    float age=fract(media*.52+ember.z);
    float drift=flight.z*flight.z;
    vec3 p=deform(position,ember.x);
    float w=age*age;
    p-=vec3(1.3*cos(seed),.52+3.1*sin(3.*seed),5.7+5.6*ember.w)*w;
    p+=vec3(15.*cos(seed),12.*sin(seed*3.4),17.*sin(seed))*drift;
    vec4 v=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*v;
    float size=pixel*projectionMatrix[1][1]/max(2.,-v.z);
    float hot=pow(.5+.5*sin(seed*33.+media*3.22),5.);
    gl_PointSize=clamp(size*(.09+.13*hot+.049*drift),1.7,12.);
    vec3 hue=mix(vec3(1.,.1,.006),vec3(1.,.79,.25),.83*hot+.13*ember.y);
    glow=hue*(.39+.6*hot+2.4*flight.z)*flight.y*(1.-age)*(.72+.39*scoreMix.y);
  }
`
const glow=`
  varying vec3 glow;
  void main(){
    vec2 q=gl_PointCoord*2.-1.;
    float r=dot(q,q);
    gl_FragColor=vec4(glow*exp(-4.7*r)*(1.-smoothstep(.62,1.,r)),1.);
  }
`

// Analytic lift, bank and flap over the last four seconds. Motion is
// evaluated in world coordinates, so a pause or direct jump into the
// second flight never drags sparks from the earlier lap to this one.
const samples=23,span=4.2
function afterglow(u){
  const count=12600,g=new T.BufferGeometry()
  const randoms=new Float32Array(3*count)
  let rng=31203
  for(let i=0;i<randoms.length;i++)
    randoms[i]=(rng=(Math.imul(1664525,rng)+1013904223)>>>0)/4294967296
  g.setAttribute('position',new T.BufferAttribute(randoms,3))
  const path=Array.from({length:4*samples},()=>new T.Vector4())
  const m=new T.ShaderMaterial({uniforms:{pixel:u.pixel,media:u.media,firePath:{value:path}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float pixel,media;
      uniform vec4 firePath[${4*samples}];
      varying vec3 glow;
      void main(){
        float k=floor(position.x*4.);
        float age=fract(position.y+media/${span});
        float f=age*${samples-1}.;
        int index=int(k)*${samples}+min(int(f),${samples-2});
        vec4 v=mix(firePath[index],firePath[index+1],fract(f));
        float h=position.z;
        float rand=fract(position.x*191.);
        float a=6.283185*h;
        float curl=age*(4.2+2.4*rand);
        float hot=pow(.5+.5*sin(67.*a+media*5.38),6.);
        float size=.85+17.*age*age+4.7*age;
        vec3 p=v.xyz+size*sqrt(rand)*vec3(cos(a+curl),.75*sin(a-curl),sin(a+curl));
        p.y-=(18.+12.*h)*age*age;
        vec4 eye=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        float px=.5*pixel*projectionMatrix[1][1]/max(1.,-eye.z);
        float radius=px*(.49+.46*rand+.89*hot+.33*age);
        gl_PointSize=clamp(radius,1.39,17.);
        float strength=v.w*smoothstep(.0,.094,age)*(1.-smoothstep(.22,1.,age));
        strength*=smoothstep(3.,18.,-eye.z)*clamp(radius/1.39,.19,1.);
        vec3 flame=mix(vec3(1.,.33,.028),vec3(1.,.019,.003),smoothstep(.04,.66,age));
        flame=mix(flame,vec3(1.,.73,.25),hot*(1.-age)*.69);
        glow=flame*(.66+1.31*hot)*strength;
      }`,fragmentShader:glow})
  const dust=new T.Points(g,m),turn=new T.Euler(),p=new T.Vector3()
  const anchors=[primary(-1,1),primary(1,1),streamer(-1,3.5/7.5),streamer(1,3.5/7.5)]
  dust.name='凤毛麟角 · 四道余焰'
  dust.userData.pose=(s,live)=>{
    dust.visible=s>299.49&&s<324.16
    if(!dust.visible)return
    for(let j=0;j<samples;j++){
      const time=s-span*j/(samples-1)
      const q=j?phoenixAt(time,fade):live
      turn.set(-q.pitch,q.yaw,q.roll,'YXZ')
      for(let k=0;k<4;k++){
        // Matching hinge and vane displacement in deform() above.
        p.fromArray(anchors[k])
        if(k<2){
          const d=Math.abs(p.x),t=(d-1)/21,phase=q.wave-1.15*t-.038*Math.max(0,-p.z)
          const a=.29+.65*Math.sin(phase+.66)+.26*q.scatter,b=a-.53*Math.cos(phase)*t
          p.x=Math.sign(p.x)*(1+9*Math.cos(a)+(d-10)*Math.cos(b))
          p.y+=9*Math.sin(a)+(d-10)*Math.sin(b)+.065*p.z*Math.sin(phase)
          p.z-=t*(.86+2.48*t)*Math.cos(phase-.72)
        }else{
          const d=-p.z-2,t=d/32
          p.x+=t*(5.41*Math.sin(.93*time-.16*d)+2.1*Math.sin(.65*time-.21*d+Math.sign(p.x)))
          p.y+=t*(4.48*Math.cos(.8*q.wave-.18*d)+1.73*Math.sin(1.43*time-.21*d+.42*p.x))
        }
        p.multiplyScalar(q.scale).applyEuler(turn)
        const pulse=.65+.35*Math.cos(q.wave)
        path[k*samples+j].set(p.x+q.x,p.y+q.y,p.z+q.z,q.air*q.strength*(k<2?1.3*pulse:.92))
      }
    }
  }
  return dust
}

export function phoenix(u){
  const group=new T.Group()
  const uniforms={...u,flight:{value:new T.Vector4()}}
  const [body,embers]=plumage()
  const material=(vertexShader,fragmentShader)=>new T.ShaderMaterial({
    uniforms,vertexShader,fragmentShader,depthWrite:false,transparent:true,
    side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending
  })
  const bird=new T.Mesh(body,material(feathers,fire))
  const dust=new T.Points(embers,material(sparks,glow))
  group.name='凤毛麟角 · 浴火重生'
  const wake=afterglow(u)
  for(const obj of [bird,dust,wake]){
    obj.layers.set(1)
    obj.renderOrder=5
    obj.frustumCulled=false
    group.add(obj)
  }
  group.userData.pose=(q,time)=>{
    group.position.set(q.x,q.y,q.z)
    group.rotation.set(-q.pitch,q.yaw,q.roll,'YXZ')
    group.scale.setScalar(q.scale)
    uniforms.flight.value.set(q.wave,q.strength,q.scatter,q.scale)
    wake.userData.pose(time,q)
  }
  return group
}
