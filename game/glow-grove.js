import * as T from './lib/three.module.min.js'
import {deck,canopy} from './layout.js'
import {stagRun} from './sky-cues.js'

// +X points along the muzzle. Distinct joints for the neck, knees, hocks
// and hooves keep the four feet on the deck when the animals stop.
let sharedStag
function stagGeometry(){
  if(sharedStag)return sharedStag
  let seed=3507
  const rand=()=>((seed=(Math.imul(seed,1664525,seed)+1013904223)>>>0)/4294967296)
  const xyz=[],tags=[]
  const {sin,cos,PI}=Math
  function point(p,part,colour,power){
    xyz.push(...p)
    tags.push(part,colour,power,rand())
  }
  function oval(c,r,n,part=0,colour=.22,angle=0,energy=.26){
    for(let i=0;i<n;i++){
      const h=rand()*2-1,a=rand()*2*PI,d=Math.sqrt(1-h*h)
      const x=r[0]*cos(a)*d,y=r[1]*h,z=r[2]*sin(a)*d
      point([c[0]+x*cos(angle)-y*sin(angle),c[1]+x*sin(angle)+y*cos(angle),c[2]+z],part,
        colour+.13*rand()+.14*h,energy*(.42+rand()**3))
    }
  }
  function line(a,b,r,w,part,n,shade=.6,power=.46){
    for(let i=0;i<n;i++){
      const t=(i+rand())/n,d=r*(1-t)+w*t
      const p=a.map((x,j)=>x+(b[j]-x)*t+(rand()+rand()-1)*d)
      point(p,part,shade+.21*rand(),power*(.43+.82*rand()))
    }
  }
  oval([-.14,2.18,0],[1.66,.72,.61],3620)
  oval([-1.29,2.26,0],[.67,.74,.63],1600)
  oval([1.05,2.24,0],[.66,.79,.59],1080)
  line([-1.72,2.52,0],[-2.02,1.68,.1],.24,.13,0,320,.59)
  line([1.06,2.18,0],[1.98,3.91,0],.82,.31,1,1950,.23,.28)
  line([1.21,1.71,0],[2.05,3.63,0],.22,.05,1,341,.76,.48)
  line([.49,2.75,0],[1.85,4.18,0],.09,.034,1,260,.8,.38)
  oval([2.08,3.95,0],[.56,.47,.41],960,1,.43,.19)
  oval([2.57,3.75,0],[.59,.263,.27],590,1,.56,-.26)
  oval([3.07,3.61,0],[.17,.134,.19],176,1,.2,-.22)
  // Small gold bell below the throat on its own swinging joint.
  for(let i=0;i<280;i++){
    const a=2*PI*rand()
    point([1.49+.46*cos(a),2.96-.22*cos(a),.41*sin(a)],1,.87,.57)
  }
  oval([2.12,2.46,0],[.143,.16,.14],164,7,.93,0,.69)
  line([1.96,2.75,0],[2.12,2.59,0],.026,.02,7,30,.91)
  for(const side of [-1,1]){
    const h=side
    const back=[[-1.18,2.48,h*.28],[-.85,1.53,h*.42],[-1.48,.85,h*.46],[-1.38,.22,h*.44],[-1.17,.08,h*.44]]
    const front=[[1.05,2.43,h*.32],[.83,1.64,h*.4],[1.04,.93,h*.42],[.91,.22,h*.44],[1.14,.08,h*.44]]
    for(const [k,leg] of [back,front].entries()){
      const part=2+(h===1?0:2)+k
      const widths=k?[.39,.17,.12,.089,.12]:[.48,.23,.14,.086,.12]
      for(let j=0;j<4;j++)line(leg[j],leg[j+1],widths[j],widths[j+1],part,282-j*46,.25+.12*j,.44)
      oval(leg[4],[.16,.08,.11],97,part,.65)
    }
    line([1.95,4.09,h*.23],[1.26,4.55,h*.86],.28,.01,1,380,.46,.4)
    line([2.39,3.73,h*.32],[3.05,3.55,h*.16],.04,.032,1,71,.87)
    oval([2.33,4.06,h*.37],[.092,.074,.047],70,1,1.08,0,1.15)
    const branches=[
      [[1.99,4.27,.23],[1.54,4.86,.69],[.79,5.2,1.14],[.22,5.66,1.41],[-.31,6.48,1.45]],
      [[1.65,4.73,.61],[2.31,5.01,.89],[2.51,5.58,.96]],
      [[1.3,4.98,.87],[1.52,5.59,1.19],[1.44,6.18,1.31]],
      [[.76,5.23,1.14],[.89,5.89,1.35],[.58,6.62,1.38]],
      [[.21,5.67,1.41],[-.44,5.93,1.53],[-.83,6.32,1.57]],
      [[1.51,5.57,1.19],[1.93,5.97,1.12]],
      [[.89,5.78,1.31],[.54,6.06,1.42]]
    ]
    for(const [i,branch] of branches.entries()){
      const pts=branch.map(([x,y,z])=>[x,y,z*h])
      const w=i?.082:.141
      for(let j=1;j<pts.length;j++){
        const a=pts[j-1],b=pts[j]
        const n=Math.floor(Math.hypot(...b.map((v,k)=>v-a[k]))*197)
        line(a,b,w*(1-(j-1)/branch.length),w*(1-j/(branch.length-.77)),6,n,.65+.043*j,.48)
      }
    }
    // Dappled flanks, spine and shoulder rim.
    for(let i=0;i<36;i++){
      const x=rand()*2.16-1.31,y=2.1+rand()*.59
      const z=.614*Math.sqrt(Math.max(.001,1-((x+.14)/1.66)**2-((y-2.18)/.72)**2))
      oval([x,y,z*h],[.053,.042,.04],11,0,.86,0,.74)
    }
    line([-1.56,2.88,.13*h],[.47,2.85,.18*h],.051,.051,0,298,.61,.56)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('tag',new T.Float32BufferAttribute(tags,4))
  sharedStag=g
  return g
}

const deerMotion=`
  attribute vec4 tag;
  uniform vec4 movement;
  uniform vec2 fade;
  uniform float pixel,media;
  varying vec3 glint;
  void main(){
    float part=tag.x,seed=tag.w*6.2831853;
    float phase=movement.x,walk=movement.y,bow=movement.z;
    float side=movement.w;
    float bell=exp(-abs(media-191.06)*4.)+.62*exp(-abs(media-192.54)*4.);
    vec3 p=position;
    float body=sin(2.*phase+.13)*.079*walk+sin(3.7*media+side)*.022;
    p.y+=body*smoothstep(.4,1.91,p.y);
    if(part>1.5&&part<5.5){
      float stepTime=phase+3.14159265*(step(4.,part)+mod(part,2.));
      float knee=1.-smoothstep(.23,2.13,p.y);
      float forward=sin(stepTime),up=max(0.,-cos(stepTime));
      p.x+=walk*(.61*forward+.31*up*(1.-knee))*knee;
      p.x+=(1.-walk)*(.22+.16*mod(part,2.))*(step(4.,part)*2.-1.)*knee;
      p.y+=walk*.47*up*knee;
    }else if(part>.5){
      float bend=smoothstep(2.06,3.63,p.y);
      if(part>6.5){
        float a=.26*sin(4.63*media)+.3*bell;
        p.x+=a*max(0.,2.83-p.y);
      }
      float a=-bend*(.47*bow+.047*sin(media*1.84+side)+.077*walk*sin(phase));
      p.xy=vec2(1.73,3.01)+mat2(cos(a),sin(a),-sin(a),cos(a))*(p.xy-vec2(1.73,3.01));
      p.z+=bend*(.13+.28*bow)*cos(1.12*media+side);
    }
    float age=fade.x;
    float fan=smoothstep(.13,.93,age+.29*(tag.w-.5));
    float grain=seed*81.;
    vec3 offset=vec3(-4.6+8.74*sin(grain),7.46*tag.w+2.1*cos(grain*1.24),6.9*sin(grain*4.2));
    p+=fan*offset;
    vec4 v=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*v;
    float scale=.5*pixel*projectionMatrix[1][1]/max(1.,-v.z);
    float sparkle=pow(.5+.5*cos(grain+.68*p.y+3.06*media),9.);
    float size=(.095+.072*sparkle+.043*tag.w)*scale;
    gl_PointSize=clamp(size,1.27,14.);
    float h=tag.y;
    vec3 mint=mix(vec3(.035,.81,.52),vec3(.079,.49,.96),step(0.,side));
    vec3 hue=mix(mint,vec3(1.,.85,.32),smoothstep(.18,.91,h));
    hue=mix(hue,vec3(1.,.99,.84),smoothstep(.8,1.08,h));
    float rise=exp(-abs(media-186.-.17*(p.y-2.))*3.2);
    float trim=.71+.77*sparkle+.79*rise+bell*step(5.5,part)*.8;
    float edge=clamp(scale*.08,.36,1.);
    float soft=1.-.28*smoothstep(32.,72.,scale);
    float detail=mix(.38,.23,step(5.5,part))+.21*step(6.5,part);
    glint=hue*fade.y*tag.z*trim*soft*edge*(detail+fan*1.46);
  }
`
const points=`
  varying vec3 glint;
  void main(){
    vec2 uv=gl_PointCoord*2.-1.;
    float d=dot(uv,uv);
    gl_FragColor=vec4(glint*(exp(-d*6.8)+.09*exp(-d*2.6))*(1.-smoothstep(.58,1.,d)),1.);
  }
`
function cloud(g,u,shader,title){
  const m=new T.ShaderMaterial({uniforms:u,vertexShader:shader,fragmentShader:points,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const item=new T.Points(g,m)
  item.name=title
  item.frustumCulled=false
  item.renderOrder=5
  item.layers.set(1)
  return item
}
export function stags(u){
  const g=stagGeometry(),group=new T.Group()
  group.name='动物世界 · 萤火双鹿'
  for(let i=0;i<2;i++){
    const uniforms={...u,movement:{value:new T.Vector4()},fade:{value:new T.Vector2()}}
    const animal=cloud(g,uniforms,deerMotion,i?'蓝鹿':'青鹿')
    group.add(animal)
  }
  group.userData.pose=pair=>{
    group.children.forEach((animal,i)=>{
      const q=pair[i]
      animal.visible=!!q
      if(!q)return
      animal.position.set(q.x,deck.y+.029,q.z)
      animal.rotation.y=q.yaw
      animal.scale.setScalar(q.scale)
      const {movement,fade}=animal.material.uniforms
      movement.value.set(q.phase,q.gait,q.bow,q.side)
      fade.value.set(q.scatter,q.strength)
    })
  }
  return group
}

// A separate skinned stride for the airborne pair. The luminous wake uses
// the very same horn and hoof joints as the body, including while seeking.
export const streakSteps=33,streakDuration=3.82
const bounds=`
  uniform vec4 route[${streakSteps}],stride[${streakSteps}];
  uniform float pixel,side,media;
  varying vec3 glint;
  mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
  vec3 bound(vec3 p,float part,vec4 frame,vec4 gait){
    float phase=gait.z;
    if(part>1.5&&part<5.5){
      bool front=mod(part,2.)>.5;
      float leg=phase+(part>=4.?.36:-.36);
      vec2 upper=front?vec2(1.05,2.43):vec2(-1.18,2.48);
      vec2 knee=front?vec2(1.04,.93):vec2(-1.48,.85);
      float lift=.5+.5*cos(leg);
      float shin=front?-1.23*(1.-lift):.31+.51*lift;
      float thigh=front?-.11+.92*lift+.54*sin(leg):-.18-.85*lift+.36*sin(leg);
      p.xy=knee+turn(shin*(1.-smoothstep(knee.y-.08,knee.y+.08,p.y)))*(p.xy-knee);
      p.xy=upper+turn(thigh*(1.-smoothstep(1.12,upper.y,p.y)))*(p.xy-upper);
    }else if(part>.5){
      float nod=.097*sin(phase-.43)+.04;
      vec2 neck=vec2(1.37,2.53);
      p.xy=neck+turn(nod*smoothstep(2.1,3.6,p.y))*(p.xy-neck);
      if(part>6.5)p.x-=.14*(1.+sin(phase))*max(0.,2.83-p.y);
    }
    p.y-=2.23;
    p.xy=turn(gait.y)*p.xy;
    p.xz=turn(-gait.x)*p.xz;
    return p*frame.w+frame.xyz;
  }
  float shelter(vec3 p){
    vec3 sight=p-cameraPosition;
    float h=(${canopy.height.toFixed(1)}-cameraPosition.y)/min(-.001,sight.y);
    if(sight.y>=-.001||h<1.)return 1.;
    vec2 roof=abs(cameraPosition.xz+h*sight.xz)-vec2(28.,13.);
    return mix(.026,1.,smoothstep(-4.,12.,max(roof.x,roof.y)));
  }
`
const stagLeap=bounds+`
  attribute vec4 tag;
  void main(){
    float power=stride[0].w,seed=tag.w*6.28318531,part=tag.x;
    vec3 p=bound(position,part,route[0],stride[0]);
    float disperse=smoothstep(.11,.96,1.-power+.19*(tag.w-.5));
    p+=disperse*vec3(32.*cos(seed),32.*cos(17.*seed),27.*sin(7.*seed));
    vec4 v=viewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*v;
    float ppm=.5*pixel*projectionMatrix[1][1]/max(1.,-v.z);
    float star=pow(.5+.5*sin(media*4.46+seed*133.-position.x*3.),7.);
    float edge=smoothstep(.6,.94,tag.y),crown=step(5.5,part);
    float beat=pow(.5+.5*cos(stride[0].z-1.3*position.y),5.);
    float size=ppm*(.99+.41*star+.34*edge+.36*disperse);
    gl_PointSize=clamp(size,1.48,14.);
    float drift=.32+.45*star+.3*beat;
    vec3 hue=side<0.?vec3(.007,.57,.46):vec3(1.,.16,.006);
    vec3 tip=side<0.?vec3(.37,1.,.91):vec3(1.,.78,.17);
    hue=mix(hue,tip,clamp(.04+.81*tag.y,0.,1.));
    hue=mix(hue,vec3(1.,.96,.67),edge*.71);
    float weight=mix(.61,.26,crown)*(.51+.85*edge);
    // The flank is a shell with two visible sides. Preserve the
    // silhouette and dapple pattern when looking through the chest.
    weight*=part<1.5?.7+.32*edge:1.;
    float cap=smoothstep(.03,1.3,size)*(.23+.77*smoothstep(.47,4.4,ppm));
    glint=power*tag.z*drift*weight*hue*cap*shelter(p)*smoothstep(5.,24.,-v.z);
  }
`
const stagStreak=bounds+`
  attribute vec4 trail;
  void main(){
    float o=trail.x;
    float age=o*${(streakSteps-1).toFixed(1)};
    int i=min(int(age),${streakSteps-2});
    vec4 a=route[i],b=route[i+1],c=stride[i],d=stride[i+1];
    vec3 first=bound(position,trail.y,a,c);
    vec3 last=bound(position,trail.y,b,d);
    vec3 p=mix(first,last,fract(age));
    float flare=trail.z*6.28318531,w=trail.w;
    float scatter=(.49+8.7*o)*w*w;
    float wave=flare+.58*media+o*10.;
    p+=vec3(sin(wave),cos(wave),sin(4.*flare+o*6.))*scatter;
    p.y-=13.*o*o;
    vec4 v=viewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*v;
    float intensity=mix(c.w,d.w,fract(age));
    float roll=pow(.5+.5*cos(1.46*media+24.*o+flare),7.);
    float ppm=.5*pixel*projectionMatrix[1][1]/max(1.,-v.z);
    float size=ppm*(.92+1.26*roll+.49*w);
    gl_PointSize=clamp(size,1.14,13.);
    float glow=(.042+.26*roll)*pow(1.-o,1.44)*intensity;
    vec3 hue=side<0.?vec3(.057,.85,.69):vec3(1.,.46,.085);
    glint=mix(hue,vec3(1.,.91,.54),w*w)*glow*shelter(p)*smoothstep(3.,38.,-v.z);
  }
`
function wakeGeometry(){
  const g=new T.BufferGeometry()
  const count=6480
  const xyz=new Float32Array(3*count),trail=new Float32Array(4*count)
  const joints=[[-.31,6.48,1.45,6],[-.31,6.48,-1.45,6],
    [-1.17,.08,.44,2],[-1.17,.08,-.44,4],[.58,6.62,1.38,6],[.58,6.62,-1.38,6]]
  for(let i=0;i<count;i++){
    const [x,y,z,bone]=joints[i%joints.length]
    xyz.set([x,y,z],i*3)
    trail.set([(i+.5)/count,bone,(i*.83475)%1,(i*.228357)%1],i*4)
  }
  g.setAttribute('position',new T.BufferAttribute(xyz,3))
  g.setAttribute('trail',new T.BufferAttribute(trail,4))
  return g
}
export function flyingStags(u){
  const body=stagGeometry(),tail=wakeGeometry(),group=new T.Group()
  group.name='动物世界 · 双鹿越顶'
  const frames=()=>({value:Array.from({length:streakSteps},()=>new T.Vector4())})
  for(let i=0;i<2;i++){
    const uniforms={...u,route:frames(),stride:frames(),side:{value:i?1:-1}}
    group.add(cloud(body,uniforms,stagLeap,i?'琥珀鹿':'翡翠鹿'),
      cloud(tail,uniforms,stagStreak,i?'琥珀尾迹':'翡翠尾迹'))
  }
  group.userData.pose=(s,gain)=>{
    for(let i=0;i<2;i++){
      const {route,stride}=group.children[i*2].material.uniforms
      for(let k=0;k<streakSteps;k++){
        const p=stagRun(s-streakDuration*k/(streakSteps-1),i)
        route.value[k].set(p.x,p.y,p.z,p.scale)
        stride.value[k].set(p.yaw,p.tilt,p.phase,p.gather*gain)
      }
      group.children[2*i].visible=stride.value[0].w>.0001
    }
  }
  return group
}

// The front rows have low hovering lights. The outer banks carry an
// undulating crown, which rises up and over the stands after the bell.
const fireflyMotion=`
  attribute vec4 phase;
  uniform vec4 air,airWave,scoreMix;
  uniform float pixel;
  varying vec3 glint;
  void main(){
    float t=air.y;
    float eta=phase.x*6.283185;
    float pulse=.5+.5*cos(phase.y*28.+t*(1.51+.86*phase.w));
    float band=sin(4.*position.x-.72*t)+.53*cos(7.*position.x+.43*t);
    float a=position.x+.054*sin(.63*t+eta)+.13*air.z;
    float row=position.z;
    float b=3.6*sin(eta+.58*t)+.53*cos(t*2.+eta*8.);
    float tangle=pow(.5+.5*cos(3.*a-.47*t+row*.09),2.);
    vec2 radial=vec2(sin(a),cos(a));
    vec2 ring=vec2(94.,64.)+row+b;
    vec3 p=vec3(ring.x*radial.x,position.y,ring.y*radial.y);
    p.y+=3.7*band+.46*sin(t*1.63+eta);
    p.y+=1.7*tangle+air.z*(6.+7.*phase.w)+max(0.,row)*.44;
    vec4 v=viewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*v;
    float visible=smoothstep(phase.z,phase.z+.06,air.x)*smoothstep(3.,9.,-v.z)*smoothstep(1.,5.,p.y);
    float roll=airWave.y*exp(-abs(airWave.x-1.3-.014*p.y)*3.8);
    float spark=pow(pulse,8.);
    float ppm=.5*pixel*projectionMatrix[1][1]/max(-v.z,1.);
    float size=ppm*(.072+.18*phase.y+.16*spark+.08*roll);
    gl_PointSize=clamp(size,1.37,13.);
    float glow=(.13+.86*spark+.27*roll)*(.54+1.21*tangle+.25*scoreMix.y);
    vec3 tint=mix(vec3(.03,.84,.46),vec3(1.,.92,.27),smoothstep(.09,.84,phase.w+roll*.27));
    glint=visible*tint*glow*smoothstep(.22,1.96,size);
  }
`
export function fireflies(u){
  const g=new T.BufferGeometry()
  let seed=16071
  const next=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const n=36200,xyz=new Float32Array(n*3),phase=new Float32Array(n*4)
  for(let i=0;i<n;i++){
    xyz[3*i]=next()*Math.PI*2
    xyz[3*i+1]=4.6+next()**1.42*12.6
    xyz[3*i+2]=next()*64-37
    for(let j=0;j<4;j++)phase[4*i+j]=next()
  }
  g.setAttribute('position',new T.BufferAttribute(xyz,3))
  g.setAttribute('phase',new T.BufferAttribute(phase,4))
  return cloud(g,u,fireflyMotion,'动物世界 · 林海流萤')
}
