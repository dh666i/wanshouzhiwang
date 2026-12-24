import * as T from './lib/three.module.min.js'
import {apron,deck,perimeter,terrace,standPoint} from './layout.js'
import {particleBank,cueBanks} from './particle-bank.js'
import {casts,flightAt} from './luo-cues.js'
import {releaseAt} from './luo-flight.js'

const pre=`
  uniform float media,pixel,lift,fxOffset;
  uniform vec4 luoLight;
  attribute vec4 nozzle,impulse,seed;
  varying vec3 rgb;
  void hide(){gl_Position=vec4(2.,2.,2.,1.);}
  float pixelSize(vec4 mv){return clamp(-2.*mv.z/(pixel*projectionMatrix[1][1]),.001,.17);}
`
const solid='varying vec3 rgb;void main(){gl_FragColor=vec4(rgb,1.);}'
const garden=pre+`
  void main(){
    float age=media+fxOffset-nozzle.w;
    if(age<0.){hide();return;}
    float a=seed.x,b=seed.y,c=seed.z,d=seed.w;
    float speed=1.16+.83*c;
    #ifdef STRIP
      speed+=.54;
    #endif
    // Solve the end of the drag-limited descent once, so settled petals
    // no longer creep or flutter after a seek. The insert follows the lift.
    float base=${deck.y};
    #ifdef STANDS
      base=impulse.w;
    #endif
    float fallTime=(nozzle.y+impulse.y-base)/speed+.35;
    float t=min(age,fallTime);
    float drag=1.-exp(-2.86*t);
    float phase=a*6.2831853+t*(3.2+3.78*d);
    float air=1.-smoothstep(fallTime-.6,fallTime,t);
    vec3 p=nozzle.xyz+impulse.xyz*drag;
    p.y-=speed*(t-.35*drag);
    p.xz+=drag*(vec2(.23,-.16)*t+vec2(sin(phase*.72),cos(phase*.47))*(.28+.78*b));
    #ifndef STANDS
      float insert=1.-step(${deck.half},max(abs(p.x),abs(p.z)));
      base+=insert*lift*${deck.travel};
    #endif
    float roll=1.570796+air*1.43*sin(phase),turn=phase*.76;
    vec3 U=vec3(cos(turn),0.,sin(turn));
    vec3 V=vec3(-sin(turn)*sin(roll),cos(roll),cos(turn)*sin(roll));
    p.y=max(base+.009+.012*a,p.y+.21*drag*air*sin(phase));
    vec4 mv=viewMatrix*vec4(p,1.);
    float vis=smoothstep(.65,3.,-mv.z)*(1.-smoothstep(279.,284.,media));
    #ifdef STRIP
      vis*=smoothstep(1.55,3.5,-mv.z/projectionMatrix[1][1]);
    #endif
    #if defined(STANDS) || defined(STRIP)
      vis*=1.-smoothstep(fallTime-.93,fallTime+.14,age);
    #endif
    if(vis<.001){hide();return;}
    float width=(.042+.056*b+pixelSize(mv)*.49*air)*vis;
    float u=.5-position.y;
    #ifdef STRIP
      float curl=phase+u*(4.+5.5*c);
      p.y=max(base+.018,p.y-u*drag*(.68+1.28*d));
      p.xz+=.5*drag*u*vec2(sin(curl),cos(curl))+.62*u*U.xz;
      p+=position.x*width*.82*vec3(cos(curl),.2,sin(curl));
      roll=curl;
    #else
      vec2 leaf=position.xy;
      #ifdef STANDS
        leaf.x*=.76;
      #else
        leaf.x*=.09+pow(max(0.,sin(3.141593*u)),.49)*(1.24-.62*u);
        leaf.y+=.17*leaf.x*leaf.x;
      #endif
      p+=width*(leaf.x*U+1.26*leaf.y*V+.62*leaf.x*leaf.x*cross(U,V)*air);
    #endif
    float glint=pow(abs(sin(turn)*cos(roll)),6.);
    vec3 dye=mix(vec3(.73,.018,.015),vec3(.98,.23,.31),step(.36,d));
    if(d>.69)dye=vec3(1.,.45,.061);
    if(d>.82)dye=vec3(1.,.68,.59);
    #ifdef STRIP
      dye=mix(vec3(.78,.011,.009),vec3(.9,.42,.041),step(.5,d));
    #endif
    #ifdef STANDS
      dye=mix(vec3(.94,.096,.105),vec3(1.,.78,.76),d);
    #endif
    rgb=vis*(dye*(.46+.18*sin(phase)+.18*luoLight.x*air)+glint*vec3(.69,.48,.3))*mix(.32,1.,air);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`
const fountain=pre+`
  void main(){
    float age=media-nozzle.w,life=.39+.61*seed.x;
    if(age<0.||age>=life){hide();return;}
    float tail=.5-position.y;
    float t=max(0.,age-(.025+.038*seed.y)*tail);
    float drag=1.-exp(-4.3*t);
    vec3 p=nozzle.xyz+impulse.xyz*drag-vec3(0.,5.65*t*t,0.);
    vec4 mv=viewMatrix*vec4(p,1.);
    vec3 d=mat3(viewMatrix)*(impulse.xyz*4.3*(1.-drag)-vec3(0.,11.3*t,0.));
    vec2 axis=d.xy-d.z*mv.xy/min(-.01,mv.z);
    mv.xy+=vec2(-axis.y,axis.x)/max(.001,length(axis))*position.x*(.021+pixelSize(mv)*.81)*(1.-.77*tail);
    float light=(1.-smoothstep(.18,life,age))*(.55+.45*cos(t*37.+seed.z*6.));
    rgb=mix(vec3(1.,.25,.006),vec3(1.,.83,.41),exp(-3.15*t))*light*(1.-tail*tail)*impulse.w;
    gl_Position=projectionMatrix*mv;
  }`
const smoke=pre+`
  varying vec3 coord;
  void main(){
    float age=media+fxOffset-nozzle.w;
    if(age<0.||age>7.){hide();return;}
    float puff=1.-exp(-age*3.);
    vec3 p=nozzle.xyz+impulse.xyz*puff+vec3(.45,.52,-.16)*age;
    vec4 mv=viewMatrix*vec4(p,1.);
    mv.xy+=position.xy*vec2(1.,1.32)*(.12+age*1.3+puff*3.);
    coord=vec3(position.xy,age+seed.x*9.);
    rgb=vec3(.98,.74,.52)*(.27+.36*exp(-2.*age))*(1.-smoothstep(.12,6.6,age))*smoothstep(2.,9.,-mv.z);
    gl_Position=projectionMatrix*mv;
  }`
const fog=`
  uniform sampler2D mist;
  varying vec3 coord,rgb;
  void main(){
    vec2 st=coord.xy;
    float n=texture2D(mist,st*.7-coord.z*vec2(.077,.14)).r;
    n*=texture2D(mist,st*2.1+coord.z*vec2(.06,-.092)).r;
    gl_FragColor=vec4(rgb*n*pow(max(0.,1.-4.*dot(st,st)),2.),1.);
  }`
// Five rays at each of four facing pairs. Cross beneath the LED, keeping
// all rays in world space and subject to the ordinary depth buffer.
const fan=pre+`
  varying vec2 uvBeam;
  void main(){
    vec3 origin=nozzle.xyz;
    float base=impulse.x*.128+.39*sin(.96*media+nozzle.w)+impulse.z*.32;
    vec3 end=vec3(origin.x*-1.+base*31.,8.6+impulse.x*.78+1.71*cos(.8*media+nozzle.w),-origin.z*.93);
    vec3 dir=normalize(end-origin);
    vec3 edge=normalize(cross(dir,cameraPosition-origin)+vec3(.0001));
    float k=position.y+.5;
    vec3 p=mix(origin,end,k);
    vec4 mv=viewMatrix*vec4(p,1.);
    p+=edge*position.x*(.023+.041*k+1.29*pixelSize(mv));
    float white=step(201.,media);
    float wideLens=smoothstep(.12,.29,1./projectionMatrix[1][1]);
    float lit=mix(.08,1.,step(.36,.5+.5*sin(media*2.37+nozzle.w*4.)));
    rgb=mix(vec3(1.,.14,.011),vec3(1.,.86,.74),white)*luoLight.w*(.24+.26*seed.x)*lit*mix(.22,1.,wideLens);
    uvBeam=vec2(position.x*2.,k);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`
const shaft=`
  varying vec2 uvBeam;varying vec3 rgb;
  void main(){
    float r=uvBeam.x*uvBeam.x;
    gl_FragColor=vec4(rgb*(exp(-8.*r)+.25*exp(-2.*r))*(1.-smoothstep(.64,1.,uvBeam.y)),1.);
  }`

export function luoEffects(root,u){
  const group=new T.Group()
  group.name='洛城 · 飞花'
  root.add(group)
  let seed=61948
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  function batch(type,start,stop,vertexShader,emit,fragmentShader=solid,segments=1,defines={}){
    const bases=[],push=[],noise=[]
    emit((x,y,z,t,vx,vy,vz,k=1)=>{
      bases.push(x,y,z,t);push.push(vx,vy,vz,k);noise.push(rand(),rand(),rand(),rand())
    })
    particleBank(group,u,{type,name:'洛城 · '+type,start,stop,segments,glow:vertexShader!==garden,
      vertexShader,fragmentShader,defines},bases,push,noise)
    if(type==='手抛花瓣')group.children.at(-1).layers.enable(2)
  }
  batch('手抛花瓣',casts[0],284,garden,put=>{
    for(const id of [0,1])for(const at of casts){
      const t=at+id*.43,left=flightAt(t-.2,id),right=flightAt(t+.2,id)
      const n=at<194?112:186
      for(let j=0;j<12;j++){
        const s=t+j*.025,p=releaseAt(s,id)
        for(let i=j;i<n;i+=12){
          const a=rand()*6.283,r=Math.sqrt(rand())*2.36
          put(p.x,p.y,p.z,s,r*Math.cos(a)+right.x-left.x,.26+rand()*1.27,r*Math.sin(a)+right.z-left.z)
        }
      }
    }
  },solid,5)
  const edges=perimeter(apron,16,1.38)
  const events=[103.32,119.86,174.44,194.84,196.14,198.58,201.54,204.98]
  batch('台沿金星',103.32,207,fountain,put=>{
    for(const [j,t] of events.entries())for(const [i,[x,z,nx,nz]] of edges.entries()){
      if((i+j)%2&&j!==3)continue
      const hot=j===3||j===0
      for(let k=0;k<(hot?215:129);k++){
        const size=hot?1:.76
        put(x,apron.y+.15,z,t+rand()*.42,(nx*.59+3.5*(rand()-.5))*size,(2.4+4.47*rand())*size,
          (nz*.59+3.5*(rand()-.5))*size,1.67+rand()*2.62)
      }
    }
  })
  batch('余烟',103.32,213,smoke,put=>{
    for(const [j,t] of events.entries())for(const [i,[x,z]] of edges.entries()){
      if((i+j)%2&&j!==3)continue
      for(let k=0;k<4;k++)put(x,deck.y+.25,z,t+rand()*.32,rand()-.5,rand()*3.2,rand()-.5)
    }
  },fog)
  batch('红金彩带',103.32,262,garden,put=>{
    for(const t of [103.32,119.86,174.44,194.84,198.58,226.7,238.5,243.42])
      for(const [x,z,nx,nz] of edges)for(let i=0;i<(t<194?9:18);i++){
        put(x,apron.y+.28,z,t+rand()*.84,nx*6+rand()*6-3,4+rand()*7,nz*6+rand()*6-3)
      }
  },solid,16,{STRIP:1})
  batch('台面落英',103.32,284,garden,put=>{
    for(const t of [103.32,119.86,158,174.44,194.84,205,213,222,238.5]){
      for(let i=0;i<1730;i++){
        const a=rand()*6.283,r=Math.sqrt(rand())
        put(24*r*Math.cos(a),deck.y+8+rand()*1.4,12*r*Math.sin(a),t+rand()*6,rand()*3-1.5,.3,rand()*3-1.5)
      }
    }
  },solid,4)
  batch('看台花雨',104.45,268,garden,put=>{
    for(const t of [104.45,174.44,194.84,209,223.28,238.5]){
      for(let i=0;i<(t<190?2600:6300);i++){
        const a=rand()*Math.PI*2,row=terrace(Math.floor(rand()*41))
        const r=rand()<.55?row.r:-rand()*31
        const y=r>0?row.y+1:1
        const [x,,z]=standPoint(a,r,y)
        put(x,y+8+rand()*7,z,t+rand()*9,rand()*5-2.5,.8,rand()*5-2.5,y)
      }
    }
  },solid,1,{STANDS:1})
  batch('交叉光',164,249,fan,put=>{
    for(const s of [-1,1])for(const x of [-22,-7,7,22])for(let i=-2;i<=2;i++)
      put(x,deck.y+.39,s*24.8,s+x*.08,i,0,s)
  },shaft)
  return t=>cueBanks(group,t)
}
