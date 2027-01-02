#!/usr/bin/env python3
"""작은 원화를 키워 뭉개진 보스 그림의 먹선을 또렷하게 세운다(2027-01-02).

낮은 해상도 원화를 키운 몇 장은 가까이서 보면 얼룩만 남아 펜으로 새긴 보스들과 밀도가 달랐다(1-2 21차 심사 미술 "보스 그림 밀도 차이").
새 그림이 아니라 같은 그림의 선을 세운다: 결을 따라 얼룩을 쓸어 모으고(흐름을 따른 평균), 결을 가로지르는 쪽으로는 밝은 곳은 밝은 쪽, 어두운 곳은 어두운 쪽으로 밀어 경계를 좁힌다(충격 거르개).
칸·크기·윤곽(투명도)은 그대로다(자로 자른 밑단만 흐트러뜨린다). 컴퓨터 안에서만 돈다(numpy·scipy·PIL, 비용 없음). 두 번 세우지 않도록 원본은 git 의 BASE 판에서 읽는다.

  python3 tools/crisp-boss-art-v43.py --out <작업 폴더> [--only @attack] <키>[:세기] …   (여러 벌로 나눠 함께 돌려도 된다)
  python3 tools/crisp-boss-art-v43.py --put <작업 폴더>                                  (구운 것을 넣고 manifest 를 고친다)
"""
import io, json, os, subprocess, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
try: import cv2  # 있으면 몇 배 빠르다(눈에 보이는 차이는 없다)
except ImportError: cv2 = None

BASE, DIR = '04a9015', 'media/arcade-v43/'
FACES = set('chief mb_07 mb_09_2 mb_34 p1_comrade p2_belphegor p2_wrath p8_lauren rian arbelia violet asmodeus controller cultist p8_ion pride p2_greed p8_brainwashed_elder mb_56 mb_57 mb_33 siren lucifer mask mb_37 mb_61 mb_15 goblin cultist_awake'.split())  # 얼굴이 작게 보이는 사람: 눈코입처럼 결이 모이지 않는 잔 자리는 원화를 더 남긴다
LIMIT = {'': 89000, '@attack': 89000, '@hit': 200000, '@death': 200000}

def G(a, sigma):
    if cv2 is None: return gaussian_filter(a, sigma)
    n = 2 * int(4 * sigma + .5) + 1; return cv2.GaussianBlur(a.astype(np.float32), (n, n), sigma, borderType=cv2.BORDER_REFLECT)

CROSS = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], np.uint8)
def spread(L):
    """위아래·좌우 이웃까지의 가장 밝은 값과 가장 어두운 값."""
    if cv2 is not None: return cv2.dilate(L.astype(np.float32), CROSS), cv2.erode(L.astype(np.float32), CROSS)
    near = [L, np.roll(L, 1, 1), np.roll(L, -1, 1), np.roll(L, 1, 0), np.roll(L, -1, 0)]; return np.maximum.reduce(near), np.minimum.reduce(near)

def hem(cell):
    """밑단이 자로 자른 듯 끝나는 그림은 붓털 자국으로 흐트러뜨린다(46스테이지 공격 자세)."""
    a = np.asarray(cell).copy(); al = a[..., 3].astype(np.float32); h, w = al.shape; xs = np.nonzero((al > 40).any(0))[0]
    if not len(xs) or (al[-3:] > 60).any(0).sum() < .33 * (xs[-1] - xs[0] + 1): return cell
    rng = np.random.RandomState(7); x = np.arange(w); deep = sum(v * np.interp(x, np.arange(0, w + n, n), rng.rand(len(np.arange(0, w + n, n)))) for n, v in ((34, .55), (9, .3), (3, .15)))
    d = h * (.025 + .085 * deep); q = np.clip((h - 1 - np.arange(h)[:, None]) / d[None, :], 0, 1); a[..., 3] = (al * q * q * (3 - 2 * q) + .5).astype(np.uint8); return Image.fromarray(a, 'RGBA')

def look(a, x, y):
    if cv2 is not None: return cv2.remap(a.astype(np.float32), x.astype(np.float32), y.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return map_coordinates(a, (y, x), order=1, mode='nearest')

def tangent(L, soft):
    gy, gx = np.gradient(G(L, .9)); xx, yy, xy = (G(v, soft) + .35 * G(v, soft * 2.5) for v in (gx * gx, gy * gy, gx * gy))
    th = .5 * np.arctan2(2 * xy, xx - yy + 1e-7) + np.pi / 2; coh = np.sqrt((xx - yy) ** 2 + 4 * xy ** 2) / (xx + yy + 1e-6)
    return np.cos(th), np.sin(th), coh

def along(L, vx, vy, reach):
    """결을 따라 앞뒤로 걸으며 고른 평균."""
    h, w = L.shape; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); acc = L.copy(); tot = 1.
    for s in (1, -1):
        x, y, px, py = xx.copy(), yy.copy(), vx * s, vy * s
        for i in range(1, reach + 1):
            ux = look(vx, x, y); uy = look(vy, x, y); f = np.where(ux * px + uy * py < 0, -1, 1); px, py = ux * f, uy * f
            x = x + px; y = y + py; k = np.exp(-(i / reach) ** 2 * 1.6); acc += k * look(L, x, y); tot += k
    return acc / tot

def shock(L, vx, vy, steps, dt=.24):
    nx, ny = -vy, vx
    for _ in range(steps):
        b = G(L, 1.1); gy, gx = np.gradient(b); gxy, gxx = np.gradient(gx); gyy, _q = np.gradient(gy); second = nx * nx * gxx + 2 * nx * ny * gxy + ny * ny * gyy
        up, lo = spread(L); k = np.tanh(second * 90)
        L = L + dt * np.where(k < 0, (up - L) * -k, (lo - L) * k)
    return L

def crisp(cell, k, face=False):
    Z = 2; w, h = cell.size; a = np.asarray(cell.convert('RGBA')).astype(np.float32) / 255; al = a[..., 3]; m = al > .05
    if not m.any(): return cell
    fillw = G(al, 4) + 1e-4; L = a[..., :3] @ np.array([.3, .59, .11], np.float32); L0 = np.where(m, L, G(L * al, 4) / fillw)
    big = np.asarray(Image.fromarray(L0).resize((w * Z, h * Z), Image.BICUBIC)); R = big
    for reach, steps in ((7, 5), (6, 5), (5, 6)):
        vx, vy, coh = tangent(R, 3.2); R = along(R, vx, vy, reach); R = shock(R, vx, vy, steps)
    detail = big - G(big, 2.2); R = R + .35 * detail
    lo, hi = np.percentile(big, (1, 99)); T = np.clip((R - lo) / max(.1, hi - lo), 0, 1); T = T + .55 * (T * T * (3 - 2 * T) - T); R = lo + T * (hi - lo)
    small = np.asarray(Image.fromarray(R.astype(np.float32)).resize((w, h), Image.LANCZOS)); 
    if face:
        c = np.asarray(Image.fromarray(G(tangent(big, 5.)[2], 3.).astype(np.float32)).resize((w, h), Image.BILINEAR)); q = np.clip((c - .34) / .3, 0, 1); k = k * (.2 + .8 * q * q * (3 - 2 * q))
    out = L0 + k * (small - L0)
    g = np.clip(out / np.maximum(L0, .035), 0, 2.6)[..., None]; col = np.clip(a[..., :3] * g, 0, 1)
    return Image.fromarray((np.dstack([col, al]) * 255 + .5).astype(np.uint8), 'RGBA')

def put(work):
    """작업 폴더의 시트를 한꺼번에 넣는다(여러 벌을 나눠 구운 뒤 한 번)."""
    man = json.load(open(DIR + 'manifest.json')); n = 0
    for name in sorted(os.listdir(work)):
        if name not in man or not name.endswith('.webp'): continue
        im = Image.open(os.path.join(work, name)); w, h = man[name]['cell']; assert im.size == (w * man[name]['frames'], h), name
        data = open(os.path.join(work, name), 'rb').read(); open(DIR + name, 'wb').write(data); man[name]['bytes'] = len(data); n += 1
    json.dump(man, open(DIR + 'manifest.json', 'w'), indent=1, ensure_ascii=False, sort_keys=True); print(n, '장')

def main():
    av = sys.argv[1:]
    if av[0] == '--put': return put(av[1])
    work = av[av.index('--out') + 1]; os.makedirs(work, exist_ok=True); man = json.load(open(DIR + 'manifest.json'))
    for q in [v for i, v in enumerate(av) if not v.startswith('--') and av[i - 1] not in ('--out', '--only')]:
        key, k = (q.split(':') + [''])[:2]; k = float(k or .9)
        for m, limit in LIMIT.items():
            name = key + m + '.webp'; e = man.get(name)
            if not e or '--only' in av and m != av[av.index('--only') + 1]: continue
            im = Image.open(io.BytesIO(subprocess.check_output(['git', 'show', BASE + ':' + DIR + name]))).convert('RGBA'); w, h = e['cell']; out = os.path.join(work, name)
            for soft in (1, .7, .45): # 결이 촘촘한 큰 시트는 선을 세울수록 커진다: 품질을 마흔 밑으로 내리느니 덜 세운다
                sheet = Image.new('RGBA', im.size, (0, 0, 0, 0))
                for i in range(e['frames']): sheet.paste(hem(crisp(im.crop((i * w, 0, i * w + w, h)), k * soft, key.split('_alt')[0] in FACES)), (i * w, 0))
                for quality in range(86, 40 if soft > .5 else 24, -3):
                    sheet.save(out, 'WEBP', quality=quality, method=6, alpha_quality=70)
                    if os.path.getsize(out) < limit: break
                if os.path.getsize(out) < limit: break
            assert os.path.getsize(out) < limit, (name, os.path.getsize(out)); print(name, os.path.getsize(out), 'q', quality, '' if soft == 1 else soft, flush=True)

if __name__ == '__main__': main()
