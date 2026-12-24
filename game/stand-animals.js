import * as T from './lib/three.module.min.js'
import {corners} from './promenade.js'
import {houseUniforms} from './house-light.js'

// Original meshes. Local +Z faces the arena. Profiles were fitted visually to
// the touring fabric sculptures, not to an assumed common cuboid or a billboard.
const pi=Math.PI,tau=2*pi,{sin,cos}=Math,signs=[-1,1]
const v=(...a)=>new T.Vector3(...a)
function sculpt(){
  const positions=[],colours=[],indices=[],textures=[]
  const tint=new T.Color()
  let surface=0
  function point(x,y,z,k=1){
    positions.push(x,y,z)
    colours.push(tint.r*k,tint.g*k,tint.b*k)
    textures.push(surface)
  }
  function stitch(offset,n,rows){
    for(let i=0;i<rows;i++)for(let j=0;j<n;j++){
      const a=offset+i*n+j,b=offset+i*n+(j+1)%n
      indices.push(a,b,a+n,b,b+n,a+n)
    }
  }
  // A continuous section swept over a spine. Transport the cross axis
  // between stations so the trunk can curl through more than 180 degrees.
  function loft(col,rows,n=14,axis=[1,0,0],grain=0){
    const base=positions.length/3,along=v(...axis),up=v(),t=v(),p=v(),q=v()
    tint.set(col)
    for(let i=0;i<rows.length;i++){
      const [x,y,z,w,h=w,k=1]=rows[i]
      t.fromArray(rows[Math.min(rows.length-1,i+1)]).sub(p.fromArray(rows[Math.max(0,i-1)])).normalize()
      up.crossVectors(t,along).normalize()
      along.crossVectors(up,t).normalize()
      for(let j=0;j<n;j++){
        const a=tau*j/n,r=1+grain*(.58*sin(a*5+i*.63)+.42*sin(a*9-i*.89))
        q.set(x,y,z).addScaledVector(along,r*w*cos(a)).addScaledVector(up,r*h*sin(a))
        point(q.x,q.y,q.z,k*(1+grain*sin(a*7+i)))
      }
    }
    stitch(base,n,rows.length-1)
    const end=base+n*(rows.length-1)
    for(let j=1;j<n-1;j++)indices.push(base,base+j+1,base+j,end,end+j,end+j+1)
  }
  function bulb(col,x,y,z,w,h,d,tilt=0,yaw=0,roll=0,n=12){
    const base=positions.length/3,steps=Math.max(5,n/2|0),p=v()
    const rot=new T.Euler(tilt,yaw,roll,'YXZ')
    tint.set(col)
    for(let i=0;i<=steps;i++){
      const b=pi*(i/steps-.5),r=cos(b)
      for(let j=0;j<n;j++){
        const a=j*tau/n
        p.set(w*r*cos(a),h*sin(b),-d*r*sin(a)).applyEuler(rot)
        point(x+p.x,y+p.y,z+p.z,.94+.06*sin(b))
      }
    }
    stitch(base,n,steps)
  }
  // Bake the pose into one mesh before normals are computed. Keep one
  // draw per sculpture, even with the layered mane and individual feathers.
  function station(){return positions.length}
  function shape(start,transform){
    for(let i=start;i<positions.length;i+=3){
      const [x,y,z]=transform(positions[i],positions[i+1],positions[i+2])
      positions[i]=x;positions[i+1]=y;positions[i+2]=z
    }
  }
  function finish(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colours,3))
    g.setAttribute('finish',new T.Float32BufferAttribute(textures,1))
    g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere()
    return g
  }
  return {bulb,loft,shape,station,finish,texture(i){surface=i}}
}

function rock(m,w,d,y){
  m.texture(1)
  m.loft(0x99715c,[[0,-.03,0,w*.95,d*.95,.44],[0,.19,0,w,d,.73],
    [0,y*.67,0,w*.88,d*.94],[0,y-.08,0,w*.79,d*.81,1.17],[0,y,0,w*.6,d*.6,1.28]],32,[1,0,0],.082)
  m.loft(0xaa846f,[[0,.04,0,w*.98,d*.98],[0,.15,0,w*1.015,d*1.01],[0,.27,0,w*.99,d*.98]],32,[1,0,0],.045)
  m.texture(0)
}
function eye(m,s,x,y,z,r){
  m.bulb(0x301d16,s*x,y,z,r*1.32,r,r,.13,s*.47)
  m.bulb(0xc7792c,s*(x+.2*r),y,z+r*.41,r*.94,r*.82,r*.81)
  m.bulb(0x100e0e,s*(x+.24*r),y,z+r*.88,r*.59,r*.68,r*.56)
  m.bulb(0xfff7e4,s*(x+.28*r),y+r*.3,z+r*1.33,r*.19,r*.17,r*.17,0,0,0,8)
}
function lion(m){
  const {loft,bulb}=m,fur=0xc98a43,cream=0xf2cc92
  rock(m,4.44,6.3,.84)
  m.texture(1)
  loft(0xb98b69,[[0,.68,2.42,4,3.28],[0,1.52,2.44,3.74,3.05],[0,1.78,2.38,3.36,2.81]],28,[1,0,0],.072)
  m.texture(2)
  loft(fur,[[0,4.17,-4.5,.32,.61],[0,4.22,-4,1.59,1.6],[0,4.32,-2.7,2.03,2.01],
    [0,4.5,-.75,1.68,1.84],[0,4.91,1.02,1.89,2.2],[0,5.48,2.24,1.92,2.12],[0,5.89,3.2,1.31,1.43]],26)
  loft(fur,[[0,4.72,-4.01,.32],[.62,3.63,-5,.22],[1.62,2.31,-5.58,.16],[2.4,1.8,-5.97,.15],[3.05,1.86,-6.24,.18],[3.72,2.29,-6.4,.12]])
  bulb(0x673820,3.64,2.29,-6.37,.31,.58,.29,0,0,-.96)
  for(const s of signs){
    for(const front of [false,true]){
      const x=s*1.22,z=front?2.45:-3.14,y=front?1.72:.78
      const bend=front?.16:-.43
      loft(fur,[[x,y+.23,z,.64,.7],[x,y+.91,z,.57,.59],[x,y+1.67,z+bend,.62,.71],
        [x,y+2.47,z-bend,.91,1.11],[x*.95,y+3.27,z-bend,1.03,1.33],[x*.92,y+4.28,z-.22,.65,.74],[x*.83,y+4.64,z-.26,.2,.3]],18)
      bulb(fur,x,y+.38,z+.29,.78,.49,1)
      for(let j=-1;j<=1;j++){
        bulb(0xdfac6d,x+.42*j,y+.29,z+1,.304,.34,.46)
        bulb(cream,x+.42*j,y+.17,z+1.36,.085,.13,.18)
      }
    }
  }
  bulb(0x794223,0,6.32,2.74,2.61,2.94,2.34,-.35,0,0,30)
  bulb(0x64331e,0,5.8,3.72,2.21,2.47,1.61,.22,0,0,24)
  // The mane wraps continuously over the shoulders. Loose locks follow
  // gravity at the cheeks and curl inward under the jaw.
  m.texture(5)
  loft(0x91532a,[[0,6.02,.55,1.36,1.69,.55],[0,6.18,1.35,2.21,2.51,.78],
    [0,6.25,2.65,2.64,3.02],[0,6.31,3.54,2.51,2.96],[0,6.42,4.2,2.17,2.67],
    [0,6.64,4.67,1.83,2.26],[0,6.72,4.94,1.38,1.84]],50,[1,0,0],.04)
  for(let j=0;j<66;j++){
    const a=tau*j/66,b=sin(a),c=cos(a),k=sin(j*7.3)
    const z=3.74+.55*sin(j*2.66),r=2.09+.09*k-.16*(z-3.74)
    const col=[0x7d4523,0xa15b29,0x8d4c24,0x9a5829,0x79431f][j%5]
    loft(col,[[r*c,6.68+(r+.24)*b,z,.22,.19],[(r+.24)*c,6.39+(r+.36)*b,z+.16,.27,.26],
      [(r+.27)*c,6.09+(r+.31)*b,z+.35,.226,.17,.89],[(r+.17)*c+.13*b,5.56+(r+.15)*b+.15*k,z+.31,.14,.145,.76],
      [(r-.05)*c+.16*b,5.18+r*b+.24*k,z+.23,.021,.04,.59]],8,[0,0,1])
  }
  m.texture(2)
  const head=m.station()
  bulb(fur,0,7.15,4.08,1.67,1.73,1.45,-.22,0,0,24)
  for(const s of signs){
    bulb(fur,s*1.48,8.02,3.65,.54,.65,.35,0,s*.48,-s*.61)
    bulb(0x4a2819,s*1.56,8.07,3.93,.31,.43,.19,0,s*.47,-s*.61)
    bulb(0x2e160d,s*.83,7.68,5.36,.38,.083,.16,0,s*.42,s*.19)
    bulb(0xb36d30,s*.88,7.92,5.12,.65,.21,.36,0,s*.42,s*.22)
    bulb(cream,s*.54,7.18,5.51,.66,.55,.67)
    for(let i=0;i<4;i++)for(let j=0;j<2;j++)
      bulb(0x6a3720,s*(.38+.18*i),7.07+.175*j+.05*i,6.17-.046*i*i,.038,.036,.04,0,0,0,8)
  }
  bulb(0xd5954e,0,7.61,5.37,.56,.6,.61)
  bulb(0x221213,0,7.47,5.98,.56,.28,.28)
  bulb(0x281319,0,6.32,5.28,1.07,1.08,.56,-.16)
  bulb(0xe8bf85,0,5.36,5.36,.93,.36,.69)
  bulb(0xb95059,0,5.72,5.69,.66,.25,.28)
  for(const s of signs){
    loft(0xffecc7,[[s*.76,6.94,5.89,.17],[s*.73,6.59,5.96,.128],[s*.67,6.2,5.98,.018]])
    loft(0xffecc7,[[s*.63,5.68,5.85,.12],[s*.61,6.05,5.91,.018]])
    for(let j=0;j<3;j++)bulb(0xffebc0,s*(.11+.19*j),6.82,5.92,.115,.15,.13)
  }
  const a=.35
  m.shape(head,(x,y,z)=>[x,6.73+(y-6.73)*cos(a)+(z-4.09)*sin(a),4.19+(z-4.09)*cos(a)-(y-6.73)*sin(a)])
  m.shape(0,(x,y,z)=>[x*1.1,y*.94,z*1.135])
}
function eagle(m){
  const {loft,bulb}=m
  rock(m,4.36,4.27,2.35)
  const coal=0x29222a,quill=0x473b37,ochre=0xd8994b
  m.texture(2)
  for(const s of signs){
    loft(coal,[[s*1.03,2.91,.31,.44],[s*1.09,3.74,.16,.69,.78],[s*.94,4.49,-.15,.84,1.04],[s*.7,5.42,-.43,.63,.88]],18)
    bulb(ochre,s*1.04,2.83,.29,.39,.68,.47)
    for(let j=-1;j<=1;j++){
      loft(ochre,[[s,2.61,.36,.26],[s+.38*j,2.69,1.08,.21],[s+j*.55,2.57,1.65,.17]])
      loft(0x1f1820,[[s+j*.55,2.59,1.57,.18],[s+j*.58,2.53,1.83,.12],[s+j*.59,2.32,1.98,.012]])
    }
    const wing=m.station(),lift=s*.24
    loft(coal,[[s*.7,6.24,0,1.24,1.12],[s*2.44,7.29,-.04,1.58,1.04],[s*5.13,9.15+lift,-.14,1.2,.73],
      [s*7.22,9.71+lift,-.68,.86,.45],[s*8.87,10.34+lift,-1.31,.05,.04]],18,[0,0,1])
    // Hand-shaped primaries and overlapping coverts, with a raised leading edge.
    for(let layer=0;layer<3;layer++){
      const count=16+layer*5
      for(let j=0;j<count;j++){
        const t=j/(count-1),x=1+5.28*t,dy=lift*t
        const y=6.7+3.55*t+dy+.17*sin(6*t),z=.12+.37*layer
        const endX=x+(.65+2.36*t)*(1-.27*layer)
        const endY=y-(2.08-2.17*t+.42*sin(pi*t))*(1-.27*layer)+.28*layer
        const r=.34-.048*layer
        loft([0x302b2a,0x534842,0x3d3434,0x25202a][(j+layer)%4],
          [[s*x,y,z,r*.7,r],[s*(.61*x+.39*endX),.54*y+.46*endY,z-.04,r*.72,r*1.16],
           [s*endX,endY,z-.28-t*.81,r*.43,r*.75],[s*(endX+.12+t*.1),endY-.13+.21*t,z-.5-t*.85,.024,.047]],8,[0,0,1])
      }
    }
    // Lift the primaries and sweep their tips back from the spectator.
    m.shape(wing,(x,y,z)=>{
      const u=Math.max(0,(Math.abs(x)-1)/8.53)
      return [x*(.86-.19*u),y+.71*u*u-.35*sin(pi*u),z-1.65*u*u]
    })
  }
  for(let j=-4;j<=4;j++)bulb(quill,j*.26,4.41,-2.74,.29,.34,2.88,-.51,j*-.057,0,10)
  loft(0x3e3532,[[0,4.41,-1.85,.57],[0,5.45,-.91,1.44,1.55],[0,6.14,0,1.73,1.62],[0,7.18,1.24,1.49,1.46],
    [0,8.32,2.14,1.03,1.15],[0,8.61,2.85,.84,.86],[0,8.52,3.46,.54,.52]],22)
  for(let j=0;j<5;j++)for(let i=-4;i<=4;i++){
    const t=i*.31+.08*(j%2),r=1.08+j*.1
    bulb((j+i)%2?0x605047:quill,r*sin(t),8.21-j*.52,2.17+.86*cos(t)-.34*j,.24,.55,.21,-.45,0,.27*sin(t),8)
  }
  for(const s of signs)eye(m,s,.78,8.79,3.07,.143)
  loft(ochre,[[0,8.61,3.26,.57,.41],[0,8.62,3.88,.48,.34],[0,8.44,4.28,.31,.26],[0,8.12,4.42,.13,.12],[0,7.91,4.33,.017,.022]])
  loft(0xe5bd8a,[[0,8.29,3.28,.54,.2],[0,8.27,3.71,.38,.13],[0,8.29,4.13,.08,.04]])
  m.shape(0,(x,y,z)=>[x,y*.93,z*1.12])
}

function elephant(m){
  const {loft,bulb}=m,hide=0x66646a
  m.texture(3)
  loft(hide,[[0,4.27,-5.89,.79,1.15],[0,4.53,-5.46,1.9,2.25],[0,4.75,-4.17,2.69,2.76],
    [0,4.77,-2.3,2.96,2.86],[0,4.74,-.15,2.87,2.61],[0,4.89,1.4,2.49,2.57],[0,5.4,2.72,1.74,1.98]],26)
  loft(0x534e57,[[0,5.41,-5.69,.17],[-.35,3.9,-6.21,.12],[-.64,2.33,-6.38,.105],[-1.21,1.14,-6.66,.22],[-1.29,.83,-6.76,.05]])
  bulb(hide,0,5.77,3.52,2.12,2.15,2.39,-.18,0,0,26)
  for(const s of signs){
    for(const back of [true,false]){
      const x=s*(back?1.53:1.37),z=back?-3.63:1.39
      const step=s*(back?-.38:.39)
      loft(hide,[[x,.01,z+step,.96,1.08],[x,.49,z+step,1,1.09],[x,1.37,z+step*.73,.81,.87],
        [x,2.75,z+(back?-.4:.16),.99,1.15],[x,3.85,z,1.21,1.68],
        [x,5.4,z,1.05,1.37],[x*.82,6.21,z,.69,1.03]],18)
      bulb(0x0a0910,x,-.005,z+step,1.17,.042,1.29)
      for(let j=-1;j<=1;j++)bulb(0xb9a391,x+j*.51,.24,z+step+1-.14*Math.abs(j),.27,.27,.15,0,j*.43)
    }
    loft(0x77767d,[[s*2.28,2.98,2.79,.25,.13],[s*2.59,3.41,2.94,.93,.23],[s*2.98,4.56,2.89,1.48,.46],
      [s*3.02,5.97,2.82,1.79,.67],[s*2.81,7.06,2.88,1.63,.53],[s*2.47,7.6,2.96,1.06,.38],[s*2.21,7.71,2.96,.42,.21]],24,[1,0,0],.037)
    for(let j=0;j<5;j++)bulb(0x716f77,s*(2.27+j*.37),5.73,3.36-j*.031,.17,1.43-.066*j,.136,.057,0,s*(.13-j*.1))
    eye(m,s,1.45,6.16,5.04,.13)
    bulb(0x77737d,s*1.46,6.43,4.97,.43,.146,.17,0,s*.41,s*.11)
    bulb(hide,s*.86,5.21,5.09,.81,.71,1.19,.18,-s*.33)
    loft(0xffe4be,[[s*1.01,5.12,5.3,.46],[s*1.36,4.91,6.06,.36],[s*1.7,4.87,6.94,.27],[s*1.85,5,7.89,.18],
      [s*1.83,5.23,8.63,.083],[s*1.78,5.49,9.24,.015]],18)
  }
  const trunk=[[0,6.41,4.89,1.06],[0,5.79,5.66,.82],[.04,5.42,6.66,.66],[.1,5.46,7.62,.59],[.18,5.94,8.39,.52],
    [.27,6.61,8.58,.48],[.39,7.14,8.28,.46],[.55,7.3,7.74,.42],[.79,7.16,7.04,.36],[1,7.19,6.55,.33],[1.22,7.5,6.43,.3],[1.4,8.05,6.51,.34]]
  loft(hide,trunk,22)
  bulb(0x25232b,1.41,8.063,6.52,.226,.075,.21,0,0,-.3)
  m.shape(0,(x,y,z)=>[x,y*.982,z*.971])
}
function whale(m){
  const {loft,bulb}=m,back=0x547983,belly=0xe5e5db
  m.texture(4)
  loft(0x183749,[[0,0,0,4.84,6.83],[0,.59,0,4.28,6.43],[0,1.72,0,4.9,6.69],[0,2.1,0,4.55,6.31]],38,[1,0,0],.135)
  for(let j=0;j<40;j++){
    const a=j*tau/40,k=.85+.15*cos(11*a)
    loft(0x295760,[[4.24*sin(a),.08,6.45*cos(a),.28,.32],[4.07*sin(a+.085),.87,6.13*cos(a+.085),.24,.35],
      [4.4*sin(a+.14),1.39,6.4*cos(a+.14),.32,.43],[4.45*sin(a+.18),1.82+.18*k,6.49*cos(a+.18),.36,.31]],9)
  }
  for(let j=0;j<34;j++){
    const a=j*tau/34
    bulb(0xe4f1e9,4.16*sin(a),1.94+.23*cos(j*2.21),5.79*cos(a),1.12,.42+.19*cos(j*2.63),1.14,.11*cos(a),a,.1*sin(j*2.8),10)
  }
  const form=[[-7,2,.47,.31],[-5.9,2.17,1.33,.9],[-3.55,2.63,2.03,1.46],[-1.59,2.87,2.52,1.91],
    [.45,3.44,2.64,2.07],[2.14,4.36,2.53,2.06],[3.59,5.53,2.26,1.79],[4.81,6.91,1.68,1.42],[5.68,8.19,.91,.89],[6.14,8.68,.23,.28]]
  loft(back,form.map(([z,y,w,h])=>[0,y,z,w,h]),30)
  loft(belly,form.slice(2).map(([z,y,w,h],i)=>[0,y-h*(.47-.02*i),z+h*(.15+.05*i),w*.89,h*.61]),28)
  for(let j=-5;j<=5;j++){
    const f=j*.127
    loft(0x92a3a4,form.slice(3).map(([z,y,w,h],i)=>[f*w,y-h*(.97-.033*i-.4*f*f),z+h*(.33+.097*i),.026]),6)
  }
  for(const s of signs){
    loft(0x345662,[[s*1.75,3.57,1.7,.31,1.12],[s*2.76,3.6,1.25,.42,1.22],[s*3.72,3.08,.38,.35,.94],
      [s*4.7,2.63,-.91,.23,.6],[s*5.41,2.03,-2.14,.035,.047]],16,[0,1,0])
    loft(back,[[0,2,-5.84,.22,.84],[s*1.57,2.2,-6.34,.24,.89],[s*3.05,2.63,-6.71,.088,.18]],14,[0,1,0])
    bulb(0x1a2227,s*2.25,5.63,3.79,.13,.12,.18)
    bulb(0xf2f6e7,s*2.36,5.67,3.81,.034,.041,.049)
    loft(0x21373d,[[s*2.04,5.35,4.47,.044],[s*1.64,6.92,5.28,.037],[s*.88,8.12,6,.035],[0,8.65,6.45,.024]],7)
    for(let j=0;j<7;j++)bulb(0x354e55,s*(1.94-.217*j),6.61+.331*j,3.48+.38*j,.096,.07,.093,0,0,0,8)
  }
  loft(back,[[0,3.74,-3.6,.44,.88],[0,4.41,-3.8,.31,.71],[0,5,-4.48,.06,.12]])
  m.shape(0,(x,y,z)=>[x*.964,y*.975,z*.965])
}

const vertexShader=`
  attribute vec3 color;
  attribute float finish;
  varying vec3 paint,norm,pos,world;
  varying float skin;
  void main(){
    paint=color; skin=finish; pos=position;
    world=(modelMatrix*vec4(position,1.)).xyz;
    norm=normalize(mat3(modelMatrix)*normal);
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`
const fragmentShader=houseUniforms+`
  varying vec3 paint,norm,pos,world;
  varying float skin;
  uniform float house,houseUp;
  uniform vec4 beastPower,showBeat;
  uniform float media;
  uniform vec3 bowlTint;
  float noise3(vec3 p){
    p=fract(p*vec3(.1031,.103,.0973));
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
  }
  void main(){
    vec3 N=normalize(norm),V=normalize(cameraPosition-world);
    vec3 forward=normalize(vec3(-world.x,0.,-world.z));
    vec3 side=cross(forward,vec3(0,1,0));
    float key=max(0.,dot(N,normalize(forward+side*.48+vec3(0,.79,0))));
    float up=max(0.,dot(N,normalize(forward-side*.63-vec3(0,1.,0))));
    float edge=pow(1.-clamp(dot(N,V),0.,1.),3.);
    float k=clamp(house,0.,1.2);
    vec3 dye=clamp(bowlTint*.37+houseDye*localEcho(world,.52),vec3(0),vec3(2));
    float grain=noise3(floor(pos*vec3(22.,33.,27.)));
    float fleck=noise3(floor((pos+vec3(0.,.16*sin(pos.x*4.),0.))*vec3(59.,8.,49.)));
    float tex=.93+.14*grain;
    if(skin>.5&&skin<1.5){
      float a=sin(pos.y*6.+pos.x*2.+pos.z+sin(pos.z*2.3+pos.x*3.)+grain*.5);
      tex*=.74+.21*fleck+.25*smoothstep(-1.,-.64,a);
    }else if(skin>1.5&&skin<2.5){
      tex*=.76+.46*noise3(floor((pos+vec3(.1*sin(pos.y*3.),0.,0.))*vec3(42.,5.,45.)));
    }else if(skin>2.5&&skin<3.5)tex*=.93+.074*sin(34.*pos.y+5.*sin(pos.z*2.+pos.x*1.2)+grain)+.11*fleck;
    else if(skin>4.5){
      vec3 strand=pos+vec3(.16*sin(pos.y*1.75+pos.z),0.,.19*sin(pos.x+pos.y*1.35));
      tex*=(.68+.58*noise3(floor(strand*vec3(66.,4.,59.))))*(.59+.55*smoothstep(3.6,7.6,pos.y));
    }else if(skin>3.5)tex*=.83+.24*grain+.17*fleck;
    float nearEye=1.-smoothstep(19.,39.,length(cameraPosition-world));
    vec3 ambient=vec3(.089,.093,.13)+houseUp*vec3(.7,.75,.84);
    vec3 spots=vec3(1.,.78,.49)*(.34+1.7*up+key)+vec3(.24,.27,.38)*key;
    vec3 lit=ambient+spots*(.17+.52*k+.45*nearEye)+dye*(.16+1.2*up+.7*key)*k;
    float glint=pow(max(0.,dot(N,normalize(V+forward+vec3(.15,.85,0.)))),22.);
    vec3 colour=paint*lit*tex+(.013+.074*key)*glint;
    colour+=edge*(.087+.47*k)*(.15+dye)*(.23+max(0.,N.y));
    // Leave headroom in the HDR pass for the actual lighting fixtures.
    colour=colour/(1.+1.92*max(colour.r,max(colour.g,colour.b)));
    // Identify quadrants in world space, animate the pools in sculpt space.
    // The original four sculptures continue sharing a single material.
    int quadrant=world.x<0.?(world.z>0.?0:1):(world.z<0.?2:3);
    float power=beastPower[quadrant];
    if(power>.001){
      vec3 lamp=vec3(1.,.44,.044);
      float lift=smoothstep(.15,.95,power);
      float sculpt=1.-smoothstep(lift*10.-1.,lift*10.+2.,pos.y);
      float streak=pow(max(0.,1.-abs(pos.y-lift*9.)*.44),2.);
      if(quadrant==1){
        lamp=vec3(.64,.83,1.);
        sculpt=1.-smoothstep(lift*8.-1.,lift*8.+1.,abs(pos.x));
        streak=exp(-1.64*abs(abs(pos.x)-lift*7.6));
      }else if(quadrant==2){
        lamp=vec3(1.,.67,.24);
        sculpt=.25+.75*abs(dot(N,side));
        streak=pow(max(0.,dot(N,normalize(forward-.7*side))),4.);
      }else if(quadrant==3){
        float caustic=sin(pos.z*2.4+sin(pos.x*2.3+media)+pos.y*2.84-media*2.);
        streak=pow(1.-abs(caustic),3.);
        lamp=mix(vec3(.02,.21,1.),vec3(.18,.97,1.),streak);
      }
      vec3 fill=paint*(.52+1.6*up+.74*key)*tex+.23*edge;
      colour+=lamp*power*(.25+.75*sculpt)*(fill+.34*streak+edge*(.35+.48*showBeat.x));
    }
    gl_FragColor=vec4(colour,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

export function buildAnimals(scene,u,box,strip){
  const material=new T.ShaderMaterial({uniforms:u,vertexShader,fragmentShader})
  for(const {id,x,z,yaw,name} of corners){
    const m=sculpt()
    ;[lion,eagle,elephant,whale][id](m)
    const statue=new T.Mesh(m.finish(),material)
    const h=11.34
    statue.name=name
    statue.layers.set(1)
    statue.position.set(x,h,z)
    // Aim local +Z at stage centre. The plinth follows the elliptical stand.
    statue.rotation.y=Math.atan2(-x,-z)
    scene.add(statue)
    const at=(a,y,b)=>[x+a*cos(yaw)+b*sin(yaw),y,z-a*sin(yaw)+b*cos(yaw)]
    const w=id===1?8.6:7.45,d=id===1?5.62:7.43
    box(...at(0,h-4.71,0),2*w,9.4,d*2,0x16151a,yaw)
    box(...at(0,h-.13,0),2*w+.4,.24,d*2+.28,0x37343a,yaw)
    for(let i=-3;i<=3;i++){
      const a=i*w/3.6
      box(...at(a,h-4.6,d),.055,8.83,.09,0x2b2a30,yaw)
      box(...at(a,h+.18,d-.41),.52,.36,.41,0x15161d,yaw)
      strip(at(a-.16,h+.36,d-.48),at(a+.16,h+.36,d-.48),.094,.94)
    }
  }
}
