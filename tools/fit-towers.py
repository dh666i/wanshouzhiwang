"""Estimate the corner screens from hand-marked pixels. Run with Python + NumPy.

The camera parameters are nuisance variables, and the main screen, trim and
roof heights are approximate. These are fits, not surveyed dimensions. No
images, network access, SciPy or per-user files are needed. Keep this file
out of the executable. Panel corners are TL, TR, BL, BR in the unscaled crops.
"""

from math import cos, radians, sin

import numpy as np


def corner(sx, sz, face, pts, w=4):
    corners = [(-1, 1), (1, 1), (-1, 0), (1, 0)]
    return [
        (('screen', sx, sz, face, dx, dy), xy, w)
        for (dx, dy), xy in zip(corners, pts) if xy is not None
    ]


def main(points, xy, w=6):
    return [((x, h, z), p, w) for (x, z), ps in zip(points, xy)
            for h, p in zip([24.08, 4.98], ps)]


def roof(points, pix, w=10):
    return [((x, 31.7, z), p, w) for (x, z), p in zip(points, pix)]


# Each observation is (crop centre x/y, initial camera, feature points).
# The standard deviations are relative weights in pixels. Brighter rails
# have better-defined endpoints than the modelled eaves or scrim.
shots = [
    # Ganzhou, 5 Dec, BV192CTzKEwt P1 01:01. Left and right short-end faces.
    (361.5, 203.5, [101, 11, 14, 82, -1, 1, 382, 0],
        corner(1, 1, -1, [(19, 105), (137, 137), (3, 375), (126, 348)]) +
        corner(1, -1, 1, [(596, 169), (722, 161), (596, 337), (725, 351)]) +
        corner(-1, 1, 1, [None, (169, 207), None, (168, 272)], 6) +
        main([(32, 16), (32, -16), (-32, 16)], [[(237, 156), (237, 310)], [(420, 167), (418, 309)], [(218, 192), (218, 279)]], 8) +
        roof([(45, 23), (45, -23)], [(169, 66), (475, 95)], 14)),
    # Ganzhou, 6 Dec, BV1iQCszdEeo P1, wide. Side and rear truss visible.
    (365, 205, [58, 17, 81, 32, 2, 1, 280, 0],
        corner(1, 1, 1, [(462, 157), (509, 142), (457, 282), (501, 302)]) +
        corner(-1, 1, 1, [(139, 169), (172, 171), (139, 216), (172, 217)], 2.8) +
        corner(1, -1, 1, [None, (565, 178), None, (562, 242)], 3) +
        [(('screen', 1, 1, -1, -1, 1), (538, 139), 6), (('screen', 1, 1, -1, -1, 0), (530, 302), 6)] +
        main([(-32, 16), (32, 16), (32, -16)], [[(233, 164), (232, 218)], [(369, 156), (368, 240)], [(416, 165), (414, 231)]], 5) +
        roof([(-42, 25), (42, 25), (45, -22)], [(209, 129), (354, 99), (439, 131)], 10)),
    # Ganzhou, 5 Dec, BV1s1CMzdEgr P1. Long-side screen overlap.
    (375, 214, [-37, 20, 88, -9, 1, 0, 465, 0],
        corner(-1, 1, 1, [(78, 225), (171, 222), (78, 386), (171, 356)]) +
        corner(-1, -1, 1, [None, (201, 218), None, (201, 294)], 4) +
        main([(-32, 16), (32, 16), (-32, -16)], [[(346, 204), (346, 322)], [(638, 206), (638, 304)], [(322, 207), (322, 297)]], 7) +
        roof([(-42, 25), (42, 25), (-45, -22)], [(323, 138), (677, 149), (302, 159)], 12)),
    # Wuxi, BV1y211zqEoV P1. Secondary reference from the upper tier.
    (375, 214, [-85, 32, 75, -44, 10, 0, 390, 0],
        corner(-1, 1, 1, [(210, 315), (239, 299), None, (237, 404)], 7) +
        corner(-1, -1, 1, [(91, 273), (146, 272), (91, 350), (146, 348)], 4) +
        corner(1, 1, 1, [(567, 259), (604, 259), (567, 314), (604, 314)], 4) +
        main([(-32, 16), (32, 16), (-32, -16)], [[(331, 260), (331, 360)], [(493, 254), (493, 307)], [(272, 254), (272, 327)]], 11) +
        roof([(-42, 25), (42, 25), (-45, -22)], [(365, 217), (515, 217), (250, 216)], 18))
]

# First seven values are centre offsets, yaw, width, height, lower edge and
# half-depth. Each camera adds x/y/z, azimuth, pitch down, roll clockwise,
# focal length in pixels and a residual radial lens distortion coefficient.
previous = [54, 29.35, 52, 12.6, 18, 2.3, 1.14]
init = np.array(previous + [p for shot in shots for p in shot[2]], dtype=float)


def model(shape, key):
    if len(key) == 3:
        return key
    x, z, yaw, w, h, base, gap = shape
    _, sx, sz, face, dx, dy = key
    a = .5 * w * dx * face
    theta = -sx * sz * radians(yaw)
    return (sx * x + a * cos(theta) + gap * face * sin(theta),
            base + h * dy,
            sz * z - a * sin(theta) + gap * face * cos(theta))


def camera_slice(i):
    return slice(7 + 8 * i, 15 + 8 * i)


def proj(v, shot, ids):
    cx, cy, _, _ = shots[shot]
    pos = v[camera_slice(shot)]
    a, b, c = map(radians, pos[3:6])
    p = np.array([model(v[:7], key) for key in ids]) - pos[:3]
    x = p[:, 0] * cos(a) - p[:, 2] * sin(a)
    flat = -p[:, 0] * sin(a) - p[:, 2] * cos(a)
    d = flat * cos(b) - p[:, 1] * sin(b)
    y = -p[:, 1] * cos(b) - flat * sin(b)
    k = pos[6] * (1 + pos[7] * (x*x + y*y) / (d*d)) / d
    return np.column_stack((cx + (x*cos(c) - y*sin(c)) * k,
                            cy + (x*sin(c) + y*cos(c)) * k))


def err(v):
    # Soft priors limit drift in weakly constrained camera / shape dimensions.
    residual = list((v[:7] - init[:7]) / [10, 9, 15, 6, 7, 1.2, .78] * .8)
    for i, (_, _, guess, obs) in enumerate(shots):
        ids, xy, weights = zip(*obs)
        pixels = proj(v, i, ids) - xy
        residual.extend((pixels / np.array(weights)[:, None]).ravel())
        delta = (v[camera_slice(i)] - guess) / [33, 12, 30, 16, 11, 5, 140, .06]
        residual.extend(delta)
    return np.array(residual)


def fit(initial=init, fix=0):
    """Damped least squares with a numerical Jacobian. fix=7 refits cameras only."""
    x = initial.copy()
    damping = .05
    epsilon = 1e-5
    perturbations = np.eye(len(x))[fix:] * epsilon
    for _ in range(80):
        r = err(x)
        jac = np.array([(err(x + dv) - r) / epsilon for dv in perturbations]).T
        normal = jac.T @ jac
        step = np.linalg.solve(normal + damping * np.diag(np.diag(normal)), jac.T @ r)
        trial = x.copy()
        trial[fix:] -= step
        if np.linalg.norm(err(trial)) ** 2 < r @ r:
            x = trial
            damping *= .45
            if np.linalg.norm(step) < epsilon:
                break
        else:
            damping *= 5
    return x


def report(shape, name):
    first = init.copy()
    if shape is not None:
        first[:7] = shape
    v = fit(first, 7 if shape is not None else 0)
    print(name, 'x, z, angle, width, height, bottom, half-depth', np.round(v[:7], 2))
    for i, (_, _, _, anchors) in enumerate(shots):
        keys, points = zip(*[(k, xy) for k, xy, _ in anchors if k[0] == 'screen'])
        residual = proj(v, i, keys) - points
        print('  shot', i + 1, 'RMS per axis (px)', round(np.sqrt(np.mean(residual**2)), 2))


if __name__ == '__main__':
    report(previous, 'previous')
    report(None, 'joint fit')
    report([66, 30.5, 41, 12, 19.5, 2.4, 1.68], 'rounded')
