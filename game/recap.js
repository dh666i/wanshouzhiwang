// Six matching windows on recordings 33 and 37, to the nearest 40 ms.
export const recallStart=278.84,recallEnd=recallStart+182.336

// The long-side recording shows the horizontal film in a gilt rounded
// aperture. The insert is an illustration of the lit set, without the
// original backstage footage. Positions are in physical screen heights.
export const recapFilm=`
vec3 recapWall(vec2 v,float time,float haze,float aspect){
  vec2 p=v*vec2(aspect,1.);
  vec2 corner=abs(p)-vec2(.775,.403)+.066;
  float d=length(max(corner,0.))+min(max(corner.x,corner.y),0.)-.066;
  float aa=max(.0004,fwidth(d));
  float metal=1.-smoothstep(.0008,.0028+aa,abs(d));
  vec3 gold=vec3(1.,.48,.13);
  vec3 border=gold*(.21+.75*pow(.5+.5*cos(19.*p.x+12.*p.y+.45*time),4.))*metal;
  border+=gold*.098*exp(-abs(d)*78.)*(.26+haze);
  float leafMask=smoothstep(.0,.042,d)*(1.-smoothstep(.13,.23,d));
  vec3 leaves=vec3(0.);
  for(int i=0;i<3;i++){
    float k=float(i);
    vec2 grid=p*(13.+5.*k)+k*15.36;
    float seed=hashCell(floor(grid));
    float a=seed*13.+.13*sin(time*.42+seed*37.);
    vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*(fract(grid)-.5);
    float leaf=1.-smoothstep(.28,.32,abs(q.x)*.75+abs(q.y)*2.);
    float edge=exp(-abs(q.y-.025*sin(q.x*8.))*60.);
    vec3 ink=mix(vec3(.013,.036,.012),gold,pow(seed,5.));
    if(seed>.966)ink=vec3(.82,.14,.38);
    leaves+=ink*leaf*(.17+.83*edge+.32*step(.0,q.y))*pow(haze+.24,3.);
  }
  vec3 outside=leaves*leafMask+vec3(.0003);

  // Perspective floor and two vertical lighting stacks seen around 07:11.
  vec2 a=p+vec2(.085*sin(.34*time),-.014*cos(time*.42));
  float depth=.21/max(.06,.073-a.y);
  vec2 tiles=vec2(a.x*depth*4.8,depth*4.2+.36*time);
  vec2 pad=abs(fract(tiles)-.5);
  vec2 edge=max(.0001*fwidth(p),fwidth(tiles)*.48);
  vec2 led=1.-smoothstep(vec2(.244)-edge,vec2(.244)+edge,pad);
  float speed=sin(3.26*time+floor(tiles.x)*1.34+floor(tiles.y)*.85);
  float path=led.x*led.y*(.06+pow(.52+.48*speed,3.));
  vec3 white=vec3(.79,.93,1.);
  vec3 wash=mix(vec3(.94,.17,.035),vec3(.12,.52,.92),smoothstep(-.5,.2,cos(.051*(time-431.))));
  vec3 film=vec3(.003,.006,.013)+wash*.052*haze;
  float vertical=abs(abs(a.x)-.372);
  float spot=length(vec2(vertical,mod(a.y+.02,.113)-.0565));
  float falloff=smoothstep(-.079,.006,a.y);
  film+=white*(exp(-spot*89.)*4.+.33*exp(-spot*31.))*falloff;
  film+=wash*exp(-vertical*18.)*(haze+.13)*(.19+.17*sin(2.*time));
  float floorMask=1.-smoothstep(-.055,-.016,a.y);
  film+=mix(wash,white,.7)*path*floorMask;
  float beamX=abs(fract((a.x+.074*sin(time*.54)) * 6.)-.5);
  film+=white*exp(-beamX*22.)*exp(-abs(a.y+.02)*12.)*(.14+.64*haze);
  film+=wash*exp(-abs(a.y+.054)*72.)*.62;
  return border+mix(film,outside,smoothstep(-aa,aa,d));
}
`
