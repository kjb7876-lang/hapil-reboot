#!/usr/bin/env python3
"""보스 발치 구름(media/arcade-v43-ink/foot-mist.webp, 12칸 고리)을 만든다.

예전 구름은 드라이브 독안개(fx-poison-mist)를 먹빛으로 바꾼 것이라 유리알 같은 물방울과 광택이 남아,
수묵 보스 밑에 3D 안개가 깔린 듯했다(1-2 24차 심사 미술·VFX). 이제 게임이 이미 쓰는 먹구름 붓 그림
(fx-kit.webp 의 smoke 칸) 여러 덩이를 겹쳐 짓는다. 덩이마다 밝은 바탕을 깔아 몸이 비치지 않게 하고,
칸마다 물결처럼 일그러뜨려 피어오르게 한다. 새로 그린 그림은 없다.

    python3 tools/build-foot-mist-v43.py
"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage as nd

KIT, CELL = 'media/arcade-v43-ink/fx-kit.webp', (510, 364, 728, 564)
OUT = 'media/arcade-v43-ink/foot-mist.webp'
W, H, N = 288, 220, 12
# 가운데 x, 바닥에서의 높이, 크기, 뒤집기, 기울기(도), 위상 — 뒤에서 앞으로
PUFFS = [(.54, .4, .6, 1, -14, .1), (.3, .3, .58, -1, 10, .45), (.76, .28, .52, 1, 4, .8),
         (.15, .27, .42, 1, -24, .3), (.87, .29, .38, -1, -20, .62), (.5, .23, .7, -1, 18, .95),
         (.33, .15, .46, 1, 22, .2), (.7, .14, .48, -1, 26, .55)]


def turn(a, flip, deg, size):
    im = Image.fromarray((a * 255).round().astype('uint8'), 'L')
    if flip < 0:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    k = size / max(im.size)
    im = im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS)
    pad = Image.new('L', (int(size * 1.5), int(size * 1.5)))
    pad.paste(im, ((pad.width - im.width) // 2, (pad.height - im.height) // 2))
    return np.asarray(pad.rotate(deg, Image.BICUBIC)).astype(float) / 255


def main():
    kit = np.asarray(Image.open(KIT).convert('RGBA').crop(CELL)).astype(float) / 255
    ink = kit[..., 3] * (1 - kit[..., :3].mean(-1) * .6)
    ink = ink / ink.max()
    ink = np.pad(ink, 30)
    yy, xx = np.mgrid[0:ink.shape[0], 0:ink.shape[1]].astype(float)
    away = np.hypot((xx - 125) / 105, (yy - 150) / 84)     # 오른쪽 위로 뻗은 꼬리는 풀어 뗀다: 여럿이 겹치면 갈고리로 읽힌다
    ink = ink * np.clip((1.16 - away) / .22, 0, 1)
    full = nd.gaussian_filter(nd.grey_closing(ink, footprint=np.hypot(*np.mgrid[-11:12, -11:12]) < 11.5), 2)
    base = np.clip(nd.gaussian_filter(full, 3) * 1.35, 0, 1)  # 덩이의 밝은 바탕(속이 비치지 않게)
    sheet = Image.new('LA', (W * N, H))
    yy, xx = np.mgrid[0:H, 0:W].astype(float)
    for i in range(N):
        t = i / N * 2 * np.pi
        tone, alpha = np.zeros((H, W)), np.zeros((H, W))
        for cx, up, size, flip, deg, ph in PUFFS:
            p = t + ph * 2 * np.pi
            s = size * W * (1 + .07 * np.sin(p))
            a, b = turn(ink, flip, deg, s), turn(base, flip, deg, s)
            oy = H * (.93 - up) + 4 * np.cos(p) - a.shape[0] / 2
            ox = W * cx + 5 * np.sin(p + 1) - a.shape[1] / 2
            wy = yy + 4.5 * np.sin(xx / 19 + p) + 2 * np.sin(yy / 9 - p + xx / 31)
            wx = xx + 4.5 * np.sin(yy / 17 - p + 2) + 2 * np.sin(xx / 11 + p)
            a, b = (nd.map_coordinates(v, [wy - oy, wx - ox], order=1, mode='constant') for v in (a, b))
            light = .98 - .25 * np.clip((yy / H - .45) / .5, 0, 1)   # 아래로 갈수록 그늘
            tone = tone * (1 - b) + light * b
            alpha = alpha + (1 - alpha) * b
            k = a * .92
            tone = tone * (1 - k)
            alpha = alpha + (1 - alpha) * k
        col = np.where(alpha > .01, tone / np.maximum(alpha, .01), 0)
        # 칸 가장자리와 바닥은 풀어 준다: 네모난 끝이나 곧은 밑줄이 서지 않게
        side = np.clip(np.minimum(xx, W - 1 - xx) / 16, 0, 1)
        u = np.abs(xx / W - .5) * 2
        foot = H * (.99 - .34 * u ** 1.6 + .05 * np.sin(xx / 13 + 1) + .035 * np.sin(xx / 29 - t))
        low = np.clip((foot - yy) / (22 + 26 * u), 0, 1)       # 밑은 가운데가 처지고 양옆이 들린다: 고르면 가로 띠로 읽힌다
        alpha = alpha * side * low
        out = np.dstack([np.clip(col, 0, 1) * .66 * 255, np.clip(alpha, 0, 1) * 255]).round().astype('uint8')
        sheet.paste(Image.fromarray(out, 'LA'), (i * W, 0))
    sheet.convert('RGBA').save(OUT, quality=80, method=6, alpha_quality=85)
    print(OUT, sheet.size, os.path.getsize(OUT))


if __name__ == '__main__':
    main()
