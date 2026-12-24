// One explicit Web Bluetooth chooser per local main frame. A request may
// produce many updates. Keep device IDs in the main process only.
module.exports=function installPicker(ipcMain,win,entry){
  const wc=win.webContents
  const local=()=>!wc.isDestroyed()&&wc.getURL().split('?')[0]===entry
  const trusted=e=>local()&&e.sender===wc&&e.senderFrame===wc.mainFrame
  let scan=null,serial=0,linked=false,closing=false,grace
  function finish(id=''){
    const old=scan
    if(!old)return
    scan=null
    clearTimeout(old.timer)
    old.callback?.(id)
  }
  function arm(e){
    if(!trusted(e)||closing||linked)return 0
    finish()
    const token=++serial
    const timer=setTimeout(()=>{
      finish()
      if(local())wc.send('stick-list',token,null)
    },25000)
    scan={token,timer,ids:new Map(),next:1}
    return token
  }
  function choose(e,token,key){
    if(!trusted(e)||!scan||scan.token!==token)return
    if(key===0)finish()
    else if(scan.ids.has(key))finish(scan.ids.get(key))
  }
  wc.on('select-bluetooth-device',(event,devices,callback)=>{
    event.preventDefault()
    if(!scan||!local()||closing){callback('');return}
    scan.callback=callback
    const known=new Map(Array.from(scan.ids,([k,id])=>[id,k]))
    const display=[]
    scan.ids.clear()
    for(const {deviceId,deviceName} of devices){
      if(!deviceId)continue
      const key=known.get(deviceId)??scan.next++
      known.set(deviceId,key)
      if(scan.ids.has(key))continue
      scan.ids.set(key,deviceId)
      const name=String(deviceName||'').replace(/[\p{Cc}\p{Cf}]/gu,'').trim().slice(0,54)
      display.push({key,name:name&&name!==deviceId?name:'未命名设备'})
    }
    wc.send('stick-list',scan.token,display)
  })
  // Give an active transport a short chance to send black before the OS
  // releases the adapter. Never block closing on a broken radio.
  function complete(){
    clearTimeout(grace)
    linked=false
    if(!win.isDestroyed())win.close()
  }
  function link(e,on){
    if(!trusted(e))return
    linked=on===true
    if(closing&&!linked)complete()
  }
  win.on('close',event=>{
    finish()
    if(!linked||!local())return
    event.preventDefault()
    if(closing)return
    closing=true
    grace=setTimeout(complete,550)
    wc.send('stick-stop')
  })
  ipcMain.handle('stick-arm',arm)
  ipcMain.on('stick-choose',choose)
  ipcMain.on('stick-linked',link)
  wc.on('did-start-navigation',(_e,_url,inPage,main)=>{if(main&&!inPage){finish();linked=false}})
  function dispose(){
    win.removeListener('closed',dispose)
    wc.removeListener('destroyed',dispose)
    clearTimeout(grace)
    finish()
    ipcMain.removeHandler('stick-arm')
    ipcMain.removeListener('stick-choose',choose)
    ipcMain.removeListener('stick-linked',link)
  }
  // BrowserWindow.closed may run before the web contents is destroyed.
  // Remove the old IPC handlers once, before another window registers them.
  win.once('closed',dispose)
  wc.once('destroyed',dispose)
}
