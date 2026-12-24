import * as T from './lib/three.module.min.js'
import {airUniforms} from './weather-light.js'
import {canopy} from './layout.js'

// The 48-leaf silk flower remains on the lift. This separate, open-bottom
// structure traces the same folds above the truss. The innermost petals
// stay furled longer. A returning petal follows its old path in reverse.
export const roseRings=[4,6,8,11,14,18]
export const roseTurn=`
  float roseAngle(float s){return .086*(s-198.49)+.17*sin(.23*(s-198.49));}
  float roseLift(float s){
    return smoothstep(155.61,168.49,s)*(1.-smoothstep(225.82,235.8,s));
  }
`
const vertex=`
  ${airUniforms}
  ${roseTurn}
  attribute vec4 leaf;
  centroid varying vec4 silk;
  centroid varying vec4 dye;
  const float pi=3.14159265;
  void main(){
    float s=air.y,layer=leaf.x,seed=leaf.w;
    float x=uv.x*2.-1.,v=uv.y;
    float swirl=roseAngle(s);
    float pulse=airWave.y*exp(-abs(airWave.x-.22-.64*layer)*3.6);
    float reveal=smoothstep(.37*(1.-layer),.77-.22*layer,roseLift(s));
    float open=smoothstep(.44*(1.-layer),1.-.32*layer,air.z);
    float scatter=smoothstep(.02+.28*seed,.86+.14*seed,airWave.z);
    float phase=leaf.y*2.+seed*5.+.57*s;
    // A short throat, a cupped belly and an irregular rolled top edge.
    // The outside returns down past the lip at full bloom.
    float cup=sin(pi*v);
    float edge=x*x;
    float lip=smoothstep(.58,.99,v);
    float roll=lip*(3.8+4.*layer+2.6*seed);
    float width=.32+.84*pow(max(.001,sin(2.54*v)),.64);
    float flutter=sin(x*5.2+phase)+.33*sin(x*12.5+phase*.61);
    float r=6.+44.*layer;
    r+=v*(7.+16.*layer)+(6.+12.*layer)*cup;
    r+=open*(v*v*(6.+49.*layer)+layer*9.*v+roll*.74);
    r+=edge*v*(3.+8.*layer)-6.*v*lip*(1.-layer);
    r+=v*(.81*flutter+.94*pulse);
    float y=v*(59.+8.*(1.-layer)-layer*open*38.+5.*seed);
    y+=cup*(7.4+12.*layer*open)-roll*(.36+layer*open);
    y+=v*(3.2*flutter-8.4*edge+2.1*pulse+3.*sin(leaf.y*3.+.74));
    float a=leaf.y+swirl+.81*layer+.57*(v-.47)*(1.-layer*.65);
    a+=x*leaf.z*width+.23*(1.-v)*(1.-layer)+.023*flutter*v;
    // A raised petal can detach, tumble and curl back on the same note.
    float toss=scatter*(2.3+4.*seed);
    float radius=6.+50.*layer;
    vec2 q=vec2(r-radius,y-(28.-15.*layer));
    q=mat2(cos(toss),sin(toss),-sin(toss),cos(toss))*q;
    q*=1.-scatter*.72;
    r=radius+q.x+scatter*(44.+70.*seed);
    y=q.y+(28.-15.*layer)+scatter*(23.+34.*layer+13.*sin(phase));
    a+=scatter*(.6+1.4*seed);
    vec3 p=vec3(r*sin(a)*1.08,56.+reveal*(4.+y),r*cos(a));
    vec4 mv=viewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*mv;
    float fade=reveal*roseLift(s)*air.x*smoothstep(3.,24.,-mv.z);
    // Keep a clear sightline to the red letters on a high flyover.
    vec3 sight=p-cameraPosition;
    float hit=(${canopy.height.toFixed(1)}-cameraPosition.y)/min(-.001,sight.y);
    vec2 roof=abs(cameraPosition.xz+hit*sight.xz)-vec2(29.,14.);
    float veil=smoothstep(-3.,12.,max(roof.x,roof.y));
    if(sight.y<-.02&&hit>1.)fade*=mix(.043,1.,veil);
    float key=.5+.5*cos(a*2.+swirl+.64*v);
    float wave=.5+.5*sin(3.7*v+6.*x+phase);
    float gleam=pow(key,5.)*(.41+.59*wave);
    silk=vec4(x,v,layer,seed);
    dye=vec4(gleam,pulse,scatter,fade);
  }`

const fragment=`
  centroid varying vec4 silk;
  centroid varying vec4 dye;
  void main(){
    float x=silk.x,v=silk.y,layer=silk.z;
    float lit=dye.x,beat=dye.y,scatter=dye.z;
    float roll=min(1.-v,(1.-abs(x))*.52);
    float aa=max(.0004,fwidth(roll));
    float edge=exp(-max(0.,roll)/(.006+.33*aa))*.014/(.014+.48*aa);
    float rim=exp(-max(0.,roll)*15.);
    float along=x+.048*sin(x*4.+3.*v+silk.w*6.);
    float wav=along*48.+1.41*sin(along*14.+v*2.7);
    float fine=1.-smoothstep(.65,3.25,fwidth(wav));
    float thread=pow(.5+.5*cos(wav),5.)*fine;
    float fold=.5+.5*sin(7.*along+v*2.6+silk.w*7.);
    float fabric=(.19+.51*fold+.49*lit+.26*thread)*(.3+.7*v);
    vec3 red=mix(vec3(1.,.015,.042),vec3(.69,.006,.138),layer);
    vec3 satin=mix(red,vec3(1.,.27,.072),clamp(.42*lit+.33*beat+.31*scatter,0.,1.));
    vec3 gold=mix(vec3(1.,.16,.12),vec3(1.,.77,.36),.46+.38*lit+.14*beat);
    vec3 c=satin*fabric*(.33+.13*beat);
    c+=red*rim*(.32+.36*lit);
    c+=gold*edge*(.74+1.34*lit+.42*beat)*smoothstep(.0,.46,v);
    gl_FragColor=vec4(c,dye.w*(.46+.41*scatter));
  }`

export function skyRose(u){
  const plane=new T.PlaneGeometry(1,1,24,18)
  const g=new T.InstancedBufferGeometry()
  g.setIndex(plane.index)
  g.setAttribute('position',plane.attributes.position)
  g.setAttribute('uv',plane.attributes.uv)
  const rows=[]
  roseRings.forEach((count,j)=>{
    for(let i=0;i<count;i++){
      const seed=(.61803398875*i+.317*j)%1
      const theta=2*Math.PI*i/count+2.39996*j
      rows.push(j/(roseRings.length-1),theta,Math.PI/count*(1.12+.21*seed),seed)
    }
  })
  g.instanceCount=rows.length/4
  g.setAttribute('leaf',new T.InstancedBufferAttribute(new Float32Array(rows),4))
  const rose=new T.Mesh(g,new T.ShaderMaterial({
    uniforms:u,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,forceSinglePass:true
  }))
  rose.layers.set(1)
  rose.name='其实 · 穹顶玫瑰'
  rose.frustumCulled=false
  rose.renderOrder=3
  return rose
}
