"""Original featureless ceremonial dress form. Dimensions in metres.
The shoulder work, crossbelt and sun pin are separate relief, including
the return of the ribbon over the shoulder and around the back."""
def procession():
    rr=random.Random(3381)
    layer('sweep','37 · Hair / swept layers')
    # A swept crown over a dark, close-cropped nape. Shorten the cap
    # towards the forehead so the blank face stays open in profile too.
    locks=Batch();wisps=Batch()
    def scalp(a,u,extra=0):
        end=2.54-.65*abs(sin(a))**1.68-1.315*max(0,cos(a))**2.7
        b=u*(end+.029*sin(7*a)+.019*cos(14*a)+.035*sin(21*a+.36)*max(0,cos(a))**2)
        return ((.086+extra)*sin(a)*sin(b),1.654+(.118+extra)*cos(b),
                .007+(.119+extra)*cos(a)*sin(b)-.023*u*u*max(0,-cos(a)))
    cap=[scalp(tau*i/56,.008+.992*j/19) for j in range(20) for i in range(56)]
    mesh('Underlayer','roots','head',cap,grid_faces(20,56,True,True),1)
    # Soft transitions from the dark roots towards the longer strands.
    # The ribbons start under the solid crown and end at different depths.
    for j in range(64):
        a=-1.26+2.52*j/63
        path=[]
        split=-.16
        sweep_side=1 if a>split else -1
        # Hairs at the front turn away from the part. A vertical comb
        # of parallel ribbons here produced a dark rectangular notch.
        curling=sweep_side*(.076+.066*sin(17*a)**2)
        reach=.034*sin(13*a)+.016*cos(29*a)-.041*exp(-51*(a-split)**2)
        for i in range(6):
            t=i/5
            b=a*(.32+.68*t)-.104*(1-t)+.017*sin(1.6*i+j)
            b+=curling*(smooth(.43,1.,t)-.49)
            x,y,z=scalp(b,.19+(.81+reach+rr.uniform(-.019,.043))*t,.001+.005*sin(pi*t))
            path.append((x,y,z))
        hair_lock(locks,path,.0076,.0019,(sin(a),0,cos(a)),rr.uniform(.45,.68),3,5)
    # Small groups curl back over the hairline. Shared guide, separate
    # tips, with a shorter central section to keep the part open.
    sprig=random.Random(178)
    for j in range(17):
        a=-.94+j*.101+sprig.uniform(-.023,.023)
        d=sprig.uniform(.038,.121) if abs(a)>.25 else sprig.uniform(.02,.066)
        bend=sprig.uniform(.03,.14)*(1 if a>-.19 else -1)
        for n in [-1,0,1]:
            p=[]
            for k in range(6):
                u=k/5
                v=a+bend*(u-.71)+.017*n*u+.024*sin(5*u+j)
                depth=.57+(.43+d+.018*n)*u
                x,y,z=scalp(v,depth,.0031+.0067*sin(pi*u)+.0014*n)
                p.append((x+.0025*n,y,z+.002*u))
            hair_lock(wisps,p,.00074 if n else .0021,.00044,(sin(a),.18,cos(a)),
                      sprig.uniform(.6,.93),3,4)
    for i in range(12):
        r=i/11
        p=[(-.012,1.717,.086),(-.028+.012*r,1.756+.013*r,.092-.024*r),
           (-.067+.014*r,1.727+.02*r,.088-.035*r),(-.078+.004*r,1.68+.011*r,.062-.018*r),
           (-.073-.018*r,1.637+.014*r,.036-.029*r),(-.08-.006*r,1.607+.022*r,.027-.024*r)]
        hair_lock(locks,p,.012,.0026,(-.61,.1,.73),.49+.18*r,3,6)
    def section(path,normal,w,depth,dye=1):
        hair_lock(locks,path,w,depth,normal,dye,3,7)
        for sign in [-1,1]:
            bristle=[]
            for j,point in enumerate(path):
                p=V(point)
                t=j/(len(path)-1)
                tangent=(V(path[min(j+1,len(path)-1)])-V(path[max(0,j-1)])).normalized()
                out=V(normal).lerp(V((0,1,0)),(1-t)**2*.72).normalized()
                edge=tangent.cross(out).normalized()
                p+=edge*(sign*w*(.46+.19*cos(j))*(1-.77*t))
                p+=out*(.001+.79*depth*sin(pi*t)+.004*t*t)
                bristle.append(p)
            hair_lock(wisps,bristle,rr.uniform(.00086,.00188),.00061,normal,.93*dye,3,4)
    for side in [-1,1]:
        for i in range(43):
            a=side*(.94+i*.055)
            lift=rr.uniform(.001,.011)+.0031*sin(13.*a)
            length=rr.uniform(.972,1.056)
            path=[]
            for j in range(8):
                t=j/7
                b=a+side*(.37*t-.26)+.064*sin(a*7+t*5)
                b+=smooth(1.55,2.65,abs(a))*(.25*sin(pi*t)+.096*sin(9.*t+3.*a))
                x,y,z=scalp(b,.026+t*length,.003+lift+.01*sin(pi*t))
                path.append((x,y,z-.007*t*t))
            section(path,(sin(a),0,cos(a)),.017,.0047,rr.uniform(.6,1.04))
        # Curved ribbons share a deep part. Their tips leave the face
        # clear on the short side and taper in front of the other temple.
        for i in range(34):
            t=i/33
            x=-.021+.024*t
            h=.01*sin(t*pi)+rr.uniform(-.002,.009)
            forw=.016*sin(pi*t)
            end=rr.uniform(-.018,.014)+.009*sin(16*t)
            if side<0:
                p=[(x,1.716,.115-.135*t),(-.038+.04*t,1.743+h,.115-.139*t),
                   (-.063+.023*t,1.726+h,.102-.126*t),
                   (-.082-.01*t,1.696+h,.054-.134*t+forw),
                   (-.089-.012*t,1.649+h,.023-.134*t),
                   (-.082-.011*t,1.611+end,-.006-.129*t)]
            else:
                p=[(x-.006,1.685+.042*t,.113-.128*t),(-.016+.029*t,1.745+h,.114-.141*t),
                   (.018+.017*t,1.772+h,.106-.124*t),
                   (.045+.055*t,1.747+h,.117-.136*t+forw),
                   (.059+.056*t,1.692+h,.114-.161*t+forw),
                   (.047+.065*t,1.637+.036*t+end,.122-.189*t),
                   (.022+.082*t+.6*end,1.627+.036*t+end,.123-.211*t)]
            for j in range(1,len(p)):
                a,b,c=p[j]
                p[j]=(a+rr.uniform(-.004,.004),b+rr.uniform(-.004,.005),
                      c+rr.uniform(-.003,.004))
            section(p,(side*(.33+.71*t),.14,.93-1.18*t),.015,.0049,rr.uniform(.86,1.13))
    # Little locks on the crown and at the hairline break the solid edge.
    for side in [-1,1]:
        for i in range(15):
            t=i/14
            x=rr.uniform(-.008,.008)
            path=[(-.01,1.718,.089-.039*t),(.02*side,1.77+.016*(side>0),.086-.065*t),
                  ((.046+.012*t)*side,1.755+.018*(side>0),.103-.089*t),
                  ((.073+.039*t)*side,1.715,.089-.098*t),
                  ((.091+.02*t)*side+x,1.66+x,.049-.086*t),
                  ((.104+.015*t)*side+x,1.663+.01*cos(19*t),.029-.094*t)]
            hair_lock(wisps,path,rr.uniform(.001,.0036),.0007,(.7*side,.1,.61),.92,4,4)
    # Keep some dark sections visible between the swept layers, then break
    # the outline with loose strands instead of drawing another solid cap.
    tips=Batch();shade_locks=Batch()
    brush=random.Random(581)
    for i in range(18):
        t=i/17
        line=[(-.027+.012*t,1.71,.101-.083*t),(-.046,1.736-.01*t,.094-.102*t),
              (-.07-.02*t,1.714+.012*t,.074-.114*t),(-.085-.017*t,1.682,.055-.109*t),
              (-.092-.007*t,1.644+.027*t,.029-.134*t),(-.084-.018*t,1.61+.03*t,.011-.136*t)]
        hair_lock(shade_locks,line,.008,.002,(-.72,.13,.6),brush.uniform(.27,.44),3,6)
    for i in range(59):
        t=i/58
        d=brush.uniform(-.012,.008)
        f=brush.uniform(.004,.023)
        side=1 if i%4 else -1
        base=-.021+.013*t
        line=[(base,1.722,.094-.161*t),(base+.03*side,1.751+f*.38,.111-.17*t),
             (base+.065*side,1.723+f*.56,.09-.184*t),(.091*side,1.694+f,.052-.179*t),
             ((.103+d)*side,1.659+f,.042-.17*t),((.114+f)*side,1.671+d*2,.019-.172*t)]
        if side<0:
            line[2]=(-.068,1.712+f,.071-.156*t)
            line[3]=(-.077+d,1.673+f,.056-.143*t)
            line[4]=(-.09+d,1.646+f,.039-.136*t)
            line[5]=(-.103+d,1.627+f,.026-.123*t)
        if side>0:
            # Carry the long side round the ear into the nape. The
            # previous straight extrapolation left a spray in mid-air.
            back=smooth(.39,1.,t)
            line[1]=(.012-.014*back,1.774+f*.62,.113-.151*t)
            line[2]=(.067+d-.018*back,1.75+f,.115-.166*t)
            line[3]=(.094+d-.023*back,1.713+.55*f,.093-.177*t)
            line[4]=(.104+d-.036*back,1.672+f-.017*back,.036-.146*t)
            line[5]=(.107+f-.059*back,1.655+d*2-.054*back,.012-.138*t)
        for j,(x,y,z) in enumerate(line):
            line[j]=(x+brush.uniform(-.005,.005),y+brush.uniform(-.009,.009),z)
        hair_lock(tips,line,brush.uniform(.00091,.0026),.00086,(side*.79,.21,.54),
                  brush.uniform(.78,1.08),4,5)
    for i in range(27):
        # Thin locks fanning towards the longer side of the fringe.
        d=i/26;offset_x=brush.uniform(-.004,.004)
        path=[(-.028+.018*d,1.701+.024*d,.095-.011*d),(-.012+.019*d,1.745+.016*d,.115-.039*d),
              (.026+.029*d,1.76+.013*d,.133-.037*d),
              (.044+.039*d,1.704,.125-.022*d),(.043+.053*d,1.652+.016*d,.127-.037*d),
              (.027+.057*d+offset_x,1.612+.036*d+brush.uniform(-.013,.011),.133-.046*d)]
        hair_lock(tips,path,.0011+.0016*abs(sin(i*3.21)),.0014,(.43,.13,.91),brush.uniform(.79,1.12),4,6)
    for i in range(46):
        d=i/45
        r=brush.uniform(-.007,.006)
        # The short side follows the hairline over the temple. Curve these
        # wisps past the part so the base of a ribbon cannot end in midair.
        line=[(-.009,1.701,.095-.04*d),(-.023+r,1.743+d*.015,.114-.065*d),
              (-.054+r,1.727+.021*d,.104-.059*d),(-.083+r,1.694+.025*d,.081-.075*d),
              (-.097+r,1.655+.028*d,.05-.079*d),(-.089+r,1.626+.04*d,.024-.071*d)]
        hair_lock(tips,line,brush.uniform(.001,.0039),.00084,(-.74,.2,.72),brush.uniform(.44,1.09),4,4)
    # Root lift and the small return curl on the short side of the part.
    for side in [-1,1]:
        for i in range(19):
            d=i/18
            pivot=-.022+.018*d
            z=.066-.14*d
            h=1.777-.018*(2*d-1)**2+brush.uniform(.0,.007)
            comb=[(pivot-.014*side,h-.024,z-.011),(pivot-.003*side,h,z+.004),
                 (pivot+side*.029,h+.004,z+.018),(.055*side,h-.011,z+.009),
                 (.081*side,h-.055,z-.011),(.092*side,h-.109,z-.018)]
            hair_lock(locks,comb,.011,.0032,(side,.46,.36-d),brush.uniform(.53,.85),3,5)
            hair_lock(wisps,offset(comb,x=.003*side,y=.006),.00087,.00023,
                      (side,.46,.36-d),.81,3,3)
    # A few interleaved S-curves break the straight hairline without
    # duplicating the dark part. The return is above the short temple.
    for side in (-1,1):
        for i in range(21):
            t=i/20
            lift=brush.uniform(-.005,.008)
            x=-.016+.006*sin(t*8)+.007*side*t
            z=.073-.048*t
            turn=.004*sin(14*t)
            p=[(x,1.697,z),(x+.003*side,1.727+lift,.11-.023*t),
               (x+.024*side,1.749+lift,.127-.026*t),
               (x+.046*side,1.735+lift,.131-.018*t),
               (x+(.051+.024*t)*side,1.694+.021*t+lift,.124-.021*t),
               (x+(.033+.043*t+turn)*side,1.659+.028*t+lift,.126-.027*t)]
            if side<0:
                for k in range(2,len(p)):
                    a,b,c=p[k]
                    p[k]=(a,b-.021,c-.018*(k-1)/4-.019*t)
            hair_lock(tips,p,brush.uniform(.00065,.00356),.00084,(.46*side,.26,.84),
                      brush.uniform(.67,1.02),3,4)
    # Two staggered rows roll out of a narrow zigzag part. The first
    # row fills the exposed underlayer on the crown. The return wisps
    # leave one curl slightly longer on the short side of the fringe.
    part=random.Random(30213)
    for side in [-1,1]:
        for i in range(15):
            t=i/14
            z=.104-.098*t
            bend=.0027*sin(19*t+.82*side)
            root=-.014+.008*t+bend
            h=1.762+.017*sin(1.73*t)+.002*side
            lift=part.uniform(.004,.010)
            p=[(root-.008*side,h-.034,z-.021),
               (root,h-.009,z-.008),
               (root+.018*side,h+lift,z+.009),
               (root+.043*side,h-.002+lift,z+.015),
               (root+.065*side,h-.029,z+.014),
               (root+.072*side,h-.056,z+.008)]
            n=(.69*side,.43,.53-.36*t)
            hair_lock(locks,p,part.uniform(.008,.012),.0024,n,part.uniform(.68,.95),3,5)
            hair_lock(wisps,offset(p,x=.0019*side,y=.0036),.00076,.00029,n,.93,3,3)
        for i in range(12):
            d=i/11
            root=-.013+.008*d
            lift=.013*d+.007*side
            curl=.004*sin(13*d+.61*side)
            end=1.652+.018*d+.006*cos(14.*d)-.009*side
            p=[(root,1.725,.084-.021*d),
               (root+.003*side,1.754+lift,.11-.012*d),
               (root+(.021+.008*d)*side,1.75+lift,.129-.019*d),
               (root+(.025+.027*d)*side,1.714+lift,.139-.019*d),
               (root+(.018+.051*d+curl)*side,end+.021,.136-.021*d),
               (root+(.004+.043*d+curl)*side,end,.125-.007*d)]
            n=(.32*side,.05,.95)
            hair_lock(locks,p,part.uniform(.0032,.0056),.0016,n,part.uniform(.7,.99),3,5)
            for k in [-1,1]:
                fly=part.uniform(-.007,.005)
                w=[(x+k*.0025+.002*sin(j+2*d),y+fly*(j/5)**2,z+.0033+.0015*k)
                   for j,(x,y,z) in enumerate(p)]
                hair_lock(wisps,w,.00072,.00031,n,part.uniform(.8,1.1),3,3)
    shade_locks.make('Shadow locks','hair',fringe)
    tips.make('Feathered tips','hair',fringe)
    locks.make('Crown layering','hair',fringe)
    wisps.make('Tapered filaments','filament',fringe)
    feather_nape(True)
    layer('regalia','38 · Parade / sun and fans')
    # The short collar is folded against the neck on one side. Its points
    # remain outside the shell of the fitted jacket at the front.
    def coat(x,y,back=False):
        i=next((i for i in range(1,len(jacket)) if y<=jacket[i][0]),len(jacket)-1)
        lo,hi=jacket[i-1:i+1]
        f=clamp((y-lo[0])/(hi[0]-lo[0]))
        w=lo[1]+f*(hi[1]-lo[1])+.007
        d=lo[2]+f*(hi[2]-lo[2])+.008
        return (1 if not back else -1)*(d*sqrt(max(.033,1-(x/w)**2))+.006)
    for side in [-1,1]:
        line=mirror(side,[(.007,1.402,.139),(.039,1.426,.12),(.074,1.479,.072),
              (.079,1.495,.008),(.065,1.491,-.061),(.015,1.49,-.083)])
        strip('Dark standing collar','velvet','chest',line,.018,.003,
              lambda t:(side*.74,.45,cos(t*pi)),5,8)
        cord('jet','chest',offset(line,y=.012,z=.003),.00135,6,4)
    # A narrow pointed inner collar opens over the chin.
    for side in [-1,1]:
        pts=[]
        for a,b in [((.004,1.408,.138),(.02,1.397,.143)),
                    ((.015,1.444,.118),(.059,1.419,.132)),
                    ((.029,1.474,.099),(.076,1.451,.109)),
                    ((.045,1.502,.086),(.079,1.481,.084)),
                    ((.059,1.526,.076),(.06,1.524,.076))]:
            for j in range(6):
                t=j/5
                x,y,z=V(a).lerp(V(b),t)
                pts.append((side*x,y+.006*side,z+.004*sin(pi*t)))
        mesh('Pointed satin revers','black','chest',pts,grid_faces(5,6,False),1)
        cord('jet','chest',pts[::6]+pts[-1::-6],.0013,5,3,'Braid')
    # Uneven points terminate the short evening jacket above the hip.
    pts=[];shade=[]
    for j in range(8):
        u=j/7
        for i in range(72):
            a=tau*i/72
            f=.0026*sin(a*18)*u+.004*cos(3*a-2*u)
            pts.append(((.165+.016*u+f)*sin(a),1.133-u*(.079+.031*abs(sin(a))+.019*max(0,-cos(a))),
                (.118+.013*u+f)*cos(a)))
            shade.append(.87+f*8)
    mesh('Scalloped hem','coat',torso,pts,grid_faces(8,72,True,True),1,False,shade)
    cord('jet',torso,pts[-72:]+[pts[-72]],.0032,6,1,'Hem')
    for back in [False,True]:
        sign=-1 if back else 1
        # A black velvet band set with tiny irregular glass baguettes.
        # Bind the facets on the band so the chevrons bend with the waist.
        pts=[];shade=[];gems=Batch();silk=Batch();beads=[Batch() for i in range(3)]
        def belt(t,f):
            x=.153-.32*t+.029*f
            y=1.426-.427*t-.022*f
            z=coat(x,y,back)+sign*(.006+.003*(1-f*f)+.0017*cos(f*8*pi+t*6)+.019*smooth(.73,1,t))
            return x,y,z
        for j in range(49):
            t=j/48
            for i in range(21):
                f=(i-10)/10
                pts.append(belt(t,f));shade.append(.76+.19*cos(8*pi*f+t*6))
        mesh('Diagonal moire','velvet',torso,pts,grid_faces(49,21,False,back),1,False,shade)
        for f in [-1,-.9,.9,1]:
            path=[belt(j/48,f) for j in range(49)]
            cord('black' if abs(f)==1 else 'jet',torso,path,.0017,5,1)
        for j in range(66):
            for n in range(10):
                f=(n-4.5)*.172+rr.uniform(-.016,.016)
                t=(j+.87*abs(f)+.24*cos(j*.75+f*4)+rr.uniform(.08,.31))/67
                p=V(belt(t,f));p.z+=sign*rr.uniform(.001,.003)
                end=V(belt(t+rr.uniform(.008,.014),f+(.081 if f<0 else -.081)))
                end.z+=sign*rr.uniform(.001,.003)
                if rr.random()>.22:
                    kind=rr.choices([0,1,2],[5,3,1])[0]
                    beads[kind].strand([p,end],rr.uniform(.00135,.00245),4,1,rr.uniform(.51,1))
                else:gems.gem(p,rr.uniform(.001,.0024),1.25)
            silk.strand([V(belt((j+.7*abs(f))/67,f))+V((0,0,.001*sign))
                         for f in [-.89,-.47,0,.47,.89]],.0011,4,1)
        for batch,mat in zip(beads,['jet','graphite','steel']):
            batch.make('Braid',mat,torso,True)
        silk.make('Chevron braid','jet',torso)
        gems.make('Stipple','chrome',torso,True)
    strip('Shoulder fold','jet','chest',[(.144,1.429,.088),(.145,1.465,.052),(.144,1.477,.007),
          (.145,1.463,-.046),(.143,1.431,-.082)],.032,.004,lambda t:(0,sin(pi*t),cos(pi*t)),6,10)
    for s,k in [(-1,'R'),(1,'L')]:
        bind='cap.'+k
        # A squared shoulder with a narrow lifted edge, folded back around
        # the armhole. The inner edge stays attached to the chest.
        def yoke(p):
            return blend('chest',bind,smooth(.1,.233,abs(p[0])))
        rings=[(.081,1.455,.009,.036),(.115,1.456,.012,.063),(.174,1.457,.014,.086),
               (.225,1.459,.014,.092),(.266,1.464,.012,.089),(.284,1.469,.011,.081),
               (.288,1.47,.009,.074)]
        pts=[];tone=[]
        for x,y,h,d in rings:
            for j in range(32):
                a=j*tau/32
                pts.append((x*s,y+h*cos(a)-.01*sin(a),d*sin(a)))
                tone.append(.49+.21*cos(a))
        mesh('Shoulder board','velvet',yoke,pts,grid_faces(len(rings),32)+
             [tuple(range(len(pts)-32,len(pts)))],1,False,tone)
        for f in [-1,1]:
            path=[(s*x,y-.008*f,d*f) for x,y,h,d in rings]
            cord('black',yoke,path,.0037,7,4,'Welt')
            cord('jet',yoke,offset(path,y=.004),.00135,5,4,'Braid')
        for j in range(2):
            x=(.132+.047*j)*s
            oval('Gilt shoulder button','champagne',yoke,(x,1.474,-.003),(.011,.013,.011),16,9)
            cord('bronze',yoke,arc(x,1.476,-.003,.011,.011,n=18),.0017,5,1,'Reed')
        # Trailing strands on the shoulder seam read as a tasselled edge
        # instead of a single shiny pad.
        loops=Batch(); glints=Batch()
        for j in range(29):
            u=j/28
            a=pi*(.04+.92*u)
            x=.196+.085*sin(a)
            z=.087*cos(a)
            d=.044+.03*sin(pi*u)+.013*cos(j*2.7)
            p=[(x*s,1.456,z),((x+.008)*s,1.438,z*1.04),
               ((x+.014)*s,1.412,z*1.1),((x+.015)*s,1.448-d,z*1.12)]
            loops.strand(p,.0037,6,3,.8+.13*sin(j*3))
            for pt in p[1:]:glints.gem(pt,.0035)
        loops.make('Falling bullion','jet',bind)
        glints.make('Stipple','chrome',bind,True)
        # Each sheaf has a short, dense foot and a longer broken outer
        # edge. Lay separate silver bugles over dark, curved silk spines.
        def sheaf(surface,role,rows,bright):
            spines=Batch();cut=[Batch(),Batch(),Batch()];stones=Batch()
            for count,root,first,last,bow,span in rows:
                for i in range(count):
                    t=(i+rr.uniform(.12,.88))/count
                    length=rr.uniform(.71,1.09)*(.91+.12*sin(t*pi))
                    root_shift=rr.uniform(-.006,.006)
                    x0,y0=root
                    x1,y1=V(first).lerp(V(last),t)
                    dx=(x1-x0)*length;dy=(y1-y0)*length
                    points=[];out=[]
                    for j in range(9):
                        u=j/8
                        bend=sin(pi*u)
                        x=x0+dx*u+bow[0]*bend+root_shift*(1-u)
                        y=y0+dy*u+bow[1]*bend+.003*cos(i*2.1)*(1-u)
                        p,n=surface(x,y)
                        n=V(n).normalized()
                        points.append(V(p)+n*(.0026+.003*bend+.0013*sin(i*7)))
                        out.append(n)
                    tone=rr.uniform(.54,1.03)
                    spines.strand(points,lambda u:.0007+.0016*sin(pi*u)**.64,5,1,tone)
                    mat=rr.choices([0,1,2],[2,6,2] if bright else [8,1,.7])[0]
                    # Leave short lengths of black thread between the cuts.
                    for j in range(1,8):
                        if rr.random()<(.09 if bright else .33):continue
                        a=points[j]+out[j]*.0016
                        b=points[j+1]+out[j+1]*.0016
                        r=span*(.6+.53*sin(j*pi/8))*rr.uniform(.72,1.08)
                        cut[mat].strand([a,a.lerp(b,rr.uniform(.74,.99))],r,4,1,tone)
                        if rr.random()<.24:stones.gem(b,.00185)
            spines.make('Silk stems','graphite' if bright else 'jet',role)
            for batch,mat in zip(cut,['graphite','steel','chrome']):
                batch.make('Fan barb',mat,role,True)
            stones.make('Stipple','metal',role,True)
        def shoulder(x,y):
            # Follow the jacket across the chest and turn over the sleeve
            # head. Anchor the outer return to the shoulder cap.
            side=smooth(.174,.293,x)
            seam=smooth(1.327,1.448,y)
            depth=sqrt(max(.04,1-((x-.218)/.087)**2))*(.084+.012*seam)
            z=max(coat(x,y),depth+.004,.094*seam)
            # Cross the raised sash at its true height.
            cross=abs(x-.153+.75*(1.426-y))
            if s>0:z+=.013*(1-smooth(.037,.064,cross))
            return ((x*s,y,z),(s*(.19+.57*side),.21*seam,1))
        def mantle(p):
            # On the lower outside quadrant take the very same arm and
            # cap weights as the sleeve. The inside tips stay on the chest.
            x,y,z=p
            side=abs(x)
            if side<=.183:
                return blend('chest',bind,smooth(.114,.183,side)*smooth(1.28,1.384,y))
            return blend(bind,'arm.'+k,smooth(.183,.213,side)*
                         (1-smooth(1.29,1.457,y)*smooth(.308,.148,side)))
        if s>0:
            sheaf(shoulder,mantle,[
                (14,(.17,1.377),(.114,1.469),(.199,1.465),(-.012,.009),.0026),
                (13,(.169,1.372),(.21,1.472),(.292,1.408),(.006,.023),.0028),
                (12,(.165,1.366),(.276,1.404),(.259,1.313),(.011,.016),.0024),
                (10,(.179,1.369),(.259,1.31),(.239,1.307),(.015,.002),.0021),
                (11,(.16,1.369),(.143,1.239),(.104,1.257),(-.009,-.013),.0022),
                (12,(.166,1.375),(.11,1.294),(.089,1.393),(-.002,-.014),.0021)
            ],True)
        else:
            sheaf(shoulder,mantle,[
                (20,(.21,1.401),(.124,1.428),(.244,1.46),(-.013,.007),.002),
                (18,(.206,1.397),(.261,1.44),(.252,1.342),(.019,.002),.0022),
                (14,(.211,1.39),(.227,1.327),(.142,1.349),(-.009,-.007),.0018)
            ],False)
        def sleeve_leaf(x,y):
            Y=1.326+y
            a=1.22+x/.076
            i=next((i for i in range(1,len(sleeve)) if Y<sleeve[i][0]),len(sleeve)-1)
            y0,r0,d0=sleeve[i-1];y1,r1,d1=sleeve[i]
            t=clamp((Y-y0)/(y1-y0))
            u,v,h,_=sleeve_deform[k](a*s,Y,0)
            rx=u*(r0+(r1-r0)*t)+.001
            rz=v*(d0+(d1-d0)*t)+.001
            return ((s*(.218+rx*sin(a)),Y+h,rz*cos(a)),(s*sin(a),.02,cos(a)))
        sheaf(sleeve_leaf,arm(k),[
            (17,(.006,.015),(-.088,.024),(.063,.076),(-.004,.009),.0027),
            (16,(.004,.009),(-.083,.012),(.037,-.098),(-.019,-.005),.0023),
        ],s<0)
        def fern(x,y):
            return ((-x,y,coat(x,y)+.002),(-x*5,.1,1))
        if s<0:
            # Three little lobes on the opposite side of the breast. Keep
            # the velvet veins dark as the embroidery turns into the sash.
            sheaf(fern,torso,[
                (12,(.094,1.21),(.046,1.267),(.099,1.292),(.003,.01),.0027),
                (14,(.101,1.21),(.114,1.291),(.165,1.261),(.008,.008),.0028),
                (13,(.101,1.201),(.161,1.252),(.138,1.167),(.009,.007),.0025)
            ],True)
            for path in [[(.16,1.254),(.124,1.237),(.093,1.218),(.069,1.192)],
                         [(.085,1.29),(.094,1.251),(.097,1.217),(.101,1.194)]]:
                cord('black',torso,[(-x,y,coat(x,y)+.012) for x,y in path],.0027,5,3,'Leaf vein')
            # Knit the veins into the body of the leaf, with short lengths
            # of pale satin showing through between the raised glass.
            for a,b,c in [((.108,1.22),(.122,1.261),(.161,1.267)),
                          ((.102,1.221),(.084,1.269),(.054,1.258)),
                          ((.114,1.217),(.146,1.222),(.154,1.199))]:
                patch=[]
                for j in range(8):
                    t=j/7
                    for i in range(11):
                        f=i/10
                        x,y=V(a).lerp(V(b).lerp(V(c),f),.02+.98*t)
                        patch.append((-x,y,coat(x,y)+.002+.0009*cos(t*4+f*11)))
                mesh('Lobed satin','steel',torso,patch,grid_faces(8,11,False),1,False,
                     [.54+.17*cos(i*.76) for i in range(len(patch))])
        # Scattered onyx and silver on the jacket and cuffs.
        studs=Batch()
        for j in range(520):
            y=rr.uniform(1.075,1.434);x=rr.uniform(.005,.14)*s
            z=coat(x,y,j%3==0)*.98
            studs.gem((x,y,z),rr.uniform(.0013,.0034),.97)
        studs.make('Stipple','graphite',torso,True)
        for j in range(4):
            path=arc(.218*s,.861+j*.019,0,.054,.058,n=32)
            cord('jet',arm(k),path,.0038,6,1)
            oval('Brass sleeve stud','champagne',arm(k),(.272*s,.863+j*.019,.006),(.0045,.0051,.0051))
    # Gathered side fall tucked under a metallic buckle. The pleated
    # ends follow the secondary hip pivot.
    def hip(p):return blend('hips','chain.R',smooth(.956,.692,p[1]))
    pts=[];tones=[]
    for j in range(19):
        u=j/18
        for i in range(49):
            f=i/48
            wave=cos(14*pi*f+.72*u)
            a=1.18+(.65+.53*u)*(f-.5)+.137*u
            x=.186+.073*u+.012*wave+.009*sin(u*pi)
            z=.151+.074*u+.016*wave
            pts.append((-x*sin(a),1.003-(.319+.048*sin(f*pi)+.018*cos(5*f))*u,z*cos(a)))
            tones.append(.811+.169*wave)
    mesh('Ivory fall','scarlet',hip,pts,grid_faces(19,49,False),1,False,tones)
    for path in [pts[-49:],pts[::49],pts[48::49]]:
        cord('thread',hip,path,.002,5,1,'Braid')
    # The white band flares on the falling side. Cut vertical folds into
    # it and let them open towards the bottom edge of the waist.
    def waist(u,t):
        a=-1.98+3.42*t+.054*u
        gather=.5-.5*cos(t*30*pi)
        flare=(1-smooth(.12,.53,t))*(1-.38*u)
        r=.196+.011*flare+.005*gather
        y=.922+.127*u-.018*sin(1.87*a)+.012*flare*(2*u-1)
        return (r*sin(a),y,(r-.047+.005*flare)*cos(a))
    panel=[];lights=[]
    for j in range(11):
        for i in range(181):
            u=j/10;t=i/180
            panel.append(waist(u,t))
            lights.append(.96-(.32+.13*u)*max(0,cos(t*30*pi))**3)
    mesh('Fluted ivory waist','scarlet',torso,panel,grid_faces(11,181,False),1,False,lights)
    for line in [panel[:181],panel[-181:],panel[::181],panel[180::181]]:
        cord('thread',torso,line,.0022,5,1,'Welt')
    for j in range(3):
        path=[waist(.14+.341*j,.53+.44*i/20) for i in range(21)]
        strip('Belt pleat','scarlet',torso,path,.017,.007,lambda t:(sin(-.18+t*1.5),0,cos(-.18+t*1.5)),2,6)
    for i in range(3):
        oval('Waist clasp',['black','chrome','jewel'][i],'hips',(-.168-.005*i,.963,.092+.01*i),
             (.045-i*.012,.043-i*.012,.014),18,9,rot('Y',-.81))
    for j in range(13):
        a=j*tau/13
        oval('Pearl stud','edge','hips',(-.174+.022*cos(a),.965+.035*sin(a),.111+.023*cos(a)),
              (.0049,)*3,8,4)
    # Deeply reeded rays, separate enamel centre and beaded border.
    y=1.395
    oval('Sun backing','bronze','chest',(0,y,.151),(.027,.027,.01),24,9)
    oval('Gold bezel','champagne','chest',(0,y,.16),(.019,.019,.008),24,8)
    oval('Garnet centre','jewel','chest',(0,y,.168),(.012,.012,.008),18,8)
    gems=Batch()
    for i in range(16):
        a=tau*i/16
        r=.043 if i%2==0 else .031
        def radial(d,f,h):return (d*sin(a)+f*cos(a),y+d*cos(a)-f*sin(a),h-.4*d*cos(a))
        v=[radial(.014,-.004,.162),radial(.014,.004,.162),radial(r,0,.154),radial(.025,0,.172)]
        mesh('Sun ray','champagne','chest',v,[(0,1,3),(0,3,2),(3,1,2)],hard=True)
        gems.gem(radial(.016,0,.169),.0021)
    gems.make('Filigree','edge','chest',True)
    # Carriage coordinates, with the origin on the plinth under the figure.
    # The fork straddles the barrel behind the palm. Its top is open so the
    # microphone can be lifted without passing through a closed ring.
    base=V((.015,1.553,.187))
    axis=V((-.63,.22,-.745)).normalized()
    cross=axis.cross(V((0,1,0))).normalized()
    rise=cross.cross(axis).normalized()
    hub=base-axis*.226
    mount='lectern'
    loft('Stand foot','jet',mount,[(1.097,.054,.044),(1.1,.056,.044),(1.112,.051,.04),
          (1.122,.027,.024),(1.133,.02,.019)],.308,.557,n=24)
    neck=[(.308,1.124,.557),(.308,1.249,.557),(.282,1.351,.541),
          (.227,1.442,.463),hub+V((.011,-.042,.046)),hub-rise*.024]
    cord('black',mount,neck,.0108,12,6,'Microphone gooseneck')
    for j in range(6):
        cord('oxide',mount,arc(.308,1.16+j*.012,.557,.012,.012,n=18),.0018,5,1,'Knurl')
    oval('Hinge','chrome',mount,hub-rise*.034,(.021,.018,.02),18,10)
    for j in [-1,0,1]:
        points=[hub+j*.012*axis+.019*(cross*sin(a)-rise*cos(a))
                for a in [2.08*(i/10-1) for i in range(21)]]
        cord('chrome' if j else 'jet',mount,points,.0047 if j else .009,8,1,'Open fork')
    # Tapered short staff, socket and red faceted crystal.
    x,y,z=tuple(bones['baton'][0])
    # Side bracket joins the rim before the socket drops below the desk.
    box('Clamp shoe','jet',mount,(-.441,1.063,z),(.025,.071,.056),.005)
    cord('chrome',mount,[(-.443,1.066,z),(-.454,1.066,z),(-.454,.995,z),(-.458,.96,z)],.011,10,4,'Clamp')
    loft('Staff socket','jet',mount,[(.925,.021,.021),(.938,.027,.027),
        (.962,.026,.026),(.979,.024,.024),(.982,.024,.024),
        (.983,.017,.017),(.942,.017,.017)],x,z,n=24,cap=False)
    cord('champagne',mount,arc(x,.981,z,.024,.024,n=24),.0027,6,1,'Socket rim')
    staff='baton'
    loft('Ebon staff','black',staff,[(y+t,r,r) for t,r in [(-.227,.012),(-.219,.015),
          (-.19,.013),(-.065,.0135),(.062,.0135),(.089,.014),(.208,.012),(.257,.016),
          (.266,.023),(.291,.022)]],x,z,n=18)
    for d,r in [(-.211,.014),(-.086,.016),(-.066,.016),(.064,.016),(.083,.016),
                  (.229,.016),(.244,.017),(.263,.023),(.284,.025)]:
        cord('chrome',staff,arc(x,y+d,z,r,r,n=24),.0032,6,1,'Ferrule')
    loft('Garnet','jewel',staff,[(y+.289,.015,.015),(y+.312,.033,.033),
        (y+.342,.034,.034),(y+.362,.021,.021),(y+.368,.01,.01)],x,z,n=10,sub=0,facets=True)
    for i in range(8):
        a=i*pi/4
        pts=[(x+r*sin(a+w),y+h,z+r*cos(a+w)) for h,r,w in
             [(.249,.016,0),(.282,.026,.16),(.312,.038,.21),(.342,.037,.06),(.355,.028,0)]]
        cord('edge',staff,pts,.0033,6,3,'Claw')
        oval('Pearl stud','champagne',staff,pts[3],(.0056,)*3,9,5)
    cord('champagne',staff,arc(x,y+.31,z,.038,.038,n=32),.0028,5,1,'Ferrule')
    for j in range(22):
        a=tau*j/22
        oval('Glass scatter','edge',staff,(x+.032*sin(a),y+.353,z+.032*cos(a)),(.0036,)*3,7,4)
procession()
