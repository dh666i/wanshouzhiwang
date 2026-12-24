import * as T from './lib/three.module.min.js'
import {motifs} from './horizon-cues.js'
import {eaveRain} from './eave-rain.js'

// Twelve centres are shared by direct light, smoke, water and the skin.
// Keeping positions in world space avoids a reflected render of the venue.
export const shellCount=12
export function skyLights(u){
  if(!u.shellPoint){
    const points=[],lights=[]
    for(let i=0;i<shellCount;i++){
      const level=Math.floor(i/4),az=i*Math.PI*.5+level*.524+.16
      points.push(new T.Vector4((99+13*level)*Math.sin(az),93+13*level+7*Math.sin(i*4.7),
        (72+13*level)*Math.cos(az),0))
      lights.push(new T.Color())
    }
    u.shellPoint={value:points}
    u.shellLight={value:lights}
    u.fireOn={value:0}
    u.eaveClock={value:new T.Vector4(0,0,0,0)}
    u.eaveDye={value:new T.Color()}
  }
  return {shellPoint:u.shellPoint,shellLight:u.shellLight,fireOn:u.fireOn,eaveClock:u.eaveClock,eaveDye:u.eaveDye}
}

// The smoke and trails share ignition times, dyes and points of origin.
const burstSite=`
  uniform float age,power,style,motif;
  uniform vec3 times,dye;
  uniform vec4 shellPoint[${shellCount}];
  uniform vec3 shellLight[${shellCount}];
  const float tau=6.283185307;
  float burstAt(float layer){
    return layer<.5?times.x:layer<1.5?times.y:times.z;
  }
  vec3 burstCenter(float i,float layer,out vec2 radial,out float az){
    az=tau*i*.25+layer*.524+.16;
    radial=vec2(sin(az),cos(az));
    return shellPoint[int(i)].xyz;
  }
  vec3 shellDye(float i){
    return shellLight[int(i)];
  }
`

// A single draw of 12 aerial shells. Each strip samples an analytic path
// backwards in burn time, so a jump, pause or reverse seek cannot leave a
// streak on screen. All launchers start inside the clear roof aperture.
const vertex=`
  attribute vec4 seed;
  uniform float pixel;
  ${burstSite}
  centroid varying vec2 uvTrail;
  centroid varying vec3 tint;
  vec3 shot(vec3 origin,vec3 at,float f){
    vec3 p=mix(origin,at,f);
    p.y+=f*(1.-f)*31.;
    return p;
  }
  vec3 arc(vec3 at,vec3 v,float t,float drag){
    // Analytic solution with constant gravity and linear air drag.
    float travel=(1.-exp(-drag*t))/drag;
    vec3 q=at+v*travel;
    q.y-=9.81*(t-travel)/drag;
    q.xz+=vec2(1.85,-.42)*t*t*.41;
    return q;
  }
  void main(){
    gl_Position=vec4(2.,2.,2.,1.);
    float i=seed.x;
    float layer=floor(i/4.);
    float stop=burstAt(layer);
    float lift=min(stop,1.15+.25*layer);
    float t=age-stop;
    float delay=t+lift;
    if(delay<.0)return;
    vec2 normal;
    float az;
    vec3 at=burstCenter(i,layer,normal,az);
    vec3 origin=vec3(79.*normal.x,37.,49.*normal.y);
    float w=seed.z,b=seed.w,f=position.y;
    vec3 p,p2;
    vec3 col=mix(shellDye(i),vec3(1.,.79,.53),.11+.14*b);
    if(style==4.)col=shellDye(i);
    float width,glow;
    if(seed.y<0.){
      if(t>.54)return;
      float dt=delay-.53*f-.064*b;
      float a=clamp(dt/lift,0.,1.);
      p=shot(origin,at,a);
      p2=shot(origin,at,min(a+.018,1.));
      vec2 scatter=vec2(cos(63.*w),sin(63.*w))*(.13+1.48*f)*b;
      p.xz+=scatter;p2.xz+=scatter;
      width=.16+.24*f;
      glow=1.29*(1.-f)*smoothstep(0.,.04,dt)*(1.-smoothstep(lift-.038,lift,dt));
      col=mix(col,vec3(1.,.65,.19),.73);
    }else{
      if(t<0.)return;
      bool willow=style==2.;
      float life=(willow?2.21:1.49)+(willow?1.92:1.03)*b;
      if(t>life)return;
      float a=tau*seed.y;
      float vert=willow?.16+.83*w:2.*w-1.;
      if(style==3.&&motif==0.&&b<.54)vert=(w-.5)*.08;
      float ring=sqrt(max(0.,1.-vert*vert));
      vec3 dir=vec3(ring*cos(a),vert,ring*sin(a));
      if(style==3.&&motif==0.&&b<.54){
        float turn=az+layer*1.3;
        dir.xy=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*dir.xy;
      }
      vec3 velocity=dir*((willow?20.:23.)+(willow?11.:15.)*b+layer*2.7);
      float trail=willow?.81:.42;
      float drag=willow?.42:.87;
      vec3 along=vec3(normal.y,0.,-normal.x);
      vec3 outwards=vec3(normal.x,0.,normal.y);
      vec3 up=vec3(0.,1.,0.);
      float ca=cos(a),sa=sin(a);
      float glowScale=1.;
      if(motif==${motifs.facet}.){
        // Two opposing pyramids. Sparks follow the four edges of the
        // equator and tip into a pale second facet at the top.
        float edge=abs(ca)+abs(sa);
        float side=step(.5,w)*2.-1.;
        float fold=step(.33,b);
        float inset=.81+.18*fold+.025*sin(89.*w);
        velocity=(along*ca*40.+up*sa*43.+outwards*(side*(1.-abs(sa))*18.))*inset/edge;
        if(b<.15)velocity=dir*16.;
        col=mix(col,vec3(1.,.72,.87),.68*(1.-fold));
        trail=.12+.11*w;
        glowScale=1.51;
      }else if(motif==${motifs.prism}.){
        // A cold-white core and six separated, colour-tipped fans.
        float petal=pow(.5+.5*cos(6.*a+layer*1.3),.69);
        vec3 blade=along*ca+up*sa+outwards*((w-.5)*.42);
        velocity=blade*(19.+21.*petal)*(1.+.09*b);
        if(b<.24){
          velocity=dir*(13.+10.*w);
          col=vec3(.68,.91,1.);
        }
        col=mix(col,vec3(.85,.91,1.),.67*f);
        trail=.285;
        glowScale=1.29;
      }else if(motif==${motifs.planet}.){
        // A tilted equatorial belt and a small blue shell have different
        // radial speeds, leaving a dark gap between them from all sides.
        float tilt=.48*sin(az*3.+layer)-.12;
        vec3 axis=along*cos(tilt)+up*sin(tilt);
        vec3 polar=up*cos(tilt)-along*sin(tilt);
        if(b<.58){
          velocity=(axis*ca+(outwards*.93+polar*.36)*sa)*(41.+2.3*w);
          col=vec3(.40,.89,1.);
          trail=.112;glowScale=1.84;
        }else{
          velocity=dir*(15.+4.8*b);
          col=vec3(.023,.17,1.);
          trail=.28;
        }
      }else if(motif==${motifs.peony}.){
        // Five overlapping petals open around a cluster of gold pollen.
        float petal=.5+.5*cos(a*5.+layer*1.7);
        float rise=(willow?.32:.08)+sa*.73;
        velocity=(along*ca+up*rise+outwards*((w-.5)*1.28))*(17.+17.1*petal);
        if(b<.31){
          velocity=dir*(11.+17.*b);
          col=vec3(1.,.59,.059);
        }
        drag=.66;trail=.28+.21*w;
        glowScale=1.14;
      }else if(motif==${motifs.diadem}.){
        float scallop=pow(.5+.5*cos(a*9.),2.);
        float reach=1.-.56*w;
        velocity=vec3(ca*reach,.15+.65*w+.28*scallop,sa*reach)*(26.+6.*b);
        if(w>.72)col=mix(col,vec3(1.,.84,.63),.61);
        drag=.5;trail=.68;
        glowScale=1.16;
      }else if(motif==${motifs.fan}.){
        // A succession of low, outward-curving curtains above the eave.
        float tip=(2.*seed.y-1.)*1.21;
        float fan=floor(w*9.)/8.;
        velocity=along*(38.*sin(tip))+up*(13.+13.*cos(tip)+5.*b)+outwards*(8.+18.*fan);
        velocity*=.68+.32*w;
        drag=.35;trail=.94;
        col=mix(col,vec3(1.,.91,.62),.65*fan);
      }
      float dt=max(.0,t-f*min(trail,.84*t));
      p=arc(at,velocity,dt,drag);
      p2=arc(at,velocity,dt+.018,drag);
      float decay=1.-smoothstep(.38,1.,t/life);
      float fleck=.56+.44*sin(28.*dt+w*374.+f*13.);
      float glitter=.64+.61*fleck;
      glow=(.91+exp(-3.2*t)*.44)*glitter*(1.-f*f)*decay;
      glow*=glowScale*(.61+.39*smoothstep(.0,.54,t));
      width=(.154+.113*w)*(1.-.54*f);
      col=mix(col,vec3(1.,.84,.63),.33*f+.54*exp(-4.8*t));
    }
    vec4 eye=viewMatrix*vec4(p,1.);
    if(eye.z>-.21)return;
    vec3 tangent=mat3(viewMatrix)*(p2-p);
    vec2 axis=normalize(tangent.xy*eye.z-eye.xy*tangent.z+vec2(.00001,.00002));
    float minW=-eye.z/(pixel*projectionMatrix[1][1]*.5);
    float thick=max(width,.86*minW);
    eye.xy+=vec2(axis.y,-axis.x)*position.x*thick;
    gl_Position=projectionMatrix*eye;
    uvTrail=position.xy;
    tint=col*(glow*power*mix(.43,1.,min(1.,width/thick))*smoothstep(3.,19.,-eye.z));
  }
`
const fragment=`
  centroid varying vec2 uvTrail;
  centroid varying vec3 tint;
  void main(){
    // Thin trails at grazing angles can cover an MSAA sample without
    // covering its pixel centre. Extrapolating a negative tail distance
    // through exp() can overflow the HDR buffer, poisoning all blur taps.
    float radial=clamp(uvTrail.x,-1.,1.);
    float halo=exp(-3.9*radial*radial);
    float ember=exp(-clamp(uvTrail.y,0.,1.)*10.);
    gl_FragColor=vec4(clamp(tint,0.,4.)*halo*(.73+ember*2.08),1.);
  }
`
// Break smoke lifts and drifts downwind. Later flashes illuminate the
// earlier clouds. Deriving everything from age also works after a seek.
function afterglow(uniforms){
  const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
  const banks=[]
  for(let i=0;i<shellCount;i++)for(let j=0;j<9;j++)banks.push(i,j)
  g.setAttribute('bank',new T.InstancedBufferAttribute(new Float32Array(banks),2))
  g.instanceCount=banks.length/2
  const m=new T.ShaderMaterial({
    uniforms,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`
      ${burstSite}
      attribute vec2 bank;
      varying vec3 color;
      varying vec2 q,tex;
      varying float spark;
      float flare(float start){
        return step(start,age)*exp(-3.16*max(0.,age-start));
      }
      void main(){
        gl_Position=vec4(2.,2.,2.,1.);
        float i=bank.x,j=bank.y,layer=floor(.25*i);
        float t=age-burstAt(layer);
        if(t<0.)return;
        vec2 radial;
        float az;
        vec3 at=burstCenter(i,layer,radial,az);
        float seed=fract(i*.1746+j*.6180339887);
        float phi=tau*seed+az;
        float spread=1.-exp(-1.53*t);
        float willow=1.-step(.5,abs(style-2.));
        vec3 velocity=vec3(2.3,.98,-.58)+.76*seed*vec3(.74,1.1,.4);
        vec3 lobe=vec3(sin(phi),cos(11.*seed+i*.91)+willow*.57,cos(phi));
        float core=1.-step(.5,j);
        vec3 centre=at+velocity*t+lobe*(1.-core)*spread*(8.+12.*seed);
        vec4 eye=viewMatrix*vec4(centre,1.);
        if(eye.z>-.1)return;
        float size=mix(2.3+spread*(9.+6.*seed),12.+spread*19.,core)+1.72*t;
        float farEnough=smoothstep(size*.9,size*2.7,-eye.z);
        if(farEnough<.001)return;
        q=position.xy;
        tex=q*(.14+.096*seed)+vec2(seed,phi)+vec2(-.013,.008)*t;
        eye.xy+=size*q*vec2(1.19,.91);
        gl_Position=projectionMatrix*eye;
        float relight=flare(times.x)+flare(times.y)+flare(times.z);
        float smoke=(1.-smoothstep(1.24,4.8,t))*smoothstep(.013,.48,t);
        vec3 c=mix(shellDye(i),vec3(1.,.87,.78),.17);
        float flicker=.66+.34*seed;
        color=c*(.018+.11*exp(-1.87*t)+.065*relight)*smoke*flicker;
        color+=vec3(.014,.016,.021)*smoke*(.35+relight);
        color*=power*farEnough;
        spark=core*power*farEnough*exp(-6.7*t);
      }
    `,
    fragmentShader:`
      uniform sampler2D mist;
      varying vec2 q,tex;
      varying vec3 color;
      varying float spark;
      void main(){
        float r=dot(q,q);
        if(r>1.)discard;
        float grain=.65*texture2D(mist,tex).r+.35*texture2D(mist,tex*2.91).g;
        float billow=smoothstep(.23,.74,grain+.084*(1.-r));
        float veil=exp(-2.6*r)*(1.-smoothstep(.58,1.,r));
        vec3 flash=vec3(1.,.76,.52)*spark*(.64*exp(-9.*r)+2.6*exp(-78.*r));
        gl_FragColor=vec4(veil*(color*billow+flash),1.);
      }
    `
  })
  const haze=new T.Mesh(g,m)
  haze.name='场馆 · 礼花余烟'
  haze.frustumCulled=false;haze.renderOrder=7;haze.layers.set(1)
  return haze
}
export function skyFire(u){
  const g=new T.InstancedBufferGeometry()
  const strip=[],faces=[]
  for(let j=0;j<=7;j++){
    strip.push(-1,j/7,0,1,j/7,0)
    if(j){const k=2*j;faces.push(k-2,k-1,k,k,k-1,k+1)}
  }
  g.setAttribute('position',new T.Float32BufferAttribute(strip,3))
  g.setIndex(faces)
  const seeds=[]
  let state=17003
  const random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)
  for(let i=0;i<shellCount;i++){
    for(let j=-7;j<173;j++)seeds.push(i,j<0?-1:(j*.61803398875+random()*.023)%1,
      j<0?random():(j+.96*random())/173,random())
  }
  g.instanceCount=seeds.length/4
  g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seeds),4))
  const uniforms={...skyLights(u),pixel:u.pixel,mist:u.mist,age:{value:0},times:{value:new T.Vector3()},
    power:{value:0},style:{value:0},motif:{value:0},dye:{value:new T.Color()}}
  const object=new T.Mesh(g,new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,
    transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,forceSinglePass:true}))
  object.name='场馆 · 高空礼花'
  object.frustumCulled=false;object.renderOrder=8;object.layers.set(1)
  const smoke=afterglow(uniforms)
  object.add(smoke)
  let rain
  object.userData.set=p=>{
    smoke.visible=p.age>=p.bursts[0]&&p.strength>.001
    uniforms.age.value=p.age
    uniforms.times.value.fromArray(p.bursts)
    uniforms.power.value=p.strength
    uniforms.style.value=p.shape
    uniforms.motif.value=p.motif
    uniforms.dye.value.setHex(p.color)
    const [first,reply,last]=p.bursts
    const cascade=p.shape===2||p.motif===motifs.diadem
    if(cascade&&p.age>=first&&p.strength>.001){
      if(!rain){rain=eaveRain(uniforms);object.add(rain)}
      rain.visible=true
      u.eaveClock.value.set(p.age-first,reply-first,last-first,p.strength*(p.motif===motifs.fan?1:.72))
      u.eaveDye.value.copy(uniforms.dye.value)
    }else if(rain)rain.visible=false
    for(let i=0;i<shellCount;i++){
      const layer=Math.floor(i/4),t=p.age-p.bursts[layer]
      const point=u.shellPoint.value[i],color=u.shellLight.value[i]
      const tail=p.shape===2?3.96:2.53
      point.w=t<0||t>=tail?0:p.strength*(.81*Math.exp(-4.1*t)+.47*Math.exp(-1.32*t))*
        (1-T.MathUtils.smoothstep(t,tail-.58,tail))
      if(point.w>.0001)u.fireOn.value=1
      else point.w=0
      if(p.shape===4)color.setHSL((i*.287+.98)%1,.96,.59,T.SRGBColorSpace)
      else if(p.motif===motifs.peony)color.setHex([0xff3440,0xff7618,0xffbf50][layer])
      else if(p.motif===motifs.facet)color.setHex([0xf50440,0xff1263,0xff72bd][layer])
      else color.copy(uniforms.dye.value)
    }
  }
  return object
}
