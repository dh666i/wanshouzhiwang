import * as T from './lib/three.module.min.js'
import {deck} from './layout.js'
import {fade} from './show.js'
import {hitTime,fanTime} from './pink-diamond.js'
import {rigidPart,garmentDetail,CastHeadMaterial} from './garment.js'

const {sin,cos,PI,sqrt}=Math
const blend=(a,b,u)=>a+(b-a)*u
export const dancers=12

// The column hides part of the far file. Two staggered files are a visual
// fit to the visible heads and the reverse angle, not a cast list.
export function dancePose(s,d,i){
  const side=i%2?1:-1,col=(i>>1)-2.5
  const lag=(col+2.5)*.076+.105*(side+1)
  const t=s-lag
  const band=(a,b,c,e)=>fade(a,b,t)*(1-fade(c,e,t))
  const arrive=fade(91.38,108.4,t)
  const rally=band(125.1,130,134,141)+band(149.1,152.5,154.6,155.87)
  const step=band(91.38,93,107.6,109)+band(110,113,145.2,150)+band(184.7,187,198.85,201.2)
  const open=fade(195.05,197.9,t)
  const overhead=fade(197.64,200.9,t)
  const drop=band(fanTime-.04,231.61,232.56,233.94)+band(245.58,246.92,250.3,255.8)
  const salutation=band(153.28,154.51,155.28,155.96)+band(181.1,182.9,184.19,186.31)
  const gather=band(192.16,194.45,195.31,198.39)
  const bend=.071+.27*rally+.83*salutation+.77*gather+1.12*drop
  const pulse=d.hit*(1-d.question)*(.26+.74*d.chorus)
  const clock=(s-hitTime)*PI*122/60
  const phrase=sin(clock*.5-.48*col+.39*side)
  const march=sin(clock+side*.56+col*.37)*step
  const fan=band(110,115,145,150)+band(154.86,155.87,176.92,181.3)
  // Keep the dancers clear of the central lift and the four corner posts.
  const width=2.51+.67*d.spread-.61*rally
  const row=side*(width+.29*cos(col*1.25))+.37*phrase*fan
  const x=blend(23.4+3.2*side-.41*Math.abs(col),d.groupX+blend(row,2.08*side,d.line),arrive)
  const z=col*blend(3.37,2.72-.68*rally+1.37*d.spread+1.27*d.line,arrive)+
    side*.46+.83*sin(col*1.46)*(1-d.line)+.25*phrase*fan
  const angle=blend(-1.5+.16*side,side*1.11+.23*col,arrive)+.33*phrase*fan
  const face=blend(angle,PI/2+.21*side+.14*phrase,d.line)
  const sway=sin(t*2.15+side)*.038+.082*fan*phrase
  const sweep=band(201.14,202.87,206.14,208.78)+band(226.12,228.76,230.38,231.54)
  const tilt=-.05+.13*phrase+.87*drop+.29*(1-overhead)-.22*sweep
  // Angle the opening away from the face, keeping the left hand clear of
  // the revolving ribs. Delay the reverse row by the same amount as its grip.
  const cant=1.07*(1-fade(.37,1,overhead))*(1-drop)+.83*drop+.67*sweep
  const swivel=(side*.55+.82)*PI*(fade(197.43,202.67,t)+fade(204.1,209.92,t)+
    fade(223.9,229.47,t))+.096*sin(t*3.77+col)
  const raise=.5+.5*cos(clock*.5+col*.42)
  const flare=fan*(.23+.68*raise+.09*pulse)*(1-salutation)
  const sit=.087*rally+.14*salutation+.235*gather+.204*drop+.037*pulse+.037*march*march
  return {x,z,face,sway,tilt,cant,swivel,open,overhead,drop,flare,bend,march,sit,phrase,pulse}
}

// Y-profile of each garment. Keep alternating deep and shallow gathers
// through the hem, with a smoother shoulder cap and turned cuffs.
function cloth(rows,ribs,depth=1,fold=.043){
  const n=ribs*5,pos=[],index=[],shade=[]
  for(const [j,[y,r,amplitude=1]] of rows.entries()){
    for(let k=0;k<n;k++){
      const a=k*PI*2/n
      const rr=r*(1+amplitude*fold*(sin(a*ribs+y*2.4)+.45*sin(a*(ribs+2)-3.8*y)))
      pos.push(rr*sin(a),y,depth*rr*cos(a))
      const diffuse=1-Math.min(.33,fold*(4-3.75*sin(a*ribs+y*2.4))*amplitude)
      shade.push(diffuse,diffuse,diffuse)
      if(j){
        const i=n*j+k,h=n*j+(k+1)%n
        index.push(i-n,h-n,i,i,h-n,h)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(shade,3))
  g.setIndex(index);g.computeVertexNormals()
  return g
}

// Inverted red silk. The central spine extends above the rim. Adjacent
// gores are stitched at the ribs and sag slightly between the tips.
function silk(){
  const pos=[],shade=[],index=[],ribs=12,n=ribs*8,steps=9
  for(let j=0;j<=steps;j++){
    const v=j/steps
    for(let k=0;k<n;k++){
      const a=k*2*PI/n,b=(k%8)/8
      const dip=sin(PI*b),r=.018+v*(.714-.024*dip)
      const h=.016+.31*v**1.66-.044*dip*v
      pos.push(r*sin(a),h,r*cos(a))
      const bright=(k%8===0?.5:1)*(.73+.19*dip+.12*v)
      const rim=v===1?.73:v>.83?.27:0
      shade.push(bright,.008+.014*v+.071*rim,.01+.009*dip+.034*rim)
      if(j){
        const i=j*n+k,h=j*n+(k+1)%n
        index.push(i-n,i,h-n,i,h,h-n)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(shade,3))
  g.setIndex(index);g.computeVertexNormals()
  return g
}

export function diamondDance(scene){
  const root=new T.Group()
  root.name='粉钻 · 白衣群舞'
  root.position.y=deck.y
  scene.add(root)
  const fabric=new T.MeshPhongMaterial({color:0xe1deda,side:T.DoubleSide,specular:0x413c39,shininess:24})
  const pleats=fabric.clone()
  pleats.vertexColors=true
  const trim=pleats.clone()
  trim.color.setHex(0xffedda)
  const ribTrim=trim.clone()
  const satin=new T.MeshPhongMaterial({color:0xab928b,specular:0x968470,shininess:44,side:T.DoubleSide})
  const skin=new CastHeadMaterial({vertexColors:true,side:T.DoubleSide,specular:0x332522,shininess:19})
  const silkMat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x772017,shininess:19})
  const frame=new T.MeshPhongMaterial({color:0x813229,specular:0xcea979,shininess:42})
  const batches=[]
  function batch(name,g,material,count=dancers){
    const mesh=new T.InstancedMesh(g,material,count)
    mesh.name='粉钻 · '+name
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.layers.enable(2)
    root.add(mesh)
    batches.push(mesh)
    return mesh
  }
  const two=dancers*2
  const jacket=batch('白衣',cloth([[-.12,.19],[-.11,.2],[.01,.148,.4],[.15,.142,.5],
    [.27,.186],[.365,.205],[.403,.184,.65],[.444,.086,.22],[.47,.068,.1]],11,.718),pleats)
  const sash=batch('束腰',cloth([[-.024,.174],[0,.165],[.026,.163],[.041,.161]],10,.79),satin)
  const neck=batch('衣领',cloth([[.406,.112],[.45,.086],[.507,.073],[.512,.068]],8,.88),satin)
  const front=batch('金线绣襟',rigidPart('lace'),trim)
  const streamers=batch('双绶带',rigidPart('bow'),trim)
  const head=batch('舞者',rigidPart('silkHead'),skin)
  const sleeve=batch('衣袖',cloth([[-.17,.073],[-.155,.079],[-.121,.073],[-.018,.081],
    [.083,.093],[.135,.089,.64],[.172,.055,.27],[.183,.001,0]],8,1,.087),pleats,two)
  const cuff=batch('袖口',cloth([[-.16,.042,.2],[-.136,.044,.2],[-.123,.074],[-.075,.083],
    [.02,.068],[.117,.08],[.167,.065]],8,1,.088),pleats,two)
  const hand=['R','L'].map(k=>batch('舞袖手套 '+k,rigidPart('hand_'+k),fabric))
  const trousers=batch('裤褶',cloth([[-.23,.078],[-.19,.103],[.087,.111],[.207,.108],[.24,.06]],8,1,.091),pleats,two)
  const shin=batch('裤腿',cloth([[-.23,.102],[-.219,.111],[-.14,.103],[.008,.114],[.203,.097],[.24,.08]],9,1,.095),pleats,two)
  const shoes=batch('舞鞋',rigidPart('boot'),satin,two)
  const shade=batch('足下阴影',new T.CircleGeometry(1,22).rotateX(-PI/2),
    new T.MeshBasicMaterial({color:0x130607,transparent:true,depthWrite:false,opacity:.62}))
  const canopy=batch('红伞',silk(),silkMat)
  const shaft=batch('伞骨',new T.CylinderGeometry(.008,.013,.83,9).translate(0,.356,0),frame)
  const hub=batch('伞托',new T.SphereGeometry(.039,12,8),frame)
  const ribs=batch('十二支骨',rigidPart('umbra'),ribTrim)
  const props=[canopy,shaft,hub,ribs]
  // A spectator circling the close-up can run into the silk. Clip only
  // the selected dancer's prop in front of the lens. Leave the pose, the
  // other eleven instances, and the separate screen relay untouched.
  const frontLimit={value:0}
  for(const material of [silkMat,frame,ribTrim]){
    material.onBeforeCompile=shader=>{
      shader.uniforms.frontLimit=frontLimit
      shader.vertexShader='varying float focusedParasol;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\nfocusedParasol=gl_InstanceID==5?1.:0.;')
      shader.fragmentShader='uniform float frontLimit; varying float focusedParasol;\n'+shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        '#include <clipping_planes_fragment>\nif(vViewPosition.z<frontLimit*focusedParasol)discard;')
    }
  }
  function clearPortrait(distance){
    frontLimit.value=Math.max(0,distance-.096)*(1-T.MathUtils.smoothstep(distance,.93,1.44))
  }

  const base=new T.Object3D(),joint=new T.Object3D(),pose=new T.Object3D()
  const matrix=new T.Matrix4(),chest=new T.Matrix4()
  const up=new T.Vector3(0,1,0),axis=new T.Vector3(),pole=new T.Vector3()
  const start=new T.Vector3(),end=new T.Vector3(),hinge=new T.Vector3()
  function place(mesh,i,parent,x,y,z,ax=0,az=0,sx=1,sy=1,sz=1,turn=0){
    pose.position.set(x,y,z)
    pose.rotation.set(ax,turn,az,'XZY')
    pose.scale.set(sx,sy,sz)
    pose.updateMatrix()
    mesh.setMatrixAt(i,matrix.multiplyMatrices(parent,pose.matrix))
  }
  function link(mesh,i,a,b,length){
    axis.subVectors(a,b)
    pose.position.lerpVectors(a,b,.5)
    pose.scale.set(1,axis.length()/length,1)
    pose.quaternion.setFromUnitVectors(up,axis.normalize())
    pose.updateMatrix()
    mesh.setMatrixAt(i,matrix.multiplyMatrices(base.matrix,pose.matrix))
  }
  // Both joints use a projected pole. Keep bend direction continuous
  // through the overhead reach, and fix the feet to the stage plane.
  function solve(length,x,y,z){
    axis.subVectors(end,start).clampLength(.12,2*length-.001)
    end.copy(start).add(axis)
    pole.set(x,y,z)
    pole.addScaledVector(axis,-pole.dot(axis)/axis.lengthSq()).normalize()
    hinge.lerpVectors(start,end,.5).addScaledVector(pole,sqrt(length*length-axis.lengthSq()*.25))
  }
  function move(i,p){
    const {x,z,face,sway,bend,sit,march,phrase,pulse,flare,open,overhead,drop,tilt}=p
    const waist=.923-sit
    base.position.set(x,0,z)
    base.rotation.y=face
    base.updateMatrix()
    const b=base.matrix
    place(shade,i,b,0,.008,.084,0,0,.39,1,.35+.26*drop)
    joint.position.set(0,waist,-.085*drop)
    joint.rotation.set(bend,0,sway)
    joint.updateMatrix()
    chest.multiplyMatrices(b,joint.matrix)
    jacket.setMatrixAt(i,chest)
    neck.setMatrixAt(i,chest)
    sash.setMatrixAt(i,chest)
    front.setMatrixAt(i,chest)
    place(streamers,i,chest,0,.01,-.135,-bend+.15*march+.09*phrase,.17*phrase-.1*sway,1,1-.32*drop,1)
    const nod=.09*phrase-.21*overhead+.37*drop
    // One local pivot keeps the coiled bun and pin attached during bows.
    place(head,i,chest,0,.6,.014,nod,.043*sway,1,1,1,.091*phrase)
    for(let k=0;k<2;k++){
      const side=k*2-1,j=2*i+k
      const step=Math.max(0,march*side)
      start.set(.095*side,waist-.025,-.085*drop)
      end.set(side*(.132+.11*drop+.045*flare),.105+.101*step,.229*side*march-.083*drop)
      solve(.421,side*.18,0,1)
      link(trousers,j,start,hinge,.438)
      link(shin,j,hinge,end,.427)
      place(shoes,j,b,end.x,end.y-.105,end.z,.13*step,0,.88,1,.92)

      start.set(.182*side,.377,0).applyMatrix4(joint.matrix)
      // Before the hand-off the files alternate. The free hand follows
      // the inverted silk, then both arms fold out in front of the bow.
      const free=k===1
      const lift=overhead*(1-drop)
      const out=free?.40+.087*phrase:.47
      const high=free?.488+.168*phrase:.579
      const dx=blend(.094+.454*flare,out-(free?.25:.358)*lift-(free?.04:.082)*drop,open)
      const dy=blend(-.474+.785*flare,-.061+high*lift+(free?.203:-.032)*drop,open)
      const dz=blend(.13-side*.236*march+.17*flare,.31-.118*lift+(free?-.61:.119)*drop,open)
      end.set(start.x+side*dx,start.y+dy+.036*pulse,start.z+dz)
      solve(.303,.54*side,-.97,-.83)
      link(sleeve,j,start,hinge,.318)
      link(cuff,j,hinge,end,.304)
      const wrist=free?0:open*(.42*p.cant+.16*sin(p.swivel))
      place(hand[k],i,b,end.x,end.y,end.z,-.39-.92*flare-2.44*lift-1.15*drop,side*.27+wrist)
      if(!free&&open>0){
        // The same grip transform is the origin for shaft, rim and ferrule.
        const width=.08+.92*open,roll=sway+p.cant
        place(canopy,i,b,end.x,end.y,end.z,tilt,roll,width,open*(1.92-.92*open),width,p.swivel)
        place(ribs,i,b,end.x,end.y,end.z,tilt,roll,width,open*(1.92-.92*open),width,p.swivel)
        place(shaft,i,b,end.x,end.y,end.z,tilt,roll,1,open,1)
        place(hub,i,b,end.x,end.y,end.z,tilt,roll)
      }
    }
  }
  const palette=[fabric,pleats,trim,ribTrim,satin,skin,silkMat,frame].map(m=>[m,m.color.clone(),m.specular.clone()])
  const warm=new T.Color(1,.848,.796),ice=new T.Color(.59,.79,1)
  const key=new T.Color(),upWhite=new T.Color(1,1,1),detailParts=[...hand,shoes,front,ribs,head]
  const stowed=new T.Matrix4().makeTranslation(0,-50,0)
  function detail(close){
    if(root.visible)for(const m of detailParts)garmentDetail(m.geometry,close)
  }
  function set(q){
    frontLimit.value=0
    const d=q.diamond
    root.visible=!!d&&d.dance>0
    if(!root.visible)return
    const illuminate=d.dance*(1-.959*d.question)*(1-.62*d.dip)*(d.blackout+.095*(1-d.blackout)*d.rail)
    const power=illuminate*(.076+.05*d.chorus+.047*d.hit+.51*d.flash+.18*d.fan+.063*d.cool)
    key.copy(warm).lerp(ice,d.cool).lerp(upWhite,Math.max(d.flash,d.fan))
    for(const [m,c,spec] of palette){
      m.color.copy(c).multiply(key).multiplyScalar(illuminate)
      m.specular.copy(spec).multiplyScalar(illuminate)
    }
    fabric.emissive.copy(key).multiplyScalar(power)
    pleats.emissive.copy(fabric.emissive)
    satin.emissive.copy(fabric.emissive).multiplyScalar(.65)
    skin.emissive.copy(fabric.emissive).multiplyScalar(.069)
    silkMat.emissive.setRGB(.82,.026,.008).multiplyScalar(power)
    frame.emissive.setRGB(.17,.036,.015).multiplyScalar(power)
    shade.material.opacity=.54*d.dance
    // Lag increases along each file. The first k dancers to unfurl are
    // not necessarily the first k instances, so hide closed ones in place.
    for(const mesh of props)mesh.visible=q.s>195.05
    for(let i=0;i<dancers;i++){
      const p=dancePose(q.s,d,i)
      move(i,p)
      if(!p.open&&canopy.visible)for(const mesh of props)mesh.setMatrixAt(i,stowed)
    }
    for(const m of batches)if(m.visible)m.instanceMatrix.needsUpdate=true
  }
  root.visible=false
  function headAt(out,index=5){
    head.getMatrixAt(index,matrix)
    return head.localToWorld(out.set(0,.017,0).applyMatrix4(matrix))
  }
  return {set,detail,clearPortrait,headAt,headCount:dancers,get visible(){return root.visible}}
}
