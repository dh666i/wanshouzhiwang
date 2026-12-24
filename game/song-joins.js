// Both songs continue across a file cut. The programme rounds up to
// integer seconds, whereas LiveClock advances at the actual AAC ending.
// Ease the fractional tail into the preceding movement and hold there
// on a paused seek. Keep lyric cues, media positions and hits unwarped.
const joins={
  28:{end:1080,audio:1079.8933333,start:1076.76},
  32:{end:1079,audio:1078.6133333,start:1073.91}
}
export const songContinues=id=>id===28||id===32
export function motionTime(id,s){
  const cut=joins[id]
  if(!cut||s<=cut.start)return s
  if(s>=cut.audio)return cut.end
  const u=(s-cut.start)/(cut.audio-cut.start)
  return s+(cut.end-cut.audio)*u*u*(3-2*u)
}
