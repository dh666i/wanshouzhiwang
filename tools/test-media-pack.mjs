import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {mkdtemp,readFile,readdir,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import pack from '../game/media-pack.cjs'
import {recording,setRecordings} from '../game/sync.js'
import {recorded} from '../game/screen-times.js'
import {tracks} from '../game/show.js'
import {luocheng} from '../game/luocheng.js'
import {screenClip} from '../game/screen-tracks.js'

// The extra recording is a bonus item. It must never shift the Luoyang index.
assert.equal(tracks.length,36)
assert.equal(luocheng.id,37)
const base=await mkdtemp(join(tmpdir(),'wszw-test-'))
try{
  const names=[...Array.from({length:37},(_,i)=>String(i+1).padStart(2,'0')+'.m4a'),'luocheng.m4a']
  const audio=Object.fromEntries(names.map(n=>[n,pathToFileURL(join(base,'本地 #1',n)).href]))
  setRecordings(audio)
  for(const [index,name] of names.entries())assert.equal(recording(index),audio[name])
  setRecordings({})
  assert.notEqual(recording(0),audio['01.m4a'])
  assert.equal(Object.keys(recorded).length,171)
  for(const [name,[size,seconds]] of Object.entries(recorded)){
    assert.ok(screenClip({name})&&size>0&&seconds>0,name)
  }

  const entry='file:///stage/index.html',ipcMain=new EventEmitter(),win=new EventEmitter()
  const handlers={},requests=[],responses=[]
  ipcMain.handle=(name,fn)=>{handlers[name]=fn}
  let reloads=0
  const wc=win.webContents={
    mainFrame:{},getURL:()=>entry,reloadIgnoringCache:()=>reloads++,
    isDestroyed:()=>false,send:()=>assert.fail('No progress for invalid input')
  }
  const app={getPath:key=>{assert.equal(key,'userData');return base}}
  const dialog={showOpenDialog:async(sender,options)=>{
    assert.equal(sender,win)
    requests.push(options.properties[0])
    return responses.shift()??{canceled:true}
  }}
  pack.install({app,win,ipcMain,dialog,entry})
  const e={sender:wc,senderFrame:wc.mainFrame}
  const info=handlers['pack-info'],choose=handlers['pack-import']
  assert.equal(await info(e),null)
  const config=join(base,'media-v1.json'),prior=JSON.stringify({root:join(base,'moved')})
  await writeFile(config,prior)
  assert.deepEqual(await info(e),{missing:true})
  for(const other of [{...e,sender:{}},{...e,senderFrame:{}}]){
    assert.equal(await info(other),null)
    assert.equal(await choose(other),undefined)
  }
  assert.equal(requests.length,0)
  assert.equal(await choose(e),undefined)
  // A valid empty ZIP has an end record and no central directory entries.
  const zip=join(base,'empty.zip')
  await writeFile(zip,Buffer.concat([Buffer.from([80,75,5,6]),Buffer.alloc(18)]))
  const file={filePaths:[zip]},dir={filePaths:[base]}
  responses.push(file,{canceled:true})
  assert.equal(await choose(e),undefined)
  responses.push(file,dir)
  assert.match((await choose(e)).error,/不匹配/)
  await writeFile(join(base,'manifest.json'),'{}')
  responses.push(dir)
  assert.match((await choose(e,true)).error,/不匹配/)
  assert.deepEqual(requests,['openFile','openFile','openDirectory','openFile','openDirectory','openDirectory'])
  responses.push(file)
  const inFlight=choose(e)
  const duplicate=choose(e)
  ipcMain.emit('pack-cancel',e)
  assert.deepEqual(await inFlight,{cancelled:true})
  assert.equal(await duplicate,undefined)
  ipcMain.emit('pack-activate',e)
  assert.equal(reloads,0)
  assert.equal(await readFile(config,'utf8'),prior)
  assert.deepEqual((await readdir(base)).sort(),['empty.zip','manifest.json','media-v1.json'])
}finally{
  setRecordings({})
  await rm(base,{recursive:true,force:true,maxRetries:3})
}
console.log('OK | 38 audio slots, 171 screen mappings, missing pack, cancelled import and rejected inputs')
