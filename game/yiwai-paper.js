import {particleBank} from './particle-bank.js'
import {apron,perimeter,standPoint,terrace} from './layout.js'
import {yiwaiBeat,yiwaiPalette,yiwaiDelay,yiwaiFade} from './yiwai.js'

// Two offset ranks of cannons, the outer aisle and the tiers. The camera
// gives the order and extent of the plume, not the rig manifest.
export function yiwaiNozzles(){
  const sites=[]
  for(const [i,[x,z,nx,nz]] of perimeter(apron,24,.28).entries()){
    sites.push([x,apron.y+.18,z,nx,nz,(3*i+1)%7,0,i%3*.009])
  }
  for(const [rank,count] of [[1,24],[2,32],[3,36],[4,36]]){
    for(let i=0;i<count;i++){
      const angle=2*Math.PI*(i+.5*(rank%2))/count
      const row=rank>2?terrace(rank===3?10:36):null
      const p=rank===1?[56*Math.sin(angle),1.02,39*Math.cos(angle)]:
        standPoint(angle,row?row.r:-9,row?row.y+1.2:1.42)
      sites.push([...p,Math.sin(angle),Math.cos(angle),(i*3+rank)%7,rank,
        [.0,.018,.044,.19,.33][rank]+.016*(1+Math.sin(4*angle))])
    }
  }
  return sites
}

const uniforms=`
  ${yiwaiPalette}
  uniform vec4 yiTime,yiLight;
  uniform float fxOffset;
  uniform float pixel;
  attribute vec4 nozzle;   // world origin, delay
  attribute vec4 impulse;  // desired XZ travel, height gain, colour
  attribute vec4 seed;
  varying vec3 tint;
  const float period=${(yiwaiBeat*16).toFixed(7)};
  void hideVertex(){gl_Position=vec4(2.,2.,2.,1.);}
`
const paper=uniforms+`
  void main(){
    float age=yiTime.x+fxOffset-nozzle.w;
    if(age<0.){hideVertex();return;}
    float cycle=0.;
    #ifdef REFILL
      cycle=floor(age/period);
      if(nozzle.w+cycle*period>70.1){hideVertex();return;}
      age-=cycle*period;
    #endif
    float a=seed.x,b=seed.y,c=seed.z,d=seed.w;
    float direction=6.2831853*a+cycle*2.4;
    float sparkle=0.;
    float drag=1.38+.71*c;
    float fall=1.02+b*.75;
    float peak=impulse.z;
    float depth0=-(viewMatrix*vec4(nozzle.xyz,1.)).z;
    float scale=clamp(depth0/max(1.,pixel*projectionMatrix[1][1]*.5),.01,.24);
    float width=.04+.049*a+scale*.47;
    float loose=age;
    #ifdef REFILL
      fall=1.7+b*1.12;
      drag=1.98+c;
    #endif
    #ifdef TAPE
      // A strip follows its own head in time. On the way down the tail
      // gradually hangs beneath it and develops a tight helical curl.
      float u=.5-position.y;
      loose=max(0.,age-u*(.22+.49*b));
      width=.03+.039*c+.36*scale;
      drag=1.41+.46*d;
      fall=1.76+1.12*a;
    #endif
    float air=1.-exp(-drag*loose);
    float hang=max(0.,loose-.58*air);
    float y=nozzle.y+peak*air-fall*hang;
    float flight=smoothstep(.02,1.23,loose);
    float flutter=direction+loose*(2.4+3.71*d);
    float radius=.26+min(1.,loose*.26)*2.15;
    vec2 drift=vec2(.19,-.068)*loose+radius*vec2(sin(flutter*.54),cos(flutter*.41+direction));
    float wind=sin(loose*.63+nozzle.x*.031+nozzle.z*.018);
    drift+=vec2(wind,.43*wind)*min(3.,loose*.32);
    vec2 xz=nozzle.xz+impulse.xy*air*(.22+.78*flight)+drift*flight;
    #ifdef TAPE
      float twist=direction+u*(4.5+10.*c)+loose*(2.+1.75*d);
      float wave=(.11+.21*a)*air;
      xz+=wave*vec2(cos(twist),sin(twist))+.86*u*vec2(sin(flutter*.74),cos(direction))*air;
      y-=u*air*(.73+3.2*b+3.7*smoothstep(.25,2.76,age));
      y+=wave*sin(twist*.73);
    #endif
    float ground=step(abs(xz.x),45.)*step(abs(xz.y),26.)*3.62;
    float mask=smoothstep(0.,.66,y-ground);
    mask*=1.-smoothstep(71.,${yiwaiFade.toFixed(1)},yiTime.x);
    #ifdef REFILL
      mask*=1.-smoothstep(period-1.8,period-.2,age);
    #else
      mask*=1.-smoothstep(13.+d*5.,19.+d*6.,age);
    #endif
    vec3 p=vec3(xz.x,y,xz.y);
    float z=-(viewMatrix*vec4(p,1.)).z;
    mask*=smoothstep(2.2,13.,z);
    float roll=flutter*1.44+sin(2.*flutter);
    float turn=flutter*.96;
    vec3 X=vec3(cos(turn),0.,sin(turn));
    vec3 Y=vec3(-sin(turn)*sin(roll),cos(roll),cos(turn)*sin(roll));
    #ifdef TAPE
      vec3 eye=normalize(cameraPosition-p);
      X=normalize(vec3(eye.z,.04,-eye.x));
      p+=X*position.x*width*mask*(.36+.64*abs(sin(twist)));
      sparkle=.35*pow(abs(cos(twist)),8.);
    #else
      p+=(X*position.x*width+Y*position.y*width*(1.2+1.52*c))*mask;
      sparkle=pow(abs(sin(roll)*cos(turn)),9.);
    #endif
    vec3 base=festival(impulse.w+floor(cycle*1.5));
    if(d>.87)base=mix(base,vec3(1.,.86,.48),.82);
    float glint=.5+.5*cos(flutter*1.4);
    tint=(base*(.17+glint*.51+sparkle)+vec3(.78,.57,.46)*sparkle)
        *(.68+.28*yiTime.z+.3*yiLight.y)*(.36+.64*mask);
    #ifdef TAPE
      tint*=.61+.52*glint;
    #endif
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }
`

// Finite star sprays from the apron only. Each trail
// segment is a displaced point on a gravity arc, not a view-aligned texture.
const sparks=uniforms+`
  void main(){
    float age=yiTime.x-nozzle.w;
    float life=.75+.95*seed.x;
    if(age<0.||age>life){hideVertex();return;}
    float tail=.5-position.y;
    float t=max(0.,age-tail*(.049+.103*seed.w));
    float drag=1.18;
    float velocity=exp(-t*drag);
    float travel=(1.-velocity)/drag;
    vec3 initial=vec3(impulse.x,impulse.z,impulse.y);
    vec3 p=nozzle.xyz+initial*travel;
    p.y-=5.75*t*t;
    vec4 mv=viewMatrix*vec4(p,1.);
    // Perpendicular to the projected trajectory, including at the apex.
    vec3 tangent=mat3(viewMatrix)*(initial*velocity-vec3(0.,11.5*t,0.));
    vec2 along=tangent.xy-tangent.z*mv.xy/min(-.1,mv.z);
    vec2 side=vec2(-along.y,along.x)/max(.01,length(along));
    float px=max(0.,-mv.z)/max(1.,pixel*projectionMatrix[1][1]*.5);
    float w=min(.2,.026+1.04*px)*(.26+.74*(1.-tail));
    mv.xy+=position.x*w*side;
    float gain=(1.-smoothstep(.46*life,life,age))*smoothstep(0.,.21,p.y-nozzle.y);
    float heat=(1.-tail)*(1.-smoothstep(.06,life,age));
    tint=mix(vec3(1.,.25,.034),vec3(1.,.92,.67),heat)*gain*
      (.11+2.16*pow(1.-tail,2.))*(1.2+pow(abs(sin(52.*age+seed.y*7.)),5.)*4.);
    gl_Position=projectionMatrix*mv;
  }
`

// The cloud starts narrow, loses pressure, then drifts apart in the air.
const mist=uniforms+`
  varying vec3 vapour;
  void main(){
    float age=yiTime.x+fxOffset-nozzle.w;
    if(age<0.){hideVertex();return;}
    float cycle=0.;
    #ifdef REFILL
      cycle=floor(age/period);
      if(nozzle.w+cycle*period>65.){hideVertex();return;}
      age-=cycle*period;
    #endif
    float life=6.+5.*seed.z;
    if(age>life){hideVertex();return;}
    // Fast, narrow jet at release, then residual smoke carried by wind.
    float blast=0.;
    #ifndef REFILL
      blast=1.-smoothstep(.06,.58,nozzle.w);
    #endif
    float k=1.-exp(-age*(1.72+blast*2.54));
    vec3 p=nozzle.xyz;
    p.xz+=impulse.xy*k+vec2(.33*age,.41*sin(age+seed.w*7.))*k;
    p.y+=impulse.z*k+.51*age;
    // The repeat jets lose pressure and shear out across the aisles. A
    // single wind field moves all the puffs in a column together.
    float aisle=smoothstep(1.02,1.35,length(nozzle.xz/vec2(46.,26.)));
    #ifdef REFILL
      float drift=1.-exp(-.52*age);
      float phase=yiCue.x*.19+dot(nozzle.xz,vec2(.052,.027));
      vec2 wind=vec2(2.7+sin(phase)*2.2,1.9*cos(phase-.4*age));
      p.xz+=wind*drift*(.42+age*.19);
      p.y-=k*(1.-aisle)*impulse.z*.31;
    #endif
    vec4 mv=viewMatrix*vec4(p,1.);
    float radius=.51+k*(1.36+2.61*seed.y)+.87*age;
    #ifdef REFILL
      radius*=1.+.27*aisle*k;
    #endif
    mv.xy+=position.xy*radius*vec2(1.,1.64);
    float density=smoothstep(0.,.13-.091*blast,age)*(1.-smoothstep(.61,life,age));
    density*=.84+blast*1.22*(1.-smoothstep(.39,1.02,age));
    density*=smoothstep(5.,26.,-mv.z)*(.078+.098*seed.y);
    #ifdef REFILL
      float pulse=.5+.5*cos(yiCue.x*1.570796-atan(nozzle.x,nozzle.z)*4.);
      float fog=mix(.77,.53,smoothstep(10.,50.,yiTime.x));
      // Keep the band across the lower LED readable even at the rail.
      density*=fog*mix(.31,1.21,aisle)*(.81+.49*pulse*pulse+.35*yiTime.z);
      density*=1.-smoothstep(66.,75.,yiTime.x);
    #else
      density*=mix(.73,1.13,aisle);
    #endif
    tint=festival(impulse.w+floor(cycle*1.5))*density;
    #ifdef REFILL
      tint=mix(tint,vec3(1.,.81,.57)*density,.15+.16*pulse);
    #endif
    vapour=vec3(position.xy,age+seed.w*7.);
    gl_Position=projectionMatrix*mv;
  }
`
const mistFragment=`
  uniform sampler2D mist;
  varying vec3 tint,vapour;
  void main(){
    vec2 q=vapour.xy;
    float n=texture2D(mist,q*.68+vec2(vapour.z*.08,-vapour.z*.114)).r;
    float n2=texture2D(mist,q*1.36+vec2(vapour.z*.14,.1)).r;
    float a=pow(max(0.,1.-4.*dot(q,q)),2.2)*n*(.32+1.42*n2);
    gl_FragColor=vec4(tint*a,1.);
  }
`
const solid='varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}'

export function yiwaiEffects(group,u){
  let state=3219433
  const random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)
  const sites=yiwaiNozzles()
  function bank(mode,refill=false){
    const tape=mode==='tape',cloud=mode==='mist',star=mode==='sparks',glow=cloud||star
    const origins=[],force=[],seeds=[]
    for(const [x,y,z,nx,nz,col,rank,delay] of sites){
      if(star&&rank!==0)continue
      // Paper continues to fall behind the fixed seats. Do not run a
      // second bank of coloured mist over the audience.
      if(refill&&cloud&&rank>2)continue
      if(tape&&rank>0&&Math.abs(Math.sin(2*x+z))>.53)continue
      const count=cloud?(refill?12:14):star?96:tape?(rank>2?6:12):
        refill?(rank>2?144:560):rank>2?203:528
      const high=rank===0||rank===1
      for(let j=0;j<count;j++){
        let start=delay,along,away,peak
        if(star){
          const round=Math.floor(j/48)
          start+=yiwaiDelay+round*yiwaiBeat*2+random()**2*.23
          const fan=((j%3)-1)*(.29+.12*round)+(random()-.5)*.16
          const speed=15+random()*(round?16:13)
          peak=speed*Math.cos(fan)
          along=speed*Math.sin(fan)
          away=-.7+random()*1.2
        }else{
          const h=random()
          if(refill){
            // Successive 4-beat banks, alternating the flanks and the front.
            const bank=(j%4),accent=(col+rank)%4===bank
            start+=yiwaiDelay+4*yiwaiBeat*(1+bank)+.024*(col%3)+random()**1.8*(accent?.61:2.58)
          }else{
            const delayWindow=cloud?(j<5?.085:2.84):tape?.65:3.22
            start+=random()**2*delayWindow
          }
          peak=refill?6+h*13:high?11+h*15:8+13*h
          if(tape)peak=high?25+15*h:12+12*h
          if(cloud)peak=2+h*(refill?10:14)
          if(rank>=3)peak=Math.min(38.6-y,peak)
          along=(random()-.5)*(cloud?3.6:tape?18:6+9*h)
          away=rank===0?random()*9+1.5:rank===1?random()*12-4:(random()-.3)*17
          if(cloud)away*=.37
        }
        const colour=col+(!cloud&&random()<.15?1+Math.floor(random()*6):0)
        origins.push(x,y,z,start)
        force.push(nx*away+nz*along,nz*away-nx*along,peak,colour)
        seeds.push(random(),random(),random(),random())
      }
    }
    const defines={}
    if(refill)defines.REFILL=1
    if(tape)defines.TAPE=1
    particleBank(group,u,{name:'YiWai '+mode+(refill?' sustain':''),type:mode,refill,glow,defines,
      segments:tape?36:star?5:1,vertexShader:cloud?mist:star?sparks:paper,fragmentShader:cloud?mistFragment:solid,
      start:refill?yiwaiBeat*4+yiwaiDelay:star?yiwaiDelay:0,stop:refill?yiwaiFade:star?4:cloud?14.4:29},
      origins,force,seeds)
  }
  bank('paper')
  bank('tape')
  bank('mist')
  bank('sparks')
  bank('paper',true)
  bank('mist',true)
}
