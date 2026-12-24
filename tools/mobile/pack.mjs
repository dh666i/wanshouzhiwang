import {sha256} from '@noble/hashes/sha2.js'
import {bytesToHex} from '@noble/hashes/utils.js'

const fingerprint='91e7f1d70a9eaac24fe8051ec5ce4f07cd67cefa68f6e79bcdf9c78d9b22a19f'
const text=new TextDecoder('utf-8',{fatal:true})
function check(ok){
  if(!ok)throw Error('请选择与此版本匹配的完整演出 ZIP 原文件。')
}
function view(bytes){
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  return {u16:i=>v.getUint16(i,true),u32:i=>v.getUint32(i,true),u64:i=>Number(v.getBigUint64(i,true))}
}
async function bytes(file,offset,n){
  check(Number.isSafeInteger(offset)&&offset>=0&&offset+n<=file.size&&n<=1048576)
  const buf=new Uint8Array(await file.slice(offset,offset+n).arrayBuffer())
  check(n===buf.length)
  return buf
}

// The v1 pack is a stored, single-disk ZIP64. Reject data descriptors, encrypted
// entries, overlap, unexpected names and size changes before creating blob URLs.
export async function indexPack(file,progress=()=>{},signal){
  check(file.size>0xffffffff)
  const tail=view(await bytes(file,file.size-98,98))
  check(tail.u32(0)===0x06064b50&&tail.u64(4)===44&&tail.u32(56)===0x07064b50&&
    tail.u32(76)===0x06054b50&&tail.u16(96)===0&&tail.u64(32)===221&&tail.u64(64)===file.size-98)
  const directory=tail.u64(48),length=tail.u64(40)
  check(length<65536&&directory+length===file.size-98)
  const buf=await bytes(file,directory,length),v=view(buf),records=new Map()
  let p=0
  for(let i=0;i<221;i++){
    check(p+46<=length&&v.u32(p)===0x02014b50&&!(v.u16(p+8)&~0x800)&&v.u16(p+10)===0)
    const size=v.u32(p+24),n=v.u16(p+28),extra=v.u16(p+30),comment=v.u16(p+32)
    const name=text.decode(buf.subarray(p+46,p+46+n))
    let start=v.u32(p+42)
    const end=p+46+n
    check(size===v.u32(p+20)&&!records.has(name)&&n<200&&end+extra+comment<=length)
    if(start===0xffffffff){
      check(extra===12&&v.u16(end)===1&&v.u16(end+2)===8)
      start=v.u64(end+4)
    }
    records.set(name,{name,start,size,n})
    p=end+extra+comment
  }
  check(p===length&&records.has('manifest.json'))
  const ordered=[...records.values()].sort((a,b)=>a.start-b.start)
  let previous=0,done=0
  for(const r of ordered){
    if(signal?.aborted)throw new DOMException('Cancelled','AbortError')
    check(r.start===previous)
    const header=await bytes(file,r.start,30+r.n),h=view(header)
    check(h.u32(0)===0x04034b50&&!(h.u16(6)&~0x800)&&!h.u16(8)&&h.u32(18)===r.size&&
      h.u32(22)===r.size&&h.u16(26)===r.n&&text.decode(header.subarray(30))===r.name)
    r.offset=r.start+30+r.n+h.u16(28)
    previous=r.offset+r.size
    check(previous<=directory)
    progress(++done/221)
  }
  check(previous===directory)
  const get=(r,type)=>file.slice(r.offset,r.offset+r.size,type)
  const m=records.get('manifest.json')
  check(m.size<65536)
  const raw=await bytes(file,m.offset,m.size)
  check(bytesToHex(sha256(raw))===fingerprint)
  const {entries,format}=JSON.parse(text.decode(raw))
  check(format==='wanshouzhiwang-v1'&&Object.keys(entries).length===220)
  const files=new Map()
  for(const [name,[size,hash]] of Object.entries(entries)){
    const r=records.get(name)
    check(r&&size===r.size)
    const type={webp:'image/webp',png:'image/png',mp4:'video/mp4',webm:'video/webm',m4a:'audio/mp4',json:'application/json'}[name.split('.').pop()]
    check(type)
    const slice=get(r,type)
    if(name==='captions.json'||name.startsWith('art/')){
      check(size<4194304&&bytesToHex(sha256(new Uint8Array(await slice.arrayBuffer())))===hash)
    }
    files.set(name,slice)
  }
  return files
}

export async function openPack(file,progress,signal){
  const files=await indexPack(file,progress,signal)
  const captions=JSON.parse(await files.get('captions.json').text())
  const audio={},art={},screens=[],urls=[]
  const dispose=()=>urls.forEach(url=>URL.revokeObjectURL(url))
  try{
    for(const [path,blob] of files){
      if(path==='captions.json')continue
      const [type,name]=path.split('/')
      const url=URL.createObjectURL(blob)
      urls.push(url)
      if(type==='screens')screens.push({name,size:blob.size,url})
      else (type==='audio'?audio:art)[name]=url
    }
    return {audio,art,screens,captions,dispose}
  }catch(e){dispose();throw e}
}
