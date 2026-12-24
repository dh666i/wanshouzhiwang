import * as T from './lib/three.module.min.js'
import {screenPose} from './screen-pose.js'
import {snowTime} from './weather-cues.js'
import {railPose,travelAt} from './athena.js'

export function lightUniforms(values){
  for(const k of ['showBeat','showMix','showDrive','showSong','seatRun','seatClock','beastPower',
    'magicSky','showWalls','showSubject','showCart','showDeck'])values[k]=new T.Vector4()
  values.showTint=new T.Color()
  values.fxOffset=0
}

// Only light envelopes. Never smooth positions, programme clocks, selectors,
// trigger ages or screen transport. No extra colour or depth history buffers.
const peaks={
  bank:'yz',scoreMix:'y',volley:'w',liveCue:'w',pinkLight:'y',pinkDance:'x',
  pinkAir:'w',yiLight:'y',yiTime:'z',yiSweep:'xyz',openDrum:'xyz',openBeat:'y',
  cageBeat:'yz',cageState:'w',cageRhythm:'xy',athenaBeat:'yz',luoLight:'x',twCue:'z',twLight:'y',
  houseRun:'w',score:'z'
}
export function lightControl(u){
  const channels=Object.entries(peaks).flatMap(([name,keys])=>[...keys].map(k=>[name,k]))
  const history=new Float32Array(channels.length+4)
  let prev=-1,last=-1,prevMode=-1
  return (p,q,snap,subject,ambient,key,spot,pointing)=>{
    const {id}=q.part
    const zoom=q.zoomHeld?0:p.drive
    const auto=p.drive*(1-p.solo*.53)
    u.showTint.value.setHex(p.tint)
    u.showBeat.value.set(p.kick,p.snare,p.high,p.bass)
    u.showMix.value.set(p.prep,p.release,p.peak,+p.soft)
    u.showDrive.value.set(auto,p.voice,p.piano,p.side%2)
    u.showSong.value.set(p.solo,p.cut,p.glow,p.join)
    u.seatRun.value.set(p.pattern,p.elapsed,Math.min(100,p.age),q.houseHeld?0:p.glow)
    u.seatClock.value.set(.86*p.elapsed,p.progress,p.bass,p.strength)
    u.beastPower.value.fromArray(p.beasts)
    u.magicSky.value.set(p.galaxy,p.dome,p.prism,p.elapsed)
    u.fxOffset.value=p.offset
    if(id===21&&q.air&&p.offset&&q.s<300)u.air.value.y=snowTime(q.s+p.offset)
    const {bottom,extent,top,tilt}=screenPose(q)
    u.showWalls.value.set(bottom,extent*.5,top,tilt)
    const centre=subject?.target
    if(centre&&subject.body?.visible)u.showSubject.value.set(centre.x,centre.y,centre.z,1)
    else u.showSubject.value.set(0,0,0,0)
    u.showDeck.value.set(q.washHeld?0:p.drive,zoom,q.spotHeld||pointing?0:p.drive,p.drive)
    if(q.effect?.athena){
      const car=q.effect.car,back=railPose(travelAt(Math.max(0,q.s-8)))
      u.showCart.value.set(car.x,car.z,back.x,back.z)
    }else u.showCart.value.set(0,0,0,0)
    // Preserve rests, operator overrides and the final house-light handoff.
    const pull=1-.48*p.prep-.96*p.cut
    const bass=p.kick*auto
    u.level.value*=pull*(1+.1*bass+.085*p.release)
    if(!q.houseHeld)u.house.value*=pull*(1+.19*p.release+.18*p.glow*p.bass)
    if(!q.washHeld)u.wash.value*=pull*(1+.12*bass)
    if(!p.film){
      u.trims.color.multiplyScalar(pull)
      u.sides.color.multiplyScalar(pull)
      if(p.release>0){
        const dye=u.showTint.value
        for(const c of ['r','g','b']){
          u.sides.color[c]+=.82*dye[c]*p.release
          u.trims.color[c]+=.29*dye[c]*p.release
        }
      }
      ambient.intensity*=pull
      key.intensity*=1-.18*p.prep-.94*p.cut
    }
    if(!q.spotHeld&&!pointing){
      spot.intensity=(spot.intensity+auto*(8*p.piano+3*p.voice)+p.solo*9*p.strength)*(1-p.cut)
    }
    if(!p.soft){prev=-1;return}
    const dt=q.s-last
    const reset=prev!==id||prevMode!==p.mode||snap||dt<0||dt>.27
    prev=id;last=q.s;prevMode=p.mode
    const k=reset?1:1-Math.exp(-dt*5.5)
    function damp(i,value){
      return history[i]+=(value-history[i])*k
    }
    let i=0
    for(const [name,c] of channels){
      const v=u[name].value
      v[c]=damp(i++,v[c]*.44)
    }
    const dark=1-Math.max(q.effect?.black??0,q.effect?.dark??0,q.effect?.hush??0,q.diamond?.dip??0)
    const fader=(v,j)=>dark<.19?(history[j]=v):damp(j,v)
    u.level.value=fader(u.level.value*.89,i++)
    if(q.houseHeld)history[i]=u.house.value
    else u.house.value=fader(u.house.value,i)
    ambient.intensity=fader(ambient.intensity,++i)
    key.intensity=fader(key.intensity,++i)
  }
}
