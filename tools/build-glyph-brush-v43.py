#!/usr/bin/env python3
"""붓길 편대(잡몹이 쓰는 붓글씨)의 획 그림 glyph-brush.webp 을 굽는다: 마른 먹 획 셋, 물감 획 셋, 붓끝 둘.

평붓 획(brush-kit 의 flat)을 길을 따라 휘면 흰 줄이 나란히 이어져 무늬 띠처럼 보였다(12-31 심사).
여기 획은 비백이 짧게 끊기고, 가장자리에 물이 고이고, 속은 물 자국으로 얼룩진다. 위가 첫머리, 아래가 끝이다.
난수 씨앗이 고정이라 다시 구워도 같은 그림이 나온다. 외부 그림은 쓰지 않는다.

  python3 tools/build-glyph-brush-v43.py [--preview out.png]
자리(LAYOUT)를 바꾸면 src/ink-glyph-v43.js 의 CELL 도 함께 고친다(tests/arcade-v43-glyph.test.cjs 가 맞춰 본다).
"""
import argparse, importlib.util, os
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'media', 'arcade-v43-ink', 'glyph-brush.webp')
SIZE = (912, 520)
LAYOUT = {
    'dry': [[2, 2, 128, 516], [134, 2, 128, 516], [266, 2, 128, 516]],
    'wet': [[398, 2, 128, 516], [530, 2, 128, 516], [662, 2, 128, 516]],
    'tip': [[794, 2, 116, 116], [794, 122, 116, 116]],
}
spec = importlib.util.spec_from_file_location('brush_kit', os.path.join(ROOT, 'tools', 'build-brush-kit-v43.py'))
kit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(kit)
noise, smooth, spread = kit.noise, kit.smooth, kit.spread


def edges(r, w, h, rough):
    """양쪽 가장자리: 크게 일렁이고(붓의 눌림) 잘게 거칠다(종이 결)."""
    def one():
        return 7 + rough * (9 * (noise(r, 1, h, 1, 90) - .35) + 5 * (noise(r, 1, h, 1, 26) - .5) + 1.7 * (noise(r, 1, h, 1, 7) - .5))
    return one(), one()


def dry(w, h, seed):
    r = np.random.default_rng(seed)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    v = y / h
    L, R = edges(r, w, h, 1.15)
    d = np.minimum(x - L, w - 1 - R - x)
    c = np.abs((x - w / 2) / (w / 2))
    # 비백: 짧게 끊기는 붓털 자국. 가운데보다 가장자리가, 첫머리보다 끝이 먼저 마른다
    q = spread(.5 * noise(r, w, h, 4.2, 74) + .3 * noise(r, w, h, 2.1, 38) + .2 * noise(r, w, h, 9, 130))
    th = -.12 + .5 * smooth(.34, 1, v) + .2 * smooth(.45, 1, c) * smooth(.1, .5, v) + .34 * (noise(r, w, h, 40, 96) - .5)
    hair = smooth(th - .1, th + .1, q)
    tail = smooth(-1, 5, h - 4 - 60 * noise(r, w, 1, 7, 1) ** 1.5 - 14 * noise(r, w, 1, 2, 1) - y)
    tone = .62 + .3 * (noise(r, w, h, 46, 84) - .5) + .5 * (noise(r, w, h, 10, 190) - .5) + .1 * noise(r, w, h, 3, 60)
    tone = np.clip(tone, .24, 1)
    pool = .3 * np.exp(-(np.clip(d, 0, None) / 6) ** 2)
    return np.clip(smooth(-1.2, 1.6, d) * hair * tail * (tone + pool), 0, 1)


def wet(w, h, seed):
    r = np.random.default_rng(seed)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    v = y / h
    L, R = edges(r, w, h, .95)
    d = np.minimum(x - L, w - 1 - R - x)
    q = spread(.6 * noise(r, w, h, 4.6, 66) + .4 * noise(r, w, h, 2.2, 34))
    th = -.2 + .42 * smooth(.66, 1, v) + .2 * (noise(r, w, h, 44, 90) - .5)
    hair = smooth(th - .1, th + .1, q)
    tail = smooth(-1, 5, h - 4 - 44 * noise(r, w, 1, 8, 1) ** 1.6 - 10 * noise(r, w, 1, 2, 1) - y)
    # 물 얼룩: 큰 농담 위에 번져 나간 자리의 테(물이 밀려나 고인 선)
    big = noise(r, w, h, 62, 88)
    ring = np.zeros_like(big)
    for lv in (.36, .62):
        ring += np.exp(-((big + .05 * (noise(r, w, h, 16, 16) - .5) - lv) / .05) ** 2)
    grain = noise(r, w, h, 1.6, 1.6) - .5
    streak = noise(r, w, h, 11, 210) - .5
    tone = .52 + .62 * (big - .5) + .62 * streak + .1 * noise(r, w, h, 5, 70) + .05 * ring + .1 * grain
    pool = .46 * np.exp(-(np.clip(d - 1, 0, None) / 6.5) ** 2) + .12 * np.exp(-(np.clip(d, 0, None) / 17) ** 2)
    tone = np.clip(tone, .24, 1)
    return np.clip(smooth(-1.1, 1.3, d) * hair * tail * (tone + pool), 0, 1)


def tip(s, seed):
    """붓끝: 뒤(위)는 둥글고 앞(아래)은 털이 모여 뾰족하다."""
    r = np.random.default_rng(seed)
    y, x = np.mgrid[0:s, 0:s].astype(np.float32)
    u, t = (x - s / 2) / (s / 2), y / s
    half = .8 * np.sqrt(np.clip(1 - ((t - .34) / .34) ** 2, 0, 1)) * (t < .34) + .8 * np.clip(1 - ((t - .34) / .62), 0, 1) ** .72 * (t >= .34)
    half = half * (1 + .1 * (noise(r, 1, s, 1, 9) - .5))
    d = (half - np.abs(u)) * s / 2
    hair = smooth(-.1 + .5 * smooth(.5, 1, t) - .1, .1 + .5 * smooth(.5, 1, t), spread(noise(r, s, s, 2.4, 60)))
    return np.clip(smooth(-1.4, 2, d) * hair * (.8 + .2 * noise(r, s, s, 24, 24)), 0, 1) * smooth(0, .12, t)


def build():
    a = np.zeros((SIZE[1], SIZE[0]), np.float32)
    for kind, fn, seeds in (('dry', dry, (311, 327, 343)), ('wet', wet, (411, 428, 447))):
        for (x, y, w, h), s in zip(LAYOUT[kind], seeds):
            a[y:y + h, x:x + w] = fn(w, h, s)
    for (x, y, w, h), s in zip(LAYOUT['tip'], (511, 523)):
        a[y:y + h, x:x + w] = tip(w, s)
    im = np.zeros((SIZE[1], SIZE[0], 4), np.uint8)
    im[..., :3] = kit.INK
    im[..., 3] = np.round(a * 255)
    return Image.fromarray(im, 'RGBA')


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('--preview')
    o = p.parse_args()
    im = build()
    im.save(OUT, 'WEBP', quality=82, alpha_quality=62, method=6)
    print(OUT, os.path.getsize(OUT))
    if o.preview:
        b = Image.new('RGBA', im.size, (238, 232, 218, 255))
        b.alpha_composite(im)
        b.convert('RGB').save(o.preview)
