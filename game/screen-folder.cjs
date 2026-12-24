const fs=require('node:fs/promises')
const path=require('node:path')
const {pathToFileURL}=require('node:url')

// Read only the fixed folder. Never take a path or a URL from the renderer.
module.exports=(ipcMain,wc,folder)=>{
  ipcMain.handle('screen-folder',async e=>{
    if(e.sender!==wc||e.senderFrame!==wc.mainFrame)return []
    try{
      if(!(await fs.lstat(folder)).isDirectory())return []
      const entries=await fs.readdir(folder,{withFileTypes:true})
      const media=entries.filter(f=>f.isFile()&&/\.(mp4|webm|m4v)$/i.test(f.name)&&!f.name.endsWith('.partial.mp4'))
      const files=await Promise.all(media.map(async f=>{
        const full=path.join(folder,f.name)
        const stat=await fs.lstat(full).catch(()=>null)
        return stat?.isFile()?{name:f.name,url:pathToFileURL(full).href,size:stat.size}:null
      }))
      return files.filter(Boolean).sort((a,b)=>a.name.localeCompare(b.name))
    }catch(e){
      if(e.code==='ENOENT')return []
      throw e
    }
  })
}
