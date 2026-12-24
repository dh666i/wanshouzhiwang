// Geometry of the optional local video sheets. No image data is included.
export const wallRate=24, sheetSeconds=5,wallDuration=262
export const wallWidth=768,wallHeight=168
const sheetFrames=wallRate*sheetSeconds
const cols=10,rows=sheetFrames/cols
export function wallFrame(time){
  if(!Number.isFinite(time)||time<0||time>=wallDuration)return null
  const tick=Math.floor(time*wallRate+.000001),n=tick%sheetFrames
  return {page:Math.floor(tick/sheetFrames),x:n%cols*wallWidth,y:Math.floor(n/cols)*wallHeight,tick}
}
