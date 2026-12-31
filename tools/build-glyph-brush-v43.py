#!/usr/bin/env python3
"""붓길 편대(잡몹이 쓰는 붓글씨)의 획 그림 glyph-brush.webp 을 굽는다: 마른 먹 획 넷, 물감 획 넷, 붓끝 둘.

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
SIZE = (1176, 644)
LAYOUT = {  # 앞의 둘은 끝이 갈라지며 빠지는 획, 뒤의 둘은 눌러 멈추는 획
    'dry': [[2, 2, 128, 640], [134, 2, 128, 640], [266, 2, 128, 640], [398, 2, 128, 640]],
    'wet': [[530, 2, 128, 640], [662, 2, 128, 640], [794, 2, 128, 640], [926, 2, 128, 640]],
    'tip': [[1058, 2, 116, 116], [1058, 122, 116, 116]],
}
spec = importlib.util.spec_from_file_location('brush_kit', os.path.join(ROOT, 'tools', 'build-brush-kit-v43.py'))
kit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(kit)
noise, smooth, spread = kit.noise, kit.smooth, kit.spread


def edges(r, w, h, rough):
    """양쪽 가장자리: 크게 일렁이고(붓의 눌림) 붓털 굵기로 거칠다(종이 결)."""
    def one():
        return 6 + rough * (10 * (noise(r, 1, h, 1, 120) - .4) + 5 * (noise(r, 1, h, 1, 30) - .5) + 3.4 * (noise(r, 1, h, 1, 6) - .5) + 1.8 * (noise(r, 1, h, 1, 2) - .5))
    return one(), one()


def body(w, h, seed, stop, load):
    """획 하나의 붓결. stop: 끝을 눌러 멈추는 획(가로·세로), 아니면 끝이 갈라지며 빠지는 획(삐침·파임).
    load 가 클수록 먹이 넉넉하다. 돌려주는 것은 칠해진 정도(cover)와 농담(tone).
    12-31 3차 심사 "고무관": 양옆이 똑같이 짙고 속이 매끈하면 관으로 보인다 → 그늘은 넣지 않고, 붓털이 지나간 결과 비백으로만 두께를 낸다."""
    r = np.random.default_rng(seed)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    v, u = y / h, (x - w / 2) / (w / 2)
    c = np.abs(u)
    side = 1 if seed % 2 else -1
    L, R = edges(r, w, h, 1.05)
    d = np.minimum(x - L, w - 1 - R - x)
    # 붓털: 가는 털과 뭉친 털이 길게 이어지고, 먹이 다해 가면 털 사이로 종이가 비친다
    fine = spread(.55 * noise(r, w, h, 2.2, 150) + .45 * noise(r, w, h, 4.6, 230))
    clump = spread(noise(r, w, h, 12, 300))
    paper = noise(r, w, h, 1.7, 3.2)
    q = .5 * fine + .32 * clump + .18 * paper
    th = .06 - load + (.3 if stop else .52) * smooth(.3, .94, v) + .26 * smooth(.62, 1, c) * smooth(.04, .3, v) + .16 * np.clip(u * side, 0, 1) + .3 * (noise(r, w, h, 60, 150) - .5)
    if stop:
        th -= .34 * smooth(.86, .97, v)  # 멈출 때 다시 눌려 먹이 고인다
    hair = smooth(th - .045, th + .075, q)
    # 첫머리는 붓을 비스듬히 대고, 끝은 멈추거나 갈라진다
    head = smooth(-1.5, 3, y - 5 - 24 * (u * side * .5 + .5) - 10 * noise(r, w, 1, 9, 1) - 4 * noise(r, w, 1, 2, 1))
    if stop:
        tail = smooth(-1.5, 3, h - 5 - 22 * (.5 - u * side * .5) - 12 * noise(r, w, 1, 10, 1) - 5 * noise(r, w, 1, 2, 1) - y)
    else:
        tail = smooth(-2, 7, h - 4 - 170 * spread(noise(r, w, 1, 9, 1)) ** 1.6 - 50 * noise(r, w, 1, 2.4, 1) - y)
    cover = np.clip(smooth(-1, 1.2, d) * hair * head * tail, 0, 1)
    big = noise(r, w, h, 58, 110)
    streak = .6 * spread(noise(r, w, h, 5, 260)) + .4 * spread(noise(r, w, h, 2.2, 170))
    pool = np.exp(-(np.clip(d - 1, 0, None) / 4.5) ** 2) * smooth(.45, .8, noise(r, w, h, 40, 70))
    tone = .52 + .46 * (streak - .5) + .62 * (big - .5) + .24 * pool + .22 * smooth(.16, 0, v) + .12 * (paper - .5)
    if stop:
        tone = tone + .2 * smooth(.86, .96, v)
    return cover, np.clip(tone, .16, 1)


def dry(w, h, seed, stop):
    cover, tone = body(w, h, seed, stop, .04)
    return cover * tone


def wet(w, h, seed, stop):
    cover, tone = body(w, h, seed, stop, .15)
    return cover * tone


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
    for kind, fn, seeds in (('dry', dry, (311, 328, 343, 352)), ('wet', wet, (411, 428, 447, 456))):
        for n, ((x, y, w, h), s) in enumerate(zip(LAYOUT[kind], seeds)):
            a[y:y + h, x:x + w] = fn(w, h, s, n > 1)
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
