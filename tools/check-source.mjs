// Read the actual Git index so ignored local media and unstaged edits can't
// hide what a pull request will publish. No network or media pack required.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {posix} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const cwd=fileURLToPath(new URL('..',import.meta.url))
const git=(args,opts={})=>execFileSync('git',args,{cwd,maxBuffer:160*1024*1024,...opts})
const records=git(['ls-files','--stage','-z']).toString().split('\0').filter(Boolean).map(row=>{
  const m=/^100(?:644|755) ([a-f0-9]+) 0\t([^\0\r\n]+)$/.exec(row)
  assert.ok(m,'Only regular, resolved files can be published')
  return {hash:m[1],name:m[2]}
})
const names=new Set(records.map(r=>r.name))
// Share the checked bytes with the Windows builder, including on dirty checkouts.
export const indexedFiles=new Map()
const text=new Map()
const icon='tools/stage.ico'
const cover='docs/luocheng.webp'
const highlights=['yiwai','diamond','overture','snow'].map(key=>'docs/highlights/'+key)
const gallery=new Set(highlights.flatMap(base=>[base+'.webp',base+'-still.webp']))
// The original author's three public images are the only approved PNGs.
const authorCodes=new Map([
  ['game/media/appreciation.png','bb54de9764f2b305fd1b5c1eb5c227305cd69ee660ea017d64ad88f91ad9926e'],
  ['game/media/douyin.png','1bce04b7641700bad4577935d4cbcbb9c5f6d51461e5767536cb50b084855f13'],
  ['game/media/wechat.png','ee029c97e2d24fd89e07d79cf885dcf1da475289810157352a0af4975113dfe9']
])
const art=new Set(['arches','bill','haze','lettering','masonry','nebula','palace','ruins','title','wood',
  ...Array.from({length:6},(_,i)=>'seal-'+(i+1))].map(n=>'game/media/'+n+'.webp'))
const required=['LICENSE','game/lib/LICENSE','package.json','package-lock.json','game/index.html',
  'game/main.cjs','game/bridge.cjs','game/figure-data.js','game/grip-data.js','tools/atelier/hm08-arms.json',
  'tools/build-win.mjs',icon,
  'README.md','CONTRIBUTING.md','THIRD_PARTY_NOTICES.md','.github/workflows/ci.yml',cover,...art,...gallery,...authorCodes.keys()]
for(const key of required)assert.ok(names.has(key),'Missing from Git: '+key)
const allowed=/^(?:LICENSE|game\/lib\/LICENSE|\.git(?:ignore|attributes)|package(?:-lock)?\.json|tools\/atelier\/hm08-arms\.json|[\w.-]+\.md|docs\/[\w./-]+\.(?:md|svg)|\.github\/[\w./-]+\.(?:md|yml|yaml)|(?:game|tools)\/[\w./-]+\.(?:[cm]?js|py|html|css|md)|tools\/mobile\/[\w./-]+\.(?:java|xml|m|plist))$/
const sensitive=/(?:-----BEGIN [\w ]*PRIVATE KEY-----|\b(?:sk-|gh[pousr]_|github_pat_)[a-zA-Z0-9_-]{24,}|(?:[A-Z]:[\\/](?:Users|Code)[\\/]|\/Users\/[^/]+\/)|\b\d{5,12}@(?:qq|163)\.com\b|data:(?:audio|video|image)\/[a-z.+-]+;base64,)/i
const batch=git(['cat-file','--batch'],{input:records.map(r=>r.hash+'\n').join('')})
let offset=0
for(const {hash,name} of records){
  const eol=batch.indexOf(10,offset)
  const [id,type,n]=batch.toString('ascii',offset,eol).split(' ')
  assert.ok(id===hash&&type==='blob'&&Number(n)<100*1024*1024,'Unexpected object or size: '+name)
  const raw=batch.subarray(eol+1,eol+1+Number(n))
  offset=eol+2+Number(n)
  indexedFiles.set(name,raw)
  if(name===icon){
    assert.equal(createHash('sha256').update(raw).digest('hex'),'a0a46fed36097912c244b808e1ac9a54e29f6667ce9d89648e3e2d8e600aa819','Check Windows icon')
    continue
  }
  if(authorCodes.has(name)){
    assert.equal(createHash('sha256').update(raw).digest('hex'),authorCodes.get(name),'Review author image change: '+name)
    continue
  }
  if(art.has(name)||name===cover||gallery.has(name)){
    assert.ok(raw.toString('ascii',0,4)==='RIFF'&&raw.toString('ascii',8,12)==='WEBP','Invalid WebP: '+name)
    if(gallery.has(name)&&!name.endsWith('-still.webp')){
      checkLoop(raw,name)
    }else if(!art.has(name)){
      // The cover and reduced-motion alternatives each contain one still frame.
      assert.ok(raw.length>=30&&raw.length<=1024*1024&&raw.readUInt32LE(4)+8===raw.length,'Invalid image size: '+name)
      assert.equal(raw.toString('ascii',12,16),'VP8 ','Use a still WebP without metadata: '+name)
      const bytes=raw.readUInt32LE(16)
      assert.equal(20+bytes+(bytes%2),raw.length)
      assert.equal(raw.toString('hex',23,26),'9d012a')
      const width=raw.readUInt16LE(26)&0x3fff,height=raw.readUInt16LE(28)&0x3fff
      if(name===cover)assert.ok(width>=1600&&width*2===height*5,'Use a 5:2 cover at least 1600 pixels wide')
      else assert.equal(width,2*height,'Expected a 2:1 still: '+name)
    }
    continue
  }
  assert.ok(allowed.test(name),'Unexpected file. Keep local assets and settings outside Git: '+name)
  const source=new TextDecoder('utf-8',{fatal:true}).decode(raw)
  assert.ok(!source.includes('\0')&&!sensitive.test(source),'Review binary content, secrets or local paths: '+name)
  if(name.endsWith('.svg'))assert.ok(!/<(?:script|image|foreignObject)\b|\bhref=["'](?!#)/i.test(source),name)
  if(name.endsWith('.json'))JSON.parse(source)
  if(raw.length<2*1024*1024)text.set(name,source)
}
function checkLoop(raw,name){
  assert.equal(raw.readUInt32LE(4)+8,raw.length,name)
  const chunks=[]
  for(let i=12;i<raw.length;){
    const size=raw.readUInt32LE(i+4)
    const end=i+8+size
    assert.ok(end+size%2<=raw.length,'Truncated WebP: '+name)
    chunks.push({type:raw.toString('ascii',i,i+4),data:raw.subarray(i+8,end)})
    i=end+size%2
  }
  const [header,animation,...frames]=chunks
  assert.equal(header?.type,'VP8X',name)
  const width=header.data.readUIntLE(4,3)+1,height=header.data.readUIntLE(7,3)+1
  assert.equal(width,2*height,'Expected a 2:1 loop: '+name)
  assert.equal(animation?.type,'ANIM',name)
  assert.equal(animation.data.readUInt16LE(4),0,'Loop must repeat: '+name)
  assert.ok(frames.length>1&&frames.every(f=>f.type==='ANMF'&&f.data.length>16&&f.data.readUIntLE(12,3)>0),
    'Expected timed animation frames: '+name)
}
function resolve(file,ref){
  const target=posix.normalize(posix.join(posix.dirname(file),ref.split('#')[0]))
  assert.ok(names.has(target),file+' references an untracked file: '+target)
}
for(const [file,src] of text){
  if(/\.[cm]?js$/.test(file)){
    for(const [,ref] of src.matchAll(/(?:\bfrom\s*|\bimport\s*|\b(?:require|import)\(\s*)['"](\.{1,2}\/[^'"\n]+)['"]/g))resolve(file,ref)
  }
  if(file.endsWith('.html')){
    for(const [,ref] of src.matchAll(/\b(?:src|href)=["']([^"']+)["']/g))if(!ref.startsWith('#'))resolve(file,ref)
  }
  if(file.endsWith('.md')){
    for(const [,ref] of src.matchAll(/\]\(([^) ]+)\)/g))if(!/^(?:https?:|#)/.test(ref))resolve(file,ref)
  }
}
for(const file of names){
  if(/^tools\/test-[\w-]+\.mjs$/.test(file))
    assert.ok(text.get('tools/tests.mjs').includes("'./"+posix.basename(file)+"'"),'Test not registered: '+file)
}
assert.ok(text.get('README.md').includes(']('+cover+')'),'Missing stage cover in README')
for(const kind of ['appreciation','douyin']){
  const path='game/media/'+kind+'.png'
  assert.ok(text.get('README.md').includes('<a href="'+path+'"><img src="'+path+'"'),'Missing author image or full-size link: '+kind)
}
for(const base of highlights){
  const readme=text.get('README.md')
  assert.ok(readme.includes('src="'+base+'.webp"')&&readme.includes('srcset="'+base+'-still.webp"'),
    'Missing animation or reduced-motion alternative: '+base)
}
const pkg=JSON.parse(text.get('package.json'))
const lock=JSON.parse(text.get('package-lock.json'))
assert.equal(pkg.license,'GPL-3.0-only')
assert.match(pkg.version,/^\d+\.\d+\.\d+$/)
assert.equal(lock.version,pkg.version)
assert.equal(lock.packages[''].version,pkg.version)
assert.deepEqual(lock.packages[''].dependencies,pkg.dependencies)
assert.deepEqual(lock.packages[''].devDependencies,pkg.devDependencies)
assert.equal(text.get('game/index.html').match(/id="releaseTag">([^<]+)</)?.[1],'v'+pkg.version,'Update the home page version')
assert.ok(text.get('README.md').includes('万兽之王实时舞台建模 v'+pkg.version+'.exe'),'Update the Windows instructions')
assert.ok(text.get('LICENSE').includes('Version 3, 29 June 2007'))
console.log('OK | '+names.size+' indexed files | '+art.size+' local textures | '+highlights.length+' stage loops and stills | '+authorCodes.size+' author images | publication checks')
