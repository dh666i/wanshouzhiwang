import {loading} from './loading.js'

// A small entry point can paint before the model data and renderer are parsed.
const splash=document.getElementById('boot')
const menu=document.querySelectorAll('body > header,body > main')
for(const element of menu)element.inert=true
try{
  await loading(5,'正在载入舞台模型')
  await import('./app.js')
  for(const element of menu)element.inert=false
  splash.classList.add('ready')
  setTimeout(()=>splash.remove(),550)
}catch(error){
  console.error('Stage startup failed',error)
  splash.classList.add('failed')
  document.getElementById('bootProgress').hidden=true
  document.getElementById('bootPercent').hidden=true
  const phase=document.getElementById('bootPhase')
  phase.textContent=error?.message?.includes('WebGL')?
    '无法初始化三维场景，请检查显卡驱动和 WebGL 2 支持。':
    '启动未完成，请重试或检查程序文件是否完整。'
  const retry=document.getElementById('bootRetry')
  retry.hidden=false
  retry.onclick=()=>window.concert.send('retry')
  retry.focus()
}
