import * as T from './lib/three.module.min.js'
import {rigidPart} from './garment.js'

// Carved chair and its shallow, three-step disc share the insert's origin.
// A reverse close-up hides the obstructing backrest above the seat.
// The two live cameras evaluate their own occlusion.
const rockVertex=`
  attribute vec3 color;
  varying vec3 p,n,tint;
  void main(){
    p=position;
    n=normal;
    tint=color;
    vec4 v=modelMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*viewMatrix*v;
  }`
const stone=`
  varying vec3 p,n,tint;
  uniform vec4 cue;
  float grit(vec3 p){
    p=fract(p*.1031);
    p+=dot(p,p.zyx+33.33);
    return fract((p.x+p.y)*p.z);
  }
  void main(){
    if(p.y>.425&&cue.w>.0&&cue.w>grit(floor(gl_FragCoord.xyz)))discard;
    vec3 normal=normalize(n);
    vec3 light=normalize(vec3(-.42,.85,.51));
    float key=max(dot(normal,light),0.);
    float rim=max(dot(normal,vec3(.71,.31,-.53)),0.);
    float scale=1.-smoothstep(.003,.013,length(fwidth(p)));
    float g=(grit(floor(p*397.))-.5)*scale;
    float layer=sin(36.*p.y-5.*p.x+1.31*sin(p.z*9.+3.*p.y)+sin(11.*p.x+p.y*13.));
    float stone=.86+.09*layer+.27*g+.048*sin(24.*p.x+12.*p.y+layer);
    float base=.49+.51*smoothstep(-.03,.18,p.y);
    float hollow=1.-.47*exp(-4.*p.x*p.x-4.*(p.y-.78)*(p.y-.78));
    float occlusion=base*hollow*(1.-.48*exp(-33.*abs(p.y-.42))*(1.-smoothstep(-.25,.23,p.z)));
    vec3 amber=mix(vec3(.83,.79,.845),vec3(1.,.319,.135),cue.y);
    vec3 sky=mix(amber,vec3(.36,.54,1.),cue.z);
    vec3 color=tint*stone*occlusion*(vec3(.119,.112,.135)+sky*key*.84+rim*vec3(.34,.33,.53));
    color+=tint*cue.x*exp(-2.7*dot(p-vec3(0.,1.32,-.2),p-vec3(0.,1.32,-.2)))*vec3(.01,.24,.31);
    gl_FragColor=vec4(color,1.);
  }`

// UV rows trace the waist, both knees, the hanging hem and ragged fringe.
// Rest coordinates and fall time are solved directly on every sample.
const clothVertex=`
  uniform vec3 hip,kneeR,kneeL,wrist;
  uniform vec4 state;
  varying vec3 local;
  varying vec2 st;
  void main(){
    st=uv;
    float x=uv.x*2.-1.,v=uv.y;
    float w=abs(x),t=state.x,seat=state.y,flight=state.z;
    float rib=x*31.+1.7*sin(9.*x+4.*v)-1.6*v+v*v*.35*sin(2.*t+x*7.);
    float flute=sin(rib)+.41*sin(rib*2.14+.35)+.23*cos(rib*3.5);
    float gather=smoothstep(0.,.45,v);
    float seam=smoothstep(.51,.99,w);
    float arch=1.-smoothstep(.28,.59,abs(w-.46));
    vec3 knee=mix(kneeR,kneeL,smoothstep(-.29,.29,x));
    float lap=clamp(v/.38,0.,1.),drop=clamp((v-.36)/.64,0.,1.);
    vec3 sit=vec3(
      mix(hip.x,0.,lap)+x*(.212+.191*lap+.064*drop),
      mix(hip.y+.103,knee.y+.108,lap)-.064*(1.-arch)*lap,
      mix(hip.z+.154,knee.z+.064,lap));
    sit.z-=.135*seam*(.84+.16*lap);
    sit.z+=gather*(.031*arch+.023*flute)+.058*sin(1.8*drop);
    sit.y+=.013*flute-.047*seam*lap;
    float thread=.016*sin(23.*rib)*smoothstep(.96,1.,v);
    sit.y=mix(sit.y,.019+.024*flute+.109*smoothstep(.18,.39,x)+thread,drop);
    sit.y=max(.006,sit.y);
    vec3 hang=hip+vec3(x*(.221+.144*v),.094-v*(.852+.05*cos(5.*x)+.013*flute),
                      .177+.072*v-.126*seam+.024*flute+.022*v*sin(t*2.5+7.*x));
    vec3 cloth=mix(hang,sit,seat);
    // Unfasten the top first. The hand draws the folded edge, while
    // the weight of the hem delays its descent. After release, spread
    // the material over the lower step, leaving a soft rolled edge.
    float loose=smoothstep(.0,.175,flight);
    vec3 corner=wrist+vec3(-.014,-.052,.026);
    vec3 held=corner+vec3((x+.24)*(.14+.12*v)+v*.257,
      -v*(1.091+.04*sin(5.*x))-.12*abs(x+.24),.066*sin(4.*v+x)+.047*v*flute);
    vec3 arc=vec3(-.47-1.21*flight+.25*x+.19*v+.28*v*v,
       1.198+.19*sin(4.*flight+x*.4)-1.87*flight*flight-.14*w-v*.95,
       .484+.133*sin(5.*flight+x*2.+4.*v)+.048*flute);
    vec3 free=mix(held,arc,smoothstep(.065,.37,flight));
    cloth=mix(cloth,free,loose*(1.-.5*v*(1.-smoothstep(0.,.52,flight))));
    float pool=1.-smoothstep(0.,.22,cloth.y);
    cloth.z+=pool*.16*sin(5.3*v+2.*x);
    cloth.x+=pool*(.09*x+.068*sin(4.*v+6.*x));
    // Round off the contact. Hard clamping produces a stepped silhouette.
    float ground=.014+.008*flute+.017*pool*(1.+sin(23.*v+rib));
    float fall=cloth.y-ground;
    cloth.y=ground+.5*(fall+sqrt(fall*fall+.00067));
    local=cloth;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(cloth,1.);
  }`
const clothFragment=`
  varying vec3 local;
  varying vec2 st;
  uniform vec4 state;
  uniform vec4 cue;
  void main(){
    vec2 grid=st*vec2(413.,327.);
    float filterLevel=1.-smoothstep(.48,1.47,length(fwidth(grid)));
    float weave=sin(grid.x*6.28)*sin(grid.y*6.28)+.36*cos(grid.y*13.);
    float fringe=fract(sin(dot(floor(st*vec2(234.,68.)),vec2(67.1,13.9)))*971.49);
    vec3 n=normalize(cross(dFdx(local),dFdy(local)));
    if(st.y>.943+.059*fringe||st.x+.085*(fringe-.5)<state.w*1.06-.045)discard;
    float key=abs(dot(n,normalize(vec3(-.38,.89,.74))));
    float edge=1.-smoothstep(.0,.004,min(st.x,1.-st.x));
    float ao=.64+.29*smoothstep(.02,.34,local.y)+.07*sin(st.x*130.+st.y*4.);
    vec3 gold=mix(vec3(.239,.153,.056),vec3(.274,.119,.036),cue.y);
    vec3 col=mix(gold,vec3(.099,.166,.365),cue.z);
    col*=ao*(.49+.57*key+.18*filterLevel*weave+.23*edge);
    gl_FragColor=vec4(col,1.);
  }`
export function duneSeat(parent,double){
  const root=new T.Group()
  root.name='骆驼 / 兽冠'
  parent.add(root)
  const {body,bones}=double
  const cue={value:new T.Vector4()}
  const make=(obj,g,m)=>{
    const mesh=new T.Mesh(g,m)
    mesh.layers.enable(2)
    obj.add(mesh)
    return mesh
  }
  make(root,rigidPart('saddle'),new T.ShaderMaterial({
    uniforms:{cue},vertexShader:rockVertex,fragmentShader:stone,side:T.DoubleSide
  }))
  const lines=[]
  for(let i=0;i<3;i++){
    const r=1.62+i*.247
    const disk=make(root,new T.CylinderGeometry(r,r+.018,.095,96),new T.MeshBasicMaterial({color:0x51443e}))
    disk.position.y=-.049-.095*i
    const line=make(root,new T.TorusGeometry(r+.013,.012,6,96),new T.MeshBasicMaterial())
    line.rotation.x=Math.PI/2
    line.position.y=-.033-.095*i
    lines.push(line.material.color)
  }
  const state={value:new T.Vector4()}
  const skirt=make(body,new T.PlaneGeometry(1,1,144,60),new T.ShaderMaterial({
    uniforms:{state,cue,hip:{value:bones.hips.position},kneeR:{value:bones['shin.R'].position},
      kneeL:{value:bones['shin.L'].position},wrist:{value:bones['hand.R'].position}},
    vertexShader:clothVertex,fragmentShader:clothFragment,side:T.DoubleSide
  }))
  skirt.name='骆驼 / 沙色披布'
  skirt.frustumCulled=false
  const eye=new T.Vector3()
  const set=q=>{
    const d=body.userData.dune
    root.visible=!!d
    skirt.visible=false
    if(!d)return
    root.position.y=d.y
    root.rotation.y=d.yaw
    const t=q.s,age=t-d.change
    cue.value.set(d.crystal,T.MathUtils.smoothstep(t,182,229),d.blue,0)
    const beat=body.userData.motion.beat
    for(let i=0;i<3;i++){
      const wave=Math.exp(-Math.abs(age-.08-i*.22)*6.46)
      const glow=.24+.33*beat+.19*d.crystal+.85*T.MathUtils.smoothstep(t,352.1,364)
      lines[i].setRGB(glow+.32*wave,glow*.44+wave*1.65,glow*.27+wave*2.71)
    }
    skirt.visible=age<1.07
    state.value.set(t,d.sit,T.MathUtils.smoothstep(age,-.22,1.07),T.MathUtils.smoothstep(age,.52,1.07))
  }
  set.camera=camera=>{
    if(!root.visible)return
    root.worldToLocal(eye.copy(camera.position))
    const rear=1-T.MathUtils.smoothstep(eye.z/Math.max(.01,Math.hypot(eye.x,eye.z)),-.06,.23)
    cue.value.w=rear*(1-T.MathUtils.smoothstep(eye.length(),5.67,8.1))
  }
  return set
}
