// Weighted startup milestones. Let Chromium paint before the next synchronous build.
export function loading(percent,message){
  const bar=document.getElementById('bootProgress')
  bar.style.setProperty('--loaded',percent+'%')
  bar.setAttribute('aria-valuenow',percent)
  document.getElementById('bootPercent').textContent=percent+'%'
  document.getElementById('bootPhase').textContent=message
  // Occluded and minimized windows may receive no frames at all.
  if(document.hidden)return
  return new Promise(resolve=>{
    const finish=()=>{
      clearTimeout(timer)
      cancelAnimationFrame(frame)
      resolve()
    }
    const timer=setTimeout(finish,100)
    let frame=requestAnimationFrame(()=>{frame=requestAnimationFrame(finish)})
  })
}
