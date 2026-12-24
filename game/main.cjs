const {app,BrowserWindow,ipcMain,dialog}=require('electron')
const path=require('node:path')
const {pathToFileURL}=require('node:url')

app.commandLine.appendSwitch('disable-background-networking')
app.commandLine.appendSwitch('disable-component-update')
app.on('window-all-closed',()=>app.quit())

app.whenReady().then(async()=>{
  const windows=process.platform==='win32'
  if(windows)app.setAppUserModelId('cn.chichi.wanshouzhiwang')
  const iconDir=app.isPackaged?process.resourcesPath:path.join(app.getAppPath(),'tools')
  const win=new BrowserWindow({
    title:'万兽之王 · 实时舞台模拟器 v'+app.getVersion(),width:1540,height:880,minWidth:920,minHeight:540,
    icon:windows?path.join(iconDir,'stage.ico'):undefined,
    show:false,frame:false,autoHideMenuBar:true,backgroundColor:'#090809',
    webPreferences:{preload:path.join(__dirname,'bridge.cjs'),sandbox:true,
      contextIsolation:true,nodeIntegration:false,spellcheck:false}
  })
  const wc=win.webContents
  if(windows)win.removeMenu()
  wc.setWindowOpenHandler(()=>({action:'deny'}))
  wc.on('will-navigate',e=>e.preventDefault())
  const file=path.join(__dirname,'index.html'),entry=pathToFileURL(file).href
  const local=(sender,permission,details)=>sender===wc&&permission==='pointerLock'&&
    details.isMainFrame&&sender.getURL()===entry
  wc.session.setPermissionCheckHandler((sender,p,origin,d)=>local(sender,p,d))
  wc.session.setPermissionRequestHandler((sender,p,cb,d)=>cb(local(sender,p,d)))
  wc.session.enableNetworkEmulation({offline:true})
  wc.session.webRequest.onBeforeRequest({urls:['https://*/*','http://*/*','ws://*/*','wss://*/*']},
    (_,cb)=>cb({cancel:true}))
  require('./lightstick-picker.cjs')(ipcMain,win,entry)
  require('./media-pack.cjs').install({app,win,ipcMain,dialog,entry})
  const base=!app.isPackaged?app.getAppPath():process.platform==='darwin'
    ?path.resolve(process.resourcesPath,'../../..'):path.dirname(process.execPath)
  require('./screen-folder.cjs')(ipcMain,wc,path.join(base,'屏幕视频'))
  ipcMain.on('command',(e,key)=>{
    if(e.sender!==wc||e.senderFrame!==wc.mainFrame)return
    if(key==='retry'&&wc.getURL()===entry)wc.reloadIgnoringCache()
    if(key==='full')win.setFullScreen(!win.isFullScreen())
    if(key==='min')win.minimize()
    if(key==='exit')win.close()
  })
  // Paint the first splash at the maximized size, keeping the normal restore bounds.
  win.maximize()
  await win.loadFile(file)
  win.show()
}).catch(error=>{console.error(error);app.exit(1)})
