"""Procedural leaded glass for the animal arch on the short side of the rig."""
import math
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
w,h=2048,1536
im=Image.new('RGB',(w,h),'#170e14')
d=ImageDraw.Draw(im)
dark='#200f14'
line='#2c1415'
copper='#af6640'
bronze='#673327'
light='#fff1bf'
gold='#efae66'
def stroke(points,fill,width):
    d.line(points,fill,width=width,joint='curve')
def arch(cx,r,top,bottom):
    return [(cx-r,bottom)]+[(cx-r*math.cos(t),top-r*math.sin(t)) for t in np.linspace(0,math.pi,150)]+[(cx+r,bottom)]
def wreath(cx,cy,rad,n):
    for i in range(n):
        a=2*math.pi*i/n
        def tip(off,rr):
            return (cx+rad*rr*math.cos(a+off/n),cy+rad*rr*math.sin(a+off/n))
        p=[tip(0,.38),tip(-2.7,.65),tip(-2, .86),tip(0,1),tip(2,.86),tip(2.7,.65)]
        d.polygon(p,fill=copper if i%2 else gold,outline=dark,width=6)
        stroke([tip(0,.46),tip(0,.91)],light,3)
    for k,c in [(.44,dark),(.39,gold),(.34,bronze),(.25,light),(.2,copper)]:
        r=rad*k
        d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=c)
def glass(cx,r,top,bottom):
    for x,v in [(41,bronze),(32,light),(27,copper),(14,dark),(9,gold),(0,'#32171a')]:
        d.polygon(arch(cx,r+x,top,bottom),fill=v)
    for n in range(30):
        col=['#c87546','#83382b','#f1af6d','#642e28'][n%4]
        d.pieslice((cx-r,top-r,cx+r,top+r),180+n*6,186+n*6,fill=col,outline=dark,width=5)
    for a in np.arange(.18,1.01,.17):
        q=r*a
        d.arc((cx-q,top-q,cx+q,top+q),180,360,fill=dark,width=8)
    for j in range(-3,4):
        x=cx+(j-.5)*r/3.5
        for k in range(13):
            y=top+(bottom-top)*k/13
            d.rectangle((x,y,x+2*r/7,y+(bottom-top)/13),fill=['#ad5030','#582524','#733329','#99422e'][(j-k)%4],outline=dark,width=4)
    for z in [0,18,31]:
        stroke(arch(cx,r+z,top,bottom),line,6)
for i in range(38):
    x=i*54
    d.rectangle((x,0,x+50,h),fill=['#512725','#4c2322','#3d2224'][i%3])
    stroke([(x,0),(x,h)],copper,2)
for a in [0,1]:
    x=108 if a==0 else w-108
    for j in range(12):wreath(x,j*141,68,9)
for n,c in [(0,dark),(24,copper),(35,light),(43,bronze),(96,gold),(112,dark),(128,light),(136,dark)]:
    d.polygon(arch(w/2,883-n,902,h),fill=c)
for n in range(41):
    a=math.pi*n/40
    x,y=1024-820*math.cos(a),902-820*math.sin(a)
    d.ellipse((x-19,y-19,x+19,y+19),fill=gold,outline=dark,width=4)
glass(1024,416,739,1450)
for x in [384,1664]:
    glass(x,157,1073,1450)
    wreath(x,1118,147,12)
    wreath(x,1354,79,8)
wreath(1024,738,389,32)
# Chased metal elephant relief with folded ears, brows, tusks and ribbed trunk.
def path(coords,c,edge=dark,width=9):
    d.polygon(coords,fill=c,outline=edge,width=width)
def half(x,y):
    return (1024+sign*x,y)
for sign in [-1,1]:
    def shape(p,c):
        path([half(x,y) for x,y in p],c)
    shape([(83,619),(188,533),(326,573),(415,722),(380,877),(285,1065),(219,984),(142,826)],'#ae5f33')
    for n in range(11):
        a=.15+n*.18
        end=half(203+171*math.sin(a*1.65),596+n*36)
        mid=half(176+119*math.sin(a*1.38),622+n*28)
        stroke([half(135,741),mid,end],dark,14)
        stroke([half(125,746),mid,end],gold,5)
    shape([(0,436),(104,462),(175,553),(208,731),(170,823),(125,910),(57,979),(0,979)],gold)
    shape([(0,445),(121,508),(172,648),(146,768),(85,703),(0,754)],'#b45d36')
    for i in range(6):
        stroke([half(0,461+i*46),half(93-i*7,534+i*33),half(160-i*8,632+i*20)],light,5)
    shape([(190,657),(100,685),(58,759),(109,740),(158,732)],light)
    shape([(92,762),(165,736),(146,792),(103,789)],dark)
    stroke([half(121,769),half(134,763)],light,12)
    shape([(89,823),(147,830),(192,946),(246,1009),(310,1039),(365,987),(400,883),(398,993),(364,1081),(299,1123),(213,1100),(136,1041),(74,925)],light)
    stroke([half(109,883),half(164,1011),half(234,1071),half(314,1084),half(370,1035)],copper,12)
for n in range(29):
    y=743+n*21
    x=1024+32*math.sin(2.1*n/28)
    r=72-n*1.42
    path([(x-r,y),(x,y-17),(x+r,y),(x+r-2,y+27),(x,y+43),(x-r+2,y+27)],gold if n%2 else copper,dark,5)
    stroke([(x-r*.67,y+7),(x,y+21),(x+r*.67,y+7)],light,3)
for x in (74,1974,558,1490):
    bottom=1507 if x in (74,1974) else 1491
    d.rectangle((x-21,892,x+21,bottom),fill=bronze,outline=gold,width=5)
    for y in [895,917,1421,1442,1479]:d.rectangle((x-41,y,x+41,y+10),fill=gold,outline=dark,width=2)
for y,c in [(1497,gold),(1514,bronze),(1522,copper)]:stroke([(0,y),(w,y)],c,9)
blur=im.filter(ImageFilter.GaussianBlur(10))
a=np.array(im,dtype=np.float32)*.88+np.array(blur,dtype=np.float32)*.12
a*=np.random.default_rng(1215).normal(1,.078,(h,w,1)).astype('float32')
Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(Path(__file__).resolve().parents[1]/'game'/'media'/'arches.webp',quality=91,method=5)
