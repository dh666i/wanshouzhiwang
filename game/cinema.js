import {cameraCurve,focalLength,fieldAngle,fitLens,lerp,smooth} from './camera-curve.js'
import {lanternAt} from './lantern-route.js'
import {pondCentre,deck,deckHeight} from './layout.js'
import {snowMarks,whalePose} from './weather-cues.js'
import {lanternClimax,phoenixAt} from './sky-cues.js'
import {flightAt} from './luo-cues.js'
import {railPose,travelAt} from './athena.js'
import {yiwaiHit,yiwaiDownbeat,yiwaiBeat} from './yiwai.js'
import {tianwaiMarks} from './tianwai.js'
import {hitTime} from './pink-diamond.js'
import {cageMarks} from './cage.js'
import {fade} from './show.js'

// These are original camera moves on the simulation's cue sheets.
// Positions, sight targets and bank angles are entirely in world space.
// A cut replaces a complete phrase of the indoor or linked edit. Nothing
// here touches the show clock, actor transforms or independent LED feed.
const {sin,cos,hypot,log,exp}=Math
const library=new Map()
export const cinemaViews=[]
function add(id,name,kind,start,end,move,gain=0){
  const pass={id,name,kind,start,end,move,gain}
  if(!library.has(id))library.set(id,[])
  library.get(id).push(pass)
  cinemaViews.push(pass)
  return pass
}
const aim=(p,target,w)=>{
  for(let i=0;i<3;i++)p[i+3]=lerp(p[i+3],target[i],w)
}
// [song second, eye xyz, target xyz, vertical field, camera roll].
function fly(id,name,keys,track=null,gain=0){
  const at=cameraCurve(keys.map(([s,x,y,z,a,b,c,f,roll=0])=>[s,x,y,z,a,b,c,log(focalLength(f)),roll]))
  add(id,name,'穿越',keys[0][0],keys.at(-1)[0],s=>{
    const p=at(s)
    p[6]=fieldAngle(exp(p[6]))
    if(track)track(p,s)
    return p
  },gain)
}
const beat=n=>yiwaiDownbeat+n*yiwaiBeat
const [bankX,,bankZ]=pondCentre(0,1,1)

// Stay clear of the steel while crossing the inside lip of the roof.
// The visible horizon turns only after the descent through the aperture.
fly(0,'越过夜色',[
  [0,-151,102,273,0,46,0,52,-2],
  [6.92,-93,117,179,0,38,0,58,-4],
  [10.6,-57,98,110,0,32,0,64,-3],
  [14,-26,67,63,0,24,0,73,2.5],
  [17.5,6,38,47,6,18,0,77,5],
  [21,33,17,40,14,14,8,59,2],
  [26,54,7,31,17,12,4,48,0]
])
fly(0,'掠过追光',[
  [286.59,86,26,-22,21,15,1,52,-3],
  [292,63,10,6,22,11,9,49,-7],
  [298.575,45,6,34,8,12,8,64,-3],
  [303.375,16,8,43,-8,15,3,69,3],
  [308.175,-26,23,57,0,15,1,60,6],
  [312.98,-59,32,50,0,16,0,54,0]
],null,.44)

// Let the apron pass the near corner while the roof beam takes the
// centre of the frame. Stay outside the intersection of the two fans.
fly(17,'檐下交光',[
  [0,-94,33,66,-9,16,17,43,0],
  [4.5,-84,26,65,-15,15,22,42,-1],
  [9.3,-69,19,65,-19,16,26,46,-2],
  [12.4,-55,15,69,-11,17,27,49,-2],
  [16.98,-32,12,74,-5,16,31,51,0],
  [21.6,-1,14,79,-12,17,29,49,1],
  [24.84,19,19,82,-13,16,24,43,2],
  [29.12,39,24,78,-6,16,21,43,1],
  [33.3,65,29,65,8,16,19,46,0],
  [36.9,81,32,54,9,16,16,48,0]
],null,.37)
fly(17,'满地粉钻',[
  [147,63,23,42,18,14,9,44,-4],
  [150.6,45,10,39,12,12,7,50,-5],
  [153,29,7,55,4,13,4,58,-3],
  [hitTime,4,14,76,0,17,0,63,0],
  [157.58,-16,22,70,0,20,0,70,2],
  [159.51,-39,42,52,0,42,0,83,5],
  [162.17,-79,74,42,0,85,0,72,6],
  [165.52,-119,112,-12,0,89,0,54,3],
  [168.35,-109,134,-84,0,82,0,55,-2],
  [171.85,-43,125,-163,0,63,0,54,-4],
  [177.65,91,93,-224,0,54,0,48,-1],
  [180,128,80,-235,0,50,0,48,0]
],null,.26)
// Follow the two files along the short side. Open up as the umbrellas
// fan out, leaving space for the reverse row to complete its turn.
fly(17,'伞下回眸',[
  [185.2,54,8.6,16,13.6,5,0,17,-1],
  [190,51.5,6.8,10,16.87,4.86,.1,22,0],
  [195.05,52,5.7,1,23.68,4.82,.52,29.6,0],
  [197.9,54,5.35,-4.8,26.9,5.09,.12,31.6,0],
  [201.57,57,6.2,-10.4,28.29,5.23,-.38,30,0]
],null,.08)

fly(24,'随一盏灯远行',[
  [166.03,49,7.75,5,17,5.05,4,26,1],
  [168.83,48,7.6,9.8,24,5.3,5.1,23,0],
  [171.39,52,8,14.8,38,7,3,18.4,-1.4],
  [173.8,55,9,11.8,49,9,1,14.4,-2],
  [175.53,60,13,13,55,13,1,17.4,-2],
  [179.04,76,29,22,66,28,8,31,2.5],
  [181.9,79,46,24,60,45,10,39,4],
  [184.09,74,55,29,47,49,5,43,3],
  [186.56,63,65,40,34,52,0,47,2],
  [190.4,41,90,56,0,49,-4,51,0],
  [195.51,7,142,69,0,38,0,44,-1.3],
  [202.01,-19,176,96,0,38,0,43,-.8],
  [205.56,-22,191,136,0,40,0,48,0],
  [209.23,-18,182,195,0,52,0,52,1],
  [214.49,-5,129,267,0,61,0,54,1],
  [lanternClimax,11,66,314,0,61,0,53,0],
  [222.35,bankX*327/bankZ,23,327,0,54,0,69,0],
  [228.37,51,14,337,0,52,0,68,0],
  [237.6,107,31,344,0,52,0,57,0],
  [242.5,132,45,351,0,52,0,52,0]
],(p,s)=>{
  if(s>168&&s<190.4)aim(p,lanternAt(s),fade(168,171.39,s)*(1-fade(182,190.4,s)))
})

fly(12,'巨手压境',[
  [194.645,-14,8.1,64,-2.1,18.3,16,35,0],
  [cageMarks.breach,-10,6.9,60,-1.1,19,16,34,-.8],
  [199.21,-2,5.1,54,0,19,16,36,-1.5],
  [203.03,9,5.8,51,1,19,16,38,0],
  [206.305,16,8.4,54,1.8,19,16,36,1]
],null,.12)
fly(12,'冲破牢笼',[
  [232.205,-45,9,37,-3,11,0,35,-1],
  [237,-18,8,49,0,11,0,32,0],
  [240.8,3,9.6,72,0,15,0,65,0],
  [243.4,21,11,71,0,16,0,69,2],
  [cageMarks.burst,37,18,66,0,17,0,69,3],
  [cageMarks.finale,58,36,64,0,23,0,78,5]
],null,.32)
fly(21,'迎向初雪',[
  [147.1,24,30,100,4,14,0,46,0],
  [151.6,18,22,86,4,13,2,47,0],
  [154.9,11,14,71,3,12,5,46,.5],
  [snowMarks.first,0,7.5,54,0,11,9,43,0],
  [161.6,-8,6.1,46,-2,10,11,41,-.6],
  [164.48,-16,5.4,42,-3,9.5,12,39,0]
])
fly(21,'风雪穿城',[
  [277.13,-39,5,41,-8,12,6,47,0],
  [snowMarks.third,-12,7,49,0,16,0,56,2.5],
  [285.99,34,28,54,0,26,0,69,4],
  [290.7,66,72,32,0,40,0,72,3],
  [296.18,111,117,-13,0,57,0,60,0],
  [301.65,96,83,-52,0,49,0,63,-4],
  [306.93,49,37,-49,0,23,0,68,-3],
  [snowMarks.hold+.72,26,10,-39,0,9,0,39,0],
  [snowMarks.release,26,10,-39,0,9,0,39,0],
  [318.78,14,16,-57,0,14,0,60,0]
])
fly(31,'穿过彩喷',[
  [186,-77,27,43,-9,14,6,40,-2],
  [191.6,-39,10,51,0,11,0,46,-3],
  [yiwaiHit,-13,15,78,0,16,0,61,0],
  [beat(4),13,21,76,0,17,0,65,1],
  [beat(8),40,16,43,7,14,4,64,4],
  [beat(12),54,8,22,9,10,1,57,6],
  [beat(16),69,10,-3,10,12,0,52,3],
  [beat(20),82,24,-29,8,16,0,47,1],
  [213,79,31,-56,0,18,0,49,0]
],null,.48)
fly(37,'飞花过洛城',[
  [232.7,-17,6,34,-7,5,10,18,0],
  [235,-11,6,32,-7,5,10,14,0],
  [237.18,-3,8,34,-4,7,10,18,-1],
  [239.18,6,9,38,1,10,7,24,-2],
  [241.56,15,9.5,46,6,12,4,34,-1],
  [243.42,21,10.5,55,4,14,1,46,0],
  [246.28,32,15,68,0,15,0,49,1],
  [248.65,40,19,73,0,15,0,45,0]
],(p,s)=>{
  const dancer=flightAt(s,0)
  aim(p,[dancer.x,dancer.y-.28*dancer.high,dancer.z],1-fade(239.18,244.9,s))
},.14)

fly(9,'并肩逐鲸',[
  [199.4,87,25,5,57,34,30,54,-4],
  [203.16,70,37,7,30,35,42,57,-1],
  [206.7,47,58,4,3,43,40,68,4],
  [210.67,12,92,-22,-28,83,38,76,5],
  [214.42,-22,122,-56,-49,109,43,70,3],
  [219.12,-76,134,-101,-68,90,19,59,-1],
  [227.54,-165,94,-102,-26,43,-10,52,-2]
],(p,s)=>{
  const adult=whalePose(s,0,fade),calf=whalePose(s,1,fade)
  if(!adult||!calf)return
  aim(p,['x','y','z'].map(k=>lerp(adult[k],calf[k],.37)),fade(199.4,203.16,s)*(1-fade(219.12,227.54,s)))
})
// Track the body rather than the sudden changes of pitch on a wing
// stroke. A fixed camera spline keeps the response identical on a seek.
const phoenixAim=cameraCurve(Array.from({length:75},(_,i)=>{
  const s=294.34+i*.4
  const {x,y,z,scale,yaw,pitch}=phoenixAt(s,fade)
  const span=10*scale*cos(pitch)
  return [s,x-span*sin(yaw),y-10*scale*sin(pitch),z-span*cos(yaw)]
}))
fly(11,'借凤乘风',[
  [294.34,15,32,57,57,31,-2,56,-3],
  [297.81,28,59,64,48,42,9,69,1],
  [299.49,40,74,79,42,40,15,69,2],
  [303.77,81,102,102,0,80,33,70,5],
  [307.04,71,118,122,-32,100,26,64,5],
  [310.87,29,132,139,-61,99,14,53,2],
  [318.23,-90,90,103,-45,50,-14,44,-3],
  [325,-129,73,85,0,32,0,56,-1]
],(p,s)=>{
  aim(p,phoenixAim(s),fade(294.34,299.49,s)*(1-fade(313.98,324.16,s)))
})
// Rise through the opening before the amber stag turns. Banking too
// early puts its antlers directly over the camera on the near pass.
fly(6,'林海越顶',[
  [196.15,-41,6,38,-9,7,12,46,0],
  [199.12,-33,15,49,-3,12,8,56,1],
  [201.35,-23,30,56,0,36,6,70,2],
  [204.03,-8,45,63,5,70,3,81,3],
  [206.9,8,65,68.2,2,89,0,81,4],
  [208.8,22,85,85,3,96,0,73,4],
  [212.17,55,112,105,6,100,0,62,2],
  [215.6,95,126,95,6,96,0,56,-1],
  [220.42,151,129,12,0,91,0,52,-2],
  [224.82,170,111,-84,0,85,0,50,0]
])
fly(18,'逆风纸翼',[
  [253.21,61,12,18,19,10,2,47,0],
  [258.8,47,7,38,0,15,0,53,2],
  [261.92,21,14,46,-7,24,0,63,3],
  [265.1,-7,39,56,-4,52,0,73,4],
  [267.1,-23,65,64,0,66,0,74,4],
  [271.44,-53,95,117,0,67,0,73,2],
  [273.59,-80,108,139,-10,73,0,62,-1],
  [276.7,-119,122,144,-53,87,-14,54,-3],
  [280.37,-170,121,106,-23,105,-47,44,-2],
  [283.27,-195,112,45,0,98,-54,46,0],
  [285,-201,103,10,0,60,-21,52,0]
])
fly(27,'逆流金瀑',[
  [149.72,32,7,38,14,12,10,41,-1],
  [154.2,10,8,47,0,17,0,54,0],
  [160,-24,24,54,0,25,0,68,4],
  [164.58,-60,59,47,0,53,0,71,3],
  [170,-96,108,10,0,71,0,61,0],
  [175.92,-131,141,-68,0,63,0,48,-2]
],null,.23)
// During the blackout the audience still has the light. Turn from
// the front rows to the floor fan before the first rim lamps fire.
fly(32,'蓝雨穿行',[
  [174.15,-50,4.4,47,-7,2.2,57,35,1],
  [178.4,-36,3.6,51,-3,2.5,39,38,2.5],
  [181.4,-23,4.8,53,0,3.5,25,40,1],
  [184.12,-10,9,59,0,9,0,47,0],
  [tianwaiMarks.fan,11,13.7,67,0,12,0,53,-1],
  [tianwaiMarks.peak,24,19,70,0,17,0,59,-2],
  [191.88,47,36,49,0,39,0,71,-5],
  [197.22,86,88,35,0,60,0,70,-2],
  [204.3,148,126,-29,0,54,0,52,0]
],null,.37)
// Clear the roof on the approach to the downbeat. The four schools
// fill a much larger volume than the jump over the apron underneath.
fly(34,'追潮跃起',[
  [347.01,61,11,-17,22,10,3,46,-2],
  [350.67,76,20,1,7,17,0,53,-4],
  [353.07,84,52,21,0,31,0,64,-4],
  [356.47,123,83,54,8,60,0,72,-2],
  [358.41,139,91,85,9,88,0,70,-1],
  [359.97,134,93,114,0,100,0,62,0],
  [362.53,105,103,143,0,100,0,58,3],
  [363.88,78,116,151,0,84,0,61,3],
  [366.72,16,134,155,0,53,0,57,2],
  [372,-81,116,139,0,39,0,49,0]
])
fly(35,'向全场谢幕',[
  [56,-20,7,37,0,7,3,25,-1],
  [59.8,-4,12,44,0,11,3,40,0],
  [62.6,13,29,53,0,25,0,73,3],
  [66.4,39,77,65,0,55,0,78,3],
  [70.36,53,121,110,0,65,0,65,0],
  [75,35,127,206,0,70,0,55,-2],
  [80.32,0,97,305,0,59,0,51,0],
  [85,-41,72,339,0,58,0,47,0]
])

// Each song of the piano medley has its own musical phrase. Let the
// keyboard fall quiet before easing back to the two banks of prisms.
fly(26,'留在休止符',[
  [231.15,21,12,46,4,6,0,28,0],
  [236.4,8,9,38,1,5.4,0,15,0],
  [241,-6,8.6,32,-.78,4.63,.63,6.8,0],
  [251.2,-6,8.6,32,-.78,4.63,.63,6.8,0],
  [255.85,-13,9.7,41,-1,5.4,0,22,1],
  [260.24,-21,11,51,-4,6.4,1,38,1],
  [264.11,-24,12,65,0,9,0,40,0]
])
fly(26,'绕过琴弦',[
  [421.4,-27,9,31,-11,5.8,0,32,-1],
  [425.72,-20,7.4,35,-5,5,-1,24,-1.5],
  [429.25,-5,8.5,40,0,5.3,0,18,0],
  [434.56,18,10,39,4,5.7,0,23,1.4],
  [441,33,13,48,7,6.4,0,31,1],
  [446.79,44,19,60,4,9,0,33,0]
],null,.13)
// At midnight both hands are upright. Keep the whole dial clear of
// the front canopy until the chime releases the cloud of fragments.
fly(28,'零点之前',[
  [253.61,35,15,59,6,13,0,47,-2],
  [257.24,25,25,70,4,29,0,58,-1],
  [260.76,12,41,65,1,46,0,50,0],
  [263.43,5,49,58,0,49,0,41,0],
  [269.52,-5,52,55,0,50,0,38,0],
  [272.88,-16,58,60,0,46,0,57,1],
  [278.24,-41,70,78,0,24,0,55,2]
],null,.14)
fly(32,'穿过春枝',[
  [741.08,-22,6,31,-12,5.5,2.8,18,0],
  [749.14,-15,6.5,34,-12,6.8,2.8,20,0],
  [755.61,-7,7.3,39,-11,8.4,2.8,21,-1],
  [758.78,-3,8.3,43,-7,8.5,2.8,27,0],
  [764.76,3,8.8,52,0,8.4,2.8,31,0],
  [771.15,16,9.2,45,7,8.1,2.8,33,1],
  [776.4,32,11.5,47,10,9,2.8,32,1],
  [783.09,43,21,63,0,14,2,50,0]
],null,.16)

// A camera fixed to the end of a 12.8 m jib. Sweep through an arc and
// tilt the arm independently of pan and focus. Turning the pedestal
// around gives the reverse angle without cutting through the deck.
function jib(id,name,a,b,x,z,turn,rise,from,to,low=-.075,high=1.09){
  const base=[x,4.7,z],arm=12.8,side=Math.sign(z)
  add(id,name,'摇臂',a,b,s=>{
    const t=(s-a)/(b-a),u=.26*t+.74*smooth(t)
    const yaw=turn*lerp(-1.15,1.15,u),pitch=lerp(low,high,rise>0?u:1-u)
    const r=arm*cos(pitch)
    const [tx,ty,tz,lens]=from.map((v,i)=>lerp(v,to[i],u))
    return [x+r*sin(yaw),base[1]+arm*sin(pitch),z-side*r*cos(yaw),tx,ty,tz,lens,0]
  },.26)
}
jib(1,'光圈开场',43.24,62.06,-16,52,1,1,[-8,9,10,36],[0,16,0,58])
// Sight through the gap between the lower leaf and the suspended wall.
// The chair sits on a riser, so even the foot of this arc starts high.
jib(2,'王座焰起',201.06,214.16,3,64,-1,1,[0,10.68,0,5.9],[0,15,0,50],.45,.83)
jib(3,'双斧映河',157,169.63,19,-49,1,-1,[2,15,0,53],[9,7,-8,33])
jib(4,'看台回应',130.18,142.04,-12,59,1,1,[-56,5.2,58,30],[2,16,92,50])
jib(5,'碎镜离场',184.15,201.9,-15,51,1,-1,[0,13,0,44],[-4,7,3,33])
jib(7,'潮光铺开',89.26,107.56,22,-52,-1,1,[10,9,-12,38],[0,17,0,54])
jib(8,'水幕落下',233.64,251,-19,52,-1,-1,[0,16,1,56],[-8,8,11,42])
jib(13,'回望四塔',26.94,44.34,19,51,1,1,[8,12,4,40],[45,14,23,60])
jib(14,'浮光入海',146.32,163.92,-6,51,1,-1,[0,16,0,55],[0,10,6,35])
jib(15,'环火咬合',250.81,263.35,17,52,-1,1,[11,8,8,33],[0,16,0,55])
jib(16,'烈火化雪',248.9,266.4,-13,-52,1,-1,[0,15,0,56],[0,8,-5,41])
jib(19,'掠过风沙',205.93,225.82,21,52,1,1,[8,8,8,39],[0,16,0,57])
jib(20,'六字合幕',170.07,188.11,3,59,1,1,[0,14,0,48],[0,15,0,46])
jib(22,'花心打开',159.72,180.75,7,51,-1,1,[3,7,1,27],[0,16,0,53])
jib(23,'九尾流光',127.82,147.7,-14,51,1,-1,[0,15,0,54],[-7,7,5,32])
jib(26,'琴台两岸',156.7,169.8,-11,54,1,-1,[-8,7,0,37],[0,5.3,0,15],.13,.69)
jib(26,'沿光阶上行',366.12,385.69,14,50,-1,1,[18,6.4,3,22],[0,8.5,0,41],.11,.87)
jib(26,'花浪过琴台',499.18,517.44,-27,50,1,1,[-13,7,3,35],[0,15,0,54])
jib(28,'双星相遇',674.31,701.45,16,52,-1,1,[8,9,8,30],[0,16,0,56])
jib(29,'迎风花海',19.25,43.33,20,-52,-1,-1,[0,15,0,54],[8,7,-2,34])
jib(30,'双蝶相拥',217.1,233.08,-4,52,1,1,[0,8,6,31],[0,14,0,46])
jib(33,'翻牌谢幕',72.98,89.38,-12,54,-1,-1,[0,15,0,51],[0,8,0,30])

// Look through the two front chains as the right wrist pulls away.
// The stored pose is at full lift. The desk can turn or lower the
// insert independently without moving the target off the chain.
const cageFloor=deckHeight(1,true)
const chainLens=cameraCurve([
  [218.32,-1.35,1.45,11.64,-.34,1.08,-.1,144],
  [221.435,-.93,1.28,11.12,-.52,1.23,-.12,182],
  [223.9,-.28,1.05,10.84,-.4,1.14,.1,176],
  [226.86,.91,.91,11.4,.02,1.18,.18,134]
])
const chainCloseUp=add(12,'锁链收紧','长焦',218.32,226.86,s=>{
  const [x,y,z,tx,ty,tz,mm]=chainLens(s)
  return [x,y+cageFloor,z,tx,ty+cageFloor,tz,fieldAngle(mm),0]
})
export function followInsert(pose,floor,spin=.5){
  const a=(spin-.5)*2*Math.PI,c=cos(a),s=sin(a),p=pose.slice()
  for(const i of [0,3]){
    p[i]=pose[i]*c+pose[i+2]*s
    p[i+2]=pose[i+2]*c-pose[i]*s
    p[i+1]+=floor-cageFloor
  }
  return p
}

// The cart's tangent starts rotating abruptly at the circular bend.
// Ease the camera arm into that turn, while keeping the target on the
// real cart through the corner and its braking phase.
const cartArm=cameraCurve([78.36,80.5,83,88,92,94.5,96.08].map(s=>[s,railPose(travelAt(s)).yaw]),true)
add(10,'巡行台转角','长焦',78.36,96.08,s=>{
  const {x,z}=railPose(travelAt(s)),k=fade(78.36,96.08,s)
  const angle=cartArm(s)[0]+.24-.48*k,d=19.5+3*cos(Math.PI*k)
  return [x+d*sin(angle),7.85+3.5*sin(Math.PI*k),z+d*cos(angle),x,deck.y+1.48,z,
    fieldAngle(lerp(126,81,k)),0]
},.08)
function tele(id,name,a,b,start,end,at,mm,track=null){
  add(id,name,'长焦',a,b,s=>{
    const u=fade(a,b,s)
    const eye=start.map((v,i)=>lerp(v,end[i],u))
    const target=track?track(s):at
    return [...eye,...target,fieldAngle(exp(lerp(log(mm[0]),log(mm[1]),u))),0]
  },.04)
}
tele(10,'银甲巡游',119.46,129.08,[65,8,13],[64,6,2],null,[145,223],s=>{
  const {x,z}=railPose(travelAt(s))
  return [x,deck.y+1.57,z]
})
tele(25,'鼓点侧写',97.06,106.98,[-3,15.7,32],[-.5,16.2,24],[-9.17,4.9,.04],[201,272])
tele(25,'弦上回声',78.05,86.3,[-1,9.7,25],[-5,10.5,29],[-6.62,4.93,1.72],[296,201])
tele(26,'水晶琴台',101.61,110.26,[-22,14.5,38],[-17,12,28],[-.23,4.55,0],[149,238])
tele(32,'翻牌序曲',1060.27,1073.91,[-16,7.7,60],[-1,10.2,72],[0,8.7,0],[89,45])
tele(37,'云中双袖',112.9,119.9,[9,10.8,40],[21,10,39],null,[122,181],s=>{
  const p=flightAt(s,0)
  return [p.x,p.y-.1,p.z]
})
cinemaViews.sort((a,b)=>a.id-b.id||a.start-b.start)

export function cinemaShot(id,s,aspect=16/9){
  const pass=library.get(id)?.find(p=>s+1e-8>=p.start&&s+1e-8<p.end)
  if(!pass)return null
  const pose=pass.move(Math.max(pass.start,s))
  const [x,y,z,tx,ty,tz,f]=pose
  pose[6]=fitLens(f,aspect)
  pose[8]=.12
  const exterior=y>64||hypot(x/156,z/126)>=1
  const shot={name:pass.name,kind:pass.kind,pose,inside:false,exterior,framed:true,beatGain:pass.gain,
    distance:hypot(tx-x,ty-y,tz-z),water:id===24&&s>=lanternClimax}
  if(pass===chainCloseUp)shot.insert=true
  if(id===24&&s>168&&s<188.2)shot.lantern=[...lanternAt(s),fade(168,171.39,s)*(1-fade(182,188.2,s))]
  return shot
}
