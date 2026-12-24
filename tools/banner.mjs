// Rebuild the repository illustration with the stage's own roof outlines.
import {writeFileSync} from 'node:fs'
import {inscription} from '../game/lettering.js'

const title=inscription.map(([, ...loops])=>loops.map(points=>'M'+points.join(' ')+'Z').join('')).join('')
const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('\n')
const line=(x,y,a,b)=>'M'+x+' '+y+'L'+a+' '+b
const beam=(x,y,a,b,w,tint)=>`<path fill="url(#${tint})" d="M${x} ${y}L${a-w} ${b}H${a+w}Z"/>`
const show=repeat(2,k=>{
  const side=k?1:-1
  return repeat(10,i=>{
    const x=804+side*(16+i*13)
    const a=804-side*(160+i*33)
    return beam(x,244,a,-44,15+i*2,k?'sky':'rose')+beam(x,133,a,323,15+i*1.8,k?'pink':'ice')
  })
})
const fans=repeat(9,i=>{
  const y=220+i*17
  return `<path d="M378 ${y-22}Q792 ${y+115} 1230 ${y-23}" stroke="${['#aaedf8','#ffa6ed','#ffe5bf'][i%3]}" stroke-width="${i*.32+1}" stroke-linecap="round" stroke-dasharray=".1 ${6+i*.6} .1 14 .1 5 .1 23" opacity="${.28+i*.055}"/>`
})
const slats=repeat(32,i=>`<path d="${line(667+i*8.8,154,667+i*8.8,228)}" opacity="${(.3+.25*Math.cos(i*.31)).toFixed(2)}"/>`)
const towers=repeat(4,i=>{
  const x=[494,605,1006,1118][i],y=i===1||i===2?150:184
  return `<g transform="translate(${x} ${y})">
    <path fill="#090818" stroke="#b8b6f0" stroke-width="0.8" d="M-15 -28L7 -30L17 -24V99L-7 102L-15 98Z"/>
    <path fill="url(#glass)" d="M-12 -25L6 -27V91L-12 93Z"/>
    <path fill="#63407d" d="M9 -26L15 -23V94L9 91Z"/>
    <path stroke="#ffe3ea" d="M-12 50L6 -17M-12 88L6 21"/>
  </g>`
})
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="360" viewBox="0 0 1200 360" role="img" aria-labelledby="title desc">
<title id="title">万兽之王 · 实时舞台模拟器</title>
<desc id="desc">金色顶棚题字，粉蓝光束在四座竖屏之间交汇，环形看台灯光亮起。项目概念插画。</desc>
<defs>
  <radialGradient id="night" cx=".68" cy=".55" r=".52"><stop stop-color="#7b416f"/><stop offset=".48" stop-color="#282249"/><stop offset="1" stop-color="#0a0a16"/></radialGradient>
  <linearGradient id="gold" x2=".15" y2="1"><stop stop-color="#fff3d5"/><stop offset=".52" stop-color="#ffdeaa"/><stop offset="1" stop-color="#cb9354"/></linearGradient>
  <linearGradient id="glass" x2=".25" y2="1"><stop stop-color="#86d4ff"/><stop offset=".25" stop-color="#48438f"/><stop offset=".62" stop-color="#ef5d9c"/><stop offset="1" stop-color="#ffd5b0"/></linearGradient>
  ${['sky','rose','ice','pink'].map((id,i)=>`<linearGradient id="${id}" x2="0" y1="${i<2?1:0}" y2="${i<2?0:1}">
    <stop stop-color="#fff9ed" stop-opacity=".95"/><stop offset=".38" stop-color="${['#5fbcff','#ef669e','#87c0ff','#fc82e0'][i]}" stop-opacity=".28"/><stop offset="1" stop-color="#bd99ff" stop-opacity="0"/>
  </linearGradient>`).join('')}
  <linearGradient id="shade"><stop stop-color="#0a0a16"/><stop offset=".25" stop-color="#0a0a16" stop-opacity=".93"/><stop offset=".48" stop-color="#0a0a16" stop-opacity="0"/></linearGradient>
  <filter id="glow" x="-.5" y="-.5" width="2" height="2"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<path fill="url(#night)" d="M0 0H1200V360H0Z"/>
<g fill="none">${fans}</g>
<g opacity=".8"><path d="M378 135Q806 294 1230 134" fill="none" stroke="#c090c6" stroke-width="2" stroke-dasharray="1 5"/></g>
<ellipse cx="804" cy="267" rx="221" ry="34" fill="#df609e" opacity=".4" filter="url(#glow)"/>
<ellipse cx="804" cy="266" rx="213" ry="26" fill="#0c091d" stroke="#ffc8aa" stroke-width="2" stroke-dasharray="1 6"/>
<path d="M638 251H970L920 278H686Z" fill="#402753" stroke="#fec7b4" stroke-width="2"/>
<path fill="#110f25" stroke="#ad8daf" d="M657 140H951V233H657Z"/>
<g stroke="url(#glass)" stroke-width="7">${slats}</g>
<path d="M660 187H951M660 208H951" stroke="#17132e" stroke-width="4"/>
<g id="light">${show}</g>
<use href="#light" filter="url(#glow)"/>
<path d="M642 128H966L943 119H665Z" fill="#17132a" stroke="#d9afd3"/>
<path d="M650 132H958M650 245H958" stroke="#fff9ed" stroke-width="4" stroke-dasharray="2 7"/>
<path transform="translate(745 83) scale(.074 .032) translate(-608 -76)" fill="#fc585e" fill-rule="evenodd" d="${title}"/>
${towers}
<path fill="url(#shade)" d="M0 0H1200V360H0Z"/>
<g font-family="Arial, sans-serif" fill="#f8d59e">
  <path d="M64 57H105" stroke="#f8d59e"/>
  <text x="119" y="61" font-size="13" letter-spacing="4">REALTIME STAGE</text>
  <path transform="translate(52 86) scale(.215 .174) translate(-608 -76)" fill="url(#gold)" fill-rule="evenodd" d="${title}"/>
  <text x="65" y="308" font-size="14" letter-spacing="4">WANSHOUZHIWANG</text>
  <text x="1129" y="38" font-size="11" letter-spacing="3" text-anchor="end" fill="#d8ccf2">360°  /  OPEN SOURCE</text>
</g>
</svg>\n`
writeFileSync(new URL('../docs/banner.svg',import.meta.url),svg)
