#!/usr/bin/env python3
"""합일 v43 · 큰 순간의 붓 획(12-25 AAA 점검)
기억사수의 번개와 서하의 시침 베기, 보스가 터질 때의 먹 불꽃(bloom), 몸 곳곳에서 튀는 먹(splash 는 한쪽으로, clump 는 사방으로), 잡몹이 터지는 먹(pop)과 맞은 자리의 먹 튐(spray)을 마른 붓 획으로 굽는다. 코드로 채운 다각형은 화면을 가로지르게 키우면 오려 붙인 종이처럼 납작했다.
칸마다 젖은 획(갓 그은 먹)과 마른 획(갈라져 걷히는 먹) 두 장이고, 한지 테를 함께 굽는다. 왼쪽 끝이 시작, 오른쪽 끝이 뚫고 나가는 쪽이다.
자리표 CELLS 는 src/ink-fx-v43.js 의 표와 같다(tests/arcade-v43-ink-kits.test.cjs 가 맞춰 본다).
    python3 tools/build-finish-ink-v43.py [미리보기.jpg]"""
import importlib.util
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'media', 'arcade-v43-ink', 'finish-ink.webp')
SIZE = (1024, 2024)
CELLS = {'bolt': [0, 0, 1024, 330], 'bolt-dry': [0, 330, 1024, 330], 'slash': [0, 660, 1024, 170], 'slash-dry': [0, 830, 1024, 170], 'bloom': [0, 1000, 512, 512], 'bloom-dry': [512, 1000, 512, 512], 'pop': [0, 1512, 256, 256], 'pop-dry': [256, 1512, 256, 256], 'spray': [512, 1512, 256, 256], 'spray-dry': [768, 1512, 256, 256], 'splash': [0, 1768, 256, 256], 'splash-dry': [256, 1768, 256, 256], 'clump': [512, 1768, 256, 256], 'clump-dry': [768, 1768, 256, 256]}
PAPER = np.array([251, 246, 232], np.float32)
SOFT = np.array([243, 232, 206], np.float32)
DARK = np.array([20, 17, 20], np.float32)
PALE = np.array([92, 82, 78], np.float32)
RED = np.array([168, 50, 38], np.float32)
RIM = 5

spec = importlib.util.spec_from_file_location('brush_kit', os.path.join(ROOT, 'tools', 'build-brush-kit-v43.py'))
kit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(kit)
smooth, noise, spread = kit.smooth, kit.noise, kit.spread


def bristles(rng, long, wide, dry0, dry1, tail):
    """붓 한 획의 결(행 = 길이, 열 = 폭). dry 는 시작과 끝의 마른 정도, tail 은 끝에서 갈라지는 길이(px)."""
    y, x = np.mgrid[0:long, 0:wide].astype(np.float32)
    k = wide / 156
    q = spread(.5 * noise(rng, wide, long, 7 * k + 1, 420) + .32 * noise(rng, wide, long, 2.8 * k + .6, 260) + .18 * noise(rng, wide, long, 1.4 * k + .4, 120))
    v = y / long
    th = dry0 + (dry1 - dry0) * v ** 1.6 + .34 * (noise(rng, wide, long, 46 * k + 2, 150) - .5)
    body = smooth(th - .07, th + .09, q)
    edge = .035 + .075 * noise(rng, 1, long, 1, 60) + .03 * noise(rng, 1, long, 1, 9)
    other = .035 + .075 * noise(rng, 1, long, 1, 70) + .03 * noise(rng, 1, long, 1, 11)
    d = np.minimum(x / wide - edge, 1 - other - x / wide) * wide
    head = 4 + 12 * noise(rng, wide, 1, 26 * k + 1, 1) + 5 * noise(rng, wide, 1, 4, 1)
    end = long - 3 - tail * noise(rng, wide, 1, 11 * k + 1, 1) ** 1.5 - .12 * tail * noise(rng, wide, 1, 2, 1)
    alpha = smooth(-.8, 1.2, d) * smooth(-1.5, 2, y - head) * smooth(-2, 5, end - y) * body
    ink = np.clip(.62 + .3 * noise(rng, wide, long, 60 * k + 3, 120) + .18 * q + .3 * np.exp(-(np.clip(d, 0, None) / (3.2 * k + 1)) ** 2), 0, 1)
    return alpha, ink


def sample(tex, row, col):
    h, w = tex.shape
    r = np.clip(row, 0, h - 1.001)
    c = np.clip(col, 0, w - 1.001)
    r0, c0 = r.astype(np.int32), c.astype(np.int32)
    fr, fc = r - r0, c - c0
    return (tex[r0, c0] * (1 - fr) + tex[r0 + 1, c0] * fr) * (1 - fc) + (tex[r0, c0 + 1] * (1 - fr) + tex[r0 + 1, c0 + 1] * fr) * fc


class Sheet:
    def __init__(self, w, h):
        self.a = np.zeros((h, w), np.float32)
        self.t = np.zeros((h, w), np.float32)

    def stroke(self, rng, p, q, width, bow=0, dry=(.02, .4), tail=90):
        """p 에서 q 까지 한 획. width(t) 는 폭(px), bow 는 가운데가 휘는 정도."""
        p, q = np.array(p, np.float32), np.array(q, np.float32)
        d = q - p
        L = float(np.hypot(*d))
        u = d / L
        n = np.array([-u[1], u[0]])
        ts = np.linspace(0, 1, 64)
        ws = np.array([width(t) for t in ts], np.float32)
        most = float(ws.max())
        alpha, ink = bristles(rng, int(L) + 2, max(12, int(most)), dry[0], dry[1], tail)
        pad = most / 2 + abs(bow) + 4
        x0, x1 = int(max(0, min(p[0], q[0]) - pad)), int(min(self.a.shape[1], max(p[0], q[0]) + pad))
        y0, y1 = int(max(0, min(p[1], q[1]) - pad)), int(min(self.a.shape[0], max(p[1], q[1]) + pad))
        yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
        t = ((xx - p[0]) * u[0] + (yy - p[1]) * u[1]) / L
        c = (xx - p[0]) * n[0] + (yy - p[1]) * n[1] - bow * np.sin(np.pi * np.clip(t, 0, 1))
        w = np.interp(t, ts, ws)
        s = c / np.maximum(w, .5)
        on = (t >= 0) & (t <= 1) & (np.abs(s) < .5) & (w > .6)
        rows, cols = t * (alpha.shape[0] - 1), (s + .5) * (alpha.shape[1] - 1)
        a = np.where(on, sample(alpha, rows, cols), 0)
        i = sample(ink, rows, cols)
        A, T = self.a[y0:y1, x0:x1], self.t[y0:y1, x0:x1]
        T[:] = np.where(a > .02, T * (1 - a) + i * a, T)
        A[:] = 1 - (1 - A) * (1 - a)

    def ribbon(self, rng, pts, width, dry=(.02, .4), tail=90, shift=0.):
        """꺾인 길 pts 를 한 붓으로 따라간다. 모서리는 마이터로 뾰족하게 잇고 붓결은 길이를 따라 이어진다. shift 는 옆으로 치우친 정도(폭의 배수)"""
        P = np.array(pts, np.float32)
        d = np.diff(P, axis=0)
        L = np.hypot(d[:, 0], d[:, 1])
        u = d / L[:, None]
        at = np.concatenate([[0], np.cumsum(L)])
        ts = np.linspace(0, 1, 240)
        ws = np.array([width(t) for t in ts], np.float32)
        alpha, ink = bristles(rng, int(at[-1]) + 2, max(12, int(ws.max())), dry[0], dry[1], tail)
        yy, xx = np.mgrid[0:self.a.shape[0], 0:self.a.shape[1]].astype(np.float32)
        for i in range(len(L)):
            p, q = P[i], P[i + 1]
            t = (xx - p[0]) * u[i][0] + (yy - p[1]) * u[i][1]
            c = (yy - p[1]) * u[i][0] - (xx - p[0]) * u[i][1]
            if i:
                m = u[i - 1] + u[i]
                on = (xx - p[0]) * m[0] + (yy - p[1]) * m[1] >= -.6
            else:
                on = t >= 0
            if i < len(L) - 1:
                m = u[i] + u[i + 1]
                on &= (xx - q[0]) * m[0] + (yy - q[1]) * m[1] < .6
            else:
                on &= t <= L[i]
            g = (at[i] + np.clip(t, 0, L[i])) / at[-1]
            w = np.interp(g, ts, ws)
            v = c / np.maximum(w, .5) - shift
            on &= (np.abs(v) < .5) & (w > .6)
            rows, cols = g * (alpha.shape[0] - 1), (v + .5) * (alpha.shape[1] - 1)
            a = np.where(on, sample(alpha, rows, cols), 0)
            self.t[:] = np.where(a > .02, self.t * (1 - a) + sample(ink, rows, cols) * a, self.t)
            self.a[:] = 1 - (1 - self.a) * (1 - a)

    def paint(self, edge=.94, tone=PAPER, core=None):
        """먹 + 한지 테 → RGBA. edge 는 테의 진하기(0 이면 테 없이: 작은 먹 자국에 흰 테가 붙으면 쌀알탄처럼 보인다). core 는 먹 속에만 비치는 인주 결"""
        a = np.clip(self.a, 0, 1)
        im = Image.fromarray((a * 255).astype(np.uint8))
        wide = im.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(RIM * .55))
        rim = np.clip(np.asarray(wide, np.float32) / 255 * 3.4 - .42, 0, 1) * edge
        col = DARK + (PALE - DARK) * np.clip(1.12 - self.t, 0, 1)[..., None]
        if core is not None:
            inside = np.asarray(im.filter(ImageFilter.GaussianBlur(5)), np.float32) / 255
            k = np.clip(core.a, 0, 1) * np.clip(inside * 1.6 - .5, 0, 1)
            col = col * (1 - k[..., None]) + RED * (.82 + .3 * core.t[..., None]) * k[..., None]
            a = np.maximum(a, k * .98)
        out = a + rim * (1 - a)
        rgb = (col * a[..., None] + tone * (rim * (1 - a))[..., None]) / np.maximum(out, 1e-4)[..., None]
        return Image.fromarray(np.dstack([np.clip(rgb, 0, 255), out * 255]).astype(np.uint8), 'RGBA')


def press(w0, w1, head=.05, end=.16, power=.75):
    """눌러 시작해 w0 에서 w1 로 변하고 끝에서 빠지는 폭"""
    return lambda t: (w0 + (w1 - w0) * t) * min(1, (t / head) ** .5 * .75 + .25) * min(1, (max(0, 1 - t) / end) ** power)


def swell(pts, w0, w1, at, power=.85, push=1.14, thin=.84):
    """총구 w0 에서 과녁(at) w1 까지 굵어지고 뾰족하게 빠지는 폭. 꺾이는 자리에서 붓을 누르고(push) 마디 가운데는 가늘다(thin)"""
    L = np.hypot(*np.diff(np.array(pts, np.float32), axis=0).T)
    g = np.concatenate([[0], np.cumsum(L)]) / L.sum()

    def width(t):
        w = w0 + (w1 - w0) * (t / at) ** 1.1 if t < at else w1 * max(0, (1 - t) / (1 - at)) ** power
        i = min(len(L) - 1, int(np.searchsorted(g, t, 'right') - 1))
        k = (t - g[i]) / (g[i + 1] - g[i])
        if i == len(L) - 1:
            k = min(k, .5)
        return w * (thin + (push - thin) * abs(2 * k - 1) ** 2.2) * min(1, (t / .02) ** .5 * .7 + .3)
    return width


def turn(pts, r, n=7):
    """꺾인 길의 모서리를 붓이 도는 만큼 둥글린다(r px). 자로 꺾은 마이터 모서리는 벡터 그림처럼 보였다(12-31 심사)"""
    P = [np.array(p, np.float32) for p in pts]
    out = [P[0]]
    for a, b, c in zip(P, P[1:], P[2:]):
        u, v = a - b, c - b
        la, lb = np.hypot(*u), np.hypot(*v)
        k = min(r, la * .45, lb * .45)
        s, e = b + u / la * k, b + v / lb * k
        out += [(1 - t) ** 2 * s + 2 * t * (1 - t) * b + t * t * e for t in np.linspace(0, 1, n)]
    return [tuple(map(float, p)) for p in out + [P[-1]]]


def bolt(dry):
    """총구(왼쪽)에서 과녁(3분의 2 자리, 가장 굵다)까지 한 붓으로 이어진 번개. 곧은 긴 마디와 짧게 꺾는 마디가 번갈아 앞으로만 나아가고, 뚫고 나간 끝은 뾰족하다.
    마디마다 따로 그은 획을 겹쳤더니 휜 칼날 여러 자루나 꺾인 다리로 읽혔다(12-25 심사) → 붓결이 모서리에서 끊기지 않고 꺾인다. 먹 속의 가는 인주 결로 적의 검은 무기와 한눈에 갈린다.
    모서리는 붓이 돌아 나간 만큼 둥글고, 몸은 마른 결로 갈라진다. 넓은 인주 면과 자로 꺾은 모서리는 벡터 도형처럼 보였다(12-31 심사)"""
    s, core = Sheet(1024, 330), Sheet(1024, 330)
    bend = [(6, 206), (300, 178), (376, 264), (664, 92), (738, 190), (1018, 146)]
    pts = turn(bend, 11, 5)
    width = swell(bend, 30, 124, .68, 1., 1.16, .74)
    if not dry:  # 모서리에서 갈라져 나간 가는 번개. 저마다 두 번 꺾이며 앞으로 뻗고, 획 아래에 깔린다
        for i, (path, w) in enumerate((([(640, 98), (758, 48), (792, 80), (920, 24)], 26), ([(352, 244), (466, 290), (496, 264), (616, 312)], 20), ([(716, 170), (800, 236), (828, 214), (934, 262)], 18), ([(250, 184), (330, 128), (356, 146), (430, 104)], 13))):
            s.ribbon(np.random.default_rng(1700 + i), turn(path, 5, 4), lambda t, w=w: w * max(0, 1 - t) ** .8 + 1.4, (-.05, .4), 30)
        for i, (p, q, w) in enumerate((((386, 214), (664, 44), 15), ((400, 286), (650, 146), 13), ((676, 60), (770, 178), 14), ((302, 160), (392, 236), 10), ((760, 214), (1000, 172), 11), ((30, 186), (290, 158), 7))):  # 본획에서 삐져나온 갈필 가닥
            s.stroke(np.random.default_rng(1750 + i), p, q, press(w, w * .3, .1, .5, .9), 5, (.2, .8), 60)
    wet, late = (.0, .42) if not dry else (.38, .88)
    s.ribbon(np.random.default_rng(1731), pts, width, (wet, late), 160)
    wet, late = (.26, .62) if not dry else (.46, .95)
    core.ribbon(np.random.default_rng(1802), pts, lambda t: width(t) * .3, (wet, late), 200, -.2)
    return s.paint(.7 if not dry else .4, SOFT, core)


def slash(dry):
    """시침 베기: 눌러 시작해 길게 뻗고 끝에서 갈라지는 큰 한 획"""
    s = Sheet(1024, 170)
    wet, late = (.0, .5) if not dry else (.36, .86)
    s.stroke(np.random.default_rng(51), (6, 74), (1018, 92), lambda t: 118 * min(1, (t / .10) ** .55 * .8 + .2) * (1 - .62 * max(0, (t - .16) / .84) ** 1.15), 16, (wet, late), 330)
    s.stroke(np.random.default_rng(52), (60, 34), (760, 40), press(20, 7, .03, .5, 1), 14, (wet + .12, late), 120)
    s.stroke(np.random.default_rng(53), (120, 134), (900, 120), press(17, 6, .03, .5, 1), 12, (wet + .16, late), 120)
    return s.paint()


def gangs(seed, n, far, fat, strokes):
    """한 바퀴를 고르지 않게 나눈 갈래들: (가운데 각, 벌어진 정도, 획 수, 길이, 폭)"""
    r = np.random.default_rng(seed)
    t = np.cumsum(.55 + .9 * r.random(n))
    t = t / t[-1] * 2 * np.pi + r.random() * 6
    return [(float(a), float(.16 + .16 * r.random()), int(r.integers(*strokes)), float(far * (.62 + .38 * r.random()) if i % 3 else far), float(fat * (.7 + .6 * r.random()))) for i, a in enumerate(t)]


def tuft(S, seed, groups, body, dry, at=(.5, .5), sag=.014):
    """갈래로 몰려 터지는 먹. 고르게 벌어지면 성게나 만화 집중선으로 보인다. at 은 터진 점, body 는 속 먹 덩이의 크기"""
    s = Sheet(S, S)
    o = np.array(at, np.float32) * S
    r, hole = np.random.default_rng(seed), np.random.default_rng(seed + 1)
    i = 0
    for mid, wide, n, far, fat in groups:
        for j in range(n):
            k = (j / max(1, n - 1) - .5) * 2
            a = mid + wide * k + .1 * (r.random() - .5)
            u = np.array([np.cos(a), np.sin(a)])
            long = far * (1 - .36 * abs(k) ** 1.3) * (.68 + .38 * r.random())
            w = fat * (.55 + .72 * r.random()) * (1.2 - .35 * abs(k))
            near = S * (.02 + .05 * r.random()) if not dry else S * (.04 + .17 * hole.random() ** 1.1)
            wet, late = (.0, .66) if not dry else (.44 + .08 * r.random(), 1.02)
            q = np.clip(o + u * long + np.array([0, S * sag * r.random()]), 8, S - 8)
            s.stroke(np.random.default_rng(seed * 7 + i), o + u * near, q, press(w, w * .5, .08, .3, .8), (r.random() - .5) * S * .05, (wet, late), long * (.3 + .25 * r.random()))
            i += 1
    m = 13 if not dry else 6
    for j in range(m):
        a = 2 * np.pi * (j + .8 * r.random()) / m
        u = np.array([np.cos(a), np.sin(a)])
        c = o + S * .02 * (r.random(2) - .5)
        if not dry:
            s.stroke(np.random.default_rng(seed * 7 + 900 + j), c - u * S * .03, c + u * body * (.55 + .6 * r.random()), press(S * .085, S * .06, .05, .18, .7), 8, (.0, .36), S * .06)
        else:
            s.stroke(np.random.default_rng(seed * 7 + 930 + j), c - u * S * .06, c + u * body * (.5 + .5 * r.random()), press(S * .05, S * .03, .1, .3, .8), 8, (.55, .98), S * .05)
    return s


def bloom(dry):
    """먹 불꽃: 열네 갈래가 저마다 다른 길이와 굵기로 터지고 속은 먹으로 뭉친다"""
    return tuft(1024, 2203, gangs(41, 14, 500, 56, (3, 7)), 190, dry).paint(.78, SOFT).resize((512, 512), Image.LANCZOS)


def splash(dry):
    """한쪽으로 튀는 먹(아래 가운데가 터진 점, 위로 솟는다): 베인 자리에서 획을 따라 뿜는다"""
    S = 768
    groups = [(np.radians(m), np.radians(w), n, S * far, fat) for m, w, n, far, fat in ((-104, 15, 5, .62, 60), (-72, 10, 4, .78, 66), (-48, 13, 4, .5, 50), (-128, 9, 3, .46, 46), (-86, 6, 3, .44, 72), (-24, 9, 2, .3, 36), (-154, 9, 2, .28, 34))]
    return tuft(S, 3310, groups, 74, dry, (.5, .84)).paint(.7, SOFT).resize((256, 256), Image.LANCZOS)


def clump(dry):
    """사방으로 튀되 네 갈래로 몰린 먹 덩이"""
    return tuft(768, 2310, [(-1., .42, 6, 372, 62), (.5, .3, 4, 300, 56), (1.95, .4, 5, 290, 58), (3.3, .34, 5, 350, 54), (4.35, .2, 3, 236, 44)], 150, dry).paint(.7, SOFT).resize((256, 256), Image.LANCZOS)


def pop(dry):
    """잡몹이 터지는 먹: 획이 몇 갈래로 몰려 터져 어느 쪽에서 봐도 별이나 꽃 모양이 되지 않는다. 긴 획 끝에서 떨어져 나간 조각이 따로 난다"""
    S, c = 1024, 512
    s = Sheet(S, S)
    r, hole = np.random.default_rng(127), np.random.default_rng(121)
    # 갈래: (가운데 각, 벌어진 정도, 획 수, 가장 긴 길이)
    gangs = ((-1.25, .42, 7, 404), (.35, .34, 5, 338), (2.05, .5, 6, 300), (3.55, .3, 4, 372))
    i = 0
    for mid, wide, n, far in gangs:
        for j in range(n):
            k = (j / (n - 1) - .5) * 2
            a = mid + wide * k + .1 * (r.random() - .5)
            u = np.array([np.cos(a), np.sin(a)])
            long = far * (1 - .45 * abs(k)) * (.62 + .42 * r.random())
            w = (40 + 34 * r.random()) * (1.3 - .5 * long / far)
            near = 10 + 40 * r.random() if not dry else 190 * hole.random() ** .8
            wet, late = (.0, .72) if not dry else (.42, 1.0)
            s.stroke(np.random.default_rng(1200 + i), c + u * near, c + u * long, press(w, w * .42, .1, .26, .8), (r.random() - .5) * 52, (wet, late), long * .42)
            if long > far * .72:
                gap = long + 16 + 40 * r.random()
                s.stroke(np.random.default_rng(1260 + i), c + u * gap, c + u * min(500, gap + 40 + 46 * r.random()), press(w * .5, w * .14, .2, .5, .8), 6, (wet + .1, late), 24)
            i += 1
    for i in range(9 if not dry else 5):  # 속: 치우친 먹 덩이(마른 쪽은 가로지르는 갈필)
        a = 2 * np.pi * (i + .8 * r.random()) / 9
        u = np.array([np.cos(a), np.sin(a)])
        o = c + np.array([18, -14]) * (r.random(2) - .2)
        s.stroke(np.random.default_rng(1290 + i), o - u * (30 if not dry else 90), o + u * (84 + 70 * r.random()), press(84, 56, .05, .2, .7) if not dry else press(50, 34, .1, .3, .8), 8, (.0, .34) if not dry else (.52, .96), 46)
    return s.paint(False).resize((S // 4, S // 4), Image.LANCZOS)


def spray(dry):
    """맞은 자리의 먹 튐: 맞은 점(아래 가운데)에서 탄이 가던 쪽(위)으로 튄다. 굵은 잎이 아니라 가는 갈필과 떨어져 나간 조각이다"""
    S = 1024
    s = Sheet(S, S)
    r = np.random.default_rng(143)
    o = np.array([512, 880], np.float32)
    n = 17
    for i in r.permutation(n):
        k = (i / (n - 1) - .5) * 2
        a = np.radians(-90 + 62 * k + 16 * (r.random() - .5))
        u = np.array([np.cos(a), np.sin(a)])
        long = (1 - .5 * abs(k) ** 1.4) * (300 + 460 * r.random() ** 1.3)
        w = 24 + 30 * r.random()
        near = 8 if not dry else 30 + 240 * r.random()
        s.stroke(np.random.default_rng(1400 + int(i)), o + u * near, np.clip(o + u * long, 10, S - 10), press(w, w * .4, .1, .3, .8), (r.random() - .5) * 44, (.02, .82) if not dry else (.5, 1.0), long * .45)
        if i % 2:
            gap = long + 20 + 60 * r.random()
            s.stroke(np.random.default_rng(1430 + int(i)), np.clip(o + u * gap, 10, S - 10), np.clip(o + u * (gap + 40 + 50 * r.random()), 12, S - 8), press(w * .62, w * .2, .2, .5, .8), 6, (.1, .8), 22)
    if not dry:
        for i in range(6):
            a = 2 * np.pi * (i + .7 * r.random()) / 6
            u = np.array([np.cos(a), np.sin(a) * .7])
            s.stroke(np.random.default_rng(1460 + i), o - u * 12, o + u * (44 + 36 * r.random()), press(52, 34, .05, .2, .7), 6, (.0, .4), 26)
    return s.paint(False).resize((S // 4, S // 4), Image.LANCZOS)


def main():
    im = Image.new('RGBA', SIZE, (0, 0, 0, 0))
    for name, make in (('bolt', bolt), ('slash', slash), ('bloom', bloom), ('pop', pop), ('spray', spray), ('splash', splash), ('clump', clump)):
        for dry in (False, True):
            q = CELLS[name + ('-dry' if dry else '')]
            im.paste(make(dry), (q[0], q[1]))
    im.save(OUT, 'WEBP', quality=55, alpha_quality=62, method=6)
    print(OUT, os.path.getsize(OUT))
    if len(sys.argv) > 1:
        bg = Image.new('RGBA', SIZE, (214, 203, 178, 255))
        bg.alpha_composite(Image.open(OUT).convert('RGBA'))
        bg.convert('RGB').save(sys.argv[1], quality=88)


if __name__ == '__main__':
    main()
