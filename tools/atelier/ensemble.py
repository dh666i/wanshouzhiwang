# Rigid attachments for the anonymous cast. Head space is centred between
# the ears. Keep the lower neck tucked into the collar during a bow.
def cast_head(style):
    band=style in ('crop','loose','part','bound')
    broad=style in ('crop','loose')
    size=1.025 if broad else .965
    origin=1.625
    def plane(a,y,i):
        w,d,b,tone=form_contour(a,head_rings[i+3][1],i+3)
        shade=1-.28*smooth(.018,.071,y)-.19*smooth(.031,-.021,cos(a)*.1)*smooth(-.11,-.036,y)
        # The highest skull rings lie under every hairstyle. Leave a
        # small tolerance for coarse distant caps and vertex quantisation.
        under=smooth(.034,.073,y)*.103+.086*smooth(-.006,-.065,cos(a)*.12)
        return w*(1-under),d*(1-under),b*.96,tone*shade
    # Reuse the contoured chin, cheek plane and occipital arc. The first
    # few rows are inside the collar and narrow with the neck.
    shape=[((y-origin)*.96,w*size,(f-b)*.476,(f+b)*.476-.005)
           for _,y,_,w,f,b in head_rings[3:]]
    # Neck pivots fit inside the body’s collar, with no bright lip at the
    # end of the moving part as the dancer tips her head to the side.
    shape[:2]=[(-.158,.034,.034,.002),(-.131,.048,.052,-.002)]
    loft('Cast form','shell' if style!='aerial' else 'plaster','hips',shape,n=20,sub=1,warp=plane)
    for s in (-1,1):
        x=.078*size
        oval('Pinna','skin','hips',(s*x,-.023,.006),(.013,.028,.017),13,8,rot('Z',-.23*s))
        oval('Ear detail','ear','hips',(s*(x+.01),-.023,.006),(.004,.019,.012),10,6)
        rim=mirror(s,[(x+.01,-.041,.004),(x+.014,-.023,-.006),
            (x+.012,-.003,.002),(x+.009,-.004,.015),(x+.012,-.015,.016)])
        cord('skin','hips',rim,.0023,5,3,'Ear detail')
        if band:
            oval('Ear mould','jet','hips',(s*(x+.015),-.022,.009),(.006,.012,.01),12,7)
            oval('Ear detail','steel','hips',(s*(x+.021),-.022,.009),(.0014,.006,.004),10,5)
            cord('black','hips',mirror(s,[(x+.021,-.017,.013),(x+.016,-.004,.013),
                 (x+.006,.003,-.004),(x,-.027,-.016),(.056,-.064,-.035),(.014,-.126,-.059)]),
                 .00156,5,3,'Ear detail')

def cast_scalp(style):
    # Hairline in polar coordinates. The face stays open through the
    # centre, the side grows down in front of the ear, then turns behind it.
    cropped=style=='crop'
    size=1.024 if style in ('loose','crop') else .99
    def scalp(a,t):
        front=max(0,cos(a))
        temple=exp(-((abs(sin(a))-.922)/.086)**2)*smooth(-.05,.315,cos(a))
        arc=2.43-.8*abs(sin(a))**2-1.31*front**3+.142*temple
        arc+=.045*cos(6*a+.5)+.019*cos(11*a)
        b=t*arc
        return V((.088*size*sin(a)*sin(b),.006+.138*cos(b),
                  -.003+.119*cos(a)*sin(b)-.012*t*t*max(0,-cos(a))))
    pts=[scalp(i*tau/44,.012+.988*j/15) for j in range(16) for i in range(44)]
    faces=grid_faces(16,44,True,True)
    faces.append(tuple(range(44)))
    mesh('Cast roots','velvet' if cropped else 'black','hips',pts,faces,0,False,
         [.78+.15*sin(49*p.x+31*p.z)+.09*cos(103*p.z) for p in pts])
    # Break up the sharply cut fringe and the line behind the ears. The
    # fine tier is omitted at distance. Keep the tight coil off the glasses.
    edges=Batch()
    seed=random.Random(9173+sum(ord(c) for c in style))
    for side in (-1,1):
        for j in range(43):
            a=side*(.038+(j+seed.random())/43*3.09)
            start=seed.uniform(.61,.83)
            length=seed.uniform(.017,.085) if cropped else seed.uniform(.028,.126)
            front=smooth(.26,.94,cos(a))
            length*=1-.51*front
            twist=seed.uniform(-.08,.08)-side*.095*front
            lock=[]
            for k in range(5):
                t=k/4
                v=scalp(a+twist*(1-t)+.024*sin(4*t+j),start+(1+length-start)*t)
                normal=V((v.x*1.32,v.y-.006,v.z+.005)).normalized()
                v+=normal*(.0008+.0027*sin(t*pi)+.0008*sin(7*t+j))
                lock.append(v)
            hair_lock(edges,lock,seed.uniform(.00054,.00164),.00039,
                      (sin(a),.15,cos(a)),seed.uniform(.53,1.07),2,3)
    edges.make('Temple wisps','graphite','hips')
    return scalp

def cast_sweep(style,scalp):
    # Build adjacent arcs over the entire crown. Interpolating the
    # latitude of the hairline used to put a hard kink in every lock at
    # the temples, with a patch of exposed cap above the ridge.
    locks,detail,ends=Batch(),Batch(),Batch()
    tall=style=='aerial'
    rear=.63 if tall else .9 if style!='bound' else 1.37
    rng_local=random.Random(396+sum(ord(c) for c in style))
    for side in (-1,1):
        for j in range(32):
            f=(j+rng_local.uniform(-.22,.21))/31
            phase=j*3.91+side*1.32
            # Part to temple, then sweep towards the knot. Use a smooth
            # half-sine to bring the temple hair below the crown layers.
            start=.018+1.025*f+.036*sin(phase)
            height=.0045+.0021*sin(phase)+.003*f
            guide=[]
            for i in range(13):
                t=i/12
                a=side*(.014+(pi-.056)*t)
                b=start+(rear-start)*smooth(0,1,t)
                b+=(.017+(.54 if tall else .38 if style!='bound' else .19)*f)*sin(t*pi)
                b+=.018*cos(t*5.+phase)*sin(t*pi)
                parting=.0033*sin(4.7*b+t*3.41)-.0021*side
                p=V((.088*sin(a)*sin(b)+parting,.006+.138*cos(b),
                     -.003+.119*cos(a)*sin(b)-.008*t*t))
                n=V((p.x*1.61,(p.y-.006)*.81,p.z+.003)).normalized()
                p+=n*(.001+height*sin(t*pi)**.46+.00117*sin(12*t+phase))
                guide.append(p)
            # Keep a broken edge along the part and use a limited number
            # of outer filaments to catch each moving key light.
            tone=.89+.17*cos(phase*.86)
            normal=(side*.62,.71,.48)
            hair_lock(locks,guide,.0088+.0028*cos(phase),.00286,normal,tone,2,5)
            for k in range(2):
                strand=[]
                for i,p in enumerate(guide):
                    n=V((p.x*1.53,(p.y-.006)*.81,p.z+.003)).normalized()
                    dl=.0024+.0013*k+.0011*sin(phase+i*.71)
                    strand.append(p+n*dl+V((.0023*side*cos(phase+k*3),.0012*sin(k*2+phase),0)))
                hair_lock(detail,strand,.00177-.00091*k,.00042,normal,
                          tone*(.94 if k else 1.11),1,4)
        # Cover the section of the bun between the part and the nape.
        for j in range(26):
            f=j/25
            angle=side*(.89+2.17*f)
            phase=j*3.71+side
            p=scalp(angle,.986)
            guide=[p]
            start=math.acos(clamp((p.y-.006)/.138,-1,1))
            for i in range(1,10):
                t=i/9
                a=angle+(side*3.046-angle)*t
                b=start+(rear-start)*t-.074*sin(pi*t)
                q=V((.088*sin(a)*sin(b),.006+.138*cos(b),-.003+.119*cos(a)*sin(b)-.009*t))
                n=V((q.x*1.5,q.y*.73,q.z)).normalized()
                guide.append(q+n*(.004+.006*sin(pi*t)+.0024*sin(phase+t*4)))
            normal=(side,.21,-.66)
            hair_lock(locks,guide,.013,.0027,normal,.76+.17*sin(phase),2,5)
            hair_lock(detail,offset(guide,x=.003*side,z=-.003),.00156,.00081,normal,.95,2,4)
        # Tiny irregular strokes across the crown soften the centre seam.
        for j in range(17):
            f=j/16
            p=[(.005*side*cos(f*11)+side*.021*sin(t*pi),.007+.148*cos(b),
                -.003+.129*sin(b)) for t in [0,.21,.4,.59,.8,1]
               for b in [1.04*f+.04*sin(j*4.)-.58*t-.47*(1-f)]]
            hair_lock(detail,p,.00163,.00035,(side*.67,.9,.38),.77+.19*sin(j*3.47),2,4)
        for j in range(7):
            t=j/6
            path=mirror(side,[(.035,.086,.069),(.071,.052,.074),(.085,.009,.041+.012*t),
                (.082+.004*t,-.013-.032*t,.029+.019*t),(.077+.01*t,-.029-.046*t,.034+.011*t)])
            hair_lock(ends,path,.001+.0026*(1-t),.001,(side,.09,.61),.68+.26*cos(j*7),3,4)
    locks.make('Parted rolls','graphite','hips')
    detail.make('Combed locks','jet','hips')
    ends.make('Temple wisps','graphite','hips')

def band_heads():
    # The side screens and the long wall sometimes cut to different players.
    # Use the section's silhouette without reproducing anyone's face.
    for style,key,title in [
        ('loose','bandHead','53 · Players / loose crop'),
        ('crop','bandCrew','53b · Players / brushed back'),
        ('part','bandPart','53c · Strings / centre part'),
        ('bound','bandBound','53d · Vocals / tied hair')]:
        layer('prop_'+key,title)
        cast_head(style)
        scalp=cast_scalp(style)
        if style=='bound':
            cast_sweep(style,scalp)
            # A low bun folded into itself, pierced by a brass stick.
            oval('Coil','velvet','hips',(0,.005,-.112),(.069,.063,.051),18,10)
            for j in range(11):
                a=tau*j/11
                p=[(.057*sin(a+k*.64),.006+.055*cos(a+k*.64),-.121-.032*sin(pi*k/4)) for k in range(5)]
                cord('graphite','hips',p,.0085,6,3,'Coil detail')
            cord('trim','hips',[(-.087,.045,-.117),(.074,-.031,-.144)],.0035,6,1,'Hair pin')
            continue
        rng_local=random.Random(917+len(style))
        tufts,fine=Batch(),Batch()
        for j in range(52):
            a=tau*j/52
            front=max(0,cos(a))
            if style=='part' and front>.61:continue
            path=[]
            for k in range(6):
                t=k/5
                u=.084+.945*t
                b=a+(.59-.31*front)*(1.-t)+.076*sin(j+t*5.)
                p=scalp(b,u)
                n=V((p.x,p.y-.009,p.z)).normalized()
                scale=.5 if style=='crop' else 1
                p+=n*((.008+.004*sin(j*3.31))*sin(t*pi)+.0026*sin(j*.87-t*3))*scale
                path.append(p)
            tone=rng_local.uniform(.43,.91)
            hair_lock(tufts,path,.012,.002,(sin(a),.31,cos(a)),tone,2,5)
            hair_lock(fine,offset(path,x=.002*sin(a),y=.002,z=.002*cos(a)),
                      .0024,.0007,(sin(a),.06,cos(a)),tone,2,4)
        for j in range(37):
            u=j/36
            x=2*u-1
            a=rng_local.uniform(-.006,.006)
            b=.007*sin(4.63*j)+rng_local.uniform(-.008,.008)
            side=-1 if x<0 else 1
            if style=='crop':
                # Read a curved hairline above the frames and a short quiff.
                path=[(.072*x,.061-.033*x*x+a,.081-.045*x*x),
                      (.084*x+a,.105-.044*x*x+a,.102-.058*x*x),
                      (.08*x+.011+b,.151-.063*x*x+a,.048-.034*x*x),
                      (.072*x+.017,.144-.045*x*x,-.019),
                      (.039*x,.117,-.068)]
            elif style=='part':
                r=abs(x)
                path=mirror(side,[(.002,.137-.011*r,.038-.086*r),(.031,.148-.017*r,.069-.08*r),
                    (.069,.111-.016*r,.09-.084*r),(.089,.046,.061-.062*r),
                    (.084+.015*r,-.013+a,.047-.082*r),(.099+a,-.12+.048*r,.041-.143*r),
                    (.109+.027*r+b,-.194+.04*r+.044*cos(j*2.37),.015-.165*r+b)])
            else:
                arch=.053*x*x
                path=[(.021*x-.026,.111,-.029),(.048*x-.013,.149-arch+a,.039),
                      (.078*x+.011+a,.129-arch+a,.09-.039*x*x),
                      (.079*x+.008,.082+.012*x-arch+a,.113-.046*x*x),
                      (.074*x-.005+b,.054+.015*x-.029*x*x+a,.117-.044*x*x),
                      (.078*x-.003+b,.035+.014*x-.027*x*x+b+a,.111-.041*x*x+a)]
            normal=(.66*x,.13,1-.57*abs(x))
            hair_lock(tufts,path,.0075+.004*cos(3.51*j),.0031,normal,rng_local.uniform(.64,1.16),3,5)
            thin=offset(path,x=.002*side,y=.0016,z=.0037)
            thin[-1]=tuple(V(thin[-1])+V((.37*b,-.006+a,.005)))
            hair_lock(fine,thin,.0018,.00083,normal,.88,3,4)
        tufts.make('Musician fringe','graphite','hips')
        fine.make('Combed locks','jet','hips')
    # Optical frames for the keys, full lenses for bass. The wrap of the
    # lens meets both hinges and the temples land behind the ears.
    for dark in [True,False]:
        layer('prop_bandShades' if dark else 'prop_bandSpecs',
              '53e · Bass / smoke lenses' if dark else '53f · Keys / frames')
        metal='jet' if dark else 'trim'
        for s in [-1,1]:
            def edge(t,r=1.):
                x=.034*r*math.copysign(abs(cos(t))**.76,cos(t))
                y=(.021 if dark else .018)*r*math.copysign(abs(sin(t))**.79,sin(t))
                return (s*(.042+x+.08*y),y-.009+.052*x,.117-.23*x+.002*(1-r*r))
            rim=[edge(j*tau/32) for j in range(33)]
            if dark:
                verts=[edge(0,0)]+[edge(i*tau/32,r/4) for r in range(1,5) for i in range(32)]
                faces=[(0,i+1,(i+1)%32+1) for i in range(32)]
                faces.extend(tuple(k+1 for k in reversed(f)) for f in grid_faces(4,32))
                mesh('Smoked lens','jet','hips',verts,[f[::-1] for f in faces] if s<0 else faces)
            cord(metal,'hips',rim,.00285 if dark else .00155,7,1,'Eyewire')
            path=[rim[1]]+mirror(s,[(.084,-.002,.102),(.09,.002,.057),(.091,.005,.006),(.085,-.013,-.019)])
            cord(metal,'hips',path,.00236 if dark else .00149,6,3,'Spectacle arm')
            oval('Glasses screw','edge','hips',rim[1],(.00175,.00175,.0027),8,5)
        cord(metal,'hips',[(-.011,-.003,.123),(0,.001,.125),(.011,-.003,.123)],.0027,7,3,'Bridge')
