// Generated LED imagery. Use screen height as the unit on all four faces
// so circular highlights keep their shape on both the long and short sides.
export const diamondNoise=`
float hashCell(vec2 cell){
  vec3 p=fract(vec3(cell.xyx)*vec3(.1031,.103,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
`
export const diamondFilm=`
float segment(vec2 p,vec2 a,vec2 b){
  vec2 q=p-a,h=b-a;
  return length(q-h*clamp(dot(q,h)/dot(h,h),0.,1.));
}
vec3 cinders(vec2 p,float age,float density){
  vec3 dust=vec3(0.);
  for(int i=0;i<3;i++){
    float k=float(i);
    vec2 grid=p*(4.+4.*k)+vec2(1.6*k,-age*(.27+.071*k));
    vec2 id=floor(grid);
    float h=hashCell(id+k*87.);
    vec2 offset=fract(vec2(h*35.7,h*7.2))*.56+.22;
    vec2 q=fract(grid)-offset;
    q.x+=.085*sin(h*54.+age*1.2);
    float scale=length(q)*mix(9.,27.,fract(h*19.));
    float ember=exp(-scale*scale)+.19*exp(-scale*.63);
    dust+=mix(vec3(1.,.061,.008),vec3(1.4,.8,.49),h*h*h)*ember*
      step(1.-density,h)*(.61+.38*cos(age*3.+h*95.));
  }
  return dust;
}
vec3 flareFilm(vec2 p,float age,float cloud){
  float opening=1.-smoothstep(2.,5.,age);
  vec2 a=p-vec2(.31+.105*sin(age*.53),.15+.048*cos(.8*age));
  vec2 w=vec2(a.x+.26*a.y,a.y-.26*a.x);
  float d=length(w);
  float slant=abs(a.x+.31*a.y);
  float axis=(exp(-slant*91.)+exp(-slant*27.)*.37)*exp(-abs(a.y)*1.3);
  float core=exp(-d*(8.4-2.*opening));
  float ray=atan(w.y,w.x+.0001)/6.2831853+.5;
  float streak=0.;
  for(int i=0;i<3;i++){
    float n=91.+53.*float(i);
    float r=ray*n;
    vec2 uv=vec2(r,d*2.8-age*(2.35+.5*float(i))+hashCell(vec2(floor(r),n))*17.);
    float seed=hashCell(floor(uv)+n);
    vec2 q=fract(uv)-.5;
    float k=exp(-q.x*q.x*35.-q.y*q.y*(6.+37.*seed));
    streak+=k*step(.71,seed)*(.29+2.3*pow(seed,7.));
  }
  float trail=exp(-abs(w.y)*4.1)*exp(-d*.67);
  float soot=pow(cloud,2.)*1.3;
  float cloudLight=trail*(.22+soot)*(.55+.45*cos(ray*52.+cloud*9.));
  vec3 film=vec3(.004,.0005,.001)+vec3(1.,.029,.001)*
    (.19*soot+opening*(.64+.94*cloud)+cloudLight+core*.97);
  film+=vec3(2.7,.25,.025)*streak*(trail+.57*core);
  film+=vec3(3.6,.67,.39)*axis+vec3(5.3,2.1,1.9)*core*core*(1.+2.4*opening);
  film+=vec3(1.,.72,.46)*exp(-abs(a.y)*58.-abs(a.x)*6.)*(opening+.26);
  return film;
}
// Slow, pale falling figure from the first verse. Limb positions describe
// an anonymous backlit silhouette, separate from the live portrait camera.
float limb(vec2 p,vec2 a,vec2 b,float start,float end){
  vec2 v=b-a;
  float t=clamp(dot(p-a,v)/dot(v,v),0.,1.);
  return length(p-a-v*t)-mix(start,end,t);
}
float blendEdge(float a,float b,float radius){
  float h=max(radius-abs(a-b),0.)/radius;
  return min(a,b)-.25*h*h*radius;
}
vec3 descent(vec2 p,float time){
  float tumble=-.52+.29*sin(.061*time);
  vec2 q=mat2(cos(tumble),-sin(tumble),sin(tumble),cos(tumble))*p;
  q.y+=.07*sin(.33*time);
  q/=1.+1.92*smoothstep(66.,116.,time);
  if(abs(q.x)>.65||abs(q.y)>.52)return vec3(0.);
  float d=length((q-vec2(.236,.049))*vec2(.86,1.))-.046;
  d=blendEdge(d,segment(q,vec2(.187,.039),vec2(.148,.032))-.023,.012);
  float chest=limb(q,vec2(.119,.037),vec2(-.023,-.02),.067,.046);
  d=blendEdge(d,chest,.021);
  d=blendEdge(d,length((q-vec2(-.064,-.029))*vec2(.8,1.))-.06,.027);
  float farSide=1.;
  for(int i=0;i<2;i++){
    float h=float(i),bend=sin(time*.37+2.4*h);
    vec2 knee=vec2(-.24,.01+.09*h+.036*bend);
    vec2 ankle=vec2(-.417+.038*h,.048+.144*h-.032*bend);
    float leg=limb(q,vec2(-.078,-.024),knee,.046,.03);
    leg=blendEdge(leg,limb(q,knee,ankle,.029,.021),.017);
    leg=blendEdge(leg,limb(q,ankle,ankle+vec2(-.031,.044),.019,.014),.007);
    vec2 elbow=vec2(.047+h*.157,.138+.031*bend);
    vec2 wrist=elbow+vec2(-.079-.04*h,.105+.042*bend);
    float arm=limb(q,vec2(.124,.044),elbow,.034,.022);
    arm=blendEdge(arm,limb(q,elbow,wrist,.023,.011),.012);
    vec2 tip=wrist+vec2(-.041,.024-.019*h+.016*bend);
    arm=min(arm,limb(q,wrist,tip,.014,.009));
    float limbs=min(leg,arm);
    d=blendEdge(d,limbs,.017);
    if(i==1)farSide=limbs;
  }
  float detail=texture2D(mist,q*vec2(4.,6.)+vec2(.0,time*.017)).r;
  float inside=1.-smoothstep(-.004,.004,d);
  float scatter=exp(-abs(d)*74.);
  float edge=exp(-abs(d)*268.);
  float light=.18+.75*smoothstep(-.065,.13,q.y+.16*sin(19.*q.x+time*.41));
  light*=.47+.76*detail;
  float crease=.5+.5*cos(85.*q.x-79.*q.y+detail*7.);
  float silk=(.075+.36*scatter+.093*crease*detail)*inside;
  vec3 figure=vec3(.63,.8,1.)*(edge*.47+scatter*.23+silk)*light;
  figure*=.58+.42*smoothstep(-.011,.009,farSide);
  figure+=vec3(.039,.067,.11)*exp(-max(0.,d)*19.)*detail;
  return figure+vec3(.86,.058,.005)*exp(-length(q-vec2(.088,.05))*37.);
}
vec3 fallingGold(vec2 p,float age,float cloud){
  float h=exp(-abs(p.y+.28)*8.);
  vec3 glow=vec3(1.,.069,.002)*(.083+1.1*h)*cloud*exp(-abs(p.x)*1.2);
  for(int j=0;j<3;j++){
    float n=float(j);
    vec2 grid=vec2(p.x*(18.+11.*n),p.y*(1.4+.9*n));
    float col=hashCell(vec2(floor(grid.x),n));
    grid.y+=col*5.+age*(.71+.78*col);
    vec2 q=fract(grid)-.5;
    float id=hashCell(floor(grid)+n*24.);
    float ray=exp(-abs(q.x)*12.)*exp(-q.y*q.y*13.);
    float tip=exp(-abs(q.x)*8.-abs(q.y+.13)*26.);
    glow+=(vec3(.89,.074,.005)*ray+vec3(1.4,.57,.23)*tip)
      *step(.52,id)*(.48+cloud)*(.38+1.7*h);
  }
  return glow;
}
// An uneven rank of open hands against the trailing ember wall.
vec3 handsFilm(vec2 p,float age,float cloud){
  float many=smoothstep(1.1,3.8,age);
  vec3 glow=fallingGold(p,age,cloud)*(.03+.76*many);
  for(int i=0;i<12;i++){
    float n=float(i);
    float h=hashCell(vec2(n,7.3));
    float h2=hashCell(vec2(n,18.8));
    float x=i==0?.82:(n-6.)*.389+.23*(h-.5);
    float raise=i==0?1.:smoothstep(1.3+1.5*h,3.4+3.*h,age);
    float y=-.72+raise*(.36+.34*h2)+.078*sin(age*(.73+h)+n);
    vec2 q=p-vec2(x,y);
    float lean=(h-.5)*1.18+sin(age*.97+n*4.2)*.19;
    q=mat2(cos(lean),-sin(lean),sin(lean),cos(lean))*q;
    q/=i==0?mix(2.05,1.,many):.8+.41*h;
    if(abs(q.x)>.28||q.y>.4)continue;
    float wrist=segment(q,vec2(.062,-.64),vec2(0.,.022))-(.042+.053*max(-q.y,0.));
    float palm=length((q-vec2(0.,.091))*vec2(1.,.72))-.068;
    float hand=min(wrist,palm);
    float curl=.035+.041*sin(h*23.+age*.95);
    for(int j=0;j<4;j++){
      float k=float(j)-1.5;
      vec2 a=vec2(k*.028,.117);
      vec2 b=vec2(k*.045,.222-.009*k*k);
      vec2 tip=b+vec2(curl+.008*k,.084-.012*k*k);
      hand=min(hand,min(segment(q,a,b)-.015,segment(q,b,tip)-.011));
    }
    hand=min(hand,segment(q,vec2(-.035,.066),vec2(-.127,.162))-.022);
    float silhouette=1.-smoothstep(-.004,.004,hand);
    float rim=exp(-abs(hand)*85.);
    vec3 skin=vec3(.035,.014,.021)+vec3(.79,.68,.64)*(rim+.6*smoothstep(-.04,.049,q.x));
    glow=mix(glow,skin*(.32+.74*h2),silhouette);
  }
  return glow;
}
// Layered metal rims for the cold-blue cut. Keep the proportions of
// flanges, slots and hubs constant across the two wall aspect ratios.
vec3 wheelFilm(vec2 p,float t,float teeth,float cloud){
  float r=length(p),a=atan(p.y,p.x+.00001);
  float phase=a+t;
  float tooth=smoothstep(-.25,.16,cos(teeth*phase));
  float outer=.89+.09*tooth;
  float holes=smoothstep(.31,.61,cos(phase*9.));
  float solid=(1.-smoothstep(outer-.012,outer,r))*
    (1.-holes*smoothstep(.29,.35,r)*(1.-smoothstep(.68,.72,r)));
  float edge=exp(-abs(outer-.014-r)*91.)+.74*exp(-abs(.724-r)*118.);
  edge+=exp(-abs(.19-r)*96.)+.54*exp(-abs(.34-r)*74.);
  float studs=length(vec2(r-.797,sin(phase*11.)*.74));
  edge+=1.4*exp(-studs*46.);
  float spec=pow(abs(cos(a*2.-.43+cloud*.68)),8.);
  float grain=.73+.24*cos(r*187.);
  float plate=(.33+.67*spec)*grain*(.25+cloud)*(.46+.54*tooth);
  return vec3(.056,.235,.363)*(plate+.44*edge)*solid+
    vec3(.22,.51,.76)*edge*(.19+.81*spec)*(.23+.77*cloud);
}
vec3 diamondDisplay(vec2 st,float shortFace){
  vec2 p=(st-.5)*vec2(mix(4.54,2.27,shortFace),1.);
  float age=pinkStage.z;
  float cloud=texture2D(mist,p*vec2(.39,.61)+vec2(.013*media,.049*media)).r;
  float flash=pinkLight.y;
  vec3 c=vec3(.0008,.0004,.0007);
  if(media<123.15){
    float red=exp(-abs(p.y+.406+.216*p.x*p.x)*43.-abs(p.x)*2.);
    c+=vec3(1.4,.165,.038)*red*(1.-smoothstep(46.,54.,media));
    // Only the generated wall uses this glow. Leave the recorded feed alone.
    if(media>61.44&&media<82.){
      float rise=smoothstep(61.44,69.34,media);
      float night=rise*(1.-smoothstep(75.22,82.,media));
      float h=abs(p.y+.39-.08*rise+.014*p.x*p.x);
      float ember=exp(-.53*p.x*p.x)*night*(.45+.85*cloud);
      c+=ember*(vec3(.72,.052,.038)*exp(-h*32.)+vec3(.18,.002,.011)*exp(-h*8.));
    }
    c+=descent(p,media)*smoothstep(41.,55.,media);
  }else if(media<151.6){
    c+=flareFilm(p,media-119.,cloud)*(.51+.41*cloud);
  }else if(age<0.){
    c+=cinders(p*.64,media,.195)+vec3(.026,.001,.001)*cloud*cloud;
    c+=vec3(.81,.033,.005)*exp(-abs(p.x-2.)*6.)*(1.-smoothstep(152.,154.8,media));
  }else if(media<4085./24.){
    c+=flareFilm(p,age,cloud);
    c+=cinders(p,media,.46)*.43;
  }else if(media<186.){
    float tilt=step(4275./24.,media);
    c+=fallingGold(p+vec2(-p.y*.57*tilt,0.),age,cloud)*(1.-tilt*smoothstep(.15,.56,.45-p.y));
    c+=vec3(.48,.7,.83)*tilt*exp(-abs(p.y+.42)*16.-abs(p.x-1.35)*3.9);
  }else if(media<197.5){
    c+=handsFilm(p,media-186.,cloud);
  }else if(media<217.1){
    vec2 q=p-vec2(.21,-.04);
    float a=atan(q.y,q.x+.0001),r=length(q);
    float band=exp(-abs(q.x+.071*sin(media*.41+q.y*4.))*16.);
    float arc=exp(-abs(r-.34-.085*cos(a*3.+media*.54))*43.);
    c+=vec3(.61,.028,.009)*band*cloud+vec3(.58,.63,.68)*arc*cloud*cloud;
    c+=cinders(p,media,.14);
  }else if(media<230.32){
    float t=media-217.1;
    vec2 q=(p-vec2(.15,.18))*mix(1.12,.81,smoothstep(0.,13.,t));
    q=mat2(.977,.215,-.215,.977)*q;
    q.y*=1.27;
    float smoke=texture2D(mist,q*.77-vec2(.035*t,.02*t)).r;
    c+=wheelFilm(q/.94,-t*.083,66.,smoke);
    c+=wheelFilm((q-vec2(1.38,-.27))/.56,t*.141,39.,cloud);
    c+=wheelFilm((q+vec2(1.46,.29))/.65,t*.119,46.,smoke);
    c+=vec3(.014,.067,.118)*smoke*cloud;
    c+=cinders(p,media,.12)*.3;
  }else{
    vec2 q=vec2(p.x,p.y+.34*p.x-.11*sin(media*.58));
    float slit=exp(-abs(q.y)*9.);
    c+=vec3(.5,.031,.003)*(.074+1.17*slit)*cloud+cinders(q,media,.48)*(.1+1.65*slit);
  }
  return mix(c,vec3(1.61,1.17,1.12),flash);
}
`
