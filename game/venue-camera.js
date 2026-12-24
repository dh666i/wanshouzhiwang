import {takes} from './venue-maps.js'
import {ribbonHeight,flipPanel} from './layout.js'

// All measurements are in a 640 x 360 reference grid. The texture stays
// at 1920 x 1080. Y increases downwards until the last conversion to UV.
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const travel=(s,a,b)=>clamp((s-a)/(b-a),0,1)
const join=flipPanel.height/(ribbonHeight+flipPanel.height)
const mix=(a,b,k)=>a+(b-a)*k
// Hand-set keys for rapid zooms where the static truss leaves the frame.
function follow(s,keys){
  let i=0
  while(i+2<keys.length&&keys[i+1][0]<=s)i++
  const a=keys[i],b=keys[i+1],u=travel(s,a[0],b[0])
  return a.slice(1).map((v,j)=>mix(v,b[j+1],u))
}
const bow=[
  [24,193,458,67,79,151,144],[25,207,456,75,85,152,141],[31,240,474,74,84,151,140],
  [40,187,422,75,82,151,140],[45,207,439,74,83,151,140],[55,223,464,75,83,151,140],
  [55.7,228,467,124,132,197,189],[59,226,461,124,132,197,189],
  [62,242,482,123,130,198,188],[67,240,480,125,133,201,195],[70,210,455,125,133,201,195],
  [73,201,443,123,135,201,193],[74,168,484,110,123,210,198],[78,153,505,109,124,221,209],
  [79,145,525,115,126,230,213],[87,145,525,115,126,230,213]
]
// The live tower is out of frame for most of the first bow. Follow the
// left-to-centre crossing in the venue take. At 6.6 s the far tower
// briefly returns. The edit loses the singer behind the truss at the start.
const bowWalk=[
  [0,397,191,112],[.71,388,199,107],[1.1,362,198,105],[1.9,358,196,103],
  [2.56,320,196,103],[3.2,292,196,100],[4,270,197,100],[4.8,235,197,96],
  [5.7,211,197,97],[6.17,201,191,101],[6.34,244,183,89],[6.5,324,158,90],
  [7.57,336,150,85],[7.84,263,180,112],[8.16,208,192,104],[8.4,143,206,120],
  [8.61,91,208,125],[8.9,73,199,130],[9.28,93,201,127],[10.1,152,199,125],
  [10.57,196,197,122],[11.4,256,197,121],[12.8,268,197,118],[13.6,342,194,119],
  [14.8,384,194,119],[16.24,364,200,122],[17.4,338,204,125],[18.84,318,205,127],
  [19.94,306,204,135],[22.8,298,203,148],[23.39,318,202,118],[23.8,343,130,108],[24,359,109,103]
]
// P35, 30 fps. Use the far blue uprights until the left close-up clears
// the edge of frame. The two angles have opposite perspective. Keep the
// near panel while both edges are present, then return to the far one.
const leapRight=[
  [443.94,555,601,98,98,154,158],[444.2,560,606,99,99,157,161],
  [444.27,560,605,110,109,165,169],[444.33,560,605,124,123,180,183],
  [444.4,559,604,141,141,196,198],[444.5,560,603,166,166,222,226],
  [444.57,560,603,179,179,237,242],[444.7,561,604,198,198,258,261],
  [444.83,561,606,201,201,261,264],[445.8,556,600,201,200,260,264],
  [446.54,551,598,196,196,256,259],[447.1,552,598,196,196,257,259],
  [447.2,554,600,193,193,251,254],[447.3,575,618,180,180,239,242],
  [447.34,584,631,174,174,234,237]
]
const leapLeft=[
  [447.34,1,54,182,179,320,296],[447.42,4,78,168,165,307,285],
  [447.54,19,88,160,155,297,269],[447.97,19,88,159,155,295,268],
  [448.1,11,74,161,157,292,266],[448.23,1,57,160,158,288,263],
  [448.45,1,41,162,158,290,267],[448.75,1,46,160,156,289,264],
  [448.94,3,63,157,156,292,265],[449.22,11,80,156,154,295,265],
  [452.4,11,81,156,154,295,265],[452.74,11,81,170,169,310,282],
  [455.32,11,81,171,169,310,282],[455.9,2,69,172,170,311,282],
  [456.57,1,53,172,170,306,283]
]
const leapReturn=[
  [456.57,584,631,166,166,224,226],[457,574,620,166,166,224,226],
  [458,562,607,166,166,224,226],[459.65,550,592,166,166,222,226]
]
const leapWall=[
  [442.1,177,419,47,55,132,120],[442.74,191,433,47,55,132,120],
  [443.51,201,444,47,55,132,120],[444.17,208,450,48,56,131,120],
  [444.26,209,451,58,66,142,131],[444.33,210,452,73,81,155,146],
  [444.4,211,453,92,100,174,164],[444.46,211,453,109,117,191,181],
  [444.57,212,454,135,143,216,207],[444.71,212,454,156,164,234,226],
  [445.43,209,451,158,164,234,226],[446.65,205,447,153,158,230,222],
  [447.10,204,446,153,158,230,222],[447.2,208,450,149,154,227,219],
  [447.27,218,460,140,145,217,209],[447.34,228,470,127,132,205,197],
  [447.42,243,485,116,121,193,185],[447.55,255,497,106,111,183,175],
  [448.03,255,497,106,111,183,175],[448.29,217,459,106,111,183,175],
  [448.76,217,459,106,111,183,175],[449.24,247,489,106,111,183,175],
  [452.38,247,489,106,111,183,175],[452.74,247,489,121,126,198,190],
  [455.19,248,490,121,126,198,190],[455.98,233,475,121,126,198,190],
  [457.13,216,458,121,126,198,190],[459.66,200,442,121,126,198,190],
  [459.77,189,458,115,121,202,190],[459.84,167,482,99,104,204,193],
  [459.94,126,562,55,66,224,201],[460.13,122,622,9,22,222,211],
  [461.3,123,622,4,13,220,210],[461.81,122,599,1,1,149,136],
  [463.4,72,581,1,1,193,171],[464.7,55,548,1,1,141,122],
  [466.04,49,534,1,1,138,116]
]
// Keep the projected image stable in camera moves shorter than half a
// second. The rest of the show (including separate portrait edits) is
// still clocked from the soundtrack.
export const leapPan=(id,s)=>id===34&&s>=442.1&&s<466.04
const towerReturn=[
  [591.5,10,110,178,178,337,319],[591.9,49,154,179,178,353,325],[592,70,173,181,181,345,320],
  [593,119,219,181,180,345,318],[595,146,233,190,193,337,318],
  [597,159,241,186,197,330,302],[599,150,242,187,195,340,311],[599.36,94,206,184,190,355,323]
]
const farTower=[
  [599.36,209,264,175,171,311,351],[599.7,192,253,181,184,328,355],[600,187,251,183,185,326,357],
  [600.3,108,176,97,98,229,272],[600.55,30,90,3,3,121,164],[600.76,1,31,1,1,117,136],
  [601.43,1,46,1,1,100,112],[601.7,1,62,2,2,99,114],[602.1,3,72,2,2,108,133],[602.4,46,118,2,2,125,155],
  [610.15,132,196,1,1,158,172],[610.4,105,170,1,1,145,173],[610.8,53,117,1,1,148,170],
  [611.23,13,81,1,1,147,171],[611.7,1,53,1,1,152,171],[612.23,1,25,1,1,160,173]
]
const closeTower=[
  [602.4,1,74,11,11,316,312],[602.62,1,117,17,17,334,316],
  [603,4,163,24,24,337,308],[604,2,171,22,22,340,309],[605,8,175,23,23,327,306],
  [606,15,187,24,24,327,301],[607,6,191,20,20,337,303],[608,4,195,20,20,337,292],
  [609,6,191,22,22,319,272],[610,2,118,5,5,262,195]
]
function frame(id,s){
  const shots=takes[id===37?36:id]
  if(!shots)return
  const [,box,keys]=shots.findLast(k=>k[0]<=s)??shots[0]
  let lo=0,hi=keys.length-1
  while(hi-lo>1){
    const mid=(lo+hi)>>1
    if(keys[mid][0]>s)hi=mid
    else lo=mid
  }
  const a=keys[lo],b=keys[hi],f=lo===hi?0:travel(s,a[0],b[0])
  return [box,...[1,2,3,4].map(i=>mix(a[i],b[i],f))]
}
function area([l,r,t,u,b,v],dx=0,dy=0){
  return [l+dx,r+dx,t+dy,u+dy,b+dy,v+dy]
}
function inset([l,r,t,u,b,v],x,y=x){
  const a=x/(r-l)
  return [l+x,r-x,mix(t,u,a)+y,mix(u,t,a)+y,mix(b,v,a)-y,mix(v,b,a)-y]
}
function crop([l,r,t,u,b,v],minHeight=6){
  if(!(l>=0&&r<=640&&t>=0&&u>=0&&b<=360&&v<=360&&r-l>18&&b>t+minHeight&&v>u+minHeight))return
  return {region:[l/640,1-b/360,(r-l)/640,(b-t)/360],keystone:[(b-v)/360,(v-u)/(b-t)]}
}
function slice(box,a,b){
  const [l,r,t,u,h,k]=box
  return [l,r,mix(t,h,a),mix(u,k,a),mix(t,h,b),mix(u,k,b)]
}
function portrait(box,center=.5,ratio=.222){
  const [l,r,t,u,b,v]=box
  const a=center-ratio*.5,z=a+ratio
  return [mix(l,r,a),mix(l,r,z),mix(t,u,a),mix(t,u,z),mix(b,v,a),mix(b,v,z)]
}
// Zero-based part ids. Use the continuous Ganzhou view when the other
// audience camera pans away, clips the LED edges or is obstructed.
export const wallCuts={
  1:[[0,17.86],[21.52,29.2],[96.88,99.91],[131.92,133.75],[136.72,149.95],[169.53,Infinity]],
  7:[[42.9,47.7]],
  13:[[13.8,25.95],[34.62,42.66]],
  14:[[27.27,35.62]]
}
// Keep the side-on cage sequence on the Ganzhou clock through the dark cut.
// P18 starts with a moving phone, then pans past the end of the LED.
// At 89 s the phone tilts down to the stage, settling after the close-up.
export const wideCuts={2:[[208.65,225.86]],17:[[0,16.68],[27.96,45.92],[88.46,93.16],[96.67,99.19]],
  18:[[272,363]],27:[[170.97,Infinity]],34:[[518,Infinity]]}
// The distant LED shows the left field of the wall during these shots.
// Use the wider angle only while the two backgrounds match.
export const linkedCuts={
  1:[[29.2,73.25],[90.6,96.88],[99.91,105.3]],
  7:[[16.4,26],[66.25,89.65],[99.7,137]]
}
export const inCut=(table,id,s)=>table[id]?.some(([a,b])=>s>=a&&s<b)??false
// Substitute the actual tower during the red lattice shots, the costume
// change, and the cuts to streaks of light, lyrics and the audience.
// The high resolution portrait still covers the close-ups between cuts.
export const towerCuts={
  11:[[72.30,75.54],[90,95.70],[101.07,108.20],[113.44,119.20],[137.34,257.79]],
  16:[[68.92,97.72],[152.95,193.32],[208.08,264.3],[273.48,275.7],[316.92,327.72]]
}
export const towerJump=(id,s)=>inCut(towerCuts,id,s)
// Give a briefly obscured display its own time within the same recording.
// Other faces keep the programme clock unless the scope is "all".
// [part, programme in, programme out, source in, scope]
export const inserts=[
  // A spark column recorded on the narrow strip must not appear twice.
  // The near-identical cages are still running after the lens flare clears.
  [3,211.40,212.53,212.59,'flip'],
  // Start after the short white fan has cleared the bottom of the frame.
  [3,260.16,261.56,258.72,'flip'],
  [33,920.58,922.31,912.62,'all'],
  [35,411.38,411.86,406.98,'tower'],
  [35,416.51,419.48,405.10,'tower'],
  [35,600.43,602.54,605.05,'all'],
  // Two spectators cross the animal sequence. Retain the same animal
  // and camera angle, without moving the sound or the mechanical clock.
  [36,94.26,100.47,88.04,'all']
]
export function insertTime(id,s,face){
  if(id!==2&&id!==32&&id!==34&&id!==35)return
  for(const [n,a,b,src,scope] of inserts)
    if(id+1===n&&s>=a&&s<b&&(scope==='all'||face.startsWith(scope)))return src+(s-a)
}
// The operator pans past the elephant at 67 s. The subtitles stay on
// the same tower. Follow the lettering, not the brightest object.
const snowText=[
  [1.6,69],[2,76],[2.5,81],[3,88],[4,98],[6,108],[8.8,114],[11,104],[14,94],
  [17,90],[23,87],[32,84],[55,84],[67.08,84],[67.3,105],[67.5,131],[67.7,154],
  [67.9,180],[68.1,204],[68.3,230],[68.5,252],[68.7,274],[68.9,294],[69.1,307],
  [69.5,324],[70,337],[71,354],[72.5,362],[74,369],[77,373]
]
// Actual left LED corners during the six marks. The camera holds a
// different framing from the song, especially before the pan in P14.
// Keep the laser warning and the dissolve into the P20 fire in the feed.
const markCorners={
  3:[85,334,574,569,1000,921],4:[84,333,574,569,1000,921],
  5:[90,340,574,569,1000,921],6:[90,340,574,569,1000,921],
  7:[73,324,574,569,1004,922],8:[74,325,574,569,1004,922],
  9:[55,311,574,569,1005,923],
  13:[31,289,574,569,1010,924],14:[31,289,574,569,1010,924],
  19:[70,322,569,564,998,917],20:[74,324,569,564,998,917]
}
export function chapterProjection(id){
  const corners=markCorners[id+1]
  if(corners)return crop(corners.map(p=>p/3))
}
// null leaves the horizontal deck/flip to its existing programme.
// Keep an observed blackout separate from a lost camera angle.
const dark={dark:true}
const lost={dark:true,missing:true}
// The operator pans off the near tower during the sand burst in P20.
// Track the blue B above the far screen. The right edge is slightly taller.
const desertB=[
  [224.94,613.1],[225.2,597.7],[225.8,576.9],[226.2,569.1],[226.8,569.1],[229,574.5],
  [233,580.3],[235.2,583.7],[237.2,587.4],[238,590.7],[240.2,596.7],[244,598],[246.8,598],
  [248,595],[249,591.7],[250.8,585.9],[252.2,578.8],[253,573.3],[253.8,568.5],
  [255.8,561.5],[257,558],[258,557.7],[259,562.7],[259.8,568.4],[260.8,574],
  [262,579.2],[265,587],[270,592.8],[274,595.3],[281,598],[285,599.3],[290,600.3],
  [295,601],[302,601.3],[310,602.3],[325,602.3],[333,603],[345,603.7],[359,604],
  [360.2,604],[360.5,606.2],[360.7,616.7]
]
export function projection(id,s,face){
  const tower=face.startsWith('tower'),flip=face.startsWith('flip-'),end=face.includes('short')
  if(!tower&&!end&&!face.includes('long'))return null
  const n=id===37?37:id+1
  const [ref,dx,dy,tx,ty]=frame(id,s)
  const [l,r,t,u,b,v,x]=ref
  let box=area(ref,dx,dy),lower,strip,joined=[1,2,8,11,12,14,15,21].includes(n)
  // P03 near tower. Native corners around (82,571), (339,565),
  // (339,922), (83,1006). Keep the vertical lyrics and exclude the
  // edge lamps and the second tower behind the right-hand truss.
  if(n===3&&tower)return crop(area([28.6,112,191.7,189.8,333.6,306.3],tx,ty))??lost
  if(n===20&&tower&&s>=224.94&&s<360.71){
    const [mark]=follow(s,desertB),zoom=travel(mark,558,604)
    return crop([mark-25-3*zoom,mark+15+2*zoom,185,185,243+2*zoom,245+3*zoom])
  }
  let useTower=x>=0,mirror=false,fit=1,repair=.145,center=.5
  let full=[5,19,20,21,26,29,30,33,36].includes(n)
  let off=false,blackTower=false,relay=false
  // Split and hinged elements have their own corners, even when a
  // different camera is already driving the upper screen.
  if(n===1&&s<6.46){
    // Before the hand enters the picture the reference pan has a
    // different origin from the rest of this continuous take.
    const [offset]=follow(s,[[0,0],[1.5,4],[3,6],[5.25,7],[5.8,0],[6.2,-14],[6.46,-18]])
    if(tower)return crop(area([25,100,193,191,329,302],offset))??dark
    box=area([269,516,175,175,274,255],offset)
  }
  if(n===2&&s<5.45&&tower)return crop([50+tx,125+tx,193,188,331,305])??dark
  // The near LED goes black while the far one retains the moving
  // background. Stay inside the far frame clear of the overlapping truss.
  if(tower&&(n===2||n===8)){
    if(n===8&&s<13.12)return dark
    return crop(area(n===2?[133,153,185,185,248,249]:[114,136,185,185,248,249],tx,ty))??lost
  }
  if(n===4&&s<8)strip=area([l,r,231,226,253,244],dx,dy)
  if(n===7&&s>=272&&!tower){
    // The moving lower edge of the band feed and the rising red panels
    // travel independently. Do not put the performers in the open slot
    // on either screen. At the join both UVs use the same measured edge.
    const [a,z,h,k,c,d]=follow(s,[
      [272,145,152,219,211,276,260],[284,148,153,224,216,266,252],
      [300,154,157,231,221,257,243],[311,159,161,236,226,252,241],
      [319,163,164,239,230,250,239],[326,166,167,242,232,249,239],
      [340,173,173,248,238,248,238]
    ])
    if(flip&&s<279.5)return dark
    const led=area([l,r,a,z,h,k],dx,dy)
    const leaf=area([l,r,c,d,277,261],dx,dy)
    const top=inset(led,6,2),base=inset(leaf,6,0)
    const close=travel(s,326,340)
    top[4]+=2*close
    top[5]+=2*close
    base[4]-=1
    base[5]-=1
    if(flip){
      const shot=crop(base,3)
      return shot?{...shot,crop:end}:lost
    }
    // The gap between LED cabinets is visible until the chandelier
    // falls. Remove the recorded dark rows at the two moving inner edges
    // so the only joint in the projected image is the actual model joint.
    const [left,right]=follow(s,[
      [278,182.7,182.3],[284,185.7,184.3],[294,189.7,188.7],
      [303,193.4,192],[305,192,192],[311,195.9,195],[317,197.3,197.7],
      [325,201,201.3],[330,205,202.5],[336,207.8,204.3],[340,208,206]
    ])
    const m=travel(s,342,344),pad=1.92*(1-m)
    const midL=mix(left,(top[2]+top[4])/2,m),midR=mix(right,(top[3]+top[5])/2,m)
    const shot=crop([top[0],top[1],top[2],top[3],midL-pad,midR-pad])
    const bottom=crop([top[0],top[1],midL+pad,midR+pad,top[4],top[5]])
    return shot&&bottom?{...shot,bottom,crop:end,repair}:lost
  }
  if(n===3||n===9||n===13||n===10||n===19||n===20){
    strip=area([l,r,251,239,274,256],dx,dy)
    if(n===3&&s<52){
      const f=travel(s,20,52)
      box=area([l,r,173-30*f,173-24*f,247-28*f,234-23*f],dx,dy)
    }
    if(n===10&&s>7||n===13&&s>=248.59||n===19&&s<310||n===20&&s>210&&s<361)strip=null
    if(n===3&&s>=254){
      const f=travel(s,254,266)
      strip=area([l,r,251-5*f,239-4*f,274-9*f,256-6*f],dx,dy)
    }
    if(n===9&&s>=249){
      const f=travel(s,249,274)
      strip=area([l,r,255+13*f,242+9*f,279,263],dx,dy)
    }
    if(n===9&&s<55)box=area([l,r,t+30*(1-travel(s,3,55)),u+24*(1-travel(s,3,55)),b+28*(1-travel(s,3,55)),v+23*(1-travel(s,3,55))],dx,dy)
    if(n===13&&s<103)box=area(ref,dx,dy+9*(1-travel(s,63,103)))
    if(n===13&&s>255.76&&s<284)off=true
    if(n===19&&s>=272){
      // The roof stays put while the red-roofed street descends.
      // At the end of the move the ruins continue on the hinged leaves.
      const [a,z,h,k]=follow(s,[[272,181,180,219,211],[282,190,186,228,218],
        [294,197,194,235,227],[303,203,198,243,231],[310,209,204,248,237],
        [319,217,210,253,242],[335,226,217,257,249],[347,231,222,259,251]])
      box=area([l,r,143,148,181,179],dx,dy)
      lower=area([l,r,a,z,h,k],dx,dy)
      if(flip&&s<323)return dark
      strip=area([l,r,h-2,k-2,277,262],dx,dy)
    }
    if(n===20){
      if(s<263){
        const [a,z,h,k]=follow(s,[[0,231,222,257,248],[174,231,222,257,248],[198,239,226,267,251],
          [218,238,226,255,241],[231,228,216,242,229],[243,203,195,234,219],
          [252,189,185,225,213],[263,181,179,218,210]])
        lower=area([l,r,a,z,h,k],dx,dy)
        if(s<211)strip=area([l,r,h-2,k-2,276,260],dx,dy)
      }
      if(s>=263&&s<362)box=area([l,r,143,149,217,210],dx,dy)
      if(s>=346.5&&s<362){
        const f=travel(s,346.5,362)
        strip=area([l,r,273-11*f,242-5*f,284-6*f,253],dx,dy)
      }
      if(s>=362)box=area([l,r,146,152,222,212],dx,dy)
      if(s>=380){
        const f=travel(s,380,410)
        box=area([l,r,146+27*f,152+21*f,222+25*f,212+22*f],dx,dy)
      }
    }
  }
  if(n===11&&s<40){
    const a=travel(s,15,40)
    box=area([l,r,143+29*a,149+24*a,218+56*a,211+45*a],dx,dy)
  }
  if(n===12&&tower)return crop(area([36,115,191,189,330,304],tx,ty))??lost
  if(n===16){
    if(s<42){
      joined=true
      const a=travel(s,8,42)
      box=area([l,r,173-28*a,173-22*a,274-55*a,256-44*a],dx,dy)
    }else if(s<69)off=true
  }
  if(n===17&&tower)return crop(area([20,103,190,188,333,303],tx,ty))??lost
  if(n===18&&!tower&&!flip){
    // Measured inside the cases. The left edge follows the pan during
    // the glass hand sequence. The short ends use the middle half.
    const upper=crop(area([267,511,143,148,214,208],dx,dy))
    return upper?{...upper,crop:end}:lost
  }
  if(n===21){
    blackTower=true
    off=s<8.85||s>=170.47
    if(s<48)box=area([244,500,170,170,273,256],dx,dy)
  }
  if(n===22){
    if(tower&&s>=1.62&&s<77.03){
      const [x]=follow(s,snowText),pan=travel(s,67,70)
      const w=35-6*pan,y=16*(1-travel(s,8.65,9.23))
      return crop(area([x-w,x+w,184,183,306-23*pan,283-8*pan],0,y))??dark
    }
    off=s<87.51
    blackTower=s<87.35
  }
  if(n===28){
    if(tower)return crop(area([34,116,177,174,311,287],tx,ty))??lost
    box=area([275,525,124,129,201,194],dx,dy)
  }
  if(n===32){
    off=s>=21.68
    blackTower=s>288.6
  }
  if(n===33){
    off=s<50||s>=699.08&&s<704||s>=940.91&&s<953.18
    blackTower=s<41
    if(s>=293.4&&s<467.05){
      fit=end?.77:.385
      repair=0
      useTower=false
      if(s<298)box=follow(s,[[293.4,242,557,28,36,237,224],[294.2,240,546,28,36,237,224],
        [295.1,151,456,16,20,200,190],[297.3,151,456,14,17,195,183],[298,147,450,53,69,266,259]])
      if(s>=463)box=follow(s,[[463,155,460,64,72,285,268],[466.56,155,460,64,72,285,268],
        [466.7,204,440,80,88,244,236],[466.89,249,393,123,126,218,214],[467.05,274,371,136,140,208,202]])
    }
    if(tower&&s>=467.05&&s<471.45)
      return crop(area([525,574,182,182,258,269],clamp(tx+127,0,64)))??lost
    if(s>=552&&s<556.65){
      box=s<555.63?area([294,544,138,145,215,207],dx-50,0):
        follow(s,[[555.63,210,460,138,145,215,207],[555.83,177,454,132,142,219,206],
          [556.15,153,490,119,129,225,211],[556.65,86,516,104,120,245,224]])
      if(tower&&s<553.65)return crop(area([65,139,188,186,316,296],tx-57))??lost
    }
    if(s>=552&&s<697.46)center=.575
    if(s>=697.46&&s<700.85){
      if(tower)return crop(area([555,601,185,185,247,253],s<699?0:clamp(tx+60,0,38)))??lost
      box=follow(s,[[697.46,122,543,105,119,242,223],[697.56,205,472,135,142,214,205],
        [697.72,214,464,136,143,213,205],[700.85,241,491,136,143,213,205]])
    }
    if(s>=910.89&&s<915.21){
      box=follow(s,[[910.89,185,637,10,10,273,266],[914.68,163,630,15,15,278,278],
        [915.1,91,584,1,1,193,175],[915.5,60,554,1,1,149,123],[916.04,12,460,1,1,45,25]])
      useTower=false
      center=.51
      fit=end?.91:.46
      repair=0
    }
    if(s>=915.21&&s<940.91){
      const [cx,y,w,h]=follow(s,[[915.21,343,312,163,55],[915.4,340,293,163,55],[915.62,340,283,163,55],
        [915.8,340,266,163,55],[915.97,340,234,163,55],[916.16,340,195,163,55],
        [916.3,340,165,163,55],[916.47,343,128,170,57],[916.92,345,119,175,55],[918.46,340,117,187,55],[919.31,333,113,190,56],
        [919.71,336,82,217,68],[920.38,331,57,218,76],[920.57,331,38,223,73],[922.31,319,48,293,94],
        [922.7,326,111,382,150],[923.5,367,141,414,160],[925,410,162,418,175],
        [929,390,157,425,169],[932,354,151,429,180],[937,344,144,455,172],
        [939.84,344,142,455,170],[940.46,330,151,342,115],[940.91,308,136,279,97]])
      box=[cx-w/2,cx+w/2,y-h/2,y-h/2,y+h/2,y+h/2]
      relay=true
      useTower=false
      repair=0
      fit=end?1:.56
    }
    if(tower&&s>=940.91&&s<945.4)return crop(follow(s,[
      [940.91,546,589,78,78,136,139],[941,536,574,78,78,138,143],[941.48,501,531,79,79,129,132],
      [942.8,501,531,79,79,129,132],[943,500,530,167,167,216,220],
      [943.21,499,531,187,187,238,241],[944.02,499,531,187,187,238,241],
      [944.44,574,609,190,190,244,247],[945.4,574,609,190,190,244,247]]))??lost
  }
  if(n===35){
    off=s<106.6||s>=391&&s<442.1
    blackTower=s>=101&&s<103.7
    if(s>=106.6&&s<350){
      const f=travel(s,336,350)
      lower=area([l,r,190-19*f,186-16*f,225-17*f,217-16*f],dx,dy)
    }else if(s>=350&&s<405)box=area([l,r,133,140,208,201],dx,dy)
    if(tower&&s>=405&&s<409.14)return crop(follow(s,[
      [405,32,109,189,187,324,301],[408,34,105,190,186,324,302],
      [408.95,1,67,192,185,334,314],[409.14,1,38,188,185,331,310]]))??lost
    if(tower&&s>=409.14&&s<411.43)return crop(follow(s,[
      [409.14,88,118,182,182,246,243],[409.45,50,81,185,185,254,249],
      [411.25,44,73,185,185,254,249],[411.43,2,28,185,185,254,249]]))??lost
    if(tower&&s>=411.43&&s<413.33)return crop(follow(s,[
      [411.62,603,639,127,127,203,214],[411.9,543,597,118,118,196,207],
      [412.5,539,598,116,116,195,204],[413.12,579,635,106,106,194,204],
      [413.5,615,639,105,105,196,207],[414.18,615,639,105,105,196,207]]))??lost
    if(tower&&s>=413.33&&s<439.32){
      const [cx,y,h]=follow(s,[[413.33,310,247,84],[414.18,308,247,84],[414.78,308,280,79],[415.91,318,295,84],
        [416.5,327,325,66],[419.19,352,327,64],[419.37,320,308,84],[419.57,261,236,107],
        [420,178,177,121],[421,185,167,115],[422,266,170,118],[423.7,226,169,123],
        [425,288,165,130],[426,336,158,155],[429,351,152,177],[430.5,302,152,176],
        [433,295,151,180],[434,318,142,169],[437,346,146,161],[438.9,332,169,138],[439.32,321,174,83]])
      return {...crop([cx-.32*h,cx+.32*h,y-h/2,y-h/2,y+h/2,y+h/2]),mirror:true}
    }
    if(tower&&s>=439.32&&s<443.94)return crop(follow(s,[
      [439.32,510,550,85,85,150,157],[441.51,507,549,90,90,149,156],
      [442.1,529,574,92,92,153,160],[443,537,585,94,94,154,161],[444,556,606,94,94,154,161]]))??lost
    if(tower&&s>=443.94&&s<459.65){
      const path=s<447.34?leapRight:s<456.57?leapLeft:leapReturn
      return crop(follow(s,path))??lost
    }
    if(leapPan(id,s)){
      box=follow(s,leapWall)
      repair=0
      center=follow(s,[[459.65,.566],[460.92,.535],[461.55,.56],[463.4,.46],[464.59,.421],[466,.472]])[0]
    }else if(s>=466.04&&s<518){
      // At this zoom the bottom of the feed is cropped by the camera.
      box=s<495?[111,524,8,8,130,130]:[252,484,113,117,174,167]
      repair=0
    }
    if(s>=518&&s<591.5)center=.565
    if(s>=591.5&&s<615){
      const led=s<599.36?follow(s,towerReturn):s<602.4||s>=610.15?follow(s,farTower):follow(s,closeTower)
      if(tower&&s<612.23)return crop(led)??lost
      if(s<592.19)box=follow(s,[[591.5,356,639,107,108,223,221],[591.9,412,639,107,108,223,221],[592.19,449,639,107,108,223,221]])
      else if(s<612.06){
        box=slice(led,.16,.77)
        fit=end?.47:.24
        relay=true
      }else{
        box=[545,638,1,1,80,81]
        center=.7
        fit=end?1:.56
      }
      repair=0
    }
    if(s>=615){
      if(s<617)box=[348,617,66,78,143,137]
      else if(s<618)box=[376,625,6,6,102,102]
      else{
        box=[385,620,155,155,255,255]
        relay=true
        fit=end?1:.56
      }
      repair=0
    }
  }
  if(n===36){
    useTower=false
    blackTower=s>=88
    if(s<24){
      if(s>=6.59&&s<7.48){
        if(tower)return crop([542,578,115,116,174,176])
        return {...crop([197,428,70,83,145,138]),crop:end,repair:.144}
      }
      const [cx,cy,h]=follow(s,bowWalk)
      if(tower)return {...crop([cx-.33*h,cx+.33*h,cy-h*.5,cy-h*.5,cy+h*.5,cy+h*.5]),mirror:true}
      const w=s<8.45?382:512,left=clamp(cx-w*.5,1,639-w)
      const top=cy-.146*w
      box=[left,left+w,top,top,top+.292*w,top+.292*w]
      relay=true
      repair=0
    }else if(s<88){
      // The same animal is seen on the right tower until the zoom.
      // The camera tilts down abruptly at 55.6 s, then zooms at 73.8 s.
      if(tower&&s<73.78){
        const y=follow(s,[[24,112],[55.48,112],[55.82,165],[73.78,165]])[0]
        const left=572+tx*1.035
        return crop([left,Math.min(639,left+41),y,y,y+60,y+61])??lost
      }
      box=follow(s,bow)
      if(s>=56&&s<73.78)box=area([222,466,121,130,198,191],dx,dy)
      if(s>=75)box=area([145,525,115,126,230,213],dx,dy)
    }else if(s<131){
      off=s>=107.36&&s<117.15||s>=129.52
      if(s<117.15){
        box=area([169,491,140,147,239,224],dx,dy)
        repair=.17
      }else{
        box=area([201,515,155,158,262,240],dx,dy)
        strip=area([201,515,278,251,302,268],dx,dy)
      }
    }else if(s>=131){
      joined=true
      off=s<132.55
    }
  }
  if(n===37){
    if(flip)return null
    if(tower){
      const x=l+dx+490,y=b+dy
      return crop([x,x+79,y-72,y-100,Math.min(y+113,348),Math.min(y+139,357)])??dark
    }
    if(end){
      box=area([l+301,l+356,b-111,b-88,b-7,b-5],dx,dy)
      full=true
      repair=0
    }else repair=.83
  }
  if(flip&&!joined&&!strip)return null
  if(!tower&&wallCuts[id]){
    // Same four corners for both panels, including the shared edge.
    // On P14/15 keep the sliver of the second stack off the right edge.
    const frame=inset(box,6,2)
    const clean=n===14||n===15?portrait(frame,.484,.968):frame
    const upper=crop(flip?slice(clean,1-join,1):slice(clean,0,1-join))
    if(!upper)return lost
    const x=(n===2?320:n===8?310:n===14?331:334)+dx
    return {...upper,crop:end,rig:flip||end?null:[(x-clean[0])/(clean[1]-clean[0]),8.1/(clean[1]-clean[0]),.417,0]}
  }
  if(tower){
    if(blackTower)return dark
    const x0=x+tx
    if(useTower&&x0>=-8&&x0<153){
      const y0=(n<22?190:n<=32||n===33&&s<295?173:184)+ty
      const w=clamp(83-.064*(x0-32),75,87)
      const frame=[Math.max(1,x0+4),x0+w-4,y0+4,y0+2,y0+132,y0+112]
      return crop(frame)??dark
    }
    if(off&&n!==35&&n!==33)return dark
    mirror=true
    box=portrait(box,center,fit<1?.34:joined?.205:.165)
    repair=0
    fit=1
  }else{
    if(off)return dark
    if(joined)box=flip?slice(box,1-join,1):slice(box,0,1-join)
    else if(flip)box=strip
  }
  const split=!tower&&!flip&&!!lower
  const mx=tower?2:flip?5:6,my=split||flip?2:3
  const upper=crop(inset(box,mx,my))
  const bottom=split&&crop(inset(lower,mx,my))
  if(!upper||split&&!bottom)return lost
  return {...upper,bottom,crop:end&&!full,repair:flip?0:repair,fit,mirror:mirror||relay}
}
