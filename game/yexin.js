// Ganzhou, part 03. First grouped flashes, in frames of the 30 Hz venue take.
// The far apron is hidden by the lower screen. Mirror the visible side.
export const yexinMarks={
  eye:2924/30,downlight:2947/30,smoke:[3898/30,5447/30],
  rise:[139.67,140.13,141.38],sparks:[6333/30,7796/30],fan:7189/30,black:267.57
}
export const yexinViews=[
  [68.5,'悬空王座',[3.4,10.83,10.9,0,10.47,0,19]],
  [96.4,'兽瞳开合',[1,12,73,0,16,0,38]],
  [129.35,'台沿白烟',[-32,14,69,-6,11,10,43]],
  [137.8,'持杖起身',[-2.2,10.61,10.9,0,10.53,0,18.9]],
  [180.65,'第二轮白烟',[14,11,63,0,10,11,44]],
  [209.4,'猛兽与金焰',[-20,15,81,-4,14,0,44]],
  [237.3,'上下交叉光',[27,20,91,0,15,0,51]],
  [258.4,'尾奏追喷',[0,14,84,0,14,0,46]],
  [258.4,'原座看追喷',null]
]

export function yexinCue(s,fade){
  const m=yexinMarks
  const hold=(a,b,c,d)=>fade(a,b,s)*(1-fade(c,d,s))
  const flash=(a,w)=>1-fade(0,w,Math.abs(s-a))
  const eye=hold(m.eye,97.75,109.75,110.57)
  const beast=hold(210.37,210.84,224.58,224.94)+hold(254.73,255,261.7,262)
  // Round out subtraction error at a frame-exact seek from the global clock.
  const age=at=>Math.round((s-at)*1e8)/1e8
  const smokeAge=age(m.smoke[+(age(m.smoke[1])>=0)])
  // Get the low amber glints ready before the next bank fires.
  const second=age(m.sparks[1])>=-.8
  const sparkAge=age(m.sparks[+second])
  const gold=hold(211.26,211.54,211.75,212.23)+hold(260.12,260.29,260.77,261.47)
  const burst=flash(211.56,.32)+flash(260.32,.29)+.76*flash(260.81,.28)
  const smoke=hold(131.25,131.49,131.89,132.47)+hold(181.57,181.72,182.28,182.65)+
    hold(183.47,183.74,184.1,184.92)
  const fan=hold(m.fan,240.86,252.68,253.47)
  const rim=fan+.46*hold(m.downlight,98.54,108.68,110.47)+.36*hold(217.98,218.35,219.64,220.22)
  const blue=.35*hold(69.25,70.64,86.9,88.76)+.86*hold(97.44,98.21,127,128.48)+
    .69*hold(179.66,181.51,207.14,209.26)+.84*hold(221,222,224.87,225.8)+
    hold(238.9,239.23,252.71,253.68)
  const dark=1-hold(4.78,6.36,265.85,m.black)+.68*hold(39.45,40.45,42.7,44.2)+
    .73*hold(127.1,127.77,129.8,130.12)+.86*hold(177.65,179.1,180.55,181.66)+
    .48*hold(192.92,193.32,194.24,195.03)+.69*hold(199.71,200.54,201.69,203.47)+
    .53*hold(224.75,224.94,225.44,225.83)
  const white=Math.max(burst,.74*smoke,.54*flash(70.59,.48),.5*flash(93.2,.9),.56*flash(98.3,.38),
    .41*flash(119.84,.5),.48*flash(130.1,.32),.35*flash(135.08,.7),
    .57*flash(240.95,.8),.57*flash(245.25,.66),.42*flash(248,.57),.51*flash(254,.6))
  const red=(1-.93*rim)*(1-.78*blue)*(1-.79*gold)
  const laser=hold(7,11,38,41)*.43+hold(97.21,97.58,109.9,111)+hold(119,122,129.86,130.43)+
    hold(179.4,180.17,184.1,185.2)+hold(204.89,206.1,211.14,211.36)+
    hold(220.8,222.26,226.29,227.27)+hold(238.84,239.23,261.16,262.17)
  const mist=.16*hold(131.33,132.35,134,138)+.22*hold(182.31,184.2,186.1,192.1)+
    .11*hold(239.42,241,249.8,255)
  const glow=hold(65.6,70.53,266.17,267.51)
  const crimson=.82*hold(127.9,129.35,129.65,130.1)+.36*hold(132.48,132.65,135.72,136)+
    .43*hold(149.5,152,177.74,181.6)+.47*hold(253.58,256.23,259.76,260.3)
  // The white scenic piece rides in the clear slot above the lower leaves.
  // Travel behind the screens, including the final descent, is inferred.
  const seatY=.25+5.57*hold(41,69.98,265.84,271.46)
  // The Ganzhou tower holds the seated pose through the first smoke.
  // Weight goes forward before the hips leave the cushion at the cut.
  const [lean,lift,stand]=m.rise
  const sit=1-fade(lift,stand,s)
  const forward=hold(lean,140.22,140.34,stand)
  const slump=hold(127.08,129.34,135.41,137.98)
  const micLow=hold(125.22,126.54,150.35,151.84)+hold(209.21,210.35,222.74,223.97)+
    hold(253.89,255.42,266.84,267.61)
  const liftStaff=hold(70.38,71.28,82.57,84.13)+.8*hold(91.66,92.65,96.3,97.7)+
    hold(113.65,115,116.23,118.02)+.97*hold(126.48,128,135.74,137.66)+
    .7*hold(141.8,143.67,144.15,145.21)+.56*hold(215.1,216.25,218.6,220.4)
  const tilt=hold(144.13,146.52,158.61,162.25)+.68*hold(168.5,169.36,171.49,172.04)+
    .68*hold(177.7,179.7,181.54,184.3)+hold(201,202.91,211.52,213.8)+
    .72*hold(228,229,230,232)+.61*hold(240.71,242.92,252.3,253.92)
  const bow=.17*hold(77.1,81,85.6,90.86)+.26*slump+.19*forward+
    .33*hold(180.11,181.9,182.26,183.58)+.64*hold(185.76,186.97,187.16,187.92)+
    .44*hold(208.13,209.59,210.27,211.58)+.27*hold(212.66,214,215.13,216.35)+
    .41*hold(226.18,228.84,230.13,232.54)+.55*hold(238.59,240.05,240.45,242.21)+
    .31*hold(244.68,246.47,250,251.75)+.42*hold(253.95,255.43,256.3,257.1)+.33*hold(261.38,262.56,265.39,267.17)
  const wash=(.086+.14*red+.23*rim+.11*blue+.19*gold)*(1-dark)
  return {yexin:true,eye,beast,smokeAge,smoke,second,sparkAge,burst,gold,fan,rim,red,blue,laser,step:.5-.56*sit,
    dark,white,mist,glow,crimson,seatY,sit,tilt,bow,forward,slump,micLow,liftStaff,wash,
    zoom:.091-.049*rim-.025*laser+.043*eye,
    power:(.195+.24*red+.39*rim+.15*blue+.41*gold+.11*white)*(1-dark),
    light:(.37+.26*blue+.37*rim+.26*eye+.18*beast+.33*gold+.23*white)*(1-dark)}
}

// The hand turns with the shaft. Its grip projects forward and outward,
// leaving the ferrule above the platform throughout the seated incline.
export function sceptreAxis(e,wristY,out){
  const lean=Math.max(.05+e.tilt*.92+.19*e.sit*e.liftStaff,Math.acos(Math.min(1,(wristY-.01)/.91)))
  const forward=.065+1.31*e.sit
  return out.set(Math.sin(lean)*Math.cos(forward),Math.cos(lean),-Math.sin(lean)*Math.sin(forward))
}
