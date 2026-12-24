import {apron,deck,pit,flipPanel,canopy,eaveLamps,apronLamps,lampY,gridY,rigCount,profiles,perimeter,support,monitors,aroundOpening} from './layout.js'
import {tb5} from './lighting.js'
import * as T from './lib/three.module.min.js'
const {sin,cos}=Math

// All steel and fittings are dimensioned from the lower chord. The moving
// assemblies and lighting use the same world coordinates as the steel.
export function buildRoofSteel({box,rail,loop,glow},rays){
  // The double truss and the perimeter ring carry separate fields of moving heads.
  const top=eaveLamps
  for(const y of [gridY,gridY+.44,gridY+1.3,gridY+1.94,gridY+2.4])loop(top,y,.12,0x35363e,[gridY,gridY+2.4].includes(y)?.24:0)
  const inset=d=>top.map(([x,z,nx,nz])=>[x-nx*d,z-nz*d])
  const soffit=inset(1.58)
  for(const y of [gridY-.09,gridY+.46,gridY+1.88])loop(soffit,y,.13,0x343239)
  for(let i=0;i<rigCount;i++){
    const [x,z]=top[i], [a,b]=soffit[i]
    const [cx,cz]=soffit[(i+1)%rigCount]
    if(i%2===0){
      rail([x,gridY-.02,z],[a,gridY-.07,b],.09,0x35353b)
      rail([x,gridY+2.33,z],[a,gridY-.07,b],.085,0x292a32)
      rail([x,gridY+.01,z],[cx,gridY-.02,cz],.076,0x34343a)
    }
    rail([a,gridY-.09,b],[cx,gridY+1.88,cz],.102,0x32333b)
  }
  // The cantilever is open to the sky between the central cover and the
  // perimeter truss. Spokes run perpendicular to straight edges, then turn
  // through the corners without a gap. Keep a dark backing over the motors.
  const innerRim=inset(5.42)
  for(const y of [gridY-.02,gridY+2.28])loop(innerRim,y,.145,0x383841)
  for(let i=0;i<rigCount;i++){
    const [x,z]=top[i],[a,b]=innerRim[i],[cx,cz]=innerRim[(i+1)%rigCount]
    const [x2,z2]=top[(i+1)%rigCount]
    const pt=(f,y)=>[x*(1-f)+a*f,y,z*(1-f)+b*f]
    const to=(f,y)=>[x2*(1-f)+cx*f,y,z2*(1-f)+cz*f]
    for(const depth of [.46,.75]){
      rail(pt(depth,gridY+2.34),to(depth,gridY+2.34),.102,0x56545b)
      rail(pt(depth,gridY-.02),to(depth,gridY-.02),.081,0x3d3d42)
    }
    if(i%2===0){
      rail(pt(0,gridY-.02),pt(1,gridY-.02),.137,0x40424a)
      rail(pt(0,gridY+2.34),pt(1,gridY+2.34),.122,0x535259)
      rail(pt(.25,gridY-.02),pt(.75,gridY+2.34),.088,0x303137)
      rail(pt(.75,gridY+2.34),pt(1,gridY-.02),.088,0x303137)
      rail(pt(.25,gridY+2.34),pt(.75,gridY-.02),.083,0x303137)
    }
    rail(pt(.01,gridY+1.88),to(.01,gridY-.02),.061,0x413f48)
    if(i%4===0){
      const [x1,y1,z1]=pt(.59,gridY-.02)
      const yaw=Math.atan2(z-z2,x2-x)
      box(x1,y1-.18,z1,.72,.23,.46,0x191921,yaw)
      rail(pt(.59,gridY+.03),pt(.59,gridY-.64),.094,0x2e2b29)
      box(x1,gridY-.88,z1,.36,.62,.42,0x29292f,yaw)
      box(x1,gridY-1.21,z1,.31,.075,.37,0x50535a,yaw)
    }
  }
  box(0,gridY+2.24,0,78,.14,40,0x0e1015)
  // Catwalk grating, motor housings, and cabling under the roof membrane.
  for(let h of [-1,1]){
    for(let i=0;i<7;i++){
      const z=(i-3)*5.7
      for(let j=0;j<5;j++){
        const x=h*(3.85+7.65*j)
        box(x,gridY+2.429,z,7.34,.084,5.63,(i+j)%2?0x1d1c20:0x23232a)
        for(let k=-2;k<=2;k++)box(x+k*1.36,gridY+2.49,z,.026,.046,5.54,0x474048)
        if((j+i)%2===0){
          box(x,gridY+2.65,z,1.84,.31,1.12,0x30323a)
          for(let n=-3;n<=3;n++)box(x+n*.21,gridY+2.82,z,.073,.032,.96,0x11111a)
        }
        rail([x-3.78,gridY+2.61,z+.75],[x,gridY+2.59,z+1.25],.083,0x100e13)
        rail([x+3.78,gridY+2.61,z+.75],[x,gridY+2.59,z+1.25],.083,0x100e13)
      }
    }
    for(let k=0;k<3;k++)rail([-39,gridY+2.52,(23.21+k*.24)*h],[39,gridY+2.52,(23.21+k*.24)*h],.18,0x2c292d)
  }
  // Walkways, bracing and rows of fixtures on the raised roof of the stage.
  for(let i=-5;i<=5;i++){
    const x=i*7.65
    for(const h of [gridY+2.54,gridY+3.2])rail([x,h,-22],[x,h,22],.17,0x665850)
    for(let k=-11;k<11;k++){
      rail([x,gridY+2.56+(k&1)*.64,k*2],[x,gridY+3.2-(k&1)*.64,k*2+2],.09,0x9c856c)
    }
    for(const z of [-21,-14,-7,0,7,14,21]){
      box(x,gridY+2.74,z,1.45,.51,1.42,0x2e2c31)
      if(i%2)box(x,gridY+2.6,z,1.34,.095,6.92,0x343538)
      box(x,gridY+3.04,z,1.47,.088,.21,0x59565a)
      if(i<5){
        rail([x,gridY+2.64,z],[x+7.65,gridY+2.64,z],.18,0x504b49)
        if(z<21)rail([x,gridY+2.55,z],[x+7.65,gridY+2.55,z+7],.09,0x685a56)
      }
      if(Math.abs(z)===21||i%2===0&&z===0)glow([x,gridY+3.52,z],2.34,1.45)
    }
  }
  // Two staggered lighting ladders and their suspension drops. Each cable
  // follows a small catenary between saddles instead of passing through steel.
  for(const s of [-1,1]){
    for(const z0 of [19.26,22.0]){
      const z=s*z0
      for(const h of [gridY-1.64,gridY-1.22])rail([-33,h,z],[33,h,z],.098,0x3f3f48)
      for(const offset of [-.15,.15])rail([33,gridY-1.64,z+offset],[33,gridY+.08,z+offset],.045,0x433f3e)
      for(let x=-33;x<33;x+=2){
        rail([x,gridY-1.64,z],[x+1,gridY-1.22,z],.07,0x4e4a46)
        rail([x+1,gridY-1.22,z],[x+2,gridY-1.64,z],.07,0x4e4a46)
        if((x+33)%6===0){
          for(const offset of [-.15,.15])rail([x,gridY-1.64,z+offset],[x,gridY+.08,z+offset],.045,0x433f3e)
          const point=t=>[x+t*6,gridY-1.25-1.32*t*(1-t),z+.24*s]
          for(let k=0;k<6;k++)rail(point(k/6),point((k+1)/6),.049,0x2c2a33)
        }
        for(const dx of [.42,1.58]){
          box(x+dx,gridY-1.78,z,.43,.25,.39,0x20212a)
          rail([x+dx,gridY-1.86,z],[x+dx,gridY-2.26,z+.145*s],.32,0x25252b)
          box(x+dx,gridY-2.31,z+.162*s,.227,.07,.24,0x74767a)
        }
      }
    }
  }
  // TORNADO battens on both roof courses and the ground perimeter.
  function fixture(path,i,layer){
    const [x,z,nx,nz]=path[i],y=lampY[layer]
    const yaw=Math.atan2(nx,nz),offset=layer===1||layer===2?.22:0
    const cx=x+nx*offset,cz=z+nz*offset
    rays.push([cx,y,cz,nx,nz,layer,i,path.length])
    const size=layer===3?.62:.95
    if(layer===3)box(x,y+.431,z,size+.06,.123,.37,0x1f2026,yaw)
    else{
      box(cx-nx*.079,y-.222,cz-nz*.079,size,.135,.19,0x161821,yaw)
      box(cx-nx*.035,y-.16,cz-nz*.035,size*.97,.025,.179,0x464750,yaw)
      for(const head of tb5.positions){
        const dx=head*tb5.pitch
        box(cx+dx*nz,y-.095,cz-dx*nx,.105,.133,.096,0x303039,yaw)
      }
    }
    for(const f of [-1,1]){
      if(layer===3)box(x+f*nz*.31,y+.19,z-f*nx*.31,.055,.52,.121,0x32353b,yaw)
      else box(cx+f*nz*size*.49,y-.116,cz-f*nx*size*.49,.026,.33,.1,0x353339,yaw)
    }
    if(layer===3)rail([x,y+.48,z],[x,gridY+.04,z],.1,0x272730)
    else if(layer===0){
      for(const k of [-.31,.31])box(cx+nz*k,y-.35,cz-nx*k,.08,.14,.14,0x262632,yaw)
    }else{
      rail([cx,y-.22,cz],[x,y-.22,z],.09,0x2c2b32)
    }
  }
  for(let i=0;i<rigCount;i++){
    const [x,z]=top[i],[x2,z2]=top[(i+1)%rigCount]
    rail([x,gridY+.08,z],[x2,gridY+2.38,z2],.092,0x28292f)
    if(i%4===0)rail([x,gridY-.03,z],[x,gridY+2.4,z],.118,0x2a2829)
    fixture(top,i,1)
    fixture(top,i,2)
    fixture(apronLamps,i,0)
  }
  const inner=perimeter(canopy,profiles,4.5)
  loop(inner,gridY,.135,0x30313b)
  for(let i=0;i<profiles;i++)fixture(inner,i,3)
}

// Twin chords with alternating webs. Leave the volume below the grid free
// for the four projection walls and both motorised platforms.
export function buildSupports({box,rail}){
  const {x:X,z:Z}=support
  const truss=(x,z,dx,dz,n)=>{
    const point=(j,h)=>[x+dx*j/n,gridY+h,z+dz*j/n]
    for(const h of [0,2.14])rail(point(0,h),point(n,h),.24,0x35353e)
    for(let j=0;j<n;j++){
      const a=(j%2)*2.14
      rail(point(j,a),point(j+1,2.14-a),.145,0x393b43)
      if(j%2===0)rail(point(j,0),point(j,2.14),.12,0x262831)
    }
  }
  for(const s of [-1,1]){
    for(const d of [-.92,.92]){
      truss(-39.5,s*(Z+d),79,0,36)
      truss(s*(X+d),-20.2,0,40.4,20)
    }
    // Upper tie beams for the screen motors.
    const dz=s*(deck.depth/2+flipPanel.thickness-.2),dx=s*(deck.width/2+flipPanel.thickness-.2)
    rail([-34,gridY,dz],[34,gridY,dz],.24,0x2c3038)
    rail([dx,gridY,-17],[dx,gridY,17],.24,0x2c3038)
    for(const h of [-1,1]){
      const x=X*h,z=Z*s
      const foot=deck.y+.32,cap=gridY-.32,panels=13
      const at=(i,y,j)=>[x+.94*i,y,z+.94*j]
      box(x,deck.y+.16,z,support.base,.32,support.base,0x15171e)
      box(x,foot+.055,z,2.66,.11,2.66,0x3e3e45)
      box(x,cap+.14,z,2.85,.4,2.85,0x21232c)
      box(x,cap-.07,z,2.46,.16,2.46,0x3a3b41)
      box(x,(foot+cap)/2,z,1.33,cap-foot,1.33,0x101115)
      for(const a of [-1,1]){
        for(const b of [-1,1]){
          rail(at(a,foot,b),at(a,cap,b),.39,0x1d1e26)
          box(...at(a,foot+.22,b),.56,.32,.56,0x272932)
          for(let j=1;j<panels;j+=2)
            box(...at(a,foot+(cap-foot)*j/panels,b),.435,.22,.435,0x353741)
          box(x+a*1.19,foot+.127,z+b*1.19,.085,.065,.085,0x63636b)
        }
        for(let j=0;j<panels;j++){
          const y0=foot+(cap-foot)*j/panels,y1=foot+(cap-foot)*(j+1)/panels
          for(const point of [(k,y)=>at(k,y,a),(k,y)=>at(a,y,k)]){
            rail(point(-1,y0),point(1,y0),.132,0x292d34)
            rail(point(-1,y0),point(1,y1),.11,0x31313b)
            rail(point(1,y0),point(-1,y1),.11,0x2d2d36)
          }
        }
        rail(at(a,cap-1.72,0),[x+2*a,gridY,z],.22,0x272933)
        rail(at(0,cap-1.72,a),[x,gridY,z+a*2],.22,0x272933)
      }
      // Four main hangs. Pitch the front rows progressively down around
      // their shared edges, finishing with the curved down-fill module.
      const yaw=Math.atan2(h*.59,s*.81)
      const hang=(a,b,d)=>[35.28*h+a*cos(yaw)+d*sin(yaw),b,s*20.82-a*sin(yaw)+d*cos(yaw)]
      box(...hang(0,gridY-2.05,0),2.12,.26,1.5,0x282831,yaw)
      for(const sign of [-1,1]){
        rail(hang(sign*.78,gridY,.83),hang(sign*.78,gridY,-.85),.19,0x34343a)
        for(const d of [.53,-.56])rail(hang(sign*.78,gridY-2,d),hang(sign*.78,gridY,d),.064,0x17171c)
      }
      let y=gridY-2.18,d=.66
      for(let k=0;k<5;k++){
        for(let n=0;n<4;n++){
          const tilt=k===4?.11+.137*n:.014*k
          const step=.38,mid=y-.5*step*cos(tilt),front=d-.5*step*sin(tilt)
          const unit=(a,b,c,w,ht,depth,color)=>box(
            ...hang(a,mid+b*cos(tilt)-c*sin(tilt),front+b*sin(tilt)+c*cos(tilt)),
            w,ht,depth,color,yaw,undefined,tilt)
          unit(0,0,-.652,2.06,.368,1.29,0x101116)
          unit(0,0,0,1.93,.318,.042,0x20222a)
          for(const a of [-.94,.94])unit(a,0,.016,.037,.34,.04,0x131419)
          if(n===3){
            unit(0,-.04,.033,.143,.059,.027,0xb6a178)
            for(const a of [-1.033,1.033])unit(a,.11,-.53,.035,.41,.13,0x35363b)
          }
          y-=step*cos(tilt);d-=step*sin(tilt)
        }
      }
      // Eight bass cabinets per corner on a separate pick-up frame.
      const lineX=37.84*h,lineZ=17.2*s
      box(lineX,gridY-2.36,lineZ,2.2,.22,1.8,0x292a30)
      for(const end of [-1,1]){
        rail([lineX+end*.83,gridY-2.36,lineZ],[lineX+end*.83,gridY,lineZ],.081,0x29262b)
        rail([lineX+end*1.08,gridY-8.38,lineZ],[lineX+end*1.08,gridY-2.41,lineZ],.067,0x393840)
      }
      for(let i=0;i<8;i++){
        const y=gridY-2.83-i*.745,side=1.08*s
        box(lineX,y,lineZ,2.13,.71,1.74,0x111117)
        box(lineX,y,lineZ+side*.83,1.99,.58,.057,0x25242a)
        for(let j=-3;j<=3;j++)box(lineX+j*.26,y,lineZ+side*.87,.027,.54,.04,0x100e12)
        box(lineX,y-.17,lineZ+side*.91,.118,.048,.034,0xc39866)
      }
    }
  }
  for(let i=-7;i<=7;i++){
    const x=i*4.86
    rail([x,gridY+.15,-20.4],[x,gridY+.15,20.4],.25,0x292c33)
  }
}

// One continuous pleated skirt. Share the profile and corner normals with
// the lighting track. The fabric stays just inside the metal rim.
export function buildApron(scene,{box,loop,strip}){
  const Y=apron.y,rim=perimeter(apron,rigCount),vertices=[],colors=[],indices=[]
  const inset=(x,z,nx,nz,d,y)=>[x-nx*d,y,z-nz*d]
  const folds=[.066,.035,.048,.081,.058,.032,.052,.084]
  const curve=perimeter(apron,rigCount*folds.length)
  for(let i=0;i<curve.length;i++){
    const [x,z,nx,nz]=curve[i],depth=folds[i%folds.length]
    const c=(i%16===0?.45:.87+.12*sin(i*2.16))*(i%2?.98:.85)
    for(const [y,pull,value] of [[.012,.022,.44],[.23,.018,.76],[Y-.36,0,1],[Y-.094,.031,.54]]){
      vertices.push(...inset(x,z,nx,nz,depth+pull+.008*sin(.3*i+y),y))
      colors.push(.008*c*value,.009*c*value,.013*c*value)
    }
    const a=i*4,b=((i+1)%curve.length)*4
    for(let j=0;j<3;j++)indices.push(a+j,a+j+1,b+j,b+j,a+j+1,b+j+1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices);g.computeVertexNormals()
  const skirt=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true}))
  skirt.name='Pleated skirt'
  scene.add(skirt)
  for(const [y,r,c] of [[.105,.09,0x21232b],[Y-.16,.182,0x22242d],[Y-.04,.079,0x4c4c52]])loop(rim,y,r,c)
  loop(rim.map(([x,z,nx,nz])=>[x+nx*.062,z+nz*.062]),Y-.032,.04,0,.4)
  // The feet on every bar share a recessed steel channel.
  loop(apronLamps,Y+.027,.066,0x35363e)
  for(let i=0;i<rim.length;i+=2){
    const [x,z,nx,nz]=rim[i]
    box(...inset(x,z,nx,nz,-.008,Y-.157),.143,.21,.21,0x35363e,Math.atan2(nx,nz))
  }
  // The long edges are unobstructed. A continuous service lane frames
  // each hinge. The slot becomes visible only as the leaf rolls out.
  const low=Y-pit.depth
  for(const p of aroundOpening(deck.width+10.2,deck.depth+10.2,low-.078,.14,deck.half))box(...p,0x08090c)
  for(const p of aroundOpening(deck.width,deck.depth,Y-pit.depth/2-.01,pit.depth-.02,deck.half))box(...p,0x14151b)
  for(const sign of [-1,1])for(const cross of [false,true]){
    const span=cross?deck.depth:deck.width
    const axis=cross?deck.width/2:flipPanel.axis
    const out=axis+flipPanel.height+pit.gap
    const fit=(x,y,z,w,h,d,c)=>cross?box(sign*z,y,x,d,h,w,c):box(x,y,sign*z,w,h,d,c)
    fit(0,low+pit.depth/2,out+.026,span,pit.depth,.052,0x14151a)
    for(const edge of [-1,1])
      fit(edge*(span/2+.035),low+pit.depth/2,axis+2.5,.07,pit.depth,5.06,0x15161c)
    for(let i=0;i<span;i+=2){
      const x=i+1-span/2
      fit(x,low+.045,axis+2.49,.074,.096,4.93,0x34353b)
      for(const z of [axis+.3,out-.26]){
        fit(x,low+.123,z,.48,.061,.28,0x282932)
        fit(x,low+.169,z,.32,.065,.19,0x0b0c11)
      }
      fit(x,Y+.004,out+.043,1.987,.014,.083,0x404047)
      for(const dz of [.26,.93])fit(x,Y+.005,out+dz,1.99,.013,.021,0x46474f)
    }
    // Flush rectangular cable covers on both sides of the central lane.
    for(const side of [-1,1])for(let k=0;k<3;k++){
      const x=side*(span*.39-k*1.21)
      fit(x,Y+.015,out+.6,1.17,.034,.61,0x15161b)
      for(let j=-2;j<=2;j++)fit(x,Y+.036,out+.6+j*.099,1.09,.013,.02,0x313339)
    }
  }
  buildMonitors(scene,box)
  return rim
}

// A raked, recessed grille faces the performers. The thinner edge points
// upstage. Keep the cabinet clear of the service lane.
function buildMonitors(scene,box){
  const body=new T.BoxGeometry(1.62,1,1)
  const p=body.attributes.position
  for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)<0?0:.365+p.getZ(i)*.39)
  body.computeVertexNormals()
  const speakers=new T.InstancedMesh(body,new T.MeshLambertMaterial({color:0x111218}),monitors.x.length*4)
  const matrix=new T.Matrix4()
  let count=0
  for(const s of [-1,1])for(const e of [-1,1])for(const dist of monitors.x){
    const x=e*dist,z=s*monitors.z
    const yaw=s===1?0:Math.PI
    matrix.makeRotationY(yaw).setPosition(x,apron.y,z)
    speakers.setMatrixAt(count++,matrix)
    const slope=-Math.atan(.39)
    const grille=(a,w,d,color)=>box(x+a,apron.y+.377,z,w,.034,d,color,yaw,undefined,slope)
    grille(0,1.51,.945,0x1c1e26)
    for(const side of [-1,1]){
      grille(.765*side,.041,1.02,0x2d2e36)
      box(x+side*.59,apron.y+.28,z+s*.505,.22,.11,.023,0x08090c)
      box(x+side*.59,apron.y+.311,z+s*.527,.16,.034,.033,0x303239)
    }
    box(x,apron.y+.181,z+s*.51,.184,.037,.025,0x938d83)
  }
  scene.add(speakers)
}
