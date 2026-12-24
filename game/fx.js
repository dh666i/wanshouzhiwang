import * as T from './lib/three.module.min.js'
import {diamondFilm,diamondNoise} from './diamond-film.js'
import {preludeGLSL,preludeFloor} from './diamond-light.js'
import {diamondRepair} from './diamond-shot.js'
import {recapFilm} from './recap.js'
import {programmeFilm} from './programme-film.js'
import {chapterFilm} from './chapter-film.js'
import {athenaFilm} from './athena-film.js'
import {cageFilm} from './cage-film.js'
import {cityLight} from './luo-film.js'
import {restoreFrontLight} from './scrim.js'
import {yiwaiPalette,yiwaiWall} from './yiwai.js'
import {tianwaiWall} from './tianwai-wall.js'
import {fanMotion} from './audience.js'
import {standPattern} from './stand-patterns.js'
import {surfaceMotif} from './stage-motifs.js'
import {airUniforms,airDeck,airStands} from './weather-light.js'
import {scoreUniforms,standScore,floorScore} from './score-light.js'
import {deck,apron,gridY,flipPanel,ribbonHeight,support,monitors,pit,tower} from './layout.js'
const vert=`varying vec2 st;
void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`
const head=`varying vec2 st;uniform sampler2D src;uniform vec2 stepUV;`
const blur=head+`
uniform float cut;
// A single overexposed pixel should not bloom across an entire seating block.
vec3 get(vec2 p){
  vec4 s=texture2D(src,p);
  vec3 c=clamp(s.rgb,vec3(0.),vec3(12.));
  float m=max(max(c.r,c.b),c.g);
  // An illuminated wall has a much lower peak luminance than an actual
  // lamp aimed into the lens. Preserve glints on top of the display.
  if(cut>0.){
    float lamp=max(smoothstep(.06,.92,s.a),smoothstep(1.65,4.8,m));
    c*=mix(.14,1.,lamp);
  }
  return c*smoothstep(cut*.18,cut+.001,m);
}
void main(){
  vec3 c=get(st)*.24;
  c+=.29*(get(st+stepUV*1.37)+get(st-stepUV*1.37));
  c+=.09*(get(st+stepUV*3.25)+get(st-stepUV*3.25));
  gl_FragColor=vec4(c,1.);
}`
const compose=head+`
uniform sampler2D bloom1;
uniform sampler2D bloom2;
uniform sampler2D bloom3;
uniform float exposure;
uniform vec4 response;
#ifdef PHOTO_DEPTH
uniform sampler2D focusMap;
uniform vec2 clipPlanes;
uniform float focusM,iris,frameHeight,mm,autoMix,blurMix;
float metres(vec2 p){
  // The depth and colour targets both have one level. Sample it
  // explicitly because in-focus pixels skip the aperture loop.
  float z=textureLod(focusMap,p,0.).r;
  return (clipPlanes.x*clipPlanes.y)/mix(clipPlanes.y,clipPlanes.x,z);
}
vec4 defocus(vec4 sharp){
  // Distances are measured along the optical axis. The thin-lens circle
  // of confusion uses a 20.25 mm gate. Fade through sub-pixel radii and
  // cap very near foreground blur to keep highlights stable on a pan.
  float focus=focusM;
  if(focusM<=0.)focus=metres(vec2(.5));
  else if(autoMix>0.)focus=1./mix(1./focusM,1./metres(vec2(.5)),autoMix);
  float depth=metres(st);
  float radius=mm*mm*frameHeight/(40.5*iris*max(5.,focus*1000.-mm));
  float coc=radius*abs(1.-focus/depth);
  if(coc<.42)return sharp;
  float spread=min(coc,frameHeight*.009);
  vec3 sum=clamp(sharp.rgb,vec3(0.),vec3(32.));
  float weight=1.;
  vec2 spoke=vec2(1.,0.);
  for(int i=0;i<16;i++){
    float r=sqrt((float(i)+.5)/16.)*spread;
    vec2 uv=st+spoke*r*stepUV;
    float neighbour=metres(uv);
    // Keep sharp foreground silhouettes from bleeding into distant
    // lights. Accept defocused points on the same side of the plane.
    float samePlane=1.-smoothstep(.012,.075,abs(neighbour-depth)/max(.1,depth));
    float disc=radius*abs(1.-focus/neighbour);
    float w=max(samePlane,smoothstep(.32*r,r+.5,disc));
    sum+=clamp(textureLod(src,uv,0.).rgb,vec3(0.),vec3(32.))*w;
    weight+=w;
    spoke=mat2(-.737369,.67549,-.67549,-.737369)*spoke;
  }
  return vec4(mix(sharp.rgb,sum/weight,blurMix*smoothstep(.42,1.4,coc)),sharp.a);
}
#endif
float rand(vec2 p){return fract(52.982*fract(dot(p,vec2(0.06711056,0.00583715))));}
vec3 tone(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
  vec2 v=st-.5;
  vec4 raw=texture2D(src,st);
  #ifdef PHOTO_DEPTH
  raw=defocus(raw);
  #endif
  // Beyond 32 the film response already saturates. Keep the rational
  // curve finite even where many independent additive passes coincide.
  vec3 c=clamp(raw.rgb,vec3(0.),vec3(32.));
  float wall=1.-smoothstep(.02,.92,raw.a);
  vec3 halo=texture2D(bloom1,st).rgb*.31+texture2D(bloom2,st).rgb*.42+texture2D(bloom3,st).rgb*.53;
  // The LED mesh encodes transmittance in alpha. Keep a readable black
  // level over recorded pictures, even through a high-output rear fan.
  float peak=max(max(halo.r,halo.g),halo.b);
  float adapt=1./(1.+response.y*.11+.14*response.x*min(2.,peak));
  // Preserve the colour of overlapping plumes and the dark gaps in the
  // opening fan without changing LED exposure.
  float shoulder=response.w*(1.-wall*.91);
  halo*=1./(1.+shoulder*.59*peak);
  c+=halo*mix(1.+.17*response.x,.49,wall)*(1.-.58*response.z);
  c*=mix(adapt,1.,wall*.82);
  c/=1.+shoulder*.31*max(0.,max(c.r,max(c.g,c.b))-.59);
  c*=exposure*(1.08-.97*dot(v,v));
  float luminance=dot(c,vec3(.2126,.7152,.0722));
  c/=1.+response.z*(.18+1.36*luminance);
  c=tone(c);
  c=pow(c,vec3(.45455));
  c+=vec3(.007,.009,.016)+(rand(gl_FragCoord.xy)-.5)*mix(.014,.005,wall);
  gl_FragColor=vec4(c,1.);
}`
// Half-float lighting buffer, three scales of optical scatter and a film response curve.
export function optics(renderer) {
  // Normal viewing resolves only colour. Enable a sampled depth/stencil
  // attachment on demand and retain the curtain's stencil operations.
  const buffer=(depthBuffer=false)=>new T.WebGLRenderTarget(8,8,{
    type:renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')?T.HalfFloatType:T.UnsignedByteType,depthBuffer,stencilBuffer:depthBuffer,
    resolveDepthBuffer:false,resolveStencilBuffer:false
  })
  const main=buffer(true),glow=Array.from({length:3},()=>[buffer(),buffer()])
  const u={src:{value:null},stepUV:{value:new T.Vector2()},cut:{value:0},exposure:{value:1},response:{value:new T.Vector4()}}
  Object.assign(u,{focusMap:{value:null},focusM:{value:0},clipPlanes:{value:new T.Vector2()},
    iris:{value:0},mm:{value:0},frameHeight:{value:0},autoMix:{value:0},blurMix:{value:1}})
  glow.forEach(([a,b],i)=>{u['bloom'+(i+1)]={value:b.texture}})
  const pass=fragmentShader=>new T.ShaderMaterial({vertexShader:vert,fragmentShader,uniforms:u,depthTest:false,depthWrite:false})
  const filter=pass(blur),final=pass(compose)
  let photo=null
  function depthMode(on){
    if(on===!!main.depthTexture)return
    main.dispose()
    main.resolveDepthBuffer=on
    const depth=on?new T.DepthTexture(main.width,main.height,T.UnsignedInt248Type):null
    if(depth)depth.format=T.DepthStencilFormat
    main.depthTexture=u.focusMap.value=depth
    if(on&&!photo){
      photo=pass(compose)
      photo.defines={PHOTO_DEPTH:1}
    }
  }
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),filter),cam=new T.Camera()
  quad.frustumCulled=false
  function draw(target,source,dx,dy){
    u.src.value=source.texture
    u.stepUV.value.set(dx,dy)
    renderer.setRenderTarget(target)
    renderer.render(quad,cam)
  }
  return {
    size(w,h,quality){
      main.samples=quality>=1&&w<=2800?4:0
      main.setSize(w,h)
      glow.forEach((pair,i)=>pair.forEach(b=>b.setSize(Math.ceil(w/[3,8,22][i]),Math.ceil(h/[3,8,22][i]))))
    },
    render(scene,camera,settings,plan){
      u.response.value.set(plan?.glow??0,plan?.release??0,plan?.soft?1:0,plan?.highlights??0)
      const depth=!!settings?.iris
      depthMode(depth)
      u.exposure.value=2**(settings?.ev??0)
      if(depth){
        u.clipPlanes.value.set(camera.near,camera.far)
        u.focusM.value=settings.focus
        u.autoMix.value=settings.autoMix??0
        u.blurMix.value=settings.blurMix??1
        u.iris.value=settings.iris
        u.mm.value=10.125/Math.tan(camera.fov*Math.PI/360)
        u.frameHeight.value=main.height
      }
      renderer.setRenderTarget(main)
      renderer.render(scene,camera)
      quad.material=filter
      let prev=main
      for(const [a,b] of glow){
        u.cut.value=prev===main?.86:0
        draw(a,prev,1/a.width,0)
        u.cut.value=0
        draw(b,a,0,1/b.height)
        prev=b
      }
      quad.material=depth?photo:final
      draw(null,main,1/main.width,1/main.height)
    }
  }
}

export function particles(world,u,lights,kind){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(lights.flatMap(p=>p.slice(0,3)),3))
  geo.setAttribute('info',new T.Float32BufferAttribute(lights.flatMap(p=>p.slice(3,6)),3))
  const mat=new T.ShaderMaterial({
    vertexShader:`uniform float t, pixel, burst, house, level,opening,panelMoment,houseUp,number;uniform vec4 react;uniform vec3 tone1,tone2;uniform vec4 zones,pinkLight,pinkStage;
    uniform vec4 bank;
    ${preludeGLSL}
    uniform vec4 pinkSources;
    uniform vec2 pinkEcho;
    ${scoreUniforms}
    ${airUniforms}
    uniform vec3 bowlTint;
    uniform vec4 yiLight,yiTime,twCue,twLight,liveCue;
    uniform vec4 overture,openBeat,openRail,openDrum;
    uniform vec4 cageBeat,cageRig;
    uniform vec4 athenaBeat,athenaMotion,athenaSky;
    uniform float openAge;
    ${yiwaiPalette}
    attribute vec3 info;varying vec3 color;
    ${fanMotion}
    ${standPattern}
    uniform vec4 showBeat,showMix,showDrive;
    void main(){
      vec3 p=position;
      float phase=info.z*63.;
      float bright=info.y;
      float sz=info.x;
      vec3 hue=mix(tone1,tone2,info.z);
      #ifdef PEOPLE
        float wave=sin(atan(p.x,p.z)*8.+t*2.+length(p.xz)*.21);
        float power=dot(zones,vec4(float(p.x < -30.),float(p.x>=-30.&&p.x<0.),float(p.x>=0.&&p.x<30.),float(p.x>=30.)));
        p+=sway(p,info.z,t);
        float phone=step(.78,info.z);
        bright*=.45+.21*sin(t*(2.+info.z)+phase)+.31*wave+.7*power+burst*1.7;
        bright*=house*(.91+.35*react.z+react.w*.34);bright+=phone*7.*pow(max(0.,cos(phase*22.+t*.63)),170.);
        hue=mix(bowlTint,vec3(.64,.78,1.),phone*.98);
        hue=mix(hue,vec3(1.,.97,.8),power);
        hue=mix(hue,vec3(1.,.852,.689),opening*.87);
        bright*=1.-.84*houseUp;
        sz*=.92+.17*wave+.28*power;
        if(number==10.){
          vec2 radial=position.xz/vec2(94.,65.);
          float beat=athenaBeat.x-.079*length(position.xz-athenaMotion.xy)-position.y*.073;
          float ring=pow(.5+.5*cos(beat*1.571),6.);
          float wave=pow(.5+.5*cos(4.*atan(radial.x,radial.y)+athenaBeat.x*.7854),4.);
          float spill=athenaMotion.z*ring+athenaMotion.w*wave*athenaBeat.y;
          hue=mix(hue,vec3(.79,.9,1.),min(.85,spill*(.51-.35*liveCue.x)+liveCue.w*.52));
          bright+=info.y*house*(1.37*spill+.56*wave*athenaBeat.z);
          sz*=1.+.29*spill;
        }
        if(number==12.){
          float metres=length(max(abs(position.xz)-vec2(46.,26.),vec2(0.)));
          float rise=max(0.,position.y);
          float delay=cageBeat.w-mix(.015*metres+.011*rise,.21+.006*metres+.007*rise,cageRig.w);
          float shock=exp(-delay*delay*mix(66.,137.,cageRig.w));
          float ripple=cos(atan(position.x*.011,position.z*.016)*4.-cageBeat.x*1.571);
          float spark=pow(.5+.5*ripple,5.)*cageRig.w;
          hue=mix(hue,vec3(1.,.008,.004),.73*liveCue.x);
          hue=mix(hue,vec3(.69,.86,1.),max(shock,spark*cageBeat.y));
          bright+=info.y*(shock*(.46+liveCue.x*1.25)+house*spark*(.83+1.46*cageBeat.y));
          sz*=1.+.31*shock*cageRig.w;
        }
        if(number==0.&&opening>.5){
          // Measure from the edge of the rectangular apron. The wave thus
          // leaves all four edges together and climbs the two seating tiers.
          float distanceToLip=length(max(abs(position.xz)-vec2(46.,26.),vec2(0.)));
          float delay=openBeat.w-.0148*distanceToLip-.013*max(0.,position.y);
          float front=exp(-delay*delay*32.)+.26*exp(-pow(abs(delay-.39)*6.,2.));
          float orbit=cos(atan(position.x/94.,position.z/64.)*4.-openBeat.x*.7854-.079*position.y);
          float lane=pow(.5+.5*orbit,8.)*overture.y;
          float energy=front*(.33+.74*liveCue.y+.42*liveCue.x+.71*openRail.w);
          float echo=openAge-.0046*distanceToLip-.004*max(0.,position.y);
          float arc=pow(.5+.5*orbit,2.)*exp(-echo*echo*131.);
          energy+=arc*(.97*overture.y+.81*liveCue.x)+openDrum.x*.31;
          // A low wave from all four aprons, with a second, narrower rim
          // overtaking the first as it crests the upper seating tier.
          float surge=exp(-delay*delay*146.)+.48*exp(-pow(abs(delay-.17)*16.,2.));
          float waveGain=surge*min(1.,overture.y+overture.z+openRail.w+overture.w+liveCue.x);
          vec3 edge=mix(vec3(.58,.78,1.),vec3(1.,.74,.28),max(openRail.w,overture.x));
          edge=mix(edge,vec3(1.,.038,.006),liveCue.x*.77);
          edge=mix(edge,vec3(1.,.71,.18),overture.w*(1.-liveCue.y));
          energy+=waveGain;
          hue=mix(bowlTint,edge,clamp(energy+lane*.88,0.,1.));
          hue=mix(hue,vec3(.8,.9,1.),phone*.65);
          bright+=house*info.y*(2.7*energy+1.63*lane+.28*overture.z)*(.76+.24*wave);
          bright+=min(1.,house*5.)*info.y*waveGain*1.49;
          sz*=1.+.39*energy+.24*lane+.25*waveGain;
        }
        if(bank.y>0.){
          float radial=length(p.xz);
          float sweep=bank.x-max(.0,radial-29.)*.0031-.0045*max(p.y,.0);
          float crest=smoothstep(.0,.07,sweep)*exp(-max(.0,sweep)*3.);
          float arc=smoothstep(.06,.94,cos(atan(p.x,p.z)*2.+bank.w*1.57+.011*radial));
          float ribbon=crest*bank.y*(.24+.76*arc)*(1.-phone);
          hue=mix(hue,tone2,ribbon*.81);
          bright+=house*ribbon*(.76+.43*info.z);
          sz*=1.+ribbon*.37;
        }
        ${standScore}
        ${airStands}
        if(houseRun.w>.001){
          float band=localEcho(position,info.z)*(1.-phone);
          vec3 crest=mix(houseDye,vec3(1.),.22*band);
          hue=mix(hue,crest,band*.95);
          bright+=1.66*house*band*info.y;
          sz*=1.+.33*band;
        }
        if(number==11.||number==33.){
          // Overlapping sprites from a raking angle must still read as
          // individual seat lights against the phoenix or the gold wave.
          float nearTier=1.-smoothstep(46.,118.,distance(cameraPosition,p));
          float crest=smoothstep(1.1,3.6,bright);
          float trim=nearTier*crest*(1.-phone);
          sz*=1.-.29*trim;
          bright/=1.+.21*max(0.,bright-1.1)*nearTier;
        }
        if(sealBlocks>0.){
          hue=blockLamp(position,hue,phone);
          bright=mix(bright,info.y*(.42+.29*info.z+.11*wave)*house*(1.-phone*.77),sealBlocks);
        }
        if(number==31.){
          float delay=yiTime.x-.0085*length(p.xz)-p.y*.009;
          float scatter=exp(-delay*delay*3.);
          float pass=.5+.5*cos(atan(p.x,p.z)*8.+p.y*.13-yiCue.x*1.570796);
          vec3 flags=festival(floor(atan(p.x,p.z)*3.82)+floor(yiCue.x*.5));
          hue=mix(hue,flags,yiLight.x*(.27+.52*pass)*(1.-phone));
          hue=mix(hue,vec3(1.,.91,.77),scatter*.84);
          float stand=smoothstep(2.,14.,p.y);
          bright+=house*(.35+info.z)*(scatter*1.75+yiTime.y*pass*pass*.61+.53*stand);
          sz*=1.+.21*scatter+.18*stand;
        }
        if(twLight.w>.5){
          float bearing=atan(p.x,p.z);
          float sweep=pow(.5+.5*cos(6.*bearing-twCue.y*1.57+.067*p.y),8.);
          float glint=liveCue.w+.61*twLight.z+twLight.x*(.61*sweep+.22*twCue.z);
          bright=.63*bright+house*glint*(.32+.46*info.z);
          hue=mix(hue,vec3(.96,.92,.82),min(.83,glint));
        }
        if(number==17.){
          hue=mix(vec3(.98,.068,.017),vec3(1.,.38,.16),info.z);
          bright*=(1.-pinkLight.w*.96)*(.51+.24*wave+.81*pinkLight.y)*level;
          float age=pinkStage.z;
          float wavefront=age-.018*length(p.xz)-.019*p.y;
          float pop=exp(-wavefront*wavefront*4.);
          float follow=.5+.5*cos(8.*atan(p.x,p.z)-age*2.16-p.y*.07);
          float carry=smoothstep(.0,.6,age)*(1.-smoothstep(14.,20.,age));
          hue=mix(hue,vec3(1.,.038,.097),.8*carry);
          hue=mix(hue,vec3(1.,.77,.51),pop*.76);
          bright+=house*(.33+.87*info.z)*(.24*carry*follow*follow+1.1*pop);
          sz*=1.+.29*pop+.12*carry;
          if(pinkSweep.w>0.){
            // The reflected band follows the lamp over the curved corners.
            // Each attack travels from the lip to the back of the stands.
            vec2 dir=p.xz/max(.01,length(p.xz));
            float roof=abs(dot(dir,normalize(pinkSources.xy)));
            float low=abs(dot(dir,normalize(pinkSources.zw)));
            float tier=smoothstep(1.,21.,p.y);
            float track=mix(smoothstep(.89,1.,low)*(.2+pinkArc.x),
              smoothstep(.89,1.,roof)*(1.-.49*pinkArc.x),tier);
            float lead=.014*length(max(abs(p.xz)-vec2(46.,26.),vec2(0.)))+.014*max(0.,p.y);
            float dt=pinkEcho.x-lead;
            float returnLight=exp(-dt*dt*25.)*pinkEcho.y;
            float crest=.91*track*pinkSweep.z*(1.-pinkArc.y)+.51*pinkAir.z+returnLight;
            vec3 spill=roseTint(tier,.05+.12*info.z+.26*track+.54*returnLight);
            hue=mix(hue,mix(spill,vec3(.75,.86,1.),phone),pinkSweep.w);
            bright+=pinkSweep.w*house*level*(.36+info.z)*crest*(1.-.8*phone);
            sz*=1.+pinkSweep.w*.22*crest;
          }
        }
        lightSeats(position,house*info.y,hue,bright,sz);
        bright=mix(bright,min(bright,1.8+.6*info.y)*.69,showMix.w);
      #endif
      #ifdef DUST
        p.y=mod(p.y+t*(.45+info.z),45.);
        p.x+=cos(phase+t*.76)*2.;
        bright*=(.48+.38*sin(phase+t))*(1.-opening*.96);
        if(number==17.)bright*=.083*level;
      #endif
      #ifdef FIXTURES
        float canopy=step(${(gridY+1.1).toFixed(3)},p.y)*step(2.7,sz)*step(p.y,${(gridY+1.9).toFixed(3)});
        bright*=1.-.83*panelMoment*(1.-canopy);
        bright*=(.76+.12*cos(t*2.4+phase)+burst*.5+react.w*.26)*level;
        bright*=1.-.76*cageRig.w;
        bright*=mix(1.,.036+canopy*(1.-.88*smoothstep(80.,97.,t))*3.,opening);
        hue=mix(hue,vec3(1.,.84,.67),.8*opening);
        sz+=1.1*canopy*opening;
        if(number==0.&&opening>.5){
          hue=mix(bowlTint,tone2,.38+.62*canopy);
          bright+=info.y*(canopy*liveCue.z+step(p.y,5.)*openRail.y)*.65;
        }
        if(number==31.){
          float stripe=floor((p.x+p.z)*.38-yiCue.x);
          hue=mix(vec3(1.,.62,.196),festival(stripe),yiLight.x);
          hue=mix(hue,vec3(.78,.9,1.),yiLight.y);
          bright*=yiLight.z*(.62+.58*yiTime.y+yiLight.y);
        }
        if(number==32.||number==5.){
          float outLight=step(2.74,sz)*step(p.y,5.);
          hue=mix(hue,number==32.?vec3(.62,.77,1.):vec3(1.,.61,.25),outLight*panelMoment);
          bright*=1.+8.*outLight*panelMoment;
        }
        if(twLight.w>.5){
          float low=step(2.74,sz)*step(p.y,5.);
          hue=mix(vec3(.77,.88,1.),vec3(1.,.93,.79),canopy*twLight.x);
          bright*=.11+.48*canopy*liveCue.z+.36*low*(twLight.x+liveCue.y+twCue.w);
        }
        if(number==17.){
          float edge=max(canopy,step(2.74,sz)*step(p.y,5.));
          hue=vec3(1.,.54,.39);
          bright*=.12+.36*pinkLight.x;
          bright+=edge*(pinkLight.z*4.5+pinkLight.y*1.8);
          if(pinkSweep.w>0.){
            vec2 source=mix(pinkSources.zw,pinkSources.xy,canopy);
            float d=min(length(p.xz-source),length(p.xz+source));
            float spill=(1.-smoothstep(1.,21.,d))*pinkSweep.z*(1.-pinkArc.y);
            hue=mix(hue,roseTint(canopy,.12+.51*spill+.6*pinkAir.z),pinkSweep.w);
            bright*=mix(1.,.17+1.42*spill+.67*pinkAir.z,pinkSweep.w);
          }
        }
        if(houseRun.w>.001&&houseRun.y<10.){
          float echo=localEcho(position,.24)*max(canopy,step(p.y,5.));
          hue=mix(hue,houseDye,echo*.86);
          bright*=1.+.98*echo;
          sz*=1.+echo*.12;
        }
        bright=mix(bright,bright*.15+canopy*2.9+step(2.9,sz)*step(p.y,5.)*1.5,houseUp);
        hue=mix(hue,vec3(.62,.79,1.),houseUp);
        float chime=showDrive.x*showBeat.z*canopy*pow(.5+.5*sin(phase+seatRun.y*3.),4.);
        bright+=3.3*chime*level;
        hue=mix(hue,showTint,chime*.65);
        bright*=1.-.52*showMix.w;
      #endif
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;
      float apparent=sz*pixel*projectionMatrix[1][1]*.5/max(.3,-mv.z);
      #ifdef PEOPLE
        // Nearby phone lights should stay small enough to see past.
        apparent=min(apparent,pixel*.034);
        bright*=smoothstep(1.,4.5,-mv.z);
      #endif
      gl_PointSize=clamp(apparent,1.65,190.);
      color=hue*max(.0,bright)*clamp(apparent/1.65,.25,1.);
    }`,
    fragmentShader:`varying vec3 color;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      float d=length(p);
      #ifdef FIXTURES
        float k=exp(-d*9.)+.19*exp(-d*4.)+.16*exp(-abs(p.y)*65.-abs(p.x)*2.);
      #else
        float k=exp(-d*d*6.)*(1.-smoothstep(.4,1.,d));
      #endif
      gl_FragColor=vec4(color*k,1.);
    }`,defines:{[kind]:1},transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:u
  })
  const obj=new T.Points(geo,mat)
  obj.frustumCulled=false
  restoreFrontLight(obj)
  world.add(obj)
}

export function leds(u,kind){
  return new T.ShaderMaterial({uniforms:u,defines:{[kind]:1},side:T.DoubleSide,
    vertexShader:`varying vec2 st;
      #ifdef DECK
        varying vec2 floorXY;
      #endif
      #if defined(FLOOR) || defined(DECK)
        varying vec3 surfacePoint;
      #endif
      void main(){
        st=uv;
        #if defined(FLOOR) || defined(DECK)
          surfacePoint=(modelMatrix*vec4(position,1.)).xyz;
        #endif
        #ifdef DECK
          floorXY=(modelMatrix*vec4(position,1.)).xz*vec2(1.,-1.);
        #endif
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      #ifdef DECK
        varying vec2 floorXY;
      #endif
      #ifdef RETURN_FACE
        uniform float floorBlend;
      #endif
      uniform vec2 yiWall;
      uniform vec4 liveCue,twLight,twCue;
      uniform vec4 athenaBeat,athenaSky,athenaCut,athenaMotion;
      uniform vec4 cageState,cageBeat,cageRig,cageInner,cageOuter,cageRhythm;
      uniform vec4 overture,openBeat,openRail,openDrum;
      uniform float openAge;
      vec2 planeUV(vec2 uv,vec4 rect,vec2 key){
        float x=uv.x/mix(key.y,1.,uv.x);
        return rect.xy+vec2(x*rect.z,x*key.x+uv.y*rect.w*mix(1.,key.y,x));
      }
      #if defined(FLOOR) || defined(DECK)
        varying vec3 surfacePoint;
        uniform vec2 wallLimits;
        uniform float folded;
        // Reflected rays meet the active LED bays, including their gap.
        // Read the same decoded texture as the wall. No proxy atlas and
        // no mip reads from non-mipmapped HTMLVideoElement textures.
        uniform sampler2D wallPicture;
        uniform float wallReady,wallGap,wallCued;
        uniform vec4 wallRegion,wallMapUV,wallLower;
        uniform vec2 wallKey,wallSlope;
        vec3 ledScatter(vec2 uv,vec2 d){
          vec4 rect=wallRegion;
          vec2 key=wallKey;
          if(wallMapUV.x>1.5){
            if(uv.y<.5){rect=wallLower;key=wallSlope;uv.y*=2.;}
            else uv.y=2.*uv.y-1.;
          }
          uv.x=(uv.x-.5)/wallMapUV.z+.5;
          if(abs(uv.x-.5)>.5)return vec3(0.);
          vec2 edge=d*1.35;
          uv=planeUV(clamp(uv,edge,1.-edge),rect,key);
          d*=rect.zw;
          vec3 a=texture2D(wallPicture,uv+d).rgb;
          vec3 b=texture2D(wallPicture,uv-d).rgb;
          vec3 c=texture2D(wallPicture,uv+vec2(-d.x,d.y)).rgb;
          vec3 e=texture2D(wallPicture,uv+vec2(d.x,-d.y)).rgb;
          if(wallCued>.5){
            vec4 weights=mix(vec4(yiWall.y),vec4(yiWall.x),
              step(vec4(.5),uv.y+vec4(d.y,-d.y,d.y,-d.y)));
            return .25*(a*a*weights.x+b*b*weights.y+c*c*weights.z+e*e*weights.w);
          }
          return .25*(a*a+b*b+c*c+e*e);
        }
        vec3 spillFromWall(float grain){
          vec3 ray=normalize(surfacePoint-cameraPosition);
          ray.y=-ray.y;
          vec2 walls=vec2(${deck.width/2+flipPanel.thickness},${deck.depth/2+flipPanel.thickness});
          vec2 stepTo=(sign(ray.xz)*walls-surfacePoint.xz)/(sign(ray.xz+1.e-7)*max(abs(ray.xz),vec2(.0001)));
          vec2 outside=step(walls,abs(surfacePoint.xz));
          vec2 nearTo=(sign(surfacePoint.xz)*walls-surfacePoint.xz)/(sign(ray.xz+1.e-7)*max(abs(ray.xz),vec2(.0001)));
          vec2 distanceAlong=mix(stepTo,nearTo,outside);
          bool end=outside.x+outside.y>.5?distanceAlong.x>distanceAlong.y:distanceAlong.x<distanceAlong.y;
          if(outside.x!=outside.y)end=outside.x>.5;
          float dist=end?distanceAlong.x:distanceAlong.y;
          vec3 hit=surfacePoint+ray*dist;
          float offset=end?-hit.z*sign(hit.x):hit.x*sign(hit.z);
          float x=.5+offset/${deck.width.toFixed(1)};
          float mid=.5*(wallLimits.x+wallLimits.y);
          float halfGap=wallGap*.5;
          float side=sign(hit.y-mid);
          float gapMask=wallGap<.001?1.:smoothstep(halfGap,halfGap+.24,abs(hit.y-mid));
          float y=.5+(hit.y-mid-side*halfGap)/max(.1,wallLimits.y-wallLimits.x-wallGap);
          float edge=1.-smoothstep(-1.,1.2,abs(offset)-(end?walls.y:walls.x));
          float valid=step(.0,dist)*edge*step(.0,ray.y);
          float spec=valid*gapMask*smoothstep(-.08,.12,y)*(1.-smoothstep(.9,1.1,y));
          vec3 image=ledScatter(vec2(x,y+.054*(grain-.5)),vec2(.005,.018));
          float nearest=min(abs(abs(surfacePoint.x)-walls.x),abs(abs(surfacePoint.z)-walls.y));
          vec3 bounce=ledScatter(vec2(.5+surfacePoint.x/75.,.44),vec2(.016,.13));
          return .146*spec*image*(.61+grain)+.055*bounce*exp(-.1*nearest);
        }
      #endif
      uniform float t,media,number,houseUp,look,burst,lift,level,aim,opening,scrim,art,panelMoment;uniform vec4 react;
      uniform sampler2D monitor,arches;
      uniform float relay,hold,flare,wash,costumeShot;
      uniform vec4 yiLight,yiTime;
      ${yiwaiPalette}
      uniform sampler2D bill;
      #ifdef SIDE
        uniform float portraitInk,portraitGain,portraitSide,towerScreens;
        uniform vec2 localSeams;
        uniform sampler2D sealMap;
        uniform float sealInk;
      #endif
      #ifdef RIBBON
        // Centre, half-width, lower edge and left border of the two arrays
        // on measured audience views. Zero for other edits or manual files.
        uniform vec4 localRig;
      #endif
      #if defined(RIBBON) || defined(FLIP)
        uniform float shortFace,sealDark,mainScreens,meshPass;
        float cageTransmission(vec2 uv){
          if(meshPass<=0.)return 0.;
          #ifdef FLIP
            const float height=${flipPanel.height.toFixed(2)};
          #else
            const float height=${ribbonHeight.toFixed(2)};
          #endif
          vec2 pitch=uv*vec2(mix(64.,32.,shortFace),height);
          vec2 dist=abs(fract(pitch+.5)-.5);
          vec2 aa=min(fwidth(pitch),vec2(.44));
          vec2 holes=smoothstep(vec2(.017),.045+aa,dist);
          holes=mix(holes,vec2(.88),smoothstep(.18,.43,aa));
          return meshPass*holes.x*holes.y*(1.-sealDark);
        }
      #endif
      uniform sampler2D wallMap,forest,stars,lettering;uniform vec3 target;uniform sampler2D ruins,pattern,mist;
      uniform vec3 tone1,tone2;varying vec2 st;
      uniform vec4 pinkLight,pinkStage,pinkDance;
      ${cityLight}
      #if defined(RIBBON) || defined(FLIP) || defined(SIDE)
        ${programmeFilm}
      #elif defined(DECK) || defined(FLOOR)
        ${surfaceMotif}
        uniform vec4 houseRun;
        ${preludeGLSL}
        ${preludeFloor}
        uniform vec4 score;
        ${scoreUniforms}
        ${airUniforms}
      #endif
      #ifndef FASCIA
        uniform sampler2D localFeed;
        uniform float localActive,localCrop,localCamera,localCued;
        uniform vec4 localRect;
        uniform vec2 localKeystone;
        uniform vec4 localMap,localLower;
        uniform vec2 localSlope;
        #ifdef RIBBON
          ${tianwaiWall}
          ${diamondRepair}
        #endif
      #endif
      #if defined(RIBBON) || defined(FLIP) || defined(SIDE)
        // Cabinet joints are fixed to metres on the moving face, never to
        // the viewport. Integrate narrow gaps over the projected pixel.
        float modules(vec2 metres){
          vec2 cell=metres*2.;
          vec2 footprint=max(fwidth(cell),vec2(.0001));
          vec2 d=abs(fract(cell+.5)-.5);
          vec2 line=(1.-smoothstep(vec2(.0),footprint*.66+.013,d))*.013/(footprint*.66+.013);
          float shade=1.-.46*max(line.x,line.y);
          vec2 index=floor(cell);
          float variation=fract(52.982*fract(dot(index,vec2(.06711056,.00583715))));
          shade*=1.+(variation-.5)*.029*(1.-smoothstep(.18,.94,max(footprint.x,footprint.y)));
          // A diode grid is only resolved in a close, near-perpendicular view.
          vec2 dots=cell*48.;
          float visible=1.-smoothstep(.24,.65,48.*max(footprint.x,footprint.y));
          return shade*(1.-.28*visible*smoothstep(.31,.58,length(fract(dots)-.5)));
        }
      #endif
      #if defined(RIBBON) || defined(FLIP) || defined(SIDE)
        uniform sampler2D handMap;
        ${diamondNoise}
        ${athenaFilm}
        ${cageFilm}
      #endif
      #if defined(RIBBON) || defined(FLIP)
        ${diamondFilm}
        #ifdef RIBBON
          uniform float recap;
          ${recapFilm}
        #endif
        // A pixel footprint keeps narrow sweep lines and stars stable as
        // the camera turns. Each cell follows the song clock through seeks.
        float lineCoverage(float distanceToLine,float halfWidth,float footprint){
          float h=max(.00003,footprint*.5);
          return clamp((min(distanceToLine+h,halfWidth)-max(distanceToLine-h,-halfWidth))/(2.*h),0.,1.);
        }
        float pointField(vec2 coord,float lengthScale,float fraction){
          vec2 cell=floor(coord),p=fract(coord)-.5;
          float r=hashCell(cell);
          p-=(vec2(hashCell(cell+7.),hashCell(cell+91.))-.5)*.58;
          vec2 aa=fwidth(coord);
          vec2 size=vec2(.018,lengthScale)*(.45+.8*r);
          vec2 kernel=size+aa*.47;
          vec2 d=p/kernel;
          float k=(size.x*size.y)/(kernel.x*kernel.y);
          float energy=exp(-dot(d,d))*k;
          return energy*smoothstep(1.-fraction,1.,r)*(.77+.23*cos(t*1.4+r*114.));
        }
        ${chapterFilm}
        #ifdef RIBBON
          ${yiwaiWall}
        #endif
      #endif
      vec3 frost(vec2 uv){
        vec2 x=(uv-.5)*vec2(4.,1.);
        float g=texture2D(mist,x*.42+vec2(.012*t,0.)).r;
        vec2 p=x*1.42+vec2(g*.076);
        vec2 i=floor(p),f=fract(p);
        vec2 m=vec2(66.);
        for(int a=-1;a<=1;a++)for(int j=-1;j<=1;j++){
          vec2 b=vec2(float(a),float(j));
          vec2 h=fract(sin(vec2(dot(i+b,vec2(41.,139.)),dot(i+b,vec2(137.,109.))))*43758.23);
          vec2 r=b+h-f;
          float d=dot(r,r);
          m.y=min(max(d,m.x),m.y);m.x=min(d,m.x);
        }
        float gap=m.y-m.x;
        float crack=1.-smoothstep(.002,.021+min(.03,fwidth(gap)),gap);
        float flake=texture2D(stars,uv+g*.02).r;
        float branch=texture2D(stars,uv*vec2(.91,1.2)+vec2(.004*t,.01*g)).r;
        float capillary=exp(-abs(fract((gap+.027*g)*13.)-.5)*43.);
        float frostEdge=exp(-gap*9.)*(.06+.42*branch+.24*capillary)*smoothstep(.27,.67,flake);
        float ice=pow(g,3.)*(.41+.59*cos(x.x*4.+t*.16))*2.5;
        return mix(vec3(.28,.67,1.),vec3(1.,.78,.49),smoothstep(.25,.77,g))*(ice+.08*flake+crack*(1.28+flake)+.4*pow(flake,3.))+vec3(.52,.85,1.)*frostEdge;
      }
      vec3 water(vec2 v,float haze,float flame){
        vec2 p=v*vec2(1.,.37);
        float lamp=exp(-length((p-vec2(.18,.026))*vec2(1.,2.))*14.);
        float rays=texture2D(mist,p*vec2(7.,1.7)+vec2(t*.012,-t*.027)).r;
        float spray=texture2D(mist,p*vec2(21.,2.)+vec2(-t*.007,-t*.083)).r;
        float fog=pow(clamp(.5-v.y+.48*(rays-.46)+.29*(spray-.46),0.,1.),4.);
        float wisps=pow(rays*spray,2.6)*(.84+flame)*(1.-smoothstep(-.48,.48,v.y));
        return vec3(.29,.61,1.)*(.17*flame+wisps*3.6+.26*rays*rays)+vec3(.74,.88,1.)*(1.4*lamp+fog*(.9+haze));
      }
      void main(){
        vec2 v=st-.5;
        #ifndef FASCIA
          // Both the picture and the blackout between clips belong to the
          // video track. Bypass both to run the song's own LED programme.
          bool useVideo=true;
          #ifdef SIDE
            useVideo=towerScreens>.5;
          #elif defined(RIBBON) || defined(FLIP)
            useVideo=mainScreens>.5;
          #endif
          #ifdef FLIP
            if(!gl_FrontFacing){
              gl_FragColor=vec4(vec3(.0012),cageTransmission(st));
              return;
            }
          #endif
          if(useVideo&&localMap.x<-.5){
            float passLight=0.;
            #if defined(RIBBON) || defined(FLIP)
              passLight=cageTransmission(st);
            #endif
            gl_FragColor=vec4(vec3(.0012),passLight);
            return;
          }
          // A local clip already contains the complete programme for this
          // surface. Avoid superimposing the simulated feed or its lyrics.
          if(useVideo&&localActive>.5){
            vec2 pos=st;
            float mask=1.;
            #ifdef RIBBON
              mask=modules(st*vec2(mix(64.,32.,shortFace),${ribbonHeight.toFixed(2)}));
            #elif defined(FLIP)
              mask=modules(st*vec2(mix(64.,32.,shortFace),${flipPanel.height.toFixed(2)}));
            #elif defined(SIDE)
              mask=modules(st*vec2(${tower.width},${tower.height}));
            #elif defined(DECK)
              pos=.5+floorXY/vec2(${(deck.width+2*flipPanel.height).toFixed(1)},${(deck.depth+2*flipPanel.height).toFixed(1)});
              #ifdef RETURN_FACE
                mask=floorBlend;
              #endif
            #elif defined(FLOOR)
              pos=.5+st/vec2(${apron.width.toFixed(1)},${apron.depth.toFixed(1)});
            #endif
            if(localCrop>.5)pos.x=.25+.5*pos.x;
            vec4 rect=localRect;
            vec2 key=localKeystone;
            if(localMap.x>1.5){
              if(pos.y<.5){rect=localLower;key=localSlope;pos.y*=2.;}
              else pos.y=2.*pos.y-1.;
            }
            if(localMap.z<.999){
              pos.x=(pos.x-.5)/localMap.z+.5;
              if(abs(pos.x-.5)>.5){
                gl_FragColor=vec4(vec3(.0012),0.);
                return;
              }
            }
            vec2 panelUV=pos;
            pos=planeUV(pos,rect,key);
            // Stay within the physical LED row during area filtering and
            // sharpening, even at the moving inner edges of the two bays.
            vec2 lo=rect.xy,hi=lo+rect.zw;
            if(localMap.x>.5){
              float frac=(pos.x-lo.x)/rect.z;
              lo.y+=frac*key.x;
              hi.y=lo.y+rect.w*mix(1.,key.y,frac);
            }
            #ifdef RIBBON
              if(abs(localCued)>.5){
                float halfTexel=.5/float(textureSize(localFeed,0).y);
                if(st.y>.5)lo.y=.5;
                else hi.y=.5;
                pos.y=clamp(pos.y,lo.y+halfTexel,hi.y-halfTexel);
              }
            #endif
            vec3 picture=texture2D(localFeed,pos).rgb;
            #if defined(DECK) || defined(FLOOR)
              // Soften severe foreshortening and avoid doubling the
              // exposure of lights reflected in the camera image.
              if(localCamera>.5){
                vec2 delta=vec2(.005,.002);
                vec3 peers=texture2D(localFeed,pos+delta).rgb+texture2D(localFeed,pos-delta).rgb+
                  texture2D(localFeed,pos+vec2(-delta.x,delta.y)).rgb+
                  texture2D(localFeed,pos+vec2(delta.x,-delta.y)).rgb;
                picture=picture*.36+peers*.117;
              }
            #else
              // Dial down sharpening at distant seats. At close range
              // restrain overshoot on subtitles, flash frames and lasers.
              vec2 texel=1./vec2(textureSize(localFeed,0));
              lo+=.5*texel;
              hi-=.5*texel;
              vec2 footprintX=dFdx(pos),footprintY=dFdy(pos);
              vec2 span=(abs(footprintX)+abs(footprintY))/texel;
              float coverage=max(span.x,span.y);
              float detail=1.-smoothstep(.8,2.,coverage);
              if(coverage>2.&&localCamera<.5){
                // Decoder textures have no mip chain. Sample within a
                // projected pixel to tame distant LED and subtitle shimmer.
                vec2 x=footprintX*.242, y=footprintY*.242;
                vec3 area=.25*(texture2D(localFeed,clamp(pos+x+y,lo,hi)).rgb
                              +texture2D(localFeed,clamp(pos+x-y,lo,hi)).rgb
                              +texture2D(localFeed,clamp(pos-x+y,lo,hi)).rgb
                              +texture2D(localFeed,clamp(pos-x-y,lo,hi)).rgb);
                picture=mix(picture,area,.8*smoothstep(2.,4.,coverage));
              }else if(detail>.01){
                vec2 dx=vec2(texel.x,0.),dy=vec2(0.,texel.y);
                vec3 mean=.25*(texture2D(localFeed,pos+dx).rgb+texture2D(localFeed,pos-dx).rgb
                             +texture2D(localFeed,min(pos+dy,hi)).rgb+texture2D(localFeed,max(pos-dy,lo)).rgb);
                vec3 diff=picture-mean;
                float contrast=length(diff);
                float gain=mix(.51,.88,localCamera)*detail*(1.-smoothstep(.12,.43,contrast));
                picture=clamp(picture+gain*diff,0.,1.);
              }
            #endif
            #ifdef RIBBON
              if(localPendant.z>0.){
                mendDiamond(pos,picture);
              }else if(localRig.y>0.){
                vec2 uv=localMap.x>.5?vec2((pos.x-rect.x)/rect.z,panelUV.y):pos;
                float h=smoothstep(localRig.z-.019,localRig.z+.018,uv.y);
                // On the closer Ganzhou view the cable enters to the
                // left of the cabinet and curves outwards near the roof.
                float wire=localMap.x>.5?.009*smoothstep(.46,.94,uv.y):0.;
                float centre=localRig.x-wire;
                float d=(uv.x-centre)/(localRig.y+wire);
                if(h>0.&&abs(d)<1.){
                  float r=(localRig.y+wire)*rect.z;
                  float x=rect.x+centre*rect.z;
                  // Cross-fade the two sides in the same frame. Sample
                  // along the LED rows to preserve horizontal fine detail.
                  vec3 a=texture2D(localFeed,vec2(x-r,pos.y)).rgb;
                  vec3 b=texture2D(localFeed,vec2(x+r,pos.y)).rgb;
                  vec3 fill=mix(a,b,.5+.5*d);
                  picture=mix(picture,fill,h*(1.-smoothstep(.79,1.,abs(d))));
                }
                if(h>0.&&uv.x<localRig.w){
                  float u=localRig.w-uv.x;
                  vec3 edge=texture2D(localFeed,vec2(localRig.w+.13*u,pos.y)).rgb;
                  picture=mix(picture,edge,h*smoothstep(0.,.007,u));
                }
              }
              // The locked-off P33 shot includes the tower and its captions.
              // Elsewhere only fill near-black occlusions on mapped sources.
              if(localMap.x>.5&&twLight.w>.5&&media>=188.7&&media<274.5){
                mendTianwai(pos,picture);
              }else if(number==2.&&localMap.x>.5&&
                  ((media>=210.54&&media<224.88)||(media>=254.82&&media<261.78))){
                // The fixed speaker and camera pendant sit in front of
                // the cage. Borrow two adjacent bar spacings in the same
                // row of the original take, before rectification.
                float x=(pos.x-rect.x)/rect.z;
                float y=panelUV.y;
                float period=mix(23.,26.,smoothstep(212.4,215.5,media));
                float rig=(1.-smoothstep(.021,.033,abs(x-.13)))*
                  (1.-smoothstep(.49,.59,y));
                float hook=(1.-smoothstep(.011,.02,abs(x-.621)))*smoothstep(.84,.9,y);
                float weight=max(rig,hook);
                if(weight>.001){
                  float delta=period*(rig>hook?2.:-1.)/float(textureSize(localFeed,0).x);
                  float shift=delta*(key.x+rect.w*y*(key.y-1.))/rect.z;
                  vec3 fill=texture2D(localFeed,pos+vec2(delta,shift)).rgb;
                  picture=mix(picture,fill,weight);
                }
              }else if(localMap.y>.01){
                float x=(pos.x-rect.x)/rect.z;
                float d=x-localMap.y;
                float range=localMap.y>.5?.048:.026;
                if(abs(d)<range&&panelUV.y<.82){
                  vec3 left=texture2D(localFeed,vec2(rect.x+rect.z*(localMap.y-range),pos.y)).rgb;
                  vec3 right=texture2D(localFeed,vec2(rect.x+rect.z*(localMap.y+range),pos.y)).rgb;
                  vec3 fill=mix(left,right,.5+.5*d/range);
                  float w=(1.-smoothstep(.62,.96,abs(d)/range))*(1.-smoothstep(.06,.24,max(picture.r,max(picture.g,picture.b))));
                  picture=mix(picture,fill,w*(1.-smoothstep(.65,.82,panelUV.y)));
                }
              }
            #endif
            #ifdef SIDE
              // Cabinet gaps recorded on the joined wall are magnified
              // on a portrait crop. Only lift a thin dip between lit rows.
              if(localSeams.x+localSeams.y>0.){
                float row=(1.-pos.y)/texel.y-.5;
                float joint=row<345.?localSeams.x:localSeams.y;
                if(joint>0.&&abs(row-joint)<4.5){
                  vec2 dy=vec2(0.,3.85*texel.y);
                  vec3 a=texture2D(localFeed,pos-dy).rgb;
                  vec3 b=texture2D(localFeed,pos+dy).rgb;
                  float dip=dot(min(a,b)-picture,vec3(.26,.65,.09));
                  picture=mix(picture,.5*(a+b),smoothstep(.013,.065,dip)*(1.-smoothstep(2.,4.5,abs(row-joint))));
                }
              }
              // During the horizontal pan the far LED overlaps the top
              // corner of the near tower. The lettering stays below it.
              if(localMap.x>.5&&number==21.&&media<77.04)
                picture*=1.-smoothstep(.695,.73,st.y);
            #endif
            #ifdef RIBBON
              // Small pendant on the top edge of the old city skyline.
              if(localMap.x>1.5&&number==18.&&media<303.&&st.y>.853){
                float x=(pos.x-rect.x)/rect.z;
                float d=abs(x-.635);
                if(d<.031){
                  vec2 v=vec2(rect.z*.034,0.);
                  vec3 fill=.5*(texture2D(localFeed,pos-v).rgb+texture2D(localFeed,pos+v).rgb);
                  float contrast=dot(fill-picture,vec3(.26,.65,.09));
                  picture=mix(picture,fill,smoothstep(.12,.33,contrast)*(1.-smoothstep(.017,.031,d)));
                }
              }
            #endif
            vec3 signal=pow(picture,vec3(2.18));
            #ifdef FLIP
              // The row is already lit by the real white smoke. Reserve
              // room for the moving heads and foreground vapour.
              if(number==2.&&localMap.x>.5){
                float smoke=smoothstep(129.83,130.17,media)*(1.-smoothstep(133.,135.6,media))+
                  smoothstep(181.32,181.64,media)*(1.-smoothstep(185.,188.,media));
                signal*=1.-.41*smoke;
              }
            #endif
            #if defined(SIDE) || defined(RIBBON) || defined(FLIP)
              // SDR recordings already include camera exposure. Invert the
              // final film curve for the panel only, reserving headroom for
              // additive beams, white fabric and reflective foil.
              vec3 target=.75*signal;
              vec3 a=2.51-2.43*target, b=.03-.59*target;
              vec3 inputLight=(sqrt(b*b+.56*target*a)-b)/max(2.*a,vec3(.001));
              signal=mix(signal,inputLight,.85*smoothstep(.018,.26,max(signal.r,max(signal.g,signal.b))));
            #endif
            #ifdef RIBBON
              if(localCued>.5){
                float bay=st.y>.5?yiWall.x:yiWall.y;
                // Reveal the gold pin lights without lifting the black of
                // the surrounding covers or bleaching the white jackets.
                float luma=dot(picture,vec3(.2126,.7152,.0722));
                float gold=smoothstep(-.15,.12,picture.r-picture.b)*smoothstep(.31,.76,luma);
                // The corner camera flares violet on the upper row. Use only
                // its recorded highlights, never synthesize extra particles.
                float trail=yiTime.w*smoothstep(.25,.77,min(picture.g,picture.r));
                vec3 corrected=signal*vec3(1.15,1.07,.78);
                float violet=smoothstep(.06,.45,picture.b-picture.g)*step(.5,st.y);
                corrected.b=max(0.,corrected.b-(.049+.074*violet)*(1.-trail));
                corrected=mix(corrected,vec3(1.,.83,.54)*max(corrected.r,corrected.g),
                  violet*trail*.84);
                signal=mix(signal,corrected,yiTime.w*.86);
                signal*=bay*(1.09+yiTime.w*gold*.92+trail*(1.48+step(.5,st.y)*.95));
              }
            #endif
            float passLight=0.;
            #if defined(RIBBON) || defined(FLIP)
              // The tail of the wide edit already includes some of the
              // lamps. Keep the recording and allow for the real 3D rays.
              if(number==12.&&cageRig.w>0.){
                passLight=cageTransmission(st)*.65;
                signal*=1.-.36*cageRig.w;
              }
            #endif
            gl_FragColor=vec4(vec3(.0012)+mask*signal,passLight);
            return;
          }
          #if defined(RIBBON) || defined(FLIP)
            if(!useVideo&&chapter.x>0.){
              const float split=${(flipPanel.height/(flipPanel.height+ribbonHeight)).toFixed(7)};
              #ifdef FLIP
                float y=split*st.y,metres=${flipPanel.height.toFixed(2)};
              #else
                float y=split+(1.-split)*st.y,metres=${ribbonHeight.toFixed(2)};
              #endif
              float mask=modules(st*vec2(mix(64.,32.,shortFace),metres));
              vec3 picture=chapterWall(vec2(st.x,y),shortFace);
              gl_FragColor=vec4(vec3(.0012)+mask*chapter.z*picture,0.);
              return;
            }
            if(number==10.){
              const float h=${(ribbonHeight+flipPanel.height).toFixed(2)};
              #ifdef RIBBON
                float metres=${ribbonHeight.toFixed(2)},base=${flipPanel.height.toFixed(2)};
              #else
                float metres=${flipPanel.height.toFixed(2)},base=0.;
              #endif
              float width=mix(64.,32.,shortFace);
              vec2 p=vec2((st.x-.5)*width/h,(base+st.y*metres)/h-.5);
              vec3 picture=athenaPicture(p)*modules(st*vec2(width,metres));
              gl_FragColor=vec4(vec3(.0012)+picture*(1.-sealDark),0.);
              return;
            }
            if(number==12.){
              #ifdef RIBBON
                float h=${ribbonHeight.toFixed(2)};
              #else
                float h=${flipPanel.height.toFixed(2)};
              #endif
              float mask=modules(st*vec2(mix(64.,32.,shortFace),h));
              float passLight=cageTransmission(st);
              gl_FragColor=vec4(vec3(.0012)+cageWall(st,shortFace)*mask*(1.-sealDark),passLight);
              return;
            }
          #endif
          #ifdef RIBBON
            if(number==31.){
              float mask=modules(st*vec2(mix(64.,32.,shortFace),${ribbonHeight.toFixed(2)}));
              gl_FragColor=vec4(vec3(.0013,.0014,.0021)+albumWall(st,shortFace)*mask,.012);
              return;
            }
          #endif
        #endif
        float haze=texture2D(mist,st*.85+vec2(-.025*t,.017*t)).r;
        float flame=texture2D(mist,st*vec2(1.7,.6)+vec2(.013*t,-.043*t)).r;
        if(number==37.){
          #ifdef RIBBON
            vec3 artL=cityWall(st,mix(4.54,2.27,shortFace),shortFace,0.,haze,flame);
            gl_FragColor=vec4(artL*modules(st*vec2(mix(64.,32.,shortFace),14.1))*.91,.002);
          #elif defined(SIDE)
            vec3 sideL=cityWall(st,.607,1.,1.,haze,flame);
            sideL+=vec3(1.08,.98,.9)*texture2D(lettering,st).a*portraitInk;
            gl_FragColor=vec4(sideL*modules(st*vec2(11.8,19.45)),0.);
          #elif defined(DECK) || defined(FLOOR)
            vec2 lp=surfacePoint.xz;
            vec2 q=lp-vec2(3.*sin(media*.35),2.*cos(media*.26));
            float radial=length(q);
            float pattern=pow(.5+.5*cos(atan(q.x,q.y)*9.+radial*.27+media*.6),6.);
            float pool=exp(-.005*dot(q,q))*(.21+.77*pattern);
            float fire=pow(texture2D(mist,lp*vec2(.054,.12)+vec2(.0,-.04*media)).r,2.);
            vec3 glow=vec3(1.,.067,.016)*(.064+fire*.63+cityCue.w*.17);
            glow+=vec3(1.,.58,.21)*(.043+.77*pool)*(.56+fire);
            vec2 dSolo=lp-luoSolo.xy;
            float spot=1.-smoothstep(1.2,2.75,length(dSolo));
            float pair=min(distance(lp,luoPair.xy),distance(lp,luoPair.zw));
            float white=luoSolo.z*spot*(.15+.87*(1.-smoothstep(18.,36.,media)));
            white+=luoSolo.w*exp(-.13*pair*pair)*(.23+.58*luoLight.y);
            vec3 bounce=vec3(1.,.84,.66)*white*(.72+.39*fire);
            float bands=pow(.5+.5*cos(lp.x*.8+lp.y*1.54+media*1.7),6.);
            bounce+=vec3(1.,.18,.044)*bands*(.032+.11*luoLight.x)*luoLight.z;
            gl_FragColor=vec4((glow*wash+bounce)*cityCue.y,0.);
          #else
            gl_FragColor=vec4(vec3(1.,.05,.012)*(.017+.24*cityCue.w)*cityCue.y,0.);
          #endif
          return;
        }
        vec3 c=vec3(0.);
        float alpha=1.;
        #if defined(RIBBON) || defined(FLIP)
          vec2 uv=st;
          float a=texture2D(ruins,uv).r;
          float b=texture2D(pattern,uv).r;
          float shine=pow(1.-abs(sin(v.x*4.+media*.24)),8.);
          float dust=smoothstep(.38,.85,haze*flame+.32-.48*v.y);
          float wave=exp(-pow(abs(v.y+.13+.15*sin(v.x*7.+media*.25)+.44*(haze-.5)),1.4)*9.);
          float value=mix(a*(.71+haze*.45)+.2*dust,b*(.18+flame)+.69*wave*haze,look);
          c=mix(tone1,tone2,clamp(value*1.35+shine*.28,0.,1.))*pow(value,1.6)*.68;
          c+=tone1*(.061*flame+.13*shine)*value;
          vec2 panel=st;
          #ifdef FLIP
            panel.y*=.24;
          #endif
          c*=1.3;
          if(art==0.){
            // One masonry image spans the upright screen and its lower
            // extension. The first tile must not start over at the joint.
            const float split=${(flipPanel.height/(flipPanel.height+ribbonHeight)).toFixed(7)};
            vec2 joined=vec2(st.x,split+(1.-split)*st.y);
            #ifdef FLIP
              joined.x=.5+(st.x-.5)*mix(${(flipPanel.width/deck.width).toFixed(7)},1.,shortFace);
              joined.y=split*st.y;
            #endif
            float rock=texture2D(wallMap,mix(panel,joined,opening)).r;
            float grit=.57+.63*haze+.26*react.y;
            c=mix(vec3(.38,.14,.055),vec3(1.,.913,.823),smoothstep(.06,.63,rock))*pow(rock,1.32)*grit*1.83;
            c+=vec3(1.,.56,.3)*.27*exp(-abs(panel.y-.29)*12.)*flame*flame;
            c+=vec3(.57,.56,.69)*.007*smoothstep(.41,.83,haze);
            c=mix(c,c*(.6+tone1)+tone2*wave*.39*flame,1.-opening);
            if(opening>.5&&media>279.){
              // Project both banks as one canvas. Reveal the colonnade in
              // pairs from the outer ruins, then ignite the central arch.
              float x=(joined.x-.5)*mix(1.,.52,shortFace);
              float rise=smoothstep(296.,315.,media);
              float portal=smoothstep(342.44,342.94,media);
              float fadeIn=smoothstep(.43,.54,abs(x)+rise*.51+.052*flame);
              float offset=abs(x)*7.25;
              float foot=smoothstep(.074,.26,joined.y);
              float top=1.-smoothstep(.76,1.05,joined.y);
              float column=texture2D(pattern,vec2(.5+x,joined.y)).r;
              float grain=texture2D(ruins,vec2(fract(abs(x)*2.36),joined.y)).r;
              float relief=texture2D(mist,vec2(x*6.3,joined.y*1.63)).r;
              float stone=grain*(.2+1.09*column)+.17*column;
              float groove=fract(offset)-.42;
              float base=exp(-abs(joined.y-.22)*42.)+exp(-abs(joined.y-.81)*37.);
              float edge=exp(-abs(groove+.185+.014*relief)*65.);
              float shaft=1.-smoothstep(.151,.212,abs(groove)+.066*relief-.07*base);
              float flutes=.51+.25*cos(groove*113.)+.24*cos(groove*11.);
              float courses=smoothstep(.0,.081,fract(10.*joined.y+.034*relief+.3*floor(offset)));
              shaft*=courses*(.27+.93*flutes+.5*base)*(.41+.7*relief);
              float pass=.36+.64*pow(.5+.5*cos(offset*1.74-openBeat.x*.785),5.);
              float light=(.29+stone*1.2)*(shaft*(.39+stone)+edge*.84)*foot*top;
              // The jambs rise into nested arches. Illuminate the inset lintel
              // first, then part two leaves around a shaft of light behind them.
              float arch=length(vec2(x*3.46,max(0.,joined.y-.59)));
              float border=exp(-abs(arch-.325)*93.)+.49*exp(-abs(arch-.298)*128.);
              float reveal=smoothstep(342.46,343.16,media-.47*joined.y);
              float tunnel=(1.-smoothstep(.296,.307,arch))*foot;
              float gap=.108*smoothstep(343.15,348.94,media);
              float distanceToLeaf=abs(x)*3.46-gap;
              float seam=exp(-abs(distanceToLeaf)*104.);
              float aperture=1.-smoothstep(-.005,.005,distanceToLeaf);
              float carving=texture2D(pattern,vec2(.5+distanceToLeaf*.204,joined.y)).r;
              float spark=pow(smoothstep(.4,.95,flame),3.)*(.41+haze);
              vec3 tint=mix(vec3(1.,.49,.16),vec3(.96,.045,.012),liveCue.x);
              tint=mix(tint,vec3(.77,.85,1.),smoothstep(336.22,337.,media));
              tint=mix(tint,vec3(1.,.74,.41),portal);
              float glow=exp(-abs(joined.y-.17)*7.)*(.26+1.53*flame);
              c+=vec3(1.,.31,.038)*glow*(openRail.x+.46*spark);
              c=mix(c,c*tint*(.45+.54*pass)+tint*light*(.83+.59*pass+liveCue.w),fadeIn);
              c+=tint*(.076+.45*liveCue.w)*spark*fadeIn;
              vec3 interior=vec3(1.,.38,.061)*(.055+.82*carving+.36*grain);
              interior=mix(interior,vec3(1.,.69,.33)*(.39+.55*flame+1.6*spark),aperture);
              c=mix(c,interior+vec3(1.,.84,.57)*seam*1.9*reveal,tunnel*portal);
              c+=tint*reveal*border*(.78+grain+.94*relief)*foot;
              float edgeBeat=pow(.5+.5*cos(floor(offset)*2.094-openDrum.w*2.094),3.);
              c+=tint*edgeBeat*(.49*openDrum.y+.65*openDrum.z)*light;
              c+=tint*openDrum.x*glow*(.36+.57*grain);
              c*=1.-.97*smoothstep(341.19,341.5,media)*(1.-portal);
            }
          }else if(art==1.){
            vec2 p=panel*vec2(2.8,1.);
            float y=floor(p.y*31.);
            p.x+=.021*t*sign(sin(y*17.));
            vec2 tile=fract(p*vec2(3.,7.));
            float ray=lineCoverage(fract(p.y*31.)-.96,.04,fwidth(p.y)*31.)*(.5+.5*sin(71.*p.x+y));
            vec2 pitch=fwidth(panel*vec2(8.4,7.));
            float grid=max(lineCoverage(tile.y-.991,.009,pitch.y),lineCoverage(tile.x-.995,.005,pitch.x));
            float track=smoothstep(.26,.75,flame)*smoothstep(.4,.84,haze);
            float scan=pow(.5+.5*cos(y*113.+t*.55),17.);
            c=vec3(.61,.8,1.)*(grid*.4+ray+scan*.43+.16*b)*(.12+track*3.3);
            c+=tone1*(.31*b*(.17+flame)+.48*grid*scan+track*.57);
          }else if(art==2.){
            float sun=pow(abs(sin(atan(v.y,v.x*3.+.001)*34.+t*.2)),16.);
            c=tone2*(.33*b*b+.28*sun*haze)+tone1*(.94*b*haze+.07*flame+.2*wave);
          }else if(art==3.){
            float canopy=texture2D(forest,panel).r;
            float streaks=pow(abs(sin(v.x*37.+v.y*5.+.18*t+haze*1.1)),4.);
            c=mix(tone1,tone2,pow(canopy,1.4))*canopy*(.34+streaks*.69)*(.5+haze);
            c+=tone2*pow(haze,7.)*.32;
          }else if(art==4.){
            float sea=abs(sin(v.y*42.+haze*7.+flame*6.+1.18*t));
            c=mix(tone1,tone2,sea*flame)*(.11*flame+.61*wave+.13*pow(sea,9.))*haze;
            float current=v.y+.045*sin(v.x*16.+t*.33)+.062*(flame-.5);
            float curl=texture2D(mist,vec2(v.x*2.+t*.019,current*.83)).r;
            float thread=abs(fract(22.*current+.83*curl+t*.08)-.5);
            c+=tone2*lineCoverage(thread,.027,fwidth(current)*22.)*smoothstep(.48,.84,curl)*(.19+.41*wave);
          }else if(art==5.){
            c=media<262.?diamondDisplay(st,shortFace):vec3(0.);
          }else{
            float dust=texture2D(stars,panel+vec2(t*.0014,0.)).r;
            c=tone2*pow(dust,1.54)*(.55+1.45*haze)+tone1*.18*wave*haze;
            vec2 sky=panel*vec2(mix(4.54,2.27,shortFace),1.);
            float sparks=pointField(sky*28.+vec2(.016*t,0.),.024,.29);
            float farStars=pointField(sky*47.-vec2(.051*t,.009*t),.016,.37);
            c+=mix(tone2,vec3(.94,.96,1.),.39)*(sparks*2.46+farStars*.81)*(.42+1.3*haze);
          }
          if(panelMoment>0.&&art==7.)c=mix(c,frost(st),panelMoment);
          if(number==26.||number==35.||number==34.)c=mix(c,water(v,haze,flame)*(number==26.?1.42:.71),panelMoment);
          if(number==6.&&panelMoment>0.){
            float edge=pow(abs(v.x)*2.,5.);
            float arch=abs(length(vec2(v.x*1.85,v.y+.31))-.82);
            float rim=exp(-arch*89.)*edge;
            vec3 court=vec3(1.,.47,.23)*(.88*rim+(.4+edge*1.8)*pow(b,1.82)*(.5+flame));
            c=mix(c,court+vec3(1.,.72,.41)*pow(haze,4.)*.58,panelMoment);
            #ifdef RIBBON
              vec2 g=vec2((st.x-.5)*1.13+.5,st.y);
              float edgeMask=smoothstep(.0,.021,min(g.x,1.-g.x));
              vec3 relief=texture2D(arches,clamp(g,0.,1.)).rgb;
              c=mix(c,pow(relief,vec3(1.65))*(.55+haze*.97+.21*react.y),panelMoment*shortFace*edgeMask);
            #endif
          }
          if(number==32.&&panelMoment>0.){
            vec2 a=vec2(st.x*2.,st.y)+.12*vec2(haze,flame);
            vec2 b=fract(a*11.);
            float n=texture2D(mist,.083*floor(a*11.)+vec2(.003*t,.017*t)).r;
            float l=pow(n,2.)*(.34+.66*smoothstep(.0,.37,b.x))*(.68+.31*b.y);
            c=mix(c,vec3(.16,.54,1.)*(l*2.3+.13*flame)+vec3(.64,.86,1.)*pow(flame,4.),panelMoment);
          }
          if(number==23.&&panelMoment>0.){
            float fold=abs(v.y+.26*sin(haze*4.+v.x*3.+t*.22)+.045*sin(v.x*26.+t*.39));
            float fold2=abs(v.y+.13*sin(flame*6.+v.x*4.2+t*.25)-.07);
            vec3 velvet=vec3(.97,.79,.72)*(.88*exp(-fold*38.)+.75*exp(-fold2*58.)+.15*pow(flame,2.)+.23*exp(-fold*8.));
            c=mix(c,velvet,panelMoment);
          }
          if(number==19.){
            float rock=texture2D(wallMap,panel*vec2(1.,.38)).r;
            float glint=exp(-abs(abs(v.x)-.425)*220.);
            c=mix(c,vec3(1.,.56,.37)*((.22+rock*1.42)*flame+glint),smoothstep(58.,96.,media)*(1.-smoothstep(166.,220.,media)));
          }
          if(number==8.){
            // The lower picture changes twice *before* it folds away.
            // Use the same pitch on the long sides and their shorter returns.
            float dissolve=smoothstep(154.,178.,media);
            float blank=smoothstep(251.,256.,media);
            float glow=pow(max(0.,cos(v.x*2.84)),2.);
            vec3 pale=mix(vec3(.035,.109,.202),vec3(.98,1.13,1.34),glow);
            #ifdef FLIP
              float rate=mix(4.,2.,shortFace);
              float a=6.2831853*rate*st.x+.34*t;
              float gap=abs(abs(v.y)-abs(.375*sin(a)));
              float line=1.-smoothstep(.014,.038+fwidth(v.y),gap);
              float struts=smoothstep(-.005,.005,abs(.375*sin(a))-abs(v.y))*lineCoverage(fract(a*3.1831+.5)-.5,.064,3.1831*fwidth(a));
              vec3 strand=mix(vec3(.26,.48,.77),vec3(1.,1.23,1.55),flame)*(.72+.5*haze);
              vec3 dna=mix(strand,vec3(.91,.023,.048),min(1.,line+struts*.64));
              float x=fract(st.x*rate+.16*st.y+.13*sin(t*.22+st.x*15.+v.y))-.5;
              float vein=exp(-abs(x)*53.)+.62*exp(-abs(x-.073)*82.);
              float sheet=texture2D(mist,vec2(st.x*rate*.65+t*.007,st.y*.155+x*.13)).r;
              vec3 film=mix(vec3(.035,.064,.13),vec3(.83,1.,1.29),smoothstep(.23,.91,sheet+.12*wave));
              film*=1.-.91*vein;
              c=mix(mix(dna,film,dissolve),pale*.63,blank);
              c=mix(.86*pale,c,smoothstep(39.,68.,media));
            #else
              float ripple=texture2D(mist,vec2(st.x*1.04+t*.009,st.y*.7-.02*t)).r;
              float y=st.y-.41-.12*sin(t*.19+3.64*st.x)-ripple*.32;
              float frizz=texture2D(mist,vec2(st.x*.27,y*1.7-.07*t)).r;
              float hair=pow(abs(sin(158.*y+frizz*19.+.7*t)),8.);
              vec3 red=vec3(.92,.066,.117)*(.22+1.33*frizz)+vec3(1.,.42,.52)*hair*frizz;
              vec3 silk=mix(red,vec3(.52,.83,1.)*(.56+flame),smoothstep(-.09,.29,y+.23*frizz));
              // Pale surf rolls down the upper screens, then clears to blue.
              vec2 swell=vec2(st.x*mix(1.82,.91,shortFace)-.025*t,st.y*.64+.013*t);
              float foam=texture2D(mist,swell*2.68+vec2(.3,.019*t)).r;
              float surge=texture2D(mist,swell+.09*foam).r;
              float crest=.46+.13*sin(st.x*9.+.17*t)+.47*(surge-.54)+.19*(foam-.5)-.57*blank;
              float edge=st.y-crest;
              float white=exp(-abs(edge)*16.)*(.23+2.36*foam*foam);
              float froth=pointField(swell*vec2(87.,61.)+vec2(.012*t,-.066*t),.033,.77);
              white+=froth*exp(-abs(edge)*7.)*(.39+foam);
              float lip=texture2D(mist,vec2(2.*swell.x,edge+.015*t)+.16*surge).r;
              vec3 sea=mix(vec3(.002,.014,.048),vec3(.071,.25,.48),surge*surge);
              sea+=vec3(.65,.84,1.1)*(white+.57*pow(lip,3.)+pow(foam,6.)*.27);
              sea=mix(sea,pale*.81,smoothstep(-.04,.37,edge)*(.27+.73*blank));
              c=mix(mix(silk,sea,dissolve),pale,smoothstep(258.,263.,media));
              float slit=1.-smoothstep(.013,.025,abs(v.y));
              c=mix(pale*(1.-slit),c,smoothstep(36.,66.,media));
            #endif
            c*=.86*(1.-smoothstep(268.,273.,media));
          }
          if(number==2.){
            // Layers of cold metal frames and silhouettes across the lower
            // band. Leave the open slot between screens clear of geometry.
            vec2 cell=st*vec2(mix(10.,5.,shortFace),3.);
            #ifdef FLIP
              cell.y=st.y;
            #endif
            vec2 d=abs(fract(cell)-.5);
            float structure=max(smoothstep(.457,.484,d.x),smoothstep(.432,.48,d.y));
            float bars=smoothstep(.935,.991,cos(cell.x*43.9823));
            float rim=pow(max(0.,1.-abs(2.*v.x)),1.46);
            float cold=(.14+.69*rim+.54*pow(haze,2.))*(1.-.77*structure)*(1.-.46*bars);
            c=vec3(.59,.84,1.)*cold*mix(.19,1.26,smoothstep(.26,.65,flame));
            c+=vec3(.62,.024,.014)*structure*(.07+.31*react.x);
            c*=.02+.98*(1.-smoothstep(246.,254.,media));
          }
          if(number==9.&&panelMoment>0.){
            vec2 flow=st*vec2(.57,.47)+vec2(t*.017,haze*.22);
            float sea=texture2D(stars,flow).r;
            c=mix(c,vec3(.067,.41,1.)*(pow(sea,2.4)*1.8+.31*wave*flame)+vec3(.38,.79,1.)*pow(sea,4.),panelMoment);
          }
          if(number==3.&&panelMoment>0.){
            float z=texture2D(mist,st*1.5+vec2(.04*t,.033*t)).r;
            c=mix(c,mix(vec3(.79,.83,.95),vec3(1.,.04,.013),step(.62,flame))*pow(z,4.7)*3.,panelMoment);
          }
          if(number==1.){
            float x=length((v+vec2(haze-.53,flame-.57)*.15)*vec2(2.8,1.));
            float band=.5+.5*cos(x*13.-t*.88+flame*5.);
            c=mix(c,vec3(.37,.69,1.)*(.031+pow(band,2.1)*.73+.36*wave)+vec3(1.)*pow(haze,3.),1.-smoothstep(14.,49.,media));
          }
          #ifdef FLIP
            // Use the same physical spacing across both tiers of the LED.
            const float tileDepth=${(flipPanel.height/ribbonHeight).toFixed(7)};
            vec2 canvas=vec2(v.x*mix(4.54,2.27,shortFace),-.5+(st.y-1.)*tileDepth);
          #else
            vec2 canvas=v*vec2(mix(4.54,2.27,shortFace),1.);
          #endif
          c=stageFilm(c,canvas,haze,flame);
          #ifdef FLIP
            // The old picture is already black before either track cut.
            if(number==9.||number==3.)c*=smoothstep(8.,10.,media);
          #endif
          if(number==9.)c*=.06+.94*smoothstep(13.,54.,media);
          if(houseUp>0.){
            #ifdef FLIP
              vec2 panels=st*vec2(mix(64.,32.,shortFace),5.);
              float gap=1.;
            #else
              vec2 panels=st*vec2(mix(64.,32.,shortFace),14.);
              float gap=smoothstep(.002,.006,abs(st.y-.53));
            #endif
            vec2 seamDist=abs(fract(panels+.5)-.5);
            vec2 aa=max(vec2(.001),fwidth(panels));
            vec2 cuts=(1.-smoothstep(vec2(.0),aa+.014,seamDist))*.014/(aa+.014);
            float mesh=max(cuts.x,cuts.y)*.32;
            vec3 unlit=vec3(.115,.112,.099)*(.82+.26*flame-mesh+.05*cos(v.x*33.))*(.15+.85*gap)/max(.08,level);
            // P36, 01:57–02:09. A blue wave climbs out of the
            // lower extension and clears before the final gold mark.
            #ifdef FLIP
              float height=st.y*5.;
            #else
              float height=5.+st.y*14.1;
            #endif
            float u=(st.x-.5)*mix(64.,32.,shortFace);
            float crest=23.*smoothstep(116.9,125.8,media)
              +.76*sin(u*.21+media*1.26)+.31*cos(u*.54-media*.88);
            float zone=(1.-smoothstep(crest-.43,crest+.28,height))
              *smoothstep(116.8,118.,media)*(1.-smoothstep(127.4,130.2,media));
            vec2 uvSea=vec2(u*.022+media*.044,height*.13-media*.15);
            float detail=texture2D(mist,uvSea+vec2(haze*.028,flame*.17)).r;
            float foam=.5+.5*cos(height*2.86+u*.087+detail*13.-media*4.2);
            vec3 tide=mix(vec3(.012,.065,.22),vec3(.18,.48,.96),detail);
            tide+=vec3(.41,.67,.95)*(.62*pow(foam,7.)+exp(-abs(height-crest)*2.6));
            c=mix(c,unlit+(1.-mesh)*zone*tide,houseUp);
          }
          c*=.87+.32*react.y;
          #ifdef RIBBON
            alpha=clamp(.43+.6*scrim+.38*max(c.r,max(c.g,c.b)),.36,1.);
            if(number==8.||number==2.||number==17.)alpha=.992;
            if(number==15.||number==16.||number==18.||number==24.)alpha=.994;
            if(number==5.||number==25.||number==26.){
              float edge=min(min(st.x,1.-st.x)*2.,min(st.y,1.-st.y));
              if(number==5.){
                float w=sin(st.x*13.+t*.2+flame*.9)*.09;
                float silk=pow(.5+.5*sin(27.*(v.y+w)+flame*7.-.73*t),3.);
                c=vec3(.014,.046,.088)+vec3(.05,.24,.47)*silk*(.47+.74*haze);
                c+=vec3(.18,.44,.76)*pow(flame,4.)*1.4;
              }else if(number==26.){
                c=water(v,haze,flame)*1.12+vec3(.009,.022,.043);
              }
              if(number==25.||number==26.){
                // The same internal camera supplies cropped instrument views
                // to the centre of the ribbon and to the two-sided towers.
                vec2 crop=vec2(v.x*mix(4.5,2.,shortFace),v.y*.86)+.5;
                vec3 capture=texture2D(monitor,clamp(crop,.0,1.)).rgb;
                float border=1.-smoothstep(.25,.496,abs(crop.x-.5));
                float window=border*smoothstep(.0,.08,edge)*relay;
                c=mix(c,c*.19+capture*1.74,window);
              }
              c+=vec3(.55,.77,1.)*.46*exp(-abs(edge-.006)*289.);
              alpha=.965;
            }
            if(number==15.&&costumeShot>.5&&relay>.01){
              float cut=smoothstep(145.,149.,media)*(1.-smoothstep(282.,286.,media));
              float x=v.x*mix(4.54,2.27,shortFace);
              vec2 framed=vec2(.5+1.65*x,.5+v.y);
              vec4 feed=texture2D(monitor,clamp(framed,0.,1.));
              vec3 blue=vec3(.014,.13,.43),red=vec3(.65,.008,.012);
              vec3 hazeColour=mix(blue,red,smoothstep(-.8,.53,x+.4*flame));
              vec3 edgeLight=hazeColour*(.11+1.26*haze*haze);
              float mask=feed.a*(1.-smoothstep(.288,.303,abs(x)));
              c=mix(c,mix(c*.18+edgeLight,feed.rgb*1.6,mask),cut);
            }
            if(recap>0.){
              c=mix(c,recapWall(st-.5,media,haze,mix(4.54,2.27,shortFace)),recap);
              alpha=mix(alpha,.997,recap);
            }
          #endif
        #endif
        #ifdef SIDE
          // Full-height portrait feed, with its own cuts rather than the
          // long wall's visibility curve. A vertical strip of cold backlight
          // stays at the outside of the composition on either face.
          vec2 portrait=vec2(v.x*${(tower.width/tower.height).toFixed(6)},v.y);
          float speck=texture2D(stars,portrait*.45+vec2(.3,.5-.001*t)).r;
          float air=texture2D(mist,vec2(portrait.x*.68-.013*t,st.y*.87+.026*t)).r;
          float rim=exp(-abs(v.x-.39*portraitSide)*7.);
          float shaft=pow(max(.0,air+.13*rim),3.)*(.55+.45*sin(st.y*3.+t*.16));
          vec3 aura=tone1*(.016+.55*shaft)+tone2*(.27*pow(flame,4.)+.16*speck*speck);
          c=aura;
          if(number==0.){
            // The voiceover is small white type on a nearly black field.
            float letters=smoothstep(.08,.88,texture2D(lettering,st,-.28).a);
            c=vec3(.002,.002,.003)+vec3(.89,.83,.77)*letters*portraitInk;
            vec2 p=portrait+vec2(.023*sin(.21*t+st.y*5.),.09);
            float grove=texture2D(forest,vec2(.46+p.x*.44,st.y*.87-.012*sin(t*.27))).r;
            float mistLight=length((p-vec2(.015,.025))*vec2(1.,1.64));
            float amber=exp(-mistLight*3.4)*(.16+pow(grove,1.43)*2.52);
            vec3 evening=mix(vec3(.13,.32,.055),vec3(1.47,.48,.075),smoothstep(-.22,.21,p.y));
            vec3 woods=evening*amber+vec3(.35,.73,.27)*pow(air,3.)*(1.-smoothstep(.03,.48,p.y));
            woods+=vec3(1.4,.84,.35)*speck*speck*exp(-mistLight*2.9);
            c=mix(c,woods,smoothstep(99.32,100.33,media));
            if(media>245.){
              // Each tower carries a separate upright detail of the gilt gate.
              vec2 gateUV=vec2(.5+v.x*.61,.52+v.y*.88);
              vec3 relief=texture2D(arches,gateUV).rgb;
              float crest=smoothstep(303.2,311.6,media);
              float glow=pow(.5+.5*sin(4.2*st.y+media*1.57+air),3.);
              vec3 gilt=mix(vec3(1.,.49,.083),vec3(1.,.039,.004),liveCue.x);
              gilt=mix(gilt,vec3(1.,.9,.69),smoothstep(336.,337.,media));
              vec3 back=gilt*(.15+.51*glow)*pow(air,3.)+gilt*speck*speck*.5;
              vec3 cut=gilt*pow(relief.r,2.)*(.59+.62*glow+liveCue.w);
              c=mix(c,back+cut*crest,smoothstep(245.,251.,media));
              c+=gilt*(.24*openDrum.x+.74*openDrum.y+.42*openDrum.z)*pow(relief.r,3.)*crest;
              c*=1.-.97*smoothstep(341.19,341.5,media)*(1.-smoothstep(342.45,342.94,media));
            }
          }else if(number==8.||number==9.){
            // A separate vertical composition while the long lower wall folds.
            vec2 p=portrait;
            float drift=texture2D(mist,p*vec2(2.,.85)+vec2(t*.009,.025*t)).r;
            float pool=texture2D(mist,vec2(p.x*1.6,p.y*.36)+vec2(.16*drift,.041*t)).r;
            float y=p.y+.38+.05*sin(p.x*9.+t*.36)+.16*(drift-.5);
            float foam=exp(-abs(y)*18.)*pow(pool+.24,3.);
            float rays=pow(air,2.)*max(.0,p.y+.36)*(.5+.5*cos(43.*p.x-5.*p.y+drift*2.));
            vec3 blue=vec3(.002,.021,.064)+vec3(.028,.35,.82)*(drift*pool+1.58*rays);
            blue+=vec3(.5,.84,1.25)*(foam+.39*speck*speck+.35*pow(pool,4.));
            float helix=abs(p.x-.136*sin(p.y*12.+t*.42+drift));
            float helix2=abs(p.x+.136*sin(p.y*12.+t*.42+drift));
            vec3 thread=vec3(.97,.11,.21)*exp(-min(helix,helix2)*102.)*(.61+air);
            c=blue+thread*(number==8.?1.-smoothstep(154.,182.,media):0.);
          }else if(number==6.){
            vec2 inset=vec2(st.x,v.y*1.12+.5);
            vec3 panel=texture2D(arches,clamp(inset,.0,1.)).rgb;
            c=pow(panel,vec3(1.45))*(.67+.8*flame)*smoothstep(.0,.13,min(st.y,1.-st.y))+aura*.36;
          }else if(number==5.){
            float wave=.5+.5*sin(26.*v.y+6.*flame-.73*t+2.*sin(9.*v.x+t*.2));
            c=vec3(.015,.048,.091)+vec3(.051,.251,.51)*pow(wave,3.)*(.38+haze);
          }else if(number==21.){
            c=frost(st*vec2(.29,1.));
          }else if(number==35.){
            c=mix(aura,vec3(.86,.68,.47)*texture2D(bill,clamp(v/vec2(.79,.51)+.5,0.,1.)).r,.82);
          }else if(relay<.999){
            vec2 uv=vec2(.5+.48*portrait.x,st.y);
            float detail=texture2D(pattern,uv).r;
            c+=mix(tone1,tone2,detail)*pow(detail,1.6)*(.46+.94*flame);
          }
          if(number==24.){
            float y=portrait.y+.16*sin(portrait.x*3.+.13*t)+.05*air;
            c=mix(vec3(.019,.56,.87),vec3(.43,.092,.31),smoothstep(.03,.32,abs(y+.13)))*(.3+.7*air);
            c+=vec3(.04,.36,.84)*smoothstep(.01,.31,portrait.y);
          }else if(number==10.){
            c=athenaPicture((st-.5)*vec2(.607,1.));
            aura=vec3(0.);
          }else if(number==12.){
            c=chainCurtain(st,air);
            aura=vec3(0.);
          }else if(number!=0.&&number!=5.&&number!=6.&&number!=8.&&number!=9.&&number!=17.&&number!=21.&&number!=35.){
            c=stageFilm(c,portrait,air,flame);
          }
          if(relay>.001){
            vec4 frame=texture2D(monitor,st,-.25);
            vec3 feed=frame.rgb;
            // During the question, expose the portrait independently of
            // the stage wash (garment.js). Let the white hit take over.
            if(number==17.){
              float exposure=(1.-.96*pinkLight.w);
              feed/=mix(exposure,1.,pinkLight.y);
            }
            float bright=max(feed.r,max(feed.g,feed.b));
            vec3 picture=feed*(1.52+.16*react.y)/(1.+.32*bright);
            float surround=number==21.?.3:number==9.?.22:.0;
            if(number==17.){
              // Keep the vertical caption independent of motion in the live feed.
              float bank=max(pinkLight.x,.82*pinkStage.y);
              float liveKey=frame.a;
              float glint=exp(-abs(v.y+.21-.18*v.x)*96.);
              vec3 backdrop=vec3(.002,.001,.003)+vec3(.032,.001,.003)*air*air;
              backdrop+=vec3(.38,.011,.009)*(.47*air+.36*glint+.67*speck)*bank;
              float blueShot=smoothstep(198.,201.,media)*(1.-smoothstep(204.,207.,media));
              backdrop=mix(backdrop,vec3(.016,.081,.116)*(.36+air),blueShot);
              backdrop*=1.-.96*pinkLight.w;
              picture=mix(backdrop,picture*(.98+.14*bank),liveKey);
              picture+=vec3(.58,.011,.004)*rim*air*bank*.19;
              // Backlit out-of-focus reflections in the portrait lens.
              float foil=smoothstep(2.,4.9,pinkStage.z)*(1.-smoothstep(16.,29.,pinkStage.z));
              if(foil>0.){
                // Different column speeds, offsets and focus distances break
                // up the rows. Most reflections pass behind the silhouette.
                for(int i=0;i<2;i++){
                  float k=float(i);
                  vec2 cells=portrait*(12.+k*10.)+vec2(.81*sin(.87*media+k),0.);
                  float col=hashCell(vec2(floor(cells.x),k));
                  cells.y+=17.*col+media*(1.26+1.48*col);
                  float n=hashCell(floor(cells)+31.*k);
                  vec2 q=fract(cells)-.5;
                  q+=.19*sin(vec2(29.,83.)*n+vec2(1.4,.2)*media);
                  float curl=sin(n*57.+media*3.8);
                  q.x+=q.y*.47*curl;
                  q.y*=.72+.4*col;
                  float glow=exp(-dot(q,q)*(59.+32.*curl));
                  float exposed=mix(1.-.84*liveKey,.7,step(.91,n));
                  picture+=vec3(.53,.012,.023)*glow*foil*step(.58,n)*exposed;
                }
              }
              float type=texture2D(lettering,st,-.22).a;
              float edge=smoothstep(.012,.15,type)*portraitInk;
              picture=mix(picture,vec3(.004,.002,.002),.74*edge);
              picture=mix(picture,vec3(1.13,1.09,1.),smoothstep(.10,.83,type)*portraitInk);
              aura=vec3(0.);
            }
            if(costumeShot>.5){
              vec3 bg=(.083+.16*air)*c+tone1*(.021+.087*pow(air,2.));
              bg+=tone2*.15*pow(speck,3.);
              if(number==10.){
                // Keep the singer in front of a defocused LED backdrop.
                vec3 backlight=tone1*(.069+.34*air*air)+tone2*.062*speck;
                float edgeLight=exp(-abs(st.x-.19-.32*air)*13.);
                backlight+=vec3(.53,.033,.014)*liveCue.x*(.33+.62*edgeLight+.26*athenaBeat.y);
                float apron=1.-smoothstep(.31,.42,st.y);
                bg=mix(backlight,vec3(.005,.004,.009),apron)*(1.-.94*athenaSky.w);
              }
              if(number==12.)bg=c;
              picture=mix(bg,picture*(number==12.?1.04:1.28),frame.a);
              surround=0.;
              aura=vec3(0.);
            }
            c=mix(c,picture+aura*.095+c*surround,relay);
            if(number==10.&&portraitInk>.001){
              float ink=texture2D(lettering,st,-.26).a;
              c=mix(c,vec3(1.07,.98,.87),smoothstep(.11,.8,ink)*portraitInk);
            }
          }
        #endif
        #ifdef FASCIA
          float band=pow(.5+.5*cos(st.x*52.-t*1.7),6.);
          float led=step(.19,fract(st.x*162.))*step(.17,fract(st.y*6.));
          c=tone1*(.034+pow(1.-st.y,3.)*.19+haze*flame*.17)+tone2*(.11*band*led);
        #endif
        #if defined(FLOOR) || defined(DECK)
          #ifdef FLOOR
            vec2 pos=st;
          #else
            vec2 pos=floorXY;
          #endif
          float radius=length(pos);
          vec2 ds=pos-vec2(target.x,-target.z);
          float f=atan(pos.y,pos.x+.0001);
          float rays=.5+.5*sin(26.*f+radius*.32-.67*t);
          vec2 field=pos*.017+vec2(.049*t,-t*.025);
          float smoke=texture2D(mist,field).r;
          float ribbon=exp(-abs(abs(pos.y)-13.93)*3.52);
          float reflection=pow(.5+.5*sin(pos.x*1.87+.18*sin(t*.73+pos.y*.46)),11.);
          float center=exp(-dot(ds,ds)*.018);
          vec2 join=abs(fract(pos/1.6+.5)-.5);
          float joint=min(join.x,join.y);
          float aa=clamp(length(fwidth(pos))*.32,.005,.067);
          float tile=smoothstep(.0,.012+aa,joint);
          c=tone1*(.013+.029*smoke+.065*rays*rays);
          c+=tone2*(.068*ribbon+.034*reflection+.12*center+.13*aim*center);
          c*=(.42+.58*tile)*(.72+.28*sin(radius*.63+t))*(.51+smoke);
          c+=tone2*pow(rays,17.)*.087*smoke;
          #ifdef DECK
            // Centre remains a single tiled surface with the adjacent deck.
            c=mix(c,tone1*(.024+.07*smoke)+tone2*(.021*reflection+.1*center),1.-smoothstep(3.,17.,radius));
          #endif
        #endif
        #if defined(FLOOR) || defined(DECK)
          vec2 lattice=pos/vec2(3.13,2.61);
          float gobo=1.-smoothstep(.075,.21,length(fract(lattice)-.5));
          float shimmer=pow(.5+.5*sin(t+length(pos)*.33+pos.x*.132),3.);
          c+=tone2*(.27+react.w*.51)*gobo*shimmer;
          c*=(1.-opening*.94)*(1.-.87*panelMoment);
          if(number==0.&&opening>.5){
            float along=abs(pos.x)+abs(pos.y);
            float streak=pow(.5+.5*cos(1.47*along-openBeat.x*1.57),8.);
            float pool=pow(.5+.5*cos(pos.x*.79),9.);
            vec3 tint=mix(tone2,vec3(.97,.019,.003),liveCue.x);
            c+=tint*(.018+.41*streak)*(.66*overture.y+.81*overture.z+.44*overture.w)*(.27+smoke);
            float radius=length(pos/vec2(46.,26.));
            float sweep=exp(-abs(radius-3.74*openAge)*15.);
            c+=tint*(1.63*sweep*(overture.y+.54*liveCue.x)+.79*pool*openDrum.x)*(.3+smoke);
            c+=vec3(1.,.48,.083)*openRail.w*(pool+.23)*(.32+smoke);
          }
          if(number==17.){
            vec2 g=pos/vec2(2.24,2.12);
            vec2 dist=fract(g+.5)-.5;
            vec2 d=max(fwidth(g),vec2(.001));
            float glow=exp(-dot(dist,dist)*22.);
            float dotMask=1.-smoothstep(.034,.092+min(.135,.55*length(d)),length(dist));
            float pool=exp(-dot(pos*vec2(.18,.23),pos*vec2(.18,.23)));
            vec2 cell=floor(g+.5);
            float glint=.5+.5*sin(cell.x*1.86+cell.y*.91+media*4.+sin(dot(cell,vec2(4.42,9.62))));
            float roll=smoothstep(184.,191.,media)*(1.-smoothstep(213.,218.,media));
            float lit=mix(.035+pow(glint,2.4)*1.78,.49+1.27*glint,roll);
            float rank=mod(abs(cell.x)+abs(cell.y)-pinkDance.y,4.);
            lit+=pinkDance.x*(1.-step(.5,rank))*1.56;
            float edgeMask=1.-smoothstep(.91,1.,length(pos/vec2(32.,19.)));
            float lines=exp(-abs(abs(pos.y)-10.52)*19.);
            vec3 deckBase=vec3(.013,.0022,.003)*(.43+smoke)+vec3(.023,.001,.001)*pinkLight.x*smoke;
            c=deckBase+vec3(1.,.44,.19)*(.28*pool+.21*lines*(1.-pinkLight.w));
            vec3 dots=mix(vec3(1.,.77,.62),vec3(1.,.032,.01),smoothstep(231.7,232.9,media));
            c+=dots*edgeMask*pinkStage.x*(.017*glow+dotMask*lit);
            vec2 under=vec2((pos.x-pinkDance.w)*.22,pos.y*.088);
            c+=vec3(.18,.21,.29)*pinkDance.z*exp(-dot(under,under))*(.33+smoke);
            c+=vec3(.036,.013,.011)*pinkLight.y;
            if(pinkSweep.w>0.){
              vec2 plane=vec2(pos.x,-pos.y);
              float roof=rosePool(plane,pinkSources.xy,9.6);
              float foot=rosePool(plane,pinkSources.zw,5.4);
              float flecks=(.31+smoke)*(.51+.34*tile+.48*reflection);
              vec3 ceiling=roseTint(1.,.24+.48*pinkAir.x)*roof*(.15+.14*pinkAir.x);
              vec3 lip=roseTint(0.,.27+.35*pinkAir.z)*foot*(.08+.51*pinkArc.x+.12*pinkAir.w);
              vec3 bounce=(ceiling+lip)*pinkSweep.z*flecks*(1.-pinkArc.y);
              bounce+=roseTint(0.,.7)*pinkAir.z*(.035+.073*reflection)*flecks;
              c=mix(c,deckBase+.44*(c-deckBase)+bounce,pinkSweep.w);
            }
          }
          if(number!=17.&&number!=0.){
            c*=.72+.5*score.x+.18*score.z;
          }
          if(number==15.){
            float grid=1.-smoothstep(.12,.27,length(fract(pos/2.95)-.5));
            float wave=.69+.31*cos(t*2.8+.34*pos.x-.37*pos.y);
            float edge=1.-smoothstep(.82,1.,length(pos/vec2(36.,19.)));
            vec3 matrix=vec3(.44,.78,1.);
            c=mix(vec3(.004,.012,.021)*smoke,c,smoothstep(78.,136.,media));
            c+=matrix*grid*wave*edge*(.89+.52*panelMoment+.52*react.w);
            float path=abs(pos.y-10.*sin(pos.x*.13+t*.46)+4.*smoke);
            c+=vec3(.035,.46,.61)*exp(-path*.67)*smoke;
          }
          if(number==6.&&media>=241.){
            vec2 cell=pos/vec2(5.7,4.2)+vec2(.34*sin(pos.y*.24+media),media*.35);
            float ripple=pow(.5+.5*cos(pos.x*.41+sin(pos.y*.46-media)*2.+media*1.8),6.);
            vec2 delta=fract(cell)-.5;
            float glint=exp(-dot(delta,delta)*17.)*(.5+.5*sin(pos.x*.63+media*2.41));
            vec3 reflectLight=tone1*(.065+.31*glint+.16*ripple);
            c=reflectLight*(.41+smoke)+tone2*glint*(.26+.41*liveCue.z);
            c*=1.-.36*liveCue.w;
            c+=vec3(.98,.82,.34)*liveCue.w*(.025+ripple*.11+glint*.29);
          }
          if(number==2.||number==11.||number==16.||number==23.){
            vec2 d=abs(pos)-vec2(38.9,18.9);
            float rim=exp(-abs(length(max(d,0.))+min(0.,max(d.x,d.y))-6.48)*4.);
            float pass=pow(.5+.5*cos(f*7.-media*2.01),4.);
            float inner=1.-smoothstep(.91,1.,max(abs(pos.x)/32.,abs(pos.y)/16.));
            float white=liveCue.w;
            if(number==16.){
              vec2 cells=fract(pos/vec2(2.54,2.78)+.5)-.5;
              float bulb=1.-smoothstep(.13,.21+min(.1,aa),length(cells));
              float rail=smoothstep(269.42,269.63,media)*(1.-smoothstep(280.,284.,media));
              float gold=smoothstep(273.39,273.67,media)*(1.-smoothstep(279.,281.,media));
              float trail=.58+.42*cos(pos.y*.41-media*4.1+floor(pos.x/2.54)*.73);
              vec3 amber=mix(vec3(1.,.37,.059),vec3(1.,.035,.006),rail);
              amber=mix(amber,vec3(1.,.95,.85),gold);
              c=vec3(.019,.002,.002)*smoke+inner*amber*bulb*(.27+.84*trail+.53*gold);
              c+=vec3(.87,.96,1.)*rim*(rail*1.43+liveCue.z*.35+pass*.32+white);
              c+=vec3(1.,.86,.68)*(.21*white+.08*gold)*smoke;
              c*=1.-smoothstep(280.,285.,media);
            }else if(number==23.){
              float glow=exp(-pow(length(pos*vec2(.063,.12)),2.));
              float sweep=pow(.5+.5*sin(pos.x*.61+.3*pos.y+media*1.63),3.);
              c=tone1*.043*smoke+tone2*(.18*glow+.47*rim*liveCue.z);
              c+=vec3(.28,.68,1.)*gobo*(.16+.86*sweep)*max(liveCue.y,liveCue.z);
              c+=vec3(.85,.96,1.)*(rim*1.67+.23*smoke)*white;
            }else if(number==11.){
              c=vec3(.071,.001,.002)*smoke+vec3(1.,.016,.002)*rim*(.22+.59*pass);
              c+=vec3(.28,.78,1.)*liveCue.y*(gobo*.63*pass+.84*rim);
            }else{
              vec3 tint=mix(vec3(1.,.008,.003),vec3(.67,.85,1.),liveCue.z);
              c=tint*(.045*smoke+rim*(.13+.64*pass+.72*liveCue.z));
              c+=vec3(.13,.47,1.)*gobo*liveCue.y*(.12+.63*pass);
            }
          }
          if(number==20.)c*=.02;
          if(number==3.){
            float white=liveCue.w;
            float latticeOn=smoothstep(70.,84.,media)*(1.-smoothstep(239.,247.,media));
            vec2 diag=vec2(pos.x+pos.y,pos.x-pos.y)/3.75;
            vec2 edge=abs(fract(diag+.5)-.5);
            float wire=1.-smoothstep(.018,.04+min(.14,aa),min(edge.x,edge.y));
            float fadeGrid=1.-smoothstep(.87,1.,max(abs(pos.x)/31.,abs(pos.y)/16.));
            float sweep=.49+.51*cos(.39*pos.x+.24*pos.y+media*1.92);
            vec3 dots=mix(vec3(.87,.93,1.),vec3(1.,.037,.018),liveCue.x);
            c=c*.23+dots*fadeGrid*(gobo*(.19+.53*sweep)+wire*latticeOn*(.16+.33*sweep+.39*white));
            c+=vec3(1.,.71,.086)*liveCue.z*smoke*(.023+.21*pow(rays,15.));
          }
          if(number==27.){
            vec2 d=abs(pos)-vec2(38.9,18.9);
            float ring=length(max(d,0.))+min(0.,max(d.x,d.y));
            float rim=exp(-abs(ring-6.46)*3.8);
            float pass=pow(.5+.5*cos(7.*f-2.29*media),4.);
            vec3 gold=mix(vec3(1.,.63,.19),vec3(1.,.049,.007),liveCue.x);
            c=c*.085+gold*(rim*(.22+.89*liveCue.z+.61*pass)+.14*smoke*gobo);
            c+=vec3(.46,1.,.046)*gobo*liveCue.y*pass*.51;
            c+=vec3(1.,.94,.83)*liveCue.w*(.13*smoke+.92*rim);
          }
          if(number==18.||number==19.||number==21.){
            vec2 edge=abs(pos)-vec2(38.9,18.9);
            float dist=length(max(edge,0.))+min(0.,max(edge.x,edge.y));
            float rim=exp(-abs(dist-6.48)*3.9);
            float pass=.5+.5*cos(f*8.-media*1.82);
            if(number==18.){
              vec3 trim=mix(vec3(.98,.014,.006),vec3(.063,.69,1.),liveCue.y);
              trim=mix(trim,vec3(1.,.52,.21),liveCue.z);
              c=c*.12+trim*(.013*smoke+rim*(.25+.64*pass+liveCue.w))*smoothstep(79.,86.,media);
            }else if(number==19.){
              float ember=pow(.5+.5*cos(1.46*dist+media*2.22+smoke*6.),7.);
              c=c*.105+vec3(1.,.25,.021)*liveCue.x*ember*smoke*.47;
              c+=vec3(1.,.65,.34)*rim*(.086+liveCue.y*(.35+.54*pass)+liveCue.w);
            }else{
              c=c*.088+mix(vec3(.8,.95,1.),vec3(.02,.42,1.),liveCue.y)*rim*liveCue.z*(.22+.58*pass);
              c*=smoothstep(81.,83.,media);
            }
          }
          if(number==24.){
            float washBand=.5+.5*cos(.18*pos.x+.16*pos.y+.26*t+smoke*2.);
            c=mix(vec3(.01,.17,.34),vec3(.56,.051,.13),washBand)*(.18+.61*smoke);
            vec2 dotGrid=fract(pos/3.1)-.5;
            c+=vec3(.98,.41,.22)*exp(-dot(dotGrid,dotGrid)*43.)*exp(-abs(pos.y)*.17);
          }
          if(number==26.||number==34.||number==6.||number==32.){
            vec2 grid=fract(pos/vec2(5.1,4.42))-vec2(.5);
            float spots=exp(-dot(grid,grid)*11.)*(.56+.42*cos(pos.x*.17-2.*t+pos.y*.39));
            c+=mix(tone1,tone2,.44)*(spots*.65+.12)*panelMoment*(.51+smoke);
          }
          #ifdef FLOOR
            vec2 corner=abs(pos)-vec2(${(apron.width/2-apron.radius).toFixed(3)},${(apron.depth/2-apron.radius).toFixed(3)});
            float boundary=${apron.radius}-length(max(corner,0.))-min(0.,max(corner.x,corner.y));
            float trim=exp(-abs(boundary-1.68)*4.)*.072+exp(-abs(boundary-2.06)*16.)*.18;
            float glint=pow(.5+.5*sin(pos.x*1.21+pos.y*.17+t*.24),6.);
            c+=tone2*(trim+.033*glint)*(1.-opening)*(.67+.36*react.y);
          #endif
          #ifdef DECK
            vec2 edge=abs(pos)-vec2(${deck.half});
            float liftSeam=max(edge.x,edge.y);
            float square=1.-smoothstep(-aa,aa,liftSeam);
            float clearance=smoothstep(0.,.023+aa,abs(liftSeam));
            float contact=exp(-length(max(edge,0.))*2.)*lift*(1.-square);
            if(number==5.){
              float pools=.58+.42*cos(.25*pos.x+t*.3)*sin(.57*pos.y);
              vec3 steel=mix(vec3(.065,.083,.105),vec3(.19,.205,.21),pools);
              c=steel*(.55+.46*smoke)+vec3(.013,.132,.254)*(.55+reflection)*(.36+.5*react.y);
              c+=vec3(.043,.062,.079)*square*lift;
              c*=.68+.32*smoothstep(-.42,.42,sin(pos.x*.14-t*.4));
            }
            if(number==26.){
              float pool=exp(-dot(pos*vec2(.076,.13),pos*vec2(.076,.13)));
              c=mix(c*.55,vec3(.013,.04,.088)*(.43+smoke),.42);
              c+=vec3(.054,.102,.19)*pool*(.68+.29*react.y);
            }
            c*=1.-.77*contact;
            c*=.44+.56*clearance;
            c+=tone2*(.007+.012*lift)*square*exp(-abs(liftSeam+.061)*24.);
          #endif
          if(number==34.&&media<444.){
            float sea=liveCue.x,blue=liveCue.y;
            vec2 edge=abs(pos)-vec2(38.9,18.9);
            float dist=length(max(edge,0.))+min(0.,max(edge.x,edge.y));
            float streak=abs(dist-6.53);
            float chase=pow(.5+.5*cos(f*6.-media*1.65),7.);
            float wave=pos.y+.53*pos.x+1.7*sin(.34*pos.x+media*.49)+smoke*6.;
            float foam=pow(.5+.5*cos(wave*.89+media*.55),7.);
            vec3 glow=mix(vec3(.45,.89,.105),vec3(.086,.47,1.),blue);
            vec3 floorLight=glow*(.009+.105*foam)*(.13+smoke)*sea;
            floorLight+=glow*sea*exp(-streak*2.45)*(.91+.83*chase);
            floorLight+=vec3(.77,.95,1.)*exp(-streak*5.4)*(.12+chase*3.+liveCue.z*.47);
            floorLight+=vec3(.56,.74,1.)*liveCue.z*(.021+.096*smoke*foam);
            c=mix(floorLight,c,smoothstep(403.,444.,media));
          }
          if(number==9.){
            vec2 ripple=pos*.042;
            float swell=texture2D(mist,ripple+vec2(media*.031,-media*.017)).r;
            float contour=exp(-abs(swell-.46+.087*sin(pos.y*.91+media*.55))*22.);
            float front=length(max(abs(pos)-vec2(38.9,18.9),0.));
            float arc=pow(.5+.5*cos(f*5.-media*.67),5.);
            c=vec3(.003,.038,.12)*smoke+vec3(.013,.32,.64)*contour*(.21+arc)*liveCue.x;
            c+=vec3(.29,.65,1.)*exp(-abs(front-6.45)*3.5)*(.4+arc+liveCue.z);
            c+=vec3(.04,.32,.68)*liveCue.y*exp(-abs(radius-23.-3.*sin(media*.68))*1.3);
          }
          if(number==10.){
            vec2 at=pos-vec2(athenaMotion.x,-athenaMotion.y);
            float pool=exp(-.052*dot(at,at));
            float ray=pow(.5+.5*cos(atan(at.x+.001,at.y)*9.+athenaBeat.x*.39),6.);
            float stepLight=exp(-abs(length(at)-3.2-1.19*athenaBeat.y)*1.64);
            float shaft=pow(.5+.5*cos(.76*pos.x+1.29*pos.y-.79*athenaBeat.x),5.);
            vec3 bounce=tone1*(.035+.21*athenaMotion.w*shaft+.09*athenaBeat.y)*(.21+smoke);
            c=(bounce+tone2*(pool*(.28+.42*ray)+stepLight*.49))*(.35+.65*athenaCut.w);
            c+=vec3(.83,.94,1.)*gobo*.23*liveCue.w;
          }
          if(number==15.){
            float hit=smoothstep(71.4,79.,media)*(1.-smoothstep(288.,296.,media));
            vec2 tileUV=fract((pos+.73)/2.62)-.5;
            vec2 span=abs(tileUV);
            float edge=max(span.x,span.y);
            float gap=smoothstep(.006,.027,min(span.x,span.y));
            float fall=1.-smoothstep(.186,.221,edge);
            float pool=exp(-edge*7.)*.15;
            float core=exp(-dot(pos,pos)*.059);
            float stripe=.5+.5*cos(.45*pos.x+media*1.54);
            float white=(.3+.34*stripe+.35*liveCue.w)*(1.-.73*liveCue.z);
            vec3 hot=mix(vec3(1.,.022,.006),vec3(.94,.93,.89),white)*(.54+.64*score.x+react.w);
            vec3 grid=hot*(.005+pool+fall*(.22+.77*gap));
            float zone=1.-smoothstep(.86,1.,max(abs(pos.x)/32.,abs(pos.y)/16.));
            c=mix(c*.42,grid*zone+vec3(.28,.27,.34)*core+vec3(.11,.004,.002)*(1.-zone)*smoke,hit);
          }
          if(number==31.){
            vec2 marks=fract((pos+vec2(1.3,1.5))/vec2(5.1,4.42))-.5;
            float dots=exp(-dot(marks,marks)*19.);
            float pass=.5+.5*cos(.17*pos.x+pos.y*.38-yiCue.x*1.570796);
            float spokes=pow(max(.0,cos(f*8.+media*.57)),8.);
            vec3 paint=mix(vec3(1.,.63,.28),festival((pos.x+pos.y)*.135-yiCue.x),yiLight.x);
            paint=mix(paint,vec3(.6,.31,.97),yiTime.w*.77);
            float fan=yiTime.y;
            c=vec3(.018,.014,.023)+paint*(.026+.19*dots*(.38+.62*pass)+.041*spokes)*(.72+smoke);
            c+=vec3(.16,.105,.21)*(.38+.62*pass)*fan*smoke;
            c=mix(c,vec3(.031,.033,.061)+paint*(.052+.17*spokes)*smoke,.84*yiTime.w);
            // Warm, offset pools of downlight continue across all five
            // horizontal surfaces while both vertical rows are unlit.
            vec2 grid=pos/vec2(6.25,5.72);
            grid.x+=.5*mod(floor(grid.y),2.);
            vec2 pool=fract(grid)-.5;
            float gate=1.-smoothstep(.39,.93,length(pos/vec2(44.,26.)));
            float iris=1.-smoothstep(.16,.49,length(pool));
            vec3 tungsten=mix(vec3(.99,.70,.37),vec3(1.,.92,.91),gate);
            c=mix(c,tungsten*(.036+.085*gate+.84*gate*iris)*(.72+.42*smoke),yiCue.y);
            vec2 ab=abs(pos);
            float rimDist=length(max(ab-vec2(38.9,18.9),0.));
            vec3 edgeLamp=mix(paint,vec3(1.,.81,.4),yiLight.x*(.49+.38*pass));
            c+=edgeLamp*exp(-abs(rimDist-7.1)*3.2)*(.69+yiLight.y)*yiLight.z;
            // Broad pools travelling along the outer apron below the walls.
            vec2 path=vec2(mod(pos.x+7.,14.)-7.,ab.y-18.8);
            float pools=exp(-dot(path*path,vec2(.031,.085)));
            c+=edgeLamp*pools*(.12+.42*pass*pass+.27*yiTime.z)*fan;
            c+=vec3(.74,.84,1.)*(.09+yiLight.y*.87)*exp(-dot(pos,pos)*.031);
            c+=paint*yiTime.z*.12*pass*pass;
            // Broad, dim pools beneath the gold trails as the paper clears.
            vec2 hazeLine=vec2((pos.x+sin(yiCue.x*.26)*9.)*.042,abs(pos.y)*.104-1.77);
            c+=yiTime.w*yiLight.z*(.38+smoke)*(
              vec3(.061,.027,.155)+vec3(.17,.19,.31)*exp(-dot(hazeLine,hazeLine)));
          }
          if(twLight.w>.5){
            // World-space gobo wheels continue over the folded leaves.
            float phase=twCue.y*1.570796;
            float angle=.17*sin(phase*.31);
            vec2 wheel=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*pos;
            vec2 cell=wheel/vec2(6.82,5.37)+vec2(.51*sin(phase*.47),.69*cos(phase*.31));
            cell.x+=.5*floor(cell.y);
            cell+=.16*sin(wheel.yx*vec2(.26,.44)+phase*vec2(.36,-.26));
            vec2 d=fract(cell)-.5;
            float disc=exp(-16.*dot(d,d))+.18*(1.-smoothstep(.16,.47,length(d)));
            float pool=.5+.5*cos(phase+wheel.x*.17+wheel.y*.31);
            float sparkle=.5+.5*cos(f*19.+phase*.33);
            float fan=twCue.w*(.18+1.34*pow(sparkle,6.))*exp(-radius*.08);
            vec3 ivory=mix(vec3(1.,.79,.51),vec3(1.,.94,.85),pool*.72);
            c=vec3(.031,.054,.11)*liveCue.y*(.38+smoke+1.33*disc);
            c+=vec3(.75,.98,.86)*(fan*.37+twCue.w*2.*exp(-dot(pos,pos)*.47));
            c+=ivory*(.018+disc*(.082+.29*pool*pool+.086*twCue.z)+.018*reflection)*
               (.45+.74*smoke)*twLight.x;
            c+=vec3(1.,.55,.18)*.34*twLight.z*exp(-abs(max(abs(pos.x)-45.,abs(pos.y)-25.))*.8);
          }
          if(number==12.){
            vec2 edge=abs(pos);
            float x=mix(pos.x,pos.y,step(edge.y+16.,edge.x));
            float rods=pow(.5+.5*cos(x*3.14159),12.);
            float sweep=.5+.5*cos(.25*x-1.57*cageBeat.x);
            float trail=length(max(edge-vec2(38.9,18.9),0.));
            float stripe=exp(-abs(trail-6.71)*1.73);
            float puddle=exp(-abs(max(edge.x-32.,edge.y-16.))*.26);
            float surge=exp(-abs(length(pos/vec2(46.,26.))-cageBeat.w*3.81)*10.);
            vec3 tint=mix(vec3(.57,.76,.98),vec3(1.,.009,.004),liveCue.x);
            c=tint*(.009+cageState.x*(.068+.33*rods)*puddle+
              stripe*liveCue.z*(.28+.91*sweep)+cageInner.x*sweep*sweep*(.15+.21*cageBeat.y))*(.42+smoke);
            c+=vec3(.87,.89,1.)*(.49*surge+.73*cageState.w+.18*liveCue.w)*(1.-.89*cageRig.w);
            #ifdef DECK
              // The insert stays dark under the white hit. The wave crosses
              // the join onto the stationary tiles without resetting its UVs.
              float r=length(pos);
              float ring=exp(-abs(r-2.2)*14.)+.53*exp(-abs(r-1.21)*18.);
              float track=exp(-abs(abs(pos.x)-.68*pos.y)*13.)*smoothstep(.2,1.2,r);
              float wave=exp(-abs(r-max(0.,media-246.68)*9.8)*2.8)*step(246.68,media);
              float ribs=pow(.5+.5*cos(24.*f+media*.38),9.)*smoothstep(.9,2.2,r);
              c*=.18+.67*smoothstep(2.5,11.,r);
              c+=tint*(ring*(.42+.67*cageBeat.y)+track*.32+.13*smoke+.35*ribs*smoke)*exp(-r*.24);
              c+=vec3(.64,.83,1.)*(.24*exp(-r*r*.68)+wave*.83);
            #endif
          }
          ${floorScore}
          ${airDeck}
          c+=footLight(vec2(pos.x,-pos.y),number,media,smoke);
          // The three illuminated steps release a broken turquoise ribbon
          // over the moving floor. Its edge reaches the lower lamps first.
          if(houseRun.y==8.&&houseRun.w>0.){
            float age=houseRun.x;
            float reach=length(pos*vec2(.82,1.13));
            float ridge=.7*sin(8.*f+.15*reach-2.*age)+.42*sin(3.*f+2.2*age);
            float travel=reach-ridge*smoothstep(1.,16.,reach)-2.11-27.*age;
            float front=exp(-.5*abs(travel));
            float wake=exp(-.10*abs(travel+5.))*smoothstep(-.1,.22,-travel);
            float glints=pow(.5+.5*cos(8.*f+reach*.26+1.73*age),5.);
            float power=smoothstep(0.,.075,age)*(1.-smoothstep(1.5,2.8,age))*houseRun.w;
            c+=power*(vec3(.052,.86,1.24)*front+vec3(.018,.264,.52)*wake*(.28+.93*glints))*(.72+.5*smoke);
          }
          if(wallReady>.5)c+=spillFromWall(smoke);
          c*=.59+.41*tile;
          c*=wash*1.58;
          c=mix(c,vec3(.12,.11,.082)*(.6+smoke)*(.91+.09*tile)/max(.08,level),houseUp);
          if(houseUp>.001){
            // Alternating matte access panels and recessed strips on the
            // light-coloured deck, darker outer service lane.
            vec2 panel=abs(fract(pos/3.2+.5)-.5);
            float grate=(1.-smoothstep(.155,.165+aa,panel.x))*(1.-smoothstep(.17,.18+aa,panel.y));
            float slit=.83+.17*cos(137.*pos.y)*(1.-smoothstep(.01,.04,fwidth(pos.y)));
            #ifdef FLOOR
              c*=1.-houseUp*.7;
            #else
              c*=mix(1.,(1.57-.95*grate*slit),houseUp);
            #endif
          }
          #ifdef DECK
            vec2 column=abs(abs(pos)-vec2(${support.x},${support.z}))-${support.base/2};
            c*=1.-.85*exp(-length(max(column,0.))*2.6);
          #endif
          #ifdef FLOOR
            // Contact shadows at the moving edges and monitors.
            vec2 ab=abs(pos);
            float speaker=100.;
            ${monitors.x.map(x=>`speaker=min(speaker,abs(ab.x-${x}));`).join('\n            ')}
            float monitorDist=length(max(vec2(speaker,abs(ab.y-${monitors.z}))-vec2(.79,.48),0.));
            float side=length(max(ab-vec2(${(deck.width/2).toFixed(1)},${pit.edge.toFixed(1)}),0.));
            side=min(side,length(max(ab-vec2(${(deck.width/2+flipPanel.height).toFixed(1)},${(deck.depth/2).toFixed(1)}),0.)));
            // The lip is flush when parked. A fine dark seam opens into the pit.
            c*=1.-(.42-.29*folded)*exp(-side*10.);
            c*=1.-.85*exp(-monitorDist*5.6);

          #endif
        #endif
        #ifdef RETURN_FACE
          // The reverse of a leaf is a dark case until the floor cue.
          // xy on the folded surface uses the same world grid as the deck.
          vec2 grid=fract(st*vec2(32.,5.));
          float ribs=step(.97,max(grid.x,grid.y));
          c=mix(vec3(.006,.007,.009)*(1.+ribs),c,floorBlend);
        #endif
        #ifdef FASCIA
          c*=1.-.92*opening;
        #endif
        #if defined(RIBBON) || defined(FLIP) || defined(SIDE)
          float endCard=number==35.?smoothstep(131.35,133.26,media):0.;
          if(hold+endCard>0.){
            // Black mesh remains visible between the LED columns, as do the
            // trusses behind the upper rows of the lowered touring screen.
            vec2 uvBill=vec2(-1.);
            vec2 tile=vec2(1.);
            float titleFade=flare;
            #ifdef RIBBON
              vec2 size=vec2(mix(.348,.736,shortFace),1.204);
              vec2 cardUV=(st-vec2(.5,.416))/size+.5;
              vec2 flashUV=(st-vec2(.5,.35))/vec2(mix(.537,.973,shortFace),1.78)+vec2(.5,.657);
              uvBill=mix(cardUV,flashUV,flare);
              tile=vec2(mix(128.,60.,shortFace),33.);
            #endif
            #ifdef FLIP
              // Continue the standby card down the 5 m section.
              float span=mix(${(flipPanel.width/deck.width).toFixed(7)},1.,shortFace);
              vec2 upper=vec2(.5+(st.x-.5)*span,(st.y-1.)*${(flipPanel.height/ribbonHeight).toFixed(7)});
              vec2 idle=(upper-vec2(.5,.416))/vec2(mix(.348,.736,shortFace),1.204)+.5;
              vec2 flash=(upper-vec2(.5,.35))/vec2(mix(.537,.973,shortFace),1.78)+vec2(.5,.657);
              uvBill=mix(idle,flash,flare);
              tile=vec2(mix(128.,60.,shortFace),10.);
            #endif
            #ifdef SIDE
              uvBill=v/vec2(.78,.503)+.5;
              tile=vec2(${(tower.width*2).toFixed(1)},${(tower.height*2).toFixed(1)});
              titleFade=0.;
            #endif
            float inside=step(.0,min(uvBill.x,uvBill.y))*step(max(uvBill.x,uvBill.y),1.);
            float letteringMask=texture2D(bill,clamp(uvBill,.0,1.)).r*inside;
            #if defined(RIBBON) || defined(FLIP)
              letteringMask*=1.-(1.-step(.302,uvBill.y))*flare;
            #endif
            vec2 cell=abs(fract(st*tile+.5)-.5);
            vec2 pixelSpan=fwidth(st*tile);
            vec2 seams=(1.-smoothstep(vec2(.0),vec2(.036)+pixelSpan,cell))*.036/(pixelSpan+.036);
            float frame=max(seams.x,seams.y);
            float diode=.94+.06*sin(st.y*tile.y*75.398)*(1.-smoothstep(.018,.044,pixelSpan.y));
            vec3 blank=vec3(.009,.008,.011)*(.75+haze*.6)*(.98-.84*frame);
            vec3 ink=mix(vec3(.68,.602,.59),vec3(2.95,.155,.016),titleFade);
            vec3 board=blank+ink*letteringMask*diode*(1.-.2*frame);
            #ifdef RIBBON
              float veil=.985-.48*smoothstep(.54,1.,st.y)*(1.-frame);
              alpha=mix(alpha,mix(veil,1.,letteringMask),hold+endCard);
            #endif
            #ifdef SIDE
              board*=1.-.97*flare;
            #endif
            c=mix(c,board,hold);
            c+=endCard*letteringMask*diode*(1.-.25*frame)*vec3(1.55,.96,.42);
          }
        #endif
        #ifdef SIDE
          vec2 cases=st*vec2(${(tower.width*2).toFixed(1)},${(tower.height*2).toFixed(1)});
          if(sealInk>=0.){
            vec3 mark=texture2D(sealMap,st).rgb;
            // Reserve headroom for the luminous white background. Compress
            // the midtones so the bevels survive the final film curve.
            vec3 silver=.55*pow(mark,vec3(3.35));
            gl_FragColor=vec4(silver*sealInk*modules(cases*.5)+.0012,0.);
            return;
          }
          float cabinet=fract(sin(dot(floor(cases),vec2(37.3,15.9)))*758.29);
          float mask=modules(cases*.5);
          vec3 idle=vec3(.0021,.0023,.0031)*(1.+.25*air);
          idle+=houseUp*vec3(.022,.026,.033)*(.91+.16*cabinet);
          float gain=mix(.92,.8+.27*level,1.-opening)*portraitGain;
          gl_FragColor=vec4((idle+c*gain)*mask,0.);
          return;
        #endif
        #if defined(RIBBON) || defined(FLIP)
          #ifdef FLIP
            const float panelHeight=${flipPanel.height.toFixed(2)};
            alpha=0.;
          #else
            const float panelHeight=${ribbonHeight.toFixed(2)};
          #endif
          c*=.97*modules(st*vec2(mix(64.,32.,shortFace),panelHeight));
        #endif
        float displayLevel=level;
        #ifdef RIBBON
          if(number==16.||number==18.)displayLevel=max(.8,level);
          displayLevel=mix(displayLevel,.9,recap);
        #endif
        vec3 outputLight=c*(1.+.49*burst)*displayLevel+vec3(.0012);
        #if (defined(DECK) || defined(FLOOR)) && !defined(RETURN_FACE)
          if(cageInner.y>.001){
            // Square floor pixels have their own dimmer. Average the
            // footprint at grazing angles so the rows survive a long shot.
            vec2 grid=pos/vec2(2.56,2.32);
            vec2 cell=floor(grid)+.5;
            vec2 local=grid-cell;
            vec2 footprint=min(fwidth(grid),vec2(1.));
            vec2 size=vec2(.085,.067)+.44*footprint;
            float core=exp(-dot(local/size,local/size))*.0057/(size.x*size.y);
            float halo=exp(-dot(local,local)*22.);
            float sweep=.5+.5*cos(.73*abs(cell.x)+.87*cell.y-3.14159*cageOuter.w);
            float crossFade=smoothstep(.29,.96,sweep);
            float fill=smoothstep(8.5,12.,abs(cell.x)+12.*cageInner.z);
            float checker=mod(cell.x+cell.y,2.);
            float power=mix(.14,.97,fill)*(.18+.82*crossFade+.18*checker);
            vec3 hue=mix(vec3(1.,.58,.3),vec3(.88,.95,1.),.27+.44*checker+.24*sweep);
            // A rectangular wave reaches all four lips in 0.21 s.
            float reach=max(abs(cell.x)/15.,abs(cell.y)/8.);
            float ring=1.-smoothstep(.009,.063,abs(cageRhythm.w-.21*reach));
            float spark=1.-step(.5,mod(floor(abs(cell.x))+floor(abs(cell.y))-cageRhythm.z,4.));
            power+=ring*(.52+.44*cageRhythm.x)+.51*spark*cageRhythm.y;
            // Leave the insert's centre clear around the performer.
            power*=.17+.83*smoothstep(1.95,6.3,length(pos));
            hue=mix(hue,vec3(.66,.91,1.),ring);
            #ifdef FLOOR
              power*=.82*(1.-smoothstep(.81,1.,length(max(abs(pos)-vec2(38.9,18.9),0.))/7.6));
            #endif
            outputLight+=hue*power*cageInner.y*(8.3*core+.25*halo)*min(1.,wash*5.3);
          }
        #endif
        #if defined(RIBBON) || defined(FLIP)
          outputLight=mix(outputLight,vec3(.0012),sealDark);
        #endif
        #ifdef RIBBON
          gl_FragColor=vec4(outputLight*alpha,1.-alpha);
        #else
          gl_FragColor=vec4(outputLight,alpha);
        #endif
      }`})
}
