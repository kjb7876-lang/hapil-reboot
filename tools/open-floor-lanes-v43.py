#!/usr/bin/env python3
"""위에서 내려다본 길인데 '닫힌 문'처럼 읽히던 바닥 원화 넷을 길로 잇는다(24차 심사 공간 "벽을 바닥처럼 깐 그림").

원화(media/arcade-v43/bg-loop-NN.jpg)는 그대로 두고, 같은 그림 안의 포장 돌을 가져다 빈 판·닫힌 난간 문·구덩이를 메운 사본을
media/arcade-v43-ink/floors/NN.webp 로 굽는다. 새 그림을 만들지 않는다. 위아래 가장자리는 건드리지 않아 이어 붙이기가 그대로다.
쓰는 법: python3 tools/open-floor-lanes-v43.py
"""
import os
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, OUT = os.path.join(ROOT, 'media/arcade-v43'), os.path.join(ROOT, 'media/arcade-v43-ink/floors')

# 장면: [(가져올 칸, 덮을 칸, 가장자리 번짐)] 좌표는 원화 픽셀 [x0,y0,x1,y1]. 덮을 칸이 더 크면 뒤집어 가며 잇는다(slab 좌우, mirror 위아래)
JOBS = {
    25: [((163, 122, 317, 226), (161, 224, 319, 652), 5)],                 # 강철 판 길: 움푹한 판 → 리벳 박은 판
    26: [((166, 120, 318, 204), (166, 200, 318, 308), 6), ((170, 440, 314, 560), (170, 590, 314, 668), 6)],  # 가운데 난간 문을 열어 둔다
    29: [((134, 42, 348, 160), (130, 254, 352, 634), 9, 'mirror')],                  # 신경 성당: 검은 판 → 깨진 포석
    40: [((86, 384, 158, 540), (166, 326, 240, 638), 4), ((86, 384, 158, 540), (236, 326, 308, 538), 4), ((86, 400, 116, 506), (234, 530, 264, 636), 2)],   # 무너진 층: 구덩이 → 녹슨 판
}


def lay(im, src, dst, soft, how='slab'):
    tile = im.crop(src)
    w, h = dst[2] - dst[0], dst[3] - dst[1]
    tile = tile.resize((w, round(tile.height * w / tile.width)), Image.LANCZOS)
    run, y, k = Image.new('RGB', (w, h)), 0, 0
    while y < h:
        run.paste(tile if k % 2 == 0 else tile.transpose(Image.FLIP_TOP_BOTTOM if how == 'mirror' else Image.FLIP_LEFT_RIGHT), (0, y))
        y += tile.height
        k += 1
    mask = Image.new('L', (w, h), 0)
    ImageDraw.Draw(mask).rectangle((soft, soft, w - soft - 1, h - soft - 1), fill=255)
    im.paste(run, dst[:2], mask.filter(ImageFilter.GaussianBlur(soft * .6)))


def main():
    os.makedirs(OUT, exist_ok=True)
    for scene, jobs in JOBS.items():
        im = Image.open(os.path.join(SRC, f'bg-loop-{scene}.jpg')).convert('RGB')
        for job in jobs:
            lay(im, *job)
        path = os.path.join(OUT, f'{scene}.webp')
        im.save(path, quality=90, method=6)
        print(scene, im.size, os.path.getsize(path))


if __name__ == '__main__':
    main()
