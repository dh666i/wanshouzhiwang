import * as T from './lib/three.module.min.js'
import {apronLamps,eaveLamps,lampY} from './layout.js'
import {preludeGLSL,crossingGLSL,barFrames} from './diamond-light.js'

// Scatter each central ray separately. Neighbouring lamps can aim in
// opposite directions at a bend. Connecting their edges creates bright
// creases at grazing angles. The quads here run along one shaft only.
export function diamondAir(parent,u){
  const source=[],bars=[],targets=[]
  for(const [lane,row] of [apronLamps,eaveLamps,eaveLamps].entries()){
    const lip=lane===0?0:.22
    for(const [i,[x,z,nx,nz]] of row.entries()){
      source.push(x+lip*nx,lampY[lane],z+lip*nz)
      bars.push(nx,nz,i/row.length,lane)
      targets.push(...barFrames[i])
    }
  }
  const g=new T.InstancedBufferGeometry()
  const strip=new T.PlaneGeometry(2,1,1,8)
  g.index=strip.index
  g.setAttribute('position',strip.attributes.position)
  g.setAttribute('source',new T.InstancedBufferAttribute(new Float32Array(source),3))
  g.setAttribute('bar',new T.InstancedBufferAttribute(new Float32Array(bars),4))
  g.setAttribute('crossFrame',new T.InstancedBufferAttribute(new Float32Array(targets),4))
  g.instanceCount=bars.length/4
  const m=new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    vertexShader:`
      ${preludeGLSL}
      ${crossingGLSL}
      attribute vec3 source;
      attribute vec4 bar,crossFrame;
      uniform float level;
      uniform vec4 motorPattern;
      varying vec3 world,light;
      varying vec4 shaft;
      varying float joinLight;
      void main(){
        float lane=bar.w,depth=position.y+.5;
        float offset=roseOffset(bar.z,lane);
        float nearBank=roseNearest(bar.z);
        float paired=roseJoin(nearBank,lane);
        float lockOn=roseLock(nearBank,lane);
        float lobe=roseBank(offset,lane);
        float drive=1.-clamp(dot(motorPattern,vec4(1.)),0.,1.);
        float gain=level*pinkSweep.w*drive*(1.-pinkArc.y);
        // Cool washes carry more green and blue into the additive pass.
        gain*=1.-.35*pinkAir.y;
        float coverage=gain*(lobe+paired);
        if(coverage<.002){
          gl_Position=vec4(2.,2.,2.,1.);
          return;
        }
        gain*=smoothstep(.002,.009,coverage);
        float energy=pinkSweep.z;
        float top=step(1.5,lane);
        float down=1.-abs(lane-1.);
        vec3 N=vec3(bar.x,0.,bar.y);
        vec3 delta=roseMeeting(crossFrame,nearBank)-source;
        vec3 ray=roseRay(N,lane,offset,delta,lockOn);
        float meet=length(delta);
        float reach=mix(78.+26.*energy,53.+17.*energy,down);
        float beyond=mix(38.,23.,down)+14.*energy;
        // The row at 3/8 is the shared crossing. Continue both rays through it.
        float travel=meet*min(1.,depth/.375)+beyond*max(0.,(depth-.375)/.625);
        float along=max(.104,mix(reach*depth,travel,lockOn));
        vec3 centre=source+ray*along;
        vec3 eye=cameraPosition-source;
        vec3 edge=cross(eye,ray);
        float sideView=length(edge)/max(.001,length(eye));
        edge=length(edge)>.00001?normalize(edge):vec3(bar.y,0.,-bar.x);
        // Signed distances interpolate without the diagonal crease of
        // normalised UVs. Both shoulders fade to zero before the quad ends.
        float radius=.52+along*(.172+.052*pinkArc.w)+lockOn*min(2.3,.103*along);
        float across=position.x*radius;
        world=centre+edge*across;
        vec4 mv=viewMatrix*vec4(world,1.);
        gl_Position=projectionMatrix*mv;
        shaft=vec4(across,radius,depth,along-meet);
        joinLight=paired*lockOn;
        float foot=1.-step(.5,lane);
        float swing=mix(.94-.5*pinkArc.x,.12+.96*pinkArc.x,foot);
        float core=exp(-offset*offset*3400.);
        float shine=.048+.17*core;
        float feather=swing*energy*(.41+.28*core+.08*pinkAir.w)*lobe;
        vec3 base=roseTint(lane,shine)*feather*(1.-.3*down-.14*top);
        vec3 dye=mix(vec3(1.,.137,.055),vec3(1.,.035,.173),down);
        dye=mix(dye,vec3(.32,.68,1.),pinkAir.y*(.76+.24*down));
        float ribbon=paired*(.24+.42*energy+.082*pinkAir.w);
        // A small group of lamps travels with the bank. Keep the brightest
        // part centred across several fixtures, even at a corner.
        float crest=exp(-nearBank*nearBank*10900.);
        ribbon*=.63+1.42*crest;
        // Distribute the flux over the growing beam width. Reduce the
        // energy of overlapping bars seen along the axis of the fan.
        float flux=(.17+.24*sideView)*(1.+.36*down)/(.92+.43*radius);
        light=gain*flux*(base*(1.-.51*lockOn)+dye*ribbon);
      }
    `,
    fragmentShader:`
      uniform sampler2D mist;
      uniform float media;
      varying vec3 world,light;
      varying vec4 shaft;
      varying float joinLight;
      void main(){
        float x=shaft.x/shaft.y;
        float r2=x*x;
        float shoulder=.21*exp(-14.*r2)+.51*exp(-5.6*r2)+.36*exp(-2.15*r2);
        shoulder*=1.-smoothstep(.5,1.,r2);
        float depth=shaft.z;
        float fadeOut=(1.-smoothstep(.48,1.,depth))*smoothstep(-.1,2.6,world.y);
        fadeOut*=smoothstep(2.,14.,distance(world,cameraPosition));
        // Use a common moving density field through the crossing. Its
        // detail stays in the haze when the viewer turns their head.
        vec2 uv=world.xy*.023+world.zy*vec2(.014,.008)+vec2(-.016,.009)*media;
        float mistA=texture2D(mist,uv).r;
        float mistB=texture2D(mist,uv*3.47+vec2(.021,-.017)*media+.18*mistA).r;
        float density=(.22+1.42*mistA)*(.54+.94*mistB);
        float gap=shaft.w+1.32*(mistA-.5);
        float bloom=joinLight*exp(-gap*gap*.014);
        float scatter=exp(-depth*1.06)+.36*bloom;
        vec3 rose=mix(light,light*vec3(1.,1.37,1.54),.67*bloom);
        gl_FragColor=vec4(rose*shoulder*scatter*fadeOut*mix(density,.88,.3*bloom),1.);
      }
    `
  })
  m.forceSinglePass=true
  const field=new T.Mesh(g,m)
  field.name='粉钻 · 环场雾光'
  field.frustumCulled=false
  field.layers.set(1)
  field.renderOrder=4
  // Shared indexed strip, one narrow luminous centre and a soft shoulder
  // on either side. Its 3D perimeter stays registered through a corner.
  const points=[],samples=[],quads=[]
  for(const [lane,row] of [apronLamps,eaveLamps,eaveLamps].entries()){
    const lip=lane===0?.13:.34
    for(let i=0;i<=row.length;i++){
      const [x,z,nx,nz]=row[i%row.length]
      for(const across of [-1,-.08,0,.08,1]){
        const n=points.length/3
        points.push(x+nx*lip,lampY[lane],z+nz*lip)
        samples.push(i/row.length,lane,across)
        if(i&&across!==-1)quads.push(n-6,n-1,n,n-6,n,n-5)
      }
    }
  }
  const edge=new T.BufferGeometry()
  edge.setAttribute('position',new T.Float32BufferAttribute(points,3))
  edge.setAttribute('rail',new T.Float32BufferAttribute(samples,3))
  edge.setIndex(quads)
  const rim=new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    vertexShader:`
      ${preludeGLSL}
      ${crossingGLSL}
      attribute vec3 rail;
      uniform float level,pixel;
      uniform vec4 motorPattern;
      varying vec3 rgb;
      varying float across;
      void main(){
        float lane=rail.y;
        float d=roseOffset(rail.x,lane);
        float sweep=roseBank(d,lane);
        float centre=exp(-d*d*1480.);
        float drive=1.-clamp(dot(motorPattern,vec4(1.)),0.,1.);
        float activeRow=mix(.28+.84*pinkArc.x,1.-.52*pinkArc.x,step(.5,lane));
        float echo=roseJoin(roseNearest(rail.x),lane);
        float glow=(sweep*activeRow+.52*echo)*pinkSweep.z;
        float power=(.51+.38*pinkSweep.z+1.43*glow)*(lane==1.?.55:1.);
        float shine=.22+.24*glow+.17*centre;
        across=rail.z;
        vec4 mv=viewMatrix*vec4(position,1.);
        float metre=max(.001,-2.*mv.z/(pixel*projectionMatrix[1][1]));
        float width=max(.58+1.21*glow,6.1*metre);
        mv.y+=across*width;
        float view=smoothstep(2.,8.,-mv.z);
        rgb=roseTint(lane,shine)*level*power*drive*pinkSweep.w*(1.-pinkArc.y)*view;
        gl_Position=projectionMatrix*mv;
      }
    `,
    fragmentShader:`
      varying vec3 rgb;
      varying float across;
      void main(){
        float d=abs(across);
        float core=1.-smoothstep(.018,.072+.36*fwidth(across),d);
        float tail=exp(-4.9*d)*(1.-smoothstep(.61,1.,d));
        gl_FragColor=vec4(rgb*(core*1.64+.36*tail),1.);
      }
    `
  })
  rim.forceSinglePass=true
  const outline=new T.Mesh(edge,rim)
  outline.name='粉钻 · 双层檐灯和台口灯带'
  outline.frustumCulled=false
  outline.layers.set(1)
  outline.renderOrder=4
  field.add(outline)
  parent.add(field)
  return field
}
