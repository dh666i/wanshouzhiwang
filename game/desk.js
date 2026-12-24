import {sample,fade,clamp} from './show.js'

// Keep equipment motion separate from the show clock so the operator can
// rehearse a cue while the programmed motion is paused.
const names=['lift','flip','spotlight','power']
const durations=[6.5,5,3.8,5.2]
const rise=[1.45,1.07,.58,.78]
export const faders=[
  ['lift','中台升降'],['spin','道具转角'],['wash','地屏亮度'],['fly','悬屏高度'],
  ['platform','吊台高度'],['flip','翻转屏'],['spotlight','追光'],['power','看台灯'],['beamZoom','光束角']
]
export class Desk {
  constructor(){this.clear()}
  clear(){this.pattern=0;this.active=Array(4).fill(null);this.locks={}}
  lock(name,value,from){
    const channel=this.locks[name]??={current:from}
    channel.target=clamp(value)
    const i=names.indexOf(name)
    if(i>=0)this.active[i]=null
  }
  release(name){
    if(name)delete this.locks[name]
    else{this.locks={};this.pattern=0}
  }
  press(i,q){
    const from=q[names[i]]
    this.release(names[i])
    const to=i>=2?1:this.active[i]?1-this.active[i].to:Number(from<.5)
    this.active[i]={from,to,elapsed:0,strength:q.boost[i]}
    return to
  }
  frame(t,delta,beat=0,readFrame=sample){
    const boost=[0,0,0,0]
    this.active.forEach((m,i)=>{
      if(!m)return
      m.elapsed+=delta
      if(m.elapsed>=durations[i]){this.active[i]=null;return}
      m.go=fade(0,rise[i],m.elapsed)
      m.hold=1-fade(durations[i]-rise[i],durations[i],m.elapsed)
      boost[i]=(m.strength*(1-m.go)+m.go)*m.hold
    })
    const q=readFrame(t,[0,0,boost[2],boost[3]],beat)
    q.boost=boost
    q.pattern=this.pattern
    q.liftHeld=!!(this.active[0]||this.locks.lift)
    q.spinHeld=!!this.locks.spin
    q.zoomHeld=!!this.locks.beamZoom
    q.washHeld=!!this.locks.wash
    q.houseHeld=!!(this.locks.power||this.active[3])
    q.spotHeld=!!(this.locks.spotlight||this.active[2])
    for(let i=0;i<2;i++){
      const m=this.active[i]
      if(!m)continue
      const mix=(v,from,to)=>v*(1-m.hold)+(from+(to-from)*m.go)*m.hold
      q[names[i]]=mix(q[names[i]],m.from,m.to)
    }
    // Absolute motor positions are sampled before any manual overrides.
    q.wash=q.yiwai?.wash??q.diamond?.wash??q.effect?.wash??clamp(.43+.32*q.energy+.12*beat)*(1-.94*q.recap)
    if(q.arrangement)q.wash+=(q.arrangement.wash-q.wash)*q.arrangement.gain
    q.spin=q.effect?.cage ? .5 : .5+(q.spot?.082:.026)*Math.sin(.114*q.phase)
    if(q.luo){
      q.fly=q.luo.fly
      q.platform=1
      q.wash=q.luo.wash
      q.spin=.5
    }
    for(const [field,channel] of Object.entries(this.locks)){
      channel.current+=(channel.target-channel.current)*(1-Math.exp(-6*delta))
      q[field]=channel.current
    }
    return q
  }
}
