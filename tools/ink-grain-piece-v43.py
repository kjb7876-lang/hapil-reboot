#!/usr/bin/env python3
"""매끈한 기계 그림 조각에 먹 결을 입힌다(윤곽은 그대로).

  python3 tools/ink-grain-piece-v43.py <그림.webp> <x0,y0,x1,y1:세로|둥글게> ...

12-31 심사: 39스테이지 시계추의 막대와 문자판이 매끈한 쇠 그림이라 먹 화면에서 따로 놀았다.
세로 = 붓을 아래로 그은 갈필 결, 둥글게 = 가장자리로 갈수록 짙어지는 담묵 번짐.
두 번 돌리면 결이 두 번 먹는다: git 의 원본에서 한 번만 돌린다.
"""
import sys
import numpy as np
from PIL import Image


def noise(rng, h, w, sy, sx):
    small = rng.random((max(2, h // sy + 2), max(2, w // sx + 2)))
    return np.asarray(Image.fromarray((small * 255).astype('uint8')).resize((w, h), Image.BICUBIC), float) / 255


def main():
    path, boxes = sys.argv[1], sys.argv[2:]
    im = np.asarray(Image.open(path).convert('RGBA'), float).copy()
    rng = np.random.default_rng(39)
    for spec in boxes:
        box, kind = spec.split(':')
        x0, y0, x1, y1 = map(int, box.split(','))
        part = im[y0:y1, x0:x1]
        h, w = part.shape[:2]
        lum = part[..., :3].mean(axis=2) / 255
        if kind == '세로':
            hair = noise(rng, h, w, 90, 1) * .6 + noise(rng, h, w, 26, 1) * .4  # 길게 끌린 붓털
            load = noise(rng, h, w, 140, w)  # 먹이 묻고 마르는 흐름
            k = np.clip((hair + .34 * (load - .5) - .40) / .16, 0, 1)
            lum = np.minimum(lum, .12 + .22 * k)
            al = part[..., 3] / 255
            part[..., 3] = 255 * np.where(al > .1, np.clip(np.maximum(al * .55, .94 - .74 * k), 0, 1), al)  # 속이 비치던 쇠막대 → 이가 빠진 마른 획
        else:
            yy, xx = np.mgrid[0:h, 0:w]
            r = np.hypot((xx - w / 2) / (w / 2), (yy - h / 2) / (h / 2))
            cloud = noise(rng, h, w, 60, 60) * .6 + noise(rng, h, w, 18, 18) * .4
            fibre = noise(rng, h, w, 2, 30) * .5 + noise(rng, h, w, 30, 2) * .5
            wash = np.clip(1.62 - .95 * r ** 2.2 + .7 * (cloud - .5) + .34 * (fibre - .5), .55, 2.1)
            lum = np.where(lum > .22, .22 + (np.clip(lum * wash, .22, .9) - .22) * .62, lum)  # 맞는 자리는 어두워야 한다: 휘도 150 을 넘으면 바닥으로 읽힌다(check-early-panels)
        tone = np.array([1.0, .955, .90])  # 한지에 앉은 먹빛
        part[..., :3] = np.clip(lum[..., None] * 255 * tone, 0, 255)
    Image.fromarray(im.astype('uint8'), 'RGBA').save(path, quality=90, method=6, exact=True)


if __name__ == '__main__':
    main()
