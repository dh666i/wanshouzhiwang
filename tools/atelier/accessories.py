# Cocktail tailoring, shoulder embroidery, separate shirt and harness.
layer('beads','10 · Black tie / passementerie')
for side,k in [(-1,'R'),(1,'L')]:
    p=Batch()
    for j in range(7):
        x=.077+j*.016
        path=mirror(side,[(x,1.457-j*.007,.089),(.112+j*.012,1.442-j*.012,.118-j*.006),
              (.084+j*.011,1.39-j*.012,.138-j*.003),(.068+j*.008,1.396-j*.017,.143-j*.002)])
        for i,v in enumerate(curve(path,8)):
            p.gem(v,.0031+.001*cos(i*.92),1.2)
        cord('trim','chest',path,.0016,4,3)
    p.make('Jet beading','stone','chest',True)
    p=Batch()
    # Sew the braid to an actual epaulette instead of a ring of loose gems.
    loft('Braided sleeve cap','satin','arm.'+k,[(1.286,.064,.068),(1.325,.074,.08),
        (1.38,.081,.089),(1.419,.08,.087),(1.449,.067,.076),(1.461,.047,.052),(1.468,.016,.018)],
        .218*side,n=28)
    for j in range(6):
        path=[]
        for i in range(53):
            a=i*tau/52
            y=1.427-j*.019+.011*cos(a*4+j*.86)+.004*sin(a*9+j)
            r=.08-.006*smooth(1.38,1.31,y)-.01*smooth(1.418,1.447,y)
            pos=((.218+sin(a)*r)*side,y,cos(a)*(r+.007))
            path.append(pos)
            if i<52:p.gem(pos,.0034+.0012*cos(i*.64),1.3)
        cord('trim','arm.'+k,path,.00152,5,1)
    p.make('Sleeve crystals','stone','arm.'+k,True)
    for j in range(4):
        path=mirror(side,[(.168,1.425,.061),(.209,1.456-.006*j,.05),(.251,1.449-.008*j,.052),
                          (.284,1.421-.012*j,.049),(.273,1.381-.014*j,.067),(.22,1.383-.022*j,.086)])
        cord('trim','arm.'+k,path,.0021,6,4)
layer('brocade','11 · Crystals / diagonal braid')
for s,k in [(-1,'R'),(1,'L')]:
    p=Batch()
    # Small embroidered vines on the rear yoke, visible when the viewer
    # walks around the costume.
    for j in range(5):
        x=.032*j
        line=mirror(s,[(x+.012,1.451-.009*j,-.086),(.028+x,1.415-.009*j,-.117+.007*j),
              (.059+x*.7,1.359-.017*j,-.138+.008*j),(.044+x*.8,1.302-.017*j,-.135+.008*j),
              (.013+.75*x,1.258-.027*j,-.134+.007*j)])
        cord('trim','chest',line,.0012,4,4)
        for i,v in enumerate(curve(line,8)):p.gem(v,.0021+.0011*cos(i*1.7),1.3)
    for i in range(9):
        x=.078+.014*i
        path=mirror(s,[(x,1.45-.003*i,.092-.007*i),(.091+.011*i,1.399,.134-.004*i),
                           (.06+.01*i,1.32,.147-.0018*i),(.032+.006*i,1.235-.01*i,.141-.002*i)])
        for j,v in enumerate(curve(path,12)):
            p.gem(v,.002+.0016*sin(i+j)**2)
    p.make('Pavé front','stone','chest',True)
    for i in range(5):
        s0=.181+.016*i
        path=mirror(s,[(.168+.012*i,1.437,-.035),(s0,1.463-abs(i-2)*.006,.008),
               (s0+.008,1.442,.052-.002*i),(s0+.012,1.378,.079-.002*i)])
        cord('trim','arm.'+k,path,.002,5,4)
    for j in range(3):
        path=mirror(s,[(.172,1.4-j*.034,.102),(.126,1.352-j*.034,.135),
                  (.087,1.309-j*.034,.152),(.046,1.341-j*.034,.16)])
        cord('trim','chest',path,.002,6,4)
layer('high','12 · High collar')
loft('Stand collar','satin','chest',[(1.401,.136,.098),(1.441,.105,.087),(1.467,.086,.08),
    (1.496,.079,.074),(1.504,.081,.076)],sub=1,n=26)
cord('inlay','chest',arc(0,1.501,0,.081,.076,n=32),.0027,6,1)
layer('cross','13 · Crossover coat / belting')
for s in [-1,1]:
    pts=mirror(s,[(.054,1.485,.057),(.088,1.424,.107),(.068,1.347,.144),
        (.004,1.25,.156),(-.084,1.117,.117),(-.135,1.028,.082)])
    strip('Crossed silk','satin','chest',pts,lambda f:.02+.014*sin(f*pi),.009)
    cord('inlay','chest',offset(pts,z=.012),.0026)
    for i in range(3):
        x=.128+i*.014
        strip('Suspended sash','inlay',cloth_tail,mirror(s,[(x,1.018,.108-i*.015),(x+.022,.94,.13-i*.015),
              (x+.027,.85,.137-i*.012),(x+.03,.63+i*.04,.145),(x-.025,.477+i*.085,.164)]),.008)
layer('chainbelt','14 · White restraint / scarlet waist')
layer('sash','21 · Cummerbund')
loft('Gathered sash','scarlet',torso,[(.928,.181,.134),(.952,.186,.139),(.972,.186,.135),(.996,.18,.131),
     (1.017,.183,.136),(1.03,.174,.128),(1.048,.17,.123)],n=32,warp=ribbing)
layer('chainbelt','14 · White restraint / scarlet waist')
for s in [-1,1]:
    path=mirror(s,[(.138,1.445,.086),(.131,1.368,.119),(.114,1.273,.131),(.098,1.116,.111),
                   (.109,1.062,.104),(.152,1.032,.087)])
    strip('Harness / white tape','ivory','chest',path,.019,.004)
    for y in [1.065,1.078]:
        box('Harness slider','chrome','chest',(s*.108,y,.112),(.046,.005,.01),.001)
loft('Safety belt','ivory','hips',[(.861,.19,.148,-.012),(.873,.198,.15,-.012),(.919,.195,.145,-.012),(.927,.189,.141,-.012)],n=34)
for y in [.869,.918]:
    cord('metal','hips',arc(0,y,-.012,.195,.148,n=36),.0016,4,1)
for s in [-1,1]:
    path=mirror(s,[(.168,1.036,-.049),(.143,1.036,-.088),(.073,1.042,-.122),(.004,1.046,-.131)])
    strip('Half belt / back','ivory',torso,path,.018,.004,(s*.3,0,-1))
    cord('thread',torso,offset(path,y=.013,z=-.003),.0012,5,3)
    path=mirror(s,[(.144,1.427,-.086),(.137,1.314,-.103),(.103,1.172,-.104),(.078,1.052,-.115)])
    cord('cloth',torso,path,.0028,6,4)
    strap=mirror(s,[(.152,.94,-.104),(.16,.863,-.122),(.166,.759,-.111),(.172,.685,-.114)])
    strip('Hanging belt loop','ivory','hips',strap,.02,.004,(s*.45,0,-1))
    for x,y,z in strap:
        oval('Belt rivet','chrome','hips',(x,y,z-.006),(.004,.004,.003))
cord('chrome',torso,[(-.021,1.03,-.136),(-.021,1.061,-.136),(.019,1.061,-.136),
    (.019,1.03,-.136),(-.021,1.03,-.136)],.0024,6,2)
strip('Belt tail','ivory',torso,[(.006,1.044,-.136),(-.024,1.032,-.143),(-.054,.995,-.151)],.016,.003,(0,0,-1))
for s in [-1,1]:
    path=mirror(s,[(.18,.958,.064),(.194,.908,.08),(.193,.871,.079),(.187,.753,.074)])
    strip('Belt end','ivory','hips',path,.025,.004,(s,0,.45))
    for v in path:
        oval('Belt rivet','chrome','hips',v,(.007,.007,.007),8,5)
    # The slack links are the costume attachment only, leaving the stage rig separate.
    for j in range(9):
        coords=[]
        for i in range(25):
            a=tau*i/24
            twist=.26+(j%2)*pi/2
            lean=.65-.058*j
            tangent=V((lean*s,-1,-.14)).normalized()
            cross=V((s,lean,0)).normalized()
            local=.015*sin(a)*(cos(twist)*cross+sin(twist)*tangent.cross(cross))+.026*cos(a)*tangent
            coords.append(V((s*(.191+.034*j*(.65-.029*j)),.884-.034*j,.017-.0048*j))+local)
        cord('chain','chain.'+('L' if s>0 else 'R'),coords,.0044,7,1,'Chain link')
layer('dot','15 · Perforated suit / stones')
for s,k in [(-1,'R'),(1,'L')]:
    beads=Batch()
    for i in range(16):
        a=i*.32
        for j in range(19):
            y=.886+j*.027
            r=.056+.019*(j/19)
            beads.gem((s*(.218+r*sin(a)),y,r*1.107*cos(a)),.0022)
    beads.make('Jet sleeve studs','oxide',arm(k),True)
    beads=Batch()
    for i in range(9):
        a=.09+i*.14
        for j in range(17):
            y=1.002+j*.025
            beads.gem((s*(.171+.047*smooth(1.16,1.38,y))*sin(a),y,(.128+.021*smooth(1.18,1.34,y))*cos(a)),.002)
    beads.make('Front studs','oxide',torso,True)
layer('tie','16 · Silk tie')
strip('Necktie','satin','chest',[(0,1.46,.078),(0,1.41,.124),(0,1.326,.165),
   (0,1.237,.156),(0,1.16,.138)],lambda t:.003+.019*sin(t*pi)**.7,.004)
box('Knot','satin','chest',(0,1.425,.12),(.036,.032,.04),.008,rot('X',-.44))
layer('fur','17 · Fur stole')
for s,k in [(-1,'R'),(1,'L')]:
    p=Batch()
    for j in range(122):
        a=rng.random()*tau;x=.115+rng.random()*.129
        y=1.452+.065*sin(a)-.025*(x-.11)*7;z=-.015+.116*cos(a)
        path=mirror(s,[(x,1.412,z*.58),(x+.02,y+.002,z),(x+.046,y-.028,z+.028*cos(a)),
                       (x+.055,y-.098-rng.random()*.063,z+.048*cos(a))])
        hair_lock(p,path,.014,.006,(s,.64,cos(a)),rng.uniform(.48,1.15),2,4)
    p.make('Stole / tufts','wool','chest')
    for i in range(2):
        path=mirror(s,[(.072,1.432,.101),(.113,1.391-.03*i,.139),(.155,1.366-.05*i,.114),(.198,1.427,.088)])
        cord('gold','chest',path,.0036,6,4)
layer('veil','18 · Dust / draped linen')
tails('trouser',.37,.806,'Nomad overskirt',.022)
# The gold linen wraps over the right shoulder and under the opposite arm.
# The warped grid curves from the back of the neck to the lower left seam.
def sand_wrap():
    verts=[];values=[]
    rows,columns=37,97
    for i in range(rows):
        v=i/(rows-1)
        for j in range(columns):
            u=j/(columns-1)
            a=(u-.5)*pi*1.22
            roll=.16*sin(v*pi)
            x=(.19+.021*v+.027*roll)*sin(a)-.017*(1-v)
            y=1.493-.228*u-v*(.573-.156*u)-.036*cos(2*a)*sin(pi*v)
            ripple=a*8.1-7.9*v+.76*sin(a*2+v*5.1)
            fold=.012*sin(ripple)+.0047*sin(2*ripple+.46)+.0032*cos(ripple*3.32)
            z=.008+(.164+.026*sin(pi*v)+fold)*cos(a)
            y+=.009*cos(1.59*ripple)
            verts.append((x,y,z))
            values.append(.79+.125*sin(ripple)+.055*sin(ripple*2.56))
    mesh('Bias linen','trouser',torso,verts,grid_faces(rows,columns,False),1,False,values)
    for off in (0,1,3,6):
        row=verts[off*columns:(off+1)*columns]
        cord('thread',torso,offset(row,z=.0018),.00165 if off==0 else .00081,5,1,'Woven selvedge')
    for j in range(6):
        p=[(-.095-j*.018,1.425,-.085),(-.119-j*.019,1.484-.003*j,.01),
           (-.124-j*.016,1.439-.008*j,.086),(-.09-j*.016,1.364-.009*j,.143),
           (.006-j*.017,1.237-.023*j,.196),(.123-j*.017,1.128-.028*j,.168),
           (.166-j*.019,.971-.014*j,.122),(.188-j*.017,.83-.029*j,.151)]
        strip('Diagonal gathering','trouser',torso,p,.019,.006,lambda t:(-.44+t,.61-1.18*t,1),5,10)
        if j in (1,3):cord('thread',torso,offset(p,z=.006),.00118,6,5,'Linen stitch')
    for i in range(12):
        n=i/11
        x=-.18+.11*n
        p=[(x,1.42,-.079),(x*1.06,1.36,-.14),(x*.65,1.24,-.16),
           (x*.6+.057,1.057,-.141),(x*.4+.119,.902,-.16),(x*.44+.151,.53-n*.19,-.235)]
        strip('Sand train','trouser',lambda p:blend('tails','chest',smooth(.94,1.19,p[1])),p,.021,.008,
            (0,.12,-1),5,8)
sand_wrap()
# Armoured ceremonial white waistcoat.
layer('straps','19 · Harness / silver hardware')
for s in [-1,1]:
    path=mirror(s,[(.106,1.454,.076),(.137,1.383,.108),(.134,1.313,.122),
        (.117,1.229,.114),(.093,1.126,.113),(.091,1.011,.104)])
    strip('Harness bands','ivory',torso,path,.027,.007)
    for v in path[1:-1]:
        x,y,z=v
        box('Harness clip','chrome','chest',(x,y,z+.012),(.048,.025,.016),.004,rot('Y',.48*s))
    strip('Yoke','ivory','chest',mirror(s,[(.134,1.38,.115),(.044,1.327,.156),(-.113,1.239,.119)]),.016,.004)
# Small, local variants for linen, leather and jeweled peaked shoulders.
layer('frost','20 · Scalloped cuff / plumes')
for s,k in [(-1,'R'),(1,'L')]:
    for j in range(12):
        a=j*.19
        path=mirror(s,[(.12,1.422,.047),(.162+.009*j,1.45-.0029*j,.079-.01*j),
             (.185+.012*j,1.509-.004*j,.069-.017*j),(.191+.012*j,1.55-.005*j,.062-.018*j)])
        strip('Glass plumes','trim','arm.'+k,path,lambda t:.019*sin(t*pi)**.68+.0002,.006,steps=4)
layer('cuff','22 · Flared ivory cuffs')
for s,k in [(-1,'R'),(1,'L')]:
    # The bell is open at the wrist. Its turned lip is sewn back to the
    # underside, leaving clearance for a bent palm and the microphone.
    X=s*.218
    def pleat(a,y,i):
        t=smooth(.853,.793,y)
        f=sin(12*a-.44*t)+.29*sin(24*a+.58*t)
        return (1+.098*t*f,1+.115*t*f,.0044*t*cos(a*6),.83+.16*f*t)
    loft('Ruffled cuff','cloth',arm(k),[(.837,.046,.048),(.805,.056,.057),(.794,.066,.068),
          (.792,.069,.071),(.796,.071,.073),(.804,.066,.069),(.823,.057,.058),(.848,.05,.052)],
          X,n=72,cap=False,warp=pleat)
    for y,r in [(.796,.07),(.805,.065)]:
        path=[]
        for j in range(97):
            a=tau*j/96
            u,v,dy,_=pleat(a,y,0)
            path.append((X+r*u*sin(a),y+dy,(r+.002)*v*cos(a)))
        cord('thread',arm(k),path,.0011,5,1,'Embroidered edge')

layer('vest','23 · Waistcoat')
loft('Waistcoat','velvet',torso,[(y,r+.013,d+.013,*rest) for y,r,d,*rest in jacket if y>1.015],n=30,warp=ribbing)
