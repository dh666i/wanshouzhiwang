import {duneChange,duneEnd} from './dune-cue.js'
// Preserve the original show timing. The look is refined per number below.
const trackLooks=[
  null,null,'noir','noir','noir','noir','noir',null,'tide','tide',
  'brass','red','red',null,null,'alloy','alloy','prism','prism','prism',
  null,'frost','frost','noir','noir',null,'tux','brass','tux','tux',
  'tux','tux','brass','brass','brass',null
]
export function fitting(q){
  const id=q.part.id,t=q.s
  if(q.preview||q.recap>.1||q.houseUp>.5)return null
  if(q.effect?.athena)return q.effect.live>.002?'brass':null
  if(q.luo)return t>=16.23&&t<284?'ink':null
  if(q.diamond)return q.diamond.blackout>.01?'prism':null
  if(id===35)return t<20.9?'brass':null
  if(id===19&&t>=duneEnd)return null
  if(id===26&& (t<6||t>=q.part.duration-7))return null
  if(id===28&&t<6)return null
  if(id===30&&t>=q.part.duration-7)return null
  if(![29,33].includes(id)&&t<(id===2?41:4))return null
  if(![28,32,34].includes(id)&&t>=q.part.duration-2)return null
  return trackLooks[id]||null
}

export function portraitDress(q){
  const id=q.part.id
  if(q.luo||q.diamond||!fitting(q)||id===26||(id===9&&q.panelMoment>.04)||
    (id===8&&q.s>=209)||id===6&&q.panelMoment>.1)return false
  if([6,11,32,33,34].includes(id)&&Math.floor(q.s/14)%3===1)return false
  return true
}

// Garment groups are separate in the .blend so the cuffs, hem, harness
// and hard-shell pieces can be fitted without replacing the whole body.
const black={coat:0x161627,satin:0x202032,trim:0xb1b3b9,trouser:0x151522,boot:0x201c23}
const silver={trouser:0x98704a,boot:0x81553e,leather:0x493328,trim:0xbbb9bc}
const gold={coat:0x783822,satin:0x663524,trim:0xe4bd80,trouser:0x503229,boot:0x543927}
const white={coat:0xdcdce5,satin:0xefecef,trouser:0xe2e0dc,trim:0xbfc2d1,boot:0xaaa1a5}
const pink={hair:0xe15788,filament:0xffb1be,roots:0x321527}
const pale={hair:0xf0e9df,filament:0xfffcf7,roots:0x6b6166}
const green={...black,coat:0x104633,satin:0x096449,trouser:0x153c30,cloth:0x09251e,
  trim:0x74a38a,thread:0x205443,stone:0x74b79b}
const look=(name,parts,colors,hair='sweep',spark=.15)=>{
  const layers=['base',hair,...parts.split(' ')]
  if(!layers.includes('sash'))layers.push('belt')
  if(!layers.includes('regalia'))layers.push('radio')
  return {name,layers,colors,spark}
}
const court=look('绯红钉珠','tailor suit long fur dot cuff sash',{...black,...pink,coat:0x260f19,satin:0xb1192c,trim:0xd4cbd3,
  cloth:0xe2dee3,stone:0xe0dce2,oxide:0xe8dedd,wool:0x221d21,scarlet:0x821726,gold:0xa9a4ad,leather:0x201c21})
const fox=look('黑红肩饰','tailor suit fur dot sash tailcoat pearls',{...black,...pink,coat:0x591429,
  cloth:0x1c1425,satin:0xb51a35,wool:0x211826,stone:0xe6d6d0,trim:0xccc3be,scarlet:0x871932},'sweep',.42)
const brocade=look('墨蓝金线','tailor high sash beads pearls',{...black,...pink,scarlet:0xd6c8ae,
  ivory:0x282533,trim:0xb38859,satin:0x1c2027,stone:0x879bb7},'sweep',.66)
const parade=look('玄黑肩绣','tailor high sash regalia',{...black,...pink,coat:0x11121b,satin:0x171925,scarlet:0xe0ded1,
  inlay:0x3a393f,trim:0xc39a55,ivory:0x63162a,steel:0x9dbed1,jet:0x14202c,graphite:0x344757,leather:0x181825,
  boot:0x14121a,trouser:0x151721})
const singlet=look('黑背心白腰封','knit sash',{...black,...pink,cloth:0x10101b,scarlet:0xebe7df,trim:0xaaaab4})
const bound=look('黑衣束带','knit sash chainbelt',{...singlet.colors,ivory:0xe3e4e6})
const metal={...silver,...pink,cloth:0xe1dfdf}
const prism=look('银甲工装','knit cuirass silver cargo',metal,'gust')
const crystal=look('青焰银甲','knit cuirass silver cargo',{...metal,cloth:0x2b2127,trim:0x75e3eb,
  trouser:0x755037,oxide:0x294252,edge:0xcdfcff},'gust')
const silk=look('黑白马甲','tailor suit tie vest',{...black,...pink,coat:0xe7e5e7,trim:0x575052,satin:0x1d1927})
const orange=look('橙帽黑马甲','tailor suit tie vest orange',{...silk.colors,scarlet:0xf2771e,
  inlay:0xc33e08,velvet:0x11111b,wool:0x89af42},'gust')
const jade=look('翡翠双排扣','tailor suit dot pearls',{...green,...pink},'sweep',.78)
const waistcoat=look('祖母绿背心','knit vest pendant',{...green,...pink,velvet:0x174d38,cloth:0x0b281d},'sweep',.48)
const finale=look('金橄榄披肩','tailor suit plume pendant dot',{...black,...pink,coat:0x827636,satin:0xa19240,
  cloth:0x222624,trim:0xe4ca76,stone:0xfbda84,thread:0xf0e2b0},'sweep',.79)
const leap=look('橄榄金无袖','knit pendant straps',{...black,...pink,cloth:0x736b30,ivory:0x94833f,
  trim:0xc6b961,stone:0xeace74},'gust',.68)
const robe=look('墨色交领','tailor high long cross',{...black,coat:0x211a26,inlay:0x8f263b,
  trim:0x6e6271,leather:0x16141d,hair:0x59474a,filament:0xac9898,roots:0x2b2227},'gust')
const whiteHarness=look('白色分片护臂','knit straps panel visor',{...white,hair:0xe4ca9f,filament:0xffefc6,
  roots:0x35262a,jet:0x080812,leather:0x181619},'crest')
const velvet=look('夜色碎钻','tailor suit dot',{...black,...pale,cloth:0x161320,trim:0x56525b,stone:0x948897},'sweep',1)
const travel=look('暗金兽纹','tailor suit fur high tailcoat',{...gold,...pale},'gust')
const shirt=look('白衬衣束带','tailor suit sash chainbelt',{...black,...pale,coat:0xeee9e6,satin:0xf4efeb,
  trim:0xc4bebe,scarlet:0xc60c35,trouser:0x171724},'gust')
const cloud=look('白领银绣','tailor suit beads ruff cuff',{...black,...pale,trim:0xc9cbc3,coat:0x171622,
  ivory:0xeeeae2},'locks',.37)
const alternate={
  2:travel,6:travel,8:cloud,9:cloud,
  // Keep the carriage's lectern, microphone fork and baton rig attached.
  10:look('白领红腰封','tailor suit sash regalia ruff',{...parade.colors,...pale,scarlet:0xbb1633,
    satin:0xeae7df,trim:0xdbbd90,cloth:0xefece9},'locks'),
  11:look('燕尾红腰封','tailor suit sash ruff tailcoat',{...black,...pale,satin:0xe4e1dc,trim:0xe5d3b8},'gust'),
  12:shirt,
  15:look('铠甲银灰','knit cuirass silver cargo',{...metal,...pale,trouser:0x876143},'gust'),
  16:look('铠甲浅金','knit cuirass silver cargo',{...metal,...pale,trouser:0xa37548},'gust'),
  17:look('银甲浅发','knit cuirass silver cargo',{...metal,...pale},'gust'),
  18:look('银甲暖砂','knit cuirass silver cargo',{...metal,...pale,boot:0x754d31},'gust'),
  19:look('风沙披巾','knit veil silver',{...gold,...pale,cloth:0x94835a,trouser:0xb09054,thread:0xc6ae74},'gust'),
  21:look('粉晶礼服','tailor suit brocade cuff pearls ruff rose',{...black,coat:0xc87591,trouser:0xbc7187,
    hair:0xcfc9d6,roots:0x625866,filament:0xfff6f5,boot:0xc88391,satin:0xe79db2,trim:0xffd8c1,champagne:0xdfbbaa,
    stone:0xffccdc},'parted',.85),
  22:look('银丝流苏','tailor suit plume dot tailcoat',{...black,...pale,trim:0xe9e9f4,cloth:0x251e32,
    satin:0x73707f},'gust',.93),
  24:look('墨银羽饰','tailor suit beads plume tailcoat',{...black,...pale,cloth:0x412a31,trim:0xc6bbc4},'sweep',.68),
  26:look('冰晶琴装','tailor suit frost brocade',{...white,...pale},'gust',.55),
  30:look('白色星点','tailor suit dot cuff',{...white,...pale},'locks',.88),
  31:velvet,32:whiteHarness,33:whiteHarness,34:whiteHarness
}
const wide={
  2:court,3:fox,4:fox,5:fox,6:fox,8:brocade,9:brocade,10:parade,11:brocade,12:bound,
  15:prism,16:prism,17:prism,18:prism,19:look('黄沙长衫','knit veil silver',{...gold,...pink,
    cloth:0xa8975e,trouser:0xb89b64},'gust'),
  21:look('黑色雪绒','tailor suit tie dot pearls',{...black,...pink,trim:0x464451},'sweep',.51),
  22:look('黑色礼服','tailor suit tie tailcoat',{...black,...pink},'sweep',.32),
  23:silk,24:silk,26:jade,27:look('黑衣金链','tailor suit pendant',{...black,cloth:0x1e1b20,hair:0x302a32,
    roots:0x1f1518,filament:0x58494a,trim:0xffce76},'sweep',.26),
  28:jade,29:jade,30:jade,31:waistcoat,32:finale,33:finale,34:finale,37:robe
}
const interlude=look('深灰长外套','tailor high long cross',{...black,trim:0x696a6f,leather:0x271f24,
  hair:0x9c8681,filament:0xc9beb1,roots:0x31242a},'gust')
// Source is selected by the screen library from the edit list before decoding.
// This is independent of frame rate and the previously displayed frame.
export function outfitFor(key,id,s=0,close=false){
  if(key==='ink')return robe
  // The costume comes off in the red backlight at 02:39 in 12-venue.
  if(id===11&&s>=159.36)return singlet
  if(id===19&&s>=duneChange(close))return crystal
  if(close&&id===32&&s<1010.84)return interlude
  if(close&&alternate[id])return alternate[id]
  if(id===24&&s>=73.87&&s<244.68)return orange
  if(id===34&&s>=108||id===35)return leap
  return wide[id]
}
