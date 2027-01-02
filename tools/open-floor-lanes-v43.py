#!/usr/bin/env python3
"""위에서 내려다본 길인데 '닫힌 문'처럼 읽히던 바닥 원화 넷을 길로 잇는다(24차 심사 공간 "벽을 바닥처럼 깐 그림").

원화(media/arcade-v43/bg-loop-NN.jpg)는 그대로 두고, 같은 그림 안의 포장 돌을 가져다 빈 판·닫힌 난간 문·구덩이를 메운 사본을
media/arcade-v43-ink/floors/bg-NN.webp 로 굽는다(이름이 bg- 로 시작해야 ink-v43 이 배경으로 알아보고 한지 번짐으로 굽는다. 아니면 인물처럼 구워 바닥이 새까매지고 네모 칸이 드러난다). 새 그림을 만들지 않는다. 위아래 가장자리는 건드리지 않아 이어 붙이기가 그대로다.
쓰는 법: python3 tools/open-floor-lanes-v43.py
"""
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, OUT = os.path.join(ROOT, 'media/arcade-v43'), os.path.join(ROOT, 'media/arcade-v43-ink/floors')

# 장면: [(가져올 칸, 덮을 칸, 가장자리 번짐)] 좌표는 원화 픽셀 [x0,y0,x1,y1]. 덮을 칸이 더 크면 뒤집어 가며 잇는다(slab 좌우, mirror 위아래)
JOBS = {
    25: [],                                                                # 강철 판 길: plates() 가 한 장씩 다른 판으로 메운다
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


def level(im, keep, radius=46, line=1.0):
    """넓은 밝기 차이를 고르고(keep 만큼만 남긴다) 가는 선의 세기를 line 배로 누른다. 먹으로 바꾸면 조금 밝은 판이 허연 얼룩으로, 조금 어두운 판이 검은 절벽으로 벌어진다."""
    a = np.asarray(im, float)
    def soft(v, r):  # 위아래는 이어지고 좌우는 거울처럼 접는다
        p = np.pad(v, ((3 * r, 3 * r), (0, 0), (0, 0)), 'wrap')
        p = np.pad(p, ((0, 0), (3 * r, 3 * r), (0, 0)), 'reflect')
        b = np.asarray(Image.fromarray(np.uint8(np.clip(p, 0, 255))).filter(ImageFilter.GaussianBlur(r)), float)
        return b[3 * r:-3 * r, 3 * r:-3 * r]
    wide, near = soft(a, radius), soft(a, 5)
    mean = wide.mean((0, 1), keepdims=True)
    return Image.fromarray(np.uint8(np.clip(mean + (wide - mean) * keep + (near - wide) + (a - near) * line, 0, 255)))


def calm(im, wide=720, r=4, eps=10.0, gain=1.0):
    """압축이 남긴 네모 칸을 지운다(26차 심사 세 분야: 어두운 바닥을 먹으로 펴면 4픽셀 칸이 모자이크로 드러났다). 크게 키운 뒤 경계는 남기고 고른 면만 민다. 위아래는 이어진다"""
    im = im.resize((wide, round(im.height * wide / im.width)), Image.LANCZOS)
    a = np.asarray(im, float)
    def box(v):
        for ax, how in ((0, 'wrap'), (1, 'edge')):
            pad = [(0, 0)] * v.ndim
            pad[ax] = (r + 1, r)
            c = np.cumsum(np.pad(v, pad, how), ax)
            n = v.shape[ax]
            v = (np.take(c, range(2 * r + 1, 2 * r + 1 + n), ax) - np.take(c, range(0, n), ax)) / (2 * r + 1)
        return v
    for _ in range(2):
        g = a.mean(2)
        mg, vg = box(g), 0
        vg = np.maximum(0, box(g * g) - mg * mg)
        out = np.zeros_like(a)
        for c in range(3):
            mc = box(a[..., c])
            k = (box(g * a[..., c]) - mg * mc) / (vg + eps)
            out[..., c] = box(k) * g + box(mc - k * mg)
        a = out
    return Image.fromarray(np.uint8(np.clip(a * gain + .5, 0, 255)))  # gain: 어두운 원화는 여기서 밝혀 둔다. 8비트로 줄인 뒤에 밝히면 한 칸 차이가 겹의 계단으로 드러난다


def plates(im, box, seed=7):
    """빈 판(box)을 같은 그림의 강철 결로 메운다. 판마다 폭·높이·밝기·결이 달라 같은 무늬가 되풀이되지 않는다(25차 심사: 밝은 얼룩이 타일처럼 네댓 번 반복됐다)."""
    rnd = random.Random(seed)
    x0, y0, x1, y1 = box
    grain = level(im.crop((206, 124, 272, 182)), 0, 9)      # 리벳도 이음새도 없는 강철 면
    tone = np.asarray(im.crop((172, 130, 308, 222)), float).mean((0, 1)) * .84  # 위쪽 길의 판보다 조금 가라앉은 밝기
    g = np.asarray(grain, float)
    g = np.hstack([np.vstack([g, g[::-1]]), np.vstack([g, g[::-1]])[:, ::-1]])
    g = np.tile(g, (5, 2, 1)) - g.mean((0, 1))
    out = np.zeros((y1 - y0, x1 - x0, 3))
    rows, y = [], 0
    while y < y1 - y0:
        h = rnd.choice([44, 52, 61, 70, 78])
        if y1 - y0 - y - h < 40:
            h = y1 - y0 - y
        rows.append((y, h))
        y += h
    seams = []
    for i, (y, h) in enumerate(rows):
        cuts = [[0, .38, 1], [0, .64, 1], [0, .3, .7, 1], [0, .5, 1], [0, .22, .74, 1]][(i * 3 + 1) % 5]
        for a, b in zip(cuts, cuts[1:]):
            xa, xb = round(a * (x1 - x0)), round(b * (x1 - x0))
            oy, ox = rnd.randrange(200), rnd.randrange(60)
            out[y:y + h, xa:xb] = tone * rnd.uniform(.94, 1.06) + g[oy:oy + h, ox:ox + xb - xa] * .45
            seams.append((xa, y, xb, y + h))
    run = Image.fromarray(np.uint8(np.clip(out, 0, 255)))
    d = ImageDraw.Draw(run)
    dark, lit = tuple(int(v * .42) for v in tone), tuple(int(v * 1.22) for v in tone)
    for xa, ya, xb, yb in seams:
        d.line((xa, ya, xb, ya), fill=dark)
        d.line((xa, ya, xa, yb), fill=dark)
        d.line((xa + 2, ya + 1, xb - 2, ya + 1), fill=lit)
        for rx in range(xa + 6, xb - 3, 13):
            d.point((rx, ya + 5), fill=dark)
    im.paste(run, (x0, y0))


def seams(im):
    """텅 빈 전산실 바닥에 판 이음새를 긋는다: 어두운 금 하나와 그 안쪽의 밝은 모서리 하나. 이미 있는 배선과 같은 굵기다(폭 720 그림 기준 좌표)."""
    lines = [[(247, 585), (470, 585)], [(240, 690), (477, 690)], [(240, 790), (477, 790)], [(262, 872), (455, 872)], [(330, 512), (330, 585)], [(402, 512), (402, 585)], [(358, 585), (358, 690)],
             [(300, 690), (300, 790)], [(418, 690), (418, 790)], [(358, 790), (358, 872)], [(318, 872), (318, 905)], [(400, 872), (400, 905)],
             [(176, 176), (540, 176)], [(166, 250), (552, 250)], [(160, 318), (246, 318)], [(246, 318), (470, 318)], [(470, 318), (556, 318)], [(270, 108), (270, 176)], [(450, 108), (450, 176)], [(358, 176), (358, 250)],
             [(238, 176), (238, 250)], [(480, 176), (480, 250)], [(300, 250), (300, 318)], [(418, 250), (418, 318)], [(358, 318), (358, 408)], [(246, 408), (470, 408)]]
    big = Image.new('L', (im.width * 2, im.height * 2), 0)
    lit = Image.new('L', big.size, 0)
    d, e = ImageDraw.Draw(big), ImageDraw.Draw(lit)
    for (x0, y0), (x1, y1) in lines:
        d.line((x0 * 2, y0 * 2, x1 * 2, y1 * 2), fill=255, width=3)
        e.line((x0 * 2 + 4, y0 * 2 + 4, x1 * 2 + (4 if x0 == x1 else -4), y1 * 2 + (-4 if x0 == x1 else 4)), fill=255, width=2)
    a = np.asarray(im, float)
    k, l = (np.asarray(v.resize(im.size, Image.LANCZOS), float)[..., None] / 255 for v in (big, lit))
    im.paste(Image.fromarray(np.uint8(np.clip(a * (1 - .5 * k) + 16 * l, 0, 255))))


def main():
    os.makedirs(OUT, exist_ok=True)
    for scene, jobs in JOBS.items():
        im = Image.open(os.path.join(SRC, f'bg-loop-{scene}.jpg')).convert('RGB')
        for job in jobs:
            lay(im, *job)
        if scene == 25:
            plates(im, (162, 232, 318, 650))
        if scene == 26:  # 길 한가운데 이어 붙는 줄(난간 밑단)은 다음 장의 윗머리를 접어 올려 녹인다
            fold, m = im.crop((168, 0, 316, 52)).transpose(Image.FLIP_TOP_BOTTOM), Image.new('L', (148, 52), 0)
            for k in range(52):
                ImageDraw.Draw(m).line((8, k, 139, k), fill=min(255, round(k / 30 * 255)))
            im.paste(fold, (168, im.height - 52), m.filter(ImageFilter.GaussianBlur(3)))
            a = np.asarray(im, float).copy()         # 문턱의 검은 가로줄: 위아래 바닥을 서로 번지게 이어 길이 끊기지 않게 한다
            top, low = a[288:296, 158:326].mean(0), a[326:332, 158:326].mean(0)
            k = np.linspace(0, 1, 34)[:, None, None]
            side = np.clip(np.minimum(np.arange(168), np.arange(168)[::-1]) / 14, 0, 1)[None, :, None]
            a[294:328, 158:326] = a[294:328, 158:326] * (1 - side) + (top * (1 - k) + low * k) * side
            im = Image.fromarray(np.uint8(np.clip(a, 0, 255)))
        if scene in (25, 26):
            im = calm(im, gain=2.1 if scene == 26 else 1.0)
        if scene == 26:
            seams(im)
        path = os.path.join(OUT, f'bg-{scene}.webp')
        im.save(path, quality=97 if scene in (25, 26) else 90, method=6)
        print(scene, im.size, os.path.getsize(path))


if __name__ == '__main__':
    main()
