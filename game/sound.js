// The open edition starts in silence. Only a local file selected by the
// viewer is played. Revoke its object URL on replacement or removal.
export class Sound {
  constructor(notice){
    this.track=new Audio()
    this.url=''
    this.volume=.45
    this.track.addEventListener('error',()=>{
      if(this.url){this.clear();notice('音频无法解码，请选择其他文件')}
    })
  }
  init(){
    if(this.ctx){this.ctx.resume();return}
    const Context=globalThis.AudioContext??globalThis.webkitAudioContext
    if(!Context)return
    try{this.ctx=new Context()}catch{return}
    if(!this.ctx.createMediaElementSource)return
    this.meter=this.ctx.createAnalyser()
    this.meter.fftSize=512
    this.data=new Uint8Array(this.meter.frequencyBinCount)
    this.ctx.createMediaElementSource(this.track).connect(this.meter).connect(this.ctx.destination)
  }
  load(file,at){
    this.init()
    this.clear()
    this.start=at
    this.url=URL.createObjectURL(file)
    this.track.src=this.url
    this.track.volume=this.volume
    this.track.load()
  }
  clear(){
    this.track.pause()
    if(!this.url)return
    URL.revokeObjectURL(this.url)
    this.url=''
    this.track.removeAttribute('src')
    this.track.load()
  }
  update(q,view,running,volume){
    this.volume=volume
    if(!this.url)return
    const pos=q.t-this.start,a=this.track
    if(!running||q.luo||!(pos>=0&&pos<a.duration)){
      if(!a.paused)a.pause()
      return
    }
    a.volume=volume
    if(Math.abs(a.currentTime-pos)>.26&&!a.seeking)a.currentTime=pos
    if(a.paused)a.play().catch(()=>{})
  }
  power(){
    if(!this.meter||this.track.paused)return 0
    this.meter.getByteFrequencyData(this.data)
    return (this.data[1]+this.data[2]+this.data[3]+this.data[4])/1020
  }
}
