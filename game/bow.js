import * as T from './lib/three.module.min.js'
import {deck} from './layout.js'
import {rigidPart} from './garment.js'

const {sin,cos,PI}=Math
const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)

// A perimeter of cloth animal puppets. The hidden far side, their walk off
// and the reverse side of each costume are original staging.
const positions=[
  ['rhino',-9.1,.17,1.27,1.16],['bear',-9.36,-4.1,.79,1.14],
  ['bear',.14,-8.2,-.11,1.06],['tiger',6.43,-6.7,-.79,1.1],
  ['tiger',10.9,-1.02,-1.52,.94],['bear',8.3,4.5,-2.1,.91],
  ['tiger',3.6,7.04,-2.74,.84],['tiger',-3.73,7.1,2.69,.93],
  ['bear',-7.23,4.6,1.97,.91],['bear',-5.72,-7.48,.55,1.03]
]
// Read the footfall from travelled distance. This keeps all four feet in
// phase after a seek. The paired paws use different timing from the hoofs.
export function puppetAt(t,i){
  const [kind,x,z,a,scale]=positions[i]
  const bear=kind==='bear',side=Math.sign(x),lag=(i%4)*.51
  const arrive=smooth(t,-31+lag,-4+lag),leave=smooth(t,28.4+lag,48.9+lag)
  const entry=(1-arrive)*11.8,exit=leave*12.6
  const look=smooth(t,23.36+lag,29.25+lag)
  const from=-side*PI*.5,to=side*PI*.5
  const shortest=v=>Math.atan2(sin(v),cos(v))
  const yaw=a+shortest(from-a)*(1-smooth(arrive,.74,1))+shortest(to-a)*look
  const advance=(11.8-entry+exit)/scale
  const turn=look*(1-look)*4
  const phase=PI*advance/(bear?.356:.422)+i+.87*PI*look
  const step=Math.min(1,sin(PI*arrive)+sin(PI*leave)+.57*turn)
  const dim=smooth(t,-29+lag,-12+lag)*(1-smooth(t,39,49))
  return {x:x+(entry+exit)*side,z,yaw,step,phase,dim}
}
function puppetCloth(mat,bear,rhino,walk){
  // Only body vertices carry the walk uniform. The head is attached to the
  // moving shoulders and nods about its own joint, clear of the foot masks.
  mat.customProgramCacheKey=()=> 'cloth-figure-'+(bear?'bear':rhino?'rhino':'tiger')
  mat.onBeforeCompile=shader=>{
    shader.uniforms.walk=walk
    shader.vertexShader='uniform vec4 walk; varying vec3 clothAt;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
      clothAt=position;
      float toe=1.-smoothstep(.11,${bear?'.64':'.76'},position.y);
      float side=position.x<0.?-1.:1.;
      float offset=${bear?'0.':'(position.z<0.?1.61:0.)'};
      float wave=side*sin(walk.x+offset);
      float lift=side*cos(walk.x+offset);
      float paw=walk.y*toe*${bear?'1.':'(1.-smoothstep(.83,1.03,abs(position.z)))'};
      float forward=lift>0.?.5*wave:asin(clamp(wave,-1.,1.))/3.14159265;
      transformed.z+=paw*forward*${bear?'.356':'.422'};
      transformed.y+=paw*max(0.,lift)*${bear?'.108':'.083'};
      transformed.x+=walk.z*smoothstep(.24,1.38,position.y);
      transformed.y+=walk.w*smoothstep(.25,1.02,position.y);
      ${bear?`float hand=smoothstep(.19,.38,position.z)*smoothstep(.97,1.1,position.y);
        transformed.y+=.121*hand*wave*walk.y;
        transformed.x+=.045*side*hand*lift*walk.y;`:`
        float tail=1.-smoothstep(-1.42,-.91,position.z);
        transformed.x+=tail*(.091+.116*walk.y)*sin(walk.x*.57+position.y*4.);
        transformed.y+=.053*tail*sin(walk.x*.53);`}`)
    shader.fragmentShader='varying vec3 clothAt;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`#include <color_fragment>
      vec3 grain=floor(clothAt*vec3(351.,159.,313.));
      vec3 g=fract(grain*.1031);
      g+=dot(g,g.yzx+33.33);
      float fuzz=fract((g.x+g.y)*g.z);
      float strength=1.-smoothstep(.0018,.0045,length(fwidth(clothAt)));
      diffuseColor.rgb*=1.+(fuzz-.5)*strength*${rhino?'.24':'.48'};`)
  }
}
function masks(parent){
  const shapes={}
  const mesh=(key,mat,p)=>{
    const g=shapes[key]??=rigidPart(key)
    const m=new T.Mesh(g,mat)
    p.add(m);return m
  }
  const shadow=new T.CircleGeometry(1,26).rotateX(-PI/2)
  const shade=new T.MeshBasicMaterial({color:0x070812,opacity:.64,transparent:true,depthWrite:false})
  const puppets=positions.map(([key,x,z,a,scale],i)=>{
    const base=new T.Group()
    base.scale.setScalar(scale);base.name='返场 · '+key+' '+i
    parent.add(base)
    const mat=new T.MeshPhongMaterial({vertexColors:true,alphaHash:true,specular:0x16151d,
      color:i===1?0xccc9cd:0xd5e0ed,side:T.DoubleSide,shininess:12})
    const body=mesh(key,mat,base),bear=key==='bear',rhino=key==='rhino'
    const head=mesh(key+'Head',mat.clone(),body)
    const walk={value:new T.Vector4()}
    puppetCloth(mat,bear,rhino,walk)
    head.position.set(0,bear?1.68:rhino?1.03:1.07,bear?.053:.76)
    const pad=new T.Mesh(shadow,shade)
    base.add(pad)
    pad.position.y=.008
    pad.scale.set(.61,1,bear?.59:1.22)
    if(i===1){
      // Pale fur catches the blue wash but the ears, nose and eyes stay dark.
      for(const node of [body,head]){
        node.geometry=node.geometry.clone()
        const c=node.geometry.attributes.color
        for(let j=0;j<c.count;j++)if(c.getX(j)>.031){
          const v=Math.min(.65,c.getX(j)*6.6)
          c.setXYZ(j,v*.88,v*.93,v)
        }
      }
    }
    return cue=>{
      const {t,bend}=cue
      const p=puppetAt(t,i),{phase,step,dim}=p
      const gait=sin(phase)*step,rock=.011*sin(.97*t+i)+.041*gait
      const lift=.015*sin(t*1.16+i)+.031*step*cos(2*phase)
      base.position.set(p.x,0,p.z)
      base.rotation.y=p.yaw+.025*gait
      walk.value.set(phase,step,rock,lift)
      head.position.x=rock
      head.position.y=(bear?1.68:rhino?1.03:1.07)+lift
      head.rotation.set(.06+.39*bend+.067*sin(t*1.94+i)-.043*gait,.161*sin(t*.83+i),.04*gait)
      mat.emissive.setRGB(.017,.021,.031).multiplyScalar(dim)
      head.material.emissive.copy(mat.emissive)
      head.material.opacity=mat.opacity=dim
      base.visible=dim>.001
    }
  })
  return cue=>{for(const set of puppets)set(cue)}
}

function whiteSmoke(parent,u){
  const g=new T.InstancedBufferGeometry(),plane=new T.PlaneGeometry(2,2)
  g.setAttribute('position',plane.attributes.position)
  g.index=plane.index
  // Four practical ports just below the rim, followed by a low blanket.
  const starts=[]
  for(let i=0;i<316;i++)starts.push(i%4,(i*.61803399)%1,(i*.29289322)%1,(i*.38192773)%1)
  g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(starts),4))
  g.instanceCount=starts.length/4
  const m=new T.ShaderMaterial({uniforms:{mist:u.mist,clock:{value:0},haze:{value:0}},
    transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 seed;
      uniform float clock,haze;
      varying vec2 uvFog,pos;
      varying float power;
      void main(){
        float jet=1.-step(.62,seed.w);
        float life=mix(6.6,3.21,jet);
        float start=seed.y*mix(12.8,6.4,jet)+.18*seed.x;
        float t=clock-start;
        if(t<0.||t>life){gl_Position=vec4(2.,2.,2.,1.);return;}
        float f=t/life;
        float a=seed.x*1.570796+.41;
        vec2 source=vec2(cos(a),sin(a));
        vec2 side=vec2(source.y,-source.x);
        float spread=(seed.z-.5)*3.8;
        vec2 xz=source*(3.42-t*.94)+side*(spread+.72*sin(seed.w*12.+t*.9)*t);
        xz+=vec2(.48,-.15)*t+source*(1.-jet)*(seed.w*3.1-2.3);
        float height=.01+jet*(1.-exp(-t*2.7))*(1.46+seed.z*1.97)+.24*t;
        float size=.34+(1.-exp(-t*1.16))*(1.04+1.14*seed.z)+.41*t;
        vec4 mv=modelViewMatrix*vec4(xz.x,height,xz.y,1.);
        mv.xy+=position.xy*vec2(size*1.24,size);
        pos=position.xy;
        uvFog=vec2(seed.y*3.74,seed.w*5.19)+vec2(t*.066,-.104*t);
        power=haze*smoothstep(0.,.13,t)*(1.-smoothstep(.27,1.,f))*(.26+.22*jet);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform sampler2D mist;
      varying vec2 uvFog,pos;
      varying float power;
      void main(){
        float noise=texture2D(mist,uvFog+pos*.22).r;
        noise=.69*noise+.31*texture2D(mist,uvFog*.72+pos*.53).r;
        float edge=max(0.,1.-dot(pos,pos));
        vec3 color=mix(vec3(.119,.174,.291),vec3(.78,.886,1.12),noise);
        gl_FragColor=vec4(color,power*edge*edge*smoothstep(.12,.7,noise));
      }`})
  const plumes=new T.Mesh(g,m)
  plumes.frustumCulled=false;plumes.renderOrder=5;plumes.name='返场 · 台口白烟'
  parent.add(plumes)
  return ({t,smoke})=>{
    plumes.visible=smoke>0&&t<38.3
    m.uniforms.clock.value=t-18.55
    m.uniforms.haze.value=smoke
  }
}
export function curtainCall(scene,u){
  const root=new T.Group()
  scene.add(root);root.position.y=deck.y;root.name='谢幕 · 围台'
  const dress=masks(root),smoke=whiteSmoke(root,u)
  const rail=new T.Group()
  root.add(rail);rail.name='谢幕 · 台口'
  const well=new T.MeshPhongMaterial({color:0x121723,side:T.DoubleSide})
  const lip=new T.MeshBasicMaterial({color:0x6ff4ed})
  for(let i=0;i<4;i++){
    const p=new T.Group()
    p.rotation.y=PI*i*.5;rail.add(p)
    const wall=new T.Mesh(new T.BoxGeometry(9.64,2.74,.046),well)
    wall.position.set(0,-1.377,deck.half+.025);p.add(wall)
    const seam=new T.Mesh(new T.BoxGeometry(9.7,.019,.033),lip)
    seam.position.set(0,.009,deck.half+.048);p.add(seam)
  }
  // Keep the insert clear. The glints on the deck are the settled paper
  // from the encore, with a central opening exactly matching the lift.
  const geo=new T.BufferGeometry(),pos=[],colors=[]
  let state=241219
  const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
  for(let i=0;i<31000;i++){
    const x=(random()-.5)*55,z=(random()-.5)*29
    if(Math.max(Math.abs(x),Math.abs(z))<4.92)continue
    if(random()<.18+.16*sin(x*.82+z*.38))continue
    pos.push(x,.018+.037*random(),z)
    const k=.24+.47*random()
    colors.push(k*(i%4===0?1:.5),k*(i%6===0?.48:.72),k)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const foil=new T.Points(geo,new T.PointsMaterial({size:.069,transparent:true,depthWrite:false,vertexColors:true}))
  root.add(foil)
  return q=>{
    const c=q.curtain
    root.visible=!!c
    if(!c)return
    dress(c);smoke(c)
    rail.visible=c.light>.001
    lip.color.setRGB(.26,.91,.94).multiplyScalar(.69*c.light)
    foil.material.opacity=c.wave
    foil.visible=c.wave>.001
  }
}
