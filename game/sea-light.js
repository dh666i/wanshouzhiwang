import * as T from './lib/three.module.min.js'
import {tideHeight,wakeDuration} from './weather-cues.js'

// Local +X points toward the rostrum. The lit pleats follow the throat
// section, and both flukes share the motion of the caudal peduncle.
const profile=[
  [-13,.17,.26,.22],[-11,.7,.72,.31],[-9,1.05,1.01,.41],[-6,1.72,1.62,.32],
  [-3,2.35,2.27,.24],[1,2.84,2.65,.21],[4,2.92,2.75,.08],[7,2.62,2.6,.11],
  [10,1.92,2.17,.12],[11.8,1.18,1.67,.16],[12.8,.46,.94,.21],[13.1,.02,.06,.27]
]
function contour(x){
  const i=profile.findIndex(p=>p[0]>=x)
  if(i<1)return profile[i<0?profile.length-1:0]
  const a=profile[i-1],b=profile[i]
  return a.map((v,k)=>v+(b[k]-v)*(x-a[0])/(b[0]-a[0]))
}
function stars(){
  let seed=52073
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  const xyz=[],details=[]
  const point=(x,y,z,k,heat,fin=0)=>{
    xyz.push(x,y,z)
    details.push(k,heat,fin,rand())
  }
  // A diffuse shell, denser white ventral grooves, and a curved jaw.
  for(let i=0;i<11200;i++){
    const x=-12.98+26.05*rand(),a=rand()*Math.PI*2
    const [,h,w,c]=contour(x),face=Math.cos(a)
    const y=face*h+c,z=Math.sin(a)*w
    const tone=.375-.315*face+.11*Math.sin(.78*x+3*a)
    point(x,y,z,tone,.17+.46*rand()**4)
  }
  for(let strand=0;strand<86;strand++){
    const a=strand*Math.PI/43,ventral=Math.cos(a)<-.22
    if(!ventral&&strand%4!==0)continue
    for(let i=0;i<146;i++){
      const x=(ventral?-2.4:-12.9)+(ventral?15.3:25.78)*i/145
      const [,h,w,c]=contour(x)
      const bend=a+.08*Math.sin(.42*x)*(1-x/13)
      point(x,c+Math.cos(bend)*h*1.008,Math.sin(bend)*w*1.008,ventral?.87:.43,
        ventral?.15+.083*Math.cos(a*3):.39)
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<=104;i++){
      const x=5.7+i*.069,[,h,w,c]=contour(x),k=(x-5.7)/7.4
      point(x,c+h*(.16-.28*Math.sin(Math.PI*k)),side*w*.996,.89,1.18)
    }
    for(let i=0;i<36;i++){
      const a=i*Math.PI/18
      point(5.66+.21*Math.cos(a),-.04+.143*Math.sin(a),side*2.76,.99,1.26)
    }
    // Tapered pectoral fins sweep back from the shoulder, with separate
    // leading edges, and a central notch between the two horizontal flukes.
    for(let i=0;i<1610;i++){
      const q=rand(),edge=i%6===0
      const t=edge?i%12===0?0:1:rand()
      const width=(.39+1.19*Math.sin(Math.PI*q**.66))*(1-q**5)
      const x=3.61-6.93*q**1.36+width*(2*t-1)
      point(x,-.31-3.8*q+.77*Math.sin(q*4.1)+.34*t,side*(2.16+5.26*q),.7+.24*t,
        edge?.89:.32,q)
      const chord=(.73+1.41*Math.sin(Math.PI*q))*(1-q**6)
      point(-12.37-3.31*q*q+chord*(2*t-1),.21+.95*q**2-.49*q+.12*t,
        side*(.02+5.76*q),.44+.42*q,edge?.89:.43)
    }
  }
  for(let i=0;i<530;i++){
    const h=rand()
    point(-5.6-1.4*h+rand()*2.44*(1-h),2.05+h*1.29,(rand()-.5)*.32,.69,.52)
  }
  // Sparse motes peeled from the trailing flukes.
  for(let i=0;i<2450;i++){
    const q=rand()
    point(-13.-16*q,(rand()-.5)*q*4,(rand()-.5)*(8+q*4),.36+rand()*.48,
      (.16+rand()*.52)*(1-q),-1-q)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('detail',new T.Float32BufferAttribute(details,4))
  return g
}

const vertexShader=`
  attribute vec4 detail;
  uniform vec4 swim;
  uniform vec2 crestLight;
  uniform float pixel;
  uniform vec4 scoreMix;
  varying vec3 rgb;
  void main(){
    float clock=swim.x;
    vec3 p=position;
    float rear=clamp((3.-p.x)/16.,0.,1.);
    float lag=clock-2.3*rear;
    float fluke=clamp((-p.x-9.)/5.,0.,1.);
    float amplitude=rear*rear*(3.+.62*fluke);
    p.y+=amplitude*sin(lag);
    p.z+=rear*rear*.69*sin(lag*.48);
    if(detail.z>0.){
      p.y+=1.78*detail.z*cos(clock*.76+.19*sign(p.z));
      p.x+=.62*detail.z*sin(clock*.76);
    }
    if(detail.z<0.){
      float drift=-detail.z-1.;
      p.y+=3.3*(sin(lag-2.17*drift)-sin(lag));
      p.y-=drift*drift*5.6;
      p.z+=sin(clock+9.*detail.w)*3.1*drift;
    }
    float scatter=swim.z*swim.z;
    float seed=detail.w*83.;
    p+=scatter*vec3(14.*cos(seed),-11.*detail.w+7.*sin(seed*2.),15.*sin(seed));
    vec4 v=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*v;
    float ppm=.5*pixel*projectionMatrix[1][1]*swim.w/max(1.,-v.z);
    float radius=.205+.17*detail.w;
    gl_PointSize=clamp(radius*ppm,1.35,12.);
    float crest=pow(.5+.5*cos(.46*p.x+2.45*clock+.22*p.z),7.);
    float spark=.58+.42*pow(.5+.5*sin(seed+clock*2.41),4.);
    float edge=clamp(detail.x,0.,1.);
    vec3 hue=mix(vec3(.016,.13,.99),vec3(.063,.85,1.),smoothstep(.08,.68,edge));
    hue=mix(hue,vec3(.83,.99,1.),smoothstep(.64,1.,edge));
    // P10 has a warm dorsal streak above the cool luminous throat.
    // Hold a darker back between the two. The calf keeps a silver edge.
    float arc=crestLight.x;
    float amber=crestLight.y;
    float back=smoothstep(.32,1.87,position.y)*smoothstep(-12.,-5.,p.x);
    float rim=smoothstep(.74,.98,edge);
    vec3 bronze=mix(vec3(.04,.51,.92),vec3(1.,.405,.066),amber);
    vec3 ivory=mix(vec3(.51,.96,1.),vec3(1.,.88,.53),amber);
    vec3 enamel=mix(vec3(.009,.115,.48),bronze,smoothstep(.46,.94,back));
    enamel=mix(enamel,ivory,max(.38*smoothstep(.56,.8,edge),rim));
    hue=mix(hue,enamel,arc);
    float fade=smoothstep(3.,20.,-v.z)*min(1.,ppm*.34);
    float sideFade=1.;
    if(position.z!=0.){
      // Keep the far eye and the far jaw from showing through the head.
      vec3 right=normalize(modelMatrix[2].xyz);
      vec3 eye=normalize(cameraPosition-modelMatrix[3].xyz);
      sideFade=mix(.025,1.,smoothstep(-.83,.21,sign(position.z)*dot(eye,right)));
    }
    float depth=mix(1.,.63+.68*back+.15*rim,arc);
    rgb=hue*detail.y*swim.y*fade*spark*(.84+.51*crest+.26*scoreMix.y)*sideFade*depth;
  }
`
const fragmentShader=`
  varying vec3 rgb;
  void main(){
    vec2 p=2.*gl_PointCoord-1.;
    float r=dot(p,p);
    gl_FragColor=vec4(rgb*(exp(-r*6.)+.13*exp(-r*2.))*(1.-smoothstep(.59,1.,r)),1.);
  }
`
// A broken crown, its falling spray, and two low expanding rings. Age
// comes from the score, never the last frame. One buffer serves both
// animals, the ascent and the return, including a jump into mid-flight.
function foam(u){
  const g=new T.BufferGeometry()
  const count=16400
  const seeds=new Float32Array(count*3)
  let seed=17342
  for(let k=0;k<seeds.length;k++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    seeds[k]=seed/4294967296
  }
  g.setAttribute('position',new T.BufferAttribute(seeds,3))
  const fronts=[new T.Vector4(),new T.Vector4()]
  const timing=new T.Vector3()
  const m=new T.ShaderMaterial({
    uniforms:{pixel:u.pixel,fronts:{value:fronts},timing:{value:timing}},
    blending:T.AdditiveBlending,transparent:true,depthWrite:false,fragmentShader,
    vertexShader:`
      uniform float pixel;
      uniform vec4 fronts[2];
      uniform vec3 timing;
      varying vec3 rgb;
      void main(){
        gl_Position=vec4(2.,2.,2.,1.);
        int i=gl_VertexID%2;
        // Only X and Y are cue ages. Z stores the strength of the wave.
        // Select explicitly so ANGLE never generates a dynamic vec3 read.
        float age=i==0?timing.x:timing.y;
        if(age<=0.||age>=${wakeDuration})return;
        vec4 front=fronts[i];
        float small=float(i);
        float a=6.2831853*position.x;
        float b=position.y,w=position.z;
        float jitter=fract(83.*b+51.*w);
        vec2 outwards=vec2(cos(a),sin(a));
        float drive=dot(front.zw,outwards);
        float ripple=.54*sin(6.*a+2.7*w)+.34*cos(17.*a);
        float r,h,light,size;
        if(b<.66){
          // A hollow crown with thinner, faster spires. Each droplet
          // follows a parabola from its own delayed rim impact.
          float t=age-.46*b-.28*jitter*jitter;
          if(t<=0.)return;
          float v=(6.4+7.5*w+2.45*ripple)*(1.-.19*small)*(.8+.41*timing.z);
          h=(v-4.905*t)*t;
          if(h<0.)return;
          r=1.73+3.81*b+(.58*ripple+3.48+4.24*jitter+.94*drive)*t;
          light=smoothstep(0.,.26,t)*smoothstep(0.,2.4,h)*(.24+.53*w)*(.66+.34*timing.z);
          size=.17+.29*jitter;
        }else{
          float t=age-.11-.55*step(.89,b)-.21*jitter;
          if(t<=0.)return;
          r=1.95+17.46*log(1.+1.26*t)+ripple+2.12*w;
          h=(.7+.44*ripple+1.72*jitter*jitter)*exp(-.47*t);
          // Viewed edge-on, the near and far ripples compress into
          // one line. Compensate for their projected density.
          vec3 sight=cameraPosition-vec3(front.x,${tideHeight},front.y);
          float angle=abs(sight.y)/max(1.,length(sight));
          light=smoothstep(0.,.36,t)*(.41+.62*w)*(1.-smoothstep(1.3,5.52,age));
          light*=.21+.73*smoothstep(.01,.39,angle);
          size=.29+.31*w;
        }
        r*=1.-.24*small;
        vec2 site=front.xy+r*outwards+front.zw*(1.-exp(-age))*(2.+1.7*timing.z);
        vec4 v=viewMatrix*vec4(site.x,${tideHeight}+h,site.y,1.);
        if(v.z>-.2)return;
        gl_Position=projectionMatrix*v;
        float ppm=.5*pixel*projectionMatrix[1][1]/-v.z;
        gl_PointSize=clamp(size*ppm,1.35,10.);
        vec3 hue=mix(vec3(.043,.47,.93),vec3(.49,.96,1.),w);
        if(i==0)hue=mix(hue,vec3(1.,.81,.43),.72*smoothstep(.73,.98,jitter));
        rgb=hue*light*(.42+.73*pow(.5+.5*sin(84.*w+7.*age),2.))
          *smoothstep(4.,25.,-v.z)*min(1.,ppm*.62);
      }
    `
  })
  const splashes=new T.Points(g,m)
  splashes.name='渡 · 双潮入水'
  splashes.layers.set(1)
  splashes.frustumCulled=false
  splashes.renderOrder=5
  splashes.userData.set=wake=>{
    splashes.visible=!!wake
    if(!wake)return
    const {first,second,age,lag}=wake
    fronts[0].set(first.x,first.z,first.dx,first.dz)
    fronts[1].set(second.x,second.z,second.dx,second.dz)
    timing.set(age,lag,+first.down)
  }
  return splashes
}

export function whalePair(scene,u){
  const shell=stars()
  const pod=[0,1].map(i=>{
    const uniforms={...u,swim:{value:new T.Vector4()},crestLight:{value:new T.Vector2(0,1-i)}}
    const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,transparent:true,
      blending:T.AdditiveBlending,depthWrite:false})
    const body=new T.Points(shell,material)
    body.name=i?'渡 · 幼鲸':'渡 · 光鲸'
    body.visible=false
    body.layers.set(1)
    body.frustumCulled=false
    body.renderOrder=5
    scene.add(body)
    return body
  })
  const splashes=foam(u)
  scene.add(splashes)
  return function swim(pair,wake){
    splashes.userData.set(wake)
    for(const [i,body] of pod.entries()){
      const q=pair?.[i]
      body.visible=!!q&&q.strength>0
      if(!body.visible)continue
      body.position.set(q.x,q.y,q.z)
      body.rotation.set(q.roll,q.yaw,q.pitch,'YZX')
      body.scale.setScalar(q.scale)
      body.material.uniforms.crestLight.value.x=q.air
      body.material.uniforms.swim.value.set(q.wave,q.strength,q.scatter,q.scale)
    }
  }
}
