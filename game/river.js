import * as T from './lib/three.module.min.js'
import {airUniforms} from './weather-light.js'
import {deck} from './layout.js'

// The hammered face, socket, grip and ferrules are fitted in local space.
// Light bands are evaluated from the reflected view direction so they
// slide across the bevels as either the sculpture or the viewer turns.
function silhouette(){
  const blade=new T.Shape()
  blade.moveTo(-.92,3.23)
  blade.lineTo(.53,3.23)
  blade.bezierCurveTo(1.39,3.2,2.14,3.46,2.87,4.09)
  blade.bezierCurveTo(3.56,2.94,3.62,1.28,2.79,-.01)
  blade.bezierCurveTo(2.06,1.34,1.32,1.84,.45,1.86)
  blade.lineTo(-.92,1.86)
  blade.closePath()
  const head=new T.ExtrudeGeometry(blade,{depth:.36,steps:1,bevelSegments:4,bevelSize:.106,bevelThickness:.121,curveSegments:20})
  head.translate(0,0,-.18)
  const grip=new T.LatheGeometry([
    [0,-4],[.22,-4],[.32,-3.96],[.34,-3.77],[.24,-3.63],[.2,-3.49],[.19,-1.77],[.23,-1.62],
    [.22,-1.42],[.18,-1.32],[.2,.8],[.27,1.26],[.39,1.34],[.39,1.53],[.31,1.66],
    [.41,1.83],[.42,3.36],[.35,3.52],[.34,3.65],[.2,3.78],[0,3.79]
  ].map(p=>new T.Vector2(...p)),32)
  const stud=new T.SphereGeometry(.25,16,10)
  return [head,grip,stud]
}

const vertexShader=`
  varying vec3 v,normalW,local;
  void main(){
    v=(modelMatrix*vec4(position,1.)).xyz;
    normalW=mat3(modelMatrix)*normal;
    local=position;
    gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
  }
`
const fragmentShader=`
  ${airUniforms}
  uniform float side;
  varying vec3 v,normalW,local;
  void main(){
    if(v.y<${deck.y})discard;
    vec3 eye=normalize(cameraPosition-v);
    vec3 n=normalize(normalW);
    vec3 r=reflect(-eye,n);
    vec2 p=local.xy;
    float silver=mix(step(0.,side),step(side,0.),airWave.z);
    vec3 metal=mix(airLow,airHigh,silver);
    float gleam=pow(.5+.5*cos(6.21*r.x+4.45*r.y-.73*air.y+p.y*1.82+.84*p.x),5.);
    float fresnel=pow(1.-abs(dot(n,eye)),2.);
    float highlight=pow(max(0.,dot(r,normalize(vec3(.32,.58,.72)))),8.);
    float beat=airWave.y*exp(-abs(airWave.x-.24-.09*side)*5.);
    vec3 tint=metal*(.21+.67*gleam+.17*fresnel+.28*beat);
    vec3 white=mix(metal,vec3(1.),.54);
    tint+=white*(.25*highlight+.27*gleam+.39*fresnel);
    if(p.x>.43){
      float d=p.x+.14*(p.y-2.)*(p.y-2.);
      float rim=smoothstep(3.09,3.19,d);
      float inset=exp(-abs(d-2.96)*37.);
      float radius=length(p-vec2(1.62,2.49));
      float a=atan(p.y-2.49,p.x-1.62);
      float filigree=.41+.11*cos(6.*a)+.046*sin(12.*a);
      float pattern=exp(-abs(radius-filigree)*43.)+exp(-abs(radius-.22)*48.);
      tint*=.86-.76*inset;
      tint+=white*(.34*rim+.55*pattern);
    }
    if(p.y<1.26&&abs(p.x)<.41){
      float spiral=sin(p.y*19.+atan(local.z,p.x)*3.);
      float wrap=.41+.32*spiral;
      float ridge=step(.76,spiral);
      float band=step(-1.7,p.y)-step(-1.38,p.y)+step(-3.91,p.y)-step(-3.68,p.y);
      tint*=.25+.52*wrap+.69*band;
      tint+=metal*(.15*ridge+.21*band);
    }
    float water=exp(-abs(v.y-${deck.y})*2.9);
    gl_FragColor=vec4(tint+white*water,1.);
  }
`

// Fan-shaped water arcs against the lower deck. Each point is sampled
// on its own parabola so there is no live particle state after a seek.
function fountain(u){
  const n=12600,g=new T.BufferGeometry(),seed=new Float32Array(n*3)
  let state=49232
  for(let i=0;i<n*3;i++)seed[i]=(state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296
  g.setAttribute('position',new T.BufferAttribute(seed,3))
  const m=new T.ShaderMaterial({uniforms:u,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      ${airUniforms}
      uniform float pixel;
      varying vec3 water;
      void main(){
        float silver=step(.5,position.x),side=2.*silver-1.;
        float az=fract(position.x*2.)*6.2831853;
        float beat=airWave.y*exp(-abs(airWave.x-.38-.37*position.z)*4.);
        float t=fract(position.y+air.y*(.75+.31*position.z));
        float d=sin(az*7.+air.y*1.27);
        float range=1.47+2.56*position.z+1.67*air.w;
        float r=1.3+t*range*(.64+.36*d);
        vec2 centre=mix(airPair.xy,airPair.zw,silver);
        centre.x+=side*air.w*8.4;
        vec2 p=centre+vec2(cos(az),sin(az))*r;
        float h=(.63+.88*position.z+.76*d+.92*beat)*(.34+air.z)+air.w*6.;
        vec4 mv=viewMatrix*vec4(p.x,${deck.y}+.12+h*4.*t*(1.-t),p.y,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(pixel*projectionMatrix[1][1]*(.026+.037*position.z)/max(1.,-mv.z),1.32,9.);
        vec3 c=mix(airLow,airHigh,mix(silver,1.-silver,airWave.z)*(1.-.84*air.w));
        float alpha=smoothstep(.0,.17,t)*(1.-smoothstep(.81,1.,t));
        water=mix(c,vec3(1.),.21*position.z)*air.x*alpha*(.22+.37*beat+.21*air.w);
      }
    `,
    fragmentShader:`
      varying vec3 water;
      void main(){
        vec2 p=2.*gl_PointCoord-1.;
        gl_FragColor=vec4(water*exp(-4.5*dot(p,p)),1.);
      }
    `})
  const jets=new T.Points(g,m)
  jets.frustumCulled=false
  jets.renderOrder=5
  return jets
}
export function river(u){
  const group=new T.Group()
  group.name='金斧子银斧子 · 河神的考题'
  const [head,grip,stud]=silhouette()
  const sculptures=[-1,1].map(side=>{
    const piece=new T.Group()
    const m=new T.ShaderMaterial({uniforms:{...u,side:{value:side}},vertexShader,fragmentShader})
    piece.add(new T.Mesh(head,m),new T.Mesh(grip,m))
    for(const dir of [-1,1]){
      const boss=new T.Mesh(stud,m)
      boss.position.set(0,2.55,dir*.36)
      piece.add(boss)
    }
    piece.scale.x=side
    group.add(piece)
    return piece
  })
  group.add(fountain(u))
  group.traverse(x=>x.layers.set(1))
  group.userData.pose=({pair})=>{
    for(const [i,piece] of sculptures.entries()){
      const {x,y,z,yaw,roll,lift}=pair[i]
      piece.visible=lift>0
      piece.rotation.set(0,yaw,roll,'ZXY')
      piece.position.set(x,y,z)
    }
  }
  return group
}
