import {openingHits} from './overture-hits.js'

// P01. The show follows the recorded sound, including the delay between
// the camera and the audience mic. Never integrate phase using render dt.
export const openingMarks={
  cold:281.16, chase:293.78, fan:321.98, close:325.4,
  jets:339.08, curtain:342.065, gate:342.58
}
// Ignition by site, in the same order as the drum roll. Two short edges
// lead, then the long faces answer each other with opposite directions.
export const openingJets=[339.08,339.38,339.53,339.68,339.98,340.275,340.43,340.58,340.78,340.98,341.18,341.38]

const beats=openingHits.filter(hit=>hit[3]).map(([ms])=>ms/1000)
const march=beats.indexOf(openingMarks.chase)
const cameraHits=[281.16,282.46,286.59,288.965,291.38,293.78,296.175,298.575,300.975,
  303.375,305.775,308.175,310.58,312.98,315.38,317.78,320.18,321.98,323.89,325.4,
  328.96,330.98,332.18,333.38,335.78,337.88,339.08,340.58,342.065,342.98,345.915]
function previous(list,s){
  let lo=0,hi=list.length
  while(lo<hi){
    const mid=(lo+hi)>>>1
    if(list[mid]<=s)lo=mid+1
    else hi=mid
  }
  return lo-1
}
export function openingZoom(s,fade){
  const i=previous(cameraHits,s+.105)
  if(i<0)return 0
  const at=cameraHits[i]
  const force=at===openingMarks.fan?.059:at===342.98?.055:at<293?.032:.043
  return force*fade(at-.105,at,s)*(1-fade(at+.034,at+.52,s))
}
const taps=openingHits.map(([ms])=>ms/1000)
const waves=[7.12,54,98.08,146.01,196.1,218.1,242.38,273.8,...cameraHits,347.71]
export function openingRhythm(s,fade){
  const i=previous(beats,s),age=i<0?2:s-beats[i]
  const phase=i<0?(s-beats[0])/.6-march:
    i-march+Math.min(1,age/((beats[i+1]??beats[i]+1)-beats[i]))
  const tick=previous(taps,s+.026)
  let bass=0,crack=0,fill=0
  // The leading edge spans one frame. The broad bass tail and the shorter
  // top-row attack can overlap without a fill extinguishing the downbeat.
  for(let j=tick;j>=0&&s-taps[j]<.45;j--){
    const dt=s-taps[j],hit=openingHits[j]
    const attack=fade(-.026,0,dt)
    const bright=attack*(1-fade(.024,.129,dt))*hit[2]*.01
    const body=attack*(1-fade(.029,hit[3]?.288:.151,dt))*hit[1]*.01
    bass=Math.max(bass,body)
    if(hit[3])crack=Math.max(crack,bright)
    else fill=Math.max(fill,bright)
  }
  return {phase,bass,crack,fill,tick,beatAge:Math.min(2,age)}
}
export const openingViews=[
  [279,'完整灯光秀',null],
  [291.6,'上下追光',[11,15,91,0,16,0,49]],
  [305.4,'贴地激光',[-29,8.2,73,-3,13,0,52]],
  [319.2,'四塔合冠',[0,28,99,0,31,0,61]],
  [325.4,'赤红回扫',[-51,23,88,-8,15,0,57]],
  [337.8,'金焰开门',[23,16,95,0,14,0,46]],
  [342.3,'金翼掠场',[5,25,96,0,22,0,64]],
  [319.2,'双塔侧看',[109,23,2,41,25,0,67]],
  [279,'原座看灯光秀',null]
]

export function overtureCue(s,fade){
  const m=openingMarks
  const gate=(a,b,c,d)=>fade(a,b,s)*(1-fade(c,d,s))
  const strike=(at,length)=>gate(at-.061,at,at+.025,at+length)
  // Amber bulbs and warm crosslight. The spoken cards should stay legible.
  const title=gate(94.4,97.6,99.6,103.9)
  const warm=.68*gate(6.97,7.3,8.27,13.72)+.27*gate(48,54,55,60)+.87*title+
    .48*gate(145.65,147.2,179.95,184.3)+.57*gate(194.8,196.25,224.1,228.2)+
    .44*gate(241.2,243.1,247.8,251.6)+.58*gate(267.3,277,280.46,m.cold)
  const cold=gate(m.cold,m.cold+.13,283.25,283.6)
  const drive=gate(293.1,m.chase,320.33,321.7)
  const reprise=gate(330.9,331.19,335.86,336.36)
  const {phase,bass,crack,fill,tick,beatAge}=openingRhythm(s,fade)
  const pulse=Math.max(bass,crack*.87,fill*.34)
  const rhythm=gate(279,281.1,342.98,345.9)
  const build=fade(298,320.5,s)
  const chase=drive*(.48+.52*build)+reprise*.95
  const fan=gate(m.fan-.165,m.fan,m.close,325.75)
  const shock=strike(m.fan,.51)
  const redBeat=Math.max(...[326.83,328.96,330.98].map(t=>strike(t,.71)),
    gate(326.93,327.36,331,331.39)*pulse*.82)
  const red=gate(321.88,323.72,336.18,338.25)
  const scan=gate(336.38,336.6,340.99,341.38)
  const white=Math.max(.76*strike(m.cold,.35),.59*strike(283.32,.41),.44*strike(301.58,.23),
    .59*strike(321.38,.18),shock,.46*strike(m.close,.21),.54*strike(333.38,.21),
    .75*strike(335.78,.25),.18*scan*pulse,.71*strike(340.43,.24),.82*strike(m.curtain,.54))
  const black=gate(341.4,341.69,341.92,m.curtain+.015)
  const curtain=fade(m.curtain,m.curtain+.14,s)*(1-fade(345.3,349.1,s)*.84)
  const gild=fade(342.45,344.45,s)
  const gold=gate(m.jets,m.jets+.36,341.23,341.8)
  const laser=gate(296.9,299.24,320.44,321.62)*(.32+.68*build)+fan+.76*reprise+.64*scan
  // The four tower projectors come together above the actual eave height.
  const crown=.42*gate(94.75,98,99.48,104.6)+.21*cold+
    gate(311.42,321.57,325.16,326.61)+.36*reprise+.56*gate(341.94,342.6,344.4,348.83)
  const blue=Math.max(cold,gate(284.24,286.59,325.55,326.18),reprise,
    scan*.75,curtain*(1-gild))
  const rim=1-fade(112,140,s)+.61*gate(176,179,181,183)+
    gate(280.9,281.23,284.34,286)+.58*gate(288.16,289.12,290.45,291.45)+
    (chase+scan)*(.036+.58*crack)+fan*(.23+.54*shock)+.38*white
  const foot=gate(99.8,101.6,141.88,145.8)*.59+
    gate(145.8,146.04,182.1,185)+gate(194.9,196,227.1,230.3)+
    gate(241.4,243.05,279.97,281)*(.54+.27*Math.sin(s*2.1))+
    chase*bass*.55+fan*(.24+.46*shock)+.77*curtain+.23*scan*pulse
  const wave=Math.min(4,s-(waves[previous(waves,s)]??-4))
  const wings=gate(343.52,344.19,348.34,349.84)
  const power=s<280?.45+.17*warm:
    (.08+.15*cold+.11*chase+.39*fan+.29*redBeat+.24*gold+.49*curtain+.17*white+.28*wings+
      rhythm*(.22*bass+.057*crack))*(1-.88*black)
  return {overture:true,warm,cold,phase,pulse,bass,crack,fill,tick,beatAge,rhythm,chase,fan,curtain,red,redBeat,blue,rim,foot,
    white,crown,gild,gold,black,laser,wave,wings,age:s-m.jets,arc:gate(m.jets,m.jets+.05,341.75,342.58),
    zoom:.046+.067*warm+.015*chase+.041*fan+.18*curtain+.054*bass*rhythm,
    mist:.12*warm+.34*cold+.14*chase+.51*fan+.25*redBeat+.32*gold+.46*curtain+.12*rhythm*bass,
    wash:.08+.34*warm+.17*chase+.53*fan+.67*gold+.42*curtain,
    light:(.69+.19*warm+.25*chase+.32*fan+.23*curtain+.18*white)*(1-.94*black),
    power:Math.min(1,power)}
}
