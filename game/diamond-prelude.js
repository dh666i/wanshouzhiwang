// P18 time, roof and apron positions (unwrapped turns), light in the air,
// reflected house and foot flare. The lip takes over after the roof peak.
const path=[
  [0,0.004,0.248,0.18,0.11,0.21],
  [3.2,0.057,0.264,0.54,0.23,0.57],
  [5,0.083,0.273,0.65,0.21,0.8],
  [10,0.141,0.308,0.58,0.17,0.35],
  [15,0.191,0.371,0.69,0.25,0.09],
  [19.5,0.229,0.435,0.84,0.24,0.05],
  [21.54,0.247,0.464,0.95,0.2,0.07],
  [24.84,0.28,0.51,0.69,0.27,0.22],
  [28.8,0.314,0.553,0.47,0.23,0.47],
  [31.7,0.342,0.58,0.61,0.3,0.67],
  [36.9,0.382,0.61,0.75,0.35,0.61],
  [40.05,0.412,0.636,0.84,0.43,0.72],
  [44.3,0.451,0.662,0.79,0.34,0.85],
  [48.9,0.481,0.693,0.68,0.28,0.91],
  [51.92,0.496,0.715,0.87,0.4,0.97],
  [54.87,0.512,0.742,0.85,0.33,1],
  [57.94,0.53,0.763,0.59,0.24,0.81],
  [60.24,0.55,0.78,0.32,0.16,0.62],
  [61.44,0.562,0.791,0.24,0.14,0.47],
  [65,0.592,0.817,0.48,0.18,0.25],
  [69.34,0.636,0.87,0.68,0.22,0.09],
  [72.4,0.67,0.91,0.74,0.25,0.06],
  [75.22,0.703,0.945,0.84,0.24,0.05],
  [78.68,0.731,0.987,0.96,0.22,0.1],
  [80.35,0.747,1.01,1,0.26,0.16],
  [84.06,0.783,1.048,0.86,0.47,0.29],
  [88.08,0.823,1.086,0.71,0.36,0.46],
  [92.94,0.866,1.124,0.82,0.35,0.75],
  [96.64,0.903,1.15,0.66,0.27,0.62],
  [100.79,0.937,1.179,0.83,0.31,0.8],
  [105,0.967,1.199,0.73,0.27,0.91],
  [110,1.01,1.217,0.91,0.35,1],
  [112.67,1.037,1.23,0.84,0.32,0.92],
  [116.43,1.077,1.261,0.57,0.24,0.78],
  [118.9,1.104,1.284,0.63,0.31,0.85],
  [119.1,1.106,1.286,0.31,0.34,0.12],
  [119.92,1.115,1.295,0.33,0.65,0.05],
  [122.51,1.14,1.32,0.23,0.36,0.04],
  [123.14,1.146,1.326,0,0.28,0]
]

// Local time, two bar indices on the 280-bar loop, relative bloom.
// Fitted to the 24 fps eave strip, excluding the screen. A larger halo
// follows the same path 58.83 s later in the long-side recording.
const stars=[
  [18,   90,65,0,0],
  [19.5, 89,66.4,.06,.12],
  [19.8, 88.8,66.9,.11,.18],
  [20.04,88.7,67.2,.61,.48],
  [20.5, 88.3,68,.76,.66],
  [21,   87.7,69.55,.52,.87],
  [21.6, 86.9,71.4,.34,1],
  [22.2, 86.1,73.4,.28,.94],
  [22.9, 84.9,75.8,.14,.72],
  [23.5, 83.1,77.5,.05,.52],
  [24.1, 82.1,79,.02,.32],
  [24.8, 81.2,80.5,0,.07],
  [25.5, 80,82,0,0]
]
// Use a monotone cubic between estimated positions. A change of direction
// comes to a stop; intermediate samples keep travelling across the seam.
function slope(path,i,k){
  if(i===0||i===path.length-1)return 0
  const a=path[i-1],b=path[i],c=path[i+1]
  const left=(b[k]-a[k])/(b[0]-a[0]),right=(c[k]-b[k])/(c[0]-b[0])
  return left*right<=0?0:2*left*right/(left+right)
}
function sample(path,t){
  const i=path.findLastIndex(row=>row[0]<=t)
  const a=path[i],b=path[i+1],span=b[0]-a[0],x=Math.max(0,(t-a[0])/span)
  return k=>a[k]+(b[k]-a[k])*x*x*(3-2*x)+span*x*(1-x)*((1-x)*slope(path,i,k)-x*slope(path,i+1,k))
}

// The Xiamen diagonal shows a moving waist in the haze. Set the
// crossing's distance from the lip and its height in stage metres.
// Time, strength, distance, height of the descending pass, roll.
// These are estimates from the screen edges, not a console export.
const intersections=[
  [0,      0,  21,20, .2],
  [1.35, .57,  16,18, .59],
  [4.5,  .98,  11,12, .92],
  [8.2,  .93,  14,15, .43],
  [11.46,  1,  17,20,-.62],
  [16.98,.66,  19,15,-.94],
  [21.6, .31,  23,11,-.28],
  [24.84,.63,  18,13, .46],
  [29.12,.97,  12,19, .88],
  [35.4, .85,  16,21, .31],
  [40.05,  1,  18,16,-.71],
  [45.1, .79,  14,12,-.94],
  [51.92,.94,  12,16,-.21],
  [54.87,  1,  14,21, .85],
  [60.24,.41,  20,17, .37],
  [63.2, .73,  17,13, .53],
  [69.34,  1,  12,17,-.84],
  [73.7, .92,  16,21,-.51],
  [80.43,.33,  22,12, .35],
  [84.06,.84,  17,14, .85],
  [88.08,  1,  12,20, .92],
  [93.81,.88,  14,18,-.43],
  [99.96,  1,  18,12,-.92],
  [106.1,.78,  14,18, .19],
  [111.54, 1,  12,21, .88],
  [116.43,.76, 17,15,-.79],
  [118.9,  0,  22,12,-.29]
]

// Look past the near tower while keeping both rims in the frame.
export const diagonalView=[-103,33,70,-7,14,5,47]
export const preludeViews=[
  [0,'完整前奏'],[0,'原座看前奏'],[0,'对角看交汇',diagonalView],
  [16.98,'檐下双星',null,'director'],
  [28.8,'第一遍满地粉钻',null,'director'],[59.4,'红色地平线',null,'director'],
  [75.22,'双星再现',null,'director'],[91.22,'冰白回旋',null,'director'],[116.43,'红白灯阵',null,'director']
]

// Damped attacks on the first line, the falling silhouette, the red
// horizon and the first cold reply. No state carried across pauses or seeks.
const calls=[4.5,11.46,19.5,29.12,37.14,42.56,46,51.92,53.58,60.24,61.44,69.34,
  71.3,75.22,78.68,84.06,91.22,92.94,96.64,100.79,108.68,112.67,118.94,119.83,120.51]
export function diamondPrelude(s,fade){
  if(s<0||s>=123.14)return null
  const gate=(a,b,c,d)=>fade(a,b,s)*(1-fade(c,d,s))
  const cue=sample(path,s)
  const roof=cue(1),apron=cue(2),energy=cue(3),house=cue(4),foot=cue(5)
  const second=s>60,local=second?s-58.83:s
  let left=0,right=0,leftOffset=0,rightOffset=0
  if(local>=18&&local<25.5){
    const star=sample(stars,local)
    leftOffset=star(1)/280+(second?.5:0)-roof
    rightOffset=star(2)/280+(second?.5:0)-roof
    left=star(3)*(second?1.16:1)
    right=star(4)*(second?1.24:1)
  }
  const pair=Math.min(1,Math.max(left,right))
  // The rim stays warm under the falling figure. The later cold passes
  // alternate with red before the discrete two-step reveal.
  const cold=.84*gate(92.55,93.81,94.26,95.87)+.95*gate(96.71,99.96,101.32,103.67)+
    .82*gate(104.4,106.15,107.66,109.47)+gate(109.47,111.54,112.68,114.37)+
    .72*gate(115.7,117.9,118.6,118.95)
  const join=s<118.9?sample(intersections,s):null
  const crossing=join?join(1):0,reach=join?join(2):22,height=join?join(3):12,roll=join?join(4):-.29
  const row=fade(118.9,118.96,s)
  const white=gate(119.795,119.89,120.31,122.77)
  const pearls=row*(.53+.47*white)*(1-.49*fade(122.39,123.14,s))
  const weight=fade(0,1.35,s)*(1-fade(122.97,123.14,s))
  const age=s-(calls.findLast(at=>at<=s+1e-8)??-10)
  const hit=(1-fade(.06,.83,age))*Math.exp(-Math.max(0,age)*2.57)
  const wave=1-fade(0,2.6,age)
  const silence=gate(58.9,60.24,61.44,62.94)
  return {weight,roof,apron,energy,house,crossing,reach,height,roll,
    pair,leftOffset,rightOffset,left,right,foot,row,white,cold,pearls,hit,age,wave,silence}
}
