# Silver parting and rose-tinted glasses on the original, faceless form.
# See 22-portrait at 00:02.7 (fit), 00:42 (back) and 01:58.7 (front).
def rose_frames():
    layer('rose','87 · Rose lenses / gold wire frame')
    # A low, softly faceted oval with a slightly raised outer corner.
    # Use the same surface function for the bezel and the barrel hinge.
    n=48
    for side in (-1,1):
        def lens(a,r):
            def edge(x):return math.copysign(abs(x)**.83,x)
            dx=.0317*r*edge(cos(a))
            dy=(.0209+.055*dx)*r*edge(sin(a))
            x=.0403+dx+.094*dy
            return (side*x,1.611+dy+.086*dx,.1265-.31*dx+.186*dy+.0043*(1-r*r))
        # One continuous front normal, including the optical axis.
        pts=[lens(0,0)]+[lens(i*tau/n,r/7) for r in range(1,8) for i in range(n)]
        faces=[(0,i+1,(i+1)%n+1) for i in range(n)]
        faces+=[tuple(k+1 for k in reversed(f)) for f in grid_faces(7,n)]
        if side<0:faces=[q[::-1] for q in faces]
        mesh('Rose lens','roseGlass','head',pts,faces)
        rim=[lens(i*tau/n,1) for i in range(n+1)]
        cord('champagne','head',rim,.00117,8,1,'Rolled gold eyewire')
        hinge=mirror(side,[(.075,1.616,.116),(.083,1.618,.11),(.0875,1.619,.092),
                         (.09,1.623,.052),(.09,1.629,.018),(.087,1.63,0),
                         (.084,1.624,-.012),(.08,1.602,-.024)])
        cord('champagne','head',[rim[1]]+hinge,.00131,7,4,'Spectacle temple')
        cord('leather','head',hinge[-3:],.00216,8,5,'Curved earpiece')
        box('Temple hinge','champagne','head',hinge[0],(.0086,.006,.004),.00096,rot('Y',.27*side))
        oval('Temple screw','chrome','head',offset(hinge,z=.002)[0],(.00135,.00135,.0011))
        cord('champagne','head',[rim[23]]+mirror(side,[(.014,1.611,.127),(.014,1.604,.121)]),
             .00085,6,3,'Pad arm')
        oval('Nose pad','ivory','head',(side*.014,1.604,.12),(.0019,.0047,.0037),10,6,rot('Z',-.29*side))
        # A pair of small drops on each hinge. The lightweight chain
        # has a separate material and can hang vertically as the head bows.
        for i in range(2):
            oval('Temple stud','champagne','head',(side*.076,1.6125-.0037*i,.116),
                 (.0021,.0024,.0019),10,6)
        x=side*.076
        end=1.552-.006*side
        cord('chain','head',[(x,1.61,.116),(x+side*.001,1.585,.116),(x,end,.116)],
             .00051,5,7,'Fine chain')
        for y,h in [(1.598,.0033),(end,.0047)]:
            oval('Pendant bead','chain','head',(x,y,.116),(.00188,h,.00188),10,6)
    cord('champagne','head',[(-.009,1.613,.137),(-.006,1.617,.138),(0,1.618,.139),
         (.006,1.617,.138),(.009,1.613,.137)],.00155,8,4,'Raised saddle bridge')

def clear_rose(p):
    # A soft limit along the brow. A hard cut turns a falling strand
    # sideways in one edge and produces a line directly above the rims.
    line=1.644+.0023*cos(172*p.x)+.0022*sin(138*p.z)
    d=line-p.y
    p.y+=.5*(d+math.hypot(d,.013))*smooth(.041,.093,p.z)

def silver_parting():
    layer('parted','88 · Hair / silver curtains')
    brush=random.Random(22087)
    mass=Batch();fine=Batch()
    # The skull and the underlayer share a centre. Hide the cap edge
    # above the fringe, then open a notch immediately over each earpiece.
    def hood(a,t):
        side=abs(sin(a))
        front=max(0.,cos(a))
        b=t*(2.61-.89*side**2-1.36*front**2.4+.025*sin(17*a))
        b-=t*.237*front**2.1
        return (.084*sin(b)*sin(a),1.648+.124*cos(b),.005+.115*sin(b)*cos(a))
    mesh('Undercut / exposed part','roots','head',
         [hood(tau*i/56,.015+.985*j/15) for j in range(16) for i in range(56)],
         grid_faces(16,56,True,True),1)
    def team(path,normal,w,tone,fly=2):
        hair_lock(mass,path,w,.27*w,normal,tone,3,6)
        for k in range(fly):
            f=1 if k%2 else -1
            jitter=brush.uniform(.2,.94)*w*f
            wing=brush.uniform(-.004,.008)
            phase=brush.uniform(0.,tau)
            strand=[]
            for j,p in enumerate(path):
                t=j/(len(path)-1)
                v=V(p)
                d=V(path[min(j+1,len(path)-1)])-V(path[max(0,j-1)])
                n=V(normal).lerp(V((0.,1.,0.)),(1-t)**1.6).normalized()
                v+=d.cross(n).normalized()*(jitter+.002*sin(phase+6*t)+f*.003*t*t)
                v+=n*(.33*w+.0021*sin(t*9+phase)+wing*t*t)
                v.y+=t*t*(.003*f-wing)
                strand.append(v)
            hair_lock(fine,strand,brush.uniform(.00042,.00107),.00029,normal,
                      tone*brush.uniform(.82,1.05),3,3)
    # Staggered, shorter guides under the long curtains. Carry hair
    # down both sides of the part without exposing a bare dark wedge.
    for i in range(27):
        u=i/26
        side=-1 if i<12 else 1
        x=-.009+.063*(u-.5)
        swing=.0041*sin(12*u)+.0027*sin(25*u)
        end=1.647+.017*exp(-((u-.44)/.22)**2)+brush.uniform(-.007,.007)
        lift=.003*side+.002*cos(7.*u)
        path=[(-.013+.26*x,1.748,.051),(-.012+.35*x,1.77+lift,.081),
            (x*.71-.006,1.751+lift,.111+.004*cos(16*u)),
            (x+swing,1.717,.121+.006*sin(7*u)),
            (x+swing+.004*side,1.688,.127-.006*u),
            (x+.006*side,1.672,.127+.004*side),
            (x+swing+.012*side,end,.121+.006*cos(14*u))]
        team(path,(x*8,.04,1.),brush.uniform(.0045,.0077),brush.uniform(.54,.82),1)
    for side in (-1,1):
        # The two curtains leave different amounts of forehead exposed.
        # Sweep from the off-centre part, opening out just above the wire.
        for j in range(2):
            for i in range(21):
                u=clamp((i+brush.uniform(-.36,.36))/20)
                lift=.005*j+brush.uniform(-.005,.006)
                a=.016+.996*u
                root=-.012+.016*u
                wind=.009*sin(13.*u+side*.83)+brush.uniform(-.0045,.0055)
                h=1.648+.013*j+.01*cos(10.7*u)+.009*exp(-80.*u*u)+brush.uniform(-.006,.008)
                p=[]
                for k,(r,d,y) in enumerate([(.007,.043,1.748),(.012,.085,1.779),(.027,.12,1.762),
                                  (.039,.138,1.725),(.037,.14,1.689),(.025,.134,h+.017),(.017,.123,h)]):
                    t=k/6
                    q=t**.61
                    x=root*(1-.55*q)+side*(r*(.6+.36*u)+.079*sin(a)*q+wind*t*t)
                    z=d*(1-.65*u**1.79)+.006*j+.004*sin(15*u+5*t)
                    p.append((x,y+lift-.01*u*sin(t*pi),z))
                team(p,(side*sin(a),.12,cos(a)),brush.uniform(.0061,.0117),brush.uniform(.65,1.04))
        # A broken zigzag part near the forehead, broad waves combed
        # outward over the temples, and small bends behind the ear.
        for i in range(36):
            u=(i+brush.uniform(-.33,.33))/35
            z=.105-.191*u
            lift=.008*sin(18.*u+side*.84)+brush.uniform(-.005,.005)
            bend=.012*sin(14*u+side*.16)+brush.uniform(-.005,.005)
            x0=-.014+.022*u+.003*sin(23*u)
            roundness=(u-.49)**2
            h=1.786+lift-.104*roundness
            end=1.629-.028*u+.025*exp(-50.*(u-.43)**2)+brush.uniform(-.014,.012)
            path=[(x0-.012*side,1.736,z*.77),(x0,h-.01,z*.83),
                  (x0+side*.03,h,z*.92),(.062*side,h-.012,z),
                  ((.091-.043*roundness)*side,h-.049,z+.65*bend),
                  ((.104-.075*roundness)*side,1.674+.47*lift,z-.013+bend),
                  ((.096-.05*roundness)*side,end+.018,z-.016+bend),
                  ((.092-.044*roundness+bend*.41)*side,end,z-.027+bend)]
            team(path,(side,.12,.67-1.47*u),brush.uniform(.0077,.0135),brush.uniform(.56,1.04),1+(i%3==0))
        for i in range(22):
            a=.006+1.34*(i+brush.uniform(-.27,.27))/21
            h=1.572+.06*sin(a)**2+brush.uniform(-.013,.009)
            path=[]
            for j,(w,d,y) in enumerate([(.012,.003,1.749),(.032,.069,1.773),
                    (.066,.104,1.739),(.093,.128,1.682),(.098,.124,1.643),
                    (.092,.12,h+.032),(.084,.113,h)]):
                b=a+.076*sin(.85*j+3*a)
                path.append((side*w*sin(b),y+.007*cos(12*a+j*.57),-d*cos(b)-.007))
            team(path,(side*sin(a),.07,-cos(a)),brush.uniform(.0076,.0136),brush.uniform(.61,.91),1)
    # Uneven, overlapping wisps leave a gap above the short nape. Each
    # little fork shares a mid-length guide, then catches the rim light
    # at its own angle. Use a separate seed to preserve the lower cut.
    fray=random.Random(76152)
    for side in (-1,1):
        for i in range(43):
            a=.12+1.32*(i+fray.uniform(-.3,.3))/42.
            root=a-.21+.056*cos(9.*a)
            bend=.012*sin(12*a+side)+.003*sin(17*a)
            h=1.589+.052*sin(a)**2+.007*sin(11*a-.43*side)+fray.uniform(-.009,.009)
            base=[(.036,1.752,.069),(.068,1.739,.114),(.091,1.689,.131),
                  (.103,1.659,.14),(.103,h+.017,.137),(.098,h,.13)]
            normal=(side*sin(a),.12,-cos(a))
            for j in range(3):
                extent=fray.uniform(.006,.017) if j else 0.
                swing=fray.uniform(-.013,.013) if j else 0.
                path=[]
                for k,(w,y,d) in enumerate(base):
                    t=k/5.
                    angle=root+(a-root)*t+.055*sin(8*t+11*a)
                    end=smooth(.42,1.,t)
                    shift=(bend+swing)*end
                    flare=extent*sin(pi*t)**.71+end*(.006+.005*sin(a*17))
                    path.append((side*((w+flare)*sin(angle)+shift*cos(angle)),
                        y+end*(.64*swing+.18*extent),-.006-(d+flare)*cos(angle)+shift*sin(angle)))
                hair_lock(fine if j else mass,path,fray.uniform(.00038,.00087) if j else
                    fray.uniform(.0021,.0047),.00024 if j else .00095,normal,
                    fray.uniform(.63,.97),3,3 if j else 5)
    # A low contrast hollow at the part and a handful of longer flyaways.
    for i in range(52):
        a=tau*i/52
        t=sin(a)
        path=[(-.006,1.74,.03),(-.009+.031*t,1.782,.059*cos(a)),
              (.062*t,1.78+.012*sin(17*a),.092*cos(a)),
              (.096*t,1.738+.015*cos(9*a),.129*cos(a)),
              (.11*sin(a+.16),1.699+.021*cos(12*a),.14*cos(a+.16))]
        hair_lock(fine,path,brush.uniform(.00044,.00128),.0003,(t,.23,cos(a)),.85,4,3)
    # Lift a few shorter locks away from the central part. Their roots
    # overlap, separating below the crown. Keep the left side shorter.
    parting=random.Random(25058)
    for side in (-1,1):
        for i in range(12):
            u=(i+parting.uniform(-.28,.28))/11.
            s=side*(.018+.021*u)
            root=-.012+parting.uniform(-.004,.004)
            end=1.669+.012*u+.007*math.sin(14*u+side)-.005*side
            lift=.008*math.cos(10*u)+.004*side
            path=[(root-.009*side,1.751,.035),
                  (root,1.78+lift*.37,.075),
                  (root+s*.41,1.778+lift,.114-.018*u),
                  (root+s*.79,1.744+lift,.14-.018*u),
                  (root+s*1.19,1.713,.145-.015*u),
                  (root+s*1.34,1.694,.137-.019*u),
                  (root+s*1.07,end,.132-.016*u)]
            team(path,(.26*side,.23,.93),parting.uniform(.0025,.0058),parting.uniform(.65,.94),1)
    feather_nape(True)
    # Do not let the moving fringe touch either lens. Leave clearance
    # for secondary motion, not just at rest in the Blender file.
    for batch,label,role in [(mass,'Divided curls','hair'),(fine,'Loose fibres','filament')]:
        for p in batch.v:clear_rose(p)
        batch.make(label,role,fringe)

rose_frames()
silver_parting()
