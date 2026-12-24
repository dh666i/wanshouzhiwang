import {clamp,fade} from './show.js'
import {luoLights,soloAt,flightAt} from './luo-cues.js'

// Separate clock. The first 36 indices and audio/37.m4a belong to Ganzhou.
// Times refer to BV1NQJj63Eft, Luoyang night one. Motion between shots
// and the lighting levels are estimated from the audience view.
export const luocheng={id:37,name:'洛城',start:0,duration:288,scene:'luocheng',
  recording:new URL('./media/luocheng.m4a',import.meta.url).href}
export const chapters=[
  [0,'红檐'],[32.4,'月下城楼'],[66.9,'重楼剪影'],[103.8,'长廊'],
  [121,'灯火'],[154.65,'月门'],[194.9,'飞花'],[248.65,'尾声']
]
export function cityAt(t,boost=[0,0,0,0],beat=0){
  const s=clamp(t,0,luocheng.duration),r=s/luocheng.duration
  const slot=(a,b,c,d)=>fade(a,b,s)*(1-fade(c,d,s))
  const cut=chapters.findLastIndex(([start])=>s>=start)
  const age=s-chapters[cut][0],hit=Math.exp(-age*1.9)
  const glow=slot(.1,4,282,287.25)
  const border=slot(66,69,100,105)+slot(121,124,150,155)+slot(156,159,192,195)+slot(230,234,248,252)
  const gold=slot(165,175,193,195)+slot(214,219,221,226)+slot(242,245,247,249)
  const white=slot(103,104,116,121)+slot(194,195,207,210)
  const rain=slot(194,196,246,255)
  const strength=clamp(.3+.24*border+.24*rain+.26*white+.2*gold+.14*hit+.16*beat)
  const feed=slot(31,33,153,155)+slot(159,162,270,276)
  const luo={cut,glow,age,gold,border,white,rain,feed,lights:luoLights(s),solo:soloAt(s),pair:[flightAt(s,0),flightAt(s,1)],
    fly:.5,wash:glow*(.13+.19*border+.13*gold),blackout:glow,
    bow:.21*slot(28,30,32,35)+.74*slot(272,278,282,286),reach:.46*border,
    close:slot(10,15,44,47)+slot(51,55,62,65)+slot(89,94,120,122)+slot(130,134,139,143)+slot(200,205,219,222)+slot(244,248,266,269)}
  const spot=clamp(.26+.25*white+.18*gold+boost[2])
  return {part:luocheng,s,t:s,r,phase:s*.82,pace:.82,light:glow*(.72+.26*strength),energy:strength,
    hue:'ruby',cue:{art:1,motif:0,mix:0,energy:strength,tone:0,hit,age},scene:luocheng.scene,luo,
    act:cut,opening:0,hold:0,flare:0,houseUp:0,linkage:0,enclosure:0,recap:0,panelMoment:1,wall:1,
    spray:0,snow:0,spot:true,spotlight:spot,focus:.7,lift:0,flip:0,beamZoom:.07+.17*white,
    power:clamp(glow*(.31+.4*border+.28*rain)+boost[3]),beams:[0,1,4,2,0,1,2,0][cut],
    boost,beat,gate:border,rise:strength}
}
