import {winterCue,oceanCue,desertCue,goldCue} from './weather-cues.js'
import {localTime} from './concert-cues.js'
import {tianwaiCue} from './tianwai.js'
import {yexinCue} from './yexin.js'
import {overtureCue} from './overture.js'
import {athenaCue} from './athena.js'
import {cageCue} from './cage.js'
import {recallStart} from './recap.js'

// Timings in local recording seconds. The light desk follows the same
// clock on a seek and in continuous play, independent of the frame rate.
export function venueCue(id,s,fade){
  if(id===0)return overtureCue(s,fade)
  if(id===12)return cageCue(s,fade)
  if(id===32&&s<recallStart)return tianwaiCue(s,fade)
  const slot=(a,b,c,d)=>fade(a,b,s)*(1-fade(c,d,s))
  const flash=(t,width)=>1-fade(0,width,Math.abs(t-s))
  if(id===2)return yexinCue(s,fade)
  if(id===6&&s>=241){
    // The floor leaves rise under the band before the chandelier appears.
    // Leave the last row up through the second blackout, then cut to 痴.
    const amber=1-fade(250.4,252.6,s)+slot(271.76,272.7,279.48,280.14)
    const blue=fade(302.86,304.14,s)
    const red=1-blue
    const rim=slot(303.64,304.22,307.9,309)+slot(316.64,317.15,322.6,322.9)+
      slot(343.3,344.25,346.9,347.81)
    const fan=slot(340.74,341.29,346.46,347.4)
    const white=slot(322.92,323.54,324.03,324.35)+slot(332.68,333,333.16,333.5)*.85+
      .38*flash(341.38,.6)+.56*flash(343.18,.55)
    const dark=.78*slot(303.5,303.91,304.04,304.69)+.54*slot(321.48,321.93,322.58,323.06)+
      .65*slot(339.83,340.45,340.7,341.11)+fade(346.41,348.14,s)
    const sea=slot(304,305,321.52,322)+slot(324.15,324.44,325.26,325.93)+
      slot(329.5,329.95,332.56,332.79)+slot(334.54,335.04,339.84,340.49)+slot(341.08,341.6,343.9,345)
    return {red,blue,rim,white,dark,fan,teal:sea,zoom:.12-.052*blue-.051*fan-.024*white,
      wash:(.12+.18*amber+.36*sea+.21*rim+.34*white)*(1-dark),power:(.21+.24*amber+.36*sea+.18*fan+.43*white)*(1-dark),
      light:(.33+.31*amber+.23*blue+.13*sea+.11*rim+.37*white+.22*fan)*(1-dark)}
  }
  if(id===11){
    const blue=slot(42,46,110,113)*.39+slot(170,174,257,262)*.23+
      slot(258.6,260.4,282.3,284)+slot(294.4,296.6,310,313)+slot(326.3,328,357,359.3)
    const rim=slot(4,10,37,40)+slot(108,113,148,154)+slot(207,209,220,222)+
      slot(259,261,283,284.4)+slot(294,296,318,321)+slot(326,328,357,360)
    const red=1-.28*blue,dark=slot(153,155,157,159)*.52+fade(384,389.2,s)
    const white=.62*(flash(261.2,1.08)+flash(296.7,.76)+flash(306.2,1.36)+
      flash(329.3,1.39)+flash(347.9,1.21)+flash(354.6,.94))
    return {red,blue,rim,dark,white,zoom:.105-.066*blue,mist:.25*blue*rim,
      wash:(.41+.23*rim)*(1-dark),power:(.5+.24*rim+.12*white)*(1-dark),
      light:(.6+.29*rim+.2*white)*(1-dark)}
  }
  if(id===16){
    const red=slot(0,7,193,197)+slot(207,210,264,268)
    const laser=slot(181.38,181.64,193.15,193.64)
    const blue=slot(26,32,149,153)*.32+slot(155,157,180.7,181.38)*.47+
      laser+slot(196,198,207.5,209.5)+slot(210,211,231,234)*.74+slot(279,281,286,291)*.51
    const rim=slot(17,25,150.7,153)+slot(155,158,179,181)+laser+
      slot(193.64,194.6,197,198)+slot(209,210,261,264)+slot(265.4,266,281,286)
    // At 273.55 the front flash leads the short vertical gerbs.
    const arc=slot(273.6,273.78,274.22,274.96)
    const white=flash(181.59,.47)+flash(190.1,.45)+flash(211.05,.51)+flash(266.38,.56)+
      flash(269.64,.42)+flash(273.55,.17)+flash(273.85,.29)+flash(279.45,.63)
    const mist=.21*laser+.39*slot(218,229,261,265)+slot(269,273.81,276.4,284.5)
    const dark=slot(151.9,153,154.3,156)+slot(196.1,197,207.2,210)*.39+fade(282,289,s)*.89
    return {red,blue,rim,dark,white,arc,mist,laser,zoom:.105-.055*blue-.048*laser,
      wash:(.29+.23*rim+.19*arc)*(1-dark),power:(.33+.19*rim+.36*arc)*(1-dark)+.38*fade(310,321,s),
      light:(.29+.25*rim+.36*blue+.32*arc+.4*white)*(1-dark)}
  }
  if(id===20){
    const red=slot(8.86,11,69.9,72),blue=slot(137,145,165.7,170)
    const white=.72*flash(71.7,2.1),dark=1-slot(8.85,10,167,170.47)
    return {red,blue,rim:0,white,dark,zoom:.14,light:.08*(1-dark),wash:.025*(1-dark),
      power:.11+.21*red+.28*white+.16*blue}
  }
  if(id===23){
    const red=slot(3,10,65,70)+slot(124,126,131,133)+slot(201,204,216,220)
    const blue=slot(93,98,122.4,125)+slot(165,169,196,201)*.72+fade(215,222,s)
    const rim=slot(69,72,91.5,93.8)+slot(109,113,123.9,125)+slot(131,133,141,143)+
      slot(144.7,146,155,158)+slot(185,188,194,198)
    const white=flash(14.8,1.6)*.43+flash(74.1,1.31)+flash(82.9,.9)*.61+flash(123.9,.76)+
      flash(134.8,1.24)+flash(145.9,1.3)+flash(151,1.16)+flash(192,1.07)
    const dark=1-slot(2.9,8,234,237.6)
    return {red,blue,rim,dark,white,zoom:.156-.107*blue-.034*rim,
      wash:(.15+.44*rim+.18*blue)*(1-dark),power:(.23+.41*rim+.17*red)*(1-.81*dark),
      light:(.31+.41*rim+.2*blue+.28*white)*(1-dark)}
  }
  if(id===3){
    const red=slot(2,5,78,83)+slot(110.5,114,146,151)+fade(239,245,s)
    const blue=slot(82,87,110,114)+slot(181,185,238,244)
    const gold=slot(184,191,238,242)
    const dark=slot(147,151,154,160)
    const white=flash(7,.86)+flash(61,.76)+flash(93,.71)+flash(133.7,.91)+
      flash(183,1.13)+flash(207.8,.68)+flash(226.9,.81)+flash(236.8,.7)
    return {red,blue,gold,dark,white,zoom:.083-.049*blue,
      wash:(.4+.32*red+.35*gold)*(1-dark),power:(.28+.37*red+.27*gold)*(1-dark),
      light:(.63+.15*red+.29*blue+.23*white)*(1-.92*dark)}
  }
  if(id===18){
    const red=slot(79,85,97.1,98.25)
    const blue=slot(97.1,98.25,218,227)
    const gold=fade(218,227,s)
    const white=flash(98.6,.53)+flash(127.9,.49)+flash(165,.59)+flash(179,.59)+
      flash(233,.59)+flash(257,.52)
    const fadeOut=1-fade(272,283,s)
    return {red,blue,gold,white,zoom:.094-.061*blue,
      wash:.17+.44*red+.57*blue+.36*gold,power:.26+.19*red+.27*blue+.37*gold,
      light:.22+.43*red+.62*blue+gold*(.27+.38*fadeOut)+.32*white}
  }
  if(id===19){
    const fire=slot(212,220,246,258)
    const mist=slot(212,227,241,266)
    const crest=slot(224,235,244,250)
    const arc=slot(219,226,242,252)
    const lamps=slot(189,198,323,334)
    const white=flash(213,.8)+flash(227.2,.76)+flash(232.77,.61)+flash(237.6,.63)+flash(249.4,.88)
    const air=desertCue(localTime(s),fade)
    return {fire,mist,arc,crest,lamps,white,air,zoom:.17-.10*lamps,
      wash:.15+.26*lamps+.33*fire+.11*(air?.density??0),power:.32+.2*lamps+.16*fire+.1*(air?.wind??0),
      light:.29+.31*lamps+.28*fire+.21*white}
  }
  if(id===21)return winterCue(localTime(s),fade)
  if(id===27){
    const red=slot(12,16,33,35)+slot(68,73,84,87)+slot(121,124,149,151)+slot(184,186,188,190)
    const green=slot(8,9,12,13)+slot(33,36,51,54)+slot(84,88,121,124)+
      slot(149,152,184,186)+fade(187,191,s)
    const rim=slot(4,6,15,17)+slot(32,34,50,53)+slot(84,88,122,124)+
      slot(124.5,126,135,137)+slot(147,150,184,186)+fade(188,190,s)
    const white=flash(50.8,.57)+flash(93,.47)+flash(119.3,.71)+flash(159.18,.76)+
      flash(166.5,.53)+flash(173.25,1.06)+flash(183.11,.85)+flash(190.24,.96)
    // The LED feed already cuts to white on the reversal. Keep the full
    // cue for the score, attenuate the matching flash in the luminaires.
    const whiteLight=white*(1-.48*slot(171.1,172.19,174.31,175.32))
    const dark=1-fade(2.7,5.5,s)
    return {red,green,rim,white,whiteLight,dark,air:goldCue(localTime(s),fade),zoom:.125-.10*green,
      wash:(.21+.46*rim+.11*red)*(1-dark),power:(.19+.32*rim+.29*whiteLight)*(1-dark),
      light:(.3+.42*green+.16*rim+.29*whiteLight)*(1-dark)}
  }
  if(id===34){
    const sea=slot(102.3,105.3,371.8,375.6)
    const blue=slot(337,349,374,384)
    const rim=slot(319,329,402,419)
    const mist=slot(104,120,332,346)*.47+slot(329,345,381,414)
    const dark=slot(99.6,101.4,102.4,105)
    const white=flash(375.6,1.25)+.63*flash(344.8,2.3)
    return {sea,blue,rim,mist,dark,white,zoom:.12-.06*blue,
      wash:(.21+.56*sea+.21*rim+.31*fade(404,446,s))*(1-dark),
      light:(.45+.42*sea+.15*rim+.49*fade(423,449,s))*(1-.99*dark),
      power:(.25+.47*sea+.11*rim)*(1-dark),late:fade(402,443,s)}
  }
  if(id===15){
    const grid=slot(71.4,79,288,296)
    const red=slot(69,75,289,296)
    const laser=slot(252.3,255.4,281.8,285.4)
    const white=flash(134.9,.89)+flash(201.1,.77)+flash(223.6,1.4)+flash(263.35,.61)
    const blue=slot(54,70,84,115)+slot(152,163,170,185)*.5
    return {grid,red,blue,laser,white,zoom:.045-.04*laser,
      light:.33+red*.61+white*.16,power:.21+.55*red,wash:.32+.53*grid}
  }
  if(id===9){
    const sea=slot(8,42,231,251)
    const flare=slot(128.5,135,191,200)
    const breach=slot(196,206,232,244)
    const white=flash(137.4,1.4)+flash(172.5,1.1)+flash(202.2,1.5)+flash(214.6,1.4)
    return {sea,flare,breach,white,air:oceanCue(localTime(s),fade),zoom:.095+.072*flare,light:.44+.34*sea+.18*white,
      wash:.32+.51*sea,power:.26+.36*sea+.12*white}
  }
  if(id===10)return athenaCue(s,fade)
  return null
}
