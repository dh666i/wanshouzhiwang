import * as T from './lib/three.module.min.js'
import {hitTime} from './pink-diamond.js'

// An aerial extension of the first confetti cue. The second lift is a
// different scene (open parasols and a bow) and has no returning stone.
const smooth=(a,b,s)=>T.MathUtils.smoothstep(s,a,b)
export function prismCue(s){
  if(s<=157.58||s>=177.65)return null
  const rise=smooth(157.58,160.25,s)
  const form=smooth(158.3,162.17,s)
  const split=smooth(168.35,171.85,s)
  const shine=rise*(1-smooth(173.06,177.65,s))
  return {age:s-hitTime,shine,form,split,lock:form*(1-split)}
}

// Lift only untouched wide lenses. The closest edge of the belt, not
// the top centre, limits the sight line from the lower seats.
export function prismWeight(s){
  return smooth(156.37,161.44,s)*(1-smooth(169.65,177.65,s))
}
export function prismFrame(theta,r,h,aimY,fov,weight){
  if(weight<=0||r<55)return {aimY,fov}
  const blend=smooth(55,68,r)*weight
  const top=Math.max(Math.atan2(110-h,r-52),Math.atan2(125-h,r-38))+.072
  const lip=Math.min(46.5/Math.max(.01,Math.abs(Math.sin(theta))),
    26.5/Math.max(.01,Math.abs(Math.cos(theta))))
  const low=Math.atan2(3.62-h,r-lip)-.053
  const base=Math.atan2(aimY-h,r)
  const half=Math.max(fov*Math.PI/360,Math.min(.904,(top-low)/2))
  const mid=Math.max(top-half,Math.min(base,low+half))
  return {aimY:h+r*Math.tan(base+blend*(mid-base)),fov:fov+blend*(half*360/Math.PI-fov)}
}

// Project onto a brilliant cut, once. The eight crown stars and their
// adjoining kites share corners. Densities on edges follow their lengths
// so that the narrow facets at the waist do not make a white belt.
function jewels(){
  const g=new T.InstancedBufferGeometry()
  g.setIndex([0,1,2,2,3,0])
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  const nodes=[],tri=[],lines=new Set()
  const point=(x,y,z)=>nodes.push(new T.Vector3(x,y,z))-1
  const tip=point(0,-43,0),pole=point(0,20,0)
  function ring(n,r,y,offset=0){
    const at=nodes.length
    for(let j=0;j<n;j++){
      const a=(j+offset)*Math.PI*2/n
      point(Math.sin(a)*r,y,Math.cos(a)*r)
    }
    return i=>at+(i+n)%n
  }
  const table=ring(8,26,20),star=ring(8,37,13,.5)
  const belt=ring(16,51,0),lower=ring(8,34,-12,.5)
  const edge=(a,b)=>lines.add(Math.min(a,b)*100+Math.max(a,b))
  function face(a,b,c,ab=true,bc=true,ca=true){
    tri.push([a,b,c])
    if(ab)edge(a,b)
    if(bc)edge(b,c)
    if(ca)edge(c,a)
  }
  for(let i=0;i<8;i++){
    const v=table(i),w=table(i+1),s=star(i),l=lower(i)
    const a=belt(2*i),b=belt(2*i+1),c=belt(2*i+2)
    face(pole,v,w,false,true,false)
    face(v,s,w)
    face(v,a,s,true,true,false)
    face(w,s,c,false,true,true)
    face(s,a,b)
    face(s,b,c)
    face(a,l,b)
    face(b,l,c)
    face(tip,l,a,true,true,false)
    face(tip,c,l,false,true,true)
  }
  const dest=[],lobe=[],noise=[]
  let seed=78093
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const pos=new T.Vector3(),normal=new T.Vector3(),up=new T.Vector3(0,1,0)
  function add(n,strength){
    dest.push(pos.x,pos.y,pos.z,strength)
    lobe.push(n.x,n.y,n.z)
    noise.push(rand(),rand(),rand(),rand())
  }
  for(const [index,v] of nodes.entries()){
    if(index===pole)continue
    pos.copy(v)
    add(up,3)
  }
  for(const key of lines){
    const a=nodes[Math.floor(key/100)],b=nodes[key%100]
    const count=Math.ceil(a.distanceTo(b)*1.39)
    for(let j=1;j<count;j++){
      pos.lerpVectors(a,b,(j+.26*(rand()-.5))/count)
      add(up,1)
    }
  }
  const t=new T.Triangle()
  for(const [i,j,k] of tri){
    t.set(nodes[i],nodes[j],nodes[k])
    t.getNormal(normal)
    if(normal.dot(nodes[i])<0)normal.negate()
    const count=Math.ceil(t.getArea()*.41)
    for(let a=0;a<count;a++){
      const v=Math.sqrt(rand()),w=rand()
      pos.copy(nodes[i]).multiplyScalar(1-v)
        .addScaledVector(nodes[j],v*w).addScaledVector(nodes[k],v*(1-w))
      add(normal,0)
    }
  }
  for(const [name,array,width] of [['stone',dest,4],['facet',lobe,3],['seed',noise,4]]){
    g.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(array),width))
  }
  g.instanceCount=dest.length/4
  return g
}

export function prismLights(u){
  return u.prism??={value:new T.Vector4(0,0,0,0)}
}

// Share the same clock and azimuth with the specular streaks on the pool
// and the running lights along the facade. No dependence on frame count.
export const prismTurn='float stoneAngle(float t){return .154*t+.23*sin(.63*t);}'
const vertex=`
  attribute vec4 stone,seed;
  attribute vec3 facet;
  uniform float pixel;
  uniform vec4 prism;
  uniform vec2 phase;
  centroid varying vec2 uvSpark;
  centroid varying vec4 tint;
  ${prismTurn}
  mat2 turn(float t){return mat2(cos(t),-sin(t),sin(t),cos(t));}
  void main(){
    gl_Position=vec4(2.,2.,2.,1.);
    float t=prism.x,hit=prism.w;
    float knot=step(2.,stone.w),edge=step(.5,stone.w);
    float az=atan(stone.x+.0001,stone.z)+stoneAngle(t);
    float gather=smoothstep(.28*seed.x,.68+.32*seed.y,phase.x);
    float fracture=smoothstep(.34*seed.z,.63+.37*seed.x,phase.y);
    float focus=gather*(1.-fracture);
    vec3 p=stone.xyz,n=facet;
    float yaw=stoneAngle(t);
    float pitch=.13*cos(.74*t),roll=.094*sin(.48*t);
    p.xz=turn(yaw)*p.xz;n.xz=turn(yaw)*n.xz;
    p.xy=turn(roll)*p.xy;n.xy=turn(roll)*n.xy;
    p.yz=turn(pitch)*p.yz;n.yz=turn(pitch)*n.yz;
    p.y+=98.+2.5*sin(1.06*t);
    // Pull light up from inside the open rim. Clear both the top of the
    // hanging screen and the truss before the stars turn towards the centre.
    float loose=6.2831853*seed.z;
    float a=az+(1.-gather)*(.85*t+loose);
    vec3 start=vec3(78.*sin(a),39.+19.*seed.x,49.*cos(a));
    p=mix(start,p,gather);
    p.y+=gather*(1.-gather)*(89.+107.*seed.w);
    // As the facets open, each segment first travels as a sheet and
    // only then breaks up into individual falling embers over the stands.
    float outward=az+.34*fracture*sin(loose+1.3*t);
    float d=max(0.,t-12.59);
    float scatter=fracture*fracture;
    vec3 shed=vec3((117.+72.*seed.w)*sin(outward),
      101.+30.*seed.y+22.*seed.z,(84.+66.*seed.w)*cos(outward));
    p=mix(p,shed,fracture);
    p.y+=fracture*(1.-fracture)*(42.+33.*seed.x)-scatter*d*d*(.52+.84*seed.z);
    p.y+=1.67*scatter*sin(loose+2.53*t);
    float alpha=prism.y*smoothstep(50.,64.,p.y+18.*(1.-gather));
    float range=distance(cameraPosition,p);
    alpha*=smoothstep(9.,47.,range)*(1.-smoothstep(434.,723.,range));
    vec4 eye=viewMatrix*vec4(p,1.);
    if(alpha<=.001||eye.z>=-.12)return;
    // Suppress foreground glints on an overhead view of the red sign.
    if(cameraPosition.y>53.){
      vec3 sight=p-cameraPosition;
      vec3 aim=vec3(0.,34.,0.)-cameraPosition;
      float k=dot(sight,aim)/dot(sight,sight);
      alpha*=1.-smoothstep(.99,1.28,k)*
        (1.-smoothstep(.75,1.28,length((aim-k*sight)/vec3(43.,19.,27.))));
    }
    float w=.5+.5*sin(78.*seed.w+t*(3.+3.*seed.z));
    vec3 toEye=normalize(cameraPosition-p);
    vec3 key=normalize(vec3(sin(1.37*t),.4,cos(1.37*t)));
    float lit=.5+.5*dot(n,key);
    float glint=pow(max(0.,dot(reflect(-key,n),toEye)),12.);
    float reveal=smoothstep(-.15,.3,dot(n,toEye));
    float band=pow(.5+.5*cos(.071*stone.y+4.*az-3.1*t),8.);
    float spec=(.42*glint+.58*band)*focus;
    float sparkle=pow(w,9.)*(.23+.77*seed.y);
    float light=mix(.32+.68*sparkle,
      mix((.08+.32*lit+spec*1.7)*(.08+.92*reveal),.55+.46*band+.71*knot,edge),focus);
    light*=.59+.59*w+.46*hit+.63*sparkle;
    vec3 col=mix(vec3(1.,.001,.043),vec3(1.,.018,.35),seed.y);
    float white=clamp(.13*seed.x+spec+.11*focus*edge+.31*knot+.26*sparkle,0.,.96);
    col=mix(col,vec3(1.,.85,.92),white*white);
    float pixelUnit=-eye.z/(.5*pixel*projectionMatrix[1][1]);
    float size=(.74+.42*seed.w+.5*edge+.55*spec)*(1.+1.63*knot);
    size*=mix(.23,1.,smoothstep(12.,79.,range));
    float radius=max(size,(2.02+.43*edge+1.29*knot)*pixelUnit);
    eye.xy+=position.xy*radius;
    gl_Position=projectionMatrix*eye;
    uvSpark=position.xy;
    tint=vec4(col*light*alpha*mix(.19,1.,size/radius),knot+.32*spec);
  }`
const fragment=`
  centroid varying vec2 uvSpark;
  centroid varying vec4 tint;
  void main(){
    vec2 p=abs(uvSpark);
    float r=dot(p,p);
    float glow=2.8*exp(-28.*r)+.29*exp(-5.3*r);
    float star=exp(-42.*min(p.x,p.y))*exp(-1.9*r)*tint.w;
    gl_FragColor=vec4(tint.rgb*(glow+2.8*star)*(1.-smoothstep(.57,1.,r)),1.);
  }`
export function skyPrism(u){
  const uniforms={pixel:u.pixel,prism:prismLights(u),phase:{value:new T.Vector2()}}
  const jewelsMesh=new T.Mesh(jewels(),new T.ShaderMaterial({
    uniforms,vertexShader:vertex,fragmentShader:fragment,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending
  }))
  jewelsMesh.name='粉钻 · 穹顶结晶'
  jewelsMesh.layers.set(1)
  jewelsMesh.renderOrder=8
  jewelsMesh.frustumCulled=false
  return jewelsMesh
}
