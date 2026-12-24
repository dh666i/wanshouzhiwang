"""Blender 5.3 authoring tools for an original, faceless stage mannequin.
Run from the project directory with blender -b --factory-startup -P tools/atelier/model.py
Coordinates here are metres, right/up/front, converted to Z-up in Blender.
"""
import bpy, bmesh, math, os, sys, random, base64, struct, json
from pathlib import Path
from mathutils import Vector, Matrix
from math import sin, cos, pi, sqrt, exp
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
from anatomy import arm_shapes, finger_name
from contact import bake_contact, bake_cast
limbs=arm_shapes(here/'hm08-arms.json')
root=here.parents[1]
save=here/'stage-form.blend'
out=root/'game'/'figure-data.js'
rng=random.Random(28114)
tau=2*pi
V=Vector
def clamp(x,lo=0,hi=1):return min(hi,max(lo,x))
def smooth(a,b,x):
    k=clamp((x-a)/(b-a))
    return k*k*(3-2*k)
def world(v):return (v[0],-v[2],v[1])
def game(v):return (v[0],v[2],-v[1])
def mirror(s,path):return [(s*x,y,z) for x,y,z in path]
def point(x,y,z):return (x,y,z)
def offset(p,x=0,y=0,z=0):return [(a+x,b+y,c+z) for a,b,c in p]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
bpy.context.preferences.filepaths.save_version=0
scene.unit_settings.system='METRIC'
scene.render.engine='CYCLES'
scene.cycles.samples=24
scene.render.resolution_x=1000
scene.render.resolution_y=1320
scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new('Dark studio')
scene.world.color=(.052,.052,.064)
def collection(name,parent=None):
    c=bpy.data.collections.new(name)
    (parent or scene.collection).children.link(c)
    return c
studio=collection('00 · Studio')
controls=collection('01 · Skeleton')
# Pivot, parent, tip. Additional half-rotation bones preserve the elbow volume.
bones={}
def joint(name,p,parent,end):bones[name]=(p,parent,end)
joint('hips',(0,.945,0),None,(0,1.022,0))
joint('chest',(0,1.022,0),'hips',(0,1.509,.019))
joint('head',(0,1.509,.019),'chest',(0,1.742,.019))
joint('fringe',(0,1.718,.048),'head',(0,1.637,.114))
joint('tails',(0,1.025,0),'hips',(0,.48,-.102))
for s,k in [(-1,'R'),(1,'L')]:
    joint('thigh.'+k,(s*.089,.927,0),'hips',(s*.089,.506,0))
    joint('shin.'+k,(s*.089,.506,0),'thigh.'+k,(s*.089,.103,0))
    joint('boot.'+k,(s*.089,.103,0),'shin.'+k,(s*.089,.052,.191))
    joint('arm.'+k,(s*.218,1.397,0),'chest',(s*.218,1.087,0))
    joint('cap.'+k,(s*.218,1.397,0),'chest',(s*.287,1.46,0))
    joint('bend.'+k,(s*.218,1.087,0),'arm.'+k,(s*.218,1.042,-.02))
    joint('fore.'+k,(s*.218,1.087,0),'arm.'+k,(s*.218,.81,0))
    joint('hand.'+k,(s*.218,.81,0),'fore.'+k,(s*.218,.649,.04))
    joint('chain.'+k,(s*.191,.884,.017),'hips',(s*.324,.57,-.009))
    pivot=(s*.218,.81,0)
    joint('wrist.'+k,pivot,'fore.'+k,(s*.218,.769,0))
    joint('palm.'+k,pivot,'hand.'+k,tuple(limbs[k][0][2][0]))
    for digit,line in enumerate(limbs[k][0]):
        parent='palm.'+k
        for m in range(3):
            key=finger_name(digit,m,k)
            joint(key,tuple(line[m]),parent,tuple(line[m+1]))
            parent=key
# Separate prop pivots for the stage mannequin and the carriage.
joint('mic',(.218,.81,0),'hand.L',(.218,.936,0))
joint('lectern',(0,0,0),None,(0,.26,0))
joint('baton',(-.479,1.171,.386),'lectern',(-.479,1.36,.386))
data=bpy.data.armatures.new('Stage mannequin · metric')
rig=bpy.data.objects.new('Stage mannequin',data)
controls.objects.link(rig)
bpy.context.view_layer.objects.active=rig
rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
for name,(p,parent,tail) in bones.items():
    b=data.edit_bones.new(name)
    b.head=world(p);b.tail=world(tail)
    if parent:b.parent=data.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')
data.display_type='STICK'
rig.select_set(False)
# Materials have independent roles for the live wardrobe and the Blender studio.
palette={
 'skin':(0xdfae91,.0,.54),'shell':(0xcc997b,.0,.65),'ear':(0xba7865,0,.56),
 'hair':(0xdbc7ae,.0,.61),'roots':(0x977a5e,.0,.73),'filament':(0xf2e5cf,.0,.54),
 'satin':(0x26222d,.24,.37),'inlay':(0x8d3436,.23,.45),'metal':(0xb6bbc6,.84,.25),
 'edge':(0xf4f5fa,.78,.18),'oxide':(0x4b4d58,.75,.37),'velvet':(0x181520,0,.77),
 'cloth':(0xf0e9e7,0,.77),'trouser':(0x946542,0,.68),'boot':(0x261e1c,.08,.36),
 'leather':(0x24191b,.09,.43),'black':(0x100f17,.14,.5),'ivory':(0xf5f1e8,.09,.33),
 'trim':(0xd2b277,.68,.26),'thread':(0xdac395,.04,.71),'stone':(0xf1f9ff,.75,.12),
 'jewel':(0x9a0d23,.51,.2),'coat':(0x302535,.07,.65),'gold':(0xf4bc67,.76,.25),
 'wool':(0x543c38,0,.91),'chain':(0xcdd0d9,.63,.23),'scarlet':(0xaa102e,.16,.43),
 'blue':(0x24478a,.48,.24),'chrome':(0x949aaa,.95,.19),'glove':(0x898c95,.29,.49),
 'jet':(0x1b2431,.38,.39),'steel':(0x678898,.68,.32),'champagne':(0xfbd67d,.74,.23),
 'graphite':(0x272a35,.3,.47),'hide':(0x322f36,.16,.55),'bronze':(0x9a6633,.68,.37),
 'plaster':(0xeddfc8,.01,.81),'recess':(0x89735e,.04,.79),'foam':(0x93959f,.44,.48),
 'pewter':(0x696575,.52,.44),'roseGlass':(0xdc275b,.14,.13)
}
mats={}
for role,(rgb,metal,rough) in palette.items():
    m=bpy.data.materials.new(role)
    c=tuple((((rgb>>sh)&255)/255)**2.2 for sh in (16,8,0))+(1.,)
    m.diffuse_color=c
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=c
    bs.inputs['Metallic'].default_value=metal
    bs.inputs['Roughness'].default_value=rough
    mats[role]=m
groups={}
pieces=[]
grooms={'gust','sweep','locks','crest','parted'}
cast_grooms={'prop_'+key for key in ('bandHead','bandCrew','bandPart','bandBound','bandLocks',
                                     'courtHead','silkHead','flight')}
def layer(key,label):
    global section
    if key not in groups:groups[key]=collection(label)
    section=key
def blend(a,b,t):return (a,b,clamp(t))
def torso(p):return blend('hips','chest',smooth(.954,1.139,p[1]))
def arm(side):
    def mix(p):
        y=p[1]
        if y>1.29:
            cap=smooth(1.29,1.457,y)*smooth(.308,.148,abs(p[0]))
            return blend('arm.'+side,'cap.'+side,cap)
        if y>1.087:return blend('bend.'+side,'arm.'+side,smooth(1.087,1.17,y))
        return blend('bend.'+side,'fore.'+side,smooth(1.087,1.012,y))
    return mix
def leg(side):
    def mix(p):
        y=p[1]
        if y>.762:return blend('thigh.'+side,'hips',smooth(.813,.967,y))
        return blend('shin.'+side,'thigh.'+side,smooth(.432,.576,y))
    return mix
def cloth_tail(p):return blend('tails','hips',smooth(.692,1.032,p[1]))
def mesh(label,role,binding,pts,faces,sub=0,hard=False,shading=None):
    g=bpy.data.meshes.new(label)
    g.from_pydata([world(p) for p in pts],[],faces)
    g.update()
    ob=bpy.data.objects.new(label,g)
    groups[section].objects.link(ob)
    g.materials.append(mats[role])
    if not hard:g.polygons.foreach_set('use_smooth',[True]*len(g.polygons))
    if shading:
        a=g.attributes.new('shade',type='FLOAT',domain='POINT')
        a.data.foreach_set('value',shading)
    lookup={}
    def weight(k):
        if k not in lookup:lookup[k]=ob.vertex_groups.new(name=k)
        return lookup[k]
    if isinstance(binding,str):weight(binding).add(list(range(len(pts))),1,'REPLACE')
    elif isinstance(binding,list):
        for i,influences in enumerate(binding):
            total=sum(influences.values())
            assert total>0,(label,i)
            for k,w in influences.items():weight(k).add([i],w/total,'REPLACE')
    else:
        for i,p in enumerate(pts):
            a,b,k=binding(p)
            if k<1:weight(a).add([i],1-k,'REPLACE')
            if k>0:weight(b).add([i],k,'REPLACE')
    if sub:
        mod=ob.modifiers.new('Tailored subdivision','SUBSURF')
        mod.levels=mod.render_levels=sub
    pieces.append((section,ob,role))
    return ob
def grid_faces(rows,n,closed=True,reverse=False):
    faces=[]
    for r in range(rows-1):
        for j in range(n if closed else n-1):
            a=r*n+j;b=r*n+(j+1)%n
            q=(a,b,b+n,a+n)
            faces.append(q[::-1] if reverse else q)
    return faces
# A section is (height,half width,front-to-back radius,depth offset,lateral offset).
def loft(label,role,bind,profile,x=0,z=0,n=20,sub=1,warp=None,cap=True,facets=False):
    pts=[];shades=[]
    for i,row in enumerate(profile):
        y,w,d,*extra=row
        cz=extra[0] if extra else 0
        cx=extra[1] if len(extra)>1 else 0
        for j in range(n):
            a=tau*j/n
            u,v,b,ao=warp(a,y,i) if warp else (1,1,0,1)
            pts.append((x+cx+w*sin(a)*u,y+b,z+cz+d*cos(a)*v))
            shades.append(ao)
    f=grid_faces(len(profile),n)
    if cap:
        f.append(tuple(range(n-1,-1,-1)))
        f.append(tuple(range(len(pts)-n,len(pts))))
    return mesh(label,role,bind,pts,f,sub,facets,shades)
def oval(label,role,bind,p,r,n=12,h=7,rot=None,sub=0):
    pts=[]
    for i in range(h+1):
        a=.014+(pi-.028)*i/h
        for j in range(n):
            b=tau*j/n
            v=V((r[0]*sin(a)*sin(b),-r[1]*cos(a),r[2]*sin(a)*cos(b)))
            pts.append(V(p)+(rot@v if rot else v))
    return mesh(label,role,bind,pts,grid_faces(h+1,n),sub)
# Sweep a circular or bevelled profile in parallel-transport frames.
def curve(points,steps):
    a=[V(p) for p in points];out=[]
    for i in range(len(a)-1):
        p,q,r,s=a[max(0,i-1)],a[i],a[i+1],a[min(len(a)-1,i+2)]
        for j in range(steps):
            t=j/steps
            out.append(q+.5*t*((r-p)+t*((2*p-5*q+4*r-s)+t*(-p+3*q-3*r+s))))
    return out+[a[-1]]
def cord_data(path,w,n=6,steps=3):
    p=curve(path,steps);pts=[];u=None
    for i,v in enumerate(p):
        d=(p[min(len(p)-1,i+1)]-p[max(0,i-1)]).normalized()
        if u is None:u=d.orthogonal().normalized()
        u=(u-u.dot(d)*d).normalized()
        z=u.cross(d)
        r=w(i/(len(p)-1)) if callable(w) else w
        for j in range(n):pts.append(v+(sin(tau*j/n)*u+cos(tau*j/n)*z)*r)
    return pts,grid_faces(len(p),n)
def cord(role,bind,path,r=.002,n=6,steps=3,label='Piping'):
    pts,f=cord_data(path,r,n,steps)
    return mesh(label,role,bind,pts,f)
def strip(label,role,bind,path,w,bump=.003,normal=(0,0,1),steps=4,n=6,sub=0):
    p=curve(path,steps);pts=[];tones=[]
    for j,v in enumerate(p):
        t=j/(len(p)-1)
        tangent=(p[min(j+1,len(p)-1)]-p[max(j-1,0)]).normalized()
        front=V(normal(t) if callable(normal) else normal).normalized()
        lateral=tangent.cross(front).normalized()
        width=w(t) if callable(w) else w
        for k in range(n+1):
            b=k*2/n-1
            pts.append(v+lateral*b*width+front*bump*(1-b*b))
            tones.append(1-.24*b*b)
    return mesh(label,role,bind,pts,grid_faces(len(p),n+1,False),sub,False,tones)
def box(label,role,bind,center,dims,rounding=.002,rot=None):
    x,y,z=[i/2 for i in dims]
    pts=[V((a*x,b*y,c*z)) for a,b,c in [(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1),
              (-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1)]]
    pts=[V(center)+(rot@v if rot else v) for v in pts]
    f=[(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]
    ob=mesh(label,role,bind,pts,f,hard=True)
    if rounding:
        b=ob.modifiers.new('Rolled edges','BEVEL')
        b.width=rounding;b.segments=2
    return ob
class Batch:
    def __init__(self):self.v=[];self.f=[];self.shade=[]
    def add(self,v,f,tone=1):
        a=len(self.v)
        self.v.extend(v)
        self.f.extend(tuple(a+j for j in q) for q in f)
        self.shade.extend(tone if type(tone)==list else [tone]*len(v))
    def gem(self,p,r,depth=1):
        x,y,z=p
        v=[(x+r,y,z),(x,y+r,z),(x-r,y,z),(x,y-r,z),(x,y,z+r*depth),(x,y,z-r*depth)]
        self.add(v,[(i,(i+1)%4,4) for i in range(4)]+[((i+1)%4,i,5) for i in range(4)])
    def strand(self,path,w,n=5,steps=2,tone=1):
        self.add(*cord_data(path,w,n,steps),tone)
    def make(self,label,role,bind,hard=False):
        if not self.v:return
        ob=mesh(label,role,bind,self.v,self.f,0,hard,self.shade)
        if hasattr(self,'flow') and len(self.flow)==2*len(self.v):
            direction=ob.data.attributes.new('ribbon',type='FLOAT2',domain='POINT')
            direction.data.foreach_set('vector',self.flow)
            axis=ob.data.attributes.new('growth_axis',type='FLOAT_VECTOR',domain='POINT')
            axis.data.foreach_set('vector',self.axis)
        return ob
def rot(v,a):return Matrix.Rotation(a,3,v)
def arc(x,y,z,r,d,start=0,end=tau,n=40):
    return [(x+sin(start+(end-start)*i/n)*r,y,z+cos(start+(end-start)*i/n)*d) for i in range(n+1)]
# Contract for the offline renderer. One vertex stream per wardrobe layer.
# The production renderer has no network/file fetch permissions. Embed the
# local buffers in an ES module so they also work in the offline build.
# Keep the silhouette at all distances. Fine relief sits at the end of each
# index stream so the venue and relay cameras can use independent draw ranges.
fine_parts={'Tapered filaments','Feathered tips','Split ends','Interwoven mic grille','Monitor pin',
    'Concha','Helix','Anthelix','Tragus','Monitor seal','Ear monitor cable','Eyelets','Lace','Lug',
    'Upper crus','Lower crus','Tail of helix','Antitragus',
    'Jet beading','Jet sleeve studs','Front studs','Pavé front','Sleeve crystals',
    'Granulation','Glove seam','Bright rolled tip','Lame spine','Pauldron rivet',
    'Sleeve backstitch','Embroidered edge','Recess','Polished fillet','Cuff button',
    'Stipple','Fan barb','Filigree','Reed','Feather groove','Skirt stud','Knurl',
    'Helmet fluting','Breather','Temple boss',
    'Braid','Sight opening','Knuckle','Piping','Pearl stud','Rivet','Stamp',
    'Loose fibres','Nape fibres','Tulle stitches','Lace eyelets','Cap embroidery','Gorget detail',
    'Scarf thread','Waist stones','Yoke thread','Cord links','Vent thread',
    'Temple screw','Nose pad','Pad arm','Pendant bead','Fine chain','Temple stud',
    'Temple wisps','Coil detail','Bloom detail','Glasses screw','Combed locks','Ear detail'}
def encode_axis(v):
    # Octahedral unit-vector encoding, two bytes per vertex. The player
    # decodes before skinning and interpolation, including at fold seams.
    x,y,z=game(v)
    length=abs(x)+abs(y)+abs(z)
    assert length>1.e-6
    x/=length
    y/=length
    if z<0:
        x,y=math.copysign(1-abs(y),x),math.copysign(1-abs(x),y)
    return round(127.5*(1+x)),round(127.5*(1+y))

def emit():
    deps=bpy.context.evaluated_depsgraph_get()
    bone_ids=list(bones)
    order=list(palette)
    streams={}
    stats={}
    pack=struct.Struct('<3h3b7B')
    def flush(key,v,f,fine,flow):
        if not v:return
        a=base64.b64encode(v).decode('ascii')
        count=len(f)
        f.extend(fine)
        b=base64.b64encode(struct.pack('<%dH'%len(f),*f)).decode('ascii')
        row=[a,b,count]
        if flow:
            assert len(flow)*4==len(v)
            row.append(base64.b64encode(flow).decode('ascii'))
        streams.setdefault(key,[]).append(row)
    for key in groups:
        vb=bytearray();ix=[];fine=[];flow=bytearray()
        groom=key in grooms or key in cast_grooms
        count=tris=0
        for part,ob,material in pieces:
            if part!=key:continue
            evaluated=ob.evaluated_get(deps)
            g=evaluated.data
            g.calc_loop_triangles()
            shade=g.attributes.get('shade')
            strands=g.attributes.get('ribbon') if groom else None
            axes=g.attributes.get('growth_axis') if strands else None
            smooth_normals=g.attributes.get('rest_normal')
            mat=order.index(material)
            vg=[bone_ids.index(group.name) for group in ob.vertex_groups]
            # Split on the actual exported normal seams. A faceted gem can
            # have more than three separate normals at the same vertex.
            verts=[]
            for i,v in enumerate(g.vertices):
                pos=[round(c*10000) for c in game(v.co)]
                weights=sorted([(a.weight,vg[a.group]) for a in v.groups if a.weight>.00001],reverse=True)
                assert weights,(ob.name,i)
                # Subdivision across the finger webs can mix neighbouring
                # phalanges. Keep the three strongest and normalize below.
                weights=weights[:3]
                a=weights[0][1]
                b=weights[1][1] if len(weights)>1 else a
                c=weights[2][1] if len(weights)>2 else a
                total=sum(e[0] for e in weights)
                w=round(255*weights[1][0]/total) if a!=b else 0
                u=round(255*weights[2][0]/total) if a!=c else 0
                ao=round(clamp(shade.data[i].value if shade else 1,0,1.27)*200)
                verts.append((pos,[a,b,c,w,u,mat,ao]))
            stream=fine if ob.name.split('.')[0] in fine_parts else ix
            normals={}
            for tri in g.loop_triangles:
                if tri.area<1e-13:continue
                # Never split a triangle or carry a stale index across chunks.
                if len(vb)//pack.size+3>65535:
                    flush(key,vb,ix,fine,flow);vb=bytearray();ix=[];fine=[];flow=bytearray()
                    normals={}
                    stream=fine if ob.name.split('.')[0] in fine_parts else ix
                for i in tri.vertices:
                    n=g.vertices[i].normal if tri.use_smooth else tri.normal
                    if smooth_normals:n=smooth_normals.data[i].vector
                    normal=tuple(round(c*127) for c in game(n))
                    identity=(i,normal)
                    if identity not in normals:
                        normals[identity]=len(vb)//pack.size
                        pos,params=verts[i]
                        vb.extend(pack.pack(*pos,*normal,*params))
                        if groom:
                            if strands:
                                across,along=strands.data[i].vector
                                flow.extend((round(clamp(across)*255),1+round(clamp(along)*254),
                                             *encode_axis(axes.data[i].vector)))
                            else:
                                # When the length channel is zero the strand's
                                # width is free to identify the cast material.
                                face=material in ('skin','shell','plaster','ear')
                                cap=ob.name.split('.')[0] in ('Cast roots','Bun','Under bun','Twist','Coil','Loop pin')
                                flow.extend((255 if face else 127 if cap else 0,0,128,0))
                        count+=1
                    stream.append(normals[identity])
                tris+=1
            assert len(vb)//pack.size<=65535
        flush(key,vb,ix,fine,flow)
        stats[key]=(count,tris)
    print('MESH',json.dumps(stats))
    masks=bake_contact(streams,grooms,pack,order)
    bake_cast(streams,cast_grooms,pack)
    rows=['// Generated by tools/atelier/model.py in Blender. Edit the source, not the buffers.']
    for name,obj in [('bindPose',bones),('palette',palette),('layers',streams),('hairShade',masks)]:
        rows.append('export const '+name+'='+json.dumps(obj,separators=(',',':')))
    tmp=out.with_suffix('.tmp')
    tmp.write_text('\n'.join(rows)+'\n',encoding='utf8')
    tmp.replace(out)
    print('Written:',out,out.stat().st_size)
def lamp(name,p,power,color,size):
    d=bpy.data.lights.new(name,'AREA')
    d.energy=power;d.color=color;d.shape='DISK';d.size=size
    ob=bpy.data.objects.new(name,d);studio.objects.link(ob);ob.location=world(p)
    ob.rotation_euler=(V(world((0,1.19,0)))-ob.location).to_track_quat('-Z','Y').to_euler()
def save_source():
    for key,ob,m in pieces:
        modifier=ob.modifiers.new('Mannequin / weights','ARMATURE')
        modifier.object=rig
        ob.parent=rig
        ob['stage_layer']=key
    for name,g in groups.items():
        g.hide_render=g.hide_viewport=name not in {'base','gust','knit','cargo','silver','cuirass','belt','radio'}
    # Only the editable studio has this display pose. The player gets the
    # original bind vertices from emit(), before the armature is applied.
    def pose(name,rotation):
        bone=rig.pose.bones[name]
        basis=bone.bone.matrix_local.to_3x3()
        bone.rotation_quaternion=(basis.inverted()@rotation@basis).to_quaternion()
    for side,k in [(-1,'R'),(1,'L')]:
        spread=-side*(.26 if k=='L' else .18)
        flex=-.82 if k=='L' else -.17
        pose('arm.'+k,rot('Y',spread))
        pose('cap.'+k,rot('Y',spread*.34))
        pose('bend.'+k,rot('X',flex*.5))
        pose('fore.'+k,rot('X',flex))
        hand=rot('X',-flex*.84)@rot('Z',.31*side)
        palm=rot('X',-pi/2 if k=='L' else 0)
        pose('hand.'+k,hand)
        pose('palm.'+k,palm)
        pose('wrist.'+k,Matrix.Identity(3).lerp(hand@palm,.51))
        if k=='R':
            for i in range(1,5):
                for m,amount in enumerate([.19,.23,.08]):
                    pose(finger_name(i,m,k),rot('Y',-amount*(.6+.23*i)))
        pose('thigh.'+k,rot('Y',-.085*side))
        pose('boot.'+k,rot('Y',.085*side)@rot('Z',.145*side))
    bpy.context.view_layer.update()
    lamp('01 · silk',(1.22,2.64,1.86),142,(1,.87,.79),1.48)
    lamp('02 · edge',(-.73,2.3,-1.22),192,(.59,.74,1),.74)
    lamp('03 · fill',(-1.66,1.04,1.16),88,(.76,.83,1),1.9)
    cam=bpy.data.objects.new('Camera / fitting',bpy.data.cameras.new('Portrait 65mm'))
    studio.objects.link(cam);cam.location=world((1.05,1.33,3.56))
    cam.rotation_euler=(V(world((0,.935,0)))-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.lens=65;scene.camera=cam
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            sp=area.spaces.active
            sp.overlay.show_overlays=False
            sp.shading.color_type='MATERIAL'
            sp.region_3d.view_distance=2.75
            sp.region_3d.view_location=world((0,1.04,0))
            sp.region_3d.view_rotation=cam.rotation_euler.to_quaternion()
    bpy.ops.wm.save_as_mainfile(filepath=str(save),compress=True)
def build():
    for part in ['form','tailoring','silver','accessories','ensemble','company','guard','procession','concert','portrait','band','puppets','saddle']:
        path=here/(part+'.py')
        exec(compile(path.read_text(encoding='utf8'),str(path),'exec'),globals())
    finish_combs()
    bpy.context.view_layer.update()
    print('Building',len(pieces),'components in',len(groups),'layers')
    emit()
    save_source()
build()
