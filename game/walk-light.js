import * as T from './lib/three.module.min.js'
import {stickColour,sector} from './lightstick-score.js'
import {swordGeometry} from './baobao-sword.js'
import {handGeometry,sleeveGeometry} from './spectator-hand.js'

// Keep real camera depth (occlusion, bloom and photo focus), but use a
// fixed near-field lens for the hand when the user zooms into the stage.
const vertexShader=`
  uniform vec2 lens;
  varying vec3 p,v,n;
  varying vec2 detail;
  #ifdef WAND
    attribute float kind;
  #endif
  #ifdef HAND
    attribute vec2 skinTone;
  #endif
  void main(){
    vec4 mv=modelViewMatrix*vec4(position,1.);
    p=position;
    v=-mv.xyz;
    n=normalMatrix*normal;
    #ifdef WAND
      detail=vec2(kind,0.);
    #elif defined(HAND)
      detail=skinTone;
    #else
      detail=uv;
    #endif
    gl_Position=projectionMatrix*mv;
    gl_Position.xy=mv.xy*lens;
  }`

const fragmentShader=`
  uniform vec3 lamp,accent;
  varying vec3 p,v,n;
  varying vec2 detail;
  float grain(vec3 x){
    x=fract(x*vec3(.1031,.11369,.13787));
    x+=dot(x,x.yzx+19.19);
    return fract((x.x+x.y)*x.z);
  }
  float band(float x,float a,float width){
    return 1.-smoothstep(0.,width,abs(x-a));
  }
  void main(){
    vec3 N=normalize(n),V=normalize(v);
    float facing=clamp(dot(N,V),0.,1.);
    vec3 R=reflect(-V,N);
    vec3 L=normalize(vec3(-.63,.87,.48));
    float soft=clamp(.48+.52*dot(N,L),0.,1.);
    float gloss=max(0.,dot(N,normalize(V+L)));
    float rim=pow(1.-facing,3.);
    float power=max(lamp.r,max(lamp.g,lamp.b));
    vec3 gold=vec3(1.,.43,.038);
    vec3 fill=vec3(.068,.089,.14)+lamp*.063;
    vec3 c;
    #ifdef WAND
      float k=detail.x;
      // Broad strips of reflected light and a fine moulded metallic flake.
      float strip=band(R.x,-.4,.16)+.66*band(R.x,.59,.075);
      float edge=band(R.y,.58,.22);
      float flake=grain(floor(p*2.9));
      float scale=clamp(1.75-length(fwidth(p))*.44,0.,1.);
      float glint=smoothstep(.88,1.,flake)*scale;
      vec3 metal=fill*(.34+soft*.78)+vec3(.32,.33,.37)*soft*soft
                +(.24*strip+.22*edge+.48*pow(gloss,55.)+.28*rim)*vec3(.84,.92,1.);
      metal*=.71+scale*.13*(flake-.5)+glint*(.2+.63*strip+.36*soft);
      if(k<1.5){
        float contact=(1.-smoothstep(34.,53.,abs(p.y)))*(1.-smoothstep(17.,22.,length(p.xz)));
        float bevel=smoothstep(12.,24.,abs(p.z))*(1.-smoothstep(35.,52.,abs(p.x)));
        c=metal*(1.-.71*contact)*(k<.5?1.:.36);
        c+=lamp*power*(.09+.53*rim)*smoothstep(64.,110.,p.y);
        c+=gold*power*(.1*bevel+.094*band(p.y,-54.,17.));
      }else if(k<3.5){
        float base=1.-step(0.,p.y);
        float facets=.66+.32*soft+.27*abs(R.y)+.1*R.x;
        float leds=base*band(p.y,-72.,15.)+(1.-base)*max(band(abs(p.x),22.,12.),band(p.y,64.,10.));
        c=gold*metal*vec3(1.3,.84,.28)+vec3(.079,.024,.002);
        if(k<2.5)c+=power*facets*(gold*vec3(1.,.94-.56*base,.14)*(.34+.42*leds)+lamp*.023);
        c+=vec3(1.,.84,.43)*(.21*strip+.1*edge+.18*glint)*(.26+.69*power);
      }else if(k<4.5){
        // Rounded opal diffuser. Keep a soft hot centre and preserve the
        // colour of the area through both the chord and the domed end.
        float h=smoothstep(83.,293.,p.y);
        float base=smoothstep(77.,106.,p.y-abs(p.x)*.6);
        float wrap=smoothstep(.02,.88,facing);
        float led=.86+.075*cos(6.283*(h*2.1-.22))+.09*h;
        vec3 tint=mix(lamp,accent,.33*(1.-smoothstep(.08,.72,h)));
        vec3 body=vec3(.82,.84,.91)*(.088+.23*soft+.064*strip+.12*rim);
        c=body*(1.-.95*power)+tint*(.41+wrap*.63)*led;
        c+=tint*vec3(.25,.21,.25)*rim+vec3(.032*power*wrap*wrap);
        c*=.65+.35*base;
        c+=vec3(.044,.05,.061)*strip*power;
      }else c=metal*.1;
    #elif defined(HAND)
      float ao=detail.x,nail=smoothstep(.12,.83,detail.y);
      float wrist=smoothstep(38.,67.,p.z)*smoothstep(1.,35.,p.x);
      float fold=band(p.z,48.+.24*p.x-.09*p.y,1.45)+.62*band(p.z,53.+.19*p.x-.09*p.y,1.);
      float knuckle=band(length(p.xz),31.,9.)*(1.-smoothstep(12.,43.,p.x));
      float contact=(1.-smoothstep(16.6,23.,length(p.xz)));
      float grainMix=1.+.045*(grain(floor(p*1.96))-.5)*clamp(1.85-length(fwidth(p)),0.,1.);
      vec3 skin=mix(vec3(.71,.345,.208),vec3(.91,.535,.428),nail);
      skin=mix(skin,vec3(.94,.72,.57),.16*nail*pow(detail.y,4.));
      skin.gb*=1.-.116*knuckle-.22*ao-.072*contact;
      vec3 warm=vec3(.36,.33,.31)*soft*soft+vec3(.038,.029,.028);
      float throwLight=pow(clamp((p.y+48.)/90.,0.,1.),2.);
      vec3 spill=(.24*gold+.46*lamp)*(.17+.83*throwLight)*(.38+.62*soft)*power;
      spill+=gold*.18*power*band(p.y,-51.,35.);
      float crease=band(p.y,21.-.21*p.x,1.7)*smoothstep(21.,37.,p.z)
                +band(p.y,-8.+.38*p.x,2.4)*smoothstep(13.,37.,p.z);
      c=skin*(warm+fill*.62+spill*.57)*grainMix*(1.-.088*crease);
      c+=vec3(.081,.031,.021)*rim+vec3(.8,.67,.58)*(.042*pow(gloss,13.)+.22*nail*pow(gloss,52.));
      c*=(1.-.85*ao)*(1.-.26*contact)*(1.-.44*wrist)*(1.-.25*fold*wrist);
    #else
      float t=detail.y;
      float knit=6.283185*detail.x*62.;
      float rib=.5+.5*cos(knit);
      float anti=1.-smoothstep(1.2,4.3,fwidth(knit));
      float cuff=1.-smoothstep(48.,53.,t);
      float welt=band(t,17.5,1.4)+band(t,46.,1.3);
      float thread=band(t,20.,.93)*(.55+.45*sin(knit*.5));
      c=mix(vec3(.029,.034,.056),vec3(.049,.047,.069),cuff);
      c*=.29+.82*soft+.38*rim;
      c*=1.-cuff*.5*anti*rib-.34*welt;
      c+=vec3(.13,.084,.04)*thread+fill*.09+lamp*.018*soft;
    #endif
    gl_FragColor=vec4(c,1.);
  }`

// Three draw calls, only from the roaming viewer. The hand and the sword
// turn together; the sword has a small fixed roll in the cylindrical grip.
export function walkLight(scene){
  const hand=new T.Group()
  hand.name='手持宝宝剑'
  hand.visible=false
  scene.add(hand)
  const lamp=new T.Color(),accent=new T.Color(),lens=new T.Vector2()
  const uniforms={lamp:{value:lamp},accent:{value:accent},lens:{value:lens}}
  function add(name,geometry,finish){
    const mat=new T.ShaderMaterial({defines:{[finish]:1},uniforms,vertexShader,fragmentShader})
    const mesh=new T.Mesh(geometry,mat)
    mesh.name=name
    mesh.frustumCulled=false
    mesh.layers.set(1)
    hand.add(mesh)
    return mesh
  }
  return (camera,w,q,u,wave,show)=>{
    hand.visible=!!w&&show
    if(!hand.visible)return
    if(!hand.children.length){
      add('宝宝剑',swordGeometry(),'WAND').rotation.y=-.48
      add('右手',handGeometry(),'HAND')
      add('袖口',sleeveGeometry(),'SLEEVE')
    }
    const rgb=stickColour(q,u,sector(['',Math.atan2(w.x,w.z),Math.hypot(w.x,w.z),w.ground+1.65]))
    lamp.fromArray(rgb)
    accent.copy(lamp)
    const secondary=u.tone2?.value
    const strength=Math.max(...rgb)
    if(secondary&&strength>0){
      const level=Math.max(secondary.r,secondary.g,secondary.b)
      if(level>.12)accent.copy(secondary).multiplyScalar(strength/level)
    }
    const ease=T.MathUtils.smoothstep
    const lift=ease(wave,0,.38)*(1-ease(wave,2.19,2.73))
    const sway=lift*Math.sin(wave*8.2),turn=lift*Math.cos(wave*8.2)
    const step=w.sway*Math.cos(w.step),drift=w.sway*Math.sin(w.step)
    const low=ease(w.ground,0,5)*(1-lift)
    const aspect=camera.aspect
    const half=.637
    lens.set(1/(aspect*half),1/half)
    const fit=Math.min(1,aspect/1.27),z=.462+.045*lift+.012*step
    const x=Math.min(aspect*.59,1.11)-(.36*lift-.048*sway-.019*drift)*fit
    hand.scale.setScalar(.001*fit)
    hand.position.set(x*half*z,(-.523-.04*low+.408*lift+.022*step)*half*z,-z)
    hand.position.applyQuaternion(camera.quaternion).add(camera.position)
    hand.rotation.set(-.24+.054*step+.15*lift+.028*turn,.11-.08*turn+.034*drift,
      .263+.041*drift+.356*sway,'YXZ')
    hand.quaternion.premultiply(camera.quaternion)
  }
}
