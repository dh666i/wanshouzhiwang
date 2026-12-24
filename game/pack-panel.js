export function setupPack(pack){
  const api=window.concert.pack,modal=document.querySelector('#pack')
  const go=modal.querySelector('#packGo'),back=modal.querySelector('#packBack')
  const link=modal.querySelector('#packLink')
  const status=modal.querySelector('#packStatus'),bar=modal.querySelector('progress')
  const button=document.querySelector('#packButton')
  if(window.concert.mobile)return window.concert.panel({modal,button,go,link,back,status,bar})
  const ready=!!pack?.audio
  button.classList.toggle('ready',ready)
  button.querySelector('#packHint').textContent=ready?'完整素材已载入':pack?.missing?'请重新关联目录':'ZIP 或文件夹'
  const message=ready?'已载入 38 段录音和 171 个视频。重新解压会保留旧目录。':
    pack?.missing?'找不到上次的素材，请重新关联文件夹或导入 ZIP。':'未导入时可直接体验静音舞美。'
  let busy=false,done=false,linking=false
  function close(){
    if(busy){api.cancel();status.textContent='正在取消…';return}
    modal.close()
  }
  modal.addEventListener('click',e=>e.stopPropagation())
  modal.addEventListener('cancel',e=>{e.preventDefault();if(!done)close()})
  back.onclick=close
  api.progress(({done,total})=>{
    bar.value=done/total
    status.textContent=(linking?'正在校验　':'正在解压并校验　')+(100*bar.value).toFixed(1)+'%　·　'+(done/1e9).toFixed(2)+' / '+(total/1e9).toFixed(2)+' GB'
  })
  go.onclick=()=>start(false)
  link.onclick=()=>start(true)
  async function start(existing){
    if(busy)return
    if(done){api.activate();return}
    linking=existing
    busy=true;go.disabled=link.disabled=true
    back.textContent='取消导入'
    bar.hidden=false;bar.value=0
    status.textContent=existing?'选择包含 manifest.json 的素材文件夹…':'选择素材 ZIP 和保存位置…'
    try{
      const result=await (existing?api.link():api.choose())
      if(result?.ok){
        done=true
        go.textContent='载入完整舞台'
        back.hidden=link.hidden=true
        localStorage.mainScreens='1'
        localStorage.towerScreens='1'
        status.textContent='校验完成，正在重新载入舞台。解压后的素材文件夹请保留。'
        setTimeout(()=>api.activate(),900)
      }else status.textContent=result?.error??(result?.cancelled?'已取消，原有素材保留。':message)
    }catch{status.textContent='导入中断，请重试。'}
    finally{
      busy=false;go.disabled=link.disabled=false;bar.hidden=true
      back.textContent='关闭'
    }
  }
  return {modal,show(){
    status.textContent=message
    go.textContent=ready?'导入另一份 ZIP':'选择 ZIP'
    modal.showModal()
  }}
}
