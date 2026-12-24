import {tower,towers} from './layout.js'
import {fade} from './show.js'
import {portraitDress} from './wardrobe.js'

// Fill the venue's box and light batches, including the parts between faces.
// All Y coordinates are measured from the field, not from the stage deck.
export function buildTowers({rail,box,face,edges,shadows}){
  const {width:w,height:h,base:bottom,gap}=tower
  const rows=13,pitch=h/rows
  const post=w/2-.15,top=bottom+h,web=gap-.32,plinth=.79
  const black=0x121318,steel=0x2d3037,brace=0x42444a
  for(const {at,faces,yaw} of towers){
    const beam=(ax,ay,az,bx,by,bz,d,c=steel)=>rail(at(ax,ay,az),at(bx,by,bz),d,c)
    const unit=(x,y,z,a,b,c,tint=black)=>box(...at(x,y,z),a,b,c,tint,yaw)
    const halfDepth=gap+.79
    // A soft contact shade runs across the boundary of the track and turf.
    box(...at(0,-.012,0),w+4.44,halfDepth*2+3.08,1,0xffffff,yaw,shadows,-Math.PI/2)
    unit(0,.112,0,w+1.13,.224,halfDepth*2,0x111215)
    unit(0,.449,0,w+.98,.45,halfDepth*2-.13,0x16171b)
    unit(0,.728,0,w+1.17,.108,halfDepth*2-.021,0x25262a)
    for(const d of [-1,1]){
      const x=(w/2+.54)*d
      unit(x,.445,0,.057,.496,halfDepth*2-.14,0x17181c)
      for(let i=-1;i<=1;i++){
        unit(x+.04*d,.47,i*1.48,.024,.113,.39,0x090a0c)
        unit(x+.058*d,.475,i*1.48,.035,.033,.255,steel)
      }
    }
    for(const {side:f,origin,angle} of faces){
      // Dark segmented skirt, recessed toe strip and a narrow service ledge.
      for(let i=-4;i<=4;i++){
        const bay=(w+.98)/9,x=i*bay
        unit(x,.451,(halfDepth-.031)*f,bay-.034,.44,.056,i%2?0x15161a:0x18191c)
        unit(x,.522,(halfDepth+.007)*f,.145,.051,.019,steel)
        unit(x,plinth-.02,(gap-.01)*f,bay-.071,.038,.39,0x2b2c30)
      }
      unit(0,.108,halfDepth*f,w+1.13,.07,.046,0x0b0b0f)
      unit(0,plinth-.04,f*(gap+.28),w+.91,.034,.53,0x222327)
      // Keep the angled outriggers under the bottom header, leaving every
      // last row of pixels clear, also when seen low from the opposite side.
      for(let j=-4;j<=4;j++){
        const x=j*post/4
        unit(x,plinth+.079,web*f,.42,.15,.44,steel)
        for(const side of [-1,1])unit(x+.148*side,plinth+.174,web*f,.046,.043,.054,brace)
        beam(x,plinth,web*f,x,top,web*f,.144,steel)
        const footZ=(gap+.56)*f
        unit(x,plinth+.038,footZ,.29,.075,.28,brace)
        beam(x,plinth+.071,footZ,x,bottom-.14,web*f,.094)
        if(j!==4){
          const end=x+post/4
          beam(x,plinth+.15,web*f,end,bottom-.14,web*f,.072,brace)
          beam(end,plinth+.15,web*f,x,bottom-.14,web*f,.072)
        }
      }
      const z=gap*f
      face(origin,angle,f)
      unit(0,bottom+h/2,z-.12*f,w+.02,h+.039,.19)
      unit(0,bottom-.055,z-.165*f,w+.19,.106,.28,steel)
      unit(0,top+.045,z-.16*f,w+.19,.089,.28,steel)
      for(let row=0;row<=rows;row++){
        const y=bottom+pitch*row
        unit(0,y,web*f,w,.095,.15,steel)
        for(const d of [-1,1]){
          const end=post*d
          unit(end,y,web*f,.26,.23,.22,brace)
          if(row===rows)continue
          const diagonal=end+.042*d*f
          beam(diagonal,y,web*f,diagonal,y+pitch,-web*f,.074,brace)
          // Back of the modules, suspension lugs, side returns and dark
          // clamp housings visible beside the two luminous rails.
          unit((w/2+.042)*d,y+pitch/2,z-.074*f,.084,pitch-.016,.18,0x18191c)
          unit((w/2+.086)*d,y+.3,z-.205*f,.134,.154,.212,black)
          unit((w/2+.11)*d,y+.3,z-.288*f,.149,.084,.063,steel)
        }
      }
      for(const d of [-1,1]){
        // A slim, front-emitting rail in a dark channel. The opposite
        // strip cannot leak through the open truss at grazing angles.
        const end=(w/2+.064)*d
        unit(end,bottom+h/2,z+f*.019,.124,h,.063,0x0b0c0e)
        box(...at(end,bottom+h/2,z+f*.052),.078,h-.056,1,0xffffff,angle,edges)
        // The cable pairs terminate in the plinth and are tied back to
        // every second bay of the tower, just inside the cross bracing.
        const bundle=(post-.215)*d
        unit(bundle,plinth+.082,.44*f,.33,.164,.25,black)
        for(let row=0;row<rows;row+=2){
          const y=bottom+pitch*row
          unit(bundle,y,.44*f,.27,.106,.19,0x28292d)
          unit((post-.11)*d,y,.44*f,.245,.065,.08,steel)
        }
        for(const offset of [0,.13]){
          const x=(post-.15-offset)*d
          beam(x,plinth+.11,.44*f,x,top,.44*f,.061,0x101014)
          beam(x,top,.44*f,x,top,web*f,.061,0x101014)
        }
      }
    }
    for(const d of [-1,1]){
      const x=post*d
      unit(x,plinth+.079,0,.34,.15,.36,steel)
      beam(x,plinth,0,x,top,0,.106)
      for(let row=0;row<rows;row++){
        unit(x,bottom+pitch*(row+.5),0,.204,.16,.19,steel)
        unit(x+d*.109,bottom+pitch*(row+.5),0,.036,.068,.068,0x63656a)
      }
      for(let r=0;r<=rows;r++)beam(x,bottom+pitch*r,-web,x,bottom+pitch*r,web,.12)
      for(const n of [-1,1]){
        beam(x-.19*d,plinth,web*n,x-.19*d,top,web*n,.091,steel)
        for(let row=0;row<rows;row++){
          const y=bottom+pitch*row
          beam(x-.19*d,y,web*n,x-.19*d,y+pitch*.5,0,.046,steel)
        }
      }
    }
    for(let i=-4;i<4;i++){
      const x=i*post/4,b=x+post/4
      beam(x,top,-web,x,top,web,.14)
      beam(x,top,-web,b,top,web,.079)
      beam(x,top,web,b,top,-web,.079)
    }
  }
}

// The portrait programme is keyed to the local recording. No dependence
// on the flip angle, scrim opacity, camera changes or the main video mix.
export function portraitCue(q){
  const {part:{id,duration},s,houseUp,flare}=q
  const window=(a,b,c,d)=>fade(a,b,s)*(1-fade(c,d,s))
  let edge=0,red=0,text='',ink=0
  if(q.yiwai){
    const {white,rail,chase}=q.yiwai
    const glow=1-fade(285.5,287.03,s)
    return {edge:rail*(.72+.43*chase+.52*white),red,ink,text,blackout:glow,feed:glow,performer:glow}
  }
  if(q.luo){
    const {border,glow}=q.luo
    return {edge:border*.42,red:1,ink:glow,text:'洛城',blackout:glow,feed:glow,performer:glow}
  }
  if(q.effect?.athena){
    const e=q.effect
    const caption=window(91.58,92.12,95.86,96.32)+window(184.15,184.53,188.5,188.87)+window(217.84,218.2,223.6,224.01)
    const feed=e.live*(1-window(40.7,41.2,56.91,58.24))*(1-window(205.9,206.41,209.84,210.37))*
      (1-window(236.31,236.84,257.97,258.47))
    return {edge:e.rim*.63+.57*e.white,red:e.red,ink:caption,text:caption?'雅典娜':'',
      blackout:e.live,performer:feed,feed}
  }
  if(id===0){
    edge=(1-flare)*(1-fade(192,205,s))
    if(s>=11&&s<86){
      // Short-end view, 01:01. Only a few captions are legible in the
      // available shots. The other cards identify the show and venue.
      const line=s<39?['万兽之王',11,39]:s<56?['赣州站|第 100 场',39,56]:
        s<66?['情到深处',56,66]:['万兽之王|EVOLUTION',66,86]
      text=line[0]
      ink=window(line[1],line[1]+.85,line[2]-.75,line[2])
    }
    if(s>=86&&s<99.9){
      const title=s>=95.7
      text=title?'万兽之王':'赣州站|第 100 场'
      ink=title?window(95.7,96.55,99.31,99.9):window(86,87,94.75,95.7)
    }
  }
  if(id===2)red=edge=window(38,46,88,96)
    if(id===12&&q.effect?.cage){
      const c=q.effect
      const blackout=window(18,20.25,282.87,283.32)*(1-c.dark)
      const feed=window(24.5,26.2,242.84,244.7)+window(249.47,250.22,279.8,281.81)
      return {edge:c.rim*.66,red:c.red,ink,text,blackout,performer:feed,feed:feed*blackout}
    }
  if(q.diamond){
    // Vertical type is baked into the portrait feed after the camera cut.
    // The short hook is visible in the Ganzhou long-side shot at 02:35.
    const {blackout,rim}=q.diamond
    if(s>=154.4&&s<161.1){
      text='满地粉钻'
      ink=window(154.4,154.57,160.9,161.1)
    }
    return {edge:rim*blackout,red:1,ink,text,blackout,feed:blackout,performer:blackout}
  }
  const blackout=id===35?1-houseUp:1-fade(duration-3,duration-.4,s)
  if(portraitDress(q))return {edge:edge*blackout,red,ink,text,blackout,feed:blackout,performer:blackout}
  // One relay camera can serve all eight screens. When there is no
  // visible subject the portrait canvas carries the programme instead.
  const prop=[2,6,10,11,14,32,33,34].includes(id)
  const instrument=q.spot||q.scene==='snow'
  const feed=id===9?fade(.04,.88,q.panelMoment):
    prop?(1-q.opening)*(id===6?1-q.panelMoment:1):
    instrument?1:0
  return {edge:edge*blackout,red,ink,text,blackout,feed,performer:0}
}
