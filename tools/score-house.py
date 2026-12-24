"""Measure lighting outside the screens in the 36 wide shots and Luoyang.
Run from the project root with Python, numpy and ffmpeg. No frame cache.
The camera map supplies perspective and handheld movement in 640x360 units.
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from local_pack import media
import base64
import json
import subprocess

import numpy as np


ROOT = Path(__file__).resolve().parents[1]
TAKES = json.loads((ROOT / 'game/venue-maps.js').read_text(encoding='utf8').split('export const takes=')[1])
RATE = 4
SIZE = 160, 90
# These zooms lose the fixed canopy or the apron. Times are local to the
# venue take. The interval remains on the programme clock for music cues.
OBSCURED = {
    33: [(293.4, 467.05), (552, 699), (910.75, 945.4)],
    35: [(413.33, 439.32), (444.2, 447.58), (459.71, 492.45),
         (506.5, 525.9), (531.6, 536.7), (591.5, 628)],
    36: [(0, 24), (73.78, 141)],
}


def zones(n, t, data):
    start, (l, r, u, o, b, d, tower), keys = data
    stamp, dx, dy, tx, ty = np.asarray(keys).T
    x = np.interp(t, stamp, dx)[:, None, None]
    y = np.interp(t, stamp, dy)[:, None, None]
    col = np.arange(2, 640, 4, dtype=np.float32)[None, None, :] - x
    row = np.arange(2, 360, 4, dtype=np.float32)[None, :, None] - y
    stride = r - l
    a = (col - l) / stride
    roof = u + a * (o - u)
    # Reference the fixed deck, not the lower edge of an LED panel.
    # The latter opens and closes vertically throughout the show.
    if n == 37:
        high = (a > -.09) & (a < 1.09) & (row > roof - 51) & (row < roof - 7)
        low = (a > -.09) & (a < 1.42) & (row > 289) & (row < 326)
        stands = (col > 403) & (col < 493) & (row > 116) & (row < 273)
    else:
        high = (a > -.09) & (a < 1.08) & (row > roof - .31*stride) & (row < roof - .036*stride)
        deck = (u + .54*stride - .037*(col - l))
        if n in (1, 2, 8, 11, 12, 14, 15):
            deck = 301 - .047*(col-l)
        if n == 21:
            high = (col > 185) & (col < 493) & (row > 48) & (row < 123)
            low = (col > 170) & (col < 511) & (row > 316) & (row < 346)
            stands = (col > 49) & (col < 115) & (row > 135) & (row < 213)
            return high,low,stands
        low = (a > -.20) & (a < 1.22) & (row > deck) & (row < deck + .11*stride)
        left = np.interp(t, stamp, tx)[:, None, None] + tower - x + 122
        stands = (((col > np.maximum(125,left)) & (col < l-.091*stride)) |
                  ((col > r+.09*stride) & (col < 634))) & (row > u-.06*stride) & (row < u+.38*stride)
    return high, low, stands


def sample(pixels, mask, ambient):
    # Use a soft maximum within each of three sections. This rejects a
    # single phone flash, yet retains the order of left to right chases.
    rgb = pixels.astype(np.float32)
    mx = rgb.max(-1)
    gate = np.maximum(mx - (6 if ambient else 21), 0)
    wt = gate * np.sqrt(gate) * mask
    per_col = wt.sum(1)
    total = np.maximum(.001, per_col.sum(1))
    count = np.maximum(1, mask.sum((1, 2)))
    tone = np.einsum('ijk,ijkl->il',wt,rgb) / total[:,None]
    # The two intensity scales must remain absolute across hard cuts.
    power = (total/count)**(2/3)
    peak = np.maximum(1,tone.max(1))
    level = np.sqrt(np.clip(power/(92 if ambient else 126),0,1))
    chroma = np.maximum(0,tone-3)/peak[:,None]
    center = np.sum(per_col*np.arange(per_col.shape[1]),axis=1)/total
    return chroma*level[:,None], level, center


def measure(n):
    name = 'luo' if n == 37 else f'{n:02}'
    source = media/'screens'/f'{name}-venue@0.mp4'
    cmd=['ffmpeg','-v','error','-nostdin','-threads','4','-i',str(source),'-an',
         '-filter_threads','1','-vf',f'fps={RATE},scale=160:90:flags=area','-pix_fmt','rgb24','-f','rawvideo','-']
    output=[]
    # Only a short batch of frames is resident. Time is measured at the
    # centre of the resampling window. Shots after a zoom have new masks.
    with subprocess.Popen(cmd,stdout=subprocess.PIPE) as player:
        tick=0
        while True:
            raw=player.stdout.read(96*SIZE[0]*SIZE[1]*3)
            if not raw:break
            images=np.frombuffer(raw,np.uint8).reshape(-1,90,160,3)
            t=(np.arange(len(images))+tick+.5)/RATE
            tick+=len(t)
            for i,data in enumerate(TAKES[n-1]):
                edge=TAKES[n-1][i+1][0] if i+1<len(TAKES[n-1]) else np.inf
                use=(t>=data[0]) & (t<edge)
                if not np.any(use):continue
                masks=zones(n,t[use],data)
                frame=images[use]
                roof, upper, cu=sample(frame,masks[0],False)
                rail, lower, cl=sample(frame,masks[1],False)
                seats, _, _=sample(frame,masks[2],True)
                keys=np.array(data[2]).T
                shift=np.interp(t[use],keys[0],keys[1])
                l,r=data[1][:2]
                def bearing(col,signal):
                    rel=((col+.5)*4-shift-l)/(r-l)
                    return .5+(np.clip(rel,0,1)-.5)*np.clip(signal*4,0,1)
                output.append(np.column_stack([roof,rail,seats,bearing(cu,upper),bearing(cl,lower)]))
        if player.wait():raise RuntimeError(source.name)
    rows=np.vstack(output)
    if len(rows)<100:raise ValueError(source)
    seconds=(np.arange(len(rows))+.5)/RATE
    for a,b in OBSCURED.get(n,()):
        rows[(seconds>=a) & (seconds<b)]=0
    print(name,len(rows),'ticks',flush=True)
    return base64.b64encode(np.rint(rows*255).clip(0,255).astype(np.uint8).tobytes()).decode('ascii')


if __name__=='__main__':
    with ThreadPoolExecutor(2) as pool:
        data=list(pool.map(measure,range(1,38)))
    target=ROOT/'game/house-light-data.js'
    text='// Generated by tools/score-house.py. Canopy, apron, seats and two bearings at 4 Hz.\n'
    text+='export const houseTracks='+json.dumps(data,indent=1)+'\n'
    tmp=target.with_suffix('.tmp')
    tmp.write_text(text,encoding='utf8')
    tmp.replace(target)
    print('Finished',target.stat().st_size,'bytes')
