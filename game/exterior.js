import * as T from './lib/three.module.min.js'
import {standPoint,roofHeight} from './layout.js'
export {roofHeight,openingRadius} from './layout.js'
import {houseWave,isHouseFilm} from './house-cues.js'
import {weather} from './weather-cues.js'
import {plaza} from './plaza.js'
import {waterJets,pondMask} from './plaza-water.js'
import {pondUniforms,poolLevel} from './pool-mirror.js'
import {shellCount,skyLights} from './sky-fire.js'
import {roseTurn} from './sky-rose.js'
import {gliderLights} from './paper-flight.js'
import {eaveScore} from './eave-rain.js'
import {prismLights,prismTurn} from './prism-sky.js'

// The stadium is an artistic extension of the existing elliptical seating
// plan. In particular the inner roof follows the 176 steel bents in venue.js.
const {sin,cos,PI}=Math,tau=2*PI
const segments=352
function envelope(u,pool){
  skyLights(u)
  prismLights(u)
  const positions=[],atlas=[],faces=[]
  function band(zone,profile){
    // Duplicate the seam vertices to keep the UV wrap off the triangles.
    for(let j=0;j<profile.length;j++){
      for(let i=0;i<=segments;i++){
        const f=i/segments,a=tau*f,k=positions.length/3
        const [r,h,v]=profile[j](a)
        positions.push(...standPoint(a,r,h));atlas.push(f,v,zone)
        if(i&&j)faces.push(k-segments-2,k-1,k,k-segments-2,k,k-segments-1)
      }
    }
  }
  const fixed=([r,h,v])=>()=>[r,h,v]
  band(0,Array.from({length:19},(_,i)=>a=>{
    const v=i/18
    return [6+48*v,roofHeight(a,v),v]
  }))
  band(1,[a=>[6,roofHeight(a,0)-2.52,0],a=>[6,roofHeight(a,0),1]])
  band(1,[[54,51.54,0],[56,51.24,.17],[58,50.34,.38],[59.2,48.8,.67],[59.6,46.6,1]].map(fixed))
  // Corrugated pearlescent rain screen over a recessed glass gallery.
  band(2,Array.from({length:15},(_,i)=>a=>{
    const v=i/14
    const fold=.79*cos(88*a+v*3.9)
    return [59.6-5.1*v*v+sin(PI*v)*(1.94+fold),46.6-29.3*v+v*(2.76*cos(4*a)-2.1*cos(2*a)),v]
  }))
  const hem=a=>17.3+2.76*cos(4*a)-2.1*cos(2*a)
  band(1,[a=>[54.5,hem(a),0],a=>[54.4,hem(a)-1.1,.41],a=>[51.5,hem(a)-1.27,1]])
  band(3,[a=>[51.5,hem(a)-1.27,0],a=>[51.5,9.35,1]])
  band(4,[[51.5,9.35,0],[61.3,8.8,.76],[61.3,7.75,1]].map(fixed))
  band(3,[[61.3,7.75,0],[54,7.1,.08],[53.5,1.4,1]].map(fixed))
  const step=[fixed([53.5,1.4,0]),fixed([59.9,1.4,.3])]
  for(let j=0;j<9;j++){
    step.push(fixed([59.9+j*.49,1.24-j*.16,.32+j*.074]),fixed([60.39+j*.49,1.24-j*.16,.34+j*.074]))
  }
  band(5,step)
  // Short sections keep the polar paving and paths registered to the lights.
  band(6,[63.7,80,96,112,126,142,151,168,186,203,221,242,270,355,570,960].map(r=>fixed([r,poolLevel,r])))
  const g=new T.BufferGeometry()
  g.setIndex(faces)
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('atlas',new T.Float32BufferAttribute(atlas,3))
  g.computeVertexNormals()
  return new T.Mesh(g,new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{...u,...pool},
    vertexShader:`
      uniform vec4 shellPoint[${shellCount}];
      uniform vec3 shellLight[${shellCount}];
      uniform float fireOn;
      attribute vec3 atlas;
      varying vec3 site,facade,axis,skyBounce;
      void main(){
        site=position;facade=atlas;axis=normal;
        skyBounce=vec3(0.);
        // Interpolate the broad illumination across the folded cladding.
        // The phase and dye belong to each break, even in a three-hit run.
        if(fireOn>.5&&(atlas.z<5.5||atlas.y<146.)){
          for(int i=0;i<${shellCount};i++){
            vec4 source=shellPoint[i];
            vec3 d=source.xyz-position;
            float reach=1700./(1500.+dot(d,d));
            skyBounce+=shellLight[i]*source.w*reach*reach*5.4;
          }
        }
        gl_Position=projectionMatrix*viewMatrix*vec4(site,1.);
      }
    `,
    fragmentShader:`
      ${exteriorLight}
      ${pondMask}
      varying vec3 site,facade,axis,skyBounce;
      uniform sampler2D poolSky;
      uniform mat4 poolView;
      uniform float poolGain;
      uniform vec4 shellPoint[${shellCount}];
      uniform vec3 shellLight[${shellCount}];
      uniform float fireOn;
      uniform sampler2D mist;
      float rim(float t,float r){
        float aa=clamp(fwidth(t)*.55,.0001,.49);
        return (1.-smoothstep(r-aa,r+aa,abs(fract(t+.5)-.5)))*min(1.,r/aa+.42);
      }
      float lamp(float x,float spread){
        return exp(-abs(x)*spread);
      }
      // Reflect the gallery in shallow pools. Intersect the reflected ray
      // with the curved facade without a second scene or render target.
      vec3 poolLight(vec3 eye,float a,float v,vec3 show){
        vec2 ripple=vec2(37.*a,.091*v);
        float x=texture2D(mist,.82*ripple+vec2(.042,-.074)*media).r-.5;
        float y=texture2D(mist,vec2(.49,2.2)*ripple-vec2(.027,-.109)*media).r-.5;
        // Two oblique capillary trains over the longer radial waves.
        // Evaluate in metres so the wavelength stays constant between
        // entrances and attenuate anything smaller than a pixel.
        vec2 phase=vec2(dot(site.xz,vec2(3.81,1.77)),dot(site.xz,vec2(-2.74,6.62)));
        phase+=vec2(4.3*x,4.*y)+vec2(2.16,-3.74)*media;
        vec2 cap=sin(phase)*(1.-smoothstep(vec2(1.),vec2(5.),fwidth(phase)));
        float wave=sin(v*4.32+4.*x-media*1.07)+.62*sin(v*7.8+24.*a+5.*y+media*1.9);
        wave=.78*wave+dot(cap,vec2(.42,.22));
        vec2 axes=vec2(154.,124.);
        vec2 origin=site.xz/axes,ray=-eye.xz/axes;
        float aa=dot(ray,ray),bb=dot(origin,ray);
        float disc=bb*bb-aa*(dot(origin,origin)-1.);
        float t=(-bb-sqrt(max(0.,disc)))/max(aa,.00000001);
        vec2 at=origin+t*ray;
        float h=t*eye.y+wave*2.6+y*17.;
        float az=atan(at.x,at.y+.0001)+.008*wave+.029*x+.0034*cap.x;
        float mirror=smoothstep(.0,.15,disc*18000.)*step(0.,t);
        float bank=smoothstep(10.,23.,h)*(1.-smoothstep(47.,53.,h));
        float fold=.51+.49*cos(88.*az+.135*h+6.*y);
        float trim=lamp(h-49.,.35)+.54*lamp(h-9.,.73);
        float panes=pow(.5+.5*cos(16.*az+2.5*x),6.);
        float shimmer=clamp(.57+1.42*y+.24*wave,.06,1.38);
        float fr=pow(1.-clamp(eye.y,0.,1.),4.);
        vec3 blue=vec3(.003,.008,.014)+vec3(.011,.015,.029)*fr;
        vec3 image=wash(az)*(.19*bank*(.16+.84*fold)+.38*trim);
        if(eaveClock.w>.001){
          float sheet=eaveGlow(az);
          float fleck=pow(.5+.5*cos(176.*az+.71*h+7.8*x),4.);
          image+=eaveDye*sheet*(.26+1.18*fleck)*(bank+.55*lamp(h-49.,.08));
        }
        image+=vec3(.207,.114,.053)*panes*(lamp(h-6.,.16)+.27*lamp(h-44.,.14));
        vec3 glow=show*(.024+.043*skyStage.w)*(.72+.28*fold);
        vec3 sky=vec3(0.);
        // Reflected view direction, disturbed by two crossing trains of
        // waves. Vertical streaks widen as a shell decays and falls.
        vec3 r=normalize(vec3(-eye.x,eye.y,-eye.z)+vec3(.024*x,.046*wave+.104*y,.031*y)
                         +vec3(.013*cap.x,.034*cap.y,.011*cap.x));
        float gap=mix(1.,smoothstep(34.,55.,h),mirror);
        if(fireOn>.5){
          for(int i=0;i<${shellCount};i++){
            float energy=shellPoint[i].w;
            if(energy<.0001)continue;
            vec3 aim=normalize(shellPoint[i].xyz-site);
            vec3 d=r-aim;
            // Cross-track error is narrow, while wave slope spreads the
            // highlight along the projected direction of the source.
            float lateral=d.x*aim.z-d.z*aim.x;
            float lobe=dot(d,d)+6.*lateral*lateral;
            float spread=1.-smoothstep(.13,.94,energy);
            float sparkle=exp(-lobe*(198.-124.*spread));
            float halo=exp(-17.*lobe);
            sky+=shellLight[i]*energy*(.58*halo+2.7*sparkle);
          }
          sky*=.23+.77*gap;
        }
        if(prism.y>.001){
          // A skewed silhouette in the ripples. Intersect the reflected
          // view with the vertical plane across the gem, keeping the
          // wider crown above its taper and suppressing the hidden tip.
          float range=length(site.xz);
          vec2 facing=-site.xz/range;
          float f=dot(r.xz,facing);
          float z=range/max(.01,f);
          float across=z*dot(r.xz,vec2(-facing.y,facing.x));
          float dy=r.y*z-98.;
          float radius=min(51.+1.18*dy,51.-1.19*dy);
          float d=abs(across)-radius;
          float mask=smoothstep(.17,.28,f)*(1.-smoothstep(-7.,5.,d))*(1.-smoothstep(14.,25.,dy));
          float glint=.5+.5*cos(8.*(a-stoneAngle(prism.x))+.1*across+.052*dy);
          float gleam=.49*exp(-.14*abs(d))+.38*pow(glint,5.)+.16*prism.w;
          sky+=vec3(1.,.062,.32)*(.31+.69*gap)*mask*prism.y*prism.z*(.13+gleam);
        }
        if(airWave.w==${weather.lanterns}.&&air.z>.001){
          // The returning lamps form eight lobes over the stands. Their
          // long amber glints break into individual points on the water.
          float phi=atan(-r.x,-r.z+.001);
          float fleck=texture2D(mist,vec2(7.*phi+.055*wave,1.4*r.y-.014*air.y)).g;
          float lobe=pow(.5+.5*cos(8.*phi+.51*sin(3.*phi)+1.42*x),2.);
          float crest=lanternFront(a)+airPair.z*(.51+.49*lobe);
          float foil=smoothstep(.26,.79,fleck+.097*wave);
          float strand=lamp(r.y-.41-.19*lobe,4.6);
          vec3 lantern=mix(vec3(.32,.61,1.),vec3(1.,.41,.083),smoothstep(112.81,120.49,air.y));
          if(air.y<144.98){
            float lift=sin(2.*phi-.105*(air.y-97.4));
            strand=lamp(r.y-.36-.078*lift,6.1);
            lobe=.48+.41*lift;
          }
          sky+=lantern*strand*foil*(.16+.49*lobe+.36*crest)*air.z*
            (.54+.46*gap)*(1.-.57*airPair.x);
        }
        if(airWave.w==${weather.paper}.&&airWave.z>.001){
          for(int j=0;j<3;j++){
            if(gliders[j].w<.001)continue;
            vec3 aim=normalize(gliders[j].xyz-site);
            float lift=length((r-aim)*vec3(.88,.41,.88));
            float flash=.32+.68*pow(.5+.5*cos(wave*5.+x*4.2),2.);
            sky+=vec3(1.,.61,.17)*gliders[j].w*exp(-12.5*lift)*flash*gap;
          }
        }
        if(airWave.w==${weather.rose}.&&air.y>155.61){
          float phi=atan(-r.x,-r.z+.001)-roseAngle(air.y);
          float folded=.5+.5*cos(11.*phi+.31*wave);
          float top=lamp(r.y-.46-.076*folded-.15*airWave.z,7.);
          float rim=lamp(r.y-.28-.11*folded+.013*wave,16.);
          float ripple=.49+.51*gap;
          sky+=(vec3(1.,.026,.11)*top*(.42+.58*folded)+
            vec3(1.,.38,.079)*rim*folded)*roseLift(air.y)*ripple;
        }
        if(airWave.w==${weather.snow}.&&air.w>.01){
          // Broken turquoise streaks below the upper aurora. The water
          // continues to move when the falling snow freezes in midair.
          float phi=atan(-r.x,-r.z+.001);
          float height=.34+.078*sin(4.*phi-.18*air.y)+.026*wave;
          float band=lamp(r.y-height,9.);
          float peak=lamp(r.y-height-.13,7.);
          float gleam=.55+.45*cos(31.*phi+wave+4.*x);
          sky+=(band*vec3(.007,.37,.42)+peak*vec3(.17,.04,.31))*gleam*air.w*(.53+.47*gap);
        }
        if(airWave.w==${weather.gold}.&&air.w>.01){
          float phi=atan(-r.x,-r.z+.001);
          float fan=pow(.5+.5*cos(16.*phi+wave*.41),3.);
          float spark=.5+.5*cos(.74*v+47.*phi+air.y*1.8+1.6*wave);
          sky+=mix(airLow,airHigh,fan)*lamp(r.y-.43,5.)*(.14+.7*fan)*air.w*spark*(.47+.53*gap);
        }
        if(airWave.w==${weather.phoenix}.&&airPair.w>.001){
          vec3 aim=normalize(airPair.xyz-site);
          float lateral=r.x*aim.z-r.z*aim.x;
          float width=dot(r-aim,r-aim)+3.6*lateral*lateral;
          float tear=.5+.5*sin(7.1*wave+104.*lateral+1.93*media);
          sky+=airPair.w*(.27+.73*gap)*(.51*exp(-23.*width)*airLow+
            (1.14+tear)*exp(-164.*width)*airHigh);
        }
        if(airWave.w==${weather.reef}.&&airPair.z>0.){
          float phi=atan(-r.x,-r.z+.001);
          float arc=abs(sin(phi*(1.+airPair.y)+.14*wave));
          float tide=.32+.23*air.w-.13*arc+.03*wave;
          float flash=.5+.5*cos(6.*wave+64.*phi-4.79*airPair.x);
          sky+=mix(airLow,airHigh,flash)*(.41+.59*gap)*lamp(r.y-tide,8.)*
            (.35+.55*flash)*air.w;
        }
        if(airWave.w==${weather.sea}.){
          // Reflected glints follow each animal even when they cross in
          // projection. Widen along the ripples, not across both paths.
          for(int i=0;i<2;i++){
            float rise=skyPair[i].w;
            if(rise<=.001)continue;
            vec3 aim=normalize(skyPair[i].xyz-site);
            vec3 delta=r-aim;
            float crossTrack=delta.x*aim.z-delta.z*aim.x;
            float fall=dot(delta,delta)+2.14*crossTrack*crossTrack;
            float fleck=.54+.46*sin(8.4*wave+1.9*media+57.*crossTrack);
            float spread=exp(-17.*fall)+3.2*exp(-114.*fall)*fleck;
            vec3 tint=i==0?vec3(1.,.57,.12):vec3(.037,.79,1.);
            sky+=tint*spread*rise*(.15+.85*gap);
          }
        }
        if(airWave.w==${weather.duet}.&&air.w>.001){
          // Break up each reflection separately as its source crosses
          // the roof, instead of tinting both sides of the pool at once.
          for(int i=0;i<2;i++){
            vec3 aim=normalize(skyPair[i].xyz-site);
            float side=r.x*aim.z-r.z*aim.x;
            float width=dot(r-aim,r-aim)+2.1*side*side;
            float bands=.62+.38*cos(81.*side+wave+2.1*media);
            float strength=(.41*exp(-38.*width)+1.2*exp(-155.*width)*bands)*skyPair[i].w;
            sky+=(i==0?airLow:airHigh)*strength*(.38+.62*gap);
          }
        }
        // The real upper show provides the reflection. Keep a softer
        // analytic footprint for the long, broken streaks at grazing angles.
        if(poolGain>.0){
          vec4 clip=poolView*vec4(r,0.);
          vec2 uv=.5+.5*clip.xy/max(.0001,clip.w);
          vec2 border=min(uv,1.-uv);
          float fit=smoothstep(.002,.046,min(border.x,border.y))*step(.001,clip.w);
          vec3 reflected=textureLod(poolSky,uv,.37+.63*abs(wave)).rgb;
          float strength=fit*poolGain*smoothstep(-.07,.08,r.y);
          vec3 stain=reflected/(1.+.37*reflected);
          sky*=1.-.34*strength;
          sky+=stain*(.13+.87*gap)*strength*(.58+.3*fr);
        }
        return blue+shimmer*((glow+image*mirror)*(.14+.86*fr)+sky*(.26+.74*fr));
      }
      void main(){
        float u=facade.x,v=facade.y,j=facade.z,a=6.2831853*u;
        vec3 look=cameraPosition-site;
        float range=length(look);
        vec3 n=normalize(axis),eye=normalize(look);
        float reflection=pow(1.-min(abs(dot(n,eye)),1.),4.);
        float az=dot(normalize(vec3(-.75,.65,.01)),n);
        float moon=.38+.62*clamp(az,0.,1.);
        vec3 silver=vec3(.022,.029,.044)*(.45+.77*moon+.3*reflection+2.8*houseUp);
        float flicker=pow(.5+.5*cos(4.*a-media*.79),2.);
        vec3 show=wash(a);
        float block=abs(fract(u*16.+.5)-.5);
        float entry=1.-smoothstep(.08,.145,block);
        vec3 c;
        if(j<.5){
          // Standing-seam aluminium panels, colour reflected off the opening.
          float cell=fract(176.*u);
          float rib=rim(176.*u,.055);
          float fold=.69+.21*cos(cell*6.283)+.2*rim(u*44.,.32);
          float strip=rim(u*88.,.062);
          float trench=1.-.63*rim(v*9.,.023);
          float sh=pow(.5+.5*cos(6.*a+v*3.8-.6*media),3.);
          c=silver*trench*(fold+.48*rib);
          c+=show*(.041+.21*strip+.098*sh)*exp(-v*3.);
          c+=show*(.32+.62*rib)*lamp(v-.016,175.);
          c+=show*(.042+.04*flicker)*lamp(v-.99,18.);
          c+=vec3(.27,.2,.14)*rib*lamp(v-.31,226.);
        }else if(j<1.5){
          c=silver*(.95-.61*rim(176.*u,.052));
          c+=show*(.93*lamp(v-.19,19.)+.4*lamp(v-.38,26.)+.32*lamp(v-.82,15.));
          c+=vec3(.65,.41,.21)*rim(u*88.,.16)*lamp(v-.77,14.);
        }else if(j<2.5){
          float z=88.*u+.62*v;
          float curtain=.405+.395*cos(6.283*z);
          float seam=rim(z,.043);
          float sweep=.58+.183*sin(a*4.+.5)-.112*cos(a*2.+.48);
          float band=lamp(v-sweep,9.);
          float braid=lamp(v-.84+sweep*.63,33.);
          float fin=1.-smoothstep(.085,.135,abs(fract(2.*z)-.5));
          float luminous=.13+.36*pow(.5+.5*cos(4.*a-.88*media-3.*v),3.);
          c=silver*(.51+curtain+.77*fin)+.065*reflection*vec3(.45,.57,.75);
          c+=show*(.07+.93*curtain)*(band*.33+(.7*fin+.24)*luminous+.094*braid);
          c+=mix(show,vec3(.43,.44,.51),.44)*(.42*lamp(v-sweep,84.)+.29*braid);
          c*=1.-.43*seam;
          c+=show*(.12*lamp(v,21.)+.17*lamp(1.-v,17.));
          if(eaveClock.w>.001){
            float ember=eaveGlow(a);
            float flute=pow(.5+.5*cos(176.*a+v*1.6),3.);
            float falloff=.87-.62*v;
            c=c*(1.-min(.74,.69*ember))+eaveDye*ember*falloff*(.14+.34*flute);
          }
        }else if(j<3.5){
          float pane=floor(u*352.);
          float light=.4+.6*random(vec2(pane,1.));
          float mullion=max(rim(u*352.,.055),rim(v*2.,.038));
          float glow=.012+lamp(v-.1,4.)*.092+lamp(v-.32,74.)*.25;
          c=silver*(.43+.32*reflection)+light*glow*vec3(.96,.57,.27)*(.53+.88*entry);
          c+=show*(.014+.086*pow(abs(cos(u*502.65)),8.));
          c=mix(c,silver*.63,mullion);
          c+=vec3(1.,.62,.33)*rim(u*176.,.13)*lamp(v-.1,56.);
        }else if(j<4.5){
          c=silver*(.57+.21*rim(u*88.,.06))+.018*show;
          c+=mix(vec3(.52,.31,.136),show,.56)*(.091*entry+1.4*lamp(v-.84,31.));
        }else if(j<5.5){
          c=silver*(.34+.19*cos(v*85.))+vec3(.18,.098,.04)*entry*rim(v*13.5,.18);
        }else{
          // Paving, access walks, tree belts and the orbital road.
          float street=1.-smoothstep(7.46,7.8,abs(v-131.));
          float path=1.-smoothstep(.096,.118,block);
          float bed=smoothstep(83.4,84.,v)*(1.-smoothstep(120.,121.,v))*(1.-path);
          float tiles=max(rim(u*384.,.022),rim(v*.57,.028));
          float pool=lamp(v-76.,.15)*pow(.5+.5*cos(64.*a+3.14159),3.);
          float spill=lamp(v-64.,.064)*(.47+.49*cos(16.*a));
          vec3 stone=vec3(.012,.015,.024)*(1.+.51*path-.4*tiles+1.2*houseUp);
          c=mix(stone,vec3(.0027,.008,.008),bed);
          c+=vec3(.91,.59,.29)*(.056*pool+.092*spill+.37*rim(v/40.,.003)*path);
          c+=.019*show*lamp(v-64.,.078)*(.54+.46*flicker);
          c+=vec3(.17,.12,.08)*(.42*lamp(v-83.,4.8)+lamp(v-122.,5.7))*(1.-path);
          float divider=.24*rim((v-131.)*.255,.019)*step(.47,fract(170.*u));
          c=mix(c,vec3(.006,.007,.011)+vec3(.128,.117,.095)*divider,street);
          if(v>141.&&v<266.){
            // Sixteen radial walks line up with the entrance portals.
            float along=block*(v+79.)*.392699;
            float end=max(151.-v,v-225.);
            float pond=pondEdge(block,v);
            float aa=clamp(fwidth(pond)*.55,.042,1.8);
            float walk=1.-smoothstep(.067,.079,block);
            float green=smoothstep(.365,.385,block)*(1.-smoothstep(.2,1.,end));
            float seam=max(rim(v*.8,.018),rim(along*.5,.014));
            float brush=texture2D(mist,site.xz*.037).r;
            float posts=exp(-.43*abs(along-.059*(v+79.)*.392699));
            float lit=pow(.5+.5*cos((v-154.)*.523599),6.);
            vec3 amber=vec3(1.,.524,.207);
            c=vec3(.016,.019,.026)*(.78+.34*walk-.21*seam+.34*brush);
            c=mix(c,vec3(.002,.009,.006)*(.64+brush),green);
            c+=amber*(.073*lit+.025)*posts+show*.016*walk;
            c+=mix(amber,show,.38)*(.052*lamp(pond-.36,1.7)+.29*lamp(pond-.19,11.));
            vec3 water=poolLight(eye,a,v,show);
            c=mix(water,c,smoothstep(-aa,aa,pond));
            c+=amber*.062*lamp(v-143.,.31)+.036*amber*lamp(v-233.,.35);
            c*=1.+1.6*houseUp;
          }
          if(v>234.){
            vec2 grid=abs(fract((site.xz+23.)/46.)-.5);
            float road=max(grid.x,grid.y);
            vec2 cell=floor((site.xz+23.)/46.);
            float lit=random(cell);
            float glow=pow(.5+.5*cos(75.4*min(grid.x,grid.y)),3.);
            float garden=texture2D(mist,site.xz*.019).r;
            vec3 blockColor=mix(vec3(.002,.007,.006),vec3(.009,.012,.018),lit)*(.52+garden);
            vec3 city=mix(blockColor,vec3(.006,.008,.012),smoothstep(.398,.419,road));
            city+=vec3(.076,.045,.026)*lamp(road-.414,88.)*(.12+glow)*(.47+.91*lit);
            city+=vec3(.017,.013,.009)*rim(road-.49,.0021)*step(.4,fract(min(grid.x,grid.y)*13.));
            c=mix(c,city,smoothstep(234.,257.,v));
          }
        }
        // Short trails run from the entrances up the folded screen,
        // following the wave that leaves each illuminated seat bank.
        if(airWave.w==${weather.lanterns}.&&air.z>.001){
          float crest=lanternFront(a);
          float y=clamp(site.y/53.,0.,1.);
          float glint=exp(-abs(airWave.x-1.26*y-.85*pow(abs(sin(2.*a)),2.))*3.1);
          float beat=airWave.y*glint;
          float gold=pow(.5+.5*cos(16.*a-6.8*y+.41*air.y),4.);
          float street=lamp(v-72.,.067)*(.024+.051*entry);
          float spill=j>5.5?street:(j<.5?.028*lamp(v,.92):.027+.051*entry);
          float echo=exp(-abs(airPair.y*2.45-1.4*y-.76*pow(abs(sin(a)),2.))*4.);
          vec3 dusk=mix(vec3(1.,.465,.103),vec3(.018,.67,.81),airPair.w*(1.-.59*y));
          c+=dusk*air.z*spill*(.49+gold+crest+2.1*beat)*(1.-.41*airPair.x);
          c+=vec3(.86,.59,.23)*airPair.z*echo*spill*4.;
        }
        if(fireOn>.5){
          float fins=.5+.5*cos(a*88.+3.9*v);
          float gain=j<.5?.65:j<1.5?.76:j<2.5?.24+.81*fins:j<5.5?.19:.076;
          c+=skyBounce*gain;
        }
        gl_FragColor=vec4(fogged(c,range),1.);
      }
    `
  }))
}

// Linear HDR values. Normalise the performance dyes to keep the skin legible
// without competing with a direct view of the effects in the opening.
const exteriorLight=`
  ${eaveScore}
  ${prismTurn}
  ${roseTurn}
  uniform vec4 prism;
  uniform float media,houseUp,level,recap,hold;
  uniform vec4 showMix,showDrive,showBeat,seatRun;
  uniform vec3 showTint;
  uniform vec3 rigTint,bowlTint,airLow,airHigh;
  uniform vec4 scoreMix,air,airWave,airPair,skyStage;
  uniform vec4 skyPair[2];
  uniform vec4 gliders[3];
  float random(vec2 v){
    vec3 p=fract(vec3(v.xyx)*vec3(.1031,.11369,.13787));
    p+=dot(p,p.yzx+19.19);
    return fract((p.x+p.y)*p.z);
  }
  vec3 fogged(vec3 c,float range){
    float f=smoothstep(90.,820.,range);
    return mix(c,vec3(.009,.013,.026)*(1.+1.8*houseUp),.88*f);
  }
  float lanternFront(float a){
    float phase=1.85*pow(abs(sin(a)),2.);
    return airWave.y*exp(-3.7*abs(airWave.x-phase-.29));
  }
  vec3 wash(float a){
    float dance=.5+.5*sin(4.*a-.58*media);
    float front=pow(.5+.5*cos(a*3.-scoreMix.z*.7854),4.);
    float hit=scoreMix.y*front;
    vec3 c=mix(bowlTint,rigTint,dance*.61+.11);
    if(skyStage.w>.0)c=mix(c,skyStage.rgb,skyStage.w);
    if(airWave.w>.5)c=mix(c,mix(airLow,airHigh,.11+.37*dance),clamp(air.x+.6*air.w,0.,.84));
    c/=max(.19,max(max(c.r,c.g),c.b));
    float gain=clamp(.18+.78*level+.82*hit,.12,1.52);
    if(airWave.w==${weather.snow}.){
      float arcs=.5+.5*sin(4.*a-.18*air.y);
      c=mix(c,mix(vec3(.19,.11,.95),vec3(.024,.8,1.),arcs),.84*air.w);
      gain+=.22*air.w*(.62+.38*arcs);
    }else if(airWave.w==${weather.phoenix}.){
      float sweep=pow(.5+.5*cos(a-airWave.z),9.)*air.w;
      float spark=pow(.5+.5*cos(5.*(a-airWave.z)-2.5*media),3.);
      c=mix(c,mix(airLow,airHigh,.14+.72*sweep+.12*spark),.87*air.w);
      gain+=.71*sweep*(.66+.34*spark);
    }else if(airWave.w==${weather.reef}.&&airPair.z>0.){
      float crest=pow(.5+.5*cos((2.+airPair.y*2.)*a-3.14*airPair.x),4.);
      float wave=air.w+.8*sin(3.14159*airPair.w);
      c=mix(c,mix(airLow,airHigh,.31+.69*crest),.78*wave);
      gain+=.52*wave*crest;
    }else if(airWave.w==${weather.sea}.){
      // Separate banks answer the lead and the following calf. Keep the
      // moving gold reflection local, retaining blue beyond its wake.
      vec2 radial=vec2(1.19*sin(a),cos(a));
      float gold=exp(-5.6*(1.-dot(normalize(radial),normalize(skyPair[0].xz+.001))))*skyPair[0].w;
      float blue=exp(-7.1*(1.-dot(normalize(radial),normalize(skyPair[1].xz+.001))))*skyPair[1].w;
      c=mix(c,vec3(.035,.75,1.),.79*blue);
      c=mix(c,vec3(1.,.52,.083),.81*gold);
      gain+=.42*(gold+blue);
    }else if(airWave.w==${weather.duet}.){
      // The blue and gold halves exchange banks under the crossing.
      vec2 separation=skyPair[0].xz-skyPair[1].xz;
      float side=dot(vec2(sin(a),cos(a)),separation);
      c=mix(c,mix(airHigh,airLow,smoothstep(-33.,33.,side)),air.w*.9);
      gain+=air.w*(.12+.26*abs(sin(a)));
    }else if(airWave.w==${weather.grove}.&&max(skyPair[0].w,skyPair[1].w)>.0){
      vec2 axis=vec2(sin(a),cos(a));
      float lead=exp(-6.8*(1.-dot(axis,normalize(skyPair[0].xz+.001))))*skyPair[0].w;
      float follow=exp(-6.8*(1.-dot(axis,normalize(skyPair[1].xz+.001))))*skyPair[1].w;
      c=mix(c,vec3(.078,.97,.89),.93*lead);
      c=mix(c,vec3(1.,.41,.079),.91*follow);
      gain+=.58*(lead+follow);
    }else if(airWave.w==${weather.fox}.&&air.y>197.7){
      float wings=pow(.5+.5*cos(9.*a-.68*air.y),3.);
      float k=air.w*smoothstep(197.7,206.46,air.y);
      c=mix(c,mix(vec3(1.,.12,.009),vec3(1.,.66,.26),wings),.92*k);
      gain+=k*(.14+.46*wings+.26*hit);
    }else if(airWave.w==${weather.sand}.&&air.y>255.3){
      float roll=.5+.5*cos(6.*a+1.51*sin(4.*a-.31*air.y)-air.y*.64);
      c=mix(c,mix(vec3(1.,.039,.014),vec3(1.,.72,.69),roll*roll),.93*air.w);
      gain+=air.w*(.19+.35*roll+.29*hit);
    }else if(airWave.w==${weather.gold}.){
      float fan=pow(.5+.5*cos(16.*a),4.);
      float peak=.5+.5*cos(4.*a+air.y*.52);
      c=mix(c,mix(airLow,airHigh,.62*fan+.3*peak),air.w*.78);
      gain+=air.w*(.07+.35*fan*peak);
    }else if(airWave.w==${weather.paper}.&&airWave.z>.001){
      float pass=0.;
      for(int i=0;i<3;i++){
        vec2 dir=normalize(gliders[i].xz+vec2(.001));
        float beam=exp(-8.*(1.-dot(dir,vec2(sin(a),cos(a)))));
        pass+=beam*gliders[i].w;
      }
      c=mix(c,vec3(1.,.73,.36),min(1.,pass));
      gain+=pass*.64;
    }else if(airWave.w==${weather.rose}.&&air.y>155.61){
      float petal=pow(.5+.5*cos(11.*(a-roseAngle(air.y))),2.);
      float gold=airWave.y*exp(-3.1*abs(airWave.x-.24-.86*petal));
      vec3 rose=mix(vec3(.73,.008,.065),vec3(1.,.37,.065),.58*petal+.42*gold);
      c=mix(c,rose,roseLift(air.y)*.86);
      gain+=roseLift(air.y)*(.13+.27*petal+.52*gold);
    }else if(airWave.w==${weather.lanterns}.){
      float light=lanternFront(a);
      vec3 silk=mix(vec3(1.,.23,.041),vec3(1.,.67,.24),.17+.46*dance+.36*light);
      float blue=smoothstep(180.,190.4,air.y)*(1.-smoothstep(192.4,202.01,air.y));
      float frost=smoothstep(83.92,97.4,air.y)*(1.-smoothstep(112.81,120.49,air.y));
      silk=mix(silk,vec3(.19,.46,1.)+vec3(.71,.5,.0)*light,frost*.96);
      float panel=pow(.5+.5*cos(8.*a-.93*air.y),2.);
      silk=mix(silk,vec3(.02,.22,.89),blue*panel*.84);
      silk=mix(silk,vec3(.009,.59,.73),airPair.w*(.81+.13*panel));
      c=mix(c,silk,min(1.,.63*air.x+.57*air.z));
      gain+=air.z*(.18+.44*light);
      gain*=1.-.47*airPair.x+.09*airPair.z;
    }
    if(prism.y>.001){
      float facets=pow(.5+.5*cos(8.*(a-stoneAngle(prism.x))),3.);
      float shine=prism.y*(.26+.74*prism.z);
      c=mix(c,vec3(1.,.016,.24)+vec3(0.,.24,.43)*facets,.92*shine);
      gain+=shine*(.14+.71*facets+.34*prism.w);
    }
    if(eaveClock.w>.001){
      float light=eaveGlow(a);
      c=mix(c,eaveDye,clamp(.64*light,0.,.83));
      gain+=.44*light;
    }
    float pulse=pow(.5+.5*cos(a*4.-seatRun.y*1.97),3.);
    float rush=exp(-abs(seatRun.z-.72-1.7*abs(sin(2.*a)))*2.37);
    float trail=showDrive.x*(.14+.23*pulse+.56*rush+.11*showBeat.w);
    c=mix(c,showTint,clamp(trail+.24*showMix.y,0.,.89));
    gain*=(1.-.87*max(hold,recap))*(1.-.52*showMix.x+.38*showMix.y+trail*.52);
    return mix(c*gain,vec3(.42,.51,.71),.04+.86*houseUp);
  }
`

function district(u){
  let seed=182434
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const boxes=[],foliage=[]
  function place(arr,kind,pos,size,angle=0){
    arr.push({kind,pos,size,angle,id:rand()})
  }
  // Light columns behind the entrance porticoes and pairs of plaza lights.
  for(let i=0;i<176;i++){
    const a=i*tau/176
    place(boxes,1,standPoint(a,59.4,4.56),[.53,6.35,.62],a)
    if(i%11===0){
      for(const sign of [-1,1]){
        const b=a+.036*sign
        place(boxes,2,standPoint(b,66,2.32),[1.84,4.61,.56],b)
        place(boxes,3,standPoint(b,66.05,4.57),[1.87,.18,.63],b)
      }
    }
  }
  for(const [r,n] of [[76,64],[122,96],[142,92]]){
    for(let i=0;i<n;i++){
      const a=(i+.5)*tau/n,h=r>100?7.2:4.26
      place(boxes,1,standPoint(a,r,h*.5),[.11,h,.11],a)
      place(boxes,3,standPoint(a,r,h),[.46,.26,.69],a)
    }
  }
  for(let i=0;i<480;i++){
    const a=i*tau/480
    if(Math.abs(i%30-15)>10)continue
    for(let row=0;row<2;row++){
      const r=88+row*19+rand()*8,h=4+rand()*5,b=a+rand()*.02
      place(boxes,4,standPoint(b,r,h*.28),[.29,.56*h,.29])
      place(foliage,5,standPoint(b,r,h*.67),[.33*h,.44*h,.33*h],b)
    }
  }
  // Low podium buildings close to the square; only a few silhouettes rise
  // into the beams. Their rows and window patterns stay fixed in world space.
  for(let i=-18;i<=18;i++)for(let j=-18;j<=18;j++){
    const d=Math.hypot(i,j)
    // Leave the plaza and its circular camera path free of buildings,
    // including the corner of the widest block on the manual outer rail.
    if(d*46<374||d>18.2||rand()<.21)continue
    const x=i*46+rand()*5-2.5,z=j*46+rand()*5-2.5
    const w=16+rand()*17,l=16+rand()*17
    const h=7+rand()*18+Math.pow(rand(),3)*Math.min(104,(d-5)*22)
    place(boxes,0,[x,h*.5,z],[w,h,l])
    if(rand()>.52)place(boxes,0,[x,h+1.5,z],[w*.62,3,l*.62])
    if(h>68)place(boxes,6,[x+w*.427,h+.25,z+l*.427],[.49,.5,.49])
  }
  // Keep the 360-degree plaza orbit above the low outer gardens. The
  // paths and the interrupted rows of trees are clear at each crossing.
  for(let gate=0;gate<16;gate++){
    const a=tau*gate/16
    for(const sign of [-1,1]){
      const side=a+sign*.059*tau/16
      for(let i=0;i<7;i++){
        const r=154+12*i
        place(boxes,1,standPoint(side,r,.45),[.19,.96,.19],side)
        place(boxes,7,standPoint(side,r,.91),[.22,.115,.22],side)
        if(i===1||i===4){
          const b=side+sign*.002
          place(boxes,1,standPoint(b,r+4,.26),[.68,.53,2.87],b)
          place(boxes,8,standPoint(b,r+4,.53),[.76,.085,2.96],b)
        }
      }
      for(let i=0;i<9;i++){
        if(i===4)continue
        const th=a+sign*(.398+.066*rand())*tau/16
        const r=154+i*8.24+2.7*rand(),h=3.5+rand()*2.87
        place(boxes,4,standPoint(th,r,h*.28),[.18,.56*h,.18])
        place(foliage,5,standPoint(th,r,h*.66),[.38*h,.43*h,.36*h],th)
        place(boxes,7,standPoint(th,r-1,.053),[.24,.14,.22],th)
      }
    }
  }
  function build(source,geometry){
    const batch=new T.InstancedMesh(geometry,material,source.length)
    const dummy=new T.Object3D()
    const attr=new Float32Array(source.length*4)
    for(let i=0;i<source.length;i++){
      const {pos,size,angle,id,kind}=source[i]
      dummy.position.set(...pos);dummy.rotation.y=angle;dummy.scale.set(...size);dummy.updateMatrix()
      batch.setMatrixAt(i,dummy.matrix)
      attr.set([kind,id,size[0],size[1]],4*i)
    }
    geometry.setAttribute('entry',new T.InstancedBufferAttribute(attr,4))
    return batch
  }
  const material=new T.ShaderMaterial({
    uniforms:u,
    vertexShader:`
      attribute vec4 entry;
      varying vec3 bark;
      varying vec4 record;
      varying vec3 site,axis;
      varying vec2 face;
      void main(){
        record=entry;face=uv;
        axis=normalize(mat3(instanceMatrix)*normal);
        bark=position;
        vec3 crown=position;
        if(entry.x==5.){
          crown*=.93+.08*sin(position.x*6.+entry.y*3.)+.084*cos(position.y*9.+position.z*5.);
          crown.x+=.07*crown.y;
        }
        site=(instanceMatrix*vec4(crown,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(site,1.);
      }
    `,
    fragmentShader:`
      ${exteriorLight}
      varying vec4 record;
      varying vec3 site,axis,bark;
      varying vec2 face;
      uniform sampler2D mist;
      void main(){
        vec3 c;
        float range=distance(site,cameraPosition);
        float k=record.x,id=record.y;
        float value=.52+.3*axis.y+.15*axis.x;
        if(k<.5){
          c=vec3(.006,.008,.015)*value*(1.+.42*id+houseUp*2.);
          if(axis.y<.5){
            vec2 pane=face*max(vec2(2.),floor(record.zw/vec2(2.61,3.63)));
            float on=random(floor(pane)+id*59.);
            vec2 q=abs(fract(pane)-.5);
            vec2 w=max(fwidth(pane)*.31,vec2(.025));
            vec2 edge=1.-smoothstep(vec2(.29,.204)-w,vec2(.29,.204)+w,q);
            vec3 dye=mix(vec3(1.,.54,.21),vec3(.4,.65,1.),step(.62,id));
            c+=dye*(.039+.18*id)*step(.84-.16*id,on)*edge.x*edge.y;
            if(id>.85)c+=.065*dye*smoothstep(.979,.99,face.y);
          }
        }else if(k<1.5)c=vec3(.045,.042,.039)*value;
        else if(k<2.5)c=vec3(.031,.021,.012)+vec3(.31,.086,.023)*smoothstep(.45,.49,abs(face.x-.5));
        else if(k<3.5)c=vec3(1.8,1.,.54);
        else if(k<4.5)c=vec3(.009,.006,.004);
        else if(k<5.5){
          vec2 st=vec2(bark.x+bark.z*.53,.26*bark.z+bark.y)+id;
          float leaf=.65*texture2D(mist,st*.87).r+.35*texture2D(mist,st*6.).r;
          float sh=clamp(.36+.46*bark.y+.19*bark.z+.08*axis.x,.01,1.);
          c=mix(vec3(.002,.005,.005),vec3(.027,.05,.031),sh*leaf)*(.61+.64*id)*(1.+houseUp);
          float glow=pow(max(0.,-bark.y),2.)*smoothstep(.0,.12,leaf);
          c+=mix(vec3(.079,.052,.014),.072*skyStage.rgb,skyStage.w*.43)*glow;
          c+=.025*skyStage.rgb*skyStage.w*leaf*max(0.,-dot(normalize(site.xz),axis.xz));
        }
        else if(k<6.5)c=vec3(1.,.04,.006)*(.62+.38*sin(media*3.+id*8.));
        else if(k<7.5)c=mix(vec3(1.36,.79,.37),skyStage.rgb,skyStage.w*.34);
        else c=vec3(.17,.061,.023)*(.42+.52*abs(sin(18.8*face.x)));
        gl_FragColor=vec4(fogged(max(c,vec3(.001)),range),1.);
      }
    `
  })
  return [build(boxes,new T.BoxGeometry()),build(foliage,new T.IcosahedronGeometry(1,1))]
}

function night(u){
  const sky=new T.Mesh(new T.SphereGeometry(1,48,24),new T.ShaderMaterial({
    uniforms:u,side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 bearing;
      void main(){
        bearing=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position.z=gl_Position.w;
      }
    `,
    fragmentShader:`
      ${exteriorLight}
      uniform sampler2D mist;
      varying vec3 bearing;
      void main(){
        vec3 d=normalize(bearing);
        float a=atan(d.x,d.z+.0001);
        float band=max(0.,d.y);
        vec2 uv=d.xz/(band+.16)*.195;
        float cloud=.72*texture2D(mist,uv+.00024*media).r+.28*texture2D(mist,uv*3.).g;
        float light=exp(-4.*band);
        vec3 sky=mix(vec3(.002,.0028,.009),vec3(.012,.015,.028),light);
        sky+=vec3(.026,.016,.011)*light*light*(.24+.39*cloud+.24*cos(6.*a));
        sky*=.74+.49*cloud;
        sky+=vec3(.012,.032,.071)*houseUp;
        if(airWave.w==${weather.lanterns}.){
          float haze=exp(-5.7*abs(band-.108));
          vec3 dye=mix(vec3(.034,.011,.002),vec3(.003,.026,.045),airPair.w);
          sky+=dye*air.z*haze*(.32+.68*cloud);
        }
        float ridge=.022+.014*sin(5.*a)+.019*sin(11.*a)+.008*cos(29.*a)+.006*sin(51.*a);
        sky=mix(sky,vec3(.009,.013,.026)*(1.+1.8*houseUp),1.-smoothstep(ridge-.012,ridge+.004,d.y));
        gl_FragColor=vec4(sky,1.);
      }
    `
  }))
  sky.frustumCulled=false;sky.renderOrder=40
  return sky
}


// Paired groups sit on the actual swept rim. For the exterior shot,
// project each circular cone into the camera and integrate a soft radial
// falloff. Its apparent width depends on the slant to the viewer.
function roofFans(u){
  const g=new T.InstancedBufferGeometry(),vectors=[]
  const strip=[],faces=[]
  for(let j=0;j<=12;j++){
    const k=2*j
    strip.push(-1,j/12,0,1,j/12,0)
    if(j)faces.push(k-2,k-1,k,k,k-1,k+1)
  }
  g.setIndex(faces)
  g.setAttribute('position',new T.Float32BufferAttribute(strip,3))
  for(let i=0;i<16;i++)for(let j=-2;j<=2;j++){
    const a=tau*(i/16+j*.0061)
    vectors.push(a,j,roofHeight(a,.074),i%2?1:-1)
  }
  g.instanceCount=vectors.length/4
  g.setAttribute('source',new T.InstancedBufferAttribute(new Float32Array(vectors),4))
  const pass=new T.ShaderMaterial({
    uniforms:u,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`
      ${exteriorLight}
      ${houseWave}
      uniform vec4 houseRoof,houseFocus,pinkLight,yiTime,roofDrive;
      attribute vec4 source;
      varying vec3 hue;
      varying vec2 cone;
      varying vec2 airCoord;
      void main(){
        float a=source.x,i=source.y,signBank=source.w;
        float clock=media*.53;
        vec2 axis=vec2(sin(a),cos(a));
        vec3 nozzle=vec3(103.55*axis.x,source.z+.04,73.55*axis.y);
        vec3 radial=vec3(axis.x,0.,axis.y);
        vec3 lateral=vec3(axis.y,0.,-axis.x);
        float glow=localEcho(nozzle,.41);
        float beat=scoreMix.y;
        float wave=pow(.5+.5*cos(a*4.-clock*1.72+signBank),3.);
        float crest=pow(.5+.5*cos(a*2.+clock*1.63),4.);
        float lead=sin(clock+2.*a)*signBank;
        float sweep=sin(clock*.81+signBank*2.+a*4.);
        float outward=.23+.46*lead+.24*glow;
        float fan=.084+.105*wave+.114*roofDrive.z;
        float pan=sweep*.53+fan*i+.28*roofDrive.z*signBank;
        vec3 dir=normalize(vec3(0.,1.,0.)+radial*outward+lateral*pan);
        float h=position.y,lengthM=74.+31.*crest+21.*wave+19.*glow;
        vec3 p=nozzle+h*lengthM*dir;
        vec3 ray=normalize(cameraPosition-p);
        vec3 across=cross(dir,ray);
        float slant=length(across);
        across/=max(.001,slant);
        p+=across*position.x*(.76+h*lengthM*(.123+.054*crest));
        float brightness=.023+.099*wave+.13*crest+.13*beat*wave;
        float visibility=smoothstep(.05,.38,slant)*smoothstep(8.,38.,distance(nozzle,cameraPosition));
        vec3 measured=mix(wash(a),houseRoof.rgb,houseFocus.z*houseRoof.w*.48);
        vec3 color=mix(measured,houseDye,clamp(glow,.0,.76));
        hue=(color+.018*vec3(.64,.79,.97))*roofDrive.x*visibility*(brightness+.33*glow);
        hue*=1.-.28*abs(i);
        cone=position.xy;
        airCoord=(p.xz+vec2(p.y*.37,p.y*.81))*.006+vec2(media*.0027,0.);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader:`
      uniform sampler2D mist;
      varying vec3 hue;
      varying vec2 cone,airCoord;
      void main(){
        float h=cone.y;
        float gas=.72+.56*texture2D(mist,airCoord).r;
        float k=exp(-5.6*cone.x*cone.x)+.38*exp(-12.*cone.x*cone.x);
        float fog=(1.-smoothstep(.24,.99,h))*exp(-h*1.04);
        float hot=1.+.77*exp(-31.*h);
        gl_FragColor=vec4(hue*k*gas*fog*hot,1.);
      }
    `
  })
  const fans=new T.Mesh(g,pass)
  fans.name='场馆 · 檐口扇形光'
  fans.layers.set(1);fans.renderOrder=4;fans.frustumCulled=false
  return fans
}

// Hide buildings when a viewer is below the rim. The inner roof skin
// remains present to close grazing sight lines through the steel.
export function buildExterior(scene,u,pool=pondUniforms()){
  const drive={value:new T.Vector4()}
  gliderLights(u)
  const pair=[new T.Vector4(),new T.Vector4()]
  u.skyPair={value:pair}
  const skin=envelope(u,pool),sky=night(u),fans=roofFans({...u,roofDrive:drive})
  skin.name='场馆 · 曲面顶棚与外廊'
  sky.name='场馆 · 远山与夜色'
  const root=new T.Group()
  root.add(skin,sky,fans);scene.add(root)
  skin.layers.set(1);sky.layers.set(1)
  const plazaClock={value:0}
  let buildings,water
  return (eye,q,enabled,plan)=>{
    const edge=Math.hypot(eye.x/144,eye.z/114)
    const open=eye.y>38||edge>.97
    const actors=enabled&&(q?.air?.flock??q?.air?.pod??q?.air?.herd)
    for(let i=0;i<2;i++){
      const item=actors?.[i]
      if(item)pair[i].set(item.x,item.y,item.z,item.gather??item.air)
      else pair[i].set(0,0,0,0)
    }
    if(open&&!buildings){
      buildings=new T.Group()
      water=waterJets()
      buildings.add(...district(u),...plaza({...u,plazaClock}),water)
      buildings.children.forEach(o=>o.layers.set(1))
      root.add(buildings)
    }
    if(buildings)buildings.visible=open
    if(water)water.userData.pose(q,open&&enabled,plan)
    if(open&&q)plazaClock.value=q.part.start+q.s
    const height=T.MathUtils.smoothstep(eye.y,46,91)
    const distance=T.MathUtils.smoothstep(edge,1.,1.32)
    fans.visible=!!enabled&&(height+distance>.001)&&!isHouseFilm(q.part.id)
    if(fans.visible){
      const a=q.air
      const d=q.diamond
      const shutter=d?d.blackout*(1-d.question):q.yiwai?Math.max(q.yiwai.upper,q.yiwai.lower)*.9+.1:1
      const limit=(1-q.hold)*(1-q.recap)*(1-q.houseUp)*(1-(q.effect?.dark??0))*shutter
      const attenuate=a?1-.84*Math.min(1,Math.max(a.sky,a.density)):1-.86*u.prism.value.z
      const power=Math.max(height,distance)*attenuate*limit*Math.min(1,q.light*1.5)
      const accent=d?.hit??q.yiwai?.pulse??q.effect?.pulse??q.luo?.lights?.hit??q.cue.hit??0
      drive.value.set(power*(1-.36*(plan?.prep??0)),q.s,plan?.soft?.16*accent:accent,0)
      fans.visible=power>.001
    }
    return open
  }
}
