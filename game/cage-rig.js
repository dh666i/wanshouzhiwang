import * as T from './lib/three.module.min.js'
import {fade,clamp,sample,tracks} from './show.js'
import {cageMarks} from './cage.js'
import {deck,gridY} from './layout.js'

const pi=Math.PI,tau=pi*2,{cos,sin}=Math
const v=(...p)=>new T.Vector3(...p),axis=v(0,1,0)
const identity=new T.Matrix4()
// The tower feed is much narrower than a seat view. Frame in the moving
// insert's coordinates, allowing for the depth of each extended hand.
const marks=[
  ['head',0,.152,.02,.151],['fore.L',0,0,0,.084],['fore.R',0,0,0,.084],
  ['hand.R',0,-.102,.027,.106],['hand.L',-.035,.122,.046,.044],
  ['hand.L',-.035,-.136,.046,.04],['hand.L',0,0,0,.076]
]
const marker=v(),origin=v()
export const portraitFov=39
export function cagePortrait(q,form,eye,look,aspect){
  const {s:t,effect:c}=q
  const back=t<96.015||t>=101.5&&t<110.46
  const side=t>=96.015&&t<101.5||t>=174.7&&t<184.15
  const yaw=(back?pi:side?-1.05:.12)+.32*sin(t*.23),sa=sin(yaw),ca=cos(yaw)
  const tilt=.027+.061*c.fold,st=sin(tilt),ct=cos(tilt)
  const ky=.92*Math.tan(portraitFov*pi/360),kx=ky*aspect
  const wide=fade(.14,.79,Math.max(c.span,c.wristX*1.52,Math.abs(c.fold),c.finale))
  const height=1.22-.27*wide+.05*c.wristY
  let right=0,left=0,range=(back?2.6:2.39)+1.09*wide+.12*cos(t*.72)
  for(const [key,x,y,z,r] of marks){
    const b=form.bones[key]
    marker.set(x,y,z).applyQuaternion(b.quaternion).add(b.position)
    const across=marker.x*ca-marker.z*sa,out=marker.x*sa+marker.z*ca
    const dy=marker.y-height,depth=ct*out+st*dy
    right=Math.max(right,depth*kx+across+r*1.03)
    left=Math.max(left,depth*kx-across+r*1.03)
    range=Math.max(range,depth+(Math.abs(ct*dy-st*out)+r*1.06)/ky)
  }
  // Follow an asymmetric reach only slightly, keeping the torso centred.
  const pan=.36*clamp((right-left)*.5,-.38,.38)
  range=Math.max(range,(right-pan)/kx,(left+pan)/kx)
  origin.setFromMatrixPosition(form.body.matrixWorld)
  const angle=yaw+form.body.rotation.y
  look.set(pan*cos(angle),height,-pan*sin(angle)).add(origin)
  eye.set(sin(angle)*ct,st,cos(angle)*ct).multiplyScalar(range).add(look)
}
const metalVertex=`
  varying vec3 normalW,world,alloy;
  #ifdef CHAIN
    uniform float pixel;
  #endif
  void main(){
    mat4 pose=modelMatrix*instanceMatrix;
    vec4 p=pose*vec4(position,1.);
    normalW=mat3(pose)*normal;
    #ifdef CHAIN
      // Keep the lit wire from breaking into single-pixel flashes when
      // the projected diameter falls below the sampling grid in the stands.
      float footprint=2.*max(0.,-(viewMatrix*p).z)/(pixel*projectionMatrix[1][1]);
      p.xyz+=normalize(normalW)*clamp(.43*footprint-.1*length(pose[0].xyz),0.,.037);
    #endif
    world=p.xyz;
    alloy=instanceColor;
    gl_Position=projectionMatrix*viewMatrix*p;
  }`
const metalFragment=`
  varying vec3 normalW,world,alloy;
  uniform vec4 cue;
  void main(){
    vec3 n=normalize(normalW),eye=normalize(cameraPosition-world);
    vec3 r=reflect(-eye,n);
    float edge=pow(clamp(1.-dot(eye,n),0.,1.),3.);
    float bar=exp(-abs(r.x+.19*r.y+.45)*17.)+.86*exp(-abs(r.y-.61)*22.);
    float strip=exp(-abs(r.z+.32*r.x-.4)*31.);
    float skylight=.5+.5*n.y;
    float sweep=exp(-abs(r.y+.32*sin(.5*world.x+cue.w))*15.);
    vec3 cold=vec3(.73,.84,1.);
    vec3 fire=mix(cold,vec3(1.,.042,.015),cue.y);
    vec3 base=alloy*(.105+skylight*.41+bar*1.14+strip*.74)*cold;
    base+=(.036+alloy.r)*fire*(.18+.46*sweep+.4*cue.z)*(edge+max(0.,n.x));
    base+=cold*(.036+.16*alloy.r)*(strip+.62*edge+.62*bar);
    base+=fire*.24*pow(edge,2.)*smoothstep(1.,3.,length(world.xz));
    #ifdef CHAIN
      float farView=smoothstep(7.,34.,distance(cameraPosition,world));
      float pool=exp(-.04*dot(world.xz,world.xz));
      vec3 warm=mix(vec3(1.,.91,.69),vec3(1.,.33,.14),cue.y*.61);
      base+=farView*warm*(.29+pool*.95+.51*bar+.35*edge+.22*sweep);
    #endif
    gl_FragColor=vec4(cue.x*base,1.);
  }`

// An oblong welded link. Local Y runs along the pull, with semicircular
// ends and two straight sides. The neighbouring link passes through its eye.
class LinkPath extends T.Curve {
  getPoint(t,p=v()){
    const r=.348,h=.297,arc=pi*r,half=arc+2*h
    const side=t<.5?1:-1,s=(2*t-(t<.5?0:1))*half
    if(s<arc)return p.set(-side*r*cos(s/r),side*(h+r*sin(s/r)),0)
    return p.set(side*r,side*(h-(s-arc)),0)
  }
}
function batch(parent,name,geometry,material,n,relay=false){
  const mesh=new T.InstancedMesh(geometry,material,n)
  mesh.name=name
  mesh.frustumCulled=false
  mesh.count=0
  if(relay)mesh.layers.enable(2)
  parent.add(mesh)
  return mesh
}
const white=0xf3f3fd,steel=0xafb6c4,iron=0x50576a,black=0x232636
const pin=v(),delta=v(),tangent=v(),twist=new T.Quaternion(),color=new T.Color()
const obj=new T.Object3D(),matrix=new T.Matrix4()
function part(mesh,tint,root,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
  obj.position.set(x,y,z)
  obj.rotation.set(rx,ry,rz,'YXZ')
  obj.scale.set(sx,sy,sz)
  obj.updateMatrix()
  mesh.setColorAt(mesh.count,color.set(tint))
  mesh.setMatrixAt(mesh.count++,matrix.multiplyMatrices(root,obj.matrix))
}
function changed(mesh){
  mesh.instanceMatrix.needsUpdate=true
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
}
const points=Array.from({length:129},()=>v()),lengths=new Float32Array(points.length)
// Resample each hanging curve by arc length, so links stay interleaved
// when a wrist rises above the guide or when the free end hits the deck.
function run(mesh,start,stop,slack,sway,strike,clock,spacing,lead,rise=0,retract=0){
  const n=points.length-1
  lengths[0]=0
  for(let i=0;i<=n;i++){
    const u=i/n,envelope=4*u*(1-u)
    // The outboard runs leave a low guide almost horizontally and turn
    // upwards under the fly grid. Keep both pickups fixed during a sway.
    const p=points[i].lerpVectors(start,stop,u+rise*u*(1-u))
    if(rise)p.y=start.y+(stop.y-start.y)*u*u
    p.y-=slack*envelope
    p.z+=envelope*(sway+strike*sin(u*11+clock))
    if(lead&&u<.28){
      const s=u/.28
      const w=8*s*(1-s)**3
      p.z+=lead.wrap*w
      p.y+=lead.arch*w
    }
    p.y=Math.max(.036,p.y+envelope*strike*cos(u*13+clock))
    if(i)lengths[i]=lengths[i-1]+p.distanceTo(points[i-1])
  }
  const total=lengths[n],cut=total*retract
  if(total-cut<.017)return
  let j=1
  const count=Math.ceil((total-cut)/spacing)
  for(let k=0;k<count;k++){
    const l=Math.min(total,cut+(k+.35)*spacing)
    while(j<n&&lengths[j]<l)j++
    const a=points[j-1],b=points[j]
    tangent.subVectors(b,a).normalize()
    obj.position.lerpVectors(a,b,(l-lengths[j-1])/Math.max(.00001,lengths[j]-lengths[j-1]))
    obj.quaternion.setFromUnitVectors(axis,tangent)
    twist.setFromAxisAngle(axis,(k%2)*pi/2+.38+.16*sin(l*4+clock*.056))
    obj.quaternion.multiply(twist)
    obj.scale.setScalar(spacing)
    obj.updateMatrix()
    mesh.setMatrixAt(mesh.count++,obj.matrix)
  }
}

// All positions are in the square insert's local frame. It carries the
// restraints, four fairleads and shadow pads together through a manual lift.
export function cageRig(platform,form,u={}){
  const root=new T.Group()
  root.name='背过手 · 中台链阵'
  platform.add(root)
  const cue=new T.Vector4()
  const alloy=new T.ShaderMaterial({vertexShader:metalVertex,fragmentShader:metalFragment,uniforms:{cue:{value:cue}}})
  const silver=new T.ShaderMaterial({vertexShader:metalVertex,fragmentShader:metalFragment,defines:{CHAIN:1},
    uniforms:{cue:{value:cue},pixel:u.pixel??{value:900}}})
  const box=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,24),eye=new T.TorusGeometry(1,.115,7,32)
  const links=batch(root,'腕链与交叉腰链',new T.TubeGeometry(new LinkPath(),18,.103,7,true),silver,320,true)
  const curtains=batch(root,'悬链',new T.TubeGeometry(new LinkPath(),14,.102,5,true),silver,800)
  const fittings=batch(root,'腰扣与背板',box,alloy,42,true)
  const cuffs=batch(root,'锁环',round,alloy,20,true)
  const rings=batch(root,'导链环',eye,alloy,24,true)
  const base=batch(root,'链座钢板',box,alloy,208)
  const drums=batch(root,'链轮',round,alloy,128)
  const guides=batch(root,'绞盘护圈',eye,alloy,12)
  // A single soft contact pass for the four reels and the low links.
  // Only the part of each run near the deck casts a concentrated shadow.
  const shade=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 st;
      varying float density;
      void main(){
        st=uv*2.-1.;
        density=instanceColor.r;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      varying float density;
      void main(){
        float r=dot(st,st);
        gl_FragColor=vec4(.001,.001,.002,density*(1.-smoothstep(.12,1.,r)));
      }`
  })
  const pads=batch(root,'绞盘与链节投影',new T.PlaneGeometry(),shade,links.instanceMatrix.count+4)
  pads.renderOrder=2
  function contact(x,z,width,depth,amount){
    obj.position.set(x,.003,z)
    obj.rotation.set(-pi/2,0,0)
    obj.scale.set(width,depth,1)
    obj.updateMatrix()
    pads.setColorAt(pads.count,color.setRGB(amount,0,0))
    pads.setMatrixAt(pads.count++,obj.matrix)
  }
  const led=new T.MeshBasicMaterial()
  const lamps=batch(root,'内环灯槽',box,led,128)
  const lip=new T.MeshBasicMaterial()
  // Hand rotation turns the chain rig, not the four fixed edges of the lid.
  const edgeLights=batch(platform,'方台沿灯',box,lip,4*24)
  edgeLights.visible=false
  for(let j=0;j<4;j++){
    const rotation=new T.Matrix4().makeRotationY(j*pi/2)
    for(let i=0;i<12;i++){
      const pitch=deck.half/6,x=(i-5.5)*pitch
      part(edgeLights,0xb49e88,rotation,x,-.083,deck.half+.015,pitch-.033,.043,.024)
      part(edgeLights,white,rotation,x,-.067,deck.half+.031,i%3?.066:.134,.076,.037)
    }
  }
  const spool=batch(root,'绞盘辐条',box,alloy,48)
  const flash=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const sparks=batch(root,'脱扣火星',box,flash,128)
  const veil=new T.ShaderMaterial({
    uniforms:{cue:{value:cue},mist:u.mist??{value:null}},
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 st;
      varying float seed,gate;
      uniform vec4 cue;
      void main(){
        vec3 foot=instanceMatrix[3].xyz;
        seed=atan(foot.z,foot.x);
        st=uv;
        vec3 eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
        vec3 side=normalize(vec3(eye.z-foot.z,0.,foot.x-eye.x)+vec3(.0001,0.,0.));
        float depth=dot(foot.xz,normalize(eye.xz+vec2(.0001)));
        gate=1.-smoothstep(.1,2.4,depth);
        vec3 p=foot;
        p.y+=uv.y*4.72;
        p.xz*=1.-uv.y*(.2+.14*sin(1.7*cue.w+2.*seed));
        p+=side*(uv.x-.5)*(.39+uv.y*1.63);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      varying float seed,gate;
      uniform sampler2D mist;
      uniform vec4 cue;
      void main(){
        vec2 uv=st*vec2(.33,.69)+vec2(seed+cue.w*.031,-cue.w*.079);
        float smoke=texture2D(mist,uv).r;
        float d=abs(st.x-.5);
        float shaft=(exp(-d*d*27.)+.47*exp(-d*38.))*(1.-smoothstep(.12,1.,st.y));
        float cloud=exp(-st.y*5.)*(1.-smoothstep(.13,.5,d));
        float flicker=.38+.27*cos(3.*seed+cue.w*2.)+.3*cue.z;
        vec3 tint=mix(vec3(.38,.61,1.),vec3(1.,.015,.006),cue.y);
        gl_FragColor=vec4(tint*cue.x*gate*(shaft*flicker*.43+cloud*.48)*(.19+smoke),1.);
      }`
  })
  veil.forceSinglePass=true
  const beams=batch(root,'悬链侧光',new T.PlaneGeometry(1,1),veil,8)
  beams.renderOrder=3
  const winches=[],rows=[],hangers=[]
  for(const mesh of [links,curtains]){
    for(let i=0;i<mesh.instanceMatrix.count;i++)mesh.setColorAt(i,color.set(mesh===links?white:steel))
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  }
  const pickup=8.1
  function hang(foot,x,z,rise){
    rows.push({foot,stop:v(x,pickup-.08,z),phase:foot.x+foot.z,rise})
    part(beams,white,identity,foot.x,.129,foot.z,1,1,1)
    part(base,black,identity,x,pickup,z,.306,.19,.252)
    part(drums,iron,identity,x,pickup-.052,z,.111,.316,.111,0,0,pi/2)
    part(base,iron,identity,x,pickup+.18,z,.045,.24,.045)
    part(lamps,white,identity,x,pickup-.112,z,.166,.018,.103)
    hangers.push(x,0,z,x,1,z)
  }
  for(const side of [-1,1]){
    // A low pair of reels behind the feet forms the crossed lower pair.
    for(const wrist of [true,false]){
      const x=side*(wrist?4.14:2.58),z=wrist?-.55:-3.34,h=wrist?.31:.28
      const mount=new T.Matrix4().makeRotationY(Math.atan2(-x,-z))
      mount.setPosition(x,0,z)
      const guide=v(0,h,.264).applyMatrix4(mount)
      contact(x,z,1.55,1.55,.85)
      winches.push({mount,side,wrist,guide,h,start:v(),joint:v(),origin:v(),delay:wrist?0:.084})
      part(base,black,mount,0,.048,0,.72,.096,.78)
      part(base,iron,mount,0,.115,0,.63,.05,.67)
      for(const s of [-1,1]){
        part(base,iron,mount,s*.209,(h+.135)/2,0,.059,h-.04,.309)
        part(base,black,mount,s*.212,(h+.135)/2,.082,.063,h-.046,.101)
        part(drums,steel,mount,s*.21,h,0,.211,.043,.211,0,0,pi/2)
        part(drums,black,mount,s*.242,h,0,.176,.037,.176,0,0,pi/2)
        part(drums,steel,mount,s*.268,h,0,.055,.043,.055,0,0,pi/2)
        part(guides,iron,mount,s*.263,h,0,.14,.14,.14,0,pi/2)
        for(const j of [-1,1])part(drums,steel,mount,s*.268,.146,j*.26,.024,.022,.024)
        part(lamps,white,mount,s*.21,h-.079,.16,.043,.029,.017)
      }
      part(drums,iron,mount,0,h,0,.17,.416,.17,0,0,pi/2)
      for(let j=-4;j<=4;j++)part(drums,black,mount,j*.042,h,0,.184,.024,.184,0,0,pi/2)
      part(base,iron,mount,0,h,.19,.426,.132,.08)
      part(guides,white,mount,0,h,.266,.084,.084,.084)
      // The chain continues over the back of each low sheave. The wider
      // pair is visible well past the lip from the long stands.
      hang(v(0,h,-.18).applyMatrix4(mount),side*(wrist?8.68:6.44),wrist?-1.2:-7.92,wrist?.91:.68)
    }
    // Two near-vertical drops and a second, wider pair on the front.
    for(const inner of [true,false]){
      const x=side*(inner?1.34:3.32),z=inner?3.93:2.62
      hang(v(x,.123,z),side*(inner?1.75:7.23),inner?4.68:6.21,inner?.16:.71)
      part(drums,black,identity,x,.049,z,.135,.098,.135)
      part(drums,iron,identity,x,.109,z,.088,.043,.088)
      part(lamps,white,identity,x,.126,z,.134,.02,.077)
    }
  }
  const wires=new T.BufferGeometry()
  wires.setAttribute('position',new T.Float32BufferAttribute(hangers,3))
  const suspension=new T.LineSegments(wires,new T.LineBasicMaterial({color:0x333642}))
  suspension.name='链架吊索'
  suspension.position.y=pickup+.26
  root.add(suspension)
  for(let j=0;j<96;j++){
    const a=j*tau/96,x=sin(a),z=cos(a)
    part(base,j%4?black:iron,identity,x*2.21,.009,z*2.21,.138,.018,.19,0,a)
    part(lamps,white,identity,x*2.2,.021,z*2.2,j%4?.064:.105,.007,j%4?.022:.054,0,a)
    if(j%2===0)part(base,iron,identity,x*1.21,.006,z*1.21,.148,.012,.036,0,a)
  }
  const {body,bones}=form
  const attach=new T.Matrix4(),spin=new T.Matrix4(),pose=new T.Matrix4()
  const normal=v(0,0,1)
  function anchor(w,point,c){
    if(w.wrist){
      const arm=bones[w.side<0?'fore.R':'fore.L']
      arm.updateMatrix()
      attach.copy(arm.matrix)
      pin.set(0,-.237,0).applyMatrix4(attach)
      delta.subVectors(w.guide,pin)
      tangent.set(0,1,0).applyQuaternion(arm.quaternion)
      // When the forearm folds across the chest, turn the eye outward
      // and lead the first links over the sleeve. A nape pull goes behind.
      const cross=fade(-.1,.58,tangent.x*w.side)
      const rear=w.side<0?fade(.6,.91,c.elbow):0
      // Roll the chain over the elbow as the hand leaves the nape.
      // Blending straight across the elbow would cut through it.
      w.wrap=.23*cross*cos(rear*pi)
      w.arch=.23*cross*sin(rear*pi)
      delta.z+=23*w.wrap
      delta.y+=23*w.arch-1.02*fade(.18,.79,-tangent.x*w.side)
      delta.addScaledVector(tangent,-delta.dot(tangent)).normalize()
      point.copy(pin).addScaledVector(delta,.066)
    }else{
      bones.hips.updateMatrix()
      point.set(-w.side*.054,w.side<0?-.243:-.207,-.202).applyMatrix4(bones.hips.matrix)
    }
  }
  // Sample the two launch poses once, before the normal per-frame dress
  // pass. A direct seek after the break must not use the current hand.
  for(const delay of [0,.084]){
    const frame=sample(tracks[12].start+cageMarks.burst+delay)
    form.set(frame)
    for(const w of winches)if(w.delay===delay)anchor(w,w.origin,frame.effect)
  }
  function set(q){
    const c=q.effect?.cage?q.effect:null
    root.visible=!!c&&body.visible&&q.s>=10.65&&q.s<283.325
    edgeLights.visible=root.visible&&c.edge>0
    if(!root.visible)return
    const t=q.s,age=c.burst
    root.rotation.y=body.rotation.y
    suspension.scale.y=gridY-platform.position.y-suspension.position.y
    const light=1-c.dark
    const crimson=Math.max(c.red,c.pickup)
    cue.set(light*(.56+.18*c.pulse+.31*c.white)*(1-.92*c.pickup)*(1-.72*c.finale),crimson,c.impact+c.pulse*.48,t*.73)
    led.color.setRGB(.42,.68,1).lerp(color.setRGB(1,.008,.003),crimson)
      .multiplyScalar(light*(.22+.62*c.pulse+.83*c.white+.29*c.strain)*(1-.77*c.finale))
    lip.color.setRGB(1,.83,.57).lerp(color.setRGB(1,.032,.011),c.pickup)
      .multiplyScalar(c.edge*(1-.8*c.dark)*(1.66+.23*c.pulse+.63*c.white-.68*c.pickup))
    flash.color.setRGB(1.65,.45,.078)
    flash.opacity=1-fade(.23,.93,age)
    links.count=curtains.count=spool.count=fittings.count=cuffs.count=rings.count=sparks.count=0
    const hips=bones.hips
    hips.updateMatrix()
    const belt=hips.matrix
    // Broad enamel belt over the baked webbing, rear tongue and rivets.
    part(cuffs,white,belt,0,-.058,-.008,.207,.101,.162)
    for(const y of [-.108,-.008])part(cuffs,steel,belt,0,y,-.008,.209,.007,.164)
    part(fittings,steel,belt,0,-.061,.155,.148,.073,.016)
    part(fittings,white,belt,0,-.061,.166,.117,.052,.009)
    part(fittings,iron,belt,.029,-.059,.173,.039,.012,.008)
    part(fittings,white,belt,0,-.106,-.179,.06,.344,.019)
    part(fittings,steel,belt,0,-.263,-.183,.069,.038,.027)
    for(const s of [-1,1]){
      part(fittings,iron,belt,s*.103,.055,-.118,.068,.096,.044)
      part(fittings,steel,belt,s*.103,.077,-.143,.052,.009,.006)
      for(const y of [-.076,-.014,.044])part(fittings,steel,belt,s*.018,y,-.192,.008,.008,.006)
    }
    for(const [i,w] of winches.entries()){
      const {h,side,wrist,guide,joint}=w
      anchor(w,joint,c)
      if(wrist){
        part(cuffs,iron,attach,0,-.236,0,.059,.069,.059)
        for(const y of [-.27,-.202])part(cuffs,steel,attach,0,y,0,.061,.007,.061)
        pose.makeRotationFromQuaternion(twist.setFromUnitVectors(normal,tangent)).setPosition(joint)
        part(rings,steel,pose,0,0,0,.029,.029,.029)
      }else{
        // Rear eye on the opposite side of the tongue.
        const y=side<0?-.243:-.207
        part(fittings,white,belt,-side*.036,y,-.19,.076,.024,.018)
        part(rings,steel,belt,-side*.054,y,-.202,.033,.033,.033)
      }
      const released=age-w.delay,origin=released>=0?w.origin:joint
      const pull=fade(0,wrist?1.17:1.43,released),snap=fade(0,.28,released)
      const drift=sin(t*2.5+i)*(.082-.056*c.strain)
      const tension=clamp(c.strain+.15*c.pulse+.77*fade(246.18,246.6,t))
      const slack=(wrist?.37:.21)*(1-.83*tension)
      w.start.copy(origin).lerp(guide,pull)
      w.start.x+=side*.38*snap*(1-pull)
      const fall=Math.max(.047,origin.y+snap*.17-4.9*Math.max(0,released)**2)
      w.start.y=fall+(guide.y-fall)*fade(.63,1,pull)
      if(pull<1)run(links,w.start,guide,slack*(1-pull),drift*(1-pull),snap*(1-pull)*.114,t*10+i,wrist?.069:.08,
        wrist&&released<0?w:null)
      const rotation=(guide.distanceTo(origin)+2.7*pull)*5.65
      spin.makeRotationX(rotation).setPosition(0,h,0)
      pose.multiplyMatrices(w.mount,spin)
      for(const sign of [-1,1])for(let j=0;j<3;j++)
        part(spool,steel,pose,sign*.263,0,0,.014,.267,.021,j*pi/3)
      if(released>=0&&released<.93){
        for(let j=0;j<26;j++){
          const a=j*2.4+i*1.8,dt=released,velocity=1.2+1.5*sin(j*7)**2
          const y=origin.y+dt*(sin(a)*velocity+.7-5*dt)
          if(y>.034)part(sparks,white,identity,origin.x+dt*(side+cos(a)*velocity),y,
            origin.z+dt*sin(j*13)*1.63,.009,.08*(1-dt),.009,j,a,-a)
        }
      }
    }
    const retract=fade(.09,2.16,age)
    const transforms=links.instanceMatrix.array
    pads.count=winches.length
    for(let i=0;i<links.count;i++){
      const index=16*i+12,y=transforms[index+1]
      if(y<.34){
        const width=.103+y*.69
        contact(transforms[index],transforms[index+2],width,width,.69*(1-fade(.04,.34,y)))
      }
    }
    if(pads.count>winches.length)changed(pads)
    if(retract<1)for(const {foot,stop,phase,rise} of rows){
      const sway=.078*cos(t*.81+phase)+.36*sin(5*clamp(age,0,2.16))*retract
      run(curtains,foot,stop,0,sway,.099*retract,t*6+phase,.112,null,rise,retract)
    }
    for(const mesh of [links,curtains,spool,fittings,cuffs,rings,sparks]){
      mesh.visible=mesh.count>0
      if(mesh.visible)changed(mesh)
    }
  }
  return {root,set,links,curtains,winches}
}
