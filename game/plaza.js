import * as T from './lib/three.module.min.js'

// The two meshes use the same ellipse as the entrance stairs. Their
// time is the programme time, including when the recording is scrubbed.
const tau=2*Math.PI
const {sin,cos}=Math
function profile(){
  const pos=[],face=[],role=[]
  // Vertices on consecutive sections of a tapered solid. Roof and light
  // colours can change at a section without a second material or pass.
  function loft(k,rows,n=6){
    let start=pos.length/3
    for(const [y,w,l,x=0,z=0,material=k] of rows){
      const base=pos.length/3
      for(let j=0;j<n;j++){
        const a=tau*(j+.5)/n
        pos.push(x+w*sin(a),y,z+l*cos(a))
        role.push(material)
        if(base>start){
          const b=base+j,c=base+(j+1)%n
          face.push(b-n,c-n,b,b,c-n,c)
        }
      }
    }
    const end=pos.length/3-n
    for(let i=1;i<n-1;i++)face.push(end,end+i,end+i+1,start,start+i+1,start+i)
  }
  function plate(k,x,y,z,w,d){
    const a=pos.length/3
    pos.push(x-w,y,z-d,x-w,y,z+d,x+w,y,z+d,x+w,y,z-d)
    role.push(k,k,k,k)
    face.push(a,a+1,a+2,a,a+2,a+3)
  }
  function bake(data){
    const g=new T.InstancedBufferGeometry()
    g.setIndex(face)
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('part',new T.Float32BufferAttribute(role,1))
    g.setAttribute('place',new T.InstancedBufferAttribute(new Float32Array(data),4))
    g.computeVertexNormals()
    g.instanceCount=data.length/4
    return g
  }
  return {loft,plate,bake}
}

// Groups of two to five stand at the edge of each approach. Two rows
// walk in opposing directions through the middle, away from the trees.
function visitors(random){
  const {loft,plate,bake}=profile(),data=[]
  for(let gate=0;gate<16;gate++){
    const a=gate*tau/16
    for(let i=0;i<8;i++){
      const side=i%2?1:-1
      const r=70+12.2*(i>>1)+random()*9
      const center=side*(.0195+random()*.009)
      const n=2+Math.floor(4*random())
      const tilt=(random()-.5)*1.86
      for(let j=0;j<n;j++){
        const line=j-(n-1)*.5
        const angle=a+center+(line*.0048+.0014*(random()-.5))*cos(tilt)
        data.push(angle,r+line*sin(tilt)+random()*1.24,random(),0)
      }
    }
    for(const way of [-1,1])for(let i=0;i<6;i++){
      data.push(a+way*(.004+random()*.006),i/6+random()*.11,random(),way)
    }
  }
  loft(0,[[.75,.19,.123],[.92,.182,.114],[1,.157,.093],[1.31,.21,.13],[1.41,.204,.106],[1.47,.077,.073]],6)
  loft(1,[[1.428,.061,.069],[1.516,.055,.057],[1.54,.074,.087,0,.029],[1.602,.098,.11,0,.019],
    [1.662,.102,.112,0,.003],[1.684,.11,.12,0,-.007,2],[1.74,.086,.097,0,-.011,2],[1.775,.046,.056,0,-.018,2]],8)
  for(const x of [-1,1]){
    const side=x<0?3:4
    loft(side,[[.008,.074,.137,x*.103,.059],[.091,.071,.129,x*.103,.055],[.113,.066,.069,x*.103],
      [.426,.067,.08,x*.092],[.658,.093,.103,x*.087],[.86,.101,.111,x*.081]],5)
    loft(side+2,[[.739,.037,.041,x*.261,.104],[.805,.05,.057,x*.261,.099],
      [.865,.041,.047,x*.265,.07],[1.1,.068,.073,x*.243,-.015],[1.351,.084,.09,x*.192],[1.403,.046,.064,x*.174]],5)
  }
  // The phone/light is a small separate solid on the right wrist.
  loft(7,[[.633,.023,.029,.26,.117],[.805,.03,.032,.26,.117]],5)
  plate(8,0,.013,-.15,.46,.59)
  return bake(data)
}

function traffic(random){
  const {loft,plate,bake}=profile(),data=[]
  for(const [lane,n,speed] of [[125.6,17,-7.2],[129.1,22,-9.5],[132.9,20,8.8],[136.4,15,6.7]]){
    for(let i=0;i<n;i++)data.push(tau*(i+.73*random())/n,lane,random(),speed/(lane+79))
  }
  // Octagonal rocker panel, painted belt, glazing and roof.
  loft(0,[[.21,.91,2.23],[.41,1.01,2.39],[.82,.996,2.36],[.92,.982,2.06],
    [.97,.966,1.84,0,-.14,1],[1.37,.796,1.18,0,-.27,1],[1.43,.759,1.16,0,-.27,0]],8)
  for(const side of [-1,1])for(const end of [-1,1]){
    loft(2,[[.013,.13,.22,.837*side,1.4*end],[.31,.151,.369,.837*side,1.4*end],
      [.565,.135,.23,.837*side,1.4*end]],6)
    loft(end>0?3:4,[[.566,.173,.094,.587*side,2.165*end],[.718,.205,.093,.587*side,2.155*end]],6)
  }
  plate(5,0,.006,0,1.11,2.34)
  return bake(data)
}

const vertex=`
  uniform float plazaClock,houseUp;
  uniform vec3 bowlTint;
  uniform vec4 seatRun,showMix,showDrive;
  uniform vec3 showTint;
  uniform vec4 skyStage;
  attribute vec4 place;
  attribute float part;
  varying vec3 color;
  varying vec2 ground;
  varying float ink;
  void main(){
    float a=place.x,r=place.y,seed=place.z,speed=place.w;
    vec3 p=position,n=normal;
    vec3 warm=vec3(.97,.54,.246);
    vec3 inkBlue=vec3(.32,.45,.7);
    vec3 light=mix(bowlTint,skyStage.rgb,clamp(skyStage.w,0.,1.));
    light/=max(.39,max(light.x,max(light.y,light.z)));
    vec2 forward;
    ink=0.;
    ground=p.xz;
    #ifdef TRAFFIC
      a+=plazaClock*speed;
      forward=sign(speed)*normalize(vec2((94.+r)*cos(a),-(64.+r)*sin(a)));
      p.y*=.95+.21*seed;
      vec3 paint=mix(inkBlue,mix(vec3(.57,.12,.064),vec3(.83,.82,.78),step(.68,seed)),smoothstep(.46,.51,seed));
      color=paint*(.022+.058*seed);
      if(part>.5)color=vec3(.004,.006,.013)+light*.016;
      if(part>1.5)color=vec3(.002);
      if(part>2.5)color=part<3.5?vec3(2.4,2.07,1.66):vec3(1.32,.044,.01);
      if(part>4.5){ink=1.;ground/=vec2(1.11,2.34);}
    #else
      bool walk=speed!=0.;
      float bob=plazaClock*1.77+seed*43.;
      float stride=0.,stepLift=0.,swing=0.;
      if(walk){
        // Ease through a turn at the two ends of the path.
        float phase=6.2831853*(r+speed*plazaClock*.0085);
        r=92.5+26.2*sin(phase);
        float turn=smoothstep(-.073,.073,cos(phase)*sign(speed));
        float yaw=a+3.141593*turn;
        forward=vec2(sin(yaw),cos(yaw));
        float stepAngle=109.*sin(phase)+seed*6.28;
        stride=sin(stepAngle)*abs(cos(phase));
        stepLift=.094*cos(stepAngle)*speed*cos(phase);
        p.y+=.025*stride*stride*smoothstep(.06,.79,p.y);
      }else{
        float yaw=a+3.141593+(seed>.48?1.05:3.36)*(seed-.5);
        forward=vec2(sin(yaw),cos(yaw));
        swing=seed>.48?1.:0.;
        p.x+=(.012*sin(bob)+.074*(fract(5.29*seed)-.5))*p.y;
      }
      float led=0.;
      if(part>2.5&&part<4.5){
        p.z+=stride*(part<3.5?.317:-.317)*(1.-smoothstep(.0,.85,p.y));
        p.y+=max(0.,part<3.5?stepLift:-stepLift)*(1.-smoothstep(.08,.67,p.y));
      }else if(part>4.5&&part<7.5){
        float weight=1.-smoothstep(.82,1.4,p.y);
        p.z+=stride*(part<5.5?-.218:.218)*weight;
        if(part>5.5&&swing>.5){
          float t=2.18+.64*sin(bob)+.45*fract(seed*9.);
          mat2 turn=mat2(cos(t),-sin(t),sin(t),cos(t));
          p.yz=turn*(p.yz-vec2(1.35,0.))+vec2(1.35,0.);
          n.yz=turn*n.yz;
          p.x+=weight*(.112+.15*sin(1.61*bob));
          led=step(6.5,part);
        }else{
          p.z+=weight*.103*fract(seed*11.68);
          if(part>6.5)p=vec3(.244,.806,.099);
        }
      }
      if(part<.5){
        float lengthen=fract(12.4*seed);
        float hem=1.-smoothstep(.75,.98,p.y);
        p.y-=lengthen*lengthen*hem*.27;
        p.x*=.96+.27*hem*lengthen;
        p.z*=1.+.41*hem*lengthen;
      }
      if(part>1.5&&part<2.5&&seed>.61&&p.z<0.){
        p.y-=smoothstep(.0,.118,-p.z)*.221*fract(seed*21.3);
        p.z-=.034;
      }
      p*=.882+.205*fract(seed*11.);
      float hue=fract(seed*28.3);
      vec3 cloth=mix(inkBlue,warm,smoothstep(.51,.6,hue))*(.022+.17*pow(fract(17.*seed),3.));
      color=cloth;
      if(part>.5&&part<2.5)color=part>1.5||position.z<-.017?vec3(.014,.009,.011):warm*.136;
      if(part>2.5&&part<4.5)color=inkBlue*(.026+.062*seed);
      if(part>6.5)color=led>.5?mix(vec3(1.,.74,.57),light,.66)*(.96+.86*sin(bob)*sin(bob)):warm*.11;
      if(part>7.5){ink=1.;ground=(ground+vec2(0.,.15))/vec2(.46,.59);}
    #endif
    vec2 right=vec2(forward.y,-forward.x);
    vec2 centre=vec2(94.+r,64.+r)*vec2(sin(a),cos(a));
    vec3 world=vec3(0.,p.y-.039,0.);
    world.xz=centre+right*p.x+forward*p.z;
    n.xz=right*n.x+forward*n.z;
    float wash=max(0.,-dot(n.xz,normalize(centre)));
    float sun=clamp(dot(n,vec3(-.68,.61,.42)),0.,1.);
    if(ink<.5&&max(color.x,max(color.y,color.z))<.45){
      color*=.41+.56*sun+.52*wash+.63*houseUp;
      color+=.022*wash*light;
    }
    float range=distance(cameraPosition,world);
    float sweep=exp(-abs(seatRun.z-1.43-.006*r-.66*sin(3.*a))*1.96);
    color+=showTint*showDrive.x*wash*(.019+.063*sweep+.041*showMix.y);
    color=mix(color,vec3(.009,.013,.026),.69*smoothstep(90.,780.,range));
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }
`

function streetMesh(g,u,vehicle){
  const mat=new T.ShaderMaterial({
    uniforms:u,defines:vehicle?{TRAFFIC:1}:{},side:T.DoubleSide,
    blending:T.NormalBlending,transparent:true,forceSinglePass:true,
    vertexShader:vertex,
    fragmentShader:`
      varying vec3 color;
      varying vec2 ground;
      varying float ink;
      void main(){
        vec3 c=color;
        if(ink>.5){
          float q=dot(ground,ground);
          if(q>1.)discard;
          // Soften the edge where the contact patch meets the paving.
          gl_FragColor=vec4(.001,.0015,.002,.83*(1.-smoothstep(.06,1.,q)));
          return;
        }
        gl_FragColor=vec4(c,1.);
      }
    `
  })
  const m=new T.Mesh(g,mat)
  m.frustumCulled=false
  m.renderOrder=-3
  m.name=vehicle?'场馆 · 环路车辆':'场馆 · 入口观众'
  return m
}

// A soft projected pair of white headlamps and a shorter red reflection.
// The pools have the same axis and offset as their respective car bodies.
function pools(g,u){
  const quad=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
  quad.instanceCount=g.instanceCount
  quad.setAttribute('place',g.attributes.place)
  const m=new T.Mesh(quad,new T.ShaderMaterial({
    uniforms:u,depthWrite:false,transparent:true,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float plazaClock;
      attribute vec4 place;
      varying vec2 uvLight;
      void main(){
        float r=place.y,a=place.x+plazaClock*place.w;
        vec2 forward=sign(place.w)*normalize(vec2((94.+r)*cos(a),-(64.+r)*sin(a)));
        vec2 centre=vec2(94.+r,64.+r)*vec2(sin(a),cos(a));
        uvLight=vec2(2.65*position.x,3.54+9.*position.y);
        vec2 point=centre+vec2(forward.y,-forward.x)*uvLight.x+forward*uvLight.y;
        gl_Position=projectionMatrix*viewMatrix*vec4(point.x,-.027,point.y,1.);
      }
    `,
    fragmentShader:`
      varying vec2 uvLight;
      void main(){
        float d=abs(uvLight.y)-2.02;
        float r=abs(uvLight.x)-.57;
        float shape=exp(-pow(abs(r)/(.33+.128*max(d,0.)),2.));
        float f=smoothstep(-.35,.41,d)*(1.-smoothstep(1.62,2.65,abs(uvLight.x)));
        vec3 c=uvLight.y>0.?vec3(.27,.221,.166)*exp(-.35*d):vec3(.36,.006,.002)*exp(-1.28*d);
        gl_FragColor=vec4(c*shape*f,1.);
      }
    `
  }))
  m.name='场馆 · 路面反光'
  m.frustumCulled=false
  return m
}

export function plaza(u){
  let seed=19284
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const cars=traffic(rand)
  return [streetMesh(visitors(rand),u,false),streetMesh(cars,u,true),pools(cars,u)]
}
