#!/usr/bin/env python3
"""보스마다 다른 탄의 그림판(media/arcade-v43-ink/shot-art.webp)을 굽는다.

아이콘처럼 납작하던 문양 탄(12-25 점검)을 이미 가진 원화로 바꾼다. 새로 만든 그림은 없다.
  - 이 저장소의 먹 그림: media/arcade-v43-ink/risers (종·열쇠·엽전·장미…), media/weapon-v13 (불꽃 해골·늪의 손)
  - m0 저장소(StoryWorld)의 투사체 원화: r912·r535·r1119·r843. 읽기만 한다 → --m0 로 자리를 알려 준다.
  - 가진 그림이 없는 송곳니·가시·갈고리·파리·거미줄·금 간 알은 깎아 낸다(높이를 만들고 왼쪽 위에서 빛을 준다).
모든 그림은 같은 먹 농담으로 옮긴다: 가장 검은 것이 위험이다. 먹색 기운과 한지 테는 화면에서 입힌다(src/ink-bullets-v43.js).

  python3 tools/build-shot-art-v43.py --m0 ../m0 [--preview out.jpg]

칸은 192×192, 그림의 단위 u 는 60px(판정에 맞춘 문양 크기, src/arcade-app-v43.js 의 buildShot 과 같다), 진행 방향은 +x, 칸 한가운데가 판정점이다.
자리(ORDER)를 바꾸면 src/ink-bullets-v43.js 의 SHOT_ART 도 함께 고친다(tests/arcade-v43-ink-kits.test.cjs 가 맞춰 본다).
"""
import argparse, json, math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'media', 'arcade-v43-ink', 'shot-art.webp')
CELL, U, SS, COLS = 192, 60, 3, 8
RISERS = 'media/arcade-v43-ink/risers/'
M0 = 'r96/runtime-text/assets/'

# 이름: 어디서, 파일, 도는 각(반시계), 자리. 자리는 u 단위로
#   fit = [x0, y0, x1, y1] 안에 제 비율로 맞춘다 / head = (높이, 오른쪽 끝, 위아래 치우침): 머리를 판정점에 두고 꼬리는 뒤로 흘려 칸 끝에서 사라지게 한다
OWN = {
    'bell': ('bell', 0, [-1.0, -1.16, 1.0, 1.1], .96),
    'coin': ('coin', 0, [-.92, -.92, .92, .92], .92),
    'skull': ('skull', 0, [-.98, -1.12, .98, 1.12], .62),
    'crown': ('crown', 0, [-1.12, -1.18, 1.12, .72], .96),
    'hourglass': ('hourglass', 0, [-1.0, -1.22, 1.0, 1.22], .6),
    'key': ('key', 90, [-1.4, -.66, 1.4, .66], .98),
    'lips': ('lips', 0, [-1.04, -.86, 1.04, .86], .8),
    'mask': ('mask', 0, [-.95, -1.18, .95, 1.18], .46),
    'pennon': ('spear', -90, [-1.5, -.62, 1.5, .62], .98),
    'rose': ('rose', 0, [-1.12, -1.0, 1.12, 1.0], 1),
    'sword': ('sword', -90, [-1.5, -.62, 1.5, .62], .62),
}
FLOWER = (.41, .235, .4, .245)  # 장미: 꽃송이만(가운데와 반지름, 그림 비율)
HEAVY = {'key': 3.4}
FILL = {'mask': .5, 'skull': .56, 'hourglass': .4, 'lips': .6, 'sword': .5, 'bell': .48, 'coin': .5, 'rose': .46}  # 화면용 그림에서 비워 둔 흰 속은 잿빛으로 메운다(탄은 속이 비면 안 된다)
STOUT = {'sword': 1.45, 'pennon': 1.3}  # 가늘어서 판정이 비어 보이는 것은 폭만 두껍게
PAINTED = {
    'drop': ('m0', 'r912/pj09b-fly.webp', (8, 2), 0, (1.42, .82, 0), .19),
    'needle': ('m0', 'r912/pj09c-fly.webp', (8, 1), 0, (1.02, 1.34, 0), .21),
    'bolt': ('m0', 'r912/pj04-fly.webp', (8, 2), 0, (1.3, 1.28, 0), .19),
    'flame': ('m0', 'r535/hunter-fire-arrowhead.webp', (6, 2), 0, (1.5, .82, 0), .19),
    'eye': ('m0', 'r1119/fx-eye-flight.webp', (8, 0), 0, (1.6, 1.5, 0), .19),
    'talisman': ('m0', 'r843/clue-talisman.webp', (1, 0), 108, (1.02, 1.05, 0), .20),
    'blaze': ('repo', 'media/weapon-v13/skull.webp', (1, 0), 0, (1.86, .86, .04), .20),
    'fist': ('repo', 'media/weapon-v13/hand.webp', (1, 0), 0, (1.8, 1.02, 0), .22),
}


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def blur(a, r):
    return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)), np.float32) / 255


def body(im, cut=90):
    """가장 큰 덩이만 남긴다: 떨어진 부스러기는 한지 테를 두르면 작은 탄으로 보인다. 덩이는 작은 그림에서 찾는다."""
    k = max(1, math.ceil(max(im.size) / 128))
    a = im.getchannel('A')
    left = np.asarray(a.reduce(k)) > cut
    best, size = None, 0
    while left.sum() > max(8, size):
        seed = np.zeros_like(left)
        ys, xs = np.nonzero(left)
        seed[ys[len(ys) // 2], xs[len(xs) // 2]] = True
        while True:  # 이웃으로 번지기
            grow = seed.copy()
            grow[1:] |= seed[:-1]
            grow[:-1] |= seed[1:]
            grow[:, 1:] |= seed[:, :-1]
            grow[:, :-1] |= seed[:, 1:]
            grow &= left
            if (grow == seed).all():
                break
            seed = grow
        if seed.sum() > size:
            best, size = seed, seed.sum()
        left = left & ~seed
    keep = Image.fromarray((best * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).resize((best.shape[1] * k, best.shape[0] * k), Image.BILINEAR).crop((0, 0) + im.size)
    out = im.copy()
    out.putalpha(Image.fromarray(np.minimum(np.asarray(a), np.asarray(keep))))
    return out


def ink(im, mean):
    """색이 있는 원화를 먹 농담으로: 밝기 폭을 편 뒤 결을 세우고, 평균 짙기를 맞춘다. 왼쪽 위가 밝다."""
    p = np.asarray(im.convert('RGBA'), np.float32) / 255
    a, L = p[..., 3], p[..., 0] * .34 + p[..., 1] * .5 + p[..., 2] * .16
    on = a > .5
    lo, hi = np.percentile(L[on], [3, 98])
    n = np.clip((L - lo) / max(.05, hi - lo), 0, 1)
    n = np.clip(n + .75 * (n - blur(np.where(a > .02, n, n[on].mean()), 2.4)), 0, 1)
    y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]].astype(np.float32)
    light = .78 + .44 * (1 - (x / a.shape[1] + y / a.shape[0]) / 2)
    pool = 1 - .42 * (1 - smooth(.55, .98, blur(on.astype(np.float32), 3)))  # 가장자리에 먹이 고인다
    g = 1.0
    for _ in range(40):  # 평균 짙기에 맞는 감마
        v = (.045 + .8 * n ** g * light) * pool
        m = float(v[on].mean())
        if abs(m - mean) < .003:
            break
        g *= 1.06 if m > mean else .95
    return gray(v, a ** .85)


def gray(v, a):
    out = np.empty(v.shape + (4,), np.uint8)
    out[..., :3] = (np.clip(v, 0, 1) * 255).round().astype(np.uint8)[..., None]
    out[..., 3] = (np.clip(a, 0, 1) * 255).round().astype(np.uint8)
    return Image.fromarray(out, 'RGBA')


def trim(im):
    b = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    return im.crop(b) if b else im


def small(im, w, h):
    return im.convert('RGBa').resize((max(1, round(w)), max(1, round(h))), Image.LANCZOS).convert('RGBA')


def fit(im, box):
    x0, y0, x1, y1 = [v * U + CELL / 2 for v in box]
    k = min((x1 - x0) / im.width, (y1 - y0) / im.height)
    r = small(im, im.width * k, im.height * k)
    cell = Image.new('RGBA', (CELL, CELL))
    cell.paste(r, (round((x0 + x1 - r.width) / 2), round((y0 + y1 - r.height) / 2)))
    return cell


def head(im, spec):
    tall, right, dy = spec
    k = tall * U / im.height
    r = small(im, im.width * k, tall * U)
    cell = Image.new('RGBA', (CELL, CELL))
    x = round(CELL / 2 + right * U - r.width)
    y = round(CELL / 2 + dy * U - r.height / 2)
    part = r.crop((max(0, -x), 0, r.width, r.height))
    cell.paste(part, (max(0, x), y))
    if x < 6:  # 칸보다 긴 꼬리는 불꽃처럼 갈라지며 뾰족하게 스러진다(곧게 자르면 상자로 보인다)
        yy, xx = np.mgrid[0:CELL, 0:CELL].astype(np.float32)
        q = (yy - y - r.height / 2) / (r.height / 2)
        lick = 6 + 58 * np.abs(q + .12 * np.sin(q * 5)) ** 1.3 + 13 * np.sin(yy * .47) + 7 * np.sin(yy * 1.13 + 2)
        a = np.asarray(cell.getchannel('A'), np.float32) * smooth(lick - 3, lick + 12, xx) * smooth(1, 6, xx)
        cell.putalpha(Image.fromarray(a.astype(np.uint8)))
    return cell


def inside(a):
    """바깥에서 닿지 않는 속(실루엣 안쪽)을 1 로."""
    a = np.pad(a, 16)  # 칸 끝까지 닿는 그림도 바깥이 둘레를 돌 수 있게
    wall = np.asarray(Image.fromarray(((a > .4) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(13))) > 0
    out = np.zeros_like(wall)
    out[0] = out[-1] = out[:, 0] = out[:, -1] = True
    while True:
        g = out.copy()
        g[1:] |= out[:-1]
        g[:-1] |= out[1:]
        g[:, 1:] |= out[:, :-1]
        g[:, :-1] |= out[:, 1:]
        g &= ~wall
        if (g == out).all():
            break
        out = g
    return blur(np.asarray(Image.fromarray((~out * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(13)), np.float32) / 255, .8)[16:-16, 16:-16]


def own(name):
    file, turn, box, dark = OWN[name]
    im = Image.open(os.path.join(ROOT, RISERS, file + '.webp')).convert('RGBA')
    im = trim(im.crop((0, 0, im.width // 2, im.height)))
    if name == 'rose':
        y, x = np.mgrid[0:im.height, 0:im.width] / np.array([im.height, im.width], np.float32)[:, None, None]
        q = np.sqrt(((x - FLOWER[0]) / FLOWER[2]) ** 2 + ((y - FLOWER[1]) / FLOWER[3]) ** 2)
        im.putalpha(Image.fromarray((np.asarray(im.getchannel('A')) * smooth(1.03, .98, q)).astype(np.uint8)))
    im = trim(body(im))
    if turn:
        im = trim(im.rotate(turn, Image.BICUBIC, expand=True))
    if name in STOUT:
        im = small(im, im.width, im.height * STOUT[name])
    p = np.asarray(fit(im, box), np.float32) / 255
    L, a = p[..., 0] * .3 + p[..., 1] * .59 + p[..., 2] * .11, p[..., 3]
    if name in FILL:
        full = np.maximum(a, inside(a))
        L, a = (L * a + FILL[name] / dark * (1 - a) * full) / np.maximum(full, 1e-3), full
    if name in HEAVY:  # 가는 선만 남는 그림은 둘레에 먹을 둘러 멀리서도 까만 덩이로 읽히게 한다(1-2 26차 심사 UX: 열쇠 탄이 선화라 바닥에 묻혔다)
        full = np.maximum(a, smooth(.07, .2, blur(a, HEAVY[name])))
        L, a = (L * a + .03 / dark * (1 - a) * full) / np.maximum(full, 1e-3), full
    im = gray(np.clip(L * 1.02 - .015, 0, 1) * dark, a)
    if name == 'coin':  # 엽전의 네모 구멍은 한지가 비쳐야 돈으로 읽힌다
        x, y = canvas()
        im = paint(im, smooth(.15, .13, np.maximum(np.abs(x), np.abs(y))), 224)
    return im


def painted(name, m0):
    where, file, (n, i), turn, spec, mean = PAINTED[name]
    im = Image.open(os.path.join(m0, M0, file) if where == 'm0' else os.path.join(ROOT, file)).convert('RGBA')
    if n > 1:
        c = im.width // n
        im = im.crop((i * c, 0, i * c + c, c))
    if turn:
        im = im.rotate(turn, Image.BICUBIC, expand=True)
    im = trim(body(im, 150 if name == 'eye' else 90))
    im = ink(head(im, spec), mean)
    if name == 'talisman':  # 부적의 글씨: 한지빛 붓 몇 획(읽히는 글자가 아니다)
        w = Image.new('L', (CELL * SS, CELL * SS))
        d = ImageDraw.Draw(w)
        t = np.linspace(0, 1, 160)
        px, py = -.46 + 1.3 * t - .2 * np.sin(t * math.tau * 2.5), .02 + .24 * (1 - .3 * t) * np.cos(t * math.tau * 2.5)  # 한 붓으로 이어 돌린 고리
        for i in range(159):
            d.line([at(px[i], py[i]), at(px[i + 1], py[i + 1])], fill=215, width=round((.05 + .035 * abs(math.sin(i * .16))) * U * SS))
        k = np.asarray(w.resize((CELL, CELL), Image.LANCZOS), np.float32)[..., None] / 255
        p = np.asarray(im, np.float32).copy()
        p[..., :3] = p[..., :3] * (1 - k) + 214 * k
        im = Image.fromarray(p.clip(0, 255).astype(np.uint8), 'RGBA')
    return im


# ── 깎아 낸 그림 ──
def canvas():
    n = CELL * SS
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    return (x - n / 2) / (U * SS), (y - n / 2) / (U * SS)


def at(x, y):
    n = CELL * SS
    return x * U * SS + n / 2, y * U * SS + n / 2


def draw(fn):
    n = CELL * SS
    im = Image.new('L', (n, n))
    fn(ImageDraw.Draw(im))
    return np.asarray(im, np.float32) / 255


def poly(points):
    return draw(lambda d: d.polygon([at(*p) for p in points], fill=255))


def curve(p0, p1, p2, n=40):
    return [((1 - t) ** 2 * p0[0] + 2 * t * (1 - t) * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * t * (1 - t) * p1[1] + t * t * p2[1]) for t in np.linspace(0, 1, n)]


def half(im):
    return im.convert('RGBa').resize((CELL, CELL), Image.LANCZOS).convert('RGBA')


def haze(a, r):
    """소수점까지 지키는 번짐(높이는 8비트로 다루면 면에 계단이 진다)."""
    n = a.shape[0]
    f = np.fft.rfft2(a)
    k = np.exp(-2 * (math.pi * r) ** 2 * (np.fft.fftfreq(n)[:, None] ** 2 + np.fft.rfftfreq(n)[None] ** 2))
    return np.fft.irfft2(f * k, a.shape).astype(np.float32)


def bristle(n, angle, seed=5):
    """마른 붓이 스친 결(0~1): 한쪽으로 길게 끊기는 털 자국. 밝은 곳을 매끈하게 밝히지 않고 이 결로 긁어 낸다."""
    key = (n, round(angle, 2), seed)
    if key not in bristle.kept:
        f = np.fft.rfft2(np.random.default_rng(seed).standard_normal((n, n)).astype(np.float32))
        fy, fx = np.fft.fftfreq(n)[:, None], np.fft.rfftfreq(n)[None]
        along, across = fx * math.cos(angle) + fy * math.sin(angle), -fx * math.sin(angle) + fy * math.cos(angle)
        a = np.fft.irfft2(f * np.exp(-2 * math.pi ** 2 * ((along * 13 * SS) ** 2 + (across * .85 * SS) ** 2)), (n, n))
        bristle.kept[key] = np.argsort(np.argsort(a, axis=None)).reshape(n, n).astype(np.float32) / (n * n)  # 고르게 편 값
    return bristle.kept[key]


bristle.kept = {}


def carve(mask, groove, base=.13, bright=.5, spec=.55, bulge=(3, 7, 14, 24), power=26, mean=.17):
    """실루엣(mask)을 부풀려 덩이로 만들고, 결(groove 0~1)을 파낸 뒤 왼쪽 위의 밝은 면을 마른 붓결로 긁어 낸다.
    매끈한 반사광은 쇠나 플라스틱으로 보였다(12-31): 빛은 옅은 농담 한 겹과 끊기는 붓결로만 낸다."""
    h = sum(haze(mask, r * SS) * mask for r in bulge) / len(bulge)
    h = np.sqrt(np.clip(h, 0, 1)) - .10 * groove
    gy, gx = np.gradient(haze(h, 1.0 * SS))
    k = U * SS * .55
    nx, ny, nz = -gx * k, -gy * k, np.ones_like(gx)
    s = np.sqrt(nx * nx + ny * ny + nz * nz)
    nx, ny, nz = nx / s, ny / s, nz / s
    lx, ly, lz = -.52, -.62, .59
    d = np.clip(nx * lx + ny * ly + nz * lz, 0, 1)
    hair = bristle(mask.shape[0], -.62)
    lit = np.clip((d - .52) / .44, 0, 1)
    dry = np.clip((hair - 1 + .74 * lit) / .16, 0, 1) * lit ** .6 * (bright * .8 + spec * .22)
    stain = .5 + .5 * np.clip((haze(hair, 7 * SS) - .5) * 9, -1, 1)
    v = (.05 + base * (.35 + .45 * d + .35 * stain) + bright * .16 * d ** 2.4 + dry) * (1 - .72 * groove)
    return ink(half(gray(v, mask)), mean)


def fang():
    x, y = canvas()
    up = curve((1.42, .5), (.86, -.52), (-.42, -.66)) + curve((-.42, -.66), (-.98, -.72), (-1.2, -.42))
    root = curve((-1.2, -.42), (-1.02, -.1), (-1.24, .22))
    low = curve((-1.24, .22), (-.8, .44), (-.3, .3)) + curve((-.3, .3), (.66, .1), (1.42, .5))
    m = poly(up + root + low)
    q = np.hypot(x - .2, y - 2.1)
    groove = np.clip(np.sin(q * 21 + .6 * np.sin(x * 4)) - .72, 0, 1) * 1.6 * smooth(.35, -.9, x)
    gum = smooth(-.62, -.84, x + .1 * np.sin(y * 9)) * .75  # 뿌리는 어둡다
    crack = np.exp(-((y + .28 - .16 * x + .05 * np.sin(x * 11)) / .018) ** 2) * smooth(-.8, -.4, x) * smooth(.5, .1, x)
    return carve(m, np.clip(groove + gum + crack, 0, 1), base=.12, bright=.62, spec=.7, power=40)


def thorn():
    x, y = canvas()
    up = curve((1.44, .3), (.6, -.12), (.02, -.3)) + curve((.02, -.3), (-.5, -.5), (-.86, -.98))
    back = curve((-.86, -.98), (-1.28, -.4), (-1.2, .1)) + curve((-1.2, .1), (-1.16, .56), (-.8, .92))
    low = curve((-.8, .92), (-.42, .56), (.1, .42)) + curve((.1, .42), (.7, .3), (1.44, .3))
    m = poly(up + back + low)
    flow = y - .16 * (1.44 - x) * np.sign(y - .1) * 0
    fiber = np.clip(np.sin((flow - .12) * (30 + 14 * smooth(-1, 1.2, x)) + 1.6 * np.sin(x * 4.1)) - .5, 0, 1) * 1.3 * smooth(1.1, -.3, x)
    split_ = np.exp(-((y - .1 - .09 * np.sin(x * 5)) / .03) ** 2) * smooth(-1.1, -.7, x) * smooth(.35, -.1, x)
    scar = np.exp(-(((x + .86) / .2) ** 2 + ((y - .04) / .34) ** 2)) * (.5 + .5 * np.cos(np.hypot(x + .86, (y - .04) * .7) * 40))
    return carve(m, np.clip(fiber * .8 + split_ + scar, 0, 1), base=.12, bright=.5, spec=.5)


def hook():
    x, y = canvas()
    out = curve((1.24, -.9), (1.02, .54), (-.34, .84)) + curve((-.34, .84), (-1.1, .88), (-1.18, .1))
    inn = curve((-1.18, .1), (-.9, -.2), (-.52, -.06)) + curve((-.52, -.06), (.52, .2), (1.24, -.9))
    m = poly(out + inn)
    q = np.hypot(x - .1, y + .9)
    rings = np.exp(-((((q - .95) * 9 + 1.5 * x) % 1 - .5) / .13) ** 2) * smooth(.35, -.75, x)
    ridge = np.exp(-((q - 1.33) / .03) ** 2) * smooth(-.7, .2, x)
    return carve(m, np.clip(rings * .75 + ridge * .5, 0, 1), base=.12, bright=.55, spec=.6)


def horn():
    """비틀린 뿔 하나. 두 뿔을 맞물린 집게 모양은 어느 쪽으로 나는지 읽히지 않았다(12-25 심사) → 굵은 뿌리에서 끝으로 가며 휘감기고 끝이 나는 쪽을 가리킨다."""
    x, y = canvas()
    t = np.clip((x + 1.2) / 2.66, 0, 1)
    mid = .05 + .22 * np.sin((x + 1.2) * 3.1 + .5) * (1 - t) ** .6
    wide = .56 * (1 - t) ** .72 + .012
    q = (y - mid) / wide
    turn = x * 1.75 - .42 * np.clip(q, -1.1, 1.1)  # 마디가 비스듬히 휘감는다
    knot = .5 + .5 * np.cos(turn * math.tau)
    body_ = smooth(.03, -.03, (np.abs(q) - 1 - .09 * (knot - .4) * smooth(1.1, .4, x)) * wide * 1.6) * smooth(-1.2, -1.17, x) * smooth(1.47, 1.44, x)
    crown_ = smooth(.03, -.03, np.hypot((x + 1.14 + .04 * np.sin(y * 15)) / .22, (y - .13) / (.66 + .03 * np.sin(x * 40 + y * 9))) - 1)  # 뿌리의 굳은살 고리
    m = np.maximum(body_, crown_)
    seam = smooth(.34, .06, knot) * smooth(1.3, .6, x) * smooth(-1.0, -.84, x)
    grain_ = np.clip(np.sin(q * 11 + turn * 2) - .8, 0, 1) * smooth(.9, 0, x)
    neck = np.exp(-((x + .9 + .06 * q * q) / .04) ** 2)
    return carve(m, np.clip(seam + grain_ + neck, 0, 1), base=.12, bright=.62, spec=.7, power=34, mean=.18)


def scythe():
    """낫날: 두꺼운 등이 판정점을 덮고, 안쪽 날이 하얗게 선다. 돌며 난다."""
    x, y = canvas()
    x, y = x - .06, y - .4  # 판정점이 날의 두꺼운 등 위에 오게
    m = smooth(.012, -.012, np.hypot(x + .02, y - .06) - 1.12) * smooth(-.012, .012, np.hypot((x - .5) * .98, y - .62) - .92)
    m = m * smooth(-.012, .012, x + y * .2 + 1.02)
    stub = poly([(px + .06, py + .4) for px, py in ((-.98, .5), (-.5, .22), (-.3, .5), (-.74, 1.06), (-1.04, 1.02))])  # 자루를 끼우는 목
    q = np.hypot((x - .5) * .98, y - .62)
    edge = np.exp(-((q - .955) / .022) ** 2)
    hone = np.clip(np.sin(np.arctan2(y - .62, x - .5) * 46 + q * 9) - .72, 0, 1) * smooth(1.18, .98, q) * 1.6
    fuller = np.exp(-((q - 1.24) / .03) ** 2)
    wrap = np.clip(np.sin((x * .84 + y * .54) * 44) - .1, 0, 1) * stub
    im = np.asarray(carve(np.maximum(m, stub), np.clip(hone * .5 + fuller * .7 + wrap, 0, 1), base=.12, bright=.5, spec=.7, mean=.18), np.float32).copy()
    k = np.asarray(Image.fromarray((np.clip(edge * m, 0, 1) * 255).astype(np.uint8)).resize((CELL, CELL), Image.LANCZOS), np.float32)[..., None] / 255
    im[..., :3] = im[..., :3] * (1 - .8 * k) + 236 * .8 * k
    return Image.fromarray(im.clip(0, 255).astype(np.uint8), 'RGBA')


def fly():
    """위에서 본 파리: 배에 마디, 가슴에 털줄, 큰 겹눈 둘, 뒤로 접은 날개 두 장(비친다), 다리 여섯."""
    x, y = canvas()

    def legs(d):
        for side in (-1, 1):
            for x0, xk, yk, x1, y1 in ((.42, .64, .46, .98, .74), (.2, .1, .64, .0, 1.02), (.02, -.4, .52, -.78, .96)):
                d.line([at(px, py * side) for px, py in ((x0, .16), (xk, yk), (x1, y1))], fill=255, width=round(.06 * U * SS), joint='curve')
    ell = lambda cx, cy, rx, ry: smooth(1.03, .97, np.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2))
    abdomen, thorax, skull = ell(-.52, 0, .62, .38), ell(.22, 0, .42, .37), ell(.72, 0, .2, .27)
    eyes = np.maximum(ell(.8, -.2, .2, .18), ell(.8, .2, .2, .18))
    band = np.exp(-(((x + 1.02) * 5.4 % 1 - .5) / .16) ** 2) * abdomen * (x < -.14)
    hair = np.clip(np.sin(y * 42) - .2, 0, 1) * thorax * .7
    facet = (np.sin(x * 95) * np.sin(y * 95) > .1) * eyes * .5
    solid = carve(np.maximum.reduce([abdomen, thorax, skull, eyes, draw(legs)]), np.clip(band + hair + facet, 0, 1), base=.11, bright=.44, spec=.85, bulge=(2, 5, 9))
    wing, vein = np.zeros_like(x), np.zeros_like(x)
    for side in (-1, 1):
        t = math.pi - .46 * side
        px, py = (x - .24) * math.cos(t) + (y - .16 * side) * math.sin(t), -(x - .24) * math.sin(t) + (y - .16 * side) * math.cos(t)
        w = smooth(1.03, .97, np.sqrt(((px - .72) / .74) ** 2 + (py / (.1 + .27 * np.clip(px / 1.2, 0, 1) ** .7)) ** 2))
        wing = np.maximum(wing, w)
        vein = np.maximum(vein, w * np.maximum.reduce([np.exp(-((py - k * px * .26) / .016) ** 2) for k in (-.8, -.25, .3, .85)]))
    edge = wing * (1 - blur(wing, 2.2 * SS)) * 2.2
    out = Image.new('RGBA', (CELL, CELL))
    out.alpha_composite(solid)
    out.alpha_composite(half(gray(np.full(x.shape, .13), np.clip(wing * .42 + vein * .5 + edge * .8, 0, .92))))
    return out


def split():
    """곧 갈라질 알: 가운데가 들쭉날쭉 쪼개져 두 쪽이 벌어졌다. 윤곽만으로도 온전한 구슬과 갈린다."""
    x, y = canvas()
    zig = .15 * (2 * np.abs(((x * 1.55 + .2) % 1) * 2 - 1) - 1)
    m, crack = np.zeros_like(x), np.zeros_like(x)
    for side in (-1, 1):
        cx, cy = .07 * side, .17 * side
        a = np.arctan2(y - cy, x - cx)
        disc = smooth(.012, -.012, np.hypot(x - cx, y - cy) - .88 * (1 + .025 * np.sin(3 * a + side)))
        m = np.maximum(m, disc * smooth(-.012, .012, (y - zig) * side - .12))
    r = np.random.default_rng(23)

    def cracks(d):
        for px, py, ang in ((-.42, -.3, -2.1), (.34, -.36, -1.1), (-.2, .34, 2.0), (.5, .4, .9)):
            w = .05
            for _ in range(5):
                ang += r.uniform(-.5, .5)
                qx, qy = px + math.cos(ang) * .12, py + math.sin(ang) * .12
                d.line([at(px, py), at(qx, qy)], fill=255, width=max(2, round(w * U * SS)))
                px, py, w = qx, qy, w * .72
    crack = draw(cracks) * m
    edge = np.clip(1 - np.abs(np.abs(y - zig) - .15) / .05, 0, 1) * m  # 쪼개진 단면이 하얗게 선다
    im = carve(m, blur(crack, 1.2 * SS), base=.12, bright=.36, spec=.8, power=34, mean=.12)
    return paint(im, np.clip(crack * .75 + edge * .55, 0, 1), 214)


def web():
    """거미줄 매듭: 가운데 먹 매듭에서 줄이 뻗고, 줄 사이는 먹물 막이 비친다(검은 것 = 위험)."""
    x, y = canvas()
    r = np.random.default_rng(5)
    ang = [i / 8 * math.tau + .2 + r.uniform(-.1, .1) for i in range(8)]
    far = [1.12 + r.uniform(-.1, .14) for _ in ang]

    def arc(d, i, q, width):
        j = (i + 1) % 8
        a, b = ang[i], ang[j] + (math.tau if j == 0 else 0)
        p, e = (math.cos(a) * q * far[i], math.sin(a) * q * far[i]), (math.cos(b) * q * far[j], math.sin(b) * q * far[j])
        c = (math.cos((a + b) / 2) * q * .74, math.sin((a + b) / 2) * q * .74)
        d.line([at(*v) for v in curve(p, c, e, 18)], fill=255, width=round(width * U * SS), joint='curve')

    def threads(d):
        for a, f in zip(ang, far):
            for k in range(12):  # 가운데로 올수록 굵다
                q0, q1 = k / 12 * f, (k + 1) / 12 * f
                d.line([at(math.cos(a) * q0, math.sin(a) * q0), at(math.cos(a) * q1, math.sin(a) * q1)], fill=255, width=round((.15 - .09 * k / 12) * U * SS))
        for q, w in ((.98, .055), (.76, .06), (.55, .07)):
            for i in range(8):
                arc(d, i, q, w)
        for q in (.98, .76):
            for a, f in zip(ang, far):
                cx, cy = at(math.cos(a) * q * f, math.sin(a) * q * f)
                s = .062 * U * SS
                d.ellipse([cx - s, cy - s, cx + s, cy + s], fill=255)

    def film(d):
        pts = []
        for i in range(8):
            j = (i + 1) % 8
            a, b = ang[i], ang[j] + (math.tau if j == 0 else 0)
            pts += curve((math.cos(a) * .98 * far[i], math.sin(a) * .98 * far[i]), (math.cos((a + b) / 2) * .73, math.sin((a + b) / 2) * .73), (math.cos(b) * .98 * far[j], math.sin(b) * .98 * far[j]), 18)
        d.polygon([at(*p) for p in pts], fill=255)
    knot = smooth(.02, -.02, np.hypot(x, y) - .36 * (1 + .06 * np.sin(np.arctan2(y, x) * 3 + 1)))
    wrap = np.clip(np.sin((x * .8 + y * .6) * 62 + 2.4 * np.sin((x * .6 - y * .8) * 9)) - .5, 0, 1) * knot * .7
    line = np.maximum(draw(threads), knot)
    top = carve(line, wrap, base=.12, bright=.42, spec=.7, bulge=(1.5, 3, 8))
    q = np.hypot(x, y)
    out = half(gray(.1 + .1 * smooth(.3, 1.0, q), draw(film) * (.9 - .34 * smooth(.45, 1.0, q))))
    out.alpha_composite(top)
    return out


def paint(im, k, tone=226):
    """먹 위에 한지빛 획을 얹는다(k 는 0~1, SS 배 크기)."""
    k = np.asarray(Image.fromarray((np.clip(k, 0, 1) * 255).astype(np.uint8)).resize((CELL, CELL), Image.LANCZOS), np.float32)[..., None] / 255
    p = np.asarray(im, np.float32).copy()
    p[..., :3] = p[..., :3] * (1 - k) + tone * k
    return Image.fromarray(p.clip(0, 255).astype(np.uint8), 'RGBA')


def leaf():
    """마른 잎: 톱니 가장자리, 휜 잎맥, 한쪽이 말려 어둡다."""
    x, y = canvas()
    t = np.clip((x + 1.2) / 2.56, 0, 1)
    mid = .16 * np.sin(t * 3.1) - .06
    wide = .84 * np.clip(np.sin(t ** .78 * math.pi), 0, 1) ** .82
    saw = 1 + .07 * ((t * 13) % 1 - .5) * np.sin(t * math.pi)
    q = (y - mid) / np.maximum(wide * saw, 1e-3)
    m = smooth(1.02, .98, np.abs(q)) * (x > -1.2) * (x < 1.36)
    stem = draw(lambda d: d.line([at(*p) for p in curve((-1.52, .2), (-1.3, .02), (-1.0, .0))], fill=255, width=round(.085 * U * SS), joint='curve'))
    rib = np.exp(-((y - mid) / .022) ** 2) * m
    side = np.zeros_like(x)
    for i in range(6):
        c = -.92 + i * .34
        side = np.maximum(side, np.exp(-(((x - c) - np.abs(y - mid) * (.8 - .3 * np.abs(q))) / .02) ** 2) * m * smooth(1, .72, np.abs(q)))
    im = carve(np.maximum(m, stem), np.clip(side * .6 + rib * .4, 0, 1), base=.12, bright=.52, spec=.45, bulge=(2, 5, 10, 18), mean=.2)
    shade = np.asarray(Image.fromarray((np.clip(.7 + .3 * smooth(.6, -.3, q), 0, 1) * 255).astype(np.uint8)).resize((CELL, CELL), Image.BILINEAR), np.float32)[..., None] / 255
    p = np.asarray(im, np.float32).copy()
    p[..., :3] *= shade
    return paint(Image.fromarray(p.astype(np.uint8), 'RGBA'), np.maximum(rib * .8, side * .42), 214)


def feather():
    """깃: 깃대에서 가는 깃가지가 비스듬히 눕고, 두 곳이 갈라졌다."""
    x, y = canvas()
    r = np.random.default_rng(11)
    bend = lambda t: .2 * math.sin(t * 2.6) - .1

    def barbs(d):
        for i in range(210):
            t = .18 + .82 * i / 209
            x0, y0 = -1.36 + 2.7 * t, bend(t)
            for side in (-1, 1):
                gap = min(abs(t - .42 - .03 * side), abs(t - .7 + .05 * side))
                w = .62 * math.sin(min(1, t * 1.02) ** .62 * math.pi) ** .7 * (1 if side < 0 else .82)
                w *= (.45 + .55 * min(1, gap / .05)) * r.uniform(.93, 1.04)
                if w <= .03:
                    continue
                pts = curve((x0, y0), (x0 - w * .3, y0 + side * w * .72), (x0 - w * 1.02, y0 + side * w), 9)
                d.line([at(*p) for p in pts], fill=255, width=round(.036 * U * SS))
    vane = draw(barbs)
    shaft = draw(lambda d: [d.line([at(-1.48 + 2.79 * k / 40, bend(max(0, (k - 1) / 38))), at(-1.48 + 2.79 * (k + 1) / 40, bend(max(0, k / 38)))], fill=255, width=round((.1 - .075 * k / 40) * U * SS)) for k in range(40)])
    comb = np.clip(np.sin((x + np.abs(y - .05) * .95) * 58) - .1, 0, 1) * vane
    im = carve(np.maximum(vane, shaft), comb * .8, base=.12, bright=.5, spec=.4, bulge=(1.5, 4, 9), mean=.15)
    return paint(im, shaft * .72 * smooth(-1.6, -.6, x), 214)


def moon():
    """그믐달: 두꺼운 배가 판정점을 덮고, 안쪽 가장자리만 빛난다."""
    x, y = canvas()
    x = x + .42
    r = np.random.default_rng(3)
    m = smooth(.012, -.012, np.hypot(x, y) - 1.12) * smooth(-.012, .012, np.hypot(x + .62, y) - .84)
    pit = np.zeros_like(x)
    for _ in range(11):
        a, q, s = r.uniform(-1.2, 1.2), r.uniform(.42, 1.0), r.uniform(.04, .11)
        d = np.hypot(x - q * math.cos(a), y - q * math.sin(a)) / s
        pit = np.maximum(pit, np.clip(1.1 - d, 0, 1) - .8 * np.exp(-((d - 1.12) / .2) ** 2))
    im = carve(m, np.clip(pit, -1, 1) * .5, base=.13, bright=.46, spec=.4, mean=.16)
    glow = np.exp(-((np.hypot(x + .62, y) - .87) / .03) ** 2) * m
    return paint(im, glow * .85, 230)


def tube(cx, rx, ry, w):
    """둥근 쇠고리 하나의 높이(누운 타원 길을 따라 굵기 w)."""
    x, y = canvas()
    px, py = x - cx, y
    a = np.arctan2(py / ry, px / rx)
    for _ in range(3):  # 타원 위 가장 가까운 점
        ex, ey = rx * np.cos(a), ry * np.sin(a)
        dx, dy = -rx * np.sin(a), ry * np.cos(a)
        a = a + np.clip(((px - ex) * dx + (py - ey) * dy) / (dx * dx + dy * dy + 1e-3), -.4, .4)
    d = np.hypot(px - rx * np.cos(a), py - ry * np.sin(a))
    return np.sqrt(np.clip(1 - (d / w) ** 2, 0, 1)), smooth(1.03, .95, d / w)


def lit(h, m, k, groove, mean):
    gy, gx = np.gradient(haze(h, .8 * SS))
    nx, ny, nz = -gx * k, -gy * k, np.ones_like(gx)
    s = np.sqrt(nx * nx + ny * ny + nz * nz)
    d = np.clip((nx * -.52 + ny * -.62 + nz * .59) / s, 0, 1)
    sp = np.clip((nx * -.52 + ny * -.62 + nz * 1.59) / s / 1.785, 0, 1) ** 30
    back = np.clip((nx * .6 + ny * .62) / s, 0, 1) ** 3 * .2
    return ink(half(gray((.04 + .1 * d + .46 * d ** 3 + .7 * sp + back) * (1 - .55 * groove), m)), mean)


def chain():
    """맞물린 쇠고리 둘: 위에서는 왼쪽이, 아래에서는 오른쪽이 앞이다. 녹이 슨 결."""
    x, y = canvas()
    r = np.random.default_rng(9)
    rust = haze(r.random(x.shape).astype(np.float32) - .5, 2.2 * SS)
    rust = np.clip(rust / rust.std() * .5 - .3, 0, 1)
    out = Image.new('RGBA', (CELL, CELL))
    parts = [tube(-.5, .62, .44, .2), tube(.5, .62, .44, .2)]
    for i, where in ((0, None), (1, None), (0, y < 0)):
        h, m = parts[i]
        im = lit(h, m, .2 * U * SS, rust * .8, .16)
        if where is not None:
            a = np.asarray(im.getchannel('A')) * (np.asarray(Image.fromarray((where * 255).astype(np.uint8)).resize((CELL, CELL))) > 127)
            im.putalpha(Image.fromarray(a.astype(np.uint8)))
        if i == 0 and where is not None or i == 1:  # 앞 고리가 뒤 고리에 드리운 그늘
            g = Image.new('RGBA', (CELL, CELL), (6, 5, 6, 0))
            a = np.minimum(np.asarray(im.getchannel('A').filter(ImageFilter.GaussianBlur(4)), np.float32) * .85, np.asarray(out.getchannel('A'), np.float32))
            g.putalpha(Image.fromarray(a.astype(np.uint8)))
            out.alpha_composite(g)
        out.alpha_composite(im)
    return out


def clock():
    """먹빛 시계: 두꺼운 테, 열두 눈금, 바늘 둘. 바늘과 눈금만 밝다."""
    x, y = canvas()
    q, a = np.hypot(x, y), np.arctan2(y, x)
    m = smooth(.012, -.012, q - 1.02)
    h = np.sqrt(np.clip(1 - ((q - .9) / .13) ** 2, 0, 1)) + .25 * smooth(.76, .7, q) * 0
    im = lit(h, m, .13 * U * SS, np.exp(-((q - .74) / .02) ** 2), .125)
    tick = np.zeros_like(x)
    for i in range(12):
        t = i / 12 * math.tau
        along, across = x * math.cos(t) + y * math.sin(t), -x * math.sin(t) + y * math.cos(t)
        tick = np.maximum(tick, smooth(.012, -.012, np.abs(across) - (.036 if i % 3 == 0 else .02)) * smooth(.0, .02, along - (.5 if i % 3 == 0 else .57)) * smooth(.68, .66, along))

    def hands(d):
        for t, n, w in ((-2.2, .4, .085), (-.62, .6, .06)):
            c, z = math.cos(t), math.sin(t)
            d.polygon([at(-.14 * c, -.14 * z), at(.1 * c - w * z, .1 * z + w * c), at(n * c, n * z), at(.1 * c + w * z, .1 * z - w * c)], fill=255)
    pin = smooth(.075, .06, q)
    crackle = np.exp(-((y - .5 * x - .16 + .05 * np.sin(x * 13)) / .011) ** 2) * (q < .74) * smooth(-.1, .2, x) * .5
    return paint(im, np.clip(tick * .8 + draw(hands) + pin + crackle, 0, 1), 222)


def facets(parts, edges, mean, seed=1):
    """벼린 면: 면마다 밝기가 다르고, 모서리는 가늘게 빛난다. parts = [(꼭짓점들, 밝기)], edges = [(점, 점, 굵기)]"""
    x, y = canvas()
    r = np.random.default_rng(seed)
    flat = haze(np.repeat(r.random((x.shape[0] // 8, x.shape[1])), 8, 0).astype(np.float32) - .5, .5 * SS)  # 숫돌 자국: 비스듬한 가는 결
    grain = np.asarray(Image.fromarray(flat).rotate(32, Image.BILINEAR), np.float32)
    grain = haze(grain, .5 * SS)
    grain = grain / grain.std() * .03
    v, m = np.zeros_like(x), np.zeros_like(x)
    for pts, tone in parts:
        k = poly(pts)
        cx, cy = np.mean([p[0] for p in pts]), np.mean([p[1] for p in pts])
        v = v * (1 - k) + k * tone * (1 + grain - .34 * ((x - cx) * .6 + (y - cy) * .8))
        m = np.maximum(m, k)
    im = ink(half(gray(v, m)), mean)
    line = draw(lambda d: [d.line([at(*a), at(*b)], fill=int(255 * k), width=max(2, round(w * U * SS))) for a, b, w, k in edges])
    return paint(im, line * .9, 230)


def facet():
    n, e, s_, w = (.04, -.82), (1.12, 0), (.04, .82), (-1.0, 0)
    c = (.12, -.06)
    return facets([([w, n, c], .34), ([n, e, c], .2), ([e, s_, c], .08), ([s_, w, c], .14)], [(w, c, .02, .5), (n, c, .035, .95), (c, e, .03, .8), (c, s_, .015, .3)], .115)


def scale():
    """귀갑: 거북 등딱지 한 조각. 앞뒤가 없는 여섯모라 겨눈 물방울과 헷갈리지 않는다."""
    x, y = canvas()
    d = np.maximum(np.abs(y) * 1.1547, np.abs(x) + np.abs(y) * .57735)
    m = smooth(.012, -.012, d - 1.04)
    line = lambda at_, w: np.exp(-((d - at_) / w) ** 2)
    ribs = np.zeros_like(x)
    for i in range(6):
        t = i * math.pi / 3
        along, across = x * math.cos(t) + y * math.sin(t), -x * math.sin(t) + y * math.cos(t)
        ribs = np.maximum(ribs, np.exp(-(across / .026) ** 2) * (along > .3))
    grow = np.clip(np.sin(d * 58) - .35, 0, 1) * smooth(.4, .5, d) * smooth(1.0, .9, d)
    im = carve(m, np.clip(line(.7, .03) + line(.38, .03) + ribs * smooth(.36, .4, d) + grow * .5, 0, 1), base=.12, bright=.46, spec=.6, bulge=(3, 7, 14), mean=.13)
    return paint(im, np.clip(line(.74, .014) * .5 + line(.42, .014) * .6, 0, 1) * m, 222)


def star():
    """육망성 표창: 여섯 날이 모두 두 면으로 벼려졌다."""
    parts, edges = [], []
    hub = (0, 0)
    for i in range(6):
        t = i / 6 * math.tau - math.pi / 2
        tip = (1.06 * math.cos(t), 1.06 * math.sin(t))
        l, r = [(.56 * math.cos(t + k), .56 * math.sin(t + k)) for k in (-math.pi / 6, math.pi / 6)]
        for p, k in ((l, -1), (r, 1)):
            a = t + k * .5 * math.pi * .5
            tone = .12 + .58 * max(0, math.cos(a) * -.62 + math.sin(a) * -.78) ** 1.2
            parts.append(([hub, p, tip], tone))
        edges.append((hub, tip, .026, .85))
    return facets(parts, edges, .17, 4)


def dagger():
    """쿠나이: 두 면으로 벼린 날, 끈 감은 자루, 고리. 가드는 두지 않는다(십자가로 읽힌다)."""
    x, y = canvas()
    tip, up, low, neck0, neck1 = (1.42, 0), (.0, -.42), (.0, .42), (-.36, -.12), (-.36, .12)
    blade = facets([([tip, up, neck0, (-.36, 0)], .56), ([tip, low, neck1, (-.36, 0)], .14)], [((-.3, 0), tip, .03, .85), (up, tip, .016, .5)], .18, 7)
    grip = poly([(-.98, -.1), (-.3, -.12), (-.3, .12), (-.98, .1)])
    wrap = np.clip(np.sin((x + y * .7) * 42) - .1, 0, 1) * grip
    h, ring = tube(-1.17, .16, .16, .075)
    out = Image.new('RGBA', (CELL, CELL))
    out.alpha_composite(lit(h, ring, .075 * U * SS, ring * 0, .17))
    out.alpha_composite(carve(grip, wrap, base=.12, bright=.5, spec=.4, bulge=(2, 4), mean=.14))
    out.alpha_composite(blade)
    return out


def gear():
    """무쇠 톱니바퀴: 큰 이 여덟, 두꺼운 테와 살 넷, 한지가 비치는 축 구멍. 작아져도 이가 세어진다."""
    x, y = canvas()
    q, a = np.hypot(x, y), np.arctan2(y, x)
    r = np.random.default_rng(21)
    pit = haze(r.random(x.shape).astype(np.float32) - .5, 1.6 * SS)
    pit = np.clip(pit / pit.std() * .45 - .35, 0, 1)
    turn = np.abs(((a / math.tau * 8 + .5) % 1) - .5) / 8 * math.tau * q  # 가까운 이의 한가운데에서 잰 길이
    tooth = smooth(.012, -.012, q - 1.08) * smooth(.012, -.012, turn - (.25 - .12 * (q - .74) / .34))
    m = np.maximum(tooth, smooth(.012, -.012, q - .78))
    spoke = np.minimum(np.abs(x * .924 + y * .383), np.abs(-x * .383 + y * .924))
    well = smooth(.36, .4, q) * smooth(.61, .57, q) * smooth(.085, .115, spoke)  # 살 사이의 우묵한 곳
    h = .55 * smooth(1.1, 1.0, q) * m * (1 - .75 * well) + .2 * np.exp(-((q - .69) / .07) ** 2) + .22 * np.exp(-((q - .3) / .08) ** 2)
    ring = np.exp(-((q - .785) / .016) ** 2) * .8 + np.exp(-((q - .4) / .014) ** 2) * .5
    im = lit(haze(h, 1.2 * SS), m, .3 * U * SS, np.clip(pit * .7 + ring + well * .55, 0, 1), .15)
    return paint(im, smooth(.2, .175, q), 224)


def nib():
    """붓촉: 대롱 테와 부푼 털, 젖은 끝. 곧 나를 다시 겨눌 탄이라 끝이 뾰족하다."""
    x, y = canvas()
    up = curve((-.6, -.25), (-.22, -.66), (.34, -.36)) + curve((.34, -.36), (.86, -.1), (1.46, 0))
    hair = poly(up + [(px, -py) for px, py in reversed(up)])
    tube = poly([(-1.36, -.23), (-.56, -.27), (-.56, .27), (-1.36, .23)])
    wide = np.interp(x, [-.6, -.22, .1, .34, .86, 1.46], [.26, .48, .5, .37, .13, .02])
    lines = np.clip(np.sin(y / wide * 15 + .8 * np.sin(x * 3.1)) - .15, 0, 1) * hair * smooth(1.5, .5, x)
    bands = sum(np.exp(-((x + k) / .022) ** 2) for k in (.62, .74, 1.24)) * tube
    im = carve(np.maximum(hair, tube), np.clip(lines * .85 + bands, 0, 1), base=.12, bright=.5, spec=.7, mean=.135)
    return paint(im, np.exp(-((x + .68) / .035) ** 2) * tube * .8, 214)


def missile():
    """쇠 포탄: 뾰족한 머리, 띠 둘, 뒤의 날개 셋, 짧은 불꼬리."""
    x, y = canvas()
    top = [(-.62, -.3), (.42, -.33)] + curve((.42, -.33), (1.0, -.3), (1.4, 0))
    shell = poly(top + [(px, -py) for px, py in reversed(top)])
    fins = np.maximum(poly([(-.34, -.24), (-.84, -.74), (-1.02, -.72), (-.8, -.2)]), poly([(-.34, .24), (-.84, .74), (-1.02, .72), (-.8, .2)]))
    mid = poly([(-.3, -.05), (-.98, -.09), (-.98, .09), (-.3, .05)])
    fire = np.zeros_like(x)
    for k, (off, n) in enumerate(((0, 1.5), (-.13, 1.2), (.13, 1.26))):
        w = .1 * np.clip((x + n) / (n - .62), 0, 1) ** .8
        fire = np.maximum(fire, smooth(.012, -.012, np.abs(y - off - .03 * np.sin(x * 14 + k * 2)) - w) * (x < -.6) * (x > -n))
    bands = sum(np.exp(-((x - k) / .022) ** 2) for k in (-.44, .3, .42)) * shell
    im = carve(np.maximum.reduce([shell, fins, mid, fire]), np.clip(bands + .5 * np.exp(-(np.abs(np.abs(y) - .06) / .012) ** 2) * mid, 0, 1), base=.12, bright=.5, spec=.8, mean=.135)
    return paint(im, np.exp(-((x - .36) / .03) ** 2) * shell * .75, 218)


CARVED = {'horn': horn, 'leaf': leaf, 'feather': feather, 'moon': moon, 'chain': chain, 'clock': clock, 'facet': facet, 'scale': scale, 'star': star, 'dagger': dagger, 'scythe': scythe, 'fang': fang, 'thorn': thorn, 'hook': hook, 'fly': fly, 'split': split, 'web': web, 'gear': gear, 'nib': nib, 'missile': missile}
ORDER = ['drop', 'needle', 'missile', 'bolt', 'flame', 'horn', 'fist', 'eye', 'bell', 'coin', 'crown', 'hourglass', 'key', 'lips', 'mask', 'rose', 'sword', 'pennon', 'scythe', 'talisman', 'fang', 'thorn', 'hook', 'fly', 'split', 'web', 'leaf', 'feather', 'moon', 'chain', 'clock', 'facet', 'scale', 'star', 'dagger', 'gear', 'skull', 'blaze', 'nib']


def build(m0):
    sheet = Image.new('RGBA', (COLS * CELL, -(-len(ORDER) // COLS) * CELL))
    for i, name in enumerate(ORDER):
        cell = own(name) if name in OWN else painted(name, m0) if name in PAINTED else CARVED[name]()
        sheet.paste(cell, (i % COLS * CELL, i // COLS * CELL))
    return sheet


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--m0', default=os.path.join(ROOT, '..', 'm0'))
    ap.add_argument('--out', default=OUT)
    ap.add_argument('--preview')
    a = ap.parse_args()
    im = build(a.m0)
    if a.preview:
        bg = Image.new('RGBA', im.size, (217, 211, 196, 255))
        bg.alpha_composite(im)
        bg.convert('RGB').save(a.preview, quality=92)
    else:
        im.save(a.out, 'WEBP', quality=90, alpha_quality=92, method=6)
        print(json.dumps(ORDER), im.size, os.path.getsize(a.out))
