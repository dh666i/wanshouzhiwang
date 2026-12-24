import * as T from './lib/three.module.min.js'
import {deck,apron,perimeter,terrace,standPoint} from './layout.js'
import {effects} from './concert-cues.js'

// Every song reuses the same seed and source buffers. No animation loop,
// timers, per-song textures or live particle histories. All times in seconds.
const header=`
  attribute vec4 seed,port;
  uniform vec4 volley;
  uniform vec3 volleyColor;
  uniform vec3 burstTimes;
  float detonation(float groupId){
    return groupId<.5?burstTimes.x:groupId<1.5?burstTimes.y:burstTimes.z;
  }
  uniform float pixel;
  varying vec3 tint;
  varying vec2 coord;
  const float tau=6.2831853;
  const float floorY=${deck.y.toFixed(2)};
  void hide(){gl_Position=vec4(2.,2.,2.,1.);}
  void streak(vec3 point,vec3 speed,float width,float tail,float hot){
    vec4 mv=viewMatrix*vec4(point,1.);
    vec3 v=mat3(viewMatrix)*speed;
    vec2 projected=v.xy-v.z*mv.xy/min(-.05,mv.z);
    vec2 dir=length(projected)<.001?vec2(0.,1.):normalize(projected);
    float wx=max(width,-mv.z*2.2/max(1.,pixel*projectionMatrix[1][1]));
    mv.xy+=vec2(-dir.y,dir.x)*position.x*wx*2.;
    mv.xy+=dir*(position.y*wx*2.-(.5-position.y)*min(2.26,tail*length(projected)));
    tint*=hot*min(1.,1.4*width/wx);
    gl_Position=projectionMatrix*mv;
  }
`
// Shallow falling curtains, chasing gerbs and opposing water fans share
// the actual rounded apron outline and its outward normals.
const streams=header+`
  void main(){
    float clock=volley.x;
    float kind=volley.y;
    vec2 outward=port.zw,along=vec2(-outward.y,outward.x);
    float across=abs(port.x)*.023;
    coord=position.xy*2.;
    vec3 src=vec3(port.x,floorY+.13,port.y);
    float angle=tau*seed.x;
    float delay=0.,life=0.,rise=0.,drag=0.,gravity=0.;
    vec2 drift=vec2(0.);
    float width=.047;
    float tail=.057;
    tint=mix(volleyColor,vec3(1.,.96,.86),seed.w*seed.w)*volley.z;
    if(kind==${effects.halo[0]}.){
      // A low pulse of fireflies radiates across the stands.
      delay=.83*seed.y+1.61*seed.z+.63*across;
      vec2 radial=vec2(sin(angle),cos(angle));
      float row=clamp((seed.z-.43)/.57,0.,1.);
      src.xz=radial*(vec2(94.,64.)+mix(-24.,47.,seed.z));
      src.y=2.18+seed.w*3.75+row*(24.+6.*row);
      life=1.41+.62*seed.w;
      drift=vec2(-radial.y,radial.x)*(5.*seed.w-2.5)+radial*1.6;
      rise=2.1+4.6*seed.y;
      drag=.81;
      gravity=2.7;
      width=.058+.048*seed.y;
      tail=.014;
    }else if(kind==${effects.cascade[0]}.){
      // The eaves are inboard of the apron. Hang the falling light just
      // outside them so the screen never projects the same streak twice.
      src.y=30.4;
      src.xz+=along*(seed.x-.5)*6.+outward*1.35;
      delay=1.17*across+3.36*seed.z;
      life=1.6+1.04*seed.y;
      rise=-1.7-4.*seed.w;
      gravity=8.7;
      drag=.45;
      drift=outward*(1.4+2.8*seed.w)+along*sin(angle)*1.4;
      tail=.121;
    }else if(kind==${effects.spray[0]}.){
      delay=2.05*seed.z+.58*(1.-across);
      life=1.84+.82*seed.w;
      rise=9.+10.8*seed.y;
      gravity=10.;
      drag=.69;
      drift=outward*(3.5+4.*seed.w)+along*(seed.x-.5)*12.;
      tail=.045;
      width=.035+.021*seed.x;
    }else{
      delay=.44*seed.z+mix(across,1.-across,step(.49,seed.y))*.83+step(.49,seed.y)*.69;
      life=.49+.66*seed.w;
      rise=16.+15.2*seed.x;
      gravity=12.;
      drag=.8;
      drift=outward*(.37+2.48*seed.w)+along*(sin(angle)+sign(seed.y-.49)*4.3);
      tail=.054;
    }
    float age=clock-delay;
    if(age<0.||age>=life){hide();return;}
    float k=exp(-drag*age);
    vec3 velocity=vec3(drift.x,rise,drift.y);
    vec3 p=src+velocity*(1.-k)/drag;
    p.y-=.5*gravity*age*age;
    velocity=velocity*k-vec3(0.,gravity*age,0.);
    if(p.y<.91){hide();return;}
    float phase=age/life;
    float flicker=.77+.23*sin(21.*age+seed.y*57.);
    float burn=(1.-smoothstep(.46,1.,phase))*smoothstep(0.,.046,age);
    if(kind==1.)burn*=.42+.42*sin(9.*age+angle);
    if(kind==9.)burn*=.62;
    streak(p,velocity,width,tail,3.5*burn*flicker);
  }`

// Six aerial positions. Three opposed pairs ignite on the
// long and short edges. Incoming rockets share their end position with
// the seed of the explosion. Drag affects both velocity and displacement.
const shells=header+`
  void main(){
    coord=position.xy*2.;
    float id=port.x,phase=port.y;
    bool soft=volley.y==${effects.willow[0]}.;
    float a=id*tau/6.+.524;
    vec2 radial=vec2(sin(a),cos(a));
    vec3 at=vec3(radial.x*58.,40.+phase*5.9,radial.y*37.);
    float fuse=detonation(phase);
    float burst=min(fuse,burstTimes.x);
    float t=volley.x-fuse;
    float age=t+burst;
    tint=volleyColor*volley.z;
    if(age<0.){hide();return;}
    if(t<0.){
      if(seed.w>.08||age<seed.w*3.2){hide();return;}
      float f=clamp((age-seed.w*3.2)/burst,0.,1.);
      vec3 start=vec3(radial.x*52.,1.38,radial.y*32.);
      vec3 dir=at-start;
      vec3 p=start+dir*f;
      p.y+=f*(1.-f)*14.;
      p.xz+=.39*vec2(cos(seed.z*tau),sin(seed.z*tau))*seed.y;
      tint=mix(tint,vec3(1.,.75,.36),.31);
      streak(p,dir/burst,.085,.074,.71*smoothstep(.0,.16,f));
      return;
    }
    float life=(soft?3.15:1.74)+1.23*seed.y;
    if(t>=life){hide();return;}
    float angle=tau*seed.x;
    float y=soft?.19+.8*seed.z:seed.z*2.-1.;
    float radius=sqrt(max(0.,1.-y*y));
    vec3 axis=vec3(cos(angle)*radius,y,sin(angle)*radius);
    float inner=1.-step(.21,seed.w);
    float drag=soft?.71:1.07;
    float k=exp(-drag*t);
    vec3 v=axis*(13.4+7.2*seed.w)*(1.-.42*inner);
    float fall=soft?5.76:4.32;
    vec3 wind=vec3(1.13,0.,-.52);
    vec3 p=at+v*(1.-k)/drag+wind*t;
    p.y-=.5*fall*t*t;
    vec3 speed=v*k+wind-vec3(0.,fall*t,0.);
    float flicker=.72+.28*sin(24.*t+seed.z*146.);
    float power=(1.-smoothstep(.38,1.,t/life))*flicker;
    tint=mix(tint,vec3(1.,.87,.54)*volley.z,inner*.82+.13);
    tint=mix(tint,vec3(1.,.94,.9),exp(-12.*t)*.7);
    streak(p,speed,.081+.045*seed.z,soft?.19:.088,power*4.25);
  }`
const flare=`
  varying vec3 tint;
  varying vec2 coord;
  void main(){
    float d=dot(coord,coord);
    float hot=exp(-7.6*coord.x*coord.x-2.6*coord.y*coord.y);
    float halo=.24*exp(-d*2.86);
    gl_FragColor=vec4(tint*(hot+halo)*(1.-smoothstep(.52,1.,d)),1.);
  }`

// CO2 cones, slower after-smoke from the gerbs, and drifting aerial clouds.
// Each wisp expands and loses density instead of moving a whole plume.
const clouds=header+`
  varying vec2 noiseUV;
  void main(){
    coord=position.xy*2.;
    bool air=volley.y==6.||volley.y==7.;
    bool jet=volley.y==2.;
    bool rain=volley.y==4.;
    float a=seed.x*tau;
    float delay=0.,life=0.;
    vec3 p;
    if(air){
      float id=floor(seed.x*6.);
      a*=6.;
      float phase=mod(id,3.);
      float angle=id*tau/6.+.524;
      p=vec3(sin(angle)*58.,40.+phase*5.9,cos(angle)*37.);
      delay=detonation(phase)+.28*seed.w;
      life=2.54+.94*seed.z;
    }else{
      p=vec3(port.x,floorY+.31,port.y);
      if(rain)p.y=29.7;
      float chase=abs(p.x)*.023;
      delay=rain?chase+3.22*seed.y:jet?.46*chase+1.07*seed.y:
        mix(chase,1.-chase,step(.49,seed.z))*.83+step(.49,seed.z)*.69+.59*seed.y;
      life=jet?1.62+1.37*seed.w:1.23+1.75*seed.w;
    }
    float t=volley.x-delay;
    if(t<0.||t>=life){hide();return;}
    float f=t/life;
    float spread=air?12.:jet?2.56:3.63;
    vec2 drift=vec2(cos(a),sin(a))*seed.z*spread;
    p.xz+=drift*(1.-exp(-t*1.73))+vec2(1.06,-.46)*t;
    if(air)p.y+=t*1.7+(seed.y-.5)*12.*f;
    else{
      float depth=rain?-7.:jet?13.:5.;
      p.y+=depth*(.5+.63*seed.w)*(1.-exp(-t*(jet?2.54:1.4)));
      p.xz+=port.zw*(rain?1.46:.21+t*.84);
    }
    float size=(air?5.:jet?1.19:1.54)+(air?11.:jet?6.1:5.)*f;
    vec4 mv=viewMatrix*vec4(p,1.);
    mv.xy+=position.xy*size*vec2(1.,jet?1.67:1.);
    noiseUV=seed.xw+vec2(t*.086,-.163*t);
    tint=mix(volleyColor,vec3(.81,.87,.98),jet?.58:.29);
    float gain=air?.089:jet?.31:rain?.048:.082;
    tint*=volley.z*gain*(1.+volley.w)*smoothstep(0.,.13,t)*(1.-smoothstep(.21,1.,f));
    gl_Position=projectionMatrix*mv;
  }`
const vapor=`
  varying vec2 noiseUV,coord;
  varying vec3 tint;
  uniform sampler2D mist;
  void main(){
    float n=texture2D(mist,noiseUV+coord*.23).r;
    n=.69*n+.31*texture2D(mist,noiseUV*.55+coord*.64).r;
    float falloff=max(0.,1.-dot(coord,coord));
    gl_FragColor=vec4(tint*falloff*falloff*smoothstep(.18,.78,n),1.);
  }`

// Two release heights. The outer ring showers the terraces from above.
// Drag brings the sheet to a terminal fall. The foil alternates warm
// highlights and a cooler reverse as the individual strips roll.
const confetti=header+`
  void main(){
    coord=position.xy*2.;
    float upper=step(.43,seed.y);
    float delay=seed.x*1.68+upper*(.79+.76*abs(port.x)/142.);
    float t=volley.x-delay;
    if(t<0.){hide();return;}
    vec2 outDir=upper>.5?normalize(port.xy):port.zw;
    vec2 crossDir=vec2(-outDir.y,outDir.x);
    float angle=seed.w*tau;
    float roll=angle+t*(3.+seed.z*6.);
    float damp=1.-exp(-1.33*t);
    vec2 xz=port.xy;
    float throwSpeed=mix(9.+seed.w*24.,-3.-seed.w*9.,upper);
    xz+=damp*(outDir*throwSpeed+crossDir*(seed.x-.5)*18.);
    xz+=vec2(.95,-.54)*t+sin(roll*.47)*crossDir*1.26;
    float y=mix(floorY+.25,port.z+17.+seed.w*10.,upper);
    y+=(1.-upper)*(14.+seed.z*15.)*damp-(t-damp/1.33)*(3.6+seed.x*2.2)+.22*sin(roll);
    float end=1.-smoothstep(6.3,7.45,t);
    if(y<1.5||end<=0.){hide();return;}
    vec4 mv=viewMatrix*vec4(xz.x,y,xz.y,1.);
    float spin=roll*.59;
    vec2 axis=vec2(sin(spin),cos(spin));
    float size=max(.13+.10*seed.z,-mv.z*2.65/max(1.,pixel*projectionMatrix[1][1]));
    mv.xy+=size*(axis*position.y*(1.3+seed.y)+vec2(-axis.y,axis.x)*position.x*(.09+.45*abs(cos(roll))));
    float glint=pow(abs(sin(roll)),14.);
    tint=mix(volleyColor,vec3(.92,.92,1.),seed.x*.49+glint*.46);
    tint*=volley.z*(.66+glint*1.57)*end*smoothstep(1.5,4.,y)*smoothstep(.0,.15,t);
    tint*=smoothstep(1.2,5.,-mv.z);
    gl_Position=projectionMatrix*mv;
  }`
const foil=`
  varying vec3 tint;
  varying vec2 coord;
  void main(){
    gl_FragColor=vec4(tint*(.67+.33*abs(coord.x)),1.);
  }`

// Four outward-facing copies. Fade the far and edge-on faces at the
// corners, so a rear seat never sees the reversed lettering through it.
const stars=header+`
  void main(){
    coord=position.xy*2.;
    vec2 outward=port.zw;
    vec2 right=vec2(outward.y,-outward.x);
    float radius=abs(outward.x)>.5?46.:27.;
    float facing=dot(outward,cameraPosition.xz)-radius;
    float weight=smoothstep(-2.,14.,facing);
    if(weight<.001){hide();return;}
    float t=volley.x;
    float arise=smoothstep(0.,2.1,t-.48*seed.x);
    float drift=max(0.,t-6.74-.8*seed.w);
    float angle=tau*seed.y;
    vec2 here=outward*(radius+(seed.z-.5)*.43)+right*(port.x+(seed.y-.5)*.41);
    vec2 from=outward*(radius+9.*seed.z)+right*(seed.x-.5)*40.;
    vec2 xz=mix(from,here,arise)+drift*(outward*3.6+right*cos(angle)*4.);
    float y=mix(floorY+2.*seed.w,43.6+port.y+.34*(seed.w-.5),arise);
    y+=sin(arise*3.141593)*9.*seed.y+drift*(sin(angle)*5.-drift*3.);
    float sweep=exp(-abs(port.x-(t-4.57)*11.)*.56);
    tint=mix(volleyColor,vec3(1.,.96,.74),.47*seed.w+.51*sweep);
    float glint=.81+.19*sin(8.*t+angle*19.);
    float strength=volley.z*weight*glint*(1.-smoothstep(.95,2.22,drift))*smoothstep(.0,.23,t-.48*seed.x);
    vec3 v=vec3(outward.x*drift,23.*(1.-arise)+.01-7.*drift,outward.y*drift);
    streak(vec3(xz.x,y,xz.y),v,.19+.091*sweep,.067,strength*(1.55+sweep*3.1));
  }`

// Store stroke coordinates in metres. The outside of each zero is a
// narrow oval. The one has a rising flag, a stem and a separate foot.
function digit(i){
  const side=Math.floor(i/480),j=i%480
  const nx=[0,1,0,-1][side],nz=[1,0,-1,0][side]
  if(j<112){
    if(j<21)return [-13+3*j/20,3.1+2.4*j/20,nx,nz]
    if(j<84)return [-10,5.5-11*(j-21)/62,nx,nz]
    return [-12.7+5.4*(j-84)/27,-5.5,nx,nz]
  }
  const angle=(j-112)%184*Math.PI/92
  return [(j<296?-.9:9.1)+3.67*Math.cos(angle),5.5*Math.sin(angle),nx,nz]
}

export function scoreEffects(scene,u){
  // Fixed seeds make the same frame reproducible after a seek. Allocate
  // each batch only on first use and share the quad and seed attributes.
  const quad=new T.PlaneGeometry(1,1),ports=perimeter(apron,36,1.26)
  let random=356097
  const seeds=new Float32Array(3456*4)
  for(let i=0;i<seeds.length;i++){
    random=(Math.imul(1664525,random)+1013904223)>>>0
    seeds[i]=random/4294967296
  }
  const seed=new T.InstancedBufferAttribute(seeds,4)
  const batches=new Map()
  function batch(name,count,source,vertexShader,fragmentShader=flare){
    let mesh=batches.get(name)
    if(!mesh){
      const geo=new T.InstancedBufferGeometry()
      const data=new Float32Array(count*4)
      for(let i=0;i<count;i++)data.set(source(i),4*i)
      geo.index=quad.index
      geo.setAttribute('position',quad.attributes.position)
      geo.setAttribute('seed',seed)
      geo.setAttribute('port',new T.InstancedBufferAttribute(data,4))
      geo.instanceCount=count
      const material=new T.ShaderMaterial({uniforms:u,vertexShader,fragmentShader,
        side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
      material.forceSinglePass=true
      mesh=new T.Mesh(geo,material)
      mesh.name=name
      mesh.frustumCulled=false
      mesh.layers.set(1)
      mesh.renderOrder=4
      scene.add(mesh)
      batches.set(name,mesh)
    }
    mesh.visible=true
    return mesh.geometry
  }
  const apronPort=i=>ports[i%ports.length]
  // Keep the inner launch nozzles. Upper releases follow the actual
  // 56 rows, including the break between the lower and upper bowl.
  const paperPort=i=>{
    if(seeds[4*i+1]<.43)return apronPort(i)
    const {r,y}=terrace(Math.min(55,Math.floor(56*seeds[4*i+2])))
    const [x,,z]=standPoint(i*2.39996323,r,y)
    return [x,z,y,1]
  }
  const shellPort=i=>[i%6,i%3,0,0]
  const jetPort=i=>ports[(i%12)*3+1]
  let current=0
  return type=>{
    if(type===current)return
    current=type
    for(const mesh of batches.values())mesh.visible=false
    if(!type)return
    const {halo,plume,geyser,cascade,petals,shell,willow,century,spray}=effects
    const air=type===shell[0]||type===willow[0]
    if(air)batch('对角礼花',3456,shellPort,shells)
    else if(type===century[0])batch('百场星阵',1920,digit,stars)
    else if(type===petals[0])batch('四面飘纸',3240,paperPort,confetti,foil)
    else if(type!==plume[0]){
      const g=batch('舞台流光',3456,apronPort,streams)
      g.instanceCount=type===halo[0]?1440:type===spray[0]?2880:3456
    }
    if(air||type===plume[0]||type===geyser[0]||type===cascade[0]){
      const g=batch('尾烟与雾柱',144,jetPort,clouds,vapor)
      g.instanceCount=air?60:144
    }
  }
}
