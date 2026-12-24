import {weather} from './weather-cues.js'

// air: density, particle time, wind and canopy light.
// airWave: age, strength, suspension (or flight azimuth), scene selector.
// airPair: two prop positions in XZ, gather/spread/flare/cool for P25,
// world position and lift for P12, ages and azimuths for P10, or
// clock/reprise/height/foam for P35.
export const airUniforms=`
  uniform vec4 air,airWave,airPair;
  uniform vec3 airLow,airHigh;
`

// Each bank follows the same front travelling from the insert to the top
// row. Measured 20 ms onsets brighten only one sector at a time.
export const airStands=`
  if(airWave.w>.5){
    vec2 oval=position.xz/vec2(94.,64.);
    float reach=length(oval);
    float azimuth=atan(oval.x,oval.y+.0001);
    float gap=airWave.x-1.78*reach-.015*position.y;
    float wash=airWave.y*(exp(-gap*gap*11.)+.34*exp(-abs(gap-.37)*7.));
    float eddy=.5+.5*cos(azimuth*4.+reach*5.-air.y*.61);
    float bankPulse=scoreMix.y*pow(.5+.5*cos(azimuth*2.-scoreMix.z*.785),6.);
    float dimmer=1.-.7*phone;
    float arc=pow(eddy,4.)*(.35+.52*air.z)*air.x;
    float crest=wash*1.65+arc+bankPulse*.86*air.w;
    vec3 color=mix(airLow,airHigh,clamp(.21+.42*eddy+.75*wash+.5*bankPulse,0.,1.));
    if(airWave.w==${weather.sea}.&&airPair.x>0.){
      // Two waves split around the oval from the actual points where
      // the whales touched the surface. The top row answers last.
      vec2 path=acos(clamp(cos(azimuth-airPair.zw),-1.,1.));
      vec2 behind=airPair.xy-path*1.33-.012*position.y;
      vec2 foam=exp(-behind*behind*9.)*(1.-smoothstep(4.59,5.72,airPair.xy));
      crest+=dot(foam,vec2(.94,.74));
      color=mix(color,vec3(1.,.66,.23),.81*foam.x);
      color=mix(color,vec3(.46,.97,1.),.82*foam.y);
    }
    if(airWave.w==${weather.river}.){
      float side=smoothstep(-.14,.14,oval.x);
      color=mix(airLow,airHigh,mix(side,1.-side,airWave.z)*(1.-.89*air.w));
      crest*=.53+.47*air.z;
    }
    if(airWave.w==${weather.ash}.){
      float ice=smoothstep(255.83+1.24*reach,257.4+1.24*reach,air.y);
      color=mix(airLow,airHigh,ice);
      crest*=.56+.48*ice;
    }
    if(airWave.w==${weather.duet}.){
      float bank=smoothstep(-.44,.44,oval.x);
      float cross=smoothstep(-2.3,2.3,airPair.x);
      float side=mix(bank,1.-bank,cross);
      float gleam=pow(.5+.5*cos(2.*azimuth-.92*air.y),4.);
      color=mix(airLow,airHigh,side);
      crest*=.32;
      crest+=air.x*(.24*gleam+wash*(.28+.61*air.w))*(1.-airWave.z*side*.91);
    }
    if(airWave.w==${weather.phoenix}.){
      float chase=pow(.5+.5*cos(azimuth-airWave.z),14.)*air.w;
      crest=crest*.55+chase*(1.6+scoreMix.y);
      color=mix(airLow,airHigh,clamp(.09+.78*chase+.37*wash,0.,1.));
    }
    if(airWave.w==${weather.reef}.&&airPair.z>0.){
      float time=airPair.x;
      float across=pow(abs(sin(azimuth)),5.);
      float ends=mix(across,across+pow(abs(cos(azimuth)),5.),airPair.y);
      float wake=exp(-5.8*abs(time-.15-.57*(reach-.43)))+
        exp(-5.8*abs(time-1.91-.49*(reach-.45)));
      float run=pow(.5+.5*cos(4.*azimuth-3.9*time),3.);
      crest+=air.x*(.59*ends*wake+.25*air.w*run);
      color=mix(color,vec3(.66,.98,1.),min(1.,wake*.76+.41*run*air.w));
    }
    if(airWave.w==${weather.lanterns}.){
      // A cool undercurrent travels out of the parterre. Keep the
      // audience distinctly below the amber paper, even at the peak.
      float phase=.27+.58*pow(abs(sin(azimuth)),2.);
      float lobe=pow(.5+.5*cos(8.*azimuth+2.1*reach),2.);
      float blue=smoothstep(180.,190.4,air.y)*(1.-smoothstep(192.4,202.01,air.y));
      vec3 lake=mix(vec3(.017,.137,.82),vec3(.007,.72,.81),airPair.w);
      float water=clamp(blue*(.27+.54*eddy)+airPair.w*(.84+.16*lobe),0.,1.);
      float answer=airPair.z*exp(-8.*pow(abs(airPair.y*1.9-.48*reach-phase),2.));
      color=mix(color,lake,water)+vec3(.45,.36,.27)*answer;
      crest=crest*(.45-.15*airPair.x)+.39*answer+.17*lobe*airPair.z;
    }
    if(airWave.w==${weather.sand}.&&air.y>255.3){
      float v=6.*azimuth+.88*sin(3.*azimuth-.31*air.y)-.51*air.y-3.88*reach;
      float ripple=pow(.5+.5*cos(v),4.);
      color=mix(vec3(.95,.019,.008),vec3(1.,.72,.69),clamp(.78*ripple+.52*wash,0.,1.));
      crest=.52*crest+(.13+.42*ripple)*air.w;
    }
    if(airWave.w==${weather.fox}.&&air.y>202.64){
      float fan=pow(.5+.5*cos(9.*azimuth-.68*air.y-2.*reach),4.)*air.w;
      crest+=fan*(.19+.27*wash)*smoothstep(202.64,212.5,air.y);
    }
    hue=mix(hue,color,dimmer*min(1.,air.x*.71+air.w*.28+wash));
    bright+=house*info.y*dimmer*crest*1.84;
    sz*=1.+.29*crest*dimmer;
  }
`

// All six arms and the forked tips share a single projection over the
// lift, inner deck and apron. Keep the real centre tile and hinges visible.
export const airDeck=`
  if(airWave.w>.5){
    float gap=airWave.x-1.78*length(pos/vec2(94.,64.));
    float ripple=airWave.y*exp(-gap*gap*11.);
    float hit=scoreMix.y;
    // LED panels use bottom-up UV. Follow targets in stadium XZ.
    vec2 worldXZ=vec2(pos.x,-pos.y);
    if(airWave.w==${weather.silk}.){
      float x=abs(pos.x);
      float twist=sin(x*.27+pos.y*.19+air.y*.71)*(.86+airWave.z);
      float v=pos.y*.39+.098*x+twist;
      float light=pow(.5+.5*sin(3.3*v+smoke+air.y*.89),6.);
      float fold=pow(.5+.5*cos(v*1.4-air.y*.65),2.);
      float hem=exp(-abs(v-1.97*fold)*2.);
      vec3 thread=mix(airLow,airHigh,.21+.32*fold+.34*hem);
      c*=1.-.87*air.x;
      c+=thread*air.x*(.079*smoke+.086*light+.29*hem+.32*ripple)*(.39+.61*fold);
    }
    if(airWave.w==${weather.river}.){
      vec2 d=vec2(length(worldXZ-airPair.xy),length(worldXZ-airPair.zw));
      vec2 ripple2=.5+.5*cos(2.49*d-4.31*air.y+smoke*2.4);
      vec2 rings=pow(ripple2,vec2(5.))*(.19+.67*air.z)*exp(-.13*d);
      float current=pow(.5+.5*sin(pos.y*.87+pos.x*.29+air.y*2.37+smoke*4.),6.);
      vec3 left=mix(airLow,airHigh,airWave.z),right=mix(airHigh,airLow,airWave.z);
      vec3 water=mix(left,right,smoothstep(-6.,6.,pos.x));
      c*=1.-.83*air.x;
      c+=air.x*((left*rings.x+right*rings.y)*(.65+.53*hit)+
        mix(water,airLow,air.w)*(.04*smoke+.14*current+.22*ripple+.34*air.w*current));
    }
    if(airWave.w==${weather.shards}.){
      vec2 p=vec2(abs(pos.x),-pos.y)-vec2(9.71-1.67*air.w,6.4);
      float mask=exp(-dot(p,p)*.079);
      float cut=pow(.5+.5*cos(9.*f+radius*.74+smoke*3.4),5.);
      c*=1.-.65*air.x;
      c+=mix(airLow,airHigh,.17+.54*cut)*air.x*(.22*mask+.29*ripple+.19*cut*airWave.z);
    }
    if(airWave.w==${weather.ash}.){
      float ice=smoothstep(255.83+.016*radius,257.4+.016*radius,air.y);
      float flame=pow(.5+.5*cos(.51*radius-3.47*air.y+7.*smoke),6.);
      c*=1.-.81*air.w;
      c+=mix(airLow,airHigh,ice)*air.x*(.081*smoke+.14*flame+.28*ripple);
    }
    if(airWave.w==${weather.forge}.){
      vec2 cog=vec2(abs(pos.x),-pos.y)-vec2(16.27-1.01*airWave.z,6.65+1.34*airWave.z);
      float spark=exp(-dot(cog,cog)*.073);
      c*=1.-.62*air.x;
      c+=airHigh*air.z*(.15+.53*airWave.z+.77*ripple)*spark;
    }
    if(airWave.w==${weather.theatre}.){
      float d=length(pos);
      float a=atan(pos.y,pos.x+.001);
      float iris=pow(.5+.5*cos(8.*a+.17*d+.52*air.y),7.);
      float seal=exp(-abs(d-5.3-1.48*iris)*2.1);
      float light=exp(-abs(d-8.4)*.32);
      float glow=iris*light*(.14+.37*hit)+.51*seal;
      c*=1.-.66*air.x;
      c+=mix(airLow,airHigh,.23+.59*iris)*air.x*(glow+.39*ripple*smoke);
    }
    if(airWave.w==${weather.paper}.){
      float x=worldXZ.x-air.y*6.;
      float turn=sin(x*.17);
      float d=abs(worldXZ.y-turn*5.);
      float track=pow(.5+.5*cos(x*.42-abs(worldXZ.y)*.31+smoke*.64),6.);
      c+=mix(airLow,airHigh,.17+.57*track)*(.21*track+.28*ripple)*air.x*
        (.36+exp(-.17*d)+.81*airWave.z);
    }
    if(airWave.w==${weather.rose}.){
      float a=atan(worldXZ.y,worldXZ.x+.001);
      float petal=pow(.5+.5*cos(7.*a+.29*radius-1.61*air.z),4.);
      float light=exp(-abs(radius-6.1-7.*petal*air.z)*.54);
      float glow=pow(.5+.5*cos(radius*.67-1.61*air.y+petal*1.8),4.);
      c*=1.-.82*air.x;
      c+=mix(airLow,airHigh,.29+.42*petal+.26*ripple)*air.x*
        ((.1+.22*glow)*smoke+.26*light+.24*ripple)*(1.-.89*airWave.z);
    }
    if(airWave.w==${weather.lanterns}.){
      float u=smoothstep(9.,52.,abs(pos.x));
      float road=worldXZ.y-mix(6.,-2.,u)-sign(pos.x)*3.8*sin(u*3.84);
      float bridge=exp(-abs(road)*.32)*smoothstep(4.,12.,abs(pos.x));
      float trail=pow(.5+.5*cos(.51*abs(pos.x)-air.y*3.91+2.51*smoke),4.);
      float line=exp(-abs(abs(road)-2.)*2.);
      c*=1.-.67*air.x;
      c+=mix(airLow,airHigh,.42+.49*trail)*bridge*(.21+.73*trail+.36*line+.38*ripple)*air.x;
    }
    if(airWave.w==${weather.duet}.){
      vec2 d=vec2(length(worldXZ-airPair.xy),length(worldXZ-airPair.zw));
      vec2 ring=.5+.5*cos(3.23*d-3.9*air.y+1.33*smoke);
      vec2 pool=exp(-.26*d)*(.21+.56*pow(ring,vec2(4.))+.42*ripple);
      vec3 color=airLow*pool.x+airHigh*pool.y;
      float gleam=pow(.5+.5*cos(pos.x*.91+pos.y*.38-air.y*.57+3.71*smoke),5.);
      c*=1.-.54*air.x;
      c+=color*air.x*(.81+.32*hit);
      c+=vec3(.18,.39,.8)*air.z*(.11*smoke+.27*gleam*ripple);
    }
    if(airWave.w==${weather.petals}.){
      float phase=.19*worldXZ.x+.32*worldXZ.y-air.y*1.7;
      float breeze=.5+.5*sin(phase);
      float tip=pow(breeze,5.);
      float scatter=texture2D(mist,pos*.073-vec2(.17,.078)*air.y).r;
      float folds=pow(.5+.5*sin(2.*phase+scatter*8.),7.);
      vec3 petals=mix(airLow,airHigh,.14+.65*tip+.19*ripple);
      c*=1.-.37*air.x;
      c+=petals*air.x*(.09+.24*tip+.29*folds+.38*ripple)*(.52+.48*scatter);
    }
    if(airWave.w==${weather.grove}.){
      float grove=airWave.z;
      float d=min(length(worldXZ-airPair.xy),length(worldXZ-airPair.zw));
      float flow=pow(.5+.5*cos(d*4.6-4.1*air.y+smoke*.82),5.);
      float spots=exp(-abs(smoke-.61)*13.);
      c*=1.-.77*grove;
      c+=airLow*(.26*spots+.27*smoke+.07*hit)*air.x;
      c+=mix(airLow,airHigh,.41+.53*flow)*(.45*flow+.51*ripple)*exp(-d*.33)*grove;
    }
    if(airWave.w==${weather.sand}.){
      vec2 p=pos*vec2(.117,.19);
      float gust=media*.89+3.7*smoke+.71*sin(p.x*.85-media*.43);
      float dune=p.y+1.22*sin(p.x+media*.56)+.45*gust;
      float ripples=pow(.5+.5*cos(7.5*dune-3.1*p.x),7.);
      float sand=pow(.5+.5*cos(2.1*dune),4.);
      vec3 hue=mix(airLow,airHigh,clamp(.52*sand+.46*ripple+.35*hit,0.,1.));
      c+=hue*(.08+.24*sand+.23*ripples)*air.x*(.52+.48*smoke);
      c+=airHigh*(.2+.33*smoke)*ripple;
    }
    if(airWave.w==${weather.gold}.){
      // Veins run out into four corner fountains, then drain inwards.
      vec2 p=abs(pos);
      vec2 vein=p-vec2(37.8,21.8);
      float spread=sin(.37*p.x+.27*media);
      float path=p.y-.576*p.x+1.23*spread+1.3*(smoke-.5);
      float band=pow(.5+.5*cos(.68*radius-air.y*4.6-2.1*smoke),6.);
      float streak=exp(-abs(path)*.53)+.49*exp(-abs(path-4.4)*.71);
      float well=exp(-dot(vein,vein)*.035);
      float flare=(.13+.27*band+.63*hit+.27*ripple)*air.x;
      c+=mix(airLow,airHigh,.59+.37*band)*flare*(streak+1.45*well);
      c+=airHigh*ripple*(.12+.24*band);
    }
    if(airWave.w==${weather.reef}.){
      float d=length(worldXZ/vec2(19.7,7.46));
      float current=pow(.5+.5*cos(12.1*d-smoke*3.14-air.y*2.1),5.);
      float caustic=exp(-abs(smoke-.49-.084*sin(pos.y*1.6+air.y))*32.);
      float pool=exp(-abs(d-1.)*2.5);
      c*=1.-.71*air.x;
      vec3 tone=mix(airLow,airHigh,.32+.18*current+.33*caustic);
      c+=tone*air.x*(.053*smoke+.14*caustic+.19*pool*current+.28*ripple);
      c+=vec3(.89,.21,.34)*(.074+.24*caustic)*airWave.z;
    }
    if(airWave.w==${weather.sea}.){
      vec2 pool=pos*vec2(.052,.11);
      float wake=sin(pos.x*.18+sin(pos.y*.36+media*.32)-media*.57);
      vec2 flow=pool+.15*vec2(wake,sin(.51*pos.x+media*.74));
      float reef=texture2D(mist,flow+vec2(.04,-.01)*media).r;
      float foam=exp(-abs(reef-.47-.11*wake)*29.);
      float light=foam*(.31+.69*smoke)+.21*pow(max(0.,wake),3.);
      float crest=pow(.5+.5*cos(radius*.74-3.35*media+smoke*1.8),5.);
      c+=mix(airLow,airHigh,reef)*(.17*light+.17*crest*(.54+hit))*air.x;
      c+=vec3(.25,.96,1.)*air.x*(.23+.24*light)*ripple;
    }
    if(airWave.w==${weather.snow}.){
      float a=abs(mod(f+air.y*.044+.523599,1.047198)-.523599);
      vec2 q=vec2(cos(a),sin(a))*radius;
      float r=mod(q.x+1.4,6.)-3.;
      float branch=abs(r-.84*q.y);
      float spine=exp(-q.y*1.6);
      float lace=exp(-branch*2.8)*(1.-smoothstep(1.,3.5,q.y));
      float bloom=1.-smoothstep(14.,26.+14.*air.z,radius);
      float crystal=(spine+lace*.74)*bloom*(.54+.65*smoke);
      float frost=pow(.5+.5*sin(q.x*.6+q.y*.11-1.17*air.y+1.8*smoke),4.);
      vec3 ice=mix(airLow,airHigh,clamp(.35+.37*frost+.41*ripple,0.,1.));
      c+=ice*(.35*crystal+.12*frost*smoke+.041*smoke)*air.x;
      c+=vec3(.71,.97,1.)*(.26*ripple+.18*hit*air.x*crystal);
    }
  }
`

export const airRig=`
  if(airWave.w==${weather.reef}.&&profile<.5){
    float fit=air.x*(1.-clamp(dot(motorPattern,vec4(1.)),0.,1.));
    float pulse=airWave.y*exp(-abs(airWave.x-.39-.23*lane)*3.2);
    float top=step(1.5,lane);
    float wave=pow(.5+.5*sin(3.*ring+air.y*1.11+lane),3.);
    float pick=1.-step(.5,mod(id,10.));
    dim=mix(dim,.52*dim+pick*(.08*wave+.16*pulse+top*air.w*.29),fit);
    beamColor=mix(beamColor,mix(airLow,airHigh,.21+.57*wave+.18*pulse),fit);
  }
  if(airWave.w==${weather.silk}.&&profile<.5){
    float fit=air.x*(1.-clamp(dot(motorPattern,vec4(1.)),0.,1.));
    float hit=airWave.y*exp(-abs(airWave.x-.16*lane)*3.82);
    float curl=pow(.5+.5*sin(ring*5.-air.y*.81+lane),5.);
    float stripe=1.-step(.5,mod(id,10.));
    float light=(.04+.18*curl+.18*hit+.15*air.w)*stripe;
    dim=mix(dim,.27*dim+light,fit);
    beamColor=mix(beamColor,mix(airLow,airHigh,.12+.49*curl+.33*air.w),fit);
  }
  if(airWave.w==${weather.river}.&&profile<.5){
    float side=smoothstep(-3.,3.,anchor.x);
    float silver=mix(side,1.-side,airWave.z)*(1.-.89*air.w);
    float fit=air.x*(1.-clamp(dot(motorPattern,vec4(1.)),0.,1.));
    float flash=airWave.y*exp(-abs(airWave.x-.14*lane-.29*silver)*4.27);
    float wave=pow(.5+.5*cos(4.*ring-air.y*1.23+lane),5.);
    float pick=1.-step(.5,mod(id,10.));
    float roll=(.03+.18*wave+.17*air.w+.35*flash)*pick;
    dim=mix(dim,.37*dim+roll,fit);
    beamColor=mix(beamColor,mix(airLow,airHigh,silver),fit);
  }
  if(airWave.w==${weather.shards}.&&profile<.5){
    float fit=air.x*(1.-clamp(dot(motorPattern,vec4(1.)),0.,1.));
    float kick=airWave.y*exp(-abs(airWave.x-.42-.12*lane)*3.);
    float arc=pow(.5+.5*cos(4.*ring-.87*air.y),4.);
    float pair=1.-step(.5,mod(id,10.));
    float light=(.05+.17*arc+.26*kick)*pair;
    dim=mix(dim,.16*dim+light+.38*dim*airWave.z,fit);
    beamColor=mix(beamColor,mix(airLow,airHigh,.21+.57*arc+.16*kick),fit);
  }
  if(airWave.w==${weather.ash}.&&profile<.5){
    float fit=air.x*(1.-clamp(dot(motorPattern,vec4(1.)),0.,1.));
    float pulse=airWave.y*exp(-abs(airWave.x-.37-.25*lane)*3.42);
    float flare=pow(.5+.5*cos(6.*ring-air.y*2.67),4.);
    float pick=1.-step(.5,mod(id,10.));
    float cold=smoothstep(256.13,258.37,air.y);
    beamColor=mix(beamColor,mix(airLow,airHigh,cold),fit);
    dim+=fit*pick*(.053+.18*flare+.31*pulse+.26*air.w);
  }
  if(airWave.w==${weather.forge}.&&profile<.5){
    float kick=airWave.y*exp(-abs(airWave.x-.13*lane)*5.);
    float hot=1.-step(.5,mod(id,10.));
    float amount=air.x*(1.-clamp(dot(motorPattern,vec4(1.)),0.,1.));
    float hit=amount*hot*(airWave.z*.29+.38*kick)*(.21+.79*step(1.5,lane));
    dim+=hit;
    beamColor=mix(beamColor,airHigh,hit);
  }
  if(airWave.w>=${weather.theatre}.&&airWave.w<=${weather.paper}.&&profile<.5){
    float fit=(1.-clamp(dot(motorPattern,vec4(1.)),0.,1.))*air.x;
    float paper=step(${weather.paper}.,airWave.w);
    float top=step(1.5,lane);
    float follow=.5+.5*cos(4.*ring-.68*air.y+lane*1.05);
    float pulse=airWave.y*exp(-abs(airWave.x-.22*lane-.44)*4.3);
    float select=1.-step(.5,mod(id,7.));
    float arc=(.03+.16*follow*follow+.32*pulse)*select;
    float rise=airWave.z*paper;
    float power=arc*(.26+.74*top+.44*rise);
    float lift=.24+.39*follow+.66*rise;
    vec3 ray=normalize(N*cos(lift)+Y*sin(lift)+X*(.28*alternate));
    lightDir=normalize(mix(lightDir,ray,fit*rise*top));
    dim=mix(dim,dim*(.23+.18*paper)+power,fit);
    beamColor=mix(beamColor,mix(airLow,airHigh,.23+.55*follow+.17*pulse),fit);
  }
  if(airWave.w==${weather.rose}.&&profile<.5){
    float amount=air.x*(1.-clamp(dot(motorPattern,vec4(1.)),0.,1.));
    float lace=pow(.5+.5*cos(7.*ring-air.y*.58),5.);
    float hit=airWave.y*exp(-abs(airWave.x-.52-.24*lane)*3.8);
    float lamp=1.-step(.5,mod(id,7.));
    float light=(.067+.18*lace+.29*hit)*lamp*(.41+.59*step(.5,lane));
    dim=mix(dim,(.093*dim+light)*(1.-.86*airWave.z),amount);
    beamColor=mix(beamColor,mix(airLow,airHigh,.29+.36*lace+.31*hit),amount);
  }
  if(airWave.w==${weather.lanterns}.&&profile<.5){
    float fit=(1.-clamp(dot(motorPattern,vec4(1.)),0.,1.))*clamp(air.x+.68*air.w,0.,1.);
    float heat=.5+.5*cos(.31*abs(anchor.x)-air.y*1.7+lane*1.57);
    float edge=smoothstep(24.,44.,abs(anchor.x));
    float pulse=airWave.y*exp(-abs(airWave.x-.82-.25*lane)*4.);
    float hot=1.-step(.5,mod(id,7.));
    float power=(.035+.13*heat*heat+.19*pulse)*hot*(.18+.82*edge);
    // Alternating cool banks under the warm arches in the venue take.
    // Let the returning light flow outwards on the 190.40 / 218.62 hits.
    float cue=smoothstep(166.03,171.39,air.y)*(1.-smoothstep(222.35,231.,air.y));
    float front=airWave.x-.032*abs(anchor.x)-.13*lane;
    float reply=airWave.y*exp(-5.8*front*front);
    float cold=cue*(1.-step(.5,mod(id+3.,7.)))*(1.-.52*edge);
    float late=smoothstep(209.23,218.62,air.y);
    vec3 blue=mix(vec3(.049,.33,1.),vec3(.046,.87,1.),late);
    dim=mix(dim,.12*dim+power+cold*(.05+.21*reply+.05*heat),fit);
    vec3 flame=mix(airLow,airHigh,.27+.38*heat+.31*pulse);
    beamColor=mix(beamColor,mix(flame,blue,smoothstep(.0,.45,cold)),fit);
  }
  if(airWave.w==${weather.duet}.&&profile<.5){
    float side=smoothstep(-6.,6.,anchor.x);
    side=mix(side,1.-side,smoothstep(-2.3,2.3,airPair.x));
    float wet=air.z;
    float taper=air.x*(1.-clamp(dot(motorPattern,vec4(1.)),0.,1.));
    float fan=.5+.5*sin(4.*ring-air.y*.86+lane*1.03);
    float kick=airWave.y*exp(-abs(airWave.x-.31*lane)*3.2);
    float glint=(.11+.17*kick+.22*air.w)*pow(fan,3.);
    float pick=1.-step(.5,mod(id,7.));
    float strength=glint*(.33+.67*pick)*(.26+.74*step(.5,lane))*(1.-.85*side*airWave.z);
    vec3 hue=mix(airLow,airHigh,side);
    beamColor=mix(beamColor,mix(hue,vec3(.38,.62,1.),.63*wet),taper*.87);
    dim=mix(dim,.26*dim+strength,taper);
  }
  if(airWave.w==${weather.petals}.&&profile<.5){
    float amount=clamp(air.x+.47*air.w,0.,1.)*(1.-clamp(dot(motorPattern,vec4(1.)),0.,1.));
    float phase=.19*anchor.x+.32*anchor.z-air.y*1.7-lane*.84;
    float wind=.5+.5*sin(phase);
    float top=step(1.5,lane),under=1.-abs(lane-1.);
    float edge=1.-step(.5,abs(slot.w));
    float crest=pow(wind,4.);
    float kick=airWave.y*exp(-abs(airWave.x-.31*lane-.75)*3.);
    float tilt=mix(.13+.29*wind+.23*top+.27*air.w,-1.23+.39*wind,under);
    vec3 ray=normalize(N*cos(tilt)+Y*sin(tilt)+X*.32*cos(phase));
    float pick=1.-step(.5,mod(id,7.));
    float power=(.041+.22*crest+.11*kick+.09*scoreMix.y)*pick*(.42+.58*edge);
    lightDir=normalize(mix(lightDir,ray,amount));
    span=mix(span,74.+19.*air.w-43.*under,amount);
    dim=mix(dim,power+.15*dim,amount);
    beamColor=mix(beamColor,mix(airLow,airHigh,.19+.59*wind+.2*kick),amount);
  }
  if(airWave.w==${weather.grove}.&&profile<.5){
    float amount=clamp(air.x+.56*airWave.z,0.,1.)*(1.-clamp(dot(motorPattern,vec4(1.)),0.,1.));
    float canopy=pow(.5+.5*sin(ring*5.1+lane*1.7-.47*air.y),4.);
    float kick=airWave.y*exp(-abs(airWave.x-.24*lane)*2.8);
    dim*=1.-amount*(.5+.38*airWave.z);
    dim+=amount*(.23*canopy+.27*kick)*(1.-step(.5,mod(id,9.)));
    beamColor=mix(beamColor,mix(airLow,airHigh,.56*canopy+.23*kick),amount);
  }
  if(airWave.w==${weather.phoenix}.&&profile<.5){
    float top=step(1.5,lane);
    float mask=pow(.5+.5*cos(atan(anchor.x/46.,anchor.z/26.+.0001)-airWave.z),9.)*air.w;
    float pick=1.-step(.5,mod(id,5.));
    float kick=airWave.y*exp(-abs(airWave.x-.27*lane)*3.1);
    float manual=clamp(dot(motorPattern,vec4(1.)),0.,1.);
    float gold=clamp(.66*mask+.33*kick+.17*scoreMix.y,0.,1.);
    beamColor=mix(beamColor,mix(airLow,airHigh,gold),gold*(1.-manual));
    dim+=(.25*mask+.13*kick)*pick*(.26+.74*top)*(1.-manual);
  }
  if(airWave.w>=${weather.sand}.&&airWave.w<=${weather.gold}.&&profile<.5){
    float gold=step(${weather.gold}.,airWave.w);
    float under=1.-abs(lane-1.),top=step(1.5,lane);
    float manual=clamp(dot(motorPattern,vec4(1.)),0.,1.);
    float hot=1.-step(.5,abs(mod(id,10.)-mix(3.,6.,gold)));
    float rim=.46+.54*(1.-step(.5,abs(slot.w)));
    float wing=cos(4.*ring+lane*1.47-.85*media);
    float dune=.5+.5*sin(3.*ring-media*.8+1.25*lane);
    float opening=mix(dune,.5+.5*wing,gold);
    float sweepHit=pow(.5+.5*cos(4.*ring-scoreMix.z*1.57),4.)*scoreMix.y;
    float front=airWave.y*exp(-abs(airWave.x-.61-.18*lane)*4.);
    float pitch=mix(.12+.29*dune+.17*air.w,.12+.17*opening+.79*air.z*top,gold);
    float lift=mix(pitch,-1.35+.39*opening,under);
    vec3 ray=normalize(N*cos(lift)+Y*sin(lift)+X*mix(wing*.26,alternate*.23,gold));
    float amount=(1.-manual)*clamp(.93*air.x+.42*air.w,0.,1.);
    float base=.064+.28*opening*opening+.24*sweepHit+.21*front;
    float power=base*hot*rim*(1.-.58*under);
    float white=liveCue.w*hot*.34;
    span=mix(span,88.+12.*air.z-56.*under,amount);
    lightDir=normalize(mix(lightDir,ray,amount));
    dim=mix(dim,power+white+.19*dim,amount);
    vec3 hue=mix(airLow,airHigh,.13+.68*opening+.19*front);
    hue=mix(hue,vec3(1.,.91,.69),clamp(.39*sweepHit+.51*liveCue.w,0.,1.));
    beamColor=mix(beamColor,hue,amount);
  }
  if(airWave.w==${weather.sea}.&&profile<.5){
    // Upper beams separate around the luminous animals while the
    // remaining two rows run in opposite phases along the deck.
    float fan=cos(4.*ring+.83*air.y+lane*1.76);
    float top=step(1.5,lane),under=1.-abs(lane-1.);
    float hit=scoreMix.y*smoothstep(-.18,.92,cos(2.*ring-scoreMix.z*1.57));
    float open=air.z*(1.-clamp(dot(motorPattern,vec4(1.)),0.,1.));
    float pitch=mix(.14+.12*fan+.31*top,-1.25+.12*fan,under);
    float keep=1.-step(.5,abs(mod(id,10.)-4.));
    float hot=.28+.72*(1.-step(.5,abs(slot.w)));
    vec3 dir=normalize(N*cos(pitch)+Y*sin(pitch)+X*(.26*fan+.08*alternate));
    lightDir=normalize(mix(lightDir,dir,open));
    span=mix(span,83.-34.*under,open);
    float crest=pow(.5+.5*fan,4.);
    float roll=airWave.y*exp(-abs(airWave.x-.78)*3.);
    float power=keep*hot*(.036+.19*crest+.12*roll+.22*hit);
    dim=mix(dim,power,open);
    beamColor=mix(beamColor,mix(airLow,airHigh,.56+.24*fan+.19*hit),open);
  }
  if(airWave.w==${weather.snow}.&&profile<.5){
    float focus=.5+.5*cos(4.*ring+.61*air.y);
    float kick=scoreMix.y*pow(.5+.5*cos(ring*2.-scoreMix.z*.785),4.);
    float arc=airWave.y*exp(-abs(airWave.x-.76-.24*lane)*3.2);
    float low=1.-step(.5,lane),top=step(1.5,lane),under=1.-low-top;
    float group=1.-step(.5,mod(id,5.));
    float tint=.28+.28*focus+.41*kick;
    float manual=clamp(dot(motorPattern,vec4(1.)),0.,1.);
    float mixIn=(1.-manual)*clamp(air.x*1.28+air.w*.44+arc,0.,1.);
    float yaw=alternate*(.07+.085*air.z)+.12*sin(air.y*.31+ring*3.);
    float lift=mix(.11+.34*focus+.19*air.z,-1.23+.39*focus,under)+top*.14;
    vec3 dir=normalize(N*cos(lift)+Y*sin(lift)+X*yaw);
    float narrow=.31+.69*(1.-step(.5,abs(slot.w)));
    float power=group*narrow*(.038+.17*under+.21*focus*focus+.37*kick+.38*arc);
    dim=mix(dim,power*(1.-.86*airWave.z),mixIn);
    lightDir=normalize(mix(lightDir,dir,mixIn));
    span=mix(span,87.+18.*low-42.*under,mixIn);
    beamColor=mix(beamColor,mix(airLow,vec3(.65,.91,1.),tint),mixIn);
  }
`
