import {sections} from './audio-sections.js'

// One row for every part in show.js. The base art index selects the existing
// scenic backdrop. The remaining columns specify the shape of the cutaways,
// how much of the set to show, and the sequence of automatic light patterns
// for this music. These are artistic choices, not the touring desk's cues.
export const programme=[
  //              base   motif       strength  motor order
  /* 狐狸        */ [0,'masonry',       .21,'00124'],
  /* 转场 01     */ [1,'iris',          .80,'4032'],
  /* 野心        */ [1,'bars',          .42,'24231'],
  /* 金斧子银斧子 */ [2,'facets',        .74,'2143'],
  /* 互动        */ [6,'warmDust',      .78,'030'],
  /* 丑八怪      */ [1,'silk',          .43,'3040'],
  /* 动物世界    */ [3,'forest',        .40,'11024'],
  /* 转场 02     */ [1,'surge',         .77,'4302'],
  /* 怪咖        */ [1,'helix',         .32,'0243'],
  /* 渡          */ [4,'deep',          .48,'40413'],
  /* 我的雅典娜  */ [2,'solar',         .62,'1342'],
  /* 凤毛麟角    */ [2,'feathers',      .84,'12031'],
  /* 背过手      */ [4,'wake',          .78,'3401'],
  /* 转场 03     */ [1,'tunnel',        .82,'2430'],
  /* 转场 04     */ [3,'forest',        .79,'1403'],
  /* 造物        */ [1,'matrix',        .94,'0421'],
  /* 念          */ [4,'masks',         .92,'2431'],
  /* 粉钻        */ [5,'recorded',        0,'0'],
  /* 违背的青春  */ [1,'fire',          .97,'2341'],
  /* 骆驼        */ [4,'dunes',         .77,'30341'],
  /* 转场 05     */ [4,'frost',         .65,'4310'],
  /* 认真的雪    */ [7,'frost',         .44,'0143'],
  /* 其实        */ [4,'lagoon',        .79,'0310'],
  /* 媚人        */ [1,'silk',          .71,'2304'],
  /* 在那天回不去的路上 */ [4,'road',   .86,'4031'],
  /* 乐队介绍    */ [2,'strings',       .66,'1214'],
  /* 钢琴串烧    */ [6,'lake',          .46,'0314'],
  /* 淘金热      */ [2,'gold',          .82,'2141'],
  /* 点歌        */ [6,'warmDust',      .73,'01034'],
  /* 像风一样    */ [6,'wind',          .81,'4304'],
  /* 绅士        */ [6,'strings',       .73,'0130'],
  /* 意外        */ [1,'shutters',      .52,'1224'],
  /* 天外来物等  */ [7,'orbit',         .71,'40312'],
  /* 演员        */ [7,'iris',          .72,'0301'],
  /* 跃          */ [2,'solar',         .76,'14213'],
  /* 谢幕        */ [2,'farewell',      .65,'1430']
]

const motifs=[...new Set(programme.map(row=>row[1]))]
export const motifDefines=motifs.map((name,i)=>'#define ART_'+name+' '+i+'.0').join('\n')
const indices=programme.map(row=>motifs.indexOf(row[1]))
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)

// Resolve by absolute segment time, including when seeking or playing muted.
// A section has one accent followed by a slow transition into the next mood.
export function programmeAt(id,s){
  const [art,,mix,order]=programme[id],list=sections[id]
  let lo=0,hi=list.length
  while(lo+1<hi){
    const mid=(lo+hi)>>1
    if(list[mid][0]<=s*10)lo=mid
    else hi=mid
  }
  const prev=list[Math.max(0,lo-1)],current=list[lo]
  const age=Math.max(0,s-current[0]/10),blend=ease(age/2.4)
  const energy=(prev[1]+(current[1]-prev[1])*blend)/100
  const tone=(prev[2]+(current[2]-prev[2])*blend)/50
  const hit=lo===0?0:Math.exp(-age*1.48)*Math.min(1,.2+Math.abs(current[1]-prev[1])*.021)
  return {art,motif:indices[id],mix,energy,tone,hit,beams:Number(order[lo%order.length]),
    previous:Number(order[Math.max(0,lo-1)%order.length]),travel:ease(age/1.65),age}
}
