"""Armoured parade ensemble. Local origins at the helmet, hip, elbow,
wrist, knee and ankle. All four guards share each finished geometry."""
def guard():
    anchor='hips'
    layer('prop_helm','29 · Procession / helmet')
    loft('Closed helm','chrome',anchor,[
        (-.121,.046,.06,.005),(-.105,.078,.093),(-.066,.093,.112),
        (-.02,.104,.129),(.03,.11,.135),(.078,.103,.126),(.111,.085,.11),
        (.136,.052,.076),(.148,.009,.019)],n=24)
    # Continuous recessed black visor beneath raised brow ridge.
    loft('Visor','black',anchor,[(-.068,.099,.11,.013),(-.054,.107,.127,.012),
        (-.016,.113,.138,.007),(.026,.108,.135,.01)],n=28)
    loft('Rolled brow','metal',anchor,[(.006,.11,.136,.009),(.011,.118,.141,.01),
        (.021,.119,.144,.006),(.026,.11,.139,.009)],n=32)
    for side in [-1,1]:
        for j in range(3):
            d=j*.013
            line=mirror(side,[(.014+d,.021,.144-d*.46),(.04+d,.062,.119-d),
                 (.048+d,.113,.048-d),(.042+d,.113,-.06+d),(.025+d,.052,-.128+d)])
            strip('Helmet fluting','metal',anchor,line,lambda t:.006+.003*sin(pi*t),
                 .005,lambda t:(side*.42,sin(pi*t),cos(pi*t)),3,6)
        for j in range(2):
            line=mirror(side,[(.103,.032,.05),(.11,-.009,.066),(.098,-.059,.087),
                   (.078,-.103,.098),(.051,-.13,.095)])
            strip('Cheek plate','metal' if not j else 'trim',anchor,
                  offset(line,x=j*side*.008,z=j*.011),.041 if not j else .003,
                  .009 if not j else .005,(side,0,.54),4,7)
        for i in [0,1,2]:
            oval('Temple boss',['black','trim','oxide'][i],anchor,
                 (side*(.107+i*.007),.005,-.01),(.013,.04-i*.01,.04-i*.01),14,8)
        cord('trim',anchor,mirror(side,[(.071,.017,.12),(.053,.007,.139),
             (.024,.002,.147),(.005,-.007,.147)]),.0032,6,4)
        strip('Sight opening','oxide',anchor,mirror(side,[(.079,-.011,.113),(.052,-.02,.137),
               (.023,-.022,.144)]),.003,.0012,(.29*side,0,1))
    # Slotted mouth guard. The dark visor shows through the unfilled slots.
    for side in [-1,1]:
        for j in range(5):
            x=.007+.013*j
            path=mirror(side,[(x,-.044-j*.003,.15-.0023*j),
                 (x*1.04,-.067,.147-.003*j),(x*.88,-.103+.003*j,.12-.0031*j)])
            strip('Breather','metal',anchor,path,.0044,.002,(.25*side,0,1),3,4)
    cord('trim',anchor,[(-.068,-.087,.1),(-.04,-.11,.115),(0,-.119,.12),
         (.04,-.11,.115),(.068,-.087,.1)],.0056,7,4)
    strip('Nasal','metal',anchor,[(0,.135,.064),(0,.09,.125),(0,.024,.15),
        (0,-.029,.151),(0,-.082,.151)],lambda t:.006+.012*sin(pi*t),.01)
    # Filled crest bed and short comb above the skull.
    strip('Crest bed','graphite',anchor,[(0,.029,.117),(0,.154,.104),
        (0,.191,0),(0,.148,-.139),(0,.003,-.144)],.033,.023,(1,0,0),6,7)
    for j in range(13):
        x=(j-6)*.0029
        path=[(x,.019,.145),(x,.157,.119),(x,.17,-.008),
              (x,.135,-.148),(x,-.01,-.18)]
        cord('metal' if abs(j-6)==6 else 'velvet',anchor,path,
              lambda t:.003+.018*sin(pi*t),7,4,'Crest')
    for i in range(31):
        a=i/30*pi
        p=[(0,.048+.129*sin(a),.142*cos(a)),(.003,.049+.13*sin(a),.163*cos(a)),
            (0,.048+.134*sin(a),.181*cos(a))]
        cord('graphite',anchor,p,.0041,4,1,'Helmet fluting')
    layer('prop_tunic','30 · Procession / cutaway tunic')
    # Cropped jacket and white waistcoat on a dancer, slim through the ribs.
    loft('Neck','shell',anchor,[(.431,.078,.088),(.506,.059,.057),
         (.551,.06,.058),(.616,.064,.066)],n=20)
    loft('Tunic','black',anchor,[(-.045,.167,.124),(-.016,.178,.132),
        (.014,.179,.13),(.052,.156,.111),(.086,.153,.108),(.11,.162,.116),
        (.128,.154,.115),(.194,.164,.116),(.263,.183,.124),(.348,.206,.132),
        (.409,.222,.121),(.452,.21,.108),(.465,.178,.098),(.487,.115,.081),
        (.496,.078,.069)],n=28,
        warp=lambda a,y,j:(1+.025*cos(6*a+y*25),1+.024*sin(9*a+17*y),
              .009*cos(4*a+y*11),.89+.075*sin(5*a+26*y)))
    loft('Shirt hem','cloth',anchor,[(.004,.161,.125),(.011,.177,.134),
        (.026,.181,.133),(.042,.158,.125)],n=30,warp=lambda a,y,i:
        (1,1,.007*sin(7*a),.91-.05*cos(4*a)))
    # Continuous ivory bib with sharply defined points at the shoulder.
    def bib_point(x,y):
        z=.142-.052*smooth(.374,.51,y)-.022*smooth(.22,.078,y)
        return (x,y,(z+.009)*sqrt(max(.18,1-(x/.244)**2)))
    for side in [-1,1]:
        rows=[(.013,.09),(.044,.092),(.083,.073),(.131,.043),(.203,.061),
              (.278,.084),(.374,.16),(.402,.156),(.459,.08),(.495,.046)]
        v=[]
        for y,w in rows:
            for j in range(9):
                x,y0,z=bib_point(w*j/8*side,y)
                v.append((x,y0,z+.0028*cos(j*2.8)))
        mesh('Pressed bib','cloth',anchor,v,grid_faces(len(rows),9,False,side<0),1)
        # Separate planes preserve the triangular lapel point in wide views.
        v=[];tones=[]
        for j in range(19):
            t=j/18
            y=.144+.293*t;x=.03+.105*t
            w=.006+.07*t
            for i in range(7):
                u=i/6
                p=V(bib_point(side*(x+w*(2*u-1)),y+.034*t*u))
                p.z+=.009+.006*sin(pi*u)
                p.y-=.07*max(0,(t-.82)/.18)*(1-u)
                v.append(p)
                tones.append(.84+.15*sin(pi*u))
        mesh('Ivory peaks','ivory',anchor,v,grid_faces(19,7,False,side<0),shading=tones)
        cord('cloth',anchor,v[6::7],.002,5,1,'Braid')
        strip('Collar','cloth',anchor,mirror(side,[(.005,.457,.104),(.051,.48,.085),
              (.068,.502,.034),(.06,.499,-.05),(0,.513,-.075)]),.026,.008,
              lambda t:(side*.6,.32,cos(pi*t)),3,6)
        cord('graphite',anchor,mirror(side,[(.147,.452,-.064),(.121,.368,-.119),
              (.107,.245,-.1),(.09,.126,-.103),(.115,.014,-.093)]),.0026,5,4,'Braid')
    oval('Tie knot','ivory',anchor,(0,.461,.112),(.03,.038,.021))
    strip('Tie bridge','cloth',anchor,[(0,.462,.113),(.004,.423,.143),(.01,.383,.166),
          (.008,.366,.167)],.028,.012,(0,.03,1),4,9)
    layer('prop_scarf','45 · Procession / loose cravat')
    # Both tails share the pivot just below the knot. Leave room for the
    # folds of the tunic and the tips of the belt tabs underneath.
    for j in range(2):
        pts=[];shade=[]
        for n in range(31):
            u=n/30
            for i in range(13):
                f=i/6-1
                fold=cos(f*5.8+u*4+j*2)
                x=f*(.02+.016*u)-u*(.085-.047*j)+.018*sin(tau*u)
                y=-u*(.571-.081*j)+.012*f*u**6
                z=.018*u+.017*u*u-.014*j+.0055*fold+.007*sin(7*u+f)
                pts.append((x,y,z));shade.append(.91+.072*fold)
        mesh('Silk scarf','cloth',anchor,pts,grid_faces(31,13,False,True),1,False,shade)
        cord('ivory',anchor,pts[::13]+pts[-12:]+pts[-14::-13],.00175,5,1,'Braid')
        cord('thread',anchor,pts[-26:-13],.0016,5,1,'Braid')
    layer('prop_sleeve','39 · Procession / sleeves')
    loft('Folded sleeve','black',anchor,[(-.335,.049,.056),(-.309,.061,.067),
        (-.281,.061,.066),(-.246,.059,.063),(-.224,.064,.07),(-.18,.063,.072),
        (-.11,.071,.073),(-.052,.082,.088),(.008,.084,.091),(.046,.064,.071),(.062,.014,.02)],
        n=22,warp=lambda a,y,i:(1+.049*sin(5*a+y*63),1+.068*cos(4*a-y*55),
           .01*cos(a*4+21*y),.89+.11*sin(4*a+31*y)))
    cord('graphite',anchor,[(.026,-.051,-.082),(.031,-.15,-.066),(.039,-.283,-.05)],.002)
    layer('prop_mantle','40 · Procession / shoulder scales')
    # The X axis points outwards on the right shoulder, mirrored at assembly.
    oval('Shoulder lining','black',anchor,(.003,.009,0),(.086,.071,.09),20,10)
    for j in range(3):
        pts=[];shade=[]
        for i in range(9):
            t=i/8
            r=.086+.009*j+.013*t
            for m in range(25):
                a=(m/24-.5)*pi*1.29
                x=-.037+.032*j+.051*t
                y=.004+r*cos(a)-.024*j-.019*t-.006*cos(a*4)
                z=r*sin(a)
                pts.append((x,y,z));shade.append(.64+.31*t-.08*sin(4*a))
        # Rolled return and shadow surface close the edges on a raised arm.
        inside=[(x-.004,y-.006,z*.94) for x,y,z in pts]
        mesh('Bronze lames','bronze',anchor,pts,grid_faces(9,25,False),1,False,shade)
        mesh('Bronze return','hide',anchor,inside,grid_faces(9,25,False,True))
        mesh('Folded rim','bronze',anchor,pts[-25:]+inside[-25:],grid_faces(2,25,False))
        cord('trim',anchor,pts[-25:],.0033,6,1,'Bound shoulder edge')
        for i in [4,12,20]:
            oval('Skirt stud','gold',anchor,pts[-25+i],(.005,)*3,8,4)
    layer('prop_greave','31 · Procession / fitted trousers')
    loft('Calf','black',anchor,[(-.421,.045,.056),(-.374,.055,.063),(-.338,.06,.069),
          (-.305,.054,.064),(-.281,.059,.068),(-.204,.061,.074),(-.168,.063,.077),
          (-.125,.068,.077),(-.07,.061,.073),(-.041,.07,.077),(.009,.065,.075),
          (.036,.06,.069),(.061,.043,.045)],n=20,warp=lambda a,y,i:
          (1+.042*cos(5*a+y*48),1+.04*sin(4*a+y*67),.01*sin(4*a+17*y),.88+.09*cos(a*5)))
    for side in [-1,1]:
        cord('satin',anchor,mirror(side,[(.063,0,.012),(.066,-.144,0),(.059,-.258,-.003),(.055,-.366,0)]),.002)
    layer('prop_cuisse','32 · Procession / thighs')
    loft('Quilted leg','black',anchor,[(-.45,.041,.054),(-.418,.065,.078),(-.388,.069,.077),
        (-.334,.068,.081),(-.27,.081,.092),(-.21,.085,.099),(-.123,.092,.108),
        (-.061,.098,.117),(.003,.094,.103),(.053,.084,.092)],n=20,warp=lambda a,y,i:
        (1+.038*sin(a*7+y*23),1+.047*cos(a*8+17*y),.008*cos(3*a+24*y),.85+.1*sin(a*3)))
    cord('satin',anchor,[(.041,-.064,.101),(.035,-.236,.083),(.02,-.399,.074)],.0015)
    layer('prop_tasset','41 · Procession / separate leather tabs')
    # Independently pivoted on the waistband, with a folded ridge and
    # overlapping, rounded tips. The shin stays free when the knee bends.
    pts=[];tones=[]
    for j in range(11):
        t=j/10
        for i in range(13):
            u=i/6-1
            w=.042+.018*t
            pts.append((u*w,-.29*t+.046*t**6*u*u,
                        .068*t+.016*(1-u*u)+.003*sin(u*11-4*t)+.013*t**5))
            tones.append(.78+.12*cos(u*6)+.1*sin(11*u-4*t))
    mesh('Skirt','pewter',anchor,pts,grid_faces(11,13,False,True),1,False,tones)
    cord('graphite',anchor,pts[::13]+pts[-12:]+pts[-14::-13],.0025,5,1,'Leather welting')
    strip('Chased petal','oxide',anchor,[(0,-.014,.016),(.003,-.125,.049),
          (0,-.22,.069),(0,-.276,.091)],lambda t:.023*sin(pi*t)**.78,.005)
    for j in [1,5,9]:
        oval('Skirt stud','chrome',anchor,(0,pts[j*13+6][1],pts[j*13+6][2]+.006),(.0045,)*3,7,4)
    layer('prop_bracer','33 · Procession / vambraces')
    loft('Leather lining','leather',anchor,[(-.261,.038,.046),(-.24,.047,.051),
          (-.181,.052,.056),(-.09,.065,.066),(-.023,.064,.062),(.025,.048,.051)],n=22)
    loft('Burnished bracer','chrome',anchor,[(-.242,.042,.05),(-.227,.046,.055),(-.12,.061,.066),
         (-.059,.07,.074),(-.039,.069,.076)],n=24,
         warp=lambda a,y,i:(1+.039*cos(6*a),1+.034*cos(6*a),.029*cos(a)*(i/4)**3,.91+.08*cos(a*5)))
    for i in range(6):
        a=tau*i/6
        path=[(r*sin(a),y+.026*cos(a)*t,(r+.005)*cos(a)) for y,r,t in [(-.233,.047,0),
                   (-.13,.062,.11),(-.044,.072,1)]]
        cord('metal',anchor,path,.0025,5,3,'Reed')
    cord('oxide',anchor,arc(0,-.231,0,.048,.056,n=24),.004,6,1)
    layer('prop_sabatons','34 · Procession / sabatons')
    loft('Sole','black',anchor,[(0,.07,.135,.055),(.007,.077,.144,.055),
         (.036,.077,.144,.055),(.041,.074,.138,.055)],n=18)
    loft('Leather boot','leather',anchor,[(.031,.071,.134,.055),(.064,.073,.136,.052),
         (.088,.07,.124,.045),(.103,.066,.089,.006),(.13,.065,.073),(.172,.061,.067)],n=20)
    for j in range(5):
        path=[(.056*sin(a),.059+(.023+.014*j)*cos(a),.147-.024*j+.012*cos(a))
              for a in [pi*(q/10-.5) for q in range(11)]]
        cord('black',anchor,path,.0022,5,1,'Piping')
    cord('graphite',anchor,arc(0,.035,.054,.076,.146,n=32),.0027,6,1,'Welt')
    for side in [-1,1]:
        layer('prop_gauntlet_'+('L' if side==1 else 'R'),'35 · Procession / glove '+str(side))
        oval('Gauntlet palm','black',anchor,(0,-.037,0),(.033,.061,.046),14,9)
        oval('Glove back','hide',anchor,(.025*side,-.036,0),(.014,.044,.043),14,8)
        for j in range(4):
            z=.032-.021*j
            path=mirror(side,[(.018,-.052,z),(.021,-.085+.004*j,z),
                 (.001,-.098+.004*j,z),(-.02,-.09+.004*j,z),(-.029,-.066+.004*j,z)])
            cord('black',anchor,path,.0117,8,3)
            cord('hide',anchor,offset(path[:3],x=side*.005,y=-.004),.0115,7,3)
            oval('Knuckle','graphite',anchor,path[1],(.013,.012,.009),8,6)
        cord('leather',anchor,mirror(side,[(-.019,-.016,.031),(-.036,-.047,.038),
             (-.039,-.073,.018),(-.042,-.079,-.004)]),.0156,9,4)
        cord('jet',anchor,arc(0,-.009,0,.039,.045,n=24),.003,6,1)
    layer('prop_roundel','42 · Procession / shield')
    # Shield faces +Z. Centre-grip bar at the origin, away from the bowl.
    def dome(r):return .086+.062*(1-(r/.22)**2)
    N=48
    v=[];ao=[]
    for i in range(12):
        r=.008+i*.019
        for j in range(N):
            a=j*tau/N
            v.append((r*sin(a),r*cos(a),dome(r)+.003*cos(12*a)*sin(pi*i/11)))
            ao.append(.85+.13*sin(12*a))
    mesh('Embossed shield','metal',anchor,v,grid_faces(12,N),1,False,ao)
    def rim(r,z):return [(r*sin(tau*j/48),r*cos(tau*j/48),z) for j in range(49)]
    for i,r in enumerate([.213,.203,.183,.087,.074]):
        cord('metal' if i%2==0 else 'oxide',anchor,rim(r,dome(r)),.009 if i==0 else .004,7,1,'Rim')
    oval('Boss','chrome',anchor,(0,0,.15),(.071,.071,.042),24,10)
    cord('edge',anchor,rim(.051,.181),.0021,6,1,'Reed')
    for i in range(20):
        a=i*pi/10
        p=[(r*sin(a+.32*(r-.02)),r*cos(a+.32*(r-.02)),.15+.042*sqrt(1-(r/.071)**2))
           for r in [.013,.023,.035,.047,.057,.066]]
        cord('metal',anchor,p,.0022,5,2,'Reed')
    for i in range(12):
        a=tau*i/12
        path=[(r*sin(a+.21*t),r*cos(a+.21*t),dome(r)+.006)
                    for t,r in [(0,.078),(.3,.109),(.79,.157),(1,.182)]]
        strip('Laurel','chrome',anchor,path,lambda t:.005+.019*sin(pi*t),.007,(0,0,1),3,5)
        cord('metal',anchor,offset(path,z=.007),.0025,5,3,'Reed')
        for j in range(2):
            b=a+pi*j/12
            oval('Skirt stud','trim',anchor,(.193*sin(b),.193*cos(b),dome(.193)+.004),(.0055,)*3,7,5)
    cord('leather',anchor,[(0,-.084,.131),(0,-.082,.037),(0,-.066,.002),(0,.066,.002),
          (0,.082,.037),(0,.084,.131)],.014,9,4,'Handle')
    layer('prop_lance','43 · Procession / lance')
    loft('Spear shaft','metal',anchor,[(0,.016,.016),(.09,.015,.015),(.78,.013,.013),
          (1.18,.013,.013),(1.71,.015,.015)],n=12,sub=0)
    for y,h,r in [(0,.083,.027),(.218,.034,.02),(.316,.014,.02),(.352,.03,.021),
                  (1.54,.047,.024),(1.69,.07,.025)]:
        loft('Ferrule','chrome',anchor,[(y,r,r),(y+h,r,r)],n=16,sub=0)
        cord('trim',anchor,arc(0,y+h*.88,0,r+.001,r+.001,n=16),.003,5,1,'Knurl')
    loft('Leaf blade','metal',anchor,[(1.724,.011,.009),(1.768,.041,.019),
         (1.82,.042,.018),(1.96,.022,.008),(2.044,.001,.001)],n=6,sub=0,facets=True)
    for sign in [-1,1]:
        cord('edge',anchor,[(0,1.728,sign*.009),(0,1.809,sign*.019),
             (0,1.945,sign*.009),(0,2.038,sign*.001)],.0032,5,3,'Reed')
    layer('prop_finial','44 · Lectern / twin birds')
    # Ivory carving on a turned plinth. The two opposing beaks give this
    # piece its silhouette even across the cart. Carving runs around the back.
    loft('Carved pedestal','plaster',anchor,[(0,.059,.057),(.01,.061,.057),(.02,.051,.05),
         (.031,.049,.042),(.042,.061,.055),(.056,.051,.049),(.062,.034,.032)],n=24)
    for y,r in [(.017,.056),(.038,.059)]:
        cord('recess',anchor,arc(0,y,0,r,r*.91,n=32),.0024,5,1,'Reed')
    for s,h in [(-1,.113),(1,.215)]:
        line=[(-.021*s,h-.065,-.015),(-.034*s,h-.024,-.013),(-.019*s,h+.002,0),(.017*s,h+.012,.004)]
        cord('plaster',anchor,line,lambda t:.032+.014*sin(pi*t),14,5,'Eagle neck')
        oval('Crown','plaster',anchor,(.011*s,h+.018,0),(.066,.044,.041),24,12)
        for face in [-1,1]:
            oval('Carved eye','recess',anchor,(s*.036,h+.021,face*.037),(.006,.004,.005),9,6)
            path=mirror(s,[(-.031,h+.039,.021*face),(.006,h+.036,.036*face),
                           (.046,h+.028,.032*face),(.069,h+.018,.02*face)])
            strip('Eagle brow','plaster',anchor,path,.009,.008,(0,.1,face))
            for j in range(6):
                path=mirror(s,[(.027-.009*j,h+.007,.04*face),(-.013-.006*j,h-.026+.005*j,.041*face),
                              (-.048-.007*j,h-.047+.007*j,.025*face),(-.069-.004*j,h-.045+.011*j,.001)])
                strip('Carved feather','plaster',anchor,path,lambda t:.013*sin(pi*t)+.001,.006,(0,.2,face))
                cord('recess',anchor,offset(path,y=-.004,z=face*.004),.0011,4,3,'Feather groove')
        path=mirror(s,[(.044,h+.012,.001),(.072,h+.007,.002),(.098,h-.004,.002),(.104,h-.031,.002)])
        cord('plaster',anchor,path,lambda t:.022*(1-t**1.7)+.001,12,4,'Hooked beak')
        strip('Bill','recess',anchor,offset(path,y=-.011),lambda t:.009*(1-t)+.001,.004,(0,-1,0))
guard()
