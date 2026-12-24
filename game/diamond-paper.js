import * as T from './lib/three.module.min.js'
import {deck,apron,flipPanel,apronLamps,eaveLamps,lampY,pit,standPoint,terrace} from './layout.js'
import {preludeGLSL,crossingGLSL,barFrames} from './diamond-light.js'

// One seeded, finite burst. Calculate position from elapsed show time, including
// braking, flutter and landing. There is no respawn loop or per-frame CPU state.
export function paperRain(parent,u){
  const seed=[],origin=[],drift=[]
  let value=175529
  const random=()=>((value=(Math.imul(1664525,value)+1013904223)>>>0)/4294967296)
  // Distributed across the opening and the margins. Locations and air drag
  // are visual estimates, not a surveyed layout of the effects equipment.
  for(let i=0;i<23400;i++){
    const n=i%18,side=n%2?1:-1,edge=n<12
    const x=edge?((n>>1)-2.5)*10.5:side*31.6
    const z=edge?side*15.8:(((n-12)>>1)-1)*10.1
    const inward=random()<.73
    const release=random()
    origin.push(x+.73*(random()-.5),z+.73*(random()-.5),.04+.36*release**3)
    const across=inward?1.6+random()*19.8:-random()*9.3
    const along=(random()-.5)*20
    drift.push(edge?along:-side*across,edge?-side*across:along,4.3+random()*12.5)
    seed.push(random(),random(),random(),random())
  }
  const base=new T.PlaneGeometry(1,1,1,5)
  const g=new T.InstancedBufferGeometry()
  g.index=base.index
  g.setAttribute('position',base.attributes.position)
  for(const [key,data,width] of [['flight',drift,3],['startAt',origin,3],['variation',seed,4]]){
    g.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(data),width))
  }
  g.instanceCount=seed.length/4
  const mat=new T.ShaderMaterial({
    uniforms:u,depthWrite:true,side:T.DoubleSide,
    vertexShader:`
    attribute vec3 startAt,flight;
    attribute vec4 variation;
    uniform float lift,folded,fxOffset;
    uniform vec4 pinkLight,pinkStage;
    varying vec3 tint;
    void main(){
      float age=pinkStage.z+fxOffset-startAt.z;
      if(age<0.){gl_Position=vec4(2.,2.,2.,1.);return;}
      float a=variation.x,b=variation.y,c=variation.z,d=variation.w;
      float angle=6.2831853*a;
      float drag=1.-exp(-(1.1+.94*b)*age);
      float hang=age-(1.-exp(-age*1.34))*.74627;
      float height=flight.z*drag-(.42+1.25*c*c)*hang;
      float rest=smoothstep(.02,1.16,height);
      float time=min(age,flight.z/(.42+1.25*c*c)+.747);
      float spin=angle+time*(1.8+2.52*b);
      vec2 slide=vec2(sin(spin*.57),cos(spin*.74+angle))*1.23;
      slide+=vec2(sin(time*.7+a*13.),cos(time*.54+b*6.))*1.35+vec2(.24,-.048)*time;
      vec2 xz=startAt.xy+flight.xy*drag+slide*drag;
      vec2 dist=abs(xz)-vec2(${deck.width/2}.0,${deck.depth/2}.0);
      float leaf=step(0.,max(dist.x,dist.y))*step(max(dist.x,dist.y),${flipPanel.height.toFixed(1)})*step(min(dist.x,dist.y),0.);
      float ground=${deck.y}-leaf*(1.-folded)*${pit.depth};
      ground+=step(max(abs(xz.x),abs(xz.y)),${deck.half})*lift*${deck.travel};
      vec2 curb=abs(xz)-vec2(${(apron.width/2-apron.radius).toFixed(2)},${(apron.depth/2-apron.radius).toFixed(2)});
      if(length(max(curb,0.))>${apron.radius})ground=.03;
      float y=max(ground+.017+.023*d,${deck.y}+.19+height+.3*rest*sin(spin*1.65));
      rest=smoothstep(.04,.73,y-ground);
      float roll=mix(1.5708,spin*1.47+.52*sin(spin*2.),rest);
      float turn=mix(6.28*d,spin*.84,rest);
      vec3 X=vec3(cos(turn),0.,sin(turn));
      vec3 Y=vec3(-sin(turn)*sin(roll),cos(roll),cos(turn)*sin(roll));
      vec3 N=cross(X,Y);
      vec3 p=vec3(xz.x,y,xz.y);
      // Let sheets drift out of focus at the lens. The portrait monitor
      // supplies diffuse glints for this foreground instead.
      float depth=-(viewMatrix*vec4(p,1.)).z;
      float lens=smoothstep(.61,2.6,depth);
      if(lens<.002){gl_Position=vec4(2.,2.,2.,1.);return;}
      float size=(.062+.123*d)*mix(.8,1.36,step(.74,a));
      float strip=step(.865,b);
      float bend=strip*(4.9*position.y+.35*sin(spin))*rest;
      float fold=mix(.49*position.y*position.y,.39*sin(position.y*6.+spin),strip);
      vec3 across=X*cos(bend)+N*sin(bend);
      p+=lens*size*(across*position.x*mix(.38+.52*c,.227,strip)+
        Y*position.y*mix(.82+.66*b,2.05+1.56*c,strip)+N*fold*rest);
      N=normalize(cross(across,Y));
      vec3 V=normalize(cameraPosition-p);
      vec3 halfV=normalize(V+normalize(vec3(.4,.72,-.54)));
      float glint=pow(abs(dot(halfV,N)),28.)*rest;
      float front=abs(dot(N,normalize(vec3(.22,.79,.29))));
      vec3 color=mix(vec3(.21,.0005,.003),vec3(.78,.003,.013),b);
      if(a>.943)color=mix(vec3(.73,.033,.008),vec3(.83,.28,.027),c);
      tint=color*(.18+.66*front*front+pinkLight.y)*(.42+.58*rest);
      tint+=vec3(1.,.21,.12)*glint*.97;
      tint*=pinkStage.w*(.39+.61*pinkLight.x);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`
      varying vec3 tint;
      void main(){gl_FragColor=vec4(tint,1.);}
    `
  })
  const rain=new T.Mesh(g,mat)
  rain.name='Red foil shower'
  rain.visible=false
  rain.frustumCulled=false
  rain.layers.enable(2)
  parent.add(rain)
  // Keep the stands out of the centre relay. Their colour, turbulence
  // and landing times are driven by the same track as the stage burst.
  const stands=terraceShower(random,u)
  rain.add(stands)
  return rain
}

// Target a specific row, not a flat disc through the seats. Trajectories
// interpolate between the emitter and the resting point with a ballistic
// rise and a slow fluttering descent. Airborne strips also twist along their
// length. Each bank gets its own delay and direction of throw.
function terraceShower(random,u){
  const stream=[],launch=[],landing=[],variation=[]
  const turns=Math.PI*2
  const count=64
  for(let bank=0;bank<5;bank++){
    for(let i=0;i<count;i++){
      const a=turns*(i+.43*bank)/count
      const row=[null,null,terrace(0),terrace(28),terrace(55)][bank]
      const mouth=row?standPoint(a,row.r-.4,row.y+1.7):
        bank===0?[47*Math.sin(a),3.36,27.5*Math.cos(a)]:standPoint(a,-6,1.5)
      const delay=.12+bank*.19+.36*(.5+.5*Math.cos(a*4))
      for(let j=0;j<(bank===4?206:356);j++){
        const tape=j<30
        const b=a+(.5-random())*(bank<2?.35:.24)
        let target
        if(bank<2){
          const v=(bank===0?.03:.33)+random()*(bank===0?.67:.66)
          target=[(51+40*v)*Math.sin(b),.08,(31+31*v)*Math.cos(b)]
        }else{
          const step=terrace(bank===4?38+Math.floor(random()*18):(bank-2)*28+Math.floor(random()*28))
          target=standPoint(b,step.r+random()*.57-.19,step.y+.045)
        }
        const peak=bank===4?38.5+random()*2:bank===3?Math.min(38.5,Math.max(target[1]+3,29+random()*11)):
          Math.max(mouth[1],target[1])+6+random()*13
        const duration=1.75+(peak-target[1])*(.57+random()*.85)
        launch.push(...mouth,delay+random()**3*1.47)
        landing.push(...target,duration)
        variation.push(random(),random(),random(),random())
        stream.push(peak,+tape)
      }
    }
  }
  const parent=new T.Group()
  parent.name='Audience foil'
  for(const tape of [false,true]){
    const base=new T.PlaneGeometry(1,1,1,tape?12:1)
    const g=new T.InstancedBufferGeometry()
    g.index=base.index
    g.setAttribute('position',base.attributes.position)
    const attrs={start:[launch,4],land:[landing,4],seed:[variation,4],apex:[stream,2]}
    for(const [name,[all,n]] of Object.entries(attrs)){
      const data=[]
      for(let i=0;i<stream.length/2;i++)if(stream[i*2+1]===+tape){
        for(let k=0;k<n;k++)data.push(all[i*n+k])
      }
      g.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(data),n))
    }
    g.instanceCount=g.attributes.start.count
    const material=new T.ShaderMaterial({
      uniforms:u,defines:tape?{STREAMER:1}:{},side:T.DoubleSide,
      vertexShader:`
      attribute vec4 start,land,seed;
      attribute vec2 apex;
      uniform vec4 pinkLight,pinkStage;
      uniform float fxOffset;
      varying vec3 tint;
      void main(){
        float age=pinkStage.z+fxOffset-start.w;
        if(age<0.){gl_Position=vec4(2.,2.,2.,1.);return;}
        float t=min(age,land.w),p=t/land.w;
        float rise=.87+.77*seed.x;
        float up=clamp(t/rise,0.,1.);
        float down=max(0.,t-rise)/(land.w-rise);
        float air=smoothstep(0.,.75,t)*(1.-smoothstep(.83,1.,p));
        float gust=6.283*seed.y;
        float spin=t*(2.7+seed.w*3.2)+gust;
        float drift=.68*(1.-exp(-1.18*t))+.32*p;
        vec3 pos=mix(start.xyz,land.xyz,mix(drift,1.,smoothstep(.85,1.,p)));
        pos.y=mix(start.y,apex.x,up*(2.-up))-(apex.x-land.y)*down*(.76+.24*down);
        pos+=air*vec3(2.7*sin(gust+t*.78)+1.5*sin(pos.z*.15+t*.44),
          .32*cos(spin*1.16),1.81*cos(gust+t*.93)+1.14*sin(pos.x*.11+t*.57));
        vec4 v=viewMatrix*vec4(pos,1.);
        float z=-v.z;
        if(z<.36||abs(v.x*projectionMatrix[0][0])>z+3.||abs(v.y*projectionMatrix[1][1])>z+3.){
          gl_Position=vec4(2.,2.,2.,1.);return;
        }
        float flying=1.-smoothstep(.92,1.,p);
        float yaw=spin*.47;
        float angle=mix(1.5708,spin+.61*sin(spin*.41),flying);
        vec3 X=vec3(cos(yaw),0.,sin(yaw)),Y=vec3(-sin(yaw)*sin(angle),cos(angle),cos(yaw)*sin(angle));
        vec3 N=cross(X,Y);
        float width=.048+.078*seed.z,len=.105+.193*seed.x;
        vec3 offset;
        #ifdef STREAMER
          float h=position.y;
          len=.57+1.6*seed.x;
          float curl=h*9.8+spin;
          float twist=sin(curl*.72)*2.15*flying;
          vec3 across=X*cos(twist)+N*sin(twist);
          offset=across*width*position.x*.89+Y*(h*len)+flying*len*.079*
            (N*sin(curl)+X*cos(curl*.77));
          N=normalize(cross(across,Y));
        #else
          offset=X*position.x*width+Y*len*position.y;
        #endif
        pos+=offset*smoothstep(.45,3.8,z);
        vec3 V=normalize(cameraPosition-pos);
        vec3 light=normalize(vec3(-pos.x,34.-pos.y,-pos.z));
        float sparkle=pow(abs(dot(N,normalize(light+V))),43.);
        float pulse=.5+.5*cos(atan(pos.x,pos.z)*8.-pinkStage.z*3.4);
        float reflection=(.35+.86*abs(dot(N,light)))*(.74+.53*pulse);
        vec3 base=seed.y<.887?mix(vec3(.195,.0007,.002),vec3(.76,.008,.02),seed.z):
          mix(vec3(.8,.08,.014),vec3(1.05,.47,.19),seed.z);
        float distanceFade=mix(1.,.43,smoothstep(12.,94.,z));
        tint=(base*reflection+vec3(1.88,.76,.45)*sparkle)*
          (.12+.88*flying)*(.36+.64*pinkLight.x+.56*pinkLight.y)*pinkStage.w*distanceFade;
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,
      fragmentShader:'varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}'
    })
    const pieces=new T.Mesh(g,material)
    pieces.frustumCulled=false
    pieces.layers.set(1)
    pieces.name=tape?'Stadium streamers':'Stadium confetti'
    parent.add(pieces)
  }
  return parent
}

// Haze is lit in world space at the lip and in the open slot. Each bank
// drifts with the show clock, including the short plume on the first hit.
export function diamondHaze(parent,u){
  const xyz=[],shape=[]
  for(const [i,[x,z]] of apronLamps.entries()){
    if(i%4===0){
      xyz.push(x,apron.y+.44,z)
      shape.push(i%28===0?2:1,i*.618,1,i/apronLamps.length)
    }
    if(i%7===0){
      xyz.push(x*.88,apron.y+3.6+(i%5)*.91,z*.88)
      shape.push(0,i*2.138,.53+.051*(i%8),i/apronLamps.length)
    }
  }
  // The moving pair does not always coincide with the every-fifth
  // permanent glare sprites. A narrow peak hands off to the next bar.
  for(const [i,[x,z,nx,nz]] of eaveLamps.entries()){
    xyz.push(x+.36*nx,lampY[2],z+.36*nz)
    shape.push(3,i*.618,1,i/eaveLamps.length)
  }
  // Sample the shared curve in the existing haze draw. A soft scattering
  // volume remains visible even looking straight along one of the sheets.
  for(const [i,[x,z,nx,nz]] of barFrames.entries()){
    xyz.push(x,0,z)
    shape.push(4,nx,nz,i/barFrames.length)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('shape',new T.Float32BufferAttribute(shape,4))
  const m=new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      ${preludeGLSL}
      ${crossingGLSL}
      attribute vec4 shape;
      uniform vec4 motorPattern;
      uniform vec4 pinkLight,pinkStage;
      uniform float pixel,media,level,fxOffset;
      varying vec3 info,tint;
      void main(){
        float seed=shape.y;
        float drive=pinkSweep.w*(1.-clamp(dot(motorPattern,vec4(1.)),0.,1.));
        if(shape.x>3.5){
          float d=roseNearest(shape.w);
          float energy=roseJoin(d,0.)*roseLock(d,0.)*drive;
          if(energy<.002){
            gl_Position=vec4(2.,2.,2.,1.);
            gl_PointSize=1.;
            return;
          }
          vec3 p=roseMeeting(vec4(position.xz,shape.yz),d);
          vec4 v=viewMatrix*vec4(p,1.);
          float diameter=7.+6.*pinkSweep.z+2.*pinkAir.w;
          gl_Position=projectionMatrix*v;
          gl_PointSize=clamp(diameter*pixel*.5*projectionMatrix[1][1]/max(1.,-v.z),1.,280.);
          float scatter=energy*level*(.011+.016*pinkSweep.z)*(1.-.38*pinkAir.y)*smoothstep(5.,27.,-v.z);
          info=vec3(shape.x,dot(p,vec3(.071,.03,.054)),scatter);
          tint=roseTint(1.,.17);
          return;
        }
        float roof=step(2.5,shape.x);
        float offset=roseOffset(shape.w,roof);
        float twin=rosePair(offset,roof);
        if(roof>.5&&drive*twin<.001){
          gl_Position=vec4(2.,2.,2.,1.);
          gl_PointSize=1.;
          return;
        }
        float hit=max(0.,pinkStage.z+fxOffset);
        float plume=smoothstep(0.,.49,hit)*(1.-smoothstep(2.,10.,hit));
        vec3 p=position;
        float mist=1.-step(.5,shape.x);
        p.xz+=mist*vec2(3.1*sin(seed+(media+fxOffset)*.34),1.8*cos(seed*.68+(media+fxOffset)*.31));
        p.y+=mist*(1.7*sin(seed*.75+media*.53)+plume*3.4);
        vec4 v=viewMatrix*vec4(p,1.);
        float r=mix(shape.x>1.5?8.3:2.6,shape.z*(23.+12.*plume),mist);
        float sweep=roseBank(offset,roof)*pinkSweep.z;
        // Keep radius and hue constant across a two-bar handoff. Only
        // radiance interpolates, so the bloom cannot pulse at bar pitch.
        float peak=max(pinkTwin.z,pinkTwin.w);
        r+=drive*mix(sweep*(2.+10.*pinkArc.x),7.+18.*peak,roof);
        float pixels=r*pixel*projectionMatrix[1][1]*.5/max(1.,-v.z);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(pixels,1.,700.);
        float power=mist>.5?(.05+.14*plume+.055*pinkLight.z)*pinkLight.x:
          (.38*pinkLight.x+.69*pinkLight.z+.38*pinkLight.y)*(.23+.77*pow(.5+.5*cos(seed*2.8-media*3.3),4.));
        tint=mist>.5?vec3(.92,.038,.027):vec3(1.,.55,.35);
        tint=mix(tint,roseTint(roof,.06+.35*sweep+.9*roof),drive);
        float drift=mist>.5?.02+.47*sweep:.035+.83*sweep;
        drift*=mix(.19,1.35,pinkArc.x)*(1.-pinkArc.y);
        power=roof>.5?drive*twin*1.51:mix(power,drift,drive);
        info=vec3(shape.x,seed,power*level*smoothstep(6.,29.,-v.z));
      }
    `,
    fragmentShader:`
      uniform sampler2D mist;
      uniform float media;
      varying vec3 info,tint;
      void main(){
        vec2 q=gl_PointCoord-.5;
        if(info.x<.5){
          float n=texture2D(mist,q*.51+vec2(info.y+media*.018,media*.024)).r;
          float a=pow(max(0.,1.-dot(q,q)*4.),2.5)*n*n;
          gl_FragColor=vec4(tint*info.z*a,1.);
        }else if(info.x>3.5){
          float n=texture2D(mist,q*.46+vec2(info.y+.016*media,-.011*media)).r;
          float density=pow(max(0.,1.-dot(q,q)*4.),3.)*(.29+1.35*n*n);
          gl_FragColor=vec4(tint*info.z*density,1.);
        }else if(info.x>2.5){
          float r=length(q);
          float body=exp(-r*r*413.);
          float aura=exp(-r*8.)*(1.-smoothstep(.24,.5,r));
          vec3 hot=mix(tint,vec3(1.,.96,.88),.72);
          gl_FragColor=vec4(info.z*(hot*body*3.4+vec3(1.,.117,.062)*aura*1.36),1.);
        }else{
          float r=length(q);
          float glare=exp(-r*17.)+.076*exp(-r*7.)+.125*exp(-abs(q.y)*110.-abs(q.x)*10.);
          gl_FragColor=vec4(tint*info.z*glare*mix(2.9,4.8,info.x-1.),1.);
        }
      }
    `
  })
  const field=new T.Points(g,m)
  field.name='Apron haze'
  field.visible=false
  field.layers.set(1)
  field.renderOrder=4
  parent.add(field)
  return field
}
