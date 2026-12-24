import * as T from './lib/three.module.min.js'
import {deck} from './layout.js'
import {airUniforms} from './weather-light.js'

// A kinetic rose assembled from 48 curved silk leaves. They are anchored
// around the centre lift, never across it. The original fold is recovered
// exactly when the vocal returns after the rest.
const vertex=`
  ${airUniforms}
  uniform float size;
  attribute vec4 petal;
  varying vec2 coords;
  varying vec3 light;
  varying float opacity;
  const float tau=6.283185;
  mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
  void main(){
    float s=air.y,layer=petal.x,angle=petal.y,seed=petal.z;
    float u=2.*uv.x-1.,v=uv.y;
    float roll=.43*layer-.49*air.z+.03*sin(s*.48+seed);
    angle+=roll;
    float phase=seed*12.+s*.79;
    float release=smoothstep(.05+.19*seed,.89+.11*seed,airWave.z);
    float open=smoothstep(.42*(1.-layer),.92-.31*layer,air.z);
    float pulse=airWave.y*exp(-abs(airWave.x-.29-.72*layer)*4.);
    float width=petal.w*(.09+.91*pow(max(.001,sin(2.54*v)),.66));
    float twist=.082*sin(phase+v*3.)+.56*(1.-layer);
    float curled=u*u*v*(1.57-.38*layer);
    float fold=.012+.79*open+.053*pulse;
    float lengthwise=5.22+2.16*layer;
    float base=5.92+layer*(3.24+4.62*air.z);
    float bent=v*(.35+.65*v);
    float radial=lengthwise*((.16*layer-.19)*v+(.33+.66*layer)*fold*bent)+curled*.62;
    float height=lengthwise*v*(1.05-.61*fold*layer)+.94*sin(v*3.14)-curled;
    height+=v*(1.61*(seed-.5)+.26*sin(u*7.8+phase)+.42*pulse);
    float fadeIn=smoothstep(.01+.24*layer,.42+.31*layer,air.x);
    float shift=smoothstep(211.2,217.,s)*(1.-smoothstep(217.37,220.1,s));
    float tilt=release*(2.3+3.14*seed);
    vec3 q=vec3(radial+twist*u*v,height,u*width);
    q.yz=rot(tilt)*q.yz;
    q.xz=rot(.26*u*v+tilt*.61)*q.xz;
    q*=mix(.063,1.,fadeIn)*(1.-release*.63)*size;
    q.x+=base+release*(8.+21.*seed);
    q.y+=${deck.y+.068}+release*(5.1+11.2*petal.x+4.4*sin(phase));
    q.y+=release*shift*(.6+1.4*seed);
    q.xz=rot(angle+release*(1.53+seed))*q.xz;
    vec4 mv=viewMatrix*vec4(q,1.);
    gl_Position=projectionMatrix*mv;
    float safe=1.-smoothstep(2.4,6.4,length(q.xz));
    float facing=dot(normalize(vec3(q.x,0.,q.z)),normalize(vec3(cameraPosition.x+.001,0.,cameraPosition.z)));
    float front=smoothstep(.33,.96,facing)*(1.-smoothstep(13.,41.,cameraPosition.y));
    float curtain=1.-.973*front*(1.-.69*release);
    float rim=.13+.42*v+.13*cos(u*2.+phase*.77);
    light=mix(airLow,airHigh,clamp(.67*rim+.16*pulse-.29*layer,0.,1.))*(.44+.39*pulse+.26*open);
    opacity=(1.-safe)*fadeIn*air.x*curtain*(.24+.27*seed+.42*release);
    opacity*=smoothstep(1.4,5.,-mv.z)*smoothstep(${deck.y},4.16,q.y);
    coords=vec2(u,v);
  }
`
const fragment=`
  varying vec2 coords;
  varying vec3 light;
  varying float opacity;
  void main(){
    float x=coords.x,y=coords.y;
    float edge=min(1.-abs(x),1.-y);
    float seam=exp(-edge*53.);
    float hem=exp(-edge*14.);
    float stitch=.5+.5*cos(117.*x+7.*sin(y*3.31+x*4.));
    float rib=pow(.5+.5*cos(24.*x+.44*sin(x*11.+y*5.)),6.);
    float fabric=.28+.51*pow(y,2.)+.29*hem+.19*rib+.091*stitch;
    vec3 c=light*fabric+vec3(1.01,.36,.21)*seam;
    gl_FragColor=vec4(c,opacity*(.49+.34*y+.23*hem));
  }
`
function petals(u){
  const plane=new T.PlaneGeometry(1,1,32,21),g=new T.InstancedBufferGeometry()
  g.setIndex(plane.index)
  g.setAttribute('position',plane.attributes.position)
  g.setAttribute('uv',plane.attributes.uv)
  const data=[]
  for(const [i,n] of [7,10,14,17].entries()){
    for(let j=0;j<n;j++){
      const phase=(j*.618+i*.407)%1
      data.push(i/3,j*2*Math.PI/n+i*1.81,phase,3.6+1.7*i/3)
    }
  }
  g.instanceCount=data.length/4
  g.setAttribute('petal',new T.InstancedBufferAttribute(new Float32Array(data),4))
  const material=new T.ShaderMaterial({uniforms:u,transparent:true,blending:T.AdditiveBlending,
    depthWrite:false,side:T.DoubleSide,forceSinglePass:true,vertexShader:vertex,fragmentShader:fragment})
  return new T.Mesh(g,material)
}

export function silkRose(u){
  const uniforms={...u,size:{value:1}}
  const mesh=petals(uniforms)
  mesh.layers.set(1)
  mesh.renderOrder=4
  mesh.frustumCulled=false
  mesh.name='其实 · 花瓣逆流'
  mesh.userData.pose=state=>{uniforms.size.value=state.size}
  return mesh
}
