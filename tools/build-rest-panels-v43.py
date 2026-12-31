#!/usr/bin/env python3
"""합일 v43 · 옛 그림으로 남아 있던 26·39스테이지(12-26 최종 점검)와 1스테이지(1-1)의 새 큰 공격 조각
굽는 법과 다듬는 도구는 build-early/late/far/last-panels-v43.py 를 그대로 빌린다. 움직임은 src/arcade-phase2-rest-v43.js.
    PYTHONDONTWRITEBYTECODE=1 python3 tools/build-rest-panels-v43.py <m0 저장소> <원화 폴더 ink-art-1222/masters> <원화 폴더 aaa-1224/masters> [--only 이름,…] [--preview 그림.jpg] [--js src/arcade-phase2-rest-art-v43.js]
결과: media/phase2-rest/<이름>.webp, 자리표는 src/arcade-phase2-rest-art-v43.js(--js)."""
import importlib.util
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('last_panels', os.path.join(HERE, 'build-last-panels-v43.py'))
last = importlib.util.module_from_spec(spec)
spec.loader.exec_module(last)
kit = last.kit
kit.FOLDER, kit.EXPORT, kit.SOLID, kit.STROKES = 'phase2-rest', 'HapilPhase2RestArt', True, ('arrow',)
K, smooth, noise = kit.K, kit.smooth, kit.noise
shape, master, dust = kit.shape, kit.master, kit.dust
grid, biggest, engrave, pale = last.grid, last.biggest, last.engrave, last.pale


def gears():
    """톱니바퀴 둘: 큰 것은 살이 여섯인 무쇠 바퀴, 작은 것은 그 축소판. 맞물려 구른다"""
    d, a = biggest(master('time', 0, 3))
    return {'gear': (shape((d, a), w=212, dark=.44, gain=1.7), (.5, .5), 'y', 'bleed'), 'cog': (shape((d, a), w=128, dark=.44, gain=1.7), (.5, .5), 'y', 'bleed'), 'dust': dust(150)}


def key():
    """기억의 문을 여는 열쇠. 고리가 돌림점이고, 이빨 쪽이 판을 쓴다"""
    d, a = biggest(master('things', 0, 2))
    k = shape((d, a), h=470, dark=.42, gain=1.7)
    return {'key': (k, (.5, .12), 'y', 'bleed'), 'dust': dust(150)}


def arrows():
    """붓으로 단숨에 그은 화살표: 촉은 두 번 눌러 긋고, 대는 꼬리로 갈수록 마른다"""
    rng, W, H = np.random.default_rng(26), 124, 356
    x, y = grid(W, H)
    c = W / 2 + 3.5 * np.sin(y * .014 + .6)
    hair = noise(rng, W * K, H * K, 3.2, 210)
    t = y / H
    half = 15 * (1 - .28 * t) * (.86 + .3 * noise(rng, W * K, 1, 9, 1)[:1].mean())
    stem = np.abs(x - c) - half + 2.6 * (noise(rng, W * K, H * K, 7, 26) - .5)
    dry = smooth(.5, .62, hair) * smooth(.42, .98, t)  # 꼬리의 비백
    body = smooth(.6, -.6, stem) * (y > 46) * smooth(H - 4, H - 40, y + 46 * (hair - .5)) * (1 - dry)
    d = np.clip(.97 - .5 * smooth(.6, .75, hair) * smooth(.1, .5, t), .3, 1)
    head = np.zeros_like(x)
    for s in (-1, 1):  # 촉의 두 획: 꼭대기에서 눌러 아래로 삐친다
        x1, y1 = W / 2 + s * 54, 122
        u = np.clip(((x - W / 2) * (x1 - W / 2) + (y - 20) * (y1 - 20)) / ((x1 - W / 2) ** 2 + (y1 - 20) ** 2), 0, 1)
        bow = 7 * np.sin(u * np.pi) * s
        q = np.hypot(x - W / 2 - u * (x1 - W / 2) - bow, y - 20 - u * (y1 - 20)) - (14 * np.minimum(1, .25 + u * 5) * (1 - u) ** .5 + 2.2) + 1.8 * (noise(rng, W * K, H * K, 8, 8) - .5)
        head = np.maximum(head, smooth(.6, -.6, q))
        d = np.where((q < -2.4) & (np.abs(q + 6.4) < 1.1) & (u > .1) & (u < .8), .32, d)
    a = np.maximum(body, head)
    return {'arrow': (biggest((d, a)), (.5, .5), 'y', 'bleed'), 'dust': dust(140)}


def pendulum():
    """시계 추: 로마 숫자가 도는 자판이 추다. 매단 막대는 옅은 그림자라 맞지 않는다"""
    d, a = master('time', 0, 0)
    h, w = a.shape
    yy, xx = np.mgrid[0:h, 0:w]
    ys, xs = np.nonzero(a > .5)
    cx, cy, r = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2, (xs.max() - xs.min()) / 2
    q = np.hypot(xx - cx, yy - cy) / r
    rng = np.random.default_rng(39)
    core = smooth(.7, .67, q)  # 빈 가운데를 먹으로 채워 추의 무게를 준다
    swirl = noise(rng, w, h, 60, 60) + .5 * np.sin(np.arctan2(yy - cy, xx - cx) * 3 + 9 * np.log(q + .12))
    d = np.where(core > .5, np.clip(.93 - .3 * smooth(.75, 1.1, swirl) * smooth(.68, .3, q), .3, 1), d)
    d = np.where((a < .5) & (q < .93), .4, d)  # 숫자 사이의 자판도 빈 데 없이 옅은 먹으로 채운다
    a = np.maximum(a, smooth(.95, .92, q))
    # 바늘 둘: 추수의 시각, 열 시 십 분 자리에서 갈라진다. 가운데를 옅게 두어 바늘이 먹으로 선다
    d = np.where(core > .5, d * .62, d)
    for col, deg, reach in ((1, 58, .66), (2, -62, .5)):
        hd, ha = biggest(master('time', 0, col))
        k = reach * r / hd.shape[0]
        im = Image.fromarray((np.clip(ha, 0, 1) * 255).astype(np.uint8)).resize((max(1, int(hd.shape[1] * k * 1.5)), int(hd.shape[0] * k)), Image.LANCZOS)
        plate = Image.new('L', (w, h))
        plate.paste(im, (int(cx - im.width / 2), int(cy - im.height * .93)))
        d = np.maximum(d, np.asarray(plate.rotate(-deg, Image.BICUBIC, center=(cx, cy)), np.float32) / 255)
    bob = shape((d, a), w=158, dark=.44, gain=1.6)
    W, H = 26, 560
    x, y = grid(W, H)
    rod = np.maximum(smooth(1.4, .6, np.abs(np.abs(x - W / 2) - 4.4)), .35 * (np.abs(x - W / 2) < 4)) * (.7 + .5 * noise(rng, W * K, H * K, 5, 60))
    knot = smooth(1, -1, np.abs((y + 20) % 92 - 46) - 5) * smooth(9.5, 8, np.abs(x - W / 2))
    return {'bob': (bob, (.5, .5), 'y', 'bleed'), 'rod': (pale(np.maximum(rod, knot) * .9), (.5, 1), 'y'), 'dust': dust(130)}


def roots():
    """땅을 뚫고 솟는 뿌리(1-1 5차 심사: 게임의 첫 보스 첫 공격인데 붉은 예고만 크고 뿌리는 잔가지였다). 원화의 마른 나무가 땅에서 할퀴듯 솟은 뿌리 손이고, 굵은 것은 같은 보스의 굵은 뿌리를 뒤집어 세운 것이다"""
    rng = np.random.default_rng(6)
    d, a = biggest(master('nature', 2, 2))
    hand = shape((d, a), w=150, dark=.5, gain=1.5)
    thick = kit.blur(hand[1], 1.5 * K)
    hand = (np.maximum(hand[0], .8 * (hand[1] < .5)), smooth(.2, .44, thick))  # 가는 가지 끝도 먹 획으로 읽히게 한 겹 두른다
    im = Image.open(os.path.join(kit.ROOT, 'media/phase2-p1/p1-seg8-thick-root-r1.webp')).convert('RGBA').crop((0, 640, 320, 960)).rotate(180)
    px = np.asarray(im, np.float32)
    spike = shape(biggest(kit.trim(1 - px[..., :3].mean(2) / 255, px[..., 3] / 255)), h=142, dark=.42, gain=1.7)
    out = {}
    for name, (d, a) in (('hand', hand), ('spike', spike)):  # 밑동은 곧게 잘리지 않고 흙 속으로 뜯겨 들어간다
        h, w = a.shape
        y = np.arange(h, dtype=np.float32)[:, None]
        if name == 'hand':
            a = a * smooth(0, 1.4 * K, y - 5 * K * noise(rng, w, 1, 5, 2)[0][None])  # 원화가 칸 끝에 닿은 가지 끝
        out[name] = ((d, a * smooth(1.2 * K, -1.2 * K, y - (h - (1 + 7 * noise(rng, w, 1, 9, 2)[0]) * K)[None])), (.5, .97), 'y', 'bleed')
    W, H = 104, 30  # 땅속으로 다가오는 길: 흙이 터진 금. 맞지 않는다
    x, y = grid(W, H)
    mid = H / 2 + 7 * (noise(rng, W * K, H * K, 22 * K, 80 * K) - .5)
    gap = np.abs(y - mid) - 3.4 * np.sin(np.pi * np.clip(x / W, 0, 1)) ** .6 + 3 * (noise(rng, W * K, H * K, 5 * K, 5 * K) - .5)
    crumbs = smooth(.74, .8, noise(rng, W * K, H * K, 3.4 * K, 3.4 * K)) * smooth(11, 4, np.abs(y - mid)) * smooth(0, 9, x) * smooth(W, W - 9, x)
    out['seam'] = (pale(np.maximum(smooth(.6, -.6, gap) * .95, crumbs * .8)), (0, .5), 'x')
    out['dust'] = dust(120)
    return out


# 이름: (구간 번호, src/arcade-phase2-rest-v43.js 의 theme, 만드는 함수)
ATTACKS = {
    'stage1-marching-roots': (6, 'tree-marching-roots', roots),
    'stage26-rolling-gears': (319, 'gate-rolling-gears', gears),
    'stage26-turning-key': (321, 'gate-turning-key', key),
    'stage26-homeward-arrows': (325, 'gate-homeward-arrows', arrows),
    'stage39-harvest-pendulum': (487, 'siren-harvest-pendulum', pendulum),
}

if __name__ == '__main__':
    kit.ATTACKS = ATTACKS
    kit.main(sys.argv[1:])
