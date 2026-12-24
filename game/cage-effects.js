import * as T from './lib/three.module.min.js'
import {deck,flipPanel,gridY} from './layout.js'
import {particleBank} from './particle-bank.js'
import {restoreFrontLight} from './scrim.js'

// Four side rows and three ladders under the roof, in metres. All heads
// share three optical passes, with one aim for lens, shaft and floor pool.
export function cageRows(scene,u){
  const row=new T.Group(),origins=[],directions=[],seeds=[]
  row.name='幕内灯阵'
  const supports=[],pivot=new T.Object3D()
  const lampHeight=14.15
  function steel(x,y,z,w,h,d,yaw,angle=0){
    pivot.position.set(x,y,z)
    pivot.rotation.set(0,yaw,angle,'YXZ')
    pivot.scale.set(w,h,d)
    pivot.updateMatrix()
    supports.push(pivot.matrix.clone())
  }
  for(let side=0;side<4;side++){
    const nx=[0,1,0,-1][side],nz=[1,0,-1,0][side]
    const count=(nx?deck.depth:deck.width)/2-4
    const radius=(nx?deck.width:deck.depth)/2-1.45
    function bracket(along,y,w,h,d,angle=0){
      steel(nx*radius+nz*along,lampHeight+y,nz*radius-nx*along,w,h,d,side*Math.PI/2,angle)
    }
    for(const y of [.55,.91])bracket(0,y,count*2,.078,.125)
    const rise=gridY-lampHeight-.91
    for(let j=0;j<count;j++){
      const x=2*j+1-count
      if(j%4===0||j===count-1)bracket(x,.91+rise/2,.042,rise,.042)
      for(const sign of [-1,1]){
        bracket(x+sign*.5,.73,1.056,.05,.056,sign*.342)
        bracket(x+sign*.205,.22,.049,.36,.085)
      }
      bracket(x,.448,.51,.142,.38)
      bracket(x,.151,.36,.3,.34)
      origins.push(nx*radius+nz*x,lampHeight,nz*radius-nx*x,j)
      directions.push(nx,nz,x,radius)
      seeds.push(side,j%4===1?1:0,j%2?1:-1,x/count)
    }
  }
  // The centre ladder stops short of both flying platforms. The outer
  // pair straddle their full travel, behind the two long LED faces.
  const roofY=gridY-1.32
  for(const line of [-1,0,1]){
    const count=line?18:9,pitch=line?3:3.25,z=line*9.5
    for(const y of [.73,1.13])steel(0,roofY+y,z,count*pitch,.09,.15,0)
    for(let j=0;j<count;j++){
      const x=(j-(count-1)*.5)*pitch
      if(j%3===0||j===count-1)steel(x,roofY+1.22,z,.12,.22,.19,0)
      for(const sign of [-1,1]){
        steel(x+sign*pitch*.25,roofY+.93,z,Math.hypot(pitch*.5,.4),.055,.063,0,sign*Math.atan(.8/pitch))
        steel(x+sign*.264,roofY+.34,z,.062,.48,.12,0)
      }
      steel(x,roofY+.59,z,.64,.19,.43,0)
      steel(x,roofY+.22,z,.414,.414,.414,0)
      // seed.y: 0 = inside, 1 = apron, 2 = roof.
      origins.push(x,roofY,z,j)
      directions.push(0,line,x,Math.abs(z))
      seeds.push(line+1,2,j%2?1:-1,2*x/(count*pitch))
    }
  }
  const optical=`
    attribute vec4 nozzle,impulse,seed;
    uniform vec4 cageOuter,cageInner,cageBeat,cageRhythm;
    uniform float insertY,pixel;
    varying vec3 rgb;
    varying vec3 coord;
    const float deckY=${deck.y},pad=${deck.half};
    void main(){
      float beat=cageOuter.w,side=seed.x;
      float bass=cageRhythm.x,snap=cageRhythm.y;
      bool overhead=seed.y>1.5;
      vec2 aim;
      vec3 tint;
      float strength,width,lens;
      if(overhead){
        float line=impulse.y,arm=abs(seed.w),close=cageOuter.z;
        float sway=sin(beat*1.5708+line*1.5708);
        float fan=cageInner.z;
        float bank=floor(abs(nozzle.x)/6.);
        float chase=pow(.5+.5*cos(beat*3.14159-bank*1.571+line*1.571),3.);
        float crossFade=.5+.5*cos(beat*1.5708-.63*bank);
        float centre=1.-step(.1,abs(nozzle.x)+abs(line));
        // Hold one vertical special over the insert. The front and
        // rear pairs cross in depth, then open into parallel columns.
        float travel=mix(1.,.27,fan)*(1.-close);
        aim.x=nozzle.x*(1.-travel*(.12+.19*crossFade))
          +travel*(1.8*sway+seed.z*1.25);
        aim.y=line*mix(8.8,3.2-9.3*crossFade,travel)
          +travel*seed.z*(1.5+1.7*sway);
        aim=mix(aim,vec2(nozzle.x*.64,line*4.9),close);
        // Keep the other spots off the feet when the pairs cross.
        float wing=sign(nozzle.x);
        aim.x+=wing*max(0.,3.3-aim.x*wing)*max(0.,1.-abs(aim.y)/4.);
        aim*=1.-centre;
        float key=max(centre,1.-smoothstep(.04,.57,arm));
        float accent=mix(.18+.73*chase+.16*key,.49+.51*chase,cageOuter.x);
        float pair=1.-step(.5,mod(bank+line-cageRhythm.z,4.));
        accent+=.21*bass*(1.-chase)+.84*snap*pair;
        accent=mix(accent,.42+.55*key,close);
        strength=cageInner.w*mix(accent,1.05,centre);
        lens=.15*cageInner.w+strength;
        tint=mix(vec3(.54,.81,1.),vec3(.92,.98,1.),max(key,close));
        width=1.18+.43*fan+.37*centre+.34*bass;
      }else{
        float apron=seed.y;
        vec2 n=impulse.xy,x=vec2(n.y,-n.x);
        float sway=sin(beat*1.5708+side*1.5708+.64*seed.w);
        float traverse=cos(beat*3.14159+side*1.5708-3.2*seed.w);
        float group=floor(nozzle.w/4.);
        float chase=pow(.5+.5*cos(group*1.37-beat*3.14159+side*1.571),3.);
        float sweep=sin(beat*1.5708+group*.73+side*3.14159);
        float converge=.73*pow(.5+.5*cos(beat*6.283185-.83),3.)+.26*cageOuter.z;
        float crossStage=impulse.w*(1.+.52*sway+.22*seed.z);
        aim=nozzle.xz-n*crossStage+x*(6.2*sweep+seed.z*2.9-impulse.z*.23);
        aim=mix(aim,x*impulse.z*.41+n*traverse*3.1,converge*.79);
        // As the platform lands, skirt its centre with the low beams
        // so the top special still has a clear pool.
        float landing=1.-smoothstep(deckY+.8,deckY+4.,insertY);
        float wing=sign(impulse.z);
        aim+=x*wing*landing*max(0.,4.6-dot(x,aim)*wing)*(1.-smoothstep(1.,6.,abs(dot(n,aim))));
        aim=clamp(aim,vec2(-30.9,-15.1),vec2(30.9,15.1));
        if(apron>.5)aim=nozzle.xz+n*(8.9+1.15*traverse)+x*(5.6*sway+2.7*seed.w);
        float red=(1.-step(.5,mod(group+side,4.)))*step(seed.z,0.)*(1.-converge);
        vec3 warmth=mix(vec3(1.,.73,.44),vec3(1.,.95,.81),.5+.5*traverse);
        tint=mix(warmth,vec3(1.,.016,.002),red);
        float pair=1.-step(.5,mod(group+side-cageRhythm.z,4.));
        float strike=.95*pair*snap;
        tint=mix(tint,vec3(.84,.94,1.),strike);
        strength=cageInner.x*(.19+.74*chase+.23*bass+strike)*(1.-.35*converge);
        strength*=mix(1.,.83,apron);
        width=.81+.26*traverse;
        lens=(.55+strike)*cageInner.x+strength;
      }
      vec3 source=nozzle.xyz,hit=vec3(aim.x,deckY+.025,aim.y);
      vec3 raised=mix(source,hit,clamp((source.y-insertY-.026)/(source.y-hit.y),0.,1.));
      float onPad=step(max(abs(raised.x),abs(raised.z)),pad);
      hit=mix(hit,raised,onPad);
      vec3 axis=normalize(hit-source);
      vec3 eye=cameraPosition-source;
      float view=max(0.,dot(normalize(eye),axis));
      float reach=length(hit-source);
      width=overhead?width*reach/(source.y-deckY):width+.039*reach;
      // Inside the mesh the camera sees the bare emitters. Ease down
      // the stacked shafts near the lens without dimming the stands.
      float outside=smoothstep(-2.,5.,max(abs(cameraPosition.x)-${deck.width/2}.,
                                          abs(cameraPosition.z)-${deck.depth/2}.));
      float gain=mix(overhead?.24:.46,1.,outside);
      vec3 p;
      #ifdef LENS
        vec2 st=position.xy*2.;
        float footprint=max(0.,-(viewMatrix*vec4(source,1.)).z)/(pixel*.5*projectionMatrix[1][1]);
        float radius=max(1.08,footprint*6.);
        p=source+.075*normalize(eye+.00001)+vec3(st*radius,0.)*mat3(viewMatrix);
        coord=vec3(st,0.);
        rgb=tint*lens*(.72+1.38*view*view)/radius;
      #elif defined(POOL)
        vec2 st=position.xy*2.;
        vec2 major=normalize(axis.xz+.00001);
        vec2 offset=major*st.x/max(.28,-axis.y)+vec2(-major.y,major.x)*st.y;
        p=hit+vec3(offset.x,0.,offset.y)*(overhead?width+.124:1.04+.035*reach);
        coord=vec3(st,onPad);
        rgb=tint*strength*gain*(overhead?.53:.46);
      #else
        float d=position.y+.5;
        float radius=.124+d*width;
        vec3 normal=normalize(cross(eye,axis)+.00001);
        float offset=position.x*2.*radius;
        coord=vec3(offset,d,radius);
        p=mix(source,hit,d)+normal*offset;
        float nearFade=smoothstep(1.,10.,length(p-cameraPosition));
        nearFade*=mix(.36+.64*(1.-d*d),1.,outside);
        rgb=tint*strength*gain*nearFade*((overhead?.53:.24)+.4*pow(view,4.));
      #endif
      world=p;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`
  const varyings='varying vec3 world;\n'
  for(const pass of ['BEAM','LENS','POOL']){
    particleBank(row,u,{name:pass,type:'inner',segments:pass==='BEAM'?3:1,glow:true,
      defines:{[pass]:1},vertexShader:varyings+optical,
      fragmentShader:varyings+`
        uniform sampler2D mist;
        uniform float media,insertY;
        varying vec3 coord,rgb;
        void main(){
          #ifdef LENS
            float r=length(coord.xy);
            float light=5.6*exp(-r*r*81.)+.82*exp(-r*5.)+
              .53*exp(-abs(coord.y)*42.-abs(coord.x)*3.9);
          #elif defined(POOL)
            float edge=max(abs(world.x),abs(world.z));
            if(coord.z>.5&&edge>${deck.half}&&insertY>${deck.y}+.04)discard;
            float r=dot(coord.xy,coord.xy);
            float light=.85*exp(-r*6.)+.15*exp(-r*2.);
          #else
            float d=coord.y,x=coord.x/coord.z;
            vec2 uv=world.xy*.045+world.z*.021+vec2(.019,-.028)*media;
            float haze=texture2D(mist,uv).r;
            float core=.58*exp(-x*x*24.);
            float cone=(.49*exp(-x*x*4.3)+.13*exp(-x*x*1.62))*(.41+1.28*haze);
            float light=(core+cone)*(1.-smoothstep(.69,1.,abs(x)))*(1.-.54*d);
            // Let white shafts fall away near the insert. Preserve the
            // vertical centre beam, but break up the haze across the body.
            float pad=1.-smoothstep(2.,6.,length(world.xz));
            light*=1.-.64*pad*smoothstep(.67,1.,d);
            // Up close the foreground side beams can stack along the
            // camera-to-insert line. Thin that path, retaining the backlight.
            vec3 sight=vec3(0.,insertY+1.,0.)-cameraPosition;
            float across=dot(world-cameraPosition,sight)/max(dot(sight,sight),.01);
            float dist=length(world-cameraPosition-across*sight);
            float nearStage=1.-smoothstep(30.,42.,length(cameraPosition.xz));
            light*=1.-.93*nearStage*(1.-smoothstep(1.,4.7,dist))*(1.-smoothstep(.99,1.19,across));
          #endif
          gl_FragColor=vec4(rgb*light,1.);
        }`},origins,directions,seeds)
    // Backlight first, then the LED grids (order 2). Restore only the
    // sections of the beams that emerge on the audience side.
    const mesh=row.children.at(-1)
    mesh.renderOrder=1
    if(pass!=='LENS')restoreFrontLight(mesh)
  }
  const mount=new T.InstancedMesh(new T.BoxGeometry(),
    new T.MeshPhongMaterial({color:0x323038,specular:0x625c57}),supports.length)
  mount.layers.set(1)
  mount.name='吊索、桁架和排灯支座'
  supports.forEach((matrix,i)=>mount.setMatrixAt(i,matrix))
  row.add(mount)
  row.visible=false
  scene.add(row)
  return row
}

// Side projectors at the lip, with a second set under the eaves. Their
// swept planes pivot about the optics and follow alternate drum groups.
export function cageLasers(scene,u){
  const bank=new T.Group(),power={value:0}
  const origins=[],directions=[],seeds=[]
  for(let side=0;side<4;side++){
    const angle=side*Math.PI/2,nx=Math.sin(angle),nz=Math.cos(angle)
    const long=side%2===0
    for(const upper of [0,1])for(const sign of [-1,1]){
      const span=sign*(long?29.6:14.3),reach=(long?26.64:46.64)-upper*1.2
      for(let i=-7;i<=7;i++){
        origins.push(nx*reach+nz*span,upper?29.2:deck.y+.41,nz*reach-nx*span,upper)
        directions.push(nx,0,nz,sign)
        seeds.push(i/7,angle,0,0)
      }
    }
  }
  particleBank(bank,{...u,laserPower:power},{name:'破笼红激光',type:'laser',glow:true,segments:4,
    vertexShader:`
      attribute vec4 nozzle,impulse,seed;
      uniform vec4 cageBeat,cageRig,cageOuter,cageRhythm;
      uniform float laserPower,pixel;
      varying vec2 st;
      varying vec3 beam;
      void main(){
        float phase=cageBeat.x,stepper=.7854*phase+seed.y*2.;
        float up=nozzle.w,d=position.y+.5,k=seed.x;
        float sway=sin(stepper+up*1.571);
        float heading=k*(.42+.15*cageBeat.y+.21*up+.13*cageRhythm.x)-impulse.w*(.36+.21*sway);
        float pitch=mix(.042+.036*sway+.08*abs(k),-.14+.078*sway+.043*k,up);
        vec3 ray=vec3(impulse.x*cos(heading)+impulse.z*sin(heading),pitch,
                      impulse.z*cos(heading)-impulse.x*sin(heading));
        vec3 p=nozzle.xyz+ray*d*99.;
        vec3 side=normalize(cross(ray,cameraPosition-nozzle.xyz)+.00001);
        float worldPerPixel=max(.01,-(viewMatrix*vec4(p,1.)).z)/(pixel*.5*projectionMatrix[1][1]);
        float width=.047+.092*d;
        float visible=max(width,worldPerPixel*2.65);
        float scan=pow(.5+.5*cos(6.28*k+stepper*2.+3.14159*up),3.);
        float cold=cageRig.w*(1.-step(.5,mod(round(k*7.)+2.+up,4.)));
        vec3 color=mix(vec3(1.,.003,.001),vec3(.26,.47,1.),cold);
        float sweep=1.-.57*up*cageRig.w*(1.-cageOuter.x);
        float pair=1.-step(.5,mod(round(seed.y/1.5708)+up+impulse.w-cageRhythm.z,4.));
        float accent=mix(1.89*cageBeat.z,cageRhythm.y*(.53+3.9*pair),cageRig.w);
        beam=color*laserPower*(.36+1.42*scan+accent)*width/visible*sweep;
        st=vec2(position.x*2.,d);
        gl_Position=projectionMatrix*viewMatrix*vec4(p+side*position.x*visible,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      varying vec3 beam;
      void main(){
        float a=exp(-st.x*st.x*8.)+.13*exp(-st.x*st.x*2.);
        gl_FragColor=vec4(beam*a*(1.-smoothstep(.33,1.,st.y)),1.);
      }`},origins,directions,seeds)
  scene.add(bank)
  return value=>{
    bank.visible=value>.001
    power.value=value
  }
}

// A single indexed batch for the frames, jambs and bars of the airborne cells.
function frameGeometry(){
  const box=new T.BoxGeometry(),xyz=[],normals=[],indices=[],weights=[]
  const {position,normal}=box.attributes
  function rod(x,y,z,w,h,d,brightness){
    const offset=xyz.length/3
    for(let i=0;i<position.count;i++){
      xyz.push(x+w*position.getX(i),y+h*position.getY(i),z+d*position.getZ(i))
      normals.push(normal.getX(i),normal.getY(i),normal.getZ(i))
      weights.push(brightness)
    }
    for(const i of box.index.array)indices.push(offset+i)
  }
  for(const s of [-1,1]){
    for(const v of [-1,1]){
      rod(.92*s,0,.71*v,.12,2.68,.12,1)
      rod(0,1.29*s,.71*v,2,.14,.16,1)
      rod(.92*s,1.29*v,0,.14,.14,1.48,.88)
    }
    for(let k=-2;k<=2;k++)rod(.31*k,0,.7*s,.048,2.52,.055,.42)
    for(let k=-1;k<=1;k++)rod(.92*s,0,k*.35,.052,2.54,.052,.55)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('weight',new T.Float32BufferAttribute(weights,1))
  g.setIndex(indices)
  return g
}

export function flyingCages(scene){
  let state=13712
  const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
  const cells=[],embers=[]
  for(let side=0;side<4;side++){
    const angle=side*Math.PI/2,wide=side%2===0
    const radius=(wide?deck.depth:deck.width)*.5+flipPanel.thickness+.82
    const width=wide?16:8
    for(let j=0;j<(wide?37:19);j++){
      const hero=j===0
      const column=hero?1.5:Math.floor(rand()*width)*(j%2?1:-1)+(j%2?.5:-.5)
      const row=Math.floor(rand()*(Math.abs(column)<6?3:6))
      const start=.049*Math.abs(column)+rand()*.09
      const source={angle,x:column*2,y:hero?.6:(row+.5)/6,radius,start}
      cells.push({...source,vx:hero?-4.3:Math.sign(column)*(.9+rand()*5.1),
        vy:hero?8.9:rand()*12-3.4,vz:hero?15.2:3.8+rand()*10.7,
        spin:hero?2.77:rand()*10.5-5.25,scale:hero?1.52:.46+.57*rand(),life:1.19+rand()*.98})
      for(let k=0;k<14;k++)embers.push({...source,start:start+rand()*.23,
        vx:rand()*29-14.5,vy:rand()*27-12,vz:rand()*21+2,spin:rand()*8-4,life:rand()*.88+.41,scale:.32+rand()*.86})
    }
  }
  function batch(items,geo,fire){
    const material=new T.ShaderMaterial({
      transparent:fire,depthWrite:!fire,blending:fire?T.AdditiveBlending:T.NormalBlending,
      vertexShader:`
        ${fire?'':'attribute float weight;'}
        varying vec3 radiance;
        void main(){
          vec3 n=normalize(normalMatrix*mat3(instanceMatrix)*normal);
          float shine=pow(max(0.,dot(n,normalize(vec3(.4,.6,.65)))),9.);
          ${fire?'radiance=instanceColor;':`
          float glow=instanceColor.r;
          radiance=vec3(.012,.009,.015)+weight*(vec3(.63,.74,.87)*(.13+1.42*shine)
            +vec3(1.,.047,.006)*glow*(.46+.39*n.y));`}
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader:`varying vec3 radiance;void main(){gl_FragColor=vec4(radiance,1.);}`
    })
    const mesh=new T.InstancedMesh(geo,material,items.length)
    mesh.layers.set(1)
    if(fire)mesh.renderOrder=4
    mesh.name=fire?'Hot filings':'Broken grille'
    mesh.frustumCulled=false
    mesh.visible=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(mesh)
    const pose=new T.Object3D(),color=new T.Color()
    return (elapsed,bottom,top)=>{
      mesh.visible=false
      mesh.count=0
      if(elapsed<0||elapsed>3.1)return
      for(const b of items){
        const t=elapsed-b.start
        if(t<0||t>=b.life)continue
        const dz=b.radius+b.vz*t,dx=b.x+b.vx*t
        const y=bottom+b.y*(top-bottom)+t*(b.vy-5.84*t)
        if(y<deck.y+(fire?.6:2.04*b.scale))continue
        const sn=Math.sin(b.angle),cs=Math.cos(b.angle)
        pose.position.set(dx*cs+dz*sn,y,dz*cs-dx*sn)
        const k=b.scale*(1-T.MathUtils.smoothstep(t,b.life*.62,b.life))
        if(fire){
          pose.rotation.set(Math.atan2(b.vy-11.68*t,Math.hypot(b.vz,b.vx)),b.angle+Math.atan2(b.vx,b.vz),0,'YXZ')
          pose.rotation.x*=-1
          pose.scale.set(.059*k,.059*k,.81*k)
          color.setRGB(3.31,1.69*(1-t/b.life),.33).multiplyScalar(k)
        }else{
          pose.rotation.set(b.spin*t*.41,b.angle+b.spin*t,b.spin*t*.71)
          pose.scale.setScalar(k)
          color.setRGB(Math.exp(-t*2.16),0,0)
        }
        pose.updateMatrix()
        mesh.setMatrixAt(mesh.count,pose.matrix)
        mesh.setColorAt(mesh.count++,color)
      }
      if(mesh.count){
        mesh.instanceMatrix.needsUpdate=true
        mesh.instanceColor.needsUpdate=true
        mesh.visible=true
      }
    }
  }
  const frames=batch(cells,frameGeometry(),false)
  const filings=batch(embers,new T.BoxGeometry(),true)
  return (elapsed,bottom,top)=>{
    frames(elapsed,bottom,top)
    filings(elapsed,bottom,top)
  }
}
