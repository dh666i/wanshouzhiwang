import * as T from './lib/three.module.min.js'
import {houseWave} from './house-cues.js'

// The light sprite and the prop in the spectator's hand share the same
// motion. No per-frame JS updates for individual seats.
export const fanMotion=`
${houseWave}
// P05 / P06. Use the same seating sectors for the hand-held lights
// and the sprites which represent them in a wide shot.
uniform float sealBlocks;
uniform vec4 seatWave;
vec3 blockLamp(vec3 p,vec3 lamp,float phone){
  if(sealBlocks<=0.)return lamp;
  vec3 ends=p.x>0.?vec3(.022,.12,1.):vec3(1.,.38,.015);
  vec3 side=p.z>0.?vec3(1.,.018,.008):vec3(.011,.96,.071);
  vec3 zone=abs(p.x)>.96*abs(p.z)?ends:side;
  return mix(lamp,zone,sealBlocks*(1.-phone));
}
vec3 sway(vec3 p,float seed,float time){
  float phase=seed*63.;
  float wave=sin(atan(p.x,p.z)*8.+time*2.+length(p.xz)*.21);
  float reach=seed>.78?.24:1.;
  vec3 swing=vec3(.134*sin(time*(1.55+seed)+phase),.06*cos(time*2.9+phase*2.)+.045*wave,.044*sin(phase+time));
  if(seatWave.w>0.){
    float r=distance(p,seatWave.xyz);
    float t=seatWave.w-r*.082-.13*seed;
    float lift=smoothstep(.0,.37,t)*(1.-smoothstep(1.07,1.71,t))*(1.-smoothstep(5.,9.6,r));
    swing+=lift*vec3(.12*sin(7.*t+phase),.144+.042*sin(8.*t),.032);
  }
  return reach*swing;
}
`
export function raisedLights(scene,u,rows,nearby=0){
  const geometry=new T.InstancedBufferGeometry()
  // Three joined solids in one draw call, from shoulder to elbow, elbow
  // to hand and finally the phone or light stick.
  const positions=[],parts=[],indices=[]
  for(let piece=0;piece<3;piece++){
    const start=positions.length/3
    for(let end=0;end<2;end++)for(const [x,z] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      positions.push(x,end,z)
      parts.push(piece)
    }
    for(let i=0;i<4;i++){
      const a=start+i,b=start+(i+1)%4
      indices.push(a,a+4,b,b,a+4,b+4)
    }
    indices.push(start+4,start+7,start+5,start+5,start+7,start+6)
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('part',new T.Float32BufferAttribute(parts,1))
  geometry.setAttribute('shoulder',new T.InstancedBufferAttribute(new Float32Array(rows.flatMap(r=>r.slice(0,4))),4))
  geometry.setAttribute('tip',new T.InstancedBufferAttribute(new Float32Array(rows.flatMap(r=>r.slice(4,8))),4))
  geometry.setAttribute('seatOrigin',new T.InstancedBufferAttribute(new Float32Array(rows.flatMap(r=>r.slice(8,11))),3))
  geometry.instanceCount=rows.length
  const mat=new T.ShaderMaterial({
    uniforms:u,side:T.DoubleSide,
    vertexShader:`
      attribute float part;
      attribute vec4 shoulder,tip;
      attribute vec3 seatOrigin;
      uniform float t,house,houseUp,level;
      uniform vec3 tone1,tone2;
      varying vec3 hue;
      ${fanMotion}
      void main(){
        vec3 root=shoulder.xyz;
        float distanceToEye=distance(cameraPosition,root);
        if(distance(seatOrigin,cameraPosition)<=${nearby}.||distanceToEye>80.){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec3 front=vec3(-sin(shoulder.w),0.,-cos(shoulder.w));
        vec3 across=vec3(-front.z,0.,front.x);
        float phone=step(.78,tip.w);
        vec3 motion=sway(tip.xyz,tip.w,t);
        vec3 axis=normalize(vec3(0.,1.,0.)+motion*2.);
        vec3 top=tip.xyz+motion;
        vec3 hand=top-mix(.24,.07,phone)*axis;
        vec3 delta=hand-root;
        vec3 bend=normalize(front-delta*dot(delta,front)/max(dot(delta,delta),.001)+.0001*across);
        vec3 elbow=root+.51*delta+bend*sqrt(max(.001,.108-.25*dot(delta,delta)));
        vec3 a=part<.5?root:part<1.5?elbow:hand;
        vec3 b=part<.5?elbow:part<1.5?hand:top+axis*mix(.028,.07,phone);
        vec3 right=normalize(across+.001*front);
        vec3 normal=normalize(cross(right,b-a));
        right=normalize(cross(b-a,normal));
        vec2 radius=part<.5?vec2(.055):part<1.5?vec2(.042):mix(vec2(.019),vec2(.039,.008),phone);
        vec3 p=mix(a,b,position.y)+right*position.x*radius.x+normal*position.z*radius.y;
        float rim=.5+.5*position.z;
        hue=vec3(.009,.007,.009)+tone2*rim*(.008*level+.04*houseUp);
        if(part>1.5){
          vec3 lamp=mix(tone1,vec3(.63,.76,1.),phone);
          float travel=localEcho(tip.xyz,tip.w)*(1.-phone);
          lamp=mix(lamp,houseDye,travel*.92)*(1.+1.21*travel);
          lamp=blockLamp(tip.xyz,lamp,phone);
          float screen=mix(1.,.045+.91*rim,phone);
          hue+=lamp*(.27+.64*tip.w)*screen*house*(1.-.84*houseUp);
        }
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:'varying vec3 hue;void main(){gl_FragColor=vec4(hue,1.);}'
  })
  const mesh=new T.Mesh(geometry,mat)
  mesh.frustumCulled=false
  mesh.layers.set(1)
  scene.add(mesh)
}
