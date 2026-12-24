import * as T from './lib/three.module.min.js'
import {airUniforms} from './weather-light.js'
import {aerialButterfly,butterflyAt} from './duet-cues.js'
import {fade} from './show.js'

// The two pairs of wings have different curvature and scalloped edges.
// The fold axis is on the thorax. The hindwing and its tail trail the
// forewing slightly on every upstroke.
function wings(){
  const p=[],uv=[],piece=[],tri=[]
  function point(x,y,z,u,v,k){
    p.push(x,y,z);uv.push(u,v);piece.push(k)
  }
  function cell(j,n){tri.push(j,j+1,j+n,j+1,j+n,j+n+1)}
  function bezier(a,b,c,d,t){
    const q=1-t
    return q*q*q*a+3*q*q*t*b+3*q*t*t*c+t*t*t*d
  }
  for(const sign of [-1,1])for(let hind=0;hind<2;hind++){
    const h=72,w=15
    for(let i=0;i<=h;i++){
      const u=i/h,v=u<.5?u*2:(u-.5)*2
      let x,y
      if(!hind){
        x=u<.5?bezier(.03,.62,2.06,2.39,v):bezier(2.39,2.61,2.05,1.51,v)
        y=u<.5?bezier(.57,1.51,2.31,1.96,v):bezier(1.96,1.49,.31,-.13,v)
      }else{
        x=u<.5?bezier(1.51,1.99,1.45,.86,v):bezier(.86,.46,.15,.03,v)
        y=u<.5?bezier(.14,-.55,-1.45,-1.49,v):bezier(-1.49,-1.55,-.92,-.39,v)
      }
      const tail=hind*Math.exp(-((u-.435)**2)*880)
      const edge=.047*(1-Math.cos(16*Math.PI*u))*(hind?1:fade(.45,.57,u))
      for(let j=0;j<=w;j++){
        const t=j/w,f=t**3,r=t-f*edge*.6
        const a=p.length/3
        const tip=.8*tail*f
        const rise=.23*Math.sin(t*Math.PI)+.07*Math.cos(u*7)*t+.12*tip
        point(sign*(.04+r*x+.16*tip),(.14-.34*hind)*(1-r)+r*y-tip,rise-.09*hind,u,t,hind)
        if(j<w&&i<h)cell(a,w+1)
      }
    }
  }
  // Tapered abdomen and head, continuous antennae with teardrop tips.
  function tube(count,profile){
    const n=9
    for(let i=0;i<=count;i++){
      const t=i/count,[x,y,z,r]=profile(t)
      for(let j=0;j<=n;j++){
        const a=p.length/3,phi=2*Math.PI*j/n
        point(x+r*Math.cos(phi),y,z+r*Math.sin(phi),j/n,t,2)
        if(j<n&&i<count)cell(a,n+1)
      }
    }
  }
  tube(32,t=>[0,1.39*t-.95,.093,.11*Math.sqrt(t)*(1-.28*Math.sin(8*t))*Math.sin(Math.PI*t)**.31])
  for(const sign of [-1,1])tube(21,t=>[sign*(.014+.38*t*t),.32+.68*t-.19*t*t,.09+.22*t,.012+.024*t**13])
  const g=new T.BufferGeometry()
  g.setIndex(tri)
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('piece',new T.Float32BufferAttribute(piece,1))
  return g
}
const bend=`
  uniform vec2 motion;
  attribute float piece;
  vec3 foldWing(){
    vec3 p=position;
    if(piece<1.5){
      float angle=.29+motion.x*(1.-.22*piece)+.1*uv.y+.09*sin(uv.x*6.28+motion.x*2.);
      float c=cos(angle),s=sin(angle);
      p.xz=mat2(c,sign(p.x)*s,-sign(p.x)*s,c)*p.xz;
      p.y+=.18*motion.x*uv.y;
    }
    return p;
  }
`
const wingVertex=bend+`
  varying vec2 surface;
  varying float part,reflection;
  void main(){
    part=piece;
    surface=uv;
    vec3 p=foldWing();
    reflection=clamp(.5+.5*dot(normalize(cameraPosition-modelMatrix[3].xyz),normalize(mat3(modelMatrix)*vec3(-.22*position.x,0.,1.))),0.,1.);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`
const wingFragment=`
  ${airUniforms}
  uniform vec2 motion;
  uniform vec3 dye;
  varying vec2 surface;
  varying float part,reflection;
  void main(){
    float u=surface.x,t=surface.y;
    float blink=airWave.y*exp(-airWave.x*3.);
    float shift=.5+.5*cos(5.1*t-6.*motion.x+u*3.4+reflection*3.);
    vec3 pearl=mix(dye,vec3(1.),.32+.38*shift);
    vec3 c;
    if(part>1.5){
      c=mix(dye,pearl,.55+.42*cos(6.28*u))*(.7+.53*shift);
    }else{
      float a=u*8.+.29*sin(t*3.14);
      float arc=abs(fract(a+.5)-.5);
      float b=abs(fract(2.*a+.5)-.5);
      float joint=.57+.064*sin(8.7*u+.36*part);
      float fork=abs(t-joint-.07*arc);
      float dist=min(arc*.29,min(fork,b*.17+.31*max(0.,joint-t)));
      float aa=max(.004,fwidth(t)*.68);
      float vein=1.-smoothstep(.002,.009+aa,dist);
      float rim=1.-smoothstep(.003,.022+aa,min(1.-t,min(u,1.-u)));
      float dotty=length(vec2((t-.895)*13.,arc*4.4));
      float dots=1.-smoothstep(.56,.76+2.*aa,dotty);
      float band=1.-smoothstep(.74,.9,t);
      float film=.53+.74*shift+.15*cos(9.*a+17.*t);
      float core=.24+1.32*t;
      vec3 cell=mix(dye,pearl,.18*shift)*(film*core);
      c=cell*(.17+.83*band)*(1.-.77*vein);
      c+=pearl*(.28*vein+.91*rim+1.08*dots);
      c+=dye*.41*exp(-37.*abs(t-.764-.024*cos(a*6.28)));
      c*=.91+.28*reflection+.52*blink;
    }
    gl_FragColor=vec4(c,motion.y*(.79+.16*shift));
  }
`

function motes(u){
  let state=180165
  const next=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)
  const n=4200,p=new Float32Array(n*3)
  for(let i=0;i<3*n;i++)p[i]=next()
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(p,3))
  const path=Array.from({length:32},()=>new T.Vector4())
  const mat=new T.ShaderMaterial({
    uniforms:{...u,path:{value:path}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      ${airUniforms}
      uniform vec4 path[32];
      uniform float pixel;
      varying vec3 glow;
      void main(){
        float seed=position.x;
        float right=step(.5,position.y);
        float life=fract(seed+air.y*.55);
        float frame=life*14.99;
        int i=int(frame)+int(right)*16;
        vec4 trail=mix(path[i],path[i+1],fract(frame));
        float phase=position.z*6.283185;
        float off=fract(2.*position.y);
        float a=phase+life*4.75;
        vec3 d=vec3(cos(a),sin(a),sin(a+seed*3.84));
        vec3 p=trail.xyz+d*(1.12+1.44*life)*sqrt(off);
        p.y-=life*(1.5+seed);
        vec4 mv=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        float px=.5*pixel*projectionMatrix[1][1]/max(1.,-mv.z);
        float dotSize=.041+.095*pow(seed,5.)+.073*pow(off,6.);
        gl_PointSize=clamp(dotSize*px,1.6,18.);
        float energy=.41+.39*pow(sin(a*3.+phase)*.5+.5,4.)+.57*air.w;
        float power=energy*trail.w*air.x*(1.-life)*smoothstep(.11,1.63,px*dotSize);
        glow=mix(airLow,airHigh,right)*power*smoothstep(1.,5.,-mv.z);
      }
    `,
    fragmentShader:`
      varying vec3 glow;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float d=dot(p,p);
        gl_FragColor=vec4(glow*(.86*exp(-6.*d)+.09*exp(-3.*d)),1.);
      }
    `
  })
  const dust=new T.Points(g,mat)
  dust.layers.set(1)
  dust.frustumCulled=false
  dust.renderOrder=4
  dust.userData.pose=s=>{
    for(let i=0;i<32;i++){
      const p=butterflyAt(s-i%16/(15*.55),i>=16?1:0,fade)
      if(p)path[i].set(p.x,p.y,p.z,p.strength)
      else path[i].set(0,0,0,0)
    }
  }
  return dust
}

// The four forewing tips seed drifting sparks during the crossing.
// Solve the previous 3.1 seconds from the recording clock. A forward
// cache would leave the wrong trail when the viewer seeks or pauses.
const flightSamples=19,trailSpan=3.1
function wingDust(u){
  const ribbons=Array.from({length:flightSamples*4},()=>new T.Vector4())
  const count=6800,seeds=new Float32Array(count*3)
  let state=30915
  for(let i=0;i<seeds.length;i++)
    seeds[i]=((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(seeds,3))
  const m=new T.ShaderMaterial({
    uniforms:{...u,ribbons:{value:ribbons}},
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      ${airUniforms}
      uniform float pixel;
      uniform vec4 ribbons[${4*flightSamples}];
      varying vec3 color;
      void main(){
        float side=floor(4.*position.x);
        float a=fract(position.y+air.y/${trailSpan});
        float d=a*${flightSamples-1}.;
        int j=int(side)*${flightSamples}+min(int(d),${flightSamples-2});
        vec4 p=mix(ribbons[j],ribbons[j+1],fract(d));
        float t=position.z*6.283185+side*.87;
        float h=fract(position.x*241.);
        vec3 drift=vec3(cos(t+1.76*a),sin(t+3.1*a),cos(7.*t-3.5*a));
        p.xyz+=drift*sqrt(h)*(1.32+8.28*a);
        p.y-=a*a*(14.+9.*h);
        vec4 eye=viewMatrix*vec4(p.xyz,1.);
        gl_Position=projectionMatrix*eye;
        float px=.5*pixel*projectionMatrix[1][1]/max(1.,-eye.z);
        float pearl=pow(.5+.5*cos(t*7.+air.y*4.+h*27.),9.);
        float size=px*(.63+.74*pearl+.78*h+.53*a);
        gl_PointSize=clamp(size,1.67,23.);
        float beat=airWave.y*exp(-3.*abs(airWave.x-a*.93));
        float strength=p.w*(.51+.42*beat+.58*pearl)*smoothstep(.0,.15,a)*(1.-smoothstep(.31,.99,a));
        strength*=smoothstep(3.,24.,-eye.z)*clamp(size/1.67,.15,1.)*air.w;
        color=mix(mix(airLow,airHigh,step(2.,side)),vec3(1.),pearl*.45)*strength;
      }`,
    fragmentShader:`
      varying vec3 color;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float d=dot(p,p);
        gl_FragColor=vec4(color*(exp(-6.3*d)+.093*exp(-2.5*d)),1.);
      }`
  })
  const sparks=new T.Points(g,m),point=new T.Vector3(),turn=new T.Euler()
  sparks.name='绅士 · 翼尖流光'
  sparks.layers.set(1);sparks.frustumCulled=false;sparks.renderOrder=4
  sparks.userData.pose=(time,flock)=>{
    sparks.visible=!!flock
    if(!flock)return
    for(let k=0;k<2;k++)for(let j=0;j<flightSamples;j++){
      const q=j?aerialButterfly(time-trailSpan*j/(flightSamples-1),k,fade):flock[k]
      const index=k*2*flightSamples+j
      if(!q){
        // Repeat the earliest valid location, fading out instead of
        // interpolating a trail back to the coordinate origin.
        ribbons[index].copy(ribbons[index-1]).w=0
        ribbons[index+flightSamples].copy(ribbons[index+flightSamples-1]).w=0
        continue
      }
      // Same u=.5, v=1 point, same hinge angle as foldWing().
      const tilt=.39+q.flap+.09*Math.sin(3.14+q.flap*2)
      const c=Math.cos(tilt),s=Math.sin(tilt),rise=.07*Math.cos(3.5)
      turn.set(q.pitch,q.yaw,q.roll,'YXZ')
      for(let side=0;side<2;side++){
        point.set((side?1:-1)*(2.43*c-rise*s),1.96+.18*q.flap,2.43*s+rise*c)
             .multiplyScalar(q.scale).applyEuler(turn)
        ribbons[index+side*flightSamples].set(q.x+point.x,q.y+point.y,q.z+point.z,q.gather)
      }
    }
  }
  return sparks
}

// No triangle index on the airborne version. Each point of the wing
// geometry forms a small light in flight. Thin the dense central rows.
function skyPair(u,shape){
  const geometry=new T.BufferGeometry()
  for(const k of ['position','uv','piece'])geometry.setAttribute(k,shape.attributes[k])
  return [u.airLow,u.airHigh].map(dye=>{
    const material=new T.ShaderMaterial({
      uniforms:{...u,dye,motion:{value:new T.Vector2()}},
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:bend+airUniforms+`
        uniform vec3 dye;
        uniform float pixel;
        varying vec3 glow;
        varying float angle,resolve;
        void main(){
          gl_Position=vec4(2.,2.,2.,1.);
          float seed=fract(109.37*uv.x+21.76*uv.y+.297*piece+.51*sign(position.x));
          if(piece<1.5&&uv.y<.17+.23*seed)return;
          vec3 p=foldWing();
          float phase=seed*53.+air.y*.65;
          float close=smoothstep(.04,.92,motion.y+.32*(seed-.5));
          float cloud=1.-close;
          float vein=1.-smoothstep(.04,.16,abs(fract(8.*uv.x+.21*sin(uv.y*3.14)+.5)-.5));
          float dots=step(.89,uv.y)*step(uv.y,.97)*step(.73,vein);
          float edge=step(.98,uv.y);
          float band=exp(-68.*abs(uv.y-.73-.034*sin(50.*uv.x)));
          float spread=piece>1.5?.02:.034+.17*(1.-edge)*seed;
          p+=vec3(cos(phase),sin(phase*1.24),sin(phase*3.17))*(spread+cloud*cloud*(2.1+4.5*seed));
          p.y-=cloud*2.8;
          vec4 v=modelViewMatrix*vec4(p,1.);
          if(v.z>-.1)return;
          gl_Position=projectionMatrix*v;
          float px=.5*pixel*projectionMatrix[1][1]/(-v.z);
          float sparkle=pow(.5+.5*sin(phase*2.8+uv.y*17.),6.);
          float blink=airWave.y*exp(-5.*abs(airWave.x-.6*uv.y));
          float rim=.95*edge+.67*vein+.87*band+1.4*dots;
          if(piece>1.5)rim=.16;
          float size=1.06+.49*rim+.59*sparkle+1.3*cloud;
          gl_PointSize=clamp(px*size,1.8,26.);
          float cover=clamp(px*size/1.8,.19,1.)*smoothstep(6.,44.,-v.z);
          vec3 eye=normalize(-v.xyz);
          float face=abs(dot(eye,normalize(modelViewMatrix[2].xyz)));
          float light=(.18+rim)*(.37+.68*sparkle+.52*blink)*(.57+.43*close);
          light*=.36+.64*smoothstep(.11,.69,face);
          glow=mix(dye,vec3(1.),.05+.27*edge+.43*dots)*light*cover*motion.y;
          angle=phase*1.71;
          resolve=smoothstep(5.,17.,gl_PointSize);
        }`,
      fragmentShader:`
        varying vec3 glow;
        varying float angle,resolve;
        void main(){
          vec2 p=gl_PointCoord*2.-1.;
          float r=dot(p,p);
          float wing=p.x*p.x+(abs(p.y)-.22)*(abs(p.y)-.22);
          float star=exp(-5.*r)+.19*exp(-2.*r);
          float small=exp(-10.*wing)*(.63+.37*cos(6.*angle))+.37*exp(-44.*p.x*p.x-3.*p.y*p.y);
          gl_FragColor=vec4(glow*mix(star,small,.75*resolve)*(1.-smoothstep(.55,1.,r)),1.);
        }`
    })
    const item=new T.Points(geometry,material)
    item.name='绅士 · 天空蝶阵'
    item.layers.set(1)
    item.renderOrder=5
    item.frustumCulled=false
    return item
  })
}

export function butterflies(u){
  const group=new T.Group(),g=wings()
  group.name='绅士 · 双蝶'
  const dust=motes(u)
  group.add(dust)
  const pair=[u.airLow,u.airHigh].map(dye=>{
    const uniforms={...u,motion:{value:new T.Vector2()},dye}
    const m=new T.ShaderMaterial({uniforms,side:T.DoubleSide,transparent:true,
      forceSinglePass:true,depthWrite:false,vertexShader:wingVertex,fragmentShader:wingFragment})
    const item=new T.Mesh(g,m)
    item.layers.set(1)
    item.renderOrder=5
    group.add(item)
    return item
  })
  const flock=skyPair(u,g),trail=wingDust(u)
  group.add(...flock,trail)
  group.userData.pose=(duet,time,flight)=>{
    for(let i=0;i<2;i++){
      const item=pair[i],p=duet[i]
      item.position.set(p.x,p.y,p.z)
      item.rotation.set(p.pitch,p.yaw,p.roll,'YXZ')
      item.scale.setScalar(p.scale)
      item.material.uniforms.motion.value.set(p.flap,p.strength)
      const q=flight?.[i],sky=flock[i]
      sky.visible=!!q&&q.gather>.001
      if(sky.visible){
        sky.position.set(q.x,q.y,q.z)
        sky.rotation.set(q.pitch,q.yaw,q.roll,'YXZ')
        sky.scale.setScalar(q.scale)
        sky.material.uniforms.motion.value.set(q.flap,q.gather)
      }
    }
    dust.userData.pose(time)
    trail.userData.pose(time,flight)
  }
  return group
}
