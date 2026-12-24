import * as T from './lib/three.module.min.js'
import {canopy} from './layout.js'

// Both scenes leave the illuminated roof readable on the way over it.
// Fade rays towards the inscription only when the effect is in front.
const shelter=`
  float transmittance(vec3 p){
    vec3 sight=p-cameraPosition;
    float gain=smoothstep(4.,34.,length(sight));
    if(sight.y>-.01)return gain;
    float h=(${canopy.height.toFixed(1)}-cameraPosition.y)/sight.y;
    vec2 roof=abs(cameraPosition.xz+h*sight.xz)-vec2(29.,15.);
    float edge=smoothstep(-4.,13.,max(roof.x,roof.y));
    return gain*mix(1.,mix(.014,1.,edge),smoothstep(.95,1.14,h));
  }
`

// The smoke in P20 follows the profile of the image on the raised wall.
// Offset the crest of each bank in depth. The two helically advected
// noise fields use a periodic world position and never seam at azimuth 0.
const flow=`
  uniform vec4 air,airWave;
  ${shelter}
  vec3 plume(float a,float v,float row,out vec4 info){
    float t=air.y-255.3;
    float wind=air.z;
    float swell=smoothstep(.41,.95,air.w);
    float shift=2.1*row;
    float lead=6.*a-.51*t+1.5*sin(3.*a-.31*t)+.93*row;
    float roll=.5+.5*sin(lead+.23*sin(3.*lead+v*4.8));
    float crest=.436*roll+.416*(.5+.5*cos(3.*a+.71*t-shift))+.148*(.5+.5*sin(15.*a-.9*t+row));
    float pulse=airWave.y*exp(-abs(airWave.x-.36-.24*row-.57*roll)*3.8);
    float curl=sin(lead-.33+5.*v);
    float fold=(1.-smoothstep(.14,.7,abs(v)))*curl;
    float r=48.+22.*row+23.*swell+9.*sin(4.*a-.47*t+shift);
    r+=v*(21.+25.*wind)+6.*sin(3.*a-.57*t)+8.4*wind*fold;
    float y=63.+4.9*row+6.*cos(3.*a+.6*t+row);
    y+=crest*(15.+30.*swell)+v*(45.+23.*wind)+5.6*fold+2.23*pulse;
    y+=2.9*sin(9.*a+3.*v+t*.4)+1.8*cos(16.*a-t+row);
    vec2 radial=vec2(sin(a),cos(a));
    vec3 p=vec3(radial.x*(r+20.),y,radial.y*r);
    float opening=smoothstep(.14*row,.14*row+6.,t);
    float show=transmittance(p)*smoothstep(43.,60.,y)*opening;
    show*=air.w*(1.-smoothstep(337.6,350.68,air.y));
    info=vec4(crest,pulse,show,fold);
    return p;
  }
`
const dunes=flow+`
  attribute float row;
  centroid varying vec4 layer;
  centroid varying vec4 mass;
  centroid varying vec3 sight;
  void main(){
    float a=uv.x*6.28318531,v=uv.y-.59;
    vec3 p=plume(a,v,row,mass);
    sight=p-cameraPosition;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    layer=vec4(sin(a),cos(a),v,row);
  }
`
const vapor=`
  uniform sampler2D mist;
  uniform vec4 air;
  centroid varying vec4 layer;
  centroid varying vec4 mass;
  centroid varying vec3 sight;
  void main(){
    float t=air.y-255.3;
    float v=layer.z,r=layer.w;
    float high=mass.x,pulse=mass.y;
    vec2 p=layer.xy;
    vec2 along=vec2(-p.y,p.x);
    vec2 breeze=vec2(sin(t*.084+r),cos(t*.073-r));
    vec2 uv=p*(.54+.19*r+.21*v)+.25*along*v+breeze*.54;
    float b=texture2D(mist,uv-.21*p*v).r;
    float q=texture2D(mist,1.82*uv+.61*along*b+.49*p*v-.14*breeze).g;
    float dust=texture2D(mist,4.26*uv+.29*p*q+1.8*p*v+.57*breeze).r;
    float fine=texture2D(mist,8.61*uv+.075*along*(q+b)+2.85*p*v+.021*t).r;
    float smoke=b*.31+q*.33+dust*.27+fine*.09;
    float crest=v-.46*(smoke-.47)-.084*(b-.47)-.087*mass.w;
    float band=exp(-abs(crest)*9.4);
    float foam=exp(-abs(crest-.03)*20.)*(.37+.8*q);
    float bank=exp(-abs(crest+.098)*5.3);
    float spray=smoothstep(.42,.72,smoke+.08*mass.x)*exp(-abs(crest-.14)*7.7);
    float drift=pow(max(.03,smoke*1.88),3.22);
    float grain=.5+.5*cos(86.*crest+6.*q+2.3*dust);
    float edge=smoothstep(-.59,-.35,v)*(1.-smoothstep(.19,.41,v));
    float lit=.47+.78*high+.42*pulse;
    vec3 low=mix(vec3(.56,.009,.006),vec3(1.,.13,.07),b);
    vec3 white=mix(vec3(1.,.29,.21),vec3(1.,.78,.84),clamp(.6*high+.46*q+.45*pulse,0.,1.));
    vec3 glow=(.23*bank+.16*band)*low;
    glow+=white*(.106*band+.23*foam+.21*spray)*(.77+.51*fine+.1*grain);
    // Edge-on, a fold can become a white blade a single pixel across.
    // Roll that energy into the overlapping wisps above the wave.
    vec3 axis=cross(dFdx(sight),dFdy(sight));
    float view=abs(dot(axis,sight))*inversesqrt(max(.0000001,dot(axis,axis)*dot(sight,sight)));
    float soft=.48+.52*smoothstep(.018,.32,view);
    gl_FragColor=vec4(glow,edge*mass.z*lit*drift*.61*soft);
  }
`
// Rolls of illuminated vapour break away from the same 3D crests.
// The zero-opacity ends of each life cycle let the show clock reverse.
function billows(u){
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  g.setIndex([0,1,2,0,2,3])
  const n=4*360,seeds=new Float32Array(4*n)
  for(let i=0;i<n;i++){
    const lane=i%4
    seeds.set([lane,(i*.61803399)%1,(i*.75487766+.48)%1,(i*.31783821+.74)%1],4*i)
  }
  g.setAttribute('wisp',new T.InstancedBufferAttribute(seeds,4))
  g.instanceCount=n
  const vertexShader=flow+`
    attribute vec4 wisp;
    centroid varying vec4 shape;
    centroid varying vec4 steam;
    void main(){
      float t=air.y-255.3;
      float life=fract(wisp.y+t*(.118+.057*wisp.w));
      float a=6.28318531*wisp.z+life*(.087+.047*air.z)+.031*sin(t*.33+wisp.x);
      float lift=.29*life-.126+.136*(wisp.w-.5);
      vec4 info;
      vec3 p=plume(a,lift,wisp.x,info);
      p.y+=life*life*(6.+9.*wisp.w);
      p.xz+=vec2(sin(a),cos(a))*(13.*(wisp.y-.5)+7.*life);
      vec4 eye=viewMatrix*vec4(p,1.);
      float rise=smoothstep(.0,.23,life)*(1.-smoothstep(.61,1.,life));
      float radius=(5.3+7.4*wisp.y)*(1.+.64*life);
      float weight=info.z*rise*smoothstep(radius*.67,radius*2.1,-eye.z);
      float phi=6.28*wisp.w+.38*t*(.32+wisp.y);
      vec2 q=mat2(cos(phi),sin(phi),-sin(phi),cos(phi))*position.xy;
      eye.xy+=position.xy*radius*vec2(1.23,1.);
      gl_Position=projectionMatrix*eye;
      shape=vec4(q,wisp.yz);
      steam=vec4(weight,info.xy,life);
    }`
  const fragmentShader=`
    uniform sampler2D mist;
    centroid varying vec4 shape;
    centroid varying vec4 steam;
    void main(){
      vec2 q=shape.xy;
      vec2 flow=shape.zw+vec2(.024,.039)*steam.w;
      float rolling=texture2D(mist,flow+.184*q).r;
      float fine=texture2D(mist,flow*4.13+.56*q+.094*rolling).g;
      float noise=.64*rolling+.36*fine;
      float d=dot(q,q);
      float cloud=exp(-2.36*d)*(1.-smoothstep(.39,.93,d+.53*(.5-noise)));
      float rim=smoothstep(.28,.8,noise)*(.6+.87*steam.y+.7*steam.z);
      vec3 colour=mix(vec3(.82,.041,.018),vec3(1.,.67,.69),smoothstep(.31,.87,noise+.17*steam.z));
      gl_FragColor=vec4(colour,.046*cloud*steam.x*rim);
    }`
  const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,vertexShader,fragmentShader,transparent:true,
    depthWrite:false,blending:T.AdditiveBlending}))
  m.layers.set(1);m.frustumCulled=false;m.renderOrder=4
  m.name='骆驼 · 烟峰余雾'
  return m
}
export function smokeRidge(u){
  const g=new T.InstancedBufferGeometry()
  const plane=new T.PlaneGeometry(1,1,384,24)
  g.setIndex(plane.index)
  for(const name of ['position','uv'])g.setAttribute(name,plane.attributes[name])
  g.setAttribute('row',new T.InstancedBufferAttribute(new Float32Array([0,1,2,3]),1))
  g.instanceCount=4
  const bank=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,vertexShader:dunes,fragmentShader:vapor,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true}))
  bank.name='骆驼 · 赤霞烟海'
  bank.layers.set(1);bank.frustumCulled=false;bank.renderOrder=3
  bank.add(billows(u))
  return bank
}

// Nine banks of fire rise behind the amber face. Grow vertically first,
// then curl over the roof rather than expanding from a flat card. The
// last sweep divides into nine groups facing the nine points of the fan.
const flame=`
  uniform vec4 air,airWave;
  uniform float pixel;
  attribute vec4 tuft;
  varying vec3 glint;
  ${shelter}
  const float pi=3.14159265;
  void main(){
    float s=air.y,t=s-202.64;
    float lane=position.x,rank=abs(lane)*.25;
    float delay=rank*3.13;
    float open=smoothstep(delay,delay+9.5,t);
    float spin=smoothstep(210.14,220.,s);
    float spill=smoothstep(218.,226.24,s);
    float fade=smoothstep(225.6,237.43,s);
    float v=position.y,u=v*(.18+.82*open);
    float phi=position.z,seed=tuft.z;
    float wave=.72*t-4.91*u+.57*lane;
    float twist=.68*t+.64*lane+u*4.63;
    float beat=airWave.y*exp(-abs(airWave.x-.35-1.41*u-.36*rank)*2.6);
    float cusp=pow(v,1.71);
    float line=.47*sin(3.*phi+twist-.43*u)+.19*cos(7.*phi-twist);
    float ash=tuft.w*tuft.w;
    float loose=step(.86,tuft.w);
    float spread=sin(pi*pow(v,1.23));
    float width=(.56+8.6*pow(max(.0,spread),.85))*(.22+.86*tuft.x);
    width*=.72+.32*open+.21*beat;
    width*=1.+ash*(.29+1.73*loose)+.18*line;
    float curl=phi+twist*.79+.41*line;
    float arc=lane*.304+.085*sin(wave)+.084*sin(.56*t);
    float r=19.+u*(53.+.84*lane*lane)+8.6*u*cos(wave+.7);
    float h=45.+u*(80.-20.*rank)+13.*sin(pi*u)+9.2*u*sin(wave+2.);
    float x=lane*5.52+u*(84.+9.*rank)*sin(arc)+u*6.*sin(2.*wave);
    float z=-17.-u*(23.+13.*sin(.76*lane))+.16*x*cos(wave);
    vec2 loc=vec2(x,z);
    float a=lane*.6981317+spin*(.14*t-1.13)+.11*sin(wave)-.7*u;
    a=mix(atan(x,-z),a,spin);
    vec2 radial=vec2(sin(a),-cos(a));
    float reach=r+spill*(19.+56.*u)+u*8.*sin(wave);
    loc=mix(length(loc),reach,spin)*radial;
    // Two branches of the curve slowly bend back towards each other.
    h+=spin*(13.*sin(u*4.2+1.3+lane*.27)+16.*sin(pi*u)+11.*sin(lane*2.9)*v)-spill*26.*v*v;
    h+=fade*(seed-.29)*72.+.51*beat;
    vec3 side=vec3(cos(a*spin),-.31*sin(wave),sin(a*spin));
    vec3 other=normalize(vec3(-sin(a*spin),.73*spin+.073,cos(a*spin)));
    vec3 p=vec3(loc.x,h,loc.y)+(side*sin(curl)+other*cos(curl))*width;
    p.xz+=fade*(radial*(26.+seed*45.)+30.*vec2(cos(phi),sin(phi))*tuft.x);
    // Wisps blown off the tip follow a longer arc than the hot core.
    p.y+=loose*cusp*11.*tuft.x-2.3*ash;
    vec4 mv=viewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*mv;
    float spark=pow(.5+.5*sin(t*(2.4+tuft.y)+72.*seed+v*15.),7.);
    float peak=pow(.5+.5*sin(t*2.03-13.4*u+lane+line*1.3),4.);
    float rim=.5+.5*cos(4.*phi+wave+line);
    float glow=.34+.54*peak+.27*rim+.44*beat+.84*spark;
    float tip=smoothstep(.67-.1*line,.93,v);
    vec3 gold=mix(vec3(1.,.066,.004),vec3(1.,.54,.095),.08+.43*peak+.27*rim+.22*beat);
    gold=mix(gold,vec3(1.,.89,.56),tip*.9);
    float ppm=.5*pixel*projectionMatrix[1][1]/max(1.,-mv.z);
    float size=ppm*(.91+1.19*tuft.y+.82*spark+.38*beat);
    gl_PointSize=clamp(size,1.18,14.);
    float exposure=smoothstep(.13,1.16,size)*(.43+.57*smoothstep(1.,4.8,ppm));
    float weight=(.14+.86*open)*smoothstep(.005,.27,v)*(1.-smoothstep(.91,1.,v));
    weight*=smoothstep(202.64,206.46,s)*(1.-smoothstep(229.42,240.1,s));
    weight*=smoothstep(44.,62.,p.y)*mix(.098,.46,loose);
    weight*=.63+.49*rim;
    glint=gold*glow*weight*exposure*transmittance(p)*(.48+.65*open);
  }
`
const ember=`
  varying vec3 glint;
  void main(){
    vec2 p=2.*gl_PointCoord-1.;
    float r=dot(p,p);
    gl_FragColor=vec4(glint*(exp(-7.9*r)+.084*exp(-2.88*r))*(1.-smoothstep(.59,1.,r)),1.);
  }
`
export function amberFire(u){
  const g=new T.BufferGeometry()
  const n=9*8216,xyz=new Float32Array(n*3),tuft=new Float32Array(n*4)
  let state=11384
  const rnd=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)
  for(let i=0;i<n;i++){
    const group=i%83
    const t=(i+(.5-rnd())*.9+1)/(n+1)
    xyz.set([i%9-4,t,Math.PI*2*(group*.618034%1)+.08*rnd()],3*i)
    tuft.set([Math.sqrt(rnd()),rnd(),rnd(),rnd()],4*i)
  }
  g.setAttribute('position',new T.BufferAttribute(xyz,3))
  g.setAttribute('tuft',new T.BufferAttribute(tuft,4))
  const fire=new T.Points(g,new T.ShaderMaterial({
    uniforms:u,vertexShader:flame,fragmentShader:ember,transparent:true,depthWrite:false,blending:T.AdditiveBlending
  }))
  fire.name='狐狸 · 琥珀狐火'
  fire.layers.set(1);fire.frustumCulled=false;fire.renderOrder=4
  return fire
}
