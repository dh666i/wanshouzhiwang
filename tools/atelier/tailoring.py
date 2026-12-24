# Tailoring. Build one fabric shell per cut. The moving folds use the
# same influences as the cloth, avoiding floating stitching at the knees.
layer('base','02 · Form / anonymous')
def creases(a,y,i):
    w=.024*(sin(7*a+9*y)+.38*cos(12*a-7*y))
    k=sin(76*y+2.8*sin(a*2+4*y)+.6*cos(a*4))+.48*cos(126*y+3*cos(a*2))
    v=exp(-((y-.51)/.098)**2)+.92*exp(-((y-.22)/.082)**2)+.62*exp(-((y-.81)/.073)**2)
    return (1+w+.082*k*v,1+.69*w+.076*k*v,.01*cos(3*a+19*y),.88+.135*k*v+.05*cos(a*2))
# A continuous garment from both hems to the waistband. The two inner
# half-loops share the same saddle vertices before joining the hip rings.
def trousers():
    pts=[];fs=[];shade=[]
    def point(p,ao):
        pts.append(p);shade.append(ao)
        return len(pts)-1
    def bridge(A,B,side):
        for i in range(len(A)):
            j=(i+1)%len(A)
            face=(A[i],A[j],B[j],B[i])
            fs.append(face if side>0 else face[::-1])
    def trouser_bind(p):
        x,y,z=p
        k='L' if x>=0 else 'R'
        if y<.7:return leg(k)(p)
        return blend('hips','thigh.'+k,(1-smooth(.79,.968,y))*smooth(.001,.085,abs(x)))
    common={};upper={}
    for s,k in [(-1,'R'),(1,'L')]:
        before=None
        for r,row in enumerate(prof):
            y,w,d,*rest=row
            ring=[]
            for j in range(32):
                a=tau*j/32-.125*pi
                u,v,b,ao=creases(a*s,y,r)
                # Keep inner seams on their authored side of the symmetry
                # plane so ankle folds never acquire the other shin's weights.
                x=max(.003,.089+w*sin(a)*u)
                z=(rest[0] if rest else 0)+d*cos(a)*v
                ring.append(point((x*s,y+b,z),ao))
            if before:bridge(before,ring,s)
            before=ring
        ring=[]
        for j in range(32):
            if j<=20:
                a=pi*j/20
                x=.198*sin(a)
                p=(s*x,.791+.035*sin(a)**2,-.004+.093*cos(a)+.026*sin(2*a)**2*cos(a))
            else:
                a=pi*(j-20)/12
                p=(0,.791-.029*sin(a),-.004-.093*cos(a))
            if j==0 or j>=20:
                if j not in common:common[j]=point(p,.63 if j>20 else .8)
                ring.append(common[j])
            else:ring.append(point(p,.876+.064*sin(a*9)))
        bridge(before,ring,s)
        upper[s]=ring[:21]
    before=upper[1][:-1]+upper[-1][:0:-1]
    for y,w,d,cz in [(.849,.197,.119,-.006),(.879,.194,.127,-.006),(.905,.188,.121,-.003),
                      (.922,.186,.128,-.005),(.939,.177,.126,-.005),(.964,.172,.119,0),(.982,.165,.113,0)]:
        ring=[]
        for j in range(40):
            a=tau*j/40
            gather=.03*sin(14*a+8*y)+.013*cos(21*a-24*y)+.027*sin(81*y+9*a)
            seam=exp(-min(j,40-j)**2/2)
            ring.append(point((w*sin(a)*(1+gather),y+.007*sin(3*a+32*y),cz+d*cos(a)*(1+gather)-.004*seam),
                              .9+gather*2-.1*seam))
        bridge(before,ring,1)
        before=ring
    mesh('Trousers / joined saddle','trouser',trouser_bind,pts,fs,1,False,shade)
    strip('Fly / overlapping placket','trouser',trouser_bind,[(0,.95,.12),(.002,.903,.12),(.002,.854,.108),
        (.006,.787,.085)],lambda t:.022-.016*t,.004)
    cord('leather',trouser_bind,[(.016,.937,.121),(.014,.897,.12),(.014,.862,.113),(.003,.824,.101)],.00085,5,3)
prof=[(.112,.063,.075),(.129,.078,.081),(.15,.082,.09),(.174,.072,.081),(.191,.082,.079),
    (.217,.08,.09),(.246,.068,.079),(.269,.072,.079),(.306,.07,.082),(.394,.069,.082),
    (.439,.074,.084),(.465,.069,.08),(.492,.078,.087,.004),(.511,.074,.085,.004),
    (.538,.083,.088),(.564,.074,.086),(.595,.082,.089),(.659,.084,.096),
    (.713,.092,.104),(.744,.096,.11),(.763,.097,.109)]
trousers()
for s,k in [(-1,'R'),(1,'L')]:
    X=.089*s
    pts=[(X+s*(p[1]+.001),p[0],.001+.004*cos(21*p[0])) for p in prof]
    cord('leather',leg(k),pts+mirror(s,[(.199,.827,0),(.196,.874,0),(.183,.943,0)]),.00155,5,2,'Felled outseam')
    path=mirror(s,[(.107,.936,.098),(.141,.883,.087),(.179,.853,.057),(.194,.831,.019)])
    cord('leather',leg(k),path,.00155,5,4,'Slash pocket')
    cord('trouser',leg(k),offset(path,y=-.004,z=.001),.0027,6,4)
    # toe box, heel, welt, treads and lacing
    foot='boot.'+k
    def shape(a,y,i):
        return (1+.14*cos(a)+.04*cos(4*a),1-.023*cos(2*a),0,.93)
    loft('Stacked sole','black',foot,[(0,.06,.133,.055),(.003,.063,.14,.055),
        (.027,.064,.141,.055),(.034,.063,.14,.055),(.038,.06,.138,.055)],X,n=26,warp=shape)
    loft('Boot / leather vamp','boot',foot,[(.029,.061,.139,.054),(.043,.063,.138,.054),
      (.062,.064,.134,.054),(.073,.06,.127,.05),(.079,.059,.113,.04),(.095,.057,.085,.012),
      (.13,.056,.07,-.003),(.174,.058,.067,-.006),(.216,.056,.06,-.008)],X,n=28,warp=shape)
    cord('leather',foot,arc(X,.036,.055,.064,.142,n=42),.0036,6,1,'Welt')
    for j in range(9):
        width=[.069,.089,.093,.105,.106,.111,.109,.096,.071][j]
        box('Lug','black',foot,(X,.011,-.051+.027*j),(width,.019,.016),.002)
    toe=[(X+.057*sin(a),.052+.023*cos(a),.125+.023*cos(a)) for a in [-1.53,-1.1,-.51,0,.51,1.1,1.53]]
    cord('leather',foot,toe,.00155)
    eye=Batch()
    for i in range(6):
        y=.085+.0135*i;z=.069+.046*exp(-.68*i)
        for c in [-1,1]:
            a=.028*c
            eye.gem((X+a,y,z-.003),.004)
            cord('velvet',foot,[(X+a,y,z-.009),(X,y+.009,z+.005),(X-a,y+.013,z-.018)],.0023,5,3,'Lace')
    eye.make('Eyelets','chrome',foot,True)
layer('belt','24 · Leather belt and buckle')
loft('Belt / leather','leather','hips',[(.935,.178,.123),(.938,.182,.129),(.985,.177,.124),(.991,.172,.12)],n=32)
for y in [.943,.982]:
    cord('black','hips',arc(0,y,0,.18,.128),.0021,5,1,'Belt piping')
for s in [-1,1]:
    for i in range(3):
        x=s*(.066+.044*i)
        box('Keeper','trouser','hips',(x,.961,.127*sqrt(1-(x/.181)**2)),(.018,.072,.012),.003,rot('Y',s*.49*(i+1)))
    for i in range(13):
        a=s*(.207+.094*i)
        oval('Rivet','chrome','hips',(.181*sin(a),.976,.129*cos(a)),(.0023,)*3,6,4)
for i in range(2):
    oval('Engraved buckle','chrome' if not i else 'oxide','hips',(0,.96,.132+.005*i),(.039-.007*i,.033-.006*i,.008),24,8)
for j in range(8):
    a=pi*j/4
    cord('metal','hips',[(0,.96,.149),(.022*sin(a),.96+.022*cos(a),.144)],.0019,4,1,'Stamp')
layer('base','02 · Form / anonymous')
box('Bodypack','black','hips',(-.077,.931,-.139),(.061,.096,.032),.006,rot('Y',.38))
cord('black',torso,[(-.054,.97,-.146),(-.062,1.009,-.144),(-.05,1.051,-.115),(-.035,1.083,-.092)],.0017)
layer('cargo','03 · Suede / bellows pockets')
for s,k in [(-1,'R'),(1,'L')]:
    X=.089*s
    a=leg(k)
    for j in range(3):
        box('Accordion gusset','trouser',a,(X+s*(.081+j*.009),.682,.003),(.015,.171-.003*j,.159-.008*j),.006,rot('X',.018))
    box('Pocket flap','trouser',a,(X+s*.113,.746,.007),(.017,.052,.162),.007,rot('Z',.1*s))
    for sign in [-1,1]:
        cord('leather',a,[(X+s*.117,.757,.064*sign),(X+s*.119,.727,.066*sign),
                            (X+s*.116,.696,.066*sign),(X+s*.117,.607,.066*sign)],.0013,4,2)
        oval('Stud','oxide',a,(X+s*.123,.74,.055*sign),(.004,.007,.007))
    box('Pocket tag','black',a,(X+s*.068,.785,.083),(.049,.022,.006),.002,rot('Y',.73*s))
    for j in range(2):
        sx=s*(.125+.033*j)
        path=[(sx,.982,.095-.019*j),(sx+.004*s,.946,.1-.019*j),
              (sx+.007*s,.88+.014*j,.097-.017*j)]
        strip('Belt tabs','trouser','hips',path,.011,.002)
        cord('leather','hips',offset(path,x=.009*s,z=.001),.00088,4,3)
        oval('Strap stud','chrome','hips',offset(path,z=.003)[1],(.0034,.0034,.002),8,5)
# Folds around a sleeveless knit, separate underarm and centre back.
def ribbing(a,y,j):
    f=exp(-((y-1.077)/.104)**2)
    v=.031*sin(76*y+3*sin(a*2)+.7*cos(a*5))+.014*cos(116*y+.8*sin(4*a))
    return (1+v*f*1.26,1+v*f*1.94,.011*sin(2*a+y*11)*f,.9+v*f*3-.08*max(0,cos(2*a)))
jacket=[(.959,.16,.111),(.971,.171,.119),(.984,.176,.126),(.995,.168,.117),
     (1.022,.161,.115),(1.038,.157,.111),(1.058,.162,.116),(1.071,.154,.11),
     (1.099,.15,.112),(1.138,.155,.113),(1.183,.166,.117),(1.242,.18,.123),
     (1.313,.19,.133,.004),(1.361,.203,.127,.005),(1.407,.224,.111),
     (1.433,.2,.096),(1.451,.142,.081),(1.464,.092,.068),(1.471,.063,.058)]
layer('knit','04 · Sleeveless knit')
loft('Tank / compression folds','cloth',torso,jacket,n=32,warp=ribbing)
for s,k in [(-1,'R'),(1,'L')]:
    cord('cloth','chest',mirror(s,[(.162,1.275,.067),(.17,1.319,.095),(.162,1.399,.09),
        (.155,1.445,.041),(.153,1.453,-.028),(.159,1.389,-.085),(.172,1.298,-.073)]),.006)
# A tailored coat with a natural sleeve cap and a single articulated elbow.
layer('tailor','05 · Tailoring / fitted sleeves')
loft('Jacket / structured canvas','coat',torso,[(y,r+.007,d+.008,*rest) for y,r,d,*rest in jacket],n=32,warp=ribbing)
for s,k in [(-1,'R'),(1,'L')]:
    def elbow(a,y,j,s=s):
        # Compression gathers run diagonally up the inside elbow. Broader
        # tension folds radiate towards the armpit and stop at the armhole.
        inside=.5+.5*cos(a-.23*s)
        f=exp(-((y-1.088)/.089)**2)*(.38+.62*inside)
        wrist=exp(-((y-.904)/.055)**2)
        upper=exp(-((y-1.254)/.091)**2)
        wave=sin(118*y+2.61*cos(a)+s*1.73*sin(a*2))
        pinch=sin(164*y-2.7*sin(a)+s*.8*cos(a*3))
        v=(.115*wave+.069*pinch)*f+.064*wrist*sin(134*y-3*sin(a*2))
        v+=.056*upper*sin(59*y+3.8*sin(a)+1.4*cos(a*2))+.019*cos(7*a+y*3)
        tuck=.0043*cos(3*a+y*13)+.005*f*sin(a*4+y*41)
        return (1+v,1+.87*v,tuck,.902+.85*v-.13*f*inside)
    # Keep a copy with the side bound for later sleeve embroidery.
    if s<0:sleeve_deform={}
    sleeve_deform[k]=elbow
    sleeve=[(.831,.027,.03),(.834,.041,.043),(.871,.046,.049),(.88,.054,.056),
        (.912,.051,.052),(.945,.052,.056),(1.002,.058,.061),(1.034,.062,.063),
        (1.058,.056,.059),(1.082,.058,.061),(1.105,.063,.065),(1.139,.057,.063),
        (1.172,.062,.066),(1.235,.064,.067),(1.312,.067,.073),(1.362,.074,.081),
        (1.396,.075,.082),(1.424,.071,.077),(1.444,.059,.063),(1.461,.034,.037),(1.465,.007,.008)]
    X=.218*s
    rings=[]
    for p,q in zip(sleeve,sleeve[1:]):
        steps=1+int((q[0]-p[0])/.012)
        rings.extend(tuple(a+(b-a)*i/steps for a,b in zip(p,q)) for i in range(steps))
    loft('Articulated sleeve '+k,'coat',arm(k),rings+[sleeve[-1]],X,n=32,warp=elbow)
    # Follow the new sleeve surface with both rows of stitching.
    for da in [-.035,.035]:
        seam=[]
        for y,r,d in rings[3:-4]:
            a=s*(1.69+.14*sin(10*y))+da
            u,v,h,_=elbow(a,y,0)
            seam.append((X+(r*u+.0006)*sin(a),y+h,(d*v+.0006)*cos(a)))
        cord('satin',arm(k),seam,.00085,5,1,'Sleeve backstitch')
    loft('Turnback','satin',arm(k),[(.816,.036,.039),(.818,.048,.051),(.825,.051,.054),
        (.857,.051,.054),(.868,.051,.054),(.873,.048,.052)],X,n=32,cap=False)
    loft('Wrist lining','velvet',arm(k),[(.817,.037,.04),(.819,.027,.031),(.84,.025,.031),(.858,.039,.044)],X,n=32,cap=False)
    for y in [.823,.865]:
        cord('trim',arm(k),arc(X,y,0,.0507,.0537,n=32),.00145,5,1)
    for j in range(3):
        oval('Cuff button','trim',arm(k),(X+s*.05,.831+.013*j,-.006),(.003,.005,.005),8,4)
layer('suit','06 · Silk lapels / pleated bib')
# The bib follows the shirt surface, with a stitched placket and a turned collar.
shirt=[(1.154,.008,.133),(1.217,.023,.143),(1.28,.049,.152),(1.353,.079,.154),
       (1.401,.096,.137),(1.435,.099,.105),(1.461,.085,.078)]
pts=[];shade=[]
for y,w,d in shirt:
    for j in range(41):
        a=(j-20)/20
        flute=cos(a*8*pi)
        pts.append((w*a,y,d-.011*a*a+.00165*flute))
        shade.append(.872+.089*flute)
mesh('Pleated bib','cloth','chest',pts,grid_faces(len(shirt),41,False),1,False,shade)
for s in [-1,1]:
    cord('thread','chest',[(s*.007,y,z+.002) for y,w,z in shirt],.0008,4,3)
    edge=mirror(s,[(.003,1.449,.104),(.056,1.427,.131),(.084,1.463,.069),
                  (.071,1.479,.009),(.056,1.483,-.066),(0,1.482,-.076)])
    strip('Shirt collar','cloth','chest',edge,lambda t:.021+.019*sin(pi*t),.006,
          lambda t:(s*sin(pi*t),.38,cos(pi*t)),5,7)
for y,w,d in shirt[1:-1]:
    oval('Pearl stud','metal','chest',(0,y,d+.004),(.0044,.0044,.003),10,6)
for s in [-1,1]:
    edge=mirror(s,[(.084,1.472,.06),(.118,1.424,.098),(.105,1.36,.136),
        (.082,1.292,.147),(.04,1.184,.135),(.001,1.084,.12)])
    strip('Peak lapel','satin','chest',edge,lambda f:.038*(1-.94*f**1.7),.009)
    cord('trim','chest',offset(edge,z=.011),.0016)
    strip('Notched gorge','satin','chest',mirror(s,[(.165,1.442,.085),(.125,1.4,.119),(.083,1.329,.151)]),
          lambda f:.031*sin(pi*f)**.8,.005)
for i in range(4):
    oval('Smoked glass buttons','trim','chest',(0,1.094+.033*i,.124+.005*i),(.0045,.0045,.004))
for s in [-1,1]:
    strip('Waist dart','satin',torso,mirror(s,[(.104,1.048,.095),(.113,1.204,.103),(.126,1.32,.113)]),.0021)
layer('tailcoat','07 · Cutaway lining')
def tails(role,split,span,label,flute):
    pts=[];shade=[];n=56;rows=22
    for j in range(rows):
        v=j/(rows-1)
        for i in range(n+1):
            a=.18+split*v+i*(tau-.36-2*split*v)/n
            f=sin(12*a+1.7*v)+.42*cos(18*a-2*v)
            r=.174+.138*v+.021*v**3+flute*f*(.29+.71*v)
            y=1.045-span*v*(1-.207*cos(a)+.014*sin(a*7))
            pts.append((sin(a)*r,y,cos(a)*r*.815-.077*v*v))
            shade.append(.82+.15*f)
    mesh(label,role,cloth_tail,pts,grid_faces(rows,n+1,False,True),1,False,shade)
    for i in [0,n]:
        cord('trim',cloth_tail,[pts[j*(n+1)+i] for j in range(rows)],.0026,5,1)
    cord('satin',cloth_tail,pts[-n-1:],.004,5,1)
tails('coat',1.03,.454,'Split coattails',.014)
layer('long','08 · Long coat / fluting')
tails('coat',.64,.734,'Long knife pleats',.02)
