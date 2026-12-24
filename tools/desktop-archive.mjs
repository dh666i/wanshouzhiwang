import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {normalize} from 'node:path'
import {Readable} from 'node:stream'
import {createPackageFromStreams,extractFile} from '@electron/asar'
import {indexedFiles} from './check-source.mjs'

const pkg=JSON.parse(indexedFiles.get('package.json'))
const {name,version,description,main,type,author,license,repository,dependencies}=pkg
const read=path=>readFileSync(new URL('../'+path,import.meta.url))

// Only application code and the two JS modules used by the ZIP importer are needed.
export async function writeApp(archive){
  const files=new Map([...indexedFiles].filter(([path])=>path.startsWith('game/')))
  const manifest={name,version,description,main,type,author,license,repository,dependencies}
  files.set('package.json',Buffer.from(JSON.stringify(manifest,null,2)))
  for(const mod of ['yauzl','pend']){
    const names=['index.js','package.json','LICENSE']
    if(mod==='yauzl')names.push('crc32.js','fd-slicer.js')
    for(const file of names){
      const key='node_modules/'+mod+'/'+file
      files.set(key,read(key))
    }
  }
  await createPackageFromStreams(archive,Array.from(files,([path,data])=>({
    path,type:'file',unpacked:false,stat:{size:data.length,mode:0o100644},
    streamGenerator:()=>Readable.from([data])
  })))
  for(const [path,data] of files)assert.ok(extractFile(archive,normalize(path)).equals(data),'ASAR mismatch: '+path)
  console.log('OK | app.asar | '+files.size+' verified files')
}
