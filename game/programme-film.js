import {motifDefines} from './programme.js'

// Geometry lives in screen-height units, with derivative-filtered edges.
// Wide faces, narrow returns and portraits never stretch the same UV square.
export const programmeFilm=`
${motifDefines}
uniform float motif;
uniform vec4 score;
float bandLine(float x,float w){
  float px=max(.00015,.55*fwidth(x));
  return max(0.,min(x+px,w)-max(x-px,-w))/(2.*px);
}
// An explicit pixel footprint also works inside the seven-strand loop,
// where implicitly differentiating a per-strand variable is undefined on
// some D3D drivers. Evaluate the path slope in screen space.
float strandCoverage(float x,vec2 gradient){
  float w=.0017;
  float px=max(.00015,.55*(abs(gradient.x)+abs(gradient.y)));
  return max(0.,min(x+px,w)-max(x-px,-w))/(2.*px);
}
float falloff(float d,float k){return exp(-abs(d)*k);}
float chalkStroke(vec2 q,vec2 from,vec2 to){
  vec2 dir=to-from;
  return length(q-from-dir*clamp(dot(q-from,dir)/dot(dir,dir),0.,1.));
}
float chalkMark(vec2 uv,float seed){
  float lean=.12*sin(media*.83+seed);
  uv.x+=lean*uv.y;
  float d=abs(length(uv-vec2(0.,.213))-.115);
  d=min(d,chalkStroke(uv,vec2(0.,.096),vec2(.014,-.118)));
  float swing=sin(media*1.36+seed);
  for(int i=0;i<2;i++){
    float side=float(i)*2.-1.;
    d=min(d,chalkStroke(uv,vec2(.014,-.11),vec2(.12*side,-.28+.05*swing*side)));
    d=min(d,chalkStroke(uv,vec2(0.,.026),vec2(.146*side,.044+.104*swing*side)));
  }
  return bandLine(d,.013)+.81*falloff(d,37.)+.15*falloff(d,11.);
}
vec3 stageFilm(vec3 base,vec2 p,float fog,float ink){
  if(motif==ART_recorded)return base;
  float music=score.x,accent=score.z;
  float phase=media*.25+number*1.63;
  float r=length(p),a=atan(p.y,p.x+.00001);
  vec3 pale=mix(tone2,vec3(1.,.92,.79),.61);
  vec3 shade=mix(tone1,tone2,.27+music*.45);
  vec3 film=base;
  float opacity=score.w;
  if(motif==ART_masonry||motif==ART_bars||motif==ART_helix||motif==ART_shutters){
    // Retain the masonry, cage, helix and panel choreography.
    float wave=sin(p.x*4.+phase*1.4+p.y*1.3);
    film=base*(.73+.24*wave+.49*music+.31*accent);
    if(motif==ART_masonry)opacity*=smoothstep(88.,130.,media);
  }else if(motif==ART_matrix){
    vec2 uv=vec2(p.x,p.y+.27+.075*sin(4.*p.x+phase));
    float depth=1./max(.28,.78-uv.y);
    vec2 cells=vec2(uv.x*6.,uv.y*14.)*depth;
    vec2 f=fract(cells)-.5;
    float glint=.4+.6*pow(.5+.5*sin(1.44*floor(cells.x)+phase*4.+floor(cells.y)),2.);
    float dotSize=length(f*vec2(1.,1.45));
    float fogbank=falloff(uv.y,7.)*(.32+.68*ink);
    vec3 matrix=vec3(.52,.79,1.)*(1.-smoothstep(.08,.19+fwidth(dotSize),dotSize)+.4*exp(-dotSize*5.));
    film=vec3(.008,.07,.14)*fog*fog+matrix*glint*fogbank*3.2;
    film+=vec3(.012,.21,.5)*fogbank*.26;
    film=mix(film,base*.63+film*.64,smoothstep(80.,135.,media));
  }else if(motif==ART_masks){
    // Stylised porcelain masks, offset in two ranks. No portrait footage.
    film=vec3(.045,.004,.005)*fog+vec3(.6,.035,.012)*pow(ink,4.);
    for(int j=0;j<2;j++){
      float k=float(j);
      vec2 grid=p*vec2(1.83-.55*k,1.)+vec2(.32*k+.075*sin(phase),.24-.46*k);
      float col=floor(grid.x+.5);
      float yaw=sin(col*2.52+phase*.46+k*3.8);
      vec2 q=vec2(fract(grid.x+.5)-.5,grid.y+.167*cos(1.9*col+phase*.62+k));
      q.x+=.25*q.y*yaw;
      q*=1.05+.17*cos(phase*.36+col*1.74);
      float outer=length(q*vec2(3.37-1.92*q.y,2.59))-.91;
      q.x+=yaw*.072*(1.-smoothstep(.1,.34,abs(q.x)));
      float eye=length(vec2((abs(q.x)-.118)*10.,(q.y-.033-abs(q.x)*.23)*24.));
      float mouth=length(vec2(q.x*13.,(q.y+.178-q.x*q.x*3.)*38.));
      float face=1.-smoothstep(-.01,.014,outer);
      float carved=min(eye,mouth);
      vec3 glaze=mix(vec3(.26,.005,.011),vec3(1.23,1.13,1.08),
        smoothstep(-.16,.17,q.x+.25*ink+.12*sin(col*1.72)-.08));
      float cheek=exp(-length((abs(q)-vec2(.154,.072))*vec2(14.,12.)));
      float nose=falloff(q.x,42.)*smoothstep(-.11,.02,q.y)*(1.-smoothstep(.0,.19,q.y));
      glaze*=.14+.59*smoothstep(-.32,.18,q.y)+.68*nose+.48*cheek+.19*ink;
      glaze+=vec3(.86,.08,.032)*falloff(carved-1.,3.);
      glaze+=vec3(1.,.83,.8)*falloff(outer+.023,70.)*(.13+fog);
      glaze*=1.-.56*smoothstep(.14,.25,q.y+.075*cos(q.x*16.));
      glaze*=.015+.985*smoothstep(.78,1.08,carved);
      film=mix(film,glaze*(.56+.56*k),face);
    }
    film+=vec3(.88,.18,.11)*pow(fog,4.)+.23*ink*ink;
  }else if(motif==ART_fire){
    float axis=p.x+(.25+.21*sin(p.x*3.+phase*.36))*p.y+.25*sin(phase+1.67*p.x);
    float smoke=texture2D(mist,vec2(axis*.94,p.y*.34-.15*media)).r;
    float detail=texture2D(mist,vec2(axis*3.41+.17*ink,p.y*1.22-.67*media)).r;
    float body=abs(fract(axis*.87+.09*phase+.19*(smoke-.5)+.09*(detail-.5))-.5);
    float heat=max(0.,1.-body*3.54-.38*abs(p.y)+.62*(smoke-.42)+.21*(ink-.48));
    film=vec3(1.,.073,.006)*pow(heat,1.66)+vec3(1.4,.56,.045)*pow(heat,3.7);
    film+=vec3(1.44,1.03,.84)*pow(heat,8.)+vec3(.73,.056,.006)*ink*ink*.32;
    film*=.74+.52*detail+.39*cos(p.x*2.47+phase);
    film+=vec3(1.45,.36,.06)*pow(detail,6.)*smoothstep(.25,.65,ink);
    film+=vec3(1.8,.62,.13)*pow(max(.0,1.-body*2.2),3.)*
      pow(.5+.5*cos(axis*186.+smoke*13.),14.)*smoke;
  }else if(motif==ART_forest){
    float bark=texture2D(forest,vec2(.48+p.x*.25+.03*sin(phase*.5),.5+p.y*.92)).r;
    float light=pow(.5+.5*cos(17.*p.x-6.*p.y+ink*3.+phase*.68),6.);
    film=shade*bark*bark*(.17+fog)+pale*bark*(.08+.48*light)*ink;
    if(number==6.)opacity*=1.-panelMoment;
  }else if(motif==ART_solar||motif==ART_feathers||motif==ART_facets||motif==ART_gold){
    vec2 q=vec2(abs(p.x),p.y+(number==11.?.44:.18));
    float phi=atan(q.y,q.x+.0001);
    float len=length(q);
    float spokes=number==11.?13.:number==27.?33.:21.;
    float sweep=phi*spokes+phase*.28+(number==11.?3.*len:0.);
    float vane=fract(sweep)-.5;
    float edge=bandLine(vane,.022);
    float ridge=pow(max(0.,1.-abs(vane)*2.),3.);
    float textureLine=.4+.6*pow(.5+.5*cos(151.*len+ink*4.-abs(vane)*13.),6.);
    float arc=len-.62-.14*cos(phi*5.+phase*.47);
    float detail=.63*edge+.45*ridge*textureLine+falloff(arc,54.)*.8;
    if(motif==ART_facets)detail+=bandLine(fract(len*5.+vane*.6-phase*.24)-.5,.022);
    if(motif==ART_gold)detail+=pow(fog,3.)*(.6+1.1*cos(phase+floor(sweep)));
    vec3 gold=mix(vec3(.86,.24,.015),pale,.22);
    film=gold*(.071+.21*ink+detail)*(.11+fog)*(.58+.41*music)+base*.25;
    if(number==10.||number==3.||number==34.)opacity*=1.-panelMoment;
  }else if(motif==ART_silk||motif==ART_wind||motif==ART_strings){
    float line=0.;
    vec2 dx=vec2(dFdx(p.x),dFdy(p.x)),dy=vec2(dFdx(p.y),dFdy(p.y));
    vec2 softness=.037*vec2(dFdx(fog),dFdy(fog));
    for(int i=0;i<7;i++){
      float k=float(i)-3.;
      float path;
      vec2 gradient;
      if(motif==ART_strings){
        float dir=phase*3.+p.y*4.+k;
        path=p.x+.024*sin(dir)+k*.186;
        gradient=dx+.096*cos(dir)*dy;
      }else{
        float u=p.x*2.8+phase*.47+.14*k,v=4.8*p.x-.55*phase-.11*k;
        path=p.y+.134*sin(u)+.053*cos(v)+k*.027+.037*(fog-.5);
        gradient=dy+(.3752*cos(u)-.2544*sin(v))*dx+softness;
      }
      line+=(strandCoverage(path,gradient)*.43+.124*falloff(path,86.))*(.53+.47*cos(phase+1.6*k));
    }
    film=base*.42+pale*line*(.31+ink)+shade*(.021+.13*fog*fog);
    if(number==23.)opacity*=1.-panelMoment;
  }else if(motif==ART_tunnel||motif==ART_iris||motif==ART_orbit||motif==ART_warmDust){
    if(motif==ART_tunnel)r=max(abs(p.x)*.67,abs(p.y));
    if(motif==ART_orbit)r=length(vec2(p.x*.36,p.y-.15*p.x));
    float core=.27+.034*sin(phase);
    float rim=falloff(r-core,41.)+bandLine(r-core,.0022);
    float trails=falloff(fract(log(r+.06)*4.1-phase*.42)-.5,23.);
    float grain=texture2D(stars,vec2(.5,.5)+p*.41+vec2(.014*phase,0.)).r;
    film=(shade*.21+pale*grain*grain)*ink*(.27+1.1*fog);
    if(motif!=ART_warmDust)film+=pale*(.63*rim+.38*trails)*(.08+fog*fog)*(.59+.41*cos(7.*a+phase));
    if(number==32.||number==26.)opacity*=1.-panelMoment;
    if(number==1.)opacity*=smoothstep(23.,50.,media);
  }else if(motif==ART_road){
    // Cyan chalk figures and a few larger warm figures across the wall.
    film=vec3(.005,.004,.023)*(.41+fog);
    vec2 cells=p*vec2(4.31,4.)+vec2(.2*phase,.19*sin(phase));
    vec2 cell=floor(cells);
    float h=fract(sin(dot(cell,vec2(87.6,31.42)))*731.1);
    if(h>.48){
      vec2 q=(fract(cells)-.5)*1.32;
      q.x+=.28*(h-.6);
      film+=vec3(.019,.49,.8)*chalkMark(q,51.*h)*(.26+.6*ink);
    }
    vec2 large=p*vec2(1.25,1.)+vec2(.48,.5);
    float col=floor(large.x);
    large.y+=.078*sin(phase*.52+col*3.);
    float marks=chalkMark((fract(large)-.5)*vec2(.97,1.14)+.018*(ink-.5),col*3.);
    film+=vec3(1.91,.61,.014)*marks*(.59+.81*fog);
    film+=vec3(.41,.16,.02)*pow(ink,4.);
    film=mix(film,.38*film+.42*base,smoothstep(99.,154.,media));
  }else if(motif==ART_frost||motif==ART_farewell){
    float ribbon=p.y+.12*sin(.7*phase+p.x*2.62)+.17*(ink-.5);
    film=base*.58+mix(shade,pale,.48)*(.04+pow(fog,3.)*falloff(ribbon,8.));
    opacity*=1.-panelMoment;
  }else{
    // Curved wavefronts, the sand horizon, and placid water have
    // different motion and perspective, even with the same palette.
    float distanceToHorizon=p.y-.12;
    float envelope=.063+.078*music;
    float wave=distanceToHorizon+envelope*sin(p.x*3.8+phase)+.13*(ink-.51);
    if(motif==ART_dunes)wave=p.y+.17+.21*cos(p.x*2.+.22*phase)+.023*(ink-.5);
    if(motif==ART_lagoon)wave=p.y+.19+.033*sin(phase+p.x*4.)+.019*(fog-.5);
    if(motif==ART_surge)wave=p.y-.6*cos(.81*phase)+.37*(fog-.51);
    float shine=falloff(wave,28.)+bandLine(wave,.004);
    float strata=pow(.5+.5*cos(112.*wave+ink*8.+phase),9.);
    film=shade*(.24*strata+.13+.21*ink)*(.17+fog)+pale*shine*(.25+.53*fog);
    if(motif==ART_wake)film+=pale*.38*falloff(abs(p.y+.11)-abs(p.x*.24),59.);
    if(motif==ART_deep||motif==ART_dunes||motif==ART_lake)opacity*=1.-panelMoment;
  }
  return mix(base,max(vec3(0.),film)*(.84+.37*music+.23*accent),opacity);
}
`
