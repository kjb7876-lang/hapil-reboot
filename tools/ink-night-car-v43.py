#!/usr/bin/env python3
"""43스테이지 자동차 조각을 밤길의 먹 덩이로 바꾼다: 몸은 젖은 먹, 빛 받은 모서리만 마른 붓, 두 전조등은 한지빛.

  python3 tools/ink-night-car-v43.py <원본.webp> <결과.webp>

12-31 심사와 1-1 점검: 매끈한 회색 선화라 붓 화면에서 스티커처럼 떴다. 원본은 늘 git 의 48a6176 판을 쓴다(두 번 돌리지 않는다).
"""
import sys
import numpy as np
from PIL import Image, ImageFilter


def noise(rng, h, w, sy, sx):
    small = rng.random((max(2, h // sy + 2), max(2, w // sx + 2)))
    return np.asarray(Image.fromarray((small * 255).astype('uint8')).resize((w, h), Image.BICUBIC), float) / 255


def blur(a, r):
    return np.asarray(Image.fromarray(np.clip(a * 255, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)), float) / 255


def main():
    src, out = sys.argv[1:3]
    im = np.asarray(Image.open(src).convert('RGBA'), float) / 255
    h, w = im.shape[:2]
    rng = np.random.default_rng(43)
    rgb, a = im[..., :3], im[..., 3]
    lum = rgb.mean(axis=2)
    blue = np.clip((rgb[..., 2] - rgb[..., 0] - .06) * 6, 0, 1) * (np.arange(w)[None, :] > w * .62)
    lamp = np.clip(blur(blue, 3.2) * 2.2, 0, 1)
    halo = np.clip(blur(blue, 13) * 1.9, 0, 1)
    # 몸: 번진 먹. 차체의 면은 조금 옅고 유리와 그늘은 짙다
    wet = noise(rng, h, w, 26, 34) * .6 + noise(rng, h, w, 9, 11) * .4
    body = .07 + .2 * np.clip(lum, 0, 1) ** 1.3 * (.45 + 1.1 * wet)
    # 빛 받은 모서리: 둘레보다 밝은 곳만, 끊기는 마른 붓
    edge = np.clip((lum - blur(lum, 5)) * 5.2 - .16, 0, 1)
    dry = noise(rng, h, w, 11, 13) * .75 + noise(rng, h, w, 3, 4) * .25
    line = edge * np.clip((dry - .3) * 3, 0, 1)
    # 까만 윤곽선이 먹 몸에 묻히지 않게, 유리와 문짝의 경계는 한지빛 가는 선으로 뒤집는다
    seam = np.clip((blur(lum, 4) - lum) * 4.6 - .5, 0, 1) * np.clip((noise(rng, h, w, 5, 13) - .3) * 2.2, 0, 1)
    tone = body + .62 * line + .4 * seam
    tone = np.maximum(tone, .34 * halo)
    tone = tone * (1 - lamp) + .98 * lamp
    tone = np.clip(tone, 0, 1)
    paper, ink = np.array([1.0, .965, .9]), np.array([.93, .95, 1.0])
    mix = np.clip(tone * 1.4, 0, 1)[..., None]
    col = tone[..., None] * (paper * mix + ink * (1 - mix))
    # 가장자리는 붓이 스친 듯 조금 뜯긴다
    rough = noise(rng, h, w, 4, 7)
    inner = blur(a, 2.4)
    alpha = a * np.clip((inner - .30 - .26 * rough) * 5, 0, 1)
    Image.fromarray((np.dstack([col, alpha]).clip(0, 1) * 255).round().astype('uint8')).save(out, quality=92, method=6)


if __name__ == '__main__':
    main()
