// Grilles are laid out in physical bays so the four corners and the lower
// leaves keep the same pitch. Filter fine rods at distance to avoid moiré.
export const cageFilm=`
  #if defined(RIBBON) || defined(FLIP)
    float ironLine(float d,float w,float aa){
      return (1.-smoothstep(max(0.,w-aa*.5),w+aa*.5,d))*min(1.,1.66*w/max(.001,aa));
    }
    float bone(vec2 q,vec2 a,vec2 b){
      vec2 dp=q-a,axis=b-a;
      return length(dp-axis*clamp(dot(dp,axis)/max(dot(axis,axis),.00001),0.,1.));
    }
    float captive(vec2 g,float seed,float aa){
      float slump=smoothstep(.21,.71,seed);
      float sway=sin(media*.73+seed*51.);
      float tilt=sin(seed*117.)*.63;
      vec2 q=vec2(g.x-.5,g.y*1.21);
      q.x+=.16*tilt;
      q.x*=mix(-1.,1.,step(.5,fract(seed*17.)));
      q.x*=1.11+.39*fract(seed*6.);
      vec2 pelvis=vec2(-.06,.53-.36*slump);
      vec2 neck=pelvis+vec2(.18*slump+.048*sway+.12*tilt,.39-.15*slump);
      vec2 head=neck+vec2(.05*slump,.107+.018*sway);
      float shadow=length((q-head)*vec2(1.21,.96))-.087;
      shadow=min(shadow,bone(q,neck,pelvis)-.094);
      float stretch=.5+.5*sin(seed*41.+.39*media);
      vec2 elbow=neck+vec2(.14,-.15+.17*stretch);
      vec2 wrist=mix(elbow+vec2(.057,-.154),vec2(.37,.88+.1*sway),stretch);
      shadow=min(shadow,min(bone(q,neck,elbow),bone(q,elbow,wrist))-.038);
      elbow=neck+vec2(-.16,-.17+.32*tilt);
      wrist=mix(elbow+vec2(.06,-.16),vec2(-.38,.77),.5+tilt*.7);
      shadow=min(shadow,min(bone(q,neck,elbow),bone(q,elbow,wrist))-.033);
      vec2 knee=vec2(.026+.17*slump,.29+.09*tilt);
      shadow=min(shadow,min(bone(q,pelvis,knee),bone(q,knee,vec2(.05+.21*slump,.057)))-.055);
      knee=vec2(-.105-.06*tilt,.31-.19*slump);
      shadow=min(shadow,min(bone(q,pelvis,knee),bone(q,knee,vec2(-.115-.09*slump,.058)))-.055);
      return 1.-smoothstep(-.017,.009+aa*.4,shadow);
    }
    vec3 cageWall(vec2 uv,float side){
      if(cageState.x<.001)return vec3(0.);
      float width=mix(32.,16.,side);
      float x=uv.x-.5;
      #ifdef RIBBON
        float y=uv.y,rows=6.;
      #else
        float y=uv.y*.4-.4,rows=2.;
      #endif
      vec2 p=uv*vec2(width,rows);
      vec2 cell=floor(p),g=fract(p);
      vec2 aa=max(fwidth(p),vec2(.002));
      float seed=hashCell(cell+vec2(17.*side,31.+4.*rows));
      float col=cell.x+.5-width*.5;
      float arm=abs(col);
      float hole=cageState.y;
      float blast=media-246.68;
      float wave=blast-.049*arm-.1*seed;
      float collapse=smoothstep(-.04,.072,wave);
      float depth=texture2D(mist,uv*vec2(1.38,.71)+vec2(-.026*media,.011*media)).r;
      float smoke=texture2D(mist,uv*vec2(4.2,1.31)+vec2(-.021*media,-.041*media)).r;
      float grey=.67*depth+.33*smoke;
      float shade=smoothstep(-.41,.28,x+.21*(grey-.5)-.09*cos(.22*media));
      #ifdef FLIP
        shade=mix(shade,1.-shade,.68);
      #endif
      float flood=.007+shade*shade*(.57+.37*grey+.11*cageBeat.y)+.084*grey*grey;
      float shadow=abs(abs(x+.024*sin(media*.87))-.57*smoothstep(20.27,24.62,media));
      flood*=1.-.92*(1.-smoothstep(.025,.162,shadow))*smoothstep(19.9,20.58,media);
      float track=exp(-abs(abs(x)-.54*fract((media-25.)*.057))*19.);
      flood*=1.-.42*track;
      float ember=(.18+.74*grey)*liveCue.x;
      vec3 light=mix(vec3(.87,.9,.94),vec3(1.,.85,.79),shade)*flood;
      light=mix(light,vec3(1.12,.15,.086)*flood,.42*ember);
      // One dark silhouette per cell, with varying stance and arm height.
      float silhouette=captive(g,seed,aa.x);
      vec2 edge=min(g,1.-g);
      float rods=ironLine(abs(fract(p.x*5.+.5)-.5),.083,aa.x*5.);
      float stile=ironLine(edge.x,.041,aa.x);
      float rail=ironLine(edge.y,.049,aa.y);
      float bar=max(max(stile,rail),rods);
      float contact=exp(-edge.y*19.)+.7*exp(-edge.x*16.);
      float glow=pow(.5+.5*cos(p.x*1.63+media*.83),6.);
      float shine=ironLine(abs(fract(p.x*5.+.418)-.5),.033,aa.x*5.);
      float rim=ironLine(abs(g.y-.941),.014,aa.y);
      float bolt=ironLine(length(edge-vec2(.048,.05)),.027,aa.x);
      vec3 iron=vec3(.007,.006,.011)+vec3(.082,.073,.077)*(.27+seed)*glow;
      vec3 cages=mix(light,iron,.97*silhouette)*(1.-.48*contact);
      cages=mix(cages,iron,bar);
      cages+=vec3(.52,.59,.64)*(shine*.19+rim*.56+bolt*.91)*(.058+glow+.21*shade);
      cages+=vec3(1.,.036,.009)*bar*ember*(.043+.16*glow);
      float sparks=exp(-abs(wave)*17.)*step(-.15,blast);
      cages+=vec3(1.43,.24,.053)*sparks*(.41+bar);
      vec3 behind=vec3(.98,.92,.83)*(.011+.7*shade+.88*grey*grey+.23*(1.-y));
      behind*=1.-.77*smoothstep(.62,1.,y)*(1.-.83*shade);
      behind+=vec3(1.,.025,.002)*(.53+.38*smoke)*cageState.z*exp(-x*x*59.);
      behind=mix(behind,vec3(.075,.042,.056)+vec3(1.04,.26,.095)*pow(grey,2.)+
        vec3(.83,.85,.94)*smoke,collapse);
      behind+=vec3(1.32,1.07,.71)*cageState.w;
      float missing=collapse;
      #ifdef RIBBON
        float opening=mix(8.3,6.15,side)-max(0.,3.-cell.y)*1.17;
        float notch=smoothstep(arm-.45,arm+.16,opening*hole);
        float sill=step(abs(col-.5),mix(4.,2.5,side)-.54*cell.y)*step(cell.y,2.)*step(.5,hole);
        sill*=1.-smoothstep(245.27,245.73,media-.11*seed);
        missing=max(missing,notch*(1.-sill));
        if(cageState.z>.001){
          vec2 handUV=vec2(.5+x*mix(64.,32.,side)/38.,y);
          vec4 hand=texture2D(handMap,clamp(handUV,.001,.999));
          float mask=step(abs(handUV.x-.5),.499)*cageState.z;
          float penumbra=texture2D(handMap,clamp(handUV+vec2(.014,.047),.001,.999)).a;
          behind*=1.-.59*penumbra*mask;
          // The far wrist sits behind the remaining staircase, while the
          // fingertips hang down the front of the centre row.
          vec3 base=mix(cages,behind,missing);
          float reach=mix(.11,1.,smoothstep(.18,.36,y));
          base*=1.-.53*penumbra*mask*sill;
          base+=vec3(1.14,.041,.006)*sill*bar*mask*(.14+.32*smoke);
          base+=vec3(.39,.011,.001)*mask*sill*exp(-abs(y-.48)*10.);
          float echo=(1.-hole)*(.65-.51*bar);
          return mix(base,hand.rgb*vec3(1.28,1.11,1.07),hand.a*mask*max(echo,max(missing,sill*reach)))*cageState.x;
        }
      #endif
      return mix(cages,behind,missing)*cageState.x;
    }
  #endif
  #ifdef SIDE
    vec3 chainCurtain(vec2 uv,float fog){
      vec3 c=vec3(.034,.009,.012)*(.24+fog);
      float heat=liveCue.x;
      vec2 q=(uv-.5)*vec2(.607,1.);
      float aa=9.*length(fwidth(q));
      for(int j=0;j<2;j++){
        float signX=float(j)*2.-1.;
        float x=q.x*signX-.23+.29*q.y+.04*sin(3.3*q.y+media*.47);
        float y=(q.y+.03*signX)*8.+media*.42*signX;
        float flip=mod(floor(y),2.);
        vec2 p=vec2(8.*x*(1.17+flip*1.65),fract(y)-.5);
        float d=length(vec2(p.x,max(0.,abs(p.y)-.24)))-.244;
        float band=1.-smoothstep(.061,.083+aa,abs(d));
        vec3 tint=mix(vec3(.54,.65,.8),vec3(1.,.075,.023),heat);
        float rim=pow(.5+.5*cos(p.x*8.+y*1.4-media*.91),3.);
        c+=tint*band*(.077+rim*.79+.46*cageBeat.y);
        c+=tint*exp(-abs(x)*17.)*(.037+.34*cageBeat.z);
      }
      return c+vec3(.21,.018,.009)*fog*heat;
    }
  #endif
`
