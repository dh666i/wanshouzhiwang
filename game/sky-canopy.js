import * as T from './lib/three.module.min.js'
import {corners} from './promenade.js'
import {canopy,perimeter,gridY,roofHeight,openingRadius} from './layout.js'

// All geometry is in metres. The reflection camera sees only sky layers.
// Do not reflect the venue, its audience, or the live screen camera.
const shared=`
 uniform vec4 magicSky,showMix,showBeat,showSong,beastPower,seatRun;
 uniform vec3 showTint;
 uniform float pixel,media;
 const float tau=6.283185307;
 vec3 ellipse(float a,float r,float h){
   return vec3(sin(a)*r*113.,h,cos(a)*r*83.);
 }
`
function layer(scene,u,geometry,vertex,fragment,name,points=false){
  const mat=new T.ShaderMaterial({uniforms:u,vertexShader:shared+vertex,fragmentShader:fragment,
    transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending})
  mat.forceSinglePass=true
  const mesh=points?new T.Points(geometry,mat):new T.Mesh(geometry,mat)
  mesh.frustumCulled=false
  mesh.name=name
  mesh.layers.set(1)
  mesh.renderOrder=6
  scene.add(mesh)
  return mesh
}
const soft=`
  uniform sampler2D mist;
  uniform float media,fxOffset;
  varying vec3 light,world;
  varying vec2 beam;
  void main(){
    vec2 uv=world.xz*.018+world.y*vec2(.007,-.013)+vec2(.017,-.014)*(media+fxOffset);
    float cloud=texture2D(mist,uv).r;
    float x=beam.x*beam.x;
    float lobes=.66*exp(-x*12.)+.45*exp(-x*3.72);
    float feather=lobes*(1.-smoothstep(.47,1.,x));
    gl_FragColor=vec4(light*feather*(.47+1.08*cloud),1.);
  }
`
// Paired counter-rotating parabolas, billboarded around the LOCAL tangent.
// No screen-facing joins between different light sources.
function ribbons(sky,u){
  const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,1,1,36))
  return layer(sky,u,g,`
    uniform float arcCount;
    varying vec3 light,world;
    varying vec2 beam;
    vec3 arc(float a,float side,float t,float s){
      float k=sin(3.141593*t);
      float r=1.04*(1.-t)+.1*t+.08*k;
      float turn=a+side*(t*.57+.65*k)+.12*k*sin(.6*s+3.*a);
      float apex=88.+10.*sin(s*.39+4.*a)+8.*showBeat.w+8.*showMix.y;
      return ellipse(turn,r,25.+(apex-25.)*sin(t*1.571));
    }
    void main(){
      float i=float(gl_InstanceID),signA=mod(i,2.)*2.-1.,s=magicSky.w;
      float a=tau*(i-mod(i,2.))/arcCount+.11*sin(s*.33);
      float k=uv.y;
      vec3 centre=arc(a,signA,k,s);
      vec3 forward=normalize(arc(a,signA,k+.002,s)-centre);
      vec3 edge=normalize(cross(cameraPosition-centre,forward)+vec3(.00001));
      world=centre+edge*position.x*(.38+5.4*sin(k*2.28));
      beam=vec2(position.x,k);
      float run=pow(.5+.5*cos(a*4.+k*7.-s*1.36*signA),3.);
      float sweep=pow(.5+.5*cos(k*5.-s*2.2),6.);
      float dim=magicSky.y*(.11+.34*run+.13*sweep)*(1.-smoothstep(.68,1.,k));
      dim*=1.-.37*magicSky.z;
      light=mix(showTint,vec3(.42,.63,1.),.26+.21*signA)*dim*(1.-.43*showMix.w);
      light*=smoothstep(1.,14.,distance(cameraPosition,world));
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,soft,'幻想 · 双向光束穹顶')
}
function animals(scene,u){
  const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,1,1,10))
  const mounts=[]
  for(const {x,z,id} of corners)for(let j=-2;j<=2;j++)mounts.push(x,z,id,j)
  g.setAttribute('mount',new T.InstancedBufferAttribute(new Float32Array(mounts),4))
  g.instanceCount=mounts.length/4
  return layer(scene,u,g,`
    attribute vec4 mount;
    varying vec3 light,world;
    varying vec2 beam;
    void main(){
      int id=int(mount.z);
      float n=mount.w,k=uv.y,power=beastPower[id],unionLight=showSong.w;
      vec3 home=vec3(mount.x,11.83,mount.y);
      vec3 side=normalize(vec3(-home.z,0.,home.x));
      home+=side*n*2.61-normalize(vec3(home.x,0.,home.z))*6.3;
      vec3 focus=vec3(0.,46.+4.*sin(.82*media),0.);
      vec3 target=focus+side*n*(1.74+6.4*(1.-unionLight));
      target.y+=n*2.3*(1.-unionLight);
      vec3 ray=normalize(target-home);
      vec3 centre=home+(target-home)*k;
      vec3 edge=normalize(cross(ray,cameraPosition-centre)+vec3(.001));
      world=centre+edge*(.26+4.3*k)*position.x;
      beam=vec2(position.x,k);
      vec3 tint=id==0?vec3(1.,.43,.031):id==1?vec3(.49,.72,1.):id==2?vec3(1.,.69,.29):vec3(.02,.48,1.);
      light=mix(tint,showTint,.34*unionLight)*power*(.19+.24*unionLight);
      light*=mix(1.,.49,k)*(1.-smoothstep(.78,1.,k))*smoothstep(1.2,7.,length(cameraPosition-world));
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,soft,'四兽 · 朝向天幕的追光')
}
function spiral(sky,u){
  const g=new T.BufferGeometry()
  let seed=1677
  const next=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const samples=new Float32Array(18000*3)
  for(let i=0;i<samples.length;i++)samples[i]=next()
  g.setAttribute('position',new T.BufferAttribute(samples,3))
  return layer(sky,u,g,`
    varying vec3 color;
    void main(){
      float s=magicSky.w,seed=position.y,arm=mod(float(gl_VertexID),4.);
      float r=sqrt(position.x),k=fract(.032*s+position.z);
      float t=smoothstep(.015,.52,k);
      float phase=seed*tau;
      float a=arm*1.5708+.133*s+4.4*r+(seed-.5)*(.21+.76*r)+.18*sin(13.*r+s*.108);
      vec3 start=ellipse(phase,1.+.18*position.x,7.+20.*position.x);
      vec3 end=ellipse(a,r,79.+13.*sin(a*2.+s*.14)*r+19.*(seed-.5));
      vec3 p=mix(start,end,t)+vec3(0.,sin(3.14159*t)*8.,0.);
      float fade=smoothstep(0.,.09,k)*(1.-smoothstep(.84,1.,k));
      vec4 mv=viewMatrix*vec4(p,1.);
      float pulse=pow(.5+.5*sin(phase*8.+s*1.94+showBeat.w),3.);
      vec3 dye=mix(showTint,vec3(.35,.47,1.),.15+.43*seed);
      dye=mix(dye,vec3(1.,.91,.87),.58*pulse);
      float size=(.21+.43*seed+1.07*pulse)*pixel*.5*projectionMatrix[1][1]/max(1.,-mv.z);
      gl_PointSize=clamp(size,1.7,29.);
      color=dye*magicSky.x*fade*(.16+.97*pulse)*min(1.,size*.68)*smoothstep(2.,14.,-mv.z);
      color*=1.-.36*magicSky.z-.19*showMix.w;
      gl_Position=projectionMatrix*mv;
    }`,`
    varying vec3 color;
    void main(){
      vec2 uv=gl_PointCoord*2.-1.;
      float r2=dot(uv,uv);
      gl_FragColor=vec4(color*(.53*exp(-4.*r2)+1.73*exp(-22.*r2)),1.);
    }`,'幻想 · 四臂星河',true)
}
function crystal(sky,u){
  const array=[]
  function corner(i,j){
    const a=i*Math.PI/8+(j%2)*Math.PI/16
    const r=[1.05,1.24,1.08,.62,.23][j]
    return [112*r*Math.sin(a),[16,43,70,94,107][j],87*r*Math.cos(a)]
  }
  for(let i=0;i<16;i++)for(let j=0;j<4;j++){
    const a=corner(i,j),b=corner(i+1,j),c=corner(i,j+1),d=corner(i+1,j+1)
    array.push(...a,...b,...c,...c,...b,...d)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(array,3))
  g.computeVertexNormals()
  return layer(sky,u,g,`
    varying vec3 point,N,bary;
    void main(){
      float a=magicSky.w*.056,c=cos(a),s=sin(a);
      mat2 spin=mat2(c,-s,s,c);
      N=normal;N.xz=spin*N.xz;
      point=position;point.xz=spin*point.xz;
      int i=gl_VertexID%3;
      bary=vec3(i==0?1.:0.,i==1?1.:0.,i==2?1.:0.);
      gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
    }`,`
    uniform vec4 magicSky,showMix;
    uniform sampler2D mist;
    varying vec3 point,N,bary;
    void main(){
      float s=magicSky.w;
      vec3 ray=normalize(point-cameraPosition);
      vec3 n=faceforward(normalize(N),ray,N);
      float edge=min(min(bary.x,bary.y),bary.z);
      float lip=exp(-edge*63.);
      vec3 inside=refract(ray,n,.417);
      vec3 bend=reflect(inside,normalize(n+.27*vec3(.5,.6,-.8)));
      vec3 bands=sin(31.*bend.y+vec3(4.7,5.,5.34)*bend.x+.93*s);
      vec3 spectrum=pow(.5+.5*bands,vec3(7.));
      float caustic=pow(abs(dot(bend,normalize(vec3(.38*sin(s*.47),.82,.38*cos(s*.47))))),23.);
      float veil=texture2D(mist,point.xz*.012+point.y*.006+s*.007).r;
      vec3 c=vec3(1.,.05,.39)*(.019+.16*lip+.32*caustic)+vec3(1.,.29,.63)*spectrum*(.034+.31*caustic);
      float glow=(.53+.75*veil)*(.72+.28*showMix.y);
      gl_FragColor=vec4(c*magicSky.z*glow*smoothstep(2.,24.,length(point-cameraPosition)),1.);
    }`,'幻想 · 粉钻折射穹顶')
}

// One draw for the eaves and the long rows under the stadium roof. Keep
// the lanterns vertical even from a low seat, with a small sway at the knot.
function palaceLights(scene,u){
  const mounts=[]
  for(const [x,z] of perimeter(canopy,60,-.32)){
    mounts.push(x,gridY-1.15,z,.69)
  }
  for(let i=0;i<64;i++){
    for(let j=-1;j<=1;j++){
      const a=(i+j*.214)*Math.PI/32
      mounts.push(openingRadius[0]*Math.sin(a),roofHeight(a,0)-3.5+1.3*Math.abs(j),
        openingRadius[1]*Math.cos(a),j?1.03:1.37)
    }
  }
  const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
  g.setAttribute('mount',new T.InstancedBufferAttribute(new Float32Array(mounts),4))
  g.instanceCount=mounts.length/4
  return layer(scene,u,g,`
    attribute vec4 mount;
    uniform float palace;
    varying vec2 local;
    varying float power;
    void main(){
      vec3 eye=cameraPosition-mount.xyz;
      vec3 across=normalize(vec3(eye.z,0.,-eye.x)+vec3(.0001,0.,0.));
      float a=atan(mount.x,mount.z);
      float run=pow(.5+.5*cos(4.*a-media*1.64),4.);
      float sway=.083*sin(1.54*media+4.*a+mount.y*.18);
      local=position.xy*vec2(1.94,2.25);
      vec3 p=mount.xyz+mount.w*(across*(local.x+sway*(1.23-local.y))+vec3(0.,local.y,0.));
      power=palace*(.54+.72*run+.31*showBeat.w+.22*showMix.y)*smoothstep(2.,9.,length(eye));
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,`
    varying vec2 local;
    varying float power;
    void main(){
      vec2 p=abs(local);
      float aa=clamp(fwidth(local.y)*.66,.015,.34);
      float r=length(local*vec2(1.53,1.27));
      float silk=1.-smoothstep(.92-aa,1.+aa,r);
      float rib=.5+.5*cos(24.*local.x/(1.-.26*min(1.,p.y)));
      float cap=1.-smoothstep(-aa,aa,max(p.x-.41,abs(p.y-.68)-.063));
      float cord=(1.-smoothstep(.004,.024+aa,p.x))*smoothstep(.68,.78,p.y);
      float fringe=(1.-smoothstep(.067,.108+aa,p.x))*(1.-smoothstep(.34,.47+aa,abs(local.y+1.27)));
      vec3 gold=vec3(1.,.51,.069),red=vec3(1.,.046,.004);
      vec3 light=mix(red,gold,.73*exp(-3.*r*r))*(.64+.26*rib)*silk;
      light+=gold*(cap*.83+cord*.22+fringe*.42)+red*.38*exp(-.99*r*r);
      gl_FragColor=vec4(light*power,1.);
    }`,'洛城 · 双层宫灯')
}

export function canopyShow(scene,sky,u){
  const count={value:64}
  const palace={value:0}
  let ribbon,lights,stars,gem,lanterns
  return (plan,quality)=>{
    palace.value=plan.palace
    if(palace.value>.005)lanterns??=palaceLights(scene,{...u,palace})
    if(lanterns)lanterns.visible=palace.value>.005
    if(Math.max(...plan.beasts)>.003)lights??=animals(scene,u)
    if(lights)lights.visible=Math.max(...plan.beasts)>.003
    if(plan.dome>.005)ribbon??=ribbons(sky,{...u,arcCount:count})
    if(ribbon){
      ribbon.visible=plan.dome>.005
      ribbon.geometry.instanceCount=count.value=quality<.8?32:quality<1?48:64
    }
    if(plan.galaxy>.005)stars??=spiral(sky,u)
    if(stars){
      stars.visible=plan.galaxy>.005
      stars.geometry.setDrawRange(0,quality<.8?6400:quality<1?10500:18000)
    }
    if(plan.prism>.005)gem??=crystal(sky,u)
    if(gem)gem.visible=plan.prism>.005
  }
}
