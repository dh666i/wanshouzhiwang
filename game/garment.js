import * as T from './lib/three.module.min.js'
import {layers,palette,hairShade} from './figure-data.js'

// Local Blender bake. Mesh coordinates are in tenths of a millimetre.
// A single material palette per performer avoids a draw call per detail.
const fabricNames=Object.keys(palette)
function decode(data){
  if(typeof Uint8Array.fromBase64==='function')return Uint8Array.fromBase64(data)
  const str=atob(data),bytes=new Uint8Array(str.length)
  for(let i=0;i<str.length;i++)bytes[i]=str.charCodeAt(i)
  return bytes
}
function geometry([vertices,indices,wideCount,ribbon]){
  const raw=decode(vertices),d=new DataView(raw.buffer,raw.byteOffset,raw.byteLength)
  const n=raw.length/16,positions=new Float32Array(n*3),normals=new Int8Array(n*3)
  const bone=new Uint8Array(n*4),weight=new Uint8Array(n*4),cloth=new Uint8Array(n*2)
  for(let i=0,j=0;i<n;i++,j+=16){
    for(let k=0;k<3;k++){
      positions[3*i+k]=d.getInt16(j+k*2,true)*.0001
      normals[3*i+k]=raw[j+6+k]
      bone[4*i+k]=raw[j+9+k]
    }
    weight[4*i]=255-raw[j+12]-raw[j+13]
    weight[4*i+1]=raw[j+12];weight[4*i+2]=raw[j+13]
    cloth[2*i]=raw[j+14];cloth[2*i+1]=raw[j+15]
  }
  const g=new T.BufferGeometry()
  const att=(id,a,size,norm=false)=>g.setAttribute(id,new T.BufferAttribute(a,size,norm))
  att('position',positions,3)
  att('normal',normals,3,true)
  att('skinIndex',bone,4)
  att('skinWeight',weight,4,true)
  att('fabric',cloth,2)
  if(ribbon)att('ribbon',decode(ribbon),4,true)
  const ix=decode(indices)
  g.setIndex(new T.BufferAttribute(new Uint16Array(ix.buffer,ix.byteOffset,ix.byteLength/2),1))
  g.userData.wideCount=wideCount
  return g
}
export function garmentDetail(g,close){
  g.setDrawRange(0,close?g.index.count:g.userData.wideCount)
}
// The Blender export keeps the exterior fibres contiguous, but a chunk
// boundary can split a guide. Follow edges of equal v, not the order of
// the indices in the bake. Use one chord across the whole row. Independent
// slopes on each side of the arched strip can disagree about which edge
// faces the viewer, causing the tips to sparkle as they turn.
// Store a signed vector across the strip in units of .125 mm. A tapered
// last row can quantise to one point, so allow a zero-width endpoint.
function splitFibres(g){
  const ix=g.index.array,{fabric,ribbon,position}=g.attributes
  const role=fabricNames.indexOf('filament')
  let begin=0,layer=0,left,right
  function edge(a,b){
    if(ribbon.getY(a)!==ribbon.getY(b))return
    const du=ribbon.getX(b)-ribbon.getX(a)
    if(du>.01){right[a]=b+1;left[b]=a+1}
    if(du<-.01){right[b]=a+1;left[a]=b+1}
  }
  for(let i=0;i<ix.length;i+=3){
    const fine=+(fabric.getX(ix[i])===role)
    if(fine!==layer){
      if(i>begin)g.addGroup(begin,i-begin,layer)
      begin=i
      layer=fine
    }
    if(!fine)continue
    if(!left){
      left=new Uint16Array(position.count)
      right=new Uint16Array(position.count)
    }
    const a=ix[i],b=ix[i+1],c=ix[i+2]
    edge(a,b);edge(b,c);edge(c,a)
  }
  if(!left)return false
  g.addGroup(begin,ix.length-begin,layer)
  const cross=new Int8Array(position.count*3)
  // A .1 mm position grid can collapse both sides of a fine strand.
  // Record only the affected rows. The tips are meant to taper to zero.
  const gaps=[]
  for(let a=0;a<position.count;a++){
    if(left[a]||fabric.getX(a)!==role)continue
    let b=a
    while(right[b])b=right[b]-1
    const scale=b===a?0:8000/(ribbon.getX(b)-ribbon.getX(a))
    for(let k=0;k<3;k++){
      const v=Math.round((position.array[3*b+k]-position.array[3*a+k])*scale)
      const value=Math.max(-127,Math.min(127,v))
      for(let j=a;j>=0;j=right[j]-1)cross[3*j+k]=value
    }
    if(ribbon.getY(a)>1/255&&ribbon.getY(a)<1&&!cross[3*a]&&!cross[3*a+1]&&!cross[3*a+2])gaps.push(a)
  }
  if(gaps.length){
    // Find a chord on the same guide via actual triangle adjacency.
    // Never borrow from an overlapping lock. A lone vertex at a chunk
    // boundary needs the full chord, a collapsed row needs a fine wisp.
    const neighbours=new Uint16Array(position.count)
    for(const {start,count,materialIndex} of g.groups){
      if(materialIndex!==1)continue
      for(let i=start;i<start+count;i++){
        const a=ix[i],b=ix[i%3===2?i-2:i+1]
        // Work towards the middle to cross two consecutive quantised
        // rows without cycling back to the tip.
        const da=Math.abs(ribbon.getY(a)-.5),db=Math.abs(ribbon.getY(b)-.5)
        if(db<da||cross[3*b]||cross[3*b+1]||cross[3*b+2])neighbours[a]=b+1
        if(da<db||cross[3*a]||cross[3*a+1]||cross[3*a+2])neighbours[b]=a+1
      }
    }
    for(const a of gaps){
      let b=-1
      for(let j=a;j>=0&&b<0;j=right[j]-1)b=neighbours[j]-1
      while(b>=0&&!cross[3*b]&&!cross[3*b+1]&&!cross[3*b+2])b=neighbours[b]-1
      if(b<0)continue
      const scale=right[a]?1/Math.max(Math.abs(cross[3*b]),Math.abs(cross[3*b+1]),Math.abs(cross[3*b+2])):1
      for(let k=0;k<3;k++){
        const value=Math.round(cross[3*b+k]*scale)
        for(let j=a;j>=0;j=right[j]-1)cross[3*j+k]=value
      }
    }
  }
  g.setAttribute('lockWidth',new T.BufferAttribute(cross,3))
  return true
}
// The parade shares one mesh per part. Keep the finish of each inlay in
// two normalised bytes so metal, linen and hide share a single draw.
export function rigidPart(key,withFinish=false){
  const chunks=layers['prop_'+key]
  if(chunks.length!==1)throw new Error('Expected one ensemble mesh: '+key)
  const g=geometry(chunks[0]),fabric=g.attributes.fabric
  const colors=new Float32Array(fabric.count*3)
  const swatches=fabricNames.map(k=>new T.Color(palette[k][0]))
  const finish=withFinish?new Uint8Array(fabric.count*2):null
  for(let i=0;i<fabric.count;i++){
    const c=swatches[fabric.getX(i)],shade=fabric.getY(i)/200
    colors.set([c.r*shade,c.g*shade,c.b*shade],3*i)
    if(finish){
      const [,metal,rough]=palette[fabricNames[fabric.getX(i)]]
      finish[2*i]=Math.round(metal*255)
      finish[2*i+1]=Math.round(rough*255)
    }
  }
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  if(finish)g.setAttribute('alloy',new T.BufferAttribute(finish,2,true))
  for(const k of ['fabric','skinIndex','skinWeight'])g.deleteAttribute(k)
  return g
}
// The ensemble uses the real overhead key and the same batched mesh for
// skin, hair and jewellery. Replace only the hair's plastic highlight.
// Keep the Phong programme for fog, the live lights and aerial alpha hash.
export class CastHeadMaterial extends T.MeshPhongMaterial{
  customProgramCacheKey(){return 'atelier/cast-hair'}
  onBeforeCompile(shader){
    const data='centroid varying vec3 castAxis; centroid varying vec2 castUV;\n'
    shader.vertexShader=data+'attribute vec4 ribbon;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
      castUV=ribbon.xy;
      vec2 k=ribbon.zw*2.-1.;
      vec3 along=vec3(k,1.-abs(k.x)-abs(k.y));
      along.xy-=sign(k)*max(0.,-along.z);
      #ifdef USE_INSTANCING
        along=mat3(instanceMatrix)*along;
      #endif
      castAxis=normalize(mat3(modelViewMatrix)*along);`)
    shader.fragmentShader=data+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
      // Suppress unresolved fibres before they can shimmer on a wide shot.
      float u=castUV.x, t=castUV.y;
      float wave=53.1*u+1.37*sin(14.*u+3.4*t)+1.61*t;
      float footprint=fwidth(u);
      float fine=1.-smoothstep(.83,3.5,max(42.*footprint,fwidth(wave)));
      float hairs=1.-smoothstep(.076,.31,footprint);
      vec3 eye=normalize(vViewPosition);
      float edge=pow(1.-clamp(dot(normal,eye),0.,1.),2.);
      #if NUM_DIR_LIGHTS > 0
        vec3 key=directionalLights[0].direction;
        vec3 hue=directionalLights[0].color;
        vec3 power=hue/(vec3(1.)+.52*hue);
        if(t>.001){
          vec3 axis=castAxis*inversesqrt(max(.0001,dot(castAxis,castAxis)));
          vec3 halfDir=key+eye;
          halfDir*=inversesqrt(max(.001,dot(halfDir,halfDir)));
          float a=dot(axis,halfDir)+hairs*(.065*sin(5.*u+4.1*t)+.031*fine*cos(wave));
          float gloss=mix(16.,37.,hairs);
          float spec0=exp(-gloss*(a-.116)*(a-.116))*sqrt(gloss/37.);
          float spec1=exp(-17.*(a+.17)*(a+.17));
          float grain=1.+.18*fine*cos(wave)+.125*hairs*sin(22.*u-4.*t);
          float fibres=mix(1.,.79+.21*smoothstep(.0,.16,min(u,1.-u)),hairs);
          float root=smoothstep(0.,.34,t);
          float light=.25+.75*max(0.,dot(normal,key));
          // Indirect light supplies the darker side of each bundle.
          // Scale by the real diffuse colour so the whole line blacks out.
          vec3 bounce=reflectedLight.indirectDiffuse;
          vec3 main=reflectedLight.directDiffuse;
          vec3 body=(1.14*bounce+1.21*main)*(.73+.27*root)*grain;
          vec3 glint=(vec3(.049,.051,.059)*spec0+vec3(.043,.033,.031)*spec1);
          float occlusion=smoothstep(.00023,.011,dot(diffuseColor.rgb,vec3(.25,.61,.14)));
          vec3 flare=glint*(.42+.58*root)*light+vec3(.025,.023,.032)*edge;
          // A narrow grazing return from the opposite truss, carried
          // by the live key so a blackout still extinguishes it. The
          // hair tie and the tips read against a dark seat bank without
          // painting a white outline around the whole head.
          vec3 fill=normalize(vec3(-key.x,.45+abs(key.y),-key.z));
          float lobe=pow(max(0.,dot(normal,fill)),2.);
          float grazing=smoothstep(.08,.85,edge)*(.19+.81*lobe);
          float back=dot(axis,fill+eye);
          vec3 bounceTint=vec3(.048,.056,.086)*(.31+.69*root);
          float deep=smoothstep(.00004,.0027,dot(diffuseColor.rgb,vec3(.23,.5,.27)));
          vec3 rim=bounceTint*deep*(.38+.62*hairs)*(grazing+.48*lobe*exp(-9.*back*back));
          outgoingLight=fibres*(body+power*flare*occlusion*(.63+.37*hairs)*grain)+.78*totalEmissiveRadiance;
          outgoingLight+=fibres*power*rim*grain;
        }else if(u>.99){
          // Warm wrap under the chin, ears and cheek in hard top light.
          float wrap=1.-smoothstep(-.52,.32,dot(normal,key));
          outgoingLight+=diffuseColor.rgb*power*vec3(.085,.054,.043)*wrap;
        }
      #endif
      #include <opaque_fragment>`)
  }
}
const vertexShader=`
#include <skinning_pars_vertex>
uniform vec2 cageLook;
uniform mat4 cageHip;
#ifdef DESERT_LINEN
uniform vec2 linen;
#endif
#ifdef COAT_TAILS
uniform vec3 train;
#endif
attribute vec2 fabric;
#ifdef HEAD_SHADE
  attribute float hairContact;
#endif
#ifdef HAIR_FLOW
  attribute vec4 ribbon;
  uniform float sweptBack;
  centroid varying vec2 strandUV;
  centroid varying vec3 strandAxis;
#endif
#ifdef FINE_FIBRES
  attribute vec3 lockWidth;
  uniform float rasterHeight;
  centroid varying vec2 footprintPx;
#endif
#if defined(HAIR_FLOW) || defined(ROSE_FRAME)
  uniform vec2 breeze;
#endif
uniform vec4 swatch[${fabricNames.length}];
uniform float polish[${fabricNames.length}];
// An MSAA sample can touch just the tapered tip of a lock or an ear
// wire. Interpolate all shading data inside that triangle, including AO.
centroid varying vec3 nWorld,pWorld,vRest;
centroid varying vec4 surface;
centroid varying vec3 finish;
void main(){
  #include <skinbase_vertex>
  #include <beginnormal_vertex>
  #include <begin_vertex>
  // Fine locks share a smooth head normal at a distance. Isolated ribbons
  // otherwise catch the full rim light for a single pixel as the head turns.
  if(fabric.x>2.5&&fabric.x<5.5){
    vec3 scalp=normalize((position-vec3(0.,1.651,.007))*vec3(1.58,.93,1.));
    if(dot(objectNormal,scalp)<0.)objectNormal=-objectNormal;
    objectNormal=normalize(mix(scalp,objectNormal,fabric.x>4.5?.21:.46));
  }
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  #ifdef ROSE_FRAME
    if(abs(fabric.x-${fabricNames.indexOf('chain')}.0)<.5){
      // Offsets from the two hinge pins. The fall is in the body's
      // vertical frame even as the head pitches. Derive the small
      // pendulum motion from show time so a seek gives the same pose.
      float drop=max(0.,1.61-position.y);
      float sway=.067*sin(1.68*breeze.x+position.x*5.)+.024*sin(breeze.x*.93);
      vec3 down=normalize(vec3(sway,-1.,.035+.053*cos(breeze.x*1.85)));
      transformed+=drop*(down+mat3(boneMatX)*vec3(0.,1.,0.));
    }
  #endif
  #ifdef HAIR_FLOW
    strandUV=ribbon.xy;
    vec2 xy=ribbon.zw*2.-1.;
    vec3 axis=vec3(xy,1.-abs(xy.x)-abs(xy.y));
    axis.xy-=sign(xy)*max(0.,-axis.z);
    strandAxis=normalize(mat3(modelMatrix)*mat3(skinMatrix)*axis);
    // The main motion comes from the fringe bone. Only unsupported
    // ends trail it. All vertices across a lock share a slow wave, and
    // rigid roots and the short undercut remain attached to the head.
    float phase=position.x*36.+position.z*24.+position.y*10.;
    float tip=smoothstep(.45,.99,ribbon.y)*smoothstep(1.536,1.67,position.y);
    // The side of the comb is held under the rigid spectacle arm.
    // Release the tips again past the hook, over the occiput.
    float side=smoothstep(.061,.091,abs(position.x));
    float rail=1.-smoothstep(.018,.049,abs(position.y-1.665-.94*position.z));
    float contact=side*rail*smoothstep(-.057,-.025,position.z);
    tip*=1.-.965*sweptBack*contact;
    float gust=sin(breeze.x+phase)+.43*sin(breeze.x*1.73-phase*.64);
    vec3 ripple=vec3(gust*.81,.31*cos(breeze.x*.76+phase),.57*gust+.41);
    // Bend in the same space as the guide. On a deep bow a vertical
    // offset in body space can otherwise push the fringe into the head.
    transformed+=mat3(skinMatrix)*ripple*tip*breeze.y*(fabric.x>4.5?1.:.66);
  #endif
  #ifdef DESERT_LINEN
    float below=1.-smoothstep(.63,1.03,position.y);
    float drape=linen.x*below;
    transformed.y=mix(transformed.y,.447+.017*sin(33.*position.x),drape);
    transformed.x*=1.+.72*drape;
    transformed.z+=drape*.127;
    transformed.y=max(.009,transformed.y);
    transformed.x-=linen.y*(.25+.13*below);
    transformed.z+=linen.y*(.19+.08*sin(13.*position.y));
  #endif
  bool pant=abs(fabric.x-${fabricNames.indexOf('trouser')}.0)<.5||abs(fabric.x-${fabricNames.indexOf('leather')}.0)<.5;
  if(cageLook.x>.5&&pant&&position.y>.43&&position.y<.98){
    // Fit the saddle inside the rigid belt even in the deepest crouch.
    vec3 local=transpose(mat3(cageHip))*(transformed-cageHip[3].xyz);
    float hold=smoothstep(-.182,-.111,local.y);
    float radius=length((local.xz+vec2(0.,.008))/vec2(.195,.149));
    float lower=1.-smoothstep(.69,.806,position.y);
    local.y-=max(0.,local.y+.122)*lower*hold;
    hold*=1.-lower;
    local.xz*=mix(1.,1./max(1.,radius),hold);
    transformed=(cageHip*vec4(local,1.)).xyz;
  }
  #ifdef COAT_TAILS
    // Fold the split train round the thighs and gather it above the
    // platform as the hips sink into the cushion. Leave the waist pinned.
    float spread=train.x*(1.-smoothstep(.64,1.035,position.y));
    float fold=train.y*(1.-smoothstep(.57,1.035,position.y));
    float front=smoothstep(-.12,.135,position.z);
    transformed.x+=(fold*.111+spread*.081)*sin(position.x*5.7);
    transformed.z+=fold*(.18+.5*position.z)+spread*front*(.097+.155*train.z);
    transformed.y+=fold*(.055+.5*max(0.,.63-position.y));
    float cushion=1.-smoothstep(.38,.66,abs(transformed.x));
    float drape=.466-.07*front+.023*sin(21.*position.x);
    transformed.y+=max(0.,drape-transformed.y)*cushion*smoothstep(.18,.87,train.y);
  #endif
  vec4 p=modelMatrix*vec4(transformed,1.);
  pWorld=p.xyz;
  vRest=position;
  nWorld=normalize(mat3(modelMatrix)*objectNormal);
  surface=swatch[int(fabric.x)];
  // Thin filaments resolve as the body colour at a distance.
  if(fabric.x>4.5&&fabric.x<5.5){
    float resolve=smoothstep(.31,1.29,projectionMatrix[1][1]/max(.05,distance(cameraPosition,p.xyz)));
    // Fine wisps within the same fringe should keep their pigment. Only
    // let a small fraction of the brighter filament tint reach the tips.
    surface.rgb=mix(swatch[${fabricNames.indexOf('hair')}].rgb,surface.rgb,.055+.16*resolve);
  }
  finish=vec3(polish[int(fabric.x)],fabric.y/200.,fabric.x);
  #ifdef HEAD_SHADE
    // A soft shadow in rest space for this haircut, with a small warm
    // return at the skin. Ear hardware and hands carry a zero mask.
    finish.y*=1.-.76*hairContact;
    surface.rgb*=vec3(1.,1.-.103*hairContact,1.-.136*hairContact);
  #endif
  gl_Position=projectionMatrix*viewMatrix*p;
  #ifdef FINE_FIBRES
    // Extend the support of the pixel filter in screen space. No
    // change to depth, actual tip positions or the skinned normal.
    vec3 eye=(viewMatrix*p).xyz;
    vec3 axisEye=mat3(viewMatrix)*strandAxis;
    vec3 spanEye=mat3(viewMatrix)*mat3(modelMatrix)*mat3(skinMatrix)*(lockWidth*.000125);
    vec2 at=eye.xy/max(.01,-eye.z);
    vec2 along=axisEye.xy+at*axisEye.z;
    vec2 perp=vec2(-along.y,along.x)*inversesqrt(max(.00001,dot(along,along)));
    float width=dot(perp,spanEye.xy+at*spanEye.z);
    float radius=.25*abs(width)*rasterHeight*projectionMatrix[1][1]/max(.01,-eye.z);
    float edge=2.*ribbon.x-1.;
    float expand=.61*smoothstep(.02,.19,-eye.z);
    vec2 offset=perp*sign(width)*edge*expand*(2.*gl_Position.w/rasterHeight);
    offset.x*=projectionMatrix[0][0]/projectionMatrix[1][1];
    gl_Position.xy+=offset;
    footprintPx=vec2(radius,edge*(radius+expand));
  #endif
}`
const fragmentShader=`
uniform vec3 accent;
uniform vec3 levels;
uniform float sparkle;
uniform float courtLook;
uniform float core;
uniform float duneBlue;
uniform vec2 paradeLook;
uniform vec2 cageLook;
centroid varying vec3 nWorld,pWorld,vRest;
centroid varying vec4 surface;
centroid varying vec3 finish;
#ifdef HAIR_FLOW
  centroid varying vec2 strandUV;
  centroid varying vec3 strandAxis;
  uniform float sweptBack;
  uniform vec4 swatch[${fabricNames.length}];
#endif
#ifdef FINE_FIBRES
  centroid varying vec2 footprintPx;
#endif
float noise3(vec3 p){
  vec3 a=fract(p*.1031);
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float spec(vec3 n, vec3 v,vec3 l,float r){
  float h=clamp(dot(n,normalize(l+v)),0.,1.);
  return pow(h,mix(230.,8.,sqrt(r)))*smoothstep(-.04,.31,dot(n,l));
}
void main(){
  vec3 n=nWorld*inversesqrt(max(.00001,dot(nWorld,nWorld)));
  vec3 v=normalize(cameraPosition-pWorld);
  if(dot(n,v)<0.&&(finish.z<2.5||finish.z>5.5))n=-n;
  float rough=finish.x,ao=finish.y,metal=surface.a;
  bool hair=finish.z>2.5&&finish.z<5.5;
  bool skin=finish.z<2.5;
  vec3 base=surface.rgb;
  bool wool=abs(finish.z-${fabricNames.indexOf('coat')}.0)<.5||abs(finish.z-${fabricNames.indexOf('trouser')}.0)<.5;
  if(wool){
    // A matte twill with a softer grazing response than the satin lapels.
    float slub=(vRest.x+vRest.z-.72*vRest.y)*1770.;
    float resolved=1.-smoothstep(.72,3.1,fwidth(slub));
    base*=.98+resolved*.064*sin(slub);
    rough=max(rough,.64);
  }
  if(cageLook.x>.5){
    float fabric=floor(finish.z+.5);
    if(fabric==${fabricNames.indexOf('coat')}.||fabric==${fabricNames.indexOf('satin')}.){
      float fold=sin(vRest.y*112.+sin(vRest.x*24.)*2.+vRest.z*27.);
      float elbow=1.-smoothstep(.03,.16,abs(vRest.y-1.09));
      base*=.84+fold*(.027+.072*elbow);
      base*=.79+.21*smoothstep(.98,1.24,vRest.y);
    }
    if(fabric==${fabricNames.indexOf('scarlet')}.)
      base*=.89+.11*sin(371.*vRest.y+vRest.x*22.);
  }
  if(courtLook>.5){
    // Bands of scarlet velvet run between the rivet rows. Work in the
    // unposed garment so the pattern follows the sleeve and pleats.
    float fabric=floor(finish.z+.5);
    if(fabric==${fabricNames.indexOf('coat')}.&&vRest.y>.963){
      float band=abs(fract(abs(vRest.x)*14.6+.39)-.5);
      base=mix(base,vec3(.334,.009,.017),smoothstep(.178,.24,band));
    }
    if(fabric==${fabricNames.indexOf('cloth')}.&&vRest.y>1.11){
      float bar=sin(91.*(vRest.x+vRest.y*.56));
      base*=mix(.021,1.,smoothstep(-.18,.18,bar));
    }
  }
  float fres=pow(1.-clamp(dot(n,v),0.,1.),3.);
  vec3 p=vRest*1000.;
  float weave=1.-smoothstep(.6,3.8,length(fwidth(p)));
  float grain=noise3(floor(p*1.23))-.5;
  float nap=sin((p.x+p.z)*2.6)*sin((p.y-.4*p.z)*3.25);
  base*=1.+weave*(grain*(skin?.021:.083)+(hair||skin?0.:.056*nap));
  vec3 a=normalize(vec3(-.55,.93,.69));
  vec3 b=normalize(vec3(.71,.27,.53));
  vec3 back=normalize(vec3(.5,.76,-.66));
  vec3 warm=vec3(1.,.904,.82);
  vec3 ice=vec3(.61,.795,1.);
  vec3 tint=mix(warm,accent,.35);
  float ka=max(0.,dot(n,a)),kb=max(0.,dot(n,b)),kr=max(0.,dot(n,back));
  vec3 diff=.21*vec3(.88,.83,.85)+(.91*ka+.12)*tint+.44*kb*ice+(.23+levels.y*.42)*kr*accent;
  float shadow=mix(.65,1.,smoothstep(.005,.095,vRest.y));
  if(skin){
    diff+=vec3(.265,.145,.094)*clamp(dot(n,-a)+.56,0.,1.);
    diff+=tint*.15;
    float turn=1.-smoothstep(.15,.96,abs(dot(n,v)));
    base*=mix(vec3(1.04,1.01,.99),vec3(1.12,.93,.88),turn*.47);
    shadow*=1.-.23*smoothstep(1.445,1.505,vRest.y)*(1.-smoothstep(1.538,1.606,vRest.y));
    #ifdef HEAD_SHADE
      // Diffuse wrap on the anonymous mask. Keep the neck planes visible
      // under the chin and pick out the thin outer helix against dark hair.
      float head=smoothstep(1.463,1.554,vRest.y);
      float ear=head*smoothstep(.076,.089,abs(vRest.x))*(1.-smoothstep(.017,.044,abs(vRest.z-.012)));
      float wrap=pow(.5+.5*clamp(dot(-a,n),-1.,1.),2.);
      float bounced=pow(max(0.,-n.y),2.);
      diff+=wrap*vec3(.114,.049,.021)*head+ear*(.08+.49*wrap)*vec3(1.,.37,.24);
      diff+=accent*bounced*.127*(1.-head*.52);
      // Keep a quiet, featureless surface. Use the stage wash at the
      // jaw edge to show the turn of the head without drawing a face.
      float rim=turn*turn*head;
      vec3 edgeDye=mix(ice,accent,.36);
      diff+=edgeDye*rim*(.13+.39*kr+.13*levels.y);
      diff*=mix(vec3(1.),vec3(.95,.984,1.035),head*.82);
      shadow*=1.-.16*exp(-abs(vRest.y-1.51)*51.)*smoothstep(.019,.067,vRest.z);
    #endif
  }
  vec3 reflection=reflect(-v,n);
  // Rows of warm and cool softboxes, dark terraces and moving light spill.
  float h=reflection.y;
  float soft=rough*rough;
  float ceiling=smoothstep(.08,.26+soft,h)*(1.-smoothstep(.48,.56+soft,h));
  float rail=1.-smoothstep(.009,.04+soft*.3,abs(h-.63+.15*reflection.x));
  float floorStrip=1.-smoothstep(.015,.069+soft*.27,abs(h+.27));
  float bar=1.-smoothstep(.026,.07+.2*soft,abs(reflection.x+.31*reflection.y-.48));
  vec3 env=vec3(.054,.051,.061)+.59*ceiling*tint+rail*ice*1.5+
      floorStrip*accent*.65+.86*bar*warm+.28*max(h,0.)*ice;
  float stripLight=exp(-abs(reflection.z+.43*reflection.x+.31)*17.);
  env+=stripLight*(mix(ice,accent,.51)+.23);
  env+=smoothstep(.87,1.,h)*1.3;
  float shine=spec(n,v,a,rough)*.84+spec(n,v,b,rough)*.5;
  vec3 satin=vec3(shine*(.026+.19*pow(1.-rough,2.)))+ice*.035*fres;
  #ifdef HAIR_FLOW
    // Follow the continuous, skinned centreline through a curl.
    // Screen derivatives only determine the sub-pixel detail fade.
    vec2 dx=dFdx(strandUV),dy=dFdy(strandUV);
    vec3 dir=strandAxis*inversesqrt(max(dot(strandAxis,strandAxis),.001));
    float width=length(vec2(dx.x,dy.x));
    float detail=1.-smoothstep(.061,.32,width);
    float t=strandUV.y;
    float u=strandUV.x;
    float fiber=6.2831853*(u*13.13+.16*sin(19.*u+5.*t)+.095*sin(33.*u+9.*t));
    // Use the continuous guide derivatives as a lower bound even if
    // several periods of an oscillation fit between two pixel centres.
    float footprint=max(66.*width,fwidth(fiber));
    float resolve=1.-smoothstep(1.04,3.54,footprint);
    float grain0=cos(fiber)*.16+sin(1.63*fiber+2.73)*.105*(1.-smoothstep(.7,2.2,footprint));
    float grain1=sin(26.*u+1.67*sin(8.*u+t*4.2))*.15+.069*cos(47.*u-.79*t);
    float bundle=1.-smoothstep(.036,.148,width);
    float flute=sin(19.8*u+2.27*t+.86*sin(8.1*u-1.37*t));
    float groove=smoothstep(.56,.98,flute)*bundle;
    float body=.74+.26*smoothstep(.01,.44,t);
    float separation=body*(1.+(.31*detail+.69*bundle)*grain1+resolve*grain0-.16*groove);
    // Spread specular response across a bundle, keeping the cuticle tilt
    // tied to the unposed strand as the light sweeps past the head.
    // Lock-to-lock roughness in rest space. Filter the secondary
    // fibre at grazing angles to avoid crawling under a moving spot.
    float combPhase=39.*vRest.z+87.*vRest.x-6.4*t;
    float variance=.5+.31*sin(combPhase)+.19*cos(13.81*u-2.3*t);
    float tilt=.041*detail*sin(8.22*u+3.14*t)+.031*sin(combPhase)+.034*resolve*sin(fiber)+.027*bundle*flute;
    vec3 tangent=normalize(dir+n*tilt+vec3(0.,.0001,0.));
    float shineA=dot(tangent,normalize(a+v));
    float shineB=dot(tangent,normalize(b+v));
    float lift=dot(tangent,normalize(back+v));
    float falloff=pow(1.-abs(clamp(dot(n,v),-1.,1.)),2.);
    // Integrate the narrow lobe over the footprint of a screen pixel.
    // Preserve its area when a curved strand becomes thinner than one
    // pixel. A fixed-width highlight breaks into white dots in motion.
    float gloss=mix(19.,36.+56.*variance,detail);
    vec2 mu=vec2(shineA-.112,shineB+.066);
    vec2 sigma=min(vec2(.74),fwidth(mu));
    vec2 sharp=vec2(gloss,gloss*1.22);
    vec2 ratio=1./(1.+sharp*(sigma*sigma*.1667+.022*(1.-detail)));
    vec2 lobes=exp(-sharp*ratio*mu*mu)*sqrt(ratio);
    float streak=lobes.x*(.39+.59*ka);
    float glint=lobes.y*(.42+.56*kb);
    float softLine=exp(-11.*pow(abs(lift+.22),2.))*(.17+.67*kr);
    float lock=step(.002,t);
    float dye=smoothstep(1.54,1.735,vRest.y);
    // Blend the exposed undercut into the ends at the nape.
    float cropped=(1.-lock)*smoothstep(.011,.056,-vRest.z+.57*abs(vRest.x));
    float comb=vRest.x*1410.+vRest.z*957.+1.52*sin(vRest.y*86.+vRest.x*32.);
    float stubble=(1.-smoothstep(1.14,3.29,fwidth(comb)))*sin(comb);
    base=mix(base,swatch[${fabricNames.indexOf('hair')}].rgb,.14*(1.-lock)+.29*cropped);
    float rootShadow=1.-smoothstep(.043,.49+.13*variance,t);
    float part=1.-smoothstep(.001,.013,abs(vRest.x+.013-.04*vRest.z+.003*sin(vRest.z*108.)));
    part*=smoothstep(1.717,1.771,vRest.y)*(1.-smoothstep(.041,.1,-vRest.z));
    float nape=smoothstep(.04,.107,-vRest.z+.25*abs(vRest.x))*(1.-smoothstep(1.55,1.645,vRest.y));
    float undercoat=max(rootShadow*(.48+.42*part),.51*nape);
    // Soft darker breaks follow the clumps over the back of the head.
    // Use head space to avoid sliding or popping when changing lenses.
    float rear=smoothstep(.018,.103,-vRest.z);
    float angle=atan(vRest.x,max(.002,-vRest.z));
    float combWave=17.*angle+21.*vRest.y+.91*sin(9.*angle+62.*vRest.y);
    float valley=.5+.5*cos(combWave);
    valley*=valley*rear*(1.-smoothstep(.75,2.9,fwidth(combWave)));
    undercoat+=.24*valley*(1.-undercoat);
    base=mix(base,swatch[${fabricNames.indexOf('roots')}].rgb,undercoat*lock);
    // The white temples expose a dark regrowth band. Measure in the
    // rest form, so the boundary follows the ear and hairline in a bow.
    if(sweptBack>.5){
      float front=smoothstep(.017,.108,vRest.z);
      float line=1.634+.069*front+.008*sin(vRest.x*92.+vRest.z*16.);
      float coarse=.008*sin(293.*vRest.x+117.*vRest.z+11.3*t);
      float tips=smoothstep(-.031,.038,vRest.y-line+coarse+.004*detail*flute);
      float under=(1.-tips)*(.42+.44*front);
      base=mix(base,swatch[${fabricNames.indexOf('roots')}].rgb,under);
      ao*=1.-.18*under;
    }
    base*=mix(vec3(.79,.76,.76),vec3(1.,.99,.97),dye)*mix(.88+.093*stubble,separation,lock);
    // Separate the cool cuticle highlight from the wider, pigmented
    // return. Backlight picks out thin ends without tinting the root.
    float sheen=exp(-16.*pow(abs(shineA+.19),2.))*(.43+.49*ka);
    float tip=smoothstep(.7,.99,t);
    float blend=mix(.61,1.,detail)*(.76+.24*separation)*(1.-.3*tip);
    blend*=1.-.31*valley;
    // Keep fine strands within the parent lock's exposure when moving
    // through the hard white backlight. Let isolated tips retain a rim.
    float filament=step(4.5,finish.z);
    blend*=1.-.34*filament;
    // Preserve the darker part through a hard white flash on pale hair.
    float top=smoothstep(1.724,1.789,vRest.y)*smoothstep(.38,.73,max(base.g,base.b));
    blend*=1.-top*(.2+.24*part);
    // Keep the highlight off the outer edge of each broad ribbon.
    // Broken bands follow the growth axis rather than view-space noise.
    float edgeWeight=(1.-smoothstep(.01,.19,min(u,1.-u)))*lock*(1.-filament)*detail*(1.-.66*tip);
    blend*=(1.-.34*groove)*(1.-.52*edgeWeight);
    // Radial scattering varies independently of the longitudinal
    // streak. Let the backlit fibres carry the colour of the show.
    vec3 sideAxis=cross(tangent,n);
    sideAxis*=inversesqrt(max(.0001,dot(sideAxis,sideAxis)));
    float across=dot(sideAxis,normalize(a+v));
    float secondary=exp(-(2.1+2.7*variance)*across*across);
    satin=mix(tint,ice,.46)*((.096+.113*secondary)*streak+.087*glint)*lock*blend;
    satin+=base*(.26*sheen+.17*softLine)*lock;
    satin+=ice*(.025*falloff+.085*softLine*lock)*(.36+.64*dye);
    // Diffuse back-scatter at the ends, with soft self-occlusion down
    // the side of the head. Keep the colour of the live rim light.
    float edgeLight=clamp(.27+kr+.22*falloff,0.,1.);
    satin+=base*mix(tint,accent,.42)*(.035+.14*tip)*edgeLight*lock;
    // A tilted cuticle gives two displaced highlights. Backscatter is
    // strongest when the incident and outgoing angles along the fibre
    // cancel. Broaden it before it can crawl at long viewing distances.
    float axial=dot(tangent,back+v);
    float against=clamp(.5-.5*dot(v,back),0.,1.);
    float transmit=against*against*exp(-mix(1.7,4.2,detail)*axial*axial);
    float silver=smoothstep(.25,.68,min(base.r,min(base.g,base.b)));
    vec3 scatter=mix(base,sqrt(max(vec3(.0),base)),.29+.29*silver);
    satin+=scatter*mix(tint,ice,.47)*transmit*lock*(.22+.43*tip+.31*falloff);
    satin+=mix(ice,accent,.34)*(.085+.21*levels.y)*smoothstep(.35,.94,kr)*lock*
           (.24+.76*separation)*(.32+.68*silver);
    diff=.31*tint+.72*ka*tint+.26*kb*ice+.30*kr*accent;
    diff+=silver*ice*(.112+.078*ka);
    ao=mix(ao,.81,.11+.41*(1.-detail));
    ao*=1.-.27*part*rootShadow-.14*nape-.16*top*part;
    ao*=1.-.078*top;
    ao*=.83+.17*smoothstep(1.595,1.73,vRest.y);
    ao*=.88+.12*smoothstep(0.,.29,t)+.1*cropped;
    ao*=(1.-.106*filament*(1.-.51*tip))*(1.-.19*edgeWeight);
  #endif
  vec3 light=mix(base*diff+satin,base*(env+.285*diff)+shine*.58+fres*.17,metal);
  // Fine cut glass catches the following spot in a narrow cone. The
  // glints are attached to the tailoring, never randomised in screen space.
  float clothID=floor(finish.z+.5);
  bool gems=clothID==${fabricNames.indexOf('stone')}.;
  if(wool||gems||clothID==${fabricNames.indexOf('velvet')}.||clothID==${fabricNames.indexOf('cloth')}.){
    vec3 grid=vRest*vec3(127.,154.,131.);
    grid.x+=.38*sin(grid.y*1.7+grid.z*.18);
    vec3 cell=floor(grid);
    float seed=noise3(cell);
    vec3 direction=normalize(vec3(seed-.5,noise3(cell.yxz)-.47,noise3(cell.zxy)-.52)+vec3(.01));
    float fire=pow(max(0.,dot(reflection,direction)),31.);
    vec3 p=fract(grid)-.5;
    vec3 plane=abs(cross(dFdx(grid),dFdy(grid)));
    vec2 uv=plane.x>max(plane.y,plane.z)?p.yz:plane.y>plane.z?p.xz:p.xy;
    float radius=length(uv);
    float width=length(fwidth(grid));
    float filtered=1.-smoothstep(.72,1.94,width);
    float point=(1.-smoothstep(.03,.21+.21*width,radius))*filtered;
    float scatter=smoothstep(.27,.85,seed)*point;
    float rim=smoothstep(1.1,1.39,vRest.y);
    float scale=gems?.55:sparkle*(.13+.87*rim);
    light+=mix(vec3(1.,.91,.78),ice,.46)*scale*(.62+.38*ka)*scatter*(.19+6.9*fire);
  }
  // A touch of contact shadow under the jaw and at the sleeve seam.
  if(skin){
    float neck=1.-smoothstep(.067,.136,abs(vRest.x));
    float chin=exp(-66.*abs(vRest.y-1.52))*(1.-smoothstep(.051,.111,vRest.z));
    light*=1.-.39*neck*chin;
  }
  if(metal>.52)light*=1.+.14*weave*grain;
  if(wool)light+=tint*(.009+.042*fres)*(.54+.46*ka);
  if(skin)light+=vec3(.037,.018,.011)*fres;
  if(!skin&&!hair&&metal<.14){
    light=light/(1.+.36*light);
    light+=vec3(.008,.007,.011)*(.38+.62*ka);
  }
  light+=(ice*kr*kr*(.082+.16*fres)+accent*fres*levels.y*.085)*(hair?.51:1.);
  #ifdef ROSE_FRAME
    if(clothID==${fabricNames.indexOf('roseGlass')}.){
      // Keep the optical fill in the opaque pass. Approximate the
      // warm backing through the dye, then reflect the venue strips
      // over it. No second scene render or transparent depth sorting.
      float high=smoothstep(1.59,1.633,vRest.y-.086*(abs(vRest.x)-.04));
      float f=.046+.79*pow(1.-clamp(dot(n,v),0.,1.),4.);
      vec3 through=mix(vec3(1.07,.214,.32),base*vec3(.76,.67,.9),high);
      through*=vec3(.91,.72,.84)*(.49+.39*ka+.22*kb+.13*kr);
      light=through*(1.-f)+(.071+f)*env+.43*shine*ice;
    }
    if(clothID==${fabricNames.indexOf('champagne')}.)
      light=light*.55+vec3(.186,.129,.097)*(.59+ka);
  #endif
  if(paradeLook.x>.5){
    // Broken rows of cut glass sit on a matte ground. Integrate the fine
    // highlights in the distance so a turn doesn't cause white pixels.
    float id=floor(finish.z+.5);
    if(id==${fabricNames.indexOf('coat')}. || id==${fabricNames.indexOf('satin')}.){
      vec3 tile=vRest*vec3(232.,269.,241.);
      tile.xz+=vec2(.31,.45)*sin(tile.y*.66+tile.z*.41);
      vec3 cell=floor(tile);
      float seed=noise3(cell);
      float cut=pow(max(0.,cos(seed*46.+dot(reflection,vec3(1.4,2.8,2.)))),17.);
      float filterWidth=length(fwidth(tile));
      vec3 rel=fract(tile)-.5+.27*vec3(seed-.5,noise3(cell.zxy+.7)-.5,noise3(cell.yzx+.37)-.5);
      // Project onto the two visible axes of the cloth. A 3D sphere
      // would leave gaps whenever the surface barely clips a cell.
      vec3 plane=abs(cross(dFdx(tile),dFdy(tile)));
      vec2 st=plane.x>max(plane.y,plane.z)?rel.yz:plane.y>plane.z?rel.xz:rel.xy;
      float bead=1.-smoothstep(.008,.148,dot(st,st));
      float resolved=1.-smoothstep(.57,1.76,filterWidth);
      float scatter=.5+.5*sin(78.*vRest.y+53.*vRest.x+1.6*sin(vRest.z*99.));
      float point=resolved*step(.57-.17*scatter,seed)*(.021+cut)*bead;
      light*=.67+.19*scatter;
      light+=mix(ice,tint,.38)*(.002+1.46*point)*(.58+.5*ka+.6*paradeLook.y);
    }
    if(id==${fabricNames.indexOf('steel')}. || id==${fabricNames.indexOf('graphite')}. ||
       id==${fabricNames.indexOf('jet')}.){
      light=light*.79+base*ice*(.12+.25*ka+.39*kr+.29*paradeLook.y)+.013*ice*fres;
    }
    if(id==${fabricNames.indexOf('champagne')}.){
      // Preserve the dark grooves and the coloured centre against bloom.
      light=(light+base*(.14+.13*ka))/(1.+.72*light);
    }
    if(id==${fabricNames.indexOf('jewel')}.)light*=vec3(1.11,.65,.7);
    if(hair){
      // Occlusion from the crest into the part, with a broad side sheen.
      float ridge=smoothstep(-.057,.047,vRest.x-.26*(vRest.y-1.68));
      float shade=.29+.71*ridge;
      float part=1.-smoothstep(.003,.024,abs(vRest.x-.11*(vRest.z-.1)+.022));
      float root=part*smoothstep(1.654,1.716,vRest.y)*(1.-smoothstep(1.733,1.797,vRest.y));
      light*=shade*(1.-.42*root);
    }
  }
  if(cageLook.x>.5){
    float edge=pow(clamp(1.-dot(n,v),0.,1.),2.);
    float left=max(0.,dot(n,normalize(vec3(-.87,.25,-.48))));
    light=light*vec3(.83,.89,1.)+(.32*edge+.11)*left*ice;
    light+=vec3(1.,.027,.014)*cageLook.y*(.52*edge+.3*kr*kr)*(.46+max(0.,n.x));
    float farView=smoothstep(7.,33.,distance(cameraPosition,pWorld));
    vec3 key=mix(vec3(1.,.96,.85),vec3(1.,.21,.12),cageLook.y*.82);
    light+=farView*key*(base*(1.18+.62*max(n.y,0.))+.29*edge);
  }
  light*=ao*shadow*levels.x;
  light+=levels.z*vec3(.45,.37,.31)*(.35+ka);
  if(duneBlue>.001){
    float luminance=dot(light,vec3(.3,.59,.11));
    vec3 blueKey=vec3(.42,.93,1.91)*luminance+vec3(.014,.024,.093)*(.22+.51*ka+.92*fres);
    light=mix(light,blueKey,duneBlue*.87);
  }
  if(core>0.&&vRest.z>.015){
    vec2 xy=vRest.xy-vec2(0.,1.295);
    float stone=smoothstep(.175,.199,vRest.z)*(1.-smoothstep(.057,.102,length(xy)));
    float spill=exp(-51.*dot(xy,xy));
    float streak=abs(abs(vRest.x)-.11+sin(vRest.y*22.)*.018);
    float legs=exp(-streak*streak*2671.)*smoothstep(.21,.66,vRest.y)*(1.-smoothstep(.84,.936,vRest.y));
    float flute=cos(87.*vRest.y+abs(vRest.x)*46.);
    float wave=.66+.34*flute*flute;
    light*=1.-core*(stone*.43+spill*.21);
    light+=core*vec3(.009,.672,.84)*(stone*(.67+ka*.54)+spill*.161+legs*.22*wave);
  }
  gl_FragColor=vec4(min(light,vec3(2.9)),1.);
  #ifdef FINE_FIBRES
    // Exact integral of a box pixel along the cross section. Narrow
    // tips contribute their fractional area even between sample centres.
    float radius=clamp(footprintPx.x,0.,2048.);
    float coverage=clamp(.5+radius-abs(footprintPx.y),0.,min(1.,2.*radius));
    gl_FragColor.a=coverage*(.88-.28*smoothstep(.63,1.,strandUV.y));
  #endif
}`
export function dressForm(body,skeleton){
  const swatch=fabricNames.map(()=>new T.Vector4())
  const uniforms={swatch:{value:swatch},polish:{value:fabricNames.map(k=>palette[k][2])},
    sparkle:{value:0},core:{value:0},duneBlue:{value:0},linen:{value:new T.Vector2()},
    levels:{value:new T.Vector3()},accent:{value:new T.Color()},courtLook:{value:0},paradeLook:{value:new T.Vector2()},cageLook:{value:new T.Vector2()},
    cageHip:{value:skeleton.getBoneByName('hips').matrix}}
  const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.DoubleSide})
  const skinMaterial=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.DoubleSide,defines:{HEAD_SHADE:1}})
  skinMaterial.name='Stage atelier / head and hair contact'
  const breeze={value:new T.Vector2()}
  const sweptBack={value:0}
  const hairMaterial=new T.ShaderMaterial({uniforms:{...uniforms,breeze,sweptBack},vertexShader,fragmentShader,side:T.DoubleSide,defines:{HAIR_FLOW:1}})
  hairMaterial.name='Stage atelier / directional hair'
  const rasterHeight={value:1080}
  const fibres=new T.ShaderMaterial({uniforms:{...hairMaterial.uniforms,rasterHeight},
    vertexShader,fragmentShader,side:T.DoubleSide,defines:{HAIR_FLOW:1,FINE_FIBRES:1},
    transparent:true,forceSinglePass:true,depthWrite:false})
  fibres.name='Stage atelier / tapered strands'
  const roseMaterial=new T.ShaderMaterial({uniforms:{...uniforms,breeze},vertexShader,fragmentShader,side:T.DoubleSide,defines:{ROSE_FRAME:1}})
  roseMaterial.name='Stage atelier / rose lenses and hanging chains'
  const train={value:new T.Vector3()}
  material.name='Stage atelier / textile and silver'
  const batches=new Map(),contactMasks=new Map()
  function create(key){
    const meshes=layers[key].map(data=>{
      const fabric=data[3]?hairMaterial:key==='base'?skinMaterial:key==='rose'?roseMaterial:key==='long'||key==='veil'?new T.ShaderMaterial({uniforms:{...uniforms,train},vertexShader,
        fragmentShader,side:T.DoubleSide,defines:key==='veil'?{DESERT_LINEN:1}:{COAT_TAILS:1}}):material
      const g=geometry(data)
      const mesh=new T.SkinnedMesh(g,data[3]&&splitFibres(g)?[hairMaterial,fibres]:fabric)
      if(key==='base'){
        const count=mesh.geometry.attributes.position.count
        mesh.geometry.setAttribute('hairContact',new T.BufferAttribute(new Uint8Array(count),1,true))
      }
      mesh.name='Wardrobe / '+key
      mesh.bind(skeleton,new T.Matrix4())
      mesh.layers.enable(2)
      // Posed bounds, shared by the in-venue and side relay cameras.
      mesh.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),1.62)
      body.add(mesh)
      return mesh
    })
    batches.set(key,meshes)
  }
  let previous,cut
  function dress(look,ensemble,q,accent){
    if(ensemble!==previous){
      previous=ensemble
      const {colors,layers:visible}=ensemble
      for(const layer of visible)if(!batches.has(layer))create(layer)
      const hair=visible.find(key=>hairShade[key])
      if(hair!==cut){
        cut=hair
        if(!contactMasks.has(cut))contactMasks.set(cut,hairShade[cut].map(decode))
        const masks=contactMasks.get(cut)
        // Keep the attribute and its GPU buffer across costume changes.
        batches.get('base').forEach((mesh,i)=>{
          const attr=mesh.geometry.attributes.hairContact
          attr.array.set(masks[i])
          attr.needsUpdate=true
        })
      }
      for(const [key,batch] of batches)for(const mesh of batch)mesh.visible=visible.includes(key)
      fabricNames.forEach((k,i)=>{
        const [albedo,metal]=palette[k],c=new T.Color(colors[k]??albedo)
        swatch[i].set(c.r,c.g,c.b,metal)
      })
      body.userData.ensemble=ensemble.name
      uniforms.sparkle.value=ensemble.spark
      body.userData.layers=visible
      sweptBack.value=+visible.includes('crest')
    }
    body.userData.costume=look
    const motion=body.userData.motion
    breeze.value.set(q.s*3.26,.0019+.0021*(motion?.run??0)+.0018*(motion?.beat??0))
    const dune=body.userData.dune
    uniforms.duneBlue.value=dune?.blue??0
    uniforms.core.value=dune?dune.crystal*(1+.12*Math.sin(q.s*3.9)+.47*body.userData.motion.beat):0
    if(dune)uniforms.linen.value.set(dune.sit,dune.throwOut)
    const court=q.effect?.yexin?q.effect:null
    const cage=q.effect?.cage?q.effect:null
    uniforms.cageLook.value.set(+!!cage,cage?Math.max(cage.red,cage.pickup):0)
    uniforms.courtLook.value=+!!court
    const parade=q.effect?.athena?q.effect:null
    uniforms.paradeLook.value.set(+!!parade,parade?parade.edge+.51*parade.bass:0)
    train.value.set(+!!court,court?.sit??0,court?.bow??0)
    uniforms.accent.value.copy(accent)
    const d=q.diamond
    const light=d?(.27+.25*d.rail+.25*d.banks)*(1-.96*d.question)*d.blackout:
        q.luo?(.42+.24*q.luo.white)*q.luo.glow:.29+.3*q.light+.14*q.energy
    uniforms.levels.value.set(light,q.energy,d?.flash??0)
    if(parade)uniforms.levels.value.set((.58+.13*parade.bass+.16*parade.white+.09*parade.rim)*parade.live,
      parade.rim+.24,.028*parade.white)
    if(cage)uniforms.levels.value.set((.41+.072*cage.pulse+.104*cage.white)*(1-.97*cage.dark)*(1-.76*cage.pickup),cage.rim,0)
  }
  dress.detail=(close,height=1080)=>{
    rasterHeight.value=Math.max(1,height)
    if(!previous)return
    for(const layer of previous.layers)for(const mesh of batches.get(layer))
      garmentDetail(mesh.geometry,close)
  }
  return dress
}
