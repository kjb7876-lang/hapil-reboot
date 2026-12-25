#!/usr/bin/env python3
"""합일 v43 · 2~9스테이지의 큰 공격 조각(12-25 AAA 점검)
처음 만나는 보스들의 큰 공격이 화면 아래에 뜬 작은 도형으로 보였다. 원화를 큰 먹 조각으로 굽고, 움직임은 src/arcade-phase2-early-v43.js 가 맡는다.
공격마다 그림 한 장이고, 조각마다 세 겹이 들어 있다: 먹 몸(ink, 보이는 몸 전체가 맞는 자리), 한지 테(rim), 붉은 예고(red, 절반 크기).
    PYTHONDONTWRITEBYTECODE=1 python3 tools/build-early-panels-v43.py <m0 저장소> <원화 폴더 ink-art-1222/masters> <원화 폴더 aaa-1224/masters> [--only 이름,…] [--preview 그림.jpg] [--js src/arcade-phase2-early-art-v43.js]
결과: media/phase2-early/<이름>.webp, 자리표는 src/arcade-phase2-early-art-v43.js(--js)."""
import hashlib
import importlib.util
import json
import math
import os
import re
import sys

import numpy as np
from PIL import Image, ImageFilter, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FOLDER, EXPORT = 'phase2-early', 'HapilPhase2EarlyArt'  # 뒤 스테이지의 그림은 build-late-panels-v43.py 가 이 셋을 바꿔 끼운다
K = 2            # 논리 1px 을 그림 몇 px 로 굽는가
PAD = 7          # 조각 둘레의 빈자리(논리 px): 테와 붉은 예고가 번질 자리
INK = np.array([17, 14, 16], np.float32)
WASH = np.array([140, 131, 119], np.float32)
PAPER = (251, 246, 232)
SOLID = False    # 참이면 옅은 살도 불투명하게 굽는다: 밑의 붉은 예고가 비쳐 갈색으로 보이지 않게(뒤 스테이지의 그림)
RED = np.array([184, 57, 45], np.float32)


def load(name, file):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, 'tools', file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


fin = load('finish_ink', 'build-finish-ink-v43.py')
smooth, noise, spread, Sheet = fin.smooth, fin.noise, fin.spread, fin.Sheet
M0 = KEEP = MASTER = ''


# ── 원화 읽기: (먹의 진하기 0~1, 몸의 윤곽 0~1) ──────────────────────────────
def trim(d, a, at=.3):
    ys, xs = np.nonzero(a > at)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    return d[y0:y1, x0:x1], a[y0:y1, x0:x1]


def alone(d, a):
    """칸 가장자리로 넘어온 이웃 그림의 토막을 버린다: 줄마다 빈 틈으로 나눈 덩어리 가운데 가장 큰 것만"""
    for axis in (1, 0):
        on = np.concatenate([[0], (a.max(axis) > .3).astype(int), [0]])
        cut = np.flatnonzero(np.diff(on)).reshape(-1, 2)
        mass = [a[i:j].sum() if axis else a[:, i:j].sum() for i, j in cut]
        i, j = cut[int(np.argmax(mass))]
        d, a = (d[i:j], a[i:j]) if axis else (d[:, i:j], a[:, i:j])
    return d, a


def master(sheet, row, col):
    im = Image.open(os.path.join(MASTER, sheet + '.png')).convert('RGBA').crop((col * 512, row * 384, col * 512 + 512, row * 384 + 384))
    px = np.asarray(im, np.float32)
    return trim(*alone(1 - px[..., :3].mean(2) / 255, px[..., 3] / 255))


def frame(path, cell=None, at=0, solid=0.):
    im = Image.open(os.path.join(M0, 'r96/runtime-text/assets', path)).convert('RGBA')
    if cell:
        n = im.width // cell[0]
        im = im.crop((at % n * cell[0], at // n * cell[1], (at % n + 1) * cell[0], (at // n + 1) * cell[1]))
    px = np.asarray(im, np.float32)
    a = px[..., 3] / 255
    return trim(1 - px[..., :3].mean(2) / 255, np.clip((a - solid) / (1 - solid), 0, 1))


def kept(sheet, row, col, cols=4, rows=3):
    """흰 바탕의 먹 그림(윤곽이 따로 없다): 먹이 있는 만큼이 몸이다"""
    im = Image.open(os.path.join(KEEP, sheet + '.png')).convert('L')
    w, h = im.width // cols, im.height // rows
    d = np.clip((247 - np.asarray(im.crop((col * w, row * h, col * w + w, row * h + h)), np.float32)) / 225, 0, 1)
    return trim(d, smooth(.08, .34, d))


# ── 조각으로 다듬기 ─────────────────────────────────────────────────────────
def size(im, w, h):
    return np.asarray(Image.fromarray((np.clip(im, 0, 1) * 255).astype(np.uint8)).resize((max(1, round(w)), max(1, round(h))), Image.LANCZOS), np.float32) / 255


def blur(a, r):
    return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)), np.float32) / 255


def shape(src, w=None, h=None, turn=0, dark=.5, gain=1.5, flip=False, stretch=None):
    """원화를 논리 크기 w 또는 h 로 맞추고 먹의 결을 살린다. dark 는 가장 밝은 살이 갖는 최소 진하기"""
    d, a = src
    if flip:
        d, a = d[:, ::-1], a[:, ::-1]
    if turn:
        ims = [Image.fromarray((np.clip(q, 0, 1) * 255).astype(np.uint8)).rotate(turn, resample=Image.BICUBIC, expand=True) for q in (d, a)]
        d, a = trim(*[np.asarray(q, np.float32) / 255 for q in ims])
    k = (w * K / d.shape[1]) if w else (h * K / d.shape[0])
    W, H = d.shape[1] * k, d.shape[0] * k
    if stretch:
        W, H = W * stretch[0], H * stretch[1]
    d, a = size(d * a, W, H) / np.maximum(size(a, W, H), .05), size(a, W, H)
    d = np.clip(d, 0, 1)
    fine = d - blur(d, 7)
    inside = d[a > .5]
    lo, hi = np.percentile(inside, 4), np.percentile(inside, 96)
    d = np.clip((d - lo) / max(.08, hi - lo), 0, 1)
    d = np.clip(d + gain * fine, 0, 1)
    d = dark + (1 - dark) * d ** .9
    return d, smooth(.34, .66, a)


def ragged(rng, a, amount=1.6):
    """윤곽을 붓으로 그은 듯 조금 거칠게"""
    h, w = a.shape
    n = noise(rng, w, h, 9, 9) * .65 + noise(rng, w, h, 3, 3) * .35
    soft = blur(a, amount * 1.4)
    return smooth(.42, .58, soft + (n - .5) * .5)


def ribbon(w, h, paths, seed=7):
    """붓 획으로만 된 조각. paths = [(점들, 폭 함수, dry, tail)…], 논리 좌표"""
    s = Sheet(round(w * K), round(h * K))
    for i, (pts, width, dry, tail) in enumerate(paths):
        s.ribbon(np.random.default_rng(seed * 97 + i), [(x * K, y * K) for x, y in pts], lambda t, f=width: f(t) * K, dry, tail)
    return np.clip(.55 + .45 * s.t, 0, 1), np.clip(s.a, 0, 1)


# ── 겹 굽기 ────────────────────────────────────────────────────────────────
def pad(a, n):
    return np.pad(a, n)


def grow(a, r):
    """a 를 r 픽셀 불린다. 네모와 열십자를 번갈아 써서 모서리가 여덟모로 둥글다"""
    for i in range(r):
        q = np.pad(a, 1, mode='edge')
        near = [q[1:-1, 1:-1], q[:-2, 1:-1], q[2:, 1:-1], q[1:-1, :-2], q[1:-1, 2:]]
        if i % 2:
            near += [q[:-2, :-2], q[:-2, 2:], q[2:, :-2], q[2:, 2:]]
        a = np.maximum.reduce(near)
    return a


def hug(a, r, soft=2.2, out=0):
    """잔털과 잔가지 사이를 메워 물이 번진 것처럼 매끄럽게 감싼다. 원래 모양에서 안쪽으로 줄어드는 곳은 없다.
    out 만큼 더 번지게 하면 털끝이 물에 잠겨 가장자리가 올록볼록하지 않다"""
    full = grow(1 - grow(1 - grow(a, r), r), out)
    return np.maximum(a, smooth(.3, .6, blur(full, soft)))


def bleed(rng, a, most=8):
    """종이에 먹이 번지듯 가장자리를 0~most 만큼 들쭉날쭉하게 넓힌다. 곧은 변을 가진 것도 자로 그은 네모로 보이지 않는다. 안쪽으로 줄어드는 곳은 없다"""
    h, w = a.shape
    n = .55 * noise(rng, w, h, 20, 20) + .3 * noise(rng, w, h, 9, 9) + .15 * noise(rng, w, h, 4, 4)
    line = .5 - .47 * smooth(.08, .92, n)  # 문턱이 가파르면 성가퀴처럼 네모난 이가 선다
    return np.maximum(a, smooth(-.05, .05, blur(a, most / 1.6) - line))


def room(red_as):
    """조각 둘레의 빈자리(논리 px). 넓게 감싸는 예고는 그만큼 더 둔다"""
    return {'hug': 20, 'rise': 20, 'bleed': 15, 'seep': 12}.get(red_as, PAD)


def layers(d, a, along, red_as=None, also=None):
    """먹 몸·한지 테·붉은 예고. along 은 붓결의 방향('x'·'y'). red_as: 'blob' 뾰족한 조각을 둥글게 메운 웅덩이, 'bleed' 는 그 웅덩이가 들쭉날쭉 번진 것, 'seep' 는 뾰족한 모양을 메우지 않고 조금만 번진 것, 'ink' 먹 획의 붓결을 그대로 따른다,
    'hug' 잔털이 많은 몸을 매끄럽게 감싼다, 'rise' 는 'hug' 에 더해 솟는 것의 밑동을 넓힌다, 'none' 은 예고가 없다(다른 조각의 예고가 덮는다).
    also = (모양, x, y): 이 조각이 움직이며 지나거나 다른 조각이 덮는 자리. 붉은 예고가 거기까지 감싼다"""
    n = room(red_as) * K
    d, a = pad(d, n), pad(a, n)
    thick = (.66 + .34 * d)[..., None]
    ink = np.dstack([(WASH + (INK - WASH) * d[..., None]) * thick + np.array(PAPER, np.float32) * (1 - thick), a * 255]) if SOLID else np.dstack([WASH + (INK - WASH) * d[..., None], a * (.66 + .34 * d) * 255])
    hard = Image.fromarray((a * smooth(.48, .56, a) * 255).astype(np.uint8))  # 옅은 꼬리는 몸이 아니다: 테도 예고도 없다
    wide = np.asarray(hard.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(1.3)), np.float32) / 255
    rim = np.clip(wide * 1.5 - .12, 0, 1) * (1 - a) * .94
    rim = np.dstack([np.broadcast_to(np.array(PAPER, np.float32), a.shape + (3,)), rim * 255])
    if red_as == 'none':
        return [Image.fromarray(np.clip(q, 0, 255).astype(np.uint8), 'RGBA') for q in (ink, rim)]
    h, w = a.shape
    if also:
        more, x, y = also[0][:h - n - also[2]], n + also[1], n + also[2]
        full = np.asarray(hard).copy()
        box = np.s_[y:y + more.shape[0], x:x + more.shape[1]]
        full[box] = np.maximum(full[box], (more * smooth(.3, .4, more) * 255).astype(np.uint8))
        hard = Image.fromarray(full)
    H, W = h // 2, w // 2
    half = grow(np.asarray(hard.resize((W, H), Image.BOX), np.float32) / 255, 3)  # 둥글게 번진다(네모로 넓히면 뾰족한 끝이 뭉툭한 토막이 된다)
    if red_as in ('hug', 'rise'):
        half = hug(half, 15, 5, 3) if red_as == 'hug' else hug(half, 8)
    if red_as in ('blob', 'bleed'):
        half = np.maximum(half, smooth(.2, .32, blur(half, 11)))
    if red_as in ('bleed', 'seep'):
        half = bleed(np.random.default_rng(H * 7 + W), half, 8 if red_as == 'bleed' else 5)
    if red_as == 'rise':  # 땅에서 솟는 것은 밑동 자리를 가장 넓은 어깨가 지나간다 → 땅에 닿는 띠를 그만큼 넓힌다
        base = np.nonzero(half.max(1) > .5)[0][-1]
        torn = noise(np.random.default_rng(H), W, 1, 7, 1)[0]
        up = np.arange(H, dtype=np.float32)[:, None] + 9 * torn[None]
        side = np.flatnonzero(half.max(0) > .5)
        off = np.abs(np.linspace(0, W - 1, W) - (side[0] + side[-1]) / 2) / max(1, (side[-1] - side[0]) / 2)  # 가운데 0, 양 끝 1
        lift = 34 * np.clip(1 - off, 0, 1) ** .5  # 어깨는 둥글게: 양 끝에 네모난 귀가 서지 않는다
        half = hug(np.maximum(half, half.max(0)[None] * smooth(base - 34, base - 4, up + lift[None]) * (up <= base + 2 - 18 * off[None] ** 3)), 12)
    rng = np.random.default_rng(H * 31 + W)
    grain = noise(rng, W, H, *((60, 2.2) if along == 'x' else (2.2, 60)))
    if red_as == 'ink':
        grain = np.asarray(Image.fromarray((d * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).resize((W, H), Image.BOX), np.float32) / 255
    pool = noise(rng, W, H, 26, 26)
    body = smooth(.3, .7, half + (noise(rng, W, H, 5, 5) - .5) * .3)
    edge = np.clip(body - blur(body, 2.4), 0, 1)  # 물이 마르며 가장자리에 모인 색
    red = body * np.clip(.66 + .5 * (grain - .5) + .3 * (pool - .5) + .9 * edge, .3, 1)
    red = np.dstack([np.broadcast_to(RED, half.shape + (3,)) * (1 - .22 * edge[..., None]), red * 255])
    return [Image.fromarray(np.clip(q, 0, 255).astype(np.uint8), 'RGBA') for q in (ink, rim, red)]


def dust(w=236):
    """무거운 것이 떨어진 자리에서 양옆으로 밀려나는 흙먼지. 맞지 않는 장식이라 테 겹(rim)에만 들어간다"""
    W, H = w * K, round(w * .36) * K
    out_d, out_a = np.zeros((H, W), np.float32), np.zeros((H, W), np.float32)
    for wide, at, flip, low in ((.5, .0, True, 0), (.5, .5, False, 0), (.34, .2, False, .1), (.34, .46, True, .06)):
        d, a = shape(master('time', 2, 3), w=w * wide, dark=.1, gain=1.4, flip=flip, stretch=(1, .74))
        h = min(a.shape[0], H)
        x, y = round(at * W), H - h - round(low * H)
        box = np.s_[y:y + h, x:x + a.shape[1]]
        d, a = d[-h:, :W - x], a[-h:, :W - x]
        out_d[box], out_a[box] = out_d[box] * (1 - a) + d * a, 1 - (1 - out_a[box]) * (1 - a)
    y = np.linspace(0, 1, H, dtype=np.float32)[:, None]
    mist = blur(out_a, 9 * K)
    a = np.clip(out_a * (.26 + .5 * out_d) + mist * .22, 0, 1) * smooth(1.0, .86, y)
    rgb = np.broadcast_to(np.array((66, 58, 54), np.float32), (H, W, 3))
    return Image.fromarray(np.dstack([rgb, a * 235]).astype(np.uint8), 'RGBA'), (.5, .94), 'y'


# ── 공격마다의 조각 ─────────────────────────────────────────────────────────
def spider():
    leg = shape(frame('r1640/spiderleg.webp', (288, 288), 12, .72), w=236, dark=.62, gain=1.2)
    return {'leg': (leg, (.10, .93), 'x', 'hug'), 'dust': dust(150)}


def towers():
    a = shape(master('arms', 1, 2), w=196, dark=.42, gain=1.9)
    b = shape(master('arms', 1, 2), w=172, dark=.42, gain=1.9, flip=True)
    return {'tower': (a, (.5, .62), 'y'), 'keep': (b, (.5, .62), 'y'), 'dust': dust()}


def ash():
    a = shape(master('time', 2, 3), w=176, dark=.55, gain=1.3)
    b = shape(master('nature', 0, 3), w=190, dark=.6, gain=1.3)
    return {'smoke': (a, (.5, .5), 'y'), 'cloud': (b, (.5, .5), 'x')}


def link(front):
    """사슬 고리 하나. front 면 앞에서 본 고리, 아니면 옆에서 본 고리. 길이는 세로"""
    w, h, t = (43, 66, 12) if front else (18, 66, 9)
    W, H = w * K, h * K
    y, x = np.mgrid[0:H, 0:W].astype(np.float32) / K
    cx, cy = w / 2, h / 2
    r = w / 2 - t / 2 - .6
    span = h / 2 - r - t / 2 - .6
    q = np.hypot(x - cx, np.maximum(np.abs(y - cy) - span, 0)) - (r if front else 0)
    dist = np.abs(q) if front else np.hypot(x - cx, np.maximum(np.abs(y - cy) - (h / 2 - t), 0))
    a = smooth(t / 2 + .3, t / 2 - .5, dist)
    if front:
        side = np.sign(q) * dist / (t / 2)
        ang = np.arctan2(np.where(np.abs(y - cy) > span, np.sign(y - cy) * (np.abs(y - cy) - span), 0), x - cx)
        nx, ny = np.cos(ang) * side, np.sin(ang) * side
    else:
        nx, ny = (x - cx) / (t / 2), np.zeros_like(x)
    lit = np.clip(-(nx * .62 + ny * .72), -1, 1)
    rng = np.random.default_rng(5 + front)
    wear, brush = noise(rng, W, H, 3, 3), noise(rng, W, H, 2.2, 22)
    d = .93 - .62 * np.clip(lit - .22, 0, 1) - .2 * (wear > .7) - .34 * (brush > .74) * (lit > -.1) + .08 * (wear - .5)  # 빛 받는 어깨, 녹슨 곰보, 갈필
    return np.clip(d, .3, 1), ragged(rng, a, .7)


def seal():
    """사슬에 매달린 찢어진 부적. 맞지 않는 장식이라 테 겹(rim)에만 들어간다"""
    w, h = 27, 62
    W, H = w * K, h * K
    rng = np.random.default_rng(49)
    y, x = np.mgrid[0:H, 0:W].astype(np.float32) / K
    torn = h - 7 - 6 * noise(rng, W, 1, 7, 1)[0][None] - 2.5 * noise(rng, W, 1, 2, 1)[0][None]
    curl = 1.4 * np.sin(y * .11)
    a = smooth(-.4, .4, x - 2.2 - curl) * smooth(-.4, .4, w - 2.2 + curl * .4 - x) * smooth(-.4, .4, y - 1.5) * smooth(-.5, .5, torn - y)
    tone = .5 + .5 * noise(rng, W, H, 9, 14)
    paper = np.array((236, 223, 188), np.float32) - 26 * tone[..., None] - 30 * smooth(5, 0, np.minimum(np.minimum(x - 2, w - 2 - x), np.minimum(y, torn - y)))[..., None]
    word = Image.fromarray((scrawl(SCRAWL[2], 943)[1] * 255).astype(np.uint8)).resize((round(19 * K), round(32 * K)), Image.LANCZOS)
    mark = np.zeros((H, W), np.float32)
    mark[13 * K:13 * K + word.height, 4 * K:4 * K + word.width] = np.asarray(word, np.float32) / 255
    mark = np.maximum(mark, smooth(1.3, .7, np.abs(y - 9)) * (x > 6) * (x < w - 6) * (noise(rng, W, H, 5, 2) > .3))
    rgb = paper * (1 - mark[..., None] * .86) + INK * mark[..., None] * .86
    edge = np.clip(np.asarray(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)), np.float32) / 255 - a, 0, 1)
    rgb = np.where(edge[..., None] > a[..., None], np.array((92, 80, 66), np.float32), rgb)
    return Image.fromarray(np.dstack([rgb, np.clip(np.maximum(a, edge * .8), 0, 1) * 250]).astype(np.uint8), 'RGBA')


def chains():
    hook = shape(frame('r1674/chain-gone.webp'), w=196, dark=.6, gain=1.3)
    d, a = hook
    cut = round(d.shape[1] * .5)
    hook = trim(d[:, cut:], a[:, cut:])
    return {'ring': (link(True), (.5, .5), 'y'), 'side': (link(False), (.5, .5), 'y'), 'end': (hook, (.5, .28), 'y'), 'seal': (seal(), (.5, .04), 'y'), 'dust': dust(170)}


def graves():
    """묘비 밑동은 반듯하게 잘리지 않고 흙더미와 돌부스러기에 묻힌다(부스러기는 탑 그림의 밑동에서 가져온다)"""
    d, a = shape(master('things', 1, 3), w=172, dark=.42, gain=1.8)
    td, ta = shape(master('arms', 1, 2), w=196, dark=.42, gain=1.9)
    cut = round(ta.shape[0] * .8)
    td, ta = td[cut:], ta[cut:] * smooth(0, 9 * K, np.arange(ta.shape[0] - cut, dtype=np.float32))[:, None]
    low = np.nonzero(a.max(1) > .5)[0][-1]
    drop = round(9 * K)
    H, W = low + drop, max(a.shape[1], ta.shape[1])
    D, A = np.zeros((H, W), np.float32), np.zeros((H, W), np.float32)
    rng = np.random.default_rng(53)
    torn = low - (3 + 9 * noise(rng, W, 1, 9, 2)[0]) * K  # 잘린 아랫변을 들쭉날쭉 지운다
    x = (W - a.shape[1]) // 2
    D[:low, x:x + a.shape[1]], A[:low, x:x + a.shape[1]] = d[:low], a[:low]
    A *= smooth(1.2 * K, -1.2 * K, np.arange(H, dtype=np.float32)[:, None] - torn[None])
    x, y = (W - ta.shape[1]) // 2, H - ta.shape[0]
    box = np.s_[y:H, x:x + ta.shape[1]]
    D[box], A[box] = D[box] * (1 - ta) + td * ta, np.maximum(A[box], ta)
    A *= smooth(.8 * K, -.8 * K, np.arange(H, dtype=np.float32)[:, None] - (H - (1 + 9 * noise(rng, W, 1, 13, 2)[0]) * K)[None])
    # 솟는 동안에도 잘린 자리를 앞에서 덮는 흙더미
    sd, sa = shape(master('arms', 1, 2), w=176, dark=.4, gain=1.9, flip=True)
    cut = round(sa.shape[0] * .79)
    sd, sa = sd[cut:], sa[cut:]
    h, w = sa.shape
    top = (16 * np.abs(np.linspace(-1, 1, w)) ** 1.6 + 9 * noise(rng, w, 1, 11, 1)[0]) * K  # 가운데가 봉긋하게
    sa = sa * smooth(-1.5 * K, 1.5 * K, np.arange(h, dtype=np.float32)[:, None] - top[None])
    sa = sa * smooth(.8 * K, -.8 * K, np.arange(h, dtype=np.float32)[:, None] - (h - (1 + 8 * noise(rng, w, 1, 13, 2)[0]) * K)[None])
    mound = (sa, round(W / 2 - w * .5), round(H - h * .86))
    return {'grave': ((D, A), (.5, 1), 'y', 'rise', mound), 'soil': ((sd, sa), (.5, .86), 'y', 'none'), 'dust': dust()}


def hill():
    """시체로 쌓인 언덕: 한쪽이 높고 다른 쪽으로 낮아진다. 두개골·갈비뼈·움켜쥔 손을 뒤에서 앞으로 쌓는다"""
    W, H = 344, 306
    dens, body = np.zeros((H * K, W * K), np.float32), np.zeros((H * K, W * K), np.float32)
    skull, hand = master('things', 0, 0), master('arms', 2, 3)
    horn = master('things', 2, 2)
    ribs = frame('r1642/bone-ribs.webp', (256, 256), 10, .5)
    rng = np.random.default_rng(56)

    def top(x):  # 언덕의 윗선(아래에서 잰 높이)
        return 26 + 214 * smooth(70, 318, x) + 9 * np.sin(x * .05 + 1)

    def put(src, x, y, w, turn, flip, dark):
        d, a = shape(src, w=w, turn=turn, dark=dark, gain=1.7, flip=flip)
        X, Y = round(x * K - a.shape[1] / 2), round(y * K - a.shape[0] / 2)
        x0, y0, x1, y1 = max(0, X), max(0, Y), min(W * K, X + a.shape[1]), min(H * K, Y + a.shape[0])
        if x1 <= x0 or y1 <= y0:
            return
        q, m = d[y0 - Y:y1 - Y, x0 - X:x1 - X], a[y0 - Y:y1 - Y, x0 - X:x1 - X]
        shade = blur(np.pad(m, 8), 7)[8:-8, 8:-8]  # 앞의 것이 뒤에 드리우는 그늘
        keep = body[y0:y1, x0:x1]
        dens[y0:y1, x0:x1] = np.where(m > .02, dens[y0:y1, x0:x1] * (1 - m) + q * m, np.maximum(dens[y0:y1, x0:x1], shade * keep))
        body[y0:y1, x0:x1] = 1 - (1 - keep) * (1 - m)

    x = np.arange(W * K) / K
    y = np.arange(H * K)[:, None] / K
    fill = smooth(0, 3, y - (H - top(x)[None, :] * .82))
    body[:] = fill
    dens[:] = .97
    for i, hx in enumerate((112, 168, 226, 282, 322)):  # 등성이 위로 뻗은 손
        put(hand, hx, H - float(top(hx)) - 16 + 6 * (i % 2), 66 + 10 * (i % 3), (-16, 9, -6, 14, -10)[i], i % 2 == 1, .55)
    put(ribs, 252, H - float(top(252)) + 28, 104, 8, False, .5)
    n = 0
    for row in range(7):
        for i in range(9):
            sx = 14 + 42 * i + (21 if row % 2 else 0) + rng.uniform(-6, 6)
            up = float(top(sx)) - 24 - row * 33 + rng.uniform(-5, 5)
            if up < -14 or sx > W + 12:
                continue
            src = horn if (n % 11 == 5) else skull
            put(src, sx, H - up, (62 if src is horn else 43) + rng.uniform(-3, 6), rng.uniform(-34, 34), rng.random() < .5, .42)
            n += 1
    body = ragged(rng, body, 1.1)
    return {'hill': ((np.clip(dens, 0, 1), body), (0, 1), 'y', 'hug'), 'dust': dust()}


def mate(file, at, tall, seed):
    """검은 그림자가 된 동료 하나. 게임 속 편대 동료의 모습 그대로이고, 달려온 길 뒤로 제 그림자가 마른 붓처럼 번져 끌린다(옅은 꼬리는 맞지 않는다)"""
    im = Image.open(os.path.join(ROOT, 'media/arcade-v43-party', file)).convert('RGBA')
    im = im.crop((im.width * at // 4, 0, im.width * (at + 1) // 4, im.height))
    px = np.asarray(im, np.float32)
    d, m = shape(trim(1 - px[..., :3].mean(2) / 255, px[..., 3] / 255), h=tall, dark=.72, gain=1.6)
    H, wide = m.shape
    side, tail = 10 * K, 118 * K
    rng = np.random.default_rng(seed)
    body = np.zeros((H + tail, wide + side * 2), np.float32)
    body[tail:, side:side + wide] = m
    keep = .5 ** (1 / (K * (16 + 44 * noise(rng, body.shape[1], 1, 5, 1)[0] ** 1.4)))  # 붓털마다 다른 길이로 옅어진다
    drag, now = np.zeros_like(body), np.zeros(body.shape[1], np.float32)
    for y in range(body.shape[0] - 1, -1, -1):
        now = np.maximum(body[y], now * keep)
        drag[y] = now
    thick = blur(np.repeat((m > .4).sum(0)[None].astype(np.float32), 9, 0), 7 * K)[4]  # 창끝처럼 얇은 데서는 끌리지 않고, 몸통과 옷자락에서만 끌린다
    u = np.linspace(0, 1, wide)
    thick = np.pad(smooth(.3, .9, thick / thick.max()) * smooth(.03, .34, u) * smooth(.97, .66, u), side)  # 양옆은 마른 붓처럼 풀린다
    drag = blur(drag * thick * (.55 + .45 * noise(rng, body.shape[1], body.shape[0], 2.4, 60)), 1.1) * smooth(0, 26 * K, np.arange(body.shape[0], dtype=np.float32))[:, None]
    D = np.full_like(body, .82)
    D[tail:, side:side + wide] = np.where(m > .4, d, .82)
    return D, np.maximum(ragged(rng, body, .8), .47 * drag)


def mates():
    return {'mate': (mate('ink-captainAttackSheet.webp', 2, 130, 58), (.5, 1), 'y'), 'mate2': (mate('ink-captainSheet.webp', 1, 138, 59), (.5, 1), 'y'),
            'mate3': (mate('ink-captainAttackSheet.webp', 1, 134, 60), (.5, 1), 'y'), 'dust': dust(170)}


def feather(w, h, seed):
    """깃펜 한 자루. 끝(촉)이 왼쪽 아래, 깃이 오른쪽 위"""
    s = Sheet(w * K, h * K)
    rng = np.random.default_rng(seed)
    spine = lambda t: np.array([14 + (w - 26) * t, h - 12 - (h - 26) * (t ** 1.18)])
    for side in (-1, 1):
        for i in range(46):
            t = .27 + .71 * i / 45
            p = spine(t)
            q = spine(min(1.02, t + .03)) - p
            q /= np.hypot(*q)
            n = np.array([-q[1], q[0]]) * side
            long = (11 + 25 * np.sin(np.pi * min(1, (t - .22) / .8) ** .8)) * (1 if side < 0 else .8) * rng.uniform(.82, 1.08)
            end = p + (n * .72 + q * .95) * long
            if i % 13 == 7:
                end = p + (n * .5 + q * .9) * long * .55
            s.stroke(rng, p * K, end * K, lambda v: (7.5 * (1 - v) ** .55 + 1.4) * K / 2 * 1.35, bow=3 * side, dry=(-.3, .15), tail=8)
    pts = [spine(t) * K for t in np.linspace(0, 1, 12)]
    s.ribbon(rng, pts, lambda t: (4.6 - 2.6 * t) * K, (-.4, -.2), 2)
    return np.clip(.5 + .5 * s.t, 0, 1), np.clip(s.a * 1.15, 0, 1)


def quills():
    line = ribbon(300, 44, [([(298, 21), (210, 24), (120, 20), (4, 23)], lambda t: 31 * min(1, .55 + t * 6) * min(1, (1.02 - t) / .07) ** .5, (-.12, .3), 60)], 62)
    return {'quill': (feather(226, 140, 62), (14 / 226, 128 / 140), 'x'), 'line': (line, (1, .5), 'x')}


def embers():
    d, a = shape(frame('r1674/pillar-out.webp'), h=286, dark=.55, gain=1.6)
    rng = np.random.default_rng(65)
    glow = noise(rng, d.shape[1], d.shape[0], 16, 26)
    d = np.clip(d - .34 * smooth(.62, .8, glow) * smooth(.2, .9, np.linspace(1, 0, d.shape[0])[:, None]), .3, 1)  # 덜 꺼진 불씨가 밴 결
    return {'pillar': ((d, a), (.5, .985), 'y'), 'dust': dust()}


def bend(v):
    """채찍의 휜 정도(논리 px). 영웅이 서는 거리(v 0.8)에서 0 이라 겨눈 자리를 지난다. src/arcade-phase2-early-v43.js 의 조준이 이 모양을 믿는다"""
    return 27 * np.sin(np.pi * v / .8)


def whips():
    pts, aim = [(4., 58.)], 0.
    for v in np.linspace(0, 1, 84)[1:]:
        lean = np.arctan2(bend(v) - bend(v - .012), .012 * 640) if v < .9 else aim - .235  # 끝은 낚싯바늘처럼 말린다
        aim = lean
        pts.append((pts[-1][0] + 640 / 83 * np.cos(aim), pts[-1][1] + 640 / 83 * np.sin(aim)))
    fat = lambda v: max(1.4, (8 + 20 * (1 - v) ** .8) * min(1, (v + .003) / .085) ** .62 * min(1, (1.0 - v) / .2) ** .8)  # 손잡이 쪽이 굵고 끝은 가늘다. 손에서 나오는 자리도 붓끝처럼 모인다
    lash = ribbon(642, 112, [(pts, fat, (-.14, .3), 60)], 67)
    return {'lash': (lash, (4 / 642, .518), 'x')}


def fires():
    """검은 불기둥: 불꽃 원화를 길게 늘이고 줄마다 옆으로 흔들어 높이 치솟는 한 덩이로. 밑동에는 제 크기의 불꽃이 겹쳐 땅을 문다"""
    src, out = master('nature', 1, 3), {}
    for name, seed, parts in (('fire', 74, ((112, 2.95, False, 0, 9, 0), (86, 1.7, True, -17, 5, 2), (80, 1.25, False, 19, 4, 4))), ('fire2', 75, ((112, 2.7, True, 0, 10, 3), (88, 1.95, False, 15, 6, 1), (76, 1.2, True, -20, 4, 5)))):
        W, H = 140, 420
        dens, body = np.zeros((H * K, W * K), np.float32), np.zeros((H * K, W * K), np.float32)
        for w, tall, flip, dx, amp, beat in parts:
            d, a = shape(src, w=w, dark=.6, gain=1.5, flip=flip, stretch=(1, tall))
            h = a.shape[0]
            up = np.linspace(1, 0, h)
            off = np.round((amp * np.sin(up * h / K / 27 + beat) + .5 * amp * np.sin(up * h / K / 11 + beat * 2.3)) * smooth(0, .22, up) * K).astype(int)
            x0, y0 = round((W / 2 + dx) * K - a.shape[1] / 2), H * K - h
            for j in range(h):
                x = x0 + off[j]
                c0, c1 = max(0, x), min(W * K, x + a.shape[1])
                q, m, y = d[j, c0 - x:c1 - x], a[j, c0 - x:c1 - x], y0 + j
                if 0 <= y < H * K:
                    dens[y, c0:c1] = dens[y, c0:c1] * (1 - m) + q * m
                    body[y, c0:c1] = np.maximum(body[y, c0:c1], m)
        body = smooth(.3, .62, blur(body, .8))
        core = smooth(1, .7, np.abs(np.arange(W * K) / K - W / 2)[None] / 30.) * smooth(120, 60, H - np.arange(H * K)[:, None] / K)  # 밑동의 빈틈은 먹으로 메운다
        dens = np.where(core > body, .8, dens)
        out[name] = ((np.clip(dens, 0, 1), np.maximum(body, core)), (.5, 1), 'y', 'hug')
    return out


def phantoms():
    d, a = frame('r1337/mobs/scream-r52.webp', (504, 412), 2, .3)
    d = 1 - d  # 흰 옷의 유령을 뒤집어 검은 그림자로: 옷은 먹, 눈과 주름은 빛
    lum = shape((d, a), w=236, dark=.42, gain=2.2)
    return {'ghost': (lum, (.56, .42), 'x')}


def pulses():
    """심전도: 박동과 박동 사이는 가는 붓이 끌리고, 박동에서는 붓을 눌러 세 번 꺾는다. 꺾인 골에는 먹이 고여 흘러내린다"""
    out = {}
    for name, seed, beats in (('pulse', 92, (70, 186, 300)), ('pulse2', 93, (118, 252))):
        s, rng = Sheet(380 * K, 128 * K), np.random.default_rng(seed)
        put = lambda i, pts, width, dry, tail: s.ribbon(np.random.default_rng(seed * 41 + i), [(x * K, y * K) for x, y in pts], lambda v: max(1.3, width(v)) * K, dry, tail)
        swell = lambda lo, hi, at=.5: lambda v: lo + (hi - lo) * np.sin(np.pi * min(1, max(0, v)) ** (np.log(.5) / np.log(at))) ** 1.25
        last, n = -6, 0
        rest = lambda x, j: 62 + 2.4 * np.sin(x * .061 + seed) + 1.3 * np.sin(x * .19 + j)
        peaks = [(7 + 6 * rng.uniform(), 116 - 8 * rng.uniform()) for _ in beats]
        for j, b in enumerate(beats + (420,)):  # 온 줄을 꿰는 심: 붓이 한 번도 떨어지지 않은 한 획이라 테와 예고도 한 번만 둘린다
            q = [(x, rest(x, j)) for x in np.linspace(last - 9, min(b - 36, 386), 10)]
            if j < len(beats):
                up, low = peaks[j]
                q += [(b - 30, 57), (b - 24, 51), (b - 19, 58), (b - 15, 71), (b - 11, 52), (b - 5, 28), (b, up), (b + 6, 38), (b + 13, 76), (b + 19, low), (b + 24, 88), (b + 29, 62), (b + 33, 53), (b + 38, 58), (b + 47, rest(b + 47, j + 1))]
            put(200 + j, q, lambda v: 3.9, (-.5, -.4), 2)
            last = b + 47
        last = -6
        for j, b in enumerate(beats + (420,)):  # 잇는 줄: 살짝 처지고 떨린다
            q = [(x, rest(x, j)) for x in np.linspace(last, min(b - 31, 386), 12)]
            put(n, q, lambda v: 6.4 + 2.2 * np.sin(v * 9 + j), (-.05, .42), 26)
            n += 1
            last = b + 38
        for j, b in enumerate(beats):
            up, low = peaks[j]
            put(n, [(b - 36, 63), (b - 30, 57), (b - 24, 51), (b - 19, 58), (b - 15, 71)], swell(5, 9, .5), (-.2, .25), 12)
            put(n + 1, [(b - 16, 72), (b - 11, 52), (b - 5, 28), (b, up)], swell(5, 12.5, .4), (-.2, .4), 18)
            put(n + 2, [(b - 1, up + 1), (b + 6, 38), (b + 13, 76), (b + 19, low)], swell(3.5, 14.5, .55), (-.25, .3), 20)
            put(n + 3, [(b + 18, low - 1), (b + 24, 88), (b + 29, 62), (b + 33, 53), (b + 38, 58), (b + 44, 62)], swell(3.5, 9.5, .35), (-.1, .45), 14)
            put(n + 4, [(b + 18, low - 8), (b + 18.8, low + 1), (b + 18.2, low + 11)], lambda v: 4.4 * (1 - v) + 1.2, (-.4, -.2), 2)  # 골에 고인 먹이 한 줄기
            n += 5
        out[name] = ((np.clip(.56 + .44 * s.t, 0, 1), np.clip(s.a * 1.12, 0, 1)), (8 / 380, 62 / 128), 'x', 'ink')
    return out


# 읽을 수 없는 흘림 글씨 셋. 글자처럼 짜였지만 어느 글자도 아니다: (점들, 굵기)…
SCRAWL = (
    ([(29, 2), (37, 9)], 8), ([(7, 21), (26, 17), (55, 12)], 7), ([(31, 13), (27, 34), (17, 50), (5, 62)], 7.5), ([(20, 33), (47, 27), (43, 43), (24, 48)], 6),
    ([(13, 60), (34, 53), (57, 50)], 7), ([(33, 52), (38, 64), (50, 74), (61, 79)], 8.5), ([(23, 62), (18, 76), (30, 82), (38, 73)], 5.5)), (
    ([(13, 6), (18, 14)], 8), ([(23, 14), (42, 9), (58, 11)], 6.5), ([(42, 3), (38, 26), (40, 45), (30, 60)], 7.5), ([(6, 27), (20, 23), (16, 40), (7, 52)], 7),
    ([(24, 30), (50, 25), (52, 38)], 6), ([(10, 58), (33, 49), (60, 46)], 7.5), ([(20, 58), (30, 72), (52, 80)], 8), ([(48, 57), (40, 68), (12, 80)], 6)), (
    ([(9, 9), (30, 5), (52, 8)], 7), ([(19, 7), (15, 27), (8, 38)], 6.5), ([(33, 6), (34, 22), (28, 37)], 7), ([(49, 9), (45, 24), (58, 33)], 6.5),
    ([(5, 45), (30, 39), (59, 41)], 8), ([(32, 40), (31, 60), (34, 81), (24, 76)], 8), ([(13, 54), (22, 60), (10, 73)], 6), ([(46, 51), (52, 60), (44, 70), (60, 77)], 6.5))


def scrawl(strokes, seed):
    return ribbon(66, 86, [(pts, lambda t, f=fat: f * min(1, .55 + t * 4) * min(1, (1.04 - t) / .24) ** .6, (-.2, .32), 9) for pts, fat in strokes], seed)


def writing():
    """붉은 글씨와, 거기서 흘러내려 끝에 방울이 맺힌 먹 줄기"""
    out = {'word%d' % i: (scrawl(v, 941 + i), (.5, .5), 'y') for i, v in enumerate(SCRAWL)}
    for i, (w, h) in enumerate(((56, 560), (56, 470))):
        W, H = w * K, h * K
        rng = np.random.default_rng(945 + i)
        y, x = np.mgrid[0:H, 0:W].astype(np.float32) / K
        line = y[:, 0]
        path = w / 2 + 11 * (noise(rng, 1, H, 1, 150)[:, 0] - .5) * smooth(10, 90, line) + 3 * (noise(rng, 1, H, 1, 34)[:, 0] - .5)
        neck = smooth(-2, 34, line) ** .8  # 글자의 획에서 실처럼 흘러나와 굵어진다
        fat = (4.8 + 2.6 * noise(rng, 1, H, 1, 46)[:, 0]) * (.14 + .86 * neck)
        for at, big in ((h * (.27 + .06 * i), 3.4), (h * (.52 - .05 * i), 2.6), (h * .74, 3.8)):  # 흐르다 고인 자리
            fat += big * np.exp(-((line - at) / np.where(line < at, 17, 8)) ** 2)
        # 큰 줄기 하나와, 글자에서 따로 흘러 도중에 멎은 가는 줄기 둘: (가운데, 반폭, 끝, 방울 반지름)
        runs = [(path, fat, h - 1, 13.5 - i)]
        for off, share, thin, bead in ((-12.5, .34 + .1 * i, 1.9, 4.2), (12, .2 + .05 * i, 1.5, 3.6)):
            runs.append((path + off * smooth(0, 46, line) + 4 * (noise(rng, 1, H, 1, 70)[:, 0] - .5), thin * (.3 + .7 * neck), h * share, bead))
        a, near = np.zeros((H, W), np.float32), np.zeros((H, W), np.float32)
        for mid, half, end, R in runs:
            core = end - R
            neck = (R * .96) * np.exp(-((line - core) / (R * 1.7)) ** 2)  # 방울 위로 잘록하게 이어지는 목
            round_ = np.sqrt(np.clip(R * R - (line - core) ** 2, 0, None))
            wide = np.where(line > core, round_, np.maximum(half, neck)) * (line <= end)
            u = (x - mid[:, None]) / np.maximum(.6, wide[:, None])
            on = smooth(.8, -.8, np.abs(x - mid[:, None]) - wide[:, None]) * (wide[:, None] > 0)
            near = np.where(on > a, smooth(.34, .1, np.abs(u + .4)), near)
            a = np.maximum(a, on)
        d = np.clip(.98 - .42 * near * (noise(rng, W, H, 2.4, 44) > .42), .4, 1)  # 젖은 먹의 왼쪽에 드문드문 비친 빛
        bead = (9.6 + 2.4 * noise(rng, 1, H, 1, 26)[:, 0]) * smooth(-8, 24, line) ** .5  # 끝에 맺힌 방울이 지나갈 폭: 줄기보다 넓다
        core = h - 14
        bead *= np.sqrt(np.clip(1 - np.clip((line - core) / 12, 0, 1) ** 2, 0, 1))  # 끝은 방울처럼 둥글다
        out['drip%d' % i] = ((d, ragged(rng, a, .5)), (.5, 0), 'y', None, (smooth(.8, -.8, np.abs(x - path[:, None]) - bead[:, None]) * (line < h - 2)[:, None], 0, 0))
    return out


def over(under, top):
    """두 그림을 가운데 맞춰 겹친다"""
    h, w = max(under[1].shape[0], top[1].shape[0]), max(under[1].shape[1], top[1].shape[1])
    d, a = np.zeros((h, w), np.float32), np.zeros((h, w), np.float32)
    for q, m in (under, top):
        y, x = (h - m.shape[0]) // 2, (w - m.shape[1]) // 2
        box = np.s_[y:y + m.shape[0], x:x + m.shape[1]]
        d[box], a[box] = d[box] * (1 - m) + q * m, np.maximum(a[box], m)
    return d, a


def vials():
    d, a = shape(frame('r1640/vial.webp', (288, 288), 8, .75), h=112, dark=.4, gain=1.5)
    pool = shape(master('time', 1, 2), w=146, dark=.72, gain=1)
    burst = over(shape(master('time', 1, 2), w=150, dark=.72, gain=1), shape(master('time', 2, 2), w=182, dark=.34, gain=1.6))  # 먹 웅덩이 위로 튀는 유리 조각
    return {'vial': ((d, a), (.5, .6), 'y'), 'burst': (burst, (.5, .5), 'x', 'blob'), 'pool': (pool, (.5, .5), 'x')}


def syringes():
    d, a = shape(master('things', 2, 1), h=330, dark=.46, gain=1.8)
    d, a = d[::-1], a[::-1]  # 바늘이 아래로
    W = 40 * K
    long = 96 * K  # 바늘을 길게 잇는다
    h, w = a.shape
    y = np.arange(long)[:, None] / long
    x = (np.arange(w)[None, :] - w * .5)
    half = (3.4 - 2.2 * y) * K
    needle = smooth(.9, -.9, np.abs(x) - half)
    A = np.concatenate([a, np.zeros((long - 34 * K, w), np.float32)])
    D = np.concatenate([d, np.zeros((long - 34 * K, w), np.float32)])
    at = A.shape[0] - long
    A[at:] = np.maximum(A[at:], needle)
    D[at:] = np.where(needle > .3, .9 - .25 * smooth(-1.4 * K, -.2 * K, x) * smooth(1.2 * K, 0, x), D[at:])
    return {'needle': ((D, A), (.5, 1), 'y')}


# 이름: (구간 번호, src/arcade-phase2-early-v43.js 의 theme, 만드는 함수)
ATTACKS = {
    'stage2-spider-legs': (18, 'violet-eight-leg-silk', spider),
    'stage4-falling-towers': (44, 'castle-falling-towers', towers),
    'stage4-ash-avalanche': (47, 'castle-black-ash', ash),
    'stage4-lashing-chains': (49, 'castle-broken-seal-chains', chains),
    'stage5-rising-graves': (53, 'grave-rising-stones', graves),
    'stage5-corpse-hill': (56, 'grave-corpse-hill', hill),
    'stage5-shadow-comrades': (58, 'grave-comrade-delayed-echo', mates),
    'stage6-giant-quills': (62, 'pillar-messenger-scorched-quills', quills),
    'stage6-ember-pillars': (65, 'pillar-gate-toppling-pillars', embers),
    'stage6-whip-lashes': (67, 'pillar-gate-whip-gouges', whips),
    'stage7-black-fire': (74, 'fall-mage-black-fire', fires),
    'stage8-phantom-rush': (89, 'ward-scream-phantom', phantoms),
    'stage8-heart-lines': (92, 'ward-mask-thin-impulse', pulses),
    'stage8-bleeding-letters': (94, 'ward-mask-bleeding-letters', writing),
    'stage9-bursting-vials': (100, 'injection-bursting-vials', vials),
    'stage9-closing-needles': (103, 'injection-closing-needles', syringes),
}


STROKES = ('line', 'lash', 'pulse', 'pulse2')  # 길이를 따라 자라는 획


def pack(cells):
    """높은 것부터 선반에 꽂는다. cells = [(이름, 겹, 그림)…]"""
    order = sorted(cells, key=lambda c: -c[2].height)
    width = min(2048, max(max(c[2].width for c in cells) + 4, int((sum(c[2].width * c[2].height for c in cells) * 1.12) ** .5)))
    x = y = tall = 0
    at = []
    for name, layer, im in order:
        if x + im.width + 2 > width:
            x, y, tall = 0, y + tall, 0
        at.append((name, layer, im, x, y))
        x += im.width + 2
        tall = max(tall, im.height + 2)
    sheet = Image.new('RGBA', (width, y + tall))
    table = {}
    for name, layer, im, px, py in at:
        sheet.paste(im, (px, py))
        table.setdefault(name, {})[layer] = [px, py, im.width, im.height]
    return sheet, table


def bake(name):
    seg, theme, make = ATTACKS[name]
    cells, more = [], {}
    for part, (art, (px, py), along, *red_as) in make().items():
        if isinstance(art, Image.Image):  # 맞지 않는 장식: 다 그려진 그림 한 겹
            w, h = art.size
            made = [('rim', ImageOps.expand(art, PAD * K))]
        else:
            h, w = art[1].shape
            made = zip(('ink', 'rim', 'red'), layers(*art, along, *red_as))
        gap = room(*(red_as[:1] or [None]))
        cells += [(part, layer, im) for layer, im in made]
        if part in STROKES:
            a, step = art[1] if along == 'x' else art[1].T, 8 * K  # 가운데 줄: 붓결을 따라가며 잰다
            col = np.concatenate([np.zeros((a.shape[0], gap * K), np.float32), a, np.zeros((a.shape[0], gap * K), np.float32)], 1)
            y, mids = np.arange(a.shape[0], dtype=np.float32), []
            for x in range(0, col.shape[1] + step, step):
                band = col[:, max(0, x - step // 2):x + step // 2].sum(1) if x - step // 2 < col.shape[1] else np.zeros(a.shape[0])
                mids.append(float((band * y).sum() / band.sum()) if band.sum() > 2 else None)
            known = [i for i, v in enumerate(mids) if v is not None]
            mids = np.interp(range(len(mids)), known, [mids[i] for i in known])
            more_mid = {'mid': [round(float(v) / K - (py * h if along == 'x' else px * w) / K, 1) for v in mids]}
        else:
            more_mid = {}
        more[part] = {**more_mid, 'pivot': [round(px * w / K + gap, 2), round(py * h / K + gap, 2)], 'axis': along}
    sheet, table = pack(cells)
    out = os.path.join(ROOT, 'media', FOLDER)
    os.makedirs(out, exist_ok=True)
    file = os.path.join(out, name + '.webp')
    sheet.save(file, quality=80, alpha_quality=88, method=6)
    data = open(file, 'rb').read()
    sha = hashlib.sha256(data).hexdigest()
    entry = {'style': 'pieces', 'theme': theme, 'artId': name, 'path': 'media/%s/%s.webp' % (FOLDER, name), 'sha256': sha, 'url': 'media/%s/%s.webp?v=%s' % (FOLDER, name, sha[:12]),
             'width': sheet.width, 'height': sheet.height, 'scale': K, 'pieces': {k: {**table[k], **more[k]} for k in more}}
    print('%-26s seg %-3d %4dx%-4d %3d KB  %s' % (name, seg, sheet.width, sheet.height, len(data) // 1024, ' '.join('%s %dx%d' % (k, *(n // K for n in v.get('ink', v['rim'])[2:])) for k, v in table.items())))
    return seg, entry, sheet


def write_js(entries, path):
    """그림 자리 표. 다시 구운 것만 바꿔 넣고 나머지는 그대로 둔다"""
    head, tail = '(function(root,art){\n  if(typeof module==="object"&&module.exports)module.exports=art;else root.%s=art;\n})(typeof globalThis==="undefined"?this:globalThis,Object.freeze({\n' % EXPORT, '\n}));\n'
    table = {}
    if os.path.exists(path):
        table = json.loads('{' + open(path, encoding='utf8').read()[len(head):-len(tail)] + '}')
    table.update({e['theme']: e for e in entries})
    order = [t for _, t, _ in ATTACKS.values()]
    lines = ['  %s: %s' % (json.dumps(t), json.dumps(table[t], ensure_ascii=False, separators=(',', ':'))) for t in order if t in table]
    open(path, 'w', encoding='utf8').write(head + ',\n'.join(lines) + tail)


def main(argv):
    global M0, KEEP, MASTER
    opt = {}
    for key in ('--only', '--preview', '--js'):
        if key in argv:
            i = argv.index(key)
            opt[key] = argv[i + 1]
            del argv[i:i + 2]
    M0, KEEP, MASTER = argv[:3]
    names = opt['--only'].split(',') if '--only' in opt else list(ATTACKS)
    made = [bake(n) for n in names]
    if '--js' in opt:
        write_js([e for _, e, _ in made], opt['--js'])
    if '--preview' in opt:
        k, gap = .5, 8
        ims = [Image.alpha_composite(Image.new('RGBA', s.size, (214, 204, 182, 255)), s).convert('RGB').resize((round(s.width * k), round(s.height * k)), Image.LANCZOS) for _, _, s in made]
        rows, row, x = [], [], 0
        for im in ims:
            if x + im.width > 2400 and row:
                rows.append(row)
                row, x = [], 0
            row.append(im)
            x += im.width + gap
        rows.append(row)
        board = Image.new('RGB', (max(sum(i.width + gap for i in r) for r in rows), sum(max(i.height for i in r) + gap for r in rows)), (90, 84, 74))
        y = 0
        for r in rows:
            x = 0
            for im in r:
                board.paste(im, (x, y))
                x += im.width + gap
            y += max(i.height for i in r) + gap
        board.save(opt['--preview'], quality=88)


if __name__ == '__main__':
    main(sys.argv[1:])
