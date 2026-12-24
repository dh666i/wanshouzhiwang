import * as T from './lib/three.module.min.js'
import {airUniforms} from './weather-light.js'
import {deck} from './layout.js'

// Five ribbons on stage left and four on stage right. The middle one
// sweeps through the space behind the insert. Each outer strip unfurls
// beyond the return panel only once the central fan has opened.
const fan=`
  ${airUniforms}
  const float tau=6.2831853;
  vec3 path(float v,float id,out float tilt,out float width,out float glow){
    float side=sign(id);
    float rank=abs(id);
    float centre=1.-step(.1,rank);
    float outwards=rank*.25;
    float t=air.y;
    float begin=.17*outwards;
    float open=smoothstep(begin,begin+.68,air.x);
    float u=v*open;
    float reach=air.z;
    float curl=airWave.z;
    float star=air.w;
    float twist=t*(.93-.051*rank)+id*1.83-u*7.57;
    float beat=airWave.x-.83*u-.1*outwards;
    glow=airWave.y*exp(-abs(beat)*5.);
    float arch=sin(u*3.1415926);
    float x=side*(2.24+u*(5.2+outwards*(13.71+reach*16.71+star*7.)));
    x+=u*(.61+curl*1.53)*cos(twist-.3);
    float y=${deck.y}+.52+u*(1.94+(1.-outwards)*4.91+star*1.75)+
       (.22+.78*u)*(1.23+.61*curl)*sin(twist)+arch*(2.1+reach*1.35)+.39*glow;
    float z=mix(-6.6,10.61,outwards)+.99*cos(id*3.1)+u*(1.7+3.17*curl)*cos(twist+.84);
    x=mix(x,(2.+reach*17.)*sin(.73*t-4.42*u)*u,centre);
    z=mix(z,-9.73+sin(twist)*1.63,centre);
    y=mix(y,${deck.y}+.52+u*(5.72+1.22*sin(twist))+arch*2.31,centre);
    float outside=smoothstep(32.,41.,abs(x));
    y+=outside*(4.+9.4*star);
    z-=outside*6.9;
    tilt=.81+.64*cos(twist-.54)+.61*curl*sin(twist*.73)+.51*sin(id*4.73+u*4.);
    width=(.48+.84*reach+.49*star)*(.36+.79*sin(2.88*u))*(.94+.18*sin(id*6.1));
    width*=open*(1.-.83*smoothstep(.74,1.,v));
    return vec3(x,y,z);
  }
`
function cloth(u){
  const lengths=172,pleats=20
  const g=new T.InstancedBufferGeometry()
  const pos=[],index=[]
  for(let i=0;i<=lengths;i++)for(let j=0;j<=pleats;j++){
    pos.push(i/lengths,2*j/pleats-1,0)
    if(i&&j){
      const a=i*(pleats+1)+j,b=a-pleats-1
      index.push(b-1,b,a,b-1,a,a-1)
    }
  }
  g.setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('tail',new T.InstancedBufferAttribute(new Float32Array([-4,-3,-2,-1,0,1,2,3,4]),1))
  g.instanceCount=9
  const m=new T.ShaderMaterial({uniforms:u,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
    vertexShader:`
      ${fan}
      attribute float tail;
      varying vec3 world;
      varying vec4 data;
      void main(){
        float v=position.x,b=position.y;
        float tilt,width,glow;
        vec3 p=path(v,tail,tilt,width,glow);
        float pleat=.133*sin(9.7*b+5.51*v+tail+air.y*.61)+.11*sin(5.13*b+v*10.8-air.y*.98);
        float axis=mix(sign(tail),1.,1.-step(.1,abs(tail)));
        vec3 across=vec3(-axis*.17,sin(tilt),cos(tilt));
        vec3 binormal=vec3(-axis*.26,cos(tilt),-sin(tilt));
        p+=width*(across*b+binormal*pleat);
        world=p;
        data=vec4(v,b,tail,glow);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader:`
      ${airUniforms}
      varying vec3 world;
      varying vec4 data;
      void main(){
        vec3 n=normalize(cross(dFdx(world),dFdy(world)));
        vec3 view=normalize(cameraPosition-world);
        float v=data.x,b=data.y,id=data.z;
        vec3 lamp=normalize(vec3(.21*sign(id),.58,.75));
        float grazing=1.-clamp(abs(dot(n,view)),0.,1.);
        float sheen=pow(abs(dot(n,normalize(lamp+view))),7.);
        float satin=pow(abs(dot(n,normalize(vec3(-.77,.69,.22)+view))),3.);
        float flow=.5+.5*sin(17.4*v-air.y*1.62+id*2.29+.42*b);
        float thread=abs(b);
        float hem=smoothstep(.86,.93,thread)*(1.-smoothstep(.95,1.,thread));
        float embroidery=exp(-abs(thread-.68-.064*sin(53.*v+id))*71.);
        float edge=pow(grazing,2.7);
        float pulse=data.w;
        float heat=.06+.37*sheen+.18*edge+.18*flow+.12*pulse+.18*air.w;
        vec3 c=mix(airLow,airHigh,heat);
        c*=.22+.39*sheen+.19*satin+.19*flow+.18*edge+.26*pulse;
        c+=airHigh*(.45*hem+.31*embroidery)*(.67+.33*flow);
        c+=vec3(.89,.65,.61)*(.16*edge+.26*sheen);
        float tip=smoothstep(0.,.14,v)*(1.-smoothstep(.92,1.,v));
        float alpha=air.x*tip*smoothstep(3.62,4.35,world.y)*smoothstep(2.,7.,distance(cameraPosition,world));
        gl_FragColor=vec4(c,alpha*(.65+.27*sheen+.08*hem));
      }
    `})
  return new T.Mesh(g,m)
}

// Glitter follows the two hems. On “漫天星辰” individual threads
// detach, rising in banks above the upper seats.
function embroidery(u){
  const g=new T.BufferGeometry(),n=9*1810
  let state=49294
  const random=()=>(state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296
  const item=new Float32Array(n*3)
  for(let i=0;i<n;i++)item.set([random(),random(),i%9-4],3*i)
  g.setAttribute('position',new T.BufferAttribute(item,3))
  const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      ${fan}
      uniform float pixel;
      varying vec3 tint;
      void main(){
        float id=position.z,f=position.x,r=position.y;
        float tilt,width,glow;
        float d=fract(f+air.y*.071);
        vec3 p=path(d,id,tilt,width,glow);
        float a=r*tau;
        float edge=sign(r-.5)*(.93+.51*pow(fract(f*67.),4.));
        p+=vec3(-.17*sign(id),sin(tilt),cos(tilt))*width*edge;
        float x=fract(r*35.9);
        float bright=pow(.5+.5*sin(61.*r+17.*f+4.08*air.y),7.);
        float detach=smoothstep(x*.71,x*.71+.29,air.w);
        float outer=fract(9.17*f);
        vec3 sky=vec3((51.+77.*outer)*sin(a),21.+32.*fract(93.1*f),(34.+59.*outer)*cos(a));
        p=mix(p,sky,detach);
        p.y+=7.67*detach*(1.-detach);
        vec4 mv=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        float rim=smoothstep(.0,.23,d)*(1.-smoothstep(.91,1.,d));
        float fade=smoothstep(1.2,6.,-mv.z)*(1.-smoothstep(118.,199.,-mv.z));
        float size=pixel*projectionMatrix[1][1]*(.019+.058*bright+.052*detach)/max(1.,-mv.z);
        gl_PointSize=clamp(size,1.3,12.);
        vec3 bead=mix(airHigh,vec3(1.,.96,.83),bright);
        tint=bead*(.09+.65*bright+.21*glow+.34*detach)*mix(rim,1.,detach)*fade*air.x;
      }
    `,
    fragmentShader:`
      varying vec3 tint;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        gl_FragColor=vec4(tint*exp(-4.*dot(p,p)),1.);
      }
    `})
  return new T.Points(g,m)
}
export function foxSilk(u){
  const group=new T.Group()
  group.name='媚人 · 九尾流绸'
  group.add(cloth(u),embroidery(u))
  group.traverse(x=>{x.layers.set(1);x.frustumCulled=false;x.renderOrder=x.isPoints?5:4})
  return group
}
