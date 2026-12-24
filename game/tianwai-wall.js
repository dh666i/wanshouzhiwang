// The P33 wide shot holds still during the two choruses. Coordinates below
// are in the original 1920 x 1080 frame, before the LED perspective transform.
// The left tower carries the missing part of the first glyph on a different
// baseline. Keep the right half of the glyph on the higher-resolution wall.
export const tianwaiWall=`
  vec3 sourcePixel(vec2 xy){
    return texture2D(localFeed,vec2(xy.x/1920.,1.-xy.y/1080.)).rgb;
  }
  void mendTianwai(vec2 uv,inout vec3 picture){
    vec2 p=vec2(uv.x,1.-uv.y)*vec2(1920.,1080.);
    // A small clamp hanging from the top edge and the two suspension lines.
    if(p.x>1273.&&p.x<1302.&&p.y<420.){
      float d=(p.x-1287.5)/14.5;
      vec3 fill=mix(sourcePixel(vec2(1273.,p.y)),sourcePixel(vec2(1302.,p.y)),.5+.5*d);
      picture=mix(picture,fill,(1.-smoothstep(.71,1.,abs(d)))*(1.-smoothstep(414.,420.,p.y)));
      return;
    }
    if(p.x<903.||p.x>959.)return;
    float cable=909.4+.027*(p.y-390.)+.0015*pow(max(0.,p.y-499.),2.);
    if(abs(p.x-cable)<5.&&p.y<551.){
      vec3 line=mix(sourcePixel(vec2(cable-5.,p.y)),sourcePixel(vec2(cable+5.,p.y)),.5+.1*(p.x-cable));
      picture=mix(picture,line,1.-smoothstep(2.,5.,abs(p.x-cable)));
    }
    float body=smoothstep(482.,489.,p.y);
    float lower=smoothstep(524.,538.,p.y);
    float l=926.-4.5*body-9.*lower;
    float r=944.+11.5*body;
    if(p.x<=l||p.x>=r)return;
    float cover=smoothstep(l,l+4.,p.x)*(1.-smoothstep(r-2.8,r,p.x));
    // For text-bearing rows sample the background above the character.
    // Copying a white stroke across the whole enclosure creates a streak.
    float frame=floor(media*30.+.001);
    vec3 glyph=vec3(0.);
    if(frame>=5666.&&frame<5803.)glyph=vec3(950.,224.6,836.);
    if(frame>=6007.&&frame<6231.)glyph=vec3(944.,225.,836.5);
    if(frame>=6752.&&frame<6976.)glyph=vec3(943.,215.,839.);
    if(frame>=7180.&&frame<7404.)glyph=vec3(964.,163.,857.);
    float bg=p.y;
    if(glyph.x>0.||(frame>=5803.&&frame<6007.))bg=min(bg,536.);
    float a=(p.x-l)/(r-l);
    vec3 left=mix(sourcePixel(vec2(921.,p.y)),sourcePixel(vec2(909.,p.y)),lower);
    vec3 fill=mix(left,sourcePixel(vec2(r+1.,bg)),a);
    if(glyph.x>0.&&p.y>539.){
      vec2 d=p-vec2(glyph.x,565.);
      vec2 src=glyph.yz+mat2(.448,-.112,.012,.446)*d;
      vec3 ink=sourcePixel(src);
      vec2 x=vec2(1.,0.),y=vec2(0.,1.);
      vec3 mean=.25*(sourcePixel(src+x)+sourcePixel(src-x)+sourcePixel(src+y)+sourcePixel(src-y));
      ink=clamp(ink+.76*(ink-mean),0.,1.);
      ink.g+=.25*max(0.,ink.b-ink.g);
      float edge=max(abs(d.x)-16.,abs(d.y)-18.5);
      fill=mix(fill,ink,1.-smoothstep(.0,5.,edge));
    }
    picture=mix(picture,fill,cover);
  }`
