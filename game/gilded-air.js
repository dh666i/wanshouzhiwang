import * as T from './lib/three.module.min.js'
import {airUniforms} from './weather-light.js'
import {deck} from './layout.js'

// Grain coordinates are stable across seeks. The dunes and the fountain
// share the random samples but run only the shader needed for this number.
function seedBuffer(count){
  let seed=935777
  const out=new Float32Array(count*4)
  for(let i=0;i<out.length;i++){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    out[i]=seed/4294967296
  }
  return out
}

const header=`
  ${airUniforms}
  uniform vec4 scoreMix;
  uniform float pixel,media;
  attribute vec4 grain;
  varying vec3 tint;
  const float tau=6.2831853;
  float flash(float phase,float width){
    return airWave.y*exp(-abs(airWave.x-phase)*width);
  }
`

// High gusts bend several crests in opposite directions over the terraces.
// The narrow lip and the diffuse grains below it use the same wind field.
const dunes=`
  vec3 dune(float a,float layer,float t,float storm){
    float wave=3.*a+1.25*layer-t*.8;
    float crest=.5+.5*sin(wave+.59*sin(4.*a+t*.37));
    float fan=.5+.5*sin(6.*a-t*1.14+1.14*layer);
    float ripple=sin(13.*a-.38*t+1.87*layer);
    float height=6.4+layer*5.1+crest*(4.1+storm*14.)+fan*(3.3+storm*5.8);
    float r=-15.+layer*9.+5.*fan+.75*ripple;
    return vec3(r,height+1.41*ripple,crest);
  }
`
const sand=header+dunes+`
  varying vec2 tilt;
  void main(){
    float time=air.y,storm=air.w;
    float flow=grain.x*tau;
    float layer=floor(grain.y*3.);
    float offset=fract(grain.y*3.);
    float seed=grain.w*tau;
    float a=flow+.153*time+.041*sin(time*.56+seed)*grain.z;
    vec3 ridge=dune(a,layer,time,storm);
    float crest=ridge.z;
    float thickness=(2.6+5.*air.z+layer)*grain.z*grain.z;
    float curl=sin(flow*9.1+offset*4.+time*.95);
    float rising=step(.74,offset);
    float y=ridge.y+thickness*mix(-1.,.89*curl,rising);
    float r=ridge.x+.69*thickness+(3.9+3.*layer)*(offset-.5);
    vec3 p=vec3((94.+r)*sin(a),y,(64.+r)*cos(a));
    vec4 v=viewMatrix*vec4(p,1.);
    float z=-v.z;
    gl_Position=projectionMatrix*v;
    float zz=.5*pixel*projectionMatrix[1][1]/max(1.,z);
    float mote=.081+.134*offset*offset+.114*grain.w;
    float blur=step(.94,grain.z);
    gl_PointSize=clamp(zz*(mote+blur*3.1),1.31,mix(8.,43.,blur));
    float closeFade=smoothstep(6.,28.,z)*smoothstep(2.,6.,y);
    float side=dot(normalize(cameraPosition.xz-p.xz+vec2(.001)),vec2(sin(a),cos(a)));
    float nearSide=mix(1.,.26,smoothstep(-.39,.32,side));
    float cover=air.x*closeFade*nearSide*min(1.,zz*.34);
    float billow=.5+.5*sin(8.*a-2.*time+1.2*layer+2.*crest);
    float beat=scoreMix.y*pow(.5+.5*cos(2.*a-1.57*scoreMix.z),3.);
    float shine=flash(1.48+.18*layer+.47*crest,4.5);
    float edge=pow(1.-grain.z,4.);
    float hot=.43+.38*billow+.47*edge+.76*shine+.26*beat+.31*storm;
    float glint=pow(.5+.5*sin(time*3.4+seed+4.*curl),6.);
    vec3 hue=mix(airLow,airHigh,.19+.31*crest+.46*edge);
    tint=mix(hue,vec3(1.,.84,.46),glint*.45)*hot*cover*(.28+.42*grain.w+.31*glint);
    tint*=mix(1.,.025,blur);
    tilt=vec2(cos(.47*crest+.22*curl),sin(.47*crest+.22*curl));
  }
`
const sandGrain=`
  varying vec3 tint;
  varying vec2 tilt;
  void main(){
    vec2 p=gl_PointCoord*2.-1.;
    vec2 q=mat2(tilt.x,tilt.y,-tilt.y,tilt.x)*p;
    q.y*=1.53;
    float d=dot(q,q);
    gl_FragColor=vec4(tint*(exp(-3.9*d)+.13*exp(-1.4*d))*(1.-smoothstep(.53,1.,d)),1.);
  }
`

// A broad windblown shoulder under each lip. Radial coordinates avoid
// any visible seam when looking out from the rear of the bowl.
const bankVertex=airUniforms+dunes+`
  attribute float row;
  varying vec4 duneUV;
  varying vec2 strength;
  void main(){
    float a=uv.x*6.2831853;
    vec2 axis=vec2(sin(a),cos(a));
    vec3 ridge=dune(a,row,air.y,air.w);
    float d=uv.y-.66;
    float r=ridge.x-7.*d+1.8*sin(a*8.+air.y*.6+2.*d)*d;
    float y=ridge.y+d*(13.+12.*air.w+1.3*row);
    vec3 p=vec3((94.+r)*axis.x,y,(64.+r)*axis.y);
    vec4 v=viewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*v;
    float side=dot(normalize(cameraPosition.xz-p.xz+vec2(.001)),axis);
    float visible=(1.-smoothstep(-.53,.26,side))*smoothstep(12.,42.,-v.z);
    float pulse=airWave.y*exp(-abs(airWave.x-1.38-.17*row-.47*ridge.z)*3.);
    strength=vec2(visible*smoothstep(2.,8.,y),pulse);
    duneUV=vec4(axis,d,ridge.z);
  }
`
const bankFragment=airUniforms+`
  uniform sampler2D mist;
  varying vec4 duneUV;
  varying vec2 strength;
  void main(){
    vec2 p=duneUV.xy;
    float height=duneUV.z;
    float crest=duneUV.w;
    float t=air.y;
    vec2 dir=vec2(-p.y,p.x);
    vec2 uv=p+.78*height*dir;
    vec2 wind=vec2(cos(t*.087),sin(t*.087));
    float cloud=texture2D(mist,.97*uv+wind*.72).r;
    float sand=texture2D(mist,3.5*uv+.091*t+.23*cloud).r;
    float band=height-.051*(cloud-.5)-.02*(sand-.5);
    float rim=exp(-abs(band)*29.)+.37*exp(-abs(band+.078)*31.);
    float body=smoothstep(-.65,-.12,height)*(1.-smoothstep(-.06,.1,band));
    float spray=exp(-abs(band-.047)*7.)*smoothstep(.37,.85,cloud+.28*sand);
    float grain=.5+.5*cos(152.*height+7.*cloud+2.1*sand);
    float hot=.17+.39*crest+.45*sand+.56*strength.y;
    float gain=strength.x*air.x*(.67+.51*air.w);
    vec3 glow=vec3(1.,.25,.027)*(.26*body+.32*spray)*(.15+cloud);
    glow+=mix(airLow,airHigh,.43+.45*crest)*(.36*rim+.06*body*grain);
    gl_FragColor=vec4(glow*hot*gain,1.);
  }
`

export function dunesMesh(u){
  const g=new T.InstancedBufferGeometry()
  const strip=new T.PlaneGeometry(1,1,400,8)
  g.index=strip.index
  g.setAttribute('position',strip.attributes.position)
  g.setAttribute('uv',strip.attributes.uv)
  g.setAttribute('row',new T.InstancedBufferAttribute(new Float32Array([0,1,2]),1))
  g.instanceCount=3
  return drawField(g,u,bankVertex,bankFragment,true,'骆驼 · 流动的沙丘')
}

// Four corner fountains. The outer streams unfurl along each side of
// the stage, leaving the wall centre clear. They turn through the same
// arc on the way down. The streak length follows the signed flow clock.
const fountain=header+`
  varying vec2 st;
  const float floorY=${deck.y};
  vec3 path(float h,vec2 side,float span,float bank,float spin){
    float reach=smoothstep(.22,1.,h);
    float swell=sin(h*3.14159265);
    float thread=span*span*span;
    float lane=bank*1.9;
    float spiral=spin+5.*h;
    float roll=(.63+grain.w*1.73)*swell;
    float flare=reach*(.29+.71*air.w);
    float x=37.8-lane+9.*swell+roll*cos(spiral)-thread*31.5*flare;
    float z=21.8-.47*bank+8.4*swell+roll*sin(spiral)+thread*16.*flare;
    float peak=28.8+5.*cos(span*2.3)+14.7*air.w+1.8*bank;
    float y=floorY+h*peak+2.7*swell*grain.w;
    return vec3(x*side.x,y,z*side.y);
  }
  void main(){
    vec2 side=step(vec2(.5),fract(grain.x*vec2(1.,2.)))*2.-1.;
    float span=2.*fract(grain.x*4.)-1.;
    float bank=grain.z*2.-1.;
    float clock=air.y*(.28+.12*grain.w);
    float h=fract(grain.y+clock);
    float speed=2.*air.z-1.;
    float spin=grain.w*tau+span*3.+clock*2.9;
    vec3 p=path(h,side,span,bank,spin);
    vec3 slope=(path(h+.005,side,span,bank,spin)-p)*200.;
    vec4 v=viewMatrix*vec4(p,1.);
    float z=-v.z;
    vec3 d=mat3(viewMatrix)*slope;
    vec2 delta=d.xy+d.z*v.xy/max(.2,z);
    float norm=max(length(delta),.01);
    vec2 dir=delta/norm;
    float phase=grain.y*913.+media*(3.4+grain.z*3.)+h*8.;
    float twinkle=pow(.5+.5*cos(phase),8.);
    float hero=step(.93,grain.w);
    float radius=.034+.047*twinkle+.045*hero;
    float halfW=max(radius,1.48*z/(pixel*projectionMatrix[1][1]));
    float lengthM=halfW+.016*min(68.,norm)*abs(speed)*(.26+.74*grain.z);
    st=position.xy*2.;
    v.xy+=vec2(dir.y,-dir.x)*halfW*st.x+dir*lengthM*st.y;
    gl_Position=projectionMatrix*v;
    float meter=scoreMix.y*smoothstep(-.45,.87,cos(scoreMix.z*1.57+side.x+2.*side.y));
    float train=pow(.5+.5*cos(h*14.-clock*11.+4.*span+side.x),4.);
    float pulse=flash(.26+h*1.14+.28*bank,6.4);
    float edge=smoothstep(0.,.092,h)*(1.-smoothstep(.8,1.,h));
    float reveal=air.x*smoothstep(.0,.24,air.x-.31*h)*smoothstep(5.,20.,z);
    float heat=.19+.52*twinkle+.24*hero+.29*train+.43*meter+.55*pulse;
    float fade=min(1.,radius/halfW)*(1.+1.48*(1.-abs(speed)));
    vec3 hue=mix(airLow,airHigh,.27+.31*h+.38*grain.z);
    tint=mix(hue,vec3(1.,.91,.68),twinkle*.38)*heat*edge*fade*reveal;
  }
`
const glitter=`
  varying vec3 tint;
  varying vec2 st;
  void main(){
    float d=dot(st,st);
    float core=exp(-3.1*d)+.42*exp(-15.*d);
    gl_FragColor=vec4(tint*core*(1.-smoothstep(.61,1.,d)),1.);
  }
`

export function gildedAir(u,gold){
  const g=gold?new T.InstancedBufferGeometry():new T.BufferGeometry()
  const n=gold?18300:51000
  const seeds=seedBuffer(n)
  if(gold){
    const quad=new T.PlaneGeometry()
    g.index=quad.index
    g.setAttribute('position',quad.attributes.position)
    g.setAttribute('grain',new T.InstancedBufferAttribute(seeds,4))
    g.instanceCount=n
  }else{
    // Three.js uses the position count when submitting points.
    const buffer=new T.InterleavedBuffer(seeds,4)
    g.setAttribute('position',new T.InterleavedBufferAttribute(buffer,3,0))
    g.setAttribute('grain',new T.InterleavedBufferAttribute(buffer,4,0))
  }
  return gold?drawField(g,u,fountain,glitter,true,'淘金热 · 逆流金瀑'):
    drawField(g,u,sand,sandGrain,false,'骆驼 · 飞沙')
}

function drawField(g,u,vertexShader,fragmentShader,mesh,name){
  const material=new T.ShaderMaterial({
    uniforms:u,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    side:T.DoubleSide,vertexShader,fragmentShader
  })
  material.forceSinglePass=true
  const field=mesh?new T.Mesh(g,material):new T.Points(g,material)
  field.name=name
  field.frustumCulled=false
  field.layers.set(1)
  field.renderOrder=5
  return field
}
