// The background is generated in physical wall coordinates, so the seam
// between the 5 m leaf and the 14.1 m ribbon never restarts an animation.
export const athenaFilm=`
uniform vec2 athenaPalm;
vec3 athenaPicture(vec2 p){
  float s=media,beat=athenaBeat.y,edge=athenaBeat.z;
  float silver=athenaSky.y,cloud=athenaSky.z,hush=athenaSky.w;
  float ocean=athenaCut.x,gold=athenaCut.y,glitch=athenaCut.z,live=athenaCut.w;
  if(live<.001)return vec3(0.);
  vec2 uv=p+vec2(.0,.043);
  float r=max(length(uv),.004);
  float phi=atan(uv.y,uv.x+.0001);
  float ash=texture2D(mist,p*vec2(.47,.84)+vec2(-.06*s,.02*s)).r;
  float vapor=texture2D(mist,vec2(phi*.42,r-.24*s)).r;
  float grit=texture2D(mist,p*2.+vec2(-.05*s,.07*s)).r;
  float blink=liveCue.w;
  vec3 sky=vec3(.002,.003,.006);
  if((s>38.9&&s<41.2)||silver>.001){
    // Silver fibres recoil, then race outwards in parallax.
    vec3 thread=vec3(0.);
    for(int i=0;i<3;i++){
      float k=float(i);
      float a=phi*mix(39.,74.,k*.5)+3.8*log(r+.08)+k*26.+ash*3.15+vapor*2.61;
      float f=hashCell(vec2(floor(a),k));
      float line=1.-smoothstep(.023,.18,abs(fract(a+.045*grit)-.5));
      float head=fract(log(r+.08)*(.65+.59*f)-s*(.66+.39*f)+f*34.);
      float tail=pow(head,5.)*(.17+.83*f);
      thread+=vec3(.84,.91,1.)*line*tail*(1.19+1.6*edge);
    }
    float burst=smoothstep(40.36,41.15,s);
    sky+=thread*(.22+.78*burst)+burst*vec3(.87,.49,.59)*(.035+.19*vapor+.23*ash+beat*.13);
    sky+=burst*vec3(1.,.78,.85)*(.11+.12*sin(s*4.))/(.17+r);
  }else if(s>41.){
    // A tunnel of extruded scarlet tiles and an inward-facing pair of gates.
    vec2 a=abs(p);
    float d=max(.055,max(.75*a.x,a.y));
    float side=step(a.y,.75*a.x);
    float wall=mix(p.x,p.y,side)/d;
    float travel=log(d)*3.64-s*2.34-.14*beat;
    vec2 grid=vec2(4.7*wall+side*5.,travel);
    vec2 cell=fract(grid);
    float h=hashCell(floor(grid));
    float bevel=min(min(cell.x,1.-cell.x),min(cell.y,1.-cell.y));
    float line=1.-smoothstep(.012,.051,bevel);
    float face=smoothstep(.011,.084,bevel)*(.12+.88*step(.34,h));
    float door=1.-smoothstep(.007,.028,abs(a.x-.5-.49*a.y));
    float corona=exp(-r*3.38)*(.25+.74*ash+vapor*vapor+.28*beat);
    float fire=smoothstep(.24,.89,.37*vapor+.65*grit+.71*corona);
    vec3 lamp=vec3(1.,.142,.018);
    sky=vec3(.067,.001,.002)+vec3(.97,.014,.008)*(face*h*h*(.29+.56*ash)+fire*.55);
    sky+=lamp*(line*h*face*.55+door*(.34+.52*edge)+fire*fire*.65);
    sky+=vec3(1.,.54,.17)*pow(h,11.)*(.27+fire)*face;
    sky+=vec3(1.,.245,.056)*corona*1.31+vec3(1.,.77,.44)*corona*corona;
    // Dark facets stay red between the glowing seams.
    float emboss=step(.078,bevel)*(.19+.81*h*h);
    float tunnel=smoothstep(.098,.73,r);
    sky*=mix(vec3(.83,.51,.49),vec3(.43,.092,.28),tunnel);
    sky+=vec3(.88,.018,.012)*emboss*tunnel*(.59+.23*beat);
    sky+=vec3(1.,.19,.037)*step(.82,h)*(1.-smoothstep(.01,.064,bevel))*(.36+.74*edge);
    float coronaRing=exp(-abs(r-.45-.027*sin(6.*phi+s*3.))*46.);
    float arc=smoothstep(203.,205.57,s)*(1.-smoothstep(208.,209.77,s));
    sky+=lamp*coronaRing*arc*(1.27+1.65*vapor)+vec3(.71,.04,.002)*arc*exp(-abs(r-.45)*8.)*grit;
    if(ocean+gold+cloud<.001){
      float noise=pow(grit,3.)+ash*.33;
      sky+=vec3(.91,.064,.004)*noise*(fire+.66*corona)*(.36+beat);
    }
    if(cloud+ocean>.001){
      vec2 eye=vec2(abs(p.x)-.263,p.y-.214);
      eye.y-=.54*eye.x;
      eye.y+=.67*eye.x*eye.x;
      eye.y-=.014*(grit-.5)+.039*(ash-.5);
      float socket=length(eye*vec2(8.2,28.));
      float eyes=exp(-socket*1.67)+.71*(1.-smoothstep(.64,1.02,socket));
      eyes+=exp(-length(eye*vec2(64.,13.))*2.1);
      float pupil=exp(-length(eye*vec2(18.,27.))*2.1);
      float light=abs(p.y-.13*sin(p.x*6.+s*.76)-.58*(ash-.5)-.15*(grit-.5));
      float bolt=exp(-light*145.)*(.11+.86*edge);
      float swell=pow(clamp(ash+.31*vapor-.22*abs(p.x),0.,1.),3.)+.37*corona;
      vec3 storm=mix(vec3(.071,.26,.65),vec3(.019,.59,.91),ocean)*swell;
      storm+=vec3(.8,.94,1.)*(bolt+swell*swell*.58+pow(vapor,8.)*.51);
      storm+=vec3(1.,.036,.01)*eyes*3.8*cloud*smoothstep(110.1,113.2,s);
      storm+=vec3(1.,.7,.18)*pupil*4.8*cloud*smoothstep(110.1,113.2,s);
      float vortex=sin(3.*phi-8.*r+1.7*s+1.66*grit);
      vec3 water=vec3(.009,.042,.105)*(.23+grit)+vec3(.012,.37,.71)*swell*(.4+.53*vortex);
      water+=vec3(.16,.87,1.)*pow(max(0.,vortex),9.)*grit*exp(-r*1.3);
      storm*=.28+.94*smoothstep(.13,.64,abs(p.x)+.12-p.y);
      sky=mix(sky,mix(storm,water,ocean),max(cloud,ocean));
    }
    if(gold>.001){
      float ridge=p.y-.19-.073*ash;
      float glint=pow(.5+.5*sin(p.y*64.+grit*16.+s*2.),5.);
      vec3 field=vec3(1.,.33,.085)*(.31+glint*grit+.55*ash);
      field+=vec3(1.,.71,.36)*(exp(-abs(ridge)*12.)+smoothstep(.02,.2,ridge));
      float land=smoothstep(191.6,192.61,s);
      vec2 stem=vec2(p.x*122.+17.*p.y+sin(6.*p.y+s*3.)*2.,p.y*7.);
      float wind=hashCell(floor(stem));
      float grain=exp(-abs(fract(stem.x+wind*.11)-.5)*12.)*step(.21,wind);
      float wheat=grain*(1.-smoothstep(-.08,-.01,p.y-.12-.066*grit));
      vec3 meadow=mix(vec3(.19,.025,.009),vec3(.74,.23,.029),ash);
      meadow+=vec3(1.,.63,.19)*wheat*(.66+.44*grit);
      float hills=p.y-.132-.041*ash-.037*sin(p.x*3.8);
      meadow=mix(meadow,vec3(.084,.027,.039),smoothstep(-.013,.0,hills));
      meadow=mix(meadow,vec3(.77,.51,.27)+vec3(.18,.27,.48)*ash,smoothstep(.028,.062,hills));
      sky=mix(sky,mix(field,meadow,land),gold);
    }
    if(glitch>.001){
      float index=floor((p.x+.23*max(0.,-p.y-.23)*sign(p.x))*49.);
      float key=hashCell(vec2(index,floor(s*8.)));
      float cut=step(.36+(.18+.12*sin(s*4.))*grit,abs(p.x)+.45*abs(p.y));
      vec3 bars=.51+.48*cos(vec3(.3,2.4,4.5)+index*4.1);
      float stripe=smoothstep(.35,.51,abs(fract(49.*p.x)-.5));
      vec3 scan=bars*(.16+1.34*stripe)*pow(key,2.);
      scan+=.41*step(.96,fract(p.y*21.+s))*(.11+.55*key);
      sky=mix(sky,scan,cut*glitch);
    }
    float shard=smoothstep(146.86,147.67,s)*(1.-smoothstep(149.06,150.41,s));
    if(shard>0.){
      // Break the image into angled facets moving away from the impact.
      vec3 debris=vec3(.035,.006,.017);
      for(int i=0;i<2;i++){
        float layer=float(i);
        vec2 q=mat2(.89,.45,-.45,.89)*p;
        q=q*(1.-.47*layer)+layer*vec2(p.y,-p.x);
        q=q*(19.+layer*14.)/(1.+(s-147.65)*(.27+.31*layer));
        vec2 tile=floor(q);
        float seed=hashCell(tile+layer);
        vec2 face=fract(q);
        float slope=face.x+mix(face.y,1.-face.y,step(.45,seed))-.39-.98*seed;
        float edgeDist=min(min(face.x,1.-face.x),min(face.y,1.-face.y));
        float facet=hashCell(tile+step(.0,slope)*19.);
        float glint=exp(-min(abs(slope),edgeDist)*59.);
        float glass=step(.07+.23*layer,facet);
        vec3 tint=mix(vec3(.34,.025,.031),vec3(1.,.72,.77),seed);
        vec3 shardLight=tint*(.093+facet*facet*1.17+glint*.71)*(.36+grit+.54*ash);
        debris=mix(debris,shardLight,glass);
      }
      sky=mix(sky,debris,shard);
    }
    float late=smoothstep(166.1,166.84,s)*(1.-smoothstep(185.9,186.8,s));
    float portal=max(late,smoothstep(122.,126.,s)*(1.-smoothstep(146.,147.,s)));
    float lineGate=abs(abs(p.x)-.5-.65*abs(p.y));
    vec3 gate=vec3(.063,.001,.006)+vec3(.86,.014,.009)*exp(-lineGate*9.)*grit;
    gate+=vec3(1.,.22,.12)*exp(-lineGate*131.)*(1.4+beat);
    sky=mix(sky,gate,portal*smoothstep(.25,.64,abs(p.x))*.85);
    sky=mix(sky,vec3(.016,.043,.075)*corona*(.25+vapor),hush);
  }
  vec2 mapUV=p*vec2(.5,1.)+.5;
  if(glitch>.001){
    float scan=hashCell(vec2(floor(p.y*63.),floor(s*17.)));
    mapUV.x+=(scan-.5)*.172*step(.71,scan)*glitch;
  }
  vec4 robot=texture2D(handMap,clamp(mapUV,.001,.999));
  float body=smoothstep(20.98,21.6,s)*step(abs(p.x),.999)*(1.-smoothstep(38.94,39.21,s)+smoothstep(41.62,43.47,s));
  vec3 surface=robot.rgb*mix(vec3(1.,1.,1.),vec3(1.,.59,.61),liveCue.x);
  vec3 result=sky*(1.-body*robot.a)+surface*body;
  float discharge=smoothstep(163.26,163.59,s)*(1.-smoothstep(165.44,167.5,s));
  if(discharge>.001){
    float d=abs(p.y-.163*(ash-.5)-.13*(grit-.5)-sin(p.x*8.+s*3.)*.052);
    float layer=abs(abs(p.y-.052*sin(p.x*5.+s*3.))-.28-.31*(grit-.5)-.18*(ash-.5));
    float bolt=exp(-d*112.)+exp(-layer*98.);
    result=mix(result,result*.45+vec3(.36,.003,.008)*grit,discharge*(1.-robot.a));
    result+=discharge*(vec3(1.,.006,.024)*(.23+grit)*exp(-layer*11.)+
      vec3(1.,.26,.3)*(1.67*bolt+.51*exp(-d*16.)))*(.58+.93*edge+.42*beat);
  }
  float halo=smoothstep(215.15,215.83,s)*(1.-smoothstep(218.04,218.81,s));
  if(halo>.001){
    vec2 v=p-athenaPalm-vec2(0.,.115+.012*sin(s*6.));
    v.y+=.18*v.x;
    float torus=length(v*vec2(1.,1.98))-.184*halo;
    float rip=torus+.026*(grit-.48)+.008*sin(7.*atan(v.y,v.x+.0001)+s*3.);
    float fire=exp(-abs(rip)*78.)+exp(-abs(torus)*118.);
    float core=exp(-length(v*vec2(1.,1.42))*8.);
    result+=halo*(vec3(1.,.061,.009)*(core+exp(-abs(torus)*14.))+
      vec3(1.,.41,.3)*(fire*.89+core*grit*(.9+.28*beat)));
  }
  return live*(result*(.92+.17*beat)+vec3(.15,.14,.13)*blink);
}`
