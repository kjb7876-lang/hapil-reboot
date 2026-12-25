#!/usr/bin/env python3
"""합일 v43 · 11스테이지부터의 새 큰 공격 조각(12-25 AAA 점검)
11~52스테이지의 큰 공격이 거의 다 "양옆 붓 벽, 가운데로 비킨다"였다. 보스마다 다른 물건이 다른 길로 움직이게 하고, 그 물건을 여기서 먹으로 굽는다.
굽는 법(먹 몸·한지 테·붉은 예고의 세 겹)과 원화 읽기는 build-early-panels-v43.py 를 그대로 빌린다. 움직임은 src/arcade-phase2-late-v43.js.
    PYTHONDONTWRITEBYTECODE=1 python3 tools/build-late-panels-v43.py <m0 저장소> <원화 폴더 ink-art-1222/masters> <원화 폴더 aaa-1224/masters> [--only 이름,…] [--preview 그림.jpg] [--js src/arcade-phase2-late-art-v43.js]
결과: media/phase2-late/<이름>.webp, 자리표는 src/arcade-phase2-late-art-v43.js(--js)."""
import importlib.util
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('early_panels', os.path.join(HERE, 'build-early-panels-v43.py'))
kit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(kit)
kit.FOLDER, kit.EXPORT, kit.SOLID = 'phase2-late', 'HapilPhase2LateArt', True
K, smooth, noise, Sheet = kit.K, kit.smooth, kit.noise, kit.Sheet
shape, master, kept, frame, ribbon, ragged, blur, over, dust, trim = kit.shape, kit.master, kit.kept, kit.frame, kit.ribbon, kit.ragged, kit.blur, kit.over, kit.dust, kit.trim


# ── 다듬는 도구 ─────────────────────────────────────────────────────────────
def grid(w, h):
    """논리 좌표의 화판: (x, y)"""
    y, x = np.mgrid[0:round(h * K), 0:round(w * K)].astype(np.float32) / K
    return x, y


def poly(w, h, *shapes):
    """논리 좌표의 다각형들을 매끈하게 채운다"""
    n = 4
    im = Image.new('L', (round(w * K) * n, round(h * K) * n))
    g = ImageDraw.Draw(im)
    for pts in shapes:
        g.polygon([(x * K * n, y * K * n) for x, y in pts], fill=255)
    return np.asarray(im.resize((round(w * K), round(h * K)), Image.BOX), np.float32) / 255


def biggest(src, at=.4, step=3):
    """가장 큰 한 덩이만 남긴다: 떨어져 나온 물방울과 부스러기는 쌀알탄으로 읽힌다"""
    d, a = src
    h, w = a.shape[0] // step * step, a.shape[1] // step * step
    m = a[:h, :w].reshape(h // step, step, w // step, step).max((1, 3)) > at
    left, best = m.copy(), np.zeros_like(m)
    while left.sum() > best.sum():
        now = np.zeros_like(m)
        now.flat[np.argmax(left)] = True
        while True:
            q = np.pad(now, 1)
            more = (q[1:-1, 1:-1] | q[:-2, 1:-1] | q[2:, 1:-1] | q[1:-1, :-2] | q[1:-1, 2:]) & m
            if (more == now).all():
                break
            now = more
        left &= ~now
        best = now if now.sum() > best.sum() else best
    keep = np.zeros_like(a)
    keep[:h, :w] = np.kron(best, np.ones((step, step)))
    return trim(d, a * keep)


def cut(sheet, box):
    """흰 바탕의 원화 판에서 칸에 매이지 않고 잘라 온다(칸 밖으로 넘친 그림)"""
    im = np.asarray(Image.open(os.path.join(kit.KEEP, sheet + '.png')).convert('L').crop(box), np.float32)
    d = np.clip((247 - im) / 225, 0, 1)
    return biggest((d, smooth(.08, .34, d)))


def level(src, slope):
    """원근으로 기운 윗선을 눕힌다: 한 칸 옆으로 갈 때마다 slope 만큼 올린다"""
    out = [np.zeros_like(q) for q in src]
    h, w = src[0].shape
    for x in range(w):
        up = round(x * slope)
        for q, o in zip(src, out):
            o[:h - up, x] = q[up:, x]
    return trim(*out)


def fill(src):
    """줄마다 왼쪽 끝과 오른쪽 끝, 칸마다 위 끝과 아래 끝 사이를 메운 몸: 흰 살이 뚫려 보이지 않게"""
    d, a = src
    on = a > .4
    run = lambda m, axis: np.maximum.accumulate(m, axis) & np.flip(np.maximum.accumulate(np.flip(m, axis), axis), axis)
    body = run(on, 0) & run(on, 1)
    return d, np.maximum(a, blur(body.astype(np.float32), 1))


def put(board, src, x, y):
    """src 를 화판 위 (x, y: 왼쪽 위, 픽셀)에 겹친다"""
    D, A = board
    d, a = src
    x0, y0, x1, y1 = max(0, x), max(0, y), min(A.shape[1], x + a.shape[1]), min(A.shape[0], y + a.shape[0])
    if x1 <= x0 or y1 <= y0:
        return
    q, m = d[y0 - y:y1 - y, x0 - x:x1 - x], a[y0 - y:y1 - y, x0 - x:x1 - x]
    D[y0:y1, x0:x1] = D[y0:y1, x0:x1] * (1 - m) + q * m
    A[y0:y1, x0:x1] = 1 - (1 - A[y0:y1, x0:x1]) * (1 - m)


def board(w, h):
    return np.zeros((round(h * K), round(w * K)), np.float32), np.zeros((round(h * K), round(w * K)), np.float32)


def lay(now, src, x, y, line=2.2, tone=.06):
    """put 과 같지만 앞에 놓인 것의 둘레에 밝은 금을 남긴다: 검은 것끼리 겹쳐도 따로 보인다"""
    d, a = src
    n = round(line) + 2
    wide = np.asarray(Image.fromarray((np.pad(a, n) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(2 * round(line) + 1)), np.float32) / 255
    put(now, (np.full_like(wide, tone), wide * (now[1].max() > 0) * on(now, wide.shape, x - n, y - n)), x - n, y - n)
    put(now, src, x, y)


def on(now, shape_, x, y):
    """화판에서 이미 그림이 있는 자리만(밝은 금이 바깥 윤곽까지 두르지 않게)"""
    h, w = shape_
    out = np.zeros(shape_, np.float32)
    x0, y0, x1, y1 = max(0, x), max(0, y), min(now[1].shape[1], x + w), min(now[1].shape[0], y + h)
    if x1 > x0 and y1 > y0:
        out[y0 - y:y1 - y, x0 - x:x1 - x] = smooth(.4, .7, now[1][y0:y1, x0:x1])
    return out


def engrave(d, across, pitch=3.4, dark=.97, light=.3, soft=.16, rng=None, solid=.8):
    """고른 그러데이션을 목판의 칼자국으로 바꾼다(원화와 같은 결). across 는 칼자국을 가로지르는 좌표(논리 px), pitch 는 칼자국 사이.
    solid 보다 짙은 데는 통째로 먹, 옅을수록 칼자국이 가늘어진다"""
    if rng is not None:
        h, w = d.shape
        across = across + pitch * .55 * (noise(rng, w, h, 34, 34) - .5) + pitch * .22 * (noise(rng, w, h, 9, 9) - .5)
        d = d + .16 * (noise(rng, w, h, 7, 7) - .5)
    line = np.abs((across / pitch) % 1 - .5) * 2  # 0 칼자국의 가운데 .. 1 사이
    ink = smooth(-soft, soft, d / solid - line)
    return np.clip(light * (.35 + .9 * d) * (1 - ink) + dark * ink, 0, 1)


def grain(rng, w, h, long=30, fine=1.6):
    """갈필: 가로로 긴 붓결 0~1"""
    return noise(rng, round(w * K), round(h * K), long * K, fine * K)


# ── 공격마다의 조각 ─────────────────────────────────────────────────────────
def waves():
    big = shape(biggest(master('nature', 0, 2)), w=290, dark=.36, gain=1.5)
    return {'wave': (big, (.5, .985), 'x', 'hug')}


def trash():
    """던져진 쓰레기 세 가지: 봉투 더미, 넘친 쓰레기통, 포개진 봉투. 날아올 때도 같은 그림이라 무엇이 떨어질지 미리 보인다"""
    d, a = frame('r1674/trash-fallen.webp', solid=.3)
    h, w = a.shape
    keep = lambda *pts: np.asarray(blur(poly(w / K, h / K, [(x / K, y / K) for x, y in pts]), .8))
    lone = keep((0, 0), (152, 0), (158, 117), (128, 140), (108, 143), (86, 158), (78, 172), (76, 200), (0, 200))  # 왼쪽에 따로 선 봉투
    right = keep((394, 0), (374, 44), (369, 112), (373, 134), (388, 162), (396, 233), (535, 233), (535, 0))  # 오른쪽 큰 봉투(왼 옆은 앞의 봉투에 가려진다)
    pile = shape(biggest((d, a * (1 - lone))), w=176, dark=.42, gain=1.9)
    bag = biggest((d, a * lone))
    back = biggest((d, a * right))
    im = np.asarray(Image.open(os.path.join(os.path.dirname(kit.M0.rstrip('/')), 'hapil1/assets/vfx/bosses/v3102/ep1b02_sloth_trash_cluster.webp')).convert('RGBA'), np.float32)
    body = smooth(.35, .8, im[..., 3] / 255)
    body = np.minimum(body, blur(kit.grow(1 - kit.grow(1 - body, 6), 7), 1.2))  # 실처럼 늘어진 오물은 걷어 낸다: 맞는 자리가 어디인지 흐려진다
    can = biggest(trim(1 - im[..., :3].mean(2) / 255, body))
    can = shape(can, h=136, dark=.36, gain=1.9)
    two, three = board(190, 160), board(190, 150)

    def seat(now, src, x, base):  # 밑동을 바닥 높이(base)에 맞춰 놓는다
        lay(now, src, round(x * K), round(base * K) - src[1].shape[0])
    seat(two, shape(bag, w=72, dark=.46, gain=1.9, flip=True), 100, 142)
    seat(two, can, 30, 146)
    seat(two, shape(bag, w=70, dark=.44, gain=1.9), 2, 152)
    seat(three, shape(back, w=100, dark=.42, gain=1.9), 74, 132)
    seat(three, shape(bag, w=90, dark=.44, gain=1.9), 4, 134)
    seat(three, shape(bag, w=62, dark=.46, gain=1.9, flip=True), 72, 142)
    return {'heap': (pile, (.5, .93), 'x', 'bleed'), 'heap2': (trim(*two), (.5, .95), 'x', 'bleed'), 'heap3': (trim(*three), (.5, .95), 'x', 'bleed'), 'dust': dust(190)}


def scales(u, v, wide, tall):
    """기와처럼 겹친 비늘: 줄마다 반 칸씩 어긋난다. (등의 밝기, 아래 끝의 짙은 선)"""
    row = np.floor(v / tall)
    s, t = (u / wide + .5 * (row % 2)) % 1 - .5, (v / tall) % 1
    r = np.hypot(s * 2, np.maximum(t - .3, 0) * 1.5)
    return np.clip((1 - t) * (1 - np.abs(s) * 1.7), 0, 1), smooth(.7, .92, r)


def serpent():
    """바다뱀을 위에서 본 모습. 머리는 아래(나아가는 쪽)를 보고, 몸은 마디를 겹쳐 잇는다"""
    rng, out = np.random.default_rng(13), {}
    lit = lambda x, half: np.exp(-((x / half + .34) / .34) ** 2)  # 왼쪽 위에서 드는 빛
    for name, fins in (('coil', False), ('fin', True)):
        w, h, half = 76, 40, 26
        x, y = grid(w, h)
        x = x - w / 2
        a = smooth(.5, -.5, np.abs(x) - (half + .8 - 3.6 * ((y - h / 2) / (h / 2)) ** 2)) * smooth(-.4, .4, y - 1) * smooth(-.4, .4, h - 1 - y)
        back, line = scales(x, y, 11.5, 8.5)
        d = .93 - .42 * lit(x, half) * (.45 + .55 * back) + .12 * line + .1 * smooth(.55, 1, np.abs(x) / half)
        spine = smooth(5.2, 4.2, np.abs(x) + 2.2 * np.abs(((y / 17) % 1) - .5) * 4)  # 등줄기의 마름모
        d = np.maximum(d, .99 * spine)
        if fins:
            side = [[(w / 2 + s * (half - 5), 34), (w / 2 + s * (half + 11), 5), (w / 2 + s * (half - 3), 14)] for s in (-1, 1)]
            f = poly(w, h, *side)
            d, a = np.where(a > .5, d, .97 - .3 * smooth(.5, 0, np.abs((np.abs(x) - half) / 8 - .5))), np.maximum(a, f)
        d = np.maximum(engrave(np.clip(d - .1 * (noise(rng, w * K, h * K, 5, 3) - .5), .3, 1), y + .42 * np.abs(x), 2.9, light=.42, solid=.9), .97 * line * (np.abs(x) < half))
        out[name] = ((d, a), (.5, .5), 'y')
    # 머리: 목에서 턱으로 벌어졌다가 주둥이로 모인다
    w, h, top, long = 112, 146, 22, 96
    x, y = grid(w, h)
    x, v = x - w / 2, (y - top) / long
    half = np.interp(v, [-.2, 0, .12, .3, .43, .56, .72, .86, .95, 1.0, 1.02], [24, 25, 27, 34, 37, 34, 26, 20.5, 16.5, 9, 0])
    a = smooth(.5, -.5, np.abs(x) - half) * smooth(-.4, .4, y - 2) * (v < 1.02)
    back, line = scales(x, y, 12 - 3 * np.clip(v, 0, 1), 9.5)
    plate = smooth(.44, .6, v)
    d = .92 - .38 * lit(x, half + .1) * (.5 + .5 * back * (1 - plate)) + .12 * line * (1 - plate) + .14 * smooth(.62, 1, np.abs(x) / np.maximum(half, 1))
    # 콧잔등의 굵은 판과 이마의 골
    d += .16 * smooth(1.5, .6, np.abs(np.abs(x) - (4 + 11 * np.clip(1 - v, 0, 1)))) * smooth(.3, .42, v) * smooth(1, .9, v)
    for s in (-1, 1):  # 눈: 치켜뜬 살구씨, 눈썹 뼈가 덮는다
        ex, ey = x - s * 19.5, y - (top + long * .545)
        u, q = ex * .82 + ey * s * .57, -ex * s * .57 + ey * .82
        eye = smooth(1.06, .82, np.hypot(u / 8.6, q / (3.9 * np.clip(1 - .25 * np.abs(u / 8.6), .1, 1))))
        brow = smooth(1, .5, np.hypot(u / 12.5, (q + 5.2) / 3.4))
        d = np.maximum(d, brow * 1.0)
        d = d * (1 - eye) + eye * np.where(np.abs(u + s * .4) < 1.5, .99, .06)
        d = np.maximum(d, .98 * smooth(1.5, .7, np.hypot((x - s * 6.4) / 1.7, (y - (top + long * .925)) / 2.6)))
    horns = [[(w / 2 + s * p[0], p[1]) for p in tri] for s in (-1, 1) for tri in (((25, 58), (54, 22), (32, 42)), ((29, 68), (52, 47), (34, 55)), ((22, 46), (41, 4), (28, 33)))]
    f = poly(w, h, *horns)
    d, a = np.where(a > .5, d, .97 - .22 * smooth(.3, .7, noise(rng, w * K, h * K, 4, 8))), np.maximum(a, f)
    s = Sheet(w * K, h * K)  # 갈라진 혀
    for i, end in enumerate((-9, 9)):
        s.ribbon(np.random.default_rng(130 + i), [(w / 2 * K, (top + long - 4) * K), ((w / 2 - 1) * K, (top + long + 12) * K), ((w / 2 + end) * K, (h - 3) * K)], lambda t: (4.6 - 2.8 * t) * K, (-.4, -.2), 3)
    a = np.maximum(a, np.clip(s.a, 0, 1))
    d = np.where(s.a > np.where(v < 1, 1, 0), .95, d)
    keep = np.maximum.reduce([np.clip(s.a, 0, 1) * (v > 1), 1 - smooth(-2, 1, np.abs(np.hypot((np.abs(x) - 19.5) / 10.5, (y - (top + long * .545)) / 8)) - 1.05)])  # 눈과 혀는 그대로
    cutd = engrave(np.clip(d, .05, 1), y + .5 * np.abs(x) * (1 - .8 * np.clip(v, 0, 1)), 2.9, light=.42, solid=.9)
    out['head'] = ((np.clip(d * keep + cutd * (1 - keep), .05, 1), a), (.5, .2), 'y', 'bleed')
    # 꼬리지느러미: 끝(뒤)은 위쪽. 초승달처럼 벌어진 두 갈래
    w, h = 84, 116
    x, y = grid(w, h)
    x = x - w / 2
    tail = np.interp(y, [0, 16, 30, 70, 116], [0, 1.5, 5, 11, 17])
    a = smooth(.5, -.5, np.abs(x) - tail)
    s = Sheet(w * K, h * K)
    for i, side in enumerate((-1, 1)):
        s.ribbon(np.random.default_rng(136 + i), [((w / 2 + side * p[0]) * K, p[1] * K) for p in ((0, 44), (11, 31), (24, 22), (37, 3))], lambda t: (17 * (1 - t) ** .7 + 1.4) * K, (-.36, .12), 5)
    fin = np.clip(s.a, 0, 1)
    body = engrave(np.clip(.9 - .42 * lit(x, tail + 1), .3, 1), y + .5 * np.abs(x), 2.9, light=.42, rng=rng, solid=.9)
    out['tail'] = ((np.clip(np.where(a > .5, body, np.where(s.t > .52, .97, .34)), .3, 1), np.maximum(a, fin)), (.5, .94), 'y', 'bleed')
    return out


def polar(rng, x, y, cx, cy, along=60, fine=2.4):
    """둥근 것의 갈필: 가운데를 도는 붓결"""
    r, th = np.hypot(x - cx, y - cy), (np.arctan2(y - cy, x - cx) / (2 * np.pi)) % 1
    n = noise(rng, 900, 400, along, fine)
    n = n * smooth(0, 90, np.arange(900))[None] + np.roll(n, 450, 1) * (1 - smooth(0, 90, np.arange(900))[None])  # 이음매를 감춘다
    return r, th, n[np.clip((r * K).astype(int), 0, 399), np.clip((th * 899).astype(int), 0, 899)]


def kitchen():
    """무쇠 프라이팬(손잡이가 왼쪽 끝)과 큰 식칼(날이 아래, 자루가 왼쪽)"""
    rng = np.random.default_rng(14)
    W, H, cx, cy, R = 352, 156, 272, 78, 71
    x, y = grid(W, H)
    r, th, brush = polar(rng, x, y, cx, cy)
    lip = np.cos((th - .62) * 2 * np.pi)  # 왼쪽 위가 밝다
    pan = smooth(R + .5, R - .5, r)
    d = .84 - .3 * smooth(.45, .8, brush) + .14 * smooth(R - 24, R - 10, r)
    d -= .34 * np.exp(-(((x - cx) * .8 + (y - cy) * .6 + 25) / 17) ** 2 - (((x - cx) * -.6 + (y - cy) * .8) / 34) ** 2) * (.4 + .6 * brush)  # 기름진 번들거림
    ring = smooth(R - 10.5, R - 9, r)
    d = np.where(ring > .5, .93 - .5 * np.clip(lip, 0, 1) ** 2 * (.5 + .5 * brush), d)
    d = np.maximum(d, .99 * smooth(1.6, .5, np.abs(r - (R - 10))))
    gx = np.interp(x, [6, 14, 60, 180, 206, 216], [0, 11, 9.5, 11, 17, 27])
    grip = smooth(.5, -.5, np.abs(y - cy) - gx) * (x < 216) * (1 - smooth(5.2, 4.2, np.hypot(x - 21, y - cy)))
    g = grain(rng, W, H, 34, 1.5)
    hd = .92 - .42 * np.exp(-((y - cy + 4) / 2.6) ** 2) * (.35 + .65 * g) + .08 * smooth(.6, 1, np.abs(y - cy) / np.maximum(gx, 1))
    for rx, ry in ((206, -8), (206, 8)):
        q = np.hypot(x - rx, y - cy - ry)
        hd = np.where(q < 4, .5 + .45 * smooth(1, 4, q), hd)
    body = np.maximum(pan, grip)
    d = np.where(pan > .5, d, hd)
    out = {'pan': ((np.clip(d, .28, 1), ragged(rng, body, .8)), (.03, .5), 'x', 'bleed')}
    W, H = 246, 104
    x, y = grid(W, H)
    blade = poly(W, H, [(100, 5), (238, 8), (243, 15), (240, 92), (232, 99), (170, 100), (101, 95)])
    hole = smooth(5.6, 4.6, np.hypot(x - 226, y - 24))
    g = grain(rng, W, H, 44, 1.3)
    slant = x + y * .8
    d = .9 - .05 * g - .36 * np.exp(-((slant - 176) / 15) ** 2) - .24 * np.exp(-((slant - 205) / 5) ** 2) - .16 * np.exp(-((slant - 262) / 13) ** 2)  # 비스듬히 스친 쇠 빛
    d = np.where(y > 80 + 2 * np.sin(x * .07), .44 - .2 * smooth(.4, .8, g) + .36 * smooth(97, 101, y), d)  # 갈아 낸 날
    d = np.maximum(d, .98 * smooth(1.4, .5, np.abs(y - 80 - 2 * np.sin(x * .07))))
    d += .14 * smooth(.6, .8, noise(rng, W * K, H * K, 13, 11))  # 눌어붙은 때
    d = np.maximum(d, .97 * smooth(2.6, 1.2, np.minimum(np.minimum(x - 101, 241 - x), y - 6)))
    gx = np.interp(x, [2, 10, 50, 92, 104], [8, 11.5, 10, 12, 13])
    grip = smooth(.5, -.5, np.abs(y - 21) - gx) * (x > 2) * (x < 106)
    hd = .95 - .3 * np.exp(-((y - 16) / 2.6) ** 2) * g
    for rx in (24, 52, 80):
        q = np.hypot(x - rx, y - 21)
        hd = np.where(q < 3.6, .42 + .5 * smooth(1, 3.6, q), hd)
    body = np.maximum(blade * (1 - hole), grip)
    out['cleaver'] = ((np.clip(np.where(blade > .5, d, hd), .2, 1), ragged(rng, body, .7)), (.03, .2), 'x', 'blob')
    out['dust'] = dust(170)
    return out


def coins():
    d, a = biggest(kept('keep2', 1, 2))
    h, w = a.shape
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    r = np.hypot((x - (w - 1) / 2) / (w / 2), (y - (h - 1) / 2) / (h / 2))
    square = smooth(.17, .15, np.maximum(np.abs(x - (w - 1) / 2) / (w / 2), np.abs(y - (h - 1) / 2) / (h / 2)))
    a = smooth(1.0, .97, r) * (1 - square)
    return {'coin': (shape((d, a), w=108, dark=.4, gain=1.9), (.5, .5), 'x', 'bleed'), 'dust': dust(130)}


LIT = .3  # 이보다 옅은 면은 화면에서 종이 빛으로 보인다(가는 금은 .21)


def crystal(rng, w, h, lean=0.):
    """얼음 송곳 하나: 밑동이 아래, 끝이 위. 고른 그러데이션 기둥은 말뚝으로, 가로로 나란히 꺾인 면은 돌기둥으로 보였다(12-25 심사)
    → 끝에는 톱니처럼 엇갈린 어깨, 그 아래로는 길게 내려가는 세 면. 면마다 다른 높이에서 비스듬히 갈라지고, 면과 면 사이에 빛이 선다"""
    m, tip = w / 2, (w * (.5 + lean), 1.5)
    cut_ = [-1, rng.uniform(-.46, -.28), rng.uniform(.2, .4), 1]
    neck = [h * rng.uniform(*v) for v in ((.27, .32), (.13, .17), (.2, .25), (.31, .37))]
    if rng.random() < .5:
        neck = neck[::-1]
    mid = [h * rng.uniform(.56, .7) for _ in range(4)]
    wide = lambda v: w * .48 * float(np.interp(v / h, (0, .13, .33, .64, 1), (.3, .62, .86, 1, .94)))
    off = lambda v: (tip[0] - m) * max(0, 1 - v / h) * .85
    at = lambda j, v: (m + off(v) + wide(v) * cut_[j], v)
    x, y = grid(w, h)
    d, a, edge = np.full(x.shape, .5, np.float32), np.zeros_like(x), np.zeros_like(x)

    def line(p, q, thick=1.35):
        v = np.array(q) - np.array(p)
        L = max(1e-3, float(np.hypot(*v)))
        u = ((x - p[0]) * v[0] + (y - p[1]) * v[1]) / L
        c = np.abs((x - p[0]) * v[1] - (y - p[1]) * v[0]) / L
        return smooth(thick, thick * .4, c) * smooth(-.5, .5, u) * smooth(-.5, .5, L - u)

    def paint(pts, tone, lean_):
        nonlocal d, a
        f = poly(w, h, pts)
        t = np.full(x.shape, tone, np.float32) + .16 * smooth(h, h * .3, y) - .08
        if .2 < tone < .84:
            t = engrave(t, x + lean_ * y, 3.2, light=.14, rng=rng, solid=.86)
        else:
            t = t + (.12 if tone < .3 else .05) * (noise(rng, x.shape[1], x.shape[0], 5, 30) - .5)
        d = d * (1 - f) + t * f
        a = np.maximum(a, f)

    for j, tone in enumerate((.06, .56, .93)):  # 끝: 밝은 면, 칼자국 면, 먹 면
        paint([tip, at(j, neck[j]), at(j + 1, neck[j + 1])], tone, (.9, -.7, .5)[j])
    for j, tones in enumerate(((.5, .1, .62, .16), (.97, .6, .95, .44), (.94, .99, .7, .97))):
        cuts = sorted(rng.uniform(.4, .92) for _ in range(3))
        left, right = [neck[j]], [neck[j + 1]]
        for i, c in enumerate(cuts):  # 비스듬한 금: 옆면의 금과 높이가 맞지 않는다
            tilt = rng.uniform(.07, .16) * (1 if (i + j) % 2 else -1)
            left.append(max(left[-1] + 5, h * (c - tilt)))
            right.append(max(right[-1] + 5, h * (c + tilt)))
        left.append(h)
        right.append(h)
        for i in range(4):
            l0, l1, r0, r1 = min(left[i], h), min(left[i + 1], h), min(right[i], h), min(right[i + 1], h)
            lm, rm = (l0 + l1) / 2, (r0 + r1) / 2
            paint([at(j, l0), at(j + 1, r0), at(j + 1, rm), at(j + 1, r1), at(j, l1), at(j, lm)], tones[i], rng.uniform(.05, .3) * (1 if (i + j) % 2 else -1))
            if i:
                edge = np.maximum(edge, .85 * line(at(j, l0), at(j + 1, r0), .95))
    for j in range(4):  # 면이 만나는 모서리의 빛
        v = np.linspace(neck[j], h, 7)
        if 0 < j < 3:
            for p, q in zip(v, v[1:]):
                edge = np.maximum(edge, line(at(j, p), at(j, q), 1.5))
            edge = np.maximum(edge, line(tip, at(j, neck[j]), 1.3))
        if j < 3:
            edge = np.maximum(edge, line(at(j, neck[j]), at(j + 1, neck[j + 1]), 1.5))
    d = np.maximum(d, LIT)  # 맞는 몸 안에 종이처럼 밝은 넓은 면을 두지 않는다: 옅은 것은 안 맞는다는 규칙과 헷갈린다
    d = d * (1 - edge) + .21 * edge
    for i in range(3):  # 먹 면 안쪽에 비친 빛줄기
        px, py, n = m + wide(h * .6) * rng.uniform(.34, .84), h * rng.uniform(.36, .84), h * rng.uniform(.05, .13)
        d = d * (1 - (g := line((px, py), (px + off(py) * .2 + rng.uniform(-1, 1), py + n), .9))) + .1 * g
    for i in range(4):  # 옆구리의 이 빠진 자리
        side, v = (0 if i % 2 else 3), h * rng.uniform(.38, .92)
        cx, n, s = at(side, v)[0], rng.uniform(2.5, 5.5), 1 if side else -1
        a *= 1 - poly(w, h, [(cx + s * 3, v - n * 1.6), (cx - s * n, v - n * .1), (cx + s * 3, v + n * 1.1)])
    d = np.maximum(d, .9 * smooth(1.9, .8, np.abs(blur(a, 1.6) - .5) * 6) * (a > .5))  # 바깥 윤곽의 먹선
    return np.clip(d, .03, 1), a


def ice():
    """밑동을 나눠 가진 얼음 이빨 둘. 큰 송곳 하나에 작은 것들이 기대어 있다"""
    out = {}
    for name, seed, parts in (('ice', 171, ((40, 150, -.3, -26), (36, 118, .3, 28), (60, 320, .05, 1), (30, 84, -.24, -12), (28, 62, .26, 13))),
                              ('ice2', 176, ((38, 172, .28, 27), (40, 110, -.3, -26), (58, 292, -.06, -3), (30, 70, .26, 15), (28, 92, -.26, -11)))):
        rng, W, H = np.random.default_rng(seed), 94, 324
        now = board(W, H)
        for w, h, lean, dx in parts:
            q = crystal(rng, w, h, lean)
            lay(now, q, round((W / 2 + dx - w / 2) * K), round((H - h) * K), 2, .21)
        out[name] = (now, (.5, 1), 'y', 'seep')
    out['dust'] = dust(120)
    return out


def bolts():
    """하늘에서 갈라져 내리는 큰 번개 한 그루(다른 자리에는 뒤집어 쓴다). 뿌리나 나뭇가지로 읽히지 않게 마디는 곧고 꺾임은 날카롭다.
    왼쪽 아래 가지가 지나는 자리는 src/arcade-phase2-late-v43.js 의 LIMB 와 같아야 한다(영웅을 겨눈다)"""
    W, H = 340, 640
    s = Sheet(W * K, H * K)
    paths = [  # (꺾이는 점들, 처음 굵기, 끝 굵기)
        ([(178, -30), (214, 66), (150, 124), (222, 204), (164, 268), (232, 356), (184, 424), (222, 526), (172, 656)], 27, 9),
        ([(150, 124), (92, 152), (112, 204), (42, 250), (58, 292), (6, 342)], 12, 2.4),
        ([(222, 204), (274, 220), (256, 262), (318, 298), (302, 336), (338, 378)], 12, 2.4),
        ([(164, 268), (112, 316), (138, 364), (74, 426), (98, 474), (40, 542), (58, 580), (30, 632)], 18, 3),
        ([(232, 356), (282, 402), (256, 450), (312, 508), (292, 550), (334, 604)], 17, 3),
        ([(184, 424), (134, 470), (154, 516), (106, 570), (122, 604), (98, 646)], 11, 2.4),
        ([(222, 526), (262, 566), (248, 598), (284, 640)], 9, 2),
        ([(92, 152), (60, 140), (38, 158)], 6, 1.2), ([(274, 220), (300, 200), (330, 208)], 6, 1.2),
        ([(74, 426), (34, 430), (10, 456)], 6, 1.2), ([(138, 364), (166, 380), (160, 402)], 5, 1.2),
        ([(312, 508), (336, 498), (348, 512)], 5, 1.2), ([(256, 450), (228, 462), (232, 486)], 5, 1.2),
        ([(98, 474), (120, 486), (112, 506)], 5, 1.2), ([(214, 66), (252, 84), (244, 108), (280, 126)], 7, 1.4),
        ([(222, 204), (196, 232), (204, 250)], 6, 1.4), ([(134, 470), (100, 512), (108, 530)], 5, 1.2),
    ]
    for i, (pts, fat, thin) in enumerate(paths):
        rng = np.random.default_rng(1910 + i)
        P = np.array(pts, np.float32)
        d = np.diff(P, axis=0)
        L = np.hypot(d[:, 0], d[:, 1])
        u = d / L[:, None]
        far = np.concatenate([[0], np.cumsum(L)])

        def wide(t):  # 꺾일 때마다 붓을 눌러 굵게 나가고, 다음 꺾임까지 곧게 빠지며 가늘어진다. 끝은 뾰족하다. 옆선이 울퉁불퉁하면 나무뿌리로 읽힌다
            x = t * far[-1]
            j = min(len(L) - 1, max(0, int(np.searchsorted(far, x, 'right')) - 1))
            at = (x - far[j]) / L[j]
            press = (1.2 - .52 * at) * min(1, .74 + (x - far[j]) / 22 if j else 1)
            return max(1.1, max(thin, fat + (thin - fat) * t ** .8) * press * min(1, (far[-1] - x) / 24 + .1)) * K
        if i:
            P[0] -= u[0] * 5  # 가지는 줄기 속에서 나온다
        s.ribbon(rng, [(x * K, y * K) for x, y in P], wide, (-.16, .3) if i else (-.1, .26), 26)
        for j in range(1, len(P) - 1):  # 붓이 꺾이는 자리를 조금 지나친 가시
            w = max(thin, fat + (thin - fat) * (far[j] / far[-1]) ** .8)
            if w > 8:
                tip = P[j] + u[j - 1] * (w * .5 + 3)
                s.ribbon(rng, [tuple((P[j] - u[j - 1] * 7) * K), tuple(tip * K)], lambda t: w * .62 * (1 - t) ** .8 * K + .6, (-.4, 0), 4)
    a = np.clip(s.a * 1.15, 0, 1)
    return {'storm': ((np.clip(.66 + .34 * s.t, 0, 1), a), (.5, 0), 'y', 'ink')}


def circuits():
    d, a = kept('keep3', 0, 1)
    h, w = a.shape
    a = smooth(.5, .62, blur(np.maximum(a, fill((d, a))[1]), 1.5))
    out, turn = {}, lambda q, n: tuple(np.rot90(m, n) for m in q)
    for name, n, flip in (('chip', 0, False), ('chip2', 1, True), ('chip3', 2, False)):  # 똑같은 판이 줄지어 서면 타일 무늬로 보인다
        q = turn((d[:, ::-1], a[:, ::-1]) if flip else (d, a), n)
        top = shape(q, w=112, h=None, dark=.4, gain=2.1)
        W, H, t = 114, 124, 9
        now = board(W, H)
        x0 = round((W * K - top[1].shape[1]) / 2)
        for i in range(t * K, 0, -1):  # 아래로 드러난 옆면
            put(now, (np.full_like(top[0], .97 - .3 * ((i // 3) % 3 == 0)), top[1]), x0, i)
        lay(now, top, x0, 0, 2)
        out[name] = (trim(*now), (.5, .47), 'x', 'bleed')
    out['dust'] = dust(130)
    return out


def bombs():
    """포탄과, 떨어진 자리에서 터지는 먹 불꽃"""
    rng = np.random.default_rng(21)
    W, H = 38, 98
    x, y = grid(W, H)
    x = x - W / 2
    half = np.interp(y, [0, 6, 18, 24, 60, 74, 86, 93, 97], [11, 12, 8, 12.5, 12.5, 11, 7, 3, 0])  # 꼬리깃이 위, 뾰족한 코가 아래
    a = smooth(.5, -.5, np.abs(x) - half)
    d = .9 - .5 * np.exp(-((x + 4.5) / 2.6) ** 2) * (.5 + .5 * grain(rng, W, H, 2, 14)) + .1 * smooth(.6, 1, np.abs(x) / np.maximum(half, 1))
    for at in (24, 34, 61):
        d = np.maximum(d, .99 * smooth(1.5, .5, np.abs(y - at)))
    d = np.where(y < 18, np.where(np.abs(((x + 12) / 6) % 1 - .5) < .16, .4, .95), d)
    boom = over(shape(master('time', 1, 2), w=132, dark=.7, gain=1), shape(biggest(master('time', 2, 3)), w=118, dark=.42, gain=1.8))
    boom = over(boom, shape(master('time', 2, 2), w=112, dark=.3, gain=1.6))
    return {'shell': ((np.clip(d, .3, 1), a), (.5, .96), 'y'), 'blast': (boom, (.5, .5), 'x', 'bleed'), 'pit': (shape(master('time', 1, 2), w=126, dark=.72, gain=1), (.5, .5), 'x'), 'dust': dust(170)}


def rampart():
    """성문 하나만 열린 성벽의 왼쪽 반: 오른쪽 끝에 무너진 아치의 문기둥이 선다(오른쪽 반은 뒤집어 쓴다).
    창과 문이 달린 망루는 영웅보다 작은 장난감 성으로 보였다(12-25 심사) → 통짜 돌기둥, 벽에 물린 커다란 톱니바퀴, 벽이 앞으로 밀고 오는 돌 더미"""
    d, a = fill(kept('keep3', 2, 3))
    h, w = a.shape
    body = poly(w / K, h / K, [(x / 4 / K, y / 4 / K) for x, y in ((60, 888), (40, 760), (60, 690), (110, 560), (140, 320), (190, 220), (262, 90), (310, 20), (380, -8), (434, -8), (434, 92), (458, 96), (440, 190), (437, 300), (449, 308), (449, 344), (437, 352), (437, 770), (452, 792), (452, 888))])
    post = shape(biggest((d, a * blur(body, .8))), h=196, dark=.4, gain=1.8)
    fd, fa = fill(kept('keep3', 0, 0))
    x0, x1 = round(fd.shape[1] * .36), round(fd.shape[1] * .79)
    wall = shape(level((fd[:, x0:x1], fa[:, x0:x1]), .17), h=128, dark=.46, gain=2)
    top = np.median(np.argmax(wall[1] > .5, axis=0))
    wall[1][:max(0, round(top - 9 * K))] = 0  # 옆 망루의 토막이 이은 자리마다 굴뚝처럼 솟지 않게
    wall = trim(*wall)
    d, a = master('arms', 1, 2)
    h, w = a.shape
    line = ((0, 227), (45, 184), (68, 166), (112, 133), (152, 162), (196, 188), (214, 164), (240, 158), (268, 192), (300, 200), (334, 130), (380, 106), (412, 126), (440, 186), (474, 196), (500, 138), (545, 138), (592, 196), (640, 158), (690, 123), (716, 150), (728, 186), (762, 188), (778, 206), (796, 226), (796, 262), (0, 262))
    rocks = trim(d, a * blur(poly(w / K, h / K, [(x / 2 / K, (y + 440) / 2 / K) for x, y in line]), .8))
    rocks = [shape(rocks, w=196, dark=.3, gain=1.9), shape(rocks, w=172, dark=.34, gain=1.9, flip=True)]
    wheel = [shape(master('time', 0, 3), w=n, dark=.34, gain=1.7, turn=t) for n, t in ((104, 9), (78, 21))]
    W, H = 348, 206
    now, foot = board(W, H), (H - 12) * K
    x, n = W * K - post[1].shape[1] - round(wall[1].shape[1] * .82), 0
    while x > -wall[1].shape[1]:
        put(now, wall if n % 2 == 0 else (wall[0][:, ::-1], wall[1][:, ::-1]), x, foot - wall[1].shape[0])
        x -= round(wall[1].shape[1] * .95)
        n += 1
    for q, gx, gy in ((wheel[0], 122, 98), (wheel[1], 30, 78), (wheel[1], 206, 80)):
        lay(now, q, round(gx * K), foot - round(gy * K), 3, LIT)
    lay(now, post, W * K - post[1].shape[1], foot + 6 * K - post[1].shape[0], 3, LIT)
    for i, (rx, up) in enumerate(((-52, 3), (118, 6), (206, 0))):
        r = rocks[i % 2]
        lay(now, r, round(rx * K), H * K - r[1].shape[0] - up * K, 2, LIT)
    D, A = now
    A[:, W * K - 1:] = 0
    return {'wall': (trim(D, A), (1, .985), 'x', 'seep'), 'dust': dust()}


GLYPH = {  # 붓으로 새긴 글자: (점들, 굵기)…
    'no': (([(18, 26), (50, 22), (84, 23)], 9), ([(53, 24), (40, 40), (17, 54)], 8), ([(50, 38), (50, 58)], 8), ([(57, 38), (70, 46), (80, 54)], 8),
           ([(27, 62), (28, 82)], 8), ([(27, 63), (51, 61), (74, 63), (72, 82)], 8), ([(29, 81), (72, 80)], 8)),
    'halt': (([(50, 14), (50, 80)], 10), ([(51, 43), (78, 41)], 9), ([(27, 40), (28, 80)], 9), ([(12, 82), (50, 79), (90, 81)], 10)),
}


def handle():
    """자국과 같은 네모 밑면의 큰 도장: 넓은 받침, 잘록한 목, 손때 묻은 둥근 자루. 켜켜이 깎은 나무 결"""
    rng, W, H = np.random.default_rng(231), 124, 162
    x, y = grid(W, H)
    c = x - W / 2
    half = np.interp(y, [3, 8, 18, 34, 48, 60, 72, 84, 94, 98], [0, 12, 22, 26.5, 23, 15, 11.5, 14, 24, 29])
    knob = smooth(.5, -.5, np.abs(c) - half) * (y < 98)
    n = c / np.maximum(half, 1)
    lit = np.exp(-((n + .4) / .3) ** 2)
    kd = .98 - .82 * lit * smooth(4, 16, y) - .22 * np.exp(-((n - .72) / .12) ** 2)
    kd = engrave(np.clip(kd, .05, 1), y - 6.5 * (1 - n ** 2) * np.interp(y, [0, 34, 98], [-.4, 0, 1]), 3.3, light=.16, rng=rng, solid=.88)
    ring = (np.abs(y - 90 - 3 * (1 - n ** 2)) < 1.1) | (np.abs(y - 78 - 2.6 * (1 - n ** 2)) < 1.1)
    kd = np.where(ring, .05, kd)
    top = poly(W, H, [(24, 98), (100, 98), (117, 114), (7, 114)])
    front = poly(W, H, [(6, 114), (118, 114), (118, 152), (6, 152)])
    rubber = poly(W, H, [(10, 152), (114, 152), (114, 160), (10, 160)])
    g = grain(rng, W, H, 46, 1.7)
    td = engrave(np.clip(.34 + .5 * smooth(30, 0, np.abs(c)) * smooth(112, 96, y) + .1 * g, 0, 1), y * 1.0, 3.2, light=.16, rng=rng)
    fd = engrave(np.clip(.86 - .5 * np.exp(-((x - 30) / 20) ** 2) + .24 * (g - .5), 0, 1), y + .8 * noise(rng, W * K, H * K, 40, 12), 3.4, light=.2, rng=rng, solid=.86)
    d = np.where(front > .5, fd, np.where(top > .5, td, np.where(rubber > .5, .99, kd)))
    d = np.where((np.abs(y - 114) < 1) & (front + top > .5), .04, d)
    d = np.where((np.abs(y - 152) < .9) & (front + rubber > .5), .1, d)
    return d, ragged(rng, np.maximum.reduce([knob, top, front, rubber]), .6)


def seals():
    """거부의 도장: 붓글씨를 파낸 네모 도장 자국. 否(아니다)와 止(멈춰라). -mark 는 찍힐 자리에 먼저 배어 나오는 인주 자국(예고, 맞지 않는다)"""
    out = {}
    for i, (name, strokes) in enumerate(GLYPH.items()):
        W = 118
        rng = np.random.default_rng(230 + i)
        word = ribbon(100, 100, [(pts, lambda t, f=fat: f * min(1, .6 + t * 4) * min(1, (1.05 - t) / .2) ** .5, (-.3, .16), 8) for pts, fat in strokes], 23 + i)[1]
        x, y = grid(W, W)
        q = np.maximum(np.abs(x - W / 2), np.abs(y - W / 2))
        wob = 1.6 * (noise(rng, W * K, W * K, 16, 16) - .5)
        a = smooth(.5, -.5, q + wob - (W / 2 - 3))
        line = smooth(1.5, .8, np.abs(q + wob - (W / 2 - 10.5)))  # 안쪽에 파낸 테두리
        carve = np.zeros_like(a)
        o = round(9 * K)
        carve[o:o + word.shape[0], o:o + word.shape[1]] = word
        chip = smooth(.8, .86, noise(rng, W * K, W * K, 7, 5))  # 이 빠진 자리
        light = np.clip(np.maximum(carve * 1.1, line), 0, 1)  # 파낸 획은 뚫린 구멍이 아니라 밝은 바탕이다: 글자 사이에 서도 맞는다
        a = a * (1 - .85 * chip * smooth(18, 4, W / 2 - q) * (1 - light))
        d = .96 - .26 * smooth(.55, .85, noise(rng, W * K, W * K, 30, 3)) - .1 * noise(rng, W * K, W * K, 6, 6)
        out[name] = ((np.clip(d, .5, 1) * (1 - light) + .21 * light, np.clip(a, 0, 1)), (.5, .5), 'x', 'bleed')
        wet = np.clip(a * (1 - light) * (.62 + .5 * noise(rng, W * K, W * K, 14, 14) - .5 * smooth(.62, .8, noise(rng, W * K, W * K, 4, 4))), 0, 1)
        out[name + '-mark'] = (Image.fromarray(np.dstack([np.broadcast_to(kit.RED * .92, a.shape + (3,)), wet * 255]).astype(np.uint8), 'RGBA'), (.5, .5), 'x')
    out['stamp'] = (handle(), (.5, .97), 'y')
    out['dust'] = dust(150)
    return out


def lamps():
    """떨어지는 형광등: 낡은 등갓 아래 굵은 유리관이 물려 있고, 끊어진 전선이 늘어졌다. 관은 종이빛이라 먹 가운데 혼자 밝다"""
    rng = np.random.default_rng(24)
    W, H = 246, 96
    x, y = grid(W, H)
    g = grain(rng, W, H, 40, 1.6)
    rust = noise(rng, W * K, H * K, 9, 7)
    c = W / 2
    ridge = poly(W, H, [(62, 9), (184, 9), (190, 22), (56, 22)])
    hood = poly(W, H, [(26, 20), (220, 20), (240, 50), (6, 50)])
    lip = poly(W, H, [(5, 48), (241, 48), (241, 55), (5, 55)])
    caps = poly(W, H, [(8, 54), (29, 54), (31, 86), (6, 86)], [(217, 54), (238, 54), (240, 86), (215, 86)])
    mid, r = 71, 12.5
    glass = smooth(r + .4, r - .4, np.abs(y - mid)) * (x > 26) * (x < 220)
    tube = (y - mid) / r
    light = .21 + .5 * np.abs(tube) ** 5 + .2 * smooth(.35, .8, tube) * smooth(.45, .75, g)
    burn = smooth(34, 2, np.minimum(x - 26, 220 - x))
    light = np.maximum(light, np.clip(1.25 * burn - .35 * (1 - g), 0, 1))  # 수명이 다해 검게 그을린 양 끝
    light = np.maximum(light, .97 * smooth(2.4, 1.2, r - np.abs(y - mid)))
    slope = (y - 20) / 30
    hd = engrave(np.clip(.95 - .62 * np.exp(-((slope - .3) / .2) ** 2) * (.4 + .6 * g) - .2 * smooth(.66, .84, rust), .05, 1), (x - c) * (1 - .14 * slope), 3.5, light=.2, rng=rng, solid=.9)  # 등갓: 위아래로 그은 칼자국
    rd = engrave(np.clip(.9 - .5 * np.exp(-((y - 13) / 3) ** 2) * g, 0, 1), y, 3, light=.2, rng=rng)
    ld = np.where(np.abs(y - 49.2) < .9, .05, .98)
    q = np.where(x < c, (x - 18) / 12, (x - 228) / 12)
    cd = engrave(np.clip(.98 - .7 * np.exp(-((q + .35) / .3) ** 2), .05, 1), y, 3.1, light=.18, rng=rng, solid=.9)
    crack = Sheet(W * K, H * K)  # 유리에 간 금: 부딪힌 자리에서 사방으로
    for i, pts in enumerate(([(150, 58), (156, 66), (151, 73), (158, 84)], [(156, 66), (170, 63), (184, 67)], [(151, 73), (136, 76), (121, 72)], [(153, 71), (166, 77), (175, 84)], [(156, 66), (146, 62), (138, 64)])):
        crack.ribbon(np.random.default_rng(240 + i), [(u * K, v * K) for u, v in pts], lambda t: (2.6 - 1.6 * t) * K, (-.4, -.2), 2)
    light = np.maximum(light, .97 * np.clip(crack.a, 0, 1))
    hook = np.clip(sum(smooth(1.6, .7, np.abs(np.hypot(x - q, y - 7) - 6)) for q in (52, 194)), 0, 1)
    wire = Sheet(W * K, H * K)  # 끊어진 전선
    for i, pts in enumerate(([(222, 84), (229, 91), (225, 95)], [(24, 84), (16, 90), (20, 95)])):
        wire.ribbon(np.random.default_rng(250 + i), [(u * K, v * K) for u, v in pts], lambda t: 2.6 * K, (-.4, -.2), 2)
    a = np.clip(np.maximum.reduce([ridge, hood, lip, caps, glass, hook * (y < 14), np.clip(wire.a, 0, 1)]), 0, 1)
    d = np.where(caps > .5, cd, np.where(lip > .5, ld, np.where(hood > .5, hd, np.where(ridge > .5, rd, np.where(glass > .5, light, .96)))))
    link = kit.link(True), kit.link(False)
    shards = shape(master('time', 2, 2), w=132, dark=.3, gain=1.6)
    gy, gx = np.mgrid[0:90, 0:150].astype(np.float32)
    halo = smooth(1, .06, np.hypot((gx - 75) / 75, (gy - 45) / 45)) ** 1.5
    glow = Image.fromarray(np.dstack([np.broadcast_to(np.array((255, 250, 234), np.float32), (90, 150, 3)), halo * 250]).astype(np.uint8), 'RGBA').resize((300 * K, 180 * K), Image.BICUBIC)
    return {'lamp': ((np.clip(d, .21, 1), a), (.5, .55), 'x', 'bleed'), 'ring': (link[0], (.5, .5), 'y'), 'side': (link[1], (.5, .5), 'y'), 'glass': (shards, (.5, .5), 'x', 'bleed'), 'glow': (glow, (.5, .5), 'x'), 'dust': dust(170)}


def orbs():
    d, a = cut('keep2', (640, 452, 960, 720))
    h, w = a.shape
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    ball = smooth(.93, .9, np.hypot((x - w / 2) / (w / 2), (y - h / 2) / (h / 2)))
    return {'orb': (shape((d, np.maximum(a, ball)), w=136, dark=.3, gain=1.7), (.5, .5), 'x', 'bleed'), 'dust': dust(170)}


# 이름: (구간 번호, src/arcade-phase2-late-v43.js 의 theme, 만드는 함수)
ATTACKS = {
    'stage11-black-waves': (130, 'demons-black-waves', waves),
    'stage12-thrown-trash': (139, 'sloth-thrown-trash', trash),
    'stage13-envy-serpent': (152, 'envy-crawling-serpent', serpent),
    'stage14-swinging-kitchen': (165, 'gluttony-swinging-kitchen', kitchen),
    'stage16-bouncing-coins': (199, 'greed-bouncing-coins', coins),
    'stage17-ice-jaws': (214, 'snow-ice-jaws', ice),
    'stage19-forked-storm': (241, 'pride-forked-storm', bolts),
    'stage20-copied-tiles': (251, 'core-copied-tiles', circuits),
    'stage21-walking-barrage': (262, 'legion-walking-barrage', bombs),
    'stage22-moving-gates': (275, 'rampart-moving-gates', rampart),
    'stage23-veto-seals': (283, 'controller-veto-seals', seals),
    'stage24-falling-lamps': (300, 'abuse-falling-lamps', lamps),
    'stage25-caged-core': (307, 'body-caged-core', orbs),
}

if __name__ == '__main__':
    kit.ATTACKS = ATTACKS
    kit.main(sys.argv[1:])
