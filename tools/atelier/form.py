layer('base','02 · Form / anonymous')
# A single surface from collar to crown. The chin moves with the skull
# while the nape distributes rotation over the cervical region. Each ring
# has separate heights at throat/chin, jaw angle and occiput.
def neck(p):
    chin=smooth(.049,.103,p[2])*.047
    return blend('chest','head',smooth(1.447,1.554,p[1]+chin))

# Front height, side height, back height, half-width, front and back Z.
head_rings=[
    (1.352,1.352,1.352,.175,.092,-.092),(1.403,1.403,1.403,.157,.084,-.084),
    (1.441,1.441,1.441,.102,.073,-.073),(1.463,1.464,1.464,.073,.068,-.068),
    (1.486,1.488,1.488,.057,.061,-.059),(1.497,1.502,1.505,.053,.058,-.055),
    (1.504,1.514,1.517,.051,.059,-.054),(1.508,1.524,1.53,.052,.066,-.054),
    (1.51,1.534,1.543,.054,.081,-.054),(1.512,1.542,1.553,.058,.094,-.055),
    (1.517,1.549,1.562,.061,.105,-.057),(1.526,1.555,1.57,.064,.111,-.061),
    (1.54,1.561,1.579,.066,.112,-.066),(1.558,1.57,1.585,.068,.111,-.07),
    (1.575,1.582,1.59,.07,.116,-.073),(1.595,1.598,1.6,.075,.117,-.077),
    (1.616,1.616,1.616,.078,.116,-.085),(1.64,1.64,1.64,.078,.116,-.092),
    (1.659,1.659,1.659,.079,.117,-.094),(1.682,1.682,1.682,.079,.112,-.096),
    (1.706,1.706,1.706,.076,.106,-.094),(1.729,1.729,1.729,.068,.093,-.087),
    (1.746,1.746,1.746,.054,.069,-.069),(1.757,1.757,1.757,.033,.041,-.041),
    (1.76,1.76,1.76,.005,.007,-.007)]
def form_contour(a,y,i):
    f,_,b,_,_,_=head_rings[i]
    front=max(0,cos(a))
    z=cos(a)
    edge=(f-y)*front**1.52+(b-y)*max(0,-z)**1.6
    jaw=exp(-((y-1.555)/.019)**2)
    temple=exp(-((y-1.654)/.023)**2)
    cheek=exp(-((y-1.607)/.026)**2)
    side=sin(a)**2
    tendon=exp(-((abs(sin(a))-.79+.11*cos((y-1.48)*26))/.17)**2)*exp(-((y-1.49)/.062)**2)
    taper=exp(-((y-1.545)/.029)**2)
    # Keep the mask blank. Work the planes of the underlying form at
    # the zygomatic arch, angle of the jaw, chin and sternomastoid.
    arch=exp(-((y-1.595)/.015)**2-((front-.64)/.23)**2)
    hollow=exp(-((y-1.574)/.017)**2-((front-.59)/.24)**2)
    chin=exp(-((y-1.55)/.013)**2)*front**6
    width=1+side*(.029*cheek-.047*temple)+jaw*.028-.223*taper*front**4+.042*tendon
    width+=.029*arch-.036*hollow-.027*chin
    # The jaw turns under the ear and narrows towards the blank chin.
    # A wider rear plane keeps the three-quarter view off a perfect oval.
    corner=exp(-((y-1.568)/.018)**2-((z-.04)/.47)**2)
    width+=.043*corner-.027*taper*max(0.,z)**2
    depth=1+front**2*(.024*cheek-.018*temple-.017*jaw)-.043*side+.03*tendon
    depth+=.016*arch-.021*hollow+.015*chin
    depth+=.029*chin-.014*exp(-((y-1.572)/.014)**2)*front**5
    # Round the underside of the chin, then carry the jaw to the neck
    # as a broader oblique plane. The front of the mask stays blank.
    edge+=.0035*jaw*side-.0014*chin
    edge-=.0042*exp(-((y-1.547)/.017)**2)*front**4*side*6.
    width+=.044*exp(-((y-1.543)/.017)**2)*front**3
    width-=.025*exp(-((y-1.512)/.014)**2)*side**2
    # A shallow transition from the cheek plane to the temple. The
    # oblique jaw has a broad bottom facet, not a point at the midline.
    width+=.082*exp(-((y-1.552)/.016)**2)*front**6+.024*arch
    depth+=.037*exp(-((y-1.553)/.019)**2)*side*front**2
    edge+=.0019*corner-.0027*exp(-((y-1.542)/.013)**2)*side**2
    # Two shallow muscles at the side of the neck, tapering to the
    # clavicles. Stay inside the collars below the chest binding.
    slope=smooth(1.451,1.48,y)*(1.-smooth(1.523,1.551,y))
    tendon_line=cos(a)-(.35-4.6*(y-1.495))
    cord_relief=exp(-(tendon_line/.184)**2)*slope
    width+=.042*cord_relief
    depth+=.029*cord_relief
    tone=1-.09*smooth(1.593,1.69,y)-.093*(1-z)-.097*jaw*side
    tone-=.17*exp(-((y-1.523)/.019)**2)*front**1.6+.084*hollow+.046*corner
    tone+=.055*cord_relief-.052*slope*exp(-((tendon_line-.22)/.19)**2)
    return width,depth,edge,tone
loft('Anonymous form / collar to crown','shell',neck,
     [(y,w,(f-b)*.5,(f+b)*.5) for _,y,_,w,f,b in head_rings],n=36,sub=2,warp=form_contour)
for s in [-1,1]:
    oval('Pinna','skin','head',(s*.078,1.6,.012),(.014,.031,.019),24,14,rot('Z',-.22*s),1)
    oval('Concha','ear','head',(s*.0895,1.6,.011),(.005,.022,.013))
    oval('Lobe','skin','head',(s*.083,1.576,.014),(.0078,.0095,.009),14,9,rot('Z',-.27*s),1)
    oval('Tragus','skin','head',(s*.0894,1.596,.025),(.005,.008,.0043),12,8)
    cord('skin','head',mirror(s,[(.093,1.606,.005),(.092,1.611,.01),(.092,1.613,.019),
         (.09,1.615,.021)]),.00141,6,4,'Upper crus')
    cord('skin','head',mirror(s,[(.09,1.589,.006),(.091,1.606,-.004),(.088,1.625,.008),
         (.087,1.621,.023),(.091,1.611,.023)]),.0026,6,4,'Helix')
    cord('skin','head',mirror(s,[(.091,1.581,.01),(.093,1.596,-.001),(.094,1.609,.003),
         (.092,1.617,.009),(.09,1.616,.017)]),.00185,7,4,'Anthelix')
    # The inner fork does not touch the plate. Carry the outer helix
    # round behind it to the lobe, including the shallow notch below.
    cord('skin','head',mirror(s,[(.093,1.607,.003),(.094,1.611,.007),
         (.092,1.616,.008),(.091,1.617,.006)]),.00135,6,4,'Lower crus')
    cord('skin','head',mirror(s,[(.09,1.589,.006),(.091,1.584,.009),
         (.0895,1.581,.013),(.088,1.577,.014)]),
         lambda t:.0026-.0011*t,7,4,'Tail of helix')
    oval('Antitragus','skin','head',(s*.09,1.586,.014),(.0044,.0041,.0051),12,8)
    oval('Monitor seal','ear','head',(s*.0936,1.599,.014),(.0052,.0128,.0116),16,9)
    # Custom in-ear mould. The upper edge follows the antihelix, with a
    # smaller lower lobe and a recessed enamel plate under the cable exit.
    def earpiece(r,dx):
        return mirror(s,[(.095+dx+.0011*r*cos(a),1.6+.0124*r*(sin(a)+.14*cos(2*a)),
                          .014+.0106*r*(cos(a)+.15*sin(2*a))+.002*r*sin(a))
                         for a in (tau*j/32 for j in range(32))])
    for label,mat,rings in [('In ear / mould','black',[(.74,-.006),(1.,-.003),(1.,.001),(.88,.004),(.05,.005)]),
                            ('Faceplate','graphite',[(.86,.0038),(.79,.0051),(.4,.0058),(.01,.0058)])]:
        pts=[p for r,dx in rings for p in earpiece(r,dx)]
        mesh(label,mat,'head',pts,grid_faces(len(rings),32,True,s>0),1)
    edge=earpiece(.798,.00511)
    cord('chrome','head',edge+edge[:1],.00061,6,1,'Monitor pin')
    for j in [-1,0,1]:
        y=1.599+.0025*j
        cord('blue' if j else 'chrome','head',mirror(s,[(.101,y-.001,.011),(.101,y,.013),
             (.101,y+.001,.016)]),.00059,5,2,'Monitor pin')
    # Follow the rear neck ellipse as it narrows, then blend to the
    # chest and meet the receiver lead at its actual attachment point.
    wire=mirror(s,[(.097,1.605,.021),(.096,1.616,.021),(.091,1.626,.013),
         (.084,1.628,.001),(.078,1.612,-.013),(.07,1.589,-.02),(.061,1.568,-.024),
         (.048,1.549,-.032),(.039,1.531,-.037),(.03,1.512,-.046),
         (.019,1.49,-.057),(.009,1.47,-.066)])
    cord('black',neck,wire+[(.008,1.46,-.075),(.017,1.453,-.088)],
         lambda t:.00104+.00039*smooth(.38,.06,t),7,5,'Ear monitor cable')
    cord('oxide','head',wire[:2],.00187,8,3,'Monitor pin')
    cord('metal','head',wire[:1]+[(s*.0967,1.608,.021)],.00208,9,2,'Monitor pin')
# Three layers of locks: a shadow cap, individually bent sections and fine flyaways.
layer('locks','36 · Hair / tousled')
loft('Hair / undercut','roots','head',[(1.525,.038,.043,-.047),(1.557,.061,.065,-.035),
      (1.588,.075,.083,-.024),(1.614,.084,.101,-.005),(1.649,.087,.119,.009),
      (1.687,.089,.117,.006),(1.72,.081,.109,.001),(1.753,.059,.081,-.003),
      (1.766,.028,.038,-.004),(1.77,.007,.011,0)],sub=1,n=20,
      warp=lambda a,y,i:(1,1,(.042*max(0,cos(a))+.006*sin(11*a)+.004*cos(23*a))*smooth(1.705,1.59,y),.69))
def comb_layers(v,t,phase,thin):
    # Shape groups of neighbouring guides together, then separate at
    # the ends. The common contour runs over the actual cut in head
    # space. Do not displace each triangle independently at the seam.
    x,y,z=v
    a=math.atan2(x,z-.006)
    side=sin(a)
    front=max(0.,cos(a))
    rear=max(0.,-cos(a))
    low=smooth(1.644,1.554,y)
    if low>0:
        # Taper into the nape by height, keeping the in-ear shells clear.
        fold=low*rear**2
        v.z+=fold*(.006+.0016*sin(39.*a))
        v.x*=1.-.047*fold
    # Follow the occiput. Pull back the diagonals which otherwise
    # separate from the scalp when seen from the opposite shoulder.
    # Bend whole guides before constructing the ribbon and tangent.
    if rear and section in ('sweep','crest','gust','locks','parted'):
        r=math.hypot(v.x/.113,(v.z-.005)/.141)
        band=smooth(1.56,1.665,y)*smooth(1.79,1.718,y)
        spiral=band*rear**.75*smooth(.75,.97,r)
        phase0=10*a+59*(y-1.633)+.4*sin(21*a)
        curl=spiral*(.0058*sin(phase0)+.0026*sin(phase0*1.83)+.004*sin(phase)*t*t)
        v.x+=curl*cos(a)
        v.z-=curl*side
        v.y+=spiral*(.0028*cos(phase0)-.004*t*t)
        if section in ('sweep','crest'):
            limit=1.03+.052*thin+.023*sin(phase0)
            if r>limit:
                # Compress only exposed tips and preserve their breakup.
                spread=.096*math.tanh((r-limit)/.096)
                scale=(limit+spread)/r
                v.x*=scale
                v.z=.005+(v.z-.005)*scale
                v.y-=min(.015,.051*(r-limit))*smooth(.41,.99,t)
    if section=='crest':return  # fitted to the rigid temples above
    tip=smooth(.41,.99,t)
    shell=smooth(.077,.117,sqrt(x*x+(z-.006)**2*.72+max(0,y-1.669)**2))
    lift=smooth(1.615,1.711,y)*shell
    spray=sin(9.*a+17.*y+.8*sin(5.*a))
    ridge=cos(17.*a+8.*y+.78*sin(a*6.+y*13.))
    branch=sin(43.*a+.3*phase)
    # Comb nearby ends towards the same curved guides. A small offset
    # along each guide keeps the edge from reading as evenly cut spikes.
    # Attenuate at the glasses and the IEM cable. Work before subdivision
    # of each ribbon, so UVs and the tangent frame follow the same arcs.
    fringe=front**2*shell*smooth(1.758,1.698,y)*smooth(1.603,1.65,y)
    if section=='parted':fringe*=smooth(1.637,1.674,y)
    if fringe>0:
        step=.026 if section=='gust' else .031 if section=='sweep' else .025 if section=='parted' else .023
        curl=tau*(x+.005*sin((y-1.66)*64.+1.3)+.012*(y-1.64))/step
        drift=fringe*smooth(.29,.96,t)
        v.x-=drift*step*(.087*sin(curl)+.021*sin(2.*curl+.5))
        v.y+=drift*(.0041*cos(curl)+.0034*sin(phase*1.87)-.0028*thin)
        v.z+=drift*(.0037*cos(curl)+.002*sin(phase))
    if section=='gust':
        # Broken clumps around the crown and a shorter, swept-out fringe.
        # Curl whole clumps before releasing the thin companion strands.
        edge=tip*shell*smooth(1.59,1.653,y)*(.95-.31*front**4)
        angle=.0045*lift*spray+edge*(.006*ridge+.003*branch)
        flare=(.003*lift+.012*edge)*(.51*spray+.55*ridge+.27*branch+.29)
        flare+=edge*(.007 if thin else .002)*(.52+.48*cos(phase))
        v.x+=side*flare+cos(a)*angle
        v.z+=cos(a)*flare-side*angle
        v.y+=lift*(.0045*spray+.0046*ridge+.0022*branch)
        v.y+=edge*(.009*spray+.005*branch+.003*side+.004*thin)
    elif section=='parted':
        # Offset the break and comb the longer side across the forehead.
        # Stay clear of the glasses even at full secondary deflection.
        fringe=smooth(.041,.115,z)*smooth(1.605,1.678,y)
        pivot=-.014+.013*(1.-front)
        offset=(x-pivot)/.024
        zone=exp(-offset*offset)
        # Open the lower fringe only. Spreading the guides down to the
        # cap exposes the inner support and stretches threads across it.
        opening=fringe*zone*smooth(1.759,1.678,y)
        v.x+=fringe*.003+opening*.009*math.tanh(offset*2.1)
        v.y+=opening*(.006+.007*tip)+.004*lift*spray
        v.z+=opening*.005*tip
        v.y-=.004*lift*exp(-((x-pivot)/.013)**2)
        wave=lift*(.0038*spray+.0031*ridge+.0017*branch)+tip*shell*(.002+.005*thin)
        # Lift grouped ends away from a quieter, darker undercut. The
        # loose upper cut turns under at the ear, not at a single height.
        tuft=tip*shell*(1-front**2)*smooth(1.59,1.668,y)
        wave+=tuft*(.0049*sin(12*a+.43*side+51.*y)+.0031*sin(phase))
        v.y+=tuft*(.007*sin(14*a+4*side)+.0032*cos(phase*3.17))
        v.x+=side*wave
        v.z+=cos(a)*wave
    else:
        # The swept cut and cropped cut share only their last few mm.
        wave=lift*(.0025*spray+.0018*ridge)+tip*shell*(.0016+.003*thin)*branch
        v.x+=side*wave
        v.y+=lift*(.0023*spray+.0013*branch)
        v.z+=cos(a)*wave

def comb_curve(p):
    # The high-frequency scalp field is sampled before making ribbons.
    # Relax only sharp turns, weighted by chord length. Equal weighting
    # can push a short final segment back through the previous bend.
    for _ in range(2):
        rows=[p[0]]
        for a,b,c in zip(p,p[1:],p[2:]):
            x=b-a
            y=c-b
            l,r=x.length,y.length
            cosine=x.dot(y)/max(1e-10,l*r)
            target=a.lerp(c,l/max(1e-6,l+r))
            pull=.49*smooth(.978,.55,cosine)
            rows.append(b.lerp(target,pull))
        p=rows+[p[-1]]
    # Redistribute part of the excess length between neighbours. Clusters
    # of almost coincident rows can reverse one side of a wide curl when
    # the tip narrows. Work on the guide before transporting its section,
    # preserving both end points and the volume of the crown.
    lengths=[0.]
    for a,b in zip(p,p[1:]):
        lengths.append(lengths[-1]+(b-a).length)
    arc=lengths[-1]/(len(p)-1)
    if arc>.0001:
        rows=[p[0]]
        i=1
        for j in range(1,len(p)-1):
            at=.45*lengths[j]+.55*j*arc
            while i<len(p)-1 and lengths[i]<at:i+=1
            rows.append(p[i-1].lerp(p[i],(at-lengths[i-1])/max(.000001,lengths[i]-lengths[i-1])))
        p=rows+[p[-1]]
    # Only add samples where the silhouette can expose a chord. Retain
    # the original guide parameter for taper, occlusion and wind.
    intervals=len(p)-1
    steps=[]
    for j in range(intervals+1):
        i=max(0,j-1)
        k=min(intervals,j+1)
        left=p[j]-p[i]
        right=p[k]-p[j]
        if j==0 or j==intervals:steps.append((p[k]-p[i],False));continue
        l,r=left.length,right.length
        turn=left.dot(right)/max(1.e-10,l*r)
        direction=(left.normalized()+right.normalized()).normalized()
        steps.append((direction*min(.5*(l+r),1.36*min(l,r)),turn<.927))
    out=[];param=[]
    for j in range(intervals):
        a,b=p[j:j+2]
        out.append(a)
        param.append(j/intervals)
        first,near=steps[j]
        last,far=steps[j+1]
        if (near or far) and (b-a).length>.007:
            # The midpoint of the cubic with a bounded handle.
            limit=.98*(b-a).length
            offset=(first.normalized()*min(first.length,limit)-last.normalized()*min(last.length,limit))*.125
            out.append((a+b)*.5+offset)
            param.append((j+.5)/intervals)
    return out+[p[-1]],param+[1.]

def comb_edges(pts,segments):
    # Ease each physical fibre through a tight bend, not just the centre.
    # Adjacent rows receive the same weight so the transverse UV never
    # turns inside-out. Limit the length of individual tangents at folds.
    rows=len(pts)//segments
    for repeat in range(6):
        out=pts[:]
        for j in range(1,rows-1):
            k=j*segments
            turn=1.
            for i in (k,k+segments//2,k+segments-1):
                a=pts[i]-pts[i-segments]
                b=pts[i+segments]-pts[i]
                turn=min(turn,a.dot(b)/max(1.e-10,a.length*b.length))
            smoothness=smooth(.985,.805,turn) if repeat<3 else smooth(.911,.732,turn)
            if smoothness<.001:continue
            # Weight by the distance along the middle rail. A mid-point
            # inserted on a corner should not migrate down a long chord.
            m=k+segments//2
            left=(pts[m]-pts[m-segments]).length
            right=(pts[m+segments]-pts[m]).length
            split=.28+.44*left/max(.00001,left+right)
            pull=max(.49,.61-.05*repeat)*smoothness
            for i in range(k,k+segments):
                aim=pts[i-segments].lerp(pts[i+segments],split)
                out[i]=pts[i].lerp(aim,pull)
        pts=out
    return pts

flyaway_groups={}
def tip_fibres(pts,segments,param,phase,shade):
    # Split a thin strand off each edge of the finished comb. Deriving
    # the root from the actual curled surface keeps the join in contact.
    # Just two vertices per row. The player widens the pixel filter and
    # blends the exact projected coverage, even on a very narrow tip.
    if section not in flyaway_groups:
        target=Batch()
        target.flow=[]
        target.axis=[]
        flyaway_groups[section]=target
    batch=flyaway_groups[section]
    for side in [-1,1]:
        seed=phase*1.77+side*2.14
        start=.34+.17*(.5+.5*cos(seed))
        length=.005+.006*sin(seed*2.16)
        lean=.0015+.0021*(.5+.5*sin(seed*1.3))
        spread=.0023+.0039*(.5+.5*cos(seed*1.73))
        scale=.00016+.00021*(.5+.5*cos(seed*3.61))
        step=0
        centres=[];widths=[]
        for j in range(10):
            t=j/9
            u=start+t*(1.-start)
            while step<len(param)-2 and u>param[step+1]:step+=1
            f=(u-param[step])/(param[step+1]-param[step])
            a=step*segments
            def row(i):return pts[a+i].lerp(pts[a+segments+i],f)
            left,right=row(0),row(segments-1)
            rail=(right-left).normalized()
            if j and (t>.82 or widths[-1].dot(rail)<.7):rail=widths[-1]
            widths.append(rail)
            root=(left+right)*.5+(right-left)*side*(.25+.225*smooth(0.,.63,t))
            normal=(root-V((0.,1.659,.007))).normalized()
            release=smooth(.12,.99,t)
            drift=spread*(.45+.55*t)+.0013*sin(seed+4.8*t)
            root+=normal*(lean*release-.0009*(1.-release))
            root+=side*rail*release*drift
            if j==9:root+=(centres[-1]-centres[-2]).normalized()*length
            centres.append(root)
        centres=comb_edges(centres,1)
        vertices=[];tones=[]
        for j,(centre,rail) in enumerate(zip(centres,widths)):
            t=j/9
            width=scale*(.32+.68*smooth(0.,.31,t))*(1.-.8*smooth(.44,1.,t))
            axis=(centres[min(j+1,9)]-centres[max(0,j-1)]).normalized()
            for k in (-1,1):
                p=centre+k*rail*width
                if section=='crest':
                    press_temple(p)
                    depth=p.z+.275*abs(p.x)+.435*(p.y-1.75)
                    p.z-=max(0.,depth-.122)*smooth(1.688,1.716,p.y)*smooth(1.815,1.786,p.y)
                if section=='parted':clear_rose(p)
                vertices.append(p)
                tones.append(shade*(.72+.28*smooth(0.,.53,t)))
                batch.axis.extend(world(axis))
                batch.flow.extend(((k+1)*.5,start+t*(1.-start)))
        batch.add(vertices,grid_faces(10,2,False),tones)

def finish_combs():
    global section
    for section,batch in flyaway_groups.items():
        batch.make('Split ends','filament','head' if section=='crest' else fringe)

def hair_lock(batch,path,width,amp,normal,shade,steps=3,segments=5):
    groom=section in grooms
    cast=section in cast_grooms
    comb=groom or cast
    # Sample long arcs more closely. Loosen kinks with a short smoothing
    # kernel while preserving the attachment and the exact cut length.
    if groom and any((V(a)-V(b)).length>.051 for a,b in zip(path,path[1:])):
        steps+=1
    p=curve(path,steps);pts=[];tones=[]
    if comb and not hasattr(batch,'flow'):
        batch.flow=[]
        batch.axis=[]
    if groom:
        # Start inside the cut, rather than leaving a row of square
        # section ends visible at the part when the mannequin bows.
        # Use guide-local seeds so LOD and the other garments never
        # depend on how many extra fibres were combed.
        tip=p[-1]
        phase=tip.x*229+tip.z*141+tip.y*83+shade*5
        bend=sin(phase)+.41*cos(phase*.73)
        root=(p[0]-V((0,1.648,.009))).normalized()
        for j,v in enumerate(p):
            t=j/(len(p)-1)
            v-=root*((.008+width*.6)*(1.-smooth(0,.32,t)))
            # Curl as a small group, then release individual ends.
            normal_out=(v-V((0,1.646,.008))).normalized()
            path_right=V((normal_out.z,0,-normal_out.x))
            t1=smooth(.47,1,t)
            f=(.0028 if section=='gust' else .00185)
            v+=path_right*(f*sin(9*t+phase)*sin(pi*t)+.0038*bend*t1*t1)
            v+=normal_out*(.0026*cos(phase+12*t)*sin(pi*t)+t1*.0025*bend)
            v.y+=t1*(.0032*sin(phase*1.46)+.0018*cos(phase+7*t))
            comb_layers(v,t,phase,width<.00165)
            if section=='gust':
                # Let the broad crossing sections support the contour
                # underneath the lifted crown, not cut across its part.
                cover=smooth(.005,.012,width)*smooth(1.744,1.783,v.y)
                v.y-=cover*(.0065+.0018*sin(phase))
        for _ in range(2):
            p=[p[0]]+[v*.56+(p[i-1]+p[i+1])*.22 for i,v in enumerate(p[1:-1],1)]+[p[-1]]
        p,guide_t=comb_curve(p)
    prev=None
    axes=[]
    for j,v in enumerate(p):
        t=guide_t[j] if groom else j/(len(p)-1)
        tangent=(p[min(j+1,len(p)-1)]-p[max(0,j-1)]).normalized()
        if comb:
            # A continuous fibre tangent. An individual triangle is too
            # coarse as a reference for longitudinal specular highlights.
            arc=(p[min(j+2,len(p)-1)]-p[max(0,j-2)]).normalized()
            direction=tangent.lerp(arc,.38).normalized()
            axes.append(direction)
        axis=V(normal).lerp(V((0,1,0)),.72*(1-t)**2)
        u=tangent.cross(axis).normalized()
        if comb:
            # Transport the width direction along each guide. Prevent
            # flipped normals when a curl passes the vertical.
            if prev is not None:
                if prev.dot(u)<0:u=-u
                across=prev-tangent*tangent.dot(prev)
                if across.length>.02:
                    # Parallel transport through the crown. When the
                    # tangent points into the scalp, avoid a sudden roll.
                    pull=.48
                    if groom:pull=.69+.31*smooth(.58,.17,tangent.cross(axis).length)
                    u=u.lerp(across.normalized(),pull).normalized()
            prev=u.copy()
        nz=u.cross(tangent)
        w=width*(.36+.86*sin(pi*t)**.69)*(1-t**2.6)+.00008
        if groom:
            w*=(.89+.19*t+.084*sin(tau*t+shade*31))*(.055+.945*smooth(0,.23,t))
            if 0<j<len(p)-1:
                # Keep the inner edge within the local radius of the
                # bend. A wider strip develops a cusp on the short side.
                a=v-p[j-1];b=p[j+1]-v
                bend=b.normalized()-a.normalized()
                rate=2*(abs(bend.dot(u))+.23*abs(bend.dot(nz)))/max(.00001,a.length+b.length)
                w/=sqrt(1.+(1.26*w*rate)**2)
            # Fan individual clumps at different heights, then taper
            # the final bend. Keep enough width for the far silhouette.
            flick=.5+.5*cos(phase*1.63)
            w*=1-(.53+.18*flick)*smooth(.53+.16*flick,.99,t)
            w*=1-.14*smooth(.72,.91,t)
            if section=='gust':
                w*=1-.31*smooth(.005,.012,width)*smooth(1.73,1.773,v.y)
        elif cast:
            w*=(.21+.79*smooth(0,.18,t))*(1-.32*smooth(.57,1,t))
        for i in range(segments):
            k=i/(segments-1)*2-1
            ridge=1-k*k
            if groom:
                ridge*=1.+.26*sin(4*k+phase+t*5)+.16*cos(7*k-t*4+phase)
            strand=v+u*(k*w)+nz*ridge*amp*(w/width)
            if groom and width>.0038:
                # Stagger the outer fibres along the guide. A ribbon
                # cut square to the centreline catches a transverse bar
                # of light every time a bow exposes the part.
                loosen=smooth(.06,.42,t)*(1-smooth(.82,1.,t))
                strand+=tangent*(w*loosen*(.29*k*sin(phase)+.14*cos(phase+3.8*k+4*t)))
            pts.append(strand)
            # Narrow edges transmit more light than the underside of a
            # broad clump. A dark edge at the tip looks like black ink.
            edge=.32-(.19*smooth(.56,.94,t) if groom else 0.)
            tones.append((.5+.5*smooth(0,.55,t))*(1-edge*k*k)*shade)
            if comb:batch.flow.extend(((k+1)*.5,t))
    if groom:
        pts=comb_edges(pts,segments)
        if width>.0055 and max(v.y for v in p)>1.67:
            tip_fibres(pts,segments,guide_t,phase,shade)
        if section=='crest':
            for v in pts:press_temple(v)
    if comb:
        # Match a fibre's actual direction along a curved, tapered surface
        # to the central guide. Even a wide lock can now carry several
        # subtly different highlight arcs without extra vertices.
        for j,axis in enumerate(axes):
            lo=max(j-1,0)*segments
            hi=min(j+1,len(axes)-1)*segments
            mix=.54 if width>.0038 else .18
            for i in range(segments):
                along=(pts[hi+i]-pts[lo+i]).normalized()
                # At a tightly folded root the outer rail may turn back.
                pull=mix*smooth(.34,.84,axis.dot(along))
                batch.axis.extend(world(axis.lerp(along,pull).normalized()))
    batch.add(pts,grid_faces(len(p),segments,False),tones)
main=Batch();wisps=Batch()
for row in range(3):
    for i in range(40):
        a=tau*i/40+rng.uniform(-.045,.045)+row*.06
        front=max(0,cos(a));side=abs(sin(a))
        end=2.69-.56*side-.88*front**2.1-.171*row+rng.uniform(-.15,.13)
        start=.15*row+rng.uniform(-.45,.07)
        sweep=.51*sin(1.85*a+.88)+rng.uniform(-.16,.16)
        wind=rng.uniform(-.012,.012)
        m=rng.uniform(0,.011)+row*.004
        wave=rng.random()*6.28
        normal=(sin(a),.08,cos(a))
        def lock_path(splay,extra,lift):
            path=[]
            for j in range(7):
                t=j/6
                b=start+t*(end-start+extra)
                c=a+(1-t)*sweep+.085*sin(t*8.7+wave)+splay*(.55+.45*sin(t*4))
                h=m+(.014+lift)*sin(pi*t)**.65+.006*sin(t*11+wave)+lift*t**2
                h+=smooth(.67,1,t)*(.003+.016*sin(wave)**2)*(.33+.67*side)
                tip=smooth(.64,1,t)
                x=(.089+h)*sin(b)*sin(c)+.017*(1-t)**2+wind*tip
                y=1.652+(.119+h)*cos(b)+.005*sin(a*4+5*t)+lift*(1-t)
                z=.008+(.12+h)*sin(b)*cos(c)-.013*(1-t)**2
                if front>.48 and t>.61:
                    z=max(z,.116*front+.008+.005*row-.028*(1-t)**2)
                if t>.68 and front<.35:
                    z-=.021*tip*(1-front)
                path.append((x,y,z))
            return path
        hair_lock(main,lock_path(0,0,0),rng.uniform(.011,.019),.0049,normal,rng.uniform(.81,1.06),3,7)
        for k in range(2):
            hair_lock(wisps,lock_path(rng.uniform(-.105,.105),rng.uniform(-.095,.192),rng.uniform(.002,.006)),
                      rng.uniform(.0012,.0031),.00043,normal,rng.uniform(.73,1.02),3,4)
for i in range(34):
    a=i*tau/34
    def knot(r,h,b):return (.015+r*sin(a+b),h,r*cos(a+b))
    p=[knot(.034,1.745,-.7),knot(.023,1.777,-.27),knot(rng.uniform(.032,.062),rng.uniform(1.776,1.797),-.1),
       knot(.081,1.758,0),knot(.105,rng.uniform(1.695,1.75),.11)]
    hair_lock(wisps,p,rng.uniform(.0013,.0032),.00062,(sin(a),.38,cos(a)),rng.uniform(.83,1.15),3,3)
# Break up the rim of the undercut with a separate fringe and lifted tips.
tips=Batch()
for j in range(89):
    a=tau*j/89+rng.uniform(-.04,.04)
    n=(sin(a),0,cos(a))
    end=1.628-.069*max(0,-cos(a))-.026*abs(sin(a))+rng.uniform(-.02,.022)
    lift=rng.uniform(-.01,.014);flare=rng.uniform(.003,.021)
    wave=rng.uniform(-.18,.18)
    path=[]
    for k,(r,y) in enumerate([(.05,1.736),(.088,1.719),(.10,1.693),(.104,1.661),(.097,end+.018),(.098+flare,end)]):
        b=a+wave*sin(k*1.27)+.032*k
        h=y+lift*sin(k*2.15)
        path.append((r*sin(b),h,.005+(r+.032)*cos(b)))
    hair_lock(tips,path,rng.uniform(.0019,.0054),.00097,n,rng.uniform(.68,1),3,4)
def fringe(p):
    x,y,z=p
    return blend('head','fringe',smooth(1.735,1.602,y)*(.32+.68*smooth(-.04,.115,z)))

def feather_nape(short=False):
    # Follow the occipital curve toward the neck, leaving a notch around
    # each monitor. The tapered ends sit below the base cap in profile.
    comb=random.Random(1703 if short else 6547)
    mass=Batch(); ends=Batch()
    for side in [-1,1]:
        for i in range(38):
            t=(i+comb.uniform(-.31,.31))/37
            a=.06+1.36*t
            over=sin(a);back=cos(a)
            # Loosen as the hair approaches the earlobe, then taper in.
            h=comb.uniform(-.007,.007)+.008*short+.0045*sin(19.*t+.63*side)
            curl=comb.uniform(-.012,.013)
            yend=1.512+.042*over**2+.038*smooth(.85,1.,over)+h
            guide=[]
            for k,(y,r,d) in enumerate([(1.685,.079,.109),(1.639,.086,.118),
                    (1.599,.078,.109),(1.567,.071,.102),(1.535,.061,.088),(1.512,.049,.071)]):
                u=k/5
                th=a+.078*sin(5.*u+14*t)+.053*(1-u)+.052*sin(7.*u+side+4*t)
                w=smooth(.13,.98,u)
                # Neck is narrower than the skull. Cover the bend in
                # staggered lengths, avoiding the IEM loop at the temple.
                x=(r+.007*sin(pi*u)+w*curl)*sin(th)
                z=-d*cos(th)-.006-.009*over+.003*sin(t*27.+u*7.)
                # Wrap the lower side locks around the short cut behind
                # the ear instead of leaving a visible cap-shaped patch.
                x+=.010*over*smooth(.08,.51,u)*(1-smooth(.68,1.,u))
                guide.append((side*x,y+w*(yend-1.512),z))
            n=(side*over,.025,-back)
            shade=comb.uniform(.59,.92)
            hair_lock(mass,guide,comb.uniform(.005,.009),.0021,n,shade,2,5)
            for j in [-1,1]:
                fly=comb.uniform(-.012,.006)
                p=[]
                for k,v in enumerate(guide):
                    u=k/5
                    sep=.0036*j+.0017*sin(8*u+i)
                    p.append((v[0]+side*(sep*back+.0037*over),v[1]+fly*u*u,
                              v[2]+sep*over-.004*back-.002*sin(u*4.+t)))
                hair_lock(ends,p,comb.uniform(.00054,.00126),.00031,n,shade,2,3)
        for i in range(11):
            t=i/10
            z=-.064+.042*t
            end=1.547+.054*t+comb.uniform(-.01,.009)
            p=mirror(side,[(.072,1.664,z+.011),(.085,1.625,z+.005),
                   (.079+.009*t,1.596+.014*t,z),
                   (.074+.006*t,end+.018,z-.004),(.058+.019*t,end,z-.006)])
            hair_lock(mass,p,.0061,.00143,(side,.01,-.61),comb.uniform(.51,.81),3,4)
        for i in range(15):
            t=i/14
            z=.026+.041*t
            y=1.588+.027*t+comb.uniform(-.005,.01)
            p=mirror(side,[(.081,1.689,z),(.09,1.651,z+.004),(.084,1.629,z+.005),
                         (.086-.009*t,y+.019,z+.009),(.08-.006*t,y,z+.004)])
            hair_lock(mass,p,.0043,.0012,(side,0,t*.55),comb.uniform(.6,.92),3,4)
    mass.make('Graduated nape','hair',fringe)
    ends.make('Nape fibres','filament',fringe)

feather_nape()
# A shorter broken fringe sits between the cap and the longer waves.
# It follows the forehead around both temples, thinning above the IEM.
roots=random.Random(6632)
for side in (-1,1):
    for i in range(35):
        f=(i+roots.uniform(-.36,.36))/34
        a=1.29*f+.019
        sweep=.054*sin(7.*f)+roots.uniform(-.04,.053)
        end=1.629+.012*cos(11*f+side*.73)+roots.uniform(-.006,.007)
        d=roots.uniform(.0005,.0056)
        n=(side*sin(a),.13,cos(a))
        path=[]
        for j,(r,y,z) in enumerate([(.049,1.727,.074),(.071,1.708,.107),(.087,1.687,.119),
                              (.091,1.66,.124),(.087,end+.013,.123),(.084,end,.119)]):
            t=j/5
            h=a+sweep*t+.043*sin(t*6.+a*8.)
            path.append((side*(r+d)*sin(h),y+.0031*sin(5.7*t+a*11.),.009+(z+d)*cos(h)))
        hair_lock(main,path,roots.uniform(.0032,.0067),.00149,n,roots.uniform(.48,.79),3,4)
# Cross over the crown with finer, offset combs.
for i in range(32):
    d=i/31
    a=tau*d
    path=[(.008,1.749,-.021),(.018*sin(a+.8),1.783,.026*cos(a+.8)),
          (.052*sin(a+.32),1.78+.008*cos(a*5),.058*cos(a+.32)),
          (.083*sin(a),1.746,.099*cos(a)),(.093*sin(a-.12),1.702,.123*cos(a-.12))]
    hair_lock(main,path,.012,.003,(sin(a),.19,cos(a)),.74+.12*cos(i),3,6)
    hair_lock(wisps,offset(path,y=.007),.001,.00037,(sin(a),.19,cos(a)),.83,3,3)
main.make('Feathered layers','hair',fringe)
wisps.make('Tapered filaments','filament',fringe)
tips.make('Feathered tips','hair',fringe)
# Subdivide the arm once before splitting it at a hidden cuff. All boundary
# points retain the same normals and skin weights in both costumes.
def arm_skin(k):
    lines,points,influences,tones,faces=limbs[k]
    layer('base','02 · Form / anonymous')
    source=mesh('HM08 / fitting '+k,'skin',influences,points,faces,1,False,tones)
    # Finish subdivision as one surface; both halves share identical boundary
    # positions, normals and weights even in the fitted Blender studio.
    bpy.context.view_layer.update()
    evaluated=source.evaluated_get(bpy.context.evaluated_depsgraph_get())
    g=evaluated.data
    names=[group.name for group in source.vertex_groups]
    shade=g.attributes['shade']
    pieces.pop()
    for key in ['base','knit']:
        layer(key,'04 · Sleeveless knit')
        raw=[list(f.vertices) for f in g.polygons if (f.center.z<.873)==(key=='base')]
        used=sorted({i for face in raw for i in face})
        remap={i:j for j,i in enumerate(used)}
        vertices=[g.vertices[i] for i in used]
        weights=[{names[a.group]:a.weight for a in v.groups if a.weight>.00001} for v in vertices]
        title='Hand' if key=='base' else 'Upper limb'
        ob=mesh('HM08 / '+title+' '+k,'skin',weights,[game(v.co) for v in vertices],
              [[remap[i] for i in face] for face in raw],shading=[shade.data[i].value for i in used])
        normals=[tuple(v.normal) for v in vertices]
        ob.data.normals_split_custom_set_from_vertices(normals)
        attr=ob.data.attributes.new('rest_normal',type='FLOAT_VECTOR',domain='POINT')
        attr.data.foreach_set('vector',[n for row in normals for n in row])
    bpy.data.objects.remove(source,do_unlink=True)
for k in ['L','R']:arm_skin(k)
layer('base','02 · Form / anonymous')
# Capsule, milled ferrule, wire lattice, status light and recessed tail.
hx=.183;hy=.827;hz=.046
def barrel(role,y,r,h):
    loft('Mic trim',role,'mic',[(hy+y-h*.5,r,r),(hy+y+h*.5,r,r)],hx,hz,n=32,sub=0)
loft('Wireless mic / taper','ivory','mic',[(hy+a,r,r) for a,r in [
    (-.153,.0135),(-.15,.014),(-.129,.0143),(-.046,.0156),(.043,.017),(.065,.018),(.073,.02)]],hx,hz,28,1)
for y,r,h,m in [(-.15,.0148,.009,'black'),(-.144,.0149,.002,'chrome'),(-.117,.015,.002,'chrome'),
                 (.067,.0205,.012,'metal'),(.078,.023,.005,'ivory'),(.108,.0286,.004,'edge')]:barrel(m,y,r,h)
oval('Transmitter light','blue','mic',(hx+.015,hy-.087,hz+.003),(.0016,.004,.002))
oval('Capsule foam','foam','mic',(hx,hy+.105,hz),(.026,.031,.026),28,16)
grille=Batch()
for k in [-1,1]:
    for j in range(24):
        a=j*pi/12
        path=[]
        for i in range(14):
            b=-1.17+2.66*i/13
            path.append((hx+.027*cos(b)*sin(a+k*b*.99),hy+.105+.032*sin(b),hz+.027*cos(b)*cos(a+k*b*.99)))
        grille.strand(path,.00068,4,1)
grille.make('Interwoven mic grille','edge','mic')
