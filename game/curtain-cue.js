// Local time in 36-venue. The aperture first opens under the second bow.
// The wide shot loses the return lift in the smoke, so bring it back unlit.
export function bowAt(id,s,fade){
  if(id!==35&&!(id===34&&s>=596))return null
  const t=id===34?s-628:s
  if(t>=65)return null
  const gate=(a,b,c,d)=>fade(a,b,t)*(1-fade(c,d,t))
  return {t,wave:gate(-32,-6,26,48),descent:gate(16.91,20.76,39.1,48.5),
    smoke:gate(18.59,20.16,27.2,45.8),bend:gate(14.15,15.9,20.1,21.3),light:gate(-3.1,4.3,25,53)}
}
export const dropHeight=2.59
export const deckDrop=q=>q.liftHeld?0:(q.curtain?.descent??0)*dropHeight
