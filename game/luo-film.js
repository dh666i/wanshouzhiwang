import * as T from './lib/three.module.min.js'

// Redraw only at scenic cuts. All drifting smoke, relay frames, reflected
// light, embers and blossom motion are evaluated by the GPU at show time.
export function cityFilm(){
  const canvas=document.createElement('canvas')
  const texture=new T.CanvasTexture(canvas)
  texture.anisotropy=8
  let last=-1
  function draw(cut){
    if(last===cut)return
    last=cut
    canvas.width=3072;canvas.height=680
    const ctx=canvas.getContext('2d')
    ctx.scale(1.5,680/450)
    const gold='#ffb96a',black='#120811',red='#980e0c'
    let seed=387
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    const fill=(c,x,y,w,h)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
    function blend(x,y,a,b,colors){
      const g=ctx.createLinearGradient(x,y,a,b)
      colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c))
      return g
    }
    const oval=(c,x,y,w,h=w)=>{ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fill()}
    function line(c,w,x,y,u,v){
      ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
    }
    function light(x,y,r,c='#ff6125'){
      const g=ctx.createRadialGradient(x,y,0,x,y,r)
      g.addColorStop(0,c);g.addColorStop(1,c+'00');fill(g,x-r,y-r,r*2,r*2)
    }
    function tower(x,y,k,opacity=1){
      ctx.save();ctx.translate(x,y);ctx.scale(k,k);ctx.globalAlpha=opacity
      fill('#270909',-101,-202,202,205)
      fill('#070510',-37,-105,74,106)
      for(let j=0;j<3;j++){
        const w=146-j*21,y=-141-j*74
        fill('#270909',-w*.69,y,w*1.38,72)
        for(let i=-3;i<=3;i++){
          const pos=i*w*.209
          fill('#a12414',pos-4,y,8,j?72:137)
          fill('#f77939',pos-3,y,1.1,j?72:137)
          if(j&&i<3){
            fill('#0a0405',pos+5,y+20,w*.209-11,33)
            for(let n=0;n<4;n++)fill('#ff983b',pos+8+n*(w*.209-15)/4,y+22,1.1,26)
          }
        }
        for(let i=-w*.84;i<w*.84;i+=9)fill('#b43b21',i,y+1,4,13)
        fill('#61100c',-w*.86,y+2,1.72*w,5)
        fill('#ff9052',-w*.86,y+2,1.72*w,1)
        for(let s of [-1,1]){
          ctx.save();ctx.scale(s,1)
          ctx.beginPath();ctx.moveTo(-1,y-50);ctx.lineTo(w*.46,y-51)
          ctx.bezierCurveTo(w*.64,y-32,w*.88,y-1,w*1.1,y-45)
          ctx.quadraticCurveTo(w*.96,y+8,w*.67,y)
          ctx.lineTo(-1,y);ctx.closePath()
          ctx.fillStyle=blend(0,y-50,0,y,[black,'#520909','#b62913','#280811']);ctx.fill()
          ctx.strokeStyle='#ff9f54';ctx.lineWidth=1.6;ctx.stroke()
          for(let n=0;n<25;n++){
            const u=n/25
            line('#ffad613f',1,w*.48*u,y-49,w*.83*u,y-1-9*u**6)
          }
          line('#350406',4,w*.42,y-46,w*.48,y-61)
          line('#310407',2,w*.96,y-20,w*.96,y+7)
          oval('#ff6415',w*.96,y+9,4,6)
          ctx.restore()
        }
      }
      line(black,2,0,-329,0,-378);oval('#ffbf6e',0,-352,5,7)
      ctx.restore()
    }
    function eaves(x,right,width){
      ctx.save();ctx.translate(x,0);if(right)ctx.scale(-1,1)
      const marble=blend(0,104,0,200,['#321827','#d09a8d','#2a1617','#e9bea3',black,'#a95036',black])
      fill(marble,0,111,width,95)
      for(let i=0;i<width;i+=49){
        const v=34*(i/width)**6
        const body=blend(i,0,i+52,0,['#110e13','#261822','#827579','#312029','#100911'])
        fill(body,i,173-v,51,115)
        for(let j=0;j<7;j++)line('#0e0611',1.5,i,183-v+14*j,i+50,183-v+14*j)
        const c=i+13
        ctx.beginPath();ctx.moveTo(i,166-v);ctx.lineTo(i+25,166-v)
        ctx.quadraticCurveTo(c+15,259-v,c+23,281-v)
        ctx.lineTo(c-10,281-v);ctx.fillStyle=body;ctx.fill()
        oval('#11080b',c+9,282-v,19)
        oval('#c79778',c+9,282-v,16)
        oval('#2b1321',c+9,282-v,14)
        for(let a=0;a<8;a++)oval('#f8b886',c+9+9*Math.sin(a*.785),282-v+9*Math.cos(a*.785),2.4,2.4)
        oval('#e9885e',c+9,282-v,4)
      }
      const tip=width-43
      for(let i=0;i<12;i++){
        const x=tip+Math.sin(i*1.8)*(.7+i*1.5),y=175-i*9
        oval('#381929',x,y,33-i*1.3,29-i);oval('#eeae8d',x-1,y-3,27-i,19-i)
        oval('#351927',x+2,y,24-i,17-i)
      }
      ctx.restore()
    }
    fill(blend(0,0,0,450,[black,'#230810','#630503','#fc390b']),0,0,2048,450)
    if(!cut||cut>=6){
      for(let side of [0,1])eaves(side?2048:0,side,cut===6?456:1030)
      if(cut===0)light(1024,440,421)
    }else{
      fill(blend(0,0,0,450,['#720309','#fc1609','#ee2408','#650304']),0,0,2048,450)
      if(cut===1){
        light(395,234,412,'#ffcb77');oval('#fff5cd',395,225,210)
        for(let i=0;i<10;i++)tower(i*126-40,482,.35+random()*.32,.55)
        tower(395,451,1.09)
        for(let i=0;i<32;i++){
          const x=629+random()*1270
          line('#13040b9c',2+random()*38,x,460,x+270,-10)
        }
      }else if(cut===2||cut===4){
        if(cut===4)light(988,210,740,'#ff9433')
        for(let i=0;i<17;i++)tower(i*139-50,500,.4+random()*.69,.28)
        for(const side of [-1,1])tower(1024+side*(cut===2?781:649),761,cut===2?1.98:2.43)
      }else if(cut===3){
        for(const side of [-1,1]){
          for(let i=0;i<8;i++){
            const x=1024+side*170*1.31**i,w=11*1.32**i
            fill(blend(x,0,x+w,0,[black,'#7a0807','#23010b']),x,0,w,450)
            line('#ff813a',2,x,0,x,450)
          }
          for(let i=0;i<17;i++)line(black,7,1024,245,1024+side*1160,-440+i*25)
        }
      }else{
        oval('#1e070b',1024,386,556)
        for(let r=556;r<601;r+=7){
          ctx.beginPath();ctx.arc(1024,386,r,0,Math.PI*2)
          ctx.lineWidth=2;ctx.strokeStyle='#ff884849';ctx.stroke()
        }
        tower(1024,449,.8,.4)
      }
    }
    texture.needsUpdate=true
  }
  return {texture,draw}
}

export const cityLight=`
uniform vec4 cityCue,luoLight,luoSolo,luoPair;
#if defined(RIBBON) || defined(SIDE)
  uniform sampler2D cityArt;
  float flowerSeed(vec2 p){return fract(sin(dot(p,vec2(71.172,45.86)))*4291.04);}
  vec3 flowerLayer(vec2 p,float t1,float scale){
    p.y+=t1*.26;p.x+=.13*sin(p.y*4.+t1*.96);
    p*=scale;
    vec2 id=floor(p),q=fract(p)-.5;
    float k=flowerSeed(id);
    q+=.26*vec2(sin(k*127.+t1*.81),sin(k*56.));
    float a=t1*(.46+k)+63.*k;
    q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;
    q.y*=1.1+1.8*abs(cos(2.*a));
    q.y+=q.x*q.x*2.;
    float tip=length(q*vec2(1.,1.56))-(.053+.13*k);
    float w=max(.008,fwidth(q.x)+.4*fwidth(q.y));
    float form=1.-smoothstep(-w,w,tip);
    return mix(vec3(1.,.038,.01),vec3(1.42,.98,.84),step(.67,k))*
      (form*(.9+q.y*2.+.31*cos(a))+.13*exp(-length(q)*7.))*step(.31,k);
  }
  vec3 cityWall(vec2 uv,float aspect,float side,float tower,float haze,float flame){
    float cut=cityCue.x,glow=cityCue.y;
    vec2 p=(uv-.5)*vec2(aspect,1.);
    vec2 art=uv;
    art.x=mix(uv.x,.5+p.x/4.53,side);
    vec3 ink=texture2D(cityArt,art,-.36).rgb;
    ink=ink*ink;
    float end=step(5.5,cut);
    float start=1.-step(.5,cut);
    float aperture=step(4.5,cut)*(1.-end);
    vec2 center=p-vec2(.36*step(.5,cut)*(1.-step(1.5,cut))*(1.-side),0.);
    float edge=abs(center.x);
    float lane=edge+.72*(haze-.47)+.2*(flame-.5);
    float reveal=1.-smoothstep(.57,1.28,lane);
    float top=length(vec2(p.x,p.y+.35));
    reveal=mix(reveal,1.-smoothstep(1.2,1.234,top),aperture);
    float march=.55+.45*cos(p.x*6.+media*.81);
    vec3 back=mix(vec3(.004,.002,.007),vec3(.21,.011,.006),flame*flame+.07*march);
    back+=vec3(1.,.2,.025)*pow(haze,3.)*.48;
    if(tower>.5){
      back=mix(back,vec3(.044,.165,.29)*(.5+haze),.85*smoothstep(38.,47.,media)*(1.-smoothstep(84.,94.,media)));
      ink=back;reveal=1.;
    }else{
      ink*=.82+.33*flame;
      ink=mix(ink,back,reveal*(1.-start)*mix(.9,.36,aperture));
    }
    vec2 film=center*vec2(1.65,1.)+.5;
    vec4 relayShot=texture2D(monitor,clamp(film,0.,1.));
    float cameraMask=1.-smoothstep(.26,.313,edge);
    vec3 video=relayShot.rgb*vec3(2.35,1.52,1.27)+relayShot.a*vec3(.014,.008,.008);
    ink=mix(ink,video,relayShot.a*cameraMask*relay*mix(cityCue.z,1.,tower));
    if(end>.5){
      float sweep=smoothstep(215.,219.,media)*(1.-smoothstep(221.,226.,media));
      ink+=sweep*vec3(1.,.045,.021)*(.25+.78*haze)*exp(-abs(p.y-.08-.12*sin(media+p.x))*.96);
      float shut=smoothstep(270.,282.,media);
      float middle=smoothstep(.0,.06,abs(p.x)-1.7*(1.-shut));
      if(cut>6.5&&tower<.5)ink=mix(back,ink,max(middle,cameraMask*cityCue.z));
      float flight=smoothstep(194.7,196.,media)*(1.-smoothstep(271.,280.,media));
      ink+=flight*(flowerLayer(p,media,3.8)+.58*flowerLayer(p+.3,media*.57,7.8));
    }
    float fog=pow(clamp(.94-uv.y*2.7+(haze-.52)*.94+(flame-.5)*.63,.0,1.),1.52);
    ink+=vec3(1.21,.091,.015)*fog*(.19+.66*max(start,end))*(1.-.7*tower);
    return ink*glow;
  }
#endif
`
