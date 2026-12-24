import {wideCuts,inCut} from './venue-camera.js'

// The Shenzhen edits were stabilised against the LED image. Recover the
// camera coordinates of the truss on the displayed frame, including seeks.
// X and Y for the repair masks are source pixels measured from the top left.
const mix=(a,b,k)=>a+(b-a)*k
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export function diamondShot(path,offset,seconds){
  // The other angle normally plays through the fast pans. Without that
  // recording leave these unmeasured shots as supplied.
  if(inCut(wideCuts,17,offset+seconds))return null
  const frame=Math.max(0,Math.floor(seconds*24+.0001))
  const f=Math.min(frame/12,(path.length-6)/2-1)
  const j=Math.min(Math.floor(f)*2+6,path.length-4)
  const delta=i=>.1*mix(path[j+i],path[j+i+2],f-(j-6)/2)
  const [l,t,r,u,b,d]=path,dx=delta(0),dy=delta(1)
  const a=b-t,c=d-u
  // Inverse of the trapezoid used in prepare-wide. Keep the projective
  // division even for the one-pixel taper in the flash sequence.
  const fraction=x=>(x-l-dx)/(r-l)
  const px=x=>{
    const k=fraction(x)
    return .5+1305*k*c/mix(a,c,k)
  }
  const py=(x,y)=>{
    const k=fraction(x)
    return .5+287*(y-dy-mix(t,u,k))/mix(a,c,k)
  }
  const early=offset===9.92,middle=offset===45.92
  const x=early?403:middle?309.1:310.55
  const y=early?182.1:middle?176.9:217.85
  const hook=early?291:middle?189.5:194.8
  const left=early?218:middle?81:88
  const right=early?427:middle?332:334
  const top=early?124:middle?116:159
  const bottom=early?179:middle?181:219
  // The second stack enters from the left. Stay just inside it and
  // discard the rail below the LED, never extending a crop past a cut.
  const x0=clamp(px(left),1,180),x1=clamp(px(right),1120,1305)
  const y0=clamp(py(hook,top),1,65),y1=clamp(py(hook,bottom),222,287)
  const rpx=px(x+(early?5.7:5.35))-px(x)
  return {
    region:[x0/1306,1-y1/288,(x1-x0)/1306,(y1-y0)/288],
    rig:[px(x),py(x,y),rpx,py(x,y)-py(x,y-(early?26.9:26))],
    pendant:[px(hook),py(hook,early?125:middle?119:161.5),16,early?9:4]
  }
}

// The uncut Ganzhou view faces the other long edge. Locate the speaker
// relative to the same moving edge that supplies the screen perspective.
export function diamondVenue(region){
  const left=region[0]*1920
  return {rig:[left+114,639,23,83],pendant:[left+456,463,14,-3]}
}

export const diamondRepair=`
uniform vec4 localPendant;
// Compare three directions across the gap. Offset each endpoint along
// the candidate line so the interpolated feature passes through p.
vec3 joinLED(vec2 p,float centre,float radius,vec2 size){
  float u=clamp(.5+.5*(p.x-centre)/radius,0.,1.);
  float left=max(1.,centre-radius),right=min(size.x-1.,centre+radius);
  vec3 result=vec3(0.);
  // Decoder textures have one level. Avoid implicit derivatives when
  // adjacent fragments fall on opposite sides of a cable or screen edge.
  if(left>=centre-radius+1.){
    result=textureLod(localFeed,vec2(right+.51*(right-p.x),p.y)/size,0.).rgb;
  }else if(right<=centre+radius-1.){
    result=textureLod(localFeed,vec2(left-.51*(p.x-left),p.y)/size,0.).rgb;
  }else{
    float sum=0.;
    for(int k=-1;k<=1;k++){
      float dy=float(k)*radius*.71;
      vec2 a=vec2(left,p.y-u*dy),b=vec2(right,p.y+(1.-u)*dy);
      vec3 ca=textureLod(localFeed,a/size,0.).rgb,cb=textureLod(localFeed,b/size,0.).rgb;
      vec3 diff=ca-cb;
      float weight=1./(.013+dot(diff,diff)+.028*abs(float(k)));
      result+=mix(ca,cb,smoothstep(0.,1.,u))*weight;
      sum+=weight;
    }
    result/=sum;
  }
  return result;
}
void mendDiamond(vec2 uv,inout vec3 picture){
  vec2 size=vec2(textureSize(localFeed,0));
  vec2 p=vec2(uv.x,1.-uv.y)*size;
  float top=localRig.y-localRig.w;
  float above=clamp((top-p.y)/localRig.w,0.,1.5);
  float cx=localRig.x+localPendant.w*above;
  float r=localRig.z*mix(1.,.77,smoothstep(.27,.39,above));
  float mask=(1.-smoothstep(.82,1.,abs(p.x-cx)/r))*
             (1.-smoothstep(localRig.y+1.,localRig.y+5.,p.y));
  // The short black pendant is independent of the speaker cables.
  if(abs(p.x-localPendant.x)<localPendant.z&&p.y<localPendant.y+4.){
    cx=localPendant.x;
    r=localPendant.z;
    mask=(1.-smoothstep(.73,1.,abs(p.x-cx)/r))*
         (1.-smoothstep(localPendant.y,localPendant.y+4.,p.y));
  }
  if(mask<=0.)return;
  vec3 fill=joinLED(vec2(p.x,size.y-p.y),cx,r+1.,size);
  if(above>.31&&cx!=localPendant.x){
    // Lift only a narrow dark valley at the wires. Do not replace a
    // bright particle or a moving edge anywhere between the cables.
    vec2 dx=vec2(3.6/size.x,0.);
    vec3 low=min(textureLod(localFeed,uv-dx,0.).rgb,textureLod(localFeed,uv+dx,0.).rgb);
    float dip=dot(low-picture,vec3(.34,.48,.18));
    mask*=smoothstep(.008,.071,dip);
    fill=mix(low,fill,.26);
  }
  picture=mix(picture,fill,mask);
}
`
