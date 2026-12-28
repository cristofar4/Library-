# assemble.py story hero floors outdir W H : one folder of numbered frames, with the torch click and the punches put in
import sys, os, math, cv2, numpy as np
from multiprocessing import Pool
story, hero, floors, out, W, H = sys.argv[1:7]; W = int(W); H = int(H); CUT, BACK, END = 171, 3450, 157 * 30
HITS = [(116, .022, 0), (120, .026, .3), (124, .014, 0), (128, .036, .5), (140, .05, 1.5), (142.5, .012, .2), (143, .014, .2), (143.5, .018, .3), (148, .055, 1.4)]
def kick(b):
    s, x, y = 1., 0., 0.
    for at, a, q in HITS:
        d = b - at
        if d < 0 or d > 3: continue
        s += a * math.exp(-d * 3.6)
        if q: k = q * math.exp(-d * 4.2) * .011; x += k * math.sin(d * 41 + at); y += k * math.cos(d * 53 + at * 2)
    return s + abs(x) * 2 + abs(y) * 2, x, y
def light(b): # a torch being switched on: a click, a flicker, then on for good
    if b < .5: return 0.
    if b < .62: return .55
    if b < .70: return .08
    if b < .80: return .35
    if b < 1: return .02
    return 1 + .35 * math.exp(-(b - 1) * 7)
def one(i):
    src = f'{hero if i < CUT else story if i < BACK else floors}/{i:05d}.jpg'; dst = f'{out}/{i:05d}.jpg'; b = i / 30
    if not os.path.exists(src): return i
    if os.path.lexists(dst): os.unlink(dst)
    k, x, y = kick(b) if i >= BACK else (1., 0., 0.); L = light(b)
    if k < 1.0006 and L < 1.004 and L >= 1: os.symlink(os.path.abspath(src), dst); return None
    im = cv2.imread(src)
    if im is None or im.shape[1] != W or im.shape[0] != H: return i
    if k >= 1.0006: im = cv2.warpAffine(im, np.float32([[k, 0, W / 2 * (1 - k) + x * W * k], [0, k, H / 2 * (1 - k) + y * H * k]]), (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    if L != 1: f = im.astype(np.float32) / 255; f = (f ** 2.2 * L) ** (1 / 2.2); im = np.clip(f * 255, 0, 255).astype(np.uint8)
    cv2.imwrite(dst, im, [cv2.IMWRITE_JPEG_QUALITY, 95]); return None
if __name__ == '__main__':
    cv2.setNumThreads(1); os.makedirs(out, exist_ok=True)
    with Pool(3) as p: bad = [i for i in p.imap_unordered(one, range(END), 32) if i is not None]
    print('frames', len(os.listdir(out)), 'missing', len(bad), sorted(bad)[:12])
