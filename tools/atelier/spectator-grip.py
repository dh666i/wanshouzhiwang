"""Build only the first-person grip. Run with Blender, using the CC0 HM08 data.
Coordinates are millimetres, Y points along the wand and +Z towards the viewer.
"""
from base64 import b64encode
from math import cos, sin, hypot, pi
from pathlib import Path
from struct import pack
import sys
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from anatomy import arm_shapes, ease
from contact import sphere, shadow, smooth

# Indices of the nail beds in the unsplit HM08 arm, before subdivision.
beds = [(k-15, k) for k in (479, 756, 1033, 1310)] + [(1421, 1432)]
radius = 16.6


def shape(src, weights):
    # Mirror the cupped hand, then fit the opposed thumb over the first two
    # fingertips. Roll the nail outwards at the distal joint.
    x, y, z = (src.x-.183)*1000, (src.z-.017)*1000, (src.y-.764)*1000
    def amount(name):
        return sum(v for k,v in weights.items() if k.startswith(name))
    thumb = amount('thumb')
    roll = thumb * ease(4, -20, x)
    angle = .47 * roll
    a, b = x+20, z-23
    x = -20 + a*cos(angle) + b*sin(angle) - roll*6.1
    z = 23 - a*sin(angle) + b*cos(angle) + roll*8.4
    y += roll*6.8
    # Compress the spaces between fingers as they close, without collapsing
    # the creases at the bases of the knuckles.
    for name, centre, lift in [('index',30,-3.3), ('middle',8,-.65),
                               ('ring',-13,2.15), ('little',-32,5.4)]:
        w = amount(name)
        y += w * (.25 + .75*ease(-24,-1,z)) * (lift + .04*(y-centre))
    # Supinate and bend into the forearm. A straight shear would stretch
    # the web between the thumb and index finger.
    wrist = ease(34, 74, z) * (1-thumb)
    d = max(0, z-33)
    x += .73*d*wrist
    y -= .96*d*wrist
    return Vector((x,y,z))


def build():
    _, base, groups, _, faces = arm_shapes(here/'hm08-arms.json')['L']
    verts = [shape(v, w) for v,w in zip(base,groups)]
    faces = [f[::-1] for f in faces if all(verts[i].z < 110 for i in f)]
    keep = sorted({i for f in faces for i in f})
    ids = {k:i for i,k in enumerate(keep)}
    # Smooth the closed web locally before taking the limit surface.
    adj = [set() for _ in verts]
    for face in faces:
        for i, j in zip(face, face[1:]+face[:1]):
            adj[i].add(j)
            adj[j].add(i)
    for _ in range(4):
        src = verts.copy()
        for i in keep:
            x,y,z = src[i]
            w = ease(1,11,x)*ease(31,17,x)*ease(4,-9,z)*ease(-34,-21,z)
            if w:
                mid = sum((src[j] for j in adj[i]),Vector())/len(adj[i])
                verts[i] = src[i].lerp(mid,.66*w)
    mesh = bpy.data.meshes.new('Spectator grip')
    mesh.from_pydata([verts[k] for k in keep], [], [[ids[k] for k in f] for f in faces])
    mesh.update()
    mask = mesh.attributes.new('nail', 'FLOAT', 'POINT')
    for i,k in enumerate(keep):
        if any(a <= k <= b for a,b in beds):
            mask.data[i].value = 1
    grip = bpy.data.objects.new(mesh.name, mesh)
    bpy.context.collection.objects.link(grip)
    sub = grip.modifiers.new('Contour', 'SUBSURF')
    sub.levels = 1
    deps = bpy.context.evaluated_depsgraph_get()
    obj = grip.evaluated_get(deps)
    result = obj.to_mesh()
    # Seat the soft finger pads on the handle after subdivision, preserving
    # the silhouettes, and avoid rounding errors at the sleeve seam.
    for v in result.vertices:
        x,y,z = v.co
        r = hypot(x,z)
        assert r > 5
        scale = max(radius-.06, r-.44*ease(24,17,r))/r
        v.co = (x*scale,y,z*scale)
    result.update()
    result.calc_loop_triangles()
    pos = [v.co.copy() for v in result.vertices]
    normals = [v.normal.copy() for v in result.vertices]
    triangles = [tuple(t.vertices) for t in result.loop_triangles]
    nails = [ease(.23,.90,k.value) for k in result.attributes['nail'].data]
    obj.to_mesh_clear()
    return pos, normals, triangles, nails


def export():
    pos, normals, triangles, nails = build()
    index = b''.join(pack('<3H', *t) for t in triangles)
    hand = BVHTree.FromPolygons(pos, triangles, all_triangles=True)
    assert not any(i < j and set(triangles[i]).isdisjoint(triangles[j])
                   for i,j in hand.overlap(hand)), 'Skin surfaces intersect'
    # Bake local finger-to-finger and finger-to-handle shadows, never an
    # extra shadow map or a new scene light on the player's machine.
    n = len(pos)
    shell = [Vector((radius*cos(i*pi/20), y, radius*sin(i*pi/20)))
             for y in (-56,56) for i in range(40)]
    wall = [(n+i,n+40+i,n+40+(i+1)%40,n+(i+1)%40) for i in range(40)]
    tree = BVHTree.FromPolygons(pos+shell, triangles+wall)
    samples = list(sphere(52))
    ao = [shadow(tree,p,v,samples,23,.16) for p,v in zip(pos,normals)]
    ao = smooth(ao,index,.27)
    # 0.01 mm fixed-point positions and two material channels per vertex.
    # Normals are recovered from the indexed mesh by the player.
    data = b''.join(pack('<3h2B', *(round(x*100) for x in p),
                         round(255*occlusion), round(255*nail))
                    for p,occlusion,nail in zip(pos,ao,nails))
    assert 0 < n < 65536 and len(beds) == 5 and sum(nails) > 100
    out = here.parents[1]/'game'/'grip-data.js'
    with out.open('w', encoding='utf8', newline='\n') as dest:
        dest.write('// Generated from CC0 HM08 by tools/atelier/spectator-grip.py\n')
        dest.write(f'export const vertexCount={n}\n')
        dest.write("export const gripBytes='"+b64encode(data+index).decode()+"'\n")
    print(f'Grip: {n} vertices, {len(triangles)} triangles, {len(data+index)} bytes')


if __name__ == '__main__':
    export()
