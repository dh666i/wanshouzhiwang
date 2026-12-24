import * as T from './lib/three.module.min.js'
import {stickColour} from './lightstick-score.js'
import {lightPlan} from './light-score.js'
import {lightUniforms,lightControl} from './light-control.js'
import {canopyShow} from './sky-canopy.js'
import {motifs} from './stage-motifs.js'
import {droneTurn,glideTurn,seatMotion,audiencePose,orbitElapsed,indoorEntry,entryLift} from './camera-motion.js'
import {fieldAngle} from './camera-curve.js'
import {inspectionPivot,inspectAround,flightRay,pointTurn,advanceTurn,waterEntryAngle,craneRate,orbitFrame,outsideEntry} from './camera-motion.js'
import {orbitRate,orbitAdvance,tourBounds,flightSteps,flightSetting,flightRate,turnPerPixel,grabView,zoomAnchor,advanceZoom,zoomTarget,flyStep,panFlight,panDepth,dollyTo,outdoorAim,outdoorOrbit,outsidePoses,moonFrame,skyWeight,aerialFrame} from './camera-motion.js'
import {buildExterior} from './exterior.js'
import {buildAisles,upperParapet,entrance,startWalk,walk,stopWalk,walkArea} from './promenade.js'
import {buildAnimals} from './stand-animals.js'
import {walkLight} from './walk-light.js'
import {poolMirror} from './pool-mirror.js'
import {horizonRig} from './horizon.js'
import {prismFrame,prismWeight} from './prism-sky.js'
import {leds,particles,optics} from './fx.js'

import {lightingRig,beamAngle} from './lighting.js'
import {placeBanks} from './diamond-light.js'
import {tower,towerView,cameraClearance,apron,deck,pit,apronCutout,flipPanel,deckHeight,lampY,canopy,perimeter,closeUpRange,terrace,standPoint,cameraRange} from './layout.js'
import {buildTowers,portraitCue} from './towers.js'
import {buildApron,buildSupports,buildRoofSteel} from './structure.js'
import {skyLights} from './formation.js'
import {cityFilm} from './luo-film.js'
import {accentAt} from './accents.js'
import {automaton} from './athena-automaton.js'
import {cageHand} from './cage-hand.js'
import {cagePortrait,portraitFov} from './cage-rig.js'
import {yiwaiPalette} from './yiwai.js'
import {directedShot,punchAt,zoomLens} from './director.js'
import {followInsert} from './cinema.js'
import {seals,sealAt,sealLighting,finaleActive,chapterWallAt} from './seals.js'
import {chapterAtlas} from './chapter-film.js'
import {buildLyrics} from './apron-lyrics.js'
import {screenTracks,faces} from './screen-tracks.js'
import {lightSample,blendSample} from './live-light.js'
import {syncHouse,houseUniforms} from './house-light.js'
import {playerAt,playerLens} from './band.js'
import {dancePose} from './diamond-dance.js'
import {deckDrop} from './curtain-cue.js'
import {raisedLights} from './audience.js'
import {neighbourIndex,seatedNeighbours,neighbourRadius} from './near-seats.js'
import {addRoof} from './roof.js'
import {scenery} from './scenery.js'
import {colors,clamp} from './show.js'
const pi=Math.PI, tau=pi*2, {sin,cos}=Math
const Vec=T.Vector3,vec=(x,y,z)=>new Vec(x,y,z),color=new T.Color()
import {seats,sectionOf,sections,lampCamera,apronCamera,towerCamera} from './seating.js'
function randomSource(){
  let a=805719
  return ()=>((a=(Math.imul(a,1664525)+1013904223)>>>0)/4294967296)
}
function mesh(scene,geo,material,x=0,y=0,z=0){
  const obj=new T.Mesh(geo,material);scene.add(obj);obj.position.set(x,y,z);return obj
}
function plane(scene,mat,w,h,x,y,z,ry=0){
  const p=mesh(scene,new T.PlaneGeometry(w,h),mat,x,y,z);p.rotation.y=ry;return p
}
async function assemble(scene,u,screens,sky,loading){
  const rand=randomSource(), basic=new T.MeshBasicMaterial(),shell=new T.MeshLambertMaterial({side:T.DoubleSide})
  const boxes=[],lamps=[],bulbs=[],people=[],fog=[],rays=[]
  const o=new T.Object3D(),Y=vec(0,1,0),A=vec(),B=vec(),axis=vec()
  function put(group,s,c){
    o.scale.set(...s);o.updateMatrix()
    group.push([o.matrix.clone(),typeof c==='number'?new T.Color(c):c.clone()])
  }
  function box(x,y,z,w,h,d,c=0x151419,yaw=0,list=boxes,tilt=0){
    o.position.set(x,y,z);o.rotation.set(tilt,yaw,0,'YXZ');put(list,[w,h,d],c)
  }
  function rail(a,b,r,c=0x393740,list=boxes,w=r){
    A.set(...a);B.set(...b)
    o.position.lerpVectors(A,B,.5)
    o.quaternion.setFromUnitVectors(Y,axis.subVectors(B,A).normalize())
    put(list,[r,A.distanceTo(B)+.015,w],c)
  }
  function instances(list,g,m){
    const obj=new T.InstancedMesh(g,m,list.length)
    list.forEach(([matrix,c],i)=>{obj.setMatrixAt(i,matrix);obj.setColorAt(i,c)})
    scene.add(obj)
    return obj
  }
  function glow(p,r,br,k=rand()){bulbs.push([...p,r,br,k])}
  function strip(a,b,r=.08,k=1){rail(a,b,r,color.setRGB(1.5*k,.91*k,.54*k),lamps)}
  function loop(points,y,r,c,light=0){
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length]
      const args=[[a[0],y,a[1]],[b[0],y,b[1]],r]
      if(light)strip(...args,light)
      else rail(...args,c)
    }
  }
  // Stadium roof and steel grandstand, split by aisles and two continuous service decks.
  const ellipse=standPoint
  const seats=176
  const earth=new T.MeshBasicMaterial({color:0x101014})
  plane(scene,earth,500,500,0,-.2,0).rotation.x=-pi/2
  for(let i=0;i<seats;i++){
    const a=i*tau/seats,b=(i+1)*tau/seats
    for(const [r,y,h,c] of [[1,1,2,0x261d22],[24,12.7,3.2,0x231d21],[49,30,4,0x2c262b],[50,39,16,0x1e2028]]){
      const p=ellipse(a,r,y),q=ellipse(b,r,y)
      box((p[0]+q[0])/2,y,(p[2]+q[2])/2,Math.hypot(p[0]-q[0],p[2]-q[2])+.1,h,.95,c,Math.atan2(p[2]-q[2],q[0]-p[0]))
      if(y<35)strip(ellipse(a,r-.68,y+h*.47),ellipse(b,r-.68,y+h*.47),.104,i%11===0?1:.12)
      if(i%4===0&&y<30)glow(ellipse(a,r-1,y),1.7,1.36)
    }
    const lift=5*cos(2*a)+2*cos(4*a),sl=5*cos(2*b)+2*cos(4*b)
    const p=(f,g=0)=>ellipse(a,6+f*46,46+lift*(1-f)+f*3+g)
    const q=(f,g=0)=>ellipse(b,6+f*46,46+sl*(1-f)+f*3+g)
    rail(p(.016),p(1),2.1,0x1b1b24,boxes,4.4)
    for(let j=0;j<6;j++){
      const f=j/6,n=f+1/6
      rail(p(f,-2),q(f,-2),.2,0x78685e)
      rail(p(f,-4),q(f,-4),.17,0x77685e)
      rail(p(f,-4),p(n,-4),.25,0x897260)
      rail(p(f,-4),p(n,-1.2),.15,0x7e685d)
      rail(p(f,-1.2),p(n,-4),.11,0x655446)
    }
    rail(p(0),q(0),1.5,0x696b72)
    strip(p(0,-.9),q(0,-.9),.145,.29)
    if(i%2===0){
      rail(p(1,-3),ellipse(a,47,29),.45,0x817972)
      glow(p(.18,-4.3),3,1.3)
    }
  }
  // Solid concrete tiers behind the seats, with two parapets and radial aisles.
  const terraces=[],tierColor=[]
  for(let j=0;j<56;j++){
    const {r,y}=terrace(j)
    const dr=j===27?4.776:.776
    const steps=j===27?3.62:j<28?.415:.585
    for(let i=0;i<256;i++){
      const a=i*tau/256,b=(i+1)*tau/256
      const start=ellipse(a,r-.32,y),end=ellipse(b,r-.32,y)
      const back=ellipse(a,r+dr-.32,y),corner=ellipse(b,r+dr-.32,y)
      const top=ellipse(a,r+dr-.32,y+steps),right=ellipse(b,r+dr-.32,y+steps)
      terraces.push(...start,...back,...end,...back,...corner,...end,...top,...right,...corner,...corner,...back,...top)
      const br=(i%8===0?.065:j===27?.044:.017)
      for(let n=0;n<6;n++)tierColor.push(br*.65,br*.82,br)
      for(let n=0;n<6;n++)tierColor.push(.011,.012,.021)
      if(j===28&&i%4===0)upperParapet(a,a+tau/64,r-.42,y,rail)
      if((j===0||j===55)&&i%4===0){
        rail(ellipse(a,r-.42,y+.9),ellipse(a+tau/64,r-.42,y+.9),.089,0x7f716b)
        rail(ellipse(a,r-.42,y),ellipse(a,r-.42,y+.9),.093,0x595757)
      }
    }
  }
  const tiers=new T.BufferGeometry()
  tiers.setAttribute('position',new T.Float32BufferAttribute(terraces,3))
  tiers.setAttribute('color',new T.Float32BufferAttribute(tierColor,3))
  tiers.computeVertexNormals()
  mesh(scene,tiers,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})).layers.set(1)
  const crowd=[],heads=[],bodies=[],arms=[],closeSeats=neighbourIndex()
  const neighbours=[],chairs=[]
  function fan(x,y,z,theta,near){
    const h=rand()*.4+(near?1.37:1.09)
    const lum=.008+.098*rand()**4
    const tint=rand(),face=rand(),jitter=rand()*.55-.27
    const bob=theta+jitter
    const shoulder=.42+.12*rand()
    const clothes=color.setRGB(lum*(.78+.67*tint),lum*(.71+face*.31),lum*(1.23-.63*tint))
    const rowY=y+h*.7
    neighbours.push(x,rowY,z)
    let raised=0,prop
    if(near){
      chairs.push(x,rowY,z,x,rowY,z)
      box(x,y+.45,z,.37,.86,.28,0x12121b,bob,crowd)
      box(x,y+.49,z,.53,.082,.53,0x292932,bob,crowd)
    }
    box(x,y+h*.59,z,shoulder,h*.77,.35,clothes,bob,bodies)
    box(x,y+h-.035,z,.255+.042*face,.321,.27,face>.88?0x65514c:0x221e23,bob,heads)
    if(rand()<.87){
      const k=rand()
      const side=rand()-.5,raise=rand()
      const light=[x+side*.37,y+h+raise*.62,z,.14+rand()*.34,1.35+rand()**4*4.3,k]
      raised=side<0?-1:1
      const offset=raised*shoulder*.4
      const sx=x+cos(bob)*offset,sz=z-sin(bob)*offset
      light[0]=sx-.21*sin(bob)
      light[1]=y+h+(k>.78?.04:.21)+raise*.24
      light[2]=sz-.21*cos(bob)
      prop=light
      if(k>.78||k<.15)arms.push([sx,y+h-.265,sz,bob,...light.slice(0,3),k,x,rowY,z])
      people.push(light)
    }
    closeSeats.add(x,y,z,bob,h,shoulder,clothes,face,near,raised,prop)
  }
  // Use the same open areas as the picker. Rows end at the control desk,
  // sightline gaps and access aisles, including the gap at each short end.
  for(const {shape:{floor,stand}} of sections){
    if(floor){
      for(let x=floor.left+.4;x<floor.right-.25;x+=.85){
        for(let z=floor.top+.45;z<floor.bottom-.25;z+=.99){
          if(x*x/84**2+z*z/56**2>1)continue
          fan(x+rand()*.16,.012,z+rand()*.2,Math.atan2(x,z),true)
        }
      }
    }else{
      for(let j=stand.first;j<stand.last;j++){
        const {r,y}=terrace(j)
        const span=stand.end-stand.start
        const n=Math.floor(span*(76+r)/.88)
        for(let i=1;i<n;i++){
          const a=stand.start+(i+rand()*.37)*span/n
          const [x,,z]=ellipse(a,r,y)
          fan(x,y,z,a,false)
        }
      }
    }
  }
  for(let i=0;i<240;i++){
    const a=i*tau/240,b=(i+1)*tau/240
    for(const r of [-7,-5,-3]){
      rail(ellipse(a,r,.015),ellipse(b,r,.015),.081,0x594641)
    }
  }
  for(const s of [-1,1]){
    for(let i=-2;i<=2;i++){
      box(0,.01,s*(42+i*5.5),5,.12,5.3,0x392f2c)
      for(const z of [-1,1]) glow([z*2.45,.21,s*(42+i*5.5)],1,.84)
    }
  }
  await loading(45,'正在安装屏幕与灯架')
  // Inner oval, lane lines, field passageways and barriers at the audience blocks.
  const surfaceGrass=plane(scene,new T.MeshLambertMaterial({color:0x16251f}),196,130,0,-.121,0)
  surfaceGrass.rotation.x=-pi/2
  const trackGeo=new T.RingGeometry(.866,1,240)
  const runningTrack=mesh(scene,trackGeo,new T.MeshLambertMaterial({color:0x392122}),0,-.053,0)
  runningTrack.scale.set(92.9,62.9,1);runningTrack.rotation.x=-pi/2
  for(let i=0;i<228;i++){
    for(let j=0;j<=6;j++){
      const at=k=>{
        const a=k*tau/228,scale=.868+.0216*j
        return [92.9*scale*sin(a),-.024,62.9*scale*cos(a)]
      }
      rail(at(i),at(i+1),.032,0x786059)
    }
  }
  function barrier(x,z,count,theta=0){
    const pos=(r,y,d=0)=>[x+r*cos(theta)+d*sin(theta),y,z-r*sin(theta)+d*cos(theta)]
    for(let i=0;i<count;i++){
      const r=(i-.5*count)*1.92
      for(const y of [.21,1.08])rail(pos(r,y),pos(r+1.89,y),.046,0x999294)
      for(let n=0;n<10;n++)rail(pos(r+n*.19,.16),pos(r+n*.19,1.078),n?.023:.049,n?0x716869:0xad9b8c)
      rail(pos(r,0,-.3),pos(r,0,.3),.073,0x82776c)
      if(i%5===0)rail(pos(r,.06,-.38),pos(r,.88),.065,0xb3a08c)
    }
  }
  for(const s of [-1,1])for(const h of [-1,1]){
    barrier(s*23.9,h*30.71,21)
    barrier(s*3.1,h*42.1,11,pi/2)
    barrier(s*46,h*37.48,7,pi/2)
    barrier(s*51.32,h*13.52,11,pi/2)
    barrier(s*65.04,h*2.34,14)
    for(let i=0;i<7;i++){
      const x=s*(51.23+4*i),z=h*1.05
      box(x,.06,z,3.97,.12,2,0x494849)
      box(x,.14,z*1.87,3.86,.013,.064,0xb08049)
    }
  }
  buildAisles(box,rail,strip)
  buildAnimals(scene,u,box,strip)
  const edges=[],shadows=[],panels=[]
  buildTowers({box,rail,edges,shadows,face(origin,angle,f){
    const index=1+Number(origin[0]>0)*2+Number(origin[2]>0)
    const feed=screens.bind('tower'+index+(f<0?'a':'b'))
    const material=leds({...u,...feed,portraitSide:{value:f}},'SIDE')
    material.side=T.FrontSide
    const display=plane(scene,material,tower.width,tower.height,...origin,angle)
    display.layers.set(1)
    panels.push(display)
  }})
  // Low grass and a service path follow the perimeter of the touring stage.
  // Batch the blades into one draw call. They catch spill from the side lights.
  const lawn=[],tones=[],turfRand=randomSource()
  for(let k=0;k<48000;k++){
    const side=k%2===0?1:-1,s=k%4<2
    const x=s?(turfRand()-.5)*87:side*(46.91+turfRand()*2.23)
    const z=s?side*(26.91+turfRand()*2.73):(turfRand()-.5)*46
    const baseY=0
    if(Math.abs(x)<6||Math.abs(z)<4)continue
    const h=(.13+.55*turfRand())*(.83+.13*cos(x*.87+z*.72))
    const a=turfRand()*tau,w=.012+.033*turfRand(),dx=w*cos(a),dz=w*sin(a)
    const c=.023+.175*turfRand()
    lawn.push(x-dx,baseY,z-dz,x+dx,baseY,z+dz,x+sin(a)*h*.34,h+baseY,z+cos(a)*h*.33)
    tones.push(.005,.009,.003,.007,.011,.004,c*.67,c,c*.41)
  }
  const turf=new T.BufferGeometry()
  turf.setAttribute('position',new T.Float32BufferAttribute(lawn,3))
  turf.setAttribute('color',new T.Float32BufferAttribute(tones,3))
  turf.computeVertexNormals()
  mesh(scene,turf,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}))
  // Road cases, green track covers and an interrupted access path around the apron.
  const outer=perimeter({width:100,depth:60,radius:9.5},240)
  const curb=perimeter({width:98.3,depth:58.3,radius:8.6},240)
  for(let i=0;i<outer.length;i++){
    const [x,z]=outer[i],[x2,z2]=outer[(i+1)%outer.length]
    const yaw=Math.atan2(z-z2,x2-x)
    const w=Math.hypot(x-x2,z-z2)
    const mx=(x+x2)*.5,mz=(z+z2)*.5
    box(mx,.041,mz,w+.087,.072,1.34,i%2?0x40434a:0x393c41,yaw)
    if(i%3===0)box(mx,.088,mz,.184,.038,1.29,0xb1a17c,yaw)
    if(i%20>16&&Math.abs(mx)>7){
      box(mx,.48,mz,1.08,.81,.64,0x151619,yaw)
      box(mx,.84,mz,1.13,.052,.66,0x554e45,yaw)
      box(mx,.27,mz,1.11,.041,.66,0x656261,yaw)
    }
    if(i%6===1&&Math.abs(mx)>6){
      const [a,b]=curb[i]
      box(a,.32,b,.41,.6,.32,0x342e26,yaw)
      glow([a,.63,b],.75,1.95)
    }
  }
  for(const h of [-1,1])for(const s of [-1,1]){
    for(let i=0;i<11;i++){
      const a=(31.48+1.8*i)*h,b=(51.48-1.17*i)*s
      box(a,.021,b,2.12,.077,2.73,0x175146,s*h*.6)
      box((a+.64*h),.079,b,.12,.04,2.46,0xabab8b,s*h*.6)
    }
  }
  const rim=buildApron(scene,{box,loop,strip})
  const lyrics=buildLyrics(scene,box)
  const surface=new T.Shape(rim.map(([x,z])=>new T.Vector2(x,-z)))
  surface.holes.push(new T.Path(apronCutout().map(([x,z])=>new T.Vector2(x,-z))))
  mesh(scene,new T.ShapeGeometry(surface),leds({...u,...screens.bind('apron')},'FLOOR'),0,apron.y).rotation.x=-pi/2
  buildRoofSteel({box,rail,loop,glow},rays)
  buildSupports({box,rail})
  const roofSet=addRoof(scene,u,{rail,box})
  roofSet.sky=skyLights(scene,u)
  for(let i=0;i<2600;i++)fog.push([rand()*174-87,rand()*45,rand()*98-49,.045+rand()*.125,1.7*rand(),rand()])
  // Architectural spill on the inner lip and the exposed trusses. Use the
  // steelwork itself as the projection surface so the roof occludes it.
  shell.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{yiCue:u.yiCue,yiLight:u.yiLight,yiTime:u.yiTime,house:u.house,
      twCue:u.twCue,twLight:u.twLight,liveCue:u.liveCue,yx:u.yx,overture:u.overture,openBeat:u.openBeat,openRail:u.openRail})
    shader.vertexShader='varying vec3 stadium;\n'+shader.vertexShader.replace(
      '#include <project_vertex>','#include <project_vertex>\nstadium=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;')
    shader.fragmentShader=yiwaiPalette+'\nvarying vec3 stadium; uniform vec4 yiLight,yiTime,twCue,twLight,liveCue,yx,overture,openBeat,openRail; uniform float house;\n'+
      shader.fragmentShader.replace('#include <opaque_fragment>',`
        if(openBeat.z+overture.y+openRail.z+openRail.w>.001&&stadium.y>29.){
          vec2 rim=stadium.xz/vec2(100.,70.);
          float bearing=atan(rim.x,rim.y);
          float lip=1.-smoothstep(.025,.27,abs(length(rim)-.965));
          float section=pow(.5+.5*cos(bearing*72.),5.);
          float run=pow(.5+.5*cos(bearing*4.-openBeat.x*.7854+.17*stadium.y),6.);
          float chase=pow(.5+.5*cos(bearing*8.+openBeat.x*1.57-.42*stadium.y),4.);
          vec3 light=vec3(.39,.54,1.)*(.13*overture.y*run+.061*openBeat.z);
          light+=vec3(.26,.005,.001)*(openRail.z+.39*overture.z)*(.14+.86*run);
          light+=vec3(.21,.115,.022)*openRail.w*(.24+.76*chase);
          outgoingLight+=lip*(.26+.74*section)*smoothstep(29.,39.,stadium.y)*light;
        }
        if(yx.y>.001&&stadium.y>25.){
          float rim=1.-smoothstep(.03,.25,abs(length(stadium.xz/vec2(100.,70.))-1.));
          outgoingLight+=yx.y*rim*smoothstep(25.,38.,stadium.y)*vec3(.22,.131,.057);
        }
        if(twLight.w>.5&&stadium.y>28.){
          vec2 ring=stadium.xz/vec2(100.,70.);
          float rim=1.-smoothstep(.04,.29,abs(length(ring)-1.));
          float pass=pow(.5+.5*cos(6.*atan(stadium.x,stadium.z)-twCue.y*1.57+.067*stadium.y),7.);
          vec3 tint=mix(vec3(1.,.75,.52),vec3(.77,.91,1.),liveCue.w);
          float light=twLight.x*(.036+.079*pass+.022*twCue.z)+.049*liveCue.w+.074*twLight.z;
          outgoingLight+=house*rim*light*tint*smoothstep(28.,38.,stadium.y);
        }
        if(yiCue.z>.001&&stadium.y>28.){
          float bearing=atan(stadium.x/100.,stadium.z/70.);
          float roofRadius=length(stadium.xz/vec2(100.,70.));
          float rim=1.-smoothstep(.015,.068,abs(roofRadius-1.));
          float a=yiCue.x;
          float wave=.5+.5*cos(8.*bearing-1.570796*a+stadium.y*.23);
          vec3 glints=vec3(0.);
          for(int layer=0;layer<2;layer++){
            float k=float(layer);
            vec2 uv=vec2(bearing*(89.+19.*k)/6.2831853+(.43-.72*k)*a,
               stadium.y*.36+.54*sin(8.*bearing+.41*a+k)+.27*k*a);
            vec2 cell=floor(uv);
            vec2 r=fract(uv)-.5;
            float freq=fract(52.982*fract(dot(cell,vec2(.06711056,.00583715))));
            r+=.21*vec2(sin(38.*freq),cos(49.*freq));
            float power=exp(-dot(r,r)*mix(19.,58.,freq))*smoothstep(.18,.84,freq);
            glints+=mix(vec3(1.,.86,.79),festival(7.*freq),.32)*power;
          }
          vec3 ambient=mix(vec3(.24,.132,.079),vec3(.23,.121,.34),yiLight.x);
          ambient=mix(ambient,vec3(.105,.018,.078),yiLight.w);
          float reach=smoothstep(28.,43.,stadium.y)*(.25+.75*rim);
          outgoingLight+=reach*yiCue.z*house*(ambient*(.84+.46*wave)+
            vec3(.11,.15,.24)*yiLight.y+glints*yiLight.x*(.38+1.4*wave*wave+.36*yiTime.z));
        }
        #include <opaque_fragment>`)
  }
  instances(boxes,new T.BoxGeometry(),shell)
  // The central portrait camera sees the arena lighting but not the seated
  // crowd outside its view. Keep the high-count geometry on the main view.
  const nearby=seatedNeighbours(scene,u,closeSeats)
  const fullSeat=new T.InstancedBufferAttribute(new Float32Array(neighbours),3)
  const chairAt=new T.InstancedBufferAttribute(new Float32Array(chairs),3)
  const chair=shell.clone()
  const replaceNear=shader=>{
    shader.vertexShader='attribute vec3 seatOrigin;\n'+shader.vertexShader.replace(
      '#include <project_vertex>',`#include <project_vertex>
      if(distance(seatOrigin,cameraPosition)<=${neighbourRadius}.)gl_Position=vec4(2.,2.,2.,1.);`)
  }
  chair.onBeforeCompile=replaceNear
  instances(crowd,new T.BoxGeometry().setAttribute('seatOrigin',chairAt),chair).layers.set(1)
  raisedLights(scene,u,arms,neighbourRadius)
  // Moving reflected light, strongest at the shoulders and top of the head.
  const audience=shell.clone()
  audience.onBeforeCompile=shader=>{
    replaceNear(shader)
    shader.uniforms.pinkStage=u.pinkStage
    Object.assign(shader.uniforms,{houseTime:u.t,accent:u.tone2,stageLight:u.level,bandReact:u.react,
      yiLight:u.yiLight,yiCue:u.yiCue,house:u.house,twCue:u.twCue,twLight:u.twLight,liveCue:u.liveCue,yx:u.yx,
      volley:u.volley,volleyColor:u.volleyColor,houseSeats:u.houseSeats,houseFocus:u.houseFocus,houseRail:u.houseRail,houseRoof:u.houseRoof,
      houseDye:u.houseDye,houseRun:u.houseRun})
    shader.vertexShader=houseUniforms+'uniform vec4 pinkStage,bandReact,yiLight,yiCue,twCue,twLight,liveCue,yx,volley; uniform float houseTime,stageLight,house; uniform vec3 accent,volleyColor;\nvarying vec3 spill;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
      vec3 row=instanceMatrix[3].xyz;
      float delay=pinkStage.z-length(row.xz)*.018-row.y*.019;
      float sweep=.5+.5*cos(8.*atan(row.x,row.z)-pinkStage.z*2.16-row.y*.07);
      float show=smoothstep(-.38,.21,delay)*(1.-smoothstep(15.,26.,delay));
      float rim=pow(.5+.5*normal.y,2.);
      spill=show*rim*(vec3(.068,.003,.011)*(.23+sweep*sweep)
          +vec3(.134,.047,.022)*exp(-delay*delay*3.));
      float pass=pow(max(.0,cos(atan(row.x,row.z)*6.+houseTime*.67+row.y*.108)),9.);
      spill+=accent*rim*stageLight*pass*(.011+.023*bandReact.w);
      spill+=volleyColor*volley.w*(.023+.12*rim)*house;
      float tierBlend=smoothstep(3.,29.,row.y);
      vec4 reflectedBank=mix(houseRail,houseRoof,tierBlend);
      float incidence=mix(houseFocus.y,houseFocus.x,tierBlend);
      float lobe=exp(-3.1*pow(abs(row.x/111.-incidence),2.));
      vec3 dye=houseSeats.rgb*houseSeats.w*.035+reflectedBank.rgb*reflectedBank.w*(.014+.029*lobe);
      spill+=dye*(.15+.85*rim)*houseFocus.z*house;
      spill+=houseDye*localEcho(row,.51)*house*(.019+.092*rim);
      if(yx.y+yx.w>.001){
        float distanceToLip=length(max(vec2(0.),abs(row.xz)-vec2(46.,26.)));
        float bounce=exp(-.056*distanceToLip)*(.62+.38*sweep);
        spill+=(.12+.88*rim)*(1.-.81*smoothstep(3.,24.,row.y))*
          (vec3(.193,.126,.056)*yx.y*(.09+.91*bounce)+vec3(.019,.025,.034)*yx.w);
      }
      if(twLight.w>.5){
        float tier=smoothstep(1.5,20.,row.y);
        float trace=pow(.5+.5*cos(6.*atan(row.x,row.z)-twCue.y*1.57+.067*row.y),8.);
        float sweep=twLight.x*(.013+.048*trace+.011*twCue.z)*(.64+.67*tier);
        vec3 reflected=vec3(1.,.84,.68)*sweep+vec3(.04,.048,.056)*liveCue.w;
        reflected+=vec3(.072,.043,.018)*twLight.z*(1.-.68*tier);
        spill+=house*(.14+.86*rim)*reflected;
      }
      if(yiCue.z>.001){
        float bearing=atan(row.x,row.z);
        float glow=pow(.5+.5*cos(8.*bearing-yiCue.x*1.570796+row.y*.13),3.);
        vec3 wash=mix(vec3(1.,.54,.27),vec3(.76,.49,1.),yiLight.x);
        wash=mix(wash,vec3(1.,.16,.51),yiLight.w);
        float tier=smoothstep(1.,16.,row.y);
        spill+=wash*(.21+.79*rim)*house*yiCue.z*(.018+.096*tier+.066*glow+.08*yiLight.y);
      }
      float seed=dot(row.xz,vec2(3.78,1.31));
      float sway=sin(houseTime*(1.04+.21*sin(seed))+seed);
      transformed.x+=.046*sway*max(0.,position.y+.45);
      transformed.y+=.013*sin(seed+houseTime*2.7);`)
    shader.fragmentShader='varying vec3 spill;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>', 'outgoingLight+=spill;\n#include <opaque_fragment>')
  }
  const distant=new T.SphereGeometry(.5,8,5).setAttribute('seatOrigin',fullSeat)
  instances(bodies,distant,audience).layers.set(1)
  instances(heads,distant,audience).layers.set(1)
  const trims=basic.clone()
  instances(lamps,new T.BoxGeometry(),trims)
  u.trims=trims
  const strips=basic.clone()
  strips.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{number:u.number,yiLight:u.yiLight,yiCue:u.yiCue})
    shader.vertexShader='varying float barHeight;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nbarHeight=uv.y;')
    shader.fragmentShader=yiwaiPalette+'\nvarying float barHeight;uniform float number;uniform vec4 yiLight;\n'+
      shader.fragmentShader.replace('#include <opaque_fragment>',`
        if(number==31.){
          float i=barHeight*5.3-yiCue.x;
          vec3 tint=mix(festival(i),festival(i+1.),smoothstep(.1,.9,fract(i)));
          outgoingLight*=mix(vec3(1.,.64,.24),tint*1.38,yiLight.x);
          outgoingLight=mix(outgoingLight,vec3(1.74,.19,1.22),yiLight.w);
        }
        #include <opaque_fragment>`)
  }
  instances(edges,new T.PlaneGeometry(),strips).layers.set(1)
  u.sides=strips
  const contact=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec4 bounds;
      void main(){
        vec2 size=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
        bounds=vec4(position.xy*size,.5*size-1.5);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec4 bounds;
      void main(){
        float r=length(max(vec2(0.),abs(bounds.xy)-bounds.zw));
        gl_FragColor=vec4(.001,.001,.002,.84*(1.-smoothstep(.0,1.5,r)));
      }`
  })
  instances(shadows,new T.PlaneGeometry(),contact).layers.set(1)
  particles(scene,u,people,'PEOPLE')
  particles(scene,u,bulbs,'FIXTURES')
  particles(scene,u,fog,'DUST')
  const fixtures=lightingRig(scene,{...u,t:u.rigPhase},rays)
  await loading(60,'正在布置人物与舞美')
  const model=scenery(scene,u,screens,sky)
  model.panTargets.push(...panels)
  return {...model,roofSet,fixtures,lyrics,nearby}
}

export async function venue(canvas,report,art={},loading=()=>{}){
  const mobile=!!globalThis.concert?.mobile
  const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',alpha:false,antialias:false})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(44,1,.24,1080)
  camera.layers.enable(1)
  scene.background=new T.Color(0x080812)
  scene.fog=new T.FogExp2(0x15101a,.0047)
  const light=new T.HemisphereLight(0xdddafc,0xaa8077,.97)
  const keyLight=new T.DirectionalLight(0xffdec7,1.17)
  keyLight.position.set(15,56,20)
  scene.add(light,keyLight)
  light.layers.enable(2);keyLight.layers.enable(2)
  const manager=new T.LoadingManager()
  const texturesReady=new Promise(resolve=>{manager.onLoad=resolve})
  const loader=new T.TextureLoader(manager),u={}
  const maps=new Map()
  if(mobile)loader.setCrossOrigin(undefined)
  const texture=(name,repeat=false)=>{
    const tex=loader.load(art[name]??'./media/'+name)
    maps.set(name,tex)
    if(repeat)tex.wrapS=tex.wrapT=T.RepeatWrapping
    tex.anisotropy=mobile?2:8
    return tex
  }
  const canvasLabel=document.createElement('canvas')
  canvasLabel.width=1536;canvasLabel.height=2496
  const labels=canvasLabel.getContext('2d')
  labels.scale(2,2)
  const lettering=new T.CanvasTexture(canvasLabel)
  lettering.anisotropy=8
  let oldLabel=''
  function writeLabel(text){
    if(text===oldLabel)return
    oldLabel=text
    labels.clearRect(0,0,768,1248)
    labels.fillStyle='#fff';labels.textAlign='center';labels.textBaseline='middle'
    const lines=text==='满地粉钻'||text==='洛城'||text==='雅典娜'?[...text]:text.split('|')
    for(const [i,line] of lines.entries()){
      if(text==='洛城'){
        labels.font='bold 76px KaiTi, SimSun, serif'
        labels.fillText(line,692,122+i*93)
        continue
      }
      if(text==='满地粉钻'||text==='雅典娜'){
        labels.font='bold 64px SimSun, serif'
        labels.fillText(line,69,94+i*70)
        continue
      }
      const latin=/^[A-Z]+$/.test(line)
      labels.font=latin?'500 49px Georgia, serif':'bold 104px SimSun, serif'
      labels.fillText(line,384,624+(i-(lines.length-1)*.5)*142,latin?602:Math.min(602,line.length*86))
    }
    lettering.needsUpdate=true
  }
  const uniforms={motorPattern:new T.Vector4(),beamSlope:0,wash:.6,hold:0,flare:0,folded:0,scenes:new T.Vector4(),monitor:null,relay:0,houseUp:0,number:0,opening:0,panelMoment:0,spray:0,scrim:0,art:0,react:new T.Vector4(),lettering,
    portraitInk:0,portraitGain:1,arches:texture('arches.webp'),wallMap:texture('masonry.webp'),forest:texture('wood.webp'),stars:texture('nebula.webp',true),target:vec(0,12,0),weather:0,level:1,aim:0,house:1,t:1,media:0,look:0,burst:0,lift:0,pixel:900,zones:new T.Vector4(),
    mist:texture('haze.webp',true),ruins:texture('ruins.webp'),pattern:texture('palace.webp'),
    bill:texture('bill.webp'),stamp:texture('lettering.webp'),tone1:new T.Color(colors.ember[0]),tone2:new T.Color(colors.ember[1])}
  uniforms.insertY=deck.y
  uniforms.pinkLight=new T.Vector4()
  uniforms.pinkStage=new T.Vector4()
  uniforms.pinkDance=new T.Vector4()
  uniforms.pinkSweep=new T.Vector4(0,0,0,0)
  uniforms.pinkAir=new T.Vector4(0,0,0,0)
  uniforms.pinkTwin=new T.Vector4(0,0,0,0)
  uniforms.pinkArc=new T.Vector4(0,0,0,0)
  uniforms.pinkCross=new T.Vector4(0,0,0,0)
  uniforms.pinkEcho=new T.Vector2()
  uniforms.pinkSources=new T.Vector4(0,0,0,0)
  uniforms.yiLight=new T.Vector4()
  uniforms.yiTime=new T.Vector4()
  uniforms.yiCue=new T.Vector4()
  uniforms.yiSweep=new T.Vector3()
  uniforms.yiWall=new T.Vector2()
  uniforms.rigPhase=0
  uniforms.pinkSlant=0
  uniforms.costumeShot=0
  uniforms.bowlTint=new T.Color()
  uniforms.rigTint=new T.Color()
  uniforms.houseDye=new T.Color()
  for(const name of ['houseRoof','houseRail','houseSeats','houseFocus','houseRun'])uniforms[name]=new T.Vector4()
  const houseSample=new Float32Array(12)
  const sampled=new Float32Array(9)
  uniforms.wallPicture=null
  uniforms.wallRegion=new T.Vector4()
  uniforms.wallMapUV=new T.Vector4()
  uniforms.wallLower=new T.Vector4()
  uniforms.wallKey=new T.Vector2(0,1)
  uniforms.wallSlope=new T.Vector2(0,1)
  uniforms.wallGap=0
  uniforms.wallLimits=new T.Vector2()
  uniforms.wallReady=0
  uniforms.liveCue=new T.Vector4()
  uniforms.cageState=new T.Vector4()
  uniforms.cageBeat=new T.Vector4()
  uniforms.cageRig=new T.Vector4()
  uniforms.cageOuter=new T.Vector4()
  uniforms.cageInner=new T.Vector4()
  uniforms.cageRhythm=new T.Vector4()
  uniforms.handMap=null
  let handFilm,athenaFilm
  uniforms.athenaBeat=new T.Vector4()
  uniforms.athenaSky=new T.Vector4()
  uniforms.athenaCut=new T.Vector4()
  uniforms.athenaMotion=new T.Vector4()
  uniforms.athenaPalm=new T.Vector2()
  uniforms.overture=new T.Vector4()
  uniforms.openBeat=new T.Vector4()
  uniforms.openRail=new T.Vector4()
  uniforms.openDrum=new T.Vector4()
  uniforms.openAge=2
  uniforms.yx=new T.Vector4()
  uniforms.twCue=new T.Vector4()
  uniforms.twLight=new T.Vector4()
  uniforms.wallCued=0
  uniforms.mainScreens=1
  uniforms.towerScreens=1
  const marks=seals.map(s=>texture(s.file))
  uniforms.sealMap=marks[0]
  uniforms.sealInk=-1
  uniforms.sealDark=0
  uniforms.chapter=new T.Vector3()
  uniforms.chapterArt=null
  uniforms.sealFan=0
  uniforms.sealBlocks=0
  uniforms.recap=0
  uniforms.motif=0
  uniforms.score=new T.Vector4()
  const film=cityFilm()
  uniforms.cityArt=null
  uniforms.cityCue=new T.Vector4()
  uniforms.luoLight=new T.Vector4()
  uniforms.luoSolo=new T.Vector4()
  uniforms.luoPair=new T.Vector4()
  uniforms.bank=new T.Vector4()
  uniforms.air=new T.Vector4(0,0,0,0)
  uniforms.airWave=new T.Vector4(0,0,0,0)
  uniforms.skyStage=new T.Vector4()
  uniforms.airPair=new T.Vector4()
  uniforms.airLow=new T.Color()
  uniforms.airHigh=new T.Color()
  uniforms.scoreMotion=new T.Vector4()
  uniforms.scoreMix=new T.Vector4()
  uniforms.scoreLow=new T.Color()
  uniforms.scoreHigh=new T.Color()
  uniforms.volley=new T.Vector4()
  uniforms.volleyColor=new T.Color()
  uniforms.burstTimes=new T.Vector3()
  uniforms.seatWave=new T.Vector4(0,0,0,0)
  uniforms.lanternFocus=new T.Vector4(0,0,0,0)
  lightUniforms(uniforms)
  for(const [k,v] of Object.entries(uniforms))u[k]={value:v}
  const conduct=lightControl(u)
  const screens=screenTracks(renderer.capabilities.maxTextureSize,report)
  const pool=poolMirror(renderer,scene,u)
  await loading(32,'正在搭建场馆与看台')
  const set=await assemble(scene,u,screens,pool.sky,loading),fx=optics(renderer)
  await loading(74,'正在布置场外灯光')
  const spectatorLamp=walkLight(scene)
  const panorama=buildExterior(scene,u,pool.uniforms)
  const canopyLights=canopyShow(scene,pool.sky,u)
  const motifLights=motifs(scene,u)
  const horizon=horizonRig(pool.sky,u)
  await texturesReady
  const wallSlots=faces.map(screens.bind)
  const leafSlots=faces.map(face=>screens.bind('flip-'+face))
  const towerSlots=['1a','1b','2a','2b','3a','3b','4a','4b'].map(s=>screens.bind('tower'+s))
  const unassigned=slot=>!slot.localActive.value&&slot.localMap.value.x>=0
  // Layer 2 contains the figure, attached props and physical paper shower.
  const relayCamera=new T.PerspectiveCamera(38,tower.width/tower.height,.25,370)
  const feed=new T.WebGLRenderTarget(Math.round(1000*relayCamera.aspect),1000,{type:renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')?T.HalfFloatType:T.UnsignedByteType,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true})
  u.monitor.value=feed.texture
  feed.texture.anisotropy=8
  const relayAt=vec(),relayLook=vec()
  let oldFeed=false
  function renderFeed(q,snap,dt,dressed){
    const mask=q.scene==='fox'||q.scene==='mask'
    const whale=q.part.id===9
    const diamond=q.diamond??q.luo
    const close=q.spot||q.scene==='snow'
    const angle=.35*sin(q.s*.072)+.18*sin(q.s*.147)
    const r=close?13.2:mask?29:30
    const band=q.part.id===25
    const height=whale?8:band?6.25:close?u.insertY.value+1.55:12.55+q.focus*2.75
    relayAt.set(r*sin(angle),height+(close?2.3:1.3*sin(q.s*.161)),r*cos(angle))
    relayLook.set(0,height,0)
    if(diamond){
      const turn=.38*sin(q.s*.24)+.16*cos(q.s*.41)
      const floor=deckHeight(q.lift),k=diamond.close
      relayLook.set(0,floor+1.06,0).lerp(set.double.target,k)
      relayLook.y-=.12*k
      const reach=3.68-2.21*k
      relayAt.set(reach*sin(turn),relayLook.y+.16+.38*diamond.bow,relayLook.z+reach*cos(turn))
      if(q.luo){
        const t=q.s
        if((t>103.4&&t<118)||(t>207&&t<214)||(t>221&&t<229)||(t>236&&t<249)){
          const {x,y,z}=q.luo.pair[0]
          relayLook.set(x,y+.08,z)
          relayAt.copy(relayLook).add(vec(2.8,-.57,5.1))
        }else if((t>45&&t<52)||(t>75&&t<89)||(t>122&&t<130)||(t>165&&t<179)||(t>195&&t<205)||(t>250&&t<255)){
          relayLook.set(0,floor+1,0)
          relayAt.set(9.8*sin(t*.13),floor+4.4,12.7)
        }else{
          relayAt.set((2.37-k*1.22)*sin(turn),relayLook.y+.13,(2.37-k*1.22)*cos(turn))
        }
      }
    }
    if(whale){
      // Look from above the head down the length of the back. The former
      // low side shot could put the raised lip of the deck across the frame.
      relayAt.set(-29+2*sin(q.s*.08),27,6+1.5*cos(q.s*.05))
      relayLook.set(-7,8.7,0)
    }
    if(band){
      const {x,y,z,yaw,name}=playerAt(q.s)
      const turn=yaw+(name==='cello'?.46:name==='keys'?1.11:name==='drums'?.16:.31)+angle*(name==='cello'?.04:.24)
      const range=name==='cello'?2.45:3.2
      relayAt.set(x+range*sin(turn),y+(name==='drums'?1.89:name==='cello'?1.07:.79),z+range*cos(turn))
      relayLook.set(x,y,z)
    }
    if(q.part.id===26&&set.double.body.visible){
      const yaw=set.double.body.rotation.y+1.09+.28*sin(q.s*.29)
      relayLook.copy(set.double.target)
      relayLook.y-=.26
      relayAt.copy(relayLook).add(vec(2.04*sin(yaw),.34,2.04*cos(yaw)))
    }
    if(dressed&&q.effect?.athena){
      const {car}=q.effect
      const wide=(q.s>79&&q.s<85)||(q.s>92&&q.s<99)||(q.s>146&&q.s<162)||(q.s>210&&q.s<219)
      const turn=car.yaw+.21*sin(q.s*.48),span=wide?15.93:2.48+.52*cos(q.s*.49)
      relayLook.copy(set.double.target)
      if(wide)relayLook.y=deck.y+2.17
      else relayLook.y-=.263
      relayAt.set(car.x+span*sin(turn),relayLook.y+(wide?1.37:.13),car.z+span*cos(turn))
    }else if(dressed&&q.effect?.cage){
      cagePortrait(q,set.double,relayAt,relayLook,relayCamera.aspect)
    }else if(dressed){
      const marker=set.double.target
      const shot=Math.floor((q.s+1.73*q.part.id)/9.7)%4
      const angle=[-.26,.12,.43,-.19][shot]+.115*sin(q.s*.65)+set.double.body.rotation.y
      const span=[3.24,1.82,2.51,1.59][shot]
      relayLook.copy(marker)
      relayLook.y-=[.73,.23,.48,.18][shot]
      relayAt.set(marker.x+span*sin(angle),relayLook.y+.082+.07*sin(q.s*.46),marker.z+span*cos(angle))
    }
    const isolated=diamond||dressed
    const blend=isolated||snap||oldFeed!==q.part.id?1:1-Math.exp(-dt*4)
    relayCamera.position.lerp(relayAt,blend)
    relayCamera.lookAt(relayLook)
    relayCamera.fov=isolated?portraitFov:whale?63:band?39:close?33:49+3*cos(q.s*.088)
    relayCamera.updateProjectionMatrix()
    relayCamera.layers.set(isolated?2:0)
    if(!isolated)set.fixtures.detail(relayCamera,feed.height,true)
    renderer.setRenderTarget(feed)
    const background=scene.background
    if(isolated){
      scene.background=null
      renderer.setClearAlpha(0)
    }
    set.castDetail(relayCamera,feed.height)
    renderer.render(scene,relayCamera)
    if(isolated){
      scene.background=background
      renderer.setClearAlpha(1)
    }
    oldFeed=isolated?false:q.part.id
  }
  let angle=-.34,radius=93,height=21,fov=42,camSeat=0,scale=1,focus=.18,quality=1,title=true
  const goals={angle,radius,height,fov,focus,shot:null,wide:'',gaze:null,follow:null},color1=new T.Color(),color2=new T.Color()
  const performerAt=vec(),performerEye=vec(),stand=vec(),headCentre=vec()
  const homeLens={angle:-.28,radius:1.68,pitch:.068}
  function standInFront(){
    set.mic.getWorldPosition(stand)
    const x=performerEye.x-performerAt.x,z=performerEye.z-performerAt.z
    const dx=stand.x-performerAt.x,dz=stand.z-performerAt.z
    const k=(x*dx+z*dz)/(x*x+z*z)
    return k>0&&k<1.1&&Math.hypot(dx-k*x,dz-k*z)<.47
  }
  function followCamera({angle,radius,pitch,shift,baseline,subject},q){
    const {body,target}=set.double
    // Track the moving platform. At closer focal distances reframe around
    // the upper chest and accompany the head as the figure bows.
    const near=1-T.MathUtils.smoothstep(radius,1.17,3.19)
    const tight=1-T.MathUtils.smoothstep(radius,.84,1.46)
    body.getWorldPosition(performerAt)
    let base=performerAt.y,yaw=body.rotation.y+angle
    performerAt.y+=.91-.24*(body.userData.dune?.sit??0)
    performerAt.lerp(target,near*.81)
    performerAt.y+=shift
    performerAt.y=clamp(performerAt.y,base+.08,base+1.82)
    if(q.part.id===25){
      const p=playerAt(q.s)
      const [turn,tilt,span,offset]=playerLens[p.name]
      base=deck.y
      performerAt.set(p.x,p.y+offset+shift,p.z)
      yaw=p.yaw+turn+angle-homeLens.angle
      pitch=clamp(tilt+pitch-homeLens.pitch,-1.46,1.46)
      radius*=T.MathUtils.lerp(span/homeLens.radius,1,tight)
    }else if(subject==='silk'&&q.luo?.pair[0].weight>.09){
      // Stay in world space while the hoist spins, so the figure can
      // complete a full turn without carrying the viewer around with it.
      const p=q.luo.pair[0]
      const lift=Math.max(Math.abs(p.x),Math.abs(p.z))<deck.half?deck.travel*q.lift:0
      performerAt.set(p.x,p.y+lift+.11+shift,p.z)
      yaw=angle
      base=deck.y+lift
    }else if(subject==='parasol'&&q.diamond?.dance>.09){
      const p=dancePose(q.s,q.diamond,5)
      base=deck.y
      // Follow the rising canopy without feeding the fast spin into the camera.
      performerAt.set(p.x,base+1.18+shift+.155*p.overhead-.77*p.sit-.26*p.drop,p.z)
      yaw=p.face+angle
    }
    if(tight>0){
      // Offset from the actual skull, preserving the viewer's own trim.
      // Use the same pose that was just sent to the instance buffer.
      if(set.headAt(headCentre,q,subject)){
        // Reserve extra headroom for the fruit cap and the lotus crown.
        // The tall silhouette rotates with the head, including during a bow.
        const crown=subject==='silk'&&q.luo?.pair[0].weight>.09
        const cap=q.part.id===24&&body.userData.layers.includes('orange')
        const closest=cap?.83:crown?.77:.67
        radius+=(closest-.63)*tight
        headCentre.y+=shift-baseline
        performerAt.lerp(headCentre,tight)
      }
    }
    const span=radius*cos(pitch)
    performerEye.set(span*sin(yaw),radius*sin(pitch),span*cos(yaw)).add(performerAt)
    performerEye.y=Math.max(base+.09,performerEye.y)
    if(body.userData.dune){
      const {y}=body.userData.dune
      const floor=base-y
      const pull=T.MathUtils.smoothstep(.285-y,0,2.74)
      performerEye.y=Math.max(performerEye.y,floor+.25)+pull*3.78
      performerAt.y=Math.max(performerAt.y,floor+.13)
      performerEye.x+=pull*2.97*sin(yaw)
      performerEye.z+=pull*2.97*cos(yaw)
    }
    if(q.curtain&&!q.liftHeld){
      // As the lift disappears keep the observer above the lip of the well.
      // Ease outward before the smoke obscures the centre.
      const pull=T.MathUtils.smoothstep(q.curtain.descent,0,.87)
      performerEye.y=Math.max(performerEye.y,deck.y+.12)+pull*4.76
      performerEye.x+=pull*3.54*sin(yaw)
      performerEye.z+=pull*3.54*cos(yaw)
      performerAt.y=Math.max(performerAt.y,deck.y-.42)
    }
    camera.position.copy(performerEye)
    camera.lookAt(performerAt)
    camera.near=.041
    camera.fov=37+Math.max(0,1.42-camera.aspect)*25
    camera.updateProjectionMatrix()
    set.roofSet.top.visible=true
  }
  // Take over the actual lens, including its initial pitch and any preset
  // framing. Once the viewer has turned, stage motion cannot steer the lens.
  function lookAround(){
    if(!goals.gaze){
      const direction=camera.getWorldDirection(vec())
      goals.gaze={eye:camera.position.clone(),yaw:Math.atan2(direction.x,-direction.z),
        pitch:Math.asin(clamp(direction.y,-1,1)),fly:false}
      if(skyFramed||(goals.shot&&goals.wide)){
        goals.gaze.lens=true
        goals.fov=fov=camera.fov
      }
    }
    return goals.gaze
  }
  function turn(x,y){
    const g=lookAround()
    if(g.outside)g.rail=null
    if(g.drone||g.human){droneTurn(g,x,y);return}
    g.yaw+=x
    g.pitch=clamp(g.pitch+y,-pi/2+.001,pi/2-.001)
  }
  function stopZoom(){
    const g=goals.gaze
    if(!g?.zoom)return
    goals.fov=fov
    g.zoom=null
  }
  function resize(q=quality){
    stopZoom()
    quality=q
    canvas.style.setProperty('--frame',innerWidth/innerHeight)
    const cw=canvas.clientWidth,ch=canvas.clientHeight
    if(!cw||!ch)return
    const budget=quality<.8?420000:quality<1?720000:quality<1.3?1050000:1600000
    scale=mobile?Math.min(Math.min(devicePixelRatio,1.8)*quality,Math.sqrt(budget/(cw*ch))):Math.min(devicePixelRatio*quality,5120/cw,2880/ch)
    const w=Math.round(canvas.clientWidth*scale),h=Math.round(canvas.clientHeight*scale)
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    u.pixel.value=h
    fx.size(w,h,mobile?Math.min(quality,.99):quality)
    // Budget for a full-height tower close-up while preserving the low-cost profile.
    const feedHeight=8*Math.ceil(clamp(h*(quality<.8?.77:quality<1?.9:1.1),mobile?320:576,mobile?960:2160)/8)
    feed.setSize(Math.round(feedHeight*relayCamera.aspect),feedHeight)
  }
  // Preview with the existing renderer. Cancel restores even a hand-positioned
  // camera, including any unfinished transition and automatic tour phase.
  function preview(){
    const before={...goals}
    goals.follow=null
    const state=[angle,radius,height,fov,focus,bird,skyTilt,deckTilt,apronTilt,topDown,camSeat,title,touring,overflight,tourPhase,lastExterior,orbitEntry]
    title=false;touring=false;overflight=false
    return ()=>{
      Object.assign(goals,before)
      ;[angle,radius,height,fov,focus,bird,skyTilt,deckTilt,apronTilt,topDown,camSeat,title,touring,overflight,tourPhase,lastExterior,orbitEntry]=state
    }
  }
  function seat(i,cut=false){
    if(goals.gaze?.fly||goals.gaze?.outside||goals.gaze?.walk||goals.gaze?.singer||radius>156)cut=true
    goals.follow=null
    goals.gaze=null
    goals.shot=null
    goals.wide=''
    if(camSeat===lampCamera||i===lampCamera||camSeat===towerCamera||i===towerCamera)cut=true
    camSeat=i;topDown=i===9
    const [,a,r,h,f]=seats[i]
    Object.assign(goals,{angle:a,radius:r,height:h,fov:f,focus:0})
    if(cut){
      angle=a;radius=r;height=h;fov=f;focus=0
      bird=+topDown;skyTilt=+(i===11);deckTilt=+(i===12);apronTilt=+(i===apronCamera)
    }
  }

  function change(home){
    goals.follow=null
    goals.gaze=null
    goals.shot=null
    if(home&&(camSeat===lampCamera||camSeat===towerCamera))seat(0,true)
    title=home
    if(home)topDown=false
    if(home)Object.assign(goals,{angle:-.34,radius:93,height:21,fov:42,focus:.18})
    else seat(camSeat)
  }
  // Delay the inward motion until the camera has passed the roof on its way up.
  const smoothstepBird=v=>T.MathUtils.smoothstep(v,.31,1)
  let bird=0,topDown=false,skyTilt=0,deckTilt=0,apronTilt=0
  let lastId=-1,pointing=false,touring=false,overflight=false,tourPhase=0,cranePhase=0
  let tourManual=false,tourSpeed=1,tourDirection=1,outsideTour=false,viewpoint='',tourLens=0
  // Keep sky framing separate from the rail's focal length. The first
  // manual nudge locks the visible composition without losing the sky.
  let skyRise=0,skyWide=0,waterAim=0,waterTarget=0
  let lastExterior=null,orbitEntry=null
  const reading=new T.Euler()
  function capture(){
    reading.setFromQuaternion(camera.quaternion,'YXZ')
    return [...camera.position.toArray(),-reading.y,reading.x,reading.z,camera.fov,camera.near]
  }
  function holdPose([x,y,z,yaw,pitch,roll,f,near]){
    goals.shot=goals.follow=null
    goals.wide=''
    touring=overflight=outsideTour=topDown=false
    orbitEntry=lastExterior=null
    bird=skyTilt=deckTilt=apronTilt=0
    goals.angle=angle=Math.atan2(x,z)
    goals.radius=radius=Math.hypot(x,z)
    goals.height=height=y
    goals.fov=fov=f
    goals.focus=focus=0
    goals.gaze={eye:vec(x,y,z),yaw,pitch,roll,near,fly:false,lens:true,fromTour:true,studio:true,maxFov:Math.max(f,105),minFov:Math.min(4,f)}
    camera.position.set(x,y,z)
    camera.rotation.set(pitch,-yaw,roll,'YXZ')
    camera.near=near;camera.fov=f;camera.updateProjectionMatrix()
  }
  // Sample the current skeleton after the platform, vehicle and costume
  // transforms. Manual turns are relative to this frame, with no roll or lag.
  const stageEye=vec(),stageFront=vec()
  function singerView(g){
    const {body,bones}=set.double
    let azimuth=pi,tilt=.045
    if(body.visible)bones.head.localToWorld(stageEye.set(0,.14,.103))
    g.waiting=!body.visible||stageEye.y<deck.y+.42
    if(g.waiting)g.eye.set(0,deck.y+1.65,22.42)
    else{
      g.eye.copy(stageEye)
      stageFront.setFromMatrixColumn(bones.head.matrixWorld,2).normalize()
      azimuth=Math.atan2(stageFront.x,-stageFront.z)
      tilt=clamp(.047+.32*stageFront.y,-.14,.23)
    }
    camera.position.copy(g.eye)
    camera.rotation.set(clamp(g.pitch+tilt,-1.553,1.553),-(g.yaw+azimuth),0,'YXZ')
  }
  let flightLevel=true,flightGrab=false,flightSpeed=3,turnGain=1,flightGuard=true,skyFramed=false
  const limits=()=>outsideTour?tourBounds.outside:tourBounds.indoor
  // Keep the existing travelling shot until the first height or distance input.
  // Freeze its framing, but keep the azimuth clock running. Use the last lens
  // position so the first wheel tick does not jump to a distant rail target.
  function adjustTour(dr,dy,target){
    if(!touring)return
    viewpoint=''
    if(!tourManual){
      goals.radius=radius=outsideTour?radius:cameraRange(angle,height,radius)
      goals.height=bird>.3?goals.height:height
      goals.fov=fov
      tourManual=true
    }
    goals.radius=clamp(target?.radius??goals.radius+dr,...limits().radius)
    goals.height=clamp(target?.height??goals.height+dy,...limits().height)
  }
  function releaseTourLens(){
    // Retain the optical compensation when leaving the protected orbit.
    // The automatic curve can then ease back from the visible lens.
    if(!tourManual)return
    waterTarget=0
    if(!outsideTour)goals.fov=fov=(tourLens||camera.fov)-skyWide-Math.max(0,1.72-camera.aspect)*17
    viewpoint=''
    tourManual=false
  }
  const ray=new T.Raycaster(),planeNormal=vec(),focusPlane=new T.Plane(),aimHere=vec(),mouse=new T.Vector2()
  // Only hit physical screen faces. Ignore thousands of spectators and
  // transparent effects, including the temporary high-altitude layers.
  const pick=new T.Raycaster(),front=vec()
  pick.layers.enableAll()
  function cursorRay(g,x,y){
    const box=canvas.getBoundingClientRect()
    const m=camera.projectionMatrix.elements
    const u=x==null?-m[8]:2*(x-box.left)/box.width-1
    const v=x==null?-m[9]:1-2*(y-box.top)/box.height
    pick.ray.origin.copy(g.eye)
    return flightRay(g,m,u,v,front,pick.ray.direction)
  }
  function cursorDepth(g,x,y){
    cursorRay(g,x,y)
    const hit=pick.intersectObjects(set.panTargets.filter(m=>m.visible),false)[0]
    return panDepth(g.eye,pick.ray.direction,front,hit?.distance,set.actorHit(g.eye,pick.ray.direction))
  }
  const spotLamp=new T.PointLight(0xfff2de,0,29,1.52)
  scene.add(spotLamp)
  let inspection=null,panelState=null
  function aim(x,y){
    pointing=x!==undefined
    if(pointing)mouse.set(x/innerWidth*2-1,1-y/innerHeight*2)
  }
  let lastLightSettings=-1
  function render(dt,q,snap=false){
    panelState=q
    if(screens.orangeTake&&(!goals.follow||q.part.id!==24))screens.orangeTake=false
    screens.duneTake=goals.follow?.subject==='dune'&&q.part.id===19
    if(goals.follow?.subject&&goals.follow.part!==q.part.id)goals.follow.subject=null
    const d=q.diamond
    const yi=q.yiwai
    if(yi){
      u.yiLight.value.set(yi.chase,yi.white,yi.rail,yi.violet)
      u.yiTime.value.set(yi.age,yi.fan,yi.pulse,yi.end)
      u.yiCue.value.set(yi.phase,yi.warm,yi.canopy,yi.burst)
      u.yiSweep.value.fromArray(yi.glints)
      u.yiWall.value.set(yi.upper,yi.lower)
    }else{
      u.yiLight.value.set(0,0,0,0)
      u.yiTime.value.set(0,0,0,0)
      u.yiCue.value.set(0,0,0,0)
      u.yiSweep.value.set(0,0,0)
      u.yiWall.value.set(0,0)
    }
    const city=q.luo
    if(city){
      film.draw(city.cut)
      u.cityArt.value=film.texture
      u.cityCue.value.set(city.cut,city.glow,city.feed,city.border)
      const {hit,sweep,ring,cross}=city.lights
      const {solo,pair:[left,right]}=city
      u.luoLight.value.set(hit,sweep,ring,cross)
      u.luoSolo.value.set(solo.x,solo.z,solo.weight,left.weight)
      u.luoPair.value.set(left.x,left.z,right.x,right.z)
    }else{
      u.cityCue.value.set(0,0,0,0)
      u.luoLight.value.set(0,0,0,0)
    }
    screens.sync(q.preview?-1:q.part.id,q.s,!!q.playing)
    const lyric=set.lyrics(q)
    const chapters=!q.preview&&!city
    const mark=chapters?sealAt(q.t):null
    const combined=chapters&&finaleActive(q.t)
    const wallCue=chapters&&!u.mainScreens.value&&chapterWallAt(q.t)
    if(wallCue){
      const age=q.t-wallCue.start
      u.chapter.value.set(wallCue.id,age,T.MathUtils.smoothstep(age,0,.24)*T.MathUtils.smoothstep(wallCue.end-q.t,0,.41))
      if(wallCue.id===3&&!u.chapterArt.value&&marks.every(t=>t.image))
        u.chapterArt.value=chapterAtlas(marks)
    }else u.chapter.value.set(0,0,0)
    const dim=chapters?sealLighting(q.t):0
    const plan=lightPlan(q,!title&&!combined&&!mark&&!dim&&!q.recap)
    const allowScore=chapters&&!title&&!combined&&!mark&&!q.recap&&q.houseUp<1
    const arrangement=allowScore?q.arrangement:null
    const salvo=allowScore?q.salvo:null
    const scoreGain=(arrangement?.gain??0)*(1-dim)*(1-q.houseUp)
    if(arrangement){
      const {mode,from,to,strength,open,phase,mix}=arrangement
      u.scoreMotion.value.set(mode,strength,open,phase)
      u.scoreLow.value.setHex(from[0]).lerp(color1.setHex(to[0]),mix)
      u.scoreHigh.value.setHex(from[1]).lerp(color2.setHex(to[1]),mix)
    }else u.scoreMotion.value.set(0,0,0,0)
    if(salvo){
      const visibility=(1-dim)*(1-q.houseUp)*clamp(1-(q.effect?.dark??0))
      if(salvo.bursts)u.burstTimes.value.fromArray(salvo.bursts)
      u.volley.value.set(salvo.age,salvo.type,salvo.strength*visibility,salvo.flash*visibility)
      u.volleyColor.value.setHex(salvo.color)
    }else u.volley.value.set(0,0,0,0)
    u.sealInk.value=combined?0:mark?.ink??-1
    if(mark)u.sealMap.value=marks[mark.cue.index]
    // Decoded clips take precedence in the shader. Keep the fallback black
    // while a seek or recording change is waiting for its first video frame.
    u.sealDark.value=+(combined||!!mark)
    u.sealFan.value=mark?.cue.index===0?mark.ink:0
    u.sealBlocks.value=mark?.cue.index===1?mark.ink:0
    const primary=wallSlots[0]
    // Only a lit wall casts its video reflection onto the floor.
    u.wallReady.value=u.mainScreens.value*primary.localActive.value
    u.wallCued.value=primary.localCued.value
    u.wallPicture.value=primary.localFeed.value
    u.wallRegion.value.copy(primary.localRect.value)
    u.wallMapUV.value.copy(primary.localMap.value)
    u.wallKey.value.copy(primary.localKeystone.value)
    u.wallLower.value.copy(primary.localLower.value)
    u.wallSlope.value.copy(primary.localSlope.value)
    u.pinkSlant.value=d?.slant??0
    const prelude=d?.prelude
    if(prelude){
      const {roof,apron,energy,weight,pair,cold,pearls,hit,age,wave}=prelude
      u.pinkSweep.value.set(roof,apron,energy,weight)
      u.pinkAir.value.set(pair,cold,pearls,hit)
      const {leftOffset,rightOffset,left,right,foot,row,white}=prelude
      u.pinkTwin.value.set(leftOffset,rightOffset,left,right)
      u.pinkArc.value.set(foot,row,white,.17+.51*energy+.22*foot+.1*hit)
      u.pinkCross.value.set(prelude.crossing,prelude.reach,prelude.height,prelude.roll)
      u.pinkEcho.value.set(age,wave)
      placeBanks(u.pinkSources.value,roof,apron)
    }else{
      u.pinkSweep.value.set(0,0,0,0)
      u.pinkAir.value.set(0,0,0,0)
      u.pinkTwin.value.set(0,0,0,0)
      u.pinkArc.value.set(0,0,0,0)
      u.pinkCross.value.set(0,0,0,0)
      u.pinkEcho.value.set(0,0)
      u.pinkSources.value.set(0,0,0,0)
    }
    if(d){
      u.pinkLight.value.set(d.banks,d.flash,d.rail,d.question)
      u.pinkStage.value.set(d.deckDots,d.cool,d.impact,d.paper)
      u.pinkDance.value.set(d.hit,d.index,d.fan,d.groupX)
    }else{
      u.pinkLight.value.set(0,0,0,0)
      u.pinkStage.value.set(0,0,0,0)
      u.pinkDance.value.set(0,0,0,0)
    }
    u.t.value=q.phase
    u.rigPhase.value=q.rigPhase??q.phase
    u.media.value=q.s
    u.recap.value=q.recap
    u.hold.value=q.hold
    u.flare.value=q.flare
    const portrait=portraitCue(q)
    writeLabel(portrait.text)
    u.portraitInk.value=portrait.ink
    u.portraitGain.value=portrait.blackout*(1-dim)
    u.houseUp.value=q.houseUp
    u.number.value=q.part.id
    u.folded.value=1-T.MathUtils.smoothstep(q.flip,0,.015)
    u.opening.value=q.opening
    u.panelMoment.value=q.panelMoment
    u.spray.value=q.spray
    const effect=q.effect
    const air=q.air
    if(air){
      u.air.value.set(air.density,air.time,air.wind,air.sky)
      u.airWave.value.set(air.age,air.force,air.bearing??air.still,air.kind)
      u.airLow.value.setHex(air.low)
      u.airHigh.value.setHex(air.high)
      if(air.lantern){
        const {gather,spread,flare,cool}=air.lantern
        u.airPair.value.set(gather,spread,flare,cool)
      }else if(air.flight){
        const {x,y,z,air:lift}=air.flight
        u.airPair.value.set(x,y,z,lift)
      }else if(air.surf){
        const {u:clock,high,height,release}=air.surf
        u.airPair.value.set(clock,+high,height,release)
      }else if(air.wake){
        const {age,lag,first,second}=air.wake
        u.airPair.value.set(age,lag,first.angle,second.angle)
      }else if(air.pair||air.duet){
        const [l,r]=air.pair??air.duet
        u.airPair.value.set(l?.x??-20.2,l?.z??12.39,r?.x??20.2,r?.z??13.71)
      }else u.airPair.value.set(0,0,0,0)
    }else{
      u.air.value.set(0,0,0,0)
      u.airWave.value.set(0,0,0,0)
    }
    const cage=effect?.cage?effect:null
    if(cage){
      u.cageState.value.set(cage.wall,cage.hole,cage.hand,cage.impact)
      u.cageBeat.value.set(cage.phase,cage.pulse,cage.tap,cage.wave)
      u.cageRig.value.set(cage.grid,cage.fan,cage.chorus,cage.finale)
      u.cageOuter.value.set(Math.max(cage.rays,cage.rebound),cage.rake,cage.closing,cage.cycle)
      u.cageInner.value.set(cage.inner,cage.tiles,cage.spread,cage.downlight)
      u.cageRhythm.value.set(cage.drum,cage.stick,cage.bank,cage.delay)
    }else{
      u.cageState.value.set(0,0,0,0)
      u.cageBeat.value.set(0,0,0,0)
      u.cageRig.value.set(0,0,0,0)
      u.cageOuter.value.set(0,0,0,0)
      u.cageInner.value.set(0,0,0,0)
      u.cageRhythm.value.set(0,0,0,1)
    }
    u.handMap.value=null
    const parade=effect?.athena?effect:null
    if(parade){
      const e=parade
      u.athenaBeat.value.set(e.phase,e.bass,e.edge,e.bank)
      u.athenaSky.value.set(e.intro,e.silver,e.cloud,e.hush)
      u.athenaCut.value.set(e.ocean,e.gold,e.glitch,e.live)
      u.athenaMotion.value.set(e.car.x,e.car.z,e.fan,e.chorus)
      const needArt=!u.mainScreens.value||wallSlots.some(unassigned)||leafSlots.some(unassigned)||
        !u.towerScreens.value||towerSlots.some(unassigned)
      if(e.live>.001&&needArt){
        athenaFilm??=automaton()
        u.handMap.value=athenaFilm(renderer,q.s,e,u.athenaPalm.value)
      }
    }else u.athenaBeat.value.set(0,0,0,0)
    if(cage?.hand>.001&&(!u.mainScreens.value||wallSlots.some(unassigned))){
      handFilm??=cageHand()
      u.handMap.value=handFilm(renderer,q.s,cage)
    }
    const openingShow=effect?.overture?effect:null
    if(openingShow){
      const o=openingShow
      u.overture.value.set(o.warm,o.chase,o.fan,o.curtain)
      u.openBeat.value.set(o.phase,o.pulse,o.crown,o.wave)
      u.openRail.value.set(o.cold,o.foot,o.redBeat,o.gold)
      // Keep the decay envelopes on the media clock. No frame-rate dependent
      // attack smoothing or extra analyser delay on an already measured hit.
      const gain=o.rhythm*(1-.97*o.black)
      u.openDrum.value.set(o.bass*gain,o.crack*gain,o.fill*gain,o.tick)
      u.openAge.value=o.beatAge
    }else{
      u.overture.value.set(0,0,0,0)
      u.openBeat.value.set(0,0,0,0)
      u.openRail.value.set(0,0,0,0)
      u.openDrum.value.set(0,0,0,0)
      u.openAge.value=2
    }
    const yx=effect?.yexin?effect:null
    if(yx)u.yx.value.set(yx.laser,yx.gold,yx.smoke,yx.fan)
    else u.yx.value.set(0,0,0,0)
    const tw=effect?.tianwai?effect:null
    if(tw){
      u.twCue.value.set(tw.age,tw.phase,tw.pulse,tw.fan)
      u.twLight.value.set(tw.foot,tw.flare,tw.gold,1)
    }else{
      u.twCue.value.set(0,0,0,0)
      u.twLight.value.set(0,0,0,0)
    }
    const whiteLight=effect?.whiteLight??effect?.white??0
    u.liveCue.value.set(effect?.sea??effect?.red??effect?.fire??effect?.snow??0,
      effect?.blue??effect?.green??effect?.flare??effect?.iris??effect?.lamps??0,
      effect?.rim??effect?.laser??effect?.breach??effect?.gold??effect?.crest??effect?.dark??0,whiteLight)
    u.scrim.value=q.wall
    const cue=q.cue
    const accent=accentAt(city?36:q.part.id,q.s)
    u.scoreMix.value.set(scoreGain,accent.pulse,accent.bank,salvo?.wave??-1)
    const intensity=(1-q.opening)*(1-q.houseUp)*(1-q.recap)*(d||cage||parade ? 0 : yi ? yi.fan*.38 : q.spot&&!city ? .38 : 1)
    u.bank.value.set(accent.age,accent.strength*intensity,accent.pulse*intensity,accent.bank)
    u.art.value=cue.art
    u.motif.value=cue.motif
    u.score.value.set(cue.energy,cue.tone,cue.hit,cue.mix)
    let [bass,voice,high]=q.spectrum??[q.beat,0,0]
    let attack=q.attack||0
    if(plan.drive>0){
      const w=plan.quiet?.93:.72
      bass+=(plan.bass-bass)*w
      voice+=(plan.voice-voice)*w
      high+=(plan.high-high)*w
      attack=attack*(1-w)*plan.music.bass+w*Math.max(plan.kick,.68*plan.snare)
    }
    if(plan.soft)attack*=.44
    const settings=plan.mode+4*Number(plan.soft)+8*(q.pattern||0)
    const lightSnap=snap||lastLightSettings!==settings
    lastLightSettings=settings
    const impulse=lightSnap||lastId!==q.part.id?1:1-Math.exp(-dt*10)
    const levels=u.react.value
    levels.x+=(bass-levels.x)*impulse;levels.y+=(voice-levels.y)*impulse
    levels.z+=(high-levels.z)*impulse;levels.w+=(attack-levels.w)*impulse
    u.house.value=q.power*(.91+.17*levels.y+.23*levels.w)

    u.level.value=q.light*(.33+.82*q.energy)*(.91+.15*levels.x+.14*levels.w)
    u.level.value=Math.max(u.level.value,q.hold*.78)
    if(d)u.level.value=d.light*(1+.1*levels.w)
    if(yi)u.level.value=yi.light*(1+.064*levels.w)
    u.level.value*=1-dim
    u.aim.value=pointing?1:q.spotlight
    // The remaining weight selects the travelling wave in the fixture shader.
    const w=u.scenes.value
    for(let j=0;j<4;j++){
      const next=Number(q.beams===j)
      if(!city&&!d)w.setComponent(j,T.MathUtils.lerp(Number((q.handoff??cue).previous===j),next,(q.handoff??cue).travel))
      else w.setComponent(j,T.MathUtils.lerp(w.getComponent(j),next,snap||q.part.id!==lastId?1:1-Math.exp(-dt*1.25)))
    }
    const mix=snap||q.part.id!==lastId?1:1-Math.exp(-dt*5.8)
    const motor=u.motorPattern.value
    for(let i=0;i<4;i++)motor.setComponent(i,motor.getComponent(i)+(Number(q.pattern===i+1)-motor.getComponent(i))*mix)
    const aperture=beamAngle(q.beamZoom*(q.zoomHeld?1:1-.65*plan.prep))
    u.beamSlope.value=Math.tan(aperture*pi/360)
    const floorY=deckHeight(q.lift,cage)-deckDrop(q)
    u.lift.value=q.lift
    u.insertY.value=floorY
    u.wash.value=(q.wash??.65)*(1+.16*u.bank.value.z)
    const {zones,burst,tone1,tone2}=u
    zones.value.multiplyScalar(Math.exp(-dt*2.8))
    burst.value*=Math.exp(-dt*2.2)
    const a=snap?1:1-Math.exp(-dt*6.3),b=snap||lastId<0?1:1-Math.exp(-dt*3.5)
    if(touring&&!goals.follow){
      // The motor drives the eye and its target together. Only user drags
      // need damping. A 1x -> 0.01x change must not coast through reverse.
      let turnTime=dt
      if(orbitEntry&&!outsideTour){
        const {age,duration,delay}=orbitEntry
        turnTime=orbitElapsed(age+dt,duration,delay)-orbitElapsed(age,duration,delay)
      }
      const delta=orbitAdvance(tourPhase,turnTime,tourSpeed,tourDirection,overflight,outsideTour)
      goals.angle+=delta;angle+=delta
      tourPhase+=turnTime*tourSpeed
      if(!tourManual){
        cranePhase+=dt*craneRate(tourSpeed)
        orbitFrame(cranePhase,goals.angle,overflight,outsideTour,goals)
      }
    }
    angle+=Math.atan2(sin(goals.angle-angle),cos(goals.angle-angle))*a
    const travel=outsideTour&&touring&&viewpoint&&!snap?1-Math.exp(-dt*2.65):a
    radius+=(goals.radius-radius)*travel;height+=(goals.height-height)*travel
    if(goals.gaze?.zoom&&!goals.follow){
      fov=advanceZoom(goals.gaze,fov,goals.fov,dt,snap)
    }else fov+=(goals.fov-fov)*travel
    focus+=(goals.focus-focus)*a
    const theta=angle+(title?.057*sin(.118*q.s):0)
    const exterior=touring&&outsideTour
    // Join the outside rail from the actual image. The overhead close-up
    // can start well inside its minimum radius. Move out above the roof
    // before reaching the normal rail, with zero initial radial speed.
    const entry=touring?orbitEntry:null
    if(entry&&!goals.follow)entry.age+=dt
    const join=entry?T.MathUtils.smootherstep(entry.age,0,entry.duration):1
    let distance=exterior?(entry?T.MathUtils.lerp(entry.radius,radius,join):radius):cameraRange(theta,height,radius)
    const push=exterior?0:cameraClearance(theta,distance)
    bird+=((topDown?1:0)-bird)*a
    distance=T.MathUtils.lerp(distance,5,smoothstepBird(bird))
    camera.position.set(distance*sin(theta),T.MathUtils.lerp(Math.max(push,height+(title?cos(q.s*.17):0)),132,bird),distance*cos(theta))
    const seatCode=sectionOf(camSeat)?.code
    const endBlock=seatCode==='E05'||seatCode==='B05'
    const framePair=!title&&!touring&&!goals.gaze?.fromTour&&(camSeat===2||camSeat===3||endBlock)
    // Keep both outer rails inside the frame on the two closest end blocks.
    const minAspect=(16/9)*(endBlock?1.055:1)
    camera.fov=framePair&&camera.aspect<minAspect?
      360/pi*Math.atan(Math.tan(fov*pi/360)*minAspect/camera.aspect):fov+Math.max(0,1.72-camera.aspect)*17
    const detail=1-T.MathUtils.smoothstep(distance,36,72)
    const onFloor=q.spot||q.scene==='snow'||q.part.id===5
    const lookY=onFloor?floorY+1.62:12.1+q.focus*3.3
    const roofFocus=T.MathUtils.smoothstep(camera.position.y,51,93)*(1-bird)
    let aimY=T.MathUtils.lerp(15,lookY,detail)
    // Only compose an untouched wide shot. Never steer the viewer's
    // fixed-seat, manually framed, handheld or free-flight lens.
    const aerial=skyWeight(air)
    const gem=d&&!q.pattern&&!q.preview&&!q.recap&&dim<.01?prismWeight(q.s):0
    const highSubject=gem>.001||(air?.lantern?air.sky>.001:aerial>.001)
    skyFramed=!!highSubject&&!goals.gaze&&!goals.shot&&!inspection&&
      !title&&!q.director&&!goals.follow&&bird<.001&&camera.position.y<40&&
      (touring?!overflight&&!tourManual:(camSeat<5||!!sectionOf(camSeat))&&Math.abs(goals.fov-seats[camSeat][4])<.01)
    const frame=!skyFramed?null:gem>.001?
      prismFrame(theta,distance,camera.position.y,aimY,camera.fov,gem):air.lantern?
      moonFrame(theta,distance,camera.position.y,aimY,camera.fov,air.sky):
      aerialFrame(theta,distance,camera.position.y,aimY,camera.fov,aerial,air.kind)
    if(touring&&!outsideTour&&!goals.follow){
      // Hold the offsets while the user zooms or cranes. Ease out when
      // the subject lands, or when returning to the automatic rail.
      const lock=tourManual&&highSubject&&!overflight
      const follow=lock?0:snap?1:a
      skyRise+=((frame?frame.aimY-aimY:0)-skyRise)*follow
      skyWide+=((frame?frame.fov-camera.fov:0)-skyWide)*follow
      aimY+=skyRise
      camera.fov+=skyWide
    }else if(frame){
      aimY=frame.aimY;camera.fov=frame.fov
    }
    // From the floor the near screen is much closer than the stage centre.
    // Frame its lettering while it is lowered, easing back to the set on reveal.
    if(!title&&!touring&&sectionOf(camSeat)?.isFloor&&q.opening){
      const edge=Math.min(deck.width/2/Math.max(.01,Math.abs(sin(theta))),deck.depth/2/Math.max(.01,Math.abs(cos(theta))))
      const screenY=height+(16.3-height)*distance/Math.max(13,distance-edge)
      aimY=T.MathUtils.lerp(aimY,screenY,q.opening*(.52+.48*q.hold)*(1-T.MathUtils.smoothstep(height,6,14)))
    }
    skyTilt+=((!title&&camSeat===11&&!touring?1:0)-skyTilt)*a
    deckTilt+=((!title&&camSeat===12&&!touring?1:0)-deckTilt)*a
    apronTilt+=((!title&&camSeat===apronCamera&&!touring?1:0)-apronTilt)*a
    const centerY=T.MathUtils.lerp(T.MathUtils.lerp(aimY,floorY+.85,deckTilt),canopy.height-3.1,roofFocus)
    // When the terraces or roof limit the orbit, compensate optically instead
    // of pushing the camera through the stands or losing the user's framing.
    if(touring&&tourManual&&bird<.01&&Math.abs(radius-distance)>.001){
      const rise=camera.position.y-centerY
      const ratio=Math.hypot(radius,rise)/Math.hypot(distance,rise)
      camera.fov=clamp(360/pi*Math.atan(Math.tan(camera.fov*pi/360)*ratio),12,94)
    }
    // Aim normally at apron bar 36, above the front service lane.
    // Retain the orbit controls relative to this close-up.
    const gaze=goals.gaze
    const macro=camSeat===lampCamera&&!title&&!touring&&!gaze
    const towerClose=camSeat===towerCamera&&!title&&!touring&&!gaze
    if(towerClose){
      const lens=towerView(theta,radius,height,fov)
      camera.position.set(lens.x,lens.y,lens.z)
      camera.lookAt(tower.x,lens.aim,tower.z)
      camera.fov=lens.fov
      distance=Math.hypot(camera.position.x,camera.position.z)
    }else if(macro){
      const [,azimuth,r]=seats[lampCamera],yaw=theta-azimuth
      const near=Math.max(4,distance-r+closeUpRange)
      camera.lookAt(camera.position.x-near*sin(yaw),lampY[0]+.22,camera.position.z-near*cos(yaw))
    }else{
      // The apron camera frames the near landing, below the usual stage
      // centre. Retain the same focus when the viewer orbits to another face.
      const azimuth=theta-seats[apronCamera][1]
      const reach=apronTilt*Math.min(distance-6,(pit.edge-1)/Math.max(.01,Math.abs(cos(azimuth))),
        (deck.width/2+1)/Math.max(.01,Math.abs(sin(azimuth))))
      const y=title?14:T.MathUtils.lerp(centerY,43,skyTilt)
      camera.lookAt(sin(azimuth)*reach,T.MathUtils.lerp(y,deck.y+.47,apronTilt),cos(azimuth)*reach)
    }
    if(exterior){
      waterAim+=(waterTarget-waterAim)*travel
      const aim=outdoorAim(theta,distance,height,waterAim)
      if(entry){
        camera.position.y=T.MathUtils.lerp(entry.height,height,join)
        const pitch=Math.atan2(aim-height,distance)
        camera.rotation.set(T.MathUtils.lerp(entry.pitch,pitch,join),theta-entry.yaw*(1-join),entry.roll*(1-join),'YXZ')
        if(join===1)orbitEntry=null
      }else camera.lookAt(0,aim,0)
      // Fit the outer ellipse on narrower screens without moving the eye.
      camera.fov=360/pi*Math.atan(Math.tan(fov*pi/360)*Math.max(1,1.72/camera.aspect))
    }else if(entry){
      // An FPV cut can end on a short stand-off or with a banked
      // horizon. Keep that image on takeover. Bring the lens back to
      // level as the normal protected radius and height take over.
      const pitch=Math.atan2(centerY-camera.position.y,distance)
      distance=T.MathUtils.lerp(entry.radius,distance,join)
      const altitude=T.MathUtils.lerp(entry.height,camera.position.y,join)+entryLift(entry)
      camera.position.set(distance*sin(theta),altitude,distance*cos(theta))
      camera.rotation.set(T.MathUtils.lerp(entry.pitch,pitch,join),theta-entry.yaw*(1-join),entry.roll*(1-join),'YXZ')
      camera.fov=T.MathUtils.lerp(entry.fov,camera.fov,join)
      if(join===1)orbitEntry=null
    }
    set.roofSet.sky.visible=q.part.id===34&&q.s>525&&q.s<584
    set.roofSet.top.visible=camera.position.y>24||distance>42
    const closeFilm=!!u.towerScreens.value&&screens.wardrobeClose(q.part.id,q.s)
    const director=q.director&&!title&&!goals.follow&&!inspection?
      directedShot(q.part,q.s,closeFilm,q.arenaDirector||q.cinema?camera.aspect:0,q.cinema):null
    if(director?.lantern)u.lanternFocus.value.fromArray(director.lantern)
    else u.lanternFocus.value.w=0
    lastExterior=director?.exterior?director:null
    let shot=director?.pose??goals.shot
    if(director?.insert)shot=followInsert(shot,floorY,q.spin)
    if(shot&&goals.wide&&goals.wide!=='2'&&goals.wide!=='5'&&!director&&!inspection&&!gaze&&!goals.follow&&Math.max(aerial,gem)>.001){
      const [x,y,z,,target,,lens]=shot
      const fit=gem>.001?prismFrame(Math.atan2(x,z),Math.hypot(x,z),y,target,lens,gem):
        aerialFrame(Math.atan2(x,z),Math.hypot(x,z),y,target,lens,aerial,air.kind)
      shot=shot.slice()
      shot[4]=fit.aimY
      shot[6]=fit.fov
      skyFramed=true
    }
    // Preset close-ups are entered as world coordinates at the bottom
    // position. Directed close-ups already travel in the insert's space.
    const closeCage=cage&&shot&&!inspection&&!director?.insert&&Math.hypot(shot[0],shot[2])<6
    if(director?.inside&&q.part.id===19){
      // Local coordinates travel with both the chair and a manual rotation.
      const yaw=((q.spin??.5)-.5)*2*pi
      shot=shot.slice()
      for(const i of [0,3]){
        const x=shot[i],z=shot[i+2]
        shot[i]=x*cos(yaw)+z*sin(yaw)
        shot[i+2]=z*cos(yaw)-x*sin(yaw)
        shot[i+1]+=floorY
      }
    }
    if(closeCage){
      shot=shot.slice()
      const offset=floorY-(director?.inside?0:deck.y)
      shot[1]+=offset
      shot[4]+=offset
    }
    DEV_ONLY: {shot=inspection??shot}
    camera.near=shot?.[8]??(closeCage?.045:.24)
    if(shot){
      const [x,y,z,tx,ty,tz,f,roll=0]=shot
      camera.position.set(x,y,z)
      camera.lookAt(tx,ty,tz)
      camera.rotateZ(roll*pi/180)
      camera.fov=director?.exterior||director?.framed?f:f+Math.max(0,1.72-camera.aspect)*20
      if(goals.wide&&!director&&!inspection)camera.fov=Math.min(105,camera.fov)
      set.roofSet.top.visible=true
    }
    if(gaze&&!inspection&&!director){
      if(gaze.levelOut&&!goals.follow&&dt>0){
        gaze.levelOut.age+=dt
        const u=T.MathUtils.smootherstep(gaze.levelOut.age,0,.94)
        gaze.roll=gaze.levelOut.bank*(1-u)
        if(u===1)gaze.levelOut=null
      }
      camera.position.copy(gaze.eye)
      if(gaze.human&&!goals.follow){
        glideTurn(gaze,dt)
        const drift=seatMotion(q.part.start+q.s,fov)
        camera.position.y+=drift.rise
        camera.rotation.set(clamp(gaze.pitch+drift.pitch,-pi/2+.001,pi/2-.001),-gaze.yaw-drift.yaw,drift.roll,'YXZ')
      }else camera.rotation.set(gaze.pitch,-gaze.yaw,gaze.roll??0,'YXZ')
      camera.near=gaze.fly?.055:gaze.near??.14
      if(gaze.lens)camera.fov=fov
      distance=Math.hypot(gaze.eye.x,gaze.eye.z)
      set.roofSet.top.visible=true
    }
    if(shot)distance=Math.hypot(camera.position.x,camera.position.z)
    // A wide reveal needs time to read. Keep the musical nudge subtle
    // and leave the frame edges clear when a full shell is in view.
    const punch=(director||touring)&&q.beatZoom&&!goals.follow&&!inspection?
      punchAt(q.part.id,q.s,closeFilm)*(director?.beatGain??join):0
    if(touring&&!goals.follow&&!inspection)tourLens=camera.fov
    if(punch)camera.fov=zoomLens(camera.fov,punch)
    const palette=colors[q.hue]
    tone1.value.lerp(color1.set(palette[0]),d?1:b)
    tone2.value.lerp(color2.set(palette[1]),d?1:b)
    if(d){
      tone1.value.setRGB(.81,.037,.014).lerp(color1.setRGB(.018,.08,.17),d.cool)
      tone2.value.setRGB(1,.56,.41).lerp(color2.setRGB(.49,.8,1),d.cool)
    }
    if(city){
      tone1.value.setRGB(1,.015,.002)
      tone2.value.setRGB(1,.14,.031).lerp(color1.setRGB(1,.72,.36),city.gold).lerp(color2.setRGB(1,.9,.81),city.white)
    }
    const bowl=u.bowlTint.value,rig=u.rigTint.value
    bowl.copy(tone1.value)
    rig.copy(tone2.value)
    if(prelude){
      const {cold,weight,white}=prelude
      rig.lerp(color1.setRGB(1,.16,.13).lerp(color2.setRGB(.53,.85,1),cold+white),weight)
      bowl.lerp(color1.setRGB(.92,.022,.062).lerp(color2.setRGB(.53,.77,.93),.48*cold+white),weight)
    }
    if(yi){
      tone1.value.setRGB(.93,.58,.21).lerp(color1.setRGB(.63,.064,.47),yi.fan+.31*yi.violet)
      tone2.value.setRGB(1,.78,.48).lerp(color2.setRGB(.7,.78,1.),yi.chase)
      bowl.setRGB(1,.64,.32).lerp(color1.setRGB(.95,.52,.8),yi.chase)
      rig.copy(tone2.value)
    }
    if(!d&&!yi&&!tw&&!openingShow&&!city&&!q.preview&&!q.hold&&q.houseUp<.01){
      const w=1-q.recap
      lightSample(q.part.id,q.s,sampled)
      blendSample(bowl,sampled,3,.91*w)
      blendSample(rig,sampled,0,.94*w)
      // Shade the screen surrounds separately from the clip itself.
      // Use a fresh colour as the base, without frame rate dependent feedback.
      const led=color1.set(palette[0])
      blendSample(led,sampled,6,.83*w)
      tone1.value.lerp(led,b*.89)
      u.house.value*=.65+.52*Math.min(1,Math.max(sampled[3],sampled[4],sampled[5])/45)
    }
    if(effect){
      const e=effect
      if(cage){
        tone1.value.setRGB(.12,.16,.22).lerp(color1.setRGB(.91,.006,.004),cage.red)
        tone2.value.setRGB(.71,.86,1).lerp(color1.setRGB(1,.81,.58),cage.arc)
        bowl.setRGB(.23,.33,.47).lerp(color1.setRGB(.96,.009,.004),cage.red)
        rig.copy(tone2.value).lerp(color1.setRGB(1,.012,.004),cage.red)
      }else if(openingShow){
        tone1.value.setRGB(.41,.122,.028).lerp(color1.setRGB(.049,.14,.52),e.blue)
          .lerp(color2.setRGB(.91,.004,.002),e.red)
        tone2.value.setRGB(1,.72,.42).lerp(color1.setRGB(.62,.81,1),e.blue)
          .lerp(color2.setRGB(1,.85,.55),e.gold)
        bowl.setRGB(1,.63,.34).lerp(color1.setRGB(.16,.31,1),e.blue)
          .lerp(color2.setRGB(1,.012,.002),Math.max(e.red,e.curtain*(1-e.gild)))
        rig.copy(tone2.value).lerp(color1.setRGB(1,.014,.004),e.red)
      }else if(tw){
        tone1.value.setRGB(.036,.074,.13).lerp(color1.setRGB(.12,.34,.71),tw.blue)
          .lerp(color2.setRGB(.46,.37,.25),tw.chorus)
        tone2.value.setRGB(.71,.84,1).lerp(color1.setRGB(.98,.89,.76),tw.chorus)
          .lerp(color2.setRGB(1,.68,.31),tw.gold)
        bowl.setRGB(.96,.73,.52).lerp(color1.setRGB(.25,.58,1),tw.blue)
          .lerp(color2.setRGB(.86,.95,1),tw.white)
        rig.setRGB(.72,.86,1).lerp(color1.setRGB(.97,.95,.88),tw.chorus)
      }else if(q.part.id===2){
        tone1.value.setRGB(.83,.007,.014).lerp(color1.setRGB(.025,.115,.52),e.blue)
        tone2.value.setRGB(.36,.61,1).lerp(color1.setRGB(.94,.96,1),e.rim)
        bowl.setRGB(.81,.007,.006).lerp(color1.setRGB(.65,.78,1),Math.max(.44*e.blue,.91*e.rim))
          .lerp(color2.setRGB(1,.73,.36),e.gold)
        rig.copy(tone1.value).lerp(tone2.value,e.rim).lerp(color1.setRGB(1,.63,.21),e.gold)
        u.house.value=q.power*(.91+.12*levels.y+.1*levels.w)*(1-.45*e.gold-.21*e.smoke)
      }else if(q.part.id===6){
        tone1.value.setRGB(.69,.07,.015).lerp(color1.setRGB(.023,.086,.45),e.blue)
          .lerp(color2.setRGB(.006,.47,.39),e.teal)
        tone2.value.setRGB(.99,.68,.32).lerp(color1.setRGB(.24,.87,1),e.blue)
          .lerp(color2.setRGB(.89,.95,1),e.white)
        bowl.copy(tone1.value).lerp(tone2.value,e.fan*.35).lerp(color1.setRGB(.98,.94,.76),e.white)
        rig.copy(tone2.value).lerp(color1.setRGB(1,.61,.24),e.rim*(1-e.fan)*.55)
      }else if(q.part.id===11){
        tone1.value.setRGB(.88,.005,.004)
        tone2.value.setRGB(.72,.11,.23).lerp(color1.setRGB(.3,.87,1),e.blue)
        bowl.setRGB(.94,.008,.006)
        rig.setRGB(1,.023,.01).lerp(tone2.value,.72*e.blue)
      }else if(q.part.id===16){
        tone1.value.setRGB(.045,.2,.41).lerp(color1.setRGB(.98,.009,.004),e.red)
        tone2.value.setRGB(.91,.93,1).lerp(color1.setRGB(.39,.8,1),e.blue)
        bowl.copy(tone1.value).lerp(tone2.value,Math.max(e.arc,T.MathUtils.smoothstep(q.s,265,272)))
        rig.copy(tone1.value).lerp(tone2.value,Math.max(e.laser,T.MathUtils.smoothstep(q.s,264,266)))
      }else if(q.part.id===20){
        tone1.value.setRGB(.052,.072,.085).lerp(color1.setRGB(.78,.005,.002),e.red)
          .lerp(color2.setRGB(.011,.35,.41),e.blue)
        tone2.value.setRGB(.73,.86,1)
        bowl.copy(tone1.value)
        rig.copy(tone1.value)
      }else if(q.part.id===23){
        tone1.value.setRGB(.29,.015,.5).lerp(color1.setRGB(.016,.23,.51),e.blue)
        tone2.value.setRGB(1,.79,.73).lerp(color1.setRGB(.68,.9,1),Math.max(e.rim,e.blue))
        bowl.copy(tone1.value).lerp(tone2.value,.68*e.rim)
        rig.copy(tone2.value)
      }else if(q.part.id===34){
        tone1.value.setRGB(.064,.087,.136).lerp(color1.setRGB(.021,.33,.116),e.sea)
          .lerp(color2.setRGB(.012,.16,.49),e.blue+.5*e.late)
        tone2.value.setRGB(.76,.82,.96).lerp(color1.setRGB(.15,.86,1),e.sea*(1-e.blue*.54))
        bowl.setRGB(.018,.057,.106).lerp(color1.setRGB(.037,.49,.65),e.sea)
        rig.copy(tone2.value)
      }else if(q.part.id===15){
        tone1.value.setRGB(.022,.11,.38).lerp(color1.setRGB(.85,.008,.012),e.red)
        tone2.value.setRGB(.62,.84,1).lerp(color1.setRGB(1,.16,.061),e.red*.69)
        bowl.copy(tone1.value).multiplyScalar(.84)
        rig.setRGB(.71,.86,1)
      }else if(q.part.id===9){
        tone1.value.setRGB(.006,.079,.25)
        tone2.value.setRGB(.23,.71,1)
        rig.setRGB(.31,.64,1)
        bowl.setRGB(.035,.16,.46)
      }else if(parade){
        tone1.value.setRGB(.67,.74,.9).lerp(color1.setRGB(.87,.005,.011),e.red)
          .lerp(color1.setRGB(.017,.27,.69),e.cloud+e.ocean).lerp(color1.setRGB(1,.41,.087),e.gold)
          .lerp(color1.setRGB(.96,.23,.39),e.silver)
        tone2.value.setRGB(.81,.91,1).lerp(color1.setRGB(1,.45,.16),e.red*.51+e.gold)
        bowl.copy(tone1.value).lerp(tone2.value,.29*e.bass+.57*e.white)
        rig.copy(tone1.value).lerp(tone2.value,.27*e.edge+.55*e.white)
        u.house.value=q.power
      }else if(q.part.id===3){
        tone1.value.setRGB(.021,.13,.38).lerp(color1.setRGB(.94,.007,.014),e.red)
        tone2.value.setRGB(.66,.91,1).lerp(color1.setRGB(1,.77,.19),e.gold*.75)
        bowl.copy(tone1.value).multiplyScalar(.69)
        rig.setRGB(.75,.92,1).lerp(color1.setRGB(1,.015,.006),e.red)
      }else if(q.part.id===18){
        tone1.value.setRGB(.83,.009,.003).lerp(color1.setRGB(.008,.28,.47),e.blue)
          .lerp(color2.setRGB(.79,.31,.077),e.gold)
        tone2.value.setRGB(1,.76,.57).lerp(color1.setRGB(.66,.92,1),e.blue)
        bowl.copy(tone1.value)
        rig.copy(tone2.value).lerp(color1.setRGB(1,.015,.002),e.red)
      }else if(q.part.id===19){
        tone1.value.setRGB(.47,.085,.029).lerp(color1.setRGB(.95,.054,.006),e.fire)
        tone2.value.setRGB(1,.77,.56).lerp(color1.setRGB(1,.42,.18),e.fire)
        bowl.copy(tone1.value)
        rig.setRGB(1,.79,.63)
      }else if(q.part.id===27){
        tone1.value.setRGB(.68,.16,.023).lerp(color1.setRGB(.9,.019,.004),e.red)
        tone2.value.setRGB(1,.64,.23).lerp(color1.setRGB(1,.89,.74),e.rim)
        bowl.setRGB(.78,.22,.035).lerp(color1.setRGB(.62,.017,.002),e.red)
        rig.copy(tone2.value)
      }else if(q.part.id===21){
        tone1.value.setRGB(.018,.066,.18).lerp(color1.setRGB(.047,.32,.72),e.blue)
        tone2.value.setRGB(.82,.93,1)
        bowl.setRGB(.12,.25,.44)
        rig.copy(tone2.value).lerp(tone1.value,e.blue*.75)
      }
      u.level.value=q.light*(.84+.13*levels.x+.19*levels.w+.36*whiteLight)*(1-dim)
      if(cage){
        u.level.value=q.light*(.81+.075*levels.x+.068*levels.w)*(1-dim)
        u.house.value*=1-.6*cage.finale
      }
      u.bank.value.y*=tw?0:[6,16,20,21,23,34].includes(q.part.id)?.1:[2,3,9,11,18,19,27].includes(q.part.id)?.28:.75
    }
    if(scoreGain>0){
      rig.lerp(u.scoreHigh.value,.43*scoreGain)
      bowl.lerp(u.scoreLow.value,.46*scoreGain)
      const programmed=q.light*(.82+.22*accent.pulse+.09*levels.y+.08*levels.x)*(1-dim)
      u.level.value=T.MathUtils.lerp(u.level.value,programmed,scoreGain)
    }
    u.look.value+=((['fox','crown','finale'].includes(q.scene)?0:1)-u.look.value)*b
    lastId=q.part.id
    keyLight.color.copy(tone2.value)
    keyLight.intensity=q.light*(1.55+q.energy)+q.houseUp*4.8
    light.intensity=.62+q.light*.27+q.opening*.46+q.houseUp*8.5
    scene.fog.color.set(0x15101a).lerp(color1.set(0x455d82),q.houseUp)
    scene.background.set(0x080812).lerp(color1.set(0x1c3456),q.houseUp)
    u.trims.color.set(0xf1f2fc).lerp(tone2.value,.82).multiplyScalar((.25+.29*q.light)*(1-.953*q.opening)*(1-.88*q.panelMoment))
    if(effect){
      const e=effect
      light.intensity=(.22+.33*q.light+.88*whiteLight)*(1-(e.dark??0))
      keyLight.intensity=q.light*(1.47+q.energy)+1.8*whiteLight
      if([2,6,11,12,16,20,23].includes(q.part.id)){
        u.trims.color.copy(rig).lerp(tone2.value,e.white)
          .multiplyScalar((.067+.57*e.rim+.78*e.white+.79*(e.arc??0))*(1-e.dark))
      }
      if(q.part.id===34)u.trims.color.setRGB(.75,1,.31).lerp(color1.setRGB(.62,.86,1),e.blue)
        .multiplyScalar(.039+.58*e.sea+.41*e.rim)
      if(q.part.id===15)u.trims.color.setRGB(1,.033,.018).multiplyScalar(.09+.69*e.red+.53*e.laser)
      if(q.part.id===9)u.trims.color.setRGB(.23,.68,1).multiplyScalar(.09+.54*e.sea)
      if(q.part.id===3)u.trims.color.copy(rig).multiplyScalar((.19+.47*e.red+.64*e.gold)*(1-e.dark))
      if(q.part.id===18)u.trims.color.copy(rig).multiplyScalar(.023+.72*e.red+.64*e.blue+.55*e.gold)
      if(q.part.id===19)u.trims.color.copy(rig).multiplyScalar(.065+.41*e.lamps+.37*e.crest)
      if(q.part.id===21)u.trims.color.copy(rig).multiplyScalar((.063+.71*e.rim)*(1-e.dark))
      if(q.part.id===27)u.trims.color.copy(rig).lerp(tone1.value,e.red).multiplyScalar((.12+.82*e.rim+.5*whiteLight)*(1-e.dark))
    }
    if(parade){
      u.trims.color.copy(rig).multiplyScalar(.008+.31*parade.rim+.38*parade.white)
      keyLight.color.setRGB(.99,.86,.79)
      keyLight.intensity=parade.live*(1.18+.46*parade.edge+.49*parade.white)
      light.intensity=.08+parade.live*(.39+.17*parade.bass)
    }
    if(cage?.inner){
      keyLight.color.lerp(color1.setRGB(1,.86,.69),cage.inner)
      keyLight.intensity+=1.06*cage.inner
      light.intensity+=.16*cage.inner
    }
    if(d){
      u.trims.color.setRGB(1,.63,.5).multiplyScalar(.035+1.28*d.rail)
      light.intensity=.33+.27*d.rail+.8*d.flash
      keyLight.intensity=.85+1.28*d.banks+2*d.flash
      if(prelude){
        const {energy,weight,cold,pair,pearls,row,white}=prelude
        u.trims.color.lerp(color1.copy(rig).multiplyScalar((.09+.46*energy+.14*pair)*(1-.9*row)),weight)
        keyLight.color.lerp(color1.setRGB(1,.81,.77).lerp(color2.setRGB(.66,.83,1),cold+white),weight)
        light.intensity+=weight*(.13*pair+.15*pearls+.32*white)
      }
    }
    if(yi){
      u.trims.color.setRGB(1,.71,.37).lerp(color1.setRGB(.76,.36,.96),yi.chase)
        .multiplyScalar(yi.rail*(.18+.23*yi.fan+yi.white))
      light.intensity=.17+yi.rail*(.44+yi.fan*.71)+yi.white*1.78+yi.warm*.68
      keyLight.color.setRGB(1,.88,.76).lerp(color1.setRGB(.73,.82,1),yi.chase)
      keyLight.intensity=yi.light*(1.65+.35*yi.fan)
    }
    if(city){
      const {sweep,ring,hit}=city.lights
      u.trims.color.setRGB(1,.055,.009).multiplyScalar(.01+.41*city.border+.57*ring)
      light.intensity=.14+(.21+.31*sweep+.19*hit)*city.glow
      keyLight.color.setRGB(1,.76+.19*sweep,.59+.38*sweep)
      keyLight.intensity=(2.12+.62*ring+.53*hit)*city.glow
    }
    if(tw){
      light.intensity=.042+.62*tw.blue+.21*tw.fan+.72*tw.foot+1.58*tw.white+2.2*tw.gold
      keyLight.intensity=.14+1.03*tw.blue+.31*tw.fan+1.48*tw.foot+2.61*tw.gold
      u.trims.color.copy(rig).multiplyScalar(.006+.09*tw.blue+.18*tw.foot+.39*tw.white)
    }
    if(yx){
      const f=yx.glow*(1-.68*yx.crimson)
      keyLight.color.setRGB(1,.93-.78*yx.crimson,.91-.86*yx.crimson)
        .lerp(color1.setRGB(1,.76,.38),yx.gold)
      keyLight.intensity=.13+f*(1.4+yx.eye)+2.05*yx.gold
      light.intensity+=.47*yx.gold+.88*yx.burst
      u.trims.color.lerp(color2.setRGB(.36,.018,.003),yx.smoke).lerp(color2.setRGB(1.21,.76,.37),yx.gold)
    }
    if(openingShow){
      const o=openingShow
      const base=1-T.MathUtils.smoothstep(q.s,244,281)
      const spill=(.045+.86*base+.29*o.warm+.18*o.chase+.33*o.fan+.22*o.redBeat+
        .88*o.white+1.63*o.gold+.58*o.curtain)*(1-.97*o.black)
      light.intensity=spill
      keyLight.intensity=spill*1.44
      keyLight.color.copy(rig)
      u.trims.color.copy(rig).multiplyScalar(.009+.041*o.warm+.032*o.chase+
        .22*o.fan+.17*o.redBeat+.27*o.white+.18*o.gold+.31*o.curtain)
    }
    // The light strips have their own cue. Do not tint them with the
    // ambient show lights, or light them with the canopy fixture particles.
    u.sides.color.setRGB(1,.91,.84).lerp(color1.setRGB(1,.035,.022),portrait.red)
      .multiplyScalar(2.25*portrait.edge)
    if(q.part.id===21&&q.s<97)u.sides.color.setRGB(.97,.47,.8)
      .multiplyScalar(T.MathUtils.smoothstep(q.s,87.33,87.65)*(.58+.46*Math.cos(q.s*2.4)))
    if(q.part.id===18)u.sides.color.copy(rig).multiplyScalar(.058+effect.red+.95*effect.blue+.46*effect.gold)
    if(q.part.id===16)u.sides.color.copy(rig).multiplyScalar((.027+.77*effect.rim)*(1-effect.dark))
    if(q.part.id===20)u.sides.color.setScalar(0)
    if(openingShow&&q.s>=246){
      const o=openingShow
      u.sides.color.copy(rig).multiplyScalar(.12*o.cold+.08*o.chase*o.pulse+
        .19*o.fan+2.37*o.redBeat+.57*o.gold+.49*o.curtain)
    }
    if(q.hold){
      light.intensity+=1.18*q.hold*(1.-q.flare)
      keyLight.intensity+=.94*q.hold
    }
    if(scoreGain>0){
      const rim=.09+.31*arrangement.strength+.28*accent.pulse
      u.trims.color.lerp(color1.copy(u.scoreHigh.value).multiplyScalar(rim),.58*scoreGain)
      u.sides.color.lerp(color1.copy(u.scoreLow.value).multiplyScalar(rim),.72*scoreGain)
    }
    if(salvo){
      const spill=u.volley.value.w
      u.trims.color.add(color1.copy(u.volleyColor.value).multiplyScalar(.54*spill))
      u.sides.color.add(color1.copy(u.volleyColor.value).multiplyScalar(.31*spill))
      light.intensity+=.39*spill
    }
    syncHouse(u,q,title||mark||combined||q.preview||q.pattern?0:1-dim,houseSample,closeFilm)
    if(u.houseRun.value.y===8){
      const age=u.houseRun.value.x
      const spill=Math.exp(-Math.abs(age-.72)*3.6)*u.houseRun.value.w
      u.trims.color.lerp(color1.setRGB(.042,1.58,2.1),spill)
      u.sides.color.lerp(color1.setRGB(.06,.9,1.2),.78*spill)
    }
    if(q.houseUp)u.trims.color.lerp(color1.set(0xd1edff),q.houseUp*.87)
    if(dim){
      u.house.value*=1-.56*dim
      u.house.value=T.MathUtils.lerp(u.house.value,.69,u.sealBlocks.value)
      u.trims.color.multiplyScalar(1-dim)
      if(mark?.cue.index===5)u.trims.color.lerp(color1.setRGB(.38,.17,.047),mark.ink)
      u.sides.color.multiplyScalar(1-dim)
      keyLight.intensity*=1-dim
      light.intensity*=1-.84*dim
    }
    set.set(q,combined||!!mark,closeFilm)
    const singing=gaze?.singer&&!inspection&&!director&&!goals.follow&&!title
    if(singing){
      singerView(gaze)
      distance=Math.hypot(camera.position.x,camera.position.z)
    }
    const follow=goals.follow&&!inspection&&(set.double.body.visible||q.part.id===25)&&!title
    if(follow){
      followCamera(goals.follow,q)
      distance=Math.hypot(camera.position.x,camera.position.z)
    }else{
      camera.updateProjectionMatrix()
      camera.projectionMatrix.elements[8]=director?0:macro?(q.consoleInset||0):-2*focus
      camera.projectionMatrix.elements[9]=title?-.02:0
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    }
    aimHere.set(0,onFloor?floorY+1.1:10.2,0)
    if(yi||tw)aimHere.set(0,deckHeight(q.lift)+1.1,0)
    if(yx)aimHere.set(0,deckHeight(q.lift)+yx.seatY+1.15,0)
    if(effect?.athena)aimHere.set(effect.car.x,deck.y+1.49,effect.car.z)
    if(cage)aimHere.set(0,floorY+.95,0).lerp(set.double.target,set.double.body.visible?.39:0)
    if(set.double.body.visible&&(q.part.id===26||set.double.body.userData.motion?.run||q.curtain||q.part.id===19))
      aimHere.copy(set.double.target).addScaledVector(camera.up,-.26)
    if(q.part.id===25){
      const {x,y,z}=playerAt(q.s)
      aimHere.set(x,y,z)
    }
    if(q.curtain?.descent&&!q.liftHeld)aimHere.set(0,Math.max(deck.y,floorY+.9),0)
    if(pointing){
      camera.updateMatrixWorld()
      ray.setFromCamera(mouse,camera)
      if(follow){
        camera.getWorldDirection(planeNormal)
        focusPlane.setFromNormalAndCoplanarPoint(planeNormal,performerAt)
      }else{
        planeNormal.set(sin(theta),0,cos(theta))
        focusPlane.set(planeNormal,-3)
      }
      ray.ray.intersectPlane(focusPlane,aimHere)
      aimHere.clampScalar(-31,31)
      aimHere.y=clamp(aimHere.y,4,28)
      aimHere.z=clamp(aimHere.z,-15,15)
    }
    u.target.value.lerp(aimHere,snap?1:1-Math.exp(-dt*16))
    spotLamp.position.copy(u.target.value);spotLamp.position.y+=3
    spotLamp.intensity=(2+u.aim.value*44+(q.spot?25:0))*(1-dim)
    if(q.part.id===25)spotLamp.intensity*=.42
    if(tw)spotLamp.intensity=44*u.aim.value+38*tw.fan
    if(q.curtain)spotLamp.intensity+=q.curtain.light*(28+q.curtain.smoke*14)
    if(yx)spotLamp.intensity=44*u.aim.value+13*yx.glow
    if(effect?.athena)spotLamp.intensity=(6.2+3.5*effect.bass+3*effect.white)*effect.live+u.aim.value*44
    if(cage)spotLamp.intensity=(44*u.aim.value+8*cage.white+3*cage.wall)*(1-cage.dark)+5*cage.inner+4.6*cage.downlight
    conduct(plan,q,lightSnap,set.double,light,keyLight,spotLamp,pointing)
    canopyLights(plan,quality)
    motifLights(plan,q)
    const instruments=q.part.id===25||q.part.id===26
    const dressed=!!portrait.performer&&!city&&!d
    const visible=!title&&!combined&&!mark&&(follow||!!gaze||!!shot||bird<.99&&(distance>40||instruments||d||q.luo||dressed)&&roofFocus<.88)
    u.costumeShot.value=+dressed
    u.relay.value=visible?portrait.feed:0
    // The stage camera can be needed even with a decoded clip on every face.
    const wallRelay=(yi&&(q.s<22.13||yi.lower>0)||instruments||q.part.id===15||city?.feed>0)&&
      (!u.mainScreens.value||wallSlots.some(unassigned))
    const towerRelay=!u.towerScreens.value||towerSlots.some(unassigned)
    if(u.relay.value>.001&&(wallRelay||towerRelay))renderFeed(q,snap,dt,dressed)
    else oldFeed=false
    set.fixtures.detail(camera,u.pixel.value)
    // Only clear a foreground stand from the user's portrait camera.
    // Its real position and the independent screen relay remain untouched.
    const clearStand=follow&&set.mic.visible&&standInFront()
    if(clearStand)set.mic.visible=false
    if(follow&&goals.follow.subject==='parasol'&&d?.dance>.09)
      set.clearParasol(performerEye.distanceTo(performerAt))
    set.castDetail(camera,u.pixel.value)
    const spectators=set.nearby(camera.position)
    const inSeat=!!(gaze?.human||gaze?.walk)&&!goals.follow&&!inspection&&!director&&!title
    const wave=inSeat?q.part.start+q.s-gaze.waveAt:0
    u.seatWave.value.set(camera.position.x,camera.position.y,camera.position.z,wave>0&&wave<2.8?wave:0)
    const skyOn=!title&&!mark&&!combined&&dim<.01
    const panoramaShow=horizon(q,skyOn,plan)
    const openSky=panorama(camera.position,q,skyOn&&!q.preview&&!q.pattern,plan)
    let showReflections=openSky&&skyOn&&!q.preview&&!q.pattern
    DEV_ONLY: if(q.noWaterMirror)showReflections=false
    const mirrored=pool.draw(camera,showReflections)
    spectatorLamp(camera,inSeat&&gaze.walk,q,u,u.seatWave.value.w,api.showHand)
    // The relay, cast updates and reflections still see the whole stand-in.
    // Hide the wearer's skinned mesh only for this lens and restore on error.
    if(singing&&!gaze.waiting){
      set.double.body.visible=false
      try{fx.render(scene,camera,q.photo,plan)}
      finally{set.double.body.visible=true}
    }else fx.render(scene,camera,q.photo,plan)
    if(clearStand)set.mic.visible=true
    const view={theta,distance,height:camera.position.y,fov,deckTilt,floorY:set.floor.platform.position.y,wash:u.wash.value,overflight,sky:set.roofSet.sky.visible,skyTilt,relay:u.relay.value,hold:q.hold,flare:q.flare,roof:set.roofSet.top.visible,eaves:set.roofSet.repeaters.visible}
    if(goals.follow)view.follow={...goals.follow,visible:!!follow}
    if(director)view.director=director.name
    if(director?.kind)view.cinema=director.kind
    if(inSeat&&gaze.human)view.audience=true
    if(inSeat&&gaze.walk){
      const w=gaze.walk
      view.walk={x:w.x,z:w.z,yaw:gaze.yaw,distance:w.distance,area:walkArea(w),floor:w.ground}
    }
    if(singing)view.singer=gaze.waiting?'台口候场':'主唱眼位'
    if(director?.exterior)view.arenaShot=true
    if(touring&&!goals.follow)view.orbit={manual:tourManual,outside:outsideTour,high:overflight,viewpoint,speed:tourSpeed,direction:tourDirection,radius:tourManual?goals.radius:distance,
      height:tourManual?goals.height:height,fov:camera.fov}
    view.mark=mark?.cue.name
    view.combined=combined
    view.wallCue=wallCue?.name
    view.lyric=lyric
    DEV_ONLY: {
      view.renderPart=q.part.id
      view.lighting={mode:plan.mode,soft:plan.soft,name:plan.name,wave:u.seatRun.value.toArray(),
        beasts:plan.beasts,sky:u.magicSky.value.toArray(),offset:plan.offset,energy:u.level.value,peak:plan.peak}
      view.renderTime=q.s
      view.spectators=spectators
      view.punch=punch
      view.air=air?.kind??0
      view.outside=openSky
      view.waterMirror=mirrored
      view.horizon=panoramaShow
      view.airClock=air?.time??0
      view.aperture=aperture;view.pattern=motor.toArray()
      view.portrait={...portrait,towerClose}
      view.shot=goals.shot
      view.eye=camera.position.toArray()
      view.lens=camera.fov
      view.roll=capture()[5]
      view.seatWave=u.seatWave.value.w
      view.photo=q.photo?{...q.photo}:null
      view.projection=[0,5,8,9].map(j=>camera.projectionMatrix.elements[j])
      view.facing=camera.getWorldDirection(vec()).toArray()
      view.flying=!goals.follow&&!director&&!!gaze?.fly
      if(view.flying)view.flight={level:flightLevel,grab:flightGrab,guard:flightGuard,speed:flightSteps[flightSpeed],velocity:gaze.velocity.toArray(),pending:gaze.dolly.length()}
      if(follow)view.focusMark=performerAt.toArray()
      view.reflection=!!u.wallReady.value
      view.screens=screens.inspect()
      view.outfit=set.double.body.visible?set.double.body.userData.costume:null
      view.costume=set.double.body.visible?set.double.body.userData.ensemble:null
      view.dune=set.double.body.userData.dune
      if(q.part.id===25)view.player=playerAt(q.s).name
      view.houseLight=u.houseFocus.value.toArray()
      view.houseRun=u.houseRun.value.toArray()
      view.curtain=q.curtain??null
      view.feedSize=[feed.width,feed.height]
      view.audio={spectrum:[levels.x,levels.y,levels.z],attack:levels.w,energy:q.energy}
      view.accent=u.bank.value.toArray()
      if(parade)view.athena={...parade,robot:!!u.handMap.value}
      if(cage)view.cage={...cage,handRendered:!!u.handMap.value,gap:u.wallGap.value}
      if(tw)view.tianwai={...tw,banks:set.tianwaiPaper.children.filter(m=>m.visible).map(m=>m.userData.type)}
      if(yx)view.yexin={...yx,banks:set.yexinBanks()}
      if(yi)view.yiwai={...yi,gap:q.gap,clearanceM:u.wallGap.value,rows:u.wallCued.value,
        paper:set.yiwaiPaper.visible,banks:set.yiwaiPaper.visible?
          set.yiwaiPaper.children.filter(m=>m.visible).map(m=>m.name):[]}
      if(camSeat===apronCamera){
        view.apronFrame=[vec(-10,apron.y,pit.edge+3.3),vec(10,apron.y,pit.edge+3.3),
          vec(0,deck.y+flipPanel.height,flipPanel.axis)].map(point=>point.project(camera).toArray())
      }
    }
    return view
  }
  resize()
  const api={resize,render,seat,preview,change,aim,screens,capture,holdPose,
    setArt(assets){
      for(const [name,map] of maps)if(assets[name]){
        loader.load(assets[name],next=>{map.image=next.image;map.needsUpdate=true;next.dispose()})
      }
    },
    showHand:true,
    stickColour:area=>stickColour(panelState,u,area),
    get drone(){return !!goals.gaze?.drone},
    get walking(){return !!goals.gaze?.walk},
    get singing(){return !!goals.gaze?.singer},
    onFoot(corner){
      const walked=goals.gaze?.walk?.distance??0
      holdPose(entrance(sectionOf(camSeat),corner))
      startWalk(goals.gaze)
      goals.gaze.walk.distance=walked
    },
    singer(){
      holdPose([0,deck.y+1.65,22.42,0,0,0,67,.042])
      const g=goals.gaze
      g.singer=true
      singerView(g)
    },
    get hasViewPose(){return !!goals.gaze?.studio&&!goals.gaze.human},
    get audience(){return !!goals.gaze?.human},
    firstPerson(){
      const area=sectionOf(camSeat)
      if(!area)return
      holdPose(audiencePose(area))
      goals.gaze.human=true
    },
    cheer(time){if(api.audience||api.walking)goals.gaze.waveAt=time-.01},
    setLens(mm){
      const g=goals.gaze??lookAround()
      stopZoom()
      g.lens=true;g.rail=null
      g.minFov=fieldAngle(400)
      goals.fov=fov=camera.fov=fieldAngle(clamp(mm,8,400))
      g.maxFov=Math.max(fov,105)
      camera.updateProjectionMatrix()
    },
    focusAt(x,y){
      const box=canvas.getBoundingClientRect()
      mouse.set(2*(x-box.left)/box.width-1,1-2*(y-box.top)/box.height)
      camera.updateMatrixWorld()
      pick.setFromCamera(mouse,camera)
      const d=pick.ray.direction,eye=camera.position
      const hit=pick.intersectObjects(set.panTargets.filter(m=>m.visible),false)[0]
      const person=set.actorHit(eye,d)
      camera.getWorldDirection(front)
      const depth=Math.min(hit?.distance??Infinity,person+.18)
      if(Number.isFinite(depth))return clamp(depth*d.dot(front),.24,600)
      if(Math.hypot(eye.x,eye.z)>169)return clamp(-eye.dot(front)+30*front.y,.24,600)
      return panDepth(eye,d,front)
    },
    get insidePreset(){return !!goals.shot&&!goals.gaze&&Math.hypot(goals.shot[0],goals.shot[2])<6},
    get following(){return !!goals.follow},
    follow(enabled,angle=homeLens.angle,radius=homeLens.radius,shift=0,subject){
      screens.duneTake=enabled&&subject==='dune'
      goals.follow=enabled?{angle,radius,pitch:homeLens.pitch,shift,baseline:shift,subject,
        part:subject==='silk'?37:subject==='parasol'?17:subject==='dune'?19:null}:null
    },
    frameShot(pose,wide=''){
      const [x,y,z,,,,f]=pose
      goals.wide=wide
      goals.shot=pose.slice()
      goals.angle=angle=Math.atan2(x,z)
      goals.radius=radius=Math.hypot(x,z)
      goals.height=height=y
      goals.fov=fov=f
    },
    get flying(){return !!goals.gaze?.fly},
    get outsideTour(){return outsideTour&&touring},
    get outdoorPosition(){
      const g=goals.gaze
      return !!g&&(Math.hypot(g.eye.x/156,g.eye.z/126)>=1||!!g.outside&&(!g.fly||g.eye.y>76)||g.studio&&g.eye.y>64)
    },
    flightOptions(level,grab,speed,gain=1,guard=true){
      flightLevel=level;flightGrab=grab;flightSpeed=flightSetting(speed);turnGain=clamp(gain,.4,2);flightGuard=guard
      api.brake()
    },
    brake(){
      stopZoom()
      const g=goals.gaze
      if(g){g.turnX=g.turnY=0;if(g.drone)g.roll=0}
      if(g?.walk){stopWalk(g.walk);g.roll=0}
      if(g?.fly){g.velocity.set(0,0,0);g.dolly.set(0,0,0);g.turn=null}
    },
    travel(x,z,y,boost,dt,fine=false,bob=true){
      const g=goals.gaze
      if(g?.walk&&!goals.follow){walk(g,x,z,boost,fine,dt,bob);return}
      if(!g?.fly||goals.follow)return
      if(x||z||y)g.turn=null
      else advanceTurn(g,dt)
      if(g.drone)glideTurn(g,dt,x)
      if(!x&&!z&&!y&&!g.dolly.lengthSq()&&!g.velocity.lengthSq())return
      const head=flightGuard&&(!boost||fine)&&(x||z||y)?set.navigationHead(g.eye):null
      const speed=flightRate(g.eye,head,flightSteps[flightSpeed],boost,fine,flightGuard)
      flyStep(g,x,z,y,speed,flightLevel,dt,flightGuard,boost&&!fine?36:camera.fov,panelState)
    },
    approach(x,y,delta){
      const g=goals.gaze
      if(!g?.fly||goals.follow||!delta)return
      g.turn=null
      stopZoom()
      const depth=cursorDepth(g,x,y)
      const d=pick.ray.direction
      dollyTo(g,d,depth/Math.max(.1,d.dot(front)),delta)
    },
    pointAt(x,y){
      const g=goals.gaze
      if(!g?.fly||goals.follow)return
      api.brake()
      g.turn=pointTurn(g,cursorRay(g,x,y))
    },
    beginInspect(x,y){
      const g=goals.gaze
      if(!g?.fly||goals.follow)return null
      api.brake()
      const depth=cursorDepth(g,x,y)
      const d=pick.ray.direction
      return inspectionPivot(g,d,depth/Math.max(.1,d.dot(front)))
    },
    orbitPick(pivot,x,y){
      const g=goals.gaze
      if(!g?.fly||goals.follow)return
      inspectAround(g,pivot,x,y,canvas.clientHeight,camera.fov,flightGuard,turnGain,panelState)
    },
    beginPan(x,y){
      const g=goals.gaze
      if(!g?.fly||goals.follow)return
      api.brake()
      g.panDistance=cursorDepth(g,x,y)
    },
    pan(x,y){
      const g=goals.gaze
      if(!g?.fly||goals.follow)return
      api.brake()
      const aspect=canvas.clientWidth/canvas.clientHeight
      panFlight(g,x*camera.aspect/aspect,y,camera.fov,canvas.clientHeight,flightGuard,panelState)
    },
    restoreLens(){
      const g=goals.gaze
      if(!(g?.fly||g?.walk||g?.singer||g?.human)||goals.follow)return
      api.brake()
      g.zoom={x:0,y:0}
      goals.fov=g.singer?67:g.walk?65:g.human?audiencePose(sectionOf(camSeat))[6]:52
    },
    recenter(){
      const g=goals.gaze
      if(!(g?.fly||g?.walk||g?.singer||g?.human))return
      api.brake()
      if(g.singer){g.yaw=g.pitch=0;return}
      if(g.human){
        const [,,,yaw,pitch]=audiencePose(sectionOf(camSeat))
        g.yaw=yaw;g.pitch=pitch
        return
      }
      const {x,y,z}=g.eye,dist=Math.hypot(x,z)
      if(dist>.01)g.yaw=Math.atan2(-x,z)
      const target=dist>158?39:dist>48?17:deck.y+1.45
      g.pitch=clamp(Math.atan2(target-y,dist),-pi/2+.001,pi/2-.001)
    },
    takeLens(){
      goals.gaze=goals.shot=null
      topDown=false
      bird=0
      goals.angle=angle=Math.atan2(camera.position.x,camera.position.z)
      goals.radius=radius=Math.hypot(camera.position.x,camera.position.z)
      goals.height=height=camera.position.y
      const g=lookAround()
      g.fromTour=g.lens=true
      if(lastExterior){g.outside=true;g.water=lastExterior.water}
      g.roll=capture()[5]
      if(Math.abs(g.roll)>1e-7)g.levelOut={bank:g.roll,age:0}
      goals.fov=fov=camera.fov
      g.maxFov=Math.max(105,fov)
    },
    fly(fromFigure=false,drone=false){
      if(fromFigure)goals.gaze=null
      stopZoom()
      const g=lookAround()
      if(g.human||g.walk||g.singer){
        const [x,y,z,yaw,pitch,roll]=capture()
        g.walk=null;g.singer=false
        g.eye.set(x,y,z);g.yaw=yaw;g.pitch=pitch;g.roll=roll;g.human=false
      }
      g.drone=drone;g.turnX=g.turnY=0
      g.levelOut=!drone&&Math.abs(g.roll)>1e-7?{bank:g.roll,age:0}:null
      g.fly=g.lens=true
      g.velocity=vec();g.goal=vec();g.dolly=vec()
      goals.shot=null
      // A tall window can widen a directed or exterior frame past 105°.
      // Keep that exact frame on takeover, including a reversible zoom.
      goals.fov=fov=camera.fov
      g.maxFov=Math.max(105,fov)
    },
    eaves(on){set.roofSet.repeaters.visible=on},
    get mainScreens(){return !!u.mainScreens.value},
    set mainScreens(on){u.mainScreens.value=on?1:0},
    get towerScreens(){return !!u.towerScreens.value},
    set towerScreens(on){u.towerScreens.value=on?1:0},
    tour(set,outside=false,resume=false){
      if(set&&(!touring||outside!==outsideTour)){
        const held=goals.gaze?.rail
        if(held&&outside===held.outside&&!goals.gaze.fly){
          // R resumes a held rail from its actual phase, including
          // height, lens and optical compensation at a terrace limit.
          goals.gaze=null
          goals.fov=fov=held.fov
          goals.angle=angle=held.angle
          goals.radius=radius=held.radius
          goals.height=height=held.height
          overflight=held.high;tourManual=held.manual
          outsideTour=outside;viewpoint=held.viewpoint;waterTarget=held.water
          orbitEntry=held.entry
          touring=true
          return
        }
        const wasOutside=outsideTour||goals.gaze?.outside||api.outdoorPosition||radius>156
        const gaze=resume&&goals.gaze
        orbitEntry=null
        outsideTour=outside;viewpoint=''
        skyRise=skyWide=waterAim=waterTarget=0
        tourLens=0
        tourManual=false
        goals.gaze=null
        goals.shot=null
        if(outside||resume){
          bird=skyTilt=apronTilt=deckTilt=0
          const eye=camera.position
          angle=resume?Math.atan2(eye.x,eye.z):-.52
          if(resume){
            goals.radius=clamp(Math.hypot(eye.x,eye.z),...limits().radius)
            goals.height=clamp(eye.y,...limits().height)
            goals.fov=outside?360/pi*Math.atan(Math.tan(camera.fov*pi/360)/Math.max(1,1.72/camera.aspect)):
              clamp(camera.fov-Math.max(0,1.72-camera.aspect)*17,12,94)
            if(gaze){
              if(outside)waterAim=waterTarget=Number(gaze.water||0)
              orbitEntry=(outside?outsideEntry:indoorEntry)(gaze,angle,goals.radius,goals.height)
              orbitEntry.fov=camera.fov
            }
          }else outdoorOrbit(0,angle,goals)
          radius=goals.radius;height=goals.height;fov=goals.fov
          tourManual=resume
          goals.focus=focus=0
        }else if(wasOutside||camSeat===lampCamera||camSeat===towerCamera)seat(2,true)
        overflight=outside||topDown||goals.height>=76
        topDown=false;goals.angle=angle;tourPhase=cranePhase=0
      }
      if(!set&&touring){
        if(!goals.shot){
          const rail={fov,angle,radius,height,manual:tourManual,high:overflight,outside:outsideTour,viewpoint,water:waterAim,entry:orbitEntry}
          releaseTourLens()
          goals.angle=angle
          const g=lookAround()
          g.fromTour=true
          g.lens=true
          g.roll=capture()[5]
          g.rail=rail
          if(outsideTour){g.outside=true;g.water=waterAim}
          goals.fov=fov=camera.fov
        }
        overflight=false
        outsideTour=false
      }
      touring=set
    },get camera(){return camSeat},get resolution(){return renderer.domElement.width+' × '+renderer.domElement.height},
    tourControl(field,value,cut=null){
      if(field==='speed'&&Number.isFinite(value)){tourSpeed=orbitRate(value);return}
      if(field==='direction'){tourDirection=value===-1?-1:1;return}
      if(!touring)return
      if(field==='auto'){releaseTourLens();return}
      if(field==='hold'){if(tourManual)releaseTourLens();else adjustTour(0,0);return}
      if(field==='viewpoint'&&outsideTour&&Object.hasOwn(outsidePoses,value)){
        Object.assign(goals,outsidePoses[value])
        waterTarget=+(value==='water')
        if(cut){
          // Only programme jumps recompose the angle. Changing lenses
          // while watching keeps the current pose and motor phase.
          tourPhase=cranePhase=0
          angle=goals.angle=waterTarget?waterEntryAngle(cut.lead,tourSpeed,tourDirection):0
          radius=goals.radius;height=goals.height;fov=goals.fov
          waterAim=waterTarget
        }
        tourManual=true;viewpoint=value
        return
      }
      if(Number.isFinite(value)&&(field==='radius'||field==='height'))adjustTour(0,0,{[field]:value})
    },
    hit(k){u.zones.value.setComponent(k,1);u.burst.value=.54},
    drag(x,y,relative=false,left,top){
      if(!x&&!y)return
      if(goals.follow){
        const f=goals.follow,scale=3.6/Math.max(1,canvas.clientHeight)
        f.angle-=x*scale
        f.pitch=clamp(f.pitch-y*scale*.52,-.86,1.19)
        return
      }
      if(touring){
        goals.angle-=x*.005
        if(y)adjustTour(0,-y*(outsideTour?180:85)/Math.max(1,canvas.clientHeight))
        return
      }
      if(goals.gaze||(camSeat!==towerCamera&&camSeat!==lampCamera)){
        const gaze=goals.gaze
        if(gaze){
          // A locked mouse always zooms through the optical centre.
          // Looking around must not lose wheel travel between renders.
          if(!relative||gaze.zoom?.x||gaze.zoom?.y)stopZoom()
          if(gaze.fly){
            gaze.turn=null
            if(!relative)gaze.dolly.set(0,0,0)
          }
        }
        if(flightGrab&&!relative&&left!=null&&!gaze?.drone&&!gaze?.human&&!gaze?.walk&&!gaze?.singer){
          const g=lookAround(),m=camera.projectionMatrix.elements
          if(g.outside)g.rail=null
          const sx=2/(canvas.clientWidth*m[0]),sy=2/(canvas.clientHeight*m[5])
          grabView(g,left*sx+(m[8]-1)/m[0],(1+m[9])/m[5]-top*sy,x*sx,-y*sy,turnGain)
          return
        }
        const step=turnPerPixel(camera.fov,canvas.clientHeight,turnGain,flightGrab&&!gaze?.walk&&!gaze?.singer,relative)
        turn(x*step,-y*step)
        return
      }
      goals.shot=null
      if(y)topDown=false
      const speed=camSeat===lampCamera?.09:1
      goals.angle-=x*.005*speed;goals.height=clamp(goals.height+y*.13*speed,3.6,111)
    },
    move(x,z,y){
      if(goals.follow){
        const f=goals.follow
        f.angle+=x*2.42
        f.shift=clamp(f.shift+y*.058,-1.36,.86)
        if(z)api.zoom(z*29)
        return
      }
      if(touring){
        if(z||y)adjustTour(z,y)
        return
      }
      if(goals.gaze?.fly)return
      if(goals.gaze||(camSeat!==towerCamera&&camSeat!==lampCamera)){
        if(x||z){
          stopZoom()
          const rate=Math.min(1,camera.fov/36)
          turn(x*2.1*rate,-z*.036*rate)
        }
        if(y)api.zoom(-y*81)
        return
      }
      goals.shot=null
      if(z||y)topDown=false
      goals.angle+=x
      goals.radius=camSeat===towerCamera?clamp(goals.radius+z,12,31):clamp(goals.radius+z,34,129)
      goals.height=clamp(goals.height+y,3.6,111)
    },
    zoom(d,x,y){
      if(!d||!Number.isFinite(d))return
      if(goals.follow){
        const f=goals.follow
        f.radius=clamp(f.radius*Math.exp(.00125*d),.63,7.5)
        return
      }
      if(touring){
        if(d)adjustTour(clamp(d*(outsideTour?.09:.045),-32,32),0)
        return
      }
      if(goals.gaze||camSeat!==lampCamera&&camSeat!==towerCamera){
        const g=lookAround()
        if(!g.lens){
          g.lens=true
          goals.fov=fov=camera.fov
        }
        g.maxFov??=Math.max(105,fov)
        g.rail=null
        if(g.fly){
          g.turn=null
          g.dolly.set(0,0,0)
        }
        g.zoom=g.singer||g.walk?{x:0,y:0}:zoomAnchor(x,y,canvas.getBoundingClientRect(),camera.aspect,camera.projectionMatrix.elements)
        if(g.roll){
          const {x,y}=g.zoom
          g.zoom.x=x*cos(g.roll)-y*sin(g.roll)
          g.zoom.y=x*sin(g.roll)+y*cos(g.roll)
        }
        goals.fov=zoomTarget(goals.fov,d,g.maxFov,g.minFov??Math.min(4,fov))
        return
      }
      const lamp=camSeat===lampCamera&&!goals.gaze
      goals.fov=clamp(goals.fov+d*(lamp?.006:.022),lamp?4:12,84)
      if(goals.shot)goals.shot[6]=goals.fov
    }
  }
  DEV_ONLY: {
    api.inspect=pose=>{inspection=pose}
  }
  return api
}
