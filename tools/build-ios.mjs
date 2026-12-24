import {indexedFiles} from './check-source.mjs'
import {mobile,pkg,release,title} from './build-mobile.mjs'
import {avatar} from './build-icons.mjs'
import {execFileSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,readFileSync,writeFileSync,existsSync} from 'node:fs'
import {basename,join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {PNG} from 'pngjs'

assert.equal(process.platform,'darwin','Build the iOS device app with Xcode on macOS')
const run=(cmd,...args)=>execFileSync(cmd,args,{stdio:'inherit'})
const read=(...args)=>execFileSync('xcrun',args,{encoding:'utf8'}).trim()
const target=join(release,title+' iOS unsigned.ipa')
assert(!existsSync(target),'Move the previous IPA before building')
mkdirSync(release,{recursive:true})
const tmp=mkdtempSync(join(release,'.ios-')),payload=join(tmp,'Payload')
const app=join(payload,'Stage.app'),binary=join(app,'Stage')
await mobile(join(app,'WebAssets'))
const sdk=read('--sdk','iphoneos','--show-sdk-path')
const version=read('--sdk','iphoneos','--show-sdk-version')
const minimum='16.4'
const source=join(tmp,'Stage.m')
writeFileSync(source,indexedFiles.get('tools/mobile/Stage.m'))
run('xcrun','--sdk','iphoneos','clang','-arch','arm64','-isysroot',sdk,'-miphoneos-version-min='+minimum,
  '-fobjc-arc','-fmodules','-Os','-Wl,-dead_strip','-framework','UIKit','-framework','Foundation',
  '-framework','AVFAudio','-framework','WebKit',source,'-o',binary)
const orientations=['UIInterfaceOrientationLandscapeLeft','UIInterfaceOrientationLandscapeRight']
const icons=files=>({CFBundlePrimaryIcon:{CFBundleIconFiles:files,UIPrerenderedIcon:true}})
const info={
  CFBundleDisplayName:'万兽之王',CFBundleName:'Stage',CFBundleExecutable:'Stage',
  CFBundleDevelopmentRegion:'zh_CN',CFBundleIdentifier:'cn.chichi.wanshouzhiwang',
  CFBundlePackageType:'APPL',CFBundleInfoDictionaryVersion:'6.0',
  CFBundleShortVersionString:pkg.version,CFBundleVersion:pkg.version,
  CFBundleSupportedPlatforms:['iPhoneOS'],DTPlatformName:'iphoneos',DTSDKName:'iphoneos'+version,
  LSRequiresIPhoneOS:true,MinimumOSVersion:minimum,UIDeviceFamily:[1,2],
  UIRequiredDeviceCapabilities:['arm64'],UIRequiresFullScreen:true,UIUserInterfaceStyle:'Dark',
  UISupportedInterfaceOrientations:orientations,'UISupportedInterfaceOrientations~ipad':orientations,
  UILaunchScreen:{},UIStatusBarHidden:true,CFBundleIcons:icons(['AppIcon60x60']),
  'CFBundleIcons~ipad':icons(['AppIcon60x60','AppIcon76x76','AppIcon83.5x83.5']),
  UIApplicationSceneManifest:{UIApplicationSupportsMultipleScenes:false,UISceneConfigurations:{
    UIWindowSceneSessionRoleApplication:[{UISceneConfigurationName:'Venue',UISceneDelegateClassName:'VenueScene'}]}}
}
const original=PNG.sync.read(avatar())
for(const [file,size] of [['60x60@2x',120],['60x60@3x',180],['76x76',76],['76x76@2x',152],['83.5x83.5@2x',167]]){
  const img=new PNG({width:size,height:size})
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)*256/size-.5,v=(y+.5)*256/size-.5
    const sx=Math.floor(u),sy=Math.floor(v),fx=u-sx,fy=v-sy
    for(let k=0;k<3;k++){
      const p=(dx,dy)=>original.data[4*((sy+dy)*256+sx+dx)+k]
      img.data[4*(y*size+x)+k]=Math.round((1-fy)*((1-fx)*p(0,0)+fx*p(1,0))+fy*((1-fx)*p(0,1)+fx*p(1,1)))
    }
    img.data[4*(y*size+x)+3]=255
  }
  writeFileSync(join(app,'AppIcon'+file+'.png'),PNG.sync.write(img,{colorType:2}))
}
writeFileSync(join(tmp,'info.json'),JSON.stringify(info))
run('plutil','-convert','binary1','-o',join(app,'Info.plist'),join(tmp,'info.json'))
run('plutil','-lint',join(app,'Info.plist'))
run('lipo',binary,'-verify_arch','arm64')
const platform=read('vtool','-show-build',binary)
assert.match(platform,/platform IOS\b/)
console.log(platform)
run('otool','-L',binary)
run('ditto','-c','-k','--norsrc','--keepParent',payload,target)
run('unzip','-tq',target)
const digest=createHash('sha256').update(readFileSync(target)).digest('hex')
writeFileSync(target+'.sha256',digest+'  '+basename(target)+'\n')
console.log('Device IPA requires signing',digest)
