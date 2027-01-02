#!/usr/bin/env python3
"""합일 v43 · 화면을 가르는 큰 획(1-2 23차 심사)
finish-ink.webp 의 번개와 베기(길이 1024)는 대각선으로 화면을 다 덮을 때 거의 두 배로 늘어나 가장자리에 톱니가 서고 면이 납작해 보였다.
같은 획(tools/build-finish-ink-v43.py 의 bolt·slash)을 한 배 반 크기의 판에 더 가는 붓털로 다시 긋는다. 자리는 작은 판의 위쪽 1000줄과 같고 K 배다.
K 는 src/ink-fx-v43.js 의 STROKE_K 와 같다(tests/arcade-v43-ink-kits.test.cjs 가 맞춰 본다).
    PYTHONDONTWRITEBYTECODE=1 python3 tools/build-stroke-ink-v43.py [미리보기.jpg]"""
import importlib.util
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'media', 'arcade-v43-ink', 'stroke-ink.webp')
K = 1.5
NAMES = ('bolt', 'slash')
spec = importlib.util.spec_from_file_location('finish_ink', os.path.join(ROOT, 'tools', 'build-finish-ink-v43.py'))
fin = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fin)
SIZE = (int(1024 * K), int(1000 * K))
coarse, Base, turn = fin.bristles, fin.Sheet, fin.turn


def bristles(rng, long, wide, dry0, dry1, tail):
    """작은 판의 결에 털 한 올 굵기의 갈라짐을 더한다: 마른 자리일수록 깊고, 눌러 시작한 머리에는 거의 없다"""
    alpha, ink = coarse(rng, long, wide, dry0, dry1, tail)
    v = np.linspace(0, 1, long, dtype=np.float32)[:, None]
    hair = .6 * fin.noise(rng, wide, long, 2.1, 300) + .4 * fin.noise(rng, wide, long, 1.1, 120)
    th = .2 + .3 * np.clip(dry0 + (dry1 - dry0) * v, 0, 1)
    split = fin.smooth(th, th + .07, hair)
    return alpha * (.1 + .9 * split), np.clip(ink + .22 * (hair - .5), 0, 1)


class Sheet(Base):
    """작은 판의 좌표 그대로 받아 K 배로 긋는 종이"""

    def __init__(self, w, h):
        super().__init__(int(w * K), int(h * K))

    def stroke(self, rng, p, q, width, bow=0, dry=(.02, .4), tail=90):
        super().stroke(rng, [c * K for c in p], [c * K for c in q], lambda t: width(t) * K, bow * K, dry, tail * K)

    def ribbon(self, rng, pts, width, dry=(.02, .4), tail=90, shift=0.):
        super().ribbon(rng, [(x * K, y * K) for x, y in pts], lambda t: width(t) * K, dry, tail * K, shift)


fin.bristles, fin.Sheet = bristles, Sheet
fin.turn = lambda pts, r, n=7: turn(pts, r * 1.5, 18)  # 꺾이는 자리가 여러 모가 아니라 한 번에 돈다


def main():
    im = Image.new('RGBA', SIZE, (0, 0, 0, 0))
    for name in NAMES:
        for dry in (False, True):
            q = fin.CELLS[name + ('-dry' if dry else '')]
            im.paste(getattr(fin, name)(dry), (int(q[0] * K), int(q[1] * K)))
    im.save(OUT, 'WEBP', quality=62, alpha_quality=70, method=6)
    print(OUT, os.path.getsize(OUT))
    if len(sys.argv) > 1:
        bg = Image.new('RGBA', SIZE, (214, 203, 178, 255))
        bg.alpha_composite(Image.open(OUT).convert('RGBA'))
        bg.convert('RGB').save(sys.argv[1], quality=90)


if __name__ == '__main__':
    main()
