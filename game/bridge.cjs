const {contextBridge,ipcRenderer}=require('electron')
window.concert={
  pack:{
    info:()=>ipcRenderer.invoke('pack-info'),
    choose:()=>ipcRenderer.invoke('pack-import'),
    link:()=>ipcRenderer.invoke('pack-import',true),
    cancel:()=>ipcRenderer.send('pack-cancel'),
    activate:()=>ipcRenderer.send('pack-activate'),
    progress:fn=>ipcRenderer.on('pack-progress',(_,value)=>fn(value))
  },
  screens:()=>ipcRenderer.invoke('screen-folder'),
  send:key=>ipcRenderer.send('command',key),
  stick:{
    arm:()=>ipcRenderer.invoke('stick-arm'),
    choose:(token,key)=>ipcRenderer.send('stick-choose',token,key),
    linked:on=>ipcRenderer.send('stick-linked',on),
    listen:(list,stop)=>{
      ipcRenderer.on('stick-list',(_e,token,devices)=>list(token,devices))
      ipcRenderer.on('stick-stop',()=>stop())
    }
  }
}
// Both the source checkout and the portable build use an isolated preload.
contextBridge.exposeInMainWorld('concert',window.concert)
