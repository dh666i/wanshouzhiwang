import {build} from 'esbuild'
import {indexedFiles} from './check-source.mjs'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {join,resolve,dirname,relative} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const source=k=>indexedFiles.get(k).toString()
export const pkg=JSON.parse(source('package.json'))
export const release=resolve('release','v'+pkg.version)
export const title='万兽之王实时舞台建模 v'+pkg.version
export const mobileDir=resolve('release','.mobile')
export async function mobile(out=mobileDir){
  const write=(key,data)=>{
    const path=join(out,key)
    mkdirSync(dirname(path),{recursive:true})
    writeFileSync(path,data)
  }
  // Classic scripts work in WKWebView with file URLs and no local HTTP server.
  // Bundle the entry in an async function so the small boot page can paint first.
  const adapter={name:'indexed-mobile',setup(b){
    b.onLoad({filter:/[\\/]game[\\/].*\.js$|[\\/]tools[\\/]mobile[\\/].*\.[mj]s$/},args=>{
      const key=relative(process.cwd(),args.path).replaceAll('\\','/')
      let code=source(key)
      if(key==='game/app.js'){
        const token='let test=false'
        assert(code.includes(token))
        code=code.replace(token,'export async function start(){\n'+token)+'\n}'
      }
      return {contents:code,loader:'js',resolveDir:dirname(args.path)}
    })
  }}
  const compiled=await build({
    entryPoints:['tools/mobile/entry.js'],
    write:false,bundle:true,format:'iife',target:['safari16.4','chrome109'],minify:true,
    define:{'import.meta.url':'document.baseURI'},plugins:[adapter],legalComments:'eof'
  })
  const textures={}
  for(const [key,data] of indexedFiles)if(/^game\/media\/[\w-]+\.webp$/.test(key)&&!key.endsWith('/title.webp')){
    textures[key.slice(11)]='data:'+'image/webp;base64,'+data.toString('base64')
  }
  write('stage.js',Buffer.concat([Buffer.from('window.stageTextures='+JSON.stringify(textures)+';\n'),compiled.outputFiles[0].contents]))
  const boot=source('game/boot.js').replace(/^import .+\n/,'')
    .replace(/await import\('\.\/app\.js'\)/,[
      "await new Promise((resolve,reject)=>{",
      "  const s=document.createElement('script');s.src='stage.js';s.onload=resolve;s.onerror=reject;document.head.append(s)",
      "})",
      '  await window.launchStage()'
    ].join('\n')).replace("window.concert.send('retry')",'location.reload()')
  write('boot.js',source('game/loading.js').replace('export function','function')+'\n;(async()=>{'+boot+'\n})()')
  const html=source('game/index.html')
    .replace('<head>','<head>\n<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover">')
    .replace("img-src 'self' data:","img-src 'self' data: blob:")
    .replace('<script type="module" src="boot.js">','<div id="joystick" aria-label="移动摇杆"><i></i></div><div id="rotate">请将设备转为横屏</div>\n<script src="boot.js">')
  assert(html.includes('id="joystick"')&&html.includes('v'+pkg.version))
  write('index.html',html)
  write('style.css',source('game/style.css')+'\n'+source('tools/mobile/mobile.css'))
  for(const [key,data] of indexedFiles)if(/^game\/media\/(title\.webp|[\w-]+\.png)$/.test(key))write(key.slice(5),data)
  for(const key of ['LICENSE','THIRD_PARTY_NOTICES.md','game/lib/LICENSE'])write('licenses/'+key.replaceAll('/','-'),indexedFiles.get(key))
  write('licenses/noble-hashes.txt',readFileSync('node_modules/@noble/hashes/LICENSE'))
  console.log('Offline mobile bundle',pkg.version,compiled.outputFiles[0].contents.length,'bytes')
}
if(resolve(process.argv[1])===fileURLToPath(import.meta.url))await mobile()
