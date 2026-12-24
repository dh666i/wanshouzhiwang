"""Retarget the CC0 MakeHuman HM08 arm to the concert costume and its props.
The source left limb is mirrored after fitting. Axes in the shared rest frame:
+Z to the thumb, -Y down the palm, -X into the left palm.
"""
import json
from math import sin,cos,pi,hypot
from mathutils import Vector as V, Matrix

NAMES=('thumb','index','middle','ring','little')
def sat(v):
    return min(1,max(0,v))
def ease(x0,x1,v):
    t=sat((v-x0)/(x1-x0))
    return t*t*(3-2*t)

def frame(axis,radial):
    d=axis.normalized()
    p=d.cross(radial).normalized()
    return Matrix((p.cross(d),d,p)).transposed()

def grip_lines():
    # Relative to the wrist, in the axis system of the microphone.
    # Distinct proximal lengths keep the tips from meeting in one straight line.
    lines=[[(-.021,.028,.021),(-.034,.039,.012),(-.058,.037,.023),(-.062,.022,.044)]]
    for i,(z,a,b,c,d) in enumerate([
        (.048,.81,1.92,2.78,3.71),(.026,.82,2.03,2.96,3.94),
        (.005,.74,1.84,2.78,3.78),(-.014,.52,1.39,2.11,2.96)]):
        angles=(a,b,c,d)
        path=[]
        for m,t in enumerate(angles):
            r=(.033,.0298,.0275,.025)[m]-.00057*i
            path.append((-.035+r*cos(t),z-.001*m,.046+r*sin(t)))
        lines.append(path)
    return [[V((x,-depth,z)) for x,z,depth in points] for points in lines]

def finger_name(i,m,k):
    return NAMES[i]+'.0'+str(m+1)+'.'+k

def arm_shapes(source):
    mh=json.loads(source.read_text(encoding='utf8'))
    coords=[V(p)*1e-5 for p in mh['points']]
    joints={k:V(p) for k,p in mh['joints'].items()}
    wrist,elbow,shoulder=[joints['l-'+key] for key in ('hand','elbow','shoulder')]
    fingers=[[joints['l-finger-%d-%d'%(i+1,m+1)] for m in range(4)] for i in range(5)]
    radial=fingers[1][0]-fingers[4][0]
    palm=frame(fingers[2][0]-wrist,radial)
    bind=frame(V((0,-1,0)),V((0,0,1)))
    orient=bind@palm.transposed()
    upper=frame(elbow-shoulder,V((0,0,1)))
    lower=frame(wrist-elbow,radial)
    # Registration points and frames of the production skeleton.
    ref=V((.218,.810,0))
    def fit(p):
        u,d,v=palm.transposed()@(p-wrist)
        u+=.006*ease(.0,.075,d)
        return V((-1.05*v,-.921*d,1.035*u))
    def soft_arm(p):
        # Blend around the elbow instead of flattening it with a single projection.
        ta=(p-shoulder).dot(upper.col[1])/(elbow-shoulder).length
        tb=(p-elbow).dot(lower.col[1])/(wrist-elbow).length
        u,_,v=upper.transposed()@(p-shoulder)
        a=V((-v*1.16,.587-.31*ta,u*1.13))
        u,_,v=lower.transposed()@(p-elbow)
        b=V((-v*1.15,.277*(1-tb),u*1.10))
        factor=ease(-.053,.053,(p-elbow).dot((upper.col[1]+lower.col[1]).normalized()))
        return a.lerp(b,factor),tb
    shapes={}
    for side,k in [(-1,'R'),(1,'L')]:
        def mirror(p):return V((p.x*side,p.y,p.z))
        def placed(v):return mirror(ref+v)
        closed=k=='L'
        target=grip_lines() if closed else [[fit(p) for p in line] for line in fingers]
        transforms={}
        for i,line in enumerate(fingers):
            for m in range(3):
                a,b=line[m:m+2]
                A,B=target[i][m:m+2]
                if closed:
                    # Preserve cross sections through each tangent of the grip.
                    hint=radial if i else palm.col[2]
                    dest=V((0,0,1)) if i else V((0,0,-1))
                    old=frame(b-a,hint)
                    new=frame(B-A,dest)
                    tr=new@Matrix.Diagonal((1.02,(B-A).length/(b-a).length,1.06))@old.transposed()
                else:
                    tr=orient
                transforms['finger%d-%d'%(i+1,m+1)]=(i,m,A,a,tr)
        # Retain the wrist and the visible arm. Covered skin is clipped inside the sleeve.
        vertices=[];skin=[];shade=[];slot={};faces=[]
        for ix,(p,groups) in enumerate(zip(coords,mh['weights'])):
            if not groups or p.x<.12 or p.y<.09:continue
            arm,t=soft_arm(p)
            if arm.y>.667 or (p.x<.176 and p.y<.478):continue
            if p.x<.21 and (p-shoulder).length>.113:continue
            # Bind the upper rim inside the tank on both sides of the clavicle.
            if arm.y>.48:
                h=ease(.48,.649,arm.y)
                arm.x=max(-.075,arm.x-.018*h)
                arm.z*=1-.24*h
            hand=fit(p)
            if closed:
                u,d,v=palm.transposed()@(p-wrist)
                cupped=V((-v*1.09-.006*ease(.03,.09,d),-.78*d,1.01*u+.021*ease(0,.071,d)))
                result=V((0,0,0));total=0
                for g,value in groups.items():
                    if g in transforms:
                        i,m,A,a,tr=transforms[g]
                        part=A+tr@(p-a)
                    elif g.startswith('metacarpal'):
                        digit=int(g[-1])
                        delta=p-fingers[digit][0]
                        end=target[digit][0]+orient@delta
                        part=cupped.lerp(end,.78*ease(.024,.088,d))
                    else:part=cupped
                    result+=part*value;total+=value
                hand=result/max(1,total)
            mix=ease(.82,1.07,t)
            v=arm.lerp(hand,mix)
            # Retain the olecranon at full flexion and round off the deltoid.
            if t<.98:
                shoulder_cap=ease(.364,.57,v.y)
                relief=ease(.115,.206,v.y)*(1-ease(.262,.388,v.y))
                v.x+=.004*relief+(.004+.18*v.x)*shoulder_cap
                v.z-=.007*relief
                v.x*=1+.075*relief
                v.z*=1+.055*relief
                if v.y>.626:
                    v.y=.626+(v.y-.626)*.51
            if t>.72:
                band=ease(.084,.029,v.y)*ease(-.043,.003,v.y)
                v.x+=(.004+.14*v.x)*band
                v.z*=1+.13*band
            contact=0
            if closed and t>.82:
                # In the palm frame the mic points along Z. Roll the web
                # around its taper before subdivision, preserving the thumb.
                dx,dy=v.x+.035,v.y+.046
                r=hypot(dx,dy)
                clearance=.0167+.016*(v.z-.017)
                contact=1-ease(.017,.027,r)
                if 1e-6<r<.043:
                    shift=max(clearance-r,-.0019*(1-ease(.027,.043,r)))
                    v.x+=dx*shift/r
                    v.y+=dy*shift/r
            influence={}
            def weight(key,w):
                if w>.00001:influence[key]=influence.get(key,0)+w
            if t<.79:
                h=v.y-.277
                if h>.0:
                    q=ease(0,.078,h)
                    shoulder_mix=ease(.463,.625,v.y)*ease(.062,-.041,v.x)
                    weight('cap.'+k,shoulder_mix)
                    weight('arm.'+k,(1-shoulder_mix)*q)
                else:
                    q=ease(0,-.072,h)
                    weight('fore.'+k,q)
                weight('bend.'+k,1-q)
            else:
                curl=sum(a for g,a in groups.items() if g in transforms)
                for g,value in groups.items():
                    if g in transforms:
                        i,m,*_=transforms[g]
                        weight(finger_name(i,m,k),value/10000)
                w=max(0,1-curl/10000)
                h=v.y
                f=ease(.083,.012,h)
                b=ease(.025,-.029,h)
                weight('fore.'+k,w*(1-f))
                weight('wrist.'+k,w*f*(1-b))
                weight('palm.'+k,w*f*b)
            slot[ix]=len(vertices)
            vertices.append(placed(v))
            skin.append(influence)
            shade.append(.96-.09*ease(.525,.61,v.y)-.055*ease(.0,-.05,v.y)-.24*contact)
        for face in mh['faces']:
            if not all(i in slot for i in face):continue
            idx=[slot[i] for i in face]
            faces.append(idx if side==1 else idx[::-1])
        # The source stops at the axilla. Bridge its open border to an
        # inset clavicle ring that stays under the knit when the arm lifts.
        edges=set()
        for face in faces:
            for i,j in zip(face,face[1:]+face[:1]):
                if (j,i) in edges:edges.remove((j,i))
                else:edges.add((i,j))
        border=sorted({i for pair in edges for i in pair})
        assert all(vertices[i].y>1.24 for i in border)
        old={i:i for i in border}
        for t in [.36,.75,1]:
            new={}
            for i in border:
                a=vertices[i]
                p=a.lerp(V((side*.115,1.359,0)),t*.91)
                p.y+=.019*sin(pi*t)
                p.z*=1+.42*sin(pi*t)
                new[i]=len(vertices)
                vertices.append(p)
                skin.append({'cap.'+k:1-t,'chest':t})
                shade.append(.86-.18*t)
            for i,j in sorted(edges):
                faces.append([old[j],old[i],new[i],new[j]])
            old=new
        center=len(vertices)
        vertices.append(V((side*.112,1.359,0)))
        skin.append({'chest':1});shade.append(.66)
        for i,j in sorted(edges):
            faces.append([old[j],old[i],center])
        shapes[k]=([[placed(p) for p in points] for points in target],vertices,skin,shade,faces)
    return shapes
