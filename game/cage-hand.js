import * as T from './lib/three.module.min.js'

// The palm lies flat, wrist behind the wall, fingertips towards the lens.
// Render once for all four LED faces. Group transforms are the tendons,
// the three instanced batches contain all the moving pieces of armour.
export function cageHand(){
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-19,19,7.05,-7.05,.1,80)
  camera.position.z=44
  const target=new T.WebGLRenderTarget(1344,512,{depthBuffer:true})
  const panel=new T.BoxGeometry(1,1,1,5,5,5)
  const p=panel.attributes.position,v=new T.Vector3(),n=new T.Vector3()
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i)
    n.copy(v).clampScalar(-.33,.33)
    v.sub(n).normalize().multiplyScalar(.17).add(n)
    p.setXYZ(i,v.x,v.y,v.z)
  }
  panel.computeVertexNormals()
  const material=new T.ShaderMaterial({
    uniforms:{heat:{value:0}},
    vertexShader:`
      varying vec3 normalEye,coat;
      void main(){
        mat3 a=mat3(instanceMatrix);
        normalEye=normalize(normalMatrix*a*(normal/vec3(dot(a[0],a[0]),dot(a[1],a[1]),dot(a[2],a[2]))));
        coat=instanceColor;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float heat;
      varying vec3 normalEye,coat;
      void main(){
        vec3 n=normalize(normalEye);
        vec3 r=reflect(vec3(0.,0.,-1.),n);
        float rim=pow(1.-abs(n.z),2.);
        float key=.079+.89*max(0.,dot(n,normalize(vec3(.36,.75,.78))));
        float strip=pow(max(0.,1.-abs(r.x+r.y*.33-.28)),13.);
        float neon=pow(max(0.,1.-abs(r.y-.64)),9.);
        float red=step(.5,coat.r-coat.g);
        vec3 c=coat*key;
        c+=vec3(.71,.84,.98)*(.45*strip+.47*neon+rim*.46)*(.27+coat.g);
        c+=vec3(.94,.024,.007)*(.19+.36*heat)*(rim+max(0.,-r.y));
        c+=vec3(.37+.36*heat,.006,.002)*red;
        c+=vec3(.92,.29,.045)*step(.15,coat.g)*red;
        gl_FragColor=vec4(c,1.);
      }`})
  const geometries=[panel,new T.CylinderGeometry(.5,.5,1,20),new T.SphereGeometry(.5,16,10)]
  const pieces=geometries.map(()=>[])
  const root=new T.Group()
  const joint=(parent,x,y,z)=>{
    const pivot=new T.Group()
    parent.add(pivot)
    pivot.position.set(x,y,z)
    return pivot
  }
  const silver=0xeaf3fc,red=0xff0803,dark=0x231821,steel=0x8d9dab,lit=0xff8018
  function add(parent,k,c,x,y,z,w,h,d,angle=0){
    const el=joint(parent,x,y,z)
    el.rotation.z=angle
    el.scale.set(w,h,d)
    pieces[k].push([el,new T.Color(c)])
    return el
  }
  function hinge(parent,size){
    add(parent,1,dark,0,0,0,size*.86,size*1.08,size*.86,Math.PI/2)
    for(const sign of [-1,1]){
      const edge=sign*size
      add(parent,1,red,.54*edge,0,0,size*.79,.12*size,size*.79,Math.PI/2)
      add(parent,1,steel,.61*edge,0,0,size*.55,.078*size,size*.55,Math.PI/2)
      add(parent,1,dark,.66*edge,0,0,size*.23,.052*size,size*.23,Math.PI/2)
    }
  }
  // Curved back plate, glowing inner frame, separate knuckle covers.
  add(root,2,red,0,0,-2,12.35,3.28,7.6)
  add(root,2,dark,0,.62,-2.46,12.72,3.19,8.06)
  add(root,2,silver,0,1,-2.33,12.75,2.66,8.23)
  add(root,0,dark,0,-.35,-5.6,7.8,2.48,6.3)
  for(const side of [-1,1]){
    add(root,1,red,3.89*side,-.71,-5.45,.39,5.49,.39).rotation.x=Math.PI/2
    add(root,1,steel,3.49*side,-1.46,-5.78,.48,5.54,.48).rotation.x=Math.PI/2
    add(root,1,lit,3.15*side,-1.62,-5.27,.11,4.59,.11).rotation.x=Math.PI/2
  }
  for(let i=-2;i<=2;i++)add(root,1,steel,i*1.54,0,-6.64,.81,6.9,.81).rotation.x=Math.PI/2
  for(const x of [-4.28,-1.52,1.32,4.07]){
    add(root,0,red,x,1.49,-1.37,.18,.21,3.4)
    add(root,0,steel,x,.27,.07,2.4,2.35,2.5)
    add(root,0,red,x,-.87,.85,2.52,1.18,1.72)
    add(root,0,lit,x,-1.09,1.83,2.45,.091,.14)
    add(root,1,lit,x+1.21,-.51,1.42,.096,1.23,.096)
    add(root,1,dark,x,-.65,1.81,.21,2.19,.21,Math.PI/2)
  }
  const fingers=[]
  for(let i=0;i<5;i++){
    const thumb=i===4
    const base=joint(root,[-4.28,-1.52,1.32,4.07,5.48][i],thumb?-.16:.1,[-.08,.55,.71,.26,-2.5][i])
    const length=[.84,.99,1.05,.97,1.02][i]
    const knuckles=[]
    let bone=base
    for(let j=0;j<3;j++){
      const size=(thumb?2.01:i===0?1.79:2.04)*(1-.13*j)
      const span=length*(thumb?[2.62,2.1,1.61]:[2.53,2.04,1.74])[j]
      const pivot=joint(bone,0,0,0)
      knuckles.push(pivot)
      hinge(pivot,size)
      add(pivot,0,red,0,0,span*.51,size*.82,size*.78,span*.96)
      for(const side of [-1,1]){
        add(pivot,1,steel,side*size*.414,-.17*size,span*.47,.16,span*.79,.16).rotation.x=Math.PI/2
        add(pivot,0,dark,side*size*.38,size*.27,span*.48,.16,.18,span*.81)
      }
      add(pivot,2,silver,0,size*.24,span*.52,size*.99,size*.77,span*1.24)
      add(pivot,0,silver,0,size*.29,span*.52,size*.9,size*.55,span*.77)
      add(pivot,0,steel,0,size*.525,span*.29,size*.56,.061,.115)
      add(pivot,0,red,0,size*.577,span*.78,size*.67,.062,.083)
      if(j===2)add(pivot,2,silver,0,.06,span*.88,size*.79,size*.83,.89)
      bone=joint(pivot,0,0,span)
    }
    fingers.push({base,knuckles})
  }
  const batches=pieces.map((rows,k)=>{
    const mesh=new T.InstancedMesh(geometries[k],material,rows.length)
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    rows.forEach(([,color],i)=>mesh.setColorAt(i,color))
    scene.add(mesh)
    return mesh
  })
  const clear=new T.Color()
  return (renderer,s,cue)=>{
    const f=(a,b)=>T.MathUtils.smoothstep(s,a,b)
    const enter=f(196.34,201.91),roll=f(202.72,206.305)-f(210.78,215.96)
    const grip=f(201.42,206.31)-.69*f(209.6,214.43)+.29*f(216,218.32)
    const drop=f(245.19,245.96),lift=f(244.95,245.33)
    const strain=.056*Math.sin(s*2.37)+.082*cue.pulse
    const squeeze=grip+.39*cue.crush-.77*f(245.12,245.6)
    root.scale.set(1.13,1,1)
    root.position.set(6.2*(1-enter)-2.41*roll+.43*Math.sin(s*.53)+.81,
      1.87+.21*Math.sin(s*.88)-2.38*roll+1.09*(1-enter)-.94*cue.crush+.73*lift-11.8*drop,0)
    root.rotation.set(-.28-.28*(1-enter)+.31*roll+.095*Math.cos(s*.53),
      -.48*(1-enter)-.17+.53*roll+.063*Math.cos(s*.75),.34*(1-enter)+.21*roll+.042*Math.sin(s*.67),'ZXY')
    fingers.forEach(({base,knuckles},i)=>{
      const thumb=i===4
      const lag=strain+.043*Math.sin(s*2.16+i*1.52)+.07*Math.cos(i*3.7)
      base.rotation.y=thumb?1.33-.25*squeeze:(i-1.64)*(.35-.16*squeeze)
      base.rotation.z=thumb?-.49:0
      knuckles[0].rotation.x=(thumb?.13:.27)+.39*squeeze+lag
      knuckles[1].rotation.x=(thumb?.17:.34)+.51*squeeze+lag
      knuckles[2].rotation.x=.24+.67*squeeze+lag
    })
    root.updateMatrixWorld(true)
    pieces.forEach((rows,k)=>{
      const mesh=batches[k]
      rows.forEach(([el],j)=>mesh.setMatrixAt(j,el.matrixWorld))
      mesh.instanceMatrix.needsUpdate=true
    })
    material.uniforms.heat.value=cue.crush+.43*cue.pulse
    const previous=renderer.getRenderTarget(),alpha=renderer.getClearAlpha()
    renderer.getClearColor(clear)
    try{
      renderer.setRenderTarget(target)
      renderer.setClearColor(0,0)
      renderer.render(scene,camera)
    }finally{
      renderer.setRenderTarget(previous)
      renderer.setClearColor(clear,alpha)
    }
    return target.texture
  }
}
