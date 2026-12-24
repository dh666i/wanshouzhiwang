import * as T from './lib/three.module.min.js'
import {openingJets} from './overture.js'
import {cageMarks} from './cage.js'

// Cool, shallow banks from the outer apron. Each wisp has its own wind
// speed, height and growth curve. Keep the centre line clear of the deck.
export function lowMist(parent,u){
  const points=[],seeds=[]
  let seed=1358
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  for(const sign of [-1,1])for(let j=0;j<164;j++){
    if(j<116)points.push(76*rand()-38,3.71,sign*(19+rand()*5))
    else points.push(sign*(35+rand()*7),3.71,30*rand()-15)
    seeds.push(rand(),rand(),rand(),rand())
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('seed',new T.Float32BufferAttribute(seeds,4))
  const mat=new T.ShaderMaterial({uniforms:{...u,density:{value:0}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec4 seed;
        uniform float media,pixel,density,number;
      uniform vec4 liveCue,scoreMix,volley;
      uniform vec3 scoreLow,scoreHigh,volleyColor;
      varying vec3 color;
      varying vec2 drift;
      void main(){
        float phase=fract(media*(.059+.041*seed.x)+seed.y);
        float swell=sin(3.141593*phase);
        vec3 p=position;
        p.x+=phase*(2.+6.*seed.w)+1.6*sin(.39*media+seed.y*17.);
        p.z+=1.6*cos(.46*media+seed.z*11.)-phase*sign(p.z)*2.6;
        p.y+=swell*(.38+1.56*seed.z);
        float pass=.5+.5*cos(p.x*.24+sign(p.z)*media*.65);
        drift=seed.zw+vec2(-media*.023,.014*media);
        color=mix(vec3(.37,.94,.31),vec3(.28,.62,1.),liveCue.y);
        if(number==12.)color=mix(vec3(.56,.71,.95),vec3(.93,.068,.029),liveCue.x*(1.-liveCue.w));
        if(number==0.){
          color=mix(vec3(1.,.48,.16),vec3(.38,.59,1.),liveCue.y);
          color=mix(color,vec3(.98,.06,.012),liveCue.x*.64);
        }
        if(number==2.||number==11.||number==16.){
          color=mix(vec3(.58,.69,.83),vec3(.92,.83,.7),liveCue.w);
          if(number==16.){
            float elapsed=max(0.,media-273.6);
            p.y+=elapsed*(.33+.71*seed.x);
            p.x+=elapsed*(.26+.5*seed.z);
          }
        }
          if(number==19.){
            p.y+=phase*(6.+seed.z*8.);
            p.x+=phase*sign(p.x)*7.;
            p.z+=phase*sign(p.z)*8.;
            color=mix(vec3(.87,.16,.046),vec3(.95,.73,.62),phase);
          }
        if(scoreMix.x>0.)color=mix(scoreLow,scoreHigh,.22+.31*pass+.22*scoreMix.y);
        color+=volleyColor*volley.w*.74;
        color*=swell*density*(.038+pass*.16+liveCue.w*.11);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_PointSize=clamp((3.6+6.1*phase)*pixel*.5*projectionMatrix[1][1]/max(1.,-mv.z),2.,280.);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform sampler2D mist;
      varying vec3 color;
      varying vec2 drift;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float n=texture2D(mist,drift+p*.31).r;
        float f=texture2D(mist,p*.79+drift*.43).r;
        float cloud=smoothstep(.28,.84,n*.64+f*.36);
        p.y*=1.34+n*.6;
        float edge=max(0.,1.-dot(p,p)*4.);
        gl_FragColor=vec4(color*edge*edge*cloud,1.);
      }`})
  const fog=new T.Points(geo,mat)
  fog.frustumCulled=false
  fog.renderOrder=4
  parent.add(fog)
  return fog
}

// Stage-edge sparks and lingering haze. Sample paths from the show clock so a
// scrub or pause gives the same trajectories at every camera angle.
export function fountains(parent,u){
  const group=new T.Group()
  const jets=[]
  for(const side of [-1,1]){
    for(const sign of [-1,1]){
      for(const offset of [11,17,23,29,35])jets.push([offset*sign,3.68,24.87*side])
      jets.push([43*side,3.68,sign*13])
    }
  }
  let seed=4108
  const r=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)
  for(const smoke of [false,true]){
    const xyz=[],vary=[]
    for(const jet of jets)for(let j=0;j<(smoke?14:410);j++){
      xyz.push(...jet)
      vary.push(r(),r(),r(),r())
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    g.setAttribute('rnd',new T.Float32BufferAttribute(vary,4))
    const ignition=[]
    for(const [x,,z] of jets){
      const side=x*Math.sign(z)
      const step=Math.round((Math.abs(x)-11)/6)
      const order=Math.abs(x)>40?Number(side<0):side>0?7+step:6-step
      for(let i=0;i<(smoke?14:410);i++)ignition.push(openingJets[order])
    }
    g.setAttribute('ignition',new T.Float32BufferAttribute(ignition,1))
    const m=new T.ShaderMaterial({uniforms:u,defines:smoke?{VAPOUR:1}:{},
      transparent:true,blending:T.AdditiveBlending,depthWrite:false,
      vertexShader:`
        attribute vec4 rnd;
        attribute float ignition;
        uniform float media,spray,pixel,number;
        uniform vec4 react;
        uniform vec3 tone2;
        varying float noiseSeed;
        varying vec3 rgb;
        varying vec2 slope;
        void main(){
          vec3 p=position;
          float i=abs(p.x)+abs(p.z)*.45;
          float drive=.66+.34*pow(.5+.5*cos(i*.43-media*2.9),2.);
          float head=35.-24.*clamp((media-223.)/12.,0.,1.);
          if(number==19.)drive*=.19+.98*exp(-abs(abs(p.x)-head)*.125);
          // One finite salvo on 念. A seek must not start mid-flight
          // with a fully developed column or respawn sparks on the tail.
          float since=media-273.60;
          if(number==0.){
            // Ignite the returns first. Chase in sequence along each long
            // edge, leaving a last pair of jets just before the blackout.
            since=media-ignition;
            drive=1.51;
          }
          if(number==16.)drive=.85+.15*cos(i);
          if(number==12.){
            // Four returns, then both long sides run towards the centre.
            float at=abs(p.x)>40.?${cageMarks.side}:${cageMarks.jets}+.025*(35.-abs(p.x));
            since=media-mix(at,${cageMarks.burst}-.19+.004*abs(p.x),step(.71,rnd.z));
            drive=1.34;
          }
          float angle=rnd.x*6.28318;
          noiseSeed=rnd.z*8.;
          float sz;
          slope=vec2(0.,1.);
          #ifdef VAPOUR
            float f=fract(media*.32+rnd.w);
            if(number==16.||number==0.||number==12.)f=clamp((since-.34*rnd.w)*.87,0.,1.);
            p+=vec3(2.*rnd.x-1.+sin(media*.51)*2.,7.8+rnd.z*6.,3.*rnd.y-1.5)*f;
            sz=.39+f*(2.2+4.*rnd.x);
            rgb=(vec3(1.,.65,.31)+tone2*.43)*(.053+.02*react.x)*spray*drive*(1.-f)*smoothstep(.0,.22,f);
          #else
            float f=fract(media*(.6+.43*rnd.y)+rnd.w);
            float age=f*(1.37+.53*rnd.x);
            vec3 speed=vec3(sin(angle)*rnd.z*1.61+sign(p.x)*.93,8.1+8.*rnd.y,cos(angle)*1.45*rnd.z);
            if(number==19.){
              speed.x-=sign(p.x)*(4.1+3.6*rnd.w);
              speed.z+=sign(p.z)*(1.6+1.8*rnd.z);
              speed.y*=.65+.21*rnd.z;
            }
            if(number==16.){
              age=max(0.,since-rnd.w*.52-.025*abs(sin(i)));
              speed=vec3(sin(angle)*1.61*rnd.z,10.+14.*rnd.y,cos(angle)*1.61*rnd.z);
              f=age/(.37+.47*rnd.z);
            }
            if(number==0.){
              age=max(0.,since-rnd.w*.26);
              speed=vec3(sin(angle)*rnd.z*3.61,17.+18.*rnd.y,cos(angle)*rnd.z*3.61);
              f=age/(.32+.41*rnd.z);
            }
            if(number==12.){
              age=max(0.,since-rnd.w*.38);
              speed=vec3(sin(angle)*rnd.x*3.25,15.+19.*rnd.y,cos(angle)*rnd.x*3.25);
              speed.x+=sign(p.x)*mix(-3.3,3.2,step(.71,rnd.z));
              f=age/(.49+.34*rnd.x);
            }
            p+=age*speed;
            p.y-=age*age*6.7;
            vec3 vel=mat3(modelViewMatrix)*(speed-vec3(0.,13.4*age,0.));
            slope=normalize(vel.xy+vec2(.0001));
            sz=.053+.0093*abs(vel.y)+.1*rnd.z;
            float fade=smoothstep(3.66,4.43,p.y)*(1.-smoothstep(.51,1.,f));
            float twinkle=.58+.42*sin(media*24.+rnd.w*366.);
            rgb=mix(vec3(1.,.32,.038),vec3(1.,.86,.4),rnd.y*twinkle)*fade*spray*(1.2+4.1*twinkle+1.6*react.w)*drive;
            if(number==0.)rgb*=vec3(1.51,1.96,2.41);
            if(number==12.)rgb*=vec3(1.71,2.03,2.64);
            if(number==16.){
              sz*=1.12;
              rgb*=vec3(1.33,1.73,2.15);
            }
          #endif
          vec4 mv=modelViewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*mv;
          gl_PointSize=clamp(sz*pixel*projectionMatrix[1][1]*.5/max(1.,-mv.z),2.,211.);
        }`,
      fragmentShader:`
        uniform sampler2D mist;
        varying float noiseSeed;
        varying vec2 slope;
        varying vec3 rgb;
        void main(){
          vec2 q=gl_PointCoord-.5;
          #ifdef VAPOUR
            float n=texture2D(mist,noiseSeed+q*.38).r;
            float a=pow(max(0.,1.-4.*dot(q,q)),2.)*n;
          #else
            float x=dot(vec2(q.x,-q.y),vec2(-slope.y,slope.x));
            float y=dot(vec2(q.x,-q.y),slope);
            float a=exp(-x*x*77.-y*y*12.);
          #endif
          gl_FragColor=vec4(rgb*a,1.);
        }`})
    const particles=new T.Points(g,m)
    particles.frustumCulled=false
    particles.renderOrder=4
    group.add(particles)
  }
  parent.add(group)
  return group
}
