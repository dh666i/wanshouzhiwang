import {duneChange} from './dune-cue.js'
// Seconds on the programme clock. Marks are selected from changes in the
// venue take. Where available they start on the matching recording attack.
// Float / converge / falling / chase / split / swell are creative extensions.
// Each entry gives the first and second direction, colour, strength, duration
// scale and times. Reverse the sweep between phrases. The film chapters only
// reflect onto the audience and never reopen a head.
const rise=0,roll=1,inward=2,fall=3,chase=4,split=5,swell=6,star=7
export const houseCues={
  0:[chase,star,0xffbc62,.77,1.06,10.88,113.52,149.48],
  1:[inward,fall,0x95b8fe,.33,1.24,70.14,109.74],
  2:[star,rise,0xff9228,.64,.87,70.16,97.7,181.7,232.72],
  3:[split,star,0xff4415,.91,.84,83.78,196.36,225.48],
  4:[roll,inward,0xe1ffe4,.32,1.34,32.53,157.12],
  5:[inward,split,0x35c4ff,.91,1.09,57.74,103.47,141.5,179.5],
  6:[swell,rise,0xffbd55,.96,1.12,122.16,163.93,270.34,303.89],
  7:[roll,split,0xefdeff,.38,1.31,40.22,70.98,100.1],
  8:[inward,chase,0xf76393,.89,.94,79.04,202.9,222.26],
  9:[swell,roll,0x1b9bff,.91,1.42,53.16,96.58,188.16],
  10:[chase,split,0xff6336,.51,.96,38.92,163.34,193.04,219.49,254.61],
  11:[star,rise,0xff6c26,.88,.82,229.2,261.48,294.98,359.94],
  12:[inward,rise,0xff4730,.49,.76,26.58,244.02,263.8],
  13:[fall,split,0x7ec9fb,.36,1.17,7.04,48.04],
  14:[inward,roll,0xe5cbff,.32,1.21,88.48,154.64,189.52,213.52],
  15:[star,inward,0xff471f,.85,.82,44.92,127.16,193.82,210.58,253.9],
  16:[split,rise,0xff8e24,.9,.84,105.74,154.92,209,263.79],
  17:[roll,star,0xff4271,.64,.96,126.12,156.36,233.76],
  18:[split,chase,0xff6743,.93,.96,77.3,163.54,225.4,258.6],
  19:[swell,fall,0xfda34f,.78,1.38,33.12,203.04,281.98,duneChange(false),362.76],
  20:[inward,roll,0xfe2724,.24,1.08,24.04,40.58,67.04,137.02],
  21:[fall,swell,0x83f7ff,.84,1.49,82.99,126.49,210.48],
  22:[inward,split,0xff856b,.84,1.24,18.22,135.66,152.94,185.58,203.52],
  23:[chase,roll,0xff3274,.91,.98,64.66,132.9,159.56,186],
  24:[roll,chase,0xffad4c,.93,.97,70.9,136.04,190.84,209.66,231.5],
  25:[split,chase,0x6c7cff,.76,.76,38.4,125.01,147.44,163.95],
  26:[roll,swell,0x78b5ff,.63,1.43,20.48,319.28,379.18,488.52,542.96],
  27:[star,rise,0xffb52c,.97,.82,4.56,87.82,149.94,189.14],
  28:[roll,inward,0xffb48d,.3,1.53,5.68,482.86,962.16],
  29:[swell,roll,0xffdfa4,.51,1.58,9.32,85.67,133.04],
  30:[fall,inward,0x89bafa,.78,1.31,60.93,100.28,143.12,181.54,251.28],
  31:[star,roll,0x995aff,.68,.91,20.12,124.56,194.98],
  32:[rise,star,0x8ab6ff,.72,.93,62.2,96.92,188.36,272.72],
  33:[inward,swell,0x74b8ff,.82,1.3,30.64,89.98,113.88],
  34:[rise,split,0x93d6fe,.86,1.02,103.72,415.14,441.74,531.97,611.2],
  35:[inward,star,0xb495ff,.65,1.27,2.55,73.9],
  37:[split,rise,0xff7129,.76,.94,67.58,102.72,176.53,218.66,246.28]
}
const films=new Set([1,7,13,14,20])
export const isHouseFilm=id=>films.has(id)
export function houseCueAt(id,s,close=false){
  const plan=houseCues[id]
  if(!plan||!Number.isFinite(s))return null
  for(let i=plan.length-1;i>=5;i--){
    const crystal=id===19&&plan[i]===duneChange(false)
    const at=crystal?duneChange(close):plan[i]
    if(s<at)continue
    const age=(s-at)/plan[4]
    if(age>=3.96)return null
    if(crystal)return {at,mode:8,age,tint:0x38f2ff,strength:.98,sign:1,film:false}
    const mode=plan[(i-5)%2]
    return {at:plan[i],mode,age,tint:plan[2],strength:plan[3],sign:i%2?1:-1,film:isHouseFilm(id)}
  }
  return null
}

// The hand prop and the distant point sprite represent the same LED. Share
// a continuous wave in world coordinates between all spectator and rig LODs.
export const houseWave=`
uniform vec4 houseRun;
uniform vec3 houseDye;
float localEcho(vec3 p,float seed){
  if(houseRun.w<=.001)return 0.;
  vec2 xy=p.xz/vec2(104.,75.);
  float tier=smoothstep(.4,31.,p.y);
  float radial=clamp((length(xy)-.36)*.92,0.,1.);
  float progress=.6*radial+.4*tier;
  float angle=atan(xy.x,xy.y)*houseRun.z;
  float mode=mod(houseRun.y,10.);
  float delay=1.71*progress;
  if(mode==1.)delay=.92+.85*xy.x*houseRun.z+.49*tier;
  else if(mode==2.)delay=1.86*(1.-progress);
  else if(mode==3.)delay=1.33*(1.-tier)+.61*(1.-radial)+.18*sin(angle*3.);
  else if(mode==4.)delay=acos(clamp(cos(angle-.5),-1.,1.))*.61+.33*progress;
  else if(mode==5.)delay=1.39*abs(xy.x)+.46*(1.-tier);
  else if(mode==6.)delay=1.53*progress+.47+.36*sin(3.*angle+progress*4.3);
  else if(mode==7.)delay=.98*progress+.83*abs(sin(4.*angle));
  else if(mode==8.)delay=.73+1.48*progress+.2*abs(sin(4.*angle));
  float time=houseRun.x-max(0.,delay)-seed*.113;
  // A narrow leading crest dissolves into a slower, softer echo.
  float glow=smoothstep(.0,.16,time)*(1.-smoothstep(.19,.81,time));
  float tail=smoothstep(.67,.96,time)*(1.-smoothstep(.99,1.49,time));
  return (glow+.38*tail)*houseRun.w*(1.-smoothstep(3.32,3.96,houseRun.x));
}
`
