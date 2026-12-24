import * as T from './lib/three.module.min.js'
import {rigidPart,garmentDetail} from './garment.js'
import {deck,gridY,deckHeight} from './layout.js'
import {fade} from './show.js'
import {flightAt,soloAt} from './luo-cues.js'

const {sin,cos,PI}=Math
const v=(...p)=>new T.Vector3(...p)
const up=v(0,1,0)
const localFloor=(x,z,lift)=>deckHeight(Math.max(Math.abs(x),Math.abs(z))<deck.half?lift:0)
const rotation=p=>new T.Euler(p.pitch,p.yaw,p.bank,'ZXY')
function wristAt(p,s,t,solo=false){
  const wave=sin(2.38*t+s)
  if(solo)return v(s*(.4+.21*sin(t*1.3)),.23+.25*wave,.26+.11*cos(t*1.43))
  // Left hand carries the hoop. Right hand gathers flowers from the bowl.
  const hand=s<0?v(-.7-.09*wave,.51+.13*wave,.17).lerp(v(-.26,1.06,.17),p.cast).lerp(v(.22,.31,.32),p.scoop):
    v(.56-.23*p.scoop,.59+.16*wave-.15*p.cast,.32)
  const shoulder=v(.177*s,.411,0)
  return hand.sub(shoulder).clampLength(.2,.65).add(shoulder)
}
export function releaseAt(t,id){
  const p=flightAt(t,id)
  return wristAt(p,-1,t).applyEuler(rotation(p)).add(v(p.x,p.y,p.z))
}
function link(mesh,a,b,length){
  const dir=a.clone().sub(b)
  mesh.position.lerpVectors(a,b,.5)
  mesh.scale.y=dir.length()/length
  mesh.quaternion.setFromUnitVectors(up,dir.normalize())
}
function ribbon(root,name,color){
  const geo=new T.PlaneGeometry(1,1,6,42),colors=[]
  for(let i=0;i<=42;i++)for(let j=0;j<7;j++){
    const f=(1-.41*(i/42)**2)*([.57,.98,.6,.87,.64,.98,.54][j])
    const edge=j===0||j===6
    colors.push(f*(edge?1.26:1),f*(edge?1.15:1),f*(edge?.8:1))
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.attributes.position.setUsage(T.DynamicDrawUsage)
  const cloth=new T.Mesh(geo,new T.MeshBasicMaterial({color,vertexColors:true,transparent:true,opacity:.81,side:T.DoubleSide,depthWrite:false}))
  cloth.material.forceSinglePass=true
  cloth.name=name;cloth.layers.enable(2);cloth.frustumCulled=false
  root.add(cloth)
  return cloth
}

// A trail is sampled in world space. Limit each step to the length of one
// cloth panel, even at full trolley speed, and let the tail pool on landing.
function stream(cloth,anchor,j,t,history,lift,solo){
  const points=cloth.geometry.attributes.position,side=j%2?1:-1
  const length=solo?1.36:j<2?2.54:3.52
  const prev=anchor.clone(),next=v(),a=history[0]
  for(let i=0;i<=42;i++){
    const f=i/42,h=history[i],w=9*f-t*2.8+j*.81
    const spin=w+.71*cos(2*f+t*1.14)
    const along=f*length,away=side*(.72+.4*cos(w))+.19*sin(t+side)
    next.set(anchor.x+(h.x-a.x)*.9+f*away,anchor.y+(h.y-a.y)*.4-along*(.85+.12*sin(w)),anchor.z+(h.z-a.z)-f*(.5+.53*sin(w*.67)))
    next.sub(prev).clampLength(0,length/42).add(prev)
    const base=localFloor(next.x,next.z,lift)+.024
    if(next.y<base){
      next.y=base
      next.x+=side*length/95
      next.z-=length/93
    }
    prev.copy(next)
    const width=.033+(.081+.062*sin(PI*f))*fade(0,.28,f)
    for(let k=0;k<7;k++){
      const u=k/3-1,edge=width*u
      const fold=width*(1-u*u)*(.36+.16*cos(2.64*k+.81*w))*fade(0,.12,f)
      points.setXYZ(i*7+k,next.x+edge*cos(spin)-fold*sin(spin),Math.max(base,next.y+edge*.42*sin(w)),next.z+edge*sin(spin)+fold*cos(spin))
    }
  }
  points.needsUpdate=true
}
export function silkDancers(root,{portrait,bronze,red,gloves,boot,drape}){
  const satin=(color,emissive)=>new T.MeshPhongMaterial({color,emissive,specular:0x584138,shininess:29,side:T.DoubleSide})
  const cream=satin(0xc8b6a5,0x382624),blush=satin(0xca697e,0x461728),jade=satin(0x47b1ae,0x103134)
  const roseGold=satin(0xd47454,0x772f22)
  const gauze=new T.MeshPhongMaterial({color:0xf6c4c4,emissive:0x542938,transparent:true,opacity:.35,side:T.DoubleSide,depthWrite:false})
  gauze.forceSinglePass=true
  const gold=satin(0xeeba63,0x7a4111)
  const face=rigidPart('flight'),silhouette=drape([[-.03,.158],[.074,.154],[.224,.147],[.34,.193],[.407,.204],[.444,.17],[.483,.077]],.034)
  const skirt=drape([[-.96,.383],[-.89,.38],[-.7,.342],[-.44,.302],[-.18,.225],[.036,.166,.26]],.092,15)
  const hem=drape([[-.943,.389],[-.928,.391],[-.907,.39]],.092,15)
  const over=drape([[-.83,.409],[-.73,.396],[-.54,.366],[-.24,.295],[-.12,.236],[.023,.181]],.109,13)
  const fringe=over.attributes.position
  for(let i=0;i<fringe.count;i++){
    const a=Math.atan2(fringe.getX(i),fringe.getZ(i)),y=fringe.getY(i)
    fringe.setY(i,y+(.26+.23*cos(3*a))*Math.max(0,-y)**2)
  }
  over.computeVertexNormals()
  const wrap=drape([[-.014,.181],[.005,.185],[.085,.174],[.1,.167]],.026)
  const sleeve=drape([[-.171,.087],[-.156,.094],[-.11,.078],[.02,.089],[.11,.119],[.15,.103],[.18,.034]],.064)
  const cuff=drape([[-.16,.056],[-.13,.063],[-.097,.078],[-.08,.082],[.07,.083],[.15,.089],[.17,.053]],.047)
  const rose=new T.SphereGeometry(1,10,7)
  const cord=new T.CylinderGeometry(.0036,.0036,1,5)
  const heads=[]
  function make(id){
    const wire=new T.MeshBasicMaterial({color:0x615c68,transparent:true,opacity:.54,depthWrite:false})
    const solo=id===2,name=['飞天','飞天乙','白衣'][id]
    const body=new T.Group()
    body.name=name;root.add(body)
    const put=(geo,material,x=0,y=0,z=0,parent=body)=>{
      const m=new T.Mesh(geo,material)
      m.position.set(x,y,z);m.layers.enable(2);parent.add(m)
      return m
    }
    const head=put(face,portrait,0,.644,0)
    head.name=name+' · 发髻'
    heads.push(head)
    put(new T.TorusGeometry(.071,.005,7,40),gold,0,.174,-.057,head).rotation.x=1.45
    put(new T.CylinderGeometry(.048,.063,.128,22),cream,0,.511,0)
    put(silhouette,solo?cream:jade).scale.z=.77
    put(wrap,solo?red:blush).scale.z=.84
    put(drape([[.083,.178],[.095,.18]],.026),gold).scale.z=.84
    const train=put(skirt,solo?cream:blush)
    train.scale.z=1.01
    put(hem,gold,0,0,0,train)
    if(!solo)put(over,gauze,0,0,0,train)
    const bead=new T.SphereGeometry(1,7,5)
    const gems=new T.InstancedMesh(bead,gold,56)
    const petals=new T.InstancedMesh(bead,gold,20)
    const jewel=new T.Object3D()
    for(let i=0;i<76;i++){
      const s=i%2?1:-1,a=i/76*2*PI
      if(i<20){
        const b=PI*i/10
        jewel.position.set(.028*cos(b)+s*.112,.138+.031*sin(b),.071)
        jewel.scale.set(.013,.016,.009)
      }else if(i<36){
        const b=(i-20)/15
        jewel.position.set(.244*(b-.5),.415-.129*sin(b*PI),.168-.033*(2*b-1)**2)
        jewel.scale.set(.009,.012+.009*sin(b*PI),.009)
      }else{
        jewel.position.set(.19*sin(a*1.9),.012-.031*cos(a*7.6),.163*cos(a*1.9))
        jewel.scale.set(.009,.015,.009)
      }
      jewel.updateMatrix()
      if(i<20)petals.setMatrixAt(i,jewel.matrix)
      else gems.setMatrixAt(i-20,jewel.matrix)
    }
    petals.layers.enable(2);head.add(petals)
    gems.layers.enable(2);body.add(gems)
    const arms=[],legs=[],pins=[],cords=[],drops=[]
    for(const [k,s] of [-1,1].entries()){
      put(rose,solo?red:roseGold,s*.108,.135,.048,head).scale.set(.037,.034,.037)
      const pin=new T.Group()
      pin.name=name+(k?' · 左坠':' · 右坠')
      pin.position.set(s*.129,.119,.056)
      head.add(pin);drops.push(pin)
      put(rose,gold,0,-.048,0,pin).scale.set(.006,.052,.006)
      put(rose,jade,0,-.113,0,pin).scale.set(.011,.022,.011)
      put(rose,cream,0,-.139,0,pin).scale.set(.006,.01,.006)
      const path=new T.CatmullRomCurve3([v(s*.098,.472,.055),v(s*.139,.383,.109),v(s*.091,.228,.136),v(s*.038,.108,.128)])
      put(new T.TubeGeometry(path,14,.012,6),solo?red:gold)
      const fore=put(cuff,cream)
      put(new T.CylinderGeometry(.069,.066,.021,16),gold,0,-.133,0,fore)
      const hand=put(gloves[k],cream)
      hand.name=name+(k?' · 握篮':' · 抛花')
      arms.push([put(sleeve,solo?cream:blush),fore,hand])
      legs.push([put(new T.CylinderGeometry(.092,.074,.48,12),cream),
        put(new T.CylinderGeometry(.071,.049,.46,12),cream),put(boot,solo?cream:jade)])
      pins.push(hand)
      if(!solo)cords.push(put(cord,wire,0,0,0,root))
    }
    for(const s of [-1,1]){
      const knot=put(rose,gold,s*.143,.052,-.065)
      knot.name=name+(s<0?' · 右结':' · 左结')
      knot.scale.set(.023,.026,.02);pins.push(knot)
    }
    const basket=new T.Group()
    if(!solo){
      basket.name=name+' · 花篮';body.add(basket)
      put(new T.TorusGeometry(.188,.012,8,32,PI),gold,0,-.188,0,basket)
      put(drape([[-.32,.058],[-.313,.113],[-.28,.16],[-.198,.196],[-.184,.19]],.027,26),bronze,0,0,0,basket)
      put(new T.TorusGeometry(.195,.016,8,36),gold,0,-.193,0,basket).rotation.x=PI/2
      const buds=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),satin(0xffebe1,0x30120d),135)
      const sprig=new T.Object3D()
      for(let i=0;i<135;i++){
        const a=Math.floor(i/5)*2.4,r=.19*Math.sqrt(i/135),b=2*PI*i/5
        sprig.position.set(r*cos(a)+.031*cos(b),-.14-.043*(r/.19)**2+.052*cos(4*a),r*sin(a)+.031*sin(b))
        sprig.rotation.set(.48*cos(a),-b,.63*sin(a+b))
        sprig.scale.set(.043,.038,.028);sprig.updateMatrix()
        buds.setMatrixAt(i,sprig.matrix);buds.setColorAt(i,new T.Color([0xff698c,0xffd672,0xffd7d7,0xff906d][Math.floor(i/5)%4]))
      }
      buds.layers.enable(2);basket.add(buds)
    }
    const shadow=put(new T.CircleGeometry(.52,24),new T.MeshBasicMaterial({color:0x110709,transparent:true,depthWrite:false}),0,0,0,root)
    shadow.rotation.x=-PI/2
    const cloth=(solo?[0xefa166,0xc1382b]:[0xffe3de,0xffacad,0x8ee9ec,0xff899d]).map((c,j)=>
      ribbon(root,name+' · '+['右袖','左袖','右腰','左腰'][j],c))
    // A light fade must leave the silhouette, cable lengths and pins intact.
    // Own the materials per dancer so the lead and the ensemble stay lit.
    const palette=new Map()
    body.traverse(o=>{
      if(!o.isMesh)return
      if(!palette.has(o.material)){
        const local=o.material.clone()
        local.alphaHash=!local.transparent
        palette.set(o.material,local)
      }
      o.material=palette.get(o.material)
    })
    const sample=solo?soloAt:t=>flightAt(t,id)
    return (t,lift)=>{
      const p=sample(t),ground=localFloor(p.x,p.z,lift)
      body.visible=shadow.visible=p.weight>0
      for(const mesh of [...cloth,...cords])mesh.visible=body.visible
      if(!body.visible)return
      body.position.set(p.x,p.y+ground-deck.y,p.z)
      body.rotation.copy(rotation(p))
      // Look down to gather petals, lift towards the tossing hand, then
      // let the pendant trail the changing bank. This is a pure function
      // of the original clock, including on a backwards seek.
      const reach=p.cast,down=p.scoop,phase=t*2.36+id*.84
      head.rotation.set(.24*down-.23*reach+.048*sin(phase)-.35*p.pitch,
        .31*down-.34*reach+.17*sin(.62*phase),-.26*p.bank+.043*cos(phase),'ZXY')
      for(const [k,m] of drops.entries()){
        const sign=2*k-1
        const arc=-.61*(p.bank+head.rotation.z)+.086*sin(phase*2.41+k*.19)-.097*reach
        m.rotation.set(-.55*(p.pitch+head.rotation.x)+.066*cos(phase*2.61),
          0,sign*Math.max(-.096,sign*arc))
      }
      for(const [source,local] of palette)local.opacity=source.opacity*p.weight
      wire.opacity=.54*p.weight
      shadow.position.set(p.x,ground+.012,p.z)
      shadow.material.opacity=.52*(1-.87*p.high)*p.weight
      const step=solo?sin(t*8.24)*Math.min(1,Math.abs(soloAt(t+.32).x-soloAt(t-.32).x)*2):0
      train.rotation.set(-.04*step+.065*p.high,.085*sin(4*t),.048*p.high*sin(t*2))
      for(const [k,s] of [-1,1].entries()){
        const [sleeve,fore,hand]=arms[k]
        const shoulder=v(s*.177,.411,0),wrist=wristAt(p,s,t,solo)
        const d=wrist.clone().sub(shoulder),pole=v(s*.43,-1,-.68)
        pole.addScaledVector(d,-pole.dot(d)/d.lengthSq()).normalize()
        const elbow=shoulder.clone().lerp(wrist,.5).addScaledVector(pole,Math.sqrt(.326**2-d.lengthSq()*.25))
        link(sleeve,shoulder,elbow,.33);link(fore,elbow,wrist,.306)
        hand.position.copy(wrist);hand.quaternion.copy(fore.quaternion)
        const [thigh,leg,foot]=legs[k],bend=p.high*(.48+.39*sin(t*2+s))
        const hip=v(.075*s,-.026,0),knee=v(.088*s,-.472+.11*bend,.078*bend+.078*step*s)
        const ankle=v(.108*s,-.918+.21*bend+.082*Math.max(0,s*step),-.251*bend+s*step*.147)
        link(thigh,hip,knee,.46);link(leg,knee,ankle,.44)
        foot.position.copy(ankle);foot.position.y-=.10-.067*p.high;foot.rotation.x=.82*p.high
        foot.scale.set(.84,.7,.87)
      }
      if(!solo){
        basket.position.copy(arms[1][2].position)
        basket.quaternion.copy(body.quaternion).invert()
        basket.rotateY(p.yaw+.32*sin(t*3));basket.rotateZ(.31*sin(t*2)-.52*p.bank)
        for(const [i,s] of [-1,1].entries()){
          const hitch=v(s*.148,.11,-.12).applyQuaternion(body.quaternion).add(body.position)
          link(cords[i],v(p.x+.31*s,gridY,p.z),hitch,1)
        }
      }
      body.updateMatrixWorld(true)
      const history=Array.from({length:43},(_,i)=>sample(t-i*(solo?.47:1.03)/42))
      for(const [j,m] of cloth.entries()){
        const pin=pins[j].getWorldPosition(v())
        stream(m,pin,j,t,history,lift,solo)
        m.material.opacity=.79*p.weight
      }
    }
  }
  const cast=[0,1,2].map(make)
  function play(t,lift){for(const dancer of cast)dancer(t,lift)}
  play.headAt=(out,index=0)=>heads[index].parent.visible?heads[index].localToWorld(out.set(0,.065,0)):null
  play.headCount=heads.length
  play.detail=close=>garmentDetail(face,close)
  return play
}
