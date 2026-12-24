import * as T from './lib/three.module.min.js'
import {apron} from './layout.js'
import {linesByPart} from './lyric-times.js'

// Ganzhou BV1s1CMzdEgr P13 02:42 and P32 00:37 show two long-side panels.
// BV192CTzKEwt P2 25:00 and P5 43:00 show one centred on the short side.
// Mirror the observed faces. Dimensions and mounting heights are estimates.
export const lyricPanels=[]
for(const side of [-1,1]){
  for(const x of [-23,23])lyricPanels.push([x,2.02,side*(apron.depth/2+.16),side>0?0:Math.PI])
  lyricPanels.push([side*(apron.width/2+.16),2.02,0,side*Math.PI/2])
}

export function lyricAt(id,s){
  const lines=linesByPart[id+1]
  if(!lines)return ''
  let lo=0,hi=lines.length
  while(lo<hi){
    const mid=lo+hi>>1
    if(lines[mid][0]<=s)lo=mid+1
    else hi=mid
  }
  return lo?lines[lo-1][1]:''
}

export function buildLyrics(scene,box){
  const canvas=document.createElement('canvas')
  canvas.width=1536;canvas.height=160
  const ctx=canvas.getContext('2d',{alpha:false})
  ctx.font='600 124px "Microsoft YaHei","PingFang SC",sans-serif'
  ctx.textAlign='center'
  const map=new T.CanvasTexture(canvas)
  map.anisotropy=8
  // One shared mipmapped signal, updated only at a change of line. Leave
  // screen alpha at zero to keep text out of the simulated lamp bloom.
  const led=new T.ShaderMaterial({
    uniforms:{signal:{value:map}},
    vertexShader:`varying vec2 st;
      void main(){
        st=uv;
        gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 st;
      uniform sampler2D signal;
      void main(){
        vec2 cell=st*vec2(672.,70.);
        vec2 bar=abs(fract(cell)-.5);
        float dots=1.-smoothstep(.33,.5,max(bar.x,bar.y));
        float scale=max(fwidth(cell.x),fwidth(cell.y));
        float grid=mix(.5+.64*dots,1.,smoothstep(.18,.84,scale));
        float seams=smoothstep(.0,.025,abs(fract(st.x*12.)-.5));
        float ink=texture2D(signal,st).r;
        vec3 rgb=vec3(.001,.0011,.0014)+vec3(.76,.74,.71)*ink*grid;
        gl_FragColor=vec4(rgb*(.945+.055*seams),0.);
      }`
  })
  const w=9.6,h=1
  const signs=new T.InstancedMesh(new T.PlaneGeometry(w,h),led,lyricPanels.length)
  signs.name='Apron lyrics'
  const matrix=new T.Matrix4()
  lyricPanels.forEach(([x,y,z,angle],i)=>{
    const nx=Math.sin(angle),nz=Math.cos(angle)
    box(x-nx*.11,y,z-nz*.11,w+.19,h+.16,.2,0x111216,angle)
    for(const side of [-1,1])
      box(x-nx*.04,y+side*(h/2+.038),z-nz*.04,w+.16,.027,.089,0x303239,angle)
    signs.setMatrixAt(i,matrix.makeRotationY(angle).setPosition(x,y,z))
  })
  signs.layers.set(1)
  scene.add(signs)
  let current
  return q=>{
    const text=q.preview?'':lyricAt(q.part.id,q.s)
    if(text===current)return text
    current=text
    signs.visible=!!text
    if(text){
      ctx.fillStyle='black'
      ctx.fillRect(0,0,canvas.width,canvas.height)
      ctx.fillStyle='white'
      const m=ctx.measureText(text)
      const baseline=(canvas.height+m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5
      // Slightly condensed glyphs, with the text centred on each enclosure.
      ctx.fillText(text,canvas.width/2,baseline,Math.min(m.width*.72,canvas.width-60))
      map.needsUpdate=true
    }
    return text
  }
}
