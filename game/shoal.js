import * as T from './lib/three.module.min.js'
import {airUniforms} from './weather-light.js'
import {deck} from './layout.js'

// A sectioned fusiform body, forked caudal fin, dorsal fin and paired
// pectorals. Local X points forward. The tail bends laterally.
function silverFish(sky=false){
  const xyz=[],kind=[],index=[]
  const section=[[-.65,.055],[-.44,.084],[-.26,.158],[0,.212],[.28,.206],[.51,.16],[.68,.085],[.76,.008]]
  const vertex=(x,y,z,k=0)=>{xyz.push(x,y,z);kind.push(k);return kind.length-1}
  const n=8
  for(const [i,[x,r]] of section.entries())for(let j=0;j<n;j++){
    const a=j*2*Math.PI/n
    const v=vertex(x,r*Math.sin(a),.6*r*Math.cos(a))
    if(i){
      const w=j===0?v+n-1:v-1
      index.push(w-n,w,v,v,v-n,w-n)
    }
  }
  const fin=(...p)=>index.push(...p.map(v=>vertex(...v,1)))
  for(const k of [-1,1]){
    fin([-.58,-.033*k,0],[-.57,.071*k,0],[-1.02,.28*k,0])
    fin([-.66,0,0],[-1.02,.28*k,0],[-.83,0,0])
    fin([.17,.074,.102*k],[.27,-.035,.12*k],[-.17,-.133,.32*k])
    fin([-.17,-.14,0],[.13,-.17,0],[-.22,-.27,.09*k])
  }
  fin([-.28,.14,0],[.14,.18,0],[-.12,.34,0])
  const g=new T.InstancedBufferGeometry(),count=sky?4*schoolSize:960
  const attributes=new Float32Array(count*4)
  let state=89263
  const random=()=>(state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296
  // Three low ribbons, followed by the shoals beyond the four corners.
  for(let i=0;i<count;i++){
    const lead=sky&&i%(2*schoolSize)<2
    const seed=sky?[lead?0:random(),random(),lead?1:random(),i%2+2*Math.floor(i/(2*schoolSize))]:
      [random(),random(),random(),i<240?i%3:3+i%4]
    attributes.set(seed,i*4)
  }
  g.setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('fin',new T.Float32BufferAttribute(kind,1))
  g.setAttribute('shoal',new T.InstancedBufferAttribute(attributes,4))
  g.instanceCount=count
  return g
}
const schools=`
  ${airUniforms}
  uniform vec4 jump;
  const float tau=6.2831853;
  // On the apron, travel in a school on an ellipse. Beyond the stage,
  // start at water level and follow a parabola. Differentiate the same
  // equations for the body attitude, including at the apex.
  vec3 follow(vec4 seed,out vec3 forward,out float scale,out float alpha){
    float t=air.y;
    float k=seed.w;
    float f=seed.x;
    float r=seed.y-.5;
    float roll=f*tau+seed.z*2.;
    vec3 centre;
    if(k<2.5){
      float a=(.37+.019*k)*(t-135.91)+k*2.094+2.29*(f-.5);
      float x=19.7+4.9*r+2.31*k;
      float z=7.46+3.18*r+1.24*k;
      float height=1.26*sin(2.*a+.6*k);
      centre=vec3(x*sin(a),6.79+height+2.*seed.z+.47*r,z*cos(a));
      forward=vec3(x*cos(a),2.52*cos(2.*a+.6*k),-z*sin(a));
      scale=.43+.53*seed.z;
      alpha=air.x*smoothstep(.0,.26,air.x-.28*f);
    }else{
      float side=2.*mod(k,2.)-1.,bank=k<5.?1.:-1.;
      float phase=jump.x-1.79*f-.74*seed.z-.62*step(5.,k);
      float run=jump.y+.48*r;
      float u=(phase-run)/max(.01,run);
      float h=jump.z*(.63+.37*seed.z)+2.4*r;
      float altitude=h*(1.-u*u);
      // Keep the arc clear of the 90 x 51 m canopy and the corner LEDs.
      centre=vec3(side*(27.5-18.5*u+8.3*r),5.1+altitude,bank*(41.+6.32*r+5.*seed.z+3.6*cos(3.*u)));
      forward=vec3(-18.5*side,-2.*h*u,-10.8*bank*sin(3.*u));
      scale=.63+1.24*seed.z+.19*cos(roll);
      alpha=smoothstep(-.49,2.1,altitude)*air.x;
    }
    forward=normalize(forward);
    return centre;
  }
`
function fish(u){
  const m=new T.ShaderMaterial({uniforms:u,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
    vertexShader:`
      ${schools}
      attribute vec4 shoal;
      attribute float fin;
      varying vec4 vData;
      varying vec3 world,local;
      void main(){
        vec3 forward;
        float size,alpha;
        vec3 centre=follow(shoal,forward,size,alpha);
        vec3 lateral=normalize(cross(forward,vec3(0.,1.,0.)));
        vec3 up=cross(lateral,forward);
        vec3 p=position;
        float time=air.y*(5.+2.*shoal.z)+shoal.y*tau;
        float roll=.31*sin(time*.41);
        float s=sin(roll),c=cos(roll);
        p.z+=.26*sin(time+3.19*p.x)*pow(max(0.,.16-p.x),1.64);
        p.yz=mat2(c,s,-s,c)*p.yz;
        world=centre+size*(p.x*forward+p.y*up+p.z*lateral);
        vec4 mv=viewMatrix*vec4(world,1.);
        gl_Position=projectionMatrix*mv;
        float pulse=airWave.y*exp(-abs(airWave.x-.79*shoal.x-.41*shoal.z)*4.);
        float fade=smoothstep(2.,7.,-mv.z)*(1.-smoothstep(121.,195.,-mv.z));
        vData=vec4(alpha*fade,fin,shoal.z,pulse);
        local=position;
      }
    `,
    fragmentShader:`
      ${airUniforms}
      varying vec4 vData;
      varying vec3 world,local;
      void main(){
        if(vData.x<.002)discard;
        vec3 view=normalize(cameraPosition-world);
        vec3 n=normalize(cross(dFdx(world),dFdy(world)));
        float sheen=pow(abs(dot(n,normalize(view+vec3(.33,.72,.83)))),8.);
        float pearl=pow(.5+.5*cos(local.x*13.+world.x*.43+air.y*2.1),4.);
        float lateral=exp(-abs(local.y+.026)*36.);
        float belly=1.-smoothstep(-.18,.18,local.y);
        vec3 c=mix(airLow,airHigh,.17+.54*belly+.28*vData.z);
        c*=.24+.17*pearl+.12*vData.z+.22*vData.w;
        c+=vec3(.83,.98,1.)*(.06+.51*sheen+.22*lateral+.16*vData.w);
        c+=airHigh*vData.y*(.13+.23*vData.z);
        float eye=length(local.xy-vec2(.493,.044));
        c*=.07+.93*smoothstep(.032,.047,eye);
        c+=vec3(1.)*.63*exp(-abs(eye-.058)*90.);
        gl_FragColor=vec4(c,vData.x*(1.-.19*vData.y));
      }
    `})
  return new T.Mesh(silverFish(),m)
}

// Two long banks rise in the first refrain. Two more cross from the
// short ends in the reprise. Both the droplets and the 3D fish use the
// same continuous world arc, including when the music is scrubbed.
const schoolSize=312,sprayPerSchool=5500
const current=`
  ${airUniforms}
  uniform float pixel;
  const float tau=6.2831853;
  vec3 course(vec4 seed,float delay,out vec3 tangent,out float age,out float show){
    float second=step(2.,seed.w);
    float side=1.-2.*mod(seed.w,2.);
    float late=.067*second+.06*mod(seed.w,2.);
    float spread=sqrt(seed.x);
    float t=airPair.x-late-.83*seed.x-delay;
    float u=t-1.;
    float a=seed.y*tau;
    float roll=a+t*5.2+seed.w*1.58;
    float deep=spread*(3.+12.*seed.z);
    float h=airPair.z-36.-second*20.-spread*(1.+24.*(1.-seed.z));
    float reach=79.-21.*second+13.*seed.x;
    float bend=13.+8.*second;
    float y=36.+(1.-u*u)*h+deep*cos(roll);
    float x=-reach*u;
    float z=19.+sin(t*3.14159)*bend+deep*sin(roll);
    float slope=bend*3.14159*cos(t*3.14159)+deep*5.2*cos(roll);
    vec3 center=vec3(x*side,y,z*side);
    tangent=vec3(-reach*side,-2.*h*u-deep*5.2*sin(roll),slope*side);
    if(second>.5){
      center=vec3(-center.z,y,center.x);
      tangent=vec3(-tangent.z,tangent.y,tangent.x);
    }
    tangent=normalize(tangent);
    age=t;
    show=smoothstep(.0,.16,t)*(1.-smoothstep(1.85,2.03,t))*air.x;
    return center;
  }
`
function crestSchool(u){
  const body=silverFish(true)
  const m=new T.ShaderMaterial({uniforms:u,transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,
    vertexShader:current+`
      attribute vec4 shoal;
      attribute float fin;
      varying vec3 world,skin;
      varying vec4 shine;
      void main(){
        float t,show;
        vec3 forward;
        vec3 c=course(shoal,0.,forward,t,show);
        vec3 lateral=normalize(cross(forward,vec3(0.,1.,0.)));
        vec3 up=cross(lateral,forward);
        float w=air.y*6.38+shoal.y*tau;
        float turn=.38*sin(.62*w)+.21*sin(8.*t);
        vec3 p=position;
        p.z+=.23*sin(w+3.4*p.x)*pow(max(0.,.18-p.x),1.7);
        p.yz=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*p.yz;
        float size=.91+1.47*shoal.z+5.6*exp(-85.*shoal.x);
        world=c+size*(p.x*forward+p.y*up+p.z*lateral);
        skin=position;
        vec4 eye=viewMatrix*vec4(world,1.);
        gl_Position=projectionMatrix*eye;
        float flash=airWave.y*exp(-abs(airWave.x-.71*shoal.x)*5.8);
        shine=vec4(show*smoothstep(3.,13.,-eye.z),fin,flash,shoal.z);
      }`,
    fragmentShader:`
      varying vec3 world,skin;
      varying vec4 shine;
      void main(){
        if(shine.x<.002)discard;
        vec3 n=normalize(cross(dFdx(world),dFdy(world)));
        vec3 v=normalize(cameraPosition-world);
        float rim=pow(1.-min(1.,abs(dot(n,v))),2.);
        float sparkle=pow(abs(dot(n,normalize(v+vec3(.32,.84,.47)))),12.);
        float pearl=exp(-abs(skin.y-.031)*32.);
        vec3 color=mix(vec3(.024,.31,.66),vec3(.42,1.,.95),smoothstep(-.17,.17,-skin.y));
        color+=vec3(.58,.86,.99)*(.36*rim+.62*sparkle+.6*pearl+.17*shine.y);
        color*=.74+.7*shine.z+.4*shine.w;
        color*=.084+.916*smoothstep(.024,.048,length(skin.xy-vec2(.49,.055)));
        gl_FragColor=vec4(color,shine.x*(.94-.21*shine.y));
      }`})
  const schools=new T.Mesh(body,m)
  schools.name='跃 · 凌空银鱼'
  const bubbles=new T.BufferGeometry(),n=sprayPerSchool*4
  const seeds=new Float32Array(n*4),offsets=new Float32Array(n*3)
  let rng=31415
  const pick=()=>(rng=(Math.imul(1664525,rng)+1013904223)>>>0)/4294967296
  for(let i=0;i<n;i++){
    const fish=(2*Math.floor(pick()*schoolSize)+i%2+2*schoolSize*Math.floor(i/(2*sprayPerSchool)))*4
    seeds.set(body.attributes.shoal.array.subarray(fish,fish+4),i*4)
    offsets.set([pick(),pick(),pick()],i*3)
  }
  bubbles.setAttribute('position',new T.BufferAttribute(offsets,3))
  bubbles.setAttribute('shoal',new T.BufferAttribute(seeds,4))
  const mist=new T.ShaderMaterial({uniforms:u,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:current+`
      attribute vec4 shoal;
      varying vec3 glow;
      void main(){
        float age,show;
        vec3 tangent;
        float d=position.x;
        vec3 p=course(shoal,.21*d,tangent,age,show);
        float a=position.z*tau;
        float radius=(.25+5.43*d)*sqrt(position.y);
        p+=vec3(radius*cos(a),radius*sin(3.*a)-11.*d*d,radius*sin(a));
        vec4 eye=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        float glint=pow(.5+.5*cos(a*13.+age*21.+4.*air.y),6.);
        float px=pixel*projectionMatrix[1][1]/max(1.,-eye.z);
        gl_PointSize=clamp(px*(.22+.47*glint+.24*d),1.64,15.);
        float opacity=smoothstep(2.,13.,-eye.z)*show*(1.-.78*d)*(.37+.69*glint);
        vec3 tint=mix(vec3(.03,.53,.93),vec3(.48,1.,.94),.55*position.y+.44*glint);
        // Leave the leader and the shape of the pectoral fins visible
        // when two schools line up at the apex from an end stand.
        glow=tint*opacity*(.51+.29*air.w)*(.75+.25*position.z);
      }`,
    fragmentShader:`
      varying vec3 glow;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        gl_FragColor=vec4(glow*exp(-5.2*dot(p,p)),1.);
      }`})
  const veil=new T.Points(bubbles,mist)
  veil.name='跃 · 浪尖银雾'
  schools.add(veil)
  schools.userData.pose=surf=>{
    schools.visible=!!surf&&surf.u<3.19
    if(schools.visible){
      // Opposite paths form consecutive pairs in both draw buffers.
      body.instanceCount=surf.schools*schoolSize
      bubbles.setDrawRange(0,surf.schools*sprayPerSchool)
    }
  }
  return schools
}

// A narrow flash of spray at each end of each arc. Leave the underside
// of the fish visible while they turn and dive.
function breakers(u){
  const g=new T.BufferGeometry(),n=18400
  const pos=new Float32Array(n*3),seed=new Float32Array(n*4)
  let rng=8192
  const next=()=>(rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296
  for(let i=0;i<n;i++){
    pos.set([next(),next(),next()],3*i)
    seed.set([next(),next(),next(),3+i%4],4*i)
  }
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setAttribute('shoal',new T.BufferAttribute(seed,4))
  const m=new T.ShaderMaterial({uniforms:u,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      ${schools}
      uniform float pixel;
      attribute vec4 shoal;
      varying vec3 light;
      void main(){
        float k=shoal.w;
        float side=2.*mod(k,2.)-1.,bank=k<5.?1.:-1.;
        float r=shoal.y-.5;
        float entry=step(.5,position.x);
        float run=jump.y+.48*r;
        float t=jump.x-1.79*shoal.x-.74*shoal.z-.62*step(5.,k)-2.*run*entry;
        float a=tau*position.y,speed=position.z*7.8;
        vec3 p=vec3(side*(46.-37.*entry+8.3*r),5.1,bank*(37.44+6.32*r+5.*shoal.z));
        p+=vec3(3.1*cos(a),speed,4.6*sin(a))*t;
        p.y-=4.91*t*t;
        vec4 v=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(pixel*projectionMatrix[1][1]*(.041+.046*position.z)/max(1.,-v.z),1.4,10.);
        float alpha=smoothstep(0.,.12,t)*(1.-smoothstep(.6,1.65,t))*smoothstep(2.8,4.7,p.y);
        light=mix(airHigh,vec3(.98,1.,1.),position.z)*alpha*air.x*1.03;
      }
    `,
    fragmentShader:`
      varying vec3 light;
      void main(){
        vec2 p=2.*gl_PointCoord-1.;
        gl_FragColor=vec4(light*exp(-4.2*dot(p,p)),1.);
      }
    `})
  return new T.Points(g,m)
}

// Fork the staghorn colonies progressively. Taper every limb and give
// neighbouring branches the same activation time at a shared joint.
function coral(u){
  const pos=[],params=[],index=[],ends=[]
  let seed=6139
  const random=()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
  function limb(x,y,z,a,b,length,r,level,colour,t){
    const dx=length*Math.sin(a)*Math.cos(b),dz=length*Math.sin(a)*Math.sin(b)
    const dy=length*Math.cos(a)
    const t1=t+.138
    const fork=level===4
    const n=6
    for(let i=0;i<=2;i++){
      const v=i/2,radius=r*(1-v*(fork?.98:.32))
      const base=pos.length/3
      for(let j=0;j<n;j++){
        const q=j*2*Math.PI/n,c=radius*Math.cos(q),s=radius*Math.sin(q)
        pos.push(x+v*dx+c,y+v*dy-.15*(c+s),z+v*dz+s)
        params.push(t+(t1-t)*v,colour,level+v,.5+.5*Math.sin(q))
        if(i){
          const h=base+j,k=base+(j+1)%n
          index.push(h-n,k-n,h,h,k-n,k)
        }
      }
    }
    if(fork){
      ends.push(x+dx,y+dy,z+dz)
      return
    }
    for(const side of [-1,1]){
      const dir=.53*a+side*(.32+.71*random())
      limb(x+dx,y+dy,z+dz,dir,b+(random()-.5)*1.37,length*(.64+.28*random()),r*.75,level+1,colour,t1)
    }
  }
  for(const side of [-1,1])for(let i=0;i<55;i++){
    const x=side*(6.74+i*.62),z=6.4+7.*Math.sin(i*.7)+2.4*random()
    const size=.31+1.13*random()
    limb(x,deck.y-.075,z,.21*side+.81*(random()-.5),Math.PI*random(),1.38*size,.241*size,0,random(),.16*i/55)
  }
  const g=new T.BufferGeometry()
  g.setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('bud',new T.Float32BufferAttribute(params,4))
  const m=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,transparent:true,forceSinglePass:true,depthWrite:false,
    vertexShader:`
      ${airUniforms}
      attribute vec4 bud;
      varying vec3 light;
      varying float opacity;
      void main(){
        vec3 p=position;
        float k=airWave.z;
        float open=smoothstep(bud.x,bud.x+.14,k);
        float t=air.y*.89+.29*p.x+.13*p.z;
        p.x+=.053*(p.y-${deck.y})*sin(t);
        float flash=airWave.y*exp(-abs(airWave.x-.043*abs(p.x))*3.8);
        vec3 shade=mix(vec3(1.,.15,.04),vec3(.44,.05,.61),bud.y);
        if(bud.y<.31)shade=vec3(.019,.55,.62);
        if(bud.y>.85)shade=vec3(.93,.34,.063);
        float tip=smoothstep(3.1,5.,bud.z);
        light=mix(shade,vec3(.99,.93,.72),tip*.79)*(.37+.4*bud.w+.29*flash+.47*tip);
        opacity=open*air.x;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader:`
      varying vec3 light;
      varying float opacity;
      void main(){
        gl_FragColor=vec4(light,opacity);
      }
    `})
  const endsGeo=new T.BufferGeometry()
  endsGeo.setAttribute('position',new T.Float32BufferAttribute(ends,3))
  const glow=new T.ShaderMaterial({uniforms:u,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      ${airUniforms}
      uniform float pixel;
      varying vec3 pearl;
      void main(){
        vec3 p=position;
        float t=air.y*.89+.29*p.x+.13*p.z;
        p.x+=.053*(p.y-${deck.y})*sin(t);
        vec4 mv=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        float glow=pow(.5+.5*sin(4.1*t+p.y*7.3),6.);
        float open=smoothstep(.78,.97,airWave.z);
        gl_PointSize=clamp(pixel*projectionMatrix[1][1]*(.051+.092*glow)/max(1.,-mv.z),1.4,11.);
        pearl=vec3(1.,.82,.57)*(.48+.87*glow)*open*air.x;
      }
    `,
    fragmentShader:`
      varying vec3 pearl;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        gl_FragColor=vec4(pearl*exp(-4.*dot(p,p)),1.);
      }
    `})
  const colony=new T.Mesh(g,m)
  colony.add(new T.Points(endsGeo,glow))
  return colony
}

export function shoal(u){
  const jump=new T.Vector4(),uniforms={...u,jump:{value:jump}}
  const swarm=fish(uniforms),foam=breakers(uniforms),reef=coral(u),high=crestSchool(u)
  const group=new T.Group()
  group.name='跃 · 珊瑚花园'
  group.add(swarm,foam,reef,high)
  group.traverse(obj=>{obj.layers.set(1);obj.frustumCulled=false;obj.renderOrder=obj===reef?3:5})
  group.userData.pose=({time,breach,still,surf})=>{
    high.userData.pose(surf)
    const jumpTime=breach?time-breach.entry:-1
    const active=jumpTime>=0&&time<=breach.end
    if(active)jump.set(jumpTime,breach.top-breach.entry,breach.entry<200?36:44,0)
    else jump.set(-1,1,1,0)
    swarm.geometry.instanceCount=active?960:240
    foam.visible=active
    reef.visible=still>0
  }
  return group
}
