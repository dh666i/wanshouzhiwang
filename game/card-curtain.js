import * as T from './lib/three.module.min.js'
import {airUniforms} from './weather-light.js'

// A row of physical, two-sided stage cards on either side of the original
// suspended globe. Front and back use the same parametric engraved motif.
function cards(u){
  const sheet=new T.BoxGeometry(1,1,.013,6,9,1)
  const g=new T.InstancedBufferGeometry()
  g.setIndex(sheet.index)
  for(const name of ['position','normal','uv'])g.setAttribute(name,sheet.attributes[name])
  const data=[]
  for(const side of [-1,1])for(let n=0;n<8;n++){
    data.push(side,n,n/7,(n*.618+side*.35+1)%1)
  }
  g.instanceCount=data.length/4
  g.setAttribute('row',new T.InstancedBufferAttribute(new Float32Array(data),4))
  const vertexShader=`
    ${airUniforms}
    uniform float act;
    attribute vec4 row;
    varying vec2 p;
    varying vec4 ink;
    varying float light,alpha;
    mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    void main(){
      float t=air.y,side=row.x,i=row.y,u=row.z,k=row.w;
      float fadeIn=smoothstep(u*.44,.36+u*.44,air.x);
      float travel=air.z;
      float fall=smoothstep(.03+.27*(1.-u),.96-.22*u,airWave.z);
      float spread=air.w;
      float spin=floor(act)+smoothstep(.51*u,.49+.51*u,fract(act));
      float flip=spin*3.14159265;
      float pulse=airWave.y*exp(-abs(airWave.x-.24-.91*u)*3.6);
      float fan=.52*travel+.48*spread;
      float wing=sin(u*3.14159265);
      float rad=7.27+2.89*i+fan*(1.02+2.97*u);
      float x=side*(rad+fall*(4.+8.*u));
      float z=-6.4+u*u*(13.+2.1*travel)+1.6*wing*travel;
      float h=7.32+1.71*wing*travel+.75*spread+.56*sin(t*.72-4.8*u);
      h+=1.21*(1.-fadeIn)+fall*(7.4+12.4*k);
      float yaw=side*(.31-.98*u+.23*fan+flip)+fall*(4.53+2.33*k);
      float tilt=side*(-.02-.21*fan*u-.051*cos(t*.76-3.1*u)-fall*4.);
      float bend=.27*position.x*position.x+sin(position.y*4.+k*6.28)*.016;
      float size=(2.27+.36*travel+.37*spread)*(1.-fall*.48);
      vec3 a=vec3(position.xy*vec2(1.,1.64),position.z+bend)*size;
      a.xy=rot(tilt)*a.xy;
      a.xz=rot(yaw)*a.xz;
      a.yz=rot(.06*sin(t*.8+k)+.93*fall)*a.yz;
      vec3 world=a+vec3(x,h,z);
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      vec3 eye=normalize(cameraPosition-vec3(x,h,z));
      float shine=pow(max(0.,dot(eye,vec3(sin(yaw),.0,-cos(yaw)))),5.);
      ink=vec4(step(.5,normal.z),step(.5,abs(normal.z)),k,spread);
      alpha=fadeIn*air.x*(1.-fall)*smoothstep(3.,8.,distance(cameraPosition,world));
      light=.71+.58*pulse+.28*shine+.21*spread;
      p=vec2(1.,1.64)*position.xy*2.;
    }
  `
  const fragmentShader=`
    varying vec2 p;
    varying vec4 ink;
    varying float light,alpha;
    float line(float d,float width,float aa){return 1.-smoothstep(width,width+aa,abs(d));}
    void main(){
      vec2 b=abs(p);
      float r=length(p);
      float aa=clamp(fwidth(r),.003,.064);
      vec2 roundCorner=max(b-vec2(.91,1.55),0.);
      if(length(roundCorner)>.09)discard;
      float edge=min(1.-b.x,1.64-b.y);
      float frame=line(edge-.027,.014,aa)+.69*line(edge-.093,.006,aa);
      float angle=atan(p.y,p.x+.00001);
      float a=abs(fract(4.*angle/3.14159265+.5)-.5);
      float rays=cos(angle*24.);
      float circle=line(r-.68,.016,aa)+.73*line(r-.746,.007,aa);
      float star=line(r-(.54-.81*a),.015,aa)+.52*line(r-(.17+.52*a),.007,aa);
      float sun=(.61+.39*rays)*smoothstep(.36,.57,r)*(1.-smoothstep(.59,.65,r));
      float detail=length(b-vec2(.64,1.26));
      float ring=line(detail-.134,.012,aa);
      float corner=1.-smoothstep(.046,.07+aa,detail);
      float curl=abs(dot(b-vec2(.18,.97),vec2(.85,-.56)));
      float scroll=line(curl-.037,.014,aa)*smoothstep(.71,1.,r)*(1.-smoothstep(1.18,1.49,r));
      float diamond=line(abs(p.x)+.57*abs(p.y)-.47,.019,aa);
      float veil=.5+.5*cos(28.*(p.x+.17*cos(4.*p.y)));
      float motif=mix(.61*star+.47*sun+.26*diamond,star+.39*sun,ink.x);
      float gild=frame+.76*circle+motif+ring+corner+scroll;
      vec3 velvet=mix(vec3(.017,.009,.042),vec3(.035,.011,.006),ink.x);
      velvet+=vec3(.013,.007,.021)*veil;
      vec3 gold=mix(vec3(.84,.35,.078),vec3(1.,.84,.52),.3+.66*veil);
      vec3 silver=mix(vec3(.071,.29,1.),vec3(.71,.89,1.),.34+.56*veil);
      vec3 foil=mix(gold,silver,(1.-ink.x)*(.61+.39*ink.w));
      vec3 c=velvet+foil*clamp(gild+.14*exp(-edge*19.),0.,1.64);
      gl_FragColor=vec4(mix(gold,c,ink.y)*light,alpha);
    }
  `
  const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,vertexShader,fragmentShader})
  const mesh=new T.Mesh(g,m)
  mesh.layers.set(1)
  mesh.frustumCulled=false
  mesh.renderOrder=5
  return mesh
}

export function cardCurtain(u){
  const act={value:0}
  const mesh=cards({...u,act})
  mesh.name='演员 · 翻牌开幕'
  mesh.userData.pose=q=>{act.value=q.flip}
  return mesh
}
