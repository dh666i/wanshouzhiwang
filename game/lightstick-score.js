import {weather} from './weather-cues.js'
import {seatResponse} from './stand-patterns.js'

const limit=x=>Math.min(1,Math.max(0,x))
function smooth(a,b,t){
  const k=limit((t-a)/(b-a))
  return k*k*(3-2*k)
}

// Same world coordinates and two crests as localEcho in house-cues.js.
// A physical stick represents the middle of the chosen area, not the camera.
export function sector(view){
  const [,theta,radius,y]=view,x=radius*Math.sin(theta),z=radius*Math.cos(theta)
  const nx=x/104,nz=z/75
  const tier=smooth(.4,31,y),radial=limit((Math.hypot(nx,nz)-.36)*.92)
  const zone=Math.abs(x)>.96*Math.abs(z)
    ?x>0?[.022,.12,1]:[1,.38,.015]
    :z>0?[1,.018,.008]:[.011,.96,.071]
  return {nx,tier,radial,progress:.6*radial+.4*tier,angle:Math.atan2(nx,nz),zone}
}
export function echo(area,run){
  if(run.w<=.001)return 0
  const {nx,tier,radial,progress:p}=area,a=area.angle*run.z
  let delay=1.71*p
  switch(run.y%10){
    case 1:delay=.92+.85*nx*run.z+.49*tier;break
    case 2:delay=1.86*(1-p);break
    case 3:delay=1.33*(1-tier)+.61*(1-radial)+.18*Math.sin(a*3);break
    case 4:delay=Math.acos(Math.cos(a-.5))*.61+.33*p;break
    case 5:delay=1.39*Math.abs(nx)+.46*(1-tier);break
    case 6:delay=1.53*p+.47+.36*Math.sin(3*a+p*4.3);break
    case 7:delay=.98*p+.83*Math.abs(Math.sin(4*a));break
    case 8:delay=.73+1.48*p+.2*Math.abs(Math.sin(4*a));break
  }
  const t=run.x-Math.max(0,delay)-.5*.113
  return (smooth(0,.16,t)*(1-smooth(.19,.81,t))+.38*smooth(.67,.96,t)*(1-smooth(.99,1.49,t)))
    *run.w*(1-smooth(3.32,3.96,run.x))
}

// Read the finished lighting uniforms without touching the renderer or
// reading back the GPU. All colour mixes below are in linear light.
export function stickColour(q,u,area){
  const house=u.house.value
  if(!(house>.002)||q.houseUp>=1||q.preview)return [0,0,0]
  const e=q.effect,d=q.diamond,yi=q.yiwai,city=q.luo,air=q.air
  let {r,g,b}=u.tone1.value
  const mix=(x,y,z,f)=>{
    const w=limit(f)
    r+=(x-r)*w;g+=(y-g)*w;b+=(z-b)*w
  }
  const tint=(c,w)=>mix(c.r,c.g,c.b,w)
  const wave=echo(area,u.houseRun.value),score=u.scoreMix.value
  const seats=u.houseSeats.value
  tint(u.bowlTint.value,.42)
  mix(seats.x,seats.y,seats.z,.52*seats.w*u.houseFocus.value.z)
  tint(u.scoreHigh.value,score.x*(.12+.37*score.y))
  const volley=u.volley.value.w
  let peak=Math.max(volley,.65*(e?.white??0)),beat=Math.max(score.y,q.attack||0,e?.pulse??0)
  if(d){
    mix(1,.035,.24,.74+.2*d.chorus)
    mix(.04,.28,1,Math.max(d.cool,.65*(d.prelude?.cold??0)))
    mix(1,.58,.9,Math.max(d.flash,.72*d.fan,.61*(d.prelude?.white??0)))
    peak=Math.max(peak,d.flash,.8*d.fan)
    beat=Math.max(beat,d.pulse)
  }else if(e?.cage){
    mix(1,.008,.012,.95*e.red)
    const steel=Math.max(e.impact,e.white,.78*e.stick)
    mix(.79,.91,1,steel)
    peak=Math.max(peak,steel,.75*e.drum)
  }else if(yi){
    mix(.36,.06,1,.68*yi.violet)
    mix(1,.46,.11,yi.end)
    mix(.95,.86,1,yi.white)
    peak=Math.max(peak,yi.white)
    beat=Math.max(beat,yi.pulse)
  }else if(e?.tianwai){
    mix(1,.44,.045,e.gold)
    mix(.86,.94,1,e.white)
    peak=Math.max(peak,e.white,e.gold)
  }else if(e?.overture){
    mix(1,.45,.06,e.gold);mix(.85,.94,1,e.white)
    beat=Math.max(beat,e.bass,e.crack)
  }else if(city){
    mix(1,.012,.004,.9);mix(1,.4,.025,Math.max(city.gold,.48*city.rain))
    mix(1,.88,.7,city.white)
    peak=Math.max(peak,.73*city.white,.5*city.rain)
    beat=Math.max(beat,city.lights.hit)
  }else if(air?.kind===weather.lanterns){
    mix(1,.21,.012,limit(air.density*1.6))
    mix(1,.55,.08,air.lantern.flare)
    peak=Math.max(peak,air.lantern.flare)
  }else if(air?.kind===weather.snow){
    mix(.11,.54,1,.6+.4*air.density)
    mix(.78,.95,1,e.white)
    if(air.still>.99)return [.12,.31,.5].map(x=>x*limit(house*6))
  }
  tint(u.volleyColor.value,.78*volley)
  tint(u.houseDye.value,.92*wave)
  mix(...area.zone,u.sealBlocks.value)
  const cheer=u.seatWave.value.w
  const lift=cheer>0?smooth(0,.37,cheer)*(1-smooth(1.07,1.71,cheer)):0
  const run=u.seatRun?.value,clock=u.seatClock?.value
  const crest=run?.w?seatResponse(area,run,clock):0
  let shade=1,sea=0
  if(run?.w){
    const glyph=run.x>=6&&run.x<=8
    shade-=((glyph||run.x===10)?.96:.39)*(run.w-crest)
    sea=run.w*.34*clock.z*(.5+.5*Math.cos(area.progress*11-run.y*2.4))
    if(run.x===5)mix(...area.zone,1.48*crest*(1-clock.y))
    tint(u.showTint.value,1.48*crest*(run.x===5?clock.y:1))
  }
  const soft=q.reduceFlash?.25:1
  const gain=1+soft*(.52*limit(beat)+.86*limit(peak)) +1.21*wave+.43*lift
  const level=limit(Math.pow(house,.78)*(gain*shade+crest*2.63+sea))*(1-q.houseUp)
  const max=Math.max(.14,r,g,b)
  return [r,g,b].map(c=>level*Math.pow(limit(c/max),.8))
}
