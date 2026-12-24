import * as T from './lib/three.module.min.js'

// Millimetres relative to the centre of the clenched hand. The silver/gold
// wand is fitted to the proportions of the unlit and illuminated photos.
export const handleRadius=16.6
const silver=0,edge=1,amber=2,gold=3,opal=4,graphite=5
const tau=2*Math.PI
const vec=(x,y,z)=>new T.Vector3(x,y,z)

// Closed loops with a moulded lip, rather than a stack of overlapping plates.
// Front and back are built from the same dies. The extruded rim rounds over
// the edge and tapers towards the tip of each wing.
function shell(points,depth,bevel,material,faceMaterial=material){
  const outline=points.map(([x,y])=>new T.Vector2(x,y))
  const shape=new T.Shape(outline)
  const g=new T.ExtrudeGeometry(shape,{
    depth:depth*2,steps:1,bevelSegments:3,bevelThickness:bevel,bevelSize:bevel
  })
  g.translate(0,0,-depth)
  const pos=g.attributes.position
  const kind=new Float32Array(pos.count).fill(material)
  for(let i=0;i<pos.count;i++){
    const x=Math.abs(pos.getX(i)),z=pos.getZ(i)
    pos.setZ(i,z*(1-.51*T.MathUtils.smoothstep(x,24,74)))
  }
  if(faceMaterial!==material){
    const {start,count}=g.groups[0]
    kind.fill(faceMaterial,start,start+count)
  }
  g.computeVertexNormals()
  g.setAttribute('kind',new T.BufferAttribute(kind,1))
  return g
}
function mirror(half){
  return [...half,...half.slice(1,-1).reverse().map(([x,y])=>[-x,y])]
}
function turned(profile,steps=48){
  return new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),steps)
}

// The translucent insert has a high spine along both chevrons. Each half
// has two planes with different normals, joined at the centre of the V.
function jewel(){
  const p=[]
  for(const face of [-1,1])for(const wing of [-1,1]){
    const side=(x,y,z)=>[x*wing,y,face*z]
    const tri=(a,b,c)=>p.push(...a,...(face*wing>0?b:c),...(face*wing>0?c:b))
    const a=side(0,78,24),b=side(30,104,22.8),c=side(31,95,23.2)
    const d=side(39,83,22),e=side(28,77.7,23),f=side(18,73.4,24.4)
    const j=side(7,65,25.4),k=side(0,48,26),m=side(0,66,33)
    tri(m,b,a);tri(m,c,b);tri(m,d,c)
    tri(m,e,d);tri(m,f,e);tri(m,j,f);tri(m,k,j)
    const rim=[a,b,c,d,e,f,j,k]
    for(let i=1;i<rim.length;i++){
      const l=rim[i-1],r=rim[i],l0=[l[0],l[1],face*15],r0=[r[0],r[1],face*15]
      tri(l,r,r0);tri(l,r0,l0)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.computeVertexNormals()
  return geo
}

// One indexed batch, including the power key and the joints in the mould.
// Each triangle has one optical finish. No texture fetches or scene lights.
export function swordGeometry(){
  const position=[],normal=[],kind=[],index=[]
  function add(g,finish){
    const count=position.length/3,p=g.attributes.position,n=g.attributes.normal
    for(let i=0;i<p.count;i++){
      position.push(p.getX(i),p.getY(i),p.getZ(i))
      normal.push(n.getX(i),n.getY(i),n.getZ(i))
      kind.push(g.attributes.kind?.getX(i)??finish)
    }
    for(let i=0;i<(g.index?.count??p.count);i++)index.push(count+(g.index?g.index.getX(i):i))
    g.dispose()
  }
  const r=handleRadius
  add(turned([[0,-55],[16.7,-55],[17.8,-53],[18.2,-51],[18.2,-49.4],[17.5,-48.5],
    [r,-44],[r,39],[17.2,43],[19,47],[21,53],[21,63],[0,63]]),silver)
  add(turned([[17.55,-53.2],[18.4,-52.5],[18.4,-51.5],[18.14,-51.2]]),edge)
  add(turned([[16.6,-55.6],[17.7,-55.3],[17.75,-54.1],[17.15,-53.4]]),graphite)
  // Cut jewel at the base. Alternating pentagonal courses give it a
  // different silhouette from a ball or a simple tapered cap.
  const facets=[]
  function ring(y,radius,turn){
    return Array.from({length:5},(_,i)=>{
      const a=tau*(i+turn)/5
      return vec(radius*Math.sin(a),y,radius*Math.cos(a))
    })
  }
  const rows=[ring(-92,8,.5),ring(-80,21,0),ring(-64,22,.5),ring(-54,16.8,0)]
  function facet(a,b,c){
    const n=vec(0,0,0).subVectors(b,a).cross(vec(0,0,0).subVectors(c,a))
    if(n.dot(a.clone().sub(vec(0,-73,0)))<0)[b,c]=[c,b]
    facets.push(...a.toArray(),...b.toArray(),...c.toArray())
  }
  for(let i=0;i<5;i++){
    const j=(i+1)%5
    facet(vec(0,-93,0),rows[0][i],rows[0][j])
    facet(vec(0,-54,0),rows[3][i],rows[3][j])
    for(let k=0;k<3;k++){
      const [a,b]=rows.slice(k,k+2)
      facet(a[i],a[j],b[k%2?i:j]);facet(b[i],b[j],a[k%2?j:i])
    }
  }
  const pommel=new T.BufferGeometry()
  pommel.setAttribute('position',new T.Float32BufferAttribute(facets,3))
  pommel.computeVertexNormals()
  add(pommel,amber)
  // Flush inset switch with a metal bezel on the grip.
  const key=(g,z,finish)=>add(g.translate(0,-4,z),finish)
  key(new T.TorusGeometry(5.8,.75,6,28),16.1,edge)
  key(new T.CylinderGeometry(5.4,5.4,1.2,28).rotateX(Math.PI/2),16.1,graphite)
  key(new T.CylinderGeometry(4.45,4.6,1.25,28).rotateX(Math.PI/2),16.86,gold)

  const wing=mirror([[0,83],[30,113],[36,119],[39,119.4],[40,113],
    [41.5,105],[45,97],[50.6,90.4],[58.5,85],[70.6,79.5],[71.2,76.5],
    [67,72],[64.5,67],[63.5,61],[64,57],[62,55],[52,58],[44,59.2],
    [35,58.5],[28,56.6],[22,53],[17,48],[14,44],[0,41]])
  add(shell(wing,14.8,3.1,silver))
  // Thin parting line and a rolled shoulder around the bright insert.
  add(shell(wing,1,3.28,edge))
  const seat=mirror([[0,76],[32,106],[32.8,98],[36,91],[42,84],[45,82],
    [36,80],[29,78.5],[20,74],[12,66],[6,54],[0,43]])
  add(shell(seat,19.7,1.85,edge,silver))
  add(jewel(),amber)
  // The diffuser is a continuous closed cylinder with a domed cap. It
  // enters the guard, so the join remains sealed from oblique angles.
  const dome=[[0,73],[25.9,73],[26.45,81],[26.45,268.55]]
  for(let i=1;i<=16;i++){
    const a=i*Math.PI/32
    dome.push([26.45*Math.cos(a),268.55+26.45*Math.sin(a)])
  }
  const diffuser=turned(dome,64)
  const tube=diffuser.attributes.position
  for(let i=0;i<tube.count;i++){
    if(tube.getY(i)<=81)tube.setY(i,tube.getY(i)+8+Math.abs(tube.getX(i))*.92)
  }
  add(diffuser,opal)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  geo.setAttribute('kind',new T.Float32BufferAttribute(kind,1))
  geo.setIndex(index)
  return geo
}
