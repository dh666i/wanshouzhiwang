import * as T from './lib/three.module.min.js'
import {seals} from './seals.js'

// One atlas for the six portrait symbols, the printed characters and the
// crown. The image is built once, only if the live finale is requested.
export function chapterAtlas(marks){
  const size=384,canvas=document.createElement('canvas')
  canvas.width=size*6
  canvas.height=size*3
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#000'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.fillStyle='#fff'
  ctx.font='330px "Songti SC", SimSun, "Noto Serif CJK SC", serif'
  ctx.textAlign='center'
  for(const {index:i,name} of seals){
    const x=i*size
    ctx.drawImage(marks[i].image,x,0,size,size)
    const m=ctx.measureText(name)
    ctx.fillText(name,x+size/2,size*1.5+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2)
  }
  ctx.translate(size/2,size*2.5)
  // Mirrored filigree and a faceted centre stone, drawn in a single cell.
  const gold=ctx.createLinearGradient(0,-170,0,140)
  for(const [at,col] of [[0,'#fffbe3'],[.32,'#a77431'],[.5,'#fffef2'],[.66,'#91602c'],[.83,'#ffeeb1'],[1,'#ab7950']])
    gold.addColorStop(at,col)
  ctx.lineJoin='round'
  for(const sign of [-1,1]){
    ctx.save()
    ctx.scale(sign,1)
    ctx.strokeStyle=gold
    for(const [width,d] of [
      [10,'M0 -154 Q22 -88 72 -110 Q69 -32 140 -95 L120 98 Q78 126 0 104'],
      [6,'M0 -126 Q58 -46 111 -48 L135 38 Q159 95 99 111 Q40 126 0 84'],
      [8,'M0 -38 Q64 -61 120 -1 Q129 64 79 88 Q32 102 29 58 C30 13 94 13 81 52 Q72 78 54 50'],
      [5,'M0 94 C68 18 31 -41 102 -11 Q130 9 98 31 M0 79 Q63 145 124 75'],
      [4,'M0 -153 L24 -70 L0 -44 M18 -42 L62 -86 L70 -35 M92 -34 L123 -64 L111 -10']
    ]){
      ctx.lineWidth=width
      ctx.stroke(new Path2D(d))
    }
    ctx.fillStyle=gold
    for(const [x,y,r] of [[0,-151,9],[72,-107,6],[139,-95,7],[0,86,8],[95,96,6],[58,-9,7]]){
      ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill()
    }
    ctx.restore()
  }
  ctx.fillStyle='#eb1604'
  ctx.fill(new Path2D('M0 -37 L35 0 L0 64 L-35 0 Z'))
  ctx.fillStyle='#ffba32'
  ctx.fill(new Path2D('M0 -26 L16 10 L0 45 L-15 8 Z'))
  const atlas=new T.CanvasTexture(canvas)
  atlas.anisotropy=4
  return atlas
}

export const chapterFilm=`
  uniform vec3 chapter; // cue, elapsed seconds, fade
  uniform sampler2D chapterArt;
  vec3 chapterGrid(vec2 uv,float side,float age,float smoke){
      // Converging shafts cross the grid on the whole 19.1 metre canvas.
      vec2 origin=vec2(.19+.068*sin(age*.71),.51+.065*cos(.88*age));
      vec2 beam=uv-origin;
      vec2 grid=uv*vec2(mix(42.,21.,side),15.);
      float r=hashCell(floor(grid));
      vec2 d=fract(grid)-.5;
      float mesh=1.-.87*smoothstep(.37,.5,max(abs(d.x),abs(d.y)));
      float flow=pow(.5+.5*cos(23.*uv.x-age*3.6+15.*r),6.);
      float glow=falloff(beam.y-.08*sin(beam.x*12.+age),8.);
      vec3 rays=vec3(.91,.012,.059)*glow*(.13+.57*flow);
      vec2 pixel=fwidth(beam);
      for(int j=0;j<11;j++){
        float i=float(j),slope=.77*sin(1.78*i+age*(.29+.035*i));
        float line=beam.y-slope*beam.x;
        vec3 colour=mix(vec3(.98,.02,.065),vec3(.32,.62,1.),step(.36,fract(i*.37)));
        float cover=lineCoverage(line,.0022,pixel.y+abs(slope)*pixel.x);
        rays+=colour*(cover+.29*falloff(line,73.))*(.37+flow);
      }
      return rays*mesh*smoothstep(-.14,.07,beam.x)*(.29+.86*smoke);
  }
  vec3 chapterCurtain(vec2 uv,float side,float age,float smoke){
      // A dark opening in the top curtain and a separate stepped lower strip.
      float edge=abs(uv.x-.5);
      float open=.27+.034*sin(.75*age)+.047*(smoke-.5);
      float curtain=smoothstep(open-.018,open+.012,edge);
      float grain=texture2D(wallMap,vec2(.5+edge,1.-.42*(1.-uv.y))).r;
      float fold=pow(.5+.5*cos(edge*125.+smoke*14.-age*.94),5.);
      float amber=curtain*(.06+grain*1.8+fold*.34)+.98*falloff(edge-open,60.);
      float lintel=texture2D(ruins,vec2(.5+(uv.x-.5)*mix(1.,.5,side),uv.y*2.42)).r;
      float stairs=step(edge,.14-.24*uv.y)*(.17+.37*pow(.5+.5*cos(uv.y*208.),5.));
      float base=(lintel*lintel*2.1+stairs)*(.42+.89*smoke);
      float gold=mix(base,amber*step(.633,uv.y),step(.262,uv.y));
      return vec3(1.,.42,.108)*gold+vec3(.88,.62,.32)*max(0.,gold-.67);
  }
  vec3 chapterFinale(vec2 p,float side,float age,float smoke,vec3 haze){
    // Keep all six letters in frame on the short returns. Scale the
    // inscription uniformly so it reads upright on both aspect ratios.
    float split=smoothstep(1.34,2.53,age),line=smoothstep(4.35,9.,age);
    float normal=smoothstep(9.24,12.55,age),red=smoothstep(15.,15.57,age);
    float flash=falloff(age-15.1,11.);
    vec2 q=p*mix(1.,1.52,side);
    vec2 crown=q/(.55+.088*split)+.5;
    vec3 crest=texture2D(chapterArt,clamp(crown,.002,.998)/vec2(6.,3.)).rgb;
    float heart=falloff(length(q),7.);
    vec3 result=haze*(.27+.73*falloff(p.y+.31,5.));
    result+=mix(vec3(.26,.29,.46),vec3(1.,.011,.002),red)*pointField(p*vec2(17.,24.)-vec2(.13*age,0.),.03,.35)*3.2;
    result+=(crest*2.8+heart*vec3(1.,.62,.33)*.52)*(1.-split);
    result+=vec3(1.,.014,.005)*heart*split*(1.-line);
    float text=0.;
    vec2 dx=dFdx(q),dy=dFdy(q);
    for(int j=0;j<6;j++){
      // Alternate the upper and lower semicircles. Spread horizontally
      // before bringing the two arcs together so adjacent marks stay apart.
      float i=float(j);
      float slot=i==0.?3.:i==5.?0.:(i<3.?2.:1.)*(mod(i,2.)==1.?-1.:1.);
      float a=1.04719755*slot-5.7*(1.-smoothstep(1.35,5.45,age));
      vec2 orbit=vec2(.49*cos(a),.33*sin(a))*split;
      vec2 centre=mix(orbit,vec2((i-2.5)*.403,0.),vec2(smoothstep(3.67,7.92,age),line));
      float rot=(a+1.57)*(1.-line);
      mat2 turn=mat2(cos(rot),-sin(rot),sin(rot),cos(rot));
      vec2 scale=vec2(mix(1.36,1.,normal),1.)/mix(.22,.427,line);
      vec2 pos=turn*(q-centre)*scale;
      vec2 local=clamp(pos+vec2(.5),.006,.994);
      float inside=1.-smoothstep(.46,.49,max(abs(pos.x),abs(pos.y)));
      vec2 coord=(local+vec2(i,1.))/vec2(6.,3.);
      vec2 du=turn*dx*scale/vec2(6.,3.),dv=turn*dy*scale/vec2(6.,3.);
      float symbol=1.-textureGrad(chapterArt,coord+vec2(0.,1./3.),du,dv).g;
      float letter=textureGrad(chapterArt,coord,du,dv).r;
      float blend=smoothstep(.0,.73,normal*1.32-.54*smoke);
      // Each extracted silver sign has a slightly different paper white.
      float black=i==0.?.195:i==1.?.248:.218;
      text+=inside*mix(smoothstep(black,black+.169,symbol),letter,blend);
    }
    vec3 ink=mix(vec3(1.05,1.,.98),vec3(1.91,.054,.002),red);
    float sheen=falloff(q.y-.19*sin(age*1.8+q.x),23.);
    result+=text*split*ink*(.69+sheen+smoke);
    result+=flash*(vec3(.33,.26,.22)+text*1.8);
    result+=red*vec3(.102,.002,.001)*smoke*smoke*falloff(p.y+.22,5.);
    return result;
  }
  vec3 chapterWall(vec2 uv,float side){
    float age=chapter.y;
    vec2 p=(uv-.5)*vec2(mix(3.351,1.675,side),1.);
    float smoke=texture2D(mist,p*vec2(.64,.98)+vec2(.013*age,-.038*age)).r;
    vec3 haze=vec3(.038,.04,.066)*pow(smoke,2.6);
    vec3 colour=vec3(0.);
    if(chapter.x==1.)colour=haze+chapterGrid(uv,side,age,smoke);
    else if(chapter.x==2.)colour=chapterCurtain(uv,side,age,smoke);
    else colour=chapterFinale(p,side,age,smoke,haze);
    return colour;
  }
`
