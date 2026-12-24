// Part 32, seconds from the local Ganzhou recording. Exposure changes are
// keyed to the 30 fps reference. The 83 BPM grid guides the intervening chases.
export const yiwaiHit=5830/30
export const yiwaiBeat=60/83
// The pressure release is visible before the first strong audio transient.
// Keep the flash and the following beat grid on independent clocks.
export const yiwaiDownbeat=194.59
export const yiwaiDelay=yiwaiDownbeat-yiwaiHit
export const yiwaiFade=78
// Fit the clear aperture, not the dark pixels on the edges of tilted covers.
// The settle is specific to the interlude in part 32.
export const yiwaiBays={opening:2.25,settle:.70}
// Near-side white catches in P32. The camera sees a repeating ~20 s pan,
// independent of the downbeat. Measured centres and approximate widths.
const sweeps=[
  // time, horizontal group, half duration, intensity
  [196.08,1,.83,1],[197.41,1,.41,.83],[198.82,1,.22,.28],
  [199.65,0,.43,.46],[200.64,0,.66,.88],[202.47,0,.74,1],
  [203.73,0,.39,.38],[209.88,2,.42,.72],[213.18,2,.47,.86]
]
function whitePass(s,fade){
  const lamps=[0,0,0]
  if(s<195||s>270.41)return lamps
  const t=195+(s-195)%19.98
  for(const [centre,group,width,power] of sweeps){
    const gain=power*(1-fade(0,width,Math.abs(t-centre)))
    lamps[group]=Math.max(lamps[group],gain)
  }
  return lamps
}
export const yiwaiViews=[
  [22.1,'双屏开卷',[0,16,84,0,17,0,42]],
  [174.8,'熄屏蓄光',[46,25,84,0,16,0,56]],
  [192.5,'全场彩喷',[-26,24,87,0,15,0,57]],
  [192.5,'原座看爆点',null],
  [194.27,'彩带冲顶',[18,11.2,65,0,20,0,66]],
  [218.6,'看台纸雨',[-53,25.3,84,-26,16,-1,51]],
  [270.1,'双层金浪',[8,17,78,0,17,0,43]],
  [192.65,'台沿焰花',[-33,10,57,-19,11,16,49]],
  [193.05,'四塔近景',[30,14,62,54,11,29,37]],
  [62.6,'正面看双屏',[0,16,84,0,17,0,42]],
  [192.1,'赣州看台角度',[-48.347,22.841,95.136,-22.814,18.1,-1.549,50.781,-.02,16]]
]
export function yiwaiCue(s,fade){
  // Subtracting the song start from the concert clock can put a point
  // exactly on a beat a fraction of a nanosecond before its boundary.
  const snap=v=>Math.abs(v-Math.round(v))<1e-9?Math.round(v):v
  const age=snap(s-yiwaiHit)
  const span=(a,b,c,d)=>fade(a,b,s)*(1-fade(c,d,s))
  const intro=span(19.78,20.09,20.54,21.04)
  const violet=span(113.4,114.15,123.25,124.14)
  const blink=span(175.69,175.81,176.11,176.32)
  const white=Math.max(intro*.73,span(21.54,21.97,22.42,23.27)*.71,
    span(123.88,124.03,124.37,125.37)*.87,blink*.16,
    span(5832/30,5834/30,5835/30,195.07))
  const burst=span(5831/30,5832/30,269.38,271.24)
  const chase=Math.max(span(20.53,20.77,31.15,31.69),span(32.58,33.1,113.3,113.96),
    span(124.08,125.01,134.57,135.14),span(136.36,137.02,174.18,174.8),
    span(5830/30,5831/30,284.46,286.24))
  const rail=(1-blink*.97)*(1-fade(284.78,286.36,s))
  const end=span(269.74,271.15,287.58,288.65)
  const upper=span(23.66,24.27,176.18,176.64)+span(5835/30,5838/30,288,288.59)
  const lower=span(25.52,26.58,176.18,176.64)+span(5838/30,5844/30,288,288.59)
  // The upper edge of the gap sits lower at the return. Move the upper
  // assembly in blackout and leave the lower edge and both UV spans alone.
  const settle=yiwaiBays.settle*span(177.2,190.6,288.6,291.6)
  const sweeping=span(19.98,21.07,174.56,175.58)*(1-.68*violet)
  const fan=Math.max(sweeping*.61,burst,end*.49*rail)
  const phase=snap((s-yiwaiDownbeat)/yiwaiBeat)
  const pulse=phase<0?0:Math.exp(-(phase%1)*5.2)*burst
  const glints=whitePass(s,fade)
  const warm=span(174.2,174.9,5830/30,5834/30)*(1-.88*blink)
  const canopy=rail*(.11+.74*sweeping+.83*warm+.97*burst+.87*end+.21*white)
  const light=(.59+.37*fan+.23*violet+.25*white+.12*pulse)*(1-.91*blink)*(1-.94*fade(285,286.67,s))
  const house=Math.min(1,(.22+.18*fade(16,21,s)+fan*.24+white*.48+violet*.15+.23*warm+.09*end)*rail)
  const zoom=.021+.071*fan+.048*burst+.103*white
  const wash=.22+.16*sweeping+.21*burst+.29*white+.26*warm+.14*end*rail
  return {age,white,burst,chase,rail,end,violet,fan,pulse,light,house,zoom,wash,upper,lower,warm,phase,canopy,settle,glints}
}

export const yiwaiEaveLight=`
  uniform vec3 yiSweep;
  float yiEave(vec3 anchorPt,vec2 axis){
    float lateral=dot(anchorPt.xz,vec2(axis.y,-axis.x));
    float pitch=mix(78.8/19.,40.8/11.,abs(axis.x));
    vec3 offset=vec3(lateral/pitch)+vec3(4.5,3.5,2.5);
    return dot(yiSweep,exp(-offset*offset*2.3));
  }
`

// A common palette for the fascia, tower strips, paper and moving heads.
export const yiwaiPalette=`
  uniform vec4 yiCue; // phase (beats), warm hold, reflected light, chorus
  vec3 festival(float i){
    float c=mod(floor(i),7.);
    if(c<1.)return vec3(1.,.018,.069);
    if(c<2.)return vec3(1.,.46,.027);
    if(c<3.)return vec3(.91,.98,.064);
    if(c<4.)return vec3(.028,.93,.53);
    if(c<5.)return vec3(.027,.56,1.);
    if(c<6.)return vec3(.38,.068,1.);
    return vec3(1.,.018,.68);
  }
`

// The two moving LED bays each carry a row of sleeves. Motion is sampled
// directly from the song clock so seeking into a chase never restarts it.
export const yiwaiWall=`
  vec3 sleeves(vec2 uv,float aspect,float top){
    float y=fract(2.*uv.y),x=(uv.x-.5)*aspect;
    float chorus=yiCue.w,beat=yiCue.x;
    float drift=media*(.27-.49*top)+.12*sin(.42*media);
    float pan=drift+.12*chorus*sin(beat*.7854);
    float phase=x*mix(3.34,4.26,top)+pan+.18*(y-.5)*(top*2.-1.);
    float cell=floor(phase),u=fract(phase);
    float id=mod(cell+13.*top,12.);
    float seed=hashCell(vec2(id,top));
    float turn=.5+.5*sin(.62*cell+.87*media+top*2.4);
    float edge=min(u,1.-u);
    float lip=.036+.084*turn;
    vec2 p=vec2((u-lip)/(1.-lip),y+.069*(u-.5)*(1.-2.*turn));
    vec2 page=vec2(.5+(p.x-.5)*.73,clamp(p.y,.0,1.));
    float photo=texture2D(forest,vec2(.67*seed+page.x*.32,page.y)).r;
    float stone=texture2D(ruins,vec2(.65*seed+page.x*.34,page.y)).r;
    float grain=texture2D(mist,page*.65+seed).r;
    float paper=.11+.5*photo+.84*stone+.27*grain;
    vec3 tint=festival(id*3.+.2);
    if(id==2.||id==7.)tint=vec3(.95,.57,.34);
    if(id==3.||id==6.||id==9.)tint=vec3(.98,.95,.91);
    vec3 sleeve=tint*paper*paper;
    float cool=1.-top;
    if(id==1.||id==5.||id==10.||cool>.5){
      vec2 q=page-.5;
      float ring=abs(length(q*vec2(.72,1.))-.244);
      float streak=falloff(q.y+.74*q.x+.23*sin(3.*q.x+.54*media+id),18.);
      vec3 split=mix(vec3(.012,.043,.72),vec3(1.3,.006,.15),smoothstep(.14,.78,grain+q.x));
      sleeve=split*(.03+.28*photo+.77*streak+.41*falloff(ring,68.));
      // Staggered inserts on the bottom row use the simulated stage camera.
      if(cool>.5){
        vec4 shot=texture2D(monitor,clamp(page,0.,1.));
        float show=relay*(.27+.73*chorus);
        sleeve=mix(sleeve,shot.rgb*1.55,shot.a*show);
      }
    }
    float stripe=bandLine(p.y-.133,.012)+bandLine(p.y-.095,.004);
    sleeve+=vec3(1.,.91,.72)*stripe*step(.13,p.x)*step(p.x,.77)*step(.38,seed)*.46;
    float shine=falloff(p.x-.75*turn-.12*p.y,14.);
    sleeve*=.42+.62*turn+.64*shine+.31*yiTime.z;
    sleeve=mix(.065*tint,sleeve,smoothstep(lip-.02,lip+.014,u));
    sleeve+=vec3(.91,.92,1.)*(.3+turn)*(bandLine(u-lip,.012)+.28*shine);
    sleeve*=smoothstep(.0,.05,edge)*smoothstep(.0,.036,min(p.y,1.-p.y));
    // Violet interlude, then two expanding trails of gold on the final bars.
    sleeve=mix(sleeve,vec3(.25,.16,.57)*(.08+1.14*sleeve.b),.82*yiLight.w);
    float trail=y-.46-.25*sin(1.68*x-2.8*media+top*2.)-.09*cos(3.*x+media*3.4);
    float sparks=pointField(vec2(x*12.-media*8.,y*16.+.7*sin(x)),.09,.62);
    vec3 gold=vec3(1.,.58,.16)*(.16+grain)*(.74*falloff(trail,5.)+2.5*falloff(trail,42.)+sparks*18.);
    return sleeve*(1.-.43*yiTime.w)+gold*yiTime.w;
  }
  vec3 albumWall(vec2 uv,float side){
    float top=step(.5,uv.y),gain=mix(yiWall.y,yiWall.x,top);
    float aspect=mix(9.08,4.54,side);
    vec3 colour=vec3(0.);
    if(media<22.13){
      vec2 shot=vec2(.5+(uv.x-.5)*aspect*.672,uv.y);
      float window=(1.-smoothstep(.472,.5,abs(shot.x-.5)))*(1.-smoothstep(21.68,22.13,media));
      colour=texture2D(monitor,clamp(shot,0.,1.)).rgb*window*relay;
    }else if(gain>0.){
      colour=sleeves(uv,aspect,top)*gain;
    }
    return colour;
  }
`
