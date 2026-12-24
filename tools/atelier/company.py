# Rigid parts, authored once, instanced across the Luocheng ensemble.
# Local pivots are at the sole, wrist, and centre of the hat respectively.
layer('prop_boot','25 · Ensemble / boots')
loft('Cloth boot','satin','hips',[(.001,.055,.118,.055),(.004,.062,.13,.056),
    (.024,.063,.134,.057),(.04,.061,.132,.058),(.061,.062,.125,.054),(.08,.06,.101,.031),
    (.111,.06,.076,.002),(.152,.069,.076,-.003),(.17,.078,.077,-.003),(.184,.077,.078,-.005)],
    n=16,warp=lambda a,y,i:(1+.126*cos(a),1,.006*cos(a)*exp(-((y-.063)/.027)**2),.9))
cord('oxide','hips',arc(0,.025,.057,.064,.134,n=24),.003,4,1)
cord('inlay','hips',arc(0,.163,-.004,.075,.079,n=20),.004,4,1)
for side in [-1,1]:
    layer('prop_hand_'+('L' if side>0 else 'R'),'26 · Ensemble / glove '+str(side))
    oval('Glove / palm','leather','hips',(side*.009,-.019,0),(.031,.054,.041),12,8)
    oval('Glove / thumb','leather','hips',(-side*.016,-.03,.026),(.019,.037,.021),10,7,rot('Z',-.47*side))
    for j in range(4):
        z=.028-.019*j
        cord('leather','hips',mirror(side,[(.026,-.035,z),(.025,-.063,z),(.002,-.079,z),
             (-.022,-.074,z),(-.03,-.058,z)]),lambda t:.0114*(1-.2*t),7,2,'Gloved fingers')
    for i in [-1,1]:
        cord('oxide','hips',mirror(side,[(.029,.008,i*.012),(.041,-.018,i*.011),(.038,-.047,i*.011)]),.0017,4,2)
layer('prop_hat','27 · Ensemble / bamboo hat')
profile=[(-.081,.342),(-.076,.352),(-.069,.326),(-.032,.237),(.025,.145),
         (.068,.083),(.083,.057),(.088,.049),(.089,.005)]
loft('Lacquered bamboo','leather','hips',[(y,r,r) for y,r in profile],n=64,sub=0,
    warp=lambda a,y,i:(1,1,.0014*cos(a*32),.86+.094*cos(a*32)))
for i in range(32):
    a=tau*i/32
    cord('satin','hips',[(r*sin(a),y+.001,r*cos(a)) for y,r in profile[1:-1]],.0019,4,1)
for i in [2,3,4,5,6]:
    y,r=profile[i]
    cord('inlay' if i==6 else 'satin','hips',arc(0,y+.001,0,r,r,n=48),.0024,4,1)
loft('Finial','trim','hips',[(.085,.037,.037),(.103,.023,.023),(.104,.009,.009)],sub=0,n=14)
# Two different low chignons for the parasol and straw-hat ensembles.
# The smaller knot has clearance for the inside of the hat at rest.
def ensemble_head(compact):
    layer('prop_courtHead' if compact else 'prop_silkHead','27b · Ensemble / coiffure')
    style='court' if compact else 'silk'
    cast_head(style)
    cast_sweep(style,cast_scalp(style))
    cy=.049 if compact else .089
    r=.043 if compact else .06
    for i in range(9):
        a=i*tau/9
        oval('Twist','jet' if i%2 else 'black','hips',
             (r*.61*sin(a),cy+r*.55*cos(a),-.112),(.44*r,.5*r,.81*r),10,6,rot('Z',-a+.56))
    oval('Under bun','black','hips',(0,cy,-.105),(r*.84,r*.86,r*.91),12,7)
    for i in [0,1]:
        path=[(r*.91*sin(j*pi/16),cy+r*.92*cos(j*pi/16),-.086-.011*i) for j in range(33)]
        cord('scarlet' if compact else 'gold','hips',path,.0028,5,1,'Coil')
    if not compact:
        cord('gold','hips',[(-.108,cy+.024,-.109),(.101,cy-.031,-.094)],.0026,6,1,'Hair pin')
        for k in range(3):
            oval('Hair pin pearl','ivory','hips',(-.106,cy+.013*k,-.105),(.007,)*3,9,5)
ensemble_head(True)
ensemble_head(False)
layer('prop_flight','28 · Aerial / hair and headdress')
cast_head('aerial')
cast_sweep('aerial',cast_scalp('aerial'))
# Two combs follow the part. A small enamel lotus catches the key light
# even when the headdress is seen edge-on against the red screens.
for side in [-1,1]:
    points=mirror(side,[(.002,.087,.106),(.036,.084,.099),(.074,.067,.069),(.088,.054,.016),(.076,.095,-.063)])
    cord('champagne','hips',points,.0031,7,4,'Brow comb')
    for j,p in enumerate(curve(points,4)[1:-1]):
        oval('Bloom detail','gold' if j%2 else 'ivory','hips',p,(.0047,.0052,.0049),8,5)
    for j in range(6):
        a=j*tau/6
        oval('Bloom detail','jewel' if j%2 else 'gold','hips',
             (side*.08,.089+.018*cos(a),.067+.018*sin(a)),(.007,.015,.006),9,6,rot('X',a))
for j in range(5):
    a=(j-2)*.51
    oval('Lotus','gold' if j%2 else 'champagne','hips',
         (.029*sin(a),.093+.029*cos(a),.103),(.008,.02,.005),10,6,rot('Z',-a))
oval('Lotus centre','jewel','hips',(0,.094,.11),(.011,.013,.009),12,7)
for i in range(21):
    a=i*tau/21
    cord('jet','hips',[(r*sin(a+k*.27),y,z+r*cos(a+k*.27)) for k,(r,y,z) in enumerate([
        (.049,.097,-.029),(.069,.148,-.057),(.065,.191,-.06),(.039,.23,-.061),(.003,.243,-.055)])],
        .0059,5,2,'Loop pin')
oval('Bun','satin','hips',(0,.165,-.057),(.064,.078,.062),20,13)
cord('gold','hips',arc(0,.125,-.049,.062,.068,n=24),.005,6,1)
for s in [-1,1]:
    for j in range(4):
        path=mirror(s,[(.022,.131,-.054),(.06,.147+j*.004,-.046),(.12-.012*j,.17+j*.018,-.029)])
        cord('gold','hips',path,.0024,6,3)
        oval('Pearl','ivory','hips',path[-1],(.008,)*3,8,5)
    cord('gold','hips',mirror(s,[(.084,.02,0),(.092,-.04,-.012),(.097,-.125,-.025)]),.0018,5,2)
    oval('Pearl drop','gold','hips',(s*.097,-.132,-.025),(.005,.016,.005))
