import * as T from './lib/three.module.min.js'
import {fanMotion} from './audience.js'
import {standPattern} from './stand-patterns.js'

// A detailed neighbour is about 2000 triangles. Only copy the cells within
// walking distance of the camera. This keeps a long-lens stage close-up as
// cheap as the distant view, with no extra meshes on the screen relay.
const tile=5,reach=10,limit=640
export const neighbourRadius=reach
const cell=(x,z)=>x*4096+z
const stride=16
export function neighbourIndex(){
  const map=new Map()
  function add(x,y,z,a,h,width,tone,seed,floor,arm,light){
    const key=cell(Math.floor(x/tile),Math.floor(z/tile))
    if(!map.has(key))map.set(key,[])
    map.get(key).push(x,y,z,a,h,width,seed,+floor,tone.r,tone.g,tone.b,arm,
      light?.[0]??0,light?.[1]??0,light?.[2]??0,light?.[5]??0)
  }
  function collect(eye,rows){
    let count=0
    const {x,y,z}=eye
    const lo=Math.floor((x-reach-1)/tile),hi=Math.floor((x+reach+1)/tile)
    for(let i=lo;i<=hi;i++){
      for(let j=Math.floor((z-reach-1)/tile);j<=Math.floor((z+reach+1)/tile);j++){
        const list=map.get(cell(i,j))
        if(!list)continue
        for(let n=0;n<list.length;n+=stride){
          const u=x-list[n],v=y-list[n+1]-list[n+4]*.7,w=z-list[n+2]
          const r=u*u+v*v+w*w
          if(r>(reach+1)**2||count>=limit)continue
          for(let k=0;k<stride;k++)rows[count*stride+k]=list[n+k]
          count++
        }
      }
    }
    return count
  }
  return {add,collect}
}

// Y is relative to the top of the head for upper parts, absolute for legs
// and furniture. Local +Z faces the back of the seat. Garment seams are
// actual rings, so their highlights roll round the shoulders in a pan.
function shapes(){
  const pos=[],type=[],ix=[]
  const ring=(part,profile,side=0,detail=10)=>{
    const start=pos.length/3
    for(const [j,[y,rx,rz,x=0,z=0]] of profile.entries()){
      for(let i=0;i<detail;i++){
        const a=i/detail*2*Math.PI
        pos.push(x+rx*Math.sin(a),y,z+rz*Math.cos(a))
        type.push(part,side)
        if(!j)continue
        const b=start+(j-1)*detail+i,c=start+(j-1)*detail+(i+1)%detail
        ix.push(b,c,b+detail,b+detail,c,c+detail)
      }
    }
  }
  // Flesh, hairline, undercut, knot / ponytail, jacket, cuffs, legs, shoes.
  ring(1,[[-.22,.053,.057],[-.19,.062,.062],[-.142,.069,.066]])
  ring(1,[[-.163,.019,.022,0,-.039],[-.147,.057,.074,0,-.026],[-.086,.092,.099,0,-.019],
    [-.034,.099,.113,0,-.009],[.035,.095,.108],[.079,.07,.086],[.113,.029,.033]],0,12)
  ring(2,[[-.119,.055,.064,0,.045],[-.061,.093,.102,0,.023],[.013,.111,.134,0,.008],
    [.067,.104,.123],[.11,.065,.077,0,.008],[.135,.004,.005,0,.019]],0,14)
  ring(3,[[-.388,.009,.015,0,.198],[-.322,.063,.042,0,.191],[-.196,.079,.059,0,.162],
    [-.092,.062,.055,0,.127],[.013,.048,.046,0,.117],[.043,.012,.013,0,.115]])
  ring(4,[[-.879,.177,.128],[-.83,.179,.146],[-.778,.19,.151],[-.754,.17,.145],
    [-.679,.165,.123],[-.55,.163,.115],[-.509,.176,.144],[-.392,.199,.152],
    [-.319,.218,.139],[-.263,.225,.121],[-.235,.19,.102],[-.195,.072,.067]],0,14)
  ring(5,[[-.286,.146,.121,0,.014],[-.257,.136,.121,0,.02],[-.187,.106,.113,0,.026],
    [-.164,.092,.091,0,.023],[-.181,.068,.065,0,.021]],0,12)
  ring(6,[[-.479,.007,.012,0,.121],[-.45,.108,.048,0,.141],[-.374,.138,.067,0,.142],
    [-.31,.156,.072,0,.131],[-.266,.121,.052,0,.112]],0,12)
  for(const s of [-1,1]){
    ring(1,[[-.097,.007,.008,s*.093],[-.053,.019,.031,s*.098],[-.013,.006,.011,s*.094]],s,7)
    ring(7,[[-.82,.044,.044,s*.192,-.148],[-.73,.057,.053,s*.228,-.107],
      [-.59,.066,.068,s*.248,-.013],[-.518,.064,.072,s*.239,-.006],
      [-.392,.083,.077,s*.217,.007],[-.29,.079,.088,s*.193],[-.247,.027,.038,s*.199]],s,9)
    ring(8,[[-.927,.019,.026,s*.161,-.18],[-.866,.048,.061,s*.17,-.166],
      [-.823,.039,.04,s*.19,-.15],[-.782,.044,.041,s*.202,-.131]],s,7)
    ring(9,[[.054,.068,.069,s*.113,-.067],[.103,.077,.077,s*.113,-.058],
      [.153,.068,.069,s*.111,-.051],[.339,.078,.087,s*.115,-.069],
      [.417,.082,.091,s*.121,-.075],[.452,.086,.081,s*.12,-.071],
      [.561,.094,.09,s*.113,-.051],[.735,.094,.111,s*.099],[.862,.098,.092,s*.091]],s,9)
    ring(10,[[.012,.072,.15,s*.114,-.117],[.047,.079,.151,s*.114,-.117],
      [.086,.064,.124,s*.113,-.099],[.123,.054,.071,s*.113,-.066]],s,8)
    // Narrow shoulder tape over quilted sleeves.
    ring(11,[[-.451,.082,.08,s*.227],[-.429,.083,.082,s*.226],
      [-.419,.082,.081,s*.224]],s,9)
  }
  ring(12,[[.435,.025,.032,0,.036],[.453,.238,.236,0,.02],
    [.486,.239,.239,0,.02],[.498,.027,.028,0,.04]],0,12)
  ring(12,[[.428,.206,.035,0,.231],[.73,.219,.037,0,.242],
    [.823,.179,.04,0,.249],[.846,.104,.021,0,.251]],0,12)
  for(const side of [-1,1])ring(12,[[.01,.016,.016,.185*side,.066],
    [.459,.019,.018,.185*side,.053]],side,6)
  // The four articulated pieces use Y as distance along their joint.
  ring(13,[[-.065,.038,.041],[.035,.076,.077],[.33,.068,.071],
    [.73,.057,.069],[1.03,.059,.052]],0,8)
  ring(14,[[-.06,.048,.049],[.041,.061,.055],[.62,.044,.048],
    [.866,.041,.046],[.931,.044,.048],[1.01,.033,.038]],0,8)
  ring(15,[[-.49,.018,.026],[-.41,.037,.044],[.13,.041,.046],
    [.49,.023,.038],[.54,.011,.018]],0,8)
  ring(16,[[-.032,.74,.76],[.012,1,1],[.944,1,1],[1,.82,.86],[1.015,.01,.02]],0,8)
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('region',new T.Float32BufferAttribute(type,2))
  g.setIndex(ix)
  g.computeVertexNormals()
  return g
}

export function seatedNeighbours(scene,u,grid){
  const geom=shapes(),rows=new Float32Array(limit*stride)
  const data=new T.InstancedInterleavedBuffer(rows,stride,1).setUsage(T.DynamicDrawUsage)
  for(const [i,name] of ['seatAt','measure','dress','lightAt'].entries()){
    geom.setAttribute(name,new T.InterleavedBufferAttribute(data,4,4*i))
  }
  const mat=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,
    vertexShader:`
      attribute vec4 seatAt,measure,dress,lightAt;
      ${standPattern}
      attribute vec2 region;
      uniform float t,house,houseUp,level;
      uniform vec3 bowlTint,tone2;
      uniform vec4 houseSeats;
      varying vec3 shade;
      ${fanMotion}
      void main(){
        vec3 origin=seatAt.xyz;
        float h=measure.x,seed=measure.z,standing=measure.w,k=region.x;
        float dist=distance(origin+vec3(0.,h*.7,0.),cameraPosition);
        if(dist>${reach}.||dist<.74||((k==7.||k==8.||k==11.)&&region.y==dress.w)
           ||(k==3.&&seed<.57)||(k==6.&&seed>.41)||(k==11.&&seed<.68)||(k>12.&&dress.w==0.)){
          gl_Position=vec4(2.,2.,2.,1.);return;
        }
        float a=seatAt.w;
        float beat=sin(1.47*t+seed*29.);
        float yaw=.11*beat+.077*cos(2.71*t+seed*79.);
        vec3 p=position,n=normal;
        vec3 cloth=dress.rgb;
        float warm=fract(12.2*seed);
        vec3 skin=mix(vec3(.222,.119,.076),vec3(.53,.351,.27),warm);
        vec3 hair=mix(vec3(.015,.011,.02),vec3(.158,.081,.048),pow(fract(7.27*seed),4.));
        if(k<4.){
          if(k>1.5){
            float front=smoothstep(-.03,.096,-p.z);
            p.y+=.081*front*(1.-smoothstep(-.07,.09,position.y));
            if(k==3.){p.y*=.66+.53*seed;p.x+=.029*beat;}
          }
          cloth=k<1.5?skin:hair;
          float c=cos(yaw),s=sin(yaw);
          p.xz=mat2(c,-s,s,c)*p.xz;
          n.xz=mat2(c,-s,s,c)*n.xz;
        }
        if(k<9.||k==11.){
          if(k>=4.){
            p.x*=measure.y/.47;
            p.z*=.94+.13*seed;
            if(k==5.||k==6.)cloth*=1.38;
            if(k==8.)cloth=skin;
            if(k==11.)cloth=vec3(.16,.16,.18);
            p.y*=mix((h-.48)/.84,.97,standing);
          }
          p.y+=h;
          p.x+=.025*beat*smoothstep(.52,h,p.y);
          p.z+=.033*sin(seed*63.+.86*t)*smoothstep(.61,h,p.y);
        }else if(k<11.){
          float sit=1.-standing;
          float shin=1.-smoothstep(.5,.79,p.y);
          p.y*=mix(.97,(h-.734)/.83,standing);
          p.y-=.216*sit*smoothstep(.46,.86,p.y);
          p.z-=sit*.187*shin;
          cloth=k<10.?vec3(.023,.021,.033)+cloth*.2:vec3(.033+.08*seed);
        }else if(k==12.)cloth=vec3(.028,.031,.059);
        mat2 turn=mat2(cos(a),-sin(a),sin(a),cos(a));
        vec3 pos;
        if(k<=12.){
          p.xz=turn*p.xz;n.xz=turn*n.xz;
          pos=origin+p;
        }else{
          vec3 across=vec3(cos(a),0.,-sin(a)),front=vec3(-sin(a),0.,-cos(a));
          vec3 root=origin+across*(measure.y*.4*dress.w+.019*beat)+vec3(0.,h-.268,0.);
          float phone=step(.78,lightAt.w);
          vec3 wave=sway(lightAt.xyz,lightAt.w,t);
          vec3 axis=normalize(vec3(0.,1.,0.)+2.*wave);
          vec3 top=lightAt.xyz+wave,hand=top-axis*mix(.24,.07,phone);
          vec3 span=hand-root;
          vec3 pole=front+across*(.63*dress.w)-vec3(0.,1.04,0.);
          pole=normalize(pole-span*dot(pole,span)/max(.0001,dot(span,span)));
          vec3 elbow=root+span*.51+pole*sqrt(max(.001,.099-.25*dot(span,span)));
          vec3 dir=k==13.?elbow-root:k==14.?hand-elbow:k==15.?axis*.099:top+axis*mix(.022,.065,phone)-hand;
          vec3 start=k==13.?root:k==14.?elbow:hand;
          vec3 back=normalize(cross(across,dir)),right=normalize(cross(dir,back));
          if(k==15.)cloth=skin;
          if(k==16.){
            p.xz*=mix(vec2(.017),vec2(.048,.008),phone);
            float band=localEcho(lightAt.xyz,lightAt.w)*(1.-phone);
            vec3 lamp=blockLamp(lightAt.xyz,mix(bowlTint,houseDye,band*.92),phone);
            lamp=mix(lamp,vec3(.66,.81,1.)*(.048+.91*step(0.,position.z)),phone);
            float gain=(.61+.57*lightAt.w)*(1.+1.21*band),size=1.;
            if(phone<.5)lightSeats(lightAt.xyz,.65,lamp,gain,size);
            shade=vec3(.017)+lamp*gain*house*(1.-.84*houseUp);
          }
          pos=start+p.y*dir+right*p.x+back*p.z;
          n=normalize(n.x*right+n.z*back+n.y*normalize(dir));
          if(k==16.){gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);return;}
        }
        float tier=localEcho(origin,seed);
        vec3 light=mix(bowlTint,houseDye,tier);
        float front=max(0.,dot(n,normalize(vec3(-origin.x,23.,-origin.z))));
        float rim=pow(max(0.,1.-abs(dot(n,normalize(cameraPosition-pos)))),3.);
        vec3 spill=light*(.07+.34*front+.43*rim+.13*tier)*house;
        shade=cloth*(.111+.154*max(0.,n.y)+spill*.74+.46*houseUp)
          +light*(.006+.021*front+.024*rim+.027*tier)*house
          +tone2*.012*level*rim+houseSeats.xyz*houseSeats.w*.01*house;
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,
    fragmentShader:`varying vec3 shade;
      void main(){gl_FragColor=vec4(shade,1.);}`})
  const mesh=new T.Mesh(geom,mat)
  mesh.layers.set(1)
  mesh.frustumCulled=false
  mesh.name='看台 · 邻座'
  scene.add(mesh)
  const last=new T.Vector3(1e5,1e5,1e5)
  return eye=>{
    if(last.distanceToSquared(eye)>.36){
      last.copy(eye)
      geom.instanceCount=grid.collect(eye,rows)
      mesh.visible=geom.instanceCount>0
      data.needsUpdate=mesh.visible
    }
    return geom.instanceCount
  }
}
