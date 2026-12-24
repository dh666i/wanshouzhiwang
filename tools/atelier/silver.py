# Sculpted cuirass. Front/back embossing is wrapped onto a tapered thorax.
# All geometry is an interpretation for the anonymous mannequin.
layer('cuirass','09 · Repoussé silver / eight rays')
def plate_z(x,y):
    s=smooth(1.155,1.33,y)
    r=.18+.04*s
    return (.131+.024*s-.047*smooth(1.366,1.467,y))*sqrt(max(.14,1-(x/r)**2))+.008
def surface(path,side,d=1,h=0):
    return [(side*x,y,d*(plate_z(x,y)+h) if d>0 else -(plate_z(x,y)+h-.003)) for x,y in path]
for face in (1,-1):
    v=[];values=[]
    for j in range(18):
        t=j/17
        for i in range(45):
            k=(i-22)/22
            x=k*(.171+.03*sin(pi*t)-.003*t)
            top=1.405+.05*sin(pi*abs(k))**1.4+.006*abs(k)
            y=(1-t)*(1.138+.079*abs(k)**.58)+top*t
            z=face*(plate_z(x,y)+.005*sin(9*k+t*4)**2)-.003
            v.append((x,y,z));values.append(.86+.12*cos(k*21))
    mesh('Breastplate' if face>0 else 'Cuirass back','metal','chest',v,grid_faces(18,45,False,face<0),1,False,values)
    for side in (-1,1):
        for i,path in enumerate([
          [(0,1.139),(.027,1.176),(.084,1.203),(.13,1.205),(.169,1.225)],
          [(.009,1.165),(.033,1.201),(.08,1.235),(.142,1.237),(.183,1.272)],
          [(.024,1.204),(.043,1.241),(.09,1.271),(.142,1.282),(.193,1.317)],
          [(.025,1.257),(.055,1.307),(.092,1.322),(.14,1.324),(.188,1.349)],
          [(.004,1.294),(.048,1.333),(.093,1.358),(.155,1.365),(.193,1.389)],
          [(.013,1.337),(.037,1.372),(.082,1.389),(.12,1.402),(.156,1.435)],
          [(.011,1.395),(.066,1.407),(.108,1.435),(.128,1.451)]
        ]):
            a=surface(path,side,face,.014)
            m=.021 if i in (0,5,6) else .031
            strip('Repoussé / swept leaf','metal','chest',a,lambda t:m*(.14+.82*sin(pi*t)**.73),
                  .009,(0,0,face),4,7)
            ridge=surface([(x,y-.008) for x,y in path],side,face,.021)
            cord('oxide','chest',ridge,.0027,6,4,'Recess')
            cord('edge','chest',surface([(x,y-.004) for x,y in path],side,face,.023),.0018,5,4,'Polished fillet')
            if i in [0,1,4,5]:
                cord('edge','chest',surface([(x,y+.006) for x,y in path],side,face,.022),.0014,5,4)
        for i in [0,1,2]:
            path=[(.05,1.331+i*.01),(.093,1.343+.008*i),(.128,1.343+.008*i),(.169,1.359+.009*i)]
            cord('chrome','chest',surface(path,side,face,.025),.0022,6,4)
        # lateral fastening bands
        if face<0:continue
        for a in [1.231,1.277,1.318]:
            path=mirror(side,[(.147,a,.095),(.179,a+.012,.049),(.193,a+.017,-.006),(.183,a+.02,-.06),(.147,a+.02,-.103)])
            strip('Side lames','metal','chest',path,.02,.005,(side,0,0))
            cord('oxide','chest',offset(path,x=side*.004,y=-.015),.002)
        path=mirror(side,[(.094,1.395,.132),(.106,1.442,.089),(.113,1.466,.013),(.121,1.436,-.089),(.12,1.38,-.121)])
        strip('Bridge','metal','chest',path,.036,.009,(side,1,0))
    # eight point compass jewel, raised central diamond and burnished facets
    def star(scale,z,mat):
        p=[(0,1.295,z+.042*face)]
        for i in range(16):
            a=tau*i/16
            r=[.084,.049,.077,.05,.108,.051,.077,.05,.105,.05,.077,.051,.108,.05,.077,.049][i]*scale
            x=r*sin(a);y=1.295+r*cos(a)
            p.append((x,y,z+face*((.001 if i%2 else .012)-1.99*x*x-.94*(y-1.3)**2)))
        fs=[(0,1+(i+1)%16,1+i) for i in range(16)]
        mesh('Eight ray brooch',mat,'chest',p,[q if face>0 else q[::-1] for q in fs],hard=True)
        cord('edge','chest',p[1:]+[p[1]],.00155,5,1,'Rim')
        # A closed bevel meets the relief even in profile.
        outer=p[1:]
        base=[(x,y,face*(plate_z(x,y)-.003)) for x,y,_ in outer]
        mesh('Bevel / rays','oxide','chest',outer+base,grid_faces(2,16),hard=True)
    star(1.08,.185*face,'oxide')
    star(1,.193*face,'metal')
    stones=Batch()
    for side in [-1,1]:
        for a in [1.228,1.384]:
            for i in range(18):
                x=.058+i*.0055;y=a+.35*(x-.065)+.003*cos(i*.48)
                stones.gem(surface([(x,y)],side,face,.024)[0],.0022)
    stones.make('Granulation','edge','chest',True)
# Shoulder shell rotates at an intermediate speed between sleeve and chest.
layer('silver','09b · Pauldrons and articulated silver arm')
for sign,k in [(-1,'R'),(1,'L')]:
    X=sign*.218
    bind='cap.'+k
    levels=4 if sign==1 else 3
    for j in range(levels):
        pts=[];shade=[]
        for h in range(7):
            t=h/6
            for i in range(23):
                a=-2.44+i*4.88/22
                r=(.115 if sign>0 else .099)+.003*j
                a1=.09+.307*j+.746*t
                x=X+sign*(r*sin(a1)*cos(a)-.014)
                y=1.398+r*cos(a1)*.835-.009*j
                y-=.017*t**3*(1-abs(sin(a))) if sign>0 else 0
                z=(r+.006)*sin(a)*sin(a1)
                pts.append((x,y,z));shade.append(.62+.38*t)
        mesh('Articulated pauldron '+k,'metal',bind,pts,grid_faces(7,23,False,sign<0),1,False,shade)
        cord('oxide',bind,pts[-23:],.0038,7,2,'Shadow line')
        cord('edge',bind,offset(pts[-23:],y=.003,x=.001*sign),.002,6,2)
        for a in [-5,-19]:
            oval('Pauldron rivet','chrome',bind,pts[a],(.005,)*3,10,6)
        if sign>0:
            path=pts[11::23]
            strip('Pauldron keel','edge',bind,path,lambda t:.015*(1-.85*t),.004,(.81,.59,0),3,5)
    if sign>0:
        bind='arm.L'
        path=[(.112,1.438,.056),(.147,1.473,.062),(.203,1.502,.035),(.237,1.544,-.03)]
        strip('Gorget / blade','metal','chest',path,lambda t:.047*sin(pi*t)**.45+.004,.013,(0,0,1),5,7,1)
        cord('edge','chest',offset(path,z=.009),.003)
        loft('Upper arm / mail','glove',bind,[(1.066,.049,.05),(1.169,.059,.064),(1.329,.076,.08),(1.397,.071,.071)],X)
        for i in range(4):
            y=1.102+.058*i;r=.057+.006*i
            loft('Overlapping upper plate','metal',bind,[(y,r,r+.008),(y+.014,r+.003,r+.012),
                (y+.059,r+.01,r+.014),(y+.083,r,r)],X,n=20,
                warp=lambda a,_,j:(1,1,-.014*cos(2*a)-.012*sin(a),.82+.18*cos(a)))
            cord('chrome',bind,[(x,u-.014*cos(2*a)-.012*sin(a),z)
                 for (x,u,z),a in zip(arc(X,y+.006,0,r+.003,r+.012,n=24),[tau*i/24 for i in range(25)])],.0034,5,1)
        oval('Articulated elbow liner','oxide','bend.L',(.218,1.087,0),(.057,.059,.061),18,12)
        oval('Couter','metal','bend.L',(.218,1.087,-.012),(.062,.068,.061),20,14)
        for side in [-1,1]:
            oval('Hinge','chrome','bend.L',(.218+.061*side,1.087,-.014),(.005,.019,.019),14,10)
            oval('Pin','edge','bend.L',(.218+.065*side,1.087,-.014),(.004,.009,.009))
    # Both hands have bracers; the short one clears the mic hand.
    fb='fore.'+k
    end=1.074 if sign>0 else .971
    loft('Vambrace '+k,'metal',fb,[(.798,.037,.038),(.818,.042,.045),(.886,.045,.05),
          (end-.03,.055,.056),(end,.055,.059)],X,n=24,sub=1)
    for i in range(4):
        y=.817+(end-.832)*i/3;r=.042+.005*i
        rail=[(x,y+.014*cos(a*2)+.003*sin(a),z) for (x,_,z),a in
              zip(arc(X,y,0,r,r+.004,n=28),[tau*j/28 for j in range(29)])]
        cord('oxide',fb,rail,.0036,5,2)
        cord('edge',fb,offset(rail,y=.005),.0025,6,2)
    for j in [-1,0,1]:
        path=[(X+.012*j,.803,.034-.001*abs(j)),(X+.021*j,.866,.046-.004*abs(j)),(X+.025*j,end,.054-.006*abs(j))]
        strip('Forearm spine','chrome',fb,path,lambda t:.009*(1-.63*t),.003)
    # A turned, double-thickness cuff around the padded base of the wrist.
    loft('Lined wrist edge','oxide',fb,[(.796,.035,.036),(.799,.04,.042),(.806,.041,.043),
         (.813,.042,.044),(.816,.039,.04)],X,n=28,cap=False)
    cord('edge',fb,arc(X,.8,0,.04,.042,n=36),.0019,6,1)
    for j in range(3):
        t=j/2
        oval('Bracer rivet','edge',fb,(X+sign*(.043+.011*t),.825+(end-.847)*t,0),(.0038,.004,.004),10,6)
    # The gauntlet plates use the same knuckles as the underlying mesh.
    lines=limbs[k][0]
    for digit,line in enumerate(lines):
        for m,(start,stop) in enumerate(zip(line,line[1:])):
            axis=(stop-start).normalized()
            anchor=finger_name(digit,m,k)
            if k=='L':
                mid=(start+stop)*.5
                normal=V((mid.x-.183,mid.y-.764,0)).normalized()
            else:normal=V((-.9,0,.24 if digit!=0 else -.29))
            tangent=axis.cross(normal).normalized()
            normal=tangent.cross(axis).normalized()
            r=(.0123 if digit==0 else .0113-.00048*(digit-1))*(1-.104*m)
            ridge=[];tones=[]
            for f in [.02,.10,.28,.75,.89,.94]:
                for t in range(11):
                    a=1.49*(t-5)/5
                    u=normal*cos(a)+tangent*sin(a)
                    bump=(1+.1*sin(pi*f)+.075*exp(-a*a*18)-.056*f)
                    ridge.append(start.lerp(stop,f)+u*r*bump)
                    tones.append(.74+.2*sin(pi*f)+.1*cos(a))
            mesh('Finger lame', 'metal' if m<2 else 'chrome',anchor,ridge,grid_faces(6,11,False),shading=tones)
            cord('oxide',anchor,ridge[:11],.0014,5,1,'Glove seam')
            cord('edge',anchor,ridge[-11:],.0009,5,1,'Bright rolled tip')
            cord('edge',anchor,ridge[5::11],.0008,5,1,'Lame spine')
    if k=='L':
        # Back of the cupped palm. The knuckle line slopes down to the little finger.
        for d,material in [(0,'oxide'),(.003,'metal')]:
            shell=[];shades=[]
            for i in range(10):
                u=i/9
                for j in range(17):
                    f=j/16
                    z=-.021+.071*f
                    x=.235+d-.016*u+.005*sin(pi*u)-.012*(2*f-1)**2
                    y=.806-u*(.05+.007*f)+.005*cos(2*pi*f)
                    shell.append((x,y,z))
                    shades.append(.75+.21*sin(pi*f))
            mesh('Metacarpal shell',material,'palm.L',shell,grid_faces(10,17,False),1,False,shades)
        cord('edge','palm.L',shell[-17:],.0015,6,2)
    else:
        oval('Back plate','chrome','palm.R',(-.235,.76,0),(.012,.046,.039),20,12)
    for j in range(4):
        start=V((.234,.803,.035-.014*j)) if k=='L' else V((-.241,.79,(1.5-j)*.011))
        end=lines[j+1][0]+V((sign*.012,0,0))
        strip('Metacarpal flute','edge','palm.'+k,[start,(start+end)*.5+V((.009*sign,0,0)),end],
              lambda t:.004+.003*sin(pi*t),.002,(sign,0,.1))
