import {houseTracks} from './house-light-data.js'
import {houseCueAt,houseWave,isHouseFilm} from './house-cues.js'

// A phone's exposure is relative. Take the colour and emphasis from the
// recording and keep final output, blackouts and strikes under desk control.
// Decode on first use. Read neighbours by time so seeking never leaves a trail.
const tracks=[]
const limit=v=>Math.max(0,Math.min(1,v))
const weight=[.08,.19,.46,.19,.08]
export function readHouse(id,s,out=new Float32Array(12)){
  const n=id===37?36:id
  out.fill(0)
  if(id===36||!houseTracks[n]||!Number.isFinite(s))return out
  const data=tracks[n]??=atob(houseTracks[n])
  const end=data.length/11-1
  const frame=Math.min(end,Math.max(0,s*4-.5))
  const a=Math.floor(frame),u=frame-a
  for(let k=-2;k<=3;k++){
    const p=11*Math.min(end,Math.max(0,a+k))
    const w=((weight[k+2]??0)*(1-u)+(weight[k+1]??0)*u)
    // Zeroed rows indicate a close-up with the light sources out of frame.
    if(!(data.charCodeAt(p+9)||data.charCodeAt(p+10)))continue
    for(let i=0;i<11;i++)out[i]+=data.charCodeAt(p+i)*(w/255)
    out[11]+=w
  }
  if(out[11]>.001)for(let i=0;i<11;i++)out[i]=limit(out[i]/out[11])
  out[11]=limit(out[11])
  return out
}
function zone(dst,data,i){
  const r=data[i],g=data[i+1],b=data[i+2]
  const v=Math.max(r,g,b),denom=Math.max(.05,v)
  // Recover hue without boosting near-black compression noise.
  dst.set((r/denom)**1.82,(g/denom)**1.82,(b/denom)**1.82,limit(v*1.18-.075))
}
export function syncHouse(u,q,gate,scratch,close=false){
  const data=readHouse(q.part.id,q.s,scratch)
  const roof=u.houseRoof.value,rail=u.houseRail.value,bowl=u.houseSeats.value
  zone(roof,data,0);zone(rail,data,3);zone(bowl,data,6)
  // A zoom can remove the rig from the recording. Ease the measured colour
  // out but keep the separately scored audience wave on its musical cue.
  const active=limit(gate*(1-q.houseUp)*(1-q.recap)*(1-q.hold)*(1-(q.effect?.dark??0)))
  const gain=active*data[11]
  const event=houseCueAt(q.part.id,q.s,close)
  const run=u.houseRun.value
  const screenOnly=isHouseFilm(q.part.id)
  run.set(0,screenOnly?10:0,0,0)
  u.houseDye.value.setScalar(0)
  if(event&&active>0&&q.power>0){
    const {strength,mode,sign,age,tint,film}=event
    const energy=strength*active
    run.set(age,mode,sign,energy)
    u.houseDye.value.set(tint)
    // Film changes can reflect off the stands but must not drive the rig.
    if(film)run.y+=10
    else if(mode!==8)u.houseDye.value.lerp(u.bowlTint.value,.16)
  }
  // Special cue geometry (e.g. the crossed rose beams) takes precedence.
  const mix=(q.diamond||q.yiwai||q.effect?.tianwai||q.effect?.overture||q.effect?.cage)?.26:q.luo?.51:.85
  u.houseFocus.value.set(2*data[9]-1,2*data[10]-1,gain*mix*(screenOnly?.28:1),gain)
  if(gain<.001)return
  const tint=(c,v,w)=>{
    const k=w*v.w*gain*mix
    const peak=Math.max(c.r,c.g,c.b)
    c.r+=(v.x*peak-c.r)*k;c.g+=(v.y*peak-c.g)*k;c.b+=(v.z*peak-c.b)*k
  }
  tint(u.bowlTint.value,bowl,.75)
  if(screenOnly)return
  tint(u.rigTint.value,roof,.58)
  tint(u.trims.color,rail,.25)
  tint(u.sides.color,roof,.21)
}

// Reflect the measured imbalance between the two visible ends around the
// other faces. Only the output of already-open heads is changed.
export const houseUniforms=`
  uniform vec4 houseRoof,houseRail,houseSeats,houseFocus;
  ${houseWave}
`
export const houseRig=`
  if(houseFocus.z>.001&&profile<.5&&number!=20.){
    float autoLight=houseFocus.z*(1.-clamp(dot(motorPattern,vec4(1.)),0.,1.))*(1.-step(9.,houseRun.y));
    float upper=step(.5,lane);
    vec4 localBank=mix(houseRail,houseRoof,upper);
    float bearing=mix(houseFocus.y,houseFocus.x,upper);
    float lateral=dot(anchor.xz,vec2(N.z,-N.x))/mix(25.,42.,abs(N.z));
    float peak=exp(-3.7*pow(abs(lateral-1.3*bearing),2.));
    float response=clamp(.39+.95*localBank.w+.45*peak*abs(bearing),.34,1.57);
    dim*=mix(1.,response,autoLight);
    float dye=.22+.48*(1.-min(min(localBank.r,localBank.g),localBank.b));
    beamColor=mix(beamColor,localBank.rgb,dye*autoLight*localBank.w);
    // Diffuse the brighter passages into the neighbouring banks.
    houseSpread+=autoLight*(.09+.31*localBank.w+.11*peak)*(1.-pinkSweep.w);
    if(houseRun.w>.001&&houseRun.y<10.){
      float echo=localEcho(anchor,.24)*autoLight;
      beamColor=mix(beamColor,houseDye,.56*echo);
      dim*=1.+.33*echo;
      houseSpread+=.34*echo*(1.-pinkSweep.w);
      if(houseRun.y==8.){
        float age=houseRun.x-.43-.41*upper-.2*abs(sin(4.*atan(anchor.x,anchor.z)));
        float open=smoothstep(0.,.19,age)*(1.-smoothstep(.25,1.12,age))*autoLight;
        beamColor=mix(beamColor,houseDye,open);
        dim*=1.+.74*open;
        houseSpread+=.63*open;
      }
    }
  }
`
