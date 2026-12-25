#!/usr/bin/env python3
"""합일 v43 · 27스테이지부터의 새 큰 공격 조각(12-25 AAA 점검)
27~52스테이지의 큰 공격이 거의 다 "양옆 붓 벽, 가운데로 비킨다"였다. 보스마다 제 이야기의 물건 하나를 먹으로 굽는다.
굽는 법은 build-early-panels-v43.py, 다듬는 도구는 build-late-panels-v43.py 를 그대로 빌린다. 움직임은 src/arcade-phase2-far-v43.js.
    PYTHONDONTWRITEBYTECODE=1 python3 tools/build-far-panels-v43.py <m0 저장소> <원화 폴더 ink-art-1222/masters> <원화 폴더 aaa-1224/masters> [--only 이름,…] [--preview 그림.jpg] [--js src/arcade-phase2-far-art-v43.js]
결과: media/phase2-far/<이름>.webp, 자리표는 src/arcade-phase2-far-art-v43.js(--js)."""
import importlib.util
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('late_panels', os.path.join(HERE, 'build-late-panels-v43.py'))
late = importlib.util.module_from_spec(spec)
spec.loader.exec_module(late)
kit = late.kit
kit.FOLDER, kit.EXPORT, kit.SOLID, kit.STROKES = 'phase2-far', 'HapilPhase2FarArt', True, ('thread', 'melt', 'sand0', 'sand1', 'sand2')
K, smooth, noise, Sheet = kit.K, kit.smooth, kit.noise, kit.Sheet
shape, master, kept, frame, ragged, blur, dust, trim = kit.shape, kit.master, kit.kept, kit.frame, kit.ragged, kit.blur, kit.dust, kit.trim
grid, poly, biggest, engrave, grain, put, board = late.grid, late.poly, late.biggest, late.engrave, late.grain, late.put, late.board


# ── 공격마다의 조각 ─────────────────────────────────────────────────────────
def wolves():
    """피리에 홀린 늑대: 달리는 네 자세. 불꽃 갈기는 먹 연기로 바꾼다"""
    out = {}
    im = Image.open(os.path.join(kit.M0, 'r96/runtime-text/assets/r1263/wolf8.webp')).convert('RGBA')
    for name, at in (('wolf', 0), ('wolf2', 1), ('wolf3', 3), ('wolf4', 5)):
        px = np.asarray(im.crop((at * 256, 0, at * 256 + 256, 256)), np.float32)
        lum, a = px[..., :3].mean(2) / 255, px[..., 3] / 255
        fire = smooth(60, 130, px[..., 0] - px[..., 2])
        d = np.clip(1 - lum, 0, 1) * (1 - fire) + fire * (.98 - .5 * smooth(.45, .75, lum))
        out[name] = (shape(biggest((d, a)), w=196, dark=.34, gain=1.5), (.5, .62), 'x', 'hug')
    out['dust'] = dust(130)
    return out


def blades():
    """타락천사의 대검: 가죽을 감은 자루에서 어깨 없이 흘러내린 날(십자 모양의 가드를 그리지 않는다)"""
    rng, W, H = np.random.default_rng(28), 82, 620
    x, y = grid(W, H)
    c = x - W / 2
    half = np.interp(y, [2, 5, 13, 21, 27, 32, 92, 100, 118, 140, 330, 430, 500, 556, 590, 609, 617], [0, 9, 13, 10, 7.5, 7.5, 8.6, 13, 26, 31, 28, 29.5, 31, 26, 15, 6, 0])  # 끝으로 가며 한 번 벌어졌다가 모이는 날
    nick = np.zeros_like(half)
    for i in range(15):  # 이 빠진 날: 비스듬히 패인 세모
        at, deep, side = 168 + i * 28 + rng.uniform(-13, 13), rng.uniform(2.5, 7.5), 1 if rng.random() < .5 else -1
        v = (y - at) / (deep * 1.5)
        nick = np.maximum(nick, deep * np.clip(np.where(v < 0, 1 + v * 2.4, 1 - v * .7), 0, 1) * (np.sign(c) == side))
    edge = half - nick - 1.1 * (noise(rng, W * K, H * K, 5, 6) - .5)
    a = smooth(.5, -.5, np.abs(c) - edge)
    u = c / np.maximum(half, 1)
    g = noise(rng, W * K, H * K, 3, 80)
    cloud = noise(rng, W * K, H * K, 26, 60)
    tone = np.where(c < 0, .42 + .5 * smooth(.35, .75, cloud), .9)  # 왼 면은 빛을 받고 오른 면은 어둡다
    d = engrave(np.clip(tone - .1 * (g - .5), 0, 1), y - 1.1 * np.abs(c), 3.3, light=.16, rng=rng, solid=.88)
    bevel = (np.abs(u) > .62) & (y > 112)
    d = np.where(bevel, np.where(c < 0, .2, .5) + .34 * (g - .5) + .3 * smooth(.6, .85, noise(rng, W * K, H * K, 9, 16)), d)  # 갈아 낸 날
    d = np.maximum(d, .98 * smooth(1.7, .7, np.abs(np.abs(u) - .62) * half) * (y > 112))
    groove = np.interp(y, [112, 128, 470, 540], [0, 6.4, 5, 0])  # 피홈은 끝에 닿기 전에 사라진다
    d = np.where(np.abs(c) < groove, .98 - .3 * smooth(.5, .8, g) * (c > 1), d)
    d = np.where((np.abs(np.abs(c) - groove) < .75) & (groove > .6), .2, d)
    s = Sheet(W * K, H * K)  # 불이 새어 나오던 금: 밝은 실금이 갈라진다
    for i in range(11):
        q = np.random.default_rng(280 + i)
        px, py = q.uniform(8, 20) * (1 if i % 2 else -1), 140 + i * 38 + q.uniform(-14, 14)
        pts = [(W / 2 + px, py)]
        for _ in range(5):
            px, py = np.clip(px + q.uniform(-10, 10), -24, 24), py + q.uniform(8, 17)
            pts.append((W / 2 + px, py))
        s.ribbon(q, [(p * K, r * K) for p, r in pts], lambda t: (3.1 - 2.4 * t) * K, (-.4, -.2), 2)
        s.ribbon(q, [(pts[2][0] * K, pts[2][1] * K), ((pts[2][0] + q.uniform(-12, 12)) * K, (pts[2][1] + 13) * K)], lambda t: (2.1 - 1.7 * t) * K, (-.4, -.2), 2)
    crack = np.clip(s.a, 0, 1) * smooth(1.2, 2.6, edge - np.abs(c))
    d = d * (1 - crack) + .2 * crack
    wrap = np.abs(((y + c * .7) / 8.5) % 1 - .5) * 2  # 자루에 비스듬히 감은 가죽끈
    d = np.where((y > 30) & (y < 98), np.clip(.97 - .62 * smooth(.5, .1, wrap) * np.exp(-((u + .25) / .5) ** 2), .24, 1), d)
    d = np.where(y <= 30, .95 - .6 * np.exp(-(((c + 4) / 4) ** 2 + ((y - 11) / 5) ** 2)), d)
    d = np.maximum(d, .97 * smooth(2.2, 1, edge - np.abs(c)))
    return {'blade': ((np.clip(d, .2, 1), a), (.5, .995), 'y', 'seep'), 'dust': dust(150)}


def lanterns():
    d, a = biggest(kept('keep3', 0, 2))
    d, a = late.fill((d, a))
    lamp = shape((np.maximum(d, .12), a), h=182, dark=.3, gain=1.8)
    link = kit.link(True), kit.link(False)
    gy, gx = np.mgrid[0:120, 0:120].astype(np.float32)
    halo = smooth(1, .05, np.hypot((gx - 60) / 60, (gy - 60) / 60)) ** 1.5
    glow = Image.fromarray(np.dstack([np.broadcast_to(np.array((255, 247, 224), np.float32), (120, 120, 3)), halo * 250]).astype(np.uint8), 'RGBA').resize((230 * K, 230 * K), Image.BICUBIC)
    return {'lantern': (lamp, (.5, .1), 'y', 'bleed'), 'ring': (link[0], (.5, .5), 'y'), 'side': (link[1], (.5, .5), 'y'), 'glow': (glow, (.5, .5), 'x'), 'dust': dust(130)}


def wheel():
    d, a = master('arms', 0, 2)
    return {'wheel': (shape((d, a), w=150, dark=.34, gain=1.7), (.5, .5), 'x', 'bleed'), 'dust': dust(130)}


def scythe():
    """풀을 베듯 바닥을 훑는 낫: 자루를 위로 쥐고 날이 바닥에 눕는다. 자루는 옅게(맞지 않는다)"""
    d, a = master('arms', 0, 0)
    h, w = a.shape
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    grip = (y > h * .33) * (x < w * .3)  # 날의 끝은 자루의 목보다 아래까지 휘어 내려온다: 자루만 따로 뗀다
    turn = lambda q: (q[0][::-1, ::-1], q[1][::-1, ::-1])
    b = shape(turn(biggest((d, a * (1 - grip)))), w=218, dark=.3, gain=1.8)
    staff = trim(d, a * smooth(h * .33 - 6, h * .33 + 2, y) * (x < w * .26))
    s = shape(turn(staff), w=round(218 * staff[1].shape[1] / w), dark=.5, gain=1.6)
    rng = np.random.default_rng(31)  # 베여 날리는 풀
    g = Sheet(150 * K, 70 * K)
    for i in range(15):
        x0, y0, t = rng.uniform(14, 136), rng.uniform(12, 58), rng.uniform(-.7, .7)
        n = rng.uniform(10, 24)
        g.ribbon(np.random.default_rng(310 + i), [(x0 * K, y0 * K), ((x0 + n * np.cos(t) * .5) * K, (y0 + n * np.sin(t) * .5 - 3) * K), ((x0 + n * np.cos(t)) * K, (y0 + n * np.sin(t)) * K)], lambda t: 3.2 * (1 - t) ** .6 * K + .5, (-.3, .1), 3)
    ga = np.clip(g.a, 0, 1)
    stalk = Image.fromarray(np.dstack([np.broadcast_to(np.array((40, 34, 32), np.float32), ga.shape + (3,)), ga * 235]).astype(np.uint8), 'RGBA')
    return {'reap': (b, (.93, .5), 'x', 'bleed'), 'staff': (s, (.5, .99), 'y'), 'stalk': (stalk, (.5, .5), 'x'), 'dust': dust(150)}


def watches():
    link = kit.link(True), kit.link(False)
    d, a = kept('keep3', 2, 1)
    h = a.shape[0]
    a = a * smooth(h * .945, h * .925, np.arange(h, dtype=np.float32)[:, None])  # 바닥에 그은 그림자는 떼어 낸다: 하늘로 끌려 올라간다
    one = shape(biggest((d, a)), h=122, dark=.42, gain=1.9)
    two = shape(biggest(master('arms', 2, 2)), h=122, dark=.42, gain=1.8)
    return {'watch': (one, (.83, .05), 'y', 'bleed'), 'watch2': (two, (.5, .04), 'y', 'bleed'), 'ring': (link[0], (.5, .5), 'y'), 'side': (link[1], (.5, .5), 'y'), 'dust': dust(130)}


def obelisk():
    q = shape(frame('r299/obelisk.webp'), h=214, dark=.34, gain=1.8)
    return {'stone': (q, (.5, .5), 'y', 'bleed'), 'dust': dust(190)}


def cauldron():
    """쇳물 솥: 기울어 검은 쇳물을 붓는다. 줄기는 위아래로 흐르는 결, 바닥에는 웅덩이가 번진다"""
    rng = np.random.default_rng(34)
    d, a = master('things', 1, 2)
    h, w = a.shape
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (x / w - .5) / .42
    a = a * smooth(-3, 3, y - h * (.335 - .055 * np.sqrt(np.clip(1 - u * u, 0, 1))))  # 김을 걷어 낸다: 끓는 쇳물의 봉긋한 윗선만 남긴다
    pot = shape(biggest((d, a)), w=158, dark=.3, gain=1.8)
    W, H = 128, 560
    x, y = grid(W, H)
    c = x - 40 - 58 * np.exp(-(y / 25) ** 1.5)  # 솥의 주둥이(오른쪽 위)에서 휘어 떨어진다
    wob = 3.4 * (noise(rng, 1, H * K, 1, 60) - .5)
    half = np.interp(y, [0, 12, 40, 380, 520, 548, 560], [7, 13, 19, 26, 31, 27, 12]) + 5 * (noise(rng, 1, H * K, 1, 34) - .5)
    u = (c - wob) / half
    melt = smooth(.5, -.5, np.abs(c - wob) - half)
    g = noise(rng, W * K, H * K, 3.2, 130)
    md = np.clip(.95 - .62 * np.exp(-((u + .42) / .13) ** 2) * smooth(.3, .6, g) - .5 * np.exp(-((u - .2) / .09) ** 2) * smooth(.45, .7, g) - .3 * np.exp(-((u - .68) / .1) ** 2) * g, .22, 1)
    W, H = 250, 62
    x, y = grid(W, H)
    r = np.hypot((x - W / 2) / (W / 2 - 4), (y - H / 2 - 2) / (H / 2 - 5))
    n = noise(rng, W * K, H * K, 22, 12)
    pool = smooth(.03, -.03, r - .82 - .2 * (n - .4))
    rip = np.abs((r * 3.1 + .25 * n) % 1 - .5) * 2
    pd = np.clip(.95 - .55 * smooth(.8, .96, rip) * smooth(.95, .3, r) - .2 * n, .25, 1)
    return {'pot': (pot, (.5, .42), 'x', 'bleed'), 'melt': ((md, melt), (40 / 128, 0), 'y', 'bleed'), 'pool': ((pd, pool), (.5, .55), 'x', 'seep'), 'dust': dust(170)}


def neurons():
    """신경 세포: 둥근 몸에서 갈라져 뻗는 가지들. 나무뿌리로 보이지 않게 끝마다 이음새의 혹이 달린다"""
    out = {}
    for name, seed, arms in (('nerve', 351, 7), ('nerve2', 358, 6)):
        rng, W = np.random.default_rng(seed), 330
        c = W / 2
        tips, limbs = [], []

        def arm(x, y, th, long, fat, deep):
            pts, a_ = [(x, y)], th
            for _ in range(4):
                a_ += rng.uniform(-.34, .34)
                x, y = x + np.cos(a_) * long / 4, y + np.sin(a_) * long / 4
                pts.append((x, y))
            end = max(4.2, fat * .5)
            limbs.append((pts, fat, end))
            if deep:
                for side in (-1, 1):
                    arm(x, y, a_ + side * rng.uniform(.34, .62), long * rng.uniform(.5, .7), end * .98, deep - 1)
            else:
                tips.append((x, y))
        for i in range(arms):
            th = 2 * np.pi * (i + rng.uniform(-.14, .14)) / arms
            arm(c + 20 * np.cos(th), c + 20 * np.sin(th), th, rng.uniform(58, 70), 19, 2 if i % 2 else 1)
        x, y = grid(W, W)
        a, d = np.zeros_like(x), np.full_like(x, .95)
        rough = noise(rng, W * K, W * K, 6, 6) - .5
        for pts, fat, end in limbs:  # 가지는 끊김 없이 이어진다: 붓 획의 뾰족한 시작이 마디마다 틈을 만들었다
            n = 60
            t = np.linspace(0, 1, n)
            px, py = (np.interp(t, np.linspace(0, 1, len(pts)), [p[j] for p in pts]) for j in (0, 1))
            px, py = (np.convolve(np.pad(q, 9, mode='edge'), np.ones(19) / 19, 'valid') for q in (px, py))
            px[0], py[0], px[-1], py[-1] = *pts[0], *pts[-1]
            for u, cx, cy in zip(t, px, py):
                r_ = (fat + (end - fat) * u ** .6) / 2 * (1 + .5 * (1 - u) ** 6)
                x0, x1, y0, y1 = (int(np.clip(v * K, 0, W * K)) for v in (cx - r_ - 3, cx + r_ + 3, cy - r_ - 3, cy + r_ + 3))
                box = np.s_[y0:y1, x0:x1]
                q = np.hypot(x[box] - cx, y[box] - cy) - r_ + 1.5 * rough[box]
                a[box] = np.maximum(a[box], smooth(.5, -.5, q))
                lit = smooth(.5, -.2, np.hypot(x[box] - cx + r_ * .36, y[box] - cy + r_ * .36) - r_ * .34) * (rough[box] > -.12)
                d[box] = np.where(q < -.5, np.minimum(d[box], .97 - .5 * lit), d[box])
        r, th = np.hypot(x - c, y - c), np.arctan2(y - c, x - c)
        R = 38 + 5 * np.cos(arms * th + .4)
        body = smooth(.5, -.5, r - R)
        bd = engrave(np.clip(.9 - .5 * np.exp(-(((x - c + 12) / 15) ** 2 + ((y - c + 13) / 12) ** 2)), 0, 1), r + 2 * np.sin(th * 5), 3.6, light=.24, rng=rng, solid=.9)
        core = smooth(13.5, 12.5, r)
        bd = np.where(core > .5, .97 - .7 * smooth(5, 3.6, np.hypot(x - c + 4, y - c + 4)), bd)
        bd = np.where(np.abs(r - 14.6) < 1.1, .22, bd)
        d, a = np.where(body > .5, bd, d), np.maximum(a, body)
        for tx, ty in tips:
            q = np.hypot(x - tx, y - ty)
            knob = smooth(7, 6, q)
            d, a = np.where(knob > .5, .96 - .6 * smooth(2.6, 1.6, np.hypot(x - tx + 2, y - ty + 2)), d), np.maximum(a, knob)
        d0, a0 = d, a  # 몸의 중심이 조각의 어디인지
        ys, xs = np.nonzero(a0 > .3)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        out[name] = ((d0[y0:y1, x0:x1], a0[y0:y1, x0:x1]), ((c * K - x0) / (x1 - x0), (c * K - y0) / (y1 - y0)), 'x', 'hug')
    out['dust'] = dust(120)
    return out


DIAL, CUTS = 122, (0, 41, 93, 131, 184, 222, 275, 318)  # 시계판의 반지름, 쪼개진 금의 각도. src/arcade-phase2-far-v43.js 의 CUTS 와 같아야 한다


def dial():
    """깨진 시계판: 검은 판에 눈금을 파냈다. 여덟 조각이 날아와 하나로 맞물렸다가 다시 흩어진다"""
    rng, W = np.random.default_rng(36), DIAL * 2 + 8
    x, y = grid(W, W)
    c = W / 2
    r, th, brush = late.polar(rng, x, y, c, c)
    deg = (np.degrees(np.arctan2(y - c, x - c)) + 360) % 360
    face = np.clip(.94 - .2 * smooth(.5, .85, brush), 0, 1)
    face = np.where(r > DIAL - 13, engrave(np.clip(.9 - .5 * np.exp(-(((deg - 225) / 40) ** 2)), 0, 1), deg * 2.1, 6.2, light=.22, solid=.9), face)
    line = lambda q, w_: smooth(w_, w_ * .45, np.abs(q))
    light = np.maximum(line(r - (DIAL - 13), 1.5), .9 * line(r - (DIAL - 44), 1))
    near = lambda step: np.abs((deg + step / 2) % step - step / 2) * np.pi / 180 * r
    hours = smooth(3.4, 2.2, near(30)) * (r > DIAL - 40) * (r < DIAL - 18)
    minutes = smooth(1.2, .6, near(6)) * (r > DIAL - 22) * (r < DIAL - 17)
    light = np.maximum.reduce([light, hours, minutes, line(r - 13, 1.2)])
    for ang, long, fat in ((-62, 74, 5), (24, 50, 7)):  # 멈춘 두 바늘
        q = np.radians(ang)
        u, v = (x - c) * np.cos(q) + (y - c) * np.sin(q), -(x - c) * np.sin(q) + (y - c) * np.cos(q)
        light = np.maximum(light, smooth(.6, -.6, np.abs(v) - fat * np.clip(1 - u / long, 0, 1) - .6) * (u > -12) * (u < long))
    d = face * (1 - light) + .24 * light
    whole = smooth(.5, -.5, r - DIAL)
    out = {}
    fold = lambda q, k: np.abs((q / k) % 1 - .5) * 2 - .5
    jag = [5.5 * fold(r + 17 * i, 41) + 2.6 * fold(r + 9 * i, 17) for i in range(len(CUTS))]
    for i, a0 in enumerate(CUTS):
        a1 = CUTS[(i + 1) % len(CUTS)] + (360 if i == len(CUTS) - 1 else 0)
        side = lambda ang, j: (x - c) * np.sin(np.radians(ang)) - (y - c) * np.cos(np.radians(ang)) + jag[j]  # 금의 왼쪽이 +
        a = whole * smooth(.4, -.4, side(a0, i) + .9) * smooth(-.4, .4, side(a1, (i + 1) % len(CUTS)) - .9)
        e = np.maximum(d, .96 * smooth(2.2, 1, np.minimum(np.abs(side(a0, i) + .9), np.abs(side(a1, (i + 1) % len(CUTS)) - .9))))
        ys, xs = np.nonzero(a > .3)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        mid, R = np.radians((a0 + a1) / 2), DIAL * .56  # 조각의 축은 제 가운데: 돌며 날아간다
        px, py = c + R * np.cos(mid), c + R * np.sin(mid)
        out['part%d' % i] = ((e[y0:y1, x0:x1], a[y0:y1, x0:x1]), ((px * K - x0) / (x1 - x0), (py * K - y0) / (y1 - y0)), 'x', 'seep')
    out['dust'] = dust(150)
    return out


def pillars():
    """걸어 다니는 모래 기둥: 매끈한 회오리. 안쪽은 비스듬히 감아 오르는 모래 결, 가장자리는 바람에 쓸려 일렁인다. 세 장을 돌려 쓰면 결이 감겨 오른다"""
    out = {}
    W, H = 170, 640
    x, y = grid(W, H)
    v = 1 - y / H  # 0 바닥 .. 1 화면 밖 위
    for f in range(3):
        rng = np.random.default_rng(370)
        mid = W / 2 + 7 * np.sin(v * 7.4 + .6) * (.35 + v)
        half = 21 + 21 * v ** 1.2 + 34 * np.exp(-v / .03) + 2.4 * np.sin(v * 23 + f * 2.09)  # 밑동은 퍼지고, 허리는 가늘고, 위로 갈수록 넓다
        u = (x - mid) / half
        th = np.arcsin(np.clip(u, -1, 1)) / np.pi  # 둥근 몸을 도는 각(-.5..5)
        grit = noise(rng, W * K, H * K, 3.4, 3.0)
        lump = noise(rng, W * K, H * K, 16, 26)
        husk = noise(np.random.default_rng(60 + f), W * K, H * K, 11, 5.5)  # 날려 흩어지는 가장자리
        body = smooth(1.4, -1.4, (np.abs(u) - 1) * half + 6 * smooth(.5, 1, np.abs(u)) * (husk - .45) + 3 * (lump - .5))
        spin = f / 3
        turn = y / 74 + .62 * th - spin  # 감기는 결의 위상: 왼쪽 아래에서 오른쪽 위로
        def vein(rate, wide, seed, gain):
            q = np.random.default_rng(seed)
            ph = (turn * rate + .22 * noise(q, W * K, H * K, 60, 40)) % 1
            keep = smooth(.25, .6, noise(q, W * K, H * K, 30, 44))
            return gain * np.exp(-((ph - .5) / wide) ** 2) * keep
        light = np.exp(-((u + .34) / .42) ** 2)  # 왼쪽 앞이 밝다
        d = .97 - vein(1, .1, 51, .62) * (.45 + .55 * light) - vein(2.7, .13, 52, .34) * (.3 + .7 * light) - .1 * grit * light
        comb = np.sin(2 * np.pi * (turn * 13 + 1.1 * noise(np.random.default_rng(90), W * K, H * K, 40, 30)))  # 뭉개진 빛을 가는 붓결로 가른다
        d = .97 - (.97 - d) * (.12 + 1.15 * smooth(-.35, .25, comb + .9 * (grit - .5)))
        d = np.clip(d + .3 * smooth(.62, 1, np.abs(u)), .24, 1)
        a = body
        out['sand%d' % f] = ((d, a), (.5, .985), 'y', 'hug')
    out['dust'] = dust(170)
    return out


def needle():
    """편지를 꿰매는 바늘과 꼰 실. 실은 길이를 따라 자란다"""
    rng, W, H = np.random.default_rng(38), 22, 186
    x, y = grid(W, H)
    c = x - W / 2
    half = np.interp(y, [0, 5, 16, 34, 60, 150, 184], [2, 5.6, 7.6, 7, 5.8, 4.2, 0])  # 귀가 위, 끝이 아래
    eye = smooth(.4, -.4, np.abs(c) - np.interp(y, [9, 13, 27, 32], [0, 2.6, 2.4, 0])) * (y > 9) * (y < 32)
    a = smooth(.5, -.5, np.abs(c) - half) * (1 - eye)
    g = grain(rng, H, W, 40, 1.4).T
    d = np.clip(.95 - .66 * np.exp(-((c / np.maximum(half, 1) + .3) / .22) ** 2) * (.5 + .5 * g), .22, 1)
    W2, H2 = 560, 20
    x, y = grid(W2, H2)
    mid = H2 / 2 + 1.3 * np.sin(x * .021) + .8 * np.sin(x * .057)
    v = y - mid
    ta = smooth(.5, -.5, np.abs(v) - 5.3 - .9 * np.sin((x + v * 1.2) * .58))
    twist = ((x + v * 1.9) / 10.8) % 1  # 두 올이 감긴 결
    td = np.clip(.96 - .6 * np.exp(-((twist - .4) / .15) ** 2) - .1 * noise(rng, W2 * K, H2 * K, 5, 2), .24, 1)
    knot = shape(master('time', 1, 2), w=34, dark=.7, gain=1)
    return {'needle': ((d, a), (.5, .99), 'y', 'blob'), 'thread': ((td, ta), (0, .5), 'x', 'blob'), 'knot': (knot, (.5, .5), 'x'), 'dust': dust(110)}


# 이름: (구간 번호, src/arcade-phase2-far-v43.js 의 theme, 만드는 함수)
ATTACKS = {
    'stage27-leaping-wolves': (337, 'goblin-leaping-wolves', wolves),
    'stage28-planted-blades': (361, 'knight-planted-blades', blades),
    'stage29-swinging-lanterns': (369, 'insomnia-swinging-lanterns', lanterns),
    'stage30-returning-wheel': (387, 'cult-returning-wheel', wheel),
    'stage31-mowing-scythe': (397, 'archon-mowing-scythe', scythe),
    'stage32-stolen-watches': (407, 'common-stolen-watches', watches),
    'stage33-tumbling-stone': (423, 'grand-tumbling-stone', obelisk),
    'stage34-pouring-cauldron': (431, 'furnace-pouring-cauldron', cauldron),
    'stage35-branching-nerves': (441, 'neuron-branching-nerves', neurons),
    'stage36-gathering-dial': (453, 'keeper-gathering-dial', dial),
    'stage37-walking-sand': (461, 'rings-walking-sand', pillars),
    'stage38-stitching-needle': (477, 'arbelia-stitching-needle', needle),
}

if __name__ == '__main__':
    kit.ATTACKS = ATTACKS
    kit.main(sys.argv[1:])
