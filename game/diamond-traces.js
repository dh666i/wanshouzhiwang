import * as T from './lib/three.module.min.js'

// Cuts measured on the rectified 24 fps wall. Work in source pixels, Y down.
// Each frame is independent so jumping backwards gives exactly the same marks.
export function traceShot(tick){
  if(tick<3750||tick>=4464)return ''
  if(tick<4085)return 'flare'
  if(tick<4275)return 'rain'
  return 'slant'
}

export function diamondTraces(w,h){
  const layer=document.createElement('canvas')
  layer.width=w*4;layer.height=h*4
  const ctx=layer.getContext('2d',{alpha:false})
  ctx.scale(4,4)
  const texture=new T.CanvasTexture(layer)
  texture.anisotropy=4
  const luma=new Uint16Array(w*h)
  function draw(source,tick){
    const shot=traceShot(tick)
    if(!shot)return 0
    const pixels=source.getImageData(0,0,w,h).data
    const rain=shot==='rain',flare=shot==='flare'
    let sx=0,sy=0,sum=0
    for(let i=0,k=0;i<luma.length;i++,k+=4){
      const g=pixels[k+1]
      luma[i]=pixels[k]+3*g
      if(flare&&g>148&&i%w>300&&i%w<490){
        const weight=(g-148)**2
        sx+=(i%w)*weight;sy+=Math.floor(i/w)*weight;sum+=weight
      }
    }
    const cx=sum?sx/sum:399,cy=sum?sy/sum:74
    ctx.clearRect(0,0,w,h)
    ctx.globalCompositeOperation='lighter'
    // Reject broad white patches and compression noise. Subpixel centroids
    // keep the sharp tips registered with the flares through camera shake.
    const row=rain?135:h-5
    for(let y=5;y<row;y++)for(let x=5;x<w-5;x++){
      const i=y*w+x,m=luma[i]
      if(m<244||m<luma[i-1]||m<=luma[i+1]||m<luma[i-w]||m<=luma[i+w])continue
      if(m<luma[i-w-1]||m<luma[i-w+1]||m<luma[i+w-1]||m<luma[i+w+1])continue
      const dx=m-.5*(luma[i-5]+luma[i+5])
      const dy=m-.5*(luma[i-w*5]+luma[i+w*5])
      const strength=Math.min(1,(Math.max(dx,dy)-42)/330,(m-232)/430)
      if(strength<.06||pixels[i*4]<pixels[i*4+1])continue
      const px=x+.5+.5*(luma[i+1]-luma[i-1])/Math.max(1,2*m-luma[i+1]-luma[i-1])
      const py=y+.5+.5*(luma[i+w]-luma[i-w])/Math.max(1,2*m-luma[i+w]-luma[i-w])
      const r=Math.hypot(px-cx,py-cy)
      if(flare&&r<14)continue
      // The third shot has streaks converging above the right edge and
      // pale set pieces below. Do not draw streaks through the set.
      if(!flare&&!rain&&(pixels[i*4+2]>pixels[i*4+1]*.72||py>118))continue
      const angle=flare?Math.atan2(py-cy,px-cx):rain?Math.PI/2:Math.atan2(py+590,px-710)
      const ax=Math.cos(angle),ay=Math.sin(angle)
      // Follow the colour ridge back from the head. Let weak, isolated
      // pinpoints stay small instead of making a row of identical comets.
      const limit=rain?28:flare?Math.min(.55*r,32):51
      let span=2
      for(let offset=3;offset<limit;offset+=2){
        const tx=Math.floor(px-ax*offset),ty=Math.floor(py-ay*offset)
        if(tx<0||ty<0||tx>=w||ty>=h)break
        if(luma[ty*w+tx]<m*(rain ? .23 : .36))break
        span=offset
      }
      span+=strength*(rain?4:3)
      const tailX=px-ax*span,tailY=py-ay*span
      ctx.globalAlpha=strength
      const falloff=ctx.createLinearGradient(tailX,tailY,px,py)
      falloff.addColorStop(0,'#ff420000')
      falloff.addColorStop(.65,'#ff8a2973')
      falloff.addColorStop(1,'#ffcd89df')
      ctx.fillStyle=falloff
      const size=(rain ? .44 : .27)+strength*.34
      ctx.beginPath()
      ctx.moveTo(tailX,tailY)
      ctx.lineTo(px+ay*size,py-ax*size)
      ctx.lineTo(px-ay*size,py+ax*size)
      ctx.fill()
      ctx.fillStyle='#fff6da'
      ctx.beginPath()
      ctx.ellipse(px,py,size*(rain?1.65:2.55),size,angle,0,2*Math.PI)
      ctx.fill()
    }
    ctx.globalAlpha=1
    texture.needsUpdate=true
    return 1
  }
  return {draw,texture}
}
