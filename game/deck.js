import * as T from './lib/three.module.min.js'
import {deck,deckHeight,hatchHalf,aroundOpening} from './layout.js'
import {leds} from './fx.js'

// Horizontal quads with exactly the same UVs along all four mating edges.
// No stationary surface under the moving tile, even when the insert is down.
export function floorMesh(insert,opening=0){
  const {half:r,width:w,depth:d}=deck
  const x=w/2,z=d/2,points=[],uv=[],index=[]
  const patch=(a,b,c,e)=>{
    const i=points.length/3
    for(const [xx,zz] of [[a,b],[a,e],[c,e],[c,b]]){
      points.push(xx,0,zz)
      uv.push(.5+xx/w,.5-zz/d)
    }
    index.push(i,i+1,i+2,i,i+2,i+3)
  }
  if(insert&&opening){
    patch(-r,-r,-opening,r);patch(opening,-r,r,r)
    patch(-opening,-r,opening,-opening);patch(-opening,opening,opening,r)
  }else if(insert)patch(-r,-r,r,r)
  else{
    patch(-x,-z,-r,z);patch(r,-z,x,z)
    patch(-r,-z,r,-r);patch(-r,r,r,z)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index)
  return g
}

// Two retracting video leaves and a dark, circular guide. Geometry changes
// rather than a shader mask so occlusion and ray hits agree on both feeds.
function hatch(platform,surface,rubber,lip){
  const root=new T.Group(),a=hatchHalf,inner=2.175
  root.name='骆驼 / 升降井'
  platform.add(root)
  const surround=new T.Mesh(floorMesh(true,a),surface)
  root.add(surround)
  const rim=new T.Shape()
  rim.moveTo(-a,-a);rim.lineTo(a,-a);rim.lineTo(a,a);rim.lineTo(-a,a);rim.closePath()
  const hole=new T.Path()
  hole.absarc(0,0,inner,0,2*Math.PI,true)
  rim.holes.push(hole)
  const guide=new T.Mesh(new T.ShapeGeometry(rim,48),rubber)
  guide.rotation.x=-Math.PI/2;guide.position.y=-.046
  root.add(guide)
  const shaft=new T.Mesh(new T.CylinderGeometry(inner,inner,3.67,96,1,true),
    new T.MeshBasicMaterial({color:0x0c0b10,side:T.BackSide}))
  shaft.name='骆驼 / 内壁'
  shaft.position.y=-.046-3.67/2
  root.add(shaft)
  const ring=new T.Mesh(new T.RingGeometry(inner-.002,inner+.031,96),lip)
  ring.position.y=-.043;ring.rotation.x=-Math.PI/2
  root.add(ring)
  const leaves=[-1,1].map(side=>{
    const leaf=new T.Mesh(new T.PlaneGeometry(a,2*a),surface)
    leaf.name='骆驼 / 滑盖'
    leaf.rotation.x=-Math.PI/2
    root.add(leaf)
    const edge=new T.Mesh(new T.BoxGeometry(.014,.027,2*a),lip)
    // The leading edge drops just below the LED upper surface.
    root.add(edge)
    return {leaf,edge,side}
  })
  return fraction=>{
    root.visible=fraction>0
    if(!root.visible)return
    const y=-.018*T.MathUtils.smoothstep(fraction,0,.11)
    for(const {leaf,edge,side} of leaves){
      leaf.position.set(side*a*(.5+fraction),y,0)
      edge.position.set(side*a*fraction,y-.014,0)
      edge.visible=leaf.visible=fraction<1
    }
  }
}

export function buildDeck(scene,u,boxes){
  const {half:r}=deck
  const surface=leds(u,'DECK')
  const surround=new T.Mesh(floorMesh(false),surface)
  surround.name='Fixed LED floor'
  surround.position.y=deck.y
  scene.add(surround)
  const platform=new T.Group()
  scene.add(platform)
  platform.name='Square insert'
  const lid=new T.Mesh(floorMesh(true),surface)
  platform.add(lid)
  const casing=new T.MeshPhongMaterial({color:0x202127,specular:0x454653,shininess:32})
  const lip=new T.MeshPhongMaterial({color:0x535258,specular:0xc8ccd2,shininess:48})
  const rubber=new T.MeshLambertMaterial({color:0x090a0f})
  // A shallow metal lid and paired scissor links, visible in the low
  // side view of 意外. Keep the links at constant length through travel.
  const skirt=[],trim=[],legs=[],ends=[]
  const span=2.42,stages=4
  const shell=new T.Group()
  platform.add(shell)
  boxes(shell,rubber,aroundOpening(2*r-.02,2*r-.02,-.14,.268,hatchHalf))
  const backing=boxes(shell,rubber,[[0,-.14,0,hatchHalf*2,.268,hatchHalf*2]])
  // Only reveal the machinery bed when the square insert rises above it.
  // It must clear the entire square when the insert descends at curtain call.
  const bed=boxes(scene,rubber,aroundOpening(2*r,2*r,deck.y-.323,.606,hatchHalf))
  const cover=boxes(scene,rubber,[[0,deck.y-.323,0,hatchHalf*2,.606,hatchHalf*2]])
  bed.name='Lift bed'
  cover.name='Lift bed cover'
  let moveHatch
  const linkRoot=new T.Group()
  linkRoot.name='Scissor carriage'
  scene.add(linkRoot)
  const pivot=new T.Object3D()
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2,c=Math.cos(a),s=Math.sin(a)
    const fit=(x,y,z,w,h,d)=>[x*c+z*s,y,z*c-x*s,w,h,d,a]
    for(let j=0;j<6;j++){
      const x=(j-2.5)*r/3
      skirt.push(fit(x,-.142,r-.009,r/3-.018,.257,.026))
      for(const edge of [-1,1])trim.push(fit(x+edge*.713,-.16,r+.006,.031,.035,.012))
    }
    for(const y of [-.039,-.256])trim.push(fit(0,y,r-.002,2*r-.01,.024,.022))
    skirt.push(fit(0,-.301,r-.4,2*r-.32,.067,.21))
    for(const edge of [-1,1]){
      const x=edge*2.12,z=r-.54
      legs.push({c,s,x,z,a})
      ends.push(fit(x,0,z,span+.35,.088,.22))
    }
  }
  boxes(shell,casing,skirt)
  boxes(shell,lip,trim)
  const feet=boxes(linkRoot,rubber,ends)
  const blanks=Array.from({length:legs.length*2*stages},()=>[0,0,0,1,1,1])
  const links=boxes(linkRoot,casing,blanks),joints=boxes(linkRoot,lip,blanks)
  links.name='Scissor links'
  joints.name='Scissor pivots'
  links.frustumCulled=joints.frustumCulled=false
  const move=(mesh,i,pose,dx,y,dz,w,h,d,angle=0)=>{
    const {c,s,x,z,a}=pose
    pivot.position.set((x+dx)*c+(z+dz)*s,y,(z+dz)*c-(x+dx)*s)
    pivot.rotation.set(0,a,angle,'YXZ')
    pivot.scale.set(w,h,d);pivot.updateMatrix()
    mesh.setMatrixAt(i,pivot.matrix)
  }
  const set=(lift,cage=false,drop=0,opening=0)=>{
    platform.position.y=deckHeight(lift,cage)-drop
    if(opening>0&&!moveHatch)moveHatch=hatch(platform,surface,rubber,lip)
    if(moveHatch)moveHatch(opening)
    lid.visible=backing.visible=opening===0
    bed.visible=shell.visible=linkRoot.visible=lift>.002
    cover.visible=opening===0&&bed.visible
    if(!shell.visible)return
    // The undercarriage is hidden in the reference. Model the long
    // stroke with stacked pairs, folding into the pit below the insert.
    const levels=cage?stages:1
    const y0=feet.position.y=deck.y-(cage?1.01:.45)
    links.material=cage?rubber:casing
    joints.material=cage?rubber:lip
    links.count=joints.count=2*legs.length*levels
    const top=platform.position.y-.333
    const step=(top-y0)/levels,tilt=Math.asin(step/span),dx=span*.5*Math.cos(tilt)
    for(const [i,pose] of legs.entries()){
      for(let level=0;level<levels;level++)for(const j of [0,1]){
        const sign=j?1:-1,idx=2*(i*levels+level)+j
        const y=y0+step*(level+1),offset=sign*(level%2?-.058:.058)
        move(links,idx,pose,0,y-step/2,offset,span,.113,.096,sign*tilt)
        move(joints,idx,pose,sign*dx,y,offset,.174,.111,.135)
      }
    }
    links.instanceMatrix.needsUpdate=joints.instanceMatrix.needsUpdate=true
  }
  set(0)
  return {platform,set}
}
