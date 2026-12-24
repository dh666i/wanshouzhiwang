import * as T from './lib/three.module.min.js'
import {snowMarks} from './weather-cues.js'

// A single, slightly cupped stellar dendrite. Its bifurcations are built
// once in local metres, with a looser envelope of drifting crystals.
// Form at the last sustained line, then feed the storm on the release.
function dendrite(){
  const points=[],data=[]
  let seed=74256
  const next=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  for(let arm=0;arm<6;arm++){
    const a=Math.PI*(arm/3+.5)
    const c=Math.cos(a),s=Math.sin(a)
    function branch(x,y,dx,dy,width,count,energy){
      for(let i=0;i<count;i++){
        const t=next(),h=next(),k=next()
        const soft=i%5===0
        const blur=width*(.3+.68*(1-t))*(soft?4.1:1.)
        const v=x+t*dx+blur*(h-.5),w=y+t*dy+blur*(k-.5)
        const z=.058*v*v-.18*Math.abs(w)+blur*(next()-.5)*1.37
        points.push(v*c-w*s,v*s+w*c,z)
        data.push(energy*(soft?.43:1),next(),next(),next())
      }
    }
    branch(.14,0,3.35,0,.127,405,.79)
    for(const side of [-1,1]){
      // Hollow hexagonal heart, two pairs of long primary branches,
      // smaller side shoots, then a split, faceted tip.
      branch(.43,0,-.112,.186*side,.064,43,.53)
      branch(.94,0,-.232,.406*side,.089,58,.86)
      branch(1.03,0,.78,1.05*side,.126,145,.87)
      branch(1.36,.435*side,.52,.071*side,.081,66,.28)
      branch(1.53,.66*side,.016,.38*side,.08,54,.47)
      branch(1.58,.73*side,.43,.05*side,.053,49,.49)
      branch(1.69,0,.61,.852*side,.086,127,.76)
      branch(2.04,.46*side,.37,.03*side,.058,48,.44)
      branch(2.28,0,.48,.61*side,.076,103,.71)
      branch(2.79,0,.31,.22*side,.058,51,.69)
      branch(3.1,.22*side,.39,-.22*side,.05,48,.64)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geometry.setAttribute('grain',new T.Float32BufferAttribute(data,4))
  return geometry
}

const vertexShader=`
  attribute vec4 grain;
  uniform float media,pixel;
  uniform vec2 wallLimits;
  uniform vec4 air;
  varying vec3 light;
  void main(){
    float t=media;
    float r=length(position.xy)/3.54;
    float progress=smoothstep(309.13,314.19,t);
    float f=smoothstep(-.32,.17,progress-.67*r-.19*grain.z);
    float age=max(0.,t-${snowMarks.release}-.25*r-.19*grain.z);
    float seed=grain.y*6.2831853;
    float spin=seed+air.y*.61;
    vec3 p=position;
    float a=.12*(air.y-312.15);
    p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy;
    p.z+=.093*cos(8.*seed+.39*air.y);
    // The nested branches read as six arms from all four stands. Only
    // the crystal turns in azimuth. Free snow keeps its world direction.
    vec2 eye=cameraPosition.xz;
    vec2 front=length(eye)>.01?normalize(eye):vec2(0.,1.);
    p.xz=mat2(front.y,-front.x,front.x,front.y)*p.xz;
    // At a steep angle the near panel can clip the upper arm. Fit the
    // crystal inside the visible slot without moving the hanging screens.
    float edge=min(32./max(.001,abs(front.x)),16./max(.001,abs(front.y)));
    float behind=2.1;
    float slope=max(0.,cameraPosition.y-wallLimits.x)/max(4.,length(eye)-edge);
    float ceiling=wallLimits.x-.28-(edge+behind+.85)*slope;
    float fit=clamp((ceiling-6.05)/7.12,.56,1.);
    p*=fit;
    vec3 dir=vec3(cos(spin),sin(spin),sin(seed*3.));
    float cloud=(1.-f)*(1.-f);
    p+=cloud*vec3(16.*dir.x,6.*dir.y+2.,11.*dir.z);
    float outward=1.-exp(-age*1.35);
    p+=outward*(p*1.73+dir*vec3(7.,2.4,8.)*(.42+grain.w));
    p.y+=age*(2.25+2.8*grain.z)-age*age*1.71;
    p.y+=6.05+3.56*fit;
    p.xz-=front*behind;
    vec4 v=viewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*v;
    float ppm=.5*pixel*projectionMatrix[1][1]/max(1.,-v.z);
    float glint=pow(.5+.5*sin(5.1*t+grain.w*911.),12.);
    float halo=step(.968,grain.w);
    float diameter=.081+.052*grain.z+.15*glint+.32*halo;
    gl_PointSize=clamp(diameter*ppm*fit,1.23,25.);
    float fade=smoothstep(309.13,311.13,t)*(1.-smoothstep(.54,3.06,age));
    fade*=smoothstep(3.7,5.,p.y)*smoothstep(2.,16.,-v.z);
    float energy=grain.x*(.15+.27*glint+.23*halo)*(.14+.86*f);
    float shimmer=exp(-abs(t-314.19-.44*r)*5.)+exp(-age*3.)*outward*5.8;
    vec3 tone=mix(vec3(.08,.54,1.),vec3(.86,1.,1.),.76*grain.y+.21*glint);
    float focus=smoothstep(5.,30.,ppm*fit);
    light=tone*fade*(energy+.34*shimmer)*min(1.,.38*ppm)*mix(.4,1.,focus);
  }
`
const fragmentShader=`
  varying vec3 light;
  void main(){
    vec2 p=gl_PointCoord*2.-1.;
    float r=dot(p,p);
    gl_FragColor=vec4(light*(exp(-5.*r)+.08*exp(-2.*r))*(1.-smoothstep(.65,1.,r)),1.);
  }
`

export function iceFlower(u){
  const mat=new T.ShaderMaterial({uniforms:u,vertexShader,fragmentShader,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const star=new T.Points(dendrite(),mat)
  star.name='认真的雪 · 凝雪'
  star.layers.set(1)
  star.frustumCulled=false
  star.renderOrder=5
  return star
}
