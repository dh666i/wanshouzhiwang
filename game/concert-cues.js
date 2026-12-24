import {motionTime} from './song-joins.js'

// Local seconds on the Ganzhou clock. These are original arrangements
// guided by audio-sections, the 20 ms accents, lyric breaks and the
// audience-camera colours. Existing dedicated numbers keep their own cues.
export const patterns={
  iris:1, reply:2, split:3, helix:4, tide:5, road:6, keys:7, wings:8, orbit:9, band:10
}
const limit=x=>Math.min(1,Math.max(0,x))
const {iris,reply,split,helix,tide,road,keys,wings,orbit,band}=patterns
const frost=[0x2186ea,0xdbffff],orchid=[0x8c49ff,0xffd6fa],rose=[0xd73564,0xffdea8]
const amber=[0xde490b,0xffe187],mist=[0x4468c8,0xf3edff],sea=[0x099da9,0xc2ffe4]
const moon=[0x6456c1,0xf3f2ff],sunset=[0xfe533d,0xffeccb],stars=[0x2f4cd5,0xf7dbff]
const silver=[0x658fc7,0xfff3e7],pink=[0xc26aa3,0xffddd8]
// Give the director a few seconds to establish the stage before a hit.
export const concertViews=[
  [5,193,'丑八怪 · 分光飘纸'],[8,227,'怪咖 · 螺旋水幕'],
  [16,266.4,'念 · 金柳垂落'],[24,190,'在那天 · 灯海绕场'],
  [27,165,'淘金热 · 金雨礼花'],[34,585,'跃 · 银瀑升空'],
  [35,62.6,'谢幕 · 百场星阵']
]
export const castViews=[
  [25,78.18,'乐队 · 贝斯独奏'],[25,97.14,'乐队 · 鼓组独奏'],
  [26,18.3,'串烧 · 琴架银光'],[35,0,'谢幕 · 围台致意'],[35,13.91,'谢幕 · 台口下沉'],
  [19,307.12,'骆驼 · 卸袍与青光']
]
// Subtracting a multi-hour programme origin can put an exact seek a
// fraction of a microsecond before a decimal boundary. Round only the
// new cue clock, leaving audio, video and mechanical timing alone.
export const localTime=s=>{
  const ticks=Math.round(s*1e7)
  // A seek from just below the cue can round to -0. Match a direct start.
  return ticks===0?0:ticks/1e7
}
const piano=[
  // start, palette, motion, first lift, crest, release, end
  [0,frost,keys,36,59.6,75,87.1],
  [87.1,moon,tide,98,110,140.2,153.7],
  [153.7,orchid,split,180,199.4,279.4,295.2],
  [295.2,stars,keys,337,372.7,405.7,411.1],
  [411.1,sea,iris,417,432.4,452,469.7],
  [469.7,mist,wings,492,526.3,558.4,566.9]
]
export function concertCue(id,s,fade){
  if(![1,4,5,6,7,8,13,14,22,24,25,26,28,29,30,32,33,34,35].includes(id))return null
  s=localTime(s)
  const gate=(a,b,c,d)=>fade(a,b,s)*(1-fade(c,d,s))
  const ramp=(a,b)=>fade(a,b,s)
  // power is the musical build, spread controls head separation. Gain
  // hands the scene back to the existing desk on either side of a cue.
  function scene(mode,from,to,mix,power,spread,fog,rate,gain=1){
    if(gain<=0)return null
    const strength=limit(power),open=limit(spread)
    const quiet=mode===reply
    const offset=id===29?1080:id===33?1079:0
    return {mode,from,to,mix:limit(mix),strength,open,fog:limit(fog),phase:(motionTime(id,s)+offset)*rate,
      gain,zoom:quiet?.26:.04+.13*open+.038*(1-strength),
      light:(quiet?.50:.39)+.59*strength,house:.14+.55*strength+.09*open,
      wash:.21+.36*strength+.11*open}
  }
  switch(id){
    case 1:{ // Opening VCR. Cold edges, the moving iris follows the wall.
      const lift=gate(6,9.1,25,31)+gate(53.2,65.7,136,151.3)+gate(162,168.3,174,178.8)
      return scene(iris,frost,stars,gate(27,57,105,146),.08+.45*lift,.2+.51*lift,.08*lift,-.57)
    }
    case 4:{ // Sparse answers around the stands between sentences.
      const answer=gate(27,30,36,41)+gate(54,58,69,77)+gate(113,119,140,148)
      return scene(reply,silver,pink,answer,.19+.35*answer,.23+.44*answer,0,.25,gate(0,3,188,191.7))
    }
    case 5:{ // 丑八怪. Two banks separate at each refrain.
      const r=gate(48,57.3,79,91)+gate(112,123,161,176)+gate(185,195.1,206.3,211)
      const bridge=gate(181,183.7,188,195)
      return scene(split,stars,frost,r,.19+.68*r-.13*bridge,.18+.74*r,.12+.32*r,.49,ramp(7.1,10.2))
    }
    case 6:{
      if(s>=241)return null
      const arch=gate(53,78.8,193,215),hot=gate(115,125,156.6,165)+gate(199,215,233,241)
      return scene(wings,stars,amber,ramp(45,67),.31+.32*arch+.36*hot,.28+.62*arch,.13+.2*hot,.72,1-ramp(233,241))
    }
    case 7:{
      const surge=gate(11,20,62,78)+gate(108,128,151,172)
      return scene(tide,moon,silver,ramp(94,140),.1+.51*surge,.32+.46*surge,.24*surge,1.03,gate(6.7,10,187,192))
    }
    case 8:{ // 怪咖. Counter-rotating strands open with the return panels.
      const r=gate(47,61,100,113)+gate(139,163,205,217)+gate(222,233,266.8,274)
      const release=ramp(231,262)
      return scene(helix,orchid,release>0?frost:rose,release>0?release:gate(82,127,192,222),
        .2+.68*r,.12+.44*r+.38*release,.06+.22*r+.35*release,.92,ramp(15.8,22))
    }
    case 13:{
      const turn=gate(7,12,70,86)
      return scene(road,frost,sunset,ramp(90.4,109.5),.16+.53*turn,.71-.45*turn,.17*turn,-1.16,ramp(5.6,8))
    }
    case 14:{
      const lift=gate(41,56,79,92)+gate(115,137.4,188,210)
      return scene(tide,sea,orchid,ramp(90,160),.14+.34*lift,.22+.64*lift,.09+.18*lift,-.37,gate(0,3,218,225))
    }
    case 22:{
      const r=gate(43,66,110,123)+gate(150,165,211,220)
      return scene(iris,pink,sunset,ramp(75,197),.22+.65*r,.26+.59*r,.13+.24*r,.37,1-ramp(236,254))
    }
    case 24:{ // Opposing runway lines meet behind the singer.
      const r=gate(83,109,136,151)+gate(166,196,225.6,243)
      return scene(road,silver,orchid,gate(101,137,166,211),.12+.74*r,.13+.7*r,.11+.34*r,.58,gate(44,79,241,255))
    }
    case 25:{
      // Follow the 12 s alternating band close-ups in venue.js.
      const hit=gate(15,18,35,40)+gate(57,61,69,78)+gate(105,111,134,144)+gate(148,151,161,166)
      return scene(band,silver,orchid,gate(55,79,116,143),.37+.47*hit,.38+.36*hit,.11,.95)
    }
    case 26:{
      const i=piano.findLastIndex(row=>row[0]<=s)
      const [start,palette,motion,a,b,c,d]=piano[Math.max(0,i)]
      const r=gate(a,b,c,d)
      const v=scene(motion,piano[Math.max(0,i-1)][1],palette,ramp(start,start+5),
        .17+.59*r,.13+.58*r,.13+.2*r,.34,gate(4,12,568,587))
      // Turn down the old pattern just before a song change, bring the
      // next one up gently. Keep the piano key light throughout.
      if(v)v.gain*=.18+.82*gate(start,start+3,(piano[i+1]?.[0]??596)-3,piano[i+1]?.[0]??596)
      return v
    }
    case 28:{
      const shoe=gate(170,187,269,283),meet=gate(629,645,729,743),wind=ramp(1018,1035)
      const song=shoe+meet+wind
      const rise=gate(224,243,268,277)+gate(663,683,722,735)+ramp(1047,1060)
      const gain=1-gate(167,170,170.1,173)-gate(280,282.9,283,286)
        -gate(626,629,629.1,632)-gate(740,742.9,743,746)-gate(1015,1018,1018.1,1021)
      return scene(song>0?(shoe?split:meet?orbit:wings):reply,pink,wind?mist:stars,song,
        .19+.16*song+.38*rise,.19+.47*rise,.24*song,.31,gain)
    }
    case 29:{
      const wind=1-ramp(46,61)
      return scene(wind?wings:reply,pink,mist,wind,.19+.54*wind,.19+.47*wind,.24*wind,.31,1-gate(58,60.9,61,64))
    }
    case 30:{
      const r=gate(65,91,131,147)+gate(177,193,270,284)
      const high=gate(228,248,269,281)
      return scene(keys,silver,moon,r,.19+.46*r+.28*high,.21+.49*r+.26*high,.11+.27*r,.42,gate(8,16,279,286))
    }
    case 32:{
      if(s<462||s>=906&&s<961)return null
      if(s<701)return scene(reply,silver,pink,ramp(499,540),.28,.24,0,.18,gate(462,472,694,701))
      if(s<906){
        const r=gate(747,774,813,824)+gate(839,850,880,900)
        return scene(orbit,pink,rose,r,.24+.61*r,.11+.74*r,.16+.18*r,.43,gate(701,728,892,906))
      }
      const r=gate(979,998,1038,1050)+ramp(1063,1078)
      return scene(iris,stars,moon,r,.4+.31*r,.29+.26*r,.17,.36,ramp(968,979))
    }
    case 33:{
      const r=1-ramp(0,21)+gate(33,46,74,84)+gate(86,92,102,110)
      return scene(iris,moon,frost,ramp(28,64),.3+.41*r,.23+.32*r,.14+.1*r,.36,1-ramp(107,119))
    }
    case 34:{
      // Keep the existing ocean, waterfall and aerial lettering readable.
      if(s<440)return null
      const stage=gate(442,458,508,526)+gate(576,589,618,627)
      return scene(orbit,frost,moon,ramp(483,535),.16+.76*stage,.18+.73*stage,.23*stage,.79,ramp(440,450))
    }
    case 35:{
      const call=gate(2,6.6,21,26)+gate(56,64,80,84)
      return scene(wings,moon,silver,ramp(49,75),.29+.65*call,.32+.66*call,.12+.26*call,.83,1-ramp(82,86))
    }
  }
}

// [first attack, effect, tint, strength]. Each is a single finite event.
// Beat times are in seconds on the individual recording, including any
// spoken introductions. Quiet cues are intentionally free of explosions.
export const effects={
  halo:[1,5.2], plume:[2,4.6], geyser:[3,3.5], cascade:[4,7.2],
  petals:[5,10.7], shell:[6,6.2], willow:[7,7.8], century:[8,9.8], spray:[9,5.3]
}
const gold=0xffa437,ice=0x8cdfff,pearl=0xffedde,red=0xff5841,
  blush=0xff8ec5,lilac=0xbe94ff,mint=0x6cffdb,blue=0x5b91ff
export const salvos={
  1:[[41.16,'halo',ice,.53],[102.9,'halo',lilac,.66],[132.98,'plume',ice,.42]],
  3:[[63.46,'geyser',gold,.58],[135.02,'plume',red,.6],[183,'geyser',pearl,.93],
    [208.12,'cascade',gold,.81],[226.66,'geyser',gold,1],[237.92,'shell',gold,.83,[1.56,1.98,2.4]]],
  5:[[60.54,'plume',ice,.48],[85.44,'halo',ice,.64],[120.76,'plume',blue,.56],
    [154.66,'spray',ice,.63],[195.1,'petals',pearl,.63]],
  6:[[54.12,'halo',red,.51],[96.96,'plume',red,.69],[124.94,'geyser',gold,.65],
    [161.24,'halo',red,.78],[204,'plume',gold,.73],[224.82,'petals',gold,.84],
    [272.22,'geyser',gold,.77],[341.38,'shell',ice,.94,[1.8,2.16,2.52]]],
  7:[[19.94,'plume',ice,.48],[113.7,'halo',lilac,.54],[146.28,'spray',pearl,.76],[176.78,'plume',ice,.54]],
  8:[[79.04,'halo',lilac,.59],[108.54,'plume',blush,.55],[148.74,'halo',blush,.68],
    [202.9,'plume',blush,.8],[233.64,'spray',ice,.71],[244.56,'spray',ice,.91],[259.08,'spray',pearl,1],[266.8,'geyser',ice,.71]],
  9:[[135.66,'halo',ice,.64],[173.16,'plume',blue,.71],[203.16,'spray',ice,1],[214.42,'spray',mint,.88],[221,'petals',ice,.51]],
  11:[[130.68,'halo',gold,.6],[213.08,'plume',red,.61],[261.2,'geyser',ice,.81],
    [296.7,'geyser',pearl,.75],[329.3,'shell',blue,.88,[1.56,1.98,2.4]],[347.9,'cascade',gold,.91],[355.3,'shell',gold,1,[1.6,2.34,3.04]]],
  13:[[24.04,'halo',blue,.58],[73.2,'plume',ice,.5],[99.9,'halo',pearl,.41]],
  14:[[53.3,'halo',mint,.58],[130.86,'spray',ice,.68],[184.28,'halo',lilac,.61],[214.48,'plume',ice,.56]],
  15:[[90.78,'plume',red,.72],[133.88,'geyser',red,.62],[201.66,'plume',red,.76],
    [222.78,'geyser',pearl,.83],[253.9,'plume',blue,.73],[263.35,'shell',red,.95,[1.45,2.12,2.82]],[282.8,'geyser',red,.91]],
  16:[[183.36,'halo',ice,.56],[211.18,'plume',pearl,.69],[265.6,'geyser',gold,.57],[273.55,'willow',gold,.82,[1.75,2.61,3.35]]],
  18:[[97.88,'plume',ice,.8],[126.78,'halo',blue,.68],[164.56,'spray',ice,.62],[179.04,'geyser',ice,.74],
    [232.06,'cascade',gold,.95],[257.18,'petals',gold,.86],[321.36,'halo',gold,.47]],
  19:[[64.28,'plume',gold,.48],[115.3,'halo',gold,.56],[159.26,'plume',gold,.64],
    [192.44,'geyser',red,.72],[213.92,'plume',red,.9],[237.6,'willow',gold,.92,[1.38,2.22,2.64]]],
  20:[[72.68,'halo',ice,.27],[137.02,'halo',blue,.26]],
  21:[[89.92,'halo',ice,.51],[169.06,'plume',ice,.43],[210.48,'halo',pearl,.62],
    [266.96,'spray',ice,.48],[296.18,'halo',ice,.93],[313.26,'halo',pearl,.8]],
  22:[[63.92,'halo',blush,.41],[117.2,'plume',pearl,.39],[164.28,'halo',blush,.53],[197.68,'petals',blush,.81]],
  23:[[73.62,'plume',lilac,.68],[122.9,'halo',blush,.72],[145.76,'petals',blush,.73],[192.9,'plume',blue,.57]],
  24:[[98.5,'halo',ice,.36],[144.94,'plume',lilac,.48],[195.94,'halo',pearl,.72],[218.58,'petals',blush,.6]],
  25:[[28.78,'plume',pearl,.38],[61.34,'geyser',gold,.54],[99.42,'halo',ice,.64],[150.74,'geyser',pearl,.72]],
  26:[[59.6,'halo',ice,.41],[110.16,'halo',lilac,.57],[198.2,'plume',lilac,.48],[266.74,'halo',pearl,.75],
    [336.96,'plume',ice,.41],[372.3,'halo',ice,.74],[421.2,'petals',pearl,.47],[524.44,'halo',pearl,.59],[550.32,'petals',ice,.53]],
  27:[[50.8,'geyser',gold,.6],[93,'cascade',gold,.71],[119.3,'plume',mint,.64],[159.18,'geyser',gold,.78],
    [166.5,'geyser',pearl,.87],[173.25,'cascade',gold,1],[183.11,'shell',gold,.96,[1.71,2.29,2.89]],[190.24,'geyser',gold,.9]],
  28:[[209.14,'halo',blush,.41],[243.48,'petals',blush,.45],[678.98,'halo',ice,.54],[701.42,'halo',pearl,.62],[720.4,'petals',pearl,.6],[1063.16,'halo',pearl,.48]],
  29:[[23.98,'petals',blush,.6]],
  30:[[88.88,'halo',pearl,.39],[116.52,'plume',ice,.42],[182.34,'halo',lilac,.64],
    [213.68,'plume',pearl,.56],[246.56,'petals',pearl,.66],[262.36,'halo',ice,.83]],
  32:[[735.48,'halo',blush,.39],[774.56,'plume',blush,.48],[813.04,'halo',pearl,.66],
    [850.96,'petals',blush,.62],[878.7,'halo',pearl,.77],[1021.92,'halo',lilac,.41],[1065.46,'plume',blue,.41]],
  33:[[41.5,'halo',ice,.51],[63.78,'plume',ice,.39],[90.62,'petals',pearl,.6],[105.7,'halo',ice,.41]],
  34:[[173.56,'halo',mint,.63],[232.68,'spray',mint,.81],[255.92,'geyser',ice,.7],
    [329.72,'spray',ice,.79],[344.6,'spray',mint,.92],[375.6,'shell',ice,.98,[1.34,2.08,2.82]],
    [464.02,'plume',lilac,.71],[489.42,'geyser',ice,.82],[505.52,'willow',ice,.98,[1.79,2.68,3.58]],
    [587.9,'cascade',pearl,1],[606.72,'shell',blue,1,[1.48,2.08,2.68]],[623.74,'geyser',pearl,.83]],
  35:[[6.62,'willow',lilac,.88,[1.68,2.1,2.52]],[22.9,'petals',pearl,.72],[44.54,'halo',ice,.62],
    [64.06,'shell',gold,1,[1.72,2.3,2.88]],[70.36,'century',gold,1],[81.08,'geyser',pearl,.88]]
}

// For aerial cues the optional fifth field gives the three burst times
// after launch. Sync to local attacks and the existing white-light cues.
export const gathering=2.6
export const finaleBreak=salvos[35].find(([,kind])=>kind==='century')[0]+gathering
export function salvoAt(id,s){
  const events=salvos[id]
  if(!events)return null
  for(let i=events.length-1;i>=0;i--){
    const [start,key,color,strength,bursts]=events[i]
    if(s<start-1e-7)continue
    const [type,duration]=effects[key],age=localTime(s-start)
    if(age<0)continue
    if(age>=duration)return null
    const end=limit((duration-age)/.55)
    // The initial ripple and its answer are on the same clock as the
    // shells. Never let the film, title or a seek restart a spent event.
    const wave=age-(bursts?.[0]??(key==='century'?gathering:0))
    let flash=0
    if(wave>=0){
      const power=bursts?.84:key==='halo'||key==='petals'?.21:key==='plume'?.45:.72
      flash=power*Math.exp(-wave*5.1)
      if(bursts)for(let j=1;j<3;j++)if(age>=bursts[j])flash+=.69*Math.exp(-(age-bursts[j])*5.1)
    }
    flash*=strength*end
    return {type,color,strength:strength*end,age,duration,flash,wave,bursts}
  }
  return null
}
