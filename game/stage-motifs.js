import * as T from './lib/three.module.min.js'
import {restoreFrontLight} from './scrim.js'

// Separate surface projection from screen imagery. These world-space
// coordinates also apply on the moving insert and the hinged deck leaves.
export const surfaceMotif=`
  uniform vec4 showCart,showBeat,showMix,showDeck,seatRun,showSong;
  uniform vec3 showTint;
  float ink(float x,float w){return 1.-smoothstep(w,w+max(.045,fwidth(x)),abs(x));}
  vec3 footLight(vec2 p,float id,float s,float fog){
    float gain=showDeck.x;
    if(gain<.001)return vec3(0.);
    float a=atan(p.y,p.x+.001),d=length(p);
    float g=0.,spark=showBeat.x+.6*showBeat.y,hit=showMix.y;
    float arc=.5+.5*sin(a*5.+d*.53-s*1.26);
    float wave=exp(-abs(d-seatRun.z*18.4)*.91);
    vec3 color=showTint;
    if(id==0.&&s>=280.){
      vec2 cell=floor(p*.58);
      float chase=pow(.5+.5*cos(dot(cell,vec2(.84,1.28))-s*6.4),7.);
      g=(.31+.32*spark)*chase*(1.-smoothstep(.34,.45,length(fract(p*.58)-.5)));
    }else if(id==0.||id==6.){
      vec2 vines=p*.35;
      float thicket=sin(vines.x+sin(vines.y+s*.28)*1.3)*cos(vines.y+.73*sin(vines.x-s*.45));
      g=.18*smoothstep(.54,.89,thicket)*(.56+fog);
      if(id==0.){
        vec2 eye=vec2((abs(p.x)-8.)*.17,(p.y+.43*(abs(p.x)-8.))*.42);
        float blink=smoothstep(.1,.8,cos(s*.64));
        float pupil=ink(eye.x,.1);
        g+=blink*(1.-pupil)*ink(length(eye)-.68,.087);
      }
    }else if(id==10.){
      color=vec3(1.,.42,.036);
      vec2 delta=showCart.xy-showCart.zw;
      float along=clamp(dot(p-showCart.zw,delta)/max(.01,dot(delta,delta)),0.,1.);
      vec2 cell=floor(p/2.4+.5)*2.4;
      float gap=length(cell-mix(showCart.zw,showCart.xy,along));
      float inset=length(p-cell);
      float tile=1.-smoothstep(.64,1.23,inset);
      g=tile*exp(-.13*gap*gap)*(.39+1.27*along+.33*spark);
      g+=.16*exp(-.029*dot(p-showCart.xy,p-showCart.xy));
    }else if(id==12.){
      float v=d*1.14-.76*s;
      float c=cos(8.*a)*d*.33;
      vec2 uv=vec2(fract(v)-.5,c);
      float link=length(uv*vec2(1.83,2.71));
      float next=length(vec2(fract(v+.5)-.5,c)*vec2(1.86,5.22));
      float chain=max(ink(link-.72,.078),ink(next-.74,.085));
      g=chain*smoothstep(1.,3.,d)*(1.-smoothstep(194.9,196.3,s))*(.31+.34*spark);
      g+=wave*step(195.9,s)*(.46+.66*spark);
      color=mix(vec3(.45,.67,1.),showTint,smoothstep(184.,195.9,s));
    }else if(id==15.){
      vec2 uv=abs(fract(p/3.)-.5);
      float line=ink(max(uv.x,uv.y)-.46,.008);
      float bank=pow(.5+.5*cos(s*2.4+dot(floor(p/3.),vec2(.73,-.78))),7.);
      g=line*(.23+bank)*(.64+spark)+wave*.37;
    }else if(id==8.||id==9.||id==22.||id==34.){
      float ripple=sin(p.x*.68-s)+sin(p.y*1.1+fog*3.+s*.78)+sin(dot(p,vec2(.4,.65))+s*.45);
      g=.28*pow(max(0.,1.-abs(ripple)),6.)*(.51+showBeat.w);
      g+=.13*pow(arc,6.)+.36*wave;
    }else if(id==17.&&s>122.){
      float facet=abs(fract(a*1.91)-.5);
      g=ink(fract(d*.114+facet*.29-s*.16)-.49,.018)*(.09+.17*spark)+wave*.59;
    }else if(id==21.){
      float frost=abs(sin(a*3.+.27*sin(d*1.5)));
      g=.28*ink(frost,.033)*(.31+fog)*exp(-.08*d)+wave*.43;
    }else if(id==25.||id==26.){
      float key=abs(fract(p.x*.95)-.5);
      float run=cos(floor(p.x*.95)*.56+s*1.44);
      g=ink(key-.33,.082)*smoothstep(.51,.95,run)*.18*exp(-abs(p.y)*.13);
    }else if(id==30.||id==33.||id==32.&&s>906.){
      g=exp(-d*d*.127)*.56*(1.-showSong.y);
    }else if(id==37.){
      float stepLight=pow(.5+.5*cos(p.x*.96),6.)*exp(-.8*abs(abs(p.y)-12.));
      g=.56*stepLight+.18*ink(d-9.-2.72*arc,.15)*fog;
    }else{
      float steps=pow(.5+.5*cos((4.+mod(id,6.))*a+.24*d-s*.96),6.);
      g=steps*(.09+.18*spark)+wave*.39;
    }
    return color*gain*(g+.18*hit*arc)*(.68+.51*fog);
  }
`

// Fill light in a few banks only. The existing five-head rig remains the
// main source. Never add line lasers to the moving chariot.
const groups={fox:1,matrix:2,crown:3,jungle:4,rain:5,wings:6,chains:7,forge:8,candles:9,
  sunset:10,snow:11,gold:12,portrait:13,fire:14,cosmos:15,fade:16,ocean:17,palace:18,
  lantern:19,solo:20,keys:21,split:22,echo:23,tide:24,embers:25,lagoon:26,silk:27,wind:28,heart:29,bow:30,request:31}
const shader=`
  uniform vec4 motifCue,showBeat,showMix,showDrive,showSong,showSubject,showDeck,seatRun;
  uniform vec3 showTint;
  uniform float media,insertY,level,fxOffset;
  varying vec2 uvM;
  varying float along;
  varying vec3 world,light;
  void main(){
    float i=float(gl_InstanceID),index=mod(i,20.),side=step(20.,i)*2.-1.;
    float x=(index-9.5)/9.5,k=uv.y,n=motifCue.x,s=seatRun.y;
    float age=seatRun.z;
    float beat=showBeat.x+.54*showBeat.y,hit=showMix.y;
    float sweep=pow(.5+.5*cos(index*.84-s*1.9+side),5.);
    float flicker=.5+.5*sin(index*1.26+s*1.1);
    float glow=.25+.75*sweep,width=3.6;
    vec3 start=vec3(39.*x,4.1,24.9*side);
    vec3 end=vec3(x*66.,28.+11.*flicker,side*56.);
    vec3 tint=showTint;
    if(n==1.){
      end=vec3(x*66.,7.+2.*sweep,side*55.);
      width=10.;glow*=.31;
    }else if(n==2.){
      start.y=30.5;
      end=vec3((floor(index/4.)-2.)*17.+side*8.*sin(1.36*s),3.7,side*68.);
      glow=pow(.5+.5*cos(floor(index/3.)*1.7-s*5.),4.)*(.63+.4*beat);
      tint=mix(tint,vec3(.66,.85,1.),.57+.39*showBeat.z);
    }else if(n==3.){
      float angle=x*1.26;
      start=vec3(x*.68,insertY+1.28,-side*.96);
      end=vec3(28.*sin(angle),insertY+3.+19.*cos(angle),-side*13.3);
      width=3.37;
      glow=(.21+.68*sweep+.28*hit)*(.22+.78*motifCue.y);
    }else if(n==4.){
      start=vec3(x*2.,26.7,side*.42);
      end=vec3(x*30.,4.03+1.7*flicker,side*(11.+3.*sin(index)));
      tint=mix(tint,vec3(.19,.68,.27),.78*sweep);
      glow*=.58;width=3.;
    }else if(n==5.){
      start=vec3(38.*x,30.6,side*25.8);
      end=vec3(33.*x+4.1*sin(s+index),3.86,side*32.);
      width=4.83;glow=.24+.37*sweep+.21*showBeat.z;
      tint=mix(tint,vec3(.06,.43,1.),flicker);
    }else if(n==6.){
      float reach=.5+.5*x;
      start=vec3(side*35.,6.,x*17.);
      end=vec3(side*(51.+39.*reach),14.+reach*(28.+10.*sin(s*.7)),15.*x);
      glow*=smoothstep(0.,1.,motifCue.y+.56*showBeat.w);width=5.18;
      tint=mix(vec3(1.,.015,.003),vec3(1.,.54,.13),reach);
    }else if(n==7.){
      start=vec3(x*21.,29.9,side*10.);
      end=vec3(x*16.,insertY+.05,side*(3.+4.*flicker));
      glow=(.17+.49*sweep+.34*beat)*motifCue.y;
      tint=mix(vec3(.18,.79,1.),vec3(.76,.95,1.),sweep*.57);
      tint=mix(tint,showTint,step(.5,side)*showBeat.x*.36);
      width=2.93;
    }else if(n==8.){
      end=vec3(start.x+side*6.*sin(.79*s),32.+7.*showBeat.w,side*29.);
      glow=(.37+.43*beat)*(.28+.72*step(.5,fract(index*.5+.23*s)));
      width=4.7;
    }else if(n==9.||n==12.||n==18.){
      end=vec3(start.x+3.3*x,32.+5.*sweep,side*29.);
      glow=(.15+.59*sweep+.38*hit)*(.33+.67*motifCue.y);
      tint=mix(vec3(1.,.19,.01),vec3(1.,.68,.19),flicker);
      width=3.27+1.72*flicker;
    }else if(n==10.){
      start.y=30.9;
      end=vec3(57.*x+15.*side,1.5,51.*side);
      width=7.6;glow*=.46;
    }else if(n==11.){
      start=vec3(38.*x,31.,side*25.7);
      end=vec3(59.*x-14.,1.1,side*56.);
      width=8.6;glow*=.34*motifCue.y;
    }else if(n==13.||n==16.||n==20.||n==21.||n==31.){
      vec3 centre=mix(vec3(0.,insertY,0.),showSubject.xyz,showSubject.w);
      centre.y=max(insertY,centre.y-1.27);
      start=vec3(side*8.,29.6,-8.);
      end=centre;
      glow=step(i,.5)*showDeck.z*(.91+.72*showDrive.z)*(1.-showSong.y);
      if(n==13.&&i==20.)glow=.31*showDeck.z;
      width=2.24+.32*showDrive.z;
    }else if(n==14.){
      start.y=mix(4.,30.7,step(.5,mod(i,2.)));
      end=vec3(x*57.+sin(s*2.25+side)*12.,36.-start.y,side*65.);
      glow=motifCue.y*(.09+.69*sweep+.33*beat);
      tint=mix(tint,vec3(1.,.69,.42),mod(index,2.));
      width=4.71;
    }else if(n==15.){
      end=vec3(x*111.,19.+34.*flicker,side*97.);
      glow*=.42+.84*hit; width=6.7;
    }else if(n==17.){
      start=vec3(81.*x,3.,side*(59.-28.*x*x));
      end=vec3(86.*x,48.+30.*flicker+17.*hit,side*(62.-28.*x*x));
      tint=mix(tint,vec3(.62,.94,1.),sweep);
      glow*=motifCue.y;width=7.1;
    }else if(n==19.){
      end=vec3(59.*x,31.+14.*flicker,side*51.);
      width=11.3;glow*=.22*motifCue.y;
    }else{
      float phase=s*.71+x*(2.+mod(n,6.))+side;
      end.y+=8.3*cos(phase);
      end.x+=side*11.*sin(phase);
      if(n==22.||n==25.||n==30.)tint=mix(tint,vec3(1.,.81,.49),sweep);
      if(n==24.||n==26.)end.y=9.+4.6*sin(phase);
      if(n==27.||n==28.)end.x+=17.*sin(phase+.7);
      glow*=.25+.82*hit;
    }
    if(glow<.003){gl_Position=vec4(2.,2.,2.,1.);return;}
    vec3 centre=mix(start,end,k);
    vec3 dir=normalize(end-start);
    vec3 edge=normalize(cross(dir,cameraPosition-centre)+.00001);
    float halfWidth=.17+k*width;
    world=centre+edge*position.x*halfWidth;
    uvM=vec2(position.x*halfWidth,halfWidth);
    along=k;
    light=tint*glow*motifCue.z*min(1.,level*1.46)*(.27+.21*hit)*(1.-.52*showMix.w);
    light*=smoothstep(1.2,6.2,length(cameraPosition-world));
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }
`
const fragment=`
  varying vec2 uvM;
  varying float along;
  varying vec3 world,light;
  uniform float media,fxOffset;
  uniform sampler2D mist;
  void main(){
    float x=uvM.x/uvM.y;
    vec2 uv=world.xy*.03+world.zy*.012+vec2(-.013,.016)*(media+fxOffset);
    float cloud=texture2D(mist,uv).r;
    float f=.62*exp(-10.*x*x)+.37*exp(-3.1*x*x);
    float fade=(1.-smoothstep(.68,1.,along))*(1.-smoothstep(.52,1.,abs(x)));
    gl_FragColor=vec4(light*f*(.33+1.19*cloud)*fade,1.);
  }
`
export function motifs(scene,u){
  const cue={value:new T.Vector4()}
  const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,1,1,5))
  g.instanceCount=40
  const m=new T.ShaderMaterial({uniforms:{...u,motifCue:cue},vertexShader:shader,fragmentShader:fragment,
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending})
  const mesh=new T.Mesh(g,m)
  mesh.name='逐曲灯组 · 顶光与地排'
  mesh.layers.set(1);mesh.frustumCulled=false
  restoreFrontLight(mesh)
  scene.add(mesh)
  return (p,q)=>{
    const type=groups[p.name]
    mesh.visible=!!type&&p.drive>.005
    if(!mesh.visible)return
    const e=q.effect
    let focus=p.peak
    if(e?.cage)focus=Math.max(e.downlight,e.inner,e.impact)
    if(e?.yexin)focus=Math.max(e.glow,e.gold,e.fan)
    if(q.yiwai)focus=q.yiwai.chase
    if(q.air)focus=Math.max(focus,q.air.density)
    if(q.luo)focus=Math.max(q.luo.border,q.luo.gold,q.luo.rain)
    if(p.name==='ocean'&&q.s>=440)focus*=.17
    cue.value.set(type,focus,p.drive,p.age)
  }
}
