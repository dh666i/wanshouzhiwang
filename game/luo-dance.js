import * as T from './lib/three.module.min.js'
import {deckHeight} from './layout.js'
import {clamp,fade} from './show.js'
import {windowAt} from './luo-cues.js'
import {silkDancers} from './luo-flight.js'
import {luoEffects} from './luo-effects.js'
import {rigidPart,garmentDetail,CastHeadMaterial} from './garment.js'

// Anonymous ensemble. Each robe, hat and limb shares one instance batch
// across the two ranks. Pose the sleeves around shoulders and bent elbows.
export function court(scene,u){
  const {sin,cos,PI}=Math
  const root=new T.Group()
  root.name='洛城 · 斗笠阵'
  scene.add(root)
  const n=18,mat=new T.MeshPhongMaterial({color:0x1c1926,specular:0x191621,shininess:12,emissive:0x080506,side:T.DoubleSide})
  const red=new T.MeshPhongMaterial({color:0x8c1021,specular:0x311923,shininess:21,emissive:0x2e050a,side:T.DoubleSide})
  const bronze=new T.MeshPhongMaterial({color:0x885a30,specular:0x644124,shininess:38})
  const hat=new T.MeshPhongMaterial({color:0x221d20,specular:0x20191b,shininess:17,emissive:0x0b0607})

  const textile=new T.MeshPhongMaterial({vertexColors:true,emissive:0x070506,specular:0x332825,shininess:26,side:T.DoubleSide})
  const cylinder=(a,b,h)=>new T.CylinderGeometry(a,b,h,16)
  const meshes=[]
  function batch(shape,material=mat,count=n){
    const m=new T.InstancedMesh(shape,material,count)
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.layers.enable(2);m.frustumCulled=false;root.add(m);meshes.push(m)
    return m
  }
  // Vary radius, drape and pleating along each ring. Keep one instanced
  // mesh per garment so the full ensemble shares the geometry.
  function drape(rows,fold=.05,ribs=11){
    const steps=80,vertices=[],indices=[]
    for(const [j,[y,r,pleat=1,z=0]] of rows.entries()){
      for(let i=0;i<steps;i++){
        const a=i*Math.PI*2/steps
        const radius=r*(1+fold*pleat*(Math.sin(a*ribs+y*4)+.48*Math.sin(a*(ribs+5)-6*y)))
        vertices.push(radius*Math.sin(a),y+fold*pleat*r*Math.cos(a*3),z+radius*Math.cos(a))
        if(j){
          const k=j*steps+i,h=j*steps+(i+1)%steps
          indices.push(k-steps,h-steps,k,k,h-steps,h)
        }
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    g.setIndex(indices);g.computeVertexNormals()
    return g
  }
  const coat=batch(drape([[-.425,.284],[-.408,.287],[-.265,.243],[-.09,.228],[.17,.19,.8],[.26,.177,.58],[.37,.167,.22],[.425,.156,.15]],.067))
  // Blend the fabric between a fixed waistband and a rotating ribcage.
  // Recompute normals on three shared bow poses, then interpolate per dancer.
  const pivot=.194
  function jacket(angle){
    const g=drape([[.008,.156,.1],[.056,.17,.25],[.235,.197,.62],[.28,.203],[.37,.228],[.407,.221],[.435,.177],[.466,.103],[.484,.078]])
    const v=g.attributes.position
    for(let i=0;i<v.count;i++){
      const y=v.getY(i)-pivot,z=v.getZ(i)*.72
      const a=v.getY(i)>.1?angle:0
      v.setY(i,pivot+y*cos(a)-z*sin(a))
      v.setZ(i,y*sin(a)+z*cos(a))
    }
    g.computeVertexNormals()
    return g
  }
  const shell=jacket(0),bows=[.4,.8,1.2].map(jacket)
  for(const attr of ['position','normal'])shell.morphAttributes[attr]=bows.map(g=>g.attributes[attr])
  const torso=batch(shell),pose={morphTargetInfluences:new Float32Array(bows.length)}
  torso.name='斗笠阵 · 上衣'
  const sash=batch(drape([[-.061,.164],[-.056,.192],[-.047,.195],[-.022,.19],[-.011,.194],[.017,.189],[.039,.192],[.052,.19],[.057,.158]],.012),red)
  const braid=batch(drape([[-.052,.196],[-.048,.196]],.012),bronze)
  const knot=batch(new T.SphereGeometry(.039,16,10),red)
  const portrait=new CastHeadMaterial().copy(textile)
  const heads=batch(rigidPart('courtHead'),portrait)
  heads.name='斗笠阵 · 低髻'
  const lining=batch(drape([[-.09,.097],[-.071,.13],[-.012,.112],[.05,.082]],.02),hat)
  const ends=batch(drape([[-.185,.033,1,.11],[-.165,.035,1,.093],[-.04,.035,1,.044],[.078,.029,1,.019],[.186,.031,1,0]],.06,5),red)
  const hats=batch(rigidPart('hat'),textile)
  const collar=batch(rigidPart('luoCollar'),textile)
  const tassels=batch(rigidPart('hatTail'),textile)
  collar.name='斗笠阵 · 交领'
  tassels.name='斗笠阵 · 红穗'
  const low=batch(cylinder(.071,.069,.58),mat,n*2)
  const boot=rigidPart('boot'),shoe=batch(boot,textile,n*2)
  const sleeve=batch(drape([[-.179,.095],[-.162,.096],[-.112,.088],[-.095,.093],[.012,.102],[.107,.099],[.148,.088],[.172,.058],[.179,0]]),mat,n*2)
  const cuff=batch(drape([[-.162,.069],[-.128,.077],[-.089,.097],[.078,.095],[.116,.092],[.15,.087],[.174,.037],[.179,0]]),mat,n*2)
  const gloves=['R','L'].map(k=>rigidPart('hand_'+k))
  const fist=gloves.map(g=>batch(g,textile))
  hats.name='斗笠阵 · 斗笠'
  const thigh=batch(cylinder(.092,.082,.44),mat,n*2)
  const brim=batch(new T.TorusGeometry(.353,.008,5,36).rotateX(Math.PI/2),red)
  const tape=batch(cylinder(.084,.082,.019),red,n*2)

  const shadow=batch(cylinder(.42,.42,.003),new T.MeshBasicMaterial({color:0x0c0608,opacity:.53,transparent:true,depthWrite:false}))
  const base=new T.Object3D(),obj=new T.Object3D(),m=new T.Matrix4(),rot=new T.Matrix4()
  function place(mesh,i,parent,x,y,z,ax=0,az=0,sy=1,sz=1){
    obj.position.set(x,y,z);obj.rotation.set(ax,0,az);obj.scale.set(1,sy,sz);obj.updateMatrix()
    m.multiplyMatrices(parent,obj.matrix)
    mesh.setMatrixAt(i,m)
  }
  const up=new T.Vector3(0,1,0),dir=new T.Vector3()
  function link(mesh,i,parent,p,q,len){
    dir.subVectors(p,q)
    obj.position.lerpVectors(p,q,.5)
    obj.scale.set(1,dir.length()/len,1)
    obj.quaternion.setFromUnitVectors(up,dir.normalize())
    obj.updateMatrix()
    mesh.setMatrixAt(i,m.multiplyMatrices(parent,obj.matrix))
  }
  const veil=silkDancers(root,{portrait,bronze,red,gloves,boot,drape})
  const effects=luoEffects(root,u)
  const v=(x,y,z)=>new T.Vector3(x,y,z)
  const play=q=>{
    play.visible=root.visible=!!q.luo
    if(!root.visible)return
    const t=q.s,floor=deckHeight(q.lift)
    const gate=(...args)=>windowAt(t,...args)
    const open=gate(32.25,39,60.7,68)+gate(81.4,91,114,121)+gate(126,134,149,154.65)*.43+
      gate(175.7,179.5,184,189)*.5+gate(194.3,198.7,211.6,216.8)*.65
    const line=gate(39,50.3,55.6,63)+gate(93,102,110,116)+gate(194.2,198,210,216)+fade(263,275,t)
    const raise=gate(67.3,70,77,82)+gate(157,160,173,177)
    const close=gate(0,1,32.3,35)+gate(153,157,173,177)+gate(186.5,192.3,194,196)+gate(224,235,262,269)
    const change=gate(31.9,32.5,36.6,39)+gate(60.6,62,66,68)+gate(82,83,91,92)+gate(114,116,119,121)+
      gate(149,150,153.3,154.9)+gate(194.4,195,198,199)+gate(209.8,211,215,217)+gate(263,266,273,275)
    const revolve=.34*fade(36,48,t)-.34*fade(55,66,t)+.43*fade(81,91,t)-.43*fade(113,121,t)+
      .34*fade(152,159,t)-.34*fade(174,182,t)+.48*fade(213,224,t)-.48*fade(238,248,t)
    for(let i=0;i<n;i++){
      const column=i%9-4,row=i<9?1:-1,a=column*.345
      const r=3.17+6.78*open-.29*close+.21*cos(column*PI)*open
      const width=1.07+1.48*open
      const x0=sin(a)*r*(1-line)+column*width*line
      const z0=row*(cos(a)*r*(1-line)*(.9-.25*open)+line*(1.38+.23*cos(column*PI)))
      const x=x0*cos(revolve)+z0*sin(revolve),z=z0*cos(revolve)-x0*sin(revolve)
      const phase=t*9.31+column*.38+row*1.17,step=sin(phase)*(.054+.95*change+.31*open)
      const wave=sin(phase*.5),delay=.095*(column+4)+.23*(row+1)
      const after=t-delay
      const drop=Math.max(1-fade(21.4,24.6,after),windowAt(after,48.51,51.5,55,57.56),
        .68*raise,windowAt(after,105.5,107.2,111.05,114),windowAt(after,134.2,136.4,144,148.7),
        windowAt(after,154.2,156.7,174,178.1),windowAt(after,192.8,194.48,204.2,211.3),
        .36*windowAt(after,219.2,222.6,229.4,232),.57*fade(275,280,t))
      const salute=windowAt(after,19.1,22.1,32.4,34.3)
      const crown=windowAt(after,29.5,31.7,32.6,34.6)
      const hands=windowAt(after,17.9,19.18,34.6,35.9)
      const bow=drop*(1-.76*raise)*(1-.62*salute)
      const bend=clamp(.085+.99*bow+.105*open*wave+.08*change+.11*close,0,1.2)
      const y=1.015-.55*drop-.036*step*step-.18*close*(row===1?1:0)*fade(21,23,t)*(1-drop)
      const ground=Math.abs(x)<4.8&&Math.abs(z)<4.8?floor:deckHeight(0)
      const turn=gate(31.2,32.5,60,67.5)+gate(81.7,88,114,119.8)+gate(126,131,146,154)+
        gate(175.8,177,184,188)+gate(194.4,197,209,214)+fade(262,274,t)
      base.position.set(x,ground,z)
      // Turn both ranks in the same direction. Unwrap the far rank before
      // interpolating into lines so two neighbours do not swing together.
      const facing=Math.atan2(x0,z0)+(row<0&&x0<0?2*PI:0)
      base.rotation.set(0,facing*(1-line)+revolve+PI*(1-turn)+.15*wave*open,0)
      base.updateMatrix()
      const b=base.matrix
      place(shadow,i,b,0,.009,0,0,0,1,.63+.49*drop)
      // Pin the top ring and the knot to the pelvis as the chest bends.
      const half=(y-.085)/2,swingHem=-.046*wave
      place(coat,i,b,0,y+.025-half*cos(swingHem),-half*sin(swingHem),swingHem,0,half/.425,.93)
      place(sash,i,b,0,y+.008,0,0,0,1,.94)
      place(braid,i,b,0,y+.008,0,0,0,1,.94)
      place(knot,i,b,.086,y+.009,.164,0,.24,.83,.66)
      const tilt=.106*step
      place(ends,i,b,.086+.185*sin(tilt),y-.175,.165,-.117+.048*wave,tilt,1,.43)
      for(let k=0;k<2;k++){
        const side=k*2-1,j=i*2+k
        const stance=side*(.122+.12*open+.113*drop)
        const ankle=v(stance,.103+.115*Math.max(0,step*side),.053+side*.263*step-.21*drop)
        const hip=v(side*.122,y-.035,0)
        const knee=hip.clone().lerp(ankle,.5)
        knee.z+=Math.sqrt(Math.max(.006,.45**2-hip.distanceToSquared(ankle)*.25))
        knee.y-=drop*.26
        link(thigh,j,b,hip,knee,.416)
        link(low,j,b,knee,ankle,.54)
        place(shoe,j,b,ankle.x,ankle.y-.102,ankle.z,.065*Math.max(0,step*side))
      }
      rot.makeRotationX(bend);rot.setPosition(0,y+pivot*(1-cos(bend)),-pivot*sin(bend));rot.premultiply(b)
      place(torso,i,b,0,y,0)
      for(let k=0;k<bows.length;k++)pose.morphTargetInfluences[k]=Math.max(0,1-Math.abs(bend/.4-(k+1)))
      torso.setMorphAt(i,pose)
      place(heads,i,rot,0,.582,.011,.044*salute-.062*crown,.031*wave,1.03,1.04)
      place(lining,i,rot,0,.469,.012,0,0,1,1.03)
      place(collar,i,rot,0,0,.004)
      const hy=.754+.327*crown-.317*salute*(1-crown)
      const hz=.033+.393*salute-.141*crown
      const tiltHat=.19+1.08*salute-.94*crown
      place(hats,i,rot,0,hy,hz,tiltHat,.066*wave)
      place(tassels,i,rot,0,hy,hz,tiltHat+.04*step,.066*wave)
      place(brim,i,rot,0,hy-.078*cos(tiltHat),hz-.078*sin(tiltHat),tiltHat,.066*wave)
      for(let k=0;k<2;k++){
        const side=k*2-1,j=i*2+k
        const reach=raise*(.91+.09*wave)
        const lift=gate(38.1,39,47,49)+gate(56,57.56,59,61)+gate(89,91,99,101)+gate(178,182,184,186)+gate(212,216,221,224)
        const flare=(.56+.44*wave*side)*lift
        const shoulder=v(.195*side,.402,0)
        const wrist=v(side*(.3+.39*flare-.158*reach),-.1+.56*raise+.4*reach+.62*flare+.15*bow,.206+.236*reach-side*.13*step)
        wrist.lerp(v(side*.318,hy-.045,hz+.022),hands)
        dir.subVectors(wrist,shoulder).clampLength(.2,.63)
        wrist.copy(shoulder).add(dir)
        const elbow=shoulder.clone().lerp(wrist,.515)
        const pole=v(side*.5,-1,-.7)
        pole.addScaledVector(dir,-pole.dot(dir)/dir.lengthSq()).normalize()
        elbow.addScaledVector(pole,Math.sqrt(.319**2-dir.lengthSq()*.25))
        link(sleeve,j,rot,shoulder,elbow,.329)
        link(cuff,j,rot,elbow,wrist,.322)
        link(tape,j,rot,elbow.clone().lerp(wrist,.81),elbow.clone().lerp(wrist,.87),.019)
        place(fist[k],i,rot,wrist.x,wrist.y,wrist.z,-.77-.96*hands-1.98*reach,side*.31)
      }
    }
    torso.morphTexture.needsUpdate=true
    for(const mesh of meshes){mesh.visible=t<283;mesh.instanceMatrix.needsUpdate=true}
    veil(t,q.lift)
    effects(t)
  }
  play.headAt=(out,index=0)=>{
    if(index<veil.headCount)return veil.headAt(out,index)
    if(!heads.visible)return null
    heads.getMatrixAt(index-veil.headCount,m)
    return heads.localToWorld(out.set(0,.014,0).applyMatrix4(m))
  }
  play.headCount=veil.headCount+n
  play.detail=close=>{
    if(!root.visible)return
    garmentDetail(heads.geometry,close)
    veil.detail(close)
  }
  return play
}
