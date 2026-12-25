#!/usr/bin/env python3
"""붓 도구 한 벌(brush-kit.webp)을 굽는다: 평붓 획·가는 획·끊긴 획·일원상(붓으로 그린 고리)·먹 얼룩·결 무늬·빛줄기·번진 띠.

공격 예고와 판정 도형이 점선 상자처럼 보이던 것(12-24 AAA 점검)을 붓 자국으로 바꾸는 재료다.
난수 씨앗이 고정되어 있어 다시 구워도 같은 그림이 나온다. 외부 그림은 쓰지 않는다.

  python3 tools/build-brush-kit-v43.py            # media/arcade-v43-ink/brush-kit.webp
  python3 tools/build-brush-kit-v43.py --preview out.png
자리(LAYOUT)를 바꾸면 src/ink-brush-v43.js 의 CELLS 도 함께 고친다(tests/arcade-v43-ink-brush.test.cjs 가 맞춰 본다).
"""
import argparse, json, os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'media', 'arcade-v43-ink', 'brush-kit.webp')
INK = (29, 26, 32)
SIZE = (1024, 1284)
LAYOUT = {
    'flat': [[2, 2, 156, 636], [162, 2, 156, 636], [322, 2, 156, 636]],
    'line': [[484, 2, 508, 26], [484, 30, 508, 26], [484, 58, 508, 26]],
    'broken': [[484, 86, 508, 26], [484, 114, 508, 26], [484, 142, 508, 26]],
    'enso': [[484, 172, 252, 252], [740, 172, 252, 252]],
    'blot': [[484, 428, 188, 188], [676, 428, 188, 188], [2, 642, 188, 188]],
    'wash': [[194, 640, 256, 256]],
    'grain': [[454, 640, 128, 128]],
    'beam': [[588, 640, 434, 124]],
    'fleck': [[588, 768, 434, 124]],
    'wet': [[2, 898, 38, 384], [44, 898, 68, 384], [116, 898, 132, 384], [252, 898, 252, 384]],
    'cap': [[514, 898, 38, 128], [556, 898, 68, 128], [628, 898, 132, 128], [764, 898, 252, 128]],
}
BEAM = .6  # 빛줄기 몸통(꽉 찬 먹) 두께 ÷ 칸 높이. 나머지는 밖으로 나간 붓털 자리다
RIM = 8  # 번진 띠(wet)의 물 자국이 평균으로 맺히는 자리(칸 가장자리에서 px). src/ink-brush-v43.js 의 RIM 과 같다


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def dome(t):
    """붓을 댄 자리의 둥근 머리(0→1)."""
    return np.sqrt(np.clip(1 - (1 - np.clip(t, 0, 1)) ** 2, 0, 1))


def noise(rng, w, h, px, py):
    """가로 px·세로 py 간격의 부드러운 잡음(0~1)."""
    gw, gh = max(2, int(round(w / px)) + 3), max(2, int(round(h / py)) + 3)
    g = Image.fromarray((rng.random((gh, gw)) * 255).astype(np.float32))
    sx, sy = w / px, h / py
    out = g.resize((w, h), Image.BICUBIC, box=(1, 1, 1 + min(sx, gw - 2), 1 + min(sy, gh - 2)))
    return np.clip(np.asarray(out) / 255, 0, 1)


def spread(a):
    """잡음을 0~1 고른 분포로 편다(문턱값이 곧 비율이 된다)."""
    flat = a.ravel()
    rank = np.empty(flat.size, np.float32)
    rank[np.argsort(flat, kind='stable')] = np.linspace(0, 1, flat.size, dtype=np.float32)
    return rank.reshape(a.shape)


def tile(rng, w, h, cx, cy):
    """이어 붙는 잡음."""
    g = rng.random((cy, cx)).astype(np.float32)
    big = np.tile(g, (3, 3))
    im = Image.fromarray(big * 255).resize((w * 3, h * 3), Image.BICUBIC)
    return np.clip(np.asarray(im)[h:2 * h, w:2 * w] / 255, 0, 1)


def flat(w, h, seed):
    """평붓 세로 획: 위에서 먹을 머금고 내려오며 끝에서 갈라진다."""
    r = np.random.default_rng(seed)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    q = spread(.5 * noise(r, w, h, 7, 420) + .32 * noise(r, w, h, 2.6, 260) + .18 * noise(r, w, h, 1.3, 120))
    v = y / h
    th = .03 + .30 * smooth(.5, 1, v) + .34 * (noise(r, w, h, 46, 150) - .5)
    bristle = smooth(th - .07, th + .09, q)
    left = 3 + 5 * noise(r, 1, h, 1, 70) + 2.5 * noise(r, 1, h, 1, 11)
    right = 3 + 5 * noise(r, 1, h, 1, 80) + 2.5 * noise(r, 1, h, 1, 13)
    d = np.minimum(x - left, w - 1 - right - x)
    side = smooth(-.8, 1.1, d)
    top = 3 + 9 * noise(r, w, 1, 30, 1) + 4 * noise(r, w, 1, 4, 1)
    tail = h - 5 - 78 * noise(r, w, 1, 9, 1) ** 1.7 - 9 * noise(r, w, 1, 2, 1)
    ends = smooth(-1, 1.6, y - top) * smooth(-1.5, 3, tail - y)
    tone = .74 + .2 * noise(r, w, h, 60, 110) + .1 * q
    pool = .22 * np.exp(-(np.clip(d, 0, None) / 2.6) ** 2) + .16 * np.exp(-(np.clip(y - top, 0, None) / 5) ** 2)
    return np.clip(side * ends * bristle * (tone + pool), 0, 1)


def line(w, h, seed):
    """가는 붓 획: 눌러 시작해 끝으로 갈수록 마른다."""
    r = np.random.default_rng(seed)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    u = x / w
    mid = h / 2 + 3.2 * (noise(r, w, 1, 150, 1) - .5) + 1.4 * (noise(r, w, 1, 30, 1) - .5)
    half = (h * .30) * (.72 + .5 * noise(r, w, 1, 80, 1)) * dome(x / (h * .42)) * (1 - .55 * smooth(.72, 1, u))
    d = half - np.abs(y - mid)
    q = spread(.6 * noise(r, w, h, 170, 2.4) + .4 * noise(r, w, h, 60, 1.3))
    th = -.06 + .5 * smooth(.5, 1, u) + .22 * (noise(r, w, h, 70, 40) - .5)
    end = smooth(0, 14, w - 3 - 60 * noise(r, 1, h, 1, 2) - x)
    return np.clip(smooth(-.7, .9, d) * smooth(th - .1, th + .12, q) * end * (.86 + .16 * q), 0, 1)


def broken(w, h, seed):
    """끊긴 붓 자국: 예고 테두리. 고른 점선이 아니라 길이와 눌림이 제각각이다."""
    r = np.random.default_rng(seed)
    a = np.zeros((h, w), np.float32)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    at = 3.0
    while at < w - 24:
        n = float(r.uniform(34, 74))
        n = min(n, w - 4 - at)
        t = (x - at) / n
        press = np.where((t > 0) & (t < 1), np.clip(np.sin(np.pi * np.clip(t, 0, 1) ** .62), 0, 1) ** .55, 0)
        mid = h / 2 + r.uniform(-1.3, 1.3) + (t - .5) * r.uniform(-1.6, 1.6)
        d = h * .25 * r.uniform(.82, 1.12) * press - np.abs(y - mid)
        q = noise(r, w, h, 40, 1.8)
        dry = smooth(.05 + .42 * smooth(.45, 1, t) - .1, .05 + .42 * smooth(.45, 1, t) + .12, q)
        a = np.maximum(a, np.where(press > 0, smooth(-.7, .9, d) * dry * r.uniform(.86, 1), 0))
        at += n + float(r.uniform(12, 21))
    return np.clip(a, 0, 1)


def enso(s, seed, thick):
    """일원상: 한 붓에 돌린 고리. 시작은 굵고 끝은 마른다. 바깥 반지름은 칸의 0.43."""
    r = np.random.default_rng(seed)
    y, x = np.mgrid[0:s, 0:s].astype(np.float32) - (s - 1) / 2
    rad = np.hypot(x, y)
    t = ((np.arctan2(y, x) + np.pi / 2 + .12) / (2 * np.pi)) % 1.0
    n = 1024
    prof = lambda p: np.interp(t.ravel(), np.linspace(0, 1, n), noise(r, n, 1, p, 1)[0]).reshape(t.shape)
    half = thick * (1.18 - .62 * t) * (.8 + .4 * prof(150)) * dome(t * 2 * np.pi * s * .43 / (thick * 1.1)) * (1 - smooth(.955, .985, t))
    ring = s * .43 - thick * .62 + 2.6 * (prof(260) - .5)
    d = half - np.abs(rad - ring)
    strands = noise(r, 64, n, 1.6, 210)
    ri = np.clip(((rad - ring) / (thick * 2.4) + .5) * 63, 0, 63).astype(int)
    q = spread(strands)[np.clip((t * n).astype(int), 0, n - 1), ri]
    th = -.08 + .62 * smooth(.42, .97, t)
    a = smooth(-.7, .9, d) * smooth(th - .1, th + .12, q) * (.86 + .15 * prof(60))
    for _ in range(9):  # 시작 자리에 튄 먹
        k, p, m = r.uniform(-.06, .05), s * .43 + r.uniform(1, 9), r.uniform(.7, 2.1)
        ang = k * 2 * np.pi - np.pi / 2 - .12
        a = np.maximum(a, smooth(-.6, .8, m - np.hypot(x - np.cos(ang) * p, y - np.sin(ang) * p)) * .9)
    return np.clip(a, 0, 1)


def blot(s, seed):
    """먹 얼룩: 가장자리에 먹이 고이고 가운데는 조금 옅다. 바깥 반지름은 칸의 0.42."""
    r = np.random.default_rng(seed)
    y, x = np.mgrid[0:s, 0:s].astype(np.float32) - (s - 1) / 2
    rad, ang = np.hypot(x, y), np.arctan2(y, x)
    edge = np.zeros_like(rad)
    for k, amp in ((3, .030), (5, .026), (8, .018), (13, .015), (21, .010), (34, .006)):
        edge += amp * r.uniform(.6, 1.2) * np.sin(k * ang + r.uniform(0, 6.28))
    R = s * .42 * (.965 + edge)
    d = R - rad
    body = .70 + .22 * noise(r, s, s, 34, 34) + .08 * noise(r, s, s, 7, 7)
    a = smooth(-.8, 1.2, d) * np.clip(body + .3 * np.exp(-(np.clip(d, 0, None) / 4.5) ** 2), 0, 1)
    for _ in range(15):
        k, m = r.uniform(0, 6.28), r.uniform(.7, 3) ** 1.05
        p = s * .42 * r.uniform(1.04, 1.13)
        a = np.maximum(a, smooth(-.6, .8, m - np.hypot(x - np.cos(k) * p, y - np.sin(k) * p)) * .92)
    return np.clip(a, 0, 1)


def wash(s, seed):
    r = np.random.default_rng(seed)
    c = .5 * tile(r, s, s, 4, 4) + .3 * tile(r, s, s, 9, 9) + .2 * tile(r, s, s, 31, 31)
    return np.clip(.62 + .55 * (spread(c) - .5) + .1 * (r.random((s, s)) - .5), 0, 1)


def grain(s, seed):
    r = np.random.default_rng(seed)
    c = spread(.6 * tile(r, s, s, 5, 40) + .4 * tile(r, s, s, 30, 34))
    return np.clip(.5 + .62 * smooth(.02, .5, c), 0, 1)


def bend(a, dy):
    """세로로 dy 만큼 휜다(가로는 이어 붙는다). 자로 그은 듯 곧은 결을 손으로 그은 결로 바꾼다."""
    h, w = a.shape
    y = np.clip(np.arange(h, dtype=np.float32)[:, None] + dy, 0, h - 1.001)
    i = y.astype(int)
    f = y - i
    x = np.broadcast_to(np.arange(w), (h, w))
    return a[i, x] * (1 - f) + a[i + 1, x] * f


def beam(w, h, seed):
    """빛줄기 몸통: 가로로 끝없이 이어 붙는 먹 줄. 몸통은 꽉 차고 위아래 가장자리만 거칠며, 마른 붓털이 결 방향으로 삐져나간다."""
    r = np.random.default_rng(seed)
    y = np.mgrid[0:h, 0:w][0].astype(np.float32)
    v = y - (h - 1) / 2
    half = h * BEAM / 2
    a = np.zeros((h, w), np.float32)
    for sign in (-1, 1):
        rough = 4.4 * (tile(r, w, 1, 7, 1) - .5) + 4.6 * (tile(r, w, 1, 23, 1) - .5) + 4.2 * (tile(r, w, 1, 83, 1) - .5)
        d = half - .6 + rough - sign * v
        side = sign * v >= 0
        a = np.maximum(a, side * smooth(-.9, 1.4, d))
        out = np.clip(-d / (h / 2 - half - 2), 0, 1)  # 0 = 몸통 끝, 1 = 칸 끝
        q = spread(.6 * tile(r, w, h, 7, 46) + .4 * tile(r, w, h, 17, 60))
        patch = spread(tile(r, w, 1, 11, 1))
        a = np.maximum(a, side * smooth(-.07, .07, q - (.5 + .6 * out ** .8 - .26 * (patch - .5))) * (1 - out ** 2.4) * (.96 - .3 * out))
    tone = .9 + .1 * spread(.6 * tile(r, w, h, 5, 22) + .4 * tile(r, w, h, 21, 40))
    wave = 3.4 * (tile(r, w, h, 5, 3) - .5) * 2 + 1.6 * (tile(r, w, h, 14, 6) - .5) * 2
    keep = smooth(half * .55, half * .95, np.abs(v)) * (1 - smooth(h / 2 - 5, h / 2 - 1, np.abs(v)))
    return np.clip(bend(a * tone, wave * keep), 0, 1)


def fleck(w, h, seed):
    """비백: 빠른 붓이 지나간 자리에 종이가 비치는 결. 몸통 위에 한지색으로 얹는다(가로로 이어 붙는다)."""
    r = np.random.default_rng(seed)
    y = np.mgrid[0:h, 0:w][0].astype(np.float32)
    v = np.abs(y - (h - 1) / 2) / (h * BEAM / 2)
    q = spread(.5 * tile(r, w, h, 5, 42) + .5 * tile(r, w, h, 11, 61))
    patch = spread(tile(r, w, h, 7, 5))
    a = smooth(.80, .93, q - .16 * (1 - patch) + .05) * (1 - smooth(.7, .95, v))
    wave = 4.4 * (tile(r, w, h, 4, 3) - .5) * 2 + 1.8 * (tile(r, w, h, 11, 5) - .5) * 2
    return np.clip(bend(a * (.5 + .5 * patch), wave), 0, 1)


def wet(w, h, tail, seed):
    """번진 띠: 물을 많이 머금은 붓이 지나간 자리. 몸은 얼룩덜룩 옅고, 물이 마르며 밀려난 색이 양 가장자리에 고인다.
    세로로 이어 붙는다. 끝(cap)은 이어지는 그림의 다음 토막이고, 끝에도 같은 물 자국이 맺힌다.
    폭이 다른 네 벌을 굽는다: 한 벌을 크게 늘이거나 가운데를 덜어 내면 물 자국이 뭉개지거나 이음매가 보인다."""
    r = np.random.default_rng(seed)
    wide = w - 2 * RIM

    def cols(px):
        return max(2, int(round(w / px)))

    def edge():
        return RIM - 3.2 + 3.6 * tile(r, 1, h, 1, 5) + 2 * tile(r, 1, h, 1, 17) + 1.2 * tile(r, 1, h, 1, 61)

    x = np.mgrid[0:h, 0:w][1].astype(np.float32)
    left, right = edge(), edge()
    d = np.minimum(x - left, w - 1 - right - x)
    pool = .35 + .65 * spread(.6 * tile(r, 1, h, 1, 9) + .4 * tile(r, 1, h, 1, 31))
    mottle = spread(.5 * tile(r, w, h, cols(84), 4) + .3 * tile(r, w, h, cols(36), 9) + .2 * tile(r, w, h, cols(15), 15))
    hair = spread(.6 * tile(r, w, h, cols(5.7), 3) + .4 * tile(r, w, h, cols(2.8), 5))
    salt = tile(r, w, h, cols(4.8), 83)
    back = tile(r, w, h, cols(84), 4) - .52  # 물이 되밀린 자국: 한쪽은 또렷하고 다른 쪽으로 풀린다
    bloom = np.where(back > 0, np.exp(-back / .06), 0) * smooth(-.006, .006, back) * smooth(.3, .8, tile(r, w, h, cols(50), 6))
    body = .13 + .68 * (.30 + .32 * (mottle - .5) + .15 * (hair - .5) + .10 * (salt - .5)) + .11 * bloom  # 가장 옅은 데도 .14 는 물든다: 밝은 배경에서 띠 한가운데가 맨 종이로 비지 않는다

    def tint(body, d, pool):
        n = np.clip(d, 0, None)
        rim = .62 * np.exp(-(n / 2.7) ** 2) + .15 * np.exp(-(n / 11) ** 2)
        return smooth(-.9, 1.3, d) * np.clip(body + rim * pool, 0, 1)

    long = tint(body, d, pool)
    rows = np.arange(tail) % h
    y = np.mgrid[0:tail, 0:w][0].astype(np.float32)
    # 끝: 붓을 뗀 자리. 가운데가 조금 더 나가고 붓털 몇 가닥이 삐져나간다
    u = np.linspace(-1, 1, w, dtype=np.float32)[None, :]
    lip = tail - 7 - min(18, wide * .22) * np.abs(u) ** 3 - min(15, wide * .2) * noise(r, w, 1, 31, 1) - min(12, wide * .16) * noise(r, w, 1, 12, 1) - 3 * noise(r, w, 1, 5, 1)
    e = np.minimum(d[rows], (lip - y) * .8)
    end = tint(body[rows], e, .55 + .45 * noise(r, w, tail, 30, 30))
    return long, end


def build():
    sheet = np.zeros((SIZE[1], SIZE[0]), np.float32)

    def put(cell, a):
        x, y, w, h = cell
        im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
        if im.size != (w, h):
            im = im.resize((w, h), Image.LANCZOS)
        sheet[y:y + h, x:x + w] = np.asarray(im, np.float32) / 255

    for i, c in enumerate(LAYOUT['flat']):
        put(c, flat(c[2], c[3], 1101 + i * 7))
    for i, c in enumerate(LAYOUT['line']):
        put(c, line(c[2], c[3], 2101 + i * 5))
    for i, c in enumerate(LAYOUT['broken']):
        put(c, broken(c[2], c[3], 3101 + i * 3))
    for i, c in enumerate(LAYOUT['enso']):
        put(c, enso(c[2], 4101 + i * 11, (12.5, 7)[i]))
    for i, c in enumerate(LAYOUT['blot']):
        put(c, blot(c[2], 5101 + i * 9))
    put(LAYOUT['wash'][0], wash(256, 6101))
    put(LAYOUT['grain'][0], grain(128, 7101))
    c = LAYOUT['beam'][0]
    put(c, beam(c[2], c[3], 8101))
    c = LAYOUT['fleck'][0]
    put(c, fleck(c[2], c[3], 8203))
    for i, c in enumerate(LAYOUT['wet']):
        q = LAYOUT['cap'][i]
        long, end = wet(c[2], c[3], q[3], 9101 + i * 13)
        put(c, long)
        put(q, end)
    alpha = (sheet * 255).round().astype(np.uint8)
    rgba = np.zeros((SIZE[1], SIZE[0], 4), np.uint8)
    rgba[..., :3] = INK
    rgba[..., 3] = alpha
    return Image.fromarray(rgba, 'RGBA')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=OUT)
    ap.add_argument('--preview')
    ap.add_argument('--layout', action='store_true')
    a = ap.parse_args()
    if a.layout:
        print(json.dumps(LAYOUT))
        raise SystemExit
    im = build()
    if a.preview:
        bg = Image.new('RGBA', im.size, (232, 222, 200, 255))
        bg.alpha_composite(im)
        bg.convert('RGB').save(a.preview, quality=92)
    else:
        im.save(a.out, 'WEBP', quality=88, alpha_quality=92, method=6)
        print(a.out, im.size, os.path.getsize(a.out))
