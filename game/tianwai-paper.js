import {apron,deck,perimeter} from './layout.js'
import {particleBank} from './particle-bank.js'
import {tianwaiMarks as marks,paperAge} from './tianwai.js'

const sparkDelay=paperAge(marks.sparks)
const fanDelay=paperAge(marks.fan)
// Two distinct heights in P33. Gaps on the long edge keep the jets out
// of the monitors and the moving heads. Counts are fits to the wide view.
export const paperSites=perimeter(apron,64,-6.8).map(([x,z,nx,nz])=>[x,.92,z,nx,nz])
export const sparkSites=[-1,1].flatMap(side=>[
  ...[-36,-22,-7,7,22,36].map(x=>[x,apron.y+.14,side*(apron.depth/2-1.43),0,side]),
  ...[-18,-6,6,18].map(z=>[side*(apron.width/2-1.43),apron.y+.14,z,side,0])
])
const header=`
  uniform vec4 twCue,twLight;
  uniform float pixel,lift,beamSlope;
  attribute vec4 nozzle,impulse,seed;
  varying vec3 tint;
  void hideVertex(){gl_Position=vec4(2.,2.,2.,1.);}
`
const solid='varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}'

// The fan is a single low source on the centre riser. Use the view-facing
// edge of each shaft, not a painted star on the camera or the floor.
const fan=header+`
  varying vec2 beam;
  void main(){
    vec3 src=nozzle.xyz+vec3(0.,${deck.travel}*lift,0.);
    float u=position.y+.5;
    vec3 dir=normalize(impulse.xyz);
    vec3 side=normalize(cross(cameraPosition-src,dir)+vec3(.0,.001,.0));
    float run=u*impulse.w;
    float width=.065+run*clamp(beamSlope,.025,.16)*1.24;
    vec3 p=src+dir*run+side*position.x*width*2.;
    float axis=abs(dot(normalize(cameraPosition-src),dir));
    tint=vec3(.76,1.,.89)*twCue.w*(.074+.22*pow(axis,8.))*(.81+.38*seed.z);
    beam=vec2(position.x*2.,u);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`
const shafts=`
  varying vec2 beam;
  varying vec3 tint;
  void main(){
    float x=beam.x*beam.x;
    float light=.61*exp(-x*19.)+.33*exp(-x*3.3);
    gl_FragColor=vec4(tint*light*exp(-2.*beam.y)*(1.-smoothstep(.53,1.,beam.y)),1.);
  }`

// One short discharge. Early hot grains leave long trails. The last,
// lighter embers hang above the nozzle and cool to orange as they fall.
const stars=header+`
  void main(){
    float age=twCue.x-nozzle.w;
    float life=.17+.41*seed.x;
    if(age<0.||age>=life){hideVertex();return;}
    float tail=.5-position.y;
    float t=max(0.,age-tail*(.017+.049*seed.w));
    float drag=9.8+2.8*seed.z;
    float k=1.-exp(-drag*t);
    float run=t/(1.+1.65*t);
    vec3 v=vec3(impulse.x,impulse.z,impulse.y);
    vec3 p=nozzle.xyz+v*vec3(run,k,run);
    p.y-=6.8*t*t;
    vec4 mv=viewMatrix*vec4(p,1.);
    vec3 d=mat3(viewMatrix)*(v*vec3(1.,(1.-k)*drag,1.)-vec3(0.,13.6*t,0.));
    vec2 tangent=d.xy-d.z*mv.xy/min(mv.z,-.1);
    vec2 side=vec2(-tangent.y,tangent.x)/max(.001,length(tangent));
    float pixelM=max(.0,-mv.z)/max(1.,.5*pixel*projectionMatrix[1][1]);
    mv.xy+=side*position.x*(.028+min(.14,1.17*pixelM))*(1.-.69*tail);
    float fresh=1.-smoothstep(.025,life*.86,age);
    float hot=.42+.58*pow(.5+.5*cos(98.*age+seed.w*12.),3.);
    float power=hot*(1.-smoothstep(.37*life,life,age))*(.29+fresh*3.8)*impulse.w;
    tint=mix(vec3(1.,.26,.036),vec3(1.,.70,.28),fresh)*power*(1.-tail*tail);
    gl_Position=projectionMatrix*mv;
  }`

// The high pressure core opens into a sheet, then the wind takes over.
// Short strips sample the same trajectory at successively earlier times.
const foil=header+`
  void main(){
    float age=twCue.x-nozzle.w;
    if(age<0.){hideVertex();return;}
    float a=seed.x,b=seed.y,c=seed.z,d=seed.w;
    float u=.5-position.y;
    float t=age;
    #ifdef STRIP
      t=max(0.,t-u*(.036+.098*b)*exp(-age*1.62));
    #endif
    float k=1.-exp(-(2.36+.85*a)*t);
    float drag=smoothstep(.08,2.48,t);
    float wave=6.283185*a+(2.24+3.58*d)*t;
    float wind=sin(.58*t+nozzle.x*.043+nozzle.z*.023);
    vec2 drift=vec2(.4,-.15)*t+vec2(wind,.74*wind)*min(2.1,t*.34);
    drift+=vec2(sin(wave*.74),cos(wave*.53+b))*(.24+min(1.52,t*.34));
    vec2 xz=nozzle.xz+impulse.xy*k*(.109+.891*drag)+drift*drag;
    float fall=.72+.76*c;
    #ifdef STRIP
      fall+=.46;
    #endif
    float y=nozzle.y+impulse.z*k-fall*max(0.,t-.49*k)+.23*sin(wave)*drag;
    vec3 p=vec3(xz.x,y,xz.y);
    float depth=-(viewMatrix*vec4(p,1.)).z;
    float mask=smoothstep(1.8,8.,depth)*smoothstep(.7,2.,y)*(1.-smoothstep(20.,26.,age));
    if(mask<.001){hideVertex();return;}
    float scale=clamp(depth/max(1.,pixel*projectionMatrix[1][1]*.5),.01,.19);
    float width=(.034+.042*d+scale*.48)*mask;
    float turn=wave*.87,roll=wave*1.56+.64*cos(wave);
    vec3 X=vec3(cos(turn),0.,sin(turn));
    vec3 Y=vec3(-sin(turn)*sin(roll),cos(roll),cos(turn)*sin(roll));
    #ifdef STRIP
      float curl=wave+.49*wind+u*(3.7+6.4*c);
      p.y-=u*drag*(.67+1.85*b);
      p.xz+=drag*u*(.24*vec2(cos(curl),sin(curl))+.49*X.xz);
      p+=position.x*width*vec3(cos(curl),.02,sin(curl));
      roll=curl;
    #else
      p+=width*(X*position.x+Y*position.y*(1.35+1.84*b));
    #endif
    float glint=pow(abs(cos(roll)*sin(turn)),8.);
    vec3 dye=mix(vec3(.013,.16,.72),vec3(.036,.8,1.),impulse.w);
    if(impulse.w>.94)dye=vec3(.66,.89,1.);
    tint=(dye*(.26+.19*cos(roll)+.16*twCue.z+.17*twLight.z)+vec3(.71,.92,1.)*glint*.68)*mask;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`

const plume=header+`
  varying vec3 vapour;
  void main(){
    float t=twCue.x-nozzle.w;
    float life=5.3+5.7*seed.x;
    if(t<0.||t>=life){hideVertex();return;}
    float hot=impulse.w;
    float k=1.-exp(-(3.52+2.75*hot)*t);
    float drift=smoothstep(.12,2.41,t);
    vec3 p=nozzle.xyz;
    p.y+=impulse.z*k+.47*t;
    p.xz+=impulse.xy*k*(.13+.87*drift)+vec2(.42*t,.71*sin(t+7.*seed.z))*drift;
    float radius=.52+k*(1.36+1.95*seed.w)+(.95+.83*seed.z)*t;
    vec4 mv=viewMatrix*vec4(p,1.);
    mv.xy+=position.xy*radius*vec2(1.,1.7);
    float light=(1.-smoothstep(.36,life,t))*smoothstep(.0,.057,t)*smoothstep(2.,14.,-mv.z);
    light*=.022+.031*seed.y+.18*(1.-smoothstep(.09,.78,t));
    tint=mix(vec3(.058,.58,1.),vec3(.58,.56,.52),hot)*light;
    tint+=vec3(1.,.63,.18)*twLight.z*hot*light*1.28;
    vapour=vec3(position.xy,seed.w*6.+t);
    gl_Position=projectionMatrix*mv;
  }`
const fog=`
  uniform sampler2D mist;
  varying vec3 vapour,tint;
  void main(){
    vec2 uv=vapour.xy;
    float n=texture2D(mist,uv*.72+vapour.z*vec2(.043,-.16)).r;
    n*=texture2D(mist,uv*1.63+vapour.z*vec2(-.07,.032)).r;
    gl_FragColor=vec4(tint*n*pow(max(.0,1.-4.*dot(uv,uv)),2.),1.);
  }`

export function tianwaiEffects(group,u){
  let state=335672
  const rand=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)
  function bank(type,sites,count,start,stop,vertexShader,fragmentShader,segments,emit){
    const origins=[],forces=[],seeds=[]
    for(const [i,[x,y,z,nx,nz]] of sites.entries()){
      for(let j=0;j<count;j++){
        const [lag,along,away,peak,mix]=emit(j,i)
        origins.push(x,y,z,start+lag)
        forces.push(nx*away+nz*along,nz*away-nx*along,peak,mix)
        seeds.push(rand(),rand(),rand(),rand())
      }
    }
    const strip=type==='ribbons'
    particleBank(group,u,{name:'Tianwai '+type,type,start,stop,glow:!strip&&type!=='paper',
      defines:strip?{STRIP:1}:{},segments,vertexShader,fragmentShader},origins,forces,seeds)
  }
  bank('fan',[[0,deck.y+.29,0,0,1]],52,fanDelay,.66,fan,shafts,10,j=>{
    const angle=j*Math.PI/26
    return [0,Math.sin(angle),.05+.14*rand(),Math.cos(angle),34+rand()*21]
  })
  for(const [type,n] of [['paper',928],['ribbons',21]]){
    bank(type,paperSites,n,0,27.6,foil,solid,type==='paper'?1:12,(j,i)=>{
      const h=rand()
      return [i%3*.007+rand()**1.76*1.24,(rand()-.5)*(7+10*h),rand()*(11+9*h)-.6,
        5.6+10.9*h,rand()]
    })
  }
  bank('sparks',sparkSites,274,sparkDelay,1.62,stars,solid,5,(j,i)=>{
    const lag=rand()**1.65*(.54+.19*(i%3)/2)
    return [lag+.006*(i%4),(rand()-.5)*9.7,(rand()-.5)*7.8,
      (5.3+5.8*rand())*(1-lag*.33),.34+.76*rand()]
  })
  for(const hot of [0,1]){
    bank(hot?'smoke':'blue',hot?sparkSites:paperSites,22,hot?sparkDelay:0,12.5,
      plume,fog,1,()=>[rand()**2*(hot?.74:1.19),(rand()-.5)*4,rand()*3,1+rand()*(hot?7:12),hot])
  }
}
