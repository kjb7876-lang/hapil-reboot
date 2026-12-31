#!/usr/bin/env python3
"""합일 v43 · 보스가 터질 때의 큰 먹 불꽃(1-1 5차 심사)
finish-ink.webp 의 bloom·splash·clump 를 보스 크기로 두 배 넘게 키우면 붓털마다 톱니가 서고, 털마다 두른 한지 테 때문에 줄무늬로 보였다.
같은 갈래(tools/build-finish-ink-v43.py)를 큰 판에 다시 긋고, 털 사이는 흰 테 대신 옅은 먹 번짐으로 채우고, 갈래 끝에서 떨어져 나간 먹 방울을 더한다. 한지 테는 다발의 바깥 윤곽에만 남는다.
칸마다 젖은 불꽃과 마른 불꽃 두 장. 자리표 CELLS 는 src/ink-fx-v43.js 의 BIG 과 같다(tests/arcade-v43-ink-kits.test.cjs 가 맞춰 본다).
    PYTHONDONTWRITEBYTECODE=1 python3 tools/build-big-burst-v43.py [미리보기.jpg]"""
import importlib.util
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'media', 'arcade-v43-ink', 'burst-ink.webp')
SIZE = (1600, 1200)
CELLS = {'bloom': [0, 0, 800, 800], 'bloom-dry': [800, 0, 800, 800], 'splash': [0, 800, 400, 400], 'splash-dry': [400, 800, 400, 400], 'clump': [800, 800, 400, 400], 'clump-dry': [1200, 800, 400, 400]}
spec = importlib.util.spec_from_file_location('finish_ink', os.path.join(ROOT, 'tools', 'build-finish-ink-v43.py'))
fin = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fin)
smooth, noise = fin.smooth, fin.noise
WASH = np.array([126, 117, 107], np.float32)


def soft(a, r):
    return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)), np.float32) / 255


def drops(rng, s, o, groups, n):
    """갈래 끝에서 떨어져 나간 먹 방울: 날아가는 쪽으로 길쭉하고 멀수록 작다"""
    S = s.a.shape[0]
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    for i in range(n):
        mid, wide, _, far, _ = groups[int(rng.integers(len(groups)))]
        a = mid + wide * 1.5 * (rng.random() * 2 - 1)
        d = far * (.55 + .5 * rng.random() ** 1.4)
        r = S * (.0013 + .0052 * rng.random() ** 3) * (1.25 - .5 * d / max(1, far))
        c = np.clip(o + np.array([np.cos(a), np.sin(a)]) * d, r * 3 + 6, S - r * 3 - 6)
        x0, x1, y0, y1 = int(c[0] - r * 4), int(c[0] + r * 4) + 2, int(c[1] - r * 4), int(c[1] + r * 4) + 2
        x0, y0, x1, y1 = max(0, x0), max(0, y0), min(S, x1), min(S, y1)
        u = (xx[y0:y1, x0:x1] - c[0]) * np.cos(a) + (yy[y0:y1, x0:x1] - c[1]) * np.sin(a)
        v = -(xx[y0:y1, x0:x1] - c[0]) * np.sin(a) + (yy[y0:y1, x0:x1] - c[1]) * np.cos(a)
        long = 1 + 2.6 * rng.random() ** 1.6
        k = np.sqrt((u / (r * long)) ** 2 + (v / (r * (1 - .45 * np.clip(-u / (r * long), 0, 1)))) ** 2)  # 뒤쪽 꼬리가 가늘다
        q = smooth(1.08, .92, k)
        s.a[y0:y1, x0:x1] = 1 - (1 - s.a[y0:y1, x0:x1]) * (1 - q)
        s.t[y0:y1, x0:x1] = np.where(q > .02, .9, s.t[y0:y1, x0:x1])


def paint(s, hairs, rng, dry, final):
    """먹 + 털 사이의 옅은 번짐 + 바깥 윤곽의 한지 테"""
    S = s.a.shape[0]
    a = np.clip(s.a, 0, 1)
    if dry:  # 마른 털의 진하기를 고르지 않게: 고르게 검은 털은 빗으로 그은 듯하다
        a = a * (.5 + .62 * noise(rng, S, S, S / 22, S / 22))
        a = np.clip(a, 0, 1)
    # 번짐: 털이 빽빽한 속에서만 고이고 갈래 끝으로 갈수록 종이에 스며 사라진다. 윤곽을 따라 두르면 잎이나 깃처럼 보인다
    body = soft(a, S * .03) * .6 + soft(a, S * .011) * .4
    grain = noise(rng, S, S, S / 8, S / 8) * .45 + noise(rng, S, S, S / 30, S / 30) * .3 + noise(rng, S, S, S / 120, S / 120) * .25
    pool = smooth(.1, .95, body * (.7 + .75 * grain))
    wash = np.clip(pool * (.78 if dry else .7) * (.6 + .7 * grain), 0, .8)
    shape = np.maximum(a, soft(np.asarray(Image.fromarray((np.clip(hairs, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(13)), np.float32) / 255, 4))
    rim = np.clip(soft(np.asarray(Image.fromarray((np.clip(shape, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7)), np.float32) / 255, 5) * 2.6 - .4, 0, 1) * .14 * (1 - shape)  # 불꽃끼리 겹치므로 테는 겨우 비칠 만큼만
    ink = fin.DARK + (fin.PALE - fin.DARK) * np.clip(1.12 - s.t, 0, 1)[..., None]
    col, out = fin.SOFT * np.ones((S, S, 1), np.float32), rim
    for c, k in ((WASH * np.ones((S, S, 1), np.float32), wash), (ink, a)):
        n = k + out * (1 - k)
        col = (c * k[..., None] + col * (out * (1 - k))[..., None]) / np.maximum(n, 1e-4)[..., None]
        out = n
    # 색을 진하기로 곱한 채 줄인다: 따로 줄이면 가장자리에 흰 실이 남는다
    small = [np.asarray(Image.fromarray(q.astype(np.float32), 'F').resize((final, final), Image.LANCZOS)) for q in (out, *[col[..., i] * out for i in range(3)])]
    A = np.clip(small[0], 0, 1)
    rgb = np.dstack([np.clip(q / np.maximum(A, 1e-3), 0, 255) for q in small[1:]])
    return Image.fromarray(np.dstack([rgb, A * 255]).round().astype(np.uint8), 'RGBA')


def scaled(groups, k):
    return [(m, w, n, far * k, fat * k) for m, w, n, far, fat in groups]


def make(name, dry):
    S = 1600 if name == 'bloom' else 1200
    at = (.5, .84) if name == 'splash' else (.5, .5)
    if name == 'bloom':
        groups, body, seed = scaled(fin.gangs(41, 14, 500, 56, (4, 8)), S / 1024), 190 * S / 1024, 2203
    elif name == 'splash':
        groups = [(np.radians(m), np.radians(w), n, S * far, fat * S / 768) for m, w, n, far, fat in ((-104, 15, 6, .62, 56), (-72, 10, 5, .78, 60), (-48, 13, 5, .5, 46), (-128, 9, 4, .46, 42), (-86, 6, 3, .44, 66), (-24, 9, 2, .3, 34), (-154, 9, 2, .28, 32))]
        body, seed = 74 * S / 768, 3310
    else:
        groups, body, seed = scaled([(-1., .42, 7, 372, 58), (.5, .3, 5, 300, 52), (1.95, .4, 6, 290, 54), (3.3, .34, 6, 350, 50), (4.35, .2, 4, 236, 42)], S / 768), 150 * S / 768, 2310
    s = fin.tuft(S, seed, groups, body, dry, at)
    hairs = s.a.copy()  # 테는 다발에만: 방울마다 두르면 겹쳐 터질 때 흰 동그라미가 뜬다
    drops(np.random.default_rng(seed + 77), s, np.array(at, np.float32) * S, groups, (120 if name == 'bloom' else 56) if not dry else (80 if name == 'bloom' else 36))
    return paint(s, hairs, np.random.default_rng(seed + 5 + dry), dry, CELLS[name][2])


def main():
    im = Image.new('RGBA', SIZE, (0, 0, 0, 0))
    for key, q in CELLS.items():
        im.paste(make(key.replace('-dry', ''), key.endswith('-dry')), (q[0], q[1]))
    im.save(OUT, 'WEBP', quality=62, alpha_quality=88, method=6)
    print(OUT, os.path.getsize(OUT))
    if len(sys.argv) > 1:
        bg = Image.new('RGBA', SIZE, (214, 214, 188, 255))
        bg.alpha_composite(Image.open(OUT).convert('RGBA'))
        bg.convert('RGB').save(sys.argv[1], quality=90)


if __name__ == '__main__':
    main()
