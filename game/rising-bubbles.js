import * as T from './lib/three.module.min.js'
import {airUniforms} from './weather-light.js'

// The two plumes are outside the flown screens, rising over both sides
// of the canopy. The membrane and its spray share an analytic trajectory.
// Lock the breakup point to the moment of rupture, even after scrubbing.
const drift=`
  ${airUniforms}
  uniform float elapsed;
  attribute vec4 seed;
  const float tau=6.2831853;
  vec3 plume(out float radius,out float age,out float weight){
    float k=seed.w;
    float side=2.*step(.5,k)-1.;
    float scatter=fract(k*2.);
    float bank=seed.z;
    age=elapsed-(bank*2.72+.78*scatter);
    float s=air.y-max(age,0.);
    float phase=fract(s*(.048+.024*seed.x)+seed.y);
    float a=seed.x*tau+s*.37*side;
    float lane=phase*3.74-1.82+.24*sin(a)+.82*(scatter-.5);
    float angle=side*(1.57+lane);
    float h=4.2+phase*51.+2.83*sin(a*.93);
    float radiusX=52.+4.*cos(phase*9.+s*.47)+bank*38.;
    float radiusZ=32.+bank*31.+3.*cos(a);
    vec3 q=vec3(sin(angle)*radiusX,h,cos(angle)*radiusZ);
    float heat=airWave.y*exp(-abs(airWave.x-phase*2.)*3.4);
    float large=pow(scatter,5.);
    radius=(.26+1.41*large+.05*seed.y)*(.72+.28*air.z);
    float high=smoothstep(.01,.17,phase)*(1.-smoothstep(.82,1.,phase));
    float deep=distance(q,cameraPosition);
    float cover=smoothstep(.03,.26,air.x-.59*bank);
    weight=cover*high*(.46+.54*air.x+.48*heat)*smoothstep(6.,24.,deep)*(1.-smoothstep(135.,213.,deep));
    return q;
  }
`
function shells(u,seeds){
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  g.setIndex([0,1,2,2,3,0])
  g.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4))
  g.instanceCount=seeds.length/4
  const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      ${drift}
      varying vec2 p;
      varying vec3 fluid;
      void main(){
        float radius,age,weight;
        vec3 q=plume(radius,age,weight);
        float expand=smoothstep(-.29,.071,age);
        weight*=1.-smoothstep(.0,.11,age);
        float wave=sin(2.8*air.y+q.x*.65);
        vec4 mv=viewMatrix*vec4(q,1.);
        p=position.xy;
        mv.xy+=p*radius*(1.+.24*expand)*vec2(1.+.052*wave,1.-.052*wave);
        gl_Position=projectionMatrix*mv;
        fluid=vec3(weight,seed.x*tau,.71*wave);
      }
    `,
    fragmentShader:`
      ${airUniforms}
      varying vec2 p;
      varying vec3 fluid;
      void main(){
        float r2=dot(p,p);
        if(r2>=1.||fluid.x<.001)discard;
        float z=sqrt(1.-r2);
        vec3 n=vec3(p,z);
        float f=fluid.y+air.y*.58;
        float film=1.26+.18*p.y+.06*fluid.z+.078*sin(p.x*4.+p.y*3.+f);
        vec3 iridescence=.5+.5*cos(vec3(12.9,15.4,18.3)*film*sqrt(.44+.56*z*z)+f*.23);
        vec3 colour=mix(mix(airLow,airHigh,.5+.43*p.y),iridescence,.51);
        float edge=1.-smoothstep(.78,1.,r2);
        float rim=pow(1.-z,1.32);
        vec3 ray=reflect(vec3(0.,0.,-1.),n);
        float truss=pow(max(0.,dot(ray,normalize(vec3(-.92,.79,.16)))),17.);
        float spot=pow(max(0.,dot(ray,normalize(vec3(.53,-.63,-.56)))),29.);
        float line=exp(-abs(ray.y-.51)*14.)*(.57+.43*sin(ray.x*31.));
        float pearl=exp(-abs(r2-.63)*7.)*(1.-smoothstep(-.39,.19,p.x))*smoothstep(.04,.48,p.y);
        vec3 glass=colour*(.035+.93*rim+.104*line+.54*pearl);
        glass+=vec3(1.,.95,1.)*(.81*truss+.49*spot+.16*pearl+.07*line);
        gl_FragColor=vec4(glass*fluid.x*(.86+.14*edge),1.);
      }
    `})
  return new T.Mesh(g,m)
}
function spray(u,seeds){
  const n=seeds.length/4,per=16
  const g=new T.BufferGeometry(),points=new Float32Array(n*per*3),copy=new Float32Array(n*per*4)
  for(let i=0;i<n;i++){
    const s=seeds.subarray(4*i,4*i+4)
    for(let j=0;j<per;j++){
      const a=j*2.399963+s[0]*6.28
      const y=2*(j+.5)/per-1,r=Math.sqrt(1-y*y)
      points.set([r*Math.cos(a),y,r*Math.sin(a)],3*(i*per+j))
      copy.set(s,4*(i*per+j))
    }
  }
  g.setAttribute('position',new T.BufferAttribute(points,3))
  g.setAttribute('seed',new T.BufferAttribute(copy,4))
  const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      ${drift}
      uniform float pixel;
      varying vec3 tint;
      void main(){
        float radius,age,weight;
        vec3 q=plume(radius,age,weight);
        float t=max(0.,age);
        q+=position*(radius+3.8*t*(.71+seed.x));
        q.y-=4.8*t*t;
        vec4 mv=viewMatrix*vec4(q,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(pixel*projectionMatrix[1][1]*.094/max(1.,-mv.z),1.49,9.);
        float amount=smoothstep(0.,.073,t)*(1.-smoothstep(.31,1.57,t));
        tint=mix(airHigh,vec3(1.),seed.z)*weight*amount*smoothstep(1.,5.,q.y);
      }
    `,
    fragmentShader:`
      varying vec3 tint;
      void main(){
        vec2 p=(gl_PointCoord*2.-1.)*vec2(1.28,1.);
        gl_FragColor=vec4(tint*exp(-4.3*dot(p,p)),1.);
      }
    `})
  return new T.Points(g,m)
}
export function bubbles(u){
  const group=new T.Group()
  group.name='怪咖 · 泡影'
  const seeds=new Float32Array(1420*4)
  let n=71103
  for(let j=0;j<seeds.length;j++)seeds[j]=(n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296
  const uniforms={...u,elapsed:{value:-1}}
  const raindrops=spray(uniforms,seeds)
  const membrane=shells(uniforms,seeds)
  group.add(membrane,raindrops)
  group.traverse(x=>{x.layers.set(1);x.frustumCulled=false;x.renderOrder=5})
  group.userData.pose=({elapsed})=>{
    uniforms.elapsed.value=elapsed
    raindrops.visible=elapsed>=0&&elapsed<=5.1
    membrane.visible=elapsed<=3.62
  }
  return group
}
