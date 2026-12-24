import * as T from './lib/three.module.min.js'
import {deck,apron,lampY,flipPanel} from './layout.js'
import {restoreFrontLight} from './scrim.js'
import {visibility,pulseControl,response} from './beam-shaping.js'
import {yiwaiPalette,yiwaiEaveLight} from './yiwai.js'
import {airUniforms,airRig} from './weather-light.js'
import {houseUniforms,houseRig} from './house-light.js'
import {scoreUniforms,scoreRig} from './score-light.js'
import {preludeGLSL,preludeRig,crossingGLSL,barFrames} from './diamond-light.js'

// ACME TORNADO / TB 5 IP. The model leaves 184 mm between motor pivots
// on a bar fitting each slightly shorter curved section of the truss.
export const tb5={pitch:.184,ledsPerHead:24,positions:[-2,-1,0,1,2],minAngle:3,maxAngle:30}
export const beamAngle=zoom=>tb5.minAngle+zoom*(tb5.maxAngle-tb5.minAngle)
const narrowSlope=Math.tan(tb5.minAngle*Math.PI/360).toFixed(6)

export function expandHeads(rig){
  const heads=[]
  for(const [x,y,z,nx,nz,layer,i,count] of rig){
    if(layer===3)continue
    for(const index of tb5.positions){
      const dx=index*tb5.pitch
      heads.push([x+dx*nz,y,z-dx*nx,nx,nz,layer,i,count,index])
    }
  }
  return heads
}

const cue=`
${pulseControl}
${yiwaiPalette}
${yiwaiEaveLight}
${preludeGLSL}
${crossingGLSL}
attribute vec4 crossFrame;
uniform vec4 yiLight,yiTime;
uniform vec4 liveCue,twCue,twLight,yx;
uniform vec4 overture,openBeat,openRail,openDrum;
uniform vec4 cageBeat,cageRig,cageState,cageOuter,cageRhythm;
uniform vec4 athenaBeat,athenaMotion,athenaSky,athenaCut;
uniform float openAge;
attribute vec3 anchor;
attribute vec2 outward;
attribute vec4 slot;
uniform vec4 motorPattern;
uniform float beamSlope,pixel,pinkSlant,sealFan;
uniform float t,level,burst,aim,media,number,opening,panelMoment,houseUp,art;
uniform vec4 scenes,react,pinkLight,pinkStage,pinkDance;
uniform vec4 score;
${scoreUniforms}
${airUniforms}
${houseUniforms}
uniform vec4 cityCue,luoLight,luoSolo,luoPair;
uniform vec4 bank;
uniform vec3 tone1,tone2,target,rigTint;
vec3 lightDir,beamColor,lamp,axisX,axisY;
float span,radius,dim,profile,houseSpread;
void program(){
  houseSpread=1.;
  float lane=slot.x,id=slot.y;
  profile=step(2.5,lane);
  vec3 N=vec3(outward.x,0.,outward.y);
  vec3 X=vec3(N.z,0.,-N.x);
  vec3 Y=vec3(0.,1.,0.);
  float ring=id/slot.z*6.2831853;
  float sector=floor(id/7.);
  float f=(mod(id,7.)-3.)/3.;
  float alternate=mod(sector,2.)*2.-1.;
  float drift=sin(t*.47+sector*.22);
  float beat=.61+.39*cos(1.32*t+sector*.85);
  float flow=.55+.45*sin(t*1.22+ring*6.+lane*1.13);
  float strong=1.-step(.5,mod(id,5.));
  float flash=react.w*.48+react.x*.12+burst*.38;
  float cooldown=1.-.9*houseUp;
  float open=1.-.86*panelMoment;
  float cold=step(20.5,number)*step(number,21.5);
  float accent=sin(t*.53+ring*4.);
  // Programme banks are blended during motor travel.
  float parallel=scenes.x,fan=scenes.y,crossing=scenes.z,lift=scenes.w;
  float wave=clamp(1.-dot(scenes,vec4(1.)),0.,1.);
  float chase=ring*6.-t*1.24+lane*.55;
  float crest=.5+.5*sin(chase);
  float sweep=sin(t*.38);
  float sw=alternate*(.36+.2*drift);
  float pan=parallel*(.29*sweep)+fan*f*.58+crossing*sw+lift*(.26*f+.66*drift);
  pan+=wave*.39*cos(chase);
  float hot=.32+.68*flow;
  float haze=0.;
  beamColor=mix(tone1,tone2,.36+.49*beat);
  if(lane<.5){
    float tilt=.12+.35*fan+.23*crossing+.43*lift+.18*(1.+drift)+.067*f+.62*wave*crest;
    lightDir=normalize(N+pan*X+Y*tilt);
    span=34.+13.*flow;
    radius=(.63+flow*.56+react.y*.29)*(.92+.72*parallel);
    dim=hot*(.43+.28*flash)*(.37+.63*step(.5,mod(id,2.)));
    dim*=open*(1.-opening);
    dim*=.29+.71*smoothstep(-.65,.13,accent);
    if(art==1.)beamColor=mix(beamColor,vec3(.69,.81,1.),.67);
    if(number==23.)dim+=.24*strong*panelMoment;
    haze=.016+.97*strong;
  }else if(lane<2.5){
    float upper=lane-1.;
    vec3 horizontal=N+X*pan;
    float down=.39+.39*fan+.31*parallel+.22*cos(ring*4.+t*.34);
    vec3 roof=normalize(horizontal+Y*(.21+.27*flow+.44*lift+.49*wave*crest));
    vec3 skirt=normalize((.2+.42*lift+.35*wave*crest)*N+X*pan-Y*down);
    lightDir=mix(skirt,roof,upper);
    span=mix(30./max(.56,-lightDir.y),51.+18.*sweep,upper);
    radius=(.66+.38*beat+.54*flash)*mix(1.,1.45,upper);
    dim=mix(.215,.205,upper)*(.23+.77*flow)*(1.+flash)*open;
    dim*=mix(.09,.83,step(.95,mod(id,3.)))*(.37+.63*smoothstep(-.74,.42,accent));
    dim*=1.-.982*opening;
    if(number==3.&&upper>.5){
      dim+=.3*panelMoment*strong;
      beamColor=vec3(.3,.47,1.);
    }
    haze=mix(.05,1.2,strong)*(.14+.86*upper);
  }else{
    float turn=sin(t*.33+ring*3.);
    float focus=aim*step(4.55,mod(id,6.));
    float reach=8.+3.8*cos(ring*4.+t*.46);
    vec3 q=anchor-reach*N+X*(2.8*sweep+f*5.6*fan+8.*sw*crossing+wave*5.9*cos(chase));
    q.y=${(apron.y+.02).toFixed(3)};
    vec3 tracking=anchor+((target-anchor)*(anchor.y-q.y)/max(1.,anchor.y-target.y));
    q=mix(q,tracking,focus);
    vec3 ray=q-anchor;
    span=length(ray);
    lightDir=ray/span;
    float selected=step(.95,mod(id,3.));
    dim=(.11+.27*flow+.28*cold+.22*flash)*selected*open*(1.-.97*opening);
    dim+=.15*strong*panelMoment*(1.-houseUp);
    dim=mix(dim,.61,focus);
    radius=mix(.78+.52*turn+.87*parallel+.38*react.y,1.07,focus);
    beamColor=mix(mix(tone1,tone2,.71),vec3(.95,.97,1.),.39+.46*focus);
    haze=.057;
  }
  dim*=mix(1.,.28+1.45*crest*crest,wave*(1.-profile*aim));
  if(number==8.){
    // A brief white fan on the apron as the last blue strip rolls out.
    float finish=smoothstep(260.,265.,media)*(1.-smoothstep(268.,272.,media));
    float picked=strong*finish*(1.-step(.5,lane));
    lightDir=normalize(mix(lightDir,Y*.95+N*.29+X*f*.14,picked));
    beamColor=mix(beamColor,vec3(.62,.82,1.),picked);
    dim=dim*.42+.64*picked;
    span=mix(span,26.,picked);
  }
  if(number==6.&&panelMoment>0.){
    // Amber fans on the two short sides frame the arched window.
    float window=panelMoment*smoothstep(.64,.96,abs(outward.x));
    float lit=1.-step(.5,abs(f)*3.);
    float angle=alternate*.23+.15*sweep;
    if(lane<.5){
      lightDir=normalize(mix(lightDir,.5*N+.78*Y+angle*X,window));
      span=mix(span,16.,window);
      dim=mix(dim,lit*(1.16+1.39*beat),window);
    }else if(lane<1.5){
      lightDir=normalize(mix(lightDir,.05*N-Y+angle*X,window));
      span=mix(span,29.,window);
      dim=mix(dim,lit*(1.05+.94*flow),window);
    }
    beamColor=mix(beamColor,vec3(1.,.54,.115),window);
  }
  if(number==21.){
    float glitter=pow(.5+.5*cos(6.*ring+.61*media),5.);
    float frost=liveCue.x;
    if(lane<2.5){
      float floorLamp=1.-step(.5,lane);
      float under=step(.5,lane)*(1.-step(1.5,lane));
      lightDir=normalize(N*(1.-.74*under)+X*(.082*alternate+.17*drift*frost)+Y*mix(.085+.21*frost,-1.,under));
      dim=strong*(liveCue.z*(.063+.12*glitter)*floorLamp+(.036+.12*frost)*under+.11*frost*glitter);
      span=32.+20.*frost;
    }else dim*=.5+.17*frost;
    beamColor=mix(vec3(.88,.96,1.),vec3(.055,.41,1.),liveCue.y*(1.-profile));
    haze*=.21;
  }
  if(number==3.){
    float red=liveCue.x,blue=liveCue.y,gold=liveCue.z;
    float run=pow(.5+.5*cos(6.*ring-1.8*media),4.);
    float selectBar=1.-step(.5,abs(mod(id,8.)-3.));
    if(lane<.5){
      lightDir=normalize(N+X*alternate*(.33+.31*run)+Y*(.048+.16*run));
      beamColor=mix(vec3(.44,.79,1.),vec3(1.,.74,.057),gold*abs(outward.x));
      dim=selectBar*(.12+.29*run+.46*gold+.57*liveCue.w);
      span=58.;
    }else if(lane<1.5){
      lightDir=normalize(N*.27+X*(.17*alternate+.26*sweep)-Y);
      beamColor=vec3(.69,.94,1.);
      dim=strong*(.084+.28*run+.095*red+.43*liveCue.w);
      span=31.;
    }else if(lane<2.5){
      lightDir=normalize(N+X*(.74*alternate+.26*drift)+Y*(.22+.26*run));
      beamColor=mix(vec3(.125,.28,1.),vec3(1.,.01,.003),red);
      dim=selectBar*(blue*(.25+.29*run+.19*liveCue.w)+red*.055);
      span=93.;
    }else dim*=.43;
    haze*=.28;
  }
  if(number==18.){
    float city=smoothstep(100.,110.,media)*(1.-smoothstep(269.,278.,media));
    float pass=pow(.5+.5*cos(4.*ring-1.29*media),5.);
    float group=1.-step(.5,abs(mod(id,11.)-5.));
    if(lane<2.5){
      float down=step(.5,lane)*(1.-step(1.5,lane));
      float rail=1.-step(.5,lane);
      lightDir=normalize(N+X*(.26*alternate+.14*sweep)+Y*mix(.08+.14*pass,-1.12,down));
      beamColor=mix(vec3(.69,.94,1.),vec3(1.,.79,.52),liveCue.z*.78);
      beamColor=mix(beamColor,vec3(1.,.019,.006),liveCue.x);
      dim=group*(city*(.105+.26*pass+.095*rail)+liveCue.w*.38+liveCue.x*.088);
      span=mix(82.-24.*rail,39.,down);
    }else dim*=.29;
    haze*=.27;
  }
  if(number==19.){
    float gust=.5+.5*cos(4.*ring-media*1.19);
    float group=1.-step(.5,abs(mod(id,10.)-3.));
    if(lane<2.5){
      float down=step(.5,lane)*(1.-step(1.5,lane));
      float low=1.-step(.5,lane);
      lightDir=normalize(N+X*(alternate*.17+.27*sweep)+Y*mix(.085+.42*gust,-1.41,down));
      beamColor=mix(vec3(1.,.77,.55),vec3(1.,.14,.018),low*liveCue.x);
      dim=group*(liveCue.y*(.043+.053*gust)+liveCue.x*(.13+.42*gust)*low+.49*liveCue.w);
      span=36.+21.*low;
    }else dim*=.35;
    haze*=.31;
  }
  if(number==27.){
    float pass=pow(.5+.5*cos(5.*ring-2.29*media),6.);
    float pick=1.-step(.5,abs(mod(id,14.)-6.));
    float mint=liveCue.y;
    if(lane<.5){
      lightDir=normalize(N+.56*alternate*X+Y*(.043+.14*pass));
      beamColor=mix(vec3(1.,.59,.16),vec3(1.,.93,.83),liveCue.z);
      span=61.;
      dim=pick*(.11+liveCue.z*(.21+.31*pass)+.65*liveCue.w);
    }else if(lane<1.5){
      lightDir=normalize(.28*N-Y+.17*X*alternate);
      beamColor=vec3(1.,.83,.63);
      span=28.;
      dim=strong*(.07*liveCue.z+.42*liveCue.w);
    }else if(lane<2.5){
      lightDir=normalize(N+X*(.65*alternate+.44*sin(1.86*media+sector))+Y*(.08+.19*drift));
      span=94.;
      beamColor=vec3(.42,1.,.076);
      dim=pick*mint*(.25+.56*pass+.12*flash);
    }else dim*=.17;
    haze*=.18;
  }
  if(number==17.){
    float bank=pinkLight.x,hit=pinkLight.y;
    float train=.5+.5*cos(ring*8.-media*1.6);
    float pick=1.-step(.5,mod(id,12.));
    float circuit=bank*(.24+.76*train)+hit*.54;
    float kick=pinkDance.x;
    float part=mod(sector+lane*2.-pinkDance.y,5.);
    float chaseBeat=kick*(1.-step(.5,part))*bank;
    float bloom=pinkDance.z;
    float age=pinkStage.z;
    float crowd=smoothstep(-.02,.23,age)*(1.-smoothstep(13.,21.,age));
    float openingFan=smoothstep(.0,1.3,age)*(1.-smoothstep(4.,10.,age));
    float travel=.5+.5*cos(8.*ring-2.16*age);
    float sweepGroup=1.-step(.5,abs(mod(id+2.,10.)-5.));
    float rising=clamp(.35+travel*.54+openingFan*.28,0.,1.);
    beamColor=vec3(1.,.44,.31);
    if(lane<.5){
      lightDir=normalize(N+X*.37*sin(media*.61+sector)+Y*(.13+.1*drift));
      span=39.+8.*train;
      dim=pick*circuit*(.39+.19*flash);
      if(crowd>0.){
        vec3 launch=normalize(N+X*alternate*(.34-.68*travel)+Y*(.17+.29*rising));
        lightDir=normalize(mix(lightDir,launch,crowd));
        dim+=sweepGroup*crowd*(.17+.46*travel+.34*hit);
        span+=crowd*29.;
        beamColor=mix(beamColor,vec3(1.,.084,.041),crowd*.77);
      }
    }else if(lane<2.5){
      float upper=lane-1.;
      vec3 floorRay=normalize(.32*N+X*.18*drift-Y*.89);
      vec3 fanRay=normalize(N+X*.27*drift+Y*(.21+.11*drift));
      lightDir=normalize(mix(floorRay,fanRay,upper));
      span=mix(38.,66.,upper);
      dim=pick*circuit*mix(.23,.081,upper);
      beamColor=mix(vec3(1.,.68,.53),vec3(1.,.31,.19),upper);
      if(crowd>0.){
        // A high fan grazes the upper seats. Below it, a cooler bank
        // opens from the apron, then tracks the outer rows in sections.
        float crossfade=smoothstep(.1,1.6,age);
        float tilt=mix(-.44+.27*rising,-.07+.21*travel,upper);
        vec3 fanDir=normalize(N+X*(upper*2.-1.)*(.4*drift+.3*alternate)+Y*tilt);
        float lit=sweepGroup*crowd;
        lightDir=normalize(mix(lightDir,fanDir,lit*crossfade));
        span=mix(span,113.+21.*upper,lit);
        vec3 pearl=mix(vec3(.42,.81,1.),vec3(1.,.76,.51),upper);
        beamColor=mix(beamColor,mix(vec3(1.,.11,.16),pearl,.28+.72*travel),lit);
        dim+=lit*(.072+.17*travel+.07*flash+.097*openingFan);
      }
    }else{
      vec3 ray=vec3(0.,${deck.y+.08},0.)-anchor;
      float focus=step(.9,abs(outward.x))*step(abs(anchor.z),2.5);
      span=mix(span,length(ray),focus);
      lightDir=normalize(mix(lightDir,normalize(ray),focus));
      radius=1.73+.43*train;
      beamColor=mix(vec3(1.,.64,.44),vec3(.22,.65,.83),focus);
      dim=.14*aim+focus*(.31+.27*bank)+.068*pick*bank;
      // Track the two files with four profiles, outside the diagonal
      // pair. The front and rear pairs stay on their own half of the deck.
      if(aim<.01&&media>93.&&media<249.&&abs(outward.y)>.98){
        float pair=abs(anchor.x-19.25);
        if(abs(pair-6.)<.87){
          float entry=smoothstep(93.,108.,media)*(1.-smoothstep(246.,249.,media));
          vec3 catchAt=vec3(pinkDance.w+sign(anchor.x-19.25)*2.16,
                            ${deck.y+.08},outward.y*(4.93+.49*sin(media*1.1)));
          vec3 delta=catchAt-anchor;
          lightDir=normalize(delta);
          span=length(delta);
          radius=2.95+.28*train;
          beamColor=mix(vec3(1.,.7,.56),vec3(.42,.78,1.),pinkStage.y);
          dim=entry*(.13+.16*bank+.078*kick+.46*bloom);
        }
      }
      // Use selected profile heads along the two long and two short
      // sides. Keep the narrow white diagonals clear of the LED fascia.
      if(pinkSlant>0.&&aim<.01){
        float side=step(.9,abs(outward.x));
        float along=dot(anchor,X);
        float pickLine=1.-step(1.04,abs(abs(along)-mix(23.,11.,side)));
        if(pickLine>.5){
          float end=along*(.45+.16*sin((media-201.)*1.43));
          vec3 goal=N*mix(18.7,35.,side)-X*end+Y*${deck.y+.08};
          vec3 beam=goal-anchor;
          lightDir=normalize(beam);
          span=length(beam);
          float violet=smoothstep(207.,210.,media);
          radius=mix(.46,.22,violet);
          dim=1.23*pinkSlant*(1.+violet*.41*kick);
          beamColor=mix(vec3(.82,.9,1.),vec3(.51,.31,1.),violet);
        }
      }
    }
    if(profile<.5){
      // Pass a kick between five banks. The second opening fans white
      // from the apron and the upper rail, with a descending middle row.
      float beatHead=1.-step(.5,mod(id,7.));
      float fanHead=1.-step(.5,mod(id+2.,10.));
      float sweepHit=beatHead*chaseBeat;
      float flood=fanHead*bloom;
      float warm=step(.5,lane);
      dim+=sweepHit*mix(.57,.25,warm);
      beamColor=mix(beamColor,vec3(1.,.78,.73),sweepHit);
      if(flood>0.){
        float lift=lane<.5?.34:lane<1.5?-.46:.23;
        vec3 whiteRay=normalize(N+X*.13*alternate+Y*lift);
        lightDir=normalize(mix(lightDir,whiteRay,flood));
        span=mix(span,85.+32.*warm,flood);
        dim+=flood*(.66+.24*kick)*mix(1.,.57,warm);
        beamColor=mix(beamColor,vec3(.93,.97,1.),flood);
      }
    }
    ${preludeRig}
    dim*=1.-pinkLight.w*.92;
  }
  if(number==26.||number==28.||number==30.)dim*=mix(.34,1.,profile);
  if(number==5.||number==25.||number==26.){
    float focusRow=step(2.5,lane);
    float accents=step(.55,mod(sector,3.));
    dim*=mix(.036+.076*accents,.52,focusRow);
    if(number==5.)beamColor=mix(beamColor,vec3(.18,.47,1.),.6);
  }
  // Let the dark passages and playback-heavy sections leave the walls
  // legible. Keep the hand-timed chorus and manual focus controls intact.
  if(number!=17.&&opening<.01&&houseUp<.01){
    float rate=mix(.64,1.13,score.x)+.16*score.z;
    if(number==15.||number==16.||number==18.)rate*=mix(.18,.68,smoothstep(74.,115.,media));
    if(number==15.)beamColor=mix(vec3(.025,.41,1.),beamColor,smoothstep(75.,135.,media));
    if(number==16.)beamColor=mix(beamColor,vec3(1.,.21,.09),.72);
    if(number==24.)rate*=.1+.54*smoothstep(90.,154.,media);
    dim*=mix(rate,1.,profile*aim);
  }
  if(lane>1.5&&lane<2.5&&number!=17.&&number!=37.&&houseUp<.01&&opening<.5)
    beamColor=mix(beamColor,rigTint,.72*(1.-aim));
  // The cold floor sweep in 野心 opens into two crossing rows. The red
  // roof recovers as the lowest screen tilts away from the audience.
  if(number==2.&&aim<.21){
    float white=liveCue.z,blue=liveCue.y,fanOut=yx.w;
    float pass=pow(.5+.5*cos(5.*ring-2.01*media),5.);
    float lead=smoothstep(239.5,240.4,media-.44*abs(anchor.x)/42.);
    float line=1.-step(.5,mod(id,6.));
    float pulse=pow(.5+.5*cos(8.*ring-media*3.51),6.);
    if(lane<2.5){
      float low=1.-step(.5,lane),roof=step(1.5,lane),under=1.-low-roof;
      float pitch=mix(.04+.07*pass,-.068-.07*pass,roof);
      pitch=mix(pitch,.16*blue+pitch,low);
      pitch=mix(pitch,mix(-1.17+.15*drift,.89+.23*drift,low),white);
      pitch=mix(pitch,-1.64+.34*drift,under);
      float yaw=alternate*.18+.08*drift;
      yaw=mix(yaw,.57*dot(anchor,X)/43.+.114*drift,low*fanOut);
      // A short upward fan over the low lasers before the last chase.
      float snap=low*smoothstep(258.13,258.27,media)*(1.-smoothstep(258.54,258.69,media));
      yaw=mix(yaw,.83*dot(anchor,X)/43.,snap);
      pitch=mix(pitch,1.36,snap);
      lightDir=normalize(N+X*yaw+Y*pitch);
      vec3 cold=mix(vec3(.31,.46,1.),vec3(.83,.91,1.),pass);
      beamColor=mix(vec3(.99,.013,.002),cold,low*blue);
      beamColor=mix(beamColor,vec3(.83,.93,1.),max(white,yx.z*low));
      beamColor=mix(beamColor,vec3(1.,.4,.08),yx.y);
      float pick=1.-step(.5,mod(id,9.));
      float base=strong*(.054+.34*pass+.10*blue*low)*(.22+.78*(1.-under));
      float rows=line*(.28+.11*beat+.14*pulse)*(low*lead+roof*.78)+under*pick*.18;
      dim=mix(base+pick*blue*(.19+.29*pass)*low,rows,fanOut);
      dim+=pick*(white-fanOut)*(.32+.57*pass)+yx.z*strong*.125*low;
      beamColor=mix(beamColor,vec3(.87,.95,1.),snap);
      dim=mix(dim,line*.81,snap);
      dim*=1.-.72*opening;
      span=mix(39.+37.*max(low,roof),48.,under);
    }else{
      dim=.12*aim+.28*white*strong+yx.z*.091;
      beamColor=vec3(.81,.88,1.);
    }
    dim*=mix(.81,.66,white)*(1.-.51*yx.y);
    haze=0.;
  }
  if(number==11.){
    float crown=liveCue.z,cold=liveCue.y;
    float pass=pow(.5+.5*cos(ring*7.-media*2.82),4.);
    if(lane<2.5){
      float top=step(1.5,lane),low=1.-step(.5,lane);
      float pick=1.-step(.5,abs(mod(id,9.)-4.));
      // Aim neighbouring roof bars toward one another above the wall.
      float yaw=alternate*mix(.15,.46,top)+.083*drift;
      float pitch=mix(-1.37,.12+.21*pass,low);
      pitch=mix(pitch,.09+.14*sweep-.47*cold,top);
      lightDir=normalize(N+X*yaw+Y*pitch);
      beamColor=mix(vec3(1.,.01,.004),vec3(.21,.85,1.),cold*step(.5,pick+low));
      beamColor=mix(beamColor,vec3(.98,.92,1.),top*liveCue.w);
      dim=strong*(.033+.16*pass+.11*crown)*(.23+.77*max(low,top))+
        pick*cold*crown*(.27+.52*pass+.43*liveCue.w);
      span=37.+45.*max(top,low);
    }else dim*=.22;
    dim*=.61-.24*liveCue.w;
    haze=0.;
  }
  if(number==6.&&media>=241.){
    float blue=liveCue.y,rail=liveCue.z,white=liveCue.w;
    float rays=smoothstep(340.74,341.29,media)*(1.-smoothstep(346.46,347.4,media));
    float pulse=pow(.5+.5*cos(ring*7.-media*2.32),4.);
    if(lane<2.5){
      float low=1.-step(.5,lane),top=step(1.5,lane);
      float pick=1.-step(.5,abs(mod(id,10.)-3.));
      float height=mix(-1.41,-.32-.27*white,top);
      height=mix(height,.07+.23*pulse+.19*white,low);
      height=mix(height,.047+.035*cos(media*1.7+sector),rays*low);
      float yaw=.21*sin(ring*5.-media*1.24)+alternate*(.18+.22*white);
      lightDir=normalize(N+X*mix(yaw,.36*alternate,low*rays)+Y*height);
      vec3 tint=mix(tone1,tone2,.12+.55*pulse+.28*top);
      tint=mix(tint,vec3(.7,.98,.22),blue*low*step(.5,alternate)*(.29+.48*white)*(1.-rays));
      beamColor=mix(tint,vec3(.81,.94,1.),max(white*(.38+.62*top),rays*low));
      dim=strong*(.023+blue*(.029+.16*pulse+.042*rail))+
        pick*blue*(.11*pulse+.31*white+.67*low*rays)+strong*white*(.19*top+.18*low);
      dim*=mix(.65,.29,white)*mix(1.,.22,top*rays);
      dim+=.094*strong*top*liveCue.x*pulse;
      span=mix(46.+23.*top,73.+39.*rays,low);
    }else{
      beamColor=mix(tone2,vec3(.91,.95,1.),white);
      dim=.043*aim+.074*strong*blue;
    }
    haze=0.;
  }
  if(number==16.){
    float laser=smoothstep(181.38,181.64,media)*(1.-smoothstep(193.15,193.64,media));
    float white=liveCue.w,blue=liveCue.y,rail=liveCue.z;
    float pass=pow(.5+.5*cos(ring*6.-media*3.42),5.);
    float end=smoothstep(265.,266.3,media);
    if(lane<2.5){
      float low=1.-step(.5,lane),top=step(1.5,lane);
      float pick=1.-step(.5,abs(mod(id,10.)-4.));
      float pitch=mix(-1.58,.07+.22*pass,low);
      pitch=mix(pitch,-.42+.17*sweep,top);
      pitch=mix(pitch,.056+.033*sin(media*3.1+sector*.65),low*laser);
      lightDir=normalize(N+X*(.24*alternate+.17*sin(ring*5.-media*1.8))+Y*pitch);
      vec3 railTint=mix(vec3(1.,.015,.006),vec3(.06,.35,1.),blue);
      beamColor=mix(railTint,vec3(.86,.95,1.),max(end,max(white*.83,blue*(.23+.24*strong))));
      dim=rail*strong*(.061+.24*pass+.16*white)+blue*pick*low*(.21+.39*pass+.53*laser)
        +top*pick*(.23*rail*blue+white*.38);
      dim*=mix(.56,.31,top*laser)*(1.-.41*white);
      span=mix(49.+13.*top,71.+43.*laser,low);
    }else{
      beamColor=vec3(.78,.91,1.);
      dim=(.12*aim+.18*strong*rail)*(.63-.24*white);
    }
    haze=0.;
  }
  if(number==20.){
    dim=0.;
    haze=0.;
  }
  if(number==23.){
    float silk=liveCue.z,blue=liveCue.y;
    float ripple=.5+.5*cos(4.*ring-media*.83);
    if(lane<2.5){
      float top=step(1.5,lane),low=1.-step(.5,lane);
      float pick=1.-step(.5,abs(mod(id,9.)-3.));
      float angle=mix(-1.26,.082+.18*ripple,low);
      angle=mix(angle,-.49-.38*ripple,top);
      lightDir=normalize(N+X*alternate*(.24+.19*ripple)+Y*angle);
      beamColor=mix(vec3(.58,.19,.9),vec3(.79,.93,1.),silk);
      beamColor=mix(beamColor,vec3(.23,.56,1.),blue*low);
      dim=.018*strong+pick*(silk*(.18+.32*ripple+.62*liveCue.w)*(.58+.42*top)
        +low*blue*(.13+.42*ripple));
      span=34.+33.*max(low,top);
    }else{
      beamColor=vec3(.99,.8,.72);
      dim*=.32;
    }
    dim*=.58-.27*liveCue.w;
    haze=0.;
  }
  if(number==34.&&media<444.){
    float sea=liveCue.x,blue=liveCue.y,rim=liveCue.z;
    float roll=.5+.5*cos(media*.86-ring*4.);
    float pass=pow(roll,6.);
    float group=1.-step(.5,abs(mod(id,10.)-3.));
    float exit=smoothstep(402.,444.,media);
    vec3 mint=mix(vec3(.49,1.,.13),vec3(.18,.58,1.),blue);
    if(lane<.5){
      lightDir=normalize(N+X*(alternate*.25+.12*sweep)+Y*(.064+.089*roll));
      beamColor=mix(mint,vec3(.78,.99,1.),pass);
      dim=mix(group*sea*(.08+.5*pass)+strong*rim*(.12+.51*pass+liveCue.w),dim,exit);
      span=52.;
    }else if(lane<2.5){
      float top=lane-1.;
      lightDir=normalize(N+X*(.19*alternate+.12*drift)+Y*mix(-1.34,.085+.06*roll,top));
      beamColor=mix(mint,vec3(.18,.57,1.),top);
      dim=mix(group*(sea*(.06+.28*pass)+.12*rim)*(.75+.25*top),dim,exit);
      span=mix(35.,84.,top);
    }else{
      beamColor=mix(vec3(.79,.88,1.),mint,.63*sea);
      dim=mix(.038*strong+.084*sea*roll+aim*.26*strong,dim,exit);
    }
    haze*=exit;
  }
  if(number==9.){
    float crest=pow(.5+.5*cos(ring*3.-media*.79),5.);
    float glint=liveCue.w+.29*liveCue.y+.34*liveCue.z;
    float group=1.-step(.5,abs(mod(id,9.)-3.));
    if(lane<2.5){
      float roof=step(1.5,lane);
      float low=1.-step(.5,lane);
      float angle=mix(-1.49,.1+.095*crest,max(low,roof));
      lightDir=normalize(N+Y*angle+X*.28*sin(ring*4.-media*.51));
      beamColor=mix(vec3(.011,.18,.88),vec3(.36,.95,1.),crest);
      span=36.+45.*roof;
      dim=liveCue.x*group*(.115+.35*crest+.39*glint)*(.3+.7*max(roof,low));
      haze*=.16;
    }else{
      beamColor=vec3(.51,.71,1.);
      dim*=.27+.23*glint;
    }
  }
  if(number==10.){
    float phase=athenaBeat.x,kick=athenaBeat.y,snap=athenaBeat.z,bankId=athenaBeat.w;
    float low=1.-step(.5,lane),roof=step(1.5,lane),down=1.-low-roof;
    float curtain=athenaSky.x,chorus=athenaMotion.w,fanOut=athenaMotion.z;
    float travel=.5+.5*cos(ring*6.-phase*.785398+lane*2.094);
    float gate=pow(travel,4.);
    float ripple=pow(.5+.5*cos(ring*8.+phase*1.5708-lane*3.142),5.);
    float flank=1.-step(.5,mod(floor(id/3.)+lane*2.-bankId,8.));
    float follow=exp(-.014*dot(anchor.xz-athenaMotion.xy,anchor.xz-athenaMotion.xy));
    float bank=1.-step(.5,mod(id,8.));
    float pin=1.-step(.5,abs(slot.w));
    float bounce=sin(ring*4.+phase*.39);
    if(lane<2.5){
      float slope=mix(.15+.37*travel+.48*chorus*ripple,-1.84+.6*bounce,down);
      slope=mix(slope,.08+.56*gate,roof);
      slope=mix(slope,mix(3.56,-4.4,down),curtain*(1.-roof));
      lightDir=normalize(N+X*(.39*bounce+alternate*.31*chorus)*(1.-curtain)+Y*slope);
      beamColor=mix(rigTint,tone2,max(down*.77,kick*flank));
      float crimson=liveCue.x*(1.-liveCue.w);
      beamColor=mix(beamColor,vec3(.79,.009,.005),.48*crimson);
      beamColor=mix(beamColor,vec3(1.,.39,.062),crimson*follow*(.38+.26*kick));
      beamColor=mix(beamColor,vec3(.73,.94,1.),max(liveCue.w,(.87-.57*crimson)*flank*snap));
      float engines=(.29+.56*gate+.42*ripple)*fanOut;
      float run=strong*(.16+.84*pin)*engines*(.67+.74*kick);
      float rows=curtain*(low+.39*down)*pin*(.23+.65*gate+.41*follow);
      float notes=(.28+.72*pin)*(flank*snap*(.27+.53*strong)+bank*kick*(.32+.56*chorus));
      dim=(rows+run+notes+bank*(.12*low+.42*down)*follow+liveCue.w*strong*(.39+.65*pin))*
        athenaCut.w*(1.-.977*athenaSky.w)*(1.-crimson*(.18+.1*chorus)*(1.-follow));
      span=mix(56.+35.*chorus,43.,down)+12.*kick;
      haze*=.22;
    }else{
      lightDir=normalize(vec3(athenaMotion.x,5.1,athenaMotion.y)-anchor);
      dim=(.032+.085*kick)*follow*athenaCut.w;
      beamColor=mix(vec3(1.,.88,.76),vec3(1.,.48,.12),liveCue.x*(1.-liveCue.w));
      span=32.;
    }
  }
  if(number==15.){
    float red=liveCue.x,laser=liveCue.z;
    float pass=pow(.5+.5*cos(ring*4.+media*1.91),4.);
    float group=1.-step(.5,abs(mod(id,11.)-4.));
    if(lane<2.5){
      float top=step(1.5,lane);
      float lower=1.-step(.5,lane);
      float sweepAngle=.12+.21*sin(.81*media+sector);
      lightDir=normalize(N+X*alternate*(.43+.16*sweepAngle)+Y*mix(-1.21,.08+sweepAngle*.55,max(top,lower)));
      float blue=clamp(.78*liveCue.y+top*.36+laser*step(.5,alternate),0.,1.);
      beamColor=mix(vec3(1.,.004,.006),vec3(.012,.27,1.),blue);
      beamColor=mix(beamColor,vec3(.78,.89,1.),liveCue.w);
      dim=group*red*(.062+.31*pass+.62*laser+.5*liveCue.w)+.045*strong*red;
      span=mix(38.,82.,max(top,lower));
      haze*=.35;
    }else{
      beamColor=mix(vec3(.28,.63,1.),vec3(1.,.066,.03),red);
      dim*=.22+.23*laser;
    }
  }
  if(number==37.){
    float ringOn=luoLight.z,hit=luoLight.x,flare=luoLight.y;
    float warm=smoothstep(163.,167.,media)*(1.-smoothstep(194.6,195.,media));
    float white=flare*(.62+.38*hit);
    beamColor=vec3(1.,.017,.004);
    if(lane<2.5){
      float swing=alternate*.34+.22*cos(.93*media+ring*3.1);
      float twist=.16+.19*flow+.27*hit;
      float on=strong*(.22+.78*step(1.9,mod(id,4.)));
      if(lane<.5){
        lightDir=normalize(N+X*swing+Y*mix(.095,twist,max(flare,warm)));
        span=27.+26.*flare;
        dim=on*(.017+.074*ringOn+.36*warm+.79*white+.1*luoLight.w);
        beamColor=mix(beamColor,vec3(1.,.33,.033),warm);
        beamColor=mix(beamColor,vec3(1.,.85,.59),flare);
      }else{
        float top=step(1.5,lane);
        lightDir=normalize(N+X*(swing+.25*alternate*hit)+Y*mix(-1.21,.19+.34*twist,top));
        dim=on*(.013+.047*ringOn+.067*cityCue.w+.24*white+.091*warm);
        beamColor=mix(beamColor,vec3(1.,.83,.61),flare);
        span=mix(32.,58.,top);
      }
    }else{
      float pick=mod(id,15.);
      vec2 dest=mix(luoPair.xy,luoPair.zw,step(60.,id));
      float soloOn=luoSolo.z*(1.-smoothstep(21.,34.,media));
      if(pick<.5){
        lightDir=normalize(vec3(mix(dest.x,luoSolo.x,soloOn),3.62,mix(dest.y,luoSolo.y,soloOn))-anchor);
        dim=.42*luoSolo.w+.91*soloOn+.24*white;
        beamColor=vec3(1.,.92,.78);
        span=length(anchor-vec3(dest.x,3.62,dest.y))+3.;
      }else{
        beamColor=mix(vec3(1.,.12,.04),vec3(1.,.72,.4),step(.5,mod(id,2.)));
        dim*=.12+.49*cityCue.w+.28*ringOn;
      }
    }
    haze=0.;
  }
  if(number==31.){
    float travel=yiTime.y,flare=yiLight.y,beatPop=yiTime.z;
    float phase=yiCue.x;
    float swing=sin(phase*1.57+ring*4.3+lane*1.18);
    float call=.5+.5*cos(ring*6.-phase*1.57+lane*1.37);
    float choose=step(.5,mod(floor(id/5.),3.));
    float bar=1.-step(.5,abs(mod(id,5.)-1.));
    float soloBar=1.-step(.5,abs(mod(id,15.)-6.));
    float index=floor(id/5.)*2.+lane*2.+floor(phase*.5);
    vec3 dye=mix(festival(index),festival(index+1.),smoothstep(.62,1.,fract(phase*.5)));
    vec3 warm=vec3(1.,.67,.25);
    vec3 tint=mix(warm,dye,yiLight.x);
    tint=mix(tint,vec3(.91,.046,.51),yiLight.w);
    tint=mix(tint,vec3(.52,.43,1.),yiTime.w*.62);
    tint=mix(tint,vec3(.72,.79,1.),flare);
    // The floor chases turn ivory as the dense colour columns disperse.
    // Send the long beams into the bowl rather than through the upper LED.
    float tail=yiCue.w*smoothstep(2.,13.,yiTime.x);
    float rake=.5+.5*cos(phase*1.570796-3.*ring);
    float crest=pow(rake,5.);
    if(lane<.5){
      // Rake the audience, avoiding a blanket of beams across the artwork.
      lightDir=normalize(N+(.29*swing+.23*tail*(2.*rake-1.))*X+Y*(.075+.30*call+.12*flare));
      float roll=pow(.5+.5*cos(ring*8.-phase*1.570796),6.);
      dim=bar*(.33+.41*call+.48*beatPop+.36*flash+.53*roll)*travel*(.26+.74*choose);
      dim+=strong*flare*.16;
      dim*=1.-.36*flare;
      dim+=bar*tail*crest*(.39+.49*beatPop);
      span=48.+21.*call+tail*crest*16.;
      beamColor=mix(tint,vec3(1.,.84,.53),(.21+.64*rake)*tail+.12*yiTime.w);
    }else if(lane<1.5){
      lightDir=normalize(N*(.28+.35*call)+.28*swing*X-Y);
      dim=bar*(.046+.19*call*call+.09*flare)*travel+strong*yiCue.y*.034;
      beamColor=mix(tint,vec3(.87,.89,1.),.49);
      span=33.;
    }else if(lane<2.5){
      float sweep=yiEave(anchor,outward);
      lightDir=normalize(N+mix(.53*swing,-.31,sweep)*X+
        Y*mix(.011+.156*call+.028*beatPop,-.115,sweep));
      span=63.;
      dim=soloBar*(.18+.28*call+.17*beatPop)*travel*(1.-.45*flare);
      dim+=strong*sweep*.51;
      beamColor=mix(mix(tint,vec3(.93,.84,.68),.37),vec3(.81,.9,1.),sweep);
    }else{
      float pick=1.-step(.5,abs(mod(id,20.)-5.));
      dim=.065*travel*(.24+.76*call)+pick*aim*(.14+flare*.32)+yiCue.y*strong*.043;
      beamColor=mix(vec3(1.,.79,.42),vec3(.82,.91,1.),yiLight.x);
      dim+=pick*tail*crest*(.33+.23*beatPop);
      beamColor=mix(beamColor,vec3(1.,.87,.62),tail);
    }
    haze=0.;
  }
  if(twLight.w>.5){
    float foot=twLight.x,roof=liveCue.z;
    float kick=twCue.z,splay=twCue.w;
    float phase=twCue.y*1.570796;
    float sweep=.5+.5*cos(phase-ring*6.+lane*1.37);
    float pass=pow(sweep,5.);
    float pick=1.-step(.5,mod(id,10.));
    float wave=sin(phase*.62+ring*3.);
    beamColor=mix(vec3(.77,.89,1.),vec3(1.,.94,.79),foot*.64);
    if(lane<.5){
      lightDir=normalize(N+X*mix(.39*wave,.06*f,splay)+Y*(.029+.16*pass+.047*kick));
      float hold=smoothstep(166.35,166.68,media)*(1.-smoothstep(187.26,187.62,media));
      dim=pick*(.28*hold+.11*splay+foot*(.089+.33*pass+.14*kick));
      dim+=strong*(.054*liveCue.y+.042*liveCue.w);
      span=74.+29.*pass;
      beamColor=mix(beamColor,vec3(.66,.89,1.),.63);
    }else if(lane<1.5){
      lightDir=normalize(N*(.16+.87*sweep)+X*(.59*wave)-Y);
      dim=pick*(.029*liveCue.y+foot*(.047+.125*pass+.047*kick));
      span=35.+19.*sweep;
    }else if(lane<2.5){
      float yaw=dot(anchor,X)/43.;
      float flare=twLight.y*exp(-42.*pow(abs(yaw+.46-.27*smoothstep(243.,250.,media)),2.));
      lightDir=normalize(N+X*(.39*wave-.21*flare)-Y*(.09+.14*wave+.2*pass));
      dim=pick*roof*(.037+.14*pass+.062*kick)+.18*strong*flare;
      span=71.+18.*sweep;
      beamColor=mix(beamColor,vec3(.77,.89,1.),flare);
    }else{
      float track=aim*step(4.55,mod(id,6.));
      dim=pick*foot*(.049+.13*pass+.069*kick)+track*(.24+.19*foot);
      beamColor=mix(vec3(.77,.91,1.),vec3(1.,.81,.54),.63*foot+.33*twLight.z);
    }
    haze=0.;
  }
  // P01. Select individual heads along the actual curved rails. Use the
  // same motor position for the housing, lens and volumetric shaft.
  float introShow=number==0.?opening:0.;
  if(introShow>.5&&profile<.5){
    float low=1.-step(.5,lane),roof=step(1.5,lane),down=1.-low-roof;
    float along=dot(anchor,X)-slot.w*${tb5.pitch};
    float u=along/mix(39.,19.,step(.5,abs(outward.x)));
    float arm=abs(u);
    float head=1.-step(.5,abs(slot.w));
    float row=1.-step(.5,mod(id,4.));
    float line=1.-step(.5,mod(id,3.));
    float kick=openDrum.x,snap=openDrum.y,roll=openDrum.z;
    float accent=max(kick,snap);
    float pivot=sin(openBeat.x*.785398+lane*1.57);
    float turn=sin(openBeat.x*1.570796);
    float pass=1.-smoothstep(.035,.16,abs(arm-(.48+.41*pivot)));
    float pick=step(.5,mod(id,2.));
    float swing=.42+.58*smoothstep(-.7,.8,cos(openBeat.x*1.570796+u*3.141593+lane*2.094));
    float warm=overture.x,run=overture.y,wide=overture.z,finish=overture.w;
    float close=smoothstep(325.15,325.74,media);
    float late=smoothstep(306.24,306.84,media);
    float white=liveCue.w,ice=openRail.x;
    float yaw=.18*pivot+u*.11;
    float pitch=low*(.14+.21*turn*turn)+roof*(.17+.14*turn)-down*(.46+.32*pivot);
    pitch=mix(pitch,low*(.52+.23*turn)+roof*.26-down*(.78+.34*turn),late*run);
    pitch=mix(pitch,low*.49+roof*.32-down*.81,ice);
    float bloom=smoothstep(321.81,322.65,media);
    pitch=mix(pitch,low*(.86-.57*arm)+roof*.54-down*(.97-.36*arm),wide);
    yaw=mix(yaw,u*(.27+.22*bloom)*(1.-2.*down),wide+ice);
    float scarlet=openRail.z;
    float rake=pow(.5+.5*cos(arm*6.28+openBeat.x*1.57),4.);
    pitch=mix(pitch,.043+.16*roof+.097*rake,scarlet);
    yaw=mix(yaw,.45*turn-.21*u,scarlet);
    pitch=mix(pitch,low*.09+roof*.18-down*.19,close*wide);
    pitch=mix(pitch,.075+.68*(1.-arm)+.16*drift,finish*low);
    yaw=mix(yaw,.24*u,finish);
    // The floor fans uncoil on the kick. The down-facing row answers
    // toward the opposite side. The roll switches individual bars only.
    float response=(1.-wide)*(1.-finish)*(1.-scarlet);
    float side=cos(openBeat.x*3.141593);
    float liftHit=(1.-smoothstep(.015,.34,openAge));
    // Strike on opposite halves, cross centre on the next pair, then
    // spread out into a mirrored fan before the chase restarts.
    float zig=sin(openBeat.x*1.570796);
    float crossIn=smoothstep(.32,.94,-cos(openBeat.x*.785398));
    float widePair=smoothstep(.43,.98,cos(openBeat.x*1.570796));
    float shape=run*response;
    float aimX=mix(.49*u,-.54*sign(u),crossIn)+zig*.36;
    yaw=mix(yaw,aimX*(low-down)+roof*(.27*zig-.16*u),shape);
    float floorTilt=.22+.26*late+.31*widePair*(1.-arm)+liftHit*.24;
    pitch=mix(pitch,low*floorTilt-down*(.52+.37*liftHit+.24*zig*u)+roof*(.18+.33*liftHit),shape);
    float wing=pow(.5+.5*cos(arm*9.425-openDrum.w*2.094+lane*1.57),3.);
    float gateLamp=step(.43,wing);
    float blade=1.-step(.5,abs(abs(slot.w)-2.));
    float partner=.5+.5*side*(low-down-roof);
    float sectorHit=.21+.79*smoothstep(-.38,.71,cos(openBeat.x*3.141593+lane*3.141593));
    float peak=head*line*(.77+.23*cos(arm*5.+media));
    float selected=pass*pick*(.27+.73*head);
    dim=warm*row*head*(low*.92+down*.36+roof*.49)*(.32+.68*flow);
    dim+=run*(.24+.67*openBeat.y)*(.88*selected+.62*peak*swing*(.31+.69*late))*sectorHit;
    float strength=(.43+.57*run+.27*openRail.w)*(1.-.86*wide)*(1.-finish);
    float answer=mix(1.,.076+.924*smoothstep(-.09,.46,sign(u)*zig*(1.-2.*down)),abs(zig));
    float strikeBank=head*line*(.34+.66*partner)*mix(1.,answer,run);
    dim+=strength*(low*strikeBank*(1.7*kick+.36*snap)+
      down*strikeBank*(1.38*snap+.56*kick)+roof*strikeBank*(1.19*snap+.4*kick));
    dim+=strength*row*gateLamp*(head+.43*blade)*(1.17*roll+.72*accent)*(.48+.52*wing);
    float ripple=exp(-abs(openAge-.18*arm)*22.);
    dim+=run*head*pick*(.82*low+.51*roof)*ripple;
    dim+=ice*head*row*(.39+.51*pass+.43*white)*(.94-.46*roof);
    // Fan from the centre outwards, then hand the beat to the opposite rail.
    float reveal=smoothstep(-.27,.0,media-321.84-arm*.31-.1*down);
    float fringe=.28+.72*pow(.5+.5*cos(arm*6.28-openBeat.x*1.57+lane*3.14),2.);
    float fanGroup=.5+.5*cos(3.141593*floor(id/3.)+lane*3.141593);
    float separation=1.-showDrive.x*wide*(.12+.51*fanGroup+.12*white);
    dim+=wide*peak*reveal*(low*1.93+down*.87+roof*.43)*(.5+.5*fringe)*(.63+.63*kick+.11*white)*separation;
    dim+=scarlet*(low*1.67+.82*roof)*head*row*(.32+.95*rake);
    dim+=finish*low*(.37+.67*flow)*head*pick*(1.83-.82*smoothstep(342.63,345.,media));
    span=low>.5?114.:mix(82.,139.,roof);
    lightDir=normalize(N*cos(pitch)+Y*sin(pitch)+X*yaw);
    beamColor=mix(vec3(1.,.58,.24),vec3(.48,.67,1.),liveCue.y);
    beamColor=mix(beamColor,vec3(.12,.36,1.),run*(.68-.48*accent));
    beamColor=mix(beamColor,vec3(.1,.57,1.),run*crossIn*(.32+.36*roof));
    beamColor=mix(beamColor,vec3(.72,.92,1.),max(snap,roll)*(.49+.51*gateLamp));
    beamColor=mix(beamColor,vec3(1.,.027,.004),liveCue.x*(1.-wide)*(.93-.56*snap));
    beamColor=mix(beamColor,vec3(1.,.62,.17),openRail.w);
    beamColor=mix(beamColor,vec3(.87,.95,1.),max(ice,wide)*(.92-.55*roof));
    beamColor=mix(beamColor,vec3(1.,.018,.003),max(openRail.z,wide*roof*liveCue.x));
    beamColor=mix(beamColor,mix(vec3(.52,.73,1.),vec3(1.,.81,.45),smoothstep(342.45,344.45,media)),finish);
  }
  if(number==12.&&profile<.5){
    float low=1.-step(.5,lane),roof=step(1.5,lane),down=1.-low-roof;
    float along=dot(anchor,X)-slot.w*${tb5.pitch};
    float u=along/mix(39.,19.,step(.5,abs(outward.x)));
    float arm=abs(u),centre=1.-step(.5,abs(slot.w));
    float sparse=centre*(1.-step(.5,mod(id,3.)));
    float band=cageRig.x,flare=cageRig.y,chorus=cageRig.z,tail=cageRig.w;
    float phase=cageBeat.x,kick=cageBeat.y,tap=cageBeat.z;
    float row=floor(id/5.);
    float sweep=.5+.5*cos(phase*1.570796-abs(u)*6.283+lane*2.094);
    float pairs=step(.5,mod(row+lane,2.));
    float answer=mix(pairs,1.-pairs,smoothstep(-.4,.4,sin(phase*1.571)));
    float yaw=u*(.18-.43*down)+.16*sin(.46*media+arm*2.2);
    float pitch=low*.11+roof*.24-down*(.72+.18*sin(.35*media+arm*2.));
    yaw=mix(yaw,0.,band);
    pitch=mix(pitch,.035,band);
    yaw=mix(yaw,u*(.42-.88*down),flare);
    pitch=mix(pitch,.63-.41*arm+.19*roof-1.26*down,flare);
    float body=cageState.x*(1.-.94*cageState.y);
    float reveal=smoothstep(-.13,.15,media-18.06-arm*.42);
    float rake=1.-step(.5,mod(row,3.));
    float pin=centre*(1.-step(.5,mod(id,2.)));
    dim=band*low*centre*(.51+.64*tap);
    dim+=flare*reveal*(.51*pin+.18*rake)*(.47*roof+down*.68+.19*low)*(.66+.51*kick);
    dim+=body*(down*(.11+.41*sweep)*sparse+low*centre*.049)*(.45+.86*tap);
    dim+=chorus*(low+roof*.47+down*.41)*(.18+.82*answer)*(.13*rake+.67*centre)*(.21+.42*sweep+.64*kick);
    dim+=cageState.w*pin*(.55+.46*low)*(.33+.67*sweep);
    span=mix(91.,136.,max(roof,tail));
    lightDir=normalize(N*cos(pitch)+Y*sin(pitch)+X*yaw);
    float crimson=liveCue.x*(1.-.94*down)*(1.-.94*flare);
    beamColor=mix(vec3(.66,.81,1.),vec3(1.,.006,.002),crimson);
    beamColor=mix(beamColor,vec3(.81,.91,1.),cageState.w);
    if(tail>0.||cageOuter.x>0.){
      float hit=cageOuter.x,fan=cageOuter.y,close=cageOuter.z,bar=cageOuter.w;
      float bass=cageRhythm.x,snap=cageRhythm.y;
      float bankHit=1.-step(.5,mod(row+lane-cageRhythm.z,4.));
      float swivel=sin(bar*1.570796);
      float travel=.5+.5*cos(abs(u)*5.3-bar*3.14159+lane*1.1);
      float crimsonBar=step(.5,mod(row,2.));
      float spread=mod(id,5.)*.25-.5;
      float turn=mix(1.,-1.,crimsonBar);
      // Cool spokes meet the rising floor beams. The answering pass
      // folds the upper row down and fans the low bars out sideways.
      float azimuth=u*(.38-.32*down)+turn*(.063+.096*swivel);
      float elevation=low*(.88-.47*arm+.15*swivel)-down*(1.28-.31*arm+.14*swivel)+roof*.16;
      azimuth=mix(azimuth,turn*(.31+.14*swivel)+.39*spread+.095*u,fan);
      elevation=mix(elevation,low*(.38+.21*travel+.16*spread)-down*(1.38-.17*travel)+.13*roof,fan);
      float focus=1.-smoothstep(.02,.23,arm);
      azimuth=mix(azimuth,-.42*u,close);
      elevation=mix(elevation,.53*low-.87*down,close);
      lightDir=normalize(N*cos(elevation)+X*azimuth+Y*sin(elevation));
      float hot=.82+.31*travel+.34*bass+.41*bankHit*snap;
      float bundled=strong*(.067+.93*centre);
      float spokes=(.16*sparse+.74*bundled)*(.85*down+low*(.52+.57*crimsonBar));
      float line=pin*(.24*down+.28*low)+strong*low*(.26+.24*crimsonBar);
      float redTop=roof*strong*centre*(.12+.15*travel);
      dim=hot*(spokes*hit+fan*line*(.45+.76*bass+.34*snap)+redTop*max(hit,fan));
      // Fill the dark part of the eave chase with a floor answer. Only
      // one quarter of the bars flash back on the sharp subdivisions.
      dim+=tail*(1.-hit)*strong*(low*bass*(.39+.39*crimsonBar)+
        bankHit*snap*(.52*low+.58*down+.29*roof))*(.18+.82*centre);
      dim+=close*(low+down)*(.099*sparse+focus*(.16*pin+.97*bundled));
      float red=max(roof,low*crimsonBar)*(1.-close)*(1.-.83*smoothstep(271.,280.,media)*fan);
      beamColor=mix(mix(vec3(.42,.89,1.),vec3(.95,.97,1.),close),vec3(1.,.002,.001),red);
      span=mix(mix(103.,72.,down),mix(68.,54.,down),fan);
    }
  }
  if(number==12.&&profile>.5)dim*=1.-cageRig.w;
  // Alternate groups of five lamps. Stagger the stage, suspended and
  // roof positions so even an isolated drum accent travels up the rig.
  float strike=0.;
  if(bank.y>.0&&profile<.5){
    float when=bank.x-.083*lane;
    float envelope=smoothstep(.0,.044,when)*exp(-max(0.,when)*3.55);
    float phaseBank=cos(ring*4.-bank.w*1.570796+lane*1.05);
    float selectGroup=smoothstep(.48,.99,phaseBank);
    strike=bank.y*envelope*selectGroup*(1.-clamp(dot(motorPattern,vec4(1.)),0.,1.));
    float hitGroup=.12+.88*strong;
    dim+=strike*hitGroup*mix(.57,.13,panelMoment);
    beamColor=mix(beamColor,tone2,clamp(strike*.67,0.,1.));
  }
  ${scoreRig}
  ${airRig}
  ${houseRig}
  // Let the audience reflections carry the farewell. Keep the four edges
  // cool and pool most of the light on the performer until the lift moves.
  if(number==35.&&profile>.5){
    float curtain=(1.-smoothstep(26.,37.,media))*(1.-clamp(dot(motorPattern,vec4(1.)),0.,1.));
    float follow=aim*step(4.55,mod(id,6.))*(1.-smoothstep(16.91,19.8,media));
    dim*=mix(1.,.076+.36*follow,curtain);
    beamColor=mix(beamColor,mix(vec3(.21,.46,.98),vec3(.91,.95,1.),follow),curtain);
    radius*=mix(1.,1.27-.68*follow,curtain);
  }
  dim=dim*level*cooldown;
  // The TORNADO pivots are fixed to the bar. Resolve the shared cue in
  // its local frame, then drive the five pan/tilt pairs independently.
  float solo=0.;
  if(profile<.5){
    float h=slot.w*.5;
    float pulse=t*.81+ring*4.+lane*.9;
    float spread=.19+.054*sin(pulse*.58);
    float criss=-.198-.055*cos(pulse*.72);
    float nod=sin(chase*.53+slot.w*.73);
    float yaw=asin(clamp(dot(lightDir,X),-1.,1.));
    float pitch=atan(dot(lightDir,Y),max(.0001,dot(lightDir,N)));
    // Make room at the end stops for the two outside lenses.
    float manual=dot(motorPattern,vec4(1.));
    // roseRay already reserves the end stops. Compressing a second time
    // pulls the centre lens off the target at the rounded corners.
    float preludePan=pinkSweep.w*(1.-clamp(manual,0.,1.));
    yaw=clamp(yaw*mix(.77,1.,preludePan),-.30,.30);
    // Reveal each fan individually in 凤毛麟角. Leave a few unlit
    // neighbours on each side so the next fan does not mask the crossing.
    if(number==11.&&lane<.5)solo=smoothstep(108.,113.,media)*(1.-smoothstep(143.,149.,media));
    float featured=1.-step(.5,abs(mod(id,5.)-1.));
    float group=max(manual,solo);
    float front=group*(1.-step(.5,lane));
    yaw=mix(yaw,0.,front);
    pitch=mix(pitch,.36,front);
    dim=mix(dim,featured*(.35+.19*beat),solo);
    dim=max(dim,manual*featured*mix(.81,.35,step(.5,lane)));
    float converged=atan(1.87*sin(yaw)-slot.w*${tb5.pitch},1.87*cos(yaw))-yaw;
    float panOffset=h*(fan*spread+crossing*criss+lift*.078*sin(pulse))+
      wave*.14*nod+parallel*converged*smoothstep(.28,.97,cos(pulse));
    float tiltOffset=fan*.026*(1.-h*h)+crossing*.034*sin(slot.w*2.3)+
      lift*.134*sin(pulse+slot.w*.67)+wave*.107*cos(chase+slot.w*.53);
    if(number==37.){
      panOffset=h*mix(.071,.256,max(luoLight.y,luoLight.w));
      tiltOffset=.026*(1.-h*h);
    }
    // Group the five shafts clearly in the two featured scenes.
    float accentFan=number==31.?1.:panelMoment*(number==6.?abs(outward.x):0.);
    panOffset=mix(panOffset,h*(lane>1.5?.205:.245),accentFan);
    tiltOffset=mix(tiltOffset,.021*(1.-h*h),accentFan);
    if(number==17.){
      float split=pinkDance.z*(1.-step(.5,mod(id+2.,10.)));
      panOffset=h*mix(mix(.238,.147,step(.5,lane)),.355,split);
      tiltOffset=mix(.047,.106,split)*(1.-h*h);
      if(pinkSweep.w>0.){
        float bend=clamp(roseOffset(id/slot.z,lane)*10.,-1.,1.);
        panOffset=mix(panOffset,h*(.058+.097*pinkSweep.z)*(lane==1.?-1.:1.),pinkSweep.w);
        tiltOffset=mix(tiltOffset,h*(.047*bend+.031*pinkAir.x),pinkSweep.w);
      }
    }
    if(number==3.||number==18.){
      float crossTop=step(1.5,lane)*liveCue.y;
      panOffset=h*mix(.185,-.157,crossTop);
      tiltOffset=.028*(1.-h*h);
    }
    if(number==2.||number==11.||number==16.||number==23.){
      float crossTop=step(1.5,lane)*liveCue.z;
      panOffset=h*mix(.2,-.172,crossTop);
      tiltOffset=.029*(1.-h*h);
      if(number==2.){
        panOffset=h*mix(.219,mix(.047,-.071,step(.5,lane)),yx.w);
        tiltOffset=mix(tiltOffset,.012*nod,yx.w);
      }
      if(number==16.&&lane<.5&&media>=181.38&&media<193.64){
        panOffset=h*.29;
        tiltOffset=.013*sin(slot.w*2.1+media*2.43);
      }
    }
    if(number==6.&&media>=241.){
      float rays=smoothstep(340.74,341.29,media)*(1.-step(.5,lane));
      panOffset=h*mix(.19,-.16,step(1.5,lane)*liveCue.w);
      panOffset=mix(panOffset,h*.33,rays);
      tiltOffset=mix(.037*(1.-h*h),.009*nod,rays);
    }
    if(twLight.w>.5){
      panOffset=h*mix(.094,-.116,step(1.5,lane))*(.61+.46*twCue.z+.31*drift);
      tiltOffset=.014*(1.-h*h);
    }
    if(introShow>.5){
      panOffset=h*mix(.091+.16*openDrum.x,-.14-.13*openDrum.z,step(.5,lane));
      tiltOffset=.018*(1.-h*h);
    }
    float fold=smoothstep(123.,128.,media);
    if(number==12.){
      float width=.061+.13*cageRig.y+.087*cageRig.z+cageRig.w*(.042+.165*cageOuter.y+.095*cageRhythm.x);
      panOffset=h*width*(1.-2.*step(.5,lane)*(1.-step(1.5,lane)))*(1.-cageRig.x);
      tiltOffset=.039*(1.-h*h)*(cageRig.w+cageRig.y)+.13*h*cageOuter.y*(1.-step(.5,lane));
    }
    panOffset=mix(panOffset,h*mix(.248,-.36,fold),solo);
    tiltOffset=mix(tiltOffset,fold*.035*sin(slot.w*2.3),solo);
    if(number==10.){
      float width=.085+.169*athenaMotion.z+.081*athenaBeat.y;
      panOffset=h*width*(1.-.85*athenaSky.x)*mix(1.,-1.,step(.5,lane));
      tiltOffset=(1.-h*h)*(.05+.11*athenaMotion.w)*sin(athenaBeat.x*.785+ring);
    }
    panOffset=mix(panOffset,h*scoreFan,scored);
    tiltOffset=mix(tiltOffset,scoreLift*(1.-h*h),scored);
    panOffset=panOffset*(1.-manual)+motorPattern.y*h*.248-motorPattern.z*h*.36+motorPattern.w*converged;
    tiltOffset=tiltOffset*(1.-manual)+motorPattern.z*.035*sin(slot.w*2.3);
    // 贪. Three red fans at the apron, with a pale downlight from the eave.
    // Select by the centre of the fixture so all five heads share the cue.
    if(sealFan>0.&&lane<1.5){
      float along=dot(anchor,X)-slot.w*${tb5.pitch};
      float side=step(.5,abs(outward.x));
      float offset=mix(10.,7.,side);
      float centre=1.-step(.48,abs(along));
      float flank=1.-step(.48,abs(abs(along)-offset));
      float amount=sealFan*(1.-clamp(manual,0.,1.));
      float lit=amount*max(centre,flank);
      float roof=step(.5,lane);
      float pivot=sign(along)*flank;
      float arc=mix(.48,.25,flank)*(.68+.32*sealFan);
      yaw=mix(yaw,pivot*.25*(1.-roof),lit);
      panOffset=mix(panOffset,h*mix(arc,.13,roof),lit);
      pitch=mix(pitch,mix(.34-.12*flank,-1.16,roof),lit);
      tiltOffset=mix(tiltOffset,mix(.18*(1.-h*h)-.11*pivot*h,0.,roof),lit);
      span=mix(span,mix(77.,32.,roof),lit);
      dim=dim*(1.-amount)+lit*mix(1.4+.85*centre,.16+.1*centre,roof);
    }
    ${response}
    yaw=clamp(yaw+panOffset,-radians(29.5),radians(29.5));
    pitch=clamp(pitch+tiltOffset,-radians(110.5),radians(110.5));
    vec3 forward=N*cos(pitch)+Y*sin(pitch);
    lightDir=forward*cos(yaw)+X*sin(yaw);
    axisX=X*cos(yaw)-forward*sin(yaw);
    axisY=Y*cos(pitch)-N*sin(pitch);
    lamp=anchor+.104*lightDir;
    dim*=.91+.09*sin(pulse+slot.w*1.11);
    beamColor=mix(beamColor,mix(tone1,tone2,.5+.48*nod),.15*(1.-panelMoment)*(1.-cageRig.w));
    if(sealFan>0.&&lane<1.5)
      beamColor=mix(beamColor,mix(vec3(1.,.008,.002),vec3(.66,.81,1.),lane),sealFan*(1.-clamp(manual,0.,1.)));
  }else{
    axisX=normalize(cross(Y,lightDir)+X*.0001);
    axisY=cross(lightDir,axisX);
    lamp=anchor+.34*lightDir;
    float piano=showDrive.z*showDeck.z;
    dim*=1.+piano*(.22+.51*strong);
    if(showSong.x>0.&&showDeck.z>0.)beamColor=mix(beamColor,showTint,.76*showDeck.z);
  }
  #ifdef EMITTER
    float v=1.-smoothstep(.52,.95,abs(dot(lightDir,normalize(cameraPosition-lamp))));
    float standby=(.37+flash)*haze*(open*.8+.2)*(1.-opening);
    float top=step(1.9,lane)*step(lane,2.1);
    standby+=.021*opening*top*strong*(1.-.91*smoothstep(82.,126.,media));
    standby+=houseUp*strong*(1.3*top+step(lane,.5));
    if(number==32.||number==5.)standby+=step(lane,.5)*strong*panelMoment*1.92;
    if(twLight.w>.5)standby=strong*(top*liveCue.z*.45+step(lane,.5)*(.43*twLight.x+.15*twCue.w+.48*liveCue.y));
    if(number==31.)standby=strong*yiLight.z*(.53+.76*yiTime.y+yiLight.y)*(1.-profile);
    if(number==17.){
      standby=strong*(pinkLight.z*.57+pinkLight.y*.32);
      if(pinkSweep.w>0.&&profile<.5){
        float offset=roseOffset(id/slot.z,lane);
        float leading=1.-smoothstep(.0,.024,abs(offset));
        float pearls=roseRow(id,lane,media);
        float pair=rosePair(offset,lane);
        float partner=roseJoin(roseNearest(id/slot.z),lane);
        float crest=(.024+.32*leading+.31*partner)*pinkSweep.z*(1.-pinkArc.y)+pair*1.73+pearls*1.83;
        standby=mix(standby,crest*(1.-.79*step(.5,abs(slot.w))),pinkSweep.w);
      }
    }
    if(number==34.&&media<405.)standby=strong*(top*(.041+liveCue.z*.96)+(1.-step(.5,lane))*(.067+.43*liveCue.x+.65*liveCue.z));
    if(number==15.)standby=strong*(.08+.38*top+.29*liveCue.z)*liveCue.x;
    if(number==10.)standby=strong*(.09*liveCue.z+.36*liveCue.w+.23*athenaBeat.y)*(top+.86*step(lane,.5));
    if(number==12.)standby=strong*(liveCue.z*.73+.64*liveCue.w)*(top+.79*(1.-step(.5,lane)))*(1.-.98*cageRig.w);
    if(number==2.||number==11.||number==16.||number==23.)
      standby=strong*(.046+liveCue.z*.49+liveCue.w*.54)*(top+.83*(1.-step(.5,lane)));
    if(number==2.){
      standby+=strong*(top*(.21*liveCue.x+1.24*yx.w)+
        (1.-step(.5,lane))*(.18*liveCue.x+.65*yx.w+.89*yx.z));
      standby*=1.-.65*top*yx.z;
    }
    if(number==27.)standby=strong*(.058+.61*liveCue.z+.45*liveCue.w)*(top+.84*(1.-step(.5,lane)));
    if(number==6.&&media>=241.)
      standby=strong*(.044+liveCue.z*1.35+.58*liveCue.w)*(top+.9*(1.-step(.5,lane)));
    if(number==37.)standby=strong*(.028+luoLight.z*3.21+.13*cityCue.w)*(1.-profile);
    standby=mix(standby,strong*(.05+.27*scoreMotion.y+.41*scoreMix.y)*(1.-profile),scored);
    standby+=strike*(.12+.65*strong);
    beamColor=mix(beamColor,vec3(1.,.84,.69),(opening-introShow)*(1.-scored));
    beamColor=mix(beamColor,vec3(.67,.82,1.),houseUp);
    dim=(.85*dim+standby*max(level,houseUp)*(1.-solo))*(1.-.48*v);
  #endif
  dim=mix(dim,.57*dim/(1.+.91*max(0.,dim)),showMix.w);
}
`
function instance(base,parts){
  const g=new T.InstancedBufferGeometry()
  g.index=base.index
  for(const [key,a] of Object.entries(base.attributes))g.setAttribute(key,a)
  for(const [name,offset,n] of [['anchor',0,3],['outward',3,2],['slot',5,4]]){
    g.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(parts.flatMap(p=>p.slice(offset,offset+n))),n))
  }
  const frames=new Float32Array(parts.length*4)
  for(let i=0;i<parts.length;i++){
    const part=parts[i]
    if(part[5]<2)frames.set(barFrames[part[6]],4*i)
  }
  g.setAttribute('crossFrame',new T.InstancedBufferAttribute(frames,4))
  g.instanceCount=parts.length
  return g
}
// Use the same two vertex rings for the shell and its end caps. Each extra
// vertex runs the pan/tilt programme on all 4200 heads, including the relay.
function housing(steps){
  const g=new T.CylinderGeometry(.5,.43,1,steps,1,true).rotateX(Math.PI/2)
  const index=Array.from(g.index.array),rear=steps+1
  for(let i=1;i<steps-1;i++)index.push(0,i+1,i,rear,rear+i,rear+i+1)
  g.setIndex(index)
  return g
}
export function lightingRig(world,u,rig){
  function build(base,parts,vertex,fragment,defines={},opaque=false){
    const mat=new T.ShaderMaterial({
      uniforms:u,defines,vertexShader:cue+vertex,fragmentShader:fragment,side:T.DoubleSide,
      transparent:!opaque,depthWrite:opaque,blending:opaque?T.NormalBlending:T.AdditiveBlending
    })
    mat.forceSinglePass=true
    const obj=new T.Mesh(instance(base,parts),mat)
    obj.frustumCulled=false
    if(!opaque)restoreFrontLight(obj)
    world.add(obj)
    return obj
  }
  const profiles=rig.filter(p=>p[5]===3).map(p=>[...p,0])
  const heads=expandHeads(rig)
  // The same per-head pivot, motor programme and optical axis drive the
  // moving housing, front lens and beam. Each pass is one instanced draw.
  const body=`
    varying vec3 nor;
    varying float depth;
    void main(){
      program();
      mat3 swivel=mat3(axisX,axisY,lightDir);
      vec3 dims=mix(vec3(.163,.163,.2),vec3(.49,.47,.65),profile);
      vec3 w=anchor+swivel*(position*dims);
      depth=position.z;
      nor=swivel*normal;
      gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
    }`
  const shell=`varying vec3 nor;
    varying float depth;
    void main(){
      float rim=smoothstep(.37,.41,depth)*(1.-smoothstep(.47,.49,depth));
      float rib=.5+.5*cos(68.*depth);
      float metal=.012+.026*max(0.,nor.y)+.014*abs(nor.x)+.06*rim+.012*rib;
      if(abs(depth)>.4999)metal=.021;
      gl_FragColor=vec4(vec3(.81,.86,1.)*metal,1.);
    }`
  build(new T.BoxGeometry(),profiles,body,shell,{},true)
  const barrels=build(housing(6),heads,body,shell,{},true)
  const distant=barrels.geometry,close=instance(housing(24),heads)
  const emitters=heads.concat(profiles)
  build(new T.PlaneGeometry(2,2),emitters,`
    varying vec2 p;
    varying vec3 chroma,ringColor;
    varying float style,phase,iris;
    void main(){
      program();
      p=position.xy;
      style=profile;
      iris=smoothstep(.026,.265,beamSlope);
      phase=t*1.8+slot.y*.59+slot.w*.7+slot.x*2.1;
      float size=mix(.0815,.211,profile);
      vec3 w=lamp+size*(axisX*p.x+axisY*p.y);
      chroma=beamColor*(1.8+14.*dim)*min(1.,dim*18.);
      vec3 hue=.5+.5*cos(phase*.54+slot.w*(.26+.56*panelMoment)+vec3(0.,4.189,2.094));
      ringColor=mix(mix(tone2,tone1,.5+.5*sin(phase)),hue*hue,.6+.39*panelMoment);
      if(number==12.||number==17.||number==37.||twLight.w>.5)ringColor=beamColor;
      ringColor=mix(ringColor,beamColor,max(scoreMix.x,max(opening,houseUp)))*min(1.,dim*27.)*(.9+dim*3.);
      gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
    }`,`varying vec2 p;
      varying vec3 chroma,ringColor;
      varying float style,phase,iris;
      void main(){
        float r=length(p);
        if(style>.5){
          gl_FragColor=vec4(chroma*(.084+1.-smoothstep(.36,.78,r*r)+.21*exp(-abs(r*r-.69)*18.)),1.);
          return;
        }
        // 24 RGB pixels around each main lens. Integrate the ring as a
        // whole when the projected spacing falls below a screen pixel.
        float pixelSize=max(fwidth(p.x),fwidth(p.y));
        float closeUp=1.-smoothstep(.08,.36,pixelSize);
      float irisRadius=.39+.17*iris;
      float core=1.-smoothstep(irisRadius-.08,irisRadius+.11,r);
      vec3 rgb=chroma*(core*(.68+.32*exp(-r*r*12.))+.009)*(1.-.37*closeUp);
        if(closeUp>.001){
          float glass=.043*exp(-abs(r-.58)*38.)+.026*exp(-abs(r-.725)*58.);
          glass+=.055*exp(-length(p-vec2(-.23,.22))*7.)+.05*exp(-abs(r-.96)*65.);
          rgb+=vec3(.7,.83,1.)*glass*closeUp;
          float blade=.5+.5*cos(9.*atan(p.y,p.x)+12.*r+iris*3.);
          float leaf=smoothstep(irisRadius,irisRadius+.05,r)*(1.-smoothstep(.56,.64,r));
          rgb+=vec3(.11,.136,.2)*leaf*blade*closeUp;
          rgb+=vec3(.35,.5,.67)*closeUp*.34*exp(-40.*abs(r-irisRadius));
        }
        float dots=.45;
        if(closeUp>.001&&r>.6){
          float a=atan(p.y,p.x);
          float cell=a*${tb5.ledsPerHead}.0/6.2831853+.5;
          float d=length(vec2((fract(cell)-.5)*.222,r-.845));
          float led=1.-smoothstep(.05,.08,d);
          float run=.7+.3*cos(floor(cell)*1.0472-phase);
          dots=mix(dots,led*run,closeUp);
          rgb+=.037*led*closeUp;
        }
        float rim=1.-smoothstep(.06,.13,abs(r-.845));
        gl_FragColor=vec4((rgb+ringColor*dots*rim)*(1.-smoothstep(.97,1.,r)),1.);
      }`,{EMITTER:1})
  const bright=heads.filter(x=>x[8]===0&&x[6]%5===0)
  build(new T.PlaneGeometry(2,2),bright,`
    varying vec2 p;varying vec3 chroma;
    void main(){
      program();
      p=position.xy;
      vec4 mv=viewMatrix*vec4(lamp,1.);
      mv.z+=.18;
      float veil=pinkSweep.w*min(1.,dim)*(.49+.23*pinkAir.x+.41*pinkAir.z);
      mv.xy+=p*(.84+.52*min(1.,dim)+3.8*veil);
      float direct=pow(max(0.,dot(lightDir,normalize(cameraPosition-lamp))),12.);
      chroma=beamColor*dim*(1.54+.93*direct)*smoothstep(1.,mix(23.,6.,direct),-mv.z);
      chroma*=1.-.64*showMix.w;
      gl_Position=projectionMatrix*mv;
    }`,`varying vec2 p;varying vec3 chroma;
      void main(){
        float r=length(p);
        float halo=exp(-r*9.)+.17*exp(-r*4.4)+.085*exp(-36.*abs(p.y)-3.*abs(p.x));
        float spoke=exp(-34.*abs(abs(p.x)-abs(p.y))-5.8*r);
        gl_FragColor=vec4(chroma*(halo+.077*spoke)*(1.-smoothstep(.69,1.,r)),1.);
      }`,{EMITTER:1})
  build(new T.PlaneGeometry(2,1,1,3),emitters,`
    ${visibility}
    varying vec3 v;
    varying vec3 rgb,wp;
    varying float detail,canopyBeam;
    void main(){
      program();
      // The prelude has a wider scattering pass for every bar. Keep the
      // actual lenses bright while softening the narrower pilot beams.
      float soft=pinkSweep.w*(1.-pinkArc.y)*(1.-clamp(dot(motorPattern,vec4(1.)),0.,1.));
      dim*=1.-soft*mix(.78,.76,profile);
      beamColor=mix(beamColor,roseTint(1.,.65),soft*profile*.65);
      // Dim haze vanishes below a pixel well before the lens itself.
      vec3 toEye=cameraPosition-lamp;
      float distanceToEye=length(toEye);
      float pixelsPerMeter=pixel*.5*projectionMatrix[1][1]/max(distanceToEye,1.);
      detail=smoothstep(5.,24.,pixelsPerMeter);
      float minDim=mix(.027,.008,detail);
      if(dim<minDim){gl_Position=vec4(2.,2.,2.,1.);return;}
      float zoomRatio=min(1.,${narrowSlope}/max(beamSlope,.0001));
      canopyBeam=step(.5,slot.x)*(1.-profile);
      if(profile<.5){
        // Let the wide canopy cones reach farther while reducing their peak.
        float threaded=0.;
        if(pinkSweep.w>0.)threaded=roseJoin(roseNearest(slot.y/slot.z),slot.x)*pinkSweep.w;
        span*=mix(mix(sqrt(zoomRatio),pow(zoomRatio,.22),canopyBeam),.89,threaded);
        radius=span*beamSlope*mix(1.13,1.28,canopyBeam)*houseSpread;
      }
      float realism=showDeck.w;
      float stop=occlude(lamp,lightDir);
      float keep=min(1.,stop/max(.01,span));
      radius*=keep*(1.+soft*mix(.56,2.,profile))*(1.+.19*showDeck.y);
      span*=keep;
      // Interpolate signed distances, not normalised UVs. Otherwise the
      // two triangles of a tapered shaft pull its core off the lens axis.
      float along=position.y+.5;
      float halfWidth=mix(.046,.073+.23*soft,profile)+radius*along;
      v=vec3(position.x*halfWidth,along,halfWidth);
      vec3 center=lamp+lightDir*span*v.y;
      vec3 edge=normalize(cross(toEye,lightDir)+.00001*axisX);
      wp=center+edge*v.x;
      float alignment=abs(dot(normalize(cameraPosition-center),lightDir));
      float scatter=.53+.7*pow(alignment,5.);
      float zoomEnergy=pow(zoomRatio,mix(.5,.38,canopyBeam))*inversesqrt(houseSpread);
      float strength=mix((.39+.24*smoothstep(86.,400.,pixelsPerMeter))*zoomEnergy,1.,profile);
      rgb=beamColor*dim*scatter*strength*smoothstep(minDim,minDim*1.7,dim);
      rgb*=mix(.78,1.,keep)*(1.-.1*realism);
      if(number==37.)rgb*=mix(.23,1.,smoothstep(.13,.31,1./projectionMatrix[1][1]));
      if(number==2.)rgb*=mix(.29,1.,smoothstep(.12,.28,1./projectionMatrix[1][1]));
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`,`
      uniform float t,fxOffset;
      uniform vec4 showDrive,showMix;
      uniform sampler2D mist;
      varying vec3 v,rgb,wp;
      varying float detail,canopyBeam;
      void main(){
        float x=abs(v.x/v.z);
        float x2=x*x;
        float haze=1.;
        float n=.5;
        if(detail>.001){
          float clock=t+fxOffset;
          vec2 uv=wp.xy*.018+wp.z*.009+vec2(clock*.011,-.007*clock);
          n=texture2D(mist,uv).r;
          float fine=texture2D(mist,uv*2.68+vec2(-.024*clock,.013*clock)+n*.11).r;
          haze=mix(1.,(.42+1.29*n)*(.79+.42*fine),detail);
        }
        float remaining=max(0.,1.-v.y);
        float volume;
        if(canopyBeam>.5){
          float scattering=smoothstep(.09,.83,v.y);
          float core=.62*exp(-x2*19.)*mix(1.,.81+.38*n,detail)*(1.-.23*scattering);
          float body=.46*exp(-x2*mix(4.55,3.26,scattering))*haze;
          float halo=(.16+.095*scattering)*exp(-x2*1.5)*mix(1.,.48+1.04*n,detail);
          float end=exp(-1.36*v.y)*(1.-smoothstep(.68,1.,v.y));
          volume=(core+body+halo)*end*(1.-smoothstep(.68,1.,x));
        }else{
          float body=.48*exp(-x2*4.12)+.43*exp(-x2*29.);
          float air=.13*exp(-x2*1.76)*(.58+.86*n);
          volume=(body*haze+air)*(1.-smoothstep(.7,1.,x))*pow(remaining,1.27);
        }
        float veil=.67*exp(-3.8*x2)*(1.-smoothstep(.45,1.,x))*pow(remaining,1.2);
        volume=mix(volume,.76*volume+veil*haze*.64,showDrive.x);
        float nearView=smoothstep(.49,3.7,length(cameraPosition-wp));
        gl_FragColor=vec4(rgb*volume*nearView*(1.-.27*showMix.w),1.);
      }`)
  // Profile pools share the projected shaft endpoints. Intersect each deck
  // independently, as the outer apron sits lower than the LED floor.
  build(new T.PlaneGeometry(2,2),profiles,`
    ${visibility}
    uniform float folded;
    varying vec2 v;varying vec3 energy;
    void main(){
      program();
      vec3 hit=anchor+span*lightDir;
      // At close range keep the projected pool below the shoe welt.
      // Distant angles need a larger offset for depth buffer precision.
      float bias=mix(.0008,.024,smoothstep(6.,41.,length(cameraPosition-hit)));
      float deckSurface=${deck.y}+bias;
      vec3 top=hit+lightDir*((insertY+bias-hit.y)/lightDir.y);
      if(max(abs(top.x),abs(top.z))<${deck.half})hit=top;
      else{
        vec3 floorHit=hit+lightDir*((deckSurface-hit.y)/lightDir.y);
        vec2 edge=abs(floorHit.xz)-vec2(${(deck.width/2).toFixed(1)},${(deck.depth/2).toFixed(1)});
        if(min(edge.x,edge.y)<0.&&max(edge.x,edge.y)<folded*${flipPanel.height.toFixed(1)})hit=floorHit;
      }
      v=position.xy;
      vec2 along=normalize(lightDir.xz+vec2(.0001,0.));
      vec2 ellipse=mat2(along,vec2(-along.y,along.x))*vec2(v.x/max(.52,abs(lightDir.y)),v.y);
      vec3 w=hit+vec3(ellipse.x,0.,ellipse.y)*radius*1.12;
      float reach=length(hit-lamp);
      float vis=smoothstep(reach-1.34,reach+.01,occlude(lamp,lightDir));
      vec3 eye=normalize(cameraPosition-hit);
      float sheen=pow(max(0.,dot(eye,reflect(lightDir,vec3(0.,1.,0.)))),9.);
      energy=dim*beamColor*vis*(.74+showDeck.x*(.16+1.3*sheen));
      gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
    }`,`varying vec2 v;varying vec3 energy;
      void main(){
        float d=dot(v,v);
        gl_FragColor=vec4(energy*(.73*exp(-d*4.)+.27*(1.-smoothstep(.47,.75,d))),1.);
      }`)
  // A conservative upper bound for the projected diameter of any housing.
  // The lenses, pivots and shafts are identical at both detail levels.
  return {detail(camera,height,relay=false){
    // The portrait feed points inwards. Only the opposite rim is in view.
    if(relay){barrels.geometry=distant;return}
    const {x,y,z}=camera.position
    const gap=Math.hypot(Math.max(0,Math.abs(x)-apron.width/2),Math.max(0,Math.abs(z)-apron.depth/2),
      Math.min(Math.abs(y-lampY[0]),Math.abs(y-lampY[1]),Math.abs(y-lampY[2])))
    const diameter=.0815*height*camera.projectionMatrix.elements[5]/Math.max(1,gap)
    barrels.geometry=diameter>9?close:distant
  }}
}
