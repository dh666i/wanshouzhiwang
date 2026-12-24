import {weather,waveAt} from './weather-cues.js'

// 35. A quieter, low shoal during the verses. On “跃出海面” two
// shoals clear the long sides and dive back before the firework salute.
export const breaches=[
  {entry:188.45,top:192.53,land:196.61,end:204.65},
  {entry:356.47,top:359.97,land:363.47,end:371.89}
]
// The first jump is a pair of low arcs. The reprise sends four schools
// through the opening. u=0 at take-off, 1 at the sung crest and 2 on
// re-entry. The last fish follow the leads as foam rolls over the banks.
export function surfCue(time,breach){
  if(!breach||time<breach.entry||time>=breach.end)return null
  const {entry,top,land}=breach
  const high=entry>300
  const u=(time-entry)/(top-entry)
  const release=Math.max(0,(time-land)/(breach.end-land))
  return {u,high,schools:high?4:2,height:high?143:98,release}
}
const notes=[
  [118.07,.31],[122.43,.41],[126.43,.43],[128.83,.48],[132.17,.39],[135.91,.69],[139.83,.52],
  [141.87,.51],[147.64,.42],[151.28,.53],[154.22,.58],[156.24,.53],[161.78,.43],[164.67,.44],
  [168.24,.48],[173.59,.72],[178.97,.54],[181.55,.61],[188.45,.92],[192.53,.78],[195.61,.63],[202.31,.78],
  [226.93,.45],[231.75,.57],[236.64,.56],[239.82,.61],[243.71,.57],[247.77,.69],[252.37,.56],
  [255.71,.72],[259.53,.55],[262.81,.61],[266.39,.69],[269.98,.77],[273.85,.54],[278.93,.65],
  [284.6,.72],[287.87,.77],[291.46,.81],[295.05,.55],[299.12,.38],[306.57,.21],
  [313.48,.29],[318.54,.38],[321.2,.45],[324.69,.38],[329.14,.58],[336.37,.32],[339.12,.52],
  [341.65,.75],[343.74,.62],[347.01,.73],[350.67,.66],[354.46,.78],[356.47,1],[358.41,.66],
  [359.97,.91],[361.62,.8],[363.88,1],[366.72,.77],[371.89,.39]
]
export function reefCue(s,fade){
  const gate=(a,b,c,d)=>fade(a,b,s)*(1-fade(c,d,s))
  const verse=gate(117.8,135.91,195.61,210.86)
  const dark=gate(224.54,239.82,291.46,311.47)
  const rise=gate(313.46,345.68,366.72,374.52)
  const density=.78*verse+.53*dark+rise
  if(!density)return null
  const wide=gate(172.68,188.45,196.61,204.65)*.78+gate(337.11,355.97,363.47,371.89)
  const colour=gate(359.97,363.88,368.24,374.52)
  const breach=breaches.find(b=>s>=b.entry-17&&s<b.end)
  const crest=breach?Math.max(0,1-((s-breach.top)/(breach.top-breach.entry))**2):0
  return {kind:weather.reef,time:s,density,wind:wide,sky:crest,still:colour,
    low:dark?0x122587:0x036fe3,high:dark?0xff6937:0x76ffec,...waveAt(s,notes),breach,surf:surfCue(s,breach)}
}
