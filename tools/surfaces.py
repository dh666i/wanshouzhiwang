"""Community textures. Deterministic artwork using Pillow, no captures."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import numpy as np
import os, random

out=Path(__file__).resolve().parents[1]/'game'/'media'
rng=random.Random(136)
font=os.environ.get('STAGE_FONT','C:/Windows/Fonts/simkai.ttf')
def save(im,key):im.save(out/(key+'.webp'),quality=92,method=5)
# Match the web title, including the rotated legend and the highlights on the rim.
def make_title():
    ink=Image.open(out/'bill.webp').convert('L').crop((0,0,1600,1000))
    core=ink.filter(ImageFilter.MinFilter(7)).filter(ImageFilter.GaussianBlur(1.3))
    y,x=np.ogrid[0:1000,0:1600]
    u=(y+.10*x)/1160
    stops=[0,.2,.52,.7,.87,1]
    tones=[[255,224,174],[255,248,221],[255,235,203],[247,204,144],[255,229,182],[231,182,121]]
    face=np.stack([np.interp(u,stops,c) for c in zip(*tones)],axis=-1)
    depth=np.asarray(core,dtype=np.float32)[:,:,None]/255
    title=Image.fromarray(np.rint(depth*face+(1-depth)*[255,249,229]).astype('uint8'))
    title.putalpha(ink)
    title.save(out/'title.webp',lossless=True,method=6)

make_title()
for i,ch in enumerate('贪嗔痴戒定慧',1):
    a=Image.new('L',(512,800),0)
    d=ImageDraw.Draw(a)
    d.rounded_rectangle((34,95,478,705),36,outline=165,width=6)
    d.rounded_rectangle((46,107,466,693),30,outline=86,width=2)
    d.text((256,386),ch,font=ImageFont.truetype(font,392),anchor='mm',fill=246)
    for y in (168,632):
        d.polygon([(256,y-12),(268,y),(256,y+12),(244,y)],fill=168)
    base=Image.new('RGB',a.size,'#090510')
    base.paste('#983756',(0,0,*a.size),a.filter(ImageFilter.GaussianBlur(13)))
    base.paste('#ffe1ca',(0,0,*a.size),a)
    save(base,'seal-'+str(i))

# Seamless, periodic mist with energy concentrated at the broadest scales.
y,x=np.mgrid[0:512,0:512]/512*(2*np.pi)
field=np.zeros_like(x)
for k in range(1,26):
    for _ in range(4):
        field+=np.cos(x*rng.randint(-k,k)+y*k+rng.random()*6.28)*k**(-1.21)
save(Image.fromarray(np.clip(128+field*32,0,255).astype('uint8')),'haze')
# A lattice of paired octagons. Offset successive rows by half a repeat.
tile=Image.new('L',(1024,1024),18)
pen=ImageDraw.Draw(tile)
for j in range(-1,10):
    for i in range(-1,10):
        cx,cy=i*128+64*(j%2),j*128
        for r,v,w in ((70,74,4),(64,185,2),(58,117,3),(29,86,2)):
            pen.regular_polygon((cx,cy,r),8,outline=v,width=w)
        pen.line([(cx-50,cy),(cx,cy-52),(cx+50,cy),(cx,cy+52),(cx-50,cy)],fill=228,width=3)
save(tile,'palace')
# Break the masonry skyline with staggered terraces and open arches.
rock=Image.open(out/'masonry.webp').convert('L').resize((2048,896))
alpha=Image.new('L',rock.size,0)
pen=ImageDraw.Draw(alpha)
for i in range(38):
    x=i*56
    h=rng.randint(230,490)-int(110*np.cos(i*.5))
    pen.rectangle((x,h,x+58,896),fill=rng.randint(155,245))
for x in range(0,2048,256):
    pen.rectangle((x,226,x+250,896),fill=238)
    pen.ellipse((x+26,285,x+224,647),fill=0)
    pen.rectangle((x+26,466,x+224,896),fill=0)
    for y in (216,228,460):pen.rectangle((x,y,x+250,y+6),fill=255)
save(Image.composite(rock,Image.new('L',rock.size,7),alpha),'ruins')
