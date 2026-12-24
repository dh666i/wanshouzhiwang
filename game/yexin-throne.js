import * as T from './lib/three.module.min.js'
import {sceptreAxis} from './yexin.js'
import {gridY} from './layout.js'

const tau=Math.PI*2
const up=new T.Vector3(0,1,0)
function place(parent,geo,mat,x=0,y=0,z=0){
  const m=new T.Mesh(geo,mat)
  m.position.set(x,y,z)
  m.layers.enable(2)
  parent.add(m)
  return m
}
function lathe(parent,material,profile,y=0){
  return place(parent,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),72),material,0,y)
}
function trim(parent,material,r,y,tube=.012){
  const o=place(parent,new T.TorusGeometry(r,tube,7,80),material,0,y)
  o.rotation.x=Math.PI/2
  return o
}
// Striped, frayed streamers. One continuous strip per wrist, and a longer
// split panel hanging from the sash. Gravity stays vertical when the arm
// turns. The folds and swing use song time so a seek has no settling lag.
function stripes(parent,side){
  const waist=side===0,cols=24,rows=46
  const geo=new T.BufferGeometry(),index=[],vertices=[],colors=[]
  const cream=new T.Color(0xfbf7f5),ink=new T.Color(0x201a2b)
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const at=j*(cols+1)+i
    vertices.push(0,0,0)
    const shade=(waist?Math.floor(i/3):Math.floor(j/4))%2?ink:cream
    colors.push(shade.r,shade.g,shade.b)
    if(i&&j)index.push(at-cols-2,at-cols-1,at,at-cols-2,at,at-1)
  }
  geo.setIndex(index)
  const pos=new T.Float32BufferAttribute(vertices,3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',pos)
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:4})
  const fabric=place(parent,geo,mat)
  fabric.name=waist?'王座 · 腰侧垂布':'王座 · 条纹袖饰'
  fabric.frustumCulled=false
  return (t,e,anchor)=>{
    const sit=e.sit
    fabric.position.copy(anchor.position)
    fabric.position.z+=e.step
    if(waist){
      fabric.position.x+=.135
      fabric.position.z+=.149
      fabric.position.y+=.039
    }else{
      fabric.position.x+=.05*side
      fabric.position.z+=.045
    }
    const phase=t*3.35+side*.9
    for(let j=0;j<=rows;j++){
      const v=j/rows
      const sweep=Math.sin(phase-3*v)
      for(let i=0;i<=cols;i++){
        const u=i/cols-.5
        const tuft=.01*Math.sin(i*53)+.006*Math.cos(i*29)
        const drape=waist?.785-.38*sit:.398-.049*sit
        const length=v*(drape+(.038*Math.sin(i*2.3)+tuft)*v**5)
        const ripple=.018*Math.sin(6*Math.PI*u+1.3*v+.4*sweep)
        const fringe=Math.abs(u)>.44?.038*Math.sin(j*39):0
        let x=(waist?.178:.094+.069*v+fringe)*u+.04*v*sweep
        let z=.03*v+.024*v*Math.cos(phase-4*v)+ripple
        let y=-length
        if(waist){
          x+=v*(.056+.111*sit)
          z+=sit*(.46*Math.sin(v*1.56)-.025)
          y+=.314*sit*Math.sin(v*2.52)
        }else{
          x+=side*v*(.061+.088*sit)
          z+=.046*v+.078*sit*v
        }
        pos.setXYZ(j*(cols+1)+i,x,y,z)
      }
    }
    pos.needsUpdate=true
    geo.computeVertexNormals()
  }
}
// Joined scalloped ribs. The upright centre folds down into two swept
// armrests. Round both lips back towards the spine to give the edge depth.
function shell(){
  const vertices=[],index=[]
  const n=144,h=42
  for(let j=0;j<=h;j++){
    const v=j/h
    for(let i=0;i<=n;i++){
      const a=(i/n-.5)*3.88
      const peak=.5+.5*Math.cos(18*a)
      const fan=Math.cos(.75*a)
      const lip=v**7
      const flute=.5+.5*Math.cos(18*a+.8*Math.sin(6*v))
      const centre=Math.exp(-((a/.5)**4))
      const height=.78+fan*(1.39+.4*peak**3+.14*Math.cos(6*a))+.09*Math.cos(a*5)
        -centre*(.28+.4*peak**3)
      const r=.58+.24*v+.14*lip+.106*flute+.067*Math.cos(v*8-a*3)
      const x=Math.sin(a)*r*(1+.23*v)
      const z=-.05-Math.cos(a)*r+.19*Math.sin(v*5)*fan+.15*lip
      const y=.06+v*(height-.06)
      vertices.push(x,y,z)
      if(j&&i){
        const p=j*(n+1)+i,q=p-n-1
        index.push(q-1,q,p,q-1,p,p-1)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// A single deep notch between the two horns. Each horizontal section
// gives height, inner and outer edge, depth, and the thickness of the ridge.
// The two halves meet at the centre above and below the opening.
function crest(){
  const sections=[
    [1.58,0,.47,-.78,.06], [1.71,0,.57,-.71,.142],
    [1.82,0,.483,-.711,.206], [1.91,0,.448,-.746,.164],
    [1.959,.127,.538,-.733,.159], [2.017,.137,.435,-.743,.178],
    [2.135,.181,.479,-.786,.166], [2.096,0,.385,-.81,.16],
    [2.22,0,.412,-.836,.149], [2.249,.155,.34,-.857,.123],
    [2.371,.214,.362,-.853,.084], [2.56,.29,.369,-.841,.046],
    [2.746,.374,.377,-.822,.003]
  ]
  const ring=[[0,.48],[.14,.83],[.37,1],[.61,.69],[.8,.82],[1,.11],[.72,-.56],[.2,-.74],[0,-.28]]
  const vertices=[],index=[],n=ring.length
  for(const sign of [-1,1]){
    for(let j=0;j<sections.length;j++){
      const [y,left,right,z,depth]=sections[j]
      const offset=vertices.length/3
      for(let i=0;i<n;i++){
        const [u,w]=ring[i]
        const x=left+u*(right-left)
        const jag=depth*Math.sin(17*j+7*i)*u
        // Dip the bridge into the opening, leaving the outside edges rising.
        const slope=j===6?.09:j===7?.165:j===8?.084:j===9?.11:0
        vertices.push(sign*x,y+u*slope+.18*jag,z+w*depth+.12*jag)
        if(j){
          const p=offset+i,q=offset+(i+1)%n
          index.push(p-n,q-n,q,p-n,q,p)
        }
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

export function throneRig(floor,form){
  const root=new T.Group(),chair=new T.Group(),staff=new T.Group()
  root.name='野心 · 起吊圆台'
  chair.name='野心 · 白色王座'
  staff.name='野心 · 黑银权杖'
  floor.add(root)
  root.add(chair,staff)
  // Shade the bone-white shell separately from the arena strobes. A
  // diffuse white material would clip whenever the follow spot hits it.
  const ivory=new T.ShaderMaterial({side:T.DoubleSide,
    uniforms:{key:{value:new T.Color()},rim:{value:new T.Color()}},
    vertexShader:`
      varying vec3 n,eye,local;
      varying float y;
      void main(){
        n=normalMatrix*normal;
        local=position;
        vec4 mv=modelViewMatrix*vec4(position,1.);
        eye=-mv.xyz;
        y=(modelMatrix*vec4(position,1.)).y;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform vec3 key,rim;
      varying vec3 n,eye,local;
      varying float y;
      void main(){
        vec3 v=normalize(eye);
        vec3 normal=normalize(n);
        if(dot(normal,v)<0.)normal=-normal;
        float front=max(0.,dot(normal,normalize(vec3(-.67,.62,.52))));
        float sheen=pow(1.-clamp(dot(normal,v),0.,1.),2.);
        float kick=pow(max(0.,dot(normal,normalize(vec3(.62,.68,.14)))),2.);
        float base=.55+.45*smoothstep(9.49,10.05,y);
        float grain=sin(88.*local.y+sin(dot(local,vec3(21.,36.,17.)))*1.6);
        float stain=sin(dot(local,vec3(21.,35.,16.))+grain*.3)+sin(40.*local.x+9.*local.z);
        float pits=sin(110.*local.x+7.*grain)*sin(127.*local.z+6.*stain);
        vec3 bone=vec3(.88,.784,.684)*(.94+.024*grain+.047*stain+.052*pits);
        gl_FragColor=vec4((key*(.19+.73*front)*bone+rim*(.36*sheen+.32*kick))*base,1.);
      }`})
  const silk=new T.MeshPhongMaterial({color:0x423338,shininess:8})
  const gold=new T.MeshPhongMaterial({color:0x985623,specular:0xc89d69,shininess:36})
  const steel=new T.MeshPhongMaterial({color:0x312e38,specular:0xc4ac89,shininess:45})
  const glint=new T.MeshBasicMaterial()
  const base=lathe(chair,steel,[[0,-.25],[1.39,-.25],[1.77,-.13],[1.77,-.035],[1.7,0],[0,0]])
  base.material.side=T.DoubleSide
  trim(chair,gold,1.774,-.075,.021)
  trim(chair,glint,1.771,-.114,.013)
  trim(chair,gold,1.53,.007)
  const back=place(chair,shell(),ivory)
  back.name='王座 · 弧面骨翼'
  const padded=new T.SphereGeometry(1,48,24)
  const shadows=new T.MeshBasicMaterial({color:0x0a0606,transparent:true,opacity:.68,depthWrite:false})
  const soles=[-1,1].map(()=>place(chair,new T.CircleGeometry(1,28),shadows))
  for(const pad of soles){
    pad.rotation.x=-Math.PI/2
    pad.scale.set(.092,.173,1)
  }
  place(chair,padded,silk,0,.362,-.16).scale.set(.56,.105,.386)
  place(chair,padded,silk,0,.94,-.59).scale.set(.54,.677,.118)
  lathe(chair,ivory,[[0,.006],[.64,.006],[.59,.06],[.45,.16],[.43,.26],[.55,.366],[0,.366]]).position.z=-.196
  for(const sign of [-1,1]){
    const line=new T.CatmullRomCurve3([
      [.34,1.9,-.88],[.75,1.67,-.66],[.87,1.13,-.26],[.67,.69,.03],
      [.54,.617,.37],[.62,.36,.31],[.77,.11,.21],[.94,.07,.42]
    ].map(([x,y,z])=>new T.Vector3(sign*x,y,z)))
    const arm=place(chair,new T.TubeGeometry(line,40,.105,12,false),ivory)
    arm.name=sign<0?'王座 · 持杖侧扶手':'王座 · 另一侧扶手'
    const claw=place(chair,new T.ConeGeometry(.11,.47,12),ivory,sign*1.044,.173,.55)
    claw.rotation.set(.78,0,-sign*.91)
  }
  const ropeMat=new T.MeshPhongMaterial({color:0x29242a,specular:0x897a66})
  const lines=new T.Group()
  lines.name='野心 · 四点悬吊'
  root.add(lines)
  const link=new T.TorusGeometry(.025,.007,5,10)
  const chain=new T.InstancedMesh(link,steel,4*41)
  const pin=new T.Object3D()
  let k=0
  for(const sign of [-1,1])for(const side of [-1,1]){
    const x=sign*1.32,z=side*1.095
    place(lines,new T.CylinderGeometry(.015,.015,1,7),ropeMat,x,.5,z)
    for(let i=0;i<41;i++){
      pin.position.set(x,.055+i*.078,z)
      pin.rotation.y=(i%2)*Math.PI*.5+.4
      pin.scale.y=1.81
      pin.updateMatrix()
      chain.setMatrixAt(k++,pin.matrix)
    }
    place(chair,new T.CylinderGeometry(.04,.063,.097,9),gold,x,.044,z)
    place(chair,new T.CylinderGeometry(.046,.049,.135,9),steel,x,3.25,z)
    if(sign>0){
      const rail=place(chair,new T.CylinderGeometry(.006,.006,2*x,5),steel,0,.62,z)
      rail.name=side>0?'王座 · 前护栏':'王座 · 后护栏'
      rail.rotation.z=Math.PI/2
    }
  }
  chair.add(chain)
  place(chair,crest(),ivory).name='王座 · 双角骨冠'
  const socket=new T.MeshPhongMaterial({color:0x1a1217,shininess:3})
  place(chair,padded,socket,0,2.038,-.855).scale.set(.236,.158,.056)
  const black=new T.MeshPhongMaterial({color:0x181420,specular:0xc8bdb5,shininess:55})
  const silver=new T.MeshPhongMaterial({color:0x635866,specular:0xe9eeff,shininess:32})
  const jewel=new T.MeshPhongMaterial({color:0x400f1e,specular:0xb56864,shininess:36})
  const tassels=[-1,1,0].map(side=>stripes(root,side))
  const studs=new T.InstancedMesh(new T.SphereGeometry(.0086,7,5),silver,2*3*12)
  studs.layers.enable(2)
  let stud=0
  pin.scale.setScalar(1)
  pin.rotation.set(0,0,0)
  for(const side of [-1,1])for(let row=0;row<3;row++)for(let j=0;j<12;j++){
    const v=j/11,x=.042+row*.049+.044*v,y=.036+v*.338
    const radius=.163+.043*v
    const z=(.134+.027*v)*Math.sqrt(Math.max(0,1-(x/radius)**2))
    pin.position.set(side*x,y,z+.007)
    pin.updateMatrix()
    studs.setMatrixAt(stud++,pin.matrix)
  }
  root.add(studs)
  // Grip at the origin. The stem terminates in a fluted cage with a
  // polished core. End-stop on the ferrule keeps it above the platform.
  lathe(staff,black,[[0,-.91],[.012,-.91],[.026,-.84],[.015,-.81],[.016,-.14],
    [.027,-.116],[.027,-.096],[.016,-.081],[.015,.057],[.024,.065],[.05,.09],[.04,.126],[0,.126]])
  for(const y of [-.083,-.076,.053,.058])trim(staff,silver,.016,y,.0017)
  const core=place(staff,padded,jewel,0,.167,0)
  core.scale.set(.066,.084,.066)
  const thread=new T.InstancedMesh(new T.TorusGeometry(.016,.0036,5,10),silver,48)
  for(let i=0;i<48;i++){
    pin.position.set(0,-.8+i*.0136,0)
    pin.scale.setScalar(1)
    pin.rotation.set(1.47,i*.85,0,'YXZ')
    pin.updateMatrix()
    thread.setMatrixAt(i,pin.matrix)
  }
  staff.add(thread)
  for(let j=0;j<5;j++){
    const a=tau*j/5
    const path=[[.025,.023],[.069,.067],[.081,.122],[.054,.168],[.081,.227]]
      .map(([r,y])=>new T.Vector3(r*Math.cos(a+4.5*y),y+.076,r*Math.sin(a+4.5*y)))
    place(staff,new T.TubeGeometry(new T.CatmullRomCurve3(path),14,.015,8,false),silver)
    const tip=place(staff,new T.ConeGeometry(.022,.082,9),jewel)
    tip.position.copy(path.at(-1))
    tip.quaternion.setFromUnitVectors(up,path.at(-1).clone().sub(path.at(-2)).normalize())
  }
  const boots=[form.bones['boot.R'],form.bones['boot.L']]
  const hand=form.bones['hand.R'],grip=new T.Vector3(),direction=new T.Vector3()
  function set(q){
    const e=q.effect
    root.visible=!!e?.yexin&&form.body.visible
    if(!root.visible)return
    root.position.y=e.seatY
    root.rotation.y=form.body.rotation.y
    lines.scale.y=gridY-.05-floor.position.y-e.seatY
    const level=(.015+e.glow*(.48+.31*e.fan+.3*e.eye+.4*e.gold))*(1-.68*e.crimson)
    const key=ivory.uniforms.key.value
    key.setRGB(.79,.758-.722*e.crimson,.84-.787*e.crimson).multiplyScalar(level)
    ivory.uniforms.rim.value.setRGB(.98,.82-.67*e.crimson,.67-.58*e.crimson).multiplyScalar(level)
    silk.emissive.copy(key).multiplyScalar(.13)
    gold.emissive.setRGB(.25,.092,.015).multiplyScalar(.17+level)
    glint.color.setRGB(1,.76,.47).multiplyScalar(level*.84)
    silver.emissive.setRGB(.075,.069,.083).multiplyScalar(level)
    jewel.emissive.setRGB(.082,.004,.013).multiplyScalar(level)
    studs.position.copy(form.bones.chest.position)
    studs.position.z+=e.step
    studs.quaternion.copy(form.bones.chest.quaternion)
    tassels[0](q.s,e,hand)
    tassels[1](q.s,e,form.bones['hand.L'])
    tassels[2](q.s,e,form.bones.hips)
    for(let i=0;i<2;i++){
      const foot=boots[i]
      soles[i].position.set(foot.position.x,.003,foot.position.z+e.step+.059)
      soles[i].rotation.z=foot.rotation.y
    }
    grip.copy(hand.position)
    grip.z+=e.step
    grip.add(direction.set(0,-.07425,0).applyQuaternion(hand.quaternion))
    staff.position.copy(grip)
    staff.quaternion.setFromUnitVectors(up,sceptreAxis(e,hand.position.y,direction))
  }
  return {set,root,lines,staff}
}
