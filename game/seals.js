import {tracks,fade} from './show.js'

// Seconds on the Ganzhou clock. Only 戒 begins on the first frame of its
// own recording. The other cards straddle a cut, often mid fade.
export const seals=[
  ['贪',3,267.57,268.54,269,269.47],
  ['嗔',5,192.40,193.47,199.20,200.40],
  ['痴',7,349.97,351.00,356.70,357.90],
  ['戒',9,0,0,13,15.13],
  ['定',13,285.40,286.43,290.53,291.87],
  ['慧',19,364.10,365.20,367.03,369.53]
].map(([name,n,a,b,c,d],i)=>{
  const part=tracks[n-1],start=part.start+a
  return {name,part,index:i,start,up:part.start+b,down:part.start+c,end:part.start+d,
    file:'seal-'+(i+1)+'.webp'}
})
export const finale=tracks[20].start+170.47
export const finaleActive=time=>time>=finale&&time<tracks[21].start
// The walls start before their corresponding portrait cards. Keep a
// continuous clock through the audio joins at P13/P14 and P19/P20.
const chapterWalls=[
  {id:1,name:'定',start:tracks[12].start+284,end:tracks[13].start+5},
  {id:2,name:'慧',start:tracks[18].start+363,end:tracks[19].start+7},
  {id:3,name:'六字',start:finale,end:finale+17.63}
]
export function chapterWallAt(time){
  return chapterWalls.find(c=>c.start<=time&&time<c.end)
}
export function sealAt(time){
  for(const cue of seals){
    if(time<cue.start)break
    if(time<cue.end){
      const ink=(cue.start===cue.up?1:fade(cue.start,cue.up,time))*(1-fade(cue.down,cue.end,time))
      return {cue,ink}
    }
  }
  return null
}
// On the first four cues the centre wall is unlit. The other two have
// independent footage. End the final VCR in blackout, not generic graphics.
export function sealLighting(time){
  // Include the lead-in and recovery. The real flash is already in the wall
  // footage. Leave the audience's wristbands visible through the blackout.
  if(time>=finale-.65&&time<tracks[21].start+.7)
    return fade(finale-.65,finale,time)*(1-fade(tracks[21].start,tracks[21].start+.7,time))
  for(const {start,end,index} of seals){
    if(time<start-.48)break
    if(time<end+.7){
      const gate=fade(start-.48,start,time)*(1-fade(end,end+.7,time))
      return gate*[.78,.98,.99,1,.97,.94][index]
    }
  }
  return 0
}
