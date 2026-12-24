import {clamp,pad,tracks} from './show.js'

let sources={}
export function setRecordings(audio){sources=audio}
export function recording(id){
  const name=id===37?'luocheng.m4a':pad(id+1)+'.m4a'
  return sources[name]??new URL('../audio/'+name,import.meta.url).href
}

export class LiveClock {
 constructor(notice){
   this.notice=notice
   this.reset()
 }
 init(context){
   if(this.audio)return
   if(!context?.createMediaElementSource){
     this.audio=new Audio()
     this.next=new Audio()
     return
   }
   const fft=this.fft=context.createAnalyser()
   fft.fftSize=2048;fft.smoothingTimeConstant=.43
   this.data=new Uint8Array(fft.frequencyBinCount)
   const bins=fft.fftSize/context.sampleRate
   this.ranges=[[42,154],[210,1850],[2800,8000]].map(pair=>pair.map(hz=>Math.ceil(hz*bins)))
   fft.connect(context.destination)
   // Reuse two elements so the next part can preload without playing.
   const player=()=>{
     const audio=new Audio()
     audio.preload='auto'
     context.createMediaElementSource(audio).connect(fft)
     return audio
   }
   this.audio=player();this.next=player()
 }
 reset(){
   this.id=-1;this.fault=false;this.pending=true;this.play=false
   this.meter=[0,0,0];this.bands=[0,0,0];this.bass=this.attack=this.stamp=0
 }
 stop(){
   for(const audio of [this.audio,this.next]){
     if(!audio?.src)continue
     audio.pause();audio.removeAttribute('src');audio.load()
   }
   this.reset()
 }
 seek(){
   if(this.fault)this.stop()
   this.pending=true
 }
 fail(){
   this.audio.pause()
   this.fault=true;this.meter.fill(0);this.attack=this.bass=0
   this.notice('素材录音无法播放，已静音。检查素材目录后按 B 重试。',4500)
 }
 get ready(){
   const v=this.audio
   return !!v&&!this.pending&&!this.fault&&!v.paused&&!v.seeking&&v.readyState>=2
 }
 get effect(){
   return this.ready?clamp(this.meter[0]*.28+this.meter[1]*.13+.7*this.attack*Math.exp((this.stamp-performance.now())*.006)):0
 }
 measure(now){
   if(now-this.stamp<80)return
   this.stamp=now
   this.fft.getByteFrequencyData(this.data)
   this.ranges.forEach(([a,b],i)=>{
     let sum=0
     for(let j=a;j<b;j++)sum+=this.data[j]
     this.bands[i]=Math.round(sum/(b-a))
   })
   const [lo,mid,hi]=this.bands
   this.meter=[clamp((lo-72)/166),clamp((mid-62)/145),clamp((hi-27)/116)]
   const amount=.68*this.meter[0]+.32*this.meter[1]
   this.bass+=.12*(amount-this.bass)
   this.attack=clamp((amount-this.bass)*3.75+.2*this.meter[2])
 }
 frame(t,part,run,vol,delta,now=performance.now()){
   if(this.id!==part.id){
     this.audio.pause()
     this.reset();this.id=part.id
     const src=sources['luocheng.m4a']&&part.id===37?recording(37):part.recording??recording(part.id)
     if(this.next.src===src){
       const previous=this.audio
       this.audio=this.next;this.next=previous
     }else this.audio.src=src
     this.lastProgress=now
   }
   if(this.fault)return run?t+delta:t
   const v=this.audio
   if(v.volume!==vol)v.volume=vol
   if(this.play!==run||!run){
     this.play=run;this.lastProgress=now
     if(!run&&!v.paused)v.pause()
   }
   if(v.error){this.fail();return t}
   if(run&&now-this.lastProgress>5000&&!v.ended&&!(v.currentTime>this.lastPos+.01)){
     this.fail();return t
   }
   if(!Number.isFinite(v.duration))return t
   if(Math.abs(v.duration-part.duration)>2){this.fail();return t}
   if(this.pending){
     const pos=clamp(t-part.start,0,v.duration-.02)
     if(Math.abs(v.currentTime-pos)>.01||v.ended)v.currentTime=pos
     this.lastPos=pos;this.lastProgress=now;this.pending=false
     this.meter.fill(0);this.attack=this.bass=0
   }
   if(!run)return t
   // The catalogue rounds each duration up. Follow the actual recording
   // until its end and resync to the next programme boundary there.
   const end=part.start+part.duration
   if(v.ended)return end
   if(v.paused)v.play().catch(error=>{
     if(error.name!=='AbortError'&&this.audio===v&&v.error&&!this.fault)this.fail()
   })
   if(!this.ready)return t
   const pos=v.currentTime
   if(pos>this.lastPos+.01){this.lastProgress=now;this.lastPos=pos}
   if(vol&&this.fft)this.measure(now)
   else{this.meter.fill(0);this.attack=0}
   if(v.duration-pos<10&&tracks[part.id+1]){
     const src=recording(part.id+1)
     if(this.next.src!==src)this.next.src=src
   }
   return Math.min(end-.001,Math.max(t,part.start+pos))
 }
}
