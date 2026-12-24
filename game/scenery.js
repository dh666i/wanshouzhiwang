import * as T from './lib/three.module.min.js'
import {fountains,lowMist} from './effects.js'
import {leds} from './fx.js'
import {buildDeck} from './deck.js'
import {faces} from './screen-tracks.js'
import {configureScrim,restoreFrontLight} from './scrim.js'
import {deck,flipPanel,ribbonHeight,gridY} from './layout.js'
import {paperRain,diamondHaze} from './diamond-paper.js'
import {diamondAir} from './diamond-air.js'
import {yiwaiEffects} from './yiwai-paper.js'
import {screenPose} from './screen-pose.js'
import {tianwaiEffects} from './tianwai-paper.js'
import {cueBanks} from './particle-bank.js'
import {scoreEffects} from './score-effects.js'
import {weatherRig} from './weather-field.js'
import {stageDouble} from './diamond-standin.js'
import {bandPerformance,kitMount,rackToms} from './band.js'
import {curtainCall} from './bow.js'
import {duneSeat} from './dune-seat.js'
import {duneHatch} from './dune-cue.js'
import {deckDrop} from './curtain-cue.js'
import {pianoYaw,pianoScale,pianoSeat} from './performance.js'
import {court} from './luo-dance.js'
import {diamondDance} from './diamond-dance.js'
import {throneRig} from './yexin-throne.js'
import {yexinEffects} from './yexin-effects.js'
import {openingEffects} from './overture-effects.js'
import {cageLasers,cageRows,flyingCages} from './cage-effects.js'
import {athenaRig} from './athena-rig.js'
import {cageRig} from './cage-rig.js'
import {actorGapSq,actorRange} from './camera-motion.js'
const {sin,cos,PI:pi}=Math,tau=2*pi
const base=new T.BoxGeometry()
const group=parent=>{const o=new T.Group();parent.add(o);return o}
function obj(parent,geo,mat,x=0,y=0,z=0){
  const o=new T.Mesh(geo,mat);o.position.set(x,y,z);parent.add(o);return o
}
const plain=color=>new T.MeshBasicMaterial({color})
function boxes(parent,mat,parts){
  const mesh=new T.InstancedMesh(base,mat,parts.length)
  const o=new T.Object3D()
  parts.forEach(([x,y,z,w,h,d,ry=0,rz=0,rx=0],i)=>{
    o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz,'YXZ')
    o.updateMatrix();mesh.setMatrixAt(i,o.matrix)
  })
  parent.add(mesh);return mesh
}
function jewel(factor=1){
  return new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{tint:{value:new T.Color(0xffa64f)},rim:{value:new T.Color(0xffefaf)},factor:{value:factor}},
    vertexShader:`
      varying vec3 pos,n;varying vec3 v;
      void main(){
        vec4 q=vec4(position,1.);
        vec3 N=normal;
        #ifdef USE_INSTANCING
          q=instanceMatrix*q;
          mat3 basis=mat3(instanceMatrix);
          N=basis*(normal/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2])));
        #endif
        vec4 mv=modelViewMatrix*q;
        v=-mv.xyz;
        pos=position;
        n=normalMatrix*N;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec3 pos,n,v;
      uniform vec3 tint,rim;
      uniform float factor;
      void main(){
        vec3 N=normalize(n),V=normalize(v);
        if(dot(N,V)<0.)N=-N;
        vec3 R=reflect(-V,N);
        float edge=pow(max(0.,1.-abs(dot(V,N))),2.0);
        float shine=.19+.14*cos(R.y*14.+R.x*5.)+.13*sin(R.x*27.+R.z*13.);
        float key=pow(max(0.,dot(R,normalize(vec3(.65,.93,.58)))),12.);
        float line=pow(1.-abs(sin(R.y*6.+R.x)),7.);
        float d=clamp(.39+.46*N.y+.25*N.z,.1,1.);
        vec3 rgb=tint*(.15+.7*d)*(.32+shine)+rim*(.38*edge+.86*key+.26*line);
        float scratch=fract(sin(dot(floor(pos.xy*83.),vec2(93.7,56.3)))*421.7);
        float stripe=pow(max(0.,1.-abs(sin(14.*R.y-2.*R.x))),32.);
        rgb=rgb*(.83+.061*scratch)+rim*.44*stripe;
        gl_FragColor=vec4(rgb*factor,1.);
      }`
  })
}
function triangleMesh(parent,tri,material,outline){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(tri.flat(2),3))
  geo.computeVertexNormals()
  const m=obj(parent,geo,material)
  if(outline)m.add(new T.LineSegments(new T.EdgesGeometry(geo,14),outline))
  return m
}
// A suspended, sculpted beast head. Coordinates define both the silhouette and
// the facial planes, including the recessed eye sockets and projecting muzzle.
function mask(parent,mat,accent,trim){
  const fox=group(parent),skin=[],dark=[],eyes=[],inlay=[],filigree=[]
  const fine=(a,b,c)=>{filigree.push(a,b,b,c)}
  const lacquer=jewel(.29)
  for(const side of [-1,1]){
    const p=(x,y,z)=>[side*x,y,z]
    const tip=p(6.74,7.9,-1),ear=p(5.24,1.42,1.26),inner=p(2.32,4.21,.12)
    const e1=p(6.05,6.35,-.24),e2=p(4.9,2.11,1.46),e3=p(3.26,3.84,.86)
    const top=p(0,4.65,.46),ridge=p(0,2.54,2.23),brow=p(2.25,1.86,2.31)
    const mid=p(0,.09,2.99),end=p(4.77,1.27,1.77)
    const eye=p(1.17,-.51,2.51),high=p(3.51,.74,2.14),low=p(2.51,-.66,2.04)
    const cheek=p(4.77,-.54,1.06),jaw=p(3.18,-2.47,.86),jaw2=p(1.62,-3.42,1.62)
    const snout=p(.95,-2.79,3.45),nose=p(.77,-3.33,4.15)
    const chin=p(0,-4.75,2.63),mouth=p(0,-3.92,4.16),noseTop=p(0,-3.08,4.48)
    const rear=p(0,.9,-2.3)
    skin.push([tip,ear,e2],[tip,e2,e1],[tip,e1,inner],[inner,e1,e3],[e3,e2,inner],[inner,e2,ear],
      [inner,top,ridge],[ridge,brow,inner],[inner,brow,ear],[ear,brow,end],[top,inner,rear],
      [inner,ear,rear],[ear,cheek,rear],[cheek,ear,end],[brow,high,end],[brow,ridge,mid],
      [brow,mid,eye],[brow,eye,high],[end,high,cheek],[high,low,cheek],[cheek,low,jaw],
      [low,eye,snout],[eye,mid,snout],[low,snout,jaw],[snout,jaw2,jaw],[snout,nose,jaw2],
      [snout,mid,noseTop],[snout,noseTop,nose],[mouth,nose,jaw2],[mouth,jaw2,chin],[jaw2,jaw,chin],
      [jaw,cheek,rear],[jaw,chin,rear])
    dark.push([e1,e2,e3],[high,eye,low],[nose,noseTop,mouth])
    eyes.push([p(1.41,-.42,2.63),p(3.21,.46,2.36),p(2.48,-.39,2.34)])
    // Layered cheek plates, folded ears, whisker lines and inset eyes.
    for(let i=0;i<9;i++){
      const f=i/8,y=1.56-i*.49,x=4.54-1.7*f*f
      const a=p(x,y,1.23),b=p(x+2.31-.91*f,y-.37-2.1*f,-.94),c=p(x-.65,y-1.35,.69)
      const d=p(x+.84,y-.44-.63*f,1.57-.29*f)
      skin.push([a,b,d],[b,c,d],[a,c,d])
      inlay.push([a,b,c])
      fine(a,d,b)
    }
    for(let i=0;i<10;i++){
      const f=i/10
      fine(p(1.04+.11*f,-2.83-.3*f,3.49),p(1.57+.57*f,-2.65-.61*f,2.94),p(3.51+1.38*f,-2.28-1.93*f,2.72))
      fine(p(3.53+1.29*f,3.78-1.49*f,1.08+f*.46),p(4.73+f*.67,4.74-f*1.1,.67),p(5.98,6.26,-.15))
    }
    inlay.push([p(1.84,-.24,2.62),p(2.07,-.38,2.58),p(2.21,.01,2.56)])
    for(let i=0;i<5;i++){
      const f=i*.16
      fine(p(.03,4.5-f,.63+f),p(1.17-f,3.72-f,1.53+f*.74),p(.03,2.62-f,2.4+f*.33))
    }
    for(let i=0;i<8;i++){
      const a=i*.11
      fine(p(1.11+a,-.46+a*.5,2.57),p(1.5+a,.13+a*.58,2.6),p(3.57+a,1.09+a*.43,2.09))
    }
  }
  triangleMesh(fox,skin,mat,trim)
  triangleMesh(fox,dark,new T.MeshBasicMaterial({color:0x130d13,side:T.DoubleSide}))
  triangleMesh(fox,eyes,accent)
  triangleMesh(fox,inlay,lacquer)
  const wire=new T.BufferGeometry()
  wire.setAttribute('position',new T.Float32BufferAttribute(filigree.flat(),3))
  fox.add(new T.LineSegments(wire,trim))
  fox.userData.lacquer=lacquer
  return fox
}
function piano(parent,metal,ivory){
  const piano=group(parent)
  const ebony=new T.MeshPhongMaterial({color:0x392f35,emissive:0x141218,specular:0xccccff,shininess:29})
  const border=new T.LineBasicMaterial({color:0xe8d9b3})
  const edge=o=>{o.add(new T.LineSegments(new T.EdgesGeometry(o.geometry,19),border));return o}
  const model=new T.Shape()
  model.moveTo(-1,0);model.lineTo(1,0);model.bezierCurveTo(1,-2,-.45,-.98,-.29,-2.5)
  model.bezierCurveTo(-.3,-2.95,-1,-3,-1,-2.44);model.lineTo(-1,0)
  const solid=h=>new T.ExtrudeGeometry(model,{depth:h,bevelSegments:1,bevelSize:.02,bevelThickness:.015})
  edge(obj(piano,solid(.35),ebony,0,.9,0)).rotation.x=-pi/2
  const lid=group(piano)
  lid.position.set(-1,1.3,0);lid.rotation.z=.53
  edge(obj(lid,solid(.06),ebony,1,0,0)).rotation.x=-pi/2
  boxes(piano,ebony,[[0,.82,-.24,2,.15,.6],[-.86,.39,0,.12,.8,.12],[.86,.39,0,.12,.8,.12],[-.56,.45,2.26,.12,.9,.12],[0,.54,-1.2,.76,.17,.44],[-.3,.26,-1.2,.06,.52,.12],[.3,.26,-1.2,.06,.52,.12]])
  const whites=[],blacks=[]
  for(let i=0;i<52;i++){
    whites.push([-1+(i+.5)/26,.94,-.29,.035,.1,.45])
    if([0,2,3,5,6].includes(i%7))blacks.push([-1+(i+1)/26,1.02,-.19,.027,.085,.24])
  }
  const porcelain=new T.MeshPhongMaterial({color:0x97939a,specular:0x343139,shininess:52,emissive:0x17171c})
  const keyBlack=new T.MeshPhongMaterial({color:0x120e1d,specular:0x4b4755,shininess:42})
  const keys=[boxes(piano,porcelain,whites),boxes(piano,keyBlack,blacks)]
  const rows=[whites,blacks],movement=new T.Object3D()
  piano.userData.play=hands=>{
    for(let k=0;k<2;k++){
      const mesh=keys[k]
      for(let i=0;i<rows[k].length;i++){
        const [x,y,z,w,h,d]=rows[k][i]
        let hit=0
        if(hands)for(const hand of hands){
          const target=x*pianoScale-hand.x
          if(Math.abs(target)>.095)continue
          const side=hand.x<0?-1:1
          const digit=Math.round(2+target*side/.024)
          if(digit>=0&&digit<5)hit=Math.max(hit,hand.tap[digit]*Math.max(0,1-43*Math.abs(target-side*(digit-2)*.024)))
        }
        movement.position.set(x,y-.014*hit,z)
        movement.rotation.set(-.069*hit,0,0)
        movement.scale.set(w,h,d)
        movement.updateMatrix()
        mesh.setMatrixAt(i,movement.matrix)
      }
      mesh.instanceMatrix.needsUpdate=true
    }
  }
  boxes(piano,metal,[[.57,1.7,.52,.04,1,.04,0,-.22],[0,1.26,.14,1.99,.035,.1]])
  const wires=[]
  for(let i=0;i<39;i++){
    const offset=i*.039
    const len=.63+1.65*(1-offset/1.72)**2
    wires.push([offset-.82,1.287,len*.5+.086,.009,.012,len])
  }
  boxes(piano,metal,wires)
  boxes(piano,metal,[[-.86,.11,0,.14,.06,.14],[.86,.11,0,.14,.06,.14],[-.56,.15,2.26,.14,.06,.14],
    [0,.21,0,.087,.39,.12],[.11,.085,-.11,.04,.04,.24],[0,.085,-.11,.04,.04,.24],[-.11,.085,-.11,.04,.04,.24]])
  // The bright lattice around the medley piano has triangular openings.
  // Its frame rests on the same platform as the instrument and the bench.
  const silver=new T.MeshPhongMaterial({color:0x9caabd,specular:0x9dabb6,emissive:0x192432,shininess:57})
  const web=group(piano)
  const rods=[],joints=[],boom=[]
  function brace(a,b,r,collection=rods){
    const start=new T.Vector3(...a),end=new T.Vector3(...b)
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),end.clone().sub(start).normalize())
    const angles=new T.Euler().setFromQuaternion(q,'YXZ')
    collection.push([...start.clone().lerp(end,.5).toArray(),r,start.distanceTo(end)+.016,r,angles.y,angles.z,angles.x])
  }
  for(const s of [-1,1]){
    const points=[[s*1.016,.13,.05],[s*1.02,1.29,-.46],[s*.99,1.45,.01],[s*.91,1.31,.68],
      [s*.87,.71,.52],[s*.94,.34,.43],[s*.99,.95,-.46],[s*1.07,1.18,.25]]
    for(const [a,b] of [[0,4],[0,6],[6,1],[1,2],[1,7],[2,7],[3,7],[4,7],[4,6],[3,4],[4,5],[5,0]])
      brace(points[a],points[b],a===4?.025:.041)
    for(const p of points)joints.push([...p,.068,.061,.063])
    brace([s,.77,-.51],[s*.79,.94,-.48],.035)
    brace([s*.79,.94,-.48],[s*.61,.76,-.51],.035)
    brace([s*.61,.76,-.51],[s*.38,.87,-.53],.026)
  }
  function lattice(segments,shape){
    const mesh=new T.InstancedMesh(shape,silver,segments.length)
    const piece=new T.Object3D()
    segments.forEach(([x,y,z,w,h,d,ry=0,rz=0,rx=0],i)=>{
      piece.position.set(x,y,z);piece.rotation.set(rx,ry,rz,'YXZ');piece.scale.set(w,h,d)
      piece.updateMatrix();mesh.setMatrixAt(i,piece.matrix)
    })
    web.add(mesh)
  }
  lattice(rods,new T.CylinderGeometry(.63,.47,1,12))
  lattice(joints,new T.IcosahedronGeometry(.58,1))
  // The microphone mesh lives on the independent mic pivot in stageDouble.
  // End this boom exactly at its ferrule in the piano's local coordinates.
  const micAxis=new T.Vector3(-.51,.27,-.84).normalize()
  const receiver=new T.Vector3(0,1.133,.292).addScaledVector(micAxis,-.227)
    .multiplyScalar(1/pianoScale).add(new T.Vector3(0,-.008,-1.2))
  brace([.49,1.28,.02],[.49,1.51,-.023],.023,boom)
  brace([.49,1.51,-.023],receiver.toArray(),.016,boom)
  boxes(web,silver,boom)
  obj(web,new T.SphereGeometry(.032,12,7),ebony,...receiver.toArray())
  piano.userData.web=web
  piano.scale.setScalar(pianoScale)
  return piano
}
// Fabric cetacean with a ribbed underside and translucent, stitched fins.
function seaProp(scene,skin,edge){
  const hull=group(scene),tri=[],ribs=[],stitches=[]
  const contour=[[-18,.3,.53,.27],[-17.4,1.17,.95,1.44],[-16,1.84,1.3,2.09],
    [-13,2.35,1.62,2.85],[-9,2.6,1.98,3.16],[-4,2.51,2.53,3.06],[1,2.12,2.41,2.58],
    [6,1.56,2.27,2.16],[11,.97,2.52,1.44],[14,.65,3.31,.89],[16,.49,4.58,.64]]
  const ring=(i,k)=>{
    const [x,r,y,z]=contour[i],a=k*pi/12
    return [x,y+cos(a)*r,z*sin(a)]
  }
  for(let i=0;i<contour.length-1;i++)for(let k=0;k<24;k++){
    const a=ring(i,k),b=ring(i+1,k),c=ring(i,k+1),d=ring(i+1,k+1)
    tri.push([a,b,c],[b,c,d])
    if(k%3===0||k>7&&k<17&&i<6)ribs.push(a,b)
    if(i%2===0)stitches.push(a,c)
    if(k>6&&k<18&&i<6){
      const line=[a,b].map(v=>[v[0],v[1]-.061,v[2]*1.014])
      ribs.push(...line)
    }
  }
  for(const side of [-1,1]){
    const p=(x,y,z)=>[x,y,z*side]
    const fin=[p(-7,2,2.5),p(-4,2.22,3.86),p(1.3,1.46,7.3),p(2.25,1.15,7.4),p(1,1.4,5.11),p(-2,1.79,2.61),p(-5,2.13,2.38)]
    const tail=[p(14.9,3.58,0),p(15.1,4.29,2.5),p(15.87,5.86,5.12),p(17.23,6.69,6.36),p(17.66,6.12,4.34),p(17.59,5.21,1.95),p(16.36,4.75,0)]
    for(const [outline,mid] of [[fin,p(-1.96,2.29,4.05)],[tail,p(16.08,5.03,2.21)]])
      outline.forEach((a,k)=>{const b=outline[(k+1)%outline.length];tri.push([a,b,mid]);ribs.push(a,b);stitches.push(a,mid)})
    obj(hull,new T.SphereGeometry(.169,12,8),plain(0x040818),...p(-11.1,1.72,3.13))
  }
  triangleMesh(hull,tri,skin)
  for(const [points,material] of [[ribs,edge],[stitches,new T.LineBasicMaterial({color:0xfbe8b6})]]){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
    hull.add(new T.LineSegments(geo,material))
  }
  return hull
}
function backline(parent,metal,black,ivory){
  const groupA=group(parent),percussion=group(groupA),keyboard=group(groupA)
  const lacquer=new T.MeshPhongMaterial({color:0x45191d,specular:0xffc789,shininess:72})
  const bronze=new T.MeshPhongMaterial({color:0x966334,specular:0x966539,emissive:0x1f1408,shininess:55})
  const skin=new T.MeshPhongMaterial({color:0x827674,shininess:24,specular:0x444249})
  const steel=new T.MeshPhongMaterial({color:0x817e83,specular:0xefecff,shininess:61})
  const disc=(p,x,y,z,r,h,mat,upper=r)=>obj(p,new T.CylinderGeometry(upper,r,h,28),mat,x,y,z)
  const stem=(p,x,y,z,r,h,d=0)=>{const o=disc(p,x,y,z,r,h,steel);o.rotation.z=d;return o}
  const stand=(p,x,z,h)=>{
    stem(p,x,h/2,z,.017,h)
    for(const a of [0,2.09,4.19]){
      const leg=disc(p,x+.13*sin(a),.11,z+.13*cos(a),.014,.35,steel)
      leg.rotation.set(-.92,a,0,'YXZ')
    }
  }
  function kit(x,y,z,r,h,rot){
    const d=group(percussion)
    d.position.set(x,y,z);d.rotation.x=rot
    disc(d,0,0,0,r,h,lacquer)
    for(const s of [-1,1]){
      disc(d,0,s*h*.5,0,r+.022,.038,steel)
      disc(d,0,s*(h*.5+.021),0,r,.015,s>0&&r>.48?black:skin)
    }
    for(let n=0;n<8;n++){
      const a=n*pi*.25
      stem(d,r*sin(a),0,r*cos(a),.014,h)
    }
  }
  kit(0,.56,0,.54,.58,1.571)
  for(const tom of rackToms)kit(...tom)
  kit(-.91,.84,-.38,.37,.56,.18);kit(.77,.86,-.48,.31,.19,.16)
  for(const [x,z,h,r] of [[-1.24,-.38,1.62,.42],[-.95,.44,1.89,.44],[.16,.69,1.76,.23],[1.09,.39,1.99,.52],[1.21,-.53,1.38,.33]]){
    stand(percussion,x,z,h+.11)
    const cym=disc(percussion,x,h,z,r,.052,bronze,.12)
    cym.rotation.z=-x*.15
    disc(percussion,x,h+.049,z,.092,.067,bronze,.03)
  }
  percussion.position.set(kitMount.x,0,kitMount.z);percussion.rotation.y=kitMount.yaw
  percussion.scale.set(1,kitMount.height,1)
  disc(percussion,0,.78,-.9,.26,.14,black);stand(percussion,0,-.9,.73)
  for(const y of [.84,1.12]){
    const z=y>1?.161:-.043
    boxes(keyboard,black,[[0,y,z,2.24,.148,.5],[0,y+.084,z+.13,2.2,.071,.24]])
    const white=[],dark=[]
    for(let i=0;i<43;i++){
      white.push([-.99+i*.046,y+.11,z-.177,.043,.054,.28])
      if([0,1,3,4,5].includes(i%7))dark.push([-.965+i*.046,y+.15,z-.117,.024,.043,.194])
    }
    boxes(keyboard,ivory,white);boxes(keyboard,black,dark)
    boxes(keyboard,metal,[[.68,y+.045,z+.25,.64,.039,.025]])
  }
  for(const z of [-.18,.18])for(const s of [-1,1])stem(keyboard,0,.44,z,.036,1.81,s*1.08)
  for(const s of [-1,1])stem(keyboard,s*.99,1,.07,.039,.42)
  keyboard.position.set(8.25,0,0);keyboard.rotation.y=-.42
  const returns=[]
  for(const s of [-1,1]){
    returns.push([s*8.07,.24,2.04,1.46,.41,.73,s*.26,0,-.29],[s*10.53,.58,-.42,1.16,1.16,.61])
    for(const a of [-.26,.26])disc(groupA,s*10.53+a,.58,-.095,.22,.06,steel).rotation.x=pi/2
  }
  boxes(groupA,black,returns)
  const mic=group(parent)
  disc(mic,0,.047,0,.29,.083,black)
  disc(mic,0,.11,0,.131,.081,steel,.065)
  disc(mic,0,.97,0,.031,1.77,black)
  disc(mic,0,1.28,0,.045,.18,steel)
  disc(mic,0,1.86,.06,.057,.36,black).rotation.x=1.34
  disc(mic,0,1.89,.198,.068,.049,metal).rotation.x=1.34
  obj(mic,new T.SphereGeometry(.079,16,10),steel,0,1.9,.253)
  const cord=new T.CatmullRomCurve3([[0,1.82,-.12],[-.16,1.68,-.22],[-.08,.94,-.15],[-.12,.07,-.16],[-.63,.028,-.45],[-1,.028,-.28],[-1.68,.024,-.73]].map(a=>new T.Vector3(...a)))
  obj(mic,new T.TubeGeometry(cord,36,.013,6,false),black)
  mic.position.set(0,.008,2.86);mic.scale.setScalar(1.09)
  groupA.position.y=.008;groupA.scale.setScalar(1.09)
  return {groupA,mic}
}
function flakes(scene,u){
  const points=[],data=[]
  let x=124760
  const r=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296)
  for(let i=0;i<11600;i++){
    points.push((r()-.5)*145,54*r(),(r()-.5)*105)
    data.push(r(),r(),r())
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('info',new T.Float32BufferAttribute(data,3))
  const mat=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec3 info;uniform float media,pixel,weather;
      uniform vec3 tone1,tone2;
      varying vec3 rgb;varying float mode,rot;
      void main(){
        vec3 p=position;
        float t=media+info.x*456.;
        p.y=mod(p.y-t*(1.33+info.y*2.1),54.);
        p.x+=3.*sin(t*.41+info.x*6.)+sin(t*2.);
        p.z+=1.8*cos(t*.57+info.y*4.);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        rot=t*(1.+info.z*4.);
        mode=weather;
        gl_PointSize=clamp((.035+.158*info.y)*pixel*projectionMatrix[1][1]/max(5.,-mv.z),1.,62.);
        rgb=mix(tone1,tone2,info.z)*(.47+info.y)*smoothstep(0.,4.,p.y)*smoothstep(0.,5.,-mv.z);
          if(mode<1.5)rgb=mix(rgb,vec3(1.),.46)*.81*smoothstep(info.x*.9,info.x*.9+.1,mode);
      }`,
    fragmentShader:`
      varying vec3 rgb;varying float mode,rot;
      void main(){
        vec2 v=gl_PointCoord-.5;
        float alpha=exp(-dot(v,v)*21.);
        if(mode>1.5){
          vec2 w=mat2(cos(rot),-sin(rot),sin(rot),cos(rot))*v;
          alpha=step(abs(w.x),.14)*step(abs(w.y),.39)*(.18+pow(abs(cos(rot)),4.));
        }
        gl_FragColor=vec4(rgb*alpha,1.);
      }`})
  const snow=new T.Points(g,mat);snow.frustumCulled=false;scene.add(snow)
  restoreFrontLight(snow)
  return snow
}
export function scenery(scene,u,screens,sky=scene){
  const panTargets=[]
  const metal=jewel(1.06),shine=jewel(1.75)
  const black=new T.MeshPhongMaterial({color:0x39333b,specular:0x887064})
  const gold=plain(0xf8ba72),accent=plain(0xffecd3),trim=new T.LineBasicMaterial()
  accent.side=T.DoubleSide
  const deckU={...u,...screens?.bind('deck')}
  const centre=group(scene),floor=buildDeck(scene,deckU,boxes),bearings=[],hinges=[]
  const tube=(p,r,y,b,m)=>obj(p,new T.TorusGeometry(r,b,5,96),m,0,y).rotation.x=pi/2
  // Suspended decks ride on four winch lines each. Extend to the roof as they drop.
  const moving=[],pickups=[]
  const cableTop=gridY-.05
  const floorBlend={value:0},wallPass={value:0},leafPass={value:0}
  for(const sign of [-1,1]){
    const cradle=group(scene),lines=group(scene)
    cradle.position.x=lines.position.x=sign*22.65
    lines.name='Cradle cables'
    const frame=[],edges=[],mounts=[],wire=[]
    for(const side of [-1,1]){
      for(const y of [-.46,.46]){
        frame.push([0,y,side*3.1,12.2,.146,.13])
        edges.push([0,y+.03,side*3.18,12.22,.044,.061])
        frame.push([side*6,y,0,.1,.146,6.14])
        edges.push([side*6.1,y+.03,0,.071,.044,6.22])
      }
      for(let i=0;i<12;i++){
        frame.push([i-5.5,0,3.1*side,.093,1.34,.094,0,i%2===0?.82:-.82])
      }
      for(const h of [-1,1]){
        wire.push([side*5.72,.5,h*2.73,.049,1,.049])
        const x=sign*22.65+side*5.72,z=sign*1.14+h*2.73
        pickups.push([x,gridY-.016,z,.47,.23,.48],[x,gridY+1.12,z,.16,2.15,.16])
        mounts.push([side*5.72,.61,h*2.73,.33,.41,.37])
        mounts.push([side*5.72,-.44,h*2.73,.42,.29,.42])
      }
      for(let i=0;i<8;i++)frame.push([side*6,0,i*.75-2.62,.096,1.18,.085,0,0,i%2===0?.71:-.71])
    }
    for(let x=-6;x<=6;x+=.75)frame.push([x,-.39,0,.092,.08,6.07])
    frame.push([0,.37,0,12,.12,6.08])
    boxes(lines,black,wire);boxes(cradle,black,frame);boxes(cradle,gold,edges);boxes(cradle,metal,mounts)
    const ledPanel=obj(cradle,new T.PlaneGeometry(11.93,6.08),leds(u,'FASCIA'),0,.47,0)
    ledPanel.rotation.x=-pi/2
    // Keep the hanging platforms in audience views, outside the close-up
    // relay that looks down the back of the whale.
    for(const rig of [cradle,lines])rig.traverse(o=>o.layers.set(1))
    moving.push([cradle,lines,sign])
  }
  const foxes=group(centre)
  for(let i=0;i<4;i++){
    const a=i*pi/2
    if(i%2===0){
      const pivot=group(foxes)
      pivot.rotation.y=a
      const head=mask(pivot,metal,accent,trim)
      head.scale.set(1.09,1.02,1.26);head.position.z=2.05;head.rotation.x=.04
      head.userData.lacquer.uniforms.tint=metal.uniforms.tint
      head.userData.lacquer.uniforms.rim=metal.uniforms.rim
    }
    // Only the suspended video walls and the hinged displays span the posts.
    const face=group(scene)
    face.rotation.y=a
    const wide=i%2===0,width=wide?deck.width:deck.depth
    const depth=wide?flipPanel.axis:deck.width/2
    const screen=group(face)
    screen.name='Flown screen'
    screen.position.set(0,0,depth+flipPanel.thickness)
    const screenU={...u,shortFace:{value:wide?0:1}}
    // Independent half-height LED bays share one texture and the same
    // decoding clock. The real gap must also let light and scenery through.
    const bays=[]
    const material=leds({...screenU,meshPass:wallPass,...screens?.bind(faces[i])},'RIBBON')
    for(const sign of [-1,1]){
      const bay=group(screen)
      bay.name=sign<0?'Lower LED bay':'Upper LED bay'
      const surface=new T.PlaneGeometry(width,ribbonHeight/2)
      const tex=surface.attributes.uv
      for(let j=0;j<tex.count;j++)tex.setY(j,tex.getY(j)*.5+(sign>0?.5:0))
      const panel=obj(bay,surface,material)
      panTargets.push(panel)
      configureScrim(panel)
      const hardware=[]
      for(const end of [-1,1]){
        const y=end*(ribbonHeight/4-.054)
        hardware.push([0,y,-.12,width-.42,.106,.19])
        const edge=end*(width*.5-.14)
        hardware.push([edge,0,-.09,.16,ribbonHeight/2,.14])
        for(let j=0;j<5;j++)hardware.push([edge,(j-2)*ribbonHeight/10,-.19,.24,.19,.33])
        for(let x=1-width*.5;x<width*.5;x+=2){
          hardware.push([x,y-end*.13,-.17,.46,.31,.28])
          hardware.push([x,y-end*.29,-.21,.1,.57,.16])
        }
      }
      boxes(bay,black,hardware)
      bays.push([bay,sign])
    }
    // P9 of the Ganzhou show, 03:53–04:28. The lower corners
    // open from the top, while the foot stays at the edge of the stage.
    // The pivot, case and surface underneath are modelled, not surveyed.
    const {height:h,thickness:d}=flipPanel
    const fold=group(face)
    fold.name='Folding LED panel'
    fold.position.set(0,deck.y,depth)
    const surface=new T.PlaneGeometry(width,h)
    const leafU={...screenU,meshPass:leafPass,...screens?.bind('flip-'+faces[i])}
    const led=leds(leafU,'FLIP')
    led.side=T.FrontSide
    const front=obj(fold,surface,led,0,h/2,d)
    // The inner face rotates up into the floor. The outer video stays
    // on the moving panel and foreshortens in perspective until edge-on.
    const returnFace=leds({...deckU,floorBlend},'DECK')
    returnFace.defines.RETURN_FACE=1
    returnFace.side=T.BackSide
    const back=obj(fold,surface,returnFace,0,h/2,0)
    // Use the same vertices, UVs and feed for the mesh. Its reverse side
    // must pass light too, without mirroring the video into the stage.
    const veil=obj(fold,surface,leds(leafU,'FLIP'),0,h/2,d)
    panTargets.push(front,back,veil)
    configureScrim(veil)
    veil.material.side=T.DoubleSide
    veil.material.forceSinglePass=true
    veil.visible=false
    veil.name='Hinged LED mesh'
    // The outer chord is visible during the curtain call. Keep it attached
    // to the rolling leaf so the bracing disappears into the well at rest.
    const frame=[[0,.071,d/2,width-.028,.115,d-.012]]
    // Slim rails at the joins of the two rows. Leave the bays open all
    // the way through the case, including at oblique viewing angles.
    frame.push([0,h/2,d*.53,width-.028,.052,.074])
    for(let x=2-width/2;x<width/2;x+=2)frame.push([x,h/2,d*.53,.058,h-.13,.074])
    const web=[]
    for(const z of [.023,d-.023])web.push([0,h-.029,z,width-.012,.05,.042])
    const step=.5,chordDepth=d-.046
    for(let i=0;i<width/step;i++){
      const x=-width/2+(i+.5)*step
      web.push([x,h-.03,d/2,Math.hypot(step,chordDepth),.042,.04,(i%2?1:-1)*Math.atan(chordDepth/step)])
      if(i%4===0)web.push([x-.224,h-.035,d/2,.047,.06,d-.02])
    }
    for(const end of [-1,1])frame.push([end*(width/2-.007),h/2,d/2,.014,h-.02,d-.004])
    boxes(fold,black,frame)
    boxes(fold,new T.MeshPhongMaterial({color:0x898b91,specular:0xc9cbd1,shininess:27}),web).name='Leaf chord'
    hinges.push({fold,front,back,veil})
    const row=group(face)
    row.name='Screen cables'
    row.position.z=screen.position.z-.2
    const cables=[]
    for(const side of [-1,1])for(const f of [.39,.97]){
      const x=side*(width/2-.67)*f
      cables.push([x,.5,0,.048,1,.048])
      pickups.push([x*cos(a)+row.position.z*sin(a),gridY-.024,row.position.z*cos(a)-x*sin(a),.49,.23,.48])
    }
    boxes(row,black,cables)
    bearings.push([screen,row,bays])
  }
  boxes(scene,black,pickups)
  const spine=obj(foxes,new T.SphereGeometry(1,36,22),black,0,.52,0)
  spine.scale.set(4.52,4.37,2.55)
  const double=stageDouble(floor.platform)
  let ensemble,diamonds,air,parade,royal,perimeter,overture,fragments,redLasers,chains,innerRows
  const confetti=paperRain(scene,u)
  const yiwaiPaper=new T.Group()
  yiwaiPaper.name='意外 · 彩喷与纸雨'
  yiwaiPaper.visible=false
  scene.add(yiwaiPaper)
  const tianwaiPaper=new T.Group()
  tianwaiPaper.name='天外来物 · 中台扇光、台沿喷花与蓝色纸雨'
  tianwaiPaper.visible=false
  scene.add(tianwaiPaper)
  const haze=diamondHaze(scene,u)
  const throne=group(centre),spikes=[]
  for(let i=0;i<24;i++){
    const a=i*tau/24
    const r=7.06+(.5+.5*cos(6*a))*.7
    const y=i%4===0?10.2:i%2===0?7.91:5.2
    spikes.push([sin(a)*r,y/2-3.6,cos(a)*r,1.02,y,.62,a,0,.27])
  }
  boxes(throne,shine,spikes)
  const crest=[]
  for(let i=0;i<48;i++){
    const a=tau*i/48,p=(j,r,y)=>[sin(j)*r,y,cos(j)*r]
    const at=j=>p(j,7.43,-2.37)
    const top=j=>p(j,8.4,1.1+3.6*(.5+.5*cos(j*6))**2)
    const b=a+tau/48,mid=p(a+tau/96,8.72,-.32)
    crest.push([at(a),at(b),mid],[at(a),top(a),mid],[top(a),top(b),mid],[at(b),top(b),mid])
    if(i%4===0)obj(throne,new T.OctahedronGeometry(.48),accent,...p(a,8.89,i%8===0?6.57:4.38))
  }
  triangleMesh(throne,crest,metal,trim)
  for(let i=0;i<3;i++)tube(throne,6.92+i*.18,-3.39+i*.57,.2,gold)
  const globe=group(centre)
  globe.name='Star sphere'
  for(let i=0;i<7;i++){
    const orbit=group(globe)
    orbit.rotation.set(.64+i*.328,i*.51,.71+i)
    obj(orbit,new T.IcosahedronGeometry(.29,1),accent,4.68+i*.52,0)
  }
  obj(globe,new T.IcosahedronGeometry(2.91,1),metal)
  const silk=jewel(.82),piping=new T.LineBasicMaterial({color:0xffdfac})
  const whale=seaProp(scene,silk,piping)
  const backlineRoot=group(scene)
  backlineRoot.position.y=deck.y
  const bandKit=backline(backlineRoot,metal,black,plain(0x8e8b89))
  let playBand
  let finalBow,saddle
  // Keep the keyboard, bench, feet and soft contact shades on the same
  // moving insert, clear of all four edges throughout a full turn.
  floor.platform.add(bandKit.mic)
  const instrument=group(floor.platform)
  const keys=piano(instrument,metal,plain(0xddd7ca))
  keys.position.set(0,.008,-.92)
  instrument.position.set(-.42,0,.06)
  const shadows=new T.ShaderMaterial({
    vertexShader:`varying vec2 st;
      void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st;
      void main(){float r=dot(st,st);gl_FragColor=vec4(.001,.001,.002,.76*exp(-r*2.6)*(1.-smoothstep(.52,1.,r)));}`,
    transparent:true,depthWrite:false
  })
  function contact(parent,x,z,w,d){
    const pad=obj(parent,new T.PlaneGeometry(w,d),shadows,x,.004,z)
    pad.rotation.x=-pi/2
    if(parent===double.body)pad.renderOrder=2
    return pad
  }
  contact(instrument,0,-.09,2.11,3.41)
  contact(instrument,0,pianoSeat,1.15,.72)
  for(const [x,z] of [[-.65,-.92],[.65,-.92],[-.43,.79],[-.23,pianoSeat],[.23,pianoSeat]])contact(instrument,x,z,.35,.31)
  contact(bandKit.mic,0,0,1.22,.92)
  contact(double.body,0,0,1.12,.93)
  const bootShadows=[-1,1].map(sign=>contact(double.body,sign*.187,.055+sign*.079,.31,.49))
  contact(bandKit.groupA,-8.25,.45,5.12,3.26)
  contact(bandKit.groupA,8.25,0,3.79,2.15)
  const setWeather=weatherRig(scene,u,sky)
  const jets=fountains(scene,u),fog=lowMist(scene,u)
  let foil
  let stageEffects
  const shapes=[foxes,globe,throne]
  const set=(q,chapter=false,closeFilm=false)=>{
    navigationDirty=true
    const {lift,flip,scene:kind,phase:p,focus,energy,spot}=q
    const tint=u.tone1.value,rim=u.tone2.value
    for(const m of [metal,shine]){
      m.uniforms.tint.value.copy(tint)
      m.uniforms.rim.value.copy(rim)
    }
    gold.color.copy(tint).lerp(rim,.34).multiplyScalar(.67+energy*.43)
    accent.color.copy(rim).multiplyScalar(1.27+energy*1.7)
    trim.color.copy(rim).multiplyScalar(.72)
    const fly=q.fly??.65
    const cloak=(1-.91*q.opening*(1-fly))*(1-.89*q.panelMoment)
    accent.color.multiplyScalar(cloak)
    gold.color.multiplyScalar(cloak)
    if(q.houseUp>.5)gold.color.multiplyScalar(.17)
    floor.set(lift,q.effect?.cage,deckDrop(q),duneHatch(q))
    if(q.curtain&&!finalBow)finalBow=curtainCall(scene,u)
    if(finalBow)finalBow(q)
    if(q.effect?.cage&&!chains)chains=cageRig(floor.platform,double,u)
    if(q.effect?.athena&&!parade)parade=athenaRig(scene)
    if(parade)parade.set(q)
    double.set(q,rim,closeFilm)
    if(q.part.id===19&&!saddle)saddle=duneSeat(floor.platform,double)
    if(saddle)saddle(q)
    if(double.body.visible)for(let i=0;i<2;i++){
      const pad=bootShadows[i]
      const boot=double.bones[i?'boot.L':'boot.R']
      pad.position.x=boot.position.x
      pad.position.z=.055+boot.position.z
      pad.visible=boot.position.y<.132
    }
    if(chains)chains.set(q)
    const intro=q.effect?.overture?q.effect:null
    if(!overture&&intro&&(intro.crown||intro.laser||intro.wings))overture=openingEffects(scene,u)
    if(overture)overture(intro)
    if(q.effect?.yexin&&!royal){
      royal=throneRig(floor.platform,double)
      perimeter=yexinEffects(scene,u)
    }
    if(royal){
      royal.set(q)
      perimeter.set(q.effect)
    }
    if(q.luo&&!ensemble)ensemble=court(scene,u)
    if(ensemble)ensemble(q)
    if(q.diamond&&!diamonds)diamonds=diamondDance(scene)
    if(diamonds)diamonds.set(q)
    confetti.visible=!!q.diamond&&q.diamond.paper>0
    if(q.yiwai&&!yiwaiPaper.children.length)yiwaiEffects(yiwaiPaper,u)
    cueBanks(yiwaiPaper,q.yiwai?.age??-1)
    const tw=q.effect?.tianwai?q.effect:null
    if(tw&&!tianwaiPaper.children.length)tianwaiEffects(tianwaiPaper,u)
    cueBanks(tianwaiPaper,tw?.age??-Infinity)
    haze.visible=!!q.diamond&&q.diamond.blackout>0
    const inPrelude=q.diamond?.prelude?.weight>0
    if(inPrelude&&!air)air=diamondAir(scene,u)
    if(air)air.visible=inPrelude
    const angle=((q.spin??.5)-.5)*tau
    centre.position.y=12.55+focus*2.75+.39*sin(p*.6)
    centre.rotation.y=.081*sin(p*.23)+.035*sin(p*.77)+angle
    centre.scale.setScalar((.78+.21*focus)*(.94+.06*q.light))
    const subject=tw||chapter||[2,10,31,34,35].includes(q.part.id)?null:kind==='fox'||kind==='mask'?foxes:
        kind==='crown'||kind==='finale'?throne:kind==='stars'?globe:null
    for(const part of shapes)part.visible=!spot&&part===subject&&(q.opening<.96||fly>.09)&&q.part.id!==8
    foxes.rotation.y=.24*sin(p*.19)+.061*sin(p*.46)
    throne.rotation.y=p*.12
    globe.rotation.set(p*.14,p*.27,.18*sin(p*.61))
    globe.scale.setScalar(1.18*(1-.999*q.recap))
    instrument.rotation.y=pianoYaw(q)
    instrument.visible=kind==='piano'
    // Retain the piano across the medley and requests. It enters or
    // clears below the lid when the previous or next number is different.
    if(instrument.visible){
      keys.userData.web.visible=q.part.id===26
      keys.userData.play(double.body.userData.motion?.keys)
      const up=q.part.id===26||q.part.id===28?T.MathUtils.smoothstep(q.s,0,6):1
      const down=q.part.id===26||q.part.id===30?T.MathUtils.smoothstep(q.s,q.part.duration-7,q.part.duration):0
      instrument.position.y=-2.1*(1-up+down)
    }
    whale.visible=q.part.id===9&&q.panelMoment>.015
    if(whale.visible){
      const crest=q.effect?.breach??0
      silk.uniforms.tint.value.setRGB(.94,.51,.125).lerp(piping.color.setRGB(.7,.91,1),crest)
      silk.uniforms.rim.value.setRGB(1,.84,.52).lerp(piping.color,crest)
      piping.color.setRGB(.84,.49,.14).lerp(silk.uniforms.rim.value,.34+.5*crest)
      whale.position.set(-1,5.6+.19*sin(q.s*.37),0)
      whale.rotation.y=-.13+.036*sin(q.s*.13)
      whale.rotation.z=.026*sin(q.s*.46)+.059*crest
      whale.scale.set(1.18*q.panelMoment,q.panelMoment,1.15*q.panelMoment)
    }
    // The band is split across fixed bays on the two sides of the middle tile.
    bandKit.groupA.visible=q.part.id===25
    if(bandKit.groupA.visible){
      playBand??=bandPerformance(bandKit.groupA)
      playBand(q.s)
    }
    bandKit.mic.visible=!q.luo&&q.part.id!==26&&q.part.id!==19&&!q.effect?.cage&&(spot||kind==='snow'||q.part.id===34||kind==='tide')&&!whale.visible&&q.houseUp===0
    bandKit.mic.position.x=kind==='piano'?3.48:0
    bandKit.mic.position.y=.004
    if(q.part.id===5||q.part.id===25||kind==='snow')for(const d of shapes)d.visible=false
    for(const [cradle,lines,sign] of moving){
      const height=q.platform??.83
      cradle.position.y=7.12+height*16.89
      cradle.position.z=lines.position.z=sign*1.14
      lines.position.y=cradle.position.y+.63
      lines.scale.y=cableTop-lines.position.y
    }
    const {tilt,bottom,top,opening,extent}=screenPose(q)
    wallPass.value=q.effect?.transmission??0
    leafPass.value=wallPass.value*T.MathUtils.smoothstep(flip,.9,1)
    for(const {fold,front,back,veil} of hinges){
      fold.rotation.x=tilt
      veil.visible=leafPass.value>0
      front.visible=back.visible=!veil.visible
    }
    floorBlend.value=1-T.MathUtils.smoothstep(flip,.005,.23)
    u.wallLimits.value.set(bottom,top)
    const elapsed=q.effect?.cage?q.effect.burst:-1
    const laser=q.effect?.cage?q.effect.laser:0
    if(!redLasers&&laser>.001)redLasers=cageLasers(scene,u)
    if(redLasers)redLasers(laser)
    const lit=q.effect?.cage&&(q.effect.inner>.001||q.effect.downlight>.001)
    if(lit&&!innerRows)innerRows=cageRows(scene,u)
    if(innerRows)innerRows.visible=!!lit
    if(!fragments&&elapsed>=0&&elapsed<3.1)fragments=flyingCages(scene)
    if(fragments)fragments(elapsed,bottom,top)
    if(u.wallGap)u.wallGap.value=opening
    for(const [screen,wire,bays] of bearings){
      screen.scale.y=(top-bottom)/ribbonHeight
      screen.position.y=(top+bottom)/2
      for(const [bay,sign] of bays){
        bay.position.y=sign*(extent/4+opening/2)/screen.scale.y
        bay.scale.y=extent/(top-bottom)
      }
      wire.position.y=top-.07
      wire.scale.y=cableTop-wire.position.y
    }
    jets.visible=q.spray>.001
    const type=u.volley?.value.y??0
    if(type&&!stageEffects)stageEffects=scoreEffects(scene,u)
    if(stageEffects)stageEffects(type)
    const mist=Math.max(q.effect?.mist??0,(q.arrangement?.fog??0)*(u.scoreMix?.value.x??0))
    fog.visible=mist>.001
    if(fog.visible)fog.material.uniforms.density.value=mist
    setWeather(q.air,q.s)
    if(q.snow>1.5&&!foil)foil=flakes(scene,u)
    if(foil)foil.visible=q.snow>1.5&&q.panelMoment<.77
    u.weather.value=q.snow
  }
  function principalHead(out,extra=0){
    return double.bones.head.localToWorld(out.set(0,.14+extra,-.009))
  }
  // Refresh once per rendered pose. A high-rate pointer may send many
  // events between two frames. Only collect actors currently on stage.
  let navigationDirty=true,headCount=0
  const heads=[]
  function collect(cast){
    for(let i=0;i<cast.headCount;i++){
      const p=heads[headCount]??=new T.Vector3()
      if(cast.headAt(p,i))headCount++
    }
  }
  function refreshHeads(){
    if(navigationDirty){
      headCount=0
      if(double.body.visible)principalHead(heads[headCount++]??=new T.Vector3())
      if(bandKit.groupA.visible&&playBand)collect(playBand)
      if(diamonds?.visible)collect(diamonds)
      if(ensemble?.visible)collect(ensemble)
      navigationDirty=false
    }
  }
  function actorHit(eye,ray){
    refreshHeads()
    let d=Infinity
    for(let i=0;i<headCount;i++)d=Math.min(d,actorRange(eye,ray,heads[i]))
    return d
  }
  function navigationHead(eye){
    refreshHeads()
    let best=null,nearest=Infinity
    for(let i=0;i<headCount;i++){
      const p=heads[i]
      const metric=actorGapSq(eye,p)
      if(metric<nearest){nearest=metric;best=p}
    }
    return best
  }
  function headAt(out,q,subject){
    if(q.part.id===25)return playBand.headAt(out)
    if(subject==='silk'&&q.luo?.pair[0].weight>.09)return ensemble.headAt(out)
    if(subject==='parasol'&&q.diamond?.dance>.09)return diamonds.headAt(out)
    return principalHead(out,double.body.userData.layers.includes('orange')?.047:0)
  }
  function castDetail(camera,height){
    if(bandKit.groupA.visible&&playBand){
      const p=camera.position
      const distance=Math.hypot(Math.max(0,Math.abs(p.x)-13.2),p.y-deck.y-1.3,p.z)
      playBand.detail(height*camera.projectionMatrix.elements[5]>225*distance)
    }
    // Vertical projection in pixels at the principal's head, evaluated
    // separately for a side-screen portrait and the spectator's lens.
    const pixels=.89*height*camera.projectionMatrix.elements[5]
    const close=double.body.visible&&pixels>196*camera.position.distanceTo(double.target)
    // The parasol line and the aerialists can be tens of metres from the
    // main lift. Use their own focus marks before skipping small details.
    if(diamonds?.visible||ensemble?.visible){
      const detail=close||pixels>196*camera.position.distanceTo(navigationHead(camera.position)??double.target)
      if(diamonds?.visible)diamonds.detail(detail)
      if(ensemble?.visible)ensemble.detail(detail)
    }
    if(!double.body.visible)return
    double.detail(close,height)
    if(saddle)saddle.camera(camera)
    if(parade?.group.visible)parade.detail(close)
  }
  return {set,floor,double,panTargets,castDetail,headAt,navigationHead,actorHit,confetti,yiwaiPaper,tianwaiPaper,mic:bandKit.mic,
    clearParasol:distance=>diamonds?.clearPortrait(distance),
    yexinBanks:()=>perimeter?.group.children.filter(m=>m.visible).map(m=>m.userData.type)??[]}
}
