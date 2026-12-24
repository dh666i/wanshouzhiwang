import * as T from './lib/three.module.min.js'
import {assembly} from './athena-rig.js'
import {CastHeadMaterial} from './garment.js'
import {keyLevel} from './key-cues.js'
import {accentAt} from './accents.js'
import {accents} from './audio-accents.js'
import {deck} from './layout.js'

// Positions are local to the two backline bays. The wide shot shows the
// introduction order much more clearly than it shows the individual risers.
const {sin,cos,PI}=Math,up=new T.Vector3(0,1,0)
const v=(...p)=>new T.Vector3(...p)
const players=[
  ['drums',-8.53,-.33,.32],['keys',8.53,-.63,-.42],
  ['bass',-6.17,1.46,.21],['electric',6.11,1.35,-.24],
  ['violin',-6.06,-1.44,.13],['electric',-9.99,1.53,.3],
  ['violin',6.04,-1.78,-.13],['voice',10.31,1.5,-.29],
  ['keys',11.98,-.15,-.41],['voice',-11.91,.31,.27],
  ['cello',-7.65,-2.08,.145],['keys',10.08,-2.05,-.18]
]
// Keep the dark and pale outfits in the side-screen order even where the
// long screen is showing a different member of the same section.
const haircuts=['bandHead','bandCrew','bandCrew','bandHead','bandBound','bandCrew',
  'bandPart','bandBound','bandCrew','bandPart','bandPart','bandHead']
// P26, local seconds. Follow the side-screen edit during the split between
// the director on the main wall and the string section on the towers.
const cuts=[[0,11],[21.15,0],[29.29,3],[31.02,0],[38.91,1],[58.66,8],[78.05,2],
  [97.06,0],[106.98,10],[108.84,4],[111.48,6],[116.5,3],[125.91,5],[136.21,7],
  [140.8,9],[144.85,4],[148.16,10],[152.66,7],[154.56,0],[157.37,1],[158.93,3],
  [161.16,10],[163.03,6],[165.52,7]]
export function playerAt(s){
  const i=cuts.findLast(([t])=>s+1e-7>=t)?.[1]??11
  const [name,x,z,yaw]=players[i]
  return {name,i,x:1.09*x,z:1.09*z,y:deck.y+(name==='drums'?1.34:name==='cello'?1.02:1.43),yaw}
}

// Baselines in the player's local coordinates. Apply only the spectator's
// changes on top, including when a seek crosses several instrument cuts.
export const playerLens={
  drums:[.12,.482,3.11,-.058],keys:[1.79,.438,2.65,-.111],
  bass:[-.42,.158,2.81,-.106],electric:[.34,.158,2.73,-.061],
  violin:[.35,.158,2.11,.095],cello:[.46,.44,2.86,-.195],
  voice:[.72,.096,2.47,.124]
}

// Kit and musician share the same pivot. Rack parameters are in the
// unscaled space of the percussion rig (x, y, z, radius, depth, tilt).
export const kitMount={x:-8.25,z:.53,yaw:players[0][3],height:.8}
export const rackToms=[[-.31,1.24,.14,.29,.35,.32],[.38,1.19,.14,.32,.37,.23]]
const seatX=(kitMount.x-players[0][1])*cos(kitMount.yaw)-(kitMount.z-players[0][2])*sin(kitMount.yaw)
const seatZ=(kitMount.x-players[0][1])*sin(kitMount.yaw)+(kitMount.z-players[0][2])*cos(kitMount.yaw)
// Selected attacks from audio/26.m4a. 640-sample Hann window at 16 kHz,
// 5 ms hop, corrected to the transient. The handedness is choreographed.
export const drumHits=[
  [21.15,21.435,21.735,22.335,22.93,23.48,23.835,24.275,24.71,25.005,25.33,25.665,
   25.93,26.225,26.39,26.53,26.68,27.125,27.43,27.585,27.735,27.88,28.33,28.78,
   28.945,29.09,29.24,29.54,29.68,29.835,29.985,30.135,31.035,31.33,31.475,
   31.635,31.795,31.95,32.38,32.68,33.13,33.435,33.74,33.89,34.185,34.335,34.93,
   35.38,35.525,35.845,35.985,36.13,36.285,36.58,36.72,37.025,37.185,37.33,
   37.475,37.92,38.235,38.395,38.685,38.97],
  [97.08,97.29,97.635,97.775,98.08,98.22,98.38,98.73,98.82,98.97,99.125,99.425,
   99.58,99.77,99.9,100.03,100.255,100.495,100.785,100.925,101.035,101.365,101.505,
   101.715,101.91,102.135,102.41,102.54,102.69,102.895,103.035,103.285,103.485,
   103.68,103.87,103.945,104.21,104.325,104.55,104.84,105.015,105.35,105.435,
   105.695,105.87,106.015,106.23,106.31,106.675],
  [154.055,154.23,154.635,154.93,155.54,156.135,156.29,156.555,156.74,157.035,157.345,157.485]
]
const backing=accents[25].map(([tick])=>tick/50).filter(t=>drumHits.every(row=>t<row[0]-.24||t>row.at(-1)+.24))
const hands=[0,1].map(j=>[...drumHits,backing].flatMap(row=>row.filter((_,i)=>i%2===j)).sort((a,b)=>a-b))
export function drumTip(out,s,j){
  const hits=hands[j]
  let lo=0,hi=hits.length
  while(lo<hi){
    const mid=(lo+hi)>>1
    if(s<hits[mid])hi=mid
    else lo=mid+1
  }
  const age=s-(hits[lo-1]??-2),until=(hits[lo]??200)-s
  // A short rebound and a faster downswing. Shorter rolls have less lift.
  const rise=Math.min(1,age/.184,until/.133)
  const flight=Math.sin(PI*.5*rise)
  const solo=1-T.MathUtils.smoothstep(Math.min(age,until),.36,.66)
  const lift=flight*(.126+.154*solo+.083*sin(9*s+PI*j))
  const [x,y,z,,h,tilt]=rackToms[j]
  const reach=-.132+.019*sin(4*s+j)
  const top=(h/2+.021+.015/2-reach*sin(tilt))/cos(tilt)
  return out.set(seatX+x+.052*cos(3.91*s+j),kitMount.height*(y+top)+lift,seatZ+z+reach-.184*lift)
}
export function bandPerformance(parent){
  const {root,add,flush,detail}=assembly(parent,true)
  const wool=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:12,
    specular:0x111017,emissive:0x08070b})
  const portrait=new CastHeadMaterial().copy(wool)
  const varnish=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:66,
    specular:0x564233,emissive:0x090506})
  const metal=new T.MeshPhongMaterial({shininess:67,specular:0xc8bbad})
  const dim=new T.MeshPhongMaterial({shininess:24,specular:0x3d3242})
  const wear=(base,shape,color=0xffffff)=>add(base,shape,wool,color,0,0,0,1,1,1)
  const comb=(base,shape)=>add(base,shape,portrait,0xffffff,0,0,0,1,1,1)
  const bar=(parent,width,color,mat=metal)=>add(parent,'pad',mat,color,0,0,0,width,1,width)
  const axis=v(),pole=v(),mid=v()
  function link(node,start,end){
    axis.subVectors(start,end)
    node.position.lerpVectors(start,end,.5)
    node.scale.y=axis.length()
    node.quaternion.setFromUnitVectors(up,axis.normalize())
  }
  function limb(base,upper,lower,k,isArm=false){
    const shade=upper==='bandJersey'?0xd9d6d3:0xffffff
    const arm=wear(base,upper,shade),sleeve=wear(base,lower,shade)
    const palm=isArm?wear(base,k>0?'bandPalmL':'bandPalmR',0xdac9c0):null
    return (start,finish,reach,grip=null,slope=.13,spread=-k*.27)=>{
      axis.subVectors(finish,start).clampLength(.09,2*reach-.001)
      finish.copy(start).add(axis)
      const d=axis.length()
      pole.set(k*(palm?.86:base.name==='cello'?.72:.22),palm?-1:0,palm?-.54:1)
      pole.addScaledVector(axis,-axis.dot(pole)/(d*d)).normalize()
      mid.lerpVectors(start,finish,.5).addScaledVector(pole,Math.sqrt(Math.max(0,reach*reach-d*d/4)))
      link(arm,start,mid);link(sleeve,mid,finish)
      if(palm){
        palm.position.copy(finish)
        if(grip)palm.quaternion.copy(grip)
        else palm.rotation.set(slope,spread,k*.11,'YXZ')
      }
    }
  }
  const heads=[]
  const motions=players.map(([name,x,z,yaw],i)=>{
    const base=new T.Group()
    base.name=name;base.position.set(x,0,z);base.rotation.y=yaw
    root.add(base)
    const drums=name==='drums',bassist=name==='bass',violin=name==='violin',cello=name==='cello'
    const bow=violin||cello,seated=drums||cello,strings=bow||bassist||name==='electric'
    const ivory=cello||i===6,short=drums||i===3||i===8||i===9
    const torso=wear(base,ivory?'bandLight':'bandShirt',ivory?0xe0deda:0xffffff),head=comb(torso,haircuts[i])
    head.position.set(0,.568,.025)
    heads.push(head)
    if(i===1)wear(head,'bandScarf')
    if(bassist)wear(head,'bandShades')
    if(i===1||i===8)wear(head,'bandSpecs')
    if(i===8||i===9)wear(torso,'bandPrint')
    if(haircuts[i]==='bandPart')comb(head,'bandLocks')
    if(cello){
      add(base,'pad',dim,0x1b1921,0,.445,-.031,.49,.093,.49)
      for(const k of [-1,1])for(const z of [-.17,.11])
        add(base,'pad',metal,0x675454,k*.14,.21,z,.025,.413,.025)
    }
    const focus=add(base,'pad',dim,0x100f18,0,.014,0,1.01,.017,.73)
    const arms=[],legs=[],sticks=[]
    for(const k of [-1,1]){
      const shoe=wear(base,'boot')
      shoe.position.set((cello?.322:.183)*k,0,seated?.41:.11*k)
      shoe.rotation.y=k*.2
      arms.push(limb(base,ivory?'bandJersey':short?'bandTee':'bandupper',
        ivory?'bandJersey':short?'bandFore':'bandlower',k,true))
      legs.push(limb(base,'bandleg','bandleg',k))
      if(drums)sticks.push(bar(base,.014,0xf4c487))
    }
    const guitar=strings?add(base,name,varnish,0xffffff,0,0,0,1,1,1):null
    const bowStick=bow?add(base,'stringBow',varnish,0xffffff,0,0,0,1,1,1):null
    const strap=strings&&!bow?add(base,'box',dim,0x452d26,0,0,0,.051,1,.013):null
    if(name==='voice'){
      add(base,'pad',dim,0x19141f,0,.678,.421,.023,1.356,.023)
      add(base,'pad',dim,0x403c42,0,1.384,.358,.035,.233,.035,-1.26)
      add(base,'ball',dim,0x8c8383,0,1.42,.247,.054,.058,.06)
      add(base,'pad',metal,0xa4a1a1,0,1.409,.282,.042,.011,.042,-1.26)
    }
    const synth=name==='keys'&&i!==1
    if(synth){
      add(base,'box',dim,i===8?0x8a2325:0x28263b,0,1.061,.57,1.82,.15,.46)
      for(let j=0;j<38;j++){
        const x=(j-18.5)*.045
        add(base,'box',dim,0x8b8782,x,1.149,.465,.042,.035,.23)
        if(j<37&&[0,1,3,4,5].includes(j%7))
          add(base,'box',dim,0x17161d,x+.0225,1.18,.505,.024,.035,.149)
      }
      for(let j=0;j<12;j++)add(base,'pad',dim,0x242128,-.795+j*.077,1.161,.677,.029,.049,.029)
      add(base,'box',dim,0x4e8894,.314,1.139,.678,.229,.011,.088)
      for(const k of [-1,1])add(base,'box',metal,0x5b535c,0,.55,.61,.036,1.83,.04,0,0,k*.958)
    }
    const left=v(),right=v(),start=v(),end=v(),foot=v()
    const at=(p,x,y,z)=>p.set(x,y,z).applyQuaternion(guitar.quaternion).add(guitar.position)
    // Seat the middle fingertip on the fingerboard, then solve backwards
    // to the wrist. The instrument can turn freely without losing contact.
    const fret=new T.Quaternion().setFromEuler(cello?new T.Euler(PI/2,0,-PI/2,'ZXY'):new T.Euler(-PI/2,0,PI))
    const pick=new T.Quaternion().setFromEuler(new T.Euler(PI/2,0,.25,'ZXY'))
    const fretHand=new T.Quaternion(),pickHand=new T.Quaternion()
    function finger(p,q,x,y,z){
      at(p,x,y,z+.006)
      q.copy(guitar.quaternion).multiply(p===left?fret:pick)
      p.sub(end.set(p===left?-.01064:.01064,-.032,.134).applyQuaternion(q))
    }
    const tips=[v(),v()]
    return (s,pulse,lead)=>{
      const a=s*2.19+i*.91,hit=.29*pulse+.71*keyLevel(true,s,(i*5+2)%24)
      const breath=sin(a*.71),wave=sin(a*2.44+.41)
      const push=lead===i?1:.32
      const voice=name==='voice'
      const y=drums?.748:cello?.558:voice?.917+.008*breath:.944-.025*breath*breath-.044*push*hit
      torso.position.set((voice?.011:.038)*breath*push,y,0)
      torso.rotation.set(.064+(voice?.024:.098)*hit*push,.053*wave,-(voice?.028:.077)*push*breath)
      // The cue comes a fraction ahead of each hand stroke. Follow the
      // fingerboard, look up from the keys, or sing into the fixed mic.
      const watch=Math.sin(a*.57)
      const bowing=bow?.19:bassist?.21:strings?.12:0
      const gaze=name==='voice'?-.067*wave:name==='keys'?.31*watch:
        drums?.09+.28*sin(2.4*s):bowing+.16*watch
      const nod=name==='voice'?-.143+.041*wave:drums?.032+.194*hit:
        (name==='keys'?.228:strings?.121:.004)+.121*hit-.077*breath*push
      head.rotation.set(nod,gaze,.083*wave*push+(violin?.172:0))
      focus.scale.x=.88+push*.15+hit*.11
      if(bow){
        // The bow hair lies 28 mm behind the stick. Translate the frog
        // along the string plane and carry that plane through the bow stroke.
        const bowing=.293+.161*wave+.028*hit
        if(cello){
          guitar.position.set(0,0,.619)
          guitar.rotation.set(-.354+.016*breath,.027,-.144+.028*wave,'YXZ')
          const stop=1.047+.092*breath
          finger(left,fretHand,.006,stop,.154-(stop-.647)*.067/.632)
          at(bowStick.position,-bowing,.706,.175)
          bowStick.quaternion.copy(guitar.quaternion)
          bowStick.rotateZ(-PI/2)
          right.copy(bowStick.position)
          right.z-=.082
        }else{
          guitar.position.set(-.114,y+.456,.235)
          guitar.rotation.set(.67,0,-.18+.085*breath-.12*hit)
          finger(left,fretHand,.326+.039*breath,0,.070)
          at(bowStick.position,.053,-bowing,.102)
          bowStick.quaternion.copy(guitar.quaternion)
          right.copy(bowStick.position);right.z-=.077
        }
      }else if(guitar){
        guitar.position.set(-.155,y+.088,.229)
        guitar.rotation.set(-.07,0,.22+.085*breath-.12*hit)
        finger(left,fretHand,.476+.062*sin(a)+.03*wave,bassist?.006:.004,.071)
        finger(right,pickHand,.018,(bassist?.014:.021)*wave*(.45+.75*hit),.074)
        if(strap)link(strap,start.set(.113,y+.444,.094),guitar.position)
      }else if(drums){
        for(let j=0;j<2;j++){
          const tip=drumTip(tips[j],s,j)
          const rebound=tip.y-1.225
          const palm=j?left:right
          palm.copy(tip).add(end.set(.056*(1-2*j),.018-.85*rebound,-.428).setLength(.431))
        }
      }else if(name==='keys'){
        const upper=synth?0:T.MathUtils.smoothstep(s,44.1,45.1)*(1-T.MathUtils.smoothstep(s,50.8,51.8))
        const level=synth?1.232:1.058+.28*upper
        const z=synth?.365:.321+.204*upper
        left.set(.224+.066*wave,level-.029*hit,z)
        right.set(-.285+.092*breath,level-.025*keyLevel(true,s,3),z+.016)
      }else{
        left.set(.079,1.395+.027*breath,.354)
        right.set(-.38-.13*push,.971+.24*push+.145*wave,.185+.076*push)
      }
      for(let j=0;j<2;j++){
        const k=2*j-1
        const palm=j?left:right
        const pitch=drums?Math.atan2(palm.y-tips[j].y,tips[j].z-palm.z):bow?0:.13
        const grip=strings?(j?fretHand:bow?null:pickHand):null
        arms[j](start.set(.208*k,.385,0).applyQuaternion(torso.quaternion).add(torso.position),palm,.327,grip,
          voice?-.16:pitch,drums?.13*k:bow?0:voice?(j?-1.42:-.68):-k*.27)
        legs[j](start.set(.107*k,y-.029,0),foot.set((cello?.322:.183)*k,.103,seated?.407:.11*k),.432)
        if(drums){
          end.lerpVectors(palm,tips[j],.068)
          link(sticks[j],end,tips[j])
        }
      }
    }
  })
  let solo=0
  const play=(s)=>{
    const {pulse}=accentAt(25,s)
    const {i}=playerAt(s)
    solo=i
    motions.forEach(pose=>pose(s,pulse,i))
    flush()
  }
  play.detail=detail
  // The rig solves its matrices in kit space. Apply the 1.09 backline
  // scale and actual riser here as well as in the instanced draw.
  play.headAt=(out,index=solo)=>parent.localToWorld(heads[index].localToWorld(out.set(0,.01,0)))
  play.headCount=heads.length
  return play
}
