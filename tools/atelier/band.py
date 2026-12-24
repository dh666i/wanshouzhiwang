# Local rigid sections for the backing musicians. Their shoulders, elbows,
# hands and instruments have individual pivots. Metres, Y up, +Z forward.
def band_costumes():
    band_heads()
    for k,s,n in [('R',-1,74),('L',1,75)]:
        layer('prop_bandPalm'+k,str(n)+' · Players / fingers '+k)
        # Wrist is the origin. Relaxed curved fingertips point forward.
        loft('Player palm','skin','hips',[(-.032,.025,.012,.021),(-.024,.043,.018,.035),
             (0,.043,.022,.043),(.018,.037,.015,.039),(.027,.024,.011,.017)],n=16)
        oval('Player wrist','skin','hips',(0,0,.009),(.035,.026,.038))
        for j,reach in enumerate([.061,.072,.068,.052]):
            x=(j-1.5)*.019*s
            path=[(x,.006,.058),(x*1.08,.012-.004*j,.062+reach*.39),
                  (x*1.14,-.003-.004*j,.062+reach*.84),(x*1.12,-.026-.006*j,.062+reach)]
            cord('skin','hips',path,lambda t:.0098-.0025*t,8,4,'Finger')
            oval('Finger tip','shell','hips',path[-1],(.0078,.009,.0085),9,5)
        cord('skin','hips',mirror(s,[(-.024,0,.011),(-.047,-.008,.036),(-.059,-.023,.064),
                     (-.049,-.031,.088)]),lambda t:.015-.005*t,10,4,'Opposing thumb')
    layer('prop_bandShirt','54 · Players / black wrap')
    loft('Neck','skin','hips',[(.409,.065,.06),(.475,.054,.05),(.537,.06,.06)],n=14)
    loft('Fitted jacket','velvet','hips',[(-.071,.193,.133),(.027,.194,.139),(.132,.153,.112),
          (.205,.169,.121),(.29,.184,.125),(.338,.211,.128),(.402,.23,.111),(.425,.174,.079),
          (.45,.098,.081),(.481,.082,.073)],n=24,warp=lambda a,y,j:(1+.019*cos(7*a+y*11),1+.048*sin(67*y+sin(7*a)),0,.91+.08*sin(67*y)))
    for s in [-1,1]:
        strip('Collar','graphite','hips',mirror(s,[(.065,.456,.069),(.111,.393,.095),(.08,.302,.128),
             (.028,.192,.138),(.006,.124,.114)]),.018,.003)
        cord('jet','hips',mirror(s,[(.05,.041,.135),(.118,.058,.109),(.149,.064,.083)]),.009)
    for j in range(4):
        oval('Popper','metal','hips',(0,.166-.038*j,.127),(.0047,.0047,.003),7,5)
    for key,title,rows in [
        ('upper','55 · Players / shoulder',[(0,.036),(.07,.079),(.22,.074),(.33,.065),(.42,.071),(.61,.075),(.83,.089),(.97,.079),(1.13,.035)]),
        ('lower','56 · Players / cuff',[(0,.05),(.048,.052),(.12,.045),(.24,.053),(.37,.057),(.41,.052),(.65,.064),(.82,.071),(1,.059)]),
        ('leg','57 · Players / jeans',[(0,.069),(.054,.081),(.102,.074),(.146,.082),(.38,.073),(.76,.08),(.84,.095),(.91,.092),(1.08,.096)])]:
        layer('prop_band'+key,title)
        loft('Seamed section','velvet' if key!='leg' else 'black','hips',[(u-.5,r,r) for u,r in rows],
            n=17,warp=lambda a,y,j:(1+.035*sin(7*a),1+.057*sin(7*a-14*y),.016*sin(a*3+6*y),.89+.09*sin(a*5+12*y)))
        if key=='lower':
            for y in [-.465,-.425]:
                cord('oxide','hips',arc(0,y,0,.051,.051,n=18),.003,4,1)
        else:
            for side in [-1,1]:
                cord('graphite','hips',[(side*r,y-.5,.004) for y,r in rows],.0014,4,2)

def strings(key,title,bass=False,violin=False):
    layer('prop_'+key,title)
    # Carved body in a local plane. Fingerboard runs along positive X.
    role='bronze' if violin else 'jet' if bass else 'inlay'
    wood='hide' if violin else 'black'
    l=.41 if violin else .875 if bass else .703
    r=.178 if violin else .34
    w=.114 if violin else .178
    rows=52
    vertices=[];shade=[]
    for shrink,d in [(.93,-.051),(1,-.043),(1,.021),(.974,.034),(.8,.038),(.18,.04)]:
        for i in range(rows):
            a=tau*i/rows
            k=cos(a)
            waist=.39*exp(-((k-.14)/.29)**2)
            flare=.19*(1-k)-.18*k*k
            x=r*k*shrink
            y=w*sin(a)*(1+flare-waist)*shrink
            if not violin and k>.41 and sin(a)<0:y*=.63
            vertices.append((x,y,d))
            shade.append(.68+.2*shrink+.07*sin(48*y+sin(x*14)))
    fs=grid_faces(6,rows)
    fs.append(tuple(range(rows-1,-1,-1)))
    fs.append(tuple(range(5*rows,6*rows)))
    mesh('Carved bout',role,'hips',vertices,fs,1,False,shade)
    box('Fingerboard',wood,'hips',((l+.08)*.5,0,.042),(l-.06,.062 if not violin else .048,.034),.008)
    box('Pegbox',role,'hips',(l+.058,.011,.044),(.124,.081,.036),.009,rot('Z',.13))
    for j in range(4 if violin or bass else 6):
        y=(j-(1.5 if violin or bass else 2.5))*(.008 if not bass else .012)
        cord('chrome','hips',[(-.081,y,.071),(0,y,.074),(l,y,.069),(l+.037,y*.71,.061)],.00092,4,1)
        oval('Machine head','metal','hips',(l+.023+.03*(j//2),(-1)**j*.055+.011,.044),(.009,.017,.008),8,5)
    box('Bridge','trim','hips',(-.078,0,.062),(.018,.091,.021),.002)
    if not violin:
        for x in [.014,.112]:
            box('Pickups','ivory','hips',(x,0,.053),(.033,.083,.023),.003)
        for j in range(17):
            box('Fret','metal','hips',(l-.027-(l-.16)*(1-.91**j),0,.062),(.002,.066,.004),0)
        for x in [.042,-.039,-.082]:
            oval('Volume','trim','hips',(x,-.095,.042),(.012,.012,.009),9,5)
    else:
        for s in [-1,1]:
            cord('black','hips',[(-.068,.054*s,.043),(-.055,.061*s,.044),(-.019,.044*s,.044),
                 (.008,.044*s,.044),(.018,.053*s,.043)],.004)
            box('Side rest','black','hips',(-.123,.058*s,.048),(.063,.041,.018),.008)
band_costumes()
strings('electric','58 · Players / electric guitar')
strings('bass','59 · Players / bass',bass=True)
strings('violin','60 · Players / violin',violin=True)

def cello():
    # The endpin tip is the local origin. The entire instrument can lean
    # towards a shoulder without skating across the stage.
    layer('prop_cello','77 · Strings / maple cello')
    outline=[(0,.301),(.107,.308),(.178,.349),(.219,.424),(.214,.503),
             (.182,.57),(.17,.596),(.192,.605),(.149,.619),(.125,.661),
             (.126,.724),(.146,.762),(.174,.779),(.14,.79),(.167,.85),
             (.169,.918),(.14,.974),(.092,1.014),(.04,1.029),(0,1.034)]
    loop=outline+[(-x,y) for x,y in outline[-2:0:-1]]
    for title,role,rows in [
        ('Curved ribs','leather',[(.968,-.067),(.961,-.061),(.961,.061),(.968,.067)]),
        ('Arched back','inlay',[(.17,-.083),(.68,-.079),(.96,-.071),(1,-.071),(1,-.061),(.95,-.061)]),
        ('Spruce top','bronze',[(.95,.061),(1,.061),(1,.071),(.96,.071),(.68,.078),(.17,.084)])]:
        vs=[];shade=[]
        for scale,z in rows:
            for x,y in loop:
                vs.append((x*scale,.673+(y-.673)*scale,z))
                shade.append(.59+.32*(1-scale)+.056*sin(x*91+y*9))
        faces=grid_faces(len(rows),len(loop))
        if title!='Curved ribs':
            a=(len(rows)-1)*len(loop)
            faces.append(tuple(range(len(loop)-1,-1,-1)) if title=='Arched back' else tuple(range(a,a+len(loop))))
        mesh(title,role,'hips',vs,faces,1,False,shade)
    cord('wool','hips',[(.961*x,.673+.961*(y-.673),.072) for x,y in loop+[loop[0]]],.0026,5,4,'Purfling')
    cord('chrome','hips',[(0,.008,0),(0,.321,0)],.007,9,1,'Endpin')
    oval('Foot','black','hips',(0,.011,0),(.013,.011,.013))
    loft('Tailpiece','black','hips',[(.295,.01,.01,.015),(.33,.015,.01,.083),
        (.42,.028,.01,.102),(.51,.044,.012,.118),(.516,.043,.01,.119)],n=14)
    loft('Neck','bronze','hips',[(.985,.038,.048,.035),(1.031,.031,.039,.048),
        (1.261,.024,.021,.056),(1.369,.022,.037,.007),(1.426,.026,.036,.004)],n=12)
    strip('Ebony board','black','hips',[(0,.728,.115),(0,.98,.101),(0,1.278,.079)],
          lambda t:.053-.028*t,.008)
    for s in [-1,1]:
        path=mirror(s,[(.069,.59,.079),(.088,.59,.079),(.083,.614,.081),
             (.069,.638,.083),(.063,.686,.083),(.052,.715,.082),(.043,.71,.082)])
        cord('black','hips',path,.005,6,3,'Sound holes')
        for tip in [path[0],path[-1]]:oval('Sound hole','black','hips',tip,(.009,.009,.002),8,5)
        strip('Bridge','thread','hips',mirror(s,[(.041,.647,.077),(.033,.647,.123),
             (.043,.647,.143),(.007,.647,.154)]),.009,.002,(0,1,0))
        for i in range(2):
            y=1.305+.041*i+.022*s
            cord('black','hips',[(0,y,.037),(.063*s,y,.037)],.006,6,1,'Tuning peg')
            oval('Key','black','hips',(.06*s,y,.037),(.016,.017,.009))
        oval('Scroll','bronze','hips',(.022*s,1.417,.038),(.021,.034,.031))
        oval('Scroll centre','wool','hips',(.04*s,1.417,.038),(.006,.016,.015))
    for j in range(4):
        x=j-1.5
        cord('chrome','hips',[(x*.02,.507,.132),(x*.018,.647,.154-.003*x*x),
              (x*.011,1.279,.087),(x*.011,1.328,.056)],.0013,6,1,'String')
    layer('prop_stringBow','78 · Strings / frog, stick and hair')
    cord('wool','hips',[(0,-.079,0),(0,.021,0),(0,.327,-.011),(0,.588,-.004),
                        (0,.625,.002)],lambda t:.007-.0034*t,8,4,'Stick')
    box('Frog','black','hips',(0,.017,-.014),(.017,.067,.029),.003)
    box('Ferrule','chrome','hips',(0,.046,-.016),(.019,.012,.03),.002)
    box('Bow tip','ivory','hips',(0,.628,-.012),(.012,.012,.032),.003)
    box('Bow hair','thread','hips',(0,.337,-.028),(.011,.58,.0025),0)
cello()

def soloists():
    layer('prop_bandScarf','79 · Keys / dusk blue wrap')
    def wrap(a,y,j):return (1+.02*sin(a*10),1+.02*sin(a*11),.012*sin(a+.3*j),.72+.19*sin(5*a+j))
    loft('Silk wrap','blue','hips',[(.033,.091,.126),(.043,.098,.129),(.072,.103,.123),
         (.105,.098,.117),(.132,.081,.106),(.156,.056,.081),(.165,.017,.016)],n=25,warp=wrap)
    stitch=Batch()
    for j in range(26):
        a=tau*j/26
        for y in [.053,.093]:
            p=V((sin(a)*.101,y+.01*sin(a+.8),cos(a)*(.13 if y<.08 else .119)))
            d=V((cos(a),0,-sin(a)))*.009
            h=V((0,.012,0))
            stitch.strand([p-h,p-d,p+h,p+d,p-h],.0015,4,1)
        stitch.strand([(sin(a)*r,y,cos(a)*r*1.22) for r,y in [(.098,.105),(.083,.136),(.061,.157)]],.0012)
    stitch.make('Scarf jacquard','chain','hips')
    for s in [-1,1]:
        path=mirror(s,[(0,.082,-.108),(.038,.051,-.154),(.062,-.049,-.146),(.071,-.182,-.136)])
        strip('Knot tail','blue','hips',path,.021,.003,(0,0,-1))
        cord('chain','hips',offset(path,x=.015*s,z=-.004),.0019)
    layer('prop_bandLocks','80 · Strings and vocals / long gathered hair')
    f,ends=Batch(),Batch()
    for j in range(39):
        a=tau*(.293+.415*j/38)
        x=sin(a);z=cos(a)
        p=[(.035*x,.139,.049*z),(.093*x,.098,.111*z),(.108*x,.019,.131*z),
             (.102*x,-.086,-.074+.091*z),(.107*x,-.161,-.13+.049*z),
             (.148*x+.012*sin(j),-.278+.039*cos(j*2),-.134+.039*z),
             (.155*x+.026*cos(j),-.436+.077*sin(j),-.15+.017*z)]
        hair_lock(f,p,.013+.004*cos(j),.005,(x,0,z),.68+.36*sin(j*3.6))
        for k in range(2):
            thin=[(a+.005*x+.007*cos(i*.92+j*2.24+k),b,c+.005*z+.006*sin(i*1.65+j+k*1.6))
                  for i,(a,b,c) in enumerate(p)]
            thin[-1]=tuple(V(thin[-1])+V((.012*cos(7*j+k),.035*sin(j*3.82+k),-.023*cos(j*.47))))
            hair_lock(ends,thin,.002-.0012*k,.00047,(x,.15,z),.94+.17*sin(j+3*k),2,3)
    f.make('Long hair','graphite','hips')
    ends.make('Combed locks','jet','hips')
    layer('prop_bandLight','81 · Strings / ivory wrap')
    loft('Neck','skin','hips',[(.41,.061,.05),(.476,.046,.05),(.541,.054,.054)],n=14)
    loft('Silk blouse','cloth','hips',[(-.063,.197,.141),(.023,.188,.118),
        (.11,.137,.107),(.169,.14,.113),(.265,.172,.144,.015),(.321,.179,.145,.011),
        (.373,.204,.122),(.414,.205,.109),(.438,.166,.083),(.468,.074,.074)],n=27,
        warp=lambda a,y,j:(1+.035*sin(9*a+y*3),1+.05*sin(11*a-.8*y),.012*sin(3*a),.82+.13*sin(11*a-.8*y)))
    for s in [-1,1]:
        p=mirror(s,[(.066,.472,.053),(.096,.435,.097),(.081,.383,.133),
            (.057,.34,.155),(.007,.281,.17)])
        strip('Notched lapel','ivory','hips',p,.022,.004)
        cord('trim','hips',offset(p,x=.019*s,z=.003),.002)
        oval('Bronze button','trim','hips',(.076*s,.097,.095),(.007,.008,.005))
    layer('prop_bandTee','82 · Players / rolled short sleeve')
    loft('Shirt sleeve','black','hips',[(-.05,.083,.086),(-.027,.088,.088),
         (.025,.084,.087),(.106,.079,.086),(.316,.094,.091),(.49,.084,.078),(.573,.035,.032)],n=16)
    loft('Upper arm','skin','hips',[(-.58,.031,.032),(-.51,.051,.05),(-.3,.056,.055),
         (-.168,.066,.061),(.041,.064,.064),(.122,.051,.051)],n=14)
    layer('prop_bandFore','83 · Players / exposed forearm')
    loft('Forearm','skin','hips',[(-.526,.03,.029),(-.398,.039,.034),(-.102,.045,.043),
         (.205,.06,.055),(.367,.055,.05),(.509,.047,.049),(.555,.034,.033)],n=15)
    for h in [-.361,-.321,-.28]:cord('black','hips',arc(0,h,0,.041,.04,n=20),.008,5,1,'Wristband')
    layer('prop_bandJersey','84 · Strings / silk sleeve')
    loft('Blouse sleeve','cloth','hips',[(-.551,.038,.039),(-.436,.058,.057),(-.403,.059,.061),
        (-.357,.073,.074),(-.285,.082,.083),(-.146,.075,.077),(.11,.079,.08),(.38,.085,.082),
        (.486,.082,.089),(.605,.039,.04)],n=21,warp=lambda a,y,j:(1+.06*cos(a*9),1+.04*cos(9*a),.016*sin(7*a),.88+.07*cos(8*a+y)))
    layer('prop_bandPrint','85 · Synth / embroidered flame')
    flame=Batch()
    for j in range(12):
        x=(j-5.5)*.021
        z=.146-.31*x*x/.17
        flame.strand([(x,.217+.046*sin(.3*j),z-.013),(x-.015,.291+.026*sin(j),z),
            (x+.007,.347+.012*sin(j*1.6),z-.003),(x+.014,.375+.04*cos(j),z-.015)],lambda t:.012*(1-t*t))
    flame.make('Flame','scarlet','hips')
    oval('Emblem','blue','hips',(0,.22,.129),(.056,.055,.012))
soloists()

def diamond_trimming():
    layer('prop_lace','61 · Umbrella dancers / gold bib')
    for s in (-1,1):
        for j in range(3):
            pts=mirror(s,[(.071+j*.013,.436,.072),(.107+j*.016,.392,.124-j*.009),
              (.096+j*.019,.306,.137-j*.009),(.056+j*.017,.223,.121-j*.006),(.004,.174-j*.03,.112)])
            cord('champagne','hips',pts,.0024,5,4,'Scarf thread')
            for i,v in enumerate(curve(pts,4)):
                if (i+j)%3==0:oval('Gorget detail','ivory','hips',v,(.004,.006,.003),6,4)
        for j in range(5):
            a=.055+j*.02
            p=mirror(s,[(a,.401,-.059),(a,.348,-.134+.014*j),(.023,.216,-.113),(.008,.09,-.119)])
            cord('trim','hips',p,.0021,5,3,'Scarf thread')
    oval('Buckle','trim','hips',(0,.044,.131),(.031,.029,.012))
    oval('Buckle stone','jewel','hips',(0,.044,.141),(.016,.016,.006))
    layer('prop_bow','62 · Umbrella dancers / sash ends')
    for s in [-1,1]:
        for j in range(2):
            pts=[(.007*s,0,0),(.04*s,-.068,-.009),(.038*s,-.138,-.056),
                    (.073*s,-.211,-.07),(.052*s,-.296-.049*j,-.093),(.083*s,-.42+.091*j,-.127)]
            strip('Sash silk','ivory' if j else 'inlay','hips',offset(pts,x=s*.022*j),.019,.003,(0,0,-1))
            cord('champagne','hips',offset(pts,x=s*(.022*j+.015),z=-.003),.0019,5,3)
    layer('prop_umbra','63 · Umbrella dancers / radial ribs')
    stems=Batch()
    for k in range(12):
        a=tau*k/12
        path=[(sin(a)*.714*f,.016+.31*f**1.66,cos(a)*.714*f) for f in (.02,.22,.41,.58,.76,.91,1)]
        stems.strand(path,.0038,5,3)
        stems.strand([(0,.233,0),path[3]],.004,5,1)
        oval('End cap','trim','hips',path[-1],(.009,.014,.009),7,5)
    stems.make('Rib','bronze','hips')
    layer('prop_luoCollar','64 · Luoyang / crossed collar')
    for s in [-1,1]:
        pts=mirror(s,[(.083,.47,.057),(.108,.438,.102),(.083,.383,.163),(.026,.314,.161),(-.067,.231,.148)])
        strip('Collar','inlay','hips',pts,.016,.003)
        cord('trim','hips',offset(pts,y=-.011,z=.005),.0021)
        for j in range(4):
            oval('Gorget detail','bronze','hips',(.132*s,.404-j*.017,.137),(.007,.005,.004),7,5)
    layer('prop_hatTail','65 · Luoyang / red silk tassel')
    for s in (-1,1):
        for j in range(4):
            path=mirror(s,[(.281,-.057,.194),(.282,-.114,.19),(.276,-.172,.187),(.281+.005*j,-.242+.01*j,.18)])
            cord('scarlet','hips',path,.0022,5,2,'Tassel')
        oval('Hat bead','gold','hips',(.28*s,-.172,.188),(.011,.02,.011))
diamond_trimming()
