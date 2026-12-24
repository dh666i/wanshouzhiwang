# Additional cuts for the wide-shot and alternate close-up wardrobes.
# All measurements are local to the faceless dress form. The main folds
# are opaque silhouettes. Individual threads go to the near-camera range.
def windblown():
    layer('gust','46 · Hair / lifted fringe')
    loft('Root shadow','roots','head',[(1.533,.042,.043,-.046),(1.569,.061,.078,-.026),
        (1.614,.082,.099,-.008),(1.653,.085,.112,.007),(1.702,.087,.118,.007),
        (1.738,.079,.094,0),(1.762,.05,.06,-.009),(1.772,.01,.012,-.009)],n=28,
        warp=lambda a,y,i:(1.,1.,.049*max(0,cos(a))**2*smooth(1.713,1.58,y),.68))
    cut=random.Random(2934)
    pieces=Batch();fibres=Batch()
    # Short nape, an oblique part, graduated fringe and off-axis crown.
    def lock(p,normal,w,relief,dye,fly=2):
        hair_lock(pieces,p,w,relief,normal,dye,3,6)
        for i in range(fly):
            sign=1 if i%2 else -1
            fine=[]
            spread=cut.uniform(.44,1.12)
            extra=cut.uniform(-.016,.008)
            for j,pos in enumerate(p):
                f=j/(len(p)-1)
                n=V(normal).lerp(V((0,1,0)),.93*(1-f)**2).normalized()
                tangent=(V(p[min(len(p)-1,j+1)])-V(p[max(0,j-1)])).normalized()
                axis=tangent.cross(n).normalized()
                tip=smooth(.64,1.,f)
                q=V(pos)+axis*(sign*w*(spread*.65+.13*sin(f*5.+spread*3.2))*(1-.55*tip))
                q+=n*(relief*(.74+.38*sin(f*pi))+.004*tip+.0018*sin(f*8+spread*6))
                q.y+=tip*extra
                fine.append(q)
            hair_lock(fibres,fine,cut.uniform(.00039,.00114),.00032,normal,
                dye*cut.uniform(.85,1.05),3,3)
    # Woven crown, lifted above the undercut even when the head is bowed.
    for side in [-1,1]:
        for i in range(27):
            d=i/26
            z=.094-.189*d
            x=-.016+.029*d+.004*sin(8*d)
            depth=.023*(2*d-1)**2
            lift=cut.uniform(-.005,.008)+.005*sin(14.*d+.8*side)
            y=1.788+lift-depth
            bend=side*cut.uniform(.011,.027)
            path=[(x-.022*side,1.755-depth,z-.01),
                  (x-.006*side,y-.007,z+.008),
                  (x+.028*side,y+.003,z+.011),
                  (x+.064*side,y-.015,z+.006),
                  (.084*side+(.011*d-.006),y-.054,z-.014),
                  (.094*side+bend*.17,1.676+lift-.014*d,z-.025),
                  (.087*side+bend*.36,1.654+cut.uniform(-.021,.012)-.02*d,z-.021)]
            lock(path,(side,.23,.46-d),cut.uniform(.01,.016),.0034,cut.uniform(.69,.98),1)
    # Curved back with distinct layers over the nape. Leave both monitors clear.
    for row in range(2):
        for i in range(39):
            a=1.21+(pi*2-2.42)*(i+cut.uniform(-.18,.18))/38
            back=max(0,-cos(a))
            dip=.018*(1-back)
            end=1.636-.086*back+row*.033+cut.uniform(-.011,.013)
            crest=cut.uniform(.0,.008)
            tip=cut.uniform(-.016,.015)
            p=[]
            for k,(w,h,turn,reach) in enumerate([
                    (.016,1.761,-.32,.014),(.045,1.781+crest,-.31,.023),
                    (.072,1.753+crest,-.17,.025),(.093,1.702,-.03,.028),
                    (.091,1.657+.015*row,.074,.029),(.084,end+.027,.082,.034),
                    (.081+.006*row+tip,end,-.021,.028)]):
                f=k/6
                b=a+turn*.77+.049*sin(8*f+2*a)
                w+=row*.006*sin(f*pi)
                x=w*sin(b)+.009*(1-f)
                y=h+.005*sin(a*7+4*f)+row*.006*sin(f*pi)-dip*(1-f)
                z=(w+reach)*cos(b)-.004-.011*row*f-.005*back
                if k>4:z+=.006*back+.008*sin(7*a)*f
                p.append((x,y,z))
            lock(p,(sin(a),.1,cos(a)),cut.uniform(.009,.016),.0038,cut.uniform(.67,1.06))
    # Curve the outside tips towards the ears. Vary each blade's end in
    # height, depth and yaw so it separates in both profile and front view.
    for side in [-1,1]:
        for i in range(26):
            d=i/25
            x=-.024+.014*d
            lift=.011*sin(d*pi)+.007*side+cut.uniform(-.008,.006)
            z=.046-.087*d
            curl=.009*sin(d*16)+cut.uniform(-.005,.005)
            h=1.644+.012*sin(d*10)+.031*d+cut.uniform(-.013,.012)
            path=[(.012*d,1.751,z-.023),
                  (x,1.779+lift*.37,z+.024),
                  (x+side*(.023+.021*d),1.78+lift,.103-.095*d),
                  (side*(.039+.046*d)+x*.54,1.752+lift,.131-.08*d),
                  (side*(.044+.054*d)+.006,1.709+lift,.134-.079*d),
                  (side*(.033+.062*d)+.009+curl,h+.035,.136-.085*d),
                  (side*(.022+.073*d)+curl,h,.127-.099*d+.005*sin(11*d))]
            lock(path,(side*(.25+.61*d),.11,1.-d*.7),cut.uniform(.007,.014),.0038,cut.uniform(.75,1.04))
    # Offset curtain over the hairline. These also draw in the low-detail
    # version. Staggered ends make the centre read as separate fine locks.
    for j in range(3):
        for i in range(19):
            t=(i+cut.uniform(-.28,.28))/18
            x=.123*(t-.5)
            depth=.018*abs(t-.5)*2.
            root=-.009+.43*x+.006*j
            wave=.012*sin(13.*t+1.3*j)+.004*sin(t*29+2*j)
            group=.5+.5*cos(27.*t+.42*j)
            h=1.644+.009*j+cut.uniform(-.011,.011)+.012*cos(9.*t)+.012*group
            height=1.782+.004*j+cut.uniform(-.006,.006)
            end=.124+.006*j-.016*abs(x)*15+cut.uniform(-.004,.006)
            sep=.005*sin(6*t+j*2.7)+.0055*sin(27.*t+.42*j)
            p=[(root,1.752,.016),(root+.005,height,.059),
               (x*.71+sep,height-.018,.103-depth*.5),
               (x*.89+wave*.5,1.721+.004*j,.131+.004*j-depth*.61),
               (x+wave,1.679+.007*j,.132+.006*j-depth*.67),
               (x+.57*wave,h+.022,end+.009),(x+sep-.33*wave,h,end)]
            lock(p,(x*5,.03,1),cut.uniform(.0046,.0092),.0025,cut.uniform(.71,1.02),1)
    # Short outward sweeps break up the upper silhouette and catch backlight.
    for i in range(37):
        a=1.06+(tau-2.12)*i/36
        s,c=sin(a),cos(a)
        tip=cut.uniform(-.006,.013)
        h=cut.uniform(-.008,.008)
        p=[(-.027,1.737,-.01),(.031*sin(a-.32),1.79+h,.052*cos(a-.32)),
           (.064*s,1.779+h,.085*c),(.094*s,1.742+h,.116*c),
           (.104*sin(a+.12),1.707+h,.129*cos(a+.12)),
           ((.111+tip)*s,1.683+tip+.025*c,(.131+tip)*c)]
        lock(p,(s,.11,c),cut.uniform(.007,.011),.0032,cut.uniform(.77,1.07),1)
    for i in range(27):
        f=i/26
        a=pi+.85*(f-.5)*2
        x=.06*sin(a)
        p=[(x,1.692,-.077),(x*1.35,1.639,-.108+.025*abs(f-.5)),
           (x*1.23,1.58,-.108+.026*abs(f-.5)),
           (x,1.555,-.085),(x+cut.uniform(-.005,.005),1.522+cut.uniform(-.01,.01),-.066)]
        hair_lock(pieces,p,.008,.002,(x*8,.01,-1.),cut.uniform(.58,.83),3,5)
    for side in [-1,1]:
        for i in range(16):
            f=i/15
            y=1.611+cut.uniform(-.012,.026)
            z=.047-.056*f
            p=mirror(side,[(.032,1.744,z),(.079,1.715,z+.018),
               (.096,1.689,z+.02),(.091,1.658,z+.013),(.088,1.632,z+.017),(.086,y,z+.014)])
            hair_lock(pieces,p,.0065,.0017,(side,.01,.21),cut.uniform(.56,.82),2,4)
    for i in range(45):
        a=tau*i/45
        s,c=sin(a),cos(a)
        h=1.79+cut.uniform(.0,.016)
        p=[(-.021,1.752,.01),(-.017+.03*s,h-.015,.042*c),
           (.047*s,h-.009,.064*c),(.078*s,1.764+.011*c,.091*c),
           (.095*s,1.732,.121*c),((.1+cut.uniform(-.009,.014))*s,1.699+.023*sin(i),.126*c)]
        hair_lock(fibres,p,cut.uniform(.00046,.00114),.00024,(s,.21,c),.9,4,3)
    # Loose, offset clusters share a bend and split into individual ends.
    # Vary both inclination and depth. A single radial comb reads as a
    # dome, especially under backlight at the profile camera.
    for i in range(68):
        a=tau*(i+cut.uniform(-.21,.21))/68
        s,c=sin(a),cos(a)
        split=.08*sin(6*a)+cut.uniform(-.093,.093)
        reach=cut.uniform(.003,.012)
        lift=cut.uniform(-.003,.012)
        fall=cut.uniform(-.024,.022)+.016*cos(a*7.)+.007*sin(17.*a)
        normal=(s,.27,c)
        for j in [-1,0,1]:
            p=[]
            for k,(r,h) in enumerate([(.036,1.763),(.064,1.785),(.091,1.765),
                                      (.104,1.741),(.109,1.718),(.112,1.696)]):
                u=k/5;tip=smooth(.42,1.,u)
                yaw=a+split*sin(4.*u)+.035*j+.091*sin(9*u+2*a)*tip
                w=r+reach*tip+.002*j
                x=sin(yaw)*w-.011*(1-u)
                y=h+lift*sin(pi*u)+tip*(fall-.027*max(0.,c)+.007*j)
                z=cos(yaw)*(w+.024)-.006*(1-u)
                p.append((x,y,z))
            hair_lock(fibres,p,cut.uniform(.00048,.00136) if j else cut.uniform(.0026,.0056),
                      .00029 if j else .0013,normal,cut.uniform(.8,1.15),3,4)
    # Short, uneven tufts catch the back light in the silver look.
    # One compact blade establishes each silhouette. Its two thin
    # companions share the wave before springing apart at the end.
    flyaways=random.Random(7847)
    for side in (-1,1):
        for j in range(31):
            a=side*(.27+2.68*(j+flyaways.uniform(-.28,.28))/30)
            front=max(0.,cos(a))
            turn=.085*cos(a*7.)+flyaways.uniform(-.104,.104)
            end=1.663-.038*max(0,-cos(a))+.012*sin(a*8)+flyaways.uniform(-.016,.021)
            flare=flyaways.uniform(.001,.012)*(1.-front*.7)
            lift=flyaways.uniform(-.005,.013)
            n=(sin(a),.17,cos(a))
            for twig in (0,-1,1):
                p=[]
                for k,(r,h) in enumerate([(.018,1.748),(.048,1.789+lift),(.084,1.768+lift),
                        (.106,1.731+lift),(.11,1.69),(.107+flare,end+.014),(.11+flare,end)]):
                    t=k/6
                    s=smooth(.52,1.,t)
                    yaw=a+turn*cos(t*4.8)+.043*sin(t*9+a*3)+twig*(.018+.031*s)
                    w=r+twig*.002*sin(7*t)-front*.004
                    x=w*sin(yaw)-.012*(1-t)
                    y=h+twig*s*.007+.006*sin(10*t+a*4)
                    z=(w+.024+.008*front)*cos(yaw)+.007*cos(a)*sin(t*8)
                    p.append((x,y,z))
                hair_lock(fibres if twig else pieces,p,flyaways.uniform(.00062,.0014) if twig else
                          flyaways.uniform(.0033,.0068),.00032 if twig else .0016,n,
                          flyaways.uniform(.72,1.07),3,3 if twig else 5)
    # Small, darker sections under the fringe bridge the temple and
    # crown when viewed from the footlights. The ends stop above the IEM.
    temples=random.Random(127)
    for side in (-1,1):
        for i in range(32):
            f=(i+temples.uniform(-.24,.24))/31
            a=.024+1.27*f
            end=1.641-.022*f+.008*sin(17.*f+side)+temples.uniform(-.007,.006)
            n=(side*sin(a),.1,cos(a))
            flick=temples.uniform(-.041,.085)
            path=[]
            for j,(r,d,h) in enumerate([(.046,.074,1.739),(.075,.108,1.719),
                    (.088,.119,1.695),(.092,.122,1.678),(.09,.122,1.656),
                    (.086,.117,end)]):
                u=j/5
                yaw=a+.06*sin(4.2*u+6.*f)+flick*u
                path.append((side*r*sin(yaw),h+.003*sin(5.*a+7.*u),d*cos(yaw)+.01))
            hair_lock(pieces,path,temples.uniform(.0041,.0073),.0013,n,temples.uniform(.57,.81),3,4)
    # Flow away from one broken, diagonal part. In a bow this is the
    # surface facing the audience. Stagger the turn of each tuft so the
    # crown has no straight transverse rows under the overhead spot.
    top=random.Random(967)
    for side in (-1,1):
        for i in range(36):
            t=(i+top.uniform(-.32,.32))/35
            z=.098-.185*t
            x=-.018+.031*t+.006*sin(10*t)+.003*cos(21*t)
            q=top.uniform(-.4,.4)+t*13.+.72*side
            lean=.016*cos(t*pi)+.009*sin(q)
            arch=1.796-.022*(2*t-1)**2+.005*cos(q)+top.uniform(-.002,.004)
            root=top.uniform(.003,.012)
            shift=.009*cos(q+.4)
            width=top.uniform(.0035,.0068)
            path=[(x-side*root,arch-.052,z-.006),
                  (x-.005*side,arch-.02,z-.008),
                  (x+.013*side,arch-.002,z-.002),
                  (x+.035*side,arch+.004,z+lean*.36),
                  (x+.058*side,arch-.006,z+lean*.82),
                  (x+.082*side,arch-.032+shift,z+lean),
                  (side*(.099+shift),arch-.066,z+.72*lean),
                  (side*(.109+shift),arch-.098+shift,z+lean*.31)]
            # Pull the front and back corners toward the ellipsoid. At
            # almost the full depth of the skull, a straight transverse
            # sweep would leave two symmetrical peaks above the ears.
            for j,(a,b,c) in enumerate(path):
                u=smooth(.22,.95,j/(len(path)-1))
                end=u*(c/.128)**2
                path[j]=(a*(1.-.46*end),b-.025*end,c*(1.-.17*end))
            n=(side,.51,.61-1.2*t)
            hair_lock(pieces,path,width,.0019,n,top.uniform(.78,1.07),3,5)
            # A few high filaments tie one guide to the next without
            # breaking the direction of the highlights as the head turns.
            for branch in (-1,1):
                hair=[]
                for j,(a,b,c) in enumerate(path):
                    f=j/(len(path)-1)
                    hair.append((a+.0027*sin(8*f+q)*branch,
                       b+(.0042+.0027*cos(f*6.+q+branch))*sin(pi*f),
                       c+branch*width*(.6+.48*sin(pi*f*2.+q))))
                hair_lock(fibres,hair,top.uniform(.00041,.00098),.00027,n,.87,3,3)
    # Uneven lifted wisps over the part, gathered at the roots. The
    # profile stays distinct when the overhead spot flattens the colour.
    crowns=random.Random(812)
    for i in range(24):
        a=tau*(i+crowns.uniform(-.28,.28))/24
        side=sin(a);front=cos(a)
        span=crowns.uniform(.029,.066)
        high=crowns.uniform(.004,.018)+.007*cos(5.*a)
        sweep=crowns.uniform(.024,.069)
        for strand in (-1,0,1):
            path=[]
            for j in range(7):
                t=j/6
                d=span*(.14+t)+.004*t*strand
                bend=sweep*t*t-.005+strand*(.002+.003*t)
                x=-.014+d*side+bend*front
                z=.013+d*front-bend*side
                h=1.769+.023*sin(t*pi*.98)+high*sin(pi*t*.68)+strand*.003*t
                path.append((x,h,z))
            hair_lock(fibres if strand else pieces,path,.00057 if strand else .0018,
                .00026 if strand else .00073,(side,.65,front),.82+.08*strand,3,4)
    feather_nape()
    pieces.make('Split fringe','hair',fringe)
    fibres.make('Loose fibres','filament',fringe)

def ruffles():
    layer('ruff','47 · Folded jabot / silk')
    # A rolled collar, two asymmetric folds, loose plissé centre and
    # a cast clasp sitting on top of the collar.
    for side in (-1,1):
        for j in range(3):
            path=mirror(side,[(.067,1.48,.065),(.058,1.453,.112),
                 (.024+j*.013,1.397,.166-j*.006),(.029+j*.01,1.344-j*.016,.169-j*.007),
                 (.016+j*.007,1.276-j*.024,.177-j*.009),(.029+j*.01,1.228-j*.013,.159-j*.008)])
            strip('Folded silk','cloth','chest',path,lambda t:.012+.018*sin(pi*t)**2,.008,
                  lambda t:(side*.24,.32*sin(t*12),1),7,9)
            cord('thread','chest',offset(path,z=.01),.0011,5,6,'Scarf thread')
        path=mirror(side,[(.067,1.495,-.001),(.086,1.483,.061),(.105,1.437,.126),
                          (.12,1.407,.138),(.089,1.39,.149)])
        strip('Turned silk','cloth','chest',path,lambda t:.015+.017*sin(t*pi),.006,(.4*side,.3,1))
    oval('Clasp','trim','chest',(0,1.422,.174),(.017,.025,.006),18,9)
    oval('Drop','jewel','chest',(0,1.423,.181),(.012,.019,.005),12,8)

def embroidered():
    layer('pearls','48 · Stardust / appliqué')
    # Curved beadwork follows each sleeve's own coordinate frame.
    for s,k in [(-1,'R'),(1,'L')]:
        beads=Batch();wires=Batch()
        for j in range(9):
            a=j*.31+.32
            path=[]
            for i in range(23):
                t=i/22
                v=a+.56*t+.1*sin(t*9+j)
                y=1.435-.22*t-.044*sin(j*.81)*t
                radius=.073+.008*sin(t*5)-.008*t
                x=s*(.218+radius*sin(v))
                z=(radius+.006)*cos(v)
                path.append((x,y,z))
                if i%2==0:beads.gem((x,y,z),.0035+.0014*sin(j+i)**2,.88)
            wires.strand(path,.00103,4,1)
        beads.make('Lace eyelets','stone',arm(k))
        wires.make('Cap embroidery','trim',arm(k))
        # A fitted crystal cascade on the back and split tails of the coat.
        weave=Batch()
        for i in range(16):
            x=.013+i*.0094
            path=mirror(s,[(x*.84,1.441,-.106+.022*(i/15)**2),(x,1.381,-.143+.058*(i/15)**2),
                       (x*.92,1.32,-.146+.047*(i/15)**2),(x*.76,1.23+.08*sin(i*.47),-.135+.03*(i/15)**2)])
            for j,v in enumerate(curve(path,7)):
                if j%3==0:weave.gem(v,.0027+.0022*sin(j*4+i)**2)
        weave.make('Yoke thread','stone','chest')
    lace=Batch()
    for i in range(49):
        a=tau*i/49
        lace.gem((.183*sin(a),.968+.007*cos(4*a),.14*cos(a)),.0037,1.2)
    lace.make('Waist stones','trim','hips')

def chainwork():
    layer('pendant','49 · Chain collar / layered pendants')
    for j in range(3):
        drop=1.258-.048*j
        pts=[(.08,1.473,-.01),(.102,1.433,.114),(.132,1.38,.134),(.09,drop+.071,.169),
             (.036,drop+.013,.176),(0,drop,.18)]
        line=pts+mirror(-1,pts[-2::-1])
        cord('trim','chest',line,.0037-.0004*j,6,4,'Draped chain')
        links=Batch()
        for i,v in enumerate(curve(line,8)):
            if i%2:continue
            links.gem(v,.0054,.81)
        links.make('Cord links','stone','chest')
    for j in range(3):
        y=1.164-.021*j
        oval('Suspended facet','trim','chest',(0,y,.18),(.014-.003*j,.02,.009),8,6)
    for s in (-1,1):
        cord('trim',torso,mirror(s,[(.14,1.09,.079),(.117,1.065,.111),
           (.089,1.054,.125),(.057,1.076,.135)]),.0023,6,4,'Fob')

def cuirass():
    layer('panel','50 · Open sides / concert harness')
    for s,k in [(-1,'R'),(1,'L')]:
        for j in range(3):
            y=1.27-j*.09
            p=mirror(s,[(.094,y,.132),(.155,y-.003,.086),(.19-j*.01,y-.008,.016),
                        (.166-j*.01,y+.012,-.073),(.081,y+.023,-.129)])
            strip('Side strap','leather',torso,p,.012,.003,lambda t:(s*sin(t*pi),0,cos(t*pi)))
            box('Belt tab','metal',torso,p[1],(.023,.019,.018),.0018,rot('Y',.75*s))
        for j in range(2):
            p=mirror(s,[(.084+j*.04,1.447,.083),(.132+j*.018,1.463,.009),
                (.126+j*.027,1.437,-.068),(.091+j*.013,1.297,-.129),(.073+j*.012,1.01,-.124)])
            strip('Harness back','ivory',torso,p,.019,.006,lambda t:(s*.34,.58*cos(t*pi),-1))
            cord('leather',torso,offset(p,z=-.009),.0028)
        x=s*.218
        for j in range(4):
            y=.843+.049*j
            r=.05+.004*j
            loft('Gauntlet plate','ivory',arm(k),[(y,r-.005,r),(y+.004,r,r+.004),
                 (y+.038,r+.003,r+.008),(y+.051,r-.003,r+.004)],x,n=22,cap=False)
            cord('chrome',arm(k),arc(x,y+.01,0,r,r+.004,n=25),.0026,5,1)
        for j in range(3):
            y=.31+.064*j
            cord('leather',leg(k),arc(s*.089,y,0,.078,.09,n=27),.006,6,1,'Boot strap')
            box('Strap clasp','chrome',leg(k),(s*.163,y,.029),(.013,.016,.025))
        path=mirror(s,[(.156,.901,.087),(.182,.77,.052),(.177,.647,.041),(.16,.531,.049)])
        cord('leather',leg(k),path,.005,6,4,'Leg zip')

def pinions():
    layer('plume','51 · Stage coat / split feather epaulettes')
    for s,k in [(-1,'R'),(1,'L')]:
        veins=Batch()
        for j in range(19):
            p=j/18
            x=.149+.116*p
            z=.085-.166*p
            base=(x,1.438,z*.65)
            tail=1.291-.068*sin(pi*p)+.021*sin(1.9*j)
            points=mirror(s,[base,(x+.038,1.466,z),(x+.079,1.421,z*1.11),
                               (x+.078,1.346,z*1.26),(x+.086,tail,z*1.5)])
            strip('Plume','satin','cap.'+k,points,lambda t:.0007+.017*sin(pi*t)**.75,.004,
                  lambda t:(s*.91,.61-t,.52-p),5,6)
            veins.strand(offset(points,x=.006*s),.0016,4,4)
        veins.make('Tulle stitches','trim','cap.'+k)
        for j in range(3):
            p=mirror(s,[(.09,1.436,.12),(.134,1.409-.013*j,.137),
                        (.179,1.397-.021*j,.105),(.226,1.435-.007*j,.087)])
            cord('trim','chest',p,.0036,6,4,'Braid')
    # A rear split cape with edges sewn to the existing secondary pivot.
    for s in (-1,1):
        path=mirror(s,[(.147,1.411,-.091),(.175,1.314,-.116),(.144,1.124,-.126),
             (.173,.914,-.137),(.188,.701,-.21),(.213,.417,-.296)])
        def backseam(p):
            return blend('tails','chest',smooth(.984,1.22,p[1]))
        strip('Mantle','coat',backseam,path,lambda t:.034+.096*t,.024,(.35*s,0,-1),6,12)
        cord('trim',backseam,offset(path,z=-.029),.0034,6,5,'Mantle braid')

def receiver():
    layer('radio','52 · Monitors / belt pack and earring')
    for s in (-1,1):
        box('Receiver','black','hips',(.094*s,.946,-.117),(.062,.086,.034),.008,rot('Y',-.5*s))
        box('Brushed clip','oxide','hips',(.1*s,.947,-.137),(.031,.062,.007),.003,rot('Y',-.5*s))
        box('Lock LED','blue','hips',(.112*s,.964,-.139),(.006,.004,.005),.001)
        cord('black',torso,mirror(s,[(.103,.983,-.132),(.107,1.054,-.128),(.083,1.075,-.142),
              (.068,1.024,-.147),(.073,.989,-.139)]),.0028,6,5,'Receiver line')
        p=[(s*.089,1.583+.011*sin(j*pi/10),.014+.011*cos(j*pi/10)) for j in range(21)]
        cord('trim','head',p,.00165,6,1,'Hoop')
        oval('Drop stone','stone','head',(s*.089,1.57,.013),(.0032,.006,.0032),8,5)
    # A flexible uninterrupted line from the nape to the pack.
    cord('black',torso,[(.017,1.453,-.088),(.039,1.405,-.127),(.051,1.325,-.148),
         (.041,1.197,-.14),(.059,1.102,-.126),(.084,1.024,-.123),(.09,.986,-.128)],.0019,6,5,'Cable')

# One side of the white frame. Compress the comb against the same curve
# that builds the acetate arm. The end hooks *into* the hair, so release
# the pressure there. Work in bind space, common to both skinned layers.
visor_arm=[(.096,1.77,.108),(.108,1.755,.086),(.112,1.714,.045),
           (.11,1.673,.008),(.103,1.646,-.022),(.091,1.634,-.047)]
visor_rail=curve(visor_arm,6)

def press_temple(v):
    x=abs(v.x)
    if x<.078 or not 1.604<v.y<1.793 or not -.064<v.z<.127:return
    # The path is monotone along y + z. Project onto that coordinate,
    # then measure the distance across the arm in the side elevation.
    u=v.y+v.z
    if u>1.878 or u<1.587:return
    lo,hi=0,len(visor_rail)-1
    while hi-lo>1:
        mid=(lo+hi)//2
        p=visor_rail[mid]
        if u>p.y+p.z:hi=mid
        else:lo=mid
    p,q=visor_rail[lo],visor_rail[hi]
    t=clamp((u-p.y-p.z)/(q.y+q.z-p.y-p.z))
    h=p.lerp(q,t)
    dist=math.hypot(v.z-h.z,v.y-h.y)
    reach=(lo+t)/(len(visor_rail)-1)
    inner=h.x-.0054-.0009*cos(147*u)
    # Smooth minimum. Flattening the whole ribbon to the arm's side
    # makes a rectangular trench that is mostly visible from behind.
    amount=smooth(.032,.009,dist)*smooth(.98,.78,reach)
    v.x=math.copysign(x-.5*amount*(x-inner+math.hypot(x-inner,.003)),v.x)

def crest():
    # For the white harness insert only. The sunglasses lift the brow
    # hair away from the temples, exposing the dark hairline and ears.
    layer('crest','86 · Hair / brushed up under the frame')
    seed=random.Random(3162)
    body=Batch();fibres=Batch()
    def hairline(a):
        front=max(0,cos(a))
        temple=exp(-((abs(a)-.78)/.34)**2)
        return (2.67-.86*abs(sin(a))**1.7-1.48*front**2.35
                +.09*exp(-18*a*a)-.119*temple+.021*sin(17*a)+.017*sin(23*a))
    def root(a,v):
        b=v*hairline(a)
        return (.085*sin(b)*sin(a),1.65+.12*cos(b),.008+.116*sin(b)*cos(a)-.018*v*v*max(0,-cos(a)))
    cap=[root(tau*(i/64-.5),.01+.99*j/18) for j in range(19) for i in range(64)]
    mesh('High hairline','roots','head',cap,grid_faces(19,64,True,True),1)
    def lock(path,normal,w,dye,fly=2):
        hair_lock(body,path,w,.26*w,normal,dye,3,5)
        for j in range(fly):
            offset=seed.uniform(-w,w)
            turns=seed.uniform(3.,7.)
            flare=seed.uniform(.001,.009)
            fine=[]
            for i,p in enumerate(path):
                t=i/(len(path)-1)
                bend=sin(turns*t+4.5*offset)*(.001+.004*t)
                fine.append((p[0]+offset+bend,p[1]+flare*sin(t*pi)+.42*bend,p[2]+.27*offset+2*bend*t))
            hair_lock(fibres,fine,seed.uniform(.00049,.00128),.00028,normal,dye*1.07,2,3)
    # A shorter crossing layer under the part stays visible from above.
    for j in range(24):
        d=j/23
        x=(d-.5)*.125
        arc=.016*sin(pi*d)
        path=[(x,1.702,.071),(x-.003,1.743,.088),(x+.008,1.758+arc,.068),
              (x+.016,1.764+arc,.03),(x+.019,1.762+arc,-.022),
              (x+.014,1.741+arc,-.071),(x-.005,1.691,-.104)]
        lock(path,(x*6,1.,.17),.009,seed.uniform(.68,.9),1)
    # A standing wave with an offset break in front. Follow each lock
    # over the frame, turning it back and out into a loose crown.
    for j in range(64):
        a=-1.36+(j+seed.uniform(-.32,.32))*2.72/63
        # The compressed roots vanish into the short dark undercut.
        # Break the outline separately with finer, grouped baby hairs.
        x,y,z=root(a,.998+.009*cos(14*a)+.006*sin(21*a))
        side=sin(a)
        direction=1 if a>-.19 else -1
        height=.018*exp(-((a-.36)/.51)**2)+seed.uniform(-.006,.006)
        part=.007*direction+.002*sin(9.*a)
        tilt=.015*side+.01*sin(j*.52)
        crest_y=1.784-.063*side*side+height
        tail=seed.uniform(.062,.139)
        drift=.007*sin(6.*a)+.003*sin(j*1.5)
        path=[(x,y+.002,z-.001),(x*1.07+part*.15+drift*.45,y+.017,z+.008),
              (x*1.15+part*.43+drift,y*.41+crest_y*.59,z+.008),
              (x*1.15+part+.006+drift*.38,crest_y-.004,z*.75),
              (x*1.14+part+tilt*.45,crest_y+.008,z*.36),
              (x*1.2+tilt,crest_y,-.021),(x*1.16+tilt,crest_y-.022,-tail*.74),
              (x*.96+tilt,crest_y-.042-.034*abs(side),-tail)]
        lock(path,(side,.61,cos(a)*.58),seed.uniform(.006,.011),seed.uniform(.76,1.14),3)
    # Fine, short broken hairs emerge from just below the high hairline.
    for j in range(70):
        a=-1.32+(j+seed.uniform(-.43,.43))*2.64/69
        s=sin(a)
        x,y,z=root(a,1.+seed.uniform(.006,.034)+.016*sin(a*16)**2+.014*abs(s))
        curl=.004*sin(17.*a)+.006*s+.003
        path=[(x,y,z),(x+.41*curl,y+.005,z+.002),(x+curl,y+.014,z+.005),
              (x+1.34*curl+.003*sin(j),y+.027,z+.005),(x+.008*s,y+.037,z-.004)]
        hair_lock(fibres,path,seed.uniform(.00045,.00122),.00026,(s,.2,cos(a)),.51,3,3)
    # Counter-comb around the ear instead of intersecting the IEM.
    for s in (-1,1):
        for i in range(44):
            f=i/43
            h=1.644+.094*f+seed.uniform(-.004,.004)
            guide=mirror(s,[(.073-.027*f,h-.035,.041+.046*f),
                  (.083-.014*f,h-.008,.052+.027*f),(.091-.009*f,h+.008,.032+.024*f),
                  (.098-.006*f,h+.018,.002),(.097-.008*f,h+.013,-.037),
                  (.084-.009*f,h-.009,-.075),(.063-.009*f,h-.04,-.106)])
            lock(guide,(s,.13,.16),seed.uniform(.005,.009),.53+.44*f,2)
    for j in range(92):
        a=1.12+4.04*j/91+seed.uniform(-.02,.02)
        base=seed.uniform(.04,.43)
        end=seed.uniform(.84,1.13)
        bend=seed.uniform(-.27,.25)
        path=[]
        for i in range(7):
            f=i/6
            u=base+(end-base)*f
            az=a+bend*sin(pi*f)+.073*sin(f*8+j)
            x,y,z=root(az,u)
            height=.009+.017*sin(pi*f)+.004*sin(j+f*7)
            path.append((x+sin(az)*height,y+.024*(1.-u),z+cos(az)*height-.011))
        lock(path,(sin(a),.27,cos(a)),seed.uniform(.007,.013),seed.uniform(.61,1.06),2)
    feather_nape(True)
    for batch,label,role in [(body,'Combed crown','hair'),(fibres,'Loose fibres','filament')]:
        # Both the visor and the compressed section are rigid on the head.
        # Leave space for the shader's millimetre-scale flutter at the tips.
        for p in batch.v:
            depth=p.z+.275*abs(p.x)+.435*(p.y-1.75)
            p.z-=max(0.,depth-.124)*smooth(1.689,1.722,p.y)*smooth(1.815,1.785,p.y)
        batch.make(label,role,'head')

def headwear():
    # Single continuous frame with a curved bridge, smoke lenses, pale
    # acetate temples and hinge pins. All parts use the lens coordinates.
    layer('visor','72 · Upper rim and temple arms')
    cord('ivory','head',[(-.094,1.772,.104),(-.055,1.777,.114),(0,1.777,.13),
         (.055,1.777,.114),(.094,1.772,.104)],.0033,8,5,'Brow bar')
    cord('black','head',[(-.017,1.752,.137),(-.007,1.759,.14),(0,1.761,.142),
         (.007,1.759,.14),(.017,1.752,.137)],.003,8,4,'Nose bridge')
    for s in (-1,1):
        def lens(a,r):
            signed=lambda v:math.copysign(abs(v)**.46,v)
            y=.026*r*signed(sin(a))
            x=.051+(.041+.15*y)*r*signed(cos(a)*s)
            return (s*x,1.75+y,.142-.275*x-.435*y+.003*(1-r*r))
        n=44
        pts=[lens(i*tau/n,.012+.988*j/7) for j in range(8) for i in range(n)]
        mesh('Smoke lens','jet','head',pts,grid_faces(8,n)+[tuple(range(n-1,-1,-1))])
        rim=[lens(i*tau/n,1) for i in range(n+1)]
        cord('black','head',rim,.0029,8,1,'Lens rim')
        cord('chrome','head',offset(rim[24:41],z=.0026),.00053,5,1)
        box('Temple hinge','ivory','head',(s*.095,1.768,.108),(.014,.012,.012))
        oval('Hinge pivot','chrome','head',(s*.102,1.768,.109),(.0016,.0023,.0023))
        arm=mirror(s,visor_arm)
        strip('Visor temple','ivory','head',arm,lambda t:.0089-.0046*t,.0021,(s,0,.03),6,6)
        for k in (-1,1):
            cord('ivory','head',offset(arm,y=.0038*k,z=-.0032*k),.0023,6,5,'Temple edge')
        cord('black','head',arm[-3:],.0031,7,4,'Rubber tip')
    # Orange segmented cap observed on the Ganzhou insert. Keep its lower
    # seam rolled up so it covers the fringe without cutting into the mic.
    layer('orange','73 · Orange cap and felt leaf')
    def seam(a,y,i):
        r=.977+.023*cos(8*a+.4)
        return (r,r,.006*sin(a*2),.9+.094*cos(8*a+.4))
    loft('Plush cap','scarlet','head',[(1.653,.113,.146,.011),(1.659,.135,.163,.013),
        (1.704,.152,.178,.008),(1.762,.147,.169,.004),(1.821,.118,.137,0),
        (1.866,.061,.074,0),(1.871,.021,.025,0),(1.86,.008,.01)],n=80,warp=seam)
    cord('inlay','head',arc(0,1.66,.011,.126,.162,n=73),.0078,9,1,'Rolled band')
    cord('leather','head',[(0,1.856,0),(.003,1.887,.005),(-.006,1.916,0)],.0068)
    for s in (-1,1):
        path=mirror(s,[(0,1.878,.008),(.029,1.875,.053),(.061,1.85,.107),
                         (.081,1.793,.15),(.087,1.748+.042*s,.151)])
        strip('Felt leaf','wool','head',path,lambda t:.0005+.025*sin(pi*t)**.9,.004,
              lambda t:(s*.26,1-t,.52+t),6,8)
        cord('wool','head',offset(path,y=.003,z=.003),.0015)

headwear()
crest()
windblown()
ruffles()
embroidered()
chainwork()
cuirass()
pinions()
receiver()
