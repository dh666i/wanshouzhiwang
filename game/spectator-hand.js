import * as T from './lib/three.module.min.js'
import {gripBytes,vertexCount} from './grip-data.js'

// Right hand and wrist are one continuous subdivision surface, with the
// source topology of the five nail beds retained. Decode on first use.
export function handGeometry(){
  const raw=atob(gripBytes),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0))
  const values=new DataView(bytes.buffer),p=new Float32Array(vertexCount*3)
  const skin=new Uint8Array(vertexCount*2)
  for(let i=0;i<vertexCount;i++){
    for(let k=0;k<3;k++)p[3*i+k]=values.getInt16(i*8+k*2,true)*.01
    skin.set(bytes.subarray(i*8+6,i*8+8),i*2)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(p,3))
  g.setAttribute('skinTone',new T.BufferAttribute(skin,2,true))
  g.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer,vertexCount*8),1))
  g.computeVertexNormals()
  return g
}

// A turned-in hem closes around the wrist. The elbow stays below the
// frame as the hand rolls about the axis of the handle.
export function sleeveGeometry(){
  const p=[],index=[],uv=[],sides=64
  const start=new T.Vector3(52,-43,65),axis=new T.Vector3(.74,-.96,1).normalize()
  const transverse=new T.Vector3(.96,.74,0).normalize()
  const inward=new T.Vector3().crossVectors(axis,transverse)
  const point=new T.Vector3()
  const profile=[[26,4,4],[12,26,16],[9,29,19],[9,31,21],[11,32,22],[14,32.5,22.5],
    [16,32.6,22.6],[17,32,22],[18,32,22],[19,32.9,23],[40,34,24],[44,34.5,24.5],
    [46,34,24],[48,35,25],[51,35,25],[54,39,28],[58,44,34],[64,46,36],[72,44,35],
    [85,47,38],[92,47,39],[98,45,38],[111,48,40],[130,49,42],[164,52,45],[210,56,48],
    [280,61,52],[360,67,57],[470,75,63]]
  for(const [j,[s,width,depth]] of profile.entries()){
    const fold=T.MathUtils.smoothstep(s,42,78)
    for(let i=0;i<=sides;i++){
      const a=i*2*Math.PI/sides
      const dr=fold*(Math.sin(5*a+s*.012)+.7*Math.sin(8*a-s*.026)+.45*Math.cos(12*a+.052*s))
      point.copy(start).addScaledVector(axis,s+2.6*fold*Math.sin(3*a))
        .addScaledVector(transverse,(width+dr)*Math.cos(a))
        .addScaledVector(inward,(depth+dr)*Math.sin(a))
      const bend=Math.max(0,s-54)
      point.y-=.67*bend
      point.z-=.31*bend
      const k=p.length/3
      p.push(...point.toArray())
      uv.push(i/sides,s)
      if(j&&i){
        const prev=k-sides-1
        index.push(prev-1,prev,k-1,k-1,prev,k)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}
