"""Static surface maps for the Ganzhou stage. Run locally with Pillow and NumPy."""
from pathlib import Path
import math,random
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
out=Path(__file__).resolve().parents[1]/'game'/'media'
rand=random.Random(1205)
rng=np.random.default_rng(1205)
R=rand.random
I=rand.randint
def cloud(w,h,r):
    data=rng.standard_normal((max(int(h/r),2),max(int(w/r),2)),dtype=np.float32)
    return np.array(Image.fromarray(data).resize((w,h),Image.Resampling.BICUBIC))
def export(v,name):
    Image.fromarray(np.clip(v,0,255).astype('uint8')).save(out/(name+'.webp'),quality=94,method=5)
def masonry():
    w,h=4096,1536
    im=Image.new('L',(w,h))
    d=ImageDraw.Draw(im)
    def rock(x,y,b,a,v,lean=0):
        dep=I(7,33)
        tx=(w/2-x)*.04
        top=[(x+tx,y-dep),(x+b+tx,y-dep),(x+b,y+lean),(x,y)]
        d.polygon(top,fill=min(255,int(v*1.66)))
        for _ in range(int(b/7)):
            q=R()*b
            d.line((x+q,y+lean*q/b,x+tx+q,y-dep),I(v,255))
        d.polygon([(x+tx,y-dep),(x,y),(x,y+a),(x+tx,y+a-dep)],int(v*.58))
        d.polygon([(x+b+tx,y-dep),(x+b,y+lean),(x+b,y+a),(x+b+tx,y+a-dep)],int(v*.48))
        d.polygon([(x,y),(x+b,y+lean),(x+b,y+a+lean),(x,y+a)],int(v*.73))
        for k in range(int(b/2)):
            ax=R()
            xx=x+ax*b
            d.line((xx,y+lean*ax,xx+R()*4,y+lean*ax+R()*a),I(24,v+24),I(1,4))
        for j in range(4):
            xx=x+R()*b
            yy=y+(xx-x)*lean/b
            for _ in range(I(3,8)):
                nx=xx+I(-12,12);ny=yy+R()*.21*a
                d.line((xx,yy,nx,ny),fill=I(18,36),width=I(1,4))
                xx,yy=nx,ny
        d.line((x,y,x+b,y+lean),min(255,int(v*1.91)),I(2,7))
        for j in range(I(3,9)):
            x1=x+R()*b
            y1=y+lean*(x1-x)/b
            d.polygon([(x1,y1),(x1+R()*19,y1+R()*24),(x1+R()*45,y1)],I(15,v))
    for k in range(3):
        x=-20
        while x<w:
            b=I(41,163)
            z=abs(x-w/2)/(w/2)
            top=int(h*(.73-.28*z*z+R()*.12+k*.093+.032*math.cos(x*.013)))
            if z<.17:top=h+20
            while top<h:
                a=I(51,146)
                rock(x,top,b,a,I(64,177),I(-15,15))
                top+=a+6
            x+=b+I(2,9)
    for k in range(560):
        x=I(0,w)
        if abs(x-w*.5)<680:continue
        y=I(h-315,h)
        rock(x,y,I(13,94),I(10,65),I(42,127),I(-33,33))
    for j in range(26):
        y=1094+int(j**1.41*4.55)
        b=210+int(24*j**1.09)
        x=w/2-b
        d.polygon([(x,y),(w-x,y),(w-x+36,y+70),(x-36,y+70)],I(19,55))
        d.rectangle((x,y,w-x,y+I(5,9)),I(141,230))
        for k in range(19):
            x1=x+R()*b*2
            d.line((x1,y,x1+R()*39,y+3),I(30,118),3)
            d.line((x1,y+9,x1-1,y+24),I(32,96),I(1,5))
    for side in (0,1):
        for k in range(157):
            dist=R()
            x=dist*1350
            if side:x=w-x
            y=I(-190,45)-int(140*dist**1.65)
            rock(x,y,I(54,234),I(89,178),I(57,152),I(-24,31))
        for k in range(740):
            t=R()
            x=t*1780
            if side:x=w-x
            y=h-int((.14+.29*(1-t)**2)*h*R())
            d.ellipse((x,y,x+2,y+2),I(60,250))
    v=np.array(im,dtype=np.float32)
    y,x=np.ogrid[-1:1:complex(h),-1:1:complex(w)]
    stone=cloud(w,h,270)*.27+cloud(w,h,98)*.21+cloud(w,h,24)*.17+cloud(w,h,6)*.14+cloud(w,h,2)*.15
    v*=(.83+stone)*(.71+.58*np.cos(x*11.)**4+.4*np.sin(y*12.)**2)
    v+=np.maximum(0,stone+.35)*np.exp(-x*x*9-(y-.49)**2*42)*86
    export(v,'masonry')
def canopy():
    w,h=3072,1024
    im=Image.new('L',(w,h),125)
    d=ImageDraw.Draw(im)
    def branch(x,y,a,length,width,n,v):
        x1=x+length*math.sin(a)
        y1=y-length*math.cos(a)
        d.line((x,y,x1,y1),v,width)
        d.line((x+width*.45,y,x1+width*.4,y1),v+I(1,29),max(1,width//9))
        if n>0:
            branch(x1,y1,a+R()*.47-.24,length*.81,max(1,int(width*.79)),n-1,v)
            branch(x1,y1,a+rand.choice([-1,1])*(.28+R()*.71),length*.7,max(1,int(width*.52)),n-1,v)
        else:
            for _ in range(13):
                dx=x1+I(-43,43);dy=y1+I(-26,26)
                d.ellipse((dx,dy,dx+I(2,19),dy+I(3,12)),v+I(0,51))
    for layer in range(3):
        for i in range(27-layer*9):
            x=R()*w
            if layer and abs(x-w/2)<210:continue
            branch(x,h,.16*math.sin(i),I(180,460),I(3,29)*(layer+1),8,I(13,45)+(2-layer)*31)
    for _ in range(1550):
        x=R()*w
        d.line((x,h,x+I(-36,36),h-I(12,159)),I(0,74),I(1,7))
    v=np.array(im,dtype=np.float32)
    y,x=np.ogrid[-1:1:complex(h),-1:1:complex(w)]
    f=cloud(w,h,250)*.39+cloud(w,h,37)*.28+cloud(w,h,7)*.17
    export(v*(.81+.47*f+.51*np.exp(-x*x*6-(y-.29)**2*5))+22*np.maximum(f,0),'wood')
def nebula():
    w,h=3072,1024
    im=Image.new('L',(w,h))
    d=ImageDraw.Draw(im)
    for i in range(22000):
        x=R()*w;y=R()*h
        b=R()**12*3+.33
        d.ellipse((x-b,y-b,x+b,y+b),I(52,255))
        if R()<.008:
            d.line((x-b*5,y,x+b*5,y),130)
            d.line((x,y-b*7,x,y+b*7),130)
    y,x=np.ogrid[-1:1:complex(h),-1:1:complex(w)]
    v=cloud(w,h,290)*.32+cloud(w,h,120)*.21+cloud(w,h,58)*.19+cloud(w,h,16)*.12+cloud(w,h,3)*.1
    band=np.exp(-np.abs(y-.27*np.sin(x*4)+.42*v)*3.4)
    export(np.array(im,dtype=float)+np.maximum(0,.53+v)*band*180,'nebula')
masonry()
canopy()
nebula()
