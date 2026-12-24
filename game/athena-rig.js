import * as T from './lib/three.module.min.js'
import {rigidPart,garmentDetail} from './garment.js'
import {deck} from './layout.js'
import {cartOffset,cartRise,plinthRise,railPose,routeLength} from './athena.js'

const {PI,sin,cos}=Math
export function joint(parent,x=0,y=0,z=0){
  const g=new T.Group()
  g.position.set(x,y,z)
  parent.add(g)
  return g
}

// Evaluate articulated props in local space and draw by geometry/material.
// The portrait camera sees the cast and lectern, never the track or truss.
export function assembly(scene,portrait){
  const root=new T.Group(),batches=new Map()
  const shapes={box:new T.BoxGeometry(),ball:new T.SphereGeometry(.5,18,12),
    pad:new T.CylinderGeometry(.5,.5,1,30),plate:new T.CylinderGeometry(.41,.5,1,10),
    point:new T.OctahedronGeometry(.5)}
  function add(parent,shape,material,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    if(!shapes[shape])shapes[shape]=rigidPart(shape,portrait)
    const key=material.id+'-'+shape
    if(!batches.has(key))batches.set(key,{shape,material,parts:[]})
    const g=joint(parent,x,y,z)
    g.scale.set(w,h,d)
    g.rotation.set(rx,ry,rz,'YXZ')
    batches.get(key).parts.push([g,new T.Color(color)])
    return g
  }
  function flush(){
    root.updateMatrixWorld(true)
    for(const b of batches.values()){
      if(!b.mesh){
        const mesh=b.mesh=new T.InstancedMesh(shapes[b.shape],b.material,b.parts.length)
        mesh.name=b.shape
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
        mesh.frustumCulled=false
        if(portrait)mesh.layers.enable(2)
        b.parts.forEach(([,c],i)=>mesh.setColorAt(i,c))
        scene.add(mesh)
      }
      b.parts.forEach(([g],i)=>b.mesh.setMatrixAt(i,g.matrixWorld))
      b.mesh.instanceMatrix.needsUpdate=true
    }
  }
  function detail(close){
    for(const g of Object.values(shapes))if(g.userData.wideCount!=null)garmentDetail(g,close)
  }
  return {root,add,flush,detail}
}

// Feet stay in carriage coordinates. Solve the bent leg against the ankle
// rather than changing a scale with the beat. All lengths are in metres.
const down=new T.Vector3(0,-1,0),upperLength=.405,lowerLength=.388
function legPose(parent,hips,k){
  const thigh=joint(parent),knee=joint(parent),shoe=joint(parent,k*.218,0,0)
  const ankle=shoe.position.clone()
  ankle.y=.093
  shoe.rotation.y=k*.16
  const axis=new T.Vector3(),pole=new T.Vector3(),unit=new T.Vector3()
  function set(){
    const hip=thigh.position.copy(hips.position)
    hip.x+=k*.092
    const d=axis.subVectors(ankle,hip).length()
    axis.multiplyScalar(1/d)
    pole.set(k*.23,0,1)
    pole.addScaledVector(axis,-axis.dot(pole)).normalize()
    const a=(upperLength**2-lowerLength**2+d*d)/(2*d)
    knee.position.copy(hip).addScaledVector(axis,a)
      .addScaledVector(pole,Math.sqrt(Math.max(0,upperLength**2-a*a)))
    thigh.quaternion.setFromUnitVectors(down,unit.subVectors(knee.position,hip).normalize())
    knee.quaternion.setFromUnitVectors(down,unit.subVectors(ankle,knee.position).normalize())
    thigh.rotateY(.09*k)
    knee.rotateY(.14*k)
  }
  return {thigh,knee,shoe,ankle,set}
}

// Right and left files mirror the drill so the spear always clears the
// lectern. The hold is measured at the centre of the fingers, not the wrist.
const vertical=new T.Vector3(0,1,0)
function drill(feet,hips,torso,arms,side,outer,wear){
  const lance=wear(feet,'lance'),shield=wear(feet,'roundel')
  const socket=new T.Vector3((outer?.6015:.257)*side,outer?-.054:0,outer?-.184:.564)
  // On the outer car both boots and the grip rest on the raised disc.
  // On the middle car leave the lectern plinth clear of both shields.
  const rest=new T.Vector3((outer?-.082:-.059)*side,.014,outer?-.376:-.399)
  const flat=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-PI/2)
  const from=new T.Vector3(),to=new T.Vector3(),axis=new T.Vector3(),pole=new T.Vector3()
  const goal=new T.Vector3(),aim=new T.Vector3(),grip=new T.Vector3(),mid=new T.Vector3()
  const local=new T.Quaternion(),u=new T.Quaternion(),v=new T.Quaternion(),pose=new T.Quaternion()
  const shaft=new T.Quaternion(),angles=new T.Euler()
  const hands=arms.map(({arm,cap,elbow,fist,k})=>{
    const spear=k===side
    const item=spear?lance:shield
    const contact=new T.Vector3(-k*.005,-.067,0)
    return {arm,cap,elbow,fist,k,spear,item,contact}
  })
  function apply(s,lag,march,phase,bend){
    const step=(a,b)=>T.MathUtils.smoothstep(s-lag,a,b)
    const band=(a,b,c,d)=>step(a,b)-step(c,d)
    const cross=band(42.4,43.65,46.9,48.8)+band(72.57,73.96,74.37,75.42)
    const raise=band(69.9,71.41,72.56,73.66)+band(89.48,91.05,94.02,95.4)
    const lower=band(100.42,102.01,105.42,106.3)+band(150.73,152.1,161.34,162.9)
    const stow=step(176.6,181.4),release=step(181.4,182.62)
    const rack=step(176.88,180.62)
    for(const {arm,cap,elbow,fist,k,spear,item,contact} of hands){
      const blend=1-release
      if(blend===0){
        if(spear){item.position.copy(socket);item.quaternion.identity()}
        else{item.position.copy(rest);item.quaternion.copy(flat)}
        continue
      }
      local.multiplyQuaternions(torso.quaternion,cap.quaternion)
      from.copy(arm.position).applyQuaternion(cap.quaternion).add(cap.position)
          .applyQuaternion(torso.quaternion).add(hips.position)
      const pulse=march*sin(phase+.46*k)
      if(spear){
        // Outside ranks swing transversely. Middle ranks direct the point
        // forward, keeping clear of the flank and of the other dancer.
        const roll=side*((outer?1.35:.49)*cross-.026-.029*pulse)
        shaft.setFromEuler(angles.set(.073+.035*pulse+(outer?.31:.72)*cross,0,roll,'XZY'))
        shaft.slerp(pose.identity(),rack)
        axis.copy(vertical).applyQuaternion(shaft)
        goal.set(k*(.318+.036*pulse),1.063+.07*pulse+.39*raise+.182*cross-.14*lower,
            .369+.037*pulse+.112*cross+.051*bend)
        goal.lerp(to.copy(socket).addScaledVector(vertical,1.21),rack)
      }else{
        shaft.setFromEuler(angles.set(-.17+.095*pulse-.14*raise,k*(.32-.16*cross),-.1*k*pulse,'YXZ'))
        goal.set(k*(outer?.247:.137),1.047+.075*pulse+.25*raise-.264*lower-.16*cross,
                 .353+.038*pulse+.11*raise+.045*bend)
        // Turn the rim edge-on, then carry it around the knee. The
        // release stays above the rear half of the platform.
        shaft.slerp(pose.setFromAxisAngle(vertical,k*1.49),stow)
        goal.lerp(to.set(k*.388,.852,.218-.473*step(180.28,181.39)),stow)
      }
      // Rotate the knuckles with the handle. Subtract its offset before
      // solving the two links, then carry the prop at the reachable point.
      pose.copy(shaft).multiply(flat)
      to.copy(goal).sub(aim.copy(contact).applyQuaternion(pose)).sub(from)
      const d=T.MathUtils.clamp(to.length(),.06,.55195)
      to.normalize()
      pole.set(k*(spear?.91:.48),-.8,-.54).addScaledVector(to,-to.dot(pole)).normalize()
      const a=(.305**2-.247**2+d*d)/(2*d)
      mid.copy(from).addScaledVector(to,a).addScaledVector(pole,Math.sqrt(Math.max(0,.305**2-a*a)))
      to.multiplyScalar(d).add(from)
      u.setFromUnitVectors(down,aim.subVectors(mid,from).normalize())
      v.setFromUnitVectors(down,aim.subVectors(to,mid).normalize())
      grip.copy(to).add(aim.copy(contact).applyQuaternion(pose))
      arm.quaternion.slerp(local.invert().multiply(u),blend)
      elbow.quaternion.slerp(u.invert().multiply(v),blend)
      fist.quaternion.slerp(v.invert().multiply(pose),blend)
      if(spear){
        item.quaternion.copy(shaft)
        const nearDeck=T.MathUtils.lerp(.066,socket.y+.03,rack)
        const h=Math.min(1.33,Math.max(.1,(grip.y-nearDeck)/Math.max(.05,axis.y)))
        item.position.copy(grip).addScaledVector(axis,-h).lerp(socket,release)
      }else{
        // At the cut to the red wall the shield rolls down beside the boot.
        const park=step(181.4,182.42)
        item.quaternion.copy(shaft).slerp(flat,park)
        item.position.copy(grip).lerp(rest,park)
        item.position.x+=k*.059*sin(PI*park)
        item.position.z-=.147*sin(PI*park)
      }
    }
  }
  return {apply,lance,shield,socket,hands}
}

// Instanced assets carry the roughness of each trim, not a single gloss
// across the white scarf, polished steel, boots and leather scales.
function paradeMaterial(){
  return new T.ShaderMaterial({
    uniforms:{cue:{value:new T.Vector4()}},vertexColors:true,side:T.DoubleSide,
    vertexShader:`
      attribute vec2 alloy;
      varying vec2 response;
      varying vec3 diffuse,world,normalW;
      void main(){
        mat3 m=mat3(instanceMatrix);
        vec3 norm=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
        normalW=normalize(m*(normal/norm));
        diffuse=color*instanceColor;
        response=alloy;
        vec4 p=instanceMatrix*vec4(position,1.);
        world=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 diffuse,world,normalW;
      varying vec2 response;
      uniform vec4 cue;
      void main(){
        float metal=response.x,rough=response.y;
        vec3 v=normalize(cameraPosition-world),n=normalize(normalW);
        if(dot(v,n)<0.)n=-n;
        vec3 k=normalize(vec3(.48,.91,.62));
        float key=max(0.,dot(k,n)),back=max(0.,dot(n,normalize(vec3(-.56,.51,-.73))));
        float rim=pow(1.-max(dot(n,v),0.),2.);
        vec3 r=reflect(-v,n);
        float width=.031+.17*rough;
        float bar=1.-smoothstep(.017,width+.043,abs(r.x+.38*r.y-.22));
        float ceiling=smoothstep(.18,.38,r.y)*(1.-smoothstep(.54,.78,r.y));
        float rail=1.-smoothstep(.008,width,abs(r.y+.29));
        float glint=pow(max(.0,dot(n,normalize(v+k))),mix(198.,8.,rough));
        vec3 red=vec3(1.,.12,.066)*cue.y;
        vec3 sky=vec3(.62,.79,1.);
        vec3 warm=vec3(1.,.926,.84);
        vec3 env=(.037+.84*ceiling)*sky+bar*(1.86+.87*cue.z)*warm+rail*(.73*sky+.89*red);
        vec3 cloth=diffuse*(vec3(.32+.18*cue.w)+.78*key*warm+.29*back*sky+.18*red*back);
        cloth+=.021*sky*rim+.014*glint+(.044*red+.018*sky)*back*back;
        vec3 shine=diffuse*(env+.18*key)+.47*glint*warm+rim*(.19*sky+.26*red);
        vec3 lit=mix(cloth,shine,metal);
        lit*=(.69+.16*cue.z+.21*cue.w)*cue.x;
        gl_FragColor=vec4(min(lit,vec3(2.8)),1.);
      }`
  })
}

export function athenaRig(scene){
  const group=joint(scene)
  group.name='我的雅典娜 · 巡行台'
  const {root,add,flush,detail}=assembly(group,true)
  root.position.y=deck.y
  const metal=new T.MeshPhongMaterial({specular:0x928783,shininess:46})
  const matte=new T.MeshPhongMaterial({specular:0x484755,shininess:19})
  const trim=new T.MeshBasicMaterial()
  const black=0x14141b,iron=0x484756,stone=0xc6b499
  // Pair of flush runner slots. Short chords avoid a moving dashed texture.
  const lanes=[]
  for(let i=0;i<416;i++){
    const p=railPose(i*routeLength/416),q=railPose((i+1)*routeLength/416)
    for(const o of [-.49,.49]){
      const x=p.x+o*sin(p.yaw),z=p.z+o*cos(p.yaw)
      const dx=q.x+o*sin(q.yaw)-x,dz=q.z+o*cos(q.yaw)-z
      lanes.push([x+.5*dx,deck.y+.034,z+.5*dz,Math.hypot(dx,dz)+.002,.014,.032,Math.atan2(-dz,dx)])
    }
  }
  const rail=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshPhongMaterial({color:0x262333,
    specular:0x847672,shininess:32}),lanes.length)
  const pivot=new T.Object3D()
  lanes.forEach(([x,y,z,w,h,d,a],i)=>{
    pivot.position.set(x,y,z);pivot.scale.set(w,h,d);pivot.rotation.y=a
    pivot.updateMatrix();rail.setMatrixAt(i,pivot.matrix)
  })
  rail.name='台沿双轨'
  group.add(rail)
  // The isolated portrait pass has no scenery. Give it a strip of the
  // apron below the travelling cars, with the contact shadows in rail space.
  const deckStrip=new T.Mesh(new T.PlaneGeometry(23,8),new T.ShaderMaterial({
    uniforms:{wash:{value:0}},
    vertexShader:`
      varying vec2 floorPos;
      void main(){
        floorPos=vec2(position.x,-position.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 floorPos;
      uniform float wash;
      void main(){
        vec2 c=abs(floorPos);
        float lip=smoothstep(3.08,3.12,c.y);
        float rail=exp(-abs(c.y-.49)*36.);
        float shadow=exp(-2.8*c.y*c.y)*exp(-pow(c.x/3.1,6.));
        vec3 surface=vec3(.035,.021,.028)*(1.-.87*shadow-.35*rail);
        float lights=exp(-abs(c.y-3.19)*34.)*pow(.5+.5*cos(floorPos.x*9.),4.);
        gl_FragColor=vec4(surface*(1.-.93*lip)+vec3(.93,.091,.035)*lights*wash,1.);
      }`
  }))
  deckStrip.rotation.order='YXZ'
  deckStrip.layers.set(2)
  group.add(deckStrip)
  const cars=[],guards=[]
  const armour=paradeMaterial()
  function wear(parent,name){
    return add(parent,name,armour,0xffffff,0,0,0,1,1,1)
  }
  function guard(parent,x,z,side,outer){
    const feet=joint(parent,x,0,z)
    const hips=joint(feet,0,.87,0),torso=joint(hips),helm=joint(torso,0,.661,0)
    const boots=[],arms=[],tabs=[]
    add(hips,'ball',matte,black,0,-.037,0,.36,.18,.247)
    wear(torso,'tunic')
    const scarf=wear(torso,'scarf')
    scarf.position.set(.01,.383,.166)
    wear(helm,'helm')
    add(hips,'pad',matte,0x221f25,0,-.012,0,.384,.084,.291)
    for(const y of [-.052,.018])add(hips,'pad',metal,iron,0,y,0,.389,.006,.3)
    add(hips,'plate',metal,0x847869,0,-.012,.15,.072,.015,.068,PI/2)
    for(let j=0;j<16;j++){
      const angle=PI*j/8
      const tab=joint(hips,.188*sin(angle),-.047,.142*cos(angle))
      tab.rotation.order='YXZ'
      tab.rotation.y=angle
      tab.scale.y=.93+.06*sin(5*angle)+.07*cos(4*angle)
      wear(tab,'tasset')
      tabs.push({tab,angle})
    }
    for(const k of [-1,1]){
      const cap=joint(torso,k*.228,.417,0)
      wear(cap,'mantle').rotation.y=k<0?PI:0
      const arm=joint(cap,0,-.016,0),elbow=joint(arm,0,-.305,0)
      wear(arm,'sleeve')
      wear(elbow,'bracer')
      const fist=joint(elbow,0,-.247,0)
      wear(fist,k===1?'gauntlet_L':'gauntlet_R')
      arms.push({arm,elbow,fist,cap,k})
      const leg=legPose(feet,hips,k)
      wear(leg.thigh,'cuisse')
      wear(leg.knee,'greave')
      wear(leg.shoe,'sabatons')
      boots.push(leg)
    }
    const props=drill(feet,hips,torso,arms,side,outer,wear)
    guards.push({feet,hips,torso,helm,arms,boots,side,outer,tabs,props,scarf})
  }
  for(const side of [-1,0,1]){
    const car=joint(root),w=side?1.405:2.56,d=side?1.38:1.555
    car.name=side?'护卫侧台':'讲台主车'
    cars.push({car,side,w,d})
    add(car,'box',matte,0x21202a,0,.139,0,w,.201,d)
    add(car,'box',metal,iron,0,.237,0,w+.005,.022,d+.005)
    add(car,'box',matte,black,0,.245,0,w-.04,.006,d-.04)
    for(const k of [-1,1]){
      for(const t of [-1,1]){
        add(car,'pad',matte,black,k*(w/2-.26),.091,.49*t,.163,.104,.163,PI/2)
        add(car,'box',metal,iron,k*(w/2-.067),.14,t*(d/2+.002),.058,.127,.01)
      }
      add(car,'box',trim,0xe2b48d,k*(w/2-.21),.212,d/2+.005,.245,.012,.011)
      add(car,'box',metal,black,0,.115,k*(d/2+.003),w*.64,.061,.009)
    }
    const top=joint(car,0,cartRise,0)
    if(side){
      add(top,'pad',matte,stone,0,.027,0,1.17,.054,1.17)
      guard(joint(top,0,.054,0),0,.044,side,true)
    }else{
      add(top,'pad',matte,stone,0,plinthRise/2,0,1.186,plinthRise,1.186)
      for(const h of [.023,.206,.272])add(top,'pad',metal,0xbca47f,0,h,0,1.198,.015,1.198)
      for(let i=0;i<16;i++){
        const a=PI*i/8
        add(top,'box',matte,0xa49580,.594*sin(a),.115,.594*cos(a),.006,.164,.004,0,a)
      }
      for(const k of [-1,1])guard(top,k*.896,-.127,k,false)
      const stand=joint(top,0,plinthRise,.399)
      for(const k of [0,1,2]){
        add(stand,'box',matte,stone,0,.037+k*.068,0,.54-.093*k,.074,.321-k*.048)
        add(stand,'box',matte,stone,0,.846+k*.069,0,.399+.117*k,.069,.27+.046*k)
      }
      add(stand,'box',matte,0xd8c4a7,0,.505,0,.262,.676,.187)
      for(let j=-2;j<=2;j++)add(stand,'box',matte,stone,j*.052,.503,.097,.028,.62,.027)
      add(stand,'box',metal,0xa48b64,0,1.022,0,.841,.031,.39)
      add(stand,'box',matte,stone,0,1.062,0,.886,.069,.422)
      add(stand,'box',matte,0xfff3da,0,1.104,.026,.324,.014,.198,0,.13)
      for(let j=-3;j<=3;j++)add(stand,'box',metal,0x756350,j*.082,.96,.184,.009,.091,.013)
      for(const side of [-1,1])for(let j=0;j<4;j++)
        add(stand,'box',matte,j%2?stone:0xbea582,side*(.137+j*.027),.786+j*.014,0,.024,.072,.143,0,0,.27*side)
      wear(stand,'finial').position.set(-.251,1.097,-.022)
    }
    for(const k of (side?[side]:[-1,1]))
      add(top,'pad',metal,iron,k*(side?.6015:1.153),.03,side?-.14:.437,.138,.06,.138)
  }
  function set(q){
    const e=q.effect
    group.visible=!!e?.athena&&e.live>.001
    if(!group.visible)return
    deckStrip.position.set(e.car.x,deck.y+.014,e.car.z)
    deckStrip.rotation.set(-PI/2,e.car.yaw,0)
    deckStrip.material.uniforms.wash.value=(.14+.49*e.bass+.23*e.edge)*(1-e.hush)
    for(const {car,side} of cars){
      const {x,z,yaw}=railPose(e.distance+cartOffset*side)
      car.position.set(x,0,z);car.rotation.y=yaw
    }
    const s=q.s,step=(a,b)=>T.MathUtils.smoothstep(s,a,b)
    for(const {hips,torso,helm,arms,boots,side,outer,tabs,props,scarf} of guards){
      const lag=(outer?.095:0)+.061*side
      const a=(e.phase-lag)*PI/2
      const dip=step(210.93+lag,212.09+lag)-step(212.77+lag,213.41+lag)
      const salute=step(213.13+lag,214.51+lag)-step(215.94+lag,217.1+lag)
      const march=(.43+.57*e.chorus)*(1-e.hush)
      const bend=.76*dip+.1*march*(.5+.5*cos(2*a))+.55*e.bow+.075*e.bass
      hips.position.y=.87-.123*bend
      hips.position.z=-.102*bend
      hips.position.x=.012*side*march*sin(a)
      torso.rotation.set(.05+.74*bend,.137*side*sin(a)*march,.14*side*dip)
      // The knot follows the sternum. The free ends hang closer to
      // vertical during a bow, with a staggered lateral swing on recovery.
      const swing=sin(a-.41+side*.37)
      scarf.rotation.set(-.088-.91*torso.rotation.x-.085*march*(1+cos(a*2)),
        .37*march*swing-.15*side,.11*swing*march-.53*torso.rotation.z-.34*side*salute,'ZXY')
      const attend=(step(140.81+lag,141.84+lag)-step(146.27+lag,147.68+lag))*(outer?.59:1)
      const look=step(214.44+lag,215.19+lag)-step(216.27+lag,217.08+lag)
      helm.rotation.set(.072+.27*bend-.18*attend-.085*look,
        -.19*side+.088*sin(a)-.43*side*attend+.227*side*look,.04*side*cos(a))
      for(const {arm,elbow,fist,cap,k} of arms){
        const swing=.5+.5*sin(a+k*side*1.62),lift=salute*(k===side?1:outer?.22:.045)
        cap.rotation.z=k*(.095*swing*march+.21*lift+.055*attend)
        fist.rotation.set(-.09-.25*swing*march,k*(.23+.61*lift),k*(.08+.21*lift))
        // Keep the inside hand below the lectern. Roll the outside
        // salute forward of the fixed spear as the elbow comes down.
        const inside=!outer&&k!==side
        const drive=march*swing*(inside?.53:1)
        const fan=inside?.29:.56
        const saluteTurn=outer&&k===side?.78*lift:0
        const wide=!outer&&k===side?.13:0
        arm.rotation.set(-.28-.58*drive+.71*bend-.33*lift,-k*saluteTurn,
          k*(.135+wide+.17*e.edge+fan*e.chorus*swing+1.97*lift)*(1-.6*dip),'YXZ')
        elbow.rotation.set(-.19-.73*drive-.15*e.bass+.26*dip,0,0)
      }
      props.apply(s,lag,march,a,bend)
      for(const leg of boots)leg.set()
      for(const {tab,angle} of tabs){
        const front=Math.max(0,cos(angle))
        const knee=boots[sin(angle)<0?0:1].knee.position
        const flex=Math.max(0,knee.z-hips.position.z-.018)
        tab.rotation.x=-.026-.82*front*flex/.405-.061*march*sin(a+angle*2)
        tab.rotation.z=.036*sin(a*2+angle)*march+.098*bend*sin(angle)
      }
    }
    trim.color.setScalar(.22+.61*e.bass+.32*e.edge)
    metal.emissive.setRGB(.009+.051*e.edge,.007+.042*e.edge,.013+.034*e.edge)
    armour.uniforms.cue.value.set(e.live,e.red,.46*e.bass+.54*e.edge,e.white)
    flush()
  }
  return {group,cars,guards,set,detail}
}
