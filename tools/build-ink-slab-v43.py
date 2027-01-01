#!/usr/bin/env python3
"""넓은 먹 면의 결 한 장(이어 붙여도 이음매가 없다). 손으로 받은 그림이 아니라 이 코드가 만든 것이다.

보스 고유 공격의 넓은 판정 면은 평붓 줄무늬를 이어 붙여 바코드처럼 보였다(1-1 자체 점검).
젖은 종이에 번진 먹: 큰 농담, 물이 밀려난 테(백런), 종이 결에 앉은 알갱이.

쓰기: python3 tools/build-ink-slab-v43.py [--out media/arcade-v43-ink/slab.webp] [--size 640]
"""
import argparse
import numpy as np
from PIL import Image


def field(rng, n, beta, lo, stretch=1.0):
    fy = np.fft.fftfreq(n)[:, None] * n
    fx = np.fft.fftfreq(n)[None, :] * n
    r = np.sqrt((fy * stretch) ** 2 + fx ** 2)
    amp = np.where(r < lo, 0, 1 / np.maximum(r, 1) ** beta)
    z = np.fft.ifft2(np.fft.fft2(rng.standard_normal((n, n))) * amp).real
    order = z.ravel().argsort().argsort().reshape(n, n) / (n * n - 1)
    return order  # 0~1 고른 분포


def warp(a, dx, dy):
    n = a.shape[0]
    y, x = np.mgrid[0:n, 0:n].astype(float)
    x = (x + dx) % n
    y = (y + dy) % n
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = x - x0, y - y0
    x1, y1 = (x0 + 1) % n, (y0 + 1) % n
    x0 %= n
    y0 %= n
    return (a[y0, x0] * (1 - fx) + a[y0, x1] * fx) * (1 - fy) + (a[y1, x0] * (1 - fx) + a[y1, x1] * fx) * fy


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--out', default='media/arcade-v43-ink/slab.webp')
    ap.add_argument('--size', type=int, default=640)
    ap.add_argument('--seed', type=int, default=20270116)
    o = ap.parse_args()
    n, rng = o.size, np.random.default_rng(o.seed)
    wx, wy = (field(rng, n, 1.7, 1) - .5) * n * .16, (field(rng, n, 1.7, 1) - .5) * n * .16
    pool = warp(field(rng, n, 1.9, 1, .8), wx, wy)          # 큰 농담
    flow = warp(field(rng, n, 1.5, 3, .35), wx * .6, wy)     # 아래로 흐른 물길
    fine = field(rng, n, 1.05, 14)                           # 잔 얼룩
    grain = field(rng, n, .25, 60)                           # 종이 알갱이
    crinkle = (field(rng, n, 1.2, 18) - .5) * .055
    tone = .145 + .22 * np.clip((pool - .30) / .7, 0, 1) ** 1.6 + .11 * (flow - .5) + .035 * (fine - .5)
    for th, depth in ((.42, .11), (.63, .15), (.82, .13)):   # 물이 밀려나 멎은 테: 안쪽은 맑고 끝은 짙다
        d = pool + crinkle - th
        tone += depth * np.where(d > 0, np.exp(-d / .055), 0) * .55
        tone -= depth * np.exp(-(d / .0105) ** 2) * .95
    dry = np.clip((field(rng, n, 1.0, 6, .16) - .86) / .14, 0, 1) * np.clip((fine - .35) / .4, 0, 1)  # 붓이 마른 자리
    tone += .16 * dry
    tone *= 1 + .15 * (grain - .5)
    tone = np.clip(tone, .05, .5)
    rgb = np.stack([tone * 1.03, tone * .975, tone * .965], -1)
    Image.fromarray((np.clip(rgb, 0, 1) * 255).astype('uint8')).save(o.out, quality=86, method=6)
    print(o.out, n, 'mean', round(float(tone.mean()), 3))


if __name__ == '__main__':
    main()
