import {indexedFiles} from './check-source.mjs'
import {writeApp} from './desktop-archive.mjs'
import {avatar} from './build-icons.mjs'
import {packager} from '@electron/packager'
import {execFileSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,readFileSync,writeFileSync,existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

assert.equal(process.platform,'darwin','Build on macOS with Xcode command line tools')
const run=(cmd,...args)=>execFileSync(cmd,args,{stdio:'inherit'})
const pkg=JSON.parse(indexedFiles.get('package.json'))
const name='万兽之王',version=pkg.version
const dest=resolve('release','v'+version)
mkdirSync(dest,{recursive:true})
const target=join(dest,'万兽之王实时舞台建模 v'+version+' macOS Universal.zip')
assert(!existsSync(target),'Move the previous build first')
const tmp=mkdtempSync(join(dest,'.mac-'))
const archive=join(tmp,'app.asar')
await writeApp(archive)
const icons=join(tmp,'Stage.iconset')
mkdirSync(icons)
const png=join(tmp,'avatar.png'),icns=join(tmp,'Stage.icns')
writeFileSync(png,avatar())
for(const base of [16,32,128,256,512]){
  for(const scale of [1,2]){
    const size=base*scale
    const out=join(icons,'icon_'+base+'x'+base+(scale===2?'@2x':'')+'.png')
    if(size<=256)writeFileSync(out,avatar(size))
    else run('sips','-z',String(size),String(size),png,'--out',out)
  }
}
run('iconutil','-c','icns',icons,'-o',icns)
const [dir]=await packager({
  dir:process.cwd(),out:tmp,prebuiltAsar:archive,name,appVersion:version,buildVersion:version,
  platform:'darwin',arch:'universal',icon:icns,appBundleId:'cn.henng.wanshouzhiwang',
  electronVersion:pkg.devDependencies.electron,
  download:{checksums:JSON.parse(readFileSync('node_modules/electron/checksums.json'))},
  extendInfo:{NSBluetoothAlwaysUsageDescription:'仅在你主动连接宝宝剑时使用蓝牙，同步现场灯光。',
    NSBluetoothPeripheralUsageDescription:'连接你选择的宝宝剑以同步灯光。',
    NSHighResolutionCapable:true,LSApplicationCategoryType:'public.app-category.entertainment'}
})
const app=join(dir,name+'.app')
run('codesign','--force','--deep','--sign','-','--timestamp=none',app)
run('codesign','--verify','--deep','--strict','--verbose=2',app)
const min=execFileSync('plutil',['-extract','LSMinimumSystemVersion','raw',join(app,'Contents/Info.plist')],{encoding:'utf8'}).trim()
console.log('macOS minimum',min)
for(const project of ['LICENSE','THIRD_PARTY_NOTICES.md'])writeFileSync(join(dir,project==='LICENSE'?'GPL-3.0.txt':project),indexedFiles.get(project))
for(const mod of ['yauzl','pend'])writeFileSync(join(dir,mod+'-LICENSE.txt'),readFileSync('node_modules/'+mod+'/LICENSE'))
writeFileSync(join(dir,'开始使用.txt'),[
  '万兽之王实时舞台建模 v'+version+'  |  Mac 通用版',
  '适用于 macOS '+min+' 及以上版本的 Apple 芯片和 Intel Mac。需要 WebGL 2 支持。',
  '用访达解压 ZIP，拖动「万兽之王.app」到「应用程序」，双击打开。无需安装 Node.js。',
  '应用采用本地临时签名，未经 Apple Developer ID 签名和公证。系统可能限制首次打开，请核对来源并遵循系统安全提示。',
  '点「进入现场」可离线观看静音舞美。长时间或强烈闪光可能引发不适，可在设置中降低频闪。',
  '如有授权的完整素材包，在首页点「导入资源包」，选择 ZIP 或已解压的素材文件夹。解压需要 16 GB 可用空间。',
  '按 G 选曲，Z 选座，H 查看说明。按 Control + Command + F 切换全屏，Command + Q 退出。',
  '本项目为非官方模拟器，源码遵循 GPL-3.0-only。https://github.com/dh666i/wanshouzhiwang',''
].join('\n'))
run('ditto','-c','-k','--norsrc','--keepParent',dir,target)
const unpack=join(tmp,'verified')
run('ditto','-x','-k',target,unpack)
const copy=join(unpack,dir.split('/').at(-1),name+'.app')
run('codesign','--verify','--deep','--strict',copy)
for(const bin of ['MacOS/'+name,'Frameworks/Electron Framework.framework/Electron Framework']){
  run('lipo',join(copy,'Contents',bin),'-verify_arch','arm64','x86_64')
}
const sha=createHash('sha256').update(readFileSync(target)).digest('hex')
console.log('ZIP SHA256',sha)
writeFileSync(target+'.sha256',sha+'  '+target.split('/').at(-1)+'\n')
if(process.env.STAGE_SMOKE==='1'){
  const {_electron}=await import('playwright-core')
  const exe=join(copy,'Contents/MacOS',name)
  const live=await _electron.launch({executablePath:exe,args:['--user-data-dir='+join(tmp,'profile'),'--mute-audio','--disable-background-networking','--use-angle=swiftshader','--enable-unsafe-swiftshader'],timeout:45000})
  try{
    const page=await live.firstWindow({timeout:30000})
    page.on('pageerror',e=>console.error(e.message.slice(0,300)))
    page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,260))})
    await page.waitForFunction(()=>!document.querySelector('#boot')||document.querySelector('#boot.failed'),null,{timeout:160000})
    const failed=await page.locator('#boot.failed').count()
    if(failed)throw Error(await page.locator('#bootPhase').innerText())
    assert.equal(await page.locator('#releaseTag').textContent(),'v'+version)
    await page.locator('#packButton').click()
    assert(await page.locator('#pack[open]').isVisible())
    await page.locator('#packBack').click()
    await page.locator('[data-do=enter]').click()
    await page.waitForFunction(()=>document.getElementById('scrub').valueAsNumber>.1)
    console.log('Mac smoke passed',process.arch,await page.title())
  }finally{await live.close()}
}
