// Read the actual Git index so ignored local media and unstaged edits can't
// hide what a pull request will publish. No network or media pack required.
import {execFileSync} from 'node:child_process'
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
const text=new Map()
const cover='docs/luocheng.webp'
const art=new Set(['arches','bill','haze','lettering','masonry','nebula','palace','ruins','title','wood',
  ...Array.from({length:6},(_,i)=>'seal-'+(i+1))].map(n=>'game/media/'+n+'.webp'))
const required=['LICENSE','game/lib/LICENSE','package.json','package-lock.json','game/index.html',
  'game/main.cjs','game/bridge.cjs','game/figure-data.js','game/grip-data.js','tools/atelier/hm08-arms.json',
  'README.md','CONTRIBUTING.md','THIRD_PARTY_NOTICES.md','.github/workflows/ci.yml',cover,...art]
for(const key of required)assert.ok(names.has(key),'Missing from Git: '+key)
const allowed=/^(?:LICENSE|game\/lib\/LICENSE|\.git(?:ignore|attributes)|package(?:-lock)?\.json|tools\/atelier\/hm08-arms\.json|[\w.-]+\.md|docs\/[\w./-]+\.(?:md|svg)|\.github\/[\w./-]+\.(?:md|yml|yaml)|(?:game|tools)\/[\w./-]+\.(?:[cm]?js|py|html|css|md))$/
const sensitive=/(?:-----BEGIN [\w ]*PRIVATE KEY-----|\b(?:sk-|gh[pousr]_|github_pat_)[a-zA-Z0-9_-]{24,}|(?:[A-Z]:[\\/](?:Users|Code)[\\/]|\/Users\/[^/]+\/)|\b\d{5,12}@(?:qq|163)\.com\b|data:(?:audio|video|image)\/[a-z.+-]+;base64,)/i
const batch=git(['cat-file','--batch'],{input:records.map(r=>r.hash+'\n').join('')})
let offset=0
for(const {hash,name} of records){
  const eol=batch.indexOf(10,offset)
  const [id,type,n]=batch.toString('ascii',offset,eol).split(' ')
  assert.ok(id===hash&&type==='blob'&&Number(n)<100*1024*1024,'Unexpected object or size: '+name)
  const raw=batch.subarray(eol+1,eol+1+Number(n))
  offset=eol+2+Number(n)
  if(art.has(name)||name===cover){
    assert.ok(raw.toString('ascii',0,4)==='RIFF'&&raw.toString('ascii',8,12)==='WEBP','Invalid WebP: '+name)
    if(name===cover){
      // The homepage uses a single lossy VP8 frame without animation or metadata.
      assert.ok(raw.length>=30&&raw.length<=1024*1024&&raw.readUInt32LE(4)+8===raw.length,'Invalid cover size')
      assert.equal(raw.toString('ascii',12,16),'VP8 ','Use a still WebP without metadata')
      const bytes=raw.readUInt32LE(16)
      assert.equal(20+bytes+(bytes%2),raw.length)
      assert.equal(raw.toString('hex',23,26),'9d012a')
      const width=raw.readUInt16LE(26)&0x3fff,height=raw.readUInt16LE(28)&0x3fff
      assert.ok(width>=1600&&width*2===height*5,'Use a 5:2 cover at least 1600 pixels wide')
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
assert.equal(JSON.parse(text.get('package.json')).license,'GPL-3.0-only')
assert.ok(text.get('LICENSE').includes('Version 3, 29 June 2007'))
console.log('OK | '+names.size+' indexed files | '+art.size+' local textures | references, test registration and publication checks')
