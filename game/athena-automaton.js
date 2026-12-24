import * as T from './lib/three.module.min.js'
import {assembly,joint} from './athena-rig.js'

// One isolated pass for all twelve wall sections. Long and short faces
// sample different widths at the same scale, including across both seams.
export function automaton(){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,.5,-.5,.02,40)
  camera.position.z=12
  const target=new T.WebGLRenderTarget(1280,640)
  const {root,add,flush}=assembly(scene,false)
  const {sin,cos,PI}=Math
  const shell=new T.ShaderMaterial({
    uniforms:{rimTint:{value:new T.Color()},heat:{value:0}},
    vertexShader:`
      varying vec3 norm,alloy;
      void main(){
        mat3 b=mat3(instanceMatrix);
        vec3 d=vec3(dot(b[0],b[0]),dot(b[1],b[1]),dot(b[2],b[2]));
        norm=normalMatrix*b*(normal/d);
        alloy=instanceColor;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 norm,alloy;
      uniform vec3 rimTint;
      uniform float heat;
      void main(){
        vec3 n=normalize(norm),r=reflect(vec3(0.,0.,-1.),n);
        float edge=pow(1.-abs(n.z),2.15);
        float key=max(0.,dot(n,normalize(vec3(-.46,.65,.49))));
        float strip=pow(max(0.,1.-abs(r.y+.21*r.x-.26)),15.);
        float spec=pow(max(0.,dot(r,normalize(vec3(-.74,.38,.46)))),11.);
        float amber=step(.43,alloy.r-alloy.b);
        float eye=step(.42,alloy.b-alloy.r);
        vec3 light=alloy*(.11+.45*key+.17*strip+.49*spec);
        light+=rimTint*(.58*edge+.21*max(0.,n.x)+.18*key);
        light+=vec3(.68,.86,1.)*(.06*strip+edge*.44+spec*.27);
        light+=amber*vec3(.9,.41,.075)*(.53+heat);
        light=mix(light,mix(vec3(.17,.91,1.),vec3(1.,.84,.67),rimTint.r)*(2.35+heat),eye);
        gl_FragColor=vec4(light,1.);
      }`
  })
  const porcelain=0xc4cedb,titanium=0x4d505d,bronze=0xffb02c,carbon=0x221b29
  const pane=(p,g,c,...a)=>add(p,g,shell,c,...a)
  const pelvis=joint(root),chest=joint(pelvis,0,.094),head=joint(chest,0,.604)
  pane(pelvis,'ball',porcelain,0,-.021,0,.364,.253,.252)
  pane(chest,'plate',carbon,0,.103,0,.335,.382,.211,PI)
  pane(chest,'ball',porcelain,0,.284,0,.486,.332,.27)
  pane(chest,'pad',titanium,0,.479,0,.127,.224,.125)
  pane(chest,'point',bronze,0,.188,.137,.061,.249,.031)
  pane(chest,'point',carbon,0,.2,.153,.034,.149,.017)
  pane(head,'ball',porcelain,0,0,0,.227,.314,.259)
  pane(head,'plate',porcelain,0,-.069,.039,.174,.144,.197,PI)
  pane(head,'box',titanium,0,.036,.127,.003,.142,.003)
  pane(head,'point',titanium,0,-.028,.146,.018,.113,.012)
  const arms=[]
  for(const k of [-1,1]){
    pane(head,'ball',carbon,.052*k,-.018,.121,.097,.042,.028,0,k*.37,k*.38)
    pane(head,'ball',0x33f8ff,.052*k,-.016,.135,.078,.021,.023,0,k*.37,k*.38)
    pane(head,'pad',titanium,.107*k,-.021,.006,.064,.03,.064,0,0,PI/2)
    pane(head,'pad',bronze,.125*k,-.021,.006,.045,.005,.045,0,0,PI/2)
    for(let i=0;i<3;i++){
      pane(chest,'box',bronze,k*(.064+i*.033),.036,.113,.008,.256-i*.044,.009,0,0,-k*.18)
      pane(chest,'box',bronze,k*(.139+i*.022),.15,.107,.008,.132-i*.013,.009,0,0,-k*.96)
    }
    pane(chest,'ball',porcelain,k*.111,.31,.064,.242,.203,.197,.16,0,k*.18)
    pane(chest,'box',titanium,k*.092,.393,.148,.174,.004,.004,0,0,k*.115)
    const leg=joint(pelvis,.092*k,-.061,0)
    leg.rotation.z=k*.115
    pane(leg,'plate',porcelain,0,-.197,0,.179,.425,.194,PI)
    pane(leg,'box',bronze,.047*k,-.213,.081,.009,.331,.011,0,0,-k*.085)
    pane(leg,'ball',carbon,0,-.422,0,.133,.121,.132)
    pane(leg,'point',porcelain,0,-.425,.052,.153,.204,.105)
    pane(leg,'plate',porcelain,0,-.638,0,.139,.382,.151,PI)
    pane(leg,'ball',titanium,0,-.864,.056,.117,.104,.253)
    const upper=joint(chest,k*.264,.358),elbow=joint(upper,0,-.303),wrist=joint(elbow,0,-.279)
    pane(upper,'ball',porcelain,0,-.025,0,.196,.216,.19)
    pane(upper,'plate',porcelain,0,-.164,0,.151,.259,.153,PI)
    pane(upper,'pad',bronze,0,-.096,0,.165,.014,.163)
    pane(elbow,'ball',titanium,0,0,0,.123,.114,.128)
    pane(elbow,'plate',carbon,0,-.141,0,.123,.258,.126,PI)
    for(let j=-1;j<=1;j++)pane(elbow,'box',bronze,.032*j,-.143,.056,.007,.232,.007,.03,0,j*.069)
    for(const sign of [-1,1]){
      pane(elbow,'box',bronze,.054*sign,-.14,.035,.006,.218,.007,.042,0,-.021*sign)
      pane(upper,'box',titanium,.034*sign,-.184,.063,.005,.134,.01,.04,0,sign*.117)
    }
    pane(elbow,'plate',porcelain,0,-.115,-.019,.121,.247,.088,PI)
    pane(elbow,'pad',bronze,0,-.265,0,.096,.014,.096)
    pane(wrist,'ball',titanium,0,0,0,.083,.064,.076)
    pane(wrist,'ball',porcelain,0,-.046,0,.116,.114,.061)
    for(let j=-1;j<=1;j++)pane(wrist,'box',bronze,j*.027,-.047,.029,.005,.061,.007,0,0,j*.094)
    const fingers=[]
    for(let i=0;i<5;i++){
      const thumb=i===4
      let knuckle=joint(wrist,k*(thumb?-.054:(i-1.5)*.027),thumb?-.033:-.082,0)
      knuckle.rotation.z=k*(thumb?-.87:(i-1.5)*.146)
      const bones=[]
      for(let j=0;j<3;j++){
        const h=(thumb?.034:.036-.003*Math.abs(i-1))*(1-.169*j)
        const p=joint(knuckle)
        bones.push(p)
        pane(p,'ball',carbon,0,0,0,.022,.021,.023)
        pane(p,'plate',porcelain,0,-h/2,0,.023,h*.86,.025,PI)
        pane(p,'pad',bronze,0,-h*.135,0,.024,.0035,.026)
        pane(p,'box',titanium,0,-h*.52,-.011,.013,h*.57,.002)
        knuckle=joint(p,0,-h,0)
      }
      fingers.push(bones)
    }
    arms.push({k,upper,elbow,wrist,fingers})
  }
  const clear=new T.Color(),red=new T.Color(1,.034,.016),focus=new T.Vector3()
  const fistTurn=new T.Quaternion().setFromEuler(new T.Euler(-1.35,0,Math.PI-.14,'ZXY'))
  const forearmTurn=new T.Quaternion()
  return (renderer,s,e,palm)=>{
    const f=(a,b)=>T.MathUtils.smoothstep(s,a,b)
    const hold=(a,b,c,d)=>f(a,b)-f(c,d)
    const first=1-f(39.77,40.91)
    const pull=hold(51,56.8,57.9,62)+hold(84,88,91.7,94.77)+hold(145,147.6,149.2,151.7)
    const spread=hold(161.5,163.5,165.6,168.5)+hold(239.3,241.51,244.14,246.78)
    const reach=hold(246,249.91,253.4,255.2)
    const stop=hold(71.2,74.7,81.2,83.2),both=hold(87,89.68,92.11,94.6)
    const question=hold(151.37,155.92,161.88,163.25)
    const circle=hold(202.65,205,207.74,209.4),lift=f(205,207.39)
    const punch=hold(209.52,210.6,211.48,212.95)
    const offer=hold(213.51,215.35,218.47,220.15)
    const close=stop+both+punch
    const clench=f(252.64,255.1)
    const bow=hold(117,120,128,136)+hold(150.57,161,162.7,163.5)
    const full=hold(91.4,96,103,106.12)+hold(137,145,147.2,148.74)+hold(162.7,164,180,184)+
      hold(197,200.6,205,207.4)+hold(219,222,235.3,238.7)
    const zoom=1.05+.86*full+3.15*e.cloud-.022*spread-.419*clench+.09*cos(s*.74)*e.silver+
      .46*e.gold+.19*e.ocean+.19*question-.117*close+.15*offer+.31*circle
    const pan=.13*sin(s*.4)*(1-first)*(1-e.cloud)*(1-.93*spread)*(1-Math.max(close,offer,circle))-.1*(stop+offer+punch)
    camera.zoom=1/zoom
    camera.position.set(pan,.356-.43*full+.071*e.cloud+.148*clench+.118*close+.102*offer+
      .131*circle+.12*lift*circle+.156*e.gold+.047*e.silver,12)
    camera.updateProjectionMatrix()
    pelvis.position.set(0,.017*cos(s*1.75)-.055*bow,0)
    pelvis.rotation.y=.31*sin(s*.39)+.75*hold(184.3,186.45,187.8,188.89)
    chest.rotation.set(.67*bow-.08*spread,.15*cos(s*.63),-.131*bow+.05*sin(s*.83))
    head.rotation.set(-.21*e.cloud+.44*bow-.12*reach,.24*sin(s*.87),-.091*cos(s*1.13))
    for(const {k,upper,elbow,wrist,fingers} of arms){
      const intro=k<0&&first>.5
      const parent=intro?root:chest
      if(upper.parent!==parent)parent.add(upper)
      upper.scale.setScalar(intro?1.18:1)
      upper.position.set(k*.264,.358,0)
      const high=k<0?reach:.18*reach
      upper.rotation.set(-.25-.81*pull-.51*clench-.2*sin(s*.65+k),0,
        k*(.27+.09*sin(s*1.3)+1.31*spread+1.63*high+.76*pull+.71*clench),'ZXY')
      elbow.rotation.set(-.46-.86*pull-.82*high-.85*clench+.32*spread,0,-k*(.91*pull+.79*clench))
      wrist.rotation.set(-.28-.29*pull,.13*k,-.17*k)
      // Key poses use local bend angles. The mirrored elbow and wrist
      // rotations accumulate, so an open palm remains level on the lift.
      const pose=(mix,shoulder,bend,hand,depth=-.13,fore=-.17)=>{
        if(!mix)return
        for(const [part,x,z] of [[upper,depth,shoulder],[elbow,fore,bend],[wrist,0,hand]]){
          part.rotation.x+=(x-part.rotation.x)*mix
          part.rotation.z+=(k*z-part.rotation.z)*mix
        }
      }
      pose(both+(k<0?stop:0),1.23,1.74,.21,-.45,-.49)
      pose(question,.79,1.69,.46,-.68,-.66)
      pose(circle,1.48+.71*lift,.12+.87*lift,-.63+1.72*lift)
      if(k<0){
        pose(punch,1.07,-.39,-.15,-1.25,-.32)
        pose(offer,1.42,1.67,1.48)
      }
      wrist.scale.setScalar(1+.57*both+.45*question+(k<0?1.49*punch+.57*stop+1.48*clench:0))
      for(const [i,bones] of fingers.entries())for(const [j,b] of bones.entries())
        b.rotation.x=-.086-.13*cos(s*2.1+i*.66)-(.28*pull*(1-both)+.19*high+1.21*clench+(k<0?.88*punch:0))*(j===0?.76:1)
      fingers[4][0].rotation.z=k<0?.91*clench:0
      if(intro){
        // Forearm crosses the bottom row first, then rolls palm up.
        const t=f(20.64,38.91)
        pelvis.position.y=-6
        upper.position.set(-.485+.209*t,-.495-.196*(1-f(20.93,22.47)),0)
        upper.rotation.set(0,0,1.75+.495*t)
        elbow.rotation.set(0,.14,0)
        wrist.rotation.set(-.15,-.14,.16-.24*t)
        camera.zoom=1.33
        camera.position.set(0,0,12)
        camera.updateProjectionMatrix()
      }
    }
    if(clench>0){
      const arm=arms[0]
      for(const [part,x,z] of [[arm.upper,-.84,-.27],[arm.elbow,-1.76,.48],[arm.wrist,-.48,.43]]){
        part.rotation.x+=(x-part.rotation.x)*clench
        part.rotation.z+=(z-part.rotation.z)*clench
      }
      // Show the plated knuckles and the curl against the chest.
      arm.elbow.getWorldQuaternion(forearmTurn)
      arm.wrist.quaternion.slerp(forearmTurn.invert().multiply(fistTurn),clench)
      const p=arm.wrist.getWorldPosition(focus)
      camera.position.x+=(p.x-camera.position.x)*clench*.47
      camera.position.y+=(p.y-camera.position.y)*clench*.57
    }
    shell.uniforms.heat.value=e.bass+.48*e.edge
    shell.uniforms.rimTint.value.setRGB(.47,.73,1).lerp(red,e.red)
    flush()
    // Match the wall shader's physical coordinates. Resolve the palm
    // from this frame's matrices even on a seek or a camera cut.
    if(offer>0){
      focus.set(0,-.087,0).applyMatrix4(arms[0].wrist.matrixWorld).sub(camera.position)
      palm.set(focus.x*camera.zoom,focus.y*camera.zoom)
    }else palm.set(0,0)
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
