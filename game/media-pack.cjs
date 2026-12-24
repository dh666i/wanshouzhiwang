// A pack contains data only. Its manifest fingerprint is the compatibility
// boundary for the camera calibration, screen cuts and recording clock.
const fs=require('node:fs/promises')
const {createReadStream,createWriteStream}=require('node:fs')
const {pipeline}=require('node:stream/promises')
const {createHash,randomUUID}=require('node:crypto')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const yauzl=require('yauzl')
const fingerprint='91e7f1d70a9eaac24fe8051ec5ce4f07cd67cefa68f6e79bcdf9c78d9b22a19f'
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
function check(value,message='素材包与本版不匹配，请检查文件是否完整。'){
  if(!value)throw Error(message)
}
function parse(bytes){
  check(bytes.length<65536&&digest(bytes)===fingerprint)
  const {entries,format}=JSON.parse(bytes)
  check(format==='wanshouzhiwang-v1'&&Object.keys(entries).length===220)
  return entries
}

function counter(entries,progress){
  const total=Object.values(entries).reduce((n,[size])=>n+size,0)
  let done=0,last=0
  return {total,add(bytes){
    done+=bytes
    if(Date.now()-last>175||done===total){
      last=Date.now()
      progress({done,total})
    }
  }}
}

// On a new link, verify content before changing the active pack. Normal
// startups check the manifest, file sizes and captions without rehashing 15 GB.
async function readPack(root,progress,signal){
  check(path.isAbsolute(root)&&(await fs.lstat(root)).isDirectory())
  const limited=async(name,max)=>{
    const f=path.join(root,name),s=await fs.lstat(f)
    check(s.isFile()&&s.size<max)
    return fs.readFile(f)
  }
  const entries=parse(await limited('manifest.json',65536))
  const meter=progress&&counter(entries,progress)
  for(const name of ['audio','screens','art'])check((await fs.lstat(path.join(root,name))).isDirectory())
  const art={},audio={},screens=[]
  for(const [key,[size,hash]] of Object.entries(entries)){
    signal?.throwIfAborted()
    const f=path.join(root,key),stat=await fs.lstat(f)
    check(stat.isFile()&&stat.size===size)
    if(meter){
      const sum=createHash('sha256')
      for await(const buffer of createReadStream(f,{signal,highWaterMark:1024*1024})){
        sum.update(buffer)
        meter.add(buffer.length)
      }
      check(sum.digest('hex')===hash,'文件校验失败，请用完整 ZIP 重新导入。')
    }
    const [type,name]=key.split('/'),url=pathToFileURL(f).href
    if(type==='art')art[name]=url
    if(type==='audio')audio[name]=url
    if(type==='screens')screens.push({name,size,url})
  }
  const bytes=await limited('captions.json',512000)
  check(digest(bytes)===entries['captions.json'][1])
  return {audio,art,screens,captions:JSON.parse(bytes)}
}
async function unpack(file,base,progress,signal){
  base=path.resolve(base)
  signal.throwIfAborted()
  const zip=await yauzl.openPromise(file,{autoClose:false,strictFileNames:true})
  let temp
  try{
    check(zip.entryCount===221)
    const records=new Map()
    for await(const e of zip.eachEntry()){
      check(!records.has(e.fileName)&&!e.isEncrypted()&&e.compressionMethod===0)
      records.set(e.fileName,e)
    }
    const manifest=records.get('manifest.json')
    check(manifest&&manifest.uncompressedSize<65536)
    const chunks=[]
    for await(const chunk of await zip.openReadStreamPromise(manifest))chunks.push(chunk)
    const bytes=Buffer.concat(chunks),entries=parse(bytes)
    const meter=counter(entries,progress)
    for(const [key,[size]] of Object.entries(entries)){
      check(records.get(key)?.uncompressedSize===size)
    }
    const disk=await fs.statfs(base)
    check(disk.bavail*disk.bsize>meter.total+128*1024**2,'空间不足，请选择有 16 GB 可用空间的磁盘。')
    signal.throwIfAborted()
    temp=await fs.mkdtemp(path.join(base,'.wszw-'))
    for(const name of ['audio','screens','art'])await fs.mkdir(path.join(temp,name))
    for(const [key,[size,hash]] of Object.entries(entries)){
      signal.throwIfAborted()
      const input=await zip.openReadStreamPromise(records.get(key))
      const output=createWriteStream(path.join(temp,key),{flags:'wx'})
      const sum=createHash('sha256')
      input.on('data',chunk=>{
        sum.update(chunk)
        meter.add(chunk.length)
      })
      await pipeline(input,output,{signal})
      check(output.bytesWritten===size&&sum.digest('hex')===hash,'校验失败，请重新获取素材包。')
    }
    await fs.writeFile(path.join(temp,'manifest.json'),bytes,{flag:'wx'})
    signal.throwIfAborted()
    const installed=path.join(base,'万兽之王素材-'+randomUUID().slice(0,8))
    await fs.rename(temp,installed)
    temp=null
    return installed
  }finally{
    zip.close()
    if(temp&&path.dirname(temp)===base&&path.basename(temp).startsWith('.wszw-')){
      await fs.rm(temp,{recursive:true,force:true,maxRetries:4})
    }
  }
}

function install({app,win,ipcMain,dialog,entry}){
  const wc=win.webContents,config=path.join(app.getPath('userData'),'media-v1.json')
  const trusted=e=>e.sender===wc&&e.senderFrame===wc.mainFrame&&wc.getURL()===entry
  let controller,pendingReload=false
  ipcMain.handle('pack-info',async e=>{
    if(!trusted(e))return null
    try{
      const {root}=JSON.parse(await fs.readFile(config,'utf8'))
      return await readPack(root)
    }catch(error){
      return error.code==='ENOENT'&&error.path===config?null:{missing:true}
    }
  })
  ipcMain.on('pack-cancel',e=>{if(trusted(e))controller?.abort()})
  ipcMain.on('pack-activate',e=>{
    if(!trusted(e)||!pendingReload)return
    pendingReload=false
    wc.reloadIgnoringCache()
  })
  win.on('closed',()=>controller?.abort())
  ipcMain.handle('pack-import',async(e,link=false)=>{
    if(!trusted(e)||controller)return
    controller=new AbortController()
    const {signal}=controller
    const progress=p=>{if(!wc.isDestroyed())wc.send('pack-progress',p)}
    try{
      const source=await dialog.showOpenDialog(win,link?
        {title:'选择已解压的素材文件夹（内含 manifest.json）',properties:['openDirectory']}:
        {title:'选择完整演出素材 ZIP',
        properties:['openFile'],filters:[{name:'万兽之王素材包',extensions:['zip']}]})
      if(source.canceled)return
      signal.throwIfAborted()
      let root=source.filePaths[0]
      if(link){
        await readPack(root,progress,signal)
        signal.throwIfAborted()
      }else{
        const dest=await dialog.showOpenDialog(win,{title:'选择存放素材的位置 · 需要 16 GB 空间',
          defaultPath:path.dirname(root),properties:['openDirectory','createDirectory']})
        if(dest.canceled)return
        root=await unpack(root,dest.filePaths[0],progress,signal)
        await readPack(root)
      }
      const next=config+'.tmp'
      await fs.writeFile(next,JSON.stringify({root}))
      await fs.rename(next,config)
      pendingReload=true
      return {ok:true}
    }catch(error){
      if(signal.aborted)return {cancelled:true}
      const known=error.code==='ENOSPC'?'磁盘空间不足。':
        ['EPERM','EACCES'].includes(error.code)?'无法写入，请换一个文件夹。':
        /^[\u4e00-\u9fff]/.test(error.message)?error.message:link?'请选择包含 manifest.json、audio、screens 和 art 的完整素材文件夹。':'无法读取素材，请检查 ZIP 是否完整并确认目录可写。'
      return {error:known}
    }finally{controller=null}
  })
}
module.exports={install,readPack,unpack}
