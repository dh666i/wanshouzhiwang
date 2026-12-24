import * as T from './lib/three.module.min.js'
import {airUniforms} from './weather-light.js'
import {deck,canopy,moonGeometry} from './layout.js'
import {lanternReleases,earlyLanterns,earlyOut} from './sky-cues.js'
import {riverCurves,lanternSeed,leadLantern} from './lantern-route.js'

// From an aerial lens project the lamp centre back onto the raised
// lettering. Include the projected width of the paper, not just its wick.
// The margin falls off outside the four glyphs, leaving the stands and
// ground-level sight lines unchanged.
const clearSign=`
  float signVisibility(vec3 p,float size){
    float h=${canopy.height.toFixed(1)};
    if(cameraPosition.y<=h||p.y<h-size||p.y>=cameraPosition.y)return 1.;
    vec3 ray=p-cameraPosition;
    float elevation=-ray.y/max(.01,length(ray));
    float magnification=(cameraPosition.y-h)/max(.01,-ray.y);
    vec2 at=cameraPosition.xz+ray.xz*magnification;
    vec2 gap=abs(at)-vec2(25.,15.7);
    float margin=max(gap.x,gap.y)-.64*size*magnification;
    float cover=smoothstep(.08,.39,elevation)*smoothstep(h,h+12.,cameraPosition.y);
    return 1.-cover*(1.-smoothstep(-.9,7.2,margin));
  }
`

// Two routes on the short ends of the stage. After the launch the lamps
// pass outside the steel before curving back over the open roof.
const bridge=`
  vec3 curve(vec3 a,vec3 b,vec3 c,vec3 d,float t){
    float u=1.-t;
    return u*u*u*a+3.*u*u*t*b+3.*u*t*t*c+t*t*t*d;
  }
  vec3 procession(float f,float side){
    vec3 p;
    ${riverCurves}
    p.x*=side;
    p.z+=side*sin(f*12.)*3.8;
    return p;
  }
`

// During the travelling close-up, make space for one paper light in
// projection. The falloff follows the lamp, also on a reverse seek.
const focusCone=`
  uniform vec4 lanternFocus;
  float overlapWithLamp(vec3 centre,float size){
    vec3 axis=lanternFocus.xyz-cameraPosition;
    vec3 delta=centre-cameraPosition;
    float u=dot(axis,delta)/max(dot(axis,axis),.01);
    if(u<=.0)return 0.;
    float gap=length(delta-u*axis)-size*.53;
    float screen=1.-smoothstep(.55,1.88,gap/max(.03,u));
    float foreground=1.-smoothstep(1.03,1.56,u);
    return screen*(.79+.21*foreground)*lanternFocus.w;
  }
`
function river(u){
  const g=new T.InstancedBufferGeometry(),p=[],uv=[],index=[]
  const segments=12
  // Bamboo hoops, softly bowed translucent paper, lid and burner.
  const profile=[[.135,0],[.19,.03],[.2,.115],[.306,.62],[.29,.82],[.244,.91],[.01,.943]]
  for(let j=0;j<profile.length;j++)for(let i=0;i<=segments;i++){
    const [radius,y]=profile[j],a=i/segments*2*Math.PI,k=p.length/3
    p.push(Math.cos(a)*radius,y,Math.sin(a)*radius)
    uv.push(i/segments,y)
    if(j&&i)index.push(k-segments-2,k-1,k,k-segments-2,k,k-segments-1)
  }
  g.setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const count=2544
  const attrs=new Float32Array(count*4)
  const rnd=lanternSeed()
  for(let i=0;i<count;i++){
    attrs.set([i<816?(i%2?1:-1):0,rnd(),rnd(),rnd()],4*i)
  }
  g.setAttribute('lamp',new T.InstancedBufferAttribute(attrs,4))
  g.instanceCount=count
  const material=new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,side:T.FrontSide,
    vertexShader:`
      ${airUniforms}
      ${bridge}
      ${clearSign}
      ${focusCone}
      attribute vec4 lamp;
      varying vec2 paper;
      varying vec3 flame;
      varying float strength,hero;
      const float pi=3.14159265;
      void main(){
        float t=air.y,side=lamp.x,seed=lamp.z*2.*pi;
        float gust=sin(seed+t*.76+lamp.w*.41);
        float flutter=.5+.5*sin(13.*seed+t*6.7);
        vec3 p;
        float f,alpha,size;
        if(side!=0.){
          f=fract(lamp.y+(t-76.2)*(.035+.009*lamp.w));
          float reach=.24*air.x+.88*airWave.z;
          alpha=smoothstep(.01,.10,f)*(1.-smoothstep(.88,1.,f));
          alpha*=smoothstep(f-.11,f+.09,reach)*smoothstep(.0,.14,air.x);
          p=procession(f,side);
          float spread=smoothstep(.16,.44,f);
          float rim=1.2+lamp.w*lamp.w*6.;
          p.z+=cos(seed+3.*f+.26*t)*rim+.63*gust;
          p.x+=rim*sin(seed+9.*f+t*.38)*spread;
          p.y+=.44*gust+.32+spread*rim*cos(seed+f*19.+t*.47);
          p.y=max(${deck.y+.11},p.y);
          size=.66+lamp.w*1.31;
        }else{
          // More distant lanterns lift from both tiers. Leave sight
          // lines through the centre clear for the vocalist and LEDs.
          float bank=lamp.w;
          float a=seed+.042*sin(.73*t+seed);
          f=fract(lamp.y+(t-168.83)*(.047+.021*bank));
          float height=4.+bank*23.;
          float rim=5.+bank*35.-f*(18.+bank*12.);
          p=vec3((94.+rim)*sin(a),mix(height,39.,f),(64.+rim)*cos(a));
          p.y+=.6*gust;
          float late=smoothstep(168.83+f*15.,176.79+f*15.,t);
          alpha=late*smoothstep(0.,.13,f)*(1.-smoothstep(.74,1.,f))*air.z;
          size=.66+.77*lamp.y+.21*air.w;
        }
        float dist=distance(p,cameraPosition);
        alpha*=smoothstep(4.,18.,dist)*(1.-smoothstep(360.,670.,dist));
        alpha*=signVisibility(p+vec3(0.,.46*size,0.),size);
        if(side==0.){
          // A nearby floating light can eclipse several metres of LED.
          // Fade foreground lamps crossing the viewing cone to the stage.
          vec3 eye=p-cameraPosition;
          vec3 focus=vec3(0.,18.,0.)-cameraPosition;
          float k=dot(focus,eye)/max(dot(eye,eye),.01);
          vec3 overlap=(focus-k*eye)/vec3(47.,19.,31.);
          float shade=(1.-smoothstep(.81,1.44,length(overlap)))*smoothstep(1.,1.27,k);
          alpha*=1.-.89*shade;
          size*=.66+.34*smoothstep(13.,39.,dist);
        }
        hero=0.;
        if(lanternFocus.w>.0){
          if(gl_InstanceID==${leadLantern}){
            hero=lanternFocus.w;
            alpha=mix(alpha,.99,hero);
          }else{
            vec3 centre=p+.46*size*vec3(.15*gust,1.,.08*cos(1.6*seed+.61*t));
            alpha*=1.-overlapWithLamp(centre,size);
          }
        }
        if(alpha<.001){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec3 q=position*size;
        float yaw=seed+t*(.16+.34*lamp.y);
        q.xz=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*q.xz;
        q.x+=q.y*.15*gust;
        q.z+=q.y*.08*cos(1.6*seed+.61*t);
        gl_Position=projectionMatrix*viewMatrix*vec4(p+q,1.);
        float front=airWave.x-.019*length(p.xz)-.021*p.y;
        float pulse=airWave.y*exp(-front*front*8.);
        strength=alpha*mix(.77+.22*flutter,.98+.02*flutter,hero);
        flame=mix(airLow,airHigh,.035+.39*lamp.w+.27*pulse)*(.73+.46*pulse);
        paper=uv;
      }
    `,
    fragmentShader:`
      varying vec2 paper;
      varying vec3 flame;
      varying float strength,hero;
      void main(){
        float y=paper.y;
        float ribs=abs(fract(12.*paper.x+.5)-.5);
        float rib=1.-smoothstep(.02,.064+fwidth(paper.x),ribs);
        float seam=1.-smoothstep(.009,.031,abs(y-.81));
        float core=exp(-22.*(y-.22)*(y-.22));
        float rim=1.-smoothstep(.031,.089,y);
        float fibres=.78+.22*cos(24.*paper.x*3.14159265);
        vec3 c=flame*(.59+core*.78+.11*y)*(.73+.27*fibres)*(1.-.34*rib-.42*seam-.73*rim);
        c+=vec3(1.12,.62,.13)*core*(.27+.38*strength)*(1.-.43*rib);
        if(hero>0.){
          float edge=1.-smoothstep(.004,.02,abs(y-.74));
          vec3 silk=mix(vec3(1.,.125,.018),vec3(1.,.56,.09),1.-smoothstep(.10,.89,y));
          silk*=.76+.24*fibres;
          silk+=(.54+.46*fibres)*vec3(1.91,1.56,.53)*core;
          silk+=vec3(1.28,.63,.17)*edge;
          silk*=1.-.46*rib-.38*seam-.73*rim;
          c=mix(c,silk,hero);
        }
        gl_FragColor=vec4(c,strength);
      }
    `
  })
  return new T.Mesh(g,material)
}

// Releases are timed in song seconds. Every seed travels from the floor
// or its terrace, bends inwards under the cantilever, then clears the roof
// through the annulus between the stage truss and the edge of the bowl.
// Distant paper lights have a camera-facing envelope with an oriented
// axis, an elliptical cap, a burner and a single blended optical halo.
export {lanternReleases}
export const lanternCount=12288
function ascension(u){
  const g=new T.InstancedBufferGeometry()
  g.setIndex([0,1,2,0,2,3])
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  // Stratify azimuth rather than clumping randomly in a few rows.
  const n=lanternCount-2544,lamps=new Float32Array(4*n),next=new Float32Array(n)
  const first=new Float32Array(n)
  let seed=43588
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  for(let i=0;i<n;i++){
    const face=(i*.61803398875+random()*.007)%1
    const release=lanternReleases[i%7]
    next[i]=lanternReleases[i%7+7]+random()*4.1+1.4*Math.cos(face*Math.PI*2)**2
    lamps.set([face,random(),random(),release+random()*3.4+1.85*Math.sin(face*Math.PI*2)**2],i*4)
    // Reuse the sites and preserve both late releases byte for byte.
    first[i]=earlyLanterns[i%earlyLanterns.length]+2.7*lamps[4*i+2]+1.64*(1-Math.cos(face*Math.PI*2))
  }
  g.instanceCount=n
  g.setAttribute('second',new T.InstancedBufferAttribute(next,1))
  g.setAttribute('first',new T.InstancedBufferAttribute(first,1))
  g.setAttribute('launch',new T.InstancedBufferAttribute(lamps,4))
  return new T.Mesh(g,new T.ShaderMaterial({
    uniforms:u,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`
      ${airUniforms}
      ${clearSign}
      ${focusCone}
      uniform float pixel;
      attribute vec4 launch;
      attribute float first,second;
      varying vec4 wick;
      varying vec3 light;
      varying vec2 local;
      const float tau=6.28318530718;
      void main(){
        gl_Position=vec4(2.,2.,2.,1.);
        bool prelude=air.y<${earlyOut};
        float age=air.y-(prelude?first:launch.w);
        if(age<0.)return;
        float seat=launch.y,seed=launch.z;
        float az=tau*launch.x;
        float f=prelude?age/(34.+7.*seed):
          (air.y<second?age/(second-launch.w):(air.y-second)/(26.+11.*seed));
        if(f>=1.)return;
        float drift=sin(az*12.+seed*8.+air.y*.48);
        float level=smoothstep(.28,.97,seat);
        float floorY=2.4+29.*level;
        float h=floorY+f*(81.+48.*seed)+.79*drift;
        float aperture=smoothstep(floorY,38.,h);
        float escape=smoothstep(54.,121.,h);
        // Three fronts: perimeter of the parterre, both rakes of seating.
        float start=mix(-32.+seat*66.,4.+level*36.,smoothstep(.24,.38,seat));
        float gap=-31.+20.*seed+5.8*seat;
        float radius=mix(start,gap,aperture);
        float plume=sin(5.*az+6.*seat+seed*3.);
        // Pool the returning procession just above the steel. First
        // release the long banks, then the ends. Only the upper lamps
        // open into the eight soft lobes, so the root stays on its seat.
        float gather=airPair.x;
        float delay=.21*pow(abs(sin(az)),2.)+.092*seed;
        float spread=smoothstep(delay,delay+.69,airPair.y);
        float lift=smoothstep(42.,73.,h);
        float crest=pow(.5+.5*cos(8.*az+.54*sin(az*3.)+1.4*seed),1.32);
        float flare=airPair.z*lift*(.3+.7*crest);
        float fan=lift*spread;
        h-=(h-50.)*lift*gather*.41;
        h+=fan*(8.+23.*crest+6.*drift);
        float wake=(19.+111.*seat+24.*plume)*escape;
        radius+=wake*(1.-.67*gather-.35*fan)+fan*(21.+63.*crest+12.*plume);
        float w=az+.019*drift+f*(.12+.32*seat)+escape*(.27+.83*seed)*(1.-.78*fan);
        vec3 p=vec3((94.+radius)*sin(w),h,(64.+radius)*cos(w));
        p.xz+=vec2(1.,.43)*escape*(18.+.4*(air.y-190.))*(1.-.58*fan);
        float a=smoothstep(.0,.046,f)*(1.-smoothstep(.76,1.,f));
        if(prelude){
          // Rise inside the roof opening first. Two sloping streams
          // curl past each other above the truss and echo in the water.
          float curl=smoothstep(47.,92.,h);
          float wing=step(.5,seat)*2.-1.;
          float angle=w+curl*(.54+.39*seed)*wing;
          float swell=sin(2.*angle-.105*(air.y-97.4))*.87+.13*plume;
          float path=mix(gap,-9.+39.*seed+30.*swell,curl);
          vec3 current=vec3((94.+path)*sin(angle),76.+17.*swell+12.*seed+6.*wing,
                             (64.+path)*cos(angle));
          p=mix(p,current,curl*.83);
          a*=.83*smoothstep(${earlyLanterns[0]},94.04,air.y)*(1.-smoothstep(134.29,${earlyOut},air.y));
        }else a*=smoothstep(168.83,179.04,air.y)*(1.-smoothstep(222.35+8.*f,238.+4.*f,air.y));
        vec3 ray=p-cameraPosition;
        float d=length(ray);
        a*=smoothstep(4.,17.,d)*(1.-smoothstep(430.,685.,d));
        // Retain the roof lettering and the LEDs when the camera flies
        // behind a launch bank, including when looking down through it.
        vec3 aim=vec3(0.,clamp(cameraPosition.y*.25,13.,34.),0.)-cameraPosition;
        float k=dot(aim,ray)/max(.001,d*d);
        vec3 off=(aim-k*ray)/vec3(50.,25.,33.);
        a*=1.-.93*(1.-smoothstep(.69,1.32,length(off)))*smoothstep(.88,1.12,k);
        vec4 eye=viewMatrix*vec4(p,1.);
        if(a<.001||eye.z>=-.1)return;
        float flicker=.84+.11*sin(91.*seed+air.y*6.7)+.05*drift;
        float beat=airWave.y*exp(-4.*pow(abs(airWave.x-.013*length(p.xz)-.014*h),2.));
        float sky=smoothstep(52.,91.,h);
        float size=(.43+.43*seed+.22*level)*(.94+.1*drift)*(1.+.31*sky+.29*flare);
        float pixels=max(1.,pixel*projectionMatrix[1][1]*.5);
        float scale=max(size,-eye.z*(1.18+.23*sky+.19*flare)/pixels);
        if(lanternFocus.w>.0)a*=1.-overlapWithLamp(p,scale);
        a*=signVisibility(p,scale);
        vec3 up=mat3(viewMatrix)*normalize(vec3(.16*drift,1.,.09*cos(az+air.y)));
        vec2 yaxis=normalize(up.xy+vec2(.00001,.00002));
        vec2 xaxis=vec2(yaxis.y,-yaxis.x);
        local=position.xy*2.38;
        eye.xy+=scale*(xaxis*local.x+yaxis*local.y);
        gl_Position=projectionMatrix*eye;
        float heat=.15+.8*fract(13.51*seed);
        light=mix(vec3(1.,.044,.003),vec3(1.,.49,.125),heat);
        if(prelude){
          float warm=smoothstep(112.81+3.*seed,120.49+2.*seed,air.y);
          light=mix(mix(vec3(.16,.49,1.),vec3(1.,.85,.62),heat),light,warm);
        }
        light+=vec3(.23,.21,.12)*flare;
        float power=mix(.44,.64,sky)+.33*beat+.48*flare;
        wick=vec4(a*flicker*power*(1.-.27*gather),size/scale,up.z,az+air.y*.36);
      }
    `,
    fragmentShader:`
      varying vec4 wick;
      varying vec3 light;
      varying vec2 local;
      uniform vec4 showMix,showDrive;
      void main(){
        float tilt=abs(wick.z);
        vec2 p=local;
        p.y*=1.+.49*tilt*tilt;
        float w=.314+.103*clamp(p.y,-.5,.3)-.32*max(p.y-.23,0.);
        vec2 edge=abs(p)-vec2(w,.49);
        float sdf=length(max(edge+.076,0.))+min(max(edge.x,edge.y)+.076,0.)-.076;
        float aa=clamp(fwidth(local.x)*.53,.012,.46);
        float paper=1.-smoothstep(-aa,aa,sdf);
        float rib=(.5+.5*cos(31.*p.x+wick.w))*smoothstep(.025,.13,.14-aa);
        float lid=1.-smoothstep(.31-aa,.48+aa,p.y*sign(wick.z));
        float flame=exp(-15.*dot(p+vec2(0.,.18),p+vec2(0.,.18)));
        float l2=dot(local,local);
        float halo=(.125*exp(-2.16*l2)+.026*exp(-.74*l2))*(1.-smoothstep(3.2,5.4,l2));
        halo*=1.+showDrive.x*(.57+.54*showMix.y);
        vec3 c=light*(halo+paper*(.65+.37*lid-.16*rib));
        c+=vec3(1.21,.65,.18)*flame*(1.+.36*paper);
        gl_FragColor=vec4(c,wick.x*mix(.48,1.,wick.y));
      }
    `
  }))
}

// A fixed spherical moon visible in the opening of the stadium. Work in
// moon-local coordinates so maria and craters stay put on an orbit.
const lunar=`
  ${airUniforms}
  vec3 centre(){return vec3(0.,${moonGeometry.y}+${moonGeometry.lift}*air.w,${moonGeometry.z.toFixed(1)});}
  float radius(){return ${moonGeometry.radius}+${moonGeometry.growth}*air.w;}
  // Project the sign's footprint onto the plane of the moon. The disk
  // stays fixed in space. At an overlapping aerial angle its projection
  // dissolves into a dim glow, without moving the moon on an orbit.
  float moonVisibility(){
    vec3 eye=cameraPosition,moon=centre();
    float dy=eye.y-moon.y;
    float r=clamp(dy/max(eye.y-${canopy.height.toFixed(1)},.01),0.,1.);
    vec2 d=abs(moon.xz-eye.xz*(1.-r))-r*vec2(24.7,15.2);
    float signedGap=length(max(d,0.))+min(0.,max(d.x,d.y));
    float cover=1.-smoothstep(.04*radius(),1.19*radius(),signedGap);
    return 1.-cover*smoothstep(0.,14.,dy);
  }
`
function moon(u){
  const disk=new T.Mesh(new T.SphereGeometry(1,80,56),new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,
    vertexShader:`
      ${lunar}
      varying vec3 surface;
      varying float visibleMoon;
      void main(){
        visibleMoon=moonVisibility();
        surface=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(centre()+position*radius(),1.);
      }
    `,
    fragmentShader:`
      ${lunar}
      uniform sampler2D mist;
      varying vec3 surface;
      varying float visibleMoon;
      float stone(vec3 p){
        vec3 w=pow(abs(normalize(p)),vec3(3.));
        vec3 n=vec3(texture2D(mist,p.yz).r,texture2D(mist,p.zx).r,texture2D(mist,p.xy).r);
        return dot(w,n)/max(.001,w.x+w.y+w.z);
      }
      float bowl(vec3 n,vec3 axis,float r){
        float d=length(n-normalize(axis))/r;
        return .15*exp(-22.*(d-1.)*(d-1.))-.087*(1.-smoothstep(.36,1.,d));
      }
      void main(){
        vec3 n=normalize(surface);
        vec3 m=mat3(.80,.6,0.,-.48,.64,.6,.36,-.48,.80)*n;
        float rock=stone(m*.71)*.52+.31*stone(n*1.7)+.17*stone(m*6.);
        float sea=smoothstep(.36,.65,rock);
        float detail=bowl(n,vec3(.44,-.63,1.),.119)+bowl(n,vec3(.54,-.45,1.),.044)
          +bowl(n,vec3(-.46,.31,1.),.243)+bowl(n,vec3(-.72,-.75,1.),.098)
          +bowl(n,vec3(.89,.5,-1.),.22)+bowl(n,vec3(-.6,-.52,-1.),.19);
        float rim=1.-clamp(dot(normalize(cameraPosition-centre()),n),0.,1.);
        float glow=.61*pow(rim,3.)+.086*airWave.y*exp(-3.*airWave.x);
        float light=.81+.19*dot(n,vec3(-.61,.65,.4));
        vec3 c=mix(vec3(.41,.11,.032),vec3(1.08,.76,.41),sea*.72+.28*rock);
        vec3 reflection=(c+detail)*light+glow*vec3(1.,.65,.32);
        gl_FragColor=vec4(reflection,air.w*visibleMoon);
      }
    `
  }))
  const glow=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:u,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`
      ${lunar}
      varying vec2 halo;
      varying float visibleMoon;
      void main(){
        visibleMoon=moonVisibility();
        vec4 eye=viewMatrix*vec4(centre(),1.);
        halo=position.xy*2.35;
        eye.xy+=halo*radius();
        gl_Position=projectionMatrix*eye;
      }
    `,
    fragmentShader:`
      ${airUniforms}
      varying vec2 halo;
      varying float visibleMoon;
      void main(){
        float r=length(halo);
        float edge=max(0.,r-1.);
        float glow=(.22*exp(-edge*8.)+.063*exp(-edge*2.1))*(1.-smoothstep(1.8,2.3,r));
        gl_FragColor=vec4(vec3(1.,.41,.16)*glow*air.w*mix(.034,1.,visibleMoon),1.);
      }
    `
  }))
  return [glow,disk]
}

export function lanterns(u){
  const root=new T.Group()
  root.name='在那天回不去的路上 · 万灯归月'
  const parts=[...moon(u),river(u),ascension(u)]
  for(const [i,x] of parts.entries()){
    x.layers.set(1)
    x.renderOrder=3+i
    x.frustumCulled=false
    root.add(x)
  }
  root.userData.pose=state=>{
    parts[0].visible=parts[1].visible=state.sky>0
    parts[2].visible=state.density>0
    parts[3].visible=state.time>earlyLanterns[0]&&state.time<earlyOut||
      state.time>lanternReleases[0]&&state.time<242
  }
  return root
}
