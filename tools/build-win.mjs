// Build an offline Windows ZIP from the same Git blobs audited by test:repo.
import {indexedFiles} from './check-source.mjs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createReadStream,createWriteStream,existsSync,mkdirSync,mkdtempSync,readFileSync,
  readdirSync,renameSync,rmdirSync,rmSync,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {dirname,join,normalize} from 'node:path'
import {Readable} from 'node:stream'
import {pipeline} from 'node:stream/promises'
import {fileURLToPath} from 'node:url'
import {createPackageFromStreams,extractFile,getRawHeader} from '@electron/asar'
import {NtExecutable,NtExecutableResource,Resource,Data} from 'resedit'
import yazl from 'yazl'

assert.ok(process.platform==='win32'&&process.arch==='x64','Build on Windows with x64 Node.js')
const root=fileURLToPath(new URL('..',import.meta.url))
const pkg=JSON.parse(indexedFiles.get('package.json'))
const lock=JSON.parse(indexedFiles.get('package-lock.json'))
const {name,version,description,main,type,author,license,repository,dependencies}=pkg
const product='万兽之王实时舞台建模',folder=product+' v'+version,exeName=folder+'.exe'
const zipName=folder+' Windows x64.zip'
const release=join(root,'release','v'+version)
const target=join(release,zipName)
assert.ok(!existsSync(target)&&!existsSync(target+'.sha256'),'Move the previous build first: '+target)
const electron=createRequire(import.meta.url)('electron')
const dist=dirname(electron)
const read=path=>readFileSync(join(root,path))
assert.equal(readFileSync(join(dist,'version'),'utf8').trim(),pkg.devDependencies.electron)
for(const [mod,pin] of Object.entries({...pkg.devDependencies,...dependencies,pend:lock.packages['node_modules/pend'].version})){
  const key='node_modules/'+mod
  assert.equal(lock.packages[key].version,pin,mod)
  assert.equal(JSON.parse(read(key+'/package.json')).version,pin,'Run npm ci to restore '+mod)
}

// Only application code and the two JS modules used by the ZIP importer are needed.
async function writeApp(archive){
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

function writeExecutable(path,archive){
  const bytes=readFileSync(electron)
  assert.equal(bytes.readUInt16LE(bytes.readUInt32LE(0x3c)+4),0x8664,'Expected x64 Electron')
  const exe=NtExecutable.from(bytes),res=NtExecutableResource.from(exe)
  const [group]=Resource.IconGroupEntry.fromEntries(res.entries)
  const icon=Data.IconFile.from(indexedFiles.get('tools/stage.ico'))
  Resource.IconGroupEntry.replaceIconsForResource(res.entries,group.id,group.lang,icon.icons.map(i=>i.data))
  const [info]=Resource.VersionInfo.fromEntries(res.entries)
  const [lang]=info.getAllLanguagesForStringValues()
  const parts=version.split('.').map(Number)
  info.setFileVersion(...parts,0)
  info.setProductVersion(...parts,0)
  info.setStringValues(lang,{
    CompanyName:author,FileDescription:folder,ProductName:product,InternalName:name,
    FileVersion:version,ProductVersion:version,OriginalFilename:exeName,
    LegalCopyright:'© '+author+' · '+license
  })
  info.outputToResourceEntries(res.entries)
  const value=createHash('sha256').update(getRawHeader(archive).headerString).digest('hex')
  res.entries.push({type:'INTEGRITY',id:'ELECTRONASAR',...lang,
    bin:Buffer.from(JSON.stringify([{file:'resources\\app.asar',alg:'SHA256',value}]))})
  res.outputResource(exe)
  writeFileSync(path,Buffer.from(exe.generate()))
}

const guide=[
  folder+'  |  Windows x64 免安装版','',
  '01  首次使用',
  '请先将程序 ZIP 全部解压，再双击「'+exeName+'」。',
  '请保留同目录的文件和子文件夹。无需安装 Node.js，也无需联网。可以为 EXE 创建桌面快捷方式。',
  '建议使用支持 WebGL 2 的显卡。演出含快速闪光和强光效果，请根据自身情况观看。','',
  '02  进入现场',
  '首次启动完成后，点「进入现场」即可体验静音舞美。按 G 打开节目单，按 H 查看操作说明。',
  '若画面卡顿，可在「设置 → 渲染画质」降低渲染分辨率。','',
  '03  导入自己的演出素材（可选）',
  '程序包不含现场录音和视频。如有配套的完整演出素材 ZIP，请点首页「导入资源包 → 选择 ZIP」。',
  '选择素材 ZIP 原文件，再选择有至少 16 GB 可用空间的存放位置，等待校验完成。',
  '已经解压过的素材可以点「关联已有文件夹」，选中包含 manifest.json 的目录。','',
  '04  许可与源码',
  '本项目为非官方模拟器。原创代码采用 '+license+' 许可，第三方组件保留各自许可，详见 licenses 目录。',
  '源码和反馈入口  https://github.com/dh666i/wanshouzhiwang',
  '当前版本  v'+version+'    作者  '+author,''
].join('\r\n')

async function writeZip(path,app,exe){
  const zip=new yazl.ZipFile()
  const file=(key,src)=>zip.addFile(src,folder+'/'+key)
  const data=(key,bytes)=>zip.addBuffer(bytes,folder+'/'+key)
  file(exeName,exe)
  data('开始使用.txt',Buffer.from('\ufeff'+guide))
  file('resources/app.asar',app)
  data('resources/stage.ico',indexedFiles.get('tools/stage.ico'))
  // Explicit runtime list keeps local tools, profiles and default_app.asar out.
  for(const key of ['chrome_100_percent.pak','chrome_200_percent.pak','d3dcompiler_47.dll',
    'dxcompiler.dll','electron_wer.dll','ffmpeg.dll','icudtl.dat','resources.pak',
    'snapshot_blob.bin','v8_context_snapshot.bin','vk_swiftshader.dll','vk_swiftshader_icd.json',
    'vulkan-1.dll'])file(key,join(dist,key))
  const locales=readdirSync(join(dist,'locales')).filter(n=>/^[\w-]+\.pak$/.test(n))
  assert.ok(locales.includes('zh-CN.pak')&&locales.includes('en-US.pak'))
  for(const locale of locales)file('locales/'+locale,join(dist,'locales',locale))
  file('licenses/Electron.txt',join(dist,'LICENSE'))
  file('licenses/LICENSES.chromium.html',join(dist,'LICENSES.chromium.html'))
  data('licenses/GPL-3.0.txt',indexedFiles.get('LICENSE'))
  data('licenses/THIRD_PARTY_NOTICES.md',indexedFiles.get('THIRD_PARTY_NOTICES.md'))
  data('licenses/Three.js.txt',indexedFiles.get('game/lib/LICENSE'))
  for(const mod of ['yauzl','pend'])data('licenses/'+mod+'.txt',read('node_modules/'+mod+'/LICENSE'))
  zip.on('error',error=>zip.outputStream.destroy(error))
  const done=pipeline(zip.outputStream,createWriteStream(path,{flags:'wx'}))
  zip.end()
  await done
}

mkdirSync(release,{recursive:true})
const temp=mkdtempSync(join(release,'.win-'))
const archive=join(temp,'app.asar'),exe=join(temp,exeName),zip=join(temp,zipName)
try{
  await writeApp(archive)
  writeExecutable(exe,archive)
  console.log('Packing '+zipName)
  await writeZip(zip,archive,exe)
  const hash=createHash('sha256')
  for await(const chunk of createReadStream(zip))hash.update(chunk)
  const digest=hash.digest('hex')
  writeFileSync(zip+'.sha256',digest+'  '+zipName+'\n')
  renameSync(zip,target)
  renameSync(zip+'.sha256',target+'.sha256')
  console.log('OK | '+target+'\nSHA-256 '+digest)
}finally{
  for(const path of [archive,exe,zip,zip+'.sha256'])rmSync(path,{force:true})
  rmdirSync(temp)
}
