#!/usr/bin/env python3
"""합일 v43 · PC 양옆의 먼 산수(1-1 5차 심사)
PC 에서 판 양옆이 맵 그림을 크게 늘여 흐린 것이라, 판보다 밝고 뭉개져 보였다. 옛 산수화 족자처럼 위에서 아래로 봉우리가 겹치고 사이사이 안개가 흐르는 먹 풍경을 계산으로 그린다(외부 그림 없음).
먹만 투명 바탕에 굽고, 종이색은 src/ink-wings-v43.js 가 그 부의 빛으로 깐다. 왼쪽과 오른쪽 두 폭.
    PYTHONDONTWRITEBYTECODE=1 python3 tools/build-side-peaks-v43.py [미리보기.jpg]"""
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'media', 'arcade-v43-ink', 'side-peaks.webp')
W, H, S = 640, 1000, 2


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def lattice(rng, x, y):
    """값 잡음: x, y 는 격자 단위 좌표"""
    g = rng.random((67, 67)).astype(np.float32)
    ix, iy = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = x - ix, y - iy
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    a, b, c, d = (g[(iy + j) % 67, (ix + i) % 67] for j, i in ((0, 0), (0, 1), (1, 0), (1, 1)))
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


def ridge(rng, w, rough):
    """봉우리 줄: 뾰족한 산마루가 되게 접은 잡음을 겹친다. 0~1"""
    x = np.arange(w, dtype=np.float32)
    out, amp, f, total = np.zeros(w, np.float32), 1., 1. / (w * .34), 0
    for _ in range(7):
        n = lattice(rng, x * f + rng.random() * 40, np.full(w, rng.random() * 60, np.float32))
        out += amp * (1 - np.abs(2 * n - 1)) ** 1.35
        total += amp
        amp *= rough
        f *= 2.1
    return out / total


def scroll(seed):
    rng = np.random.default_rng(seed)
    w, h = W * S, H * S
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    ink = np.zeros((h, w), np.float32)
    n = 7
    for i in range(n):
        t = i / (n - 1)
        top = h * (.13 + .74 * t + .03 * (rng.random() - .5))
        tall = h * (.15 + .05 * rng.random()) * (1.1 - .25 * t)
        line = top - tall * (ridge(rng, w, .5) - .35) * 1.6 - h * .05 * np.sin(np.arange(w) / w * np.pi * (1 + rng.random()) + rng.random() * 6)
        d = yy - line[None]
        body = smooth(-1.5, 1.5, d)
        # 안개: 산은 마루에서 가장 짙고 아래로 갈수록 걷힌다. 걷히는 자리가 들쭉날쭉하다
        fall = h * (.07 + .035 * t) * (.55 + .9 * lattice(rng, xx / (w * .3), yy / (h * .11)))
        fade = np.exp(-np.clip(d, 0, None) / fall)
        slope = np.gradient(line)
        lean = np.clip(slope, -2.2, 2.2)[None] * .55
        u = (xx - d * lean) / (S * 5.5)  # 준: 마루에서 비탈을 따라 흘러내리는 붓 자국
        v = d / (S * 46)
        cut = lattice(rng, u, v) * .6 + lattice(rng, u * 2.3 + 9, v * 1.7 + 4) * .4
        stroke = smooth(.5, .78, cut) * smooth(0, S * 5, d)
        edge = np.exp(-(np.clip(d, 0, None) / (S * (1.2 + 1.5 * lattice(rng, xx / (S * 40), np.zeros_like(xx) + i)))) ** 2)
        dark = .2 + .5 * t
        layer = fade * (dark * (.26 + .5 * stroke) + .1 * lattice(rng, xx / (S * 70), yy / (S * 50))) + edge * dark * .62 * (.35 + .65 * fade)
        ink = ink * (1 - body * smooth(0, .35, fade + .32)) + layer * body
        if t > .3:  # 마루에 선 먼 솔: 짧은 붓 점이 몇 그루씩 모인다
            for _ in range(int(5 + 9 * t)):
                c0 = rng.integers(20 * S, w - 20 * S)
                for _ in range(int(rng.integers(2, 6))):
                    cx = int(np.clip(c0 + rng.normal() * 11 * S, 4, w - 5))
                    size = S * (2.4 + 4.4 * t * rng.random())
                    cy = line[cx] - size * .7
                    for k in range(3):
                        rx, ry = size * (1.05 - .2 * k), size * .34
                        oy = cy - k * size * .62
                        x0, x1, y0, y1 = max(0, int(cx - rx * 2)), min(w, int(cx + rx * 2)), max(0, int(oy - ry * 3)), min(h, int(oy + ry * 3))
                        if x1 <= x0 or y1 <= y0:
                            continue
                        q = ((xx[y0:y1, x0:x1] - cx) / rx) ** 2 + ((yy[y0:y1, x0:x1] - oy) / ry) ** 2
                        ink[y0:y1, x0:x1] = np.maximum(ink[y0:y1, x0:x1], smooth(1.3, .5, q) * dark * (.7 + .3 * rng.random()))
    ink *= smooth(0, h * .05, yy) * smooth(h, h * .9, yy)
    grain = lattice(rng, xx / (S * 1.7), yy / (S * 1.7)) * .5 + lattice(rng, xx / (S * 6), yy / (S * 3)) * .5
    return np.clip(ink * (.82 + .36 * grain), 0, 1)


def main():
    a = np.concatenate([scroll(23), scroll(58)], 1)
    a = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.6)).resize((W * 2, H), Image.LANCZOS))
    im = Image.fromarray(np.dstack([np.full_like(a, 34), np.full_like(a, 31), np.full_like(a, 34), a]), 'RGBA')
    im.save(OUT, 'WEBP', quality=30, alpha_quality=62, method=6)
    print(OUT, os.path.getsize(OUT))
    if len(sys.argv) > 1:
        bg = Image.new('RGBA', im.size, (206, 200, 178, 255))
        bg.alpha_composite(Image.open(OUT).convert('RGBA'))
        bg.convert('RGB').save(sys.argv[1], quality=90)


if __name__ == '__main__':
    main()
