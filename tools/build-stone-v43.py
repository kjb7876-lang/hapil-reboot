#!/usr/bin/env python3
"""떨어지는 블록과 쌓인 돌의 겉면(media/arcade-v43-ink/stone.webp)을 굽는다.

납작한 상자로 보이던 블록(12-25 점검)을 오래된 비석을 쪼갠 듯한 먹돌로 바꾸는 바탕 그림이다.
이미 가진 먹 원화(things.png 의 비석)에서 금 없는 돌 겉면만 떼어 조각이불처럼 이어 붙이고(이음새는 가장 비슷한 화소를 따라 자른다),
먹 번짐·정으로 쪼은 면·금을 얹어 짙은 먹색으로 옮긴다. 빛은 다른 탄 그림과 같이 왼쪽 위에서 온다.
가장자리의 빛과 그늘, 이 빠진 모서리는 모양마다 다르므로 화면에서 입힌다(src/ink-hazards-v43.js 의 rock).

  PYTHONDONTWRITEBYTECODE=1 python3 tools/build-stone-v43.py --masters <원화 폴더> [--preview out.jpg]
"""
import argparse, math, os
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'media', 'arcade-v43-ink', 'stone.webp')
N = 512
SEED = 1225
FACE = (3 * 512 + 212, 384 + 56, 3 * 512 + 308, 384 + 204)  # things.png 안에서 금이 없는 비석 겉면
GROW, PATCH, LAP = 1.7, 74, 22
INK = np.array([[0x14, 0x11, 0x0f], [0x2d, 0x27, 0x23], [0x52, 0x49, 0x40], [0x8a, 0x7d, 0x6c], [0xd2, 0xc3, 0xa8]], np.float32)
AT = np.array([0, .24, .5, .76, 1], np.float32)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def noise(rng, low, high):  # 물결 수 low..high 사이만 남긴 얼룩. 평균 0, 퍼짐 1
    k = np.hypot(np.fft.fftfreq(N)[:, None] * N, np.fft.fftfreq(N)[None, :] * N)
    v = np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N))) * smooth(low * .6, low, k) * (1 - smooth(high, high * 1.5, k))).real
    return (v / v.std()).astype(np.float32)


def blur(a, r):
    im = Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))
    return np.asarray(im, np.float32) / 255


def seam(err):  # 겹친 띠에서 두 그림이 가장 비슷한 길(위에서 아래로)을 따라 가른다 → 왼쪽이 0, 오른쪽이 1
    cost = err.copy()
    for y in range(1, len(cost)):
        left, right = np.r_[np.inf, cost[y - 1, :-1]], np.r_[cost[y - 1, 1:], np.inf]
        cost[y] += np.minimum(np.minimum(left, right), cost[y - 1])
    mask, x = np.zeros_like(err), int(cost[-1].argmin())
    for y in range(len(cost) - 1, -1, -1):
        mask[y, x:] = 1
        if y:
            lo, hi = max(0, x - 1), min(err.shape[1], x + 2)
            x = lo + int(cost[y - 1, lo:hi].argmin())
    return blur(mask, 1.2)


def quilt(src, rng):  # 조각이불: 겹치는 띠가 가장 잘 맞는 조각을 골라 이어 붙인다
    step, out = PATCH - LAP, np.zeros((N + PATCH, N + PATCH), np.float32)
    spots = [(y, x) for y in range(0, src.shape[0] - PATCH, 3) for x in range(0, src.shape[1] - PATCH, 3)]
    for oy in range(0, N, step):
        for ox in range(0, N, step):
            old, score = out[oy:oy + PATCH, ox:ox + PATCH], []
            for y, x in spots:
                new, e = src[y:y + PATCH, x:x + PATCH], 0
                if ox:
                    e += ((new[:, :LAP] - old[:, :LAP]) ** 2).mean()
                if oy:
                    e += ((new[:LAP] - old[:LAP]) ** 2).mean()
                score.append(e)
            y, x = spots[int(rng.choice(np.argsort(score)[:9]))]
            new, mask = src[y:y + PATCH, x:x + PATCH], np.ones((PATCH, PATCH), np.float32)
            if ox:
                mask[:, :LAP] = np.minimum(mask[:, :LAP], seam((new[:, :LAP] - old[:, :LAP]) ** 2))
            if oy:
                mask[:LAP] = np.minimum(mask[:LAP], seam(((new[:LAP] - old[:LAP]) ** 2).T).T)
            out[oy:oy + PATCH, ox:ox + PATCH] = old * (1 - mask) + new * mask
    return out[:N, :N]


def facets(rng, count):  # 정으로 쪼은 면: 가까운 점끼리 한 면이 되고, 면마다 빛을 받는 기울기가 다르다
    y, x = np.mgrid[0:N, 0:N].astype(np.float32)
    warp = 9 * noise(rng, 5, 16), 9 * noise(rng, 5, 16)
    pts, best, tone = rng.uniform(-20, N + 20, (count, 2)), np.full((N, N), 1e9, np.float32), np.zeros((N, N), np.float32)
    for px, py in pts:
        a, dx, dy = rng.uniform(0, 6.28), x + warp[0] - px, y + warp[1] - py
        d = dx * dx + dy * dy * .55
        near = d < best
        best = np.where(near, d, best)
        tone = np.where(near, .5 * math.cos(a) + .012 * (math.cos(a) * dx + math.sin(a) * dy), tone)
    return tone


def crack(dark, rng, x, y, a, length, wide):  # 금: 꺾이며 가늘어지는 획. 갈라진 가지는 더 짧고 가늘다
    turn, i = 0, 0
    while i < length:
        if i % 5 == 0:
            turn = rng.normal(0, .55)
        w = wide * (1 - .85 * i / length) * min(1, .25 + i / 7) * rng.uniform(.6, 1.4)
        x, y, i = x + 2.2 * math.cos(a + turn), y + 2.2 * math.sin(a + turn), i + 1
        x0, y0 = int(x) - 6, int(y) - 6
        if x0 < 0 or y0 < 0 or x0 + 13 > N or y0 + 13 > N:
            break
        gy, gx = np.mgrid[y0:y0 + 13, x0:x0 + 13]
        spot = 1 - smooth(w - .7, w + .7, np.hypot(gx - x, gy - y))
        dark[y0:y0 + 13, x0:x0 + 13] = np.maximum(dark[y0:y0 + 13, x0:x0 + 13], spot)
        if wide > 1.7 and rng.random() < .035:
            crack(dark, rng, x, y, a + rng.choice([-1, 1]) * rng.uniform(.5, 1.1), int(length * .45), wide * .62)


def build(masters):
    rng = np.random.default_rng(SEED)
    im = Image.open(os.path.join(masters, 'things.png')).convert('L').crop(FACE)
    im = im.resize((round(im.width * GROW), round(im.height * GROW)), Image.LANCZOS)
    src = np.asarray(im, np.float32) / 255
    src = src - blur(src, 26) + .5  # 비석의 큰 명암은 빼고 결만 쓴다
    grain = quilt(src, rng)
    grain = (grain - grain.mean()) / grain.std()
    dark = np.zeros((N, N), np.float32)
    for _ in range(11):
        crack(dark, rng, rng.uniform(20, N - 20), rng.uniform(20, N - 20), rng.uniform(0, 6.28), int(rng.uniform(30, 80)), rng.uniform(1.5, 2.6))
    lip = np.clip(np.roll(dark, (2, 2), (0, 1)) - dark, 0, 1)  # 금의 오른쪽 아래 모서리가 빛을 받는다
    tone = .37 + .15 * grain + .12 * facets(rng, 150) + .06 * noise(rng, 1.5, 5)
    tone = np.clip(tone + .3 * lip * np.clip(.55 + .5 * noise(rng, 14, 40), 0, 1.3), 0, 1) * (1 - .93 * dark)  # 빛은 군데군데만
    rgb = np.stack([np.interp(tone, AT, INK[:, c]) for c in range(3)], -1)
    return Image.fromarray(rgb.astype(np.uint8)).filter(ImageFilter.UnsharpMask(2.2, 90, 0))


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('--masters', required=True)
    p.add_argument('--preview')
    a = p.parse_args()
    im = build(a.masters)
    im.save(OUT, quality=88, method=6)
    print(os.path.getsize(OUT), 'bytes', 'mean', round(float(np.asarray(im).mean()), 1))
    if a.preview:
        im.resize((1024, 1024), Image.LANCZOS).save(a.preview, quality=88)
