import {diamondPrelude} from './diamond-prelude.js'

// Times in the local 12/05 P18 audio. Each cue is evaluated independently on
// every seek, including the silent lead-in and the accumulation of foil.
export const hitTime=155.76
export const fanTime=230.4
export const leadIn=150
// Accents measured on the local P18 bass and snare tracks. The drop at
// 155.76 precedes the first recorded kick. Leave the 217–230 s break quiet.
const accents=[
  100.79,108.68,112.67,118.9,120.51,123.19,124.14,124.97,126.13,127.11,128.11,129.81,
  131.07,133.06,133.98,134.47,135,136.47,137.67,139.91,140.55,143.09,146.52,147.53,148.5,
  150.47,151.82,153.66,155.87,156.37,157.58,158.3,159.51,160.25,161.44,162.17,163.37,
  164.1,166.03,168.35,168.91,171.11,171.85,173.06,173.78,174.99,176.92,177.65,178.87,
  179.54,180.25,181.74,183.04,183.72,184.91,187.05,188.54,190.48,191.46,192.41,194.15,
  196.61,198.47,199.73,201.13,201.57,202.1,202.73,203.07,205.96,206.94,207.91,208.99,
  210.13,212.74,213.71,214.7,215.17,216.56,230.4,230.94,231.63,232.39,233.29,233.76,
  235.2,235.69,236.9,238.85,240.78,241.5,242.72,243.81,244.64,245.86,246.59,248.21
]
export function diamondAccent(s){
  let lo=0,hi=accents.length
  while(lo<hi){
    const mid=(lo+hi)>>1
    if(accents[mid]<=s+.023)lo=mid+1
    else hi=mid
  }
  const age=lo?s-accents[lo-1]:Infinity
  return {index:lo,hit:age>=.55?0:Math.min(1,(age+.023)/.023)*Math.exp(-7.7*Math.max(0,age))}
}
// Fitted to the 12/05 long-side recording. Last value clips the first
// few rows in front of the lens on the rear stand.
export const diamondViews={
  long:[-48.347,22.841,95.136,-22.814,19,-1.549,50.781,-.02,16],
  close:[-13,9.7,32,0,8,0,34],
  parasols:[54,8.25,-5.4,28.54,4.96,.13,15.7]
}
export function diamondCue(s,fade){
  const band=(a,b,c,d)=>fade(a,b,s)*(1-fade(c,d,s))
  const impact=s-hitTime
  const flash=band(hitTime-.025,hitTime+.024,hitTime+.13,hitTime+.47)
  const question=band(151.8,153.5,hitTime-.04,hitTime+.04)
  const build=band(123.14,123.35,150.8,152.8)
  const chorus=band(hitTime-.02,hitTime+.045,216.9,217.48)
  const coda=band(230.28,230.59,247.46,248.16)
  const blackout=band(0,3,247.6,249.1)
  const solo=band(184.9,187,216.8,217.48)
  // At 03:21 there are oblique white streaks below the eaves while the
  // portrait camera cuts to blue. Duration and sweep are interpolated.
  const slant=band(198.45,199.75,204.55,206.1)+.63*band(210.23,214.02,216.54,217.2)+
    .71*band(233.06,233.51,246.52,247.36)
  const cool=band(216.95,217.5,230.24,230.61)
  const {hit,index}=diamondAccent(s)
  const pulse=Math.max(hit,.52*Math.pow(.5+.5*Math.cos((s-155.78)*Math.PI*2*122/60),4))
  const fan=band(fanTime-.07,fanTime,231.43,231.8)
  // The return after the fan is a short dip in the house. Both cameras
  // keep showing the bow. Do not blank the wall or restart the paper.
  const dip=band(231.54,231.97,232.69,233.46)
  const line=fade(185.2,200.92,s)
  const dance=band(91.38,94.8,256.94,260.15)
  const spread=band(99,119.6,123.14,148.67)
  const groupX=13.6+14.69*line-4.29*spread
  const banks=build*.46+chorus+coda*.86*(1-.96*dip)
  const paper=band(hitTime,hitTime+.15,246.9,249.4)
  const rim=band(179.3,185.6,215.8,217.6)+band(230.4,232.1,247.5,248)
  // The question is almost black, but the portrait feed keeps playing.
  const house=(.28+.27*banks+.12*solo+.18*fan)*(1-.96*question)*blackout*(1-.92*dip)
  const rail=(.43*(1-build)*(1-chorus)+.23*build+.17*chorus+.73*solo+.45*coda+.46*cool)*(1-question)*blackout*(1-.97*dip)+
    .68*band(247.6,249.1,256.9,259.4)
  const deckDots=(.8*build+chorus+coda*(.57+.68*fan))*(.81+.19*pulse)*(1-dip)
  // An uninterrupted overhead opening is visible across these cuts.
  // Stow both cradles rather than cycling them through the LED image.
  const wash=.57+.19*banks+.13*solo+.09*flash
  const zoom=.12+.15*banks+.13*flash+.06*solo+.11*fan
  const close=1-band(111,116,167.8,169.3)-band(178.6,180.2,182.1,184.4)-band(192.3,194,206,207)-band(229.1,231.7,246,248)
  const bow=band(152.67,153.64,153.98,154.63)+band(180.4,183,189,190.7)+band(199.2,200.9,202.8,204.4)
  const reach=band(154.4,155.82,157.85,159.4)+band(237.9,239.4,244,246)
  const light=(.74+.13*banks+.11*solo)*(1-.2*question)*(.018+.982*blackout)*(1-.92*dip)
  const hues=cool>.5?'opal':s<123?'dusk':'ruby'
  const prelude=diamondPrelude(s,fade)
  const cue={impact,flash,question,build,chorus,coda,solo,slant,cool,pulse,banks,blackout,paper,rim,prelude,
    house,rail,deckDots,wash,zoom,close,bow,reach,light,hues,hit,index,fan,dip,line,dance,spread,groupX}
  if(prelude){
    const {weight,energy,pair,pearls,cold,hit,silence,foot,row,white}=prelude
    const tint=(base,value)=>base+weight*(value-base)
    cue.house=tint(house,prelude.house+.082*hit+.16*pearls)
    cue.light=tint(light,.55+.23*energy+.09*pair+.12*pearls-.13*silence+.17*white)
    cue.wash=tint(wash,.26+.24*energy+.13*hit+.15*pearls)
    cue.rail=tint(rail,(.063+.12*energy+.15*foot+.06*cold)*(1-.92*row))
    cue.zoom=tint(zoom,.086+.168*energy+.067*foot+.043*hit)
  }
  return cue
}
