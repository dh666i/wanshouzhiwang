// Metres, with X along the 93 m edge, Z along the 53 m one.
// The towers are fitted to audience footage. Each has two outward-facing
// surfaces covering the two adjacent stands, with a steel core in between.
// Joint perspective fit to the short end, long side and diagonal recordings.
// gap is half the face-to-face depth. See tools/fit-towers.py for the anchors.
export const tower={x:66,z:30,yaw:40.75*Math.PI/180,width:11.8,height:19.45,base:2.4,gap:1.72}
export const towers=[]
for(const sx of [-1,1])for(const sz of [-1,1]){
  const x=sx*tower.x,z=sz*tower.z,yaw=-sx*sz*tower.yaw
  const c=Math.cos(yaw),s=Math.sin(yaw)
  const at=(a,y,b)=>[x+a*c+b*s,y,z-a*s+b*c]
  const faces=[-1,1].map(side=>({
    side,normal:[side*s,side*c],angle:yaw+(side<0?Math.PI:0),
    origin:at(0,tower.base+tower.height*.5,side*tower.gap)
  }))
  towers.push({x,z,yaw,at,faces,sx,sz})
}
const smooth=(a,b,x)=>{
  const t=Math.min(1,Math.max(0,(x-a)/(b-a)))
  return t*t*(3-2*t)
}
// Sweep up over the structure, including both ends, when a camera crosses
// a tower. Use a continuous envelope to avoid jumping across the aisles.
export function cameraClearance(theta,distance){
  const a=Math.atan2(Math.abs(Math.sin(theta)),Math.abs(Math.cos(theta)))
  const spread=Math.abs(a-Math.atan2(tower.x,tower.z))
  const guard=1-smooth(.075,.182,spread)
  const approach=distance-Math.hypot(tower.x,tower.z)
  return guard*smooth(-17,-8,approach)*(tower.height+tower.base+2.4+.155*Math.max(0,approach))
}
// Close-up orbit about the C/D corner. When the apron limits the radius,
// compensate for the distance to the near rail, including the truss depth.
export function towerView(theta,radius,height,fov){
  const dx=Math.sin(theta),dz=Math.cos(theta)
  const limit=(tower.x-50)/Math.max(.01,-dx)
  const r=Math.min(radius,limit)
  const x=tower.x+r*dx,z=tower.z+r*dz
  const rise=Math.max(0,(Math.hypot(x/94,z/64)-1)*83)
  const across=theta+tower.yaw
  const edge=Math.abs(Math.sin(across))*tower.width/2+Math.abs(Math.cos(across))*tower.gap
  const lens=Math.tan(fov*Math.PI/360)*(radius-edge)/(r-edge)
  return {x,y:Math.max(height,3.5+.59*rise),z,aim:(tower.base+tower.height)/2,
    fov:360/Math.PI*Math.atan(lens)}
}
export const rigCount=280
export const profiles=120
// Approximate dimensions from the exposed stage in the Chongqing wide shot.
// The surrounding panels and the moving insert share a world-space LED grid.
// P13 high trim estimated against the 5 m lower leaf in the Ganzhou and
// Shenzhen stands. The ordinary insert still has its original short throw.
export const deck={width:64,depth:32,y:3.62,half:4.8,travel:1.22,cageTravel:6.72}
export const deckHeight=(lift,cage=false)=>deck.y+(cage?deck.cageTravel:deck.travel)*lift

// The insert travels inside a 9.6 m well. A second, smaller opening
// inside the moving insert admits the round P20 plinth.
export const hatchHalf=2.224
export function aroundOpening(w,d,y,h,half){
  const x=w/2-half,z=d/2-half,panels=[]
  for(const sign of [-1,1]){
    panels.push([sign*(half+x/2),y,0,x,h,d],
      [0,y,sign*(half+z/2),2*half,h,z])
  }
  return panels
}

// The published tour dimensions refer to the whole stage. The separate
// corner towers and the airborne light formation are outside that envelope.
// Internal heights, radii and clearances are estimates (see README).
export const apron={width:93,depth:53,radius:7.6,y:deck.y}
export const canopy={width:90,depth:51,radius:6,height:36,rise:1.95}
// World-space sphere shared by the lantern shader and the camera fit.
export const moonGeometry={y:46.5,lift:12.8,z:-6,radius:7.8,growth:4.5}
export const relief={gap:.122,depth:.265,bevel:.059}
export const fabricEdge=canopy.height-canopy.rise-relief.gap-relief.depth-relief.bevel
export const gridY=fabricEdge-3.42
export const lampY=[apron.y+.41,gridY+.48,gridY+1.85,gridY-.96]
// An uninterrupted corner is visible in both high-angle shots.
export const support={x:deck.width/2-2.08,z:deck.depth/2-2.08,base:2.82}
export const monitors={x:[11.46,15.96,21.68,27.08,33.91],z:23.7}
// Only the long 64 × 5 m face is documented. The returns, the depth of
// the cases and the clear opening below the flown screens are visual fits.
export const flipPanel={width:deck.width,height:5,axis:deck.depth/2,thickness:.42}
export const ribbonHeight=14.1
// Shenzhen encore at 10808–10841 s. The leaves seat flush in four
// shallow wells. Leave a small sweep clearance for the outer corner.
export const pit={depth:.62,gap:.035,edge:flipPanel.axis+flipPanel.height}
export function apronCutout(){
  const x=deck.width/2,z=deck.depth/2
  const a=x+flipPanel.height+pit.gap,b=pit.edge+pit.gap
  return [[-x,-b],[x,-b],[x,-z],[a,-z],[a,z],[x,z],
    [x,b],[-x,b],[-x,z],[-a,z],[-a,-z],[-x,-z]]
}

// Follow the exact length of each straight and quarter arc. A point on an
// inset chord can be derived using its normal without skewing the spokes.
export function perimeter({width,depth,radius},count,inset=0){
  const x=width/2-radius,z=depth/2-radius,r=radius-inset
  const arc=Math.PI*r/2,half=2*(x+z+arc)
  return Array.from({length:count},(_,i)=>{
    let d=i*2*half/count
    const s=d<half?1:-1
    if(s<0)d-=half
    let a,b,nx,nz
    if(d<arc){
      a=x;b=z;nx=Math.cos(d/r);nz=Math.sin(d/r)
    }else if(d<arc+2*x){
      a=x-(d-arc);b=z;nx=0;nz=1
    }else if(d<2*(arc+x)){
      const t=(d-arc-2*x)/r
      a=-x;b=z;nx=-Math.sin(t);nz=Math.cos(t)
    }else{
      a=-x;b=z-(d-2*(arc+x));nx=-1;nz=0
    }
    return [(a+r*nx)*s,(b+r*nz)*s,nx*s,nz*s]
  })
}
export const apronLamps=perimeter(apron,rigCount,.52)
export const eaveLamps=perimeter(canopy,rigCount)
export const closeUpBar=apronLamps[36]
export const closeUpRange=8.32

// Geometry shared by the terraces, their audience and selectable viewpoints.
export function terrace(j){
  return {r:j*.776+(j<28?1:5),y:j*.415+1.65+Math.max(j-28,0)*.17+(j<28?0:3.2)}
}
export const standPoint=(a,r,y)=>[(94+r)*Math.sin(a),y,(64+r)*Math.cos(a)]
// The two rows of reflecting pools straddle each entrance. The ellipse
// parameter is not the lens azimuth when viewed from outside the bowl.
export const ponds={gates:16,offset:.215,rows:[167.6,209.3],level:-.04}
export const pondCentre=(gate,side,row)=>standPoint(
  (gate+side*ponds.offset)*2*Math.PI/ponds.gates,ponds.rows[row],ponds.level)
// The roof mesh and the free camera use the same roof section. t runs
// from the opening over the seats to the outer rim.
export const openingRadius=[100,70]
export function roofHeight(a,t){
  return 48.54+(5*Math.cos(2*a)+2*Math.cos(4*a))*(1-t)+3*t+3.18*Math.sin(t*Math.PI)
}
export function cameraRange(theta,height,radius){
  // Keep the camera over the tiers and pull inside before crossing the canopy.
  const ring=Math.max(0,Math.min(46,(height-3.65)*1.87,27+(height-19)*1.34))
  const s=Math.sin(theta),c=Math.cos(theta)
  const limit=1/Math.hypot(s/(93+ring),c/(63+ring))
  const clearRoof=1/Math.hypot(s/89,c/60)
  // Enter the aperture before reaching the lowest diagonal truss.
  const topLimit=limit+(clearRoof-limit)*smooth(33,39.55,height)
  const minimum=Math.min(53/Math.max(.001,Math.abs(s)),34/Math.max(.001,Math.abs(c)))
  return Math.min(topLimit,Math.max(radius,minimum))
}
