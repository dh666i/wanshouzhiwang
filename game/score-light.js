import {patterns as mode} from './concert-cues.js'

// x/y/z/w = motion id, section strength, fan width, continuous phase
//           crossfade, measured attack, accent bank, seconds since burst
export const scoreUniforms=`
  uniform vec4 scoreMotion,scoreMix,volley;
  uniform vec3 scoreLow,scoreHigh,volleyColor;
`

// Insert in the shared motor programme. The casing, lens, halo and cone
// all use this direction. The manual channels retain final authority.
export const scoreRig=`
  float scored=scoreMix.x*(1.-clamp(dot(motorPattern,vec4(1.)),0.,1.));
  float scoreFan=0.,scoreLift=0.;
  if(scored>.0001){
    float mode=scoreMotion.x,power=scoreMotion.y,wide=scoreMotion.z,clock=scoreMotion.w;
    float kick=min(1.,scoreMix.y+react.w*.22);
    float bankHit=1.-step(.5,mod(floor(id/5.)+lane-scoreMix.z,4.));
    float note=kick*(.19+.81*bankHit);
    float low=1.-step(.5,lane),top=step(1.5,lane);
    float under=1.-low-top;
    float arm=clamp(dot(anchor,X)/(abs(N.x)>.5?24.:44.),-1.,1.);
    float wing=abs(arm),side=sign(arm);
    float focus=.5+.5*cos(ring*4.-clock*1.41+lane*1.74);
    float pitchBase=.22+.32*wide+.07*note;
    float heading=f*.18*wide;
    float tilt=pitchBase+.18*focus;
    float shade=.24+.59*focus;
    float quiet=1.;
    float bandSide=mod(media,24.)<12.?-1.:1.;
    scoreFan=.073+.19*wide;
    scoreLift=.018+.033*wide;
    if(mode==${mode.iris}.){
      // Shutter blades close towards the centre of each side.
      float aperture=.5+.5*sin(clock+lane*.67);
      heading=-arm*(.39-.32*aperture);
      tilt=.15+.92*aperture+.15*wing;
      focus=smoothstep(.54,1.,cos(wing*5.7-clock*1.76+lane));
      scoreFan*=.42+.77*aperture;
      shade=.22+.71*aperture;
    }else if(mode==${mode.reply}.){
      // One row replies to the stand on the opposite side.
      focus=smoothstep(.64,.98,cos(ring-clock+lane*3.14159));
      heading=.18*sin(clock);
      tilt=.16+.11*wing;
      scoreFan=.084;
      quiet=.39*(1.-.81*top);
      shade=.76+.21*focus;
    }else if(mode==${mode.split}.){
      float spread=.5+.5*cos(clock*.79+wing*1.8);
      heading=side*(.06+.33*wide)*(1.-2.*under);
      tilt=.21+.83*wing*wide+.25*spread;
      focus=smoothstep(.08,.96,cos(wing*8.6-clock*2.8+lane*1.62));
      shade=.14+.8*step(.0,arm)*(1.-under)+.78*under*step(.0,-arm);
      scoreFan*=1.-2.*under;
    }else if(mode==${mode.helix}.){
      float strand=ring*2.+(1.-2.*under)*clock*1.75+lane*1.05;
      float twist=sin(strand);
      heading=.42*twist;
      tilt=.47+.37*cos(strand)+.17*wide;
      focus=smoothstep(.06,.89,abs(twist));
      shade=.5+.47*twist;
      scoreFan*=.49+.69*abs(twist);
      scoreLift=.12*cos(strand);
    }else if(mode==${mode.tide}.){
      float swell=.5+.5*cos(ring*3.-clock*1.41+lane*.64);
      heading=.22*cos(clock+4.*ring);
      tilt=.15+swell*(.48+.53*wide);
      focus=swell*swell;
      shade=.16+.74*swell;
      scoreLift=.068*swell;
    }else if(mode==${mode.road}.){
      float train=.5+.5*cos(wing*11.-clock*3.62+lane*.72);
      heading=-.35*arm;
      tilt=.21+.31*train+wide*.17;
      focus=train*train*train;
      shade=mix(.2,.96,train);
      scoreFan=.054+.087*wide;
    }else if(mode==${mode.keys}.){
      // Key lights hold while the adjoining bank takes a note.
      heading=-arm*.14;
      focus=.11+.53*smoothstep(.72,.99,cos(arm*6.+clock))+.36*bankHit*kick;
      tilt=.38+.24*focus;
      quiet=.51*(1.-.58*top);
      scoreFan=.08+.07*wide;
      shade=.43+.48*focus;
    }else if(mode==${mode.wings}.){
      float rise=.5+.5*cos(wing*4.82-clock*1.62);
      focus=rise*rise;
      heading=side*(.09+.29*wide);
      tilt=.09+wing*(.28+.68*wide)+.26*rise;
      shade=.26+.65*rise;
      scoreLift=.089*side;
    }else if(mode==${mode.orbit}.){
      float pass=ring*2.-clock*1.94+lane*.62;
      focus=smoothstep(.28,.98,cos(pass));
      tilt=.19+.24*wide+.57*focus;
      heading=.31*sin(pass);
      shade=.13+.82*focus;
    }else if(mode==${mode.band}.){
      focus=smoothstep(-17.,28.,anchor.x*bandSide)*(.39+.61*focus);
      heading=bandSide*.25*N.z;
      shade=.23+.68*focus;
      scoreFan*=alternate;
    }
    if(profile<.5){
      float pitchGoal=mix(tilt,-1.35+.42*focus+.19*wide,under);
      vec3 ray=normalize(N*cos(pitchGoal)+Y*sin(pitchGoal)+X*heading);
      lightDir=normalize(mix(lightDir,ray,scored)+N*.00001);
      float bars=max(strong,.17*step(1.5,mod(id,3.))*wide);
      float density=(.16+.77*focus+.43*note)*(.24+.76*power);
      float outputLevel=bars*density*quiet*(.85*low+.56*under+.64*top);
      dim=mix(dim,outputLevel,scored);
      span=mix(span,(61.+39.*wide)*low+(42.+15.*wide)*under+(74.+47.*wide)*top,scored);
      beamColor=mix(beamColor,mix(scoreLow,scoreHigh,min(1.,shade+.32*note)),scored);
    }else if(aim<.21){
      bool intimate=mode==${mode.keys}.||mode==${mode.reply}.||number==26.;
      float fixedSpot=mode==${mode.band}.||intimate?1.:0.;
      float pin=1.-step(.5,mod(id,mix(6.,20.,fixedSpot)));
      vec3 aimAt=vec3(-arm*(3.+15.*wide),3.69,11.*N.z);
      aimAt=mix(aimAt,vec3(mode==${mode.band}.?9.*bandSide:0.,4.87,0.),fixedSpot);
      vec3 ray=aimAt-anchor;
      lightDir=normalize(mix(lightDir,normalize(ray),scored));
      span=mix(span,length(ray),scored);
      radius=mix(radius,mix(1.41+1.28*wide,.93,fixedSpot),scored);
      dim=mix(dim,pin*(.19+.43*power+.24*note+.16*fixedSpot),scored);
      beamColor=mix(beamColor,scoreHigh,scored);
    }
  }
  if(volley.w>0.&&profile<.5){
    float bloom=volley.w*(1.-clamp(dot(motorPattern,vec4(1.)),0.,1.));
    dim+=strong*bloom*(lane>1.5?.91:.48);
    beamColor=mix(beamColor,volleyColor,.61*bloom);
  }
`

// A moving bank receives the attack first. The front then travels up
// the terraces. Phones keep their cooler colour.
export const standScore=`
  if(scoreMix.x>.0001||volley.z>0.){
    vec2 ellipse=p.xz/vec2(91.,64.);
    float bearing=atan(ellipse.x,ellipse.y+.0001);
    float depth=max(0.,length(ellipse)-.45)+max(0.,p.y)*.006;
    if(scoreMix.x>.0001){
      float mode=scoreMotion.x;
      float clock=scoreMotion.w;
      float wheel=cos(2.*bearing-clock*1.41-3.1*depth);
      if(mode==${mode.reply}.)wheel=cos(bearing-clock-2.9);
      else if(mode==${mode.split}.||mode==${mode.wings}.)
        wheel=cos(abs(sin(bearing))*6.3-clock*1.62-2.9*depth);
      else if(mode==${mode.helix}.)wheel=cos(2.*bearing+clock*1.75+depth*5.);
      else if(mode==${mode.road}.)wheel=cos(abs(p.x)*.24-clock*3.62-2.8*depth);
      float path=smoothstep(.42,.98,wheel);
      float hit=scoreMix.y*smoothstep(.02,.88,cos(4.*bearing-scoreMix.z*1.57));
      float echo=smoothstep(.26,.88,cos(7.7*depth-clock*2.38));
      float crest=(.26+.74*scoreMotion.y)*(.53*path+.26*echo+.56*hit);
      float w=scoreMix.x*(1.-.84*phone);
      hue=mix(hue,mix(scoreLow,scoreHigh,min(1.,.16+.57*path+.34*hit)),w*.74);
      bright+=house*info.y*w*crest*1.27;
      sz*=1.+w*crest*.23;
    }
    if(volley.z>0.&&scoreMix.w>=0.){
      float delay=scoreMix.w-1.54*depth;
      float ring=exp(-delay*delay*18.);
      float bounce=volley.z*ring+volley.w*.62;
      hue=mix(hue,volleyColor,min(.9,bounce*.82)*(1.-.64*phone));
      bright+=house*info.y*bounce*1.91;
      sz*=1.+.32*bounce;
    }
  }
`

// Both the insert and the fixed deck use metres in the same coordinate
// system. Project the show here before the wall reflection and dimmer.
export const floorScore=`
  if(scoreMix.x>.0001){
    float mode=scoreMotion.x,clock=scoreMotion.w;
    float kick=scoreMix.y;
    float dist=length(pos*vec2(.61,1.));
    float r=dist*.46-clock*2.38;
    float ripple=.5+.5*cos(r);
    float glint=.5+.5*cos(f*8.-clock*1.41);
    float trace=ripple*glint;
    float lane=abs(pos.y);
    if(mode==${mode.iris}.){
      float blades=.5+.5*sin(f*12.+r*.76);
      trace=ripple*blades*blades;
    }else if(mode==${mode.reply}.){
      trace=.18*glint*glint*ripple;
    }else if(mode==${mode.split}.||mode==${mode.wings}.){
      float edge=abs(pos.x)-lane*(.8+.55*scoreMotion.z);
      float feathers=.5+.5*cos(edge*.81-clock*1.62);
      trace=feathers*feathers*exp(-.057*abs(edge));
    }else if(mode==${mode.helix}.){
      float stem=sin(.26*pos.x-clock*1.75)*(4.+7.*scoreMotion.z);
      float braid=exp(-.67*abs(lane-abs(stem)));
      float link=step(lane,abs(stem))*smoothstep(.84,1.,cos(pos.x*2.15));
      trace=braid+.33*link;
    }else if(mode==${mode.tide}.){
      trace=pow(.5+.5*cos(r+smoke*3.1),5.)*(.39+.61*reflection);
    }else if(mode==${mode.road}.){
      float line=abs(lane-5.-.22*abs(pos.x));
      float route=.5+.5*cos(.52*abs(pos.x)-clock*3.62);
      trace=exp(-line*1.56)*(.36+1.24*route)+.25*route*reflection;
    }else if(mode==${mode.keys}.||mode==${mode.band}.){
      float key=floor((pos.x+32.)*.625);
      float ivory=1.-smoothstep(.39,.5,abs(fract(pos.x*.625)-.5));
      float hit=1.-step(.5,mod(key-scoreMix.z,8.));
      float edge=smoothstep(6.,14.,lane);
      trace=ivory*(edge*(.14+.39*glint)+.84*kick*hit);
      if(mode==${mode.band}.)trace*=.2+.8*smoothstep(-4.,6.,pos.x*(mod(media,24.)<12.?-1.:1.));
    }else if(mode==${mode.orbit}.){
      trace=smoothstep(.77,1.,cos(f*2.-clock*1.94+.25*dist));
    }
    float energy=.35+.65*scoreMotion.y;
    vec3 floorTint=mix(scoreLow,scoreHigh,min(1.,.22+.59*trace+.21*kick));
    vec3 floorLight=floorTint*energy*(.045+.65*trace+.14*kick*ripple)*(.42+.88*smoke);
    c=mix(c,c*.37+floorLight,scoreMix.x);
  }
  if(volley.z>0.&&scoreMix.w>=0.){
    float wavefront=scoreMix.w-.022*radius;
    float ring=exp(-wavefront*wavefront*106.);
    float power=volley.z*(ring*.36+.19*reflection)+volley.w*.31;
    c+=volleyColor*power*(.41+smoke);
  }
`
