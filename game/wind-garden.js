import * as T from './lib/three.module.min.js'
import {airUniforms} from './weather-light.js'
import {deck,monitors,pit,tower} from './layout.js'

// Petals are thin cupped meshes, in local metres. Each instance has a
// stable tumble axis, colour, reach, wind speed and time of emergence.
const header=`
  ${airUniforms}
  attribute vec4 seed;
  attribute vec3 site;
  uniform vec4 scoreMix;
  uniform float pixel;
  varying vec3 tint;
  varying float opacity;
  varying vec2 leaf;
  const float tau=6.283185307;
  mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
  void hide(){gl_Position=vec4(2.,2.,2.,1.);}
`
const airborne=header+`
  void main(){
    float time=air.y,wind=air.z,sky=air.w;
    float alpha=smoothstep(seed.w*.92,seed.w*.92+.08,air.x);
    if(alpha<.001){hide();return;}
    float turn=site.z;
    float path=fract(site.x+(.039+.027*seed.z)*time);
    float phase=tau*seed.x;
    float crosswind=sin(time*1.46+phase);
    float roll=time*(2.32+1.52*seed.x)+phase;
    float lift=sin(path*3.14159265);
    float angle=turn*(.48+2.17*path);
    float a=(seed.y-.5)*tau+time*.68+path*7.4;
    float lane=.43+site.y;
    float width=lane*(7.+2.6*cos(time*.41+13.*path));
    float radius=width*sin(a)+4.5*sin(12.*path-.84*time);
    float speed=(1.41+seed.y)*time;
    vec3 p;
    if(abs(turn)>.5){
      // Two curled sheets peel out of the long edges, wind up over
      // both short ends, then run away into the opposite upper tier.
      float turnoff=sin(tau*path+time*.47);
      float arc=pow(lift,.71);
      float span=7.+arc*(17.+13.*sky)+radius;
      vec2 ring=vec2(46.,26.)+span;
      p.xz=vec2(sin(angle),cos(angle))*ring;
      p.x+=turn*(2.3*crosswind+3.17*turnoff);
      float fold=sin(time*.83-11.*path)*(.66+.31*sky);
      float curl=width*cos(a)*(1.+.29*sky);
      p.y=5.4+arc*(7.5+23.*sky+5.6*fold)+curl*(.24+.83*arc)+1.8*turnoff;
      alpha*=smoothstep(0.,.12,path)*(1.-smoothstep(.81,1.,path));
    }else{
      // A foreground current crosses in the other direction, then leaves
      // an open centre so the keyboard and singer remain visible.
      float x=(path-.5)*188.;
      float shift=4.*cos(.053*x+.47*time);
      float rise=smoothstep(29.,73.,abs(x));
      p.x=x;
      p.z=sign(site.y)*(33.+rise*9.+11.*abs(site.y)+shift+2.1*cos(speed));
      p.y=5.5+2.4*sin(a)+rise*(6.+17.*sky)+3.8*seed.z+2.1*sin(.081*x-.62*time);
      alpha*=smoothstep(0.,.14,path)*(1.-smoothstep(.81,1.,path))*(.29+.66*rise);
    }
    float front=airWave.x-.017*length(p.xz)-p.y*.016;
    float glow=airWave.y*exp(-front*front*9.);
    float shimmer=pow(.5+.5*cos(roll-.9*seed.y),4.);
    // Protect sight lines to the nearer video face, even when looking
    // through the rising current from the opposite short side.
    vec2 post=sign(p.xz)*vec2(${tower.x}.0,${tower.z}.0);
    vec3 eye=p-cameraPosition;
    vec3 face=vec3(post.x,${tower.base+tower.height*.5},post.y)-cameraPosition;
    float along=dot(face,eye)/max(.01,dot(eye,eye));
    vec3 gap=face-eye*along;
    float cover=length(gap/vec3(7.,11.8,7.));
    float shade=smoothstep(.89,1.07,along)*(1.-smoothstep(.77,1.55,cover));
    alpha*=1.-.83*shade;
    float steel=length((p.xz-post)/vec2(7.,6.));
    alpha*=max(smoothstep(.55,1.4,steel),smoothstep(20.,25.,p.y));
    vec4 mv=viewMatrix*vec4(p,1.);
    float size=.105+.34*seed.z*seed.z+.105*sky;
    float z=-mv.z;
    alpha*=smoothstep(1.7,6.,z)*smoothstep(1.3,4.7,p.y)*(1.-smoothstep(110.,201.,z));
    float px=.5*pixel*projectionMatrix[1][1]/max(1.,z);
    if(alpha<.004){hide();return;}
    vec3 local=position*size;
    local.yz=rot(roll)*local.yz;
    local.xy=rot(phase+time*1.13+turn*.87)*local.xy;
    local.xz=rot(.89*sin(time+phase))*local.xz;
    mv.xyz+=local;
    gl_Position=projectionMatrix*mv;
    leaf=uv;
    float tintMix=clamp(.08+.57*seed.x+.21*shimmer+.23*glow,.0,1.);
    vec3 base=mix(airLow,airHigh,tintMix);
    tint=mix(base,vec3(1.,.91,.96),.31*shimmer)*(.73+.71*shimmer+.19*scoreMix.y+.53*glow);
    opacity=alpha*smoothstep(.19,1.44,px*size)*(.41+.27*wind+.15*shimmer);
  }
`
const vane=`
  varying vec3 tint;
  varying float opacity;
  varying vec2 leaf;
  void main(){
    float rib=pow(.5+.5*cos(leaf.x*41.+leaf.y*5.),3.);
    float border=abs(leaf.x-.5)*2.;
    float hue=.53+.38*leaf.y+.19*border+.15*rib;
    gl_FragColor=vec4(tint*hue,opacity);
  }
`
const garden=header+`
  void main(){
    float t=air.y;
    float bloom=smoothstep(.32*seed.w+.014,.32*seed.w+.24,air.x);
    if(bloom<.001){hide();return;}
    float beat=airWave.x-1.78*length(site.xz/vec2(94.,64.));
    float impulse=airWave.y*exp(-beat*beat*11.);
    float wave=sin(.19*site.x+.32*site.z-t*1.7);
    float phase=6.283185*seed.x;
    float tilt=(.32+.47*air.z)*wave+.19*sin(phase+t*1.73);
    float height=site.y*(.69+.33*wave+.34*impulse);
    vec3 p=vec3(site.x,${deck.y},site.z);
    vec3 local=vec3(position.x,position.y*height,position.z);
    local.xz=rot(phase)*local.xz*(.57+.59*seed.z);
    local.xy=rot(-tilt)*local.xy;
    p+=local*bloom;
    vec4 mv=viewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*mv;
    float lit=pow(.5+.5*cos(phase+t*.83),4.);
    vec3 hue=mix(airLow,airHigh,clamp(.09+.51*seed.y+.24*lit+.17*impulse,0.,1.));
    float light=.38+.88*lit+.58*impulse+.22*scoreMix.y+.21*wave;
    tint=mix(vec3(.005,.017,.041),hue*light,smoothstep(.16,1.,uv.y));
    tint+=vec3(1.,.7,.47)*.34*exp(-abs(uv.y-.51)*9.);
    opacity=bloom*(.55+.33*seed.z+.1*impulse);
    leaf=uv;
  }
`

// One tuft per seed, anchored on the fixed deck outside the hinged leaves.
function blossoms(point,tri){
  point(-.024,0,0,0,0);point(.024,0,0,1,0);point(0,.99,0,.5,.24)
  point(0,0,-.024,0,0);point(0,0,.024,1,0);point(0,.99,0,.5,.24)
  tri(0,1,2);tri(3,4,5)
  for(let i=0;i<5;i++){
    const a=i*Math.PI*.4,c=Math.cos(a),s=Math.sin(a)
    const vertex=(x,y,z,u,v)=>point(x*c-z*s,y,x*s+z*c,u,v)
    const j=6+7*i
    vertex(.117,.94,0,.5,.75)
    vertex(0,.9,0,.5,.46);vertex(.118,1.015,-.098,0,.82)
    vertex(.202,1.085,-.083,.14,.98);vertex(.228,1.064,0,.5,1)
    vertex(.202,1.085,.083,.86,.98);vertex(.118,1.015,.098,1,.82)
    for(let k=0;k<6;k++)tri(j,j+k+1,j+(k+1)%6+1)
  }
}
function petal(point,tri){
  for(let j=0;j<3;j++)for(let i=0;i<3;i++){
    const h=i-1,t=j/2
    const x=h*[.065,.41,.29][j]
    const y=1.31*(t-.5)+.095*h*h*t
    point(x,y,.18*h*h+.16*y*y,i/2,t)
    if(i<2&&j<2){
      const k=j*3+i
      tri(k,k+1,k+3);tri(k+1,k+3,k+4)
    }
  }
}

export function windGarden(u,flying){
  const g=new T.InstancedBufferGeometry()
  let state=145938
  const rand=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)
  const n=flying?29600:9600
  const seed=new Float32Array(n*4),site=new Float32Array(n*3)
  const pos=[],uv=[],index=[]
  const shape=flying?petal:blossoms
  shape((x,y,z,s,t)=>{pos.push(x,y,z);uv.push(s,t)},(a,b,c)=>index.push(a,b,c))
  for(let i=0;i<n;i++){
    const sign=i%2?1:-1
    for(let j=0;j<4;j++)seed[4*i+j]=rand()
    if(flying){
      const side=i%5===0?0:sign
      site[3*i]=rand()
      site[3*i+1]=side?rand()**2:(rand()*2-1)
      site[3*i+2]=side
    }else{
      const side=i%3===0
      let x,z
      do{
        x=side?sign*(37.5+rand()*7.1):rand()*75-37.5
        z=side?rand()*36-18:sign*(pit.edge+.5+rand()*3.59)
      }while(Math.abs(Math.abs(z)-monitors.z)<.81&&monitors.x.some(v=>Math.abs(Math.abs(x)-v)<1.24))
      site[3*i]=x
      site[3*i+1]=.48+rand()*.91
      site[3*i+2]=z
    }
  }
  g.setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('seed',new T.InstancedBufferAttribute(seed,4))
  g.setAttribute('site',new T.InstancedBufferAttribute(site,3))
  g.instanceCount=n
  const m=new T.ShaderMaterial({uniforms:u,vertexShader:flying?airborne:garden,fragmentShader:vane,
    side:T.DoubleSide,forceSinglePass:true,blending:flying?T.AdditiveBlending:T.NormalBlending,transparent:true,depthWrite:false})
  const flowers=new T.Mesh(g,m)
  flowers.name=flying?'像风一样 · 千层花浪':'像风一样 · 台沿花海'
  flowers.layers.set(1)
  flowers.frustumCulled=false
  flowers.renderOrder=4
  return flowers
}
