import * as T from './lib/three.module.min.js'
import {tower,towers,apron,deck} from './layout.js'
import {particleBank} from './particle-bank.js'

// A separate, shallow laser plane below the moving heads. The other bank
// starts on the four outer towers and fans upwards into the open sky.
const shaft=`
  attribute vec4 nozzle,impulse,seed;
  uniform float media,pixel,laser;
  uniform vec4 openBeat,liveCue,overture,openDrum;
  varying vec3 rgb;
  varying vec2 st;
  void main(){
    float along=position.y+.5;
    float n=seed.x;
    float phase=openBeat.x*.785398;
    float sweep=sin(phase+seed.y);
    vec3 ray;
    #ifdef SKY
      float flare=smoothstep(321.78,322.75,media)*(1.-smoothstep(324.8,326.,media));
      float focus=smoothstep(317.,321.73,media)*(1.-flare);
      float radius=mix(19.,2.5,focus)+flare*12.-openDrum.x*7.*(1.-focus);
      float a=seed.y+n*(1.04+.52*flare)+.35*sweep;
      vec3 target=vec3(cos(a)*radius,52.+7.*abs(n)+4.*sweep,sin(a)*radius);
      ray=(target-nozzle.xyz)*1.39;
      float runner=pow(.5+.5*cos(6.28*n-phase*2.),3.);
      rgb=mix(vec3(.21,.48,1.),vec3(1.,.83,.42),max(overture.w,1.-liveCue.y));
      rgb=mix(rgb,vec3(1.,.125,.036),liveCue.x);
      float relay=pow(.5+.5*cos(n*6.28+seed.y*2.-openDrum.w*1.57),3.);
      rgb*=openBeat.z*(.051+.29*runner+.17*flare+.085*liveCue.w+
          .18*openDrum.x+relay*(.59*openDrum.y+.51*openDrum.z));
    #else
      float flick=pow(.5+.5*cos(n*9.425-openDrum.w*1.57+seed.y),4.);
      float a=n*(.72+.25*overture.z+.16*sweep+.19*openDrum.x)+.32*sweep;
      ray=vec3(impulse.x*cos(a)+impulse.z*sin(a),.039+.092*abs(n)+.026*sweep+.081*openDrum.x,
               impulse.z*cos(a)-impulse.x*sin(a))*impulse.w;
      float run=pow(.5+.5*cos(n*8.+phase*3.),3.);
      rgb=mix(vec3(.25,.41,1.),vec3(1.,.009,.026),liveCue.x)*
          laser*(.12+.47*run+.57*openDrum.x+.51*overture.z+
             (1.69*openDrum.y+3.32*openDrum.z)*flick);
    #endif
    vec3 p=nozzle.xyz+ray*along;
    vec3 side=normalize(cross(cameraPosition-nozzle.xyz,ray)+vec3(.00001));
    vec4 view=viewMatrix*vec4(p,1.);
    float scale=max(.0,-view.z)/(pixel*.5*projectionMatrix[1][1]);
    float width=.038+.12*along;
    #ifdef SKY
      width=.31+1.47*along;
    #endif
    float footprint=max(width,scale*2.52);
    rgb*=min(1.,width/footprint)*smoothstep(2.,12.,-view.z);
    st=vec2(position.x*2.,along);
    gl_Position=projectionMatrix*viewMatrix*vec4(p+side*position.x*footprint,1.);
  }`
const scatter=`
  varying vec3 rgb;
  varying vec2 st;
  void main(){
    float d=st.x*st.x;
    float profile=exp(-d*8.)+.18*exp(-d*2.6);
    float air=1.-smoothstep(.46,1.,st.y);
    gl_FragColor=vec4(rgb*profile*air,1.);
  }`

// Points travel on opposite helices. A moving row of peaks grows out of the
// inner spiral, then the whole structure breaks up into wind-blown embers.
const coronet=`
  uniform float media,pixel;
  uniform vec4 openBeat,liveCue,overture,openDrum;
  varying vec3 rgb;
  void main(){
    float k=position.x,depth=position.y,salt=position.z;
    float ring=step(.64,depth);
    float spin=media*(.43-.78*ring);
    float a=k*6.2831853+spin;
    float tooth=pow(.5+.5*cos(a*8.-spin*2.),2.);
    float burst=1.-smoothstep(.0,1.,openBeat.z);
    float peak=overture.z+.74*overture.w;
    float height=44.+(5.+6.*peak+3.6*openDrum.x)*tooth*(1.-ring)+ring*(1.4+2.3*sin(a*4.+spin));
    float radius=22.+5.*ring+4.*tooth+peak*5.+burst*(salt*33.-10.)+openDrum.x*ring*3.;
    vec3 p=vec3(cos(a)*radius,height+burst*(depth-.56)*36.,sin(a)*radius);
    p+=vec3(sin(512.*salt),cos(32.*salt),sin(61.*salt))*(.41+4.*pow(depth,6.));
    vec4 mv=viewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*mv;
    float scale=pixel*.5*projectionMatrix[1][1]/max(.1,-mv.z);
    float glint=pow(.5+.5*cos(salt*86.+media*5.4),6.);
    float size=(.27+.48*glint+.25*tooth+.16*peak)*scale;
    gl_PointSize=clamp(size,1.48,13.);
    rgb=mix(vec3(1.,.39,.059),vec3(1.,.94,.66),salt);
    rgb=mix(rgb,vec3(.32,.64,1.),ring*liveCue.y);
    float accent=pow(.5+.5*cos(a*4.-openDrum.w*1.57),4.);
    rgb*=openBeat.z*(.41+2.*glint+.55*peak+.48*openDrum.x+accent*openDrum.z*2.)
      *min(1.,size/1.48)*smoothstep(2.,12.,-mv.z);
  }`

// Four mirrored pairs, each with nine filaments. The leading edge crosses
// the tower tops, then breaks up on the far side of the audience. One
// position per particle is enough to reproduce both the flight and its wake.
const plume=`
  uniform float media,pixel,wings;
  varying vec3 rgb;
  void main(){
    float k=position.x, salt=position.y, side=position.z;
    float a=floor(side)*1.57079633;
    float hand=sign(fract(side)-.5);
    float feather=mod(floor(k*1800.),9.)*.125;
    float seed=fract(salt*73.21);
    float age=media-343.52-.76*feather;
    float p=(age-2.65*k)*(.324+.026*salt);
    if(p<.0||p>1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
    float arc=4.*p*(1.-p);
    float split=smoothstep(.56,1.,p);
    float shortFace=mod(floor(side),2.);
    float reach=mix(94.,54.,shortFace);
    float sideways=4.+p*(reach-4.)+3.*arc*sin(p*6.+feather*2.);
    float height=12.5+(13.5+14.*feather)*arc+2.7*sin(9.*p+feather)*arc;
    float distance=mix(${deck.depth/2+1}.,${deck.width/2+1}.,shortFace)+
        p*p*mix(31.,62.,shortFace)+p*(11.-7.*feather);
    vec3 pos=vec3(hand*sideways,height,distance);
    pos+=vec3(cos(salt*39.),sin(salt*43.),cos(salt*13.))*(.23+1.5*seed*seed+split*9.);
    pos.y-=split*(2.+7.*seed);
    pos.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*pos.xz;
    vec4 mv=viewMatrix*vec4(pos,1.);
    gl_Position=projectionMatrix*mv;
    float flicker=pow(.5+.5*sin(86.*salt+media*8.),5.);
    float tip=exp(-k*8.);
    float scale=pixel*.5*projectionMatrix[1][1]/max(.1,-mv.z);
    float size=(.18+.34*flicker+.16*tip+.11*split)*scale;
    gl_PointSize=clamp(size,1.5,10.);
    rgb=mix(vec3(1.,.26,.018),vec3(1.,.94,.56),.46*feather+.54*flicker);
    rgb*=wings*(.72+1.6*flicker+1.9*tip)*min(1.,size/1.5)*smoothstep(3.,12.,-mv.z)
      *(1.-smoothstep(.74,1.,k))*(1.-smoothstep(.86,1.,p));
  }`

function motes(group,name,positions,uniforms,vertexShader){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  const points=new T.Points(geo,new T.ShaderMaterial({uniforms,transparent:true,
    blending:T.AdditiveBlending,depthWrite:false,vertexShader,fragmentShader:`
      varying vec3 rgb;
      void main(){
        vec2 p=gl_PointCoord-.5;
        gl_FragColor=vec4(rgb*exp(-dot(p,p)*19.),1.);
      }`}))
  points.name=name
  points.layers.set(1)
  points.frustumCulled=false
  points.renderOrder=4
  group.add(points)
  return points
}

export function openingEffects(scene,u){
  const group=new T.Group()
  scene.add(group)
  const laser={value:0}
  for(const sky of [false,true]){
    const origins=[],force=[],seeds=[]
    function site(x,y,z,nx,nz,count){
      for(let i=-count;i<=count;i++){
        origins.push(x,y,z,0)
        force.push(nx,0,nz,94)
        seeds.push(i/count,Math.atan2(z,x),0,0)
      }
    }
    if(sky){
      for(const {x,z} of towers)site(x,tower.base+tower.height+.61,z,0,0,5)
    }else for(const s of [-1,1]){
      for(const x of [-28,0,28])site(x,apron.y+.55,s*26.52,0,s,6)
      site(s*46.55,apron.y+.55,0,s,0,6)
    }
    particleBank(group,{...u,laser},{name:sky?'四塔天光':'台沿激光',type:sky?'sky':'laser',
      glow:true,segments:3,defines:sky?{SKY:1}:{},vertexShader:shaft,fragmentShader:scatter},origins,force,seeds)
  }
  const points=[]
  for(let i=0;i<3800;i++)points.push(i/3800,(i*.618033989)%1,(i*.372841)%1)
  const stars=motes(group,'空中金冠',points,u,coronet)
  const wings={value:0},feathers=[]
  for(let edge=0;edge<8;edge++)for(let i=0;i<1800;i++){
    feathers.push((i+.5)/1800,(i*.618033989+edge*.7521)%1,(edge+.5)/2)
  }
  const trails=motes(group,'金翼掠场',feathers,{...u,wings},plume)
  return e=>{
    laser.value=e?.laser??0
    wings.value=e?.wings??0
    trails.visible=wings.value>.001
    group.visible=!!e&&(e.crown>.001||laser.value>.001||trails.visible)
    group.children[0].visible=laser.value>.001
    stars.visible=group.children[1].visible=e?.crown>.001
  }
}
