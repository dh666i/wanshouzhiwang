import * as T from './lib/three.module.min.js'
import {deck} from './layout.js'
import {airUniforms} from './weather-light.js'

// Thin wind-blown rain. Each instance shares its exact ground contact
// with its expanding ring. The open strip above the keys stays dry.
export function pianoRain(u){
  const geometry=new T.InstancedBufferGeometry()
  const n=12400,seeds=new Float32Array(n*4)
  let seed=3478483
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  for(let i=0;i<n;i++){
    const side=i%2?1:-1
    const back=i%4===1||i%4===2
    seeds[4*i]=back?rand()*82-41:side*(7.1+rand()*34)
    seeds[4*i+1]=back?-20+rand()*13:-7+rand()*28
    seeds[4*i+2]=rand()
    seeds[4*i+3]=rand()
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute([
    -1,0,0,1,0,0,1,1,0,-1,1,0, -1,-1,1,1,-1,1,1,1,1,-1,1,1
  ],3))
  geometry.setIndex([0,1,2,0,2,3,4,5,6,4,6,7])
  geometry.setAttribute('drop',new T.InstancedBufferAttribute(seeds,4))
  geometry.instanceCount=n
  const m=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,forceSinglePass:true,transparent:true,
    depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      ${airUniforms}
      attribute vec4 drop;
      uniform float pixel;
      varying vec3 coord,lit;
      void main(){
        float time=air.y,rate=.57+.27*drop.z;
        float cycle=fract(drop.w+time*rate);
        float impact=(cycle-.77)/rate;
        float hit=time-impact;
        float h=max(0.,-impact)*(9.+4.*drop.z);
        float drift=.099+.045*sin(hit*1.7+.21*drop.y);
        float power=smoothstep(drop.z*.84,drop.z*.84+.16,air.z);
        if(power<.001||impact>.383||(position.z>.5&&impact<0.)||(position.z<.5&&impact>=0.)){
          gl_Position=vec4(2.,2.,2.,1.);
          return;
        }
        vec3 p=vec3(drop.x,${deck.y+.078},drop.y);
        // Take a fresh sample every time the drop restarts at the top.
        p.xz+=.62*vec2(sin(2.82*hit),cos(7.14*hit));
        float glow=airWave.y*exp(-abs(airWave.x-length(p.xz)*.041)*3.);
        float tint=.4+.37*sin(.17*p.x+.31*p.z-hit*.56);
        float z=-(viewMatrix*vec4(p,1.)).z;
        float px=.5*pixel*projectionMatrix[1][1]/max(1.,z);
        vec4 v;
        if(position.z>.5){
          p.xz+=position.xy*(.08+1.59*impact);
          v=viewMatrix*vec4(p,1.);
          power*=.57*(1.-smoothstep(.037,.37,impact))*smoothstep(4.,24.,px);
        }else{
          float dy=h+position.y*(.24+.35*drop.w);
          p+=vec3(-drift*dy,dy,.038*dy);
          v=viewMatrix*vec4(p,1.);
          float width=.012+.009*drop.w;
          v.x+=position.x*max(width,.77/px);
          power*=(1.-smoothstep(7.9,9.9,dy))*min(1.,width*px);
        }
        gl_Position=projectionMatrix*v;
        coord=position;
        lit=mix(vec3(.4,.66,1.),vec3(.98,.87,.68),tint)*power*(.41+.41*glow)*(.38+.62*drop.w);
      }
    `,
    fragmentShader:`
      varying vec3 coord,lit;
      void main(){
        float d=length(coord.xy);
        float ring=1.-smoothstep(.031,.12+fwidth(d),abs(d-.72));
        float streak=exp(-3.4*coord.x*coord.x)*(.91-.73*coord.y);
        gl_FragColor=vec4(lit*mix(streak,ring,coord.z),1.);
      }
    `})
  const rain=new T.Mesh(geometry,m)
  rain.layers.set(1)
  rain.frustumCulled=false
  rain.renderOrder=4
  rain.name='绅士 · 细雨涟漪'
  return rain
}
