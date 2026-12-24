import {linesByPart} from './lyric-times.js'
import {accentAt} from './accents.js'
import {keyLevel} from './key-cues.js'
import {motionTime} from './song-joins.js'

// Original blocking on the local recording clock. Marks are the attack and
// release of a phrase. Short entries leave the wrist free between lines.
// H heart, U open high, F brow, B bow, C crowd, O offer, D drop, T turn,
// S salute, P point, K kneel. Simultaneous letters blend.
export const gestures={
  3:[[16,22,'C'],[55,63,'P'],[79,85,'T'],[99,104,'D'],[115,123,'U'],[153,162,'P'],[178,184,'B'],[191,199,'O'],[212,220,'UC'],[239,246,'S']],
  4:[[11,18,'S'],[32,42,'C'],[59,70,'P'],[82,86,'H'],[108,113,'F'],[142,149,'O'],[171,182,'U']],
  5:[[19,32,'H'],[48,53,'F'],[77,86,'B'],[108,116,'O'],[139,152,'H'],[165,172,'D'],[190,198,'U'],[207,215,'B']],
  6:[[14,21,'O'],[66,78,'D'],[94,100,'C'],[121,129,'P'],[159,166,'T'],[189,200,'U'],[233,241,'H'],[257,269,'O'],[279,284,'B']],
  8:[[25,35,'H'],[63,67,'F'],[88,99,'O'],[130,136,'P'],[171,179,'B'],[196,201,'C'],[213,222,'T'],[232,240,'U'],[252,262,'H']],
  9:[[14,28,'D'],[50,59,'H'],[82,88,'B'],[114,125,'O'],[140,147,'F'],[175,183,'C'],[190,201,'TD'],[222,236,'BD']],
  11:[[69,75,'D'],[97,108,'O'],[128,135,'H'],[150,155,'P'],[157.8,159.3,'HD'],[159.5,162.21,'DT'],[178,190,'C'],[204,214,'BT'],[239,245,'U'],[278,286,'B'],[309,313,'P'],[346,357,'U'],[373,383,'BD']],
  15:[[72,87,'D'],[98,107,'C'],[133,143,'P'],[177,186,'H'],[193,205,'U'],[211,217,'B'],[245,251,'O'],[269,278,'UC']],
  16:[[30,38,'P'],[84,96,'U'],[128,132,'H'],[158,169,'O'],[180,185,'B'],[220,229,'C'],[249,260,'U'],[273,278,'F'],[302,310,'O'],[335,344,'H'],[350,356,'B']],
  17:[[20,26,'O'],[44,49,'H'],[75,83,'P'],[107,111,'C'],[123,130,'B'],[183,189,'B'],[208,213,'P'],[222,226,'H']],
  18:[[5,13,'C'],[69,81,'P'],[99,109,'H'],[126,135,'U'],[165,173,'O'],[192,197,'P'],[211,219,'T'],[225,233,'U'],[259,263,'B'],[280,289,'D'],[303,308,'O'],[327,337,'C'],[348,354,'S']],
  19:[[16,25,'H'],[72,81,'O'],[93,101,'D'],[125,135,'P'],[173,183,'B'],[202,216,'C'],[223,230,'H'],[245,252,'O'],[285,298,'TD'],[357,369,'D']],
  21:[[91,100,'D'],[107,116,'H'],[136,145,'F'],[158,167,'O'],[178,185,'B'],[212,221,'H'],[239,246,'C'],[258,267,'U'],[287,298,'O'],[316,329,'C'],[333,341,'B']],
  22:[[16,21,'B'],[38,48,'H'],[79,92,'C'],[104,116,'O'],[152,164,'H'],[196,203,'F'],[217,224,'O'],[239,254,'BD']],
  23:[[19,26,'P'],[52,60,'H'],[77,84,'O'],[94,108,'T'],[133,142,'C'],[164,175,'O'],[191,199,'F'],[209,216,'P'],[224,232,'S']],
  24:[[65,73,'O'],[74,77,'F'],[90,96,'P'],[114,121,'T'],[139,149,'B'],[170,178,'U'],[194,204,'C'],[206,214,'O'],[220,228,'P'],[240,252,'U']],
  27:[[12,21,'P'],[38,48,'H'],[69,74,'U'],[102,109,'P'],[119,127,'T'],[143,149,'C'],[169,180,'U'],[185,192,'S']],
  28:[[35,47,'S'],[144,159,'P'],[198,208,'O'],[285,300,'H'],[369,388,'C'],[495,510,'P'],[614,624,'H'],[716,738,'O'],[803,823,'C'],[905,919,'S'],[975,996,'P'],[1055,1069,'O']],
  29:[[7,17,'H'],[32,44,'C'],[53,62,'B'],[88,99,'P'],[116,129,'H'],[169,183,'S']],
  30:[[17,26,'H'],[44,51,'O'],[77,86,'F'],[117,129,'C'],[136,148,'D'],[178,185,'O'],[212,224,'H'],[253,265,'C'],[275,282,'B']],
  31:[[32,39,'O'],[52,57,'C'],[79,85,'T'],[95.5,98,'P'],[104,111,'O'],[115,125,'D'],
    [128,132,'C'],[135.15,140.38,'H'],[143.2,146.32,'F'],[150,153,'H'],[158,164,'O'],[169,174,'F'],
    [176.92,186.1,'D'],[181,185,'F'],[191,195,'P'],[203,215,'C'],[236,243,'U'],[246,251,'H'],
    [256.36,260.24,'BD'],[263,269,'U'],[273,277,'H'],[282,288,'S']],
  32:[[90,99,'D'],[115,122,'H'],[144,154,'C'],[181,191,'U'],[205,212,'O'],[232,244,'U'],[252,264,'B'],
    [490,503,'S'],[540,554,'P'],[634,645,'H'],[741,754,'O'],[788,800,'C'],[826,837,'H'],[868,874,'O'],
    [929,940,'F'],[962,970,'H'],[991,1001,'C'],[1012,1018,'K'],[1022,1032,'O'],[1049,1063,'KF']],
  33:[[3,7,'O'],[15,19,'P'],[34,39,'F'],[58,64,'BD'],[83,89,'U'],[101,109,'H'],[112,117,'S']],
  34:[[24,35,'P'],[83,92,'H'],[110,114,'D'],[140,150,'O'],[192,201,'U'],[241,249,'P'],[296,303,'T'],
    [331,342,'C'],[368,380,'B'],[413,427,'O'],[462,471,'K'],[474,479,'U'],[481.4,482.24,'BD'],
    [497.3,501.6,'C'],[514,516,'U'],[517,522,'P'],[524.1,526.7,'KO'],[528,534,'S'],[546,558,'C'],
    [572,580,'B'],[597,606,'U'],[614,621,'B'],[627.65,630,'B']],
  35:[[0,2,'B'],[6,9.6,'S'],[12.87,14,'U'],[15.3,21,'D']],
  37:[[28,34,'P'],[59,64,'O'],[90,99,'H'],[111,118,'U'],[144,151,'B'],[173,180,'C'],[218,225,'O'],[241,251,'U'],[269,279,'B']]
}
const clamp=x=>Math.min(1,Math.max(0,x))
const ease=x=>{const u=clamp(x);return u*u*(3-2*u)}
const {sin,cos,PI}=Math
const freeTalk=new Set([4,28,29,32,34])

// Straight runs on the long axis. Hold at the stops, turn towards the next
// mark, accelerate, then brake into a planted stance. Absolute distance
// drives both feet, including when scrubbing backwards. The camera only
// establishes the direction and timing, not the exact distances.
const runs=[
  [484.1,487.86,0,-5.12,.86,.86],
  [489.22,496.75,-5.12,7.16,.86,.86],
  [503.49,509.41,7.16,-3.59,.86,.86],
  [510.7,513.67,-3.59,0,.86,.86],
  [622,626.06,0,-5.28,.86,.86],
  [637.47,640.98,-5.28,0,.86,0]
]
function travel(id,s,held){
  let track=0,depth=0,run=0,stride=0,yaw=0
  if(id===34||id===35){
    const t=id===35?s+628:s
    const size=held?.56:1
    for(const [a,b,x0,x1,z0,z1] of runs){
      if(t<a-.56)break
      if(t>=b+.56){track=x1*size;depth=z1-.86;continue}
      const dx=(x1-x0)*size,dz=z1-z0
      const u=clamp((t-a)/(b-a)),r=.18
      const f=u<r?.5*u*u/r:u>1-r?1-r-.5*(1-u)*(1-u)/r:u-r*.5
      const k=f/(1-r)
      track=x0*size+dx*k
      depth=z0-.86+dz*k
      run=ease(u/r)*ease((1-u)/r)
      stride=PI*k*Math.hypot(dx,dz)/.538
      yaw=Math.atan2(dx,dz)*ease((t-a+.56)/.92)*ease((b+.56-t)/.92)
      break
    }
  }
  return {track,depth,run,stride,yaw}
}
function phrasing(id,s){
  const lines=linesByPart[id+1]
  if(!lines)return [0,0]
  let i=0
  while(i<lines.length&&lines[i][0]<=s)i++
  const current=lines[i-1],next=lines[i]
  if(!current?.[1]){
    // Silence between two lyric groups is a cue to lower the microphone.
    // During the spoken programme the same gap can contain dialogue.
    const pause=freeTalk.has(id)||id===17?0:ease((s-(current?.[0]??0))/.93)*ease(((next?.[0]??1e4)-s)/.91)
    return [0,pause]
  }
  const span=Math.max(.4,(next?.[0]??current[0]+5)-current[0])
  return [sin(clamp((s-current[0])/span)*PI),0]
}
export const pianoScale=.76
export const pianoSeat=-.92-1.2*pianoScale
export const pianoYaw=q=>2.84+((q.spin??.5)-.5)*2*PI
export function keyboardHands(s){
  // Group the 24 measured frequency bands into left/right hand phrases.
  // These are played as accents and chord shapes, not a note transcription.
  const result=[]
  for(let i=0;i<2;i++){
    let moment=0,sum=0,force=0
    const tap=[0,0,0,0,0]
    for(let j=0;j<12;j++){
      const n=i*12+j
      const v=keyLevel(false,s,n)
      const smooth=.48*v+.32*keyLevel(false,s-.13,n)+.2*keyLevel(false,s+.135,n)
      const energy=smooth*smooth+.005
      moment+=j*energy
      sum+=energy
      force=Math.max(force,v)
      const k=(i?11-j:j)%5
      tap[k]=Math.max(tap[k],v)
    }
    const lateral=(moment/sum-5.5)*.024+.041*sin(s*.84+i*1.6)
    result.push({x:(i?1:-1)*.212+lateral,force,tap})
  }
  return result
}
export function performanceAt(q){
  const id=q.part.id,s=motionTime(id,q.s)
  if(id===26)return {keys:keyboardHands(s),time:s}
  if(!gestures[id])return null
  const marks=gestures[id],m={}
  for(const [a,b,actions] of marks){
    if(s<a-1.1)break
    if(s>=b+1.1)continue
    const lead=actions.includes('B')||actions.includes('K')?1.08:.62
    const v=ease((s-a+lead)/lead)*ease((b+.84-s)/.84)
    for(const key of actions)m[key]=Math.max(v,m[key]??0)
  }
  const seam=id===28||id===32||id===34?ease((q.part.duration-s)/1.02):
    id===29||id===33||id===35?ease(s/1.02):1
  const [phrase,rest]=phrasing(id,s),line=phrase*seam
  const a=accentAt(id===37?36:id,s)
  const flow=(id===29?1080:id===33?1079:id===35?628:0)+s
  const beat=a.pulse*seam
  const hush=[5,8,9,19,21,22,28,29,30,33].includes(id)
  const thrust=hush?.48:1
  const twist=(m.T??0)*.63+.12*sin(flow*.49)*line
  const low=Math.max(m.D??0,rest)
  const reach=Math.max(m.C??0,m.U??0,m.O??0,m.P??0)
  const bow=Math.max((m.B??0)*(.88+.08*beat),1.29*(q.curtain?.bend??0))
  const knees=(m.K??0)*.371
  const salute=m.S??0
  const {track,depth,run,stride,yaw}=travel(id,s,q.liftHeld)
  return {time:flow,low,beat,line,reach,bow,knees,salute,twist,run,stride,seam,track,depth,yaw,
    point:m.P??0,brow:m.F??0,heart:m.H??0,offer:m.O??0,up:m.U??0,
    breathe:(.012+.017*line)*sin(flow*1.19),
    rock:(.052*line+.168*beat)*thrust+.069*run*cos(stride),
    glance:.21*sin(flow*.56)+.12*sin(flow*.138)+(m.P??0)*.16,
    spread:.13+.12*thrust+.38*reach+.08*beat,
    nod:(.046*line+.24*beat)*thrust+.19*low+.1*(m.F??0)}
}
