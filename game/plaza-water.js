import * as T from './lib/three.module.min.js'
import {standPoint,ponds} from './layout.js'
import {canopySalvos} from './horizon-cues.js'
import {salvos,finaleBreak} from './concert-cues.js'
import {isHouseFilm} from './house-cues.js'
import {earlyLanterns,lanternReleases,lanternClimax} from './sky-cues.js'
import {snowMarks} from './weather-cues.js'

// The approaches to each of sixteen portals split four pools. Each nozzle
// and its landing stay within one bank. Distances are in the same polar
// system as the paving in exterior.js. Time is local to the recording.
const gates=ponds.gates,unit=2*Math.PI/gates
export const jetsPerPool=13
export const nozzleCount=4*gates*jetsPerPool
export const waterLifetime=6.42
const entries={}
function inject(id,at,color,power,style){
  const events=entries[id]??(entries[id]=[])
  const pulse=events.find(e=>Math.abs(at-e.at)<.16)
  if(pulse&&pulse.power>power)return
  const value={at,color,power,style}
  if(pulse)Object.assign(pulse,value)
  else events.push(value)
}
// Style 0 climbs from one side, 1 fans towards the outside, 2 returns
// along both paths, 3 is a synchronous crown. No free-running stopwatch.
for(const [id,items] of Object.entries(salvos)){
  if(isHouseFilm(+id)||+id===24||+id===21)continue
  for(const [s,key,dye,strength,breaks] of items){
    if(breaks)inject(id,s+breaks[0],dye,strength,3)
    else if(key==='spray'||key==='geyser'||key==='petals')
      inject(id,s,dye,strength*.79,key==='spray'?1:key==='geyser'?0:2)
  }
}
for(const [id,items] of Object.entries(canopySalvos)){
  for(const [s,breaks,color,,power] of items){
    inject(id,s,color,power*.72,1)
    inject(id,s+breaks[2],color,power*.92,2)
  }
}
for(const [i,s] of [...earlyLanterns,...lanternReleases].entries()){
  const returning=s>=lanternClimax
  const color=s<117.92?0x699fff:returning?0xff9e28:s>=209.23?0x31cddd:0xff7e1a
  const k=returning||s===190.4?1:s<168?.58:s>202?.46:.77
  inject(24,s,color,k,returning?(s===lanternClimax?1:3):i%3)
}
// Leave a still basin through the suspended snow. The thaw restarts
// both the drops within the bowl and the jets outside, on the same cue.
for(const [t,k] of [[snowMarks.first,.42],[snowMarks.second,.63],[snowMarks.third,.86],
    [285.99,.69],[296.18,.79],[303.04,.5],[snowMarks.release,1],[323.04,.69]])
  inject(21,t,0x77f4ff,k,k===1?3:0)
const extra=[
  [0,0xffb452,0,205.78,210.14,214.67,218,223.11],[0,0xff6336,2,231.72],
  [6,0x55efc7,0,204.03,215.6,224.82],[6,0xffcb58,2,210.02,220.42,229.42],
  [9,0x52caff,1,206.92,216.27],[9,0xffb335,0,214.42],
  [10,0xff8640,2,193.04,219.49,254.61],
  [11,0xffaf23,0,299.49,303.77,307.04,310.87,318.23],
  [17,0xff4b96,0,162.17,168.35],[18,0xffc35e,1,261.92,266.33,271.44,274.94],
  [19,0xff5233,0,255.94,270.2,276.06,281.98,292],[19,0xffc7af,1,273.1,284.7,295.74],
  [22,0xff3762,0,192.95,198.49,213.74,220.09],[27,0xffc549,1,164.58],
  [30,0x5bafff,0,250.5,258.95,267.12],[30,0xffb035,2,253.68,265.28,271.84,275.79],
  [34,0x2ee8ff,1,188.45,192.53,356.47,359.97,363.88],
  [35,0xffc257,1,64.06,finaleBreak],[35,0xffdda1,3,finaleBreak+2.36]
]
for(const [id,color,style,...times] of extra)for(const s of times)inject(id,s,color,style===3?1:.78,style)
export const waterScore=Object.fromEntries(Object.entries(entries).map(([id,cues])=>[id,cues.sort((a,b)=>a.at-b.at)]))
export const waterVoices=Math.max(...Object.values(waterScore).map(events=>Math.max(...events.map(
  ({at})=>events.filter(e=>e.at<=at&&e.at>at-waterLifetime).length))))

// Shared between ground and the mirrored arcs. Return signed distance to
// water. The edge rolls into the walkway before a jet can cross a footpath.
export const pondMask=`
  float pondEdge(float block,float distanceM){
    float lateral=(abs(block-${ponds.offset})-.136)*(distanceM+79.)*${unit};
    float end=max(151.-distanceM,distanceM-225.);
    float d=length(max(vec2(end,lateral)+2.2,0.))+min(max(end,lateral)+2.2,0.)-2.2;
    return max(d,3.1-abs(distanceM-187.5));
  }
`
export function waterJets(){
  const stageColor=new T.Color()
  const g=new T.InstancedBufferGeometry()
  const slices=26,points=[],faces=[]
  for(let j=0;j<=slices;j++){
    const k=j*2
    points.push(-1,j/slices,0,1,j/slices,0)
    if(j)faces.push(k-2,k-1,k,k,k-1,k+1)
  }
  g.setIndex(faces)
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  const bases=[],deltas=[],params=[]
  for(let v=0;v<waterVoices;v++)for(const mirror of [0,1]){
    for(let i=0;i<gates;i++)for(const sign of [-1,1])for(let row=0;row<2;row++){
      for(let j=0;j<jetsPerPool;j++){
        const f=j/(jetsPerPool-1),k=f*2-1
        const a=unit*(i+sign*(.108+.207*f))
        const r=156.4+39.3*row
        const start=standPoint(a,r,0)
        // Keep daylight between the falling strands. Converging to the
        // centre of the fan stacks the impact highlights from the street.
        const aim=standPoint(a+unit*sign*.011*Math.cos(Math.PI*f),r+10+6.1*(1-k*k),0)
        bases.push(...start,v)
        deltas.push(aim[0]-start[0],aim[2]-start[2],k,mirror)
        params.push(Math.sin(i*unit)**2,sign,row,(1+j*1.618+i*.133+row*.39+.157*sign)%1)
      }
    }
  }
  for(const [key,data] of Object.entries({basin:bases,reach:deltas,group:params}))
    g.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(data),4))
  const uniforms={
    wave:{value:Array.from({length:waterVoices},()=>new T.Vector4())},
    dye:{value:Array.from({length:waterVoices},()=>new T.Color())}
  }
  const mesh=new T.Mesh(g,new T.ShaderMaterial({
    uniforms,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
    blending:T.AdditiveBlending,vertexShader:waterVertex,fragmentShader:waterFragment
  }))
  mesh.layers.set(1)
  mesh.name='场馆 · 水岸喷泉'
  mesh.frustumCulled=false;mesh.renderOrder=4
  mesh.visible=false;g.instanceCount=0
  // The two sets of sites can also serve as ground ripples and spray.
  // Reuse the instance buffer; an impact follows the same ballistic
  // delay as the stream rather than touching the water at ignition.
  const landing=new T.InstancedBufferGeometry()
  // One soft patch for foam / rings, then small droplets. Keep both
  // passes on the existing instanced geometry, without an emitter loop.
  const quad=[],indices=[]
  for(let j=0;j<=12;j++){
    const n=j*4
    quad.push(-1,-1,j,1,-1,j,1,1,j,-1,1,j)
    indices.push(n,n+1,n+2,n,n+2,n+3)
  }
  landing.setIndex(indices)
  landing.setAttribute('position',new T.Float32BufferAttribute(quad,3))
  for(const name of ['basin','reach','group'])landing.setAttribute(name,g.attributes[name])
  landing.instanceCount=0
  const splash=new T.Mesh(landing,new T.ShaderMaterial({
    uniforms,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
    blending:T.AdditiveBlending,vertexShader:splashVertex,fragmentShader:splashFragment
  }))
  splash.name='场馆 · 水花与涟漪'
  splash.layers.set(1)
  splash.frustumCulled=false;splash.renderOrder=5
  mesh.add(splash)
  mesh.userData.pose=(q,on,plan)=>{
    const marks=on&&q&&!q.preview&&!q.pattern&&!q.recap&&waterScore[q.part.id]
    let voices=0
    const tail=marks?T.MathUtils.smoothstep((q.part.duration??Infinity)-q.s,0,.75):0
    const power=tail*(1-(q?.hold??0))*(1-(q?.houseUp??0))*(1-(q?.effect?.dark??0))*(q?.diamond?.blackout??1)
    if(power>.001)for(const mark of marks){
      // Subtracting the programme offset can leave a few picoseconds
      // either side of an exact selection on the recording clock.
      if(q.s<mark.at-1e-7)break
      const dt=Math.max(0,q.s-mark.at)
      if(dt>=waterLifetime-1e-7)continue
      const {style,color,power:strength}=mark
      const boost=plan?1+.19*plan.release+.15*plan.peak-.37*plan.prep:1
      uniforms.wave.value[voices].set(dt,strength,style,power*boost)
      uniforms.dye.value[voices].setHex(color)
      if(plan?.drive)uniforms.dye.value[voices].lerp(stageColor.setHex(plan.tint),.49*plan.peak)
      voices++
    }
    for(let i=voices;i<waterVoices;i++)uniforms.wave.value[i].set(0,0,0,0)
    landing.instanceCount=g.instanceCount=voices*2*nozzleCount
    mesh.visible=voices>0
  }
  return mesh
}

// A packet of water has constant horizontal speed and falls under
// gravity. At each vertex sample the pressure at emission, not now.
// The reflected strip is projected back onto the plane of the pools.
const jetPhysics=`
  uniform vec4 wave[${waterVoices}];
  uniform vec3 dye[${waterVoices}];
  attribute vec4 basin,reach,group;
  void timing(vec4 key,out float arrival,out float duration,out float interval){
    float band=reach.z,bank=group.z;
    float swell=1.-band*band;
    float delay;
    if(key.z<.5)delay=group.x*.72+.63*bank+.41*(1.+band*group.y);
    else if(key.z<1.5)delay=.32*group.x+.91*bank+.66*abs(band);
    else if(key.z<2.5)delay=.38*(1.-group.x)+.65*(1.-bank)+.69*swell;
    else delay=.14*bank+.09*group.x;
    float height=(1.2+6.4*key.y)*(.45+.55*swell)*(.92+.085*group.w-.21*bank);
    duration=sqrt(8.*height/9.81);
    arrival=key.x-delay;
    interval=.62+.54*key.y;
  }
`
const waterVertex=`
  ${jetPhysics}
  centroid varying vec4 jet;
  centroid varying vec4 light;
  centroid varying vec2 point;
  varying float waterMirror;
  void main(){
    int slot=int(basin.w);
    vec4 key=wave[slot];
    float u=position.y,band=reach.z,bank=group.z;
    float seed=group.w;
    float swell=1.-band*band;
    float arrival,duration,interval;
    timing(key,arrival,duration,interval);
    float speed=duration*.5*9.81;
    float seconds=u*duration;
    float launch=arrival-seconds;
    // The pressure falls in two stages. Keep a thin tail below the crest
    // as it leaves the nozzles, then let it separate into droplets.
    float spray=smoothstep(.0,.14,launch)*(1.-.87*smoothstep(interval-.35,interval,launch)
      -.13*smoothstep(interval-.16,interval+.57,launch));
    vec3 origin=basin.xyz;
    vec3 direction=vec3(reach.x/duration,speed,reach.y/duration);
    vec3 p=origin+direction*seconds;
    p.y-=4.905*seconds*seconds;
    vec3 tangent=direction-vec3(0.,9.81*seconds,0.);
    // Pressure variations are transported along the ballistic path.
    float wobble=sin(11.7*launch+seed*5.)+.39*cos(21.1*launch+5.*bank);
    p.xz+=vec2(.071,.029)*wobble*u*u;
    float h=1.-smoothstep(.13,.87,u);
    float width=.29+.16*key.y+.59*u*u+.36*pow(u,11.);
    vec3 beam=normalize(cross(tangent,cameraPosition-p)+vec3(.00001));
    // Keep the same handedness through the apex of the sheet.
    p+=beam*width*position.x;
    float spread=1.;
    if(reach.w>.5){
      // Reflect through y=-.04. The tiny offset lets the thin reflected
      // sheet sit on the paving geometry without depth flicker.
      float scale=(cameraPosition.y+.04)/max(.001,cameraPosition.y+.08+max(-.035,p.y));
      p.xz=mix(cameraPosition.xz,p.xz,scale);
      p.y=-.024;
      spread=.32*clamp(1.-.52*cameraPosition.y/43.,0.,1.);
    }
    float range=distance(p,cameraPosition);
    float fade=smoothstep(2.4,12.,range)*(1.-smoothstep(474.,690.,range));
    jet=vec4(position.xy,launch,seed);
    point=p.xz;
    waterMirror=reach.w;
    vec3 hue=mix(dye[slot],vec3(.87,.955,1.),.13+.17*h+.15*swell+.23*u*u);
    light=vec4(hue,spread*fade*key.w*key.y*spray*min(1.,1.19-.84*u+.14*h));
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }
`
const waterFragment=`
  ${pondMask}
  centroid varying vec4 jet;
  centroid varying vec4 light;
  centroid varying vec2 point;
  varying float waterMirror;
  float filaments(float x,float phase,float width,float aa){
    float span=width+aa;
    float d=(x+phase)/span;
    return exp(-d*d)*(width/span);
  }
  void main(){
    float x=jet.x,t=jet.y;
    float arc=36.*jet.z+jet.w*7.;
    float fleck=sin(arc+.91*sin(arc*.37+x*4.6));
    float grain=.5+.5*fleck*cos(arc*1.48+jet.w*4.7);
    float separation=smoothstep(.22,.98,t);
    // A smooth laminar core breaks into thin threads with independent
    // velocities. Filter the threads when the entire jet is subpixel.
    float aa=clamp(.34*fwidth(x),.0,.45);
    float jitter=.051*sin(arc*1.21+jet.w)+.034*cos(arc*.59+jet.w*4.);
    float core=filaments(x,jitter*separation,.134-.054*t,aa);
    float trail=exp(-5.6*x*x);
    float drift=pow(.5+.5*cos(arc*1.14+x*4.+grain),4.);
    float gap=(.29+.09*sin(arc*.38+jet.w*5.))*separation;
    float split=filaments(x,gap,.059,aa)*(.18+drift)+filaments(x,-gap*.91,.07,aa)*grain;
    split+=filaments(x,(.52+.07*fleck)*separation,.052,aa)*grain*.57;
    split+=filaments(x,(-.56+.06*sin(arc*.87))*separation,.055,aa)*drift*.88;
    float volume=(.26+.07*t)*trail+core*(.61+.58*grain)+t*drift*trail*.27;
    volume+=trail*.65*exp(-24.*t)+split*1.35*separation;
    // Clip the conjugate image to the same pools as the ground shader.
    if(waterMirror>.5){
      float d=length(point)-79.;
      if(d<118.||d>256.)discard;
      // Invert the exact oval with two bounded Newton steps.
      for(int i=0;i<2;i++){
        vec2 a=max(vec2(4.),vec2(94.,64.)+d);
        vec2 s=point/a;
        d+=(dot(s,s)-1.)/max(.0001,2.*dot(s,s/a));
      }
      float a=atan(point.x/(94.+d),point.y/(64.+d)+.000001);
      float block=abs(fract(a*2.54647909+.5)-.5);
      float edge=pondEdge(block,d);
      float wave=.5+.5*cos(5.7*d+63.*a+.97*jet.z+sin(3.8*d+21.*a));
      volume*=(1.-smoothstep(-.38,.02,edge))*(.16+1.33*wave*wave);
    }
    gl_FragColor=vec4(light.rgb*volume*(1.-smoothstep(.8,1.,abs(x))),light.a);
  }
`

const splashVertex=`
  ${jetPhysics}
  centroid varying vec4 surf,colour;
  varying float nonce;
  void main(){
    gl_Position=vec4(2.,2.,2.,1.);
    surf=vec4(0.);colour=vec4(0.);nonce=group.w;
    if(reach.w>.5&&position.z>0.)return;
    int slot=int(basin.w);
    vec4 key=wave[slot];
    float arrival,duration,interval;
    timing(key,arrival,duration,interval);
    float age=arrival-duration;
    float foam=1.-smoothstep(interval-.21,interval+.67,age);
    if(age<=0.||foam<=.001)return;
    float k=smoothstep(0.,.23,age)*foam;
    vec3 site=basin.xyz+vec3(reach.x,0.,reach.y);
    vec3 eye=cameraPosition-site;
    float d=length(eye);
    float fade=smoothstep(2.4,12.,d)*(1.-smoothstep(474.,690.,d));
    if(position.z>0.){
      if(d>=169.)return;
      // Fine spray leaves in a cone around the incoming jet. The age of
      // each drop is the time since its impact, including after a seek.
      float n=position.z,seed=group.w;
      float b=fract(.618034*n+seed);
      float phi=2.399963*n+6.283185*seed;
      float flight=(.38+.43*b)*(.74+.26*key.y);
      float t=fract(age/flight+fract(.4142*n+.61*seed))*flight;
      float launch=age-t;
      if(launch<0.||launch>interval+.22)return;
      vec2 v=normalize(reach.xy)*.96+vec2(cos(phi),sin(phi))*(.62+1.27*fract(n*.7549+seed));
      site.xz+=v*t;
      site.y=4.905*t*(flight-t)+.015;
      vec3 velocity=mat3(viewMatrix)*vec3(v.x,4.905*(flight-2.*t),v.y);
      vec2 along=normalize(velocity.xy+vec2(.00001));
      float width=.023+.027*fract(.2769*n+seed)+d*.00032;
      vec4 p=viewMatrix*vec4(site,1.);
      p.xy+=along*(position.y*(width+.017*length(velocity.xy)))+
        vec2(along.y,-along.x)*position.x*width;
      surf=vec4(position.xy,age,2.);
      float scale=1.-smoothstep(79.,169.,d);
      colour=vec4(mix(dye[slot],vec3(.82,.95,1.),.60),key.y*key.w*fade*k*scale);
      gl_Position=projectionMatrix*p;
      return;
    }else if(reach.w>.5){
      // Concentric waves in actual metres. Stop before the edge of the
      // nearest planting bed even on the shortest side of the ellipse.
      site.xz+=position.xy*2.46;
      site.y=-.012;
    }else{
      vec2 right=normalize(vec2(eye.z,-eye.x)+vec2(.00001));
      float scale=.54+.58*key.y;
      site.xz+=right*position.x*1.27*scale+reach.xy*(position.y+1.)*.019*scale;
      site.y=(1.+position.y)*scale*.49;
    }
    surf=vec4(position.xy,age,reach.w);
    colour=vec4(mix(dye[slot],vec3(.72,.89,1.),.36),key.y*key.w*k*fade);
    gl_Position=projectionMatrix*viewMatrix*vec4(site,1.);
  }
`
const splashFragment=`
  centroid varying vec4 surf,colour;
  varying float nonce;
  void main(){
    float x=surf.x,t=surf.z;
    float intensity;
    if(surf.w>1.5){
      intensity=.82*exp(-4.28*dot(surf.xy,surf.xy));
    }else if(surf.w>.5){
      float radius=length(surf.xy);
      float waves=radius*26.-12.*t+6.*nonce;
      float rise=1.-smoothstep(.46*t-.17,.46*t+.11,radius);
      float crest=pow(.5+.5*cos(waves),3.)*(1.-smoothstep(1.7,4.,fwidth(waves)));
      intensity=rise*(.032+.40*crest+.29*exp(-8.*radius))*(1.-smoothstep(.58,1.,radius));
    }else{
      float y=.5+.5*surf.y;
      float a=19.*x+5.1*y+7.6*nonce;
      float noise=sin(2.2*a-12.*t)*sin(a+13.*y+4.*t);
      float cloud=exp(-(x*x*5.32+y*3.85))*(1.+noise*.38);
      float drops=pow(.5+.5*cos(3.*a+noise+14.*t),4.)*pow(.5+.5*sin(52.*y+14.*x+23.*t),5.);
      intensity=cloud*(.48+.58*drops)*(1.-smoothstep(.52,1.,y));
    }
    gl_FragColor=vec4(colour.rgb*intensity,colour.w);
  }
`
