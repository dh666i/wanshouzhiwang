# Cloth animal puppets for the last bow. Animal axes are +Z (snout), +Y
# (up). The head is separate so that it can nod about the base of the neck.
def costume(kind,number):
    rhino=kind=='rhino'
    bear=kind=='bear'
    dye='pewter' if rhino else 'wool' if bear else 'bronze'
    snout='graphite' if rhino else 'plaster'
    layer('prop_'+kind,'%.2d · Curtain call / '%number+kind)
    if bear:
        profile=[(.012,.055,.054),(.029,.141,.155),(.104,.155,.157),(.225,.127,.148),
            (.39,.145,.161),(.52,.178,.185),(.639,.184,.19),(.708,.152,.124)]
        for s in [-1,1]:
            loft('Fur leg',dye,'hips',profile,s*.191,n=21,warp=lambda a,y,i:(1+.04*cos(a*9),1+.027*sin(a*7),0,.84+.08*cos(a*7)))
            oval('Paw',dye,'hips',(s*.205,.114,.096),(.172,.105,.263))
            for i in range(4):
                oval('Claw','jet','hips',(s*.209+(i-1.5)*.054,.081,.337),(.021,.018,.044),7,4)
        loft('Ursine coat',dye,'hips',[(.398,.104,.139),(.544,.343,.291),(.698,.379,.311),
            (.896,.427,.364),(.992,.401,.341),(1.219,.374,.292),(1.421,.436,.241),
            (1.541,.363,.209),(1.617,.237,.213),(1.67,.186,.162)],n=34,
            warp=lambda a,y,j:(1+.022*sin(17*a+22*y),1+.035*cos(11*a+12*y),.017*cos(a*9),.87+.067*sin(17*a+y)))
        # Elbow folds are modelled along the forepaws' arc.
        for s in (-1,1):
            line=mirror(s,[(.276,1.449,.009),(.391,1.405,.064),(.424,1.213,.198),
                  (.397,1.146,.264),(.258,1.12,.364),(.143,1.12,.403)])
            cord(dye,'hips',line,lambda t:.141+.032*sin(4*t)-.077*t**6,18,5,'Sleeve')
            oval('Forepaw',dye,'hips',line[-1],(.107,.118,.114))
            for j in range(4):
                oval('Claw','jet','hips',(s*.113,1.071+j*.032,.503),(.021,.016,.031),7,4)
        oval('Tail',dye,'hips',(0,.715,-.265),(.126,.147,.118))
    else:
        # Rounded, continuous trunk with distinct withers and flank.
        shape=[(-1,.056,.081,.88),(-.925,.26,.31,.88),(-.79,.351,.405,.88),
            (-.48,.359,.385,.89),(-.22,.327,.36,.89),(.14,.322,.39,.903),
            (.42,.363,.435,.936),(.597,.321,.403,.977),(.735,.228,.314,.99),(.83,.101,.21,1.02)]
        def coord(z,w,h,y,a,d=0):
            return (sin(a)*(w+d)*(1.31 if rhino else .92),y+cos(a)*(h+d)*(1.02 if rhino else .72),z)
        vs=[];tone=[]
        for row in shape:
            for i in range(32):
                a=tau*i/32
                vs.append(coord(*row,a))
                tone.append(.93+.069*cos(a*11+row[0]*6)-.36*smooth(1,.57,vs[-1][1]))
        mesh('Puppet trunk',dye,'hips',vs,grid_faces(len(shape),32),1,False,tone)
        for s in (-1,1):
            for j in (-1,1):
                x=s*(.267 if rhino else .193)
                z=j*.592+(.063 if s*j>0 else -.027)
                r=1.41 if rhino else 1
                profile=[(.031,.058,.109),(.063,.123,.158),(.151,.103,.107),(.31,.086,.092),(.394,.103,.117),
                         (.468,.091,.099),(.557,.106,.119),(.699,.157,.146),(.856,.147,.196),(.961,.102,.164)]
                loft('Hind leg' if j<0 else 'Foreleg',dye,'hips',
                     [(y,r*w,r*d,(.069 if j<0 else .031)*cos(7*y)) for y,w,d in profile],x,z,n=18)
                oval('Foot',dye,'hips',(x,.104,z+.065),(.117*r,.111,.172*r))
                for p in range(3):
                    oval('Hoof' if rhino else 'Toe','graphite' if rhino else 'hide','hips',
                         (x+.062*r*(p-1),.058,z+.191*r),(.049*r,.058,.066*r),9,5)
                if not rhino:
                    for k in range(3):
                        y=.34+.108*k
                        cord('black','hips',[(x+.102*sin(a),y+.015*cos(a*2),z+(.069 if j<0 else .031)*cos(7*y)+.118*cos(a))
                              for a in [s*pi*i/12 for i in range(13)]],.014,6,1,'Leg stripe')
        if not rhino:
            for i in range(12):
                z=-.816+i*.126
                close=min(shape,key=lambda p:abs(p[0]-z))
                for s in [-1,1]:
                    path=[coord(z+.051*sin(k*.91+i)+.012*k,close[1],close[2],close[3],s*(k*.225-.03),.009) for k in range(10)]
                    cord('black','hips',path,lambda t:.031*(1-t**1.8)+.003,6,3,'Stripe')
            tail=[(0,.961,-.807),(.083,.91,-1.131),(.12,.527,-1.268),(.08,.28,-1.426),(-.13,.292,-1.54)]
            cord(dye,'hips',tail,.042,10,5,'Tail')
            for p in curve(tail,6)[3::3]:
                oval('Stripe','black','hips',p,(.048,.049,.049))
        else:
            for i in [2,6]:
                path=[coord(*shape[i],tau*k/31,.008) for k in range(32)]
                cord('graphite','hips',path,.013,6,2,'Hide seam')
            cord('graphite','hips',[(0,.924,-.932),(.06,.659,-1.042),(.014,.363,-1.061)],.016,6,3,'Tail')
            oval('Brush','jet','hips',(.014,.322,-1.061),(.034,.092,.034))
    layer('prop_'+kind+'Head','%.2d · Curtain call / '%(number+1)+kind+' head')
    oval('Crown',dye,'hips',(0,.022,.116),(.257,.263,.269),26,16)
    if rhino:
        oval('Nasal bridge',dye,'hips',(0,-.056,.302),(.194,.196,.263),22,14)
        oval('Muzzle','graphite','hips',(0,-.126,.498),(.204,.126,.149),22,13)
        for y,z,h,r in [(.007,.47,.317,.079),(.116,.345,.162,.061)]:
            loft('Horn','plaster','hips',[(y+t*h,r*(1-t)**1.25+.002,r*(1-t)**1.2+.002,-.084*t*t)
                 for t in [0,.21,.41,.57,.77,.95,1]],0,z,n=17)
        for s in [-1,1]:
            oval('Nostril','black','hips',(.11*s,-.09,.609),(.042,.029,.024))
            oval('Leaf ear',dye,'hips',(.142*s,.233,.059),(.064,.11,.042),rot=rot('Z',-.51*s))
    else:
        oval('Crown fur',dye,'hips',(0,.001,.066),(.264,.238,.247),23,16)
        for s in [-1,1]:
            oval('Muzzle',snout,'hips',(.061*s,-.065,.347),(.096,.086,.114))
            oval('Ear',dye,'hips',(.173*s,.208,.044),(.082,.103,.057))
            oval('Ear inset','hide','hips',(.18*s,.219,.082),(.052,.071,.033))
            if not bear:
                for j in range(4):
                    cord('black','hips',mirror(s,[(.062,.128-.041*j,.324),(.152,.138-.047*j,.301),
                        (.211,.152-.053*j,.216),(.236,.139-.065*j,.152)]),.015,6,4,'Face stripe')
        oval('Nose','jet','hips',(0,-.014,.431),(.071,.043,.045))
    for s in [-1,1]:
        x=.195 if rhino else .113
        z=.281 if rhino else .347
        oval('Glass eye','black','hips',(x*s,.054,z),(.029,.026,.026))
        oval('Eye light','plaster','hips',((x+.009)*s,.061,z+.022),(.007,.008,.006),7,5)
for i,key in enumerate(['rhino','bear','tiger']):costume(key,66+2*i)
