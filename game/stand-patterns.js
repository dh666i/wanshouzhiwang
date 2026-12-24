// A seat and the point sprite occupying it share one polar projection.
// Each quadrant gets the complete drawing so a side-on camera can read it.
const sat=x=>Math.max(0,Math.min(1,x))
const fract=x=>x-Math.floor(x)
function smooth(a,b,x){
  const f=sat((x-a)/(b-a))
  return f*f*(3-2*f)
}
export function seatResponse(area,run,clock){
  const {x:pattern,y:seconds,z:age,w:gain}=run
  if(!gain)return 0
  const {angle:a,progress:p,tier}=area,turn=a/(2*Math.PI)
  const x=Math.abs(fract(4*turn+.5)-.5)*2.58,y=(tier-.43)*2.4
  const ridge=d=>Math.exp(-d*d)
  let value=0
  switch(pattern){
    case 1:value=ridge(6*Math.sin(Math.PI*(turn-seconds*.14)));break
    case 2:value=ridge(4.9*(p+1.5*fract(seconds*.26+.06*Math.sin(a*6))-1.24));break
    case 3:value=ridge(5*(p-.42*age))+.54*ridge(7*(p-.42*age+.35));break
    case 4:value=(.5+.5*Math.cos(Math.floor(97*turn)*8.7+Math.floor(26*p)*4.1+seconds*1.44))**8;break
    case 5:value=.46+.46*Math.cos(4*a-seconds)+.08*Math.sin(seconds*3);break
    case 6:value=1-smooth(.48,.66,x*x+(y-Math.sqrt(x)*.68+.24)**2);break
    case 7:value=(1-smooth(.84,.94,x))*smooth(-.55,-.47,y)*(1-smooth(-.06,.06,y-.61+1.32*Math.min(x,.95-x)));break
    case 8:value=1-smooth(.02,.14,Math.abs(x+Math.abs(y)*.99-.79));break
    case 9:value=.5+.5*Math.cos(2*a-clock.x);break
    case 10:value=smooth(-.1,.1,clock.y-fract(Math.floor(turn*96)*.492+Math.floor(p*25)*.837));break
  }
  if(pattern>=6&&pattern<=8)value*=smooth(.01,.18,tier)
  return sat(value)*gain
}
export const standPattern=`
  uniform vec4 seatRun,seatClock;
  uniform vec3 showTint;
  float ridgeY(float y){return y*y;}
  float ridge(float d){return exp(-d*d);}
  void lightSeats(vec3 point,float lamp,inout vec3 hue,inout float bright,inout float sz){
    if(seatRun.w<=.001)return;
    vec2 uv=point.xz/vec2(104.,75.);
    float a=atan(uv.x,uv.y),turn=a/6.2831853;
    float tier=smoothstep(.4,31.,point.y);
    float p=.6*clamp((length(uv)-.36)*.92,0.,1.)+.4*tier;
    float x=abs(fract(4.*turn+.5)-.5)*2.58,y=(tier-.43)*2.4;
    float f=seatRun.x,s=seatRun.y,age=seatRun.z,gain=seatRun.w;
    float v=0.;
    if(f==1.)v=ridge(6.*sin(3.14159*(turn-s*.14)));
    if(f==2.)v=ridge(4.9*(p+1.5*fract(s*.26+.06*sin(a*6.))-1.24));
    if(f==3.)v=ridge(5.*(p-.42*age))+.54*ridge(7.*(p-.42*age+.35));
    if(f==4.)v=pow(.5+.5*cos(floor(97.*turn)*8.7+floor(26.*p)*4.1+s*1.44),8.);
    if(f==5.)v=.46+.46*cos(4.*a-s)+.08*sin(s*3.);
    if(f==6.)v=1.-smoothstep(.48,.66,x*x+ridgeY(y-sqrt(x)*.68+.24));
    if(f==7.)v=(1.-smoothstep(.84,.94,x))*smoothstep(-.55,-.47,y)*(1.-smoothstep(-.06,.06,y-.61+1.32*min(x,.95-x)));
    if(f==8.)v=1.-smoothstep(.02,.14,abs(x+abs(y)*.99-.79));
    if(f==9.)v=.5+.5*cos(2.*a-seatClock.x);
    if(f==10.)v=smoothstep(-.1,.1,seatClock.y-fract(floor(turn*96.)*.492+floor(p*25.)*.837));
    bool glyph=f>=6.&&f<=8.;
    if(glyph)v*=smoothstep(.01,.18,tier);
    vec3 dye=showTint;
    if(f==5.){
      vec3 zone=abs(point.x)>.96*abs(point.z)?(point.x>0.?vec3(.022,.12,1.):vec3(1.,.38,.015)):
        (point.z>0.?vec3(1.,.018,.008):vec3(.011,.96,.071));
      dye=mix(zone,dye,seatClock.y);
    }
    float glow=gain*clamp(v,0.,1.);
    hue=mix(hue,dye,clamp(1.48*glow,0.,1.));
    float shade=glyph||f==10.?.96:.39;
    bright*=1.-shade*gain*(1.-v);
    bright+=lamp*(glow*(glyph?4.4:2.63)+gain*.34*seatClock.z*(.5+.5*cos(p*11.-s*2.4)));
    sz*=1.+glow*.38;
  }
`
