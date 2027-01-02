#!/usr/bin/env python3
"""떨어지는 블록과 쌓인 돌의 겉면(media/arcade-v43-ink/stone.webp)을 판화로 새긴다(2027-01-03).

build-stone-v43.py 가 만든 겉면은 비석 사진의 결을 이어 붙인 것이라 먹판화 보스·잡몹 옆에서 사진으로 보였다(1-2 28차 심사 미술).
사진을 쓰지 않는다: 정으로 쪼은 면마다 칼이 지나간 방향을 하나씩 주고, 그 방향으로 굵기가 다른 칼자국을 낸 뒤 면의 밝기에 따라 먹과 종이를 가른다.
면과 면 사이에는 먹선이 서고 왼쪽 위를 보는 면이 밝다. 컴퓨터 안에서만 돈다(numpy·scipy·PIL, 비용 없음).

  PYTHONDONTWRITEBYTECODE=1 python3 tools/engrave-stone-v43.py [--out 파일] [--preview out.jpg]
"""
import argparse, math, os
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G, map_coordinates as at

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'media', 'arcade-v43-ink', 'stone.webp')
N, SEED = 512, 103
INK = np.array([[0x12, 0x0f, 0x0e], [0x27, 0x22, 0x1f], [0x4a, 0x43, 0x3b], [0x86, 0x7a, 0x6a], [0xcb, 0xbd, 0xa3]], np.float32)
AT = np.array([0, .25, .5, .75, 1], np.float32)


def soft(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def wave(rng, s):  # 이어지는 얼룩(평균 0, 퍼짐 1)
    v = G(rng.standard_normal((N, N)), s, mode='wrap')
    return (v - v.mean()) / v.std()


def facets(rng, count):
    """점마다 한 면. 이웃 면과의 거리 차로 모서리를 찾는다. 반환: 밝기, 칼 방향, 모서리까지의 거리"""
    y, x = np.mgrid[0:N, 0:N].astype(np.float32)
    x, y = x + 7 * wave(rng, 16), y + 7 * wave(rng, 16)
    near = np.full((2, N, N), 1e9, np.float32)
    tone, turn = np.zeros((N, N), np.float32), np.zeros((N, N), np.float32)
    for _ in range(count):
        px, py = rng.uniform(0, N, 2)
        a, tilt = rng.uniform(0, 2 * math.pi), rng.uniform(.35, 1)
        light, cut = .47 + .27 * tilt * math.cos(a + math.pi * .75), a + math.pi / 2 + rng.normal(0, .3)  # 빛은 왼쪽 위에서
        dx, dy = (x - px + N / 2) % N - N / 2, (y - py + N / 2) % N - N / 2
        d = np.sqrt(dx * dx + dy * dy * 1.25)
        first = d < near[0]
        near[1] = np.where(first, near[0], np.minimum(near[1], d))
        near[0] = np.where(first, d, near[0])
        tone, turn = np.where(first, light, tone), np.where(first, cut, turn)
    return tone, turn, near[1] - near[0]


def strokes(rng, turn, grain, reach):
    """칼자국: 잡티를 면의 방향으로 끌어 줄로 만든다. 0~1 로 고르게 편다."""
    n = G(rng.random((N, N)), grain, mode='wrap')
    yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
    vx, vy, acc, k = np.cos(turn), np.sin(turn), n.copy(), 1
    for s in (1, -1):
        for i in range(1, reach):
            acc += at(n, [yy + vy * s * i * 1.3, xx + vx * s * i * 1.3], order=1, mode='wrap')
            k += 1
    flat = np.argsort(np.argsort((acc / k).ravel())).reshape(N, N)
    return flat.astype(np.float32) / flat.size


def crack(dark, rng, x, y, a, length, wide):
    turn = 0
    yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
    for i in range(length):
        if i % 11 == 0:
            turn = rng.normal(0, .6)
        w = wide * (1 - .85 * i / length) * min(1, .3 + i / 6) * rng.uniform(.7, 1.3)
        x, y = x + 1.3 * math.cos(a + turn), y + 1.3 * math.sin(a + turn)
        x0, y0, x1, y1 = max(0, int(x) - 7), max(0, int(y) - 7), min(N, int(x) + 8), min(N, int(y) + 8)
        if x1 - x0 < 3 or y1 - y0 < 3:
            break
        spot = 1 - soft(w - .8, w + .8, np.hypot(yy[y0:y1, x0:x1] - y, xx[y0:y1, x0:x1] - x))
        dark[y0:y1, x0:x1] = np.maximum(dark[y0:y1, x0:x1], spot)
        if wide > 2 and rng.random() < .05:
            crack(dark, rng, x, y, a + rng.choice([-1, 1]) * rng.uniform(.6, 1.1), length // 2, wide * .6)


def build():
    rng = np.random.default_rng(SEED)
    tone, turn, edge = facets(rng, 64)
    turn = turn + .22 * wave(rng, 26)
    fine, broad = strokes(rng, turn, 1.0, 17), strokes(rng, turn, 2.0, 30)
    line = .55 * fine + .45 * broad
    shade = np.clip(tone + .07 * wave(rng, 40), 0, 1)
    cut = soft(-.16, .16, line - (1 - shade))  # 면이 밝을수록 칼자국이 넓게 떠서 종이가 드러난다
    v = .14 + .15 * shade + cut * (.27 + .24 * shade)
    rim = 1 - soft(1.2, 4.2, edge + 1.6 * (broad - .5) * 2)  # 면 사이의 먹선: 끊겼다 이어진다
    lip = np.clip(np.roll(rim, (3, 3), (0, 1)) - rim, 0, 1)
    v = v + .2 * lip * shade
    dark = np.zeros((N, N), np.float32)
    for _ in range(7):
        crack(dark, rng, *rng.uniform(30, N - 30, 2), rng.uniform(0, 6.28), int(rng.uniform(44, 100)), rng.uniform(2, 3.2))
    v = np.clip(v, 0, 1) * (1 - .8 * rim) * (1 - .95 * dark)
    rgb = np.stack([np.interp(v, AT, INK[:, c]) for c in range(3)], -1)
    return Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('--out', default=OUT)
    p.add_argument('--preview')
    a = p.parse_args()
    im = build()
    im.save(a.out, quality=86, method=6)
    print(os.path.getsize(a.out), 'bytes', 'mean', round(float(np.asarray(im).mean()), 1))
    if a.preview:
        im.save(a.preview, quality=90)
