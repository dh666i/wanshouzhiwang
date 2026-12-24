import * as T from './lib/three.module.min.js'
import {fitting,outfitFor} from './wardrobe.js'
import {bindPose} from './figure-data.js'
import {dressForm} from './garment.js'
import {cartRise,plinthRise,lecternCue} from './athena.js'
import {sceptreAxis} from './yexin.js'
import {deck} from './layout.js'
import {fade,clamp} from './show.js'
import {performanceAt,pianoSeat,pianoYaw,pianoScale} from './performance.js'
import {duneCue} from './dune-cue.js'

const {sin,cos,PI}=Math
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const down=vec(0,-1,0),up=vec(0,1,0)
const rest=Object.fromEntries(Object.entries(bindPose).map(([k,[p]])=>[k,vec(...p)]))
const capsule=vec(-.035,.122,.046)
const aim=(bone,position,end)=>{
  bone.position.copy(position)
  bone.quaternion.setFromUnitVectors(down,end.clone().sub(position).normalize())
}
// Analytical two-link solve. Endpoints are in the dress form's coordinates.
// A mid-rotation elbow rolls the fabric around the point of the joint.
function chain(first,second,start,goal,pole,l,r,hinge){
  const axis=goal.clone().sub(start)
  const d=clamp(axis.length(),Math.abs(l-r)+.0001,l+r-.00001)
  axis.normalize()
  const a=(d*d+l*l-r*r)/(2*d)
  const mid=start.clone().addScaledVector(axis,a).addScaledVector(
    pole.addScaledVector(axis,-axis.dot(pole)).normalize(),Math.sqrt(Math.max(0,l*l-a*a)))
  const end=start.clone().addScaledVector(axis,d)
  aim(first,start,mid);aim(second,mid,end)
  if(hinge){
    hinge.position.copy(mid)
    const a=mid.clone().sub(start).normalize(),b=end.clone().sub(mid).normalize()
    const transport=new T.Quaternion().setFromUnitVectors(a,b)
    second.quaternion.copy(transport).multiply(first.quaternion)
    hinge.quaternion.copy(first.quaternion).slerp(second.quaternion,.5)
  }
  return end
}
function anchored(parent,key,p){
  return p.clone().sub(rest[key]).applyQuaternion(parent.quaternion).add(parent.position)
}

// The exported skeleton uses one coordinate system. Propagate rotation and
// offset down each digit explicitly, including the attachment at the knuckle.
const front=vec(0,0,1)
const gripBasis=new T.Quaternion().setFromAxisAngle(vec(1,0,0),-PI/2)
const micBasis=gripBasis.clone().invert()
// Directions are specified in palm space, in millimetres. Derive local
// rotations from them once, keeping every bone at its authored length.
const fist=[
  [[19,-15,13],[6,-32,-9],[-9,-12,-16]],
  [[22,-7,-3],[7,20,-2],[-11,19,-1]],
  [[28,-10,1],[9,21,0],[-14,18,1]],
  [[23,-11,0],[10,19,1],[-12,16,1]],
  [[17,-10,2],[10,10,2],[-7,16,1]]
]
const shaft=[
  [[22,1,16],[25,-20,-11],[-9,-14,-16]],
  [[22,-9,-3],[20,7,-1],[11,19,0]],
  [[28,-6,2],[20,12,0],[6,22,0]],
  [[23,-10,1],[21,5,0],[13,17,0]],
  [[14,-14,1],[14,-2,0],[15,6,0]]
]
function handPose(lines,digit,i,k='R'){
  const orientation=new T.Quaternion()
  return lines[i].map((dir,m)=>{
    const [at,,tip]=bindPose[digit+'.0'+(m+1)+'.'+k]
    const src=vec(...tip).sub(vec(...at)).normalize()
    const dst=vec(...dir).normalize().applyQuaternion(orientation.clone().invert())
    const turn=new T.Quaternion().setFromUnitVectors(src,dst)
    orientation.multiply(turn)
    return turn
  })
}
// Open palm in the same local frame as the curled HM08 grip.
const released=[
  [[-18,-14,9],[-16,-17,1],[-6,-19,-4]],
  [[-5,-24,5],[-7,-24,2],[-9,-13,1]],
  [[-6,-26,0],[-7,-22,0],[-10,-13,0]],
  [[-8,-23,-2],[-9,-19,-1],[-11,-13,-2]],
  [[-7,-19,-6],[-10,-16,-2],[-11,-12,-3]]
]
const fingers=['thumb','index','middle','ring','little']
const splay=[.13,-.051,-.16,-.289]
function articulate(bones,k){
  const wrist=bones['wrist.'+k],palm=bones['palm.'+k]
  const base=bones['hand.'+k],fore=bones['fore.'+k]
  const angles=new T.Euler(),delta=new T.Quaternion()
  const axis=vec(),aim=vec()
  const digits=fingers.map((name,i)=>{
    const curled=k==='R'&&handPose(fist,name,i)
    const staff=k==='R'&&handPose(shaft,name,i)
    const loose=k==='L'&&handPose(released,name,i,k)
    return [0,1,2].map(m=>{
      const key=name+'.0'+(m+1)+'.'+k,parent=bindPose[key][1]
      const offset=rest[key].clone().sub(rest[parent])
      const joint=bones[key],previous=bones[parent]
      return (x,y,z,t,hold)=>{
        joint.position.copy(offset).applyQuaternion(previous.quaternion).add(previous.position)
        joint.quaternion.copy(previous.quaternion)
        if(k==='L'){
          if(t>0)joint.quaternion.multiply(delta.identity().slerp(loose[m],t))
          return
        }
        if(hold===true)joint.quaternion.multiply(staff[m])
        else{
          delta.setFromEuler(angles.set(x,y,z,'XZY')).slerp(curled[m],t)
          if(hold>0)delta.slerp(staff[m],hold)
          joint.quaternion.multiply(delta)
        }
      }
    })
  })
  return (q,reach,call,cage,court,score,action)=>{
    palm.position.copy(base.position)
    palm.quaternion.copy(base.quaternion)
    if(k==='L'){
      palm.quaternion.multiply(gripBasis)
      // Lower the transmitter with the wrist at the end of a vocal line.
      if(cage?.micLow){
        delta.setFromEuler(angles.set(.13,-1.09,-.24)).premultiply(fore.quaternion)
        palm.quaternion.slerp(delta,cage.micLow)
        base.quaternion.copy(palm.quaternion).multiply(micBasis)
      }
    }else if(court||score?.wand.grasp)palm.quaternion.multiply(delta.setFromAxisAngle(front,-.44*(court?1:score.wand.grasp)))
    // Carry the roll along the radius and ulna. Leave the elbow in the
    // plane of flexion so the inside of the sleeve keeps its volume.
    axis.copy(down).applyQuaternion(fore.quaternion)
    aim.copy(down).applyQuaternion(palm.quaternion)
    delta.setFromUnitVectors(aim,axis).multiply(palm.quaternion)
    fore.quaternion.slerp(delta,.58)
    wrist.position.copy(base.position)
    wrist.quaternion.copy(fore.quaternion).slerp(palm.quaternion,.51)
    if(k==='L'||court){
      const release=action?.keys?1:score?(1-score.mic.grasp)*(.74+.26*score.palms-.58*score.chest):0
      for(const finger of digits)for(const attach of finger)attach(0,0,0,release,!!court)
      return
    }
    const t=action?.time??q.s
    const open=clamp(Math.max(call,reach,cage?.span??0))
    const tension=cage?.clench??score?.chest??0,hold=score?.wand.grasp??0
    const wave=.5+.5*sin(2.19*t+.31*sin(t*1.21))
    // The thumb follows the index into a fist and clears it on release.
    const opposition=tension*(.69+.31*tension)
    digits[0][0](-.05*open,.16*(1-open),.04,opposition,hold)
    digits[0][1](.12,.12*(1-open),-.07*open,opposition,hold)
    digits[0][2](.11,.04,0,opposition,hold)
    for(let i=0;i<4;i++){
      const phase=.5+.5*sin(2.04*t-i*.36)
      const curl=clamp(tension+.2*i*tension*(1-tension)+(i===0?0:.93*(action?.point??0)))
      const bend=(.11+.056*i+.095*phase+.036*wave)*(1-open)-.12*open
      const finger=digits[i+1]
      finger[0](splay[i]*(1.17-.73*open),0,bend,curl,hold)
      finger[1](0,0,1.12*bend-.055,curl,hold)
      finger[2](0,0,.56*bend-.048,curl,hold)
    }
  }
}

// The keyboard, seat and microphone share a rigid coordinate system. The
// forearm is solved first, then each finger bends independently at its three
// knuckles. Reuse the hand rig instead of duplicating a static pair of hands.
const pianoSurface=.008+.99*pianoScale
function playKeys(bones,k,motion){
  const side=k==='R'?-1:1,notes=motion.keys[side<0?0:1]
  const hand=bones['hand.'+k],shoulder=anchored(bones.chest,'chest',rest['arm.'+k])
  const pos=vec(notes.x,pianoSurface+(side<0?.052:.065)-.021*notes.force,.365+.011*sin(motion.time*2.5+side))
  hand.position.copy(chain(bones['arm.'+k],bones['fore.'+k],shoulder,pos,vec(.5*side,-1,-.58),.31,.277,bones['bend.'+k]))
  // In bind space fingers point down. Rest the palms toward the floor.
  hand.rotation.set(-PI/2+.14,0,side*PI/2,'ZXY')
  if(k==='L')hand.quaternion.multiply(micBasis)
}
function playFingers(bones,k,notes){
  const side=k==='R'?-1:1
  for(let i=0;i<5;i++){
    const name=fingers[i],power=notes.tap[i]
    for(let part=0;part<3;part++){
      const key=name+'.0'+(part+1)+'.'+k
      const [p,parent,tip]=bindPose[key]
      const joint=bones[key]
      joint.position.copy(anchored(bones[parent],parent,rest[key]))
      const length=vec(...tip).sub(rest[key]).length()
      const target=i===0?vec(-side*.31,-.39-.15*power,.74):
        vec((i-2)*side*.068,-[.09,.52,.95][part]-.34*power,1)
      // Keep the nails clear of the closed key surface during the lift.
      const stop=pianoSurface+.008-.01*power
      target.normalize().multiplyScalar(length)
      if(joint.position.y+target.y<stop){
        target.y=Math.min(length*.9,stop-joint.position.y)
        target.z=Math.sqrt(Math.max(.00001,length*length-target.y*target.y-target.x*target.x))
      }
      joint.quaternion.setFromUnitVectors(vec(...tip).sub(vec(...p)).normalize(),target.normalize())
    }
  }
}

function phraseArm(bones,shoulder,m){
  const hand=bones['hand.R']
  const end=hand.position.clone()
  const pose=(amount,x,y,z)=>{
    if(amount>0)end.lerp(anchored(bones.chest,'chest',vec(x,y,z)),amount)
  }
  pose(m.offer,-.34,1.29+.036*sin(m.time),.535)
  pose(m.heart,-.10,1.324,.212)
  if(m.brow>0)end.lerp(anchored(bones.head,'head',vec(-.121,1.55,.173)),m.brow)
  pose(m.salute,-.526,1.684+.091*sin(m.time*3.5),.269)
  pose(m.up,-.477,1.883,.122)
  pose(m.point,-.341,1.456+.024*sin(m.time),.553)
  pose(m.run,-.34,1.16+.181*sin(m.stride),.21+.246*sin(m.stride))
  // Use a bent-arm pole even when the hand crosses the sternum.
  const active=Math.max(m.offer,m.heart,m.brow,m.salute,m.up,m.point,m.run)
  if(active<=0)return
  const pole=vec(-1.12,-.88,-.68).applyQuaternion(bones.chest.quaternion)
  const upper=bones['arm.R'],fore=bones['fore.R'],bend=bones['bend.R']
  const oldUpper=upper.quaternion.clone(),oldFore=fore.quaternion.clone()
  const oldPalm=hand.quaternion.clone()
  chain(upper,fore,shoulder,end,pole,.31,.277,bend)
  const w=1-fade(0,.38,active)
  upper.quaternion.slerp(oldUpper,w);fore.quaternion.slerp(oldFore,w)
  bend.position.copy(down).multiplyScalar(.31).applyQuaternion(upper.quaternion).add(shoulder)
  fore.position.copy(bend.position)
  bend.quaternion.copy(upper.quaternion).slerp(fore.quaternion,.5)
  hand.position.copy(down).multiplyScalar(.277).applyQuaternion(fore.quaternion).add(fore.position)
  const to=vec(-.08,0,1)
  if(m.heart)to.lerp(vec(.77,.54,-.14),m.heart)
  if(m.brow)to.lerp(vec(.56,.8,-.16),m.brow)
  if(m.up||m.salute)to.lerp(vec(.13+.31*m.salute*sin(m.time*3.5),1,.13),Math.max(m.up,m.salute))
  if(m.offer)to.lerp(vec(.15,.13,1),m.offer)
  hand.quaternion.setFromUnitVectors(down,to.normalize()).premultiply(bones.chest.quaternion)
  hand.rotateY(.19+.94*m.heart+.83*m.brow+1.26*m.offer)
  hand.quaternion.slerp(oldPalm,1-active)
}

// The clip and the baton socket are fixed to the cart. Convert their
// coordinates to the model's space before solving the two arms.
function atLectern(bones,score,chest,head,sway,t,reach){
  const {mic,baton,lectern}=bones
  const hand=bones['hand.L'],right=bones['hand.R']
  const {wand,sweep,chest:clench,palms}=score
  const dock=p=>p.applyQuaternion(lectern.quaternion)
  const held=score.mic
  const ring=dock(vec(.015,1.553,.187))
  const standAxis=dock(vec(-.63,.22,-.745)).normalize()
  const orientation=new T.Quaternion().setFromUnitVectors(up,standAxis)
  const mouth=anchored(head,'head',vec(0,1.568,.16))
  // Clear the jaws vertically, then turn the barrel over the fingers.
  const carry=held.lift
  orientation.slerp(hand.quaternion,carry)
  ring.lerp(mouth,carry)
  ring.y+=.061*sin(PI*carry)
  ring.z-=.027*sin(PI*carry)
  mic.quaternion.copy(orientation)
  mic.position.copy(ring).sub(capsule.clone().applyQuaternion(orientation))
  const shoulder=anchored(chest,'chest',rest['arm.L'])
  const restPoint=vec(.356,.976,.155)
  restPoint.x+=.046*sway
  restPoint.y+=.075*(1+cos(t*1.87))
  restPoint.lerp(vec(.682,1.554+.083*sway,.254),palms)
  restPoint.lerp(vec(.31,1.33,.237),clench)
  restPoint.z-=.065*score.aside
  const armEnd=restPoint.lerp(mic.position,held.near)
  armEnd.x+=.098*sin(PI*held.near)
  armEnd.z-=.04*sin(PI*held.near)
  const elbow=vec(.33,-1,-.18).applyQuaternion(chest.quaternion)
  hand.position.copy(chain(bones['arm.L'],bones['fore.L'],shoulder,armEnd,elbow,.31,.277,bones['bend.L']))
  const fore=bones['fore.L']
  const free=new T.Quaternion().setFromEuler(new T.Euler(-.13,-.75+.45*palms,.27))
      .premultiply(fore.quaternion).multiply(micBasis)
  hand.quaternion.copy(free).slerp(orientation,held.near)
  if(held.lift===1)mic.position.copy(hand.position)

  // The staff stays upright until its lower ferrule has left the socket.
  const base=dock(rest.baton.clone())
  const grip=vec(-.353+.027*sway,1.521+.028*sway,.263)
  grip.lerp(vec(-.418,1.594+.046*sway,.242),sweep)
  const lift=wand.lift
  const lean=clamp((lift-.55)/.45)
  const liftY=base.y+(grip.y-base.y)*lift
  base.lerp(grip,lean*lean*(3-2*lean))
  base.y=liftY+.06*sin(PI*lift)
  const axis=vec(.176+.022*sway+.74*sweep,1-.54*sweep,-.078*sweep).normalize()
  baton.quaternion.setFromUnitVectors(up,up.clone().lerp(axis,lean).normalize())
  baton.position.copy(base)
  const contact=baton.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(up,-.22))
      .multiply(gripBasis)
  const wrist=base.clone().sub(vec(0,-.07425,0).applyQuaternion(contact))
  wrist.x-=.075*sin(PI*wand.near)
  const load=Math.max(wand.near,clench)
  // Keep the same elbow solver across the hand-off. Sweep behind the
  // stowed staff, then come forward above the side mount.
  if(clench>0)wrist.set(-.113,1.294+.016*sway,.226)
  const p=bones['arm.R'].position
  const want=dock(vec(-.352-.406*reach+.028*sway,.906+.604*reach+.026*sway,
      .145+.046*reach+.021*cos(t*2.1)))
  want.lerp(wrist,load)
  const pole=vec(-.85,-.89,-.74)
  right.position.copy(chain(bones['arm.R'],bones['fore.R'],p,want,pole,.31,.277,bones['bend.R']))
  right.rotation.set(.088,.97-.6*reach,-.071)
  right.quaternion.premultiply(bones['fore.R'].quaternion)
  if(clench>0)contact.copy(bones['fore.R'].quaternion).multiply(new T.Quaternion().setFromAxisAngle(up,.56))
  right.quaternion.slerp(contact,load)
  if(lift>0)baton.position.set(0,-.07425,0).applyQuaternion(right.quaternion).add(right.position)
}

export function stageDouble(parent){
  const body=new T.Group()
  body.name='Atelier / faceless mannequin'
  // All pivots are solved in the same space. Capture the rest matrices before
  // parenting the root to the moving platform, or the lift is applied twice.
  const bones={}
  for(const [k,p] of Object.entries(rest)){
    const joint=new T.Bone()
    joint.name=k;joint.position.copy(p)
    body.add(joint);bones[k]=joint
  }
  body.updateMatrixWorld(true)
  const skeleton=new T.Skeleton(Object.values(bones))
  const dress=dressForm(body,skeleton)
  const leftHand=articulate(bones,'L'),rightHand=articulate(bones,'R')
  const {hips,chest,head,tails}=bones
  const target=vec(),accent=new T.Color(0xffe6cc)
  parent.add(body);body.visible=false
  function set(q,keyLight=accent,closeFilm=false){
    const look=fitting(q)
    body.visible=!!look
    body.userData.motion=null
    body.userData.dune=null
    if(!look)return
    const t=q.s,id=q.part.id,d=q.diamond??q.luo,energy=q.energy??0
    const motion=performanceAt(q)
    const band=(a,b,c,d)=>fade(a,b,t)*(1-fade(c,d,t))
    const dune=id===19?duneCue(q,closeFilm):null
    body.userData.dune=dune
    if(dune){
      const silence=closeFilm?band(230.3,232.7,237.12,240.64)+band(243.67,245.51,321.27,323.1):0
      motion.low=Math.max(motion.low,silence,dune.pull)
    }
    body.userData.motion=motion
    const keys=motion?.keys,m=keys?null:motion
    const clock=motion?.time??t
    const handUp=q.diamond?band(155.26,155.97,157.97,159.43)+band(237.8,239.37,243.6,246.25):0
    const call=q.diamond?band(148.4,149.97,154.7,155.95):0
    const arc=clamp(d?.reach??(.05+.38*(.5+.5*sin(clock*.41))**3+.22*energy*(m?.seam??1)))
    const parade=q.effect?.athena?q.effect:null
    const score=parade?lecternCue(t):null
    const reach=parade?.reach??(q.diamond?clamp(.82*call+.03+.06*sin(.71*t)):
      m?clamp(.047+.42*arc+.19*m.line+.12*m.rock+.68*m.reach):arc)
    const court=q.effect?.yexin?q.effect:null,sit=court?.sit??0
    const cage=q.effect?.cage?q.effect:null
    const bow=Math.max(m?.bow??0,parade?.bow??court?.bow??(q.diamond?Math.max(.34*handUp,.93*d.bow*(1-.86*call)):d?.bow??.032*(1+cos(clock*.62))))
    const sway=sin(clock*1.59),shift=.032*sin(clock*.86)+.015*reach
    const off=q.scene==='piano'?2.72:id===9?3.59:0
    body.position.set(off,0,off ? .42 : !d&&id!==5 ? .86 : 0)
    body.rotation.y=.45*sin(.24*clock)+((q.spin??.5)-.5)*PI*2
    if(m){
      const turn=m.twist+.45*sin(.24*clock)
      body.rotation.y=turn*(1-m.run)+m.yaw+((q.spin??.5)-.5)*PI*2*(q.spinHeld?1:m.seam*(1-m.run))
      body.position.x+=m.track
      body.position.z+=m.depth
    }
    if(keys){
      body.rotation.y=pianoYaw(q)
      body.position.set(-.42+pianoSeat*sin(body.rotation.y),0,.06+pianoSeat*cos(body.rotation.y))
    }
    if(dune){
      body.rotation.y=dune.yaw
      body.position.set(dune.step*sin(dune.yaw),dune.y,dune.step*cos(dune.yaw))
    }
    if(parade){
      // The performer stands on the round plinth, independent of insert travel.
      const {x,z,yaw}=parade.car
      body.rotation.y=yaw+.073*Math.sin(t*.68)+((q.spin??.5)-.5)*PI*2
      body.position.set(x-.138*sin(yaw),deck.y+cartRise+plinthRise-parent.position.y,z-.138*cos(yaw))
    }
    if(cage){
      body.position.set(0,0,0)
      body.rotation.y=((q.spin??.5)-.5)*PI*2
    }
    if(court){
      body.rotation.y=((q.spin??.5)-.5)*PI*2
      const step=court.step
      body.position.set(step*sin(body.rotation.y),court.seatY,step*cos(body.rotation.y))
    }
    dress(look,outfitFor(look,id,t,closeFilm),q,keyLight)
    hips.position.set(shift,.931-.05*bow-.009*sway*sway,-.069*bow)
    hips.position.y-=.394*sit
    hips.position.z-=.085*sit
    hips.rotation.set(.11*bow,.039*sway,-.021*sway)
    if(keys){
      hips.position.set(.012*sway,.542,-.008)
      hips.rotation.set(.097,.016*sway,0)
    }else if(m){
      // Reserve vertical travel for the extended leg before opening the
      // stance. The solver can otherwise miss the boot by several mm.
      hips.position.y-=m.knees+.076*m.run+.08*Math.abs(m.rock)+.007*m.reach+.003*Math.abs(m.twist)
      hips.position.z-=.18*m.knees
      hips.rotation.y+=.24*m.twist
    }
    if(dune){
      const {sit,fold}=dune
      // Preserve knee flexion over the wider, fixed stance at full height.
      hips.position.y-=.006
      hips.position.lerp(vec(.014*sway,.538,-.02+.012*fold),sit)
      hips.rotation.set(.051*sit+.09*fold,.023*sway+.07*m.twist,-.014*sway)
    }
    if(cage){
      const {shift,knees,fold,twist}=cage
      hips.position.set(.098*shift,.906-knees,-.108*fold-.23*knees)
      hips.rotation.set(.29*fold,.28*twist,-.068*shift)
    }
    if(score){
      const parked=1-score.mic.lift
      hips.position.x=hips.position.x*(1-.54*parked)-.072*score.aside+.05*score.turn
      hips.position.z-=.063*score.aside
      // Keep a little flexion in both knees while leaning off centre.
      hips.position.y-=.003+.017*score.aside+.004*Math.abs(score.turn)
    }
    chest.position.copy(anchored(hips,'hips',rest.chest))
    chest.rotation.set(.032+.91*bow+.018*sway,.105*sway-.12*reach,-.05*sway+.057*reach,'XYZ')
    if(m){
      chest.rotation.x+=m.breathe+.43*m.rock+.12*m.run-.051*m.up
      chest.rotation.y+=m.twist*.46-.13*m.heart+.19*m.run*sin(m.stride)
      chest.rotation.z+=.045*m.line*cos(clock*.92)
    }
    if(keys)chest.rotation.set(.146+.031*sway,.066*sin(clock*.71),-.036*sway)
    if(dune){
      const {sit,lean,fold,pull,throwOut}=dune
      chest.rotation.x=chest.rotation.x*(1-.73*sit)+.042*sit+.43*lean+.5*fold-.085*pull
      chest.rotation.y=chest.rotation.y*(1-.65*sit)+.34*pull*(throwOut-.46)
      chest.rotation.z*=1-.46*sit
    }
    if(cage)chest.rotation.set(.94*cage.fold,cage.twist,-.14*cage.shift,'YXZ')
    if(court){
      chest.rotation.x+=.35*court.forward-.094*sit-.125*court.tilt
      chest.rotation.z-=.33*court.slump
    }
    if(score){
      // Keep the torso inside the rail and leave the microphone stand
      // still when the mannequin leans away during the instrumental.
      const close=1-score.mic.lift
      chest.rotation.y*=1-.71*close
      chest.rotation.y+=.36*score.turn
      chest.rotation.z=chest.rotation.z*(1-.65*close)+.233*score.aside-.076*score.turn
      chest.rotation.x-=.014*close+.32*score.aside*bow+.044*score.chest
    }
    head.position.copy(anchored(chest,'chest',rest.head))
    head.rotation.set(-.086+.22*bow+.035*cos(2*t),.198*sin(.97*t)-.12*call,-.048*sway)
    if(m)head.rotation.set(-.068+.25*bow+m.nod-.18*m.up,m.glance-.23*m.twist,-.073*sway+.12*m.heart)
    if(dune)head.rotation.x+=.32*dune.fold-.17*dune.lean-.16*dune.pull
    if(keys)head.rotation.set(.024+.113*(1+sin(t*.82)),.07*sin(t*.64),.043*sway)
    if(score)head.rotation.x+=.36*score.aside*bow+.07*score.chest
    if(court)head.rotation.z-=.24*court.slump
    if(cage)head.rotation.set(.21*cage.fold-.062+.041*cos(t*1.87),.13*sin(t*.71)-.36*cage.twist,.067*cage.shift)
    head.quaternion.premultiply(chest.quaternion)
    // Evaluate the follow-through at show time to keep pause and seek exact.
    const fringe=bones.fringe
    fringe.position.copy(anchored(head,'head',rest.fringe))
    fringe.rotation.set(.021*sin(clock*4.8)+.041*bow,.023*sin(clock*3.2),.019*cos(clock*3.5)+.034*handUp)
    if(m){
      fringe.rotation.x+=.15*m.nod+.13*m.run+.055*m.beat
      fringe.rotation.z+=.055*m.run*sin(m.stride)+.026*m.twist
    }
    fringe.quaternion.premultiply(head.quaternion)
    tails.position.copy(anchored(hips,'hips',rest.tails))
    tails.rotation.set(.052+.073*bow+.048*sin(clock*1.72),.067*sin(clock*1.4),.033*cos(clock*1.52)-.049*reach)
    for(const [side,k] of [[-1,'R'],[1,'L']]){
      const thigh='thigh.'+k,foot=bones['boot.'+k]
      const link='chain.'+k
      bones[link].position.copy(anchored(hips,'hips',rest[link]))
      bones[link].rotation.set(.047*sin(clock*2.6+side),.044*sway,.069*sin(clock*2.3+side)+.044*reach)
      foot.position.set(side*.177,.103,.079*side)
      if(cage)foot.position.set(side*.233,.103,.095*side)
      if(court)foot.position.z+=sit*(.41-.12*side)
      if(keys)foot.position.set(.146*side,.103,.434-.059*side)
      if(m){
        // During stance, subtract exactly the distance the root travelled.
        const phase=side*sin(m.stride),swing=side*cos(m.stride)
        const advance=swing>0?.269*phase:.538*Math.asin(phase)/PI
        foot.position.z+=(advance-.079*side)*m.run+m.knees*(side<0?-.99:.96)
        foot.position.y+=m.run*.126*Math.max(0,swing)
        foot.position.x+=side*(.026*m.reach-.068*m.run)
      }
      if(dune){
        foot.position.set(side*.21,.103,.431-dune.step-.046*side)
      }
      foot.rotation.set(0,.184*side,0)
      chain(bones[thigh],bones['shin.'+k],anchored(hips,'hips',rest[thigh]),
        foot.position,vec(side*.22,0,1),.421,.403)
    }
    const grip=bones['hand.L']
    const axis=vec(-.49+.105*sway,.26+.10*bow,-.91).normalize()
    const direction=vec(-.82,.32,-.44).normalize()
    axis.lerp(direction,handUp).normalize()
    if(court)axis.lerp(vec(.48,.21,.85),court.micLow).normalize()
    if(m?.low)axis.lerp(vec(-.09,-.82,.42),m.low).normalize()
    grip.quaternion.setFromUnitVectors(up,axis).premultiply(chest.quaternion)

    if(!score){
      const mic=anchored(head,'head',vec(0,1.568,.16))
      const reachMic=anchored(chest,'chest',vec(.095,1.763,.422))
      mic.lerp(reachMic,handUp)
      const end=mic.sub(capsule.clone().applyQuaternion(grip.quaternion))
      if(court)end.lerp(vec(.31-.075*sit,.91-.26*sit,.19+.32*sit+.16*bow),court.micLow)
      if(m?.low){
        const restMic=anchored(chest,'chest',vec(.312,.875,.143))
        if(dune)restMic.lerp(vec(.118,.688,.353+.048*dune.fold),dune.sit)
        end.lerp(restMic,m.low)
      }
      if(cage){
        const span=cage.span
        const low=anchored(chest,'chest',rest['arm.L'])
        low.add(vec(.092+.48*span,-.543+.544*span,.141-.12*span))
        low.y=Math.min(low.y,head.position.y-.23)
        end.lerp(low,cage.micLow)
      }
      grip.position.copy(chain(bones['arm.L'],bones['fore.L'],anchored(chest,'chest',rest['arm.L']),
        end,vec(.43,-.98,.08).applyQuaternion(chest.quaternion),.31,.277,bones['bend.L']))
    }
    const shoulder=anchored(chest,'chest',rest['arm.R'])
    const hand=bones['hand.R']
    bones['arm.R'].position.copy(shoulder)
    if(!score){
      const swing=new T.Quaternion().setFromEuler(new T.Euler(-.19-.44*reach-.18*bow,-.12,
        -.16-1.73*reach-.045*sway,'ZXY')).premultiply(chest.quaternion)
      const fore=new T.Quaternion().setFromEuler(new T.Euler(-.48-.143*cos(clock*1.55)+.35*reach,.09,.085))
        .premultiply(swing)
      const elbow=down.clone().multiplyScalar(.31).applyQuaternion(swing).add(shoulder)
      bones['arm.R'].quaternion.copy(swing)
      bones['bend.R'].position.copy(elbow);bones['bend.R'].quaternion.copy(swing).slerp(fore,.5)
      bones['fore.R'].position.copy(elbow);bones['fore.R'].quaternion.copy(fore)
      hand.position.copy(down).multiplyScalar(.277).applyQuaternion(fore).add(elbow)
      hand.rotation.set(.076,1.19-.69*reach,-.098)
      hand.quaternion.premultiply(fore)
    }
    if(m)phraseArm(bones,shoulder,m)
    if(dune){
      const {sit,fold,pull,throwOut}=dune
      const restHand=sit*Math.max(m.low,1-Math.max(m.reach,m.heart,m.brow))
      const amount=Math.max(restHand,pull)
      if(amount>0){
        const end=hand.position.clone().lerp(vec(-.195,.678-.012*fold,.313+.094*fold),restHand)
        end.lerp(anchored(chest,'chest',vec(-.08-.52*throwOut,1.39-.29*throwOut,.218+.119*sin(throwOut*PI))),pull)
        hand.position.copy(chain(bones['arm.R'],bones['fore.R'],shoulder,end,
          vec(-1.17,-.79,-.48),.31,.277,bones['bend.R']))
        const rotation=new T.Quaternion().setFromEuler(new T.Euler(-1.25,.38,.08))
        rotation.slerp(bones['fore.R'].quaternion,pull)
        hand.quaternion.slerp(rotation,amount)
      }
    }
    if(keys)for(const k of ['R','L'])playKeys(bones,k,motion)
    if(cage){
      const {wristX,wristY,wristZ,elbow:e}=cage
      const to=vec(-wristX,wristY,wristZ).applyQuaternion(chest.quaternion).add(shoulder)
      const pole=vec(-1.05,-.85+1.23*e,-.42-.46*e).applyQuaternion(chest.quaternion)
      hand.position.copy(chain(bones['arm.R'],bones['fore.R'],shoulder,to,pole,.31,.277,bones['bend.R']))
      hand.rotation.set(.13-.24*e,.71-.52*e,-.13-.12*e)
      hand.quaternion.premultiply(bones['fore.R'].quaternion)
    }
    if(court){
      // Keep the ring of the sceptre against the grip, including at the
      // bottom of a bow. The pole and elbow are solved in mannequin space.
      const gripPoint=vec(-.44+.09*bow+.075*sit-.07*court.liftStaff,
        .99-.18*sit-.1*court.tilt+.02*sway+.24*court.liftStaff,.27+.23*bow+.207*sit)
      hand.position.copy(chain(bones['arm.R'],bones['fore.R'],shoulder,gripPoint,
        vec(-.8,-1,-.3),.31,.277,bones['bend.R']))
      hand.quaternion.setFromUnitVectors(up,sceptreAxis(court,hand.position.y,vec()))
      hand.rotateY(-.2).quaternion.multiply(gripBasis)
    }
    const {lectern,baton,mic:transmitter}=bones
    lectern.quaternion.identity()
    if(score){
      lectern.quaternion.setFromAxisAngle(up,parade.car.yaw-body.rotation.y)
      atLectern(bones,score,chest,head,sway,t,reach)
    }else{
      baton.position.copy(rest.baton);baton.quaternion.identity()
    }
    // A floating shoulder shell rolls over the deltoid while its inner
    // edge stays near the collar. Follow elevation, not the full arm twist.
    for(const k of ['L','R']){
      const cap=bones['cap.'+k],arm=bones['arm.'+k]
      cap.position.copy(arm.position)
      cap.quaternion.copy(chest.quaternion).slerp(arm.quaternion,.34)
    }
    leftHand(q,reach,call,cage,court,score,motion)
    rightHand(q,reach,call,cage,court,score,motion)
    if(keys){
      playFingers(bones,'R',keys[0]);playFingers(bones,'L',keys[1])
      transmitter.quaternion.setFromUnitVectors(up,vec(-.51,.27,-.84).normalize())
      transmitter.position.set(0,1.133,.292).sub(capsule.clone().applyQuaternion(transmitter.quaternion))
    }else if(!score){
      transmitter.position.copy(grip.position)
      transmitter.quaternion.copy(grip.quaternion)
    }
    head.getWorldPosition(target)
  }
  return {body,target,set,bones,skeleton,detail:dress.detail}
}
