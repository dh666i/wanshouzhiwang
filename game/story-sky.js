import * as T from './lib/three.module.min.js'
import {airUniforms} from './weather-light.js'

// The clock is a sculpture in the open sky. Place its lowest edge
// above the canopy, so the video and the piano remain unobstructed.
function clockFace(u){
  const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      ${airUniforms}
      varying vec2 face;
      void main(){
        face=position.xy;
        vec3 p=vec3(position.xy*15.,0.);
        p.y+=49.7+.67*sin(air.y*.53);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader:`
      ${airUniforms}
      varying vec2 face;
      float needle(vec2 p,float a,float len,float width){
        vec2 q=vec2(dot(p,vec2(cos(a),-sin(a))),dot(p,vec2(sin(a),cos(a))));
        float d=length(vec2(q.x,q.y-clamp(q.y,-.087,len)));
        return exp(-d/width);
      }
      float trace(float x,float w){return exp(-abs(x)/max(w,.5*fwidth(x)));}
      void main(){
        vec2 p=face;
        float r=length(p);
        if(r>.998)discard;
        float a=atan(p.x,p.y+.00001);
        float tick=abs(fract(a*9.5492966+.5)-.5);
        float hour=abs(fract(a*1.9098593+.5)-.5);
        float ring=trace(r-.84,.0043)+trace(r-.886,.0063)+.48*trace(r-.71,.0042);
        float marks=trace(tick,.067)*smoothstep(.763,.788,r)*(1.-smoothstep(.82,.84,r));
        marks+=trace(hour,.021)*smoothstep(.693,.728,r)*(1.-smoothstep(.83,.85,r));
        float h=air.z-1.;
        float hand=needle(p,h*6.2831853,.71,.012)+needle(p,h*.5235988,.49,.017);
        float hub=trace(r-.062,.009)+trace(r,.03);
        float beat=airWave.y*exp(-4.4*airWave.x);
        float halo=exp(-abs(r-.84)*12.);
        float sparkle=pow(.5+.5*cos(a*12.+air.y*1.19),5.);
        vec3 gold=airHigh*(ring*.78+marks+hand*1.47+hub+.23*halo);
        vec3 dusk=airLow*(.19*halo+.48*sparkle*ring+.13*exp(-2.*r));
        float fade=air.w*(.59+.64*beat+.36*sparkle)*(1.-smoothstep(.0,.44,airWave.z));
        gl_FragColor=vec4((gold+dusk)*fade,1.);
      }
    `})
  return new T.Mesh(new T.PlaneGeometry(2,2),m)
}

function clouds(u,clock){
  const g=new T.BufferGeometry()
  const n=clock?20200:24400
  const seed=new Float32Array(n*3),flame=new Float32Array(n*2)
  let state=84359
  const rng=()=>(state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296
  for(let i=0;i<n;i++){
    const a=rng()*Math.PI*2,y=2*rng()-1,x=Math.sqrt(1-y*y)
    seed.set([x*Math.sin(a),y,x*Math.cos(a)],3*i)
    flame.set([rng(),rng()],2*i)
  }
  g.setAttribute('position',new T.BufferAttribute(seed,3))
  g.setAttribute('flame',new T.BufferAttribute(flame,2))
  const m=new T.ShaderMaterial({uniforms:u,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      ${airUniforms}
      uniform float pixel;
      attribute vec2 flame;
      varying vec3 tint;
      const float tau=6.2831853;
      void main(){
        float t=air.y,f=flame.x,q=flame.y;
        float side=step(.5,f),r=fract(f*2.);
        float a=atan(position.x,position.z);
        float b=position.y;
        float spark=pow(.5+.5*cos(17.*a+.362*b+t*(2.41+1.7*q)),8.);
        float beat=airWave.y*exp(-abs(airWave.x-r*1.19)*4.2);
        float alpha=air.x*(.39+.76*spark+.49*beat);
        float size=.102+.153*q+.17*spark;
        vec3 p;
        vec3 c=mix(airLow,airHigh,side);
        if(f<.28){
          p=vec3(sin(a)*(67.+47.*q),21.+31.*abs(b),cos(a)*(44.+37.*q));
          p.y+=3.*cos(t*.43+a*3.7);
          alpha*=.52;
          c=mix(airLow,airHigh,q);
        }else{
          ${clock?`
          float y=49.7+.67*sin(t*.53);
          float radius=12.86+3.71*pow(r,6.);
          float spread=smoothstep(q*.2,q*.2+.7,airWave.z);
          float theta=a+.16*t;
          p=vec3(radius*sin(theta),y+radius*cos(theta),b*1.46);
          vec3 sky=vec3(101.*sin(a),23.+31.*abs(b),75.*cos(a));
          p=mix(p,sky,spread);
          p.y+=18.*spread*(1.-spread);
          alpha*=air.w*(.031+.15*pow(q,4.)+.77*spread);
          c=mix(airHigh,vec3(.92,.89,1.),q*.71);
          `:`
          float left=2.*side-1.;
          float k=fract(9.*r);
          float tail=pow(k,3.);
          float angle=t*.51-.28+left*1.13+1.23*tail;
          float joined=air.z*(1.-airWave.z);
          float distanceX=1.1+44.*(1.-air.z)+7.2*airWave.z;
          float distanceZ=12.1*(1.-joined);
          vec3 orbit=vec3(left*(distanceX+32.*tail),47.6+sin(angle)*4.2*(1.-joined)-13.*tail,left*distanceZ*cos(angle));
          float ray=3.1+1.05*air.w+5.2*tail;
          p=orbit+position*(ray*sqrt(q));
          float burst=step(.63,k);
          vec3 wave=vec3(sin(a)*43.,46.2+b*.86+sin(a+.48*t)*3.2,cos(a)*28.);
          p=mix(p,wave,burst*airWave.z);
          float body=1.-smoothstep(.03,.67,k);
          alpha*=.21+.48*body+.58*airWave.z*burst;
          c=mix(c,vec3(.84,.93,1.),.25*body);
          size*=.85+.29*air.w;
          `}
        }
        vec4 mv=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(size*.5*pixel*projectionMatrix[1][1]/max(1.,-mv.z),1.68,13.);
        tint=c*alpha*smoothstep(2.,9.,-mv.z);
      }
    `,
    fragmentShader:`
      varying vec3 tint;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        gl_FragColor=vec4(tint*exp(-4.63*dot(p,p)),1.);
      }
    `})
  return new T.Points(g,m)
}

export function nightSky(u,clock=false){
  const group=new T.Group()
  group.name=clock?'女鞋 · 十二点钟声':'为了遇见你 · 双星'
  if(clock)group.add(clockFace(u))
  group.add(clouds(u,clock))
  group.traverse(x=>{x.frustumCulled=false;x.renderOrder=5;x.layers.set(1)})
  return group
}
