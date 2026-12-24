import {indexedFiles} from './check-source.mjs'
import {mobile,pkg,release,title} from './build-mobile.mjs'
import {avatar} from './build-icons.mjs'
import {execFileSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,readFileSync,writeFileSync,readdirSync,existsSync,copyFileSync,constants} from 'node:fs'
import {basename,join,resolve,delimiter} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const sdk=process.env.ANDROID_HOME||process.env.ANDROID_SDK_ROOT
const {STAGE_KEYSTORE:store,STAGE_STORE_PASS:password,...env}=process.env
assert(sdk,'Set ANDROID_HOME to the Android SDK directory')
assert(store&&existsSync(store)&&password,'Set STAGE_KEYSTORE and STAGE_STORE_PASS to sign the release')
delete process.env.STAGE_STORE_PASS
const tools=join(resolve(sdk),'build-tools','36.1.0')
const platform=join(resolve(sdk),'platforms','android-36','android.jar')
const tool=name=>join(tools,name+(process.platform==='win32'?'.exe':''))
const lib=name=>join(tools,'lib',name+'.jar')
const target=join(release,title+' Android.apk')
assert(!existsSync(target)&&!existsSync(target+'.sha256'),'Move the previous APK before building')
const [major,minor,patch]=pkg.version.split('.').map(Number)
assert(minor<100&&patch<100)
const versionCode=String(major*10000+minor*100+patch)
mkdirSync(release,{recursive:true})
const tmp=mkdtempSync(join(release,'.android-'))
const run=(cmd,...args)=>execFileSync(cmd,args,{cwd:tmp,env,stdio:'inherit'})
await mobile(join(tmp,'assets'))
mkdirSync(join(tmp,'res','drawable-nodpi'),{recursive:true})
writeFileSync(join(tmp,'res','drawable-nodpi','stage.png'),avatar())
for(const file of ['StageActivity.java','AndroidManifest.xml']){
  writeFileSync(join(tmp,file),indexedFiles.get('tools/mobile/'+file))
}
run(tool('aapt2'),'compile','--dir','res','-o','res.zip')
run(tool('aapt2'),'link','-I',platform,'--manifest','AndroidManifest.xml','--version-code',versionCode,
  '--version-name',pkg.version,'-A','assets','-o','base.apk','res.zip')
mkdirSync(join(tmp,'classes'))
run('javac','-encoding','UTF-8','-source','8','-target','8','-bootclasspath',
  [platform,join(tools,'core-lambda-stubs.jar')].join(delimiter),'-d','classes','StageActivity.java')
const classes=readdirSync(join(tmp,'classes'),{recursive:true}).filter(file=>file.endsWith('.class'))
run('java','-cp',lib('d8'),'com.android.tools.r8.D8','--min-api','28','--lib',platform,
  '--output','.',...classes.map(file=>join('classes',file)))
run(tool('aapt'),'add','base.apk','classes.dex')
run(tool('zipalign'),'-f','4','base.apk','aligned.apk')
execFileSync('java',['-jar',lib('apksigner'),'sign','--ks',resolve(store),'--ks-key-alias','stage',
  '--ks-pass','env:STAGE_STORE_PASS','--key-pass','env:STAGE_STORE_PASS','--v4-signing-enabled','false',
  '--out','signed.apk','aligned.apk'],{cwd:tmp,env:{...env,STAGE_STORE_PASS:password},stdio:'inherit'})
run('java','-jar',lib('apksigner'),'verify','--verbose','--print-certs','signed.apk')
run(tool('zipalign'),'-c','4','signed.apk')
const badging=execFileSync(tool('aapt'),['dump','badging','signed.apk'],{cwd:tmp,env,encoding:'utf8'})
assert(badging.includes("package: name='cn.chichi.wanshouzhiwang' versionCode='"+versionCode+"' versionName='"+pkg.version+"'"))
assert(badging.includes("launchable-activity: name='cn.chichi.wanshouzhiwang.StageActivity'"))
assert(!badging.includes('uses-permission:'))
console.log(badging.split('\n').filter(line=>/^(package:|sdkVersion|targetSdkVersion|launchable-activity|uses-gl-es)/.test(line)).join('\n'))
copyFileSync(join(tmp,'signed.apk'),target,constants.COPYFILE_EXCL)
const digest=createHash('sha256').update(readFileSync(target)).digest('hex')
writeFileSync(target+'.sha256',digest+'  '+basename(target)+'\n',{flag:'wx'})
console.log('Android APK SHA256',digest)
