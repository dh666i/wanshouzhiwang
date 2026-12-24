import {_electron} from 'playwright-core'
import {execFileSync} from 'node:child_process'
import {readFileSync,mkdtempSync,readdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'

const {version}=JSON.parse(readFileSync('package.json'))
const folder=resolve('release','v'+version)
const zip=join(folder,'万兽之王实时舞台建模 v'+version+' macOS Universal.zip')
const tmp=mkdtempSync(join(folder,'.smoke-'))
execFileSync('ditto',['-x','-k',zip,tmp])
const dir=readdirSync(tmp).find(n=>n.endsWith('-darwin-universal'))
const executablePath=join(tmp,dir,'万兽之王.app','Contents','MacOS','万兽之王')

// Prefer the same GPU settings as a normal launch. Fallbacks are scoped to
// the disposable test profiles, never to the app or the user's preferences.
async function check(label,flags){
  const args=['--user-data-dir='+join(tmp,label),'--mute-audio','--disable-background-networking',...flags]
  const live=await _electron.launch({executablePath,args,timeout:45000})
  try{
    const page=await live.firstWindow({timeout:30000})
    page.on('pageerror',e=>console.error(e.message.slice(0,300)))
    page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,420))})
    const gpu=await live.evaluate(({app})=>app.getGPUFeatureStatus())
    console.log('Mac graphics',label,gpu.webgl,gpu.webgl2,gpu.gpu_compositing)
    await page.waitForFunction(()=>!document.querySelector('#boot')||document.querySelector('#boot.failed'),null,{timeout:160000})
    assert.equal(await page.locator('#releaseTag').textContent(),'v'+version)
    if(await page.locator('#boot.failed').count()){
      const message=await page.locator('#bootPhase').innerText()
      if(!message.includes('WebGL')||await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')))throw Error(message)
      console.warn('WebGL 2 unavailable on a blank canvas with',label)
      return false
    }
    await page.locator('#packButton').click()
    assert(await page.locator('#pack[open]').isVisible())
    await page.locator('#packBack').click()
    await page.locator('[data-do=enter]').click()
    await page.waitForFunction(()=>document.getElementById('scrub').valueAsNumber>.1)
    console.log('Mac smoke passed',label,process.arch,await page.title())
    return true
  }finally{await live.close()}
}
const soft=['--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-compositing']
const ok=await check('default',[])||
  await check('software',[...soft,'--use-angle=swiftshader'])||
  await check('webgl',[...soft,'--use-angle=swiftshader-webgl'])
assert(ok,'Mac runner could not create a WebGL 2 context, even on a blank canvas')
