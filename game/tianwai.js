// Ganzhou, part 33. Frame numbers refer to the 30 Hz wide shot. The
// visible cues lead the transient on the recording by different amounts.
export const tianwaiMarks={
  fan:5620/30, roof:5662/30, paper:5665/30, sparks:5672/30, peak:5674/30,
  downbeat:188.36, beat:1.77, blackout:274.47
}
// Subtracting a two-hour track offset can land just before a cue on a seek.
export const paperAge=s=>Math.round((s-tianwaiMarks.paper)*1e9)/1e9
export const tianwaiViews=[
  [185.8,'卡点全景',[-46,24,94,-17,17,-1,51,0,14]],
  [185.8,'原座看爆点',null],
  [187.05,'台沿喷花',[-25,9,57,-11,8,18,43]],
  [190.25,'蓝色纸雨',[18,8,52,1,12,14,51]],
  [243.2,'顶排扫光',[-38,23,92,-5,18,0,46,0,12]],
  [262.6,'尾奏收灯',[21,25,89,0,15,0,51]]
]

// Short-short-long chases in the introduction. The intervals shorten
// before the blue audience relay. Do not extend the chorus tempo back here.
const intro=[[47.35,48.1,48.83,49.22,50.2],[52.64,53.32,53.98,54.33,55.18],
  [57.57,58.13,58.63,59,59.8],[61.98,62.57,63.1,63.54,64.33],
  [66.13,66.62,67.09,67.66,68.3],[69.7,70.12,70.49,71.03,71.8]]
const ending=[264.43,265.03,265.63,266.3,266.77,267.07,267.37,267.67,267.97,
  268.33,268.63,268.93,269.23,269.53,269.83,270.13,270.5,270.8,271.1,271.4,271.71,272.02]
const seats=[264.73,265.07,265.87,266.13,266.8,267.4,268.23,269.47,270,270.3,271.33,272.87]
export function tianwaiCue(s,fade){
  const m=tianwaiMarks
  const span=(a,b,c,d)=>fade(a,b,s)*(1-fade(c,d,s))
  const flash=(at,r)=>1-fade(0,r,Math.abs(s-at))
  const chase=(times,w)=>times.reduce((v,k)=>Math.max(v,flash(k,w)),0)
  let taps=0
  if(s>=47&&s<81){
    for(const [a,b,c,d,e] of intro){
      const half=(b-a)*.48
      taps=Math.max(taps,flash(a+.08,half),flash(b+.08,half),span(c-.06,c+.09,d,e))
    }
    taps=Math.max(taps,span(73.18,73.56,78.91,80.42)*(.48+.52*chase([73.66,74.71,75.43,76.06,76.74,77.38,78.1],.44)))
  }
  const verse=span(94.84,97.91,164.71,166.64)
  const blue=verse*(1-.46*span(164.76,164.93,166.33,166.64)*(.5+.5*Math.cos((s-165.16)*21)))
  const hold=span(166.38,166.64,187.31,187.63)
  const fan=span(m.fan-.03,m.fan+.18,188.97,189.47)
  const chorus=span(m.roof-.04,m.roof+.025,273.61,m.blackout)
  const coda=span(264.45,264.64,272.18,272.47)
  const top=coda?chase(ending,.155):0
  const stands=coda?chase(seats,.22):0
  const roof=chorus*(1-coda*(.96-.96*top))
  const foot=chorus*(1-coda*(.84-.75*stands))
  const flare=span(m.roof-.025,m.roof+1/30,189.03,191.52)+
    .76*span(243.12,245.87,247.05,250.52)
  const gold=span(m.sparks-.023,m.peak,189.18,189.87)
  const white=span(m.roof-.04,m.roof+1/30,188.99,189.59)+.22*flash(190.46,.69)
  const phase=(s-m.downbeat)/m.beat
  const pulse=phase<0?0:chorus*Math.exp(-8*((phase+1e-9)%1))*(1-coda)
  const rim=Math.max(.53*taps,.86*blue,roof)
  const flood=chorus*(1-.6*coda+.52*stands)
  const power=.023+.24*taps+.44*blue+.057*hold+.27*fan*(1-chorus)+.49*flood+.18*white+.25*gold
  const light=.017+.31*taps+.57*blue+.14*hold+.54*fan*(1-chorus)+
    flood*(.87+.085*pulse)+.095*white+.14*gold
  const wash=.015+.08*taps+.16*blue+.3*fan*(1-chorus)+.37*chorus+.034*white-.071*gold
  const zoom=.053+.093*blue+.061*chorus-.034*fan-.056*pulse
  return {tianwai:true,age:paperAge(s),phase,pulse,white,gold,fan,flare,
    blue,rim,roof,foot,chorus,hold,taps,light,power,wash,zoom,dark:1-Math.min(1,light*1.6)}
}
