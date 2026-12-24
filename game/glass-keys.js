import * as T from './lib/three.module.min.js'
import {airUniforms} from './weather-light.js'
import {deck} from './layout.js'

// Two independent octaves on either side. Each translucent key has a
// dark foot, an illuminated bevel, a reflective core and a floating cap.
// Use a single draw for all 48 prisms and their level indicators.
function prisms(){
  const g=new T.InstancedBufferGeometry()
  const box=new T.BoxGeometry(1,1,1)
  g.setIndex(box.index)
  g.setAttribute('position',box.attributes.position)
  g.setAttribute('normal',box.attributes.normal)
  const keys=[]
  const white=[0,1,0,1,0,0,1,0,1,0,1,0]
  for(const side of [-1,1]){
    let j=0
    for(let n=0;n<24;n++){
      const short=white[n%12]
      const step=j-short*.5
      for(let cap=0;cap<2;cap++)keys.push(n,side,step,short+2*cap)
      if(!short)j++
    }
  }
  g.setAttribute('note',new T.InstancedBufferAttribute(new Float32Array(keys),4))
  g.instanceCount=keys.length/4
  return g
}

const placement=`
  ${airUniforms}
  uniform float amplitudes[24],movement;
  const float tau=6.2831853;
  vec3 keyboard(vec4 note,out float key,out float gain,out float height,out float angle,out float wide){
    float i=note.x,side=note.y;
    float band=1.-step(.5,movement);
    float span=mix(note.z/13.,i/23.,band);
    float shortKey=mod(note.w,2.)*(1.-band);
    key=amplitudes[int(i)];
    float kick=airWave.y*exp(-abs(airWave.x-span*.91)*4.9);
    float spiral=step(5.5,movement);
    float echo=step(3.5,movement)*(1.-step(4.5,movement));
    float room=step(2.5,movement)*(1.-step(3.5,movement));
    float tilt=step(4.5,movement)*(1.-step(5.5,movement));
    float x=6.4+23.1*span+(2.8-3.9*air.w)*room;
    float z=-3.81+9.82*span*span+1.17*shortKey;
    angle=-side*atan(.84*span);
    wide=mix(1.61-.66*shortKey,.69,band);
    float a=span*1.43;
    if(spiral>.5){
      x=6.1+22.9*sin(a);
      z=9.9-17.4*cos(a);
      angle=-side*atan(.76*tan(a));
    }
    if(band>.5){
      x=12.77+16.44*span;
      z=-7.2+6.6*span;
      angle=-side*.38;
    }
    float ripple=sin(span*5.61-air.y*1.91+side*.56);
    float carry=echo*(1.-airWave.z)*(.7+.53*ripple);
    float h=1.1+.71*key+.56*kick+.76*air.w+.26*ripple;
    float tide=key*(1.44+2.71*band+1.1*air.w)+kick*.65;
    float up=mix(.29+.29*shortKey,h,tilt+spiral);
    height=air.x*((1.-airWave.z)*(up+.87*band+.61*carry)+tide);
    float offset=air.x*(.46*shortKey+tilt*span*1.56);
    gain=(.14+.81*key+.23*kick+.21*band)*air.x*(1.-airWave.z);
    return vec3(x*side,${deck.y}+.039+offset,z);
  }
`
function bars(u){
  const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      ${placement}
      attribute vec4 note;
      varying vec3 local;
      varying vec4 data;
      varying vec2 tip;
      void main(){
        float key,gain,height,angle,wide;
        vec3 base=keyboard(note,key,gain,height,angle,wide);
        float band=1.-step(.5,movement);
        float cap=step(1.5,note.w);
        float dark=mod(note.w,2.)*(1.-band);
        float deep=mix(3.64-1.78*dark,.82,band);
        vec3 p=position*vec3(wide,mix(height,.076,cap),deep);
        p.y+=height*(.5+.5*cap)+cap*(.074+key*.17);
        float c=cos(angle),s=sin(angle);
        p.xz=mat2(c,-s,s,c)*p.xz;
        local=position+.5;
        data=vec4(key,gain,dark,cap);
        tip=vec2(abs(normal.y),height);
        gl_Position=projectionMatrix*viewMatrix*vec4(p+base,1.);
      }
    `,
    fragmentShader:`
      ${airUniforms}
      uniform float movement;
      varying vec3 local;
      varying vec4 data;
      varying vec2 tip;
      void main(){
        float key=data.x,gain=data.y,dark=data.z,cap=data.w;
        float band=1.-step(.5,movement);
        float vein=abs(local.x-.5);
        float edge=smoothstep(.45,.49,vein);
        float y=local.y;
        float led=pow(.5+.5*cos(23.1*tip.y*y),3.);
        float mark=pow(.5+.5*sin(5.3*local.x+2.63*y-.61*air.y),5.);
        vec3 hue=mix(airLow,airHigh,.13+.51*key+.26*y+.09*band);
        vec3 glass=hue*(.1+.11*edge+.077*mark+.18*led*band+.24*pow(y,4.));
        glass+=airHigh*(.26*tip.x+.12*led)*(.67+.37*key);
        glass*=.41+gain;
        glass*=1.-.68*dark;
        vec3 bar=mix(hue,vec3(.87,.94,1.),.21+.58*key);
        glass=mix(glass,bar*(.23+.83*gain)*(1.-.57*dark),cap);
        float opacity=air.x*(1.-airWave.z)*(.47+.19*key+.25*cap);
        gl_FragColor=vec4(glass,opacity);
      }
    `})
  return new T.Mesh(prisms(),m)
}

function dust(u){
  const g=new T.BufferGeometry(),n=7200
  const pos=new Float32Array(n*3),note=new Float32Array(n*4)
  let state=745
  const rng=()=>(state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296
  const layout=prisms().attributes.note.array
  for(let i=0;i<n;i++){
    pos.set([rng(),rng(),rng()],3*i)
    const j=i%48*8
    note.set(layout.subarray(j,j+4),4*i)
  }
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setAttribute('note',new T.BufferAttribute(note,4))
  const m=new T.ShaderMaterial({uniforms:u,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      ${placement}
      uniform float pixel;
      attribute vec4 note;
      varying vec3 tint;
      void main(){
        float key,gain,height,angle,wide;
        vec3 base=keyboard(note,key,gain,height,angle,wide);
        float speed=.38+.37*position.y;
        float age=fract(position.x+air.y*speed);
        float a=position.z*tau;
        base.xz+=vec2(cos(a),sin(a))*(wide*.43+1.6*age*age);
        base.y+=.2+age*(4.4+2.41*air.w);
        vec4 mv=viewMatrix*vec4(base,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(pixel*projectionMatrix[1][1]*(.029+.047*position.y)/max(1.,-mv.z),1.42,7.);
        float light=sin(age*3.14159)*gain*(.17+.79*key);
        tint=mix(airLow,airHigh,position.y)*light;
      }
    `,
    fragmentShader:`
      varying vec3 tint;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        gl_FragColor=vec4(tint*exp(-4.8*dot(p,p)),1.);
      }
    `})
  return new T.Points(g,m)
}
export function glassKeys(u){
  const group=new T.Group()
  group.name='乐队与钢琴 · 水晶音阶'
  const uniforms={...u,amplitudes:{value:new Float32Array(24)},movement:{value:0}}
  group.add(bars(uniforms),dust(uniforms))
  group.traverse(x=>{x.layers.set(1);x.frustumCulled=false;x.renderOrder=x.isPoints?5:4})
  group.userData.pose=({movement,level})=>{
    uniforms.amplitudes.value.set(level)
    uniforms.movement.value=movement
  }
  return group
}
