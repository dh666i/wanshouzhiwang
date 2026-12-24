import * as T from './lib/three.module.min.js'
import {highBreak,horizonCue,profiles} from './horizon-cues.js'
import {skyFire,skyLights} from './sky-fire.js'
import {prismCue,prismLights,skyPrism} from './prism-sky.js'
import {skyRose} from './sky-rose.js'
import {flyingStags} from './glow-grove.js'
import {amberFire,smokeRidge} from './amber-sky.js'
import {paperLeaders,paperStart,paperEnd,gliderLights} from './paper-flight.js'

// Geometry is shared across the entire show. A profile selects its world
// trajectory and the cut of the paper, droplet or firefly, independently.
const vertex=`
  attribute vec4 seed;
  uniform vec4 field,travel,shape;
  uniform vec3 low,high;
  uniform float pixel;
  varying vec4 tint;
  varying vec2 point;
  varying float flip;
  const float tau=6.2831853;
  void main(){
    gl_Position=vec4(2.,2.,2.,1.);
    float t=field.x,density=field.y,wind=field.z,phase=field.w;
    float pulse=travel.x,m=travel.y,cut=travel.z,style=travel.w;
    float size=shape.x,gain=shape.y;
    float y=seed.y,b=seed.z,w=seed.w,az=tau*seed.x;
    float opening=smoothstep(fract(31.*w+7.*b)*.81,fract(31.*w+7.*b)*.81+.19,density);
    if(opening<.002)return;
    float mixC=fract(b*37.7+w*5.7);
    float a=az,fade=1.,r=0.,h=0.;
    vec2 push=vec2(0.);
    float spin=t*(.43+1.75*w)+b*88.;
    float shim=.5+.5*sin(spin*2.31);
    flip=cos(t*(1.+4.*y)+24.*w);
    float flutter=.5+.5*cos(3.*az+t*.43+4.*y);
    float drift=sin(t*.54+21.*y+az);
    float lean=cos(4.2*az+4.8*b+t*.47);
    float zone=fract(91.3*w+87.3*y);
    float bank=fract(71.14*b+3.58*y);
    float ray=fract(67.8*y);
    float light=1.;
    if(m==1.){
      // The lower blizzard already covers the floor. Go up through the
      // opening and out across the roof, including the rear of the banks.
      float f=fract(y+t*(.028+.022*w));
      h=mix(136.,16.,f);
      r=-46.+w*174.;
      if(style==2.){
        // The wave turns fire into ice in place. Reversing the sign of
        // travel has a continuous integral through the changeover.
        float hot=fract(y+t*(.031+.009*w));
        h=mix(18.+22.*zone,127.,hot);
        mixC=clamp(phase*1.08+.17*zone,0.,1.);
        r=-38.+w*119.;
        light=1.42;
      }
      fade=smoothstep(17.,39.,h)*(1.-smoothstep(112.,134.,h));
      if(r>0.)fade*=smoothstep(49.,61.,h);
      a+=.086*drift+wind*.22*sin(.04*t+5.*w);
      push=vec2(5.8*lean+wind*3.5*drift,2.2*sin(2.2*az+t*.41));
      gain*=.66+.68*zone;
      if(style!=2.)mixC=.54+.46*mixC;
      size*=.43+1.29*ray*ray;
      if(style!=2.){
        // Keep the top of the storm legible against the district lights.
        // A second gust rolls around the rim as the final refrain rises.
        float squall=.5+.5*cos(3.*az+t*.58+.045*h+2.6*lean);
        gain*=1.+smoothstep(47.,99.,h)*(.33+.64*squall);
        size*=1.+.51*wind*squall;
        push+=wind*vec2(8.7,4.6)*squall;
      }
    }else if(m==2.){
      // Successive crests swell above the aperture then fold over the
      // spectator bowl. Each school has a bow, a tail and a passing trough.
      float f=fract(y+t*(.051+.012*w));
      a+=.24*sin(2.*az-.36*t)+t*.047;
      float curl=sin(3.*a-t*.73+2.1*zone);
      float tide=pow(.5+.5*curl,1.76);
      float crest=sin(f*3.1415926);
      float rolling=pow(.5+.5*cos(5.*a-1.08*t),3.);
      h=21.+14.*bank+crest*(32.+36.*tide+33.*wind*rolling+17.*w);
      r=-40.+19.*bank+f*30.+.92*max(0.,h-55.)+5.*curl;
      fade=smoothstep(0.,.094,f)*(1.-smoothstep(.76,1.,f));
      spin=.24*lean+.54*cos(f*3.14159);
      flip=.49+.49*cos(8.*t+az);
      mixC=clamp(.69*tide+.39*mixC+.27*crest,0.,1.);
      size*=.65+.81*ray;
      light=.67+.69*tide;
      if(cut==2.){
        // The breaking spray falls away from the two silhouettes at
        // the apex, then climbs back up along the banks on re-entry.
        h-=phase*max(h-44.,0.)*.49;
        r+=phase*19.*tide;
        light*=1.-.32*phase;
      }
      if(cut==11.){
        a+=floor(zone*4.)*.03;
        // Open the central arch for the schools. A ring of silver fish
        // breaks over the roof as the lead shoals dive back into the bowl.
        float jumping=smoothstep(.01,.52,phase)*(1.-smoothstep(1.88,2.72,phase));
        float surf=smoothstep(1.74,2.17,phase)*(1.-smoothstep(2.69,3.82,phase));
        float wave=sin(8.*az+4.*w-3.1*t);
        h=mix(h,55.+28.*w+16.*tide,jumping*.93);
        r+=jumping*21.;
        fade*=1.-jumping*.7;
        h+=surf*(17.+15.*wave);
        r+=74.*surf*zone;
        size*=.81+.44*surf;
        light*=.64+.43*wind+.66*surf;
        mixC*=.51+.49*wind;
      }
    }else if(m==3.){
      // Staggered spiral plumes. Feathered wakes peel off the path of
      // the bird. The two star streams chase each other in opposite lobes.
      float f=fract(y+t*(.036+.012*w));
      float clump=floor(seed.x*6.);
      a=clump*1.0471976+2.*f+t*.196+.48*(w-.5)+.16*drift;
      h=16.+f*98.+zone*13.+4.*lean;
      r=-32.+18.*bank+smoothstep(53.,108.,h)*(74.+38.*w);
      if(style==3.){
        a=phase-2.56*f+.84*(w-.5)+step(.5,zone)*3.14159+.38*lean;
        h=37.+f*71.+19.*sin(az*2.+t*.44)+12.*w;
        spin=-.78+.96*drift;
      }else if(style==4.){
        a=step(.5,seed.x)*3.14159+f*3.36+t*.29+.63*(w-.5)+.14*drift;
        mixC=step(.5,seed.x);
      }else if(style==5.){
        a=az+.173*t+f;
        h=17.+f*(49.+55.*wind)+12.*drift;
      }
      fade=smoothstep(0.,.19,f)*(1.-smoothstep(.71,1.,f));
      size*=.61+1.13*ray;
      light=.61+.78*shim;
    }else if(m==4.){
      // 16 fans follow the actual entrance axes. Their inner plumes
      // trace the high arch and the outer ones spill past the rim.
      // Both ends are on the same signed clock, even during reversal.
      float lane=floor(16.*seed.x),side=fract(16.*seed.x)*2.-1.;
      float axis=lane*tau/16.;
      float f=fract(y+t*(.069+.012*w));
      float fan=sin(3.14159265*f);
      float highJet=.5+.5*cos(4.*axis+.52*t);
      float fall=smoothstep(.43,.98,f);
      float q=sin(6.*f+.61*t+axis*4.)*.028;
      float peak=57.+18.*w+phase*(21.+28.*highJet);
      h=22.+fan*peak+fall*37.+4.2*lean;
      r=-27.+15.*bank+fall*(72.+25.*w+17.*phase)+7.*fan;
      a=axis+.08*q+.018*(bank-.5)+(.025+.115*fan+.049*phase)*side+q*fan;
      fade=smoothstep(.01,.16,f)*(1.-smoothstep(.84,.996,f));
      if(r>1.)fade*=smoothstep(47.,60.,h);
      float stream=.5+.5*cos((f*3.-t*.24)*tau+2.*axis);
      float braid=pow(.5+.5*cos(25.13*side+q*17.),4.);
      float lip=pow(fan,9.);
      spin=.29*side+.16*drift;
      size*=.66+.58*bank+.31*lip;
      mixC=.22+.56*lip+.27*zone+.13*pulse;
      light=(.29+.57*shim+.86*braid+.52*stream*stream)*(.53+.51*phase+.39*lip+.31*pulse);
    }else if(m==5.){
      // A long crossing above each bank followed by a return over the
      // opposite stand. Vary the axis of the roll, not the screen position.
      float f=fract(y+t*(.035+.009*b));
      float crest=sin(f*3.14159);
      float swirl=sin(4.*az+.32*t);
      h=14.+22.*zone+crest*(43.+42.*w+23.*wind)+8.*swirl;
      r=-33.+26.*bank+smoothstep(52.,108.,h)*(39.+74.*zone);
      a+=t*.039+f*1.63+swirl*.325+.086*drift;
      if(style==6.){
        float fall=fract(y+t*(.04+.018*bank));
        h=136.-fall*118.;
        r=-31.+27.*bank+smoothstep(43.,105.,h)*(43.+73.*zone);
        a=az+.18*t+.21*swirl;
        f=fall;
      }
      if(cut==7.){
        float group=floor(14.*seed.x);
        a=group*tau/14.+t*.083+.54*f+.1*drift;
        h=23.+22.*bank+crest*(29.+26.*sin(group*1.63+t*.39)+42.*w);
        r=-39.+28.*bank+smoothstep(46.,93.,h)*(59.+94.*zone);
      }
      if(cut==6.||cut==7.){
        h+=11.*sin(az*2.+t*.45);
        spin=.29*sin(4.*t+az)+.29*lean;
        flip=sin(6.8*t+az*13.);
        size*=.74+.77*bank;
      }else{
        spin+=az;
        size*=.65+.94*zone;
      }
      light=.58+.61*shim;
      fade=smoothstep(.01,.12,f)*(1.-smoothstep(.83,.99,f));
    }else if(m==6.){
      float f=fract(y+t*(.079+.056*zone));
      float tube=floor(seed.x*52.);
      a=tube*tau/52.+f*f*(.073*drift+.067*(w-.5));
      float note=.5+.5*sin(tube*3.72+1.77*t);
      float lead=sin(a*3.-t*.84);
      r=-22.+w*14.+f*f*(34.+52.*zone);
      h=24.+12.*bank+f*(50.+37.*note+14.*lead);
      r-=max(0.,r+5.)*(1.-smoothstep(43.,58.,h));
      fade=smoothstep(.0,.18,f)*(1.-smoothstep(.68,1.,f));
      size*=.61+.91*zone;light=.53+.7*note+.58*pulse;
      spin=.21*lean;
      flip=.78+.22*flip;
    }else if(m==7.){
      // Launch from the entire rim in overlapping groups. The front
      // travels up through the roof before it fans out above the square.
      float start=floor(seed.x*48.);
      float delay=.51*zone+.58*abs(cos(az*2.));
      float age=t-delay;
      if(age<0.)return;
      float f=fract(y+age*(.044+.014*w));
      float cap=smoothstep(.02,4.13+3.61*w,age);
      float height=sin(3.14159*f);
      h=17.+16.*bank+cap*(25.+height*(46.+42.*zone)+9.*drift);
      r=-31.+22.*bank+smoothstep(47.,95.,h)*(25.+86.*w);
      a=start*tau/48.+.036*lean+cap*(f*.79+.183*drift);
      fade=smoothstep(0.,.42,age)*smoothstep(0.,.08,f)*(1.-smoothstep(.86,1.,f));
      spin+=2.87*t;
      size*=.76+.81*zone;
      light=.58+.79*shim+.31*exp(-age*.91);
      mixC=pow(mixC,3.1);
      if(cut==9.)light*=.42+.52*pow(.5+.5*cos(3.*a-4.*f+.84*t),3.);
    }else{
      // Independent orbital families with long elliptical arcs.
      float f=fract(y+t*(.014+.009*zone));
      a+=.098*t+.45*cos(az*3.+t*.51)+.088*drift;
      float arch=cos(3.*a+4.*zone+t*.57);
      h=49.+35.*sin(3.14159*f)+31.*arch+11.*lean;
      r=-36.+23.*bank+smoothstep(51.,108.,h)*(36.+79.*w);
      fade=.83+.17*shim;
      if(style==7.){
        // Pairs of firefly shoals move along the back of the terraces.
        float flock=floor(seed.x*15.);
        float driftT=t*(.083+.019*cos(4.*flock));
        a=flock*tau/15.+driftT+.38*(bank-.5)+.051*drift;
        h=59.+21.*cos(flock*1.4+t*.32)+11.*sin(az*11.+t*.71)+29.*(y-.5);
        r=-31.+22.*bank+smoothstep(46.,83.,h)*(73.+22.*lean);
        light=.22+1.16*pow(shim,3.);
      }else if(style==9.){
        // Three orbiting split mirrors shatter outwards on the last cue.
        float hoop=floor(3.*y);
        float f=fract(3.*y);
        a=az+t*(hoop==1.?-.126:.095)+phase*1.56*(w-.5);
        float tile=abs(fract(az*1.91)-.5);
        float spread=1.-.82*wind+.61*phase;
        h=61.+19.*hoop+10.4*sin(2.*a+hoop*1.53)+spread*(bank-.5)*39.+phase*lean*19.;
        r=-21.+17.*hoop+18.*tile+spread*22.*(f-.5)+phase*(12.+74.*w);
        r=mix(-21.+14.*f,r,smoothstep(45.,63.,h));
        spin=.53*sin(az*3.+t*.72)+phase*spin;
        light=.53+.44*shim+.46*phase;
        mixC=.19+.55*bank+.23*phase;
      }else if(style==10.){
        // Bubbles separate from the wreath before the water curtain.
        float floatAge=fract(y+t*(.023+.021*w));
        float vent=floor(az*2.55);
        a=vent*tau/16.+.16*drift+.31*(w-.5)+.11*floatAge*lean;
        h=15.+12.*zone+floatAge*(80.+39.*w);
        r=-34.+24.*bank+smoothstep(47.,100.,h)*(37.+96.*zone);
        push=vec2(11.*sin(.31*t+floatAge*6.+az),7.*lean);
        fade=smoothstep(.0,.15,floatAge)*(1.-smoothstep(.74,1.,floatAge));
        size*=.54+1.37*pow(w,4.);
        light=.45+.28*shim;
      }else if(style==11.){
        // Segmented clock face with a small traveling gap between ticks.
        float tick=floor(60.*seed.x);
        a=tick*tau/60.+t*.024+(bank-.5)*.062;
        float hand=pow(.5+.5*cos(a-.72*t),17.);
        r=-16.+w*(mod(tick,5.)==0.?42.:23.)+28.*hand;
        h=69.+12.*sin(a*2.+.3*t)+9.*y+26.*hand;
        spin=-a;light=.54+.46*shim+.67*hand;
        mixC=.12+.57*step(.87,w)+.28*hand;
      }
      if(cut==10.)size*=.66+1.45*zone*zone;
      else size*=.52+.96*bank;
      if(cut==3.)spin=.74*sin(spin);
    }
    vec3 p=vec3((94.+r)*sin(a)+push.x,h,(64.+r)*cos(a)+push.y);
    vec4 eye=viewMatrix*vec4(p,1.);
    if(eye.z>=-.1)return;
    vec3 rayDir=p-cameraPosition;
    float d=length(rayDir);
    float visible=opening*fade*smoothstep(3.,21.,d)*(1.-smoothstep(420.,710.,d));
    // Leave some negative space around the two wings as they converge.
    if(cut==6.)visible*=1.-phase*.56*smoothstep(62.,103.,p.y);
    if(style==3.)visible*=(.24+.76*smoothstep(13.,50.,d))*(.61+.39*smoothstep(52.,112.,length(p.xz)));
    // Prefer a clear view of the existing close effects and the stage.
    vec3 aim=vec3(0.,clamp(cameraPosition.y*.28,14.,34.),0.)-cameraPosition;
    float k=dot(aim,rayDir)/max(1.,d*d);
    float away=length((aim-k*rayDir)/vec3(53.,29.,36.));
    visible*=1.-.95*(1.-smoothstep(.73,1.55,away))*smoothstep(.82,1.14,k);
    if(visible<.001)return;
    float minimum=-eye.z/(pixel*projectionMatrix[1][1]*.5);
    // Water droplets should read as a distant curtain even when the
    // tracking lens moves right through them. Fade before the near plane.
    if(cut==2.){
      visible*=.13+.87*smoothstep(16.,68.,d);
      size=min(size,minimum*max(4.,.005*pixel));
    }
    float scale=max(size,minimum*.99);
    vec2 corner=position.xy;
    point=corner;
    vec2 axis=vec2(cos(spin),sin(spin));
    float facing=.26+.74*abs(flip);
    vec2 extent=vec2(.96);
    if(cut==1.)extent*=.87;
    if(cut==2.)extent=vec2(.49,1.39);
    if(m==4.||m==6.)extent=vec2(.34,1.91);
    if(m==4.)extent.y=.94+1.63*abs(2.*wind-1.);
    if(cut==4.||cut==5.||cut==8.)extent.x*=facing;
    eye.xy+=mat2(axis,vec2(-axis.y,axis.x))*corner*extent*scale;
    gl_Position=projectionMatrix*eye;
    vec3 rgb=mix(low,high,clamp(mixC,0.,1.));
    if(style==8.&&phase<.5){
      rgb=.46+.46*cos(vec3(.21,2.29,4.38)+tau*fract(az*1.27+zone*.22));
      rgb*=rgb*1.61;
    }
    if(cut==9.)light*=.39+pow(shim,5.)*2.34;
    if(cut==5.||cut==4.)rgb+=.24*high*pow(shim,6.);
    tint=vec4(rgb,visible*gain*light*(.82+.38*pulse)*mix(.58,1.,size/scale));
  }
`

const fragment=`
  uniform vec4 travel;
  varying vec4 tint;
  varying vec2 point;
  varying float flip;
  void main(){
    vec2 p=point;
    float r=dot(p,p);
    float cut=travel.z;
    float aa=clamp(fwidth(p.y)*.51,.014,.37);
    float lobe=0.;
    vec3 glow=tint.rgb;
    if(cut<=3.){
      lobe=exp(-r*(cut==2.?6.:4.7))+.09*exp(-r*1.3);
      if(cut==1.){
        float frost=pow(.5+.5*cos(atan(p.x,p.y+.0001)*6.),8.);
        lobe+=.26*frost*(1.-smoothstep(.07,.71,r))*(1.-smoothstep(.12,.34,aa));
      }
      if(cut==3.)lobe+=1.46*exp(-24.*r);
    }else if(cut==4.){
      float shaft=abs(p.x+.19*p.y*p.y);
      float leaf=shaft*2.37+p.y*p.y;
      lobe=(1.-smoothstep(.88-aa,.88+aa,leaf))*(.45+.45*step(.0,p.x)+.11*sin(p.y*29.-shaft*44.));
      lobe+=.67*exp(-27.*shaft)*(1.-smoothstep(.7,1.,abs(p.y)));
    }else if(cut==5.){
      p.y+=.21*p.x*p.x-.12;
      float roll=length(vec2(p.x*1.32,p.y+.19*abs(p.x)))-.72+.081*cos(7.*p.x);
      lobe=(1.-smoothstep(-aa,aa,roll))*(.78-.31*p.x+.37*flip);
      glow+=vec3(.15,.032,.03)*smoothstep(.03,.46,p.y);
    }else if(cut==6.){
      vec2 q=vec2(abs(p.x)/(.34+.66*abs(flip)),p.y);
      float wing=min(length((q-vec2(.5,.29))*vec2(.92,1.2))-.45,
                     length(q-vec2(.35,-.34))-.35);
      lobe=(1.-smoothstep(-aa,aa,wing))*(.66+1.2*smoothstep(-.25,.01,wing));
      lobe+=.31*exp(-38.*q.x);
    }else if(cut==7.){
      float wing=abs(p.y)-.45*(1.-p.x);
      lobe=(1.-smoothstep(-aa,aa,wing))*(.61+.54*step(0.,p.y));
      lobe*=smoothstep(-.87,-.58,p.x+.51*abs(p.y));
      lobe+=.41*exp(-16.*abs(p.y))*(1.-smoothstep(.55,.86,abs(p.x)));
    }else if(cut==8.){
      lobe=1.-smoothstep(.72-aa,.72+aa,max(abs(p.x)*1.46,abs(p.y)));
      lobe*=.8+.32*flip;
    }else if(cut==9.){
      float cutout=abs(p.x)+abs(p.y);
      lobe=1.-smoothstep(.69-aa,.69+aa,cutout);
      lobe+=.47*exp(-abs(p.x*p.y)*20.)*(1.-smoothstep(.04,.98,r));
      glow+=.2*step(.0,p.x+.3*p.y);
    }else if(cut==10.){
      float edge=abs(length(p)-.67);
      lobe=exp(-edge*8.)+.19*exp(-2.*r);
      lobe+=1.06*exp(-52.*dot(p-vec2(.28,.47),p-vec2(.28,.47)));
      glow+=.25*vec3(.58+.47*p.x,.74-.38*p.y,.88);
    }else{
      p.y+=.17*sin(3.08*p.x)*flip;
      float fish=length(vec2(p.x-.11,p.y*2.16))-.62;
      if(p.x<-.31)fish=min(fish,max(.48*p.x+abs(p.y)+.093,-.87-p.x));
      lobe=(1.-smoothstep(-aa,aa,fish))*(.82+.24*flip);
    }
    gl_FragColor=vec4(glow,lobe*tint.a);
  }
`

const styles={ash:2,phoenix:3,binary:4,sand:5,bloom:6,grove:7,colour:8,shards:9,bubbles:10,chime:11}
function airborne(u){
  const size=Math.max(...Object.values(profiles).map(a=>a[2]))
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  g.setIndex([0,1,2,0,2,3])
  let salt=6509
  const seed=new Float32Array(size*4)
  for(let i=0;i<seed.length;i++)seed[i]=((salt=(Math.imul(salt,1664525)+1013904223)>>>0)/4294967296)
  g.setAttribute('seed',new T.InstancedBufferAttribute(seed,4))
  const uniforms={field:{value:new T.Vector4()},travel:{value:new T.Vector4()},shape:{value:new T.Vector2()},
    low:{value:new T.Color()},high:{value:new T.Color()},pixel:u.pixel}
  const m=new T.Mesh(g,new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,
    transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
  m.name='全场 · 空中编排'
  m.layers.set(1);m.frustumCulled=false;m.renderOrder=7
  m.userData.set=p=>{
    uniforms.field.value.set(p.time,p.density,p.wind,p.phase)
    uniforms.travel.value.set(p.signal,p.motion,p.cut,styles[p.key]??0)
    uniforms.shape.value.set(p.size,p.light)
    uniforms.low.value.setHex(p.low)
    uniforms.high.value.setHex(p.high)
    g.instanceCount=p.count
  }
  return m
}

export function horizonRig(scene,u){
  let field,fire,stone,rose,gliders,stags,amber,ridge
  const wings=gliderLights(u)
  const prism=prismLights(u).value
  const {fireOn,shellPoint,eaveClock}=skyLights(u)
  return (q,available,plan)=>{
    const profile=available?horizonCue(q):null,burst=available?highBreak(q):null
    if(profile&&plan){
      if(plan.offset&&profile.key!=='snow')profile.time+=plan.offset
      if(profile.key==='snow')profile.time=u.air.value.y
      profile.density*=1-.26*plan.galaxy-.19*plan.prism
      profile.signal*=plan.soft?.23:1
    }
    if(burst&&plan)burst.strength*=plan.soft?.42:1+.11*plan.release-.17*plan.dome
    const blaze=profile?.key==='fox'&&q.s>202.64&&q.s<240.1
    if(blaze&&!amber){amber=amberFire(u);scene.add(amber)}
    if(amber)amber.visible=blaze
    const smoke=profile?.key==='sand'&&!!q.air.ridge
    if(smoke&&!ridge){ridge=smokeRidge(u);scene.add(ridge)}
    if(ridge)ridge.visible=smoke
    const leap=profile?.key==='grove'&&q.s>201.35&&q.s<238.61
    if(leap&&!stags){stags=flyingStags(u);scene.add(stags)}
    if(stags)stags.visible=leap
    if(leap){
      stags.userData.pose(q.s,profile.density)
      profile.density*=1-.47*(q.air.herd?.[0].gather??0)
    }
    const fullRose=profile?.key==='rose'&&q.s>155.61&&q.s<235.8
    if(fullRose&&!rose){rose=skyRose(u);scene.add(rose)}
    if(rose)rose.visible=fullRose
    const takeoff=profile?.key==='paper'&&q.s>paperStart&&q.s<paperEnd
    if(takeoff&&!gliders){gliders=paperLeaders(u);scene.add(gliders)}
    if(gliders?.visible&&!takeoff)for(const v of wings)v.set(0,0,0,0)
    if(gliders)gliders.visible=takeoff
    if(takeoff)gliders.userData.pose(q.s)
    const crystal=profile?.key==='diamond'?prismCue(q.s):null
    if(crystal&&!stone){stone=skyPrism(u);scene.add(stone)}
    if(stone)stone.visible=!!crystal
    if(crystal){
      const {age,shine,lock,form,split}=crystal
      prism.set(age,shine*profile.density,lock,profile.signal)
      stone.material.uniforms.phase.value.set(form,split)
      // Reserve the centre for the assembled facets. The loose foil is
      // still visible on either side, then returns with the outward wave.
      profile.density*=1-.51*lock
    }else prism.set(0,0,0,0)
    if(profile&&!field){field=airborne(u);scene.add(field)}
    if(burst&&!fire){fire=skyFire(u);scene.add(fire)}
    if(field)field.visible=!!profile
    if(fire)fire.visible=!!burst
    if(profile)field.userData.set(profile)
    const dye=u.skyStage.value
    dye.set(0,0,0,0)
    if(profile){
      const a=field.material.uniforms.low.value,b=field.material.uniforms.high.value
      dye.set(a.r+.12*b.r,a.g+.12*b.g,a.b+.12*b.b,.81*profile.density)
    }
    if(fireOn.value&&!burst)for(const point of shellPoint.value)point.w=0
    fireOn.value=0
    eaveClock.value.set(0,0,0,0)
    if(burst){
      fire.userData.set(burst)
      const light=fire.material.uniforms.dye.value
      let flash=0
      for(const at of burst.bursts)if(at<=burst.age)flash=Math.max(flash,Math.exp((at-burst.age)*2.85))
      const blend=flash*burst.strength
      dye.x+=blend*light.r;dye.y+=blend*light.g;dye.z+=blend*light.b
      dye.w=Math.max(dye.w,blend)
    }
    return {profile:profile?.key??null,shell:burst?.shape??0}
  }
}
