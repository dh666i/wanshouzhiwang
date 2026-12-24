import * as T from './lib/three.module.min.js'
import {restoreFrontLight} from './scrim.js'
import {inscription} from './lettering.js'
import {yiwaiPalette,yiwaiEaveLight} from './yiwai.js'
import {apron,canopy as envelope,relief,fabricEdge,gridY} from './layout.js'

// The canopy is carried above the existing steel grid. The arch spans the
// short direction. Dimensions and lettering placement are fitted estimates.
export const roof={halfWidth:39.5,halfDepth:20.55,edge:fabricEdge,rise:envelope.rise,bays:10,sx:.032,sy:.032}
const {halfWidth:W,halfDepth:D,edge,rise,bays,sx,sy}=roof
const pitch=2*W/bays
export function membraneY(x,z){
  const f=z/D
  const pull=Math.pow(Math.sin(x*Math.PI/pitch),2)
  return edge+(rise-.13*pull)*(1-f*f)-.025*pull
}
function cover(){
  const g=new T.PlaneGeometry(W*2,D*2,160,64)
  g.rotateX(-Math.PI/2)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),a=Math.abs(x)/W,b=Math.abs(z)/D
    const detail=(.021*Math.sin(x*3.2+Math.sin(z*.51))+.016*Math.sin(z*5.3+.35*x))*Math.pow(Math.max(a,b),5)
    p.setY(i,membraneY(x,z)+detail)
  }
  g.computeVertexNormals()
  return g
}
// Bend the extruded channels along the crown. Splitting each triangle at
// constant heights keeps the long vertical strokes from cutting the fabric.
export function lettering(curved=true){
  const paths=inscription.map(([,outer,...holes])=>{
    const outline=loop=>Array.from({length:loop.length/2},(_,i)=>
      new T.Vector2((loop[i*2]-1408)*sx,(576-loop[i*2+1])*sy))
    const shape=new T.Shape(outline(outer))
    shape.holes=holes.map(h=>new T.Path(outline(h)))
    return shape
  })
  const g=new T.ExtrudeGeometry(paths,{depth:relief.depth,bevelThickness:relief.bevel,bevelSize:.035,bevelSegments:2,steps:1})
  if(!curved)return g
  const p=g.attributes.position,points=[]
  const cut=(poly,plane,sign)=>{
    const result=[]
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length]
      if((a.y-plane)*sign>=0)result.push(a)
      if((a.y-plane)*(b.y-plane)<0)result.push(a.clone().lerp(b,(plane-a.y)/(b.y-a.y)))
    }
    return result
  }
  function vertex({x,y,z}){points.push(x,membraneY(x,-y)+relief.gap+z,-y)}
  for(let i=0;i<p.count;i+=3){
    const tri=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(p,i+j))
    const lo=Math.floor(Math.min(...tri.map(v=>v.y))),hi=Math.floor(Math.max(...tri.map(v=>v.y)))
    for(let h=lo;h<=hi;h++){
      const poly=cut(cut(tri,h,1),h+1,-1)
      for(let j=2;j<poly.length;j++){vertex(poly[0]);vertex(poly[j-1]);vertex(poly[j])}
    }
  }
  g.dispose()
  const bent=new T.BufferGeometry()
  bent.setAttribute('position',new T.Float32BufferAttribute(points,3))
  bent.computeVertexNormals()
  return bent
}

const vertex=`
  varying vec3 p,n,world;
  void main(){
    p=position;
    n=normal;
    world=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`
const common=`
  uniform float t,level,opening,houseUp,panelMoment,burst,number,media,openAge;
  uniform vec4 openDrum,openBeat,liveCue;
  uniform vec3 tone1,tone2;
  uniform vec4 react;
  uniform sampler2D stamp,mist;
  varying vec3 p,n,world;
  const vec2 atlas=vec2(${2816*sx},${1152*sy});
  const vec2 extent=vec2(${W},${D});
  vec2 uvOf(vec2 a){return a/atlas+.5;}
  // The raised sign is on its own red circuit. Keep the show wash in
  // the fabric and preserve the lacquer colour even in house light.
  vec3 foil(){return vec3(1.,.006,.008);}
  float current(){
    return .68+.34*level+.1*react.y+.17*react.w+.18*burst;
  }
  float grain(vec2 q){return texture2D(mist,q).r;}
`
const canopy=common+`
  void main(){
    if(!gl_FrontFacing){gl_FragColor=vec4(vec3(.006,.006,.009)*(.45+houseUp*4.),1.);return;}
    vec2 a=p.xz;
    vec2 side=extent-abs(a);
    float hem=min(side.x,side.y);
    float tension=exp(-hem*.35);
    float crease=grain(a*vec2(.057,.014))-.5;
    float fine=grain(a*vec2(.21,.032));
    float cloth=.89+.27*crease+.095*fine;
    cloth+=.14*tension*cos(a.x*4.8+crease*5.)+.081*tension*sin(7.*a.y+a.x);
    float fold=abs(fract(.5+a.x/${pitch})-.5)*${pitch};
    float seam=min(hem,fold);
    float aa=max(.018,.5*fwidth(a.x));
    cloth*=1.-.074*exp(-8.*seam);
    cloth*=.68+.32*smoothstep(.02,.068+aa,seam);
    cloth+=.12*exp(-abs(seam-.117)/(aa+.026));
    vec3 eye=normalize(cameraPosition-world);
    vec3 N=normalize(n+vec3(crease*.064,0.,.019*(fine-.5)));
    vec3 L=normalize(vec3(.13,1.,.56));
    float rim=pow(1.-max(dot(eye,N),0.),3.);
    float spec=pow(max(dot(normalize(eye+L),N),0.),68.);
    vec3 base=vec3(.008,.009,.013)*(.67+dot(L,N)*.38);
    vec3 spill=mix(tone1,tone2,.27);
    float wave=sin(a.x*.44+a.y*.09+t*.63);
    float wash=pow(.5+.5*wave,4.)*exp(-side.y*.24);
    base+=spill*(.018+.057*wash+.12*tension)*(.3+.7*level)*(1.-.85*opening);
    if(number==0.&&opening>.5){
      float r=length(a/extent);
      float trail=exp(-abs(r-3.8*openAge)*12.);
      float cut=pow(.5+.5*cos(atan(a.y,a.x)*8.-openBeat.x*1.57),7.);
      vec3 glow=mix(vec3(.16,.45,1.),vec3(1.,.022,.003),liveCue.x);
      base+=glow*(.13*trail+.44*cut*(openDrum.y+openDrum.z)+.42*tension*openDrum.x);
    }
    base+=vec3(.05,.061,.092)*(.48*spec+.5*rim);
    vec3 light=vec3(.31,.352,.399)*(.65+.48*dot(L,N))+.16*spec;
    vec3 c=mix(base,light,houseUp)*cloth;
    vec3 mark=texture2D(stamp,clamp(uvOf(vec2(a.x,-a.y)),0.,1.)).rgb;
    float occlusion=mark.g;
    c*=1.-(.39*mark.b+.27*occlusion);
    c+=foil()*current()*(1.-.87*houseUp)*(.103*occlusion+.147*pow(occlusion,6.));
    float inset=step(4.6,a.x)*step(a.x,7.1);
    vec3 small=mix(foil()*.83,vec3(.39,.006,.01),houseUp);
    c=mix(c,small,smoothstep(.47,.535,mark.r)*inset);
    float railShadow=1.-smoothstep(.14,.45,hem);
    c*=1.-.52*railShadow;
    gl_FragColor=vec4(c,1.);
  }`
const metal=common+`
  void main(){
    #ifdef EAVE
      vec2 a=p.xy;
      float face=smoothstep(.03,.88,n.z);
    #else
      vec2 a=vec2(p.x,-p.z);
      float face=smoothstep(.19,.92,n.y);
    #endif
    vec2 uv=uvOf(a);
    vec3 field=texture2D(stamp,uv).rgb;
    float edge=1.-smoothstep(.52,.625,field.r);
    float fleck=grain(a*vec2(.018,.36));
    float sweep=sin(.112*a.x+.041*a.y-.37*t);
    float glint=pow(.5+.5*sweep,15.);
    float glimmer=pow(.5+.5*sin(.47*a.y-.11*a.x+fleck*.23),3.);
    vec3 color=foil();
    vec3 skin=mix(color,vec3(1.,.024,.013),.14+.36*glimmer);
    float power=clamp(current(),.65,1.25)*(.92+.23*glint+.13*fleck);
    vec3 side=vec3(.076,.003,.006)*(.72+.37*glimmer)+color*(.081+.106*fleck);
    vec3 cap=skin*(power*.73+.36*edge+.078*glimmer);
    vec3 enamel=vec3(.47,.006,.013)*(.72+.24*glimmer+.21*fleck)+vec3(.22,.019,.012)*edge;
    #ifdef EAVE
      // The optional small truss repeaters keep their own warm finish.
      cap=vec3(1.,.72,.46)*(.48+.22*level)*(.49*power+.31*edge);
      side=vec3(.15,.066,.028);
      enamel=vec3(.623,.48,.27);
    #endif
    vec3 c=mix(side,mix(cap,enamel,houseUp),face);
    gl_FragColor=vec4(c,1.);
  }`

// Visible from the stands, the slim repeaters are fixed to the lower truss.
// They can be hidden independently from the overhead inscription.
export const eaves=[0,Math.PI*.5,Math.PI,-Math.PI*.5].map(yaw=>{
  const x=Math.sin(yaw),z=Math.cos(yaw),r=(Math.abs(x)>.5?envelope.width:envelope.depth)/2-.36
  return {yaw,at:(a,y,d=0)=>[x*(r+d)+z*a,y,z*(r+d)-x*a]}
})

// White clusters along the fascia, kept independent from the moving heads.
// The count on the short face comes from the opening viewed from the stands.
export const marquees=eaves.flatMap(({yaw,at},i)=>{
  const n=i%2?12:20,span=i%2?40.8:78.8
  return Array.from({length:n},(_,k)=>{
    const x=span*(k/(n-1)-.5)
    const r=envelope.radius
    const over=Math.max(0,Math.abs(x)-(i%2?envelope.depth:envelope.width)/2+r)
    const setback=r-Math.sqrt(r*r-over*over)
    return {side:i,yaw,point:(a,y,d)=>at(x+a,gridY+1.115+y,.785+d-setback)}
  })
})
// The apron repeats the spaced lights on the straights, with nearly
// continuous arrays following each quarter circle on the corners.
export const footlights=eaves.flatMap(({yaw},i)=>{
  const short=i%2,span=short?37.5:76.5,count=short?11:20
  const end=(short?apron.depth:apron.width)/2-apron.radius
  const side=(short?apron.width:apron.depth)/2-apron.radius
  const r=apron.radius+.25
  const along=(a,y,d)=>[Math.sin(yaw)*d+Math.cos(yaw)*a,y,Math.cos(yaw)*d-Math.sin(yaw)*a]
  const straight=Array.from({length:count},(_,j)=>({
    yaw,center:along((j/(count-1)-.5)*span,apron.y+.011,side+r)
  }))
  const bends=Array.from({length:11},(_,k)=>{
    const a=(k+.5)*Math.PI/22
    return {yaw:yaw+a,center:along(end+r*Math.sin(a),apron.y+.011,side+r*Math.cos(a))}
  })
  return straight.concat(bends)
})
function lampRow(scene,u,box){
  const g=new T.InstancedBufferGeometry()
  const base=new T.PlaneGeometry(2,2)
  g.index=base.index
  for(const [name,attr] of Object.entries(base.attributes))g.setAttribute(name,attr)
  const centers=[],facing=[]
  for(const {point,yaw} of marquees){
    box(...point(0,0,-.22),.942,.58,.51,0x1f2025,yaw)
    box(...point(0,0,.018),.86,.56,.047,0x33313a,yaw)
    for(const side of [-1,1])box(...point(side*.49,0,-.32),.043,.64,.57,0x353541,yaw)
    centers.push(...point(0,0,.081))
    facing.push(Math.sin(yaw),Math.cos(yaw))
  }
  for(const {yaw,center:[x,y,z]} of footlights){
    const nx=Math.sin(yaw),nz=Math.cos(yaw)
    box(x,y-.12,z,.794,.432,.451,0x24222a,yaw)
    box(x+.238*nx,y-.075,z+.238*nz,.647,.213,.058,0x393844,yaw)
    centers.push(x+.32*nx,y-.075,z+.32*nz)
    facing.push(nx,nz)
  }
  g.setAttribute('centerPt',new T.InstancedBufferAttribute(new Float32Array(centers),3))
  g.setAttribute('facing',new T.InstancedBufferAttribute(new Float32Array(facing),2))
  g.instanceCount=marquees.length+footlights.length
  const mat=new T.ShaderMaterial({
    uniforms:u,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      attribute vec3 centerPt;
      attribute vec2 facing;
      uniform float opening,media,houseUp,level,t,number,hold,flare,panelMoment;
      uniform vec4 yiLight,yiTime,twLight,twCue,liveCue;
      uniform vec4 overture,openBeat,openRail,openDrum;
      uniform vec4 cageBeat,cageRig,cageRhythm;
      uniform vec4 athenaBeat,athenaSky,athenaMotion;
      ${yiwaiPalette}
      ${yiwaiEaveLight}
      uniform vec4 react;
      uniform vec3 tone2;
      varying vec2 st;
      varying vec3 color;
      void main(){
        vec3 eye=normalize(cameraPosition-centerPt);
        float floorLamp=step(centerPt.y,5.);
        float incidence=smoothstep(-.29,.72,dot(eye.xz,facing)+mix(-.24,.61,floorLamp)*eye.y);
        float power=opening*(1.-.952*smoothstep(82.,126.,media))*(1.-flare)*(1.-.986*floorLamp*(1.-hold));
        float twinkle=pow(.5+.5*sin(t*1.08+.52*centerPt.x+.42*centerPt.z),8.);
        power+=.25*houseUp+(1.-opening)*twinkle*(.018+.085*react.w);
        vec3 c=mix(tone2,vec3(1.,.794,.574),opening);
        float catchLight=0.;
        float blue=step(33.5,number)*step(number,34.5)*smoothstep(430.,491.,media);
        power+=.92*blue*(1.-.79*floorLamp);
        c=mix(c,vec3(1.,.91,.94),hold);
        c=mix(c,vec3(.49,.77,1.),blue);
        if(number==0.&&opening>.5){
          float u=dot(centerPt.xz,vec2(facing.y,-facing.x))/mix(39.,20.,abs(facing.x));
          float traverse=cos(3.14*u-openBeat.x*1.57+floorLamp*3.14);
          float sweep=smoothstep(-.18,.95,traverse);
          float run=overture.y;
          float cue=mix(liveCue.z,openRail.y,floorLamp);
          power=cue*(1.+1.38*run*sweep)+overture.x*sweep*.84;
          power=mix(power,1.-.97*flare,hold);
          c=mix(vec3(1.,.79,.53),vec3(1.,.113,.021),floorLamp*(1.-smoothstep(142.,146.,media)));
          c=mix(c,vec3(.46,.56,1.),liveCue.y);
          c=mix(c,vec3(1.,.025,.006),liveCue.x);
          c=mix(c,vec3(1.,.84,.49),openRail.w);
          c=mix(c,vec3(.91,.94,1.),max(hold,liveCue.w));
          float zone=pow(.5+.5*cos(9.42*abs(u)-openDrum.w*2.094+floorLamp*3.14),4.);
          float tap=mix(openDrum.y,openDrum.x,floorLamp);
          catchLight=sweep*(.17*run*openBeat.y+.13*overture.z)+.31*liveCue.w;
          catchLight+=(.6*tap+.51*openDrum.z)*zone*(1.-.64*overture.z);
          power+=zone*(.83*tap+1.38*openDrum.z);
          power+=2.38*catchLight;
        }
        if(number==10.){
          float u=dot(centerPt.xz,vec2(facing.y,-facing.x))/mix(39.,20.,abs(facing.x));
          float chase=pow(.5+.5*cos(12.56*abs(u)-athenaBeat.x*1.57+floorLamp*3.142),4.);
          float bank=mod(floor(abs(u)*14.)+floorLamp*3.-athenaBeat.w,8.);
          float tap=athenaBeat.z*(1.-step(.5,bank));
          float escort=exp(-.022*pow(distance(centerPt.xz,athenaMotion.xy),2.));
          c=mix(tone2,vec3(1.,.005,.007),liveCue.x);
          c=mix(c,vec3(.89,.96,1.),max(tap,liveCue.w));
          power=liveCue.z*(.21+.61*chase+.38*escort)+.98*liveCue.w;
          power+=tap*1.69+floorLamp*athenaBeat.y*(.29+.58*chase);
          catchLight=min(.78,power*(.12+.27*chase+.15*athenaMotion.w));
        }
        if(number==12.){
          float u=dot(centerPt.xz,vec2(facing.y,-facing.x))/mix(39.,20.,abs(facing.x));
          float bank=pow(.5+.5*cos(6.283*abs(u)-cageBeat.x*1.571+floorLamp*3.142),4.);
          float chase=exp(-abs(cageBeat.w-.37*abs(u))*18.);
          float reveal=smoothstep(-.07,.09,media-18.06-abs(u)*.42);
          power=liveCue.z*(.19+1.28*bank+.43*chase)*mix(reveal,1.,floorLamp);
          power+=cageRig.x*floorLamp*.45+liveCue.w*.78;
          c=mix(vec3(.62,.81,1.),vec3(1.,.005,.002),liveCue.x*(1.-bank*cageBeat.y));
          float block=mod(floor(abs(u)*8.)+floorLamp*2.-cageRhythm.z,4.);
          float accent=cageRhythm.y*(1.-step(.5,block));
          power+=accent*2.4+floorLamp*cageRhythm.x*(.53+bank);
          c=mix(c,vec3(.89,.97,1.),accent);
          catchLight=min(.87,power*(.24+.26*bank+.19*cageBeat.z));
        }
        if(number==31.){
          float sequence=(centerPt.x*facing.y-centerPt.z*facing.x)*.46+floorLamp*2.-yiCue.x;
          vec3 wheel=mix(festival(sequence),festival(sequence+1.),smoothstep(.78,.99,fract(sequence)));
          c=mix(vec3(1.,.616,.19),wheel,yiLight.x);
          c=mix(c,vec3(1.,.82,.45),floorLamp*yiLight.x*(.39+.29*twinkle));
          c=mix(c,vec3(1.,.087,.62),yiLight.w);
          c=mix(c,vec3(.71,.67,1.),yiTime.w*.55);
          c=mix(c,vec3(.78,.84,1.),yiLight.y);
          power=yiLight.z*(1.39+.51*twinkle+.37*yiTime.z+1.36*yiLight.y);
          float axial=dot(eye,normalize(vec3(facing.x-.31*facing.y,-.115,facing.y+.31*facing.x)));
          catchLight=(1.-floorLamp)*yiEave(centerPt,facing)*(.18+.82*smoothstep(.61,.985,axial));
          c=mix(c,vec3(.77,.89,1.),sqrt(catchLight));
          power+=4.1*catchLight;
        }
        if(twLight.w>.5){
          float along=dot(centerPt.xz,vec2(facing.y,-facing.x));
          float sweep=smoothstep(242.,250.,media);
          float dx=along+18.6-10.8*sweep;
          float pair=exp(-.24*dx*dx)+sweep*exp(-.18*(dx+18.)*(dx+18.));
          float beam=dot(eye,normalize(vec3(facing.x-.25*facing.y,-.12,facing.y+.25*facing.x)));
          catchLight=pair*(1.-floorLamp)*twLight.y*(.23+.72*smoothstep(.65,.98,beam));
          float rail=mix(liveCue.z,twLight.x+.87*liveCue.y+.46*twCue.w,floorLamp);
          power=rail*(.73+.19*twinkle+.29*twCue.z+.71*liveCue.w)+4.1*catchLight;
          c=mix(vec3(1.,.92,.76),vec3(.67,.79,1.),max(floorLamp,liveCue.y));
          c=mix(c,vec3(.82,.94,1.),min(1.,catchLight));
        }
        color=mix(c,vec3(.75,.86,1.),houseUp)*power*incidence*max(level,houseUp);
        color*=mix(1.,.65,floorLamp);
        vec4 mv=viewMatrix*vec4(centerPt,1.);
        mv.z+=.12;
        st=position.xy*vec2(3.64,2.44);
        mv.xy+=st*(mix(.786,.525,floorLamp)+(1.48+twLight.w*1.67)*catchLight);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec2 st;varying vec3 color;
      void main(){
        vec2 p=abs(st);
        float r=length(p);
        float lamp=1.-smoothstep(.099,.143,length(p-vec2(.169,.137)));
        float halo=1.54*exp(-r*4.5)+.215*exp(-r*2.16);
        float ray=.18*exp(-p.x*1.14-p.y*23.);
        gl_FragColor=vec4(color*(lamp*4.2+halo+ray)*(1.-smoothstep(1.76,2.43,r)),1.);
      }`
  })
  const lights=new T.Mesh(g,mat)
  lights.frustumCulled=false
  lights.layers.set(1)
  restoreFrontLight(lights)
  scene.add(lights)
}
export function addRoof(scene,u,helpers){
  const {box,rail}=helpers
  lampRow(scene,u,box)
  const make=(geo,fragment,defines={})=>{
    const mat=new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:fragment,defines})
    return new T.Mesh(geo,mat)
  }
  const top=new T.Group()
  scene.add(top)
  const fabric=make(cover(),canopy)
  fabric.material.side=T.DoubleSide
  top.add(fabric,make(lettering(),metal))
  // Open service strips, seam clamps, tension lines and arched end frames.
  for(const sign of [-1,1]){
    for(let i=0;i<40;i++){
      const z=D*(i/20-1),z1=z+D/20
      const x=sign*W,y=membraneY(x,z),y1=membraneY(x,z1)
      rail([x,y,z],[x,y1,z1],.128,0x69636a)
      rail([x,edge-.63,z],[x,edge-.63,z1],.129,0x36373e)
      rail([x,y-.05,z],[x,edge-.69,z1],.078,0x3e4149)
      rail([x,edge-.69,z],[x,y1-.05,z1],.078,0x3e4149)
      if(i%2===0)rail([x+.05*sign,y,z],[sign*41.63,edge-.9,z+.35],.051,0x9c9482)
    }
    for(let i=0;i<2;i++){
      const x=sign*(40.83+i*1.67)
      rail([x,edge-.84,-21],[x,edge-.84,21],.11,0x434348)
      for(let k=-10;k<10;k++){
        box(x,edge-.74,2.07*k+1.035,1.63,.08,1.99,k%2?0x26262a:0x14141b)
        for(let j=-2;j<=2;j++)box(x+j*.31,edge-.67,2.07*k+1,.03,.042,1.93,0x55535a)
      }
    }
    const z=D*sign
    rail([-W,edge,z],[W,edge,z],.14,0x685e53)
    for(let k=-50;k<=50;k++){
      const x=k*W/50
      rail([x,edge-.04,z],[x+.17,edge-.82,sign*22.4],.048,0x82796f)
      if(k%5===0)box(x,edge,z,.23,.21,.29,0xa09989)
      if(k%10===0)rail([x,edge,z],[x,edge-.87,z],.15,0x4d4e58)
    }
    for(let i=-9;i<=9;i++){
      const x=i*4.21
      box(x,edge-.51,23.48*sign,.91,.71,.75,0x191a20)
      box(x,edge-.14,23.48*sign,.91,.053,.73,0x6a6864)
      for(let j=-2;j<=2;j++)box(x+.129*j,edge-.1,23.48*sign,.068,.049,.61,0x15171a)
      rail([x-.32,edge-.47,sign*23],[x-1.32,edge-.7,22.68*sign],.092,0x23202a)
    }
  }
  const repeaters=new T.Group()
  const sign=make(lettering(false),metal,{EAVE:1})
  const frame=new T.Mesh(new T.BoxGeometry(12.94,2.18,.28),new T.MeshLambertMaterial({color:0x17171d}))
  const gold=new T.Mesh(new T.BoxGeometry(12.93,.04,.047),new T.MeshLambertMaterial({color:0xaa876a}))
  const braceGeo=new T.BoxGeometry(.14,2.62,.207)
  const bracket=new T.Mesh(braceGeo,frame.material)
  for(const {yaw,at} of eaves){
    const mount=(m,a,y,d=0)=>{
      const piece=m.clone()
      piece.position.set(...at(a,y,d))
      piece.rotation.y=yaw
      repeaters.add(piece)
      return piece
    }
    mount(frame,0,gridY-1.14)
    for(let i=-2;i<=2;i++)mount(bracket,i*3.11,gridY-.99,-.232)
    mount(sign,0,gridY-1.14,.159).scale.set(.192,.060,.39)
    for(const s of [-1,1])mount(gold,0,gridY-1.14+1.055*s,.149)
  }
  repeaters.visible=false
  scene.add(repeaters)
  top.traverse(obj=>obj.layers.set(1))
  repeaters.traverse(obj=>obj.layers.set(1))
  return {top,repeaters}
}
