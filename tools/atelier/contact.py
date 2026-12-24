"""Short-range light loss from the exported hair ribbons, in bind space."""
from base64 import b64decode, b64encode
from math import sqrt, sin, cos
from struct import iter_unpack
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def sphere(count):
    # Fibonacci sphere, fixed in head space. Adjacent samples see the
    # same soft overhead source, even at a normal seam or a chunk split.
    for i in range(count):
        y = 1 - (i + .5)*2/count
        r = sqrt(1-y*y)
        a = 2.399963229728653*i
        yield Vector((r*cos(a), y, r*sin(a))), .45 + 1.8*max(0., y)


def smooth(values, indices, mix):
    # Only blur along edges of the same surface. The helix and the cheek
    # can be millimetres apart but receive different amounts of light.
    sums = [0.] * len(values)
    counts = [0] * len(values)
    for a,b,c in iter_unpack('<3H', indices):
        sums[a] += values[b] + values[c]
        sums[b] += values[c] + values[a]
        sums[c] += values[a] + values[b]
        counts[a] += 2
        counts[b] += 2
        counts[c] += 2
    return [v + mix*(sums[i]/counts[i] - v) if counts[i] else v
            for i,v in enumerate(values)]


def shadow(tree, p, n, rays, distance, bias):
    origin = p + n*bias
    blocked = total = 0.
    for direction, power in rays:
        weight = n.dot(direction)*power
        if weight <= 0:
            continue
        total += weight
        hit = tree.ray_cast(origin, direction, distance)[3]
        if hit is not None:
            t = hit/distance
            blocked += weight*(1 - t*t*(3-2*t))
    return blocked/total if total else 0.


def bake_contact(streams, grooms, pack, roles):
    # Trace the quantised triangles seen by the player. All coordinates
    # and normals here are already right / up / front, including seams.
    faces = {roles.index(k) for k in ('ear','skin','shell')}
    blockers = {roles.index(k) for k in ('roots','hair')}
    receivers = []
    head_points, head_triangles = [], []
    for row in streams['base']:
        vb,ix = row[:2]
        verts = list(pack.iter_unpack(b64decode(vb)))
        first = len(head_points)
        head_points.extend(Vector(v[:3])*.0001 for v in verts)
        samples = [(i,Vector(v[:3])*.0001,Vector(v[3:6]).normalized())
                   for i,v in enumerate(verts) if v[-2] in faces and v[1] > 14500]
        triangles = b64decode(ix)
        head_triangles.extend((first+a,first+b,first+c) for a,b,c in iter_unpack('<3H',triangles)
                              if min(verts[a][1],verts[b][1],verts[c][1])>14300)
        receivers.append((len(verts),samples,triangles))
    # The ear shell, monitor and jaw share the same local reference.
    # Bake just their short contact shadow once, independently of hair.
    # Keep the microphone, arm and collar out of the static occluders.
    tree = BVHTree.FromPolygons(head_points,head_triangles,all_triangles=True)
    detail_rays = list(sphere(64))
    for row,(count,samples,indices) in zip(streams['base'],receivers):
        data = bytearray(b64decode(row[0]))
        shade = [0.]*count
        for i,p,n in samples:
            if abs(p.x)>.106 or not -.09<p.z<.13 or p.y>1.648:
                continue
            ear = abs(p.x)>.068 and 1.562<p.y<1.636 and -.018<p.z<.049
            reach = .018 if ear else .042
            shade[i] = (.70 if ear else .49)*shadow(tree,p,n,detail_rays,reach,.00036)
        for i,v in enumerate(smooth(shade,indices,.52)):
            j = (i+1)*pack.size-1
            data[j] = round(data[j]*(1-v))
        row[0] = b64encode(data).decode('ascii')
    result = {}
    head_rays = list(sphere(80))
    lock_rays = list(sphere(40))
    for key in sorted(grooms):
        points, triangles, parts = [], [], []
        for row in streams[key]:
            data = bytearray(b64decode(row[0]))
            indices = b64decode(row[1])
            vertices = list(pack.iter_unpack(data))
            first = len(points)
            points.extend(Vector(v[:3])*.0001 for v in vertices)
            triangles.extend((first+a,first+b,first+c) for a,b,c in iter_unpack('<3H',indices)
                             if vertices[a][-2] in blockers)
            parts.append((first,vertices,indices,data,row))
        tree = BVHTree.FromPolygons(points,triangles,all_triangles=True)
        masks = []
        for count,samples,indices in receivers:
            values = [0.]*count
            for i,p,n in samples:
                values[i] = shadow(tree,p,n,head_rays,.078,.00045)
            values = smooth(values,indices,.46)
            masks.append(b64encode(bytes(round(255*v) for v in values)).decode('ascii'))
        result[key] = masks
        # Shorter reach for neighbouring locks. Fine flyaways receive
        # shade but do not darken the main form when their LOD changes.
        for first,vertices,indices,data,row in parts:
            values = []
            for i,v in enumerate(vertices):
                p = points[first+i]
                n = Vector(v[3:6]).normalized()
                radial = Vector((p.x*1.58,(p.y-1.651)*.93,p.z-.007)).normalized()
                if n.dot(radial) < 0:
                    n.negate()
                n = n.lerp(radial,.53).normalized()
                values.append(shadow(tree,p,n,lock_rays,.031,.00076))
            for i,v in enumerate(smooth(values,indices,.72)):
                j = i*pack.size + pack.size-1
                data[j] = round(data[j]*(1.-.69*v))
            row[0] = b64encode(data).decode('ascii')
    return result


def bake_cast(streams, keys, pack):
    # The supporting cast wear fixed hairstyles. Store the light loss in
    # the existing shade byte, without a second mask or an extra draw.
    face_rays = list(sphere(56))
    hair_rays = list(sphere(16))
    for key in sorted(keys):
        row, = streams[key]
        data = bytearray(b64decode(row[0]))
        indices, ribbons = b64decode(row[1]), b64decode(row[3])
        points, normals, roles = [], [], []
        for i, v in enumerate(pack.iter_unpack(data)):
            points.append(Vector(v[:3])*.0001)
            normals.append(Vector(v[3:6]).normalized())
            roles.append(127 if ribbons[i*4+1] else ribbons[i*4])
        # A very fine strand may receive shade, but should not cast a
        # permanent stripe on the skin after it disappears in a wide shot.
        faces = [(a,b,c) for a,b,c in iter_unpack('<3H',indices[:row[2]*2]) if roles[a]==127]
        if not faces:
            continue
        tree = BVHTree.FromPolygons(points,faces,all_triangles=True)
        shade = []
        for p,n,role in zip(points,normals,roles):
            if role==255:
                shade.append(.61*shadow(tree,p,n,face_rays,.052,.00043))
            elif role==127:
                radial=Vector((p.x*1.49,p.y-.006,p.z+.004)).normalized()
                if radial.dot(n)<0:
                    n.negate()
                shade.append(.43*shadow(tree,p,n.lerp(radial,.52).normalized(),hair_rays,.015,.00065))
            else:
                shade.append(0.)
        for i,value in enumerate(smooth(shade,indices,.68)):
            j = (i+1)*pack.size-1
            data[j]=round(data[j]*(1-value))
        row[0]=b64encode(data).decode('ascii')
