import * as T from './lib/three.module.min.js'
import {standPoint,roofHeight} from './layout.js'

// One pair of launch rails on each of the 176 structural bays. Both
// rails, the glass skin and its reflection use the same travelling front.
export const eaveBays=176
export const eaveScore=`
  uniform vec4 eaveClock;
  uniform vec3 eaveDye;
  float eaveArrival(float a){
    // Start on the two long sides, meet at the ends. A return wave
    // sweeps from the short sides into the simultaneous third break.
    return acos(clamp(cos(2.*a),-1.,1.))*.318309886;
  }
  float eaveStart(float progress,float layer){
    if(layer<.5)return eaveClock.y*progress;
    if(layer<1.5)return mix(eaveClock.y,eaveClock.z,1.-progress);
    return eaveClock.z;
  }
  float eaveGlow(float angle){
    if(eaveClock.w<=.001)return 0.;
    float progress=eaveArrival(angle),energy=0.;
    for(int j=0;j<3;j++){
      float t=eaveClock.x-eaveStart(progress,float(j));
      float pulse=smoothstep(.0,.08,t)*(1.-smoothstep(.39,j==2?3.51:2.72,t));
      energy+=pulse*(j==2?.72:.45);
    }
    return energy*eaveClock.w;
  }
`

// A short luminous trail, projected from both ends in world coordinates.
// Emission, cooling and gravity depend only on the song clock, so a seek
// restores the complete curtain even on its first frame.
const vertex=`
  ${eaveScore}
  uniform float pixel;
  attribute vec4 rail,grain;
  centroid varying vec2 trail;
  centroid varying vec3 colour;
  vec3 ember(float t,vec3 velocity,float drag){
    float age=(1.-exp(-drag*t))/drag;
    vec3 p=rail.xyz+velocity*age;
    p.y-=9.81*(t-age)/drag;
    p.xz+=vec2(.43,-.16)*t*t;
    return p;
  }
  void main(){
    gl_Position=vec4(2.,2.,2.,1.);
    float layer=floor(grain.x);
    float k=fract(grain.x);
    float angle=abs(rail.w)-.01;
    bool exterior=rail.w>0.;
    float delay=eaveStart(eaveArrival(angle),layer);
    float age=eaveClock.x-delay-k*k*(layer>1.5?(exterior?1.58:1.31):.74);
    float life=1.58+1.38*grain.y+.27*step(1.5,layer);
    if(age<=0.||age>=life)return;
    vec2 along=vec2(cos(angle),-sin(angle));
    vec2 radial=vec2(sin(angle),cos(angle))*sign(rail.w);
    float wind=sin(7.*angle+2.3*delay);
    float fall=-(.94+grain.w*3.62);
    float reach=(exterior?3.5:2.6)+grain.z*(exterior?7.8:5.6);
    // A few raised comets draw the scalloped upper edge on the answer.
    if(layer>1.5&&grain.z>.69){
      fall=8.+10.*pow(.5+.5*cos(16.*angle),2.)+2.*grain.w;
      reach*=1.47;
    }
    vec2 drift=radial*reach+along*((grain.w-.5)*5.6+wind*1.14);
    vec3 velocity=vec3(drift.x,fall,drift.y);
    float drag=.16+.29*grain.z;
    vec3 p=ember(age,velocity,drag);
    float burn=smoothstep(0.,.042,age)*(1.-smoothstep(.57,1.,age/life));
    burn*=smoothstep(exterior?9.:16.,exterior?18.:25.,p.y);
    vec4 head=viewMatrix*vec4(p,1.);
    if(head.z>-.8||burn<.001)return;
    // A seat just behind a rail must still see the screen and the 100.
    vec3 toSign=vec3(0.,32.,0.)-cameraPosition;
    vec3 toHead=p-cameraPosition;
    float marker=dot(toSign,toHead)/max(dot(toHead,toHead),.001);
    vec3 sep=(toSign-marker*toHead)/vec3(41.,23.,29.);
    float cover=(1.-smoothstep(.66,1.61,length(sep)))*smoothstep(1.,1.25,marker);
    if(!exterior)burn*=1.-.94*cover;
    float secondsBack=.081+.163*grain.y*grain.y+(exterior?.133:0.);
    vec3 old=ember(max(0.,age-secondsBack),velocity,drag);
    vec4 tail=viewMatrix*vec4(old,1.);
    if(tail.z>-.1)return;
    vec2 d=head.xy-tail.xy*(head.z/tail.z);
    float radius=(exterior?.123:.066)+.057*grain.w;
    float pixelSize=-head.z/(.5*pixel*projectionMatrix[1][1]);
    float width=max((exterior?1.24:.93)*pixelSize,radius);
    vec2 axis=normalize(d+vec2(.00001,.00002));
    float f=position.y;
    vec4 eye=mix(head,tail,f);
    eye.xy+=(vec2(-axis.y,axis.x)*position.x+axis*(1.-2.*f))*width;
    gl_Position=projectionMatrix*eye;
    float glitter=.73+.27*cos(26.*age+148.*grain.z);
    float hot=.14+.64*exp(-1.58*age)+.23*grain.z;
    vec3 c=mix(eaveDye,vec3(1.,.86,.62),hot*.72);
    if(exterior)c=mix(eaveDye*vec3(1.,.72,.51),vec3(1.,.91,.63),hot*.46)*2.;
    float lod=min(1.,radius/width);
    colour=c*burn*glitter*eaveClock.w*mix(.35,1.,lod)*smoothstep(3.,17.,-head.z);
    trail=position.xy;
  }
`
const fragment=`
  centroid varying vec2 trail;
  centroid varying vec3 colour;
  void main(){
    float f=clamp(trail.y,0.,1.);
    float glow=exp(-4.5*trail.x*trail.x);
    float tip=exp(-42.*(f-.16)*(f-.16));
    gl_FragColor=vec4(clamp(colour,0.,3.)*glow*(.51+1.18*tip)*(1.-f*f),1.);
  }
`
export function eaveRain(uniforms){
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3))
  g.setIndex([0,1,2,0,2,3])
  const rail=[],grain=[]
  let seed=36073
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  for(const outward of [-1,1])for(let bay=0;bay<eaveBays;bay++){
    const size=outward>0?90:54
    for(let i=0;i<size;i++){
      const a=(bay+rnd())*2*Math.PI/eaveBays
      const edge=outward>0?60.8:4.9
      const h=outward>0?49.04:roofHeight(a,0)-1.33
      rail.push(...standPoint(a,edge,h),outward*(a+.01))
      const layer=i<size*.28?0:i<size*.56?1:2
      grain.push(layer+rnd()*.999,rnd(),rnd(),rnd())
    }
  }
  g.setAttribute('rail',new T.InstancedBufferAttribute(new Float32Array(rail),4))
  g.setAttribute('grain',new T.InstancedBufferAttribute(new Float32Array(grain),4))
  g.instanceCount=rail.length/4
  const sheet=new T.Mesh(g,new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true}))
  sheet.name='场馆 · 双檐流金'
  sheet.frustumCulled=false;sheet.layers.set(1);sheet.renderOrder=8
  return sheet
}
