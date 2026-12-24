import {deck,eaveLamps,apronLamps} from './layout.js'

// Sample the same rounded perimeter as the bars. The opposite bank is
// exactly the negation of these world XZ coordinates.
function locate(row,turn,out,k,lip){
  const t=(turn-Math.floor(turn))*row.length,i=Math.floor(t)
  const a=row[i],b=row[(i+1)%row.length]
  for(let j=0;j<2;j++){
    const start=a[j]+lip*a[j+2],end=b[j]+lip*b[j+2]
    out.setComponent(k+j,start+(end-start)*(t-i))
  }
}
export function placeBanks(out,roof,apron){
  locate(eaveLamps,roof,out,0,.22)
  locate(apronLamps,apron,out,2,0)
}

// All three rows use turns around the same 280 lamp positions. Two
// opposed banks light the long and short sides in turn. Keep the circular
// distance continuous across the joint of the first and last bars.
export const preludeGLSL=`
  uniform vec4 pinkSweep; // roof, apron, intensity, transition
  uniform vec4 pinkAir;   // twin lights, cold wash, pearl rows, attack
  uniform vec4 pinkTwin;  // two offsets in turns, two independent gains
  uniform vec4 pinkArc;   // apron flare, row change, white level, fan width
  float roseOffset(float u,float lane){
    float pos=lane<.5?pinkSweep.y:pinkSweep.x;
    return fract((u-pos)*2.+.5)*.5-.25;
  }
  float rosePair(float offset,float lane){
    vec2 d=abs(vec2(offset)-pinkTwin.xy);
    // A bar hands its core to the next over one pitch. The halo is
    // spread optically, not by lighting a group of neighbouring bars.
    vec2 power=1.-smoothstep(vec2(0.),vec2(1./280.),d);
    return dot(power,pinkTwin.zw)*step(.5,lane);
  }
  float roseBank(float offset,float lane){
    float width=mix(.036,.064,pinkArc.w)*(lane==1.?1.14:1.);
    float spread=offset/width;
    float cover=exp(-1.9*spread*spread);
    float tail=(offset/width+1.12)*1.35;
    return (.88*cover+.24*exp(-tail*tail))*(1.-pinkArc.y);
  }
  // In the last half second every third fixture stays lit. Bar 90 is
  // the first remaining lamp on the long side in the 123 s frame.
  float roseRow(float id,float lane,float seconds){
    float slot5=1.-step(.5,mod(id,5.));
    float third=1.-step(.5,mod(id,15.));
    float release=smoothstep(122.48,122.94,seconds);
    return slot5*abs(lane-1.)*mix(1.,third,release)*pinkAir.z;
  }
  vec3 roseTint(float lane,float shine){
    float ice=pinkAir.y*(lane<.5?.82:1.);
    vec3 rose=mix(vec3(1.,.014,.11),vec3(1.,.092,.045),pinkSweep.z);
    vec3 blush=mix(rose,vec3(.34,.72,1.),ice);
    vec3 centre=mix(vec3(1.,.71,.51),vec3(.89,.98,1.),ice);
    vec3 tint=mix(blush,centre,clamp(shine,0.,1.));
    vec3 lamp=mix(vec3(1.,.24,.18),vec3(.78,.95,1.),pinkArc.z);
    return mix(tint,lamp,pinkArc.y);
  }
  // Source rays stay straight. Varying the surrounding heads' pitch
  // and azimuth curls the sheet of light that cuts through the haze.
  vec2 roseAngles(float offset,float lane){
    float local=clamp(offset*13.,-1.,1.);
    float side=local*(1.-.33*local*local);
    float turn=pinkArc.w;
    float slope=pinkSweep.z+.095*pinkAir.w;
    float yaw=-side*(.18+.22*turn);
    float lift=.055+.12*slope+.32*side+.25*local*local;
    if(lane==1.){
      // A grazing beam beside a steep one draws the curved edge.
      lift=-.085-.28*slope-.71*side-.37*local*local;
      yaw+=.08*turn;
    }
    if(lane==2.)lift=.036+.067*slope+.21*side;
    yaw=mix(yaw,0.,pinkArc.y);
    lift=mix(lift,lane<.5?.20:-.16,pinkArc.y);
    return vec2(yaw,lift);
  }
`

// A shared reference between paired mounts. The two rounded rectangles
// differ at the corners, so aiming along the local normals would miss.
export const barFrames=apronLamps.map(([x,z,nx,nz],i)=>{
  const [a,b,ax,az]=eaveLamps[i]
  const d=Math.hypot(nx+ax,nz+az)
  return [(x+a+.22*ax)*.5,(z+b+.22*az)*.5,(nx+ax)/d,(nz+az)/d]
})

// The middle eave row and the footlights always share a target. The outer
// eave row can still trace the warm pair measured from Ganzhou.
export const crossingGLSL=`
  uniform vec4 pinkCross; // strength, distance beyond the lip, height, tilt
  float roseNearest(float u){
    float a=roseOffset(u,0.),b=roseOffset(u,1.);
    return abs(a)<abs(b)?a:b;
  }
  float roseJoin(float d,float lane){
    float side=d*26.;
    float focus=exp(-side*side*1.22);
    return pinkCross.x*focus*(1.-smoothstep(.044,.07,abs(d)))*(1.-step(1.5,lane));
  }
  vec3 roseMeeting(vec4 frame,float d){
    // Tilt the overlap along the row. The two fans narrow into a bright
    // curved edge, pass through one another, and open on opposite sides.
    float q=clamp(22.*d,-1.,1.);
    float tilt=pinkCross.w;
    float reach=pinkCross.y+4.6*q*q+2.2*q*tilt;
    float y=pinkCross.z+4.5*tilt*q-1.85*q*q;
    vec2 tangent=vec2(frame.w,-frame.z);
    vec2 pos=frame.xy+reach*frame.zw+tangent*(1.55*q+.78*tilt);
    return vec3(pos.x,y,pos.y);
  }
  float roseLock(float d,float lane){
    return smoothstep(.0,.3,pinkCross.x)*(1.-smoothstep(.045,.073,abs(d)))*(1.-step(1.5,lane));
  }
  vec3 roseRay(vec3 N,float lane,float offset,vec3 delta,float lockOn){
    vec2 a=roseAngles(offset,lane);
    float yaw=clamp(a.x*.77,-.30,.30);
    vec3 forward=N*cos(a.y)+vec3(0.,sin(a.y),0.);
    vec3 ray=forward*cos(yaw)+vec3(N.z,0.,-N.x)*sin(yaw);
    return normalize(mix(ray,normalize(delta),lockOn));
  }
`

// Elongate each pool towards the centre and leave the wall reflection
// visible between the pools. The floor's V coordinate runs towards -Z.
export const preludeFloor=`
  uniform vec4 pinkSources;
  float rosePool(vec2 p,vec2 source,float width){
    vec2 v=normalize(source);
    float radial=abs(dot(p,v))-length(source);
    float across=dot(p,vec2(v.y,-v.x));
    vec2 spot=vec2(.54*radial,across)/width;
    return exp(-dot(spot,spot));
  }
`

// Insert before the normal P18 chorus programme hands off to the desk.
// All rows use the very same phase as their scattering envelope.
export const preludeRig=`
  if(pinkSweep.w>0.){
    float mixIn=pinkSweep.w*(1.-clamp(dot(motorPattern,vec4(1.)),0.,1.));
    float energy=pinkSweep.z;
    float note=pinkAir.w;
    float twin=pinkAir.x;
    if(profile<.5){
      float offset=roseOffset(id/slot.z,lane);
      float pair=rosePair(offset,lane);
      float d=roseNearest(id/slot.z);
      float joinLight=roseJoin(d,lane);
      float lockOn=roseLock(d,lane);
      float down=1.-abs(lane-1.);
      float top=step(1.5,lane);
      float head=1.-step(.5,abs(slot.w));
      float fan=roseBank(offset,lane);
      float strand=exp(-offset*offset*4800.)*(1.-pinkArc.y);
      float crossFade=mix(.11+.89*pinkArc.x,1.-.52*pinkArc.x,step(.5,lane));
      float sweep=energy*crossFade*(.15*fan+.57*strand+.12*fan*note)*(1.-.67*top*twin);
      // Only the outer upper row and the lip turn into distinct bulbs.
      float rim=roseRow(id,lane,media)*(.14+.13*pinkArc.z);
      float response=joinLight*(.23+.34*energy+.18*note);
      float power=(sweep+pair*(.21+.91*top)+rim+response)*(.09+.91*head);
      vec3 delta=roseMeeting(crossFrame,d)-anchor;
      vec3 dir=roseRay(N,lane,offset,delta,lockOn);
      lightDir=normalize(mix(lightDir,dir,mixIn));
      span=mix(span,mix(71.+33.*energy,41.+18.*energy,down),mixIn);
      beamColor=mix(beamColor,roseTint(lane,.065*fan+.15*strand+.7*pair+.77*pinkAir.z+.16*joinLight),mixIn);
      dim=mix(dim,power*(.79+.28*note)*(1.-.41*top),mixIn);
    }else if(aim<.01){
      // A few soft pools skim the apron. The central pair stays still.
      float offset=roseOffset(id/slot.z,1.);
      float pool=1.-smoothstep(.004,.046,abs(offset));
      float beam=pool*(1.-step(.5,mod(id,3.)))*(1.-pinkArc.y);
      if(beam>.0){
        vec3 goal=vec3(anchor.x,${deck.y+.06},anchor.z)+N*(3.+1.5*energy)-X*offset*112.;
        vec3 ray=goal-anchor;
        float amount=beam*mixIn;
        lightDir=normalize(mix(lightDir,normalize(ray),amount));
        span=mix(span,length(ray),amount);
        radius=mix(radius,3.6+1.64*energy,amount);
        beamColor=mix(beamColor,roseTint(1.,.35),amount);
        dim=mix(dim,(.13+.33*energy+.19*note)*energy,amount);
      }
    }
  }`
