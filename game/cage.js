import {accentAt} from './accents.js'
import {cagePose} from './cage-pose.js'
import {cageDrums,cageSticks} from './cage-hits.js'

// 背过手 · Ganzhou audio clock. The other camera reaches the hand earlier.
// Each department samples the same clock, including on a backwards seek.
export const cageMarks={grille:18.095,wall:20.25,breach:195.925,press:243.98,side:244.5,
  jets:245.12,release:245.72,burst:246.68,black:248.52,finale:248.97,
  firstRay:248.765,answer:263.43,lastWhite:281.9,out:283.04,end:283.325}
export const roofView=[-26,12.2,8.5,1.4,11.65,-1.9,66]
export const cageViews=[
  [0,'完整舞台',null],
  [15.6,'铁笼亮相',[1,15,82,0,15,3,41]],
  [18,'看台看升屏',[-17,18.5,81,0,13.2,0,21]],
  [66,'悬台全景',[-4,13.4,49,0,11.65,0,14]],
  [92.2,'红白交锋',[-30,17,84,0,15,2,48]],
  [192.8,'机械手探出',[2,17,64,0,19,16,27]],
  [209.6,'翻腕扣笼',[-12,15,60,0,18.8,16,28]],
  [240.8,'喷花破笼',[2,18,90,0,16,5,46]],
  [248.55,'红白追光',[-30,24,98,-4,16,0,56]],
  [240.8,'原座看破笼',null],
  [35.1,'链阵近景',[.52,4.66,-2.11,0,4.76,0,38]],
  [104.8,'背身展臂',[-.74,5.18,-2.84,0,4.63,0,39]],
  [162.1,'绕颈侧拉',[-1.12,4.85,2.11,0,4.86,0,34]],
  [243.72,'挣脱瞬间',[.46,4.48,3.64,0,4.59,0,39]],
  [251.7,'幕内灯阵',[-7.8,13.45,12.4,2,9.35,-4,56]],
  [263.4,'红白扇扫',[16,24,84,0,15,2,46]],
  [268.72,'顶光落台',roofView],
  [277.85,'地灯收尾',[-9,28,81,0,15,0,44]]
]

// Downbeats and guitar/drum attacks picked from P13. Keep the small
// syncopations in the automatic onset track on a separate dimmer.
const attacks=[
  11.04,14.42,18.095,20.25,20.55,21.19,23.04,24.9,25.2,25.495,26.125,26.735,
  27.99,29.855,31.065,31.385,31.685,32.94,35.105,35.415,36.63,39.455,43.67,
  52.22,57.67,61.385,67.21,72.185,76.24,80.565,83.33,87.015,92.275,96.015,
  107.165,115.32,121.985,130.375,134.995,137.1,141.46,146.39,148.94,151.32,
  154.785,157.125,161.205,163.77,167.76,176.095,184.15,186,187.58,190.995,
  194.645,195.925,206.305,211.235,215.96,217.705,218.32,221.435,222.545,
  223.9,226.86,228.635,232.205,235.58,239.46,240.8,243.98,245.12,245.72,
  246.34,246.525,246.68,247,247.525,247.745,248.5,248.66,248.97,249.47,
  249.96,250.22,250.68,251.455,251.92,252.705,253.605,253.92,254.48,
  255.17,255.585,256.08,256.955,257.635,258.26,258.78,259.975,260.135,
  260.895,261.8,262.285,262.585,263.785,264.385,264.96,265.855,266.155,
  266.77,267.49,268.72,269.37,269.895,270.78,271.265,271.81,272.65,
  273.725,274.265,274.83,275.915,276.675,277.395,277.905,278.7,279.8,
  280.71,281.81,282.885,283.325
]
// Leave the bowl time to answer the stage before launching the next wave.
const surges=[20.25,96.015,154.785,195.925,245.12,246.68,249.465,251.46,253.875,
  255.58,258.125,259.97,261.615,263.78,266.31,268.485,271.26,273.41,274.825,
  276.675,278.69,279.79,281.165]
function previous(times,s){
  let a=0,b=times.length
  while(a<b){
    const i=(a+b)>>>1
    if(times[i]<=s+1e-7)a=i+1
    else b=i
  }
  return a-1
}
// The two envelopes overlap. A stick must never cut short the bass decay.
// Use the song clock for both the moving bank and the delayed floor wave.
const drumTimes=cageDrums.map(([ms])=>ms/1000)
const stickTimes=cageSticks.map(([ms])=>ms/1000)
function rhythm(s,fade){
  const low=previous(drumTimes,s+.024),high=previous(stickTimes,s+.024)
  const envelope=(age,tail)=>fade(-.024,0,age)*(1-fade(.032,tail,age))
  let drum=0
  for(let j=low;j>=0&&s-drumTimes[j]<.254;j--){
    drum=Math.max(drum,cageDrums[j][1]*.01*envelope(s-drumTimes[j],.254))
  }
  const stick=high<0?0:cageSticks[high][1]*.01*envelope(s-stickTimes[high],.123)
  const delay=low<0?1:Math.min(1,s-drumTimes[low])
  return {drum,stick,bank:(high+1)%4,delay}
}
export function cageCue(s,fade){
  const m=cageMarks
  const gate=(a,b,c,d)=>fade(a,b,s)*(1-fade(c,d,s))
  const hit=(t,d)=>gate(t-.035,t,t+.035,t+d)
  const i=previous(attacks,s),age=s-(attacks[i]??-10)
  const wave=Math.min(4,s-(surges[previous(surges,s)]??-10))
  const accent=accentAt(12,s)
  const kick=1-fade(.038,.31,age)
  const {drum,stick,bank,delay}=rhythm(s,fade)
  const scored=gate(246.89,247.1,281.82,m.lastWhite)
  const guitar=Math.max(kick*.38,accent.pulse*1.31)
  const effort=Math.max(kick,guitar*.78)
  const tap=guitar*(1-scored)+stick*scored
  const pulse=effort*(1-scored)+Math.max(drum,.74*stick)*scored
  const phase=i<0?0:i+fade(.01,Math.min(1.1,(attacks[i+1]??s+2)-attacks[i]),age)
  // The wall falls off much faster than the scattered light. By frame
  // 248.50 the remaining glints in the wide shot are behind the grille.
  const wall=gate(18.04,m.wall,247.7,m.black)*(1-.94*fade(247.73,248.19,s))
  // The red pickup is visible through the unlit mesh. It turns warm white
  // near the first vocal. Only the edge points linger after the release.
  const pickup=1-fade(30.2,39.46,s)
  const edge=fade(10.65,11.04,s)*(1-fade(256,265,s))
  const hole=fade(m.breach-.2,197.06,s)
  const hand=gate(195.66,196.64,245.53,245.88)
  const crush=gate(242.82,m.press,245.39,m.release)
  const arc=gate(m.side-.02,m.side,247.12,248.03)
  const burst=s-m.burst
  const impact=hit(m.burst,.41)
  const rebound=gate(247.49,247.55,247.75,247.83)*(.54+.46*stick)
  const hush=gate(245.73,245.95,246.56,m.burst)
  // The 27 eave hits in the Ganzhou wide shot run from 248.77 to
  // 280.94. One eighth on, three off at 97 bpm. The red/white low fan
  // starts answering in the gaps at 263.43. Keep the guitar clock intact.
  const finale=gate(248.66,m.firstRay,282.98,m.out)
  // The vertical lattice is still visible in front of the floor points
  // at 282.9. Fade all three tiers together as the wall goes dark.
  const transmission=gate(9,11,282.98,m.out)*(1-wall)*(.22+.32*finale)
  const cycle=Math.max(0,(s-m.firstRay)*97/120)
  const dt=(cycle-Math.floor(cycle+.5))*120/97
  const rays=gate(248.71,m.firstRay,281.24,281.32)*fade(-.04,.017,dt)*(1-fade(.268,.359,dt))
  const rake=gate(m.answer,263.58,281.81,m.lastWhite)*(dt<0?1-fade(-.11,-.014,dt):fade(.33,.49,dt))
  // Soften the camera's rapid white flicker into two focused pulses.
  const closing=Math.max(gate(281.84,m.lastWhite,281.98,282.32),gate(282.27,282.5,282.61,282.88))
  // Keep the filmed shutter and motor positions. Dim between attacks
  // instead of holding the answering fan at full power for 18 seconds.
  const outer=Math.max(rays*(.78+.22*pulse),rake*(.37+.51*drum+.12*stick),
    .44*drum,.27*stick,closing)
  const blackout=gate(247.83,248.31,248.68,m.firstRay)
  const dark=Math.max(1-fade(10.65,11.04,s),.91*finale*(1-outer),.76*hush,.86*blackout,fade(282.88,m.out,s))
  // Separate circuits behind the unlit scrim and on the floor. The
  // downstage line stays visible even when both outer rings are out.
  const inner=gate(248.59,248.94,281.83,282.83)*
    Math.min(1,.29+.51*drum+.4*stick+.19*rays+.31*closing)
  const spread=fade(272.27,278.7,s)*finale
  // Keep some vertical light in the pauses between the eave hits.
  // The last two whites close before the isolated floor points at 282.9.
  const downlight=gate(248.67,m.firstRay,282.61,282.82)*
    Math.min(1,.15+.45*drum+.26*stick+.49*rays+.09*rake+.06*spread+.8*closing)
  const tiles=gate(248.73,249.28,282.97,m.out)*(.2+.31*drum+.1*stick+.07*rake+.66*spread)
  const chorus=gate(93.8,96.015,115.32,117.7)+gate(151.32,154.785,191,195.52)
  const grid=gate(10.65,11.04,18.095,19.5)
  const fan=gate(18.01,18.38,20.25,22.4)+gate(242.74,243.98,244.68,245.24)
  const red=Math.min(1,.96*chorus+.68*hole*wall+finale)
  const white=Math.max(.65*hit(m.grille,.55),.69*hit(m.wall,.39),.46*hit(m.breach,.33),
    .42*hit(m.press,.48),.32*hit(m.jets,.32),impact,.58*rebound,
    rays*(.55+.24*pulse),rake*(.12+.29*drum),.27*finale*drum,closing,
    .29*chorus*pulse)*(1-dark)
  const blue=(1-.87*red)*(1-dark)
  const rim=(.19*grid+.43*fan+wall*(.09+.42*chorus+.12*tap)+.51*arc+
    finale*(.21+.49*pulse)+white*.44)*(1-dark)
  const power=(.032+.09*wall+.22*chorus+.11*fan+.14*crush+.27*white+
    finale*(.17+.4*pulse)+.08*wall*tap)*(1-dark)
  const laser=gate(244.65,245.19,248.59,248.95)*(.49+.39*stick)*(1-Math.max(0,dark-.44*blackout))+
    gate(248.72,248.96,281.78,281.93)*(.18+.23*drum+.59*stick+.12*rays)
  return {cage:true,...cagePose(s,fade,effort),phase,kick,tap,pulse,age,wave,wall,hole,hand,crush,arc,impact,burst,finale,laser,
    drum,stick,bank,delay,rebound,
    grid,fan,red,blue,white,rim,dark,power,chorus,pickup,edge,cycle,rays,rake,closing,inner,downlight,tiles,spread,transmission,
    zoom:.046+.05*grid+.096*fan+.04*chorus+.018*rays+.025*rake+.043*closing+.062*pulse*(1.-.83*finale)+.043*drum,
    mist:(.18*wall+.11*chorus+.22*hole*wall+.4*arc)*(1-dark)+.23*inner+.17*closing,
    wash:(.07+.16*wall+.24*chorus+.38*white*(1-.71*finale)+.06*finale*pulse)*(1-dark)+.19*inner+.21*tiles,
    light:(.48+.2*wall+.17*chorus+.27*fan+.39*white+finale*(.26+.23*pulse))*(1-dark)}
}
