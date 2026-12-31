#!/usr/bin/env python3
"""합일 v43 · 40스테이지부터 마지막까지의 새 큰 공격 조각(12-26 AAA 점검)
굽는 법과 다듬는 도구는 build-early/late/far-panels-v43.py 를 그대로 빌린다. 움직임은 src/arcade-phase2-last-v43.js.
    PYTHONDONTWRITEBYTECODE=1 python3 tools/build-last-panels-v43.py <m0 저장소> <원화 폴더 ink-art-1222/masters> <원화 폴더 aaa-1224/masters> [--only 이름,…] [--preview 그림.jpg] [--js src/arcade-phase2-last-art-v43.js]
결과: media/phase2-last/<이름>.webp, 자리표는 src/arcade-phase2-last-art-v43.js(--js)."""
import importlib.util
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('far_panels', os.path.join(HERE, 'build-far-panels-v43.py'))
far = importlib.util.module_from_spec(spec)
spec.loader.exec_module(far)
late, kit = far.late, far.kit
kit.FOLDER, kit.EXPORT, kit.SOLID, kit.STROKES = 'phase2-last', 'HapilPhase2LastArt', True, ('gouge', 'wire', 'strip', 'beam', 'crack', 'crack2')
K, smooth, noise, Sheet = kit.K, kit.smooth, kit.noise, kit.Sheet
shape, master, ragged, blur, dust, trim = kit.shape, kit.master, kit.ragged, kit.blur, kit.dust, kit.trim
grid, poly, biggest, engrave, grain = late.grid, late.poly, late.biggest, late.engrave, late.grain


def bend(pts, n=160):
    """꺾인 점들을 지나는 매끈한 길(캣멀롬)"""
    p = np.array([pts[0], *pts, pts[-1]], np.float32)
    t = np.linspace(0, len(pts) - 1 - 1e-4, n)
    i = t.astype(int)
    f = (t - i)[:, None]
    a, b, c, d = p[i], p[i + 1], p[i + 2], p[i + 3]
    return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)


def tube(W, H, pts, wide, n=160):
    """길을 따라 굵기가 변하는 몸통. (u 가로 -1..1, t 길이 0..1, 윤곽까지의 거리)를 돌려준다"""
    path = bend(pts, n) if len(pts) > 2 else np.linspace(pts[0], pts[1], n).astype(np.float32)
    x, y = grid(W, H)
    best, side, along = np.full_like(x, 1e9), np.zeros_like(x), np.zeros_like(x)
    way = np.gradient(path, axis=0)
    way /= np.hypot(*way.T)[:, None] + 1e-6
    for k, ((cx, cy), (tx, ty)) in enumerate(zip(path, way)):
        t = k / (n - 1)
        r = float(wide(t))
        if r <= 0:
            continue
        dx, dy = x - cx, y - cy
        q = np.hypot(dx, dy) - r
        m = q < best
        best = np.where(m, q, best)
        side = np.where(m, (dy * tx - dx * ty) / r, side)
        along = np.where(m, t, along)
    return np.clip(side, -1.2, 1.2), along, best


def rib():
    """늑골: 벽 쪽은 굵은 마디, 끝은 뾰족하다. 뼈마디를 따라 칼자국이 돈다"""
    rng, W, H = np.random.default_rng(40), 262, 78
    pts = [(6, 42), (40, 24), (96, 17), (154, 22), (208, 40), (252, 66)]
    u, t, q = tube(W, H, pts, lambda t: 17.5 * (1 - .22 * np.sin(t * 3.1)) * (1 - t) ** .5 + 1.2 + 4 * np.exp(-(t / .06) ** 2))
    x, y = grid(W, H)
    q = q + 1.6 * (noise(rng, W * K, H * K, 7, 7) - .5)
    a = smooth(.5, -.5, q)
    lit = np.clip(.86 - .62 * np.exp(-((u + .3) / .34) ** 2) * (.5 + .7 * noise(rng, W * K, H * K, 30, 9)), 0, 1)
    d = engrave(lit, t * 262 + 7 * u * u, 3.5, light=.2, rng=rng, solid=.86)
    pit = noise(rng, W * K, H * K, 6, 3)
    d = np.where((pit > .74) & (np.abs(u) < .7), .95, d)
    for at in (.13, .34, .57):  # 금이 간 자리
        d = np.maximum(d, .97 * smooth(1.6, .6, np.abs((t - at) * 270 + 6 * np.sin(u * 5 + at * 40))) * (u > -.9) * (u < .5 + at * .4))
    d = np.maximum(d, .96 * smooth(-2.6, -1.2, q))
    return {'rib': ((np.clip(d, .34, 1), a), (0, .42), 'x', 'bleed'), 'dust': dust(130)}


def claws():
    """발톱 손과 그 손이 파고 지나간 네 줄. 줄은 길이를 따라 자란다"""
    d, a = master('arms', 2, 3)
    h, w = a.shape
    a = a * smooth(h * .86, h * .8, np.arange(h, dtype=np.float32)[:, None])  # 솟을 때 튄 흙은 떼어 낸다
    hand = shape(biggest((d[::-1, ::-1], a[::-1, ::-1])), w=128, dark=.36, gain=1.7)
    rng, W, H = np.random.default_rng(41), 780, 112
    hh, hw = hand[1].shape
    fray = noise(rng, hw, hh, 9, 60) * 46 * K + 10 * K * np.abs(np.linspace(-1.5, 1.5, hw))[None] ** 2
    hand = biggest((hand[0], hand[1] * smooth(-3, 3, np.arange(hh, dtype=np.float32)[:, None] - fray + 8 * K)))
    x, y = grid(W, H)
    a, d = np.zeros_like(x), np.full_like(x, .95)
    for i, (c, fat, head) in enumerate(((16, 7.5, 26), (43, 10, 8), (71, 10.5, 0), (98, 7, 20))):
        wob = 2.2 * np.sin(x * .013 + i * 1.7) + 1.4 * (noise(rng, W * K, 1, 26, 1) - .5)
        half = fat * (.72 + .5 * noise(rng, W * K, 1, 60, 1)) * smooth(head, head + 60, x) * smooth(W, W - 26, x)
        v = (y - c - wob) / np.maximum(half, .5)
        edge = (np.abs(v) - 1) * half + 2.4 * (noise(rng, W * K, H * K, 7, 3) - .5)
        one = smooth(.5, -.5, edge) * (half > .8)
        lip = np.exp(-((v + .82) / .2) ** 2) * smooth(.35, .6, noise(rng, W * K, H * K, 40, 3))  # 파인 홈의 한쪽 턱에 빛이 걸린다
        a, d = np.maximum(a, one), np.where(one > .4, .97 - .68 * lip - .22 * smooth(.62, .8, grain(rng, W, H, 60, 1.2)), d)
    return {'claw': (hand, (.5, .9), 'y', 'bleed'), 'gouge': ((np.clip(d, .2, 1), a), (0, .5), 'x', 'bleed'), 'dust': dust(140)}


def slashes():
    """환도의 울림: 앞날은 매끈하고 뒤는 마른 붓처럼 갈라지는 초승달"""
    rng, W, H = np.random.default_rng(42), 292, 128
    x, y = grid(W, H)
    c, R = W / 2, 172
    r = np.hypot(x - c, y - (H - 8 - R))
    th = np.arctan2(x - c, y - (H - 8 - R))
    span = th / 1.0
    out_ = R - r  # 앞날(아래)에서 안쪽으로 잰 깊이
    body = 46 * np.clip(1 - span ** 2, 0, 1) ** .8
    streak = noise(rng, 1200, 300, 210, 40)
    s = streak[np.clip((r * 1.1).astype(int), 0, 299), np.clip(((th + 1.4) * 420).astype(int), 0, 1199)]
    tail = body * (.8 + .55 * s)
    a = smooth(-.5, .5, out_) * smooth(.5, -1.2, out_ - tail) * (np.abs(span) < 1)
    dry = smooth(.46, .6, noise(rng, 1200, 300, 260, 3.4)[np.clip((r * 1.7).astype(int) % 300, 0, 299), np.clip(((th + 1.4) * 420).astype(int), 0, 1199)])
    a = a * (1 - dry * smooth(.38, .62, out_ / np.maximum(body, 1)))
    d = np.clip(.97 - .7 * np.exp(-((out_ - 7) / 2.1) ** 2) * (np.abs(span) < .86) - .4 * dry * smooth(8, 20, out_), .2, 1)
    sword = shape(master('arms', 0, 3), h=300, dark=.4, gain=1.6)
    blade = Image.fromarray(np.dstack([np.broadcast_to(np.array((40, 34, 32), np.float32), sword[1].shape + (3,)) + (1 - sword[0][..., None]) * 190, sword[1] * 235]).clip(0, 255).astype(np.uint8), 'RGBA')
    return {'slash': (biggest((d, a)), (.5, .62), 'x', 'bleed'), 'sword': (blade, (.5, .92), 'y'), 'dust': dust(140)}


def pale(a, top=235):
    """맞지 않는 옅은 조각: 먹빛에 투명도만 있는 그림"""
    a = np.clip(a, 0, 1)
    return Image.fromarray(np.dstack([np.broadcast_to(np.array((40, 34, 32), np.float32), a.shape + (3,)), a * top]).astype(np.uint8), 'RGBA')


def cars():
    """은회색 승용차. 원화의 검은 차체를 면마다 은빛 세 단계로 다시 칠하고, 창·바퀴·그릴은 먹으로 남긴다. 윤곽은 손으로 딴다(원화 뒤쪽은 속도선에 뜯겨 있다)"""
    px = np.asarray(Image.open(os.path.join(kit.MASTER, 'car.png')).convert('RGBA').resize((768, 512), Image.LANCZOS), np.float32)
    lum = px[..., :3].mean(2) / 255
    h, w = lum.shape

    def area(pts, soft=1.):  # 원화 픽셀(1536x1024) 좌표의 다각형
        im = Image.new('L', (w * 2, h * 2))
        ImageDraw.Draw(im).polygon([(x_, y_) for x_, y_ in pts], fill=255)
        q = np.asarray(im.resize((w, h), Image.BOX), np.float32) / 255
        return blur(q, soft) if soft else q
    a = area([(300, 214), (345, 205), (400, 168), (470, 138), (530, 128), (640, 137), (800, 167), (930, 204), (1010, 245), (1060, 290), (1110, 345), (1160, 402), (1185, 392), (1225, 395), (1240, 420), (1235, 452), (1208, 460),
              (1290, 515), (1370, 580), (1400, 610), (1425, 640), (1430, 690), (1443, 730), (1438, 800), (1420, 850), (1434, 880), (1425, 915), (1345, 928), (1310, 946), (1240, 942), (1190, 920), (1165, 900), (1000, 874), (830, 852),
              (740, 812), (700, 834), (650, 856), (590, 853), (535, 816), (505, 750), (495, 668), (420, 632), (330, 598), (275, 580), (255, 606), (215, 606), (190, 570), (183, 500), (185, 440), (172, 420), (175, 365), (200, 320), (215, 270), (245, 232)], .8)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32) * 2
    side = area([(150, 210), (330, 236), (590, 330), (632, 372), (700, 490), (650, 570), (660, 900), (150, 700)], 3)
    nose = area([(690, 480), (760, 512), (940, 572), (1330, 645), (1500, 600), (1500, 980), (640, 900), (650, 570)], 3)
    glass = np.maximum.reduce([area(q, 1) for q in ([(612, 192), (830, 212), (1010, 258), (1090, 340), (1168, 455), (900, 402), (625, 358)], [(445, 292), (505, 165), (548, 172), (572, 210), (574, 330), (540, 360), (530, 300)], [(340, 250), (410, 180), (498, 156), (424, 294)])])
    wheel = np.zeros_like(lum)
    hub = np.zeros_like(lum)
    for cx, cy, rx, ry in ((232, 484, 48, 120), (580, 686, 80, 168), (1290, 905, 90, 40)):
        q = np.hypot((xx - cx) / rx, (yy - cy) / ry)
        wheel = np.maximum(wheel, smooth(1.03, .97, q))
        hub = np.maximum(hub, smooth(.06, .02, np.abs(q - .7)) + smooth(.62, .55, q) * smooth(.45, .75, lum * 1.6))
    grille = np.maximum.reduce([area(q, 1) for q in ([(955, 598), (1335, 662), (1290, 742), (1010, 690)], [(990, 780), (1280, 822), (1250, 872), (1030, 842)], [(720, 700), (880, 762), (860, 806), (712, 756)], [(1330, 830), (1410, 812), (1400, 858), (1330, 868)])])
    lamp = np.maximum.reduce([area(q, 1) for q in ([(700, 498), (800, 540), (930, 588), (945, 645), (840, 625), (730, 580)], [(1335, 655), (1420, 620), (1428, 690), (1325, 715)])])
    sill = smooth(0, 60, yy - (560 + .33 * (xx - 200))) * (xx < 660) + smooth(842, 880, yy - .06 * (xx - 660)) * (xx > 640)
    seam = .5 * smooth(.1, .24, blur(lum, 7) - blur(lum, .8)) + .12 * smooth(.04, .1, blur(lum, 7) - blur(lum, .8))
    body = .44 + .13 * side + .07 * nose + .3 * np.clip(sill, 0, 1) + seam
    body = body + .07 * side * smooth(.35, .65, np.abs(((yy - .3 * xx) / 26) % 1 - .5) * 2)  # 옆면의 칼자국
    d = np.clip(body, .42, .96)
    d = d * (1 - glass) + glass * np.clip(.97 - .42 * smooth(.32, .62, lum), .5, 1)
    d = d * (1 - wheel) + wheel * np.clip(.97 - .4 * hub, .5, 1)
    d = d * (1 - grille) + grille * np.where(((yy - .16 * xx) / 19) % 1 < .3, .6, .97)
    d = d * (1 - lamp) + lamp * np.clip(.64 - .36 * smooth(.45, .8, lum), .1, 1)
    d, a = trim(d, a)
    h, w = a.shape
    k = 180 * K / w
    size = lambda q: np.asarray(Image.fromarray((np.clip(q, 0, 1) * 255).astype(np.uint8)).resize((round(w * k), round(h * k)), Image.LANCZOS), np.float32) / 255
    rng = np.random.default_rng(43)
    W, H = 230, 40  # 젖은 길에 남는 바퀴 자국: 맞지 않는다
    x, y = grid(W, H)
    track = np.zeros_like(x)
    for at in (9, 31):
        v = np.abs(y - at - 1.6 * np.sin(x * .02 + at))
        track = np.maximum(track, smooth(5.2, 3.6, v + 2.4 * noise(rng, W * K, H * K, 60, 2) * smooth(150, 20, x)) * (.55 + .45 * (((x + v) / 5) % 1 < .55)))
    skid = pale(track * smooth(0, 90, x), 210)
    W, H = 150, 104  # 바퀴가 걷어 올린 물: 뒷바퀴에서 부챗살로 벌어지는 붓발과 물방울
    im = Image.new('L', (round(W * K) * 3, round(H * K) * 3))
    g = ImageDraw.Draw(im)
    z = K * 3
    for i in range(26):
        ang, long, bow = rng.uniform(-1.05, .1), rng.uniform(52, 136), rng.uniform(-14, 22)
        for t in np.linspace(.08, 1, 70):
            x_, y_ = W - 6 - long * t * np.cos(ang), H - 16 + long * t * np.sin(ang) + bow * t * t
            r = (2.6 * (1 - t) ** .7 + .25) * z
            if rng.random() > .25 * t:
                g.ellipse([x_ * z - r, y_ * z - r, x_ * z + r, y_ * z + r], fill=255)
        for _ in range(2):
            t = rng.uniform(.8, 1.08)
            x_, y_, r = W - 6 - long * t * np.cos(ang), H - 16 + long * t * np.sin(ang) + bow * t * t + rng.uniform(-5, 5), rng.uniform(.5, 1.6) * z
            g.ellipse([x_ * z - r, y_ * z - r, x_ * z + r, y_ * z + r], fill=255)
    spray = pale(np.asarray(im.resize((round(W * K), round(H * K)), Image.BOX), np.float32) / 255, 215)
    W, H = 200, 46  # 차 밑의 그늘
    x, y = grid(W, H)
    shade = pale(smooth(1, .35, np.hypot((x - W / 2) / (W / 2), (y - H / 2) / (H / 2))) * (.75 + .25 * noise(rng, W * K, H * K, 30, 3)), 235)
    return {'car': ((size(d), smooth(.42, .58, size(a))), (.5, .5), 'x', 'blob'), 'skid': (skid, (1, .5), 'y'), 'spray': (spray, (.96, .85), 'y'), 'shade': (shade, (.5, .5), 'y'), 'dust': dust(150)}


def hexagram(cx, cy, k):
    tri = lambda s_: np.maximum.reduce([s_ * cy, -.5 * s_ * cy + .866 * cx, -.5 * s_ * cy - .866 * cx])
    hexa = np.maximum(np.abs(cx), np.abs(cx) * .5 + np.abs(cy) * .866)
    return ((np.abs(tri(1) - 6.8 * k) < 1.1) | (np.abs(tri(-1) - 6.8 * k) < 1.1)) & (hexa < 16 * k), hexa


def script(rng, d, W, H, cols, top, foot, tone=.1, big=1.):
    """읽을 수 없는 붓글씨: 세로줄마다 획의 묶음. 가로획은 굵게 들어가 가늘게 빠진다"""
    n = 4
    im = Image.new('L', (round(W * K) * n, round(H * K) * n))
    g = ImageDraw.Draw(im)
    z = K * n

    def stroke(x0, y0, x1, y1, fat):
        t = np.hypot(x1 - x0, y1 - y0) or 1
        nx, ny = -(y1 - y0) / t * fat, (x1 - x0) / t * fat
        g.polygon([((x0 - nx) * z, (y0 - ny) * z), ((x0 + nx) * z, (y0 + ny) * z), ((x1 + nx * .35) * z, (y1 + ny * .35) * z), ((x1 - nx * .35) * z, (y1 - ny * .35) * z)], fill=255)
    for cx in cols:
        y = top
        while y < foot - 8 * big:
            tall, wide = rng.uniform(10, 13) * big, 5.2 * big
            for q in np.sort(rng.uniform(.08, .95, rng.integers(2, 4))):
                stroke(cx - wide * rng.uniform(.7, 1), y + tall * q, cx + wide * rng.uniform(.6, 1), y + tall * q - 1.2, 1.05 * big)
            q = rng.uniform(-.5, .5)
            stroke(cx + wide * q, y, cx + wide * (q - rng.uniform(0, .5)), y + tall, 1.0 * big)
            if rng.random() < .6:
                stroke(cx + wide * .1, y + tall * .5, cx + wide, y + tall, .95 * big)
            y += tall + 4 * big
    ink = np.asarray(im.resize((round(W * K), round(H * K)), Image.BOX), np.float32) / 255
    return d * (1 - ink) + tone * ink


def brushed(rng, W, H, spots, size):
    """붓글씨 원화(masters/brush-49.png, Yuji Boku · SIL OFL)의 글자를 자리마다 찍는다. 획 안에 마른 붓 자국이 남는다"""
    sheet = Image.open(os.path.join(kit.MASTER, 'brush-49.png')).convert('L')
    out = Image.new('L', (round(W * K), round(H * K)))
    for k, (cx, cy, i) in enumerate(spots):
        ch = sheet.crop((90, i * 250 + 15, 310, i * 250 + 245)).resize((round(size * K * .96), round(size * K)), Image.LANCZOS)
        ch = ch.rotate(rng.uniform(-3, 3), Image.BICUBIC)
        out.paste(255, (round(cx * K - ch.width / 2), round(cy * K - ch.height / 2)), ch)
    ink = np.asarray(out, np.float32) / 255
    dry = smooth(.6, .76, grain(rng, W, H, 2.2, 26))  # 내려긋는 결을 따라 갈라진다
    return ink * (1 - .8 * dry)


def pages():
    """검게 젖은 편지: 찢긴 가장자리, 번진 글줄. 낙엽처럼 좌우로 미끄러지며 떨어진다"""
    out = {}
    for name, seed, fold in (('page', 44, 0), ('page2', 47, 1)):
        rng, W, H = np.random.default_rng(seed), 116, 158
        x, y = grid(W, H)
        warp = lambda n_, k: k * (noise(rng, W * K, H * K, n_, n_) - .5)
        m = np.minimum.reduce([x - 5, W - 5 - x, y - 5, H - 5 - y]) + warp(16, 8) + warp(4, 2.6)
        if fold:  # 한 귀가 접혔다
            m = np.minimum(m, (x + y) * .707 - 38)
        a = smooth(-.5, .5, m)
        wet = noise(rng, W * K, H * K, 34, 34)
        d = np.clip(.93 - .1 * smooth(.5, .9, wet) - .06 * grain(rng, W, H, 40, 1.4), 0, 1)
        d = script(rng, d, W, H, [94, 76, 58, 40] if fold else [94, 76, 58, 40, 22], 18 if not fold else 50, H - 20, .27)
        blot_ = smooth(.62, .8, noise(np.random.default_rng(seed + 1), W * K, H * K, 30, 36))
        d = d * (1 - blot_) + .96 * blot_  # 번져 지워진 글줄
        crease = np.abs(y - H * .5 - 2 * np.sin(x * .05))
        d = np.where(crease < .9, .3, d)
        d = np.maximum(d, .97 * smooth(3.4, 1.8, m))
        if fold:
            q = (x + y) * .707 - 38
            flap = smooth(26, 25, q) * smooth(-.5, .5, q) * (np.abs(x - y) < 47 - q)
            d = d * (1 - flap) + flap * np.clip(.4 + .5 * smooth(2.4, 1, 25 - q) + .2 * (grain(rng, W, H, 20, 1.4) - .5), .25, 1)
        out[name] = ((np.clip(d, .16, 1), a), (.5, .5), 'y', 'bleed')
    W, H = 132, 174  # 떨어지는 편지가 바닥에 드리운 그림자
    x, y = grid(W, H)
    out['shade'] = (pale(blur(smooth(-1, 1, np.minimum.reduce([x - 13, W - 13 - x, y - 13, H - 13 - y])), 6) * .85), (.5, .5), 'y')
    out['dust'] = dust(120)
    return out


def shutter():
    """방화문: 골이 진 철판 아래에 철문 한 짝이 통째로 달려 떨어진다. 유리창 안쪽에 손자국이 있다"""
    rng, W, H = np.random.default_rng(45), 116, 660
    x, y = grid(W, H)
    wob = 1.1 * (noise(rng, W * K, H * K, 40, 40) - .5)
    a = smooth(-.5, .5, np.minimum(x - 2 + wob, W - 2 - x + wob)) * smooth(-.5, .5, H - 2 - y)
    v = ((y - (H - 34)) / 21) % 1
    slat = np.clip(.92 - .62 * np.exp(-((v - .28) / .15) ** 2) * (.55 + .5 * noise(rng, W * K, H * K, 40, 4)), 0, 1)
    d = engrave(slat, y + .4 * np.sin(x * .1), 2.7, light=.22, rng=rng, solid=.84)
    d = np.where(np.abs(v - .97) < .05, .99, d)
    rail = np.minimum(x - 2, W - 2 - x)
    d = np.where(rail < 9, np.where(np.abs(rail - 5) < 1, .3, .95), d)
    rust = noise(rng, W * K, H * K, 34, 60)  # 위에서 흘러내린 녹물
    streak = smooth(.56, .74, rust) * (.4 + .6 * grain(rng, W, H, 3, 60))
    d = np.clip(d + .5 * streak * (y < H - 262), 0, .98)
    # 아래쪽 258: 철문 한 짝이 통째로 달려 있다. 문틀, 경첩 셋, 철망 유리창, 미는 손잡이
    top = H - 288
    leaf = y > top
    brush = grain(rng, W, H, 60, 1.2)
    steel = np.clip(.72 + .2 * smooth(.35, .7, brush) + .16 * smooth(.5, .8, noise(rng, W * K, H * K, 40, 70)), 0, .95)
    steel = engrave(steel, x + .5 * np.sin(y * .05), 3.1, light=.3, rng=rng, solid=.86)
    frame = np.minimum.reduce([x - 2, W - 2 - x, y - top])
    steel = np.where(frame < 9, .96, np.where(frame < 11, .34, steel))
    fold = np.minimum.reduce([x - 22, W - 22 - x, y - (top + 156), (H - 46) - y])  # 아래 판의 오목한 테
    steel = np.where(np.abs(fold) < 1.4, .97, np.where(np.abs(fold - 2.6) < 1, .34, steel))
    dent = np.hypot((x - 74) / 20, (y - (H - 92)) / 26) + .14 * (noise(rng, W * K, H * K, 14, 14) - .5)  # 안에서 두드린 자국 하나
    steel = np.where(dent < 1, np.clip(.97 - .62 * smooth(.45, .95, dent) * ((x - 74) * .6 + (y - (H - 92)) > -4), .34, 1), steel)
    pane = np.minimum.reduce([x - 32, W - 32 - x, y - (top + 26), (top + 104) - y])
    mesh = (np.abs(((x + y) / 9) % 1 - .5) > .44) | (np.abs(((x - y) / 9) % 1 - .5) > .44)
    steel = np.where(pane > -4, .97, steel)
    steel = np.where(np.abs(pane + 5) < 1, .36, steel)
    steel = np.where(pane > 0, np.where(mesh, .97, np.clip(.42 + .4 * smooth(10, 70, y - top - 26 + 14 * np.sin(x * .09)), .4, .9)), steel)
    for (hx, hy) in ((43, top + 78), (57, top + 72), (70, top + 80)):  # 유리 안쪽에 찍힌 손자국
        steel = np.where((pane > 1) & (np.hypot(x - hx, (y - hy) / 1.7) < 4), .95, steel)
    steel = np.where((pane > 1) & (np.hypot((x - 57) / 15, (y - top - 92) / 11) < 1), .95, steel)
    push = np.minimum(np.minimum(x - 16, W - 16 - x), 7 - np.abs(y - (top + 131)))
    steel = np.where(push > 0, np.clip(.96 - .6 * np.exp(-((y - (top + 128)) / 1.8) ** 2), .34, 1), np.where(push > -2, .99, steel))
    for hy in (top + 40, top + 131, H - 70):  # 경첩
        steel = np.where((x < 14) & (np.abs(y - hy) < 13), np.where(np.abs(np.abs(y - hy) - 6) < 1, .34, .98), steel)
    steel = np.clip(steel + .4 * streak * smooth(H - 200, H - 60, y), 0, .98)
    d = np.where(leaf, steel, d)
    d = np.where(np.abs(y - top) < 2, .99, d)
    bar = y > H - 30
    b = np.clip(.95 - .66 * np.exp(-((y - (H - 23)) / 3) ** 2) - .3 * np.exp(-((y - (H - 9)) / 1.6) ** 2), .2, 1)
    d = np.where(bar, b, d)
    d = np.where(bar & (np.hypot(((x - 10) % 24) - 12, y - (H - 15)) < 2.6), .25, d)
    d = np.where(np.abs(y - (H - 30)) < 1, .99, d)
    top_ = y - (150 + 40 * (noise(rng, W * K, H * K, 30, 90) - .5) + 13 * (noise(rng, W * K, H * K, 7, 90) - .5) + .012 * (x - W / 2) ** 2)  # 보스가 떠 있는 위쪽은 붓을 댄 자리처럼 무디게 끝난다. 가는 털로 풀면 흰 테가 고드름으로 읽혔다(12-26)
    a = a * smooth(-.6, .6, top_)
    return {'door': ((np.clip(d, .3, 1), a), (.5, 1), 'y', 'seep'), 'dust': dust(170)}


def circuit():
    """회로: 검은 띠 안에 밝은 배선 두 줄. 꺾이는 곳마다 둥근 접점이 박힌다"""
    rng, W, H = np.random.default_rng(47), 420, 30
    x, y = grid(W, H)
    v = y - H / 2
    fat = 10.4 + 5.2 * (noise(rng, W * K, H * K, 74, 400) - .35)  # 붓이 눌리고 들리며 굵기가 변한다
    a = smooth(-.5, .5, fat - np.abs(v) + 2.2 * (noise(rng, W * K, H * K, 16, 3) - .5)) * smooth(-.5, .5, x - 1)
    d = np.full_like(x, .96)
    g = noise(rng, W * K, H * K, 26, 2)
    for at, w_, ph in ((-4.8, 1.3, 0), (.4, 1.7, 2), (5.2, 1.2, 4)):  # 신경 다발: 서로 꼬이듯 굽이친다
        d = np.where(np.abs(v - at - 1.5 * np.sin(x * .031 + ph) - .8 * np.sin(x * .083 + ph)) < w_ * (.55 + .8 * g), .3 + .5 * smooth(.5, .74, g), d)
    S = 56
    x, y = grid(S, S)
    r = np.hypot(x - S / 2, y - S / 2)
    th = np.arctan2(y - S / 2, x - S / 2)
    tooth = 20.5 + 5 * np.clip(np.cos(th * 5 + .9 * np.sin(th * 2)), 0, 1) ** 2 + 2.4 * (noise(rng, S * K, S * K, 8, 8) - .5)  # 신경 마디: 다섯 갈래로 부풀었다
    pa = smooth(-.5, .5, tooth - r)
    pd = np.full_like(x, .96)
    pd = np.where(np.abs(r - 16.5) < 1.5, .22, pd)
    pd = np.where(r < 11, np.clip(.3 + .6 * smooth(.2, 1, r / 11) - .12 * (noise(rng, S * K, S * K, 6, 3) - .5), .2, 1), pd)
    pd = np.where(r < 4.6, .97, pd)
    T = 128  # 마디에서 뻗는 잔가지. 맞지 않는다
    im = Image.new('L', (round(T * K) * 3, round(T * K) * 3))
    g_ = ImageDraw.Draw(im)
    z = K * 3

    def twig(px, py, ang, long, fat):
        for _ in range(int(long / 3)):
            nx, ny = px + 3 * np.cos(ang), py + 3 * np.sin(ang)
            g_.line([px * z, py * z, nx * z, ny * z], fill=255, width=max(1, round(fat * z)))
            px, py, ang, fat = nx, ny, ang + rng.uniform(-.24, .24), fat * .945
            if fat > .5 and rng.random() < .13:
                twig(px, py, ang + rng.choice([-1, 1]) * rng.uniform(.5, .9), long * .5, fat * .75)
    for i in range(7):
        twig(T / 2, T / 2, i * .9 + rng.uniform(-.2, .2), rng.uniform(44, 60), 2.3)
    root = np.asarray(im.resize((round(T * K), round(T * K)), Image.BOX), np.float32) / 255
    return {'root': (pale(root), (.5, .5), 'y'), 'wire': ((d, a), (0, .5), 'x', 'blob'), 'pad': ((pd, pa), (.5, .5), 'x', 'blob'), 'dust': dust(110)}


def masks():
    """여러 얼굴이 하나로 모인다. 갈라질 때는 금을 따라 두 쪽이 된다"""
    d, a = late.fill(biggest(master('things', 1, 0)))
    whole = shape((d, a), w=150, dark=.3, gain=1.8)
    d, a = whole
    h, w = a.shape
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    rng = np.random.default_rng(48)
    seam = w * .5 + 9 * K * np.interp(y / h, np.linspace(0, 1, 13), rng.uniform(-1, 1, 13))
    out = {'mask': (whole, (.5, .5), 'y', 'bleed')}
    for name, side in (('left', -1), ('right', 1)):
        m = smooth(-1, 1, (x - seam) * side)
        e = np.where(np.abs(x - seam) < 2.4 * K, .97, d)
        ys, xs = np.nonzero(a * m > .3)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        out[name] = ((e[y0:y1, x0:x1], (a * m)[y0:y1, x0:x1]), ((w / 2 - x0) / (x1 - x0), (h / 2 - y0) / (y1 - y0)), 'y', 'bleed')
    out['dust'] = dust(150)
    return out


def scrolls():
    """봉인의 두루마리: 검은 비단에 옅은 글씨. 굴대가 앞서 구르며 풀린다"""
    rng, W, H = np.random.default_rng(49), 70, 700
    x, y = grid(W, H)
    wave = 1.6 * np.sin(y * .021) + .9 * np.sin(y * .053 + 1)
    e = np.minimum(x - 4 - wave, W - 4 - x + wave) + 1.4 * (noise(rng, W * K, H * K, 14, 14) - .5)
    fray = 5.5 * smooth(.66, .84, noise(rng, W * K, H * K, 26, 18)) * (.5 + .5 * noise(rng, W * K, H * K, 12, 12))  # 해진 가장자리
    a = smooth(-.35, .35, e - fray)
    weave = .5 + .25 * np.sin(x * 2.6) + .25 * np.sin(y * 2.6)
    d = np.clip(.95 - .1 * grain(rng, W, H, 30, 1.3) - .05 * weave, 0, 1)
    fold = np.zeros_like(x)
    for cy in np.cumsum(rng.uniform(58, 96, 9)):  # 접혀 있던 자리: 어두운 골 옆에 밝은 등
        v = y - cy - 1.5 * np.sin(x * .07 + cy)
        fold = np.maximum(fold, np.exp(-((v - 2.4) / 1.5) ** 2) * (.5 + .5 * noise(rng, W * K, H * K, 18, 4)))
        d = np.where(np.abs(v) < .9, .99, d)
    d = d - .3 * fold
    d = np.where((np.abs(e - 5.5) < .8) & (noise(rng, W * K, H * K, 7, 40) > .34), .42, d)
    lock = 352
    ys = [y_ for y_ in range(34, H - 20, 53) if abs(y_ - lock) > 44]
    ink = brushed(rng, W, H, [(W * .5 + rng.uniform(-2, 2), y_, i % 8) for i, y_ in enumerate(ys)], 50)
    d = d * (1 - ink) + .36 * ink
    u, v = x - W / 2, y - lock  # 한가운데 달린 자물쇠 하나: 둥근 쇠에 열쇠 구멍
    q = np.hypot(u, v) + .8 * (noise(rng, W * K, H * K, 10, 10) - .5)
    hole = (np.hypot(u, v + 4) < 5.8) | ((v > -2) & (v < 12) & (np.abs(u) < 1.8 + .34 * (v + 2)))
    d = np.where(q < 27, np.where((np.abs(q - 22) < 1.6) | hole, .3, .97), d)
    W2, H2 = 106, 30
    x, y = grid(W2, H2)
    v = (y - H2 / 2)
    core = np.where(np.abs(x - W2 / 2) < 37, 11.5, np.where(np.abs(x - W2 / 2) < 45, 6, 8.5 * np.sqrt(np.clip(1 - ((np.abs(x - W2 / 2) - 47) / 5) ** 2, 0, 1))))
    ra = smooth(-.5, .5, core - np.abs(v))
    rd = np.clip(.95 - .7 * np.exp(-((v / np.maximum(core, 1) + .35) / .2) ** 2), .2, 1)
    rd = np.where((np.abs(np.abs(x - W2 / 2) - 37) < 1.2), .98, rd)
    rd = engrave(rd, x, 3.1, light=.24, rng=rng, solid=.86)
    return {'strip': ((np.clip(d, .3, 1), a), (.5, 0), 'y', 'bleed'), 'under': (pale(blur(a, 5) * .8), (.5, 0), 'y'), 'roll': ((rd, ra), (.5, .5), 'x', 'blob'), 'dust': dust(130)}


def triangles():
    """육망성의 한 변: 붓이 한 번에 긋고 지나간 굵은 획. 속에 금줄 하나가 비친다"""
    rng, W, H = np.random.default_rng(50), 400, 44
    x, y = grid(W, H)
    v = y - H / 2 - 1.6 * np.sin(x * .012 + .4)
    half = np.interp(x, [0, 10, 40, 300, 380, 398], [7, 15, 16.5, 15.5, 13, 5]) + 1.8 * (noise(rng, W * K, 1, 50, 1) - .5)
    hair = noise(rng, W * K, H * K, 120, 1.8)
    a = smooth(-.5, .5, half - np.abs(v) + 1.8 * (noise(rng, W * K, H * K, 26, 2.4) - .5))
    a = a * (1 - .9 * smooth(.64, .74, hair) * smooth(330, 392, x))
    d = np.clip(.97 - .5 * smooth(.6, .8, hair) * (np.abs(v) > 6), .2, 1)
    d = np.where(np.abs(v) < 2.2, np.where(np.abs(v) < 1.3, .18, .9), d)
    star = smooth(1.2, .4, np.abs(np.abs(v) - 9.5)) * (np.abs((x / 26) % 1 - .5) < .3)
    d = np.where(star > .5, .3, d)
    S = 60
    x, y = grid(S, S)
    cx, cy = x - S / 2, y - S / 2
    star, hexa = hexagram(cx, cy, 1)
    ka = smooth(-.5, .5, 23 - hexa + 1.2 * (noise(rng, S * K, S * K, 8, 8) - .5))
    kd = np.full_like(x, .96)
    kd = np.where(np.abs(hexa - 18) < 1.2, .24, kd)
    kd = np.where(star, .2, kd)
    return {'beam': (biggest((d, a)), (0, .5), 'x', 'bleed'), 'knot': ((kd, ka), (.5, .5), 'x', 'blob'), 'dust': dust(130)}


def legs():
    """교주의 등에서 뻗은 거미 다리: 마디가 둘이다. 윗마디는 쇠, 아랫마디는 낫처럼 휜 날"""
    rng, W, H = np.random.default_rng(51), 236, 60
    u, t, q = tube(W, H, [(16, 32), (70, 22), (140, 22), (220, 32)], lambda t: 12.5 + 3.4 * np.sin(t * 3.14) + 3.6 * np.exp(-((t - 0) / .06) ** 2) + 3.6 * np.exp(-((t - 1) / .06) ** 2))
    a = smooth(.5, -.5, q + 1.2 * (noise(rng, W * K, H * K, 8, 8) - .5))
    d = engrave(np.clip(.88 - .6 * np.exp(-((u + .35) / .3) ** 2), 0, 1), t * 220 + 5 * u, 3.4, light=.2, rng=rng, solid=.86)
    plate = np.abs((t * 5.5) % 1 - .5) * 2
    d = np.where(plate > .93, .98, np.where((plate > .84) & (u < .2), .24, d))  # 겹친 갑주의 이음매
    d = np.where((np.abs(u - .55) < .1) & (plate < .8), .3, d)
    d = np.maximum(d, .97 * smooth(-2.4, -1.1, q))
    joint = {}
    W2, H2 = 330, 96
    u, t, q = tube(W2, H2, [(18, 24), (90, 14), (180, 22), (262, 48), (318, 88)], lambda t: 17 * (1 - t) ** .55 + 1 + 3 * np.exp(-(t / .07) ** 2))
    a2 = smooth(.5, -.5, q + 1.1 * (noise(rng, W2 * K, H2 * K, 8, 8) - .5))
    d2 = engrave(np.clip(.9 - .62 * np.exp(-((u + .1) / .26) ** 2), 0, 1), t * 330 + 9 * u, 3.5, light=.2, rng=rng, solid=.86)
    d2 = np.where(u > .42, .32 + .34 * noise(rng, W2 * K, H2 * K, 20, 4), d2)  # 갈아 낸 안쪽 날
    d2 = np.maximum(d2, .97 * smooth(1.5, .6, np.abs(u - .42) * 14))
    d2 = np.maximum(d2, .97 * smooth(-2.4, -1.1, q))
    S = 50
    x, y = grid(S, S)
    r = np.hypot(x - S / 2, y - S / 2)
    ja = smooth(-.5, .5, 20 - r)
    jd = np.where(np.abs(r - 13) < 1.4, .22, np.where(r < 6, .3 + .5 * smooth(1, 6, r), .95))
    return {'thigh': ((np.clip(d, .27, 1), a), (16 / W, 32 / H), 'x', 'bleed'), 'shin': ((np.clip(d2, .27, 1), a2), (18 / W2, 24 / H2), 'x', 'bleed'), 'joint': ((jd, ja), (.5, .5), 'x', 'blob'), 'dust': dust(150)}


def cracks():
    """유리가 깨지듯 갈라지는 공간: 가운데는 벌어지고 끝은 머리카락처럼 가늘다. 꺾이는 큰 틀은 곧되, 획은 붓으로 그은 것이다(1-1 5차 심사: 자로 그은 벡터 다각형처럼 보였다):
    누른 자리마다 굵기가 달라지고, 테는 붓털에 뜯기고, 끝은 갈필로 마른다"""
    out = {}
    for name, seed in (('crack', 52), ('crack2', 57)):
        rng, W, H = np.random.default_rng(seed), 560, 150
        x, y = grid(W, H)
        wob = lambda a, b: noise(rng, W * K, H * K, a * K, b * K) - .5
        x, y = x + 7 * wob(38, 38) + 2.4 * wob(9, 9), y + 9 * wob(46, 46) + 3.2 * wob(11, 7)  # 손이 떨린 만큼만 휜다
        px = np.r_[0, 34, 128, 214, 316, 420, W - 4] + np.r_[0, rng.uniform(-12, 12, 5), 0]
        py = H / 2 + np.r_[0, 0, 8, 0, -9, 5, -3] * (1 if name == 'crack' else -1)

        def cut(x0, y0, x1, y1, w0, w1):  # 곧은 틈 하나: 양 끝의 너비가 다르다
            t = np.clip(((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2), 0, 1)
            return np.hypot(x - x0 - t * (x1 - x0), y - y0 - t * (y1 - y0)) - (w0 + (w1 - w0) * t)
        wide = lambda u: min(13.5 * (1 - u / W) ** 1.25 + 1.3, 3 + .3 * u)
        q = np.minimum.reduce([cut(px[i], py[i], px[i + 1], py[i + 1], wide(px[i]), wide(px[i + 1])) for i in range(6)])
        core = np.minimum.reduce([cut(px[i], py[i], px[i + 1], py[i + 1], wide(px[i]) * .3, wide(px[i + 1]) * .3) for i in range(4)])
        for i, s_ in ((1, 1), (2, 1), (3, -1), (4, -1), (5, 1)):  # 갈래: 꺾인 바깥으로 곧게 뻗고, 한 번 더 꺾인다
            s_ = s_ * (1 if name == 'crack' else -1)
            long, ang = rng.uniform(58, 84) * (1 - .06 * i), rng.uniform(.5, .82)
            ex, ey = px[i] + long * np.cos(ang), py[i] + s_ * long * np.sin(ang)
            fx, fy = ex + long * .62 * np.cos(ang * .35), ey + s_ * long * .62 * np.sin(ang * .35)
            w0 = wide(px[i]) * .52
            q = np.minimum(q, np.minimum(cut(px[i], py[i], ex, ey, w0, w0 * .45), cut(ex, ey, fx, fy, w0 * .45, .2)))
        press = noise(rng, W * K, H * K, 54 * K, 54 * K)  # 붓을 누른 만큼 굵어졌다 가늘어진다
        hair = noise(rng, W * K, H * K, 30 * K, 1.1 * K)
        stem = np.minimum.reduce([cut(px[i], py[i], px[i + 1], py[i + 1], wide(px[i]) + 2, wide(px[i + 1]) + 2) for i in range(6)])
        hair = np.where(stem < 0, hair, noise(rng, W * K, H * K, 5 * K, 5 * K) * .8 + .2)  # 가로로 긴 붓결은 큰 줄기에만: 비스듬한 갈래에 얹으면 가로줄로 끊긴다
        q = q + 2.6 * (.45 - press) * smooth(0, 60, x) + 1.5 * (hair - .5) + .9 * (noise(rng, W * K, H * K, 2.2 * K, 2.2 * K) - .5)
        a = smooth(.55, -.55, q)
        a = a * smooth(.0, .16, hair - (.02 + .34 * smooth(.6, 1, x / W)) * smooth(-7, 0, q))  # 얇은 데와 끝은 붓털 사이로 종이가 비친다
        d = np.where(core < 0, .34 + .5 * hair, .97 - .3 * smooth(.62, .9, hair) * smooth(-1, -5, q))  # 벌어진 틈으로 비치는 빛, 마른 붓결
        out[name] = (biggest((np.clip(d, .3, 1), a)), (0, .5), 'x', 'bleed')
    d, a = biggest(master('time', 2, 2))
    out['shard'] = (shape((d, a), h=62, dark=.4, gain=1.6), (.5, .5), 'y', 'bleed')
    # 금과 금 사이의 유리 면: 꼭짓점(0, 가운데)에서 벌어지는 쐐기를 각지게 자른 것. 면마다 밝기가 다르고, 테는 한쪽만 짙다. 맞지 않는다
    for name, seed, cut in (('facet', 521, [(44, -.44), (96, -.5), (132, -.12), (118, .47), (58, .4)]), ('facet2', 522, [(150, -.46), (236, -.4), (262, .06), (214, .46), (142, .1)]), ('facet3', 523, [(138, .2), (206, .5), (150, .52)])):
        rng, W, H = np.random.default_rng(seed), 272, 230
        x, y = grid(W, H)
        pts = [(r_ * np.cos(t), H / 2 + r_ * np.sin(t)) for r_, t in cut]
        x, y = x + 3 * (noise(rng, W * K, H * K, 24 * K, 24 * K) - .5) + 1.6 * (noise(rng, W * K, H * K, 4 * K, 4 * K) - .5), y + 3 * (noise(rng, W * K, H * K, 24 * K, 24 * K) - .5)
        face = poly(W, H, pts) * smooth(.12, .4, noise(rng, W * K, H * K, 3 * K, 3 * K) + .35)
        cx, cy = np.mean([q[0] for q in pts]), np.mean([q[1] for q in pts])
        far_ = smooth(-60, 60, (x - cx) * .8 + (y - cy) * .6)  # 한쪽으로 짙어지는 유리
        ray = smooth(.56, .7, noise(rng, W * K, H * K, 60 * K, 7 * K))  # 갈필로 쓸린 자국(반듯한 빛줄기는 도형처럼 보였다)
        edge = np.zeros_like(x)
        for k_ in (0, 1):
            (x0, y0), (x1, y1) = pts[k_], pts[k_ + 1]
            t = np.clip(((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2), 0, 1)
            edge = np.maximum(edge, smooth(1.5, .5, np.hypot(x - x0 - t * (x1 - x0), y - y0 - t * (y1 - y0))) * (1 - .6 * t))
        out[name] = (pale(np.maximum(edge * .8, face * (.08 + .34 * far_) * (1 - .7 * ray) * (.75 + .5 * noise(rng, W * K, H * K, 50, 50)))), (0, .5), 'y')
    out['dust'] = dust(120)
    return out


# 이름: (구간 번호, src/arcade-phase2-last-v43.js 의 theme, 만드는 함수)
ATTACKS = {
    'stage40-closing-ribs': (505, 'chief-closing-ribs', rib),
    'stage41-raking-claws': (519, 'demons-raking-claws', claws),
    'stage42-resonant-sword': (529, 'chief-resonant-sword', slashes),
    'stage43-skidding-cars': (544, 'car-skidding-lanes', cars),
    'stage44-falling-letters': (551, 'shadow-falling-letters', pages),
    'stage45-fire-shutters': (560, 'alarm-fire-shutters', shutter),
    'stage47-circuit-traces': (583, 'chip-circuit-traces', circuit),
    'stage48-merging-masks': (596, 'collective-merging-masks', masks),
    'stage49-unrolling-scrolls': (603, 'elder-unrolling-scrolls', scrolls),
    'stage50-twin-triangles': (621, 'rian-twin-triangles', triangles),
    'stage51-walking-legs': (629, 'cultist-walking-legs', legs),
    'stage52-cracking-space': (639, 'cultist-cracking-space', cracks),
}

if __name__ == '__main__':
    kit.ATTACKS = ATTACKS
    kit.main(sys.argv[1:])
