import {tower,deck,apron,canopy} from './layout.js'

// One visibility distance per shaft. Cheap convex proxies for the centre
// insert, moving bays, tilted leaf, canopy, body and four oriented towers.
// Keep the existing camera depth + scrim stencil for light in front of LEDs.
export const visibility=`
  uniform vec4 showWalls,showSubject;
  uniform float insertY;
  float boxEntry(vec3 p,vec3 r,vec3 h){
    vec3 inv=1./(mix(vec3(-1.),vec3(1.),step(vec3(0.),r))*max(abs(r),vec3(.00008)));
    vec3 a=(-h-p)*inv,b=(h-p)*inv;
    vec3 lo=min(a,b),hi=max(a,b);
    float entry=max(max(lo.x,lo.y),lo.z);
    return entry>.05&&entry<=min(min(hi.x,hi.y),hi.z)?entry:1000.;
  }
  float occlude(vec3 p,vec3 ray){
    float hit=boxEntry(p-vec3(0.,insertY-.37,0.),ray,vec3(${deck.half},.37,${deck.half}));
    hit=min(hit,boxEntry(p-vec3(0.,${deck.y-.3},0.),ray,vec3(${apron.width/2},.29,${apron.depth/2})));
    if(ray.y>0.)hit=min(hit,boxEntry(p-vec3(0.,34.6,0.),ray,vec3(${(canopy.width/2).toFixed(2)},.73,${(canopy.depth/2).toFixed(2)})));
    // Use the insert and cloth silhouette as a blocker for off-axis beams.
    if(showSubject.w>.5){
      vec3 v=p-showSubject.xyz+vec3(0.,.51,0.);
      vec3 r=ray*vec3(1.,.36,1.);
      v.y*=.36;
      float t=-dot(v,r)/max(.01,dot(r,r));
      if(t>0.&&length(v+r*t)<.35)hit=min(hit,t);
    }
    // The nearest tower is always in the starting quadrant for an outward
    // ray from the apron. Profile spots target the inner playing surface.
    vec2 side=mix(vec2(-1.),vec2(1.),step(vec2(0.),p.xz));
    float sn=-side.x*side.y*${Math.sin(tower.yaw)},cs=${Math.cos(tower.yaw)};
    mat2 rot=mat2(cs,sn,-sn,cs);
    vec2 q=rot*(p.xz-side*vec2(${tower.x}.,${tower.z}.)),r=rot*ray.xz;
    hit=min(hit,boxEntry(vec3(q,p.y-${tower.base+tower.height*.5}),vec3(r,ray.y),vec3(5.9,1.81,9.73)));
    if(dot(p.xz,ray.xz)>0.&&abs(p.x)>32.&&abs(p.z)>16.)return hit;
    float u=cos(showWalls.w),v=sin(showWalls.w);
    for(int i=0;i<2;i++){
      vec3 a=i==0?p:p.zyx,b=i==0?ray:ray.zyx;
      float end=i==0?16.:32.,wide=i==0?32.:16.;
      // Each profile on the rim faces the nearest side. Check both signs
      // when the light passes through the opening between the two bays.
      for(int j=0;j<2;j++){
        float side=j==0?1.:-1.;
        float z=side*a.z-end,d=side*b.z;
        if(min(z,z+span*d)>.5+5.*v||max(z,z+span*d)<-.2)continue;
        float h=showWalls.y*.5;
        vec3 f=vec3(a.xy,z-.19),g=vec3(b.xy,d);
        hit=min(hit,boxEntry(f-vec3(0.,showWalls.x+h,0.),g,vec3(wide,h,.205)));
        hit=min(hit,boxEntry(f-vec3(0.,showWalls.z-h,0.),g,vec3(wide,h,.205)));
        vec2 local=mat2(u,-v,v,u)*vec2(a.y-${deck.y},z);
        vec2 dir=mat2(u,-v,v,u)*vec2(b.y,d);
        hit=min(hit,boxEntry(vec3(a.x,local-vec2(2.5,.19)),vec3(b.x,dir),vec3(wide,2.5,.2)));
      }
    }
    return hit;
  }
`
export const pulseControl=`
  uniform vec4 showBeat,showMix,showDrive,showSong,showDeck;
  uniform vec3 showTint;
`
export const response=`
    float autoGain=showDrive.x*(1.-pinkSweep.w);
    if(autoGain>0.){
      float down=1.-step(.5,lane);
      float answer=1.-abs(mod(lane,2.)-showDrive.w);
      float attack=down*showBeat.x;
      float metallic=showBeat.z*step(1.5,lane)*pow(.5+.5*sin(ring*11.+.86*t),3.);
      float bloom=showDrive.y;
      float fill=.63*answer*showBeat.y+.37*attack+.69*metallic;
      float motion=autoGain*(1.-manual)*(1.-.8*aim);
      // Keep measured crossovers and alternating plateaus undisturbed.
      float special=number==0.||number==12.||number==10.||number==17.||number==37.?.28:1.;
      panOffset+=(.12*attack+.056*showBeat.w*down+.049*bloom)*h*motion*special;
      tiltOffset+=((.04+.09*down)*bloom+.058*attack+.072*metallic)*motion*special;
      dim*=1.+motion*((fill+.28*showMix.y)*(1.-.79*overture.z)-.33*showSong.x);
      beamColor=mix(beamColor,showTint,.26*motion*(fill+.38));
      if(number==8.)panOffset+=.069*sin(ring*3.+lane*2.-media*1.25)*motion;
      if(number==15.)tiltOffset+=.084*sign(cos(4.*ring))*motion*showBeat.x;
      if(number==31.)beamColor=mix(beamColor,mix(vec3(1.,.008,.003),vec3(1.,.93,.91),answer),.5*motion*yiLight.x);
    }
`
