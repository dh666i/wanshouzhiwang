import {indexedFiles} from './check-source.mjs'
import assert from 'node:assert/strict'

// ICO stores lossless PNGs at the original Windows icon sizes.
export function avatar(size=256){
  const ico=indexedFiles.get('tools/stage.ico')
  for(let i=0;i<ico.readUInt16LE(4);i++){
    const at=6+16*i
    if((ico[at]||256)!==size)continue
    const start=ico.readUInt32LE(at+12)
    const png=ico.subarray(start,start+ico.readUInt32LE(at+8))
    assert.equal(png.toString('ascii',1,4),'PNG')
    assert.equal(png.readUInt32BE(16),size)
    return png
  }
  throw Error('Missing icon size '+size)
}
