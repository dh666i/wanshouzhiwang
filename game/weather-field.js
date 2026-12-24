import * as T from './lib/three.module.min.js'
import {weather,snowMarks} from './weather-cues.js'
import {iceFlower} from './ice-flower.js'
import {phoenix} from './phoenix.js'
import {stags,fireflies} from './glow-grove.js'
import {windGarden} from './wind-garden.js'
import {butterflies} from './butterflies.js'
import {pianoRain} from './piano-rain.js'
import {lanterns} from './lanterns.js'
import {silkRose} from './silk-rose.js'
import {cardCurtain} from './card-curtain.js'
import {paperPlanes} from './paper-planes.js'
import {whiteAsh,foundry} from './foundry.js'
import {mirrorMasks} from './mirror-masks.js'
import {river} from './river.js'
import {bubbles} from './rising-bubbles.js'
import {foxSilk} from './fox-silk.js'
import {shoal} from './shoal.js'
import {glassKeys} from './glass-keys.js'
import {nightSky} from './story-sky.js'
import {foxSky} from './fox-sky.js'
import {orchard} from './orchard.js'
import {deck,apron,gridY,terrace,standPoint} from './layout.js'
import {whalePair} from './sea-light.js'
import {gildedAir,dunesMesh} from './gilded-air.js'
import {airUniforms} from './weather-light.js'

// A fixed volume in stadium coordinates, including the back of the upper
// tier at (±142, ±112). No camera-relative respawn or CPU integration.
function snowField(u){
  const volume=78600,count=volume+16200
  const position=new Float32Array(count*3),seeds=new Float32Array(count*4)
  const tier=new Float32Array(count)
  let seed=904779
  function next(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return seed/4294967296
  }
  for(let i=0;i<count;i++){
    const a=next()*Math.PI*2,r=Math.sqrt(next())
    position[3*i]=Math.sin(a)*146*r
    position[3*i+1]=next()
    position[3*i+2]=Math.cos(a)*116*r
    if(i>=volume){
      // Reserve a low layer over both tiers. A seated spectator looking
      // across the aisle sees flakes in front of the next few rows too.
      const row=terrace(Math.floor(next()*56))
      tier[i]=row.y
      const [x,,z]=standPoint(a,row.r-2.1+next()*3.2,0)
      position[3*i]=x
      position[3*i+2]=z
    }
    for(let k=0;k<4;k++)seeds[4*i+k]=next()
    if(i>=volume)seeds[4*i]+=1
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(position,3))
  g.setAttribute('flake',new T.BufferAttribute(seeds,4))
  g.setAttribute('tierY',new T.BufferAttribute(tier,1))
  const m=new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,
    vertexShader:`
      ${airUniforms}
      attribute vec4 flake;
      attribute float tierY;
      uniform float pixel,insertY;
      varying vec4 light;
      varying vec4 turn;
      void main(){
        float density=air.x,clock=air.y,wind=air.z;
        float shape=flake.y,seed=flake.w*6.283185;
        float local=step(1.,flake.x),phase=fract(flake.x);
        float tilt=seed+clock*(.51+.94*phase);
        float open=.5+.5*sin(tilt);
        vec2 home=position.xz;
        // A gust over the front stalls on the first refrain. Reuse the
        // first 720 seeds of the main volume, leaving the tiers alone.
        // The snow stays in the venue as the viewer turns or takes over.
        bool nearFall=gl_VertexID<720&&clock<194.;
        if(nearFall)home=vec2(-7.+(phase-.5)*34.,29.+flake.z*22.);
        float band=length(home/vec2(145.,115.));
        // The outer tier answers a little later, with larger eddies.
        float threshold=nearFall?shape*.13:flake.z*.88+.074*band;
        float cover=smoothstep(threshold,threshold+.046,density);
        if(cover<.0001){
          gl_PointSize=1.;
          gl_Position=vec4(2.,2.,2.,1.);
          return;
        }
        float path=clock*(.15+.029*phase)+dot(home,vec2(.033,-.019));
        float gust=wind*(3.9+.053*length(home));
        vec2 drift=vec2((2.9+gust)*sin(path)+.64*cos(tilt),
          (1.3+.38*gust)*cos(path*1.37)+.36*sin(tilt*1.47));
        vec2 p=home+drift*(1.-.62*local);
        // The canopy and the upper tiers have different clear heights.
        // Derive the wrap from the seed position to avoid jumps in gusts.
        float outside=smoothstep(.88,1.14,max(abs(home.x)/${apron.width/2},abs(home.y)/${apron.depth/2}));
        float high=mix(${gridY.toFixed(2)},46.,outside);
        float bowl=length(home/vec2(94.,64.));
        float base=max(0.,min(29.,(bowl-1.)*47.));
        // The upper tier starts after a 4 m aisle. Reuse the exact row
        // elevation chosen at creation, including the step above that gap.
        base=mix(base,tierY,local);
        high=mix(high,min(high,tierY+11.),local);
        if(nearFall){
          base=2.2;
          high=15.+2.8*phase;
        }
        float span=high-base;
        float speed=.93+1.22*shape+.38*phase;
        float height=base+mod(position.y*span-speed*clock,span)+.19*sin(tilt*1.6);
        float lip=1.-smoothstep(.99,1.03,max(abs(p.x)/46.5,abs(p.y)/26.5));
        float centre=1.-smoothstep(4.7,5.1,max(abs(p.x),abs(p.y)));
        float ground=max(base,lip*mix(${deck.y},insertY,centre));
        float edge=smoothstep(.08,1.32,height-ground)*(1.-smoothstep(high-2.,high,height));
        vec3 world=vec3(p.x,height,p.y);
        vec4 v=viewMatrix*vec4(world,1.);
        gl_Position=projectionMatrix*v;
        float z=-v.z;
        float ppm=.5*pixel*projectionMatrix[1][1]/max(1.,z);
        float diameter=.056+.144*shape*shape+.103*pow(phase,7.);
        if(nearFall)diameter=.09+.21*phase*phase+.071*shape;
        float size=diameter*ppm;
        float close=1.-smoothstep(1.,5.8,z);
        float blur=close+.39*smoothstep(33.,71.,size);
        gl_PointSize=clamp(size*(1.+blur),1.48,min(nearFall?84.:61.,pixel*(nearFall?.063:.044)));
        float phi=tilt*.77+.78*sin(tilt*1.23);
        turn=vec4(cos(phi),sin(phi),.48+.52*open,smoothstep(9.,25.,size)*(1.-min(1.,blur)));
        float softness=smoothstep(.87,4.6,z)*(1.-.64*smoothstep(16.,57.,size));
        float glint=pow(.5+.5*cos(tilt*2.2+seed),12.);
        float sheet=pow(.5+.5*sin(path*2.4+height*.25),3.);
        float radius=length(p/vec2(94.,64.));
        float front=airWave.x-1.78*radius-.015*height;
        float pulse=airWave.y*exp(-front*front*6.);
        vec3 tint=mix(vec3(.44,.69,1.),vec3(.97,1.,1.),.49*open+.46*sheet);
        float luminous=(.61+.52*open+.67*glint+.21*wind+.63*pulse);
        float alpha=softness*cover*edge*(1.-.41*local)*(.63+.26*shape)*smoothstep(.14,1.75,size);
        if(nearFall)alpha*=1.-smoothstep(11.,32.,z);
        alpha*=1.-.76*smoothstep(52.,162.,z);
        light=vec4(tint*luminous,alpha);
      }
    `,
    fragmentShader:`
      varying vec4 light;
      varying vec4 turn;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float d=dot(p,p);
        if(d>=1.)discard;
        vec2 q=mat2(turn.x,turn.y,-turn.y,turn.x)*p;
        q.y/=turn.z;
        // Fold into six sectors only for resolvable, slowly tumbling flakes.
        float shape=exp(-3.9*dot(q,q));
        if(turn.w>.01){
          float a=abs(mod(atan(q.y,q.x+.00001)+.523599,1.047198)-.523599);
          vec2 leg=length(q)*vec2(cos(a),sin(a));
          float fork=min(abs(leg.x-.32-1.21*leg.y),abs(leg.x-.55-.9*leg.y));
          float crystal=min(leg.y,max(fork*.61,leg.y-.20));
          float body=(1.-smoothstep(.023,.105,crystal))*(1.-smoothstep(.62,.91,leg.x));
          shape=mix(shape,.26*shape+.85*body,turn.w);
        }
        float a=(shape+.16*exp(-d*2.9))*(1.-smoothstep(.58,1.,d));
        gl_FragColor=vec4(light.rgb,min(.93,light.a*a));
      }
    `
  })
  const snow=new T.Points(g,m)
  snow.name='认真的雪 · 全场雪花'
  snow.frustumCulled=false
  // Main camera only. Depth-test after the physical LED surfaces and
  // their light pass, without duplicating snow inside the screen feed.
  snow.layers.set(1)
  snow.renderOrder=6
  return snow
}

// A displaced curtain above the audience. Periodic coordinates keep the
// light continuous at the back of the oval.
function aurora(u){
  // A single draw covers the two elevations. The upper, more distant
  // drape billows beyond the aperture. The lower one stays under steel.
  const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1,300,10))
  g.setAttribute('canopy',new T.InstancedBufferAttribute(new Float32Array([0,1]),1))
  g.instanceCount=2
  const m=new T.ShaderMaterial({
    uniforms:u,side:T.DoubleSide,blending:T.AdditiveBlending,transparent:true,depthWrite:false,
    vertexShader:`
      ${airUniforms}
      attribute float canopy;
      varying vec3 ray;
      varying float alpha,highArc;
      void main(){
        float a=uv.x*6.2831853,k=uv.y;
        float t=air.y*.18;
        float arcs=sin(4.*a-t)+.36*sin(9.*a+t*.69);
        vec2 axis=vec2(sin(a),cos(a));
        float d=4.2*arcs+sin(7.*a+t)*2.7;
        float x=cos(a*2.-t)*4.;
        float y=26.+3.*arcs+x+k*(17.+1.8*sin(3.*a));
        float r=3.+d-14.*k;
        highArc=canopy;
        float weight=1.;
        if(canopy>.5){
          float fold=sin(3.*a+.59*t)+.39*sin(7.*a-t);
          float side=cos(a*2.+.48*t);
          // The third refrain opens above the parapet. The upper fibres
          // lean along the wind, the bright lower hem leads the turn.
          float wake=smoothstep(265.,286.,air.y);
          float billow=8.*sin(6.*a+.38*t)+4.*cos(11.*a-.53*t);
          y=70.+10.*arcs+4.2*side+k*(71.+20.*fold)+wake*(11.+8.*fold+10.*k);
          r=14.+18.*fold+7.*arcs+k*(28.+11.*side)+wake*(billow+11.*k);
          float twist=k*k*(.07+.11*side)*wake;
          axis=vec2(sin(a+twist),cos(a+twist));
          vec2 station=cameraPosition.xz/vec2(145.,115.);
          float range=length(station);
          // Protect the stage and the roof lettering from front folds.
          float facing=dot(station,axis)/max(.01,range);
          float outside=smoothstep(.68,1.3,range);
          float back=1.-.94*outside*smoothstep(-.28,.69,facing);
          weight=(.43+1.32*outside)*back*smoothstep(54.,69.,y)*(.85+.15*side);
        }
        vec3 p=vec3((94.+r)*axis.x,y,(64.+r)*axis.y);
        ray=vec3(axis,k);
        alpha=smoothstep(6.,25.,distance(cameraPosition,p))*air.w*weight;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader:`
      ${airUniforms}
      uniform sampler2D mist;
      varying vec3 ray;
      varying float alpha,highArc;
      void main(){
        vec2 p=ray.xy;
        float h=ray.z;
        float t=air.y*.046;
        float roll=.5+.5*cos(dot(p,vec2(5.,7.))+t*3.);
        vec2 bend=vec2(-p.y,p.x)*h*(.019+.015*roll);
        vec2 q=p+bend;
        float n=texture2D(mist,q*.81+vec2(t,-t*.28)).r;
        float y=h+.15*(n-.5);
        float curl=.5+.5*sin(14.*q.x+11.*q.y+5.*n+2.*t);
        float lower=.16+.11*curl;
        float crest=y-lower;
        float drape=smoothstep(-.13,.025,crest)*exp(-max(0.,crest)*3.8);
        float inner=exp(-abs(crest)*29.)+.37*exp(-abs(crest-.096)*19.);
        float silk=texture2D(mist,q*6.1+vec2(.034*t,.13*t)).r;
        float fibres=.45+.57*silk*silk+.09*sin(q.y*264.+183.*q.x+n*4.);
        float body=inner*.23+drape*(.64+.6*silk)+.26*exp(-13.*crest*crest);
        vec3 tint=mix(airHigh,airLow,smoothstep(-.12,.51,crest+.18*roll));
        tint=mix(tint,vec3(.41,.16,.89),smoothstep(.38,.87,h)*.64);
        float edge=smoothstep(0.,.14,h)*(1.-smoothstep(.65,1.,h));
        vec3 glow=tint*body*(.06+.58*n*n)*fibres;
        if(highArc>.5){
          // Narrow filaments share a base but have independent lengths.
          // Sample the periodic circle to avoid a seam behind the stage.
          float line=texture2D(mist,2.1*q+vec2(t*.083,t*.19)).r;
          float raySeed=texture2D(mist,5.7*q+vec2(-.11*t,.14*t)).r;
          float rayGain=mix(.36,1.28,smoothstep(.16,.81,raySeed));
          float rollOff=exp(-max(0.,crest)*(7.8-5.4*line));
          float curtain=smoothstep(-.14,.055,crest)*rollOff;
          float wave=airWave.y*exp(-2.9*abs(airWave.x-.31-.29*sin(5.*p.x+4.*p.y)));
          float border=exp(-abs(crest+.014)*38.)*(.45+.55*line);
          float violet=exp(-abs(crest-.26-.19*line)*6.1)*rayGain;
          vec3 pole=mix(vec3(.024,.91,.82),vec3(.095,.32,1.),smoothstep(.01,.26,crest+.11*roll));
          glow+=pole*(.46*curtain*rayGain+.3*border)*(.62+.65*line+.62*wave);
          glow+=vec3(.32,.084,.81)*violet*.22;
        }
        gl_FragColor=vec4(glow*alpha*edge,1.);
      }
    `
  })
  m.forceSinglePass=true
  const curtain=new T.Mesh(g,m)
  curtain.layers.set(1)
  curtain.name='认真的雪 · 看台极光'
  curtain.frustumCulled=false
  curtain.renderOrder=4
  return curtain
}

const reflected=new Set(['sky',weather.lanterns,weather.duet,weather.reef,weather.phoenix])
export function weatherRig(scene,u,sky=scene){
  let pod
  const fields=new Map()
  function layer(kind,active,build){
    let item=fields.get(kind)
    if(!item&&active){
      item=build(u)
      fields.set(kind,item)
      const parent=reflected.has(kind)?sky:scene
      parent.add(item)
    }
    if(item)item.visible=active
    return active?item:null
  }
  return function set(state,s){
    if(!state&&!pod&&!fields.size)return
    const sea=state?.kind===weather.sea
    if(sea&&!pod&&state.pod)pod=whalePair(sky,u)
    if(pod)pod(sea?state.pod:null,sea?state.wake:null)
    const snow=state?.kind===weather.snow
    layer(weather.snow,snow&&state.density>0,snowField)
    layer('sky',snow&&state.sky>0,aurora)
    layer('ice',snow&&s>309.13&&s<snowMarks.release+3.6,iceFlower)
    const groundSand=state?.kind===weather.sand&&!state.ridge&&state.density>0
    layer(weather.sand,groundSand,gildedAir)
    layer('dunes',groundSand,dunesMesh)
    layer(weather.gold,state?.kind===weather.gold&&state.density>0,u=>gildedAir(u,true))
    layer(weather.phoenix,!!state?.flight,phoenix)?.userData.pose(state.flight,state.time)
    layer('deer',state?.kind===weather.grove&&state.pair.some(Boolean),stags)?.userData.pose(state.pair)
    layer(weather.grove,state?.kind===weather.grove&&state.density>0,fireflies)
    const petals=state?.kind===weather.petals&&state.density>0
    layer(weather.petals,petals,u=>windGarden(u,true))
    layer('flowers',petals,windGarden)
    layer(weather.duet,!!state?.duet,butterflies)?.userData.pose(state.duet,state.time,state.flock)
    layer('rain',state?.kind===weather.duet&&state.wind>0,pianoRain)
    layer(weather.lanterns,state?.kind===weather.lanterns,lanterns)?.userData.pose(state)
    layer(weather.rose,state?.kind===weather.rose,silkRose)?.userData.pose(state)
    layer(weather.theatre,state?.kind===weather.theatre,cardCurtain)?.userData.pose(state)
    layer(weather.paper,state?.kind===weather.paper,paperPlanes)
    layer(weather.ash,state?.kind===weather.ash,whiteAsh)
    layer(weather.forge,state?.kind===weather.forge,foundry)?.userData.pose(state)
    layer(weather.shards,state?.kind===weather.shards,mirrorMasks)
    layer(weather.river,state?.kind===weather.river,river)?.userData.pose(state)
    layer(weather.bubbles,state?.kind===weather.bubbles,bubbles)?.userData.pose(state)
    layer(weather.silk,state?.kind===weather.silk,foxSilk)
    layer(weather.reef,state?.kind===weather.reef,shoal)?.userData.pose(state)
    layer(weather.keys,state?.kind===weather.keys,glassKeys)?.userData.pose(state)
    layer(weather.chime,state?.kind===weather.chime,u=>nightSky(u,true))
    layer(weather.binary,state?.kind===weather.binary,nightSky)
    layer(weather.fox,state?.kind===weather.fox,foxSky)
    layer(weather.orchard,state?.kind===weather.orchard,orchard)
  }
}
