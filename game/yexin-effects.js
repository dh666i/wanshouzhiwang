import * as T from './lib/three.module.min.js'
import {apron} from './layout.js'
import {particleBank} from './particle-bank.js'

// Offset in seconds from the two low flashes. The side bank lights first,
// then the long edge fires nearly together. The finale runs centre out.
export const ports=[-1,1].flatMap(sign=>[
  ...[-36,-28,-20,-12,-4,4,12,20,28,36].map(x=>
    [x,sign*25.24,.37+.096*(x+36)/72,.31+.074*(Math.abs(x)-4)/8]),
  ...[-17,-6,6,17].map(z=>[sign*45.21,z,sign<0?.09:.49,.68+.18*(17-Math.abs(z))/11])
])
const header=`
  attribute vec4 nozzle,impulse,seed;
  uniform float age,second,media,pixel;
  uniform vec4 liveCue,yx;
  varying vec2 uv0;
  varying vec3 radiance;
  void hide(){gl_Position=vec4(2.,2.,2.,1.);}
`
const spark=header+`
  void main(){
    float dt=age-mix(nozzle.w,impulse.w,second);
    float side=step(40.,abs(nozzle.x));
    float life=.21+.45*seed.z+.08*side;
    if(dt<0.||dt>life){hide();return;}
    float tail=.5-position.y;
    float t=max(0.,dt-(.013+.033*seed.y)*tail);
    float k=1.-exp(-4.3*t);
    vec3 p=nozzle.xyz+impulse.xyz*vec3(.8*t,k,.8*t);
    p.y-=5.2*t*t;
    vec4 mv=viewMatrix*vec4(p,1.);
    vec3 vel=mat3(viewMatrix)*(impulse.xyz*vec3(.8,4.3*(1.-k),.8)-vec3(0.,10.4*t,0.));
    vec2 dir=vel.xy-vel.z*mv.xy/min(-.1,mv.z);
    float width=.017+min(.09,-mv.z/(pixel*.5*projectionMatrix[1][1]));
    mv.xy+=vec2(-dir.y,dir.x)/max(.0001,length(dir))*position.x*width*(1.-.65*tail);
    float fresh=1.-smoothstep(.015,life,dt);
    float hot=.71+.29*sin(81.*dt+seed.w*137.);
    radiance=mix(vec3(1.,.24,.015),vec3(1.,.89,.61),fresh)*
      (hot*fresh*(.33+3.8*fresh)*(1.-tail*tail));
    gl_Position=projectionMatrix*mv;
  }`
const flare=header+`
  void main(){
    float dt=age-mix(nozzle.w,impulse.w,second);
    // Little reflections along the stage lip precede the full-height jets.
    // The first scattered glints land away from the main centre-out run.
    float x=nozzle.x;
    float early=second>.5 ? (x==20.?-.58:x==36.?-.23:.042+.137*seed.y)
                          : (abs(x)>40.?(x<0.?0.:.32):x==20.?-.165:.105+.15*(x+36.)/72.);
    float pre=age-early;
    if((dt<0.&&pre<0.)||dt>1.){hide();return;}
    if(dt<0.){
      float flutter=.82+.18*sin(41.*age+seed.x*9.);
      float heat=(.64+.36*exp(-pre*17.))*flutter;
      vec4 low=viewMatrix*vec4(nozzle.xyz+vec3(0.,.19+.085*heat,0.),1.);
      low.xy+=position.xy*vec2(2.4,3.55)*(.8+heat*.42);
      uv0=position.xy*2.;
      radiance=vec3(4.7,2.29,.58)*heat;
      gl_Position=projectionMatrix*low;
      return;
    }
    float flash=exp(-dt*8.);
    float hot=1.-smoothstep(.33,.82,dt);
    vec4 mv=viewMatrix*vec4(nozzle.xyz+vec3(0.,.68,0.),1.);
    mv.xy+=position.xy*(6.2+18.*flash);
    uv0=position.xy*2.;
    radiance=vec3(1.,.78,.41)*(hot*1.19+flash*7.2);
    gl_Position=projectionMatrix*mv;
  }`
const halo=`
  varying vec2 uv0;
  varying vec3 radiance;
  void main(){
    float r=length(uv0);
    gl_FragColor=vec4(radiance*(exp(-r*8.)+.042*exp(-r*3.))*(1.-smoothstep(.7,1.,r)),1.);
  }`
const vapour=header+`
  varying vec2 noiseUV;
  void main(){
    float dt=age-mix(nozzle.w,impulse.w,second);
    float life=3.2+3.31*seed.x;
    if(dt<0.||dt>=life){hide();return;}
    float f=dt/life;
    float jet=1.-exp(-3.85*dt);
    vec3 p=nozzle.xyz+impulse.xyz*jet;
    p+=vec3(1.31*dt+jet*.62*sin(2.13*dt+seed.z*8.),dt*(.43+.58*seed.z),.41*dt);
    float width=.38+jet*(.86+1.26*seed.w)+f*3.78;
    #ifdef HOT
      // Backlit smoke spills outwards across the front rows after ignition.
      vec2 wind=abs(nozzle.x)>40.?vec2(sign(nozzle.x),0.):vec2(0.,sign(nozzle.z));
      p.xz+=wind*(.9+2.7*seed.z)*min(2.,dt);
      width+=jet*(3.7+6.1*seed.y);
    #endif
    vec4 mv=viewMatrix*vec4(p,1.);
    mv.xy+=position.xy*width*vec2(1.,1.+.89*(1.-jet));
    uv0=position.xy*2.;
    noiseUV=seed.xy+vec2(.061*dt,-.073*dt);
    float core=1.-smoothstep(.3,1.58,dt);
    vec3 c=mix(vec3(.27,.054,.047),vec3(.83,.87,1.),.37+.63*liveCue.y);
    c=mix(c,vec3(.99,.97,.93),min(1.,yx.z+liveCue.w));
    float dim=(.028+.047*core+.049*yx.z+.025*liveCue.w)*(1.-smoothstep(.03,.99,f));
    #ifdef HOT
      c=mix(vec3(.51,.22,.13),vec3(1.,.89,.57),core);
      dim*=.105+1.22*yx.y+.86*liveCue.w;
    #else
      // Only the core of the airborne column catches the crossing light.
      dim*=mix(.39,.72,liveCue.y)*(.75+.25*sin(nozzle.x+nozzle.z*.73));
    #endif
    radiance=c*dim*smoothstep(0.,.085,dt);
    gl_Position=projectionMatrix*mv;
  }`
// The hot fountains illuminate haze already hanging over the front rows.
// This is separate from the rising smoke: the reflection fades with ignition.
const spill=header+`
  varying vec2 noiseUV;
  void main(){
    float dt=age-mix(nozzle.w,impulse.w,second);
    if(dt<-.08||dt>1.28){hide();return;}
    vec2 outwards=abs(nozzle.x)>40.?vec2(sign(nozzle.x),0.):vec2(0.,sign(nozzle.z));
    vec2 along=vec2(outwards.y,-outwards.x);
    vec3 p=nozzle.xyz;
    p.xz+=outwards*(2.+seed.x*15.+1.65*dt)+along*(seed.y-.5)*7.;
    p.y+=2.8*seed.z-.9+.56*dt;
    vec4 mv=viewMatrix*vec4(p,1.);
    if(mv.z>=-3.){hide();return;}
    float gain=smoothstep(-.08,.04,dt)*(1.-smoothstep(.13,1.28,dt));
    float flash=exp(-7.*max(0.,dt));
    // Do not whiten a seat camera passing through a sheet of haze.
    gain*=smoothstep(3.,15.,-mv.z)*(.35+.65*seed.z);
    // Keep the near-camera fill cost bounded, even at telephoto zoom.
    float width=min(12.+9.*seed.w,-1.55*mv.z/projectionMatrix[1][1]);
    mv.xy+=position.xy*vec2(1.,.52)*width;
    uv0=position.xy*2.;
    noiseUV=seed.zw+dt*vec2(.049,-.016);
    radiance=vec3(1.,.84,.5)*gain*(.008+yx.y*(.1+.26*flash+.145*liveCue.w))*(1.-.28*second);
    gl_Position=projectionMatrix*mv;
  }`
const cloud=`
  varying vec2 uv0,noiseUV;
  uniform sampler2D mist;
  varying vec3 radiance;
  void main(){
    float d=dot(uv0,uv0);
    if(d>1.)discard;
    float n=texture2D(mist,noiseUV+uv0*.38).r;
    float fine=texture2D(mist,uv0*.76-noiseUV*.51).r;
    float edge=smoothstep(.23,.82,.68*n+.32*fine)*(1.-d)*(1.-d);
    gl_FragColor=vec4(radiance*edge,1.);
  }`
const fan=header+`
  void main(){
    float u=position.y+.5;
    float line=seed.x;
    float shift=sin(media*1.98+nozzle.x*.17);
    float yaw=line*(.4+.17*yx.x)+.14*shift;
    float c=cos(yaw),s=sin(yaw);
    vec3 dir=normalize(vec3(c*impulse.x+s*impulse.z,.025+.063*seed.y+.023*shift,c*impulse.z-s*impulse.x));
    vec3 p=nozzle.xyz;
    vec3 edge=normalize(cross(cameraPosition-p,dir)+vec3(.0001));
    p+=dir*u*impulse.w+edge*position.x*(.076+.29*u);
    float group=smoothstep(.03,.43,cos(3.2*line+media*2.4+nozzle.x));
    float blue=max(liveCue.y,yx.x);
    radiance=mix(vec3(1.,.038,.004),vec3(.46,.57,1.),blue)*
      (.103+.64*yx.x)*(1.-.73*yx.y)*(.35+.65*group)*(.37+.33*seed.z);
    uv0=vec2(position.x*2.,u);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`
const shafts=`
  varying vec2 uv0;
  varying vec3 radiance;
  void main(){
    gl_FragColor=vec4(radiance*exp(-4.*uv0.x*uv0.x)*(1.-smoothstep(.43,1.,uv0.y)),1.);
  }`

export function yexinEffects(scene,u){
  const group=new T.Group()
  group.name='野心 · 台沿'
  scene.add(group)
  const age={value:0},smokeAge={value:0},second={value:0}
  let state=376
  const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const bank=(type,stop,vertexShader,fragmentShader,count)=>{
    const origins=[],force=[],seeds=[]
    const cold=type==='plumes',hot=type==='afterglow',laser=type==='laser'
    const sites=laser?[-1,1].flatMap(side=>[-29,-13,0,13,29].map(x=>[x,side*25.62,0,0])):ports
    for(const [x,z,a,b] of sites)for(let i=0;i<count;i++){
      const r=random(),h=random(),j=random(),k=random(),angle=r*2*Math.PI
      // At each end a few fine trails are still visible after the centre
      // goes dark. Keep the initial emission dense, then let the ends taper.
      const trail=Math.abs(x)>40?.43*Math.pow(k,5):0
      const delay=cold?1.46*j:hot?.64*j:type==='spark'?.454*k+trail:0
      origins.push(x,apron.y+.16,z,delay+(cold?0:a))
      if(laser)force.push(0,0,Math.sign(z),46+17*r)
      else if(cold||hot){
        const kick=cold?1:1.34
        force.push((r-.5)*1.16*kick+1.35*h,.48+(cold?4.39:3.59)*h,(k-.5)*1.17*kick,delay+b)
      }else force.push(Math.cos(angle)*j*1.72,3.12+7.2*h,Math.sin(angle)*j*1.72,b+delay)
      seeds.push(laser?i*2/(count-1)-1:r,h,j,k)
    }
    particleBank(group,{...u,age:cold?smokeAge:age,second:cold?{value:0}:second},
      {name:'野心 · '+type,type,start:0,stop,glow:true,segments:type==='spark'?2:1,
        vertexShader,fragmentShader,defines:hot?{HOT:1}:{}},origins,force,seeds)
  }
  bank('spark',2.49,spark,'varying vec3 radiance;void main(){gl_FragColor=vec4(radiance,1.);}',530)
  bank('flare',1.88,flare,halo,1)
  bank('plumes',8,vapour,cloud,62)
  bank('afterglow',8.06,vapour,cloud,21)
  bank('laser',Infinity,fan,shafts,15)
  bank('spill',2.14,spill,cloud,4)
  function set(e){
    group.visible=!!e?.yexin
    if(!group.visible)return
    age.value=e.sparkAge
    smokeAge.value=e.smokeAge
    second.value=+e.second
    for(const mesh of group.children){
      const {type,stop}=mesh.userData
      const t=type==='plumes'?e.smokeAge:e.sparkAge
      const start=type==='flare'?(e.second?-.58:-.165):0
      mesh.visible=type==='laser'?e.dark<.98&&e.glow+e.laser>.05:t>=start&&t<stop&&e.dark<.999
    }
  }
  return {set,group}
}
