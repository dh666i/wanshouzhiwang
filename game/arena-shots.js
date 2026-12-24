import {pondCentre} from './layout.js'
import {outsideViews} from './horizon-cues.js'
import {lanternClimax} from './sky-cues.js'
import {finaleBreak} from './concert-cues.js'
import {cageMarks} from './cage.js'
import {yiwaiBeat,yiwaiDownbeat} from './yiwai.js'

// Optional exterior inserts, timed against the same recordings as the
// indoor cuts. Only the camera changes. One continuous move per entry.
// The five controls are azimuth (degrees), radius, height, aim and lens.
// For a bank shot, cross the axis of the actual pool at the accent.
const {sin,cos,atan2,PI,tan,atan}=Math
const unit=PI/180
const mix=(a,b,u)=>a+(b-a)*u
const pass=(start,end,name,from,to,bow=0)=>({start,end,name,from,to,bow})
function bank(start,end,name,at,side,h0,h1,angle=0){
  const [x,,z]=pondCentre(angle,side,1)
  const centre=atan2(x,z)/unit
  const span=side*7
  const u=ease((at-start)/(end-start))
  return {...pass(start,end,name,[centre-u*span,323,h0,57,70],
    [centre+(1-u)*span,332,h1,64,72]),bank:{at,angle,side}}
}
// A moving start and end work better across different physical cameras
// than slowing to a stop at every cut. No dependency on render cadence.
function ease(t){
  return t*(.38+.62*t*(3-2*t))
}
// Whole-bowl frames allow for the entrance stairs and the shell above
// the near eave at maximum beat zoom. The lettering and pond inserts
// deliberately move the subject to a different plane.
export const arenaCuts={
  0:[pass(218,226.4,'九焰越檐',[-31,302,119,53,53],[-14,324,83,67,47],8)],
  6:[pass(215.6,224.82,'双鹿过城',[42,313,155,37,50],[17,298,103,58,53],-8)],
  9:[pass(210.67,219.12,'双鲸越顶',[-63,321,105,55,54],[-42,343,76,70,46],6)],
  11:[pass(303.77,313.98,'火凤巡天',[38,306,91,63,54],[12,320,145,47,47],-9)],
  // Preserve the opening strike, the cage interior and the overhead
  // return. The reverse bank is visible only through the white fan.
  12:[pass(cageMarks.finale,253.605,'银焰破夜',[21,304,100,60,52],[13,328,116,57,46])],
  17:[pass(162.17,170.18,'晶冠全景',[-16,310,94,63,49],[9,338,114,63,49],-9)],
  18:[pass(271.44,280.06,'纸翼远航',[-58,309,126,45,55],[-36,323,157,40,48],11)],
  19:[pass(273.1,281.98,'赤霞远眺',[17,324,68,73,47],[-3,297,98,61,52],4)],
  21:[pass(285.99,296.18,'雪覆全城',[-29,273,176,37,57],[-9,331,130,55,47],12),
    bank(318.78,326.56,'冰蓝水幕',323.04,-1,22,14)],
  22:[pass(198.49,204.3,'花开穹顶',[17,251,194,37,59],[4,278,224,44,54])],
  24:[
    {...pass(195.51,205.56,'红字与灯海',[-12,95,154,38,48],[8,136,204,39,56],8),roof:true},
    bank(lanternClimax,228.37,'万灯映水',222.35,1,14,23)
  ],
  27:[pass(164.58,175.92,'金雨倒流',[-18,318,66,74,48],[8,304,141,48,50],6)],
  30:[pass(265.28,271.42,'双蝶掠城',[32,308,118,53,51],[14,319,97,63,49])],
  // Match the indoor track's unrounded beat grid on both cuts.
  31:[pass(yiwaiDownbeat+8*yiwaiBeat,yiwaiDownbeat+16*yiwaiBeat,'彩雾满城',[-38,304,109,57,55],[-21,327,151,45,46],4)],
  32:[pass(191.88,197.22,'星环远景',[31,312,117,54,51],[18,338,87,67,45])],
  34:[pass(359.97,367.87,'鱼跃穹顶',[-39,304,106,56,54],[-21,297,149,42,51],7)],
  35:[pass(62.6,70.36,'金冠开幕',[24,304,140,45,50],[8,329,116,58,46]),
    bank(finaleBreak+1.06,80.32,'金瀑映水',finaleBreak+2.36,1,18,12)],
  37:[pass(243.42,248.65,'洛城花火',[-28,301,87,64,53],[-14,318,115,56,48],6)]
}

// Match the programme's existing outdoor selections by song and subject.
// Give staged reveals a lead-in and avoid starting a few frames before a cut.
const approaches={6:201.35,12:240.8,17:150.6,35:59.8}
const waterApproaches={21:306.93,24:214.49,35:70.36}
export const linkedViews=outsideViews.map(([id,s,song,,viewpoint])=>{
  const water=viewpoint==='water'
  const cut=arenaCuts[id].find(c=>!!c.bank===water)
  const start=(water?waterApproaches:approaches)[id]??s
  return [id,start,song,cut.name]
})

export function arenaShot(id,s,aspect=16/9){
  const cut=arenaCuts[id]?.find(c=>s+1e-8>=c.start&&s+1e-8<c.end)
  if(!cut)return null
  const {start,end,name,from,to,bow}=cut
  const t=Math.max(0,Math.min(1,(s-start)/(end-start)))
  const u=ease(t)
  const a=mix(from[0],to[0],u)*unit
  const r=mix(from[1],to[1],u)
  const h=mix(from[2],to[2],u)+bow*4*u*(1-u)
  const y=mix(from[3],to[3],u)
  // Interpolate the size on the image plane. Preserve the entire
  // horizontal field on 4:3 and the vertical field on ultra-wide.
  const f=mix(1/tan(.5*unit*from[4]),1/tan(.5*unit*to[4]),u)
  const lens=2*atan(Math.max(1,16/9/aspect)/f)/unit
  return {name,pose:[sin(a)*r,h,cos(a)*r,0,y,0,lens],exterior:true,inside:false,beatGain:.21,water:!!cut.bank}
}
