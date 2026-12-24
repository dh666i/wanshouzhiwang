import * as T from './lib/three.module.min.js'
import {airUniforms} from './weather-light.js'
import {deck} from './layout.js'

// 白雪: each ember belongs to one parcel of air. Change the signed
// vertical velocity at a slightly different instant for every parcel.
// Keeping the integral continuous prevents an emitter reset at 255.83.
export function whiteAsh(u){
  const g=new T.BufferGeometry(),n=52700
  const xyz=new Float32Array(3*n),grain=new Float32Array(4*n)
  let state=49358
  const random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)
  for(let i=0;i<n;i++){
    const a=random()*Math.PI*2
    const d=random(),f=i%3===0?Math.sqrt(d):.31+.82*d
    xyz.set([115*f*Math.sin(a),random(),85*f*Math.cos(a)],3*i)
    grain.set([random(),random(),random(),random()],4*i)
  }
  g.setAttribute('position',new T.BufferAttribute(xyz,3))
  g.setAttribute('grain',new T.BufferAttribute(grain,4))
  const m=new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      ${airUniforms}
      uniform float pixel;
      attribute vec4 grain;
      varying vec3 colour;
      varying vec2 shape;
      void main(){
        vec2 base=position.xz;
        float s=air.y;
        float r=length(base/vec2(94.,64.));
        float pass=airWave.x-1.7*r;
        float beat=airWave.y*exp(-7.*pass*pass);
        float t=s-(255.83+1.24*r+.42*grain.z);
        float p=clamp(t/1.15,0.,1.);
        float change=p*p*(3.-2.*p);
        float time=t-1.53*(1.15*p*p*p*(1.-.5*p)+max(0.,t-1.15));
        float seed=grain.x*6.2831853;
        float rate=2.73+2.21*grain.y;
        float tilt=seed+time*.64;
        float surge=3.*sin(time*.31+base.y*.15)+.42*sin(tilt);
        vec2 pos=base+vec2(surge,2.3*cos(time*.41+seed))*(.37+.63*air.z);
        float floorY=3.9+max(0.,r-1.)*34.;
        float ceiling=mix(28.,43.,smoothstep(.38,.71,r));
        float height=ceiling-floorY;
        float h=mod(position.y*height+time*rate,height);
        float band=smoothstep(0.,1.2,h)*(1.-smoothstep(height-3.,height,h));
        float sparkle=.5+.5*cos(tilt*2.15+seed);
        float flutter=pow(sparkle,7.);
        float plane=air.x*(.41+.29*air.z+.3*change);
        float cover=smoothstep(.83*grain.w,.83*grain.w+.17,plane);
        float billow=.5+.5*sin(tilt+pos.x*.16+pos.y*.18+h*.44);
        vec4 v=viewMatrix*vec4(pos.x,h+floorY,pos.y,1.);
        gl_Position=projectionMatrix*v;
        float ppm=.5*pixel*projectionMatrix[1][1]/max(1.,-v.z);
        float size=ppm*(.092+.078*grain.z+.12*flutter+.043*beat+.044*change);
        gl_PointSize=clamp(size,1.53,26.);
        vec3 ember=mix(vec3(1.,.031,.008),vec3(1.12,.48,.048),.19+.76*flutter);
        vec3 white=mix(vec3(.26,.61,1.),vec3(.97,1.,1.),.23+.59*sparkle);
        float glow=(.41+.73*billow+.46*beat+.61*flutter)*smoothstep(.21,1.9,size);
        float fade=smoothstep(1.,5.,-v.z)*(1.-smoothstep(95.,182.,-v.z));
        colour=mix(ember,white,change)*band*fade*cover*glow;
        shape=vec2(mix(.38,.81,change),tilt);
      }
    `,
    fragmentShader:`
      varying vec3 colour;
      varying vec2 shape;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        p.x-=p.y*.24*sin(shape.y);
        p.x/=shape.x;
        float r=dot(p,p);
        gl_FragColor=vec4(colour*(exp(-4.2*r)+.12*exp(-2.*r))*(1.-smoothstep(.67,1.,r)),1.);
      }
    `
  })
  const ash=new T.Points(g,m)
  ash.layers.set(1)
  ash.frustumCulled=false
  ash.renderOrder=5
  ash.name='念 · 烈火化雪'
  return ash
}

// Paired 40- and 24-tooth gears. Use a single instanced mesh for the
// four wheels, counter-rotate at equal tangential speed. Tooth pitch
// is fixed, the bearing moves on a rail as the assemblies engage.
function wheelGeometry(){
  const g=new T.InstancedBufferGeometry()
  const pos=[],uv=[],tri=[]
  const tau=2*Math.PI
  const point=(a,r,z,s,t)=>{pos.push(a,r,z);uv.push(s,t)}
  const quad=(a,b,c,d)=>tri.push(a,b,c,a,c,d)
  // Tapered teeth with rolled outer bevel and recessed annular web.
  const cross=[[.51,-.37],[.53,-.49],[.61,-.49],[.63,-.36],[.82,-.36],
    [.84,-.45],[.9,-.45],[1,-.33],[1,.33],[.9,.45],[.84,.45],[.82,.36],[.63,.36],[.61,.49],[.53,.49],[.51,.37]]
  const flank=[0,0,0,.5,1,1,1,1,1,.5,0,0,0]
  const steps=flank.length-1
  for(let j=0;j<=steps;j++){
    const tip=flank[j]
    for(const [i,[r,z]] of cross.entries()){
      point(j/steps*tau,r+(r===1?tip*.09:0),z,j/steps,i)
      const k=pos.length/3-1
      if(j){
        const h=cross.length,l=i===0?k+h-1:k-1
        quad(k-h,l-h,l,k)
      }
    }
  }
  const bearing=[]
  for(const side of [-1,1])for(const n of [40,24])for(let i=0;i<n;i++)
    bearing.push(side,n,i,i%4===0?1:0)
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('bearing',new T.InstancedBufferAttribute(new Float32Array(bearing),4))
  g.setIndex(tri)
  g.instanceCount=bearing.length/4
  return g
}
// The spokes, teeth and sparks all use the same four bearing centres.
// z is shared by both wheels. Each tooth tip reaches .151 past pitch.
const pitch=.116,meshDistance=(40+24)*pitch
const centres=`uniform vec4 drive,driven;`
function welding(u){
  const g=new T.BufferGeometry(),n=1650
  const points=new Float32Array(n*3)
  let seed=54321
  for(let i=0;i<n*3;i++){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    points[i]=seed/4294967296
  }
  g.setAttribute('position',new T.BufferAttribute(points,3))
  const m=new T.ShaderMaterial({uniforms:u,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      ${airUniforms}
      ${centres}
      uniform float media,pixel;
      varying vec3 fire;
      void main(){
        float side=position.y<.5?1.:-1.;
        float age=fract(position.x+media*1.19);
        float spread=fract(2.*position.y)-.5;
        float kick=airWave.y*exp(-3.7*max(0.,airWave.x-.47*age));
        float force=airWave.z;
        float heat=(1.-smoothstep(0.,.3,driven.x-drive.x-${meshDistance}))*(.27+.5*force+.48*kick);
        float speed=1.5+position.z*4.;
        vec3 p=drive.xyz+vec3(${40*pitch},0.,.53);
        p.x*=side;
        p+=vec3(1.54*spread,1.,.59+.32*sin(position.y*50.))*age*speed;
        p.y-=7.3*age*age;
        vec4 mv=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(pixel*projectionMatrix[1][1]*(.024+.032*position.z)/max(1.,-mv.z),1.57,9.);
        fire=mix(vec3(1.,.083,.007),vec3(1.3,.89,.31),position.z)*heat*(1.-age)*smoothstep(3.67,4.19,p.y);
      }
    `,
    fragmentShader:`
      varying vec3 fire;
      void main(){
        vec2 p=(gl_PointCoord*2.-1.)*vec2(1.37,1.);
        gl_FragColor=vec4(fire*exp(-4.6*dot(p,p)),1.);
      }
    `
  })
  return new T.Points(g,m)
}

export function foundry(u){
  const drive=new T.Vector4(),driven=new T.Vector4()
  const axes={...u,drive:{value:drive},driven:{value:driven}}
  const mat=new T.ShaderMaterial({
    uniforms:axes,side:T.DoubleSide,transparent:true,forceSinglePass:true,depthWrite:false,
    vertexShader:`
      ${airUniforms}
      ${centres}
      attribute vec4 bearing;
      varying vec3 cell,world;
      varying float flash,alpha;
      const float tau=6.2831853;
      void main(){
        float side=bearing.x,n=bearing.y,index=bearing.z;
        float small=1.-step(32.,n);
        vec4 hub=mix(drive,driven,small);
        float pitch=${pitch}*n;
        float phase=hub.w*side;
        float turn=(index*tau+position.x)/n+phase;
        float r=position.y;
        float tooth=max(0.,r-1.)/.09;
        float radius=min(1.,r)*(pitch-.165)+tooth*.316;
        vec3 q=vec3(radius*cos(turn),radius*sin(turn),position.z);
        world=q+vec3(side*hub.x,hub.yz);
        float front=airWave.x-.74*small-.05*index/n;
        flash=airWave.y*exp(-abs(front)*5.);
        cell=vec3(uv.x,r,bearing.w);
        alpha=air.x*smoothstep(${deck.y},4.08,world.y)*smoothstep(2.,6.,distance(cameraPosition,world));
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }
    `,
    fragmentShader:`
      ${airUniforms}
      varying vec3 cell,world;
      varying float flash,alpha;
      void main(){
        vec3 normal=normalize(cross(dFdx(world),dFdy(world)));
        vec3 eye=normalize(cameraPosition-world);
        vec3 light=normalize(vec3(.48,.38,.67));
        float chrome=pow(abs(dot(normal,normalize(eye+light))),22.);
        float r=cell.y;
        float edge=pow(1.-abs(dot(normal,eye)),2.);
        float glow=exp(-abs(r-.615)*114.)+.59*exp(-abs(r-.855)*137.);
        float mark=1.-smoothstep(.16,.22,abs(cell.x-.5));
        float led=mark*cell.z*smoothstep(.68,.71,r)*(1.-smoothstep(.78,.81,r));
        float line=max(0.,sin(18.3*r-.55*air.y));
        vec3 steel=mix(vec3(.014,.012,.018),vec3(.19,.091,.062),.48*line+.42*edge);
        vec2 bolt=vec2((cell.x-.5)*.16,r-.735);
        float head=1.-smoothstep(.021,.028,length(bolt));
        float slot=step(.004,abs(bolt.x-bolt.y*.56));
        steel+=vec3(.21,.15,.11)*head*slot*(1.-cell.z);
        steel*=.58+.42*step(.1,cell.x);
        vec3 copper=mix(airLow,airHigh,clamp(flash+.42*airWave.z+.19*line,0.,1.));
        vec3 tint=steel*(.44+.56*abs(dot(normal,light)))+vec3(.19,.13,.12)*chrome;
        tint+=copper*(glow+.81*led)*(.74+.72*flash+air.z);
        tint+=airLow*step(1.,r)*(.69+.64*airWave.z)*(.54+flash);
        gl_FragColor=vec4(tint,alpha);
      }
    `
  })
  const engine=new T.Group()
  engine.name='造物 · 炽热齿轮'
  const gears=new T.Mesh(wheelGeometry(),mat)
  gears.frustumCulled=false
  const metal=new T.MeshStandardMaterial({color:0x63372e,metalness:.64,roughness:.39,
    transparent:true,emissive:0x27100a})
  const axle=new T.CylinderGeometry(.64,.64,2.3,24)
  const strut=new T.BoxGeometry(1,1,1)
  const hubs=[]
  for(const side of [-1,1])for(const small of [0,1]){
    const hub=new T.Group(),bearing=new T.Mesh(axle,metal),foot=new T.Mesh(strut,metal)
    bearing.rotation.x=Math.PI/2
    hub.add(bearing)
    for(let i=0;i<6;i++){
      const spoke=new T.Mesh(strut,metal),a=i*Math.PI/3
      const r=small?1.14:1.96
      spoke.position.set(.77*r*Math.cos(a),.77*r*Math.sin(a),-.09)
      spoke.rotation.z=a
      spoke.scale.set(1.14*r,.3,.33)
      hub.add(spoke)
    }
    engine.add(hub,foot)
    hubs.push({hub,foot,small,side})
  }
  const sparks=welding(axes)
  engine.add(gears,sparks)
  engine.traverse(x=>{x.layers.set(1);x.renderOrder=x===sparks?5:x===gears?4:3})
  engine.userData.pose=state=>{
    const {sky,wind,still,time,density}=state
    metal.opacity=density
    const gap=(1-wind)*(7.3-2.4*still)
    drive.set(11.63+2.63*(1-wind)-1.01*still,deck.y+.17+4.7*sky,6.12+1.34*still,time)
    driven.set(drive.x+meshDistance+gap,drive.y+1.13*(1-sky)*(1-wind),drive.z,-time*40/24+Math.PI/24)
    sparks.visible=gap<.3
    for(const {hub,foot,side,small} of hubs){
      const axis=small?driven:drive
      const x=axis.x*side,h=axis.y-deck.y,z=axis.z
      hub.position.set(x,axis.y,z)
      hub.rotation.z=axis.w*side
      foot.position.set(x,deck.y+h*.5,z-.93)
      foot.scale.set(.83,h,.46)
    }
  }
  return engine
}
