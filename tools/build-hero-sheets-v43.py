#!/usr/bin/env python3
"""영웅 시트를 또렷하게 (12-31).

닷츠 CX-0195QA r2 영웅 시트(128칸, 커밋 ae6af91)는 전투 화면에서 두 배 넘게 늘어나 흐렸고, 몸 둘레에 4칸 두께의 검은 테가 구워져 있어 인형 스티커처럼 보였다.
원화 128칸 → ESRGAN(UpscalerJS esrgan-thick x4, MIT)으로 네 배 키운 조각을 받아, 검은 테를 절반으로 깎고 가장자리를 고른 붓선으로 다듬어 256칸 시트로 묶는다.
칸의 가운데(판정점)와 몸의 자리·크기는 그대로다.

쓰는 법: python3 tools/build-hero-sheets-v43.py <조각 폴더>   (조각: out-<영웅>-rgb-<칸>.png, out-<영웅>-a-<칸>.png, 80×128칸을 24칸 들여 자른 것)
"""
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageEnhance, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'media/arcade-v43-ink'
CELL, IN, X4 = 256, 24, 4
RIM = {'memory': 6, 'seoha': 7, 'seoha-b': 7}  # 네 배 그림에서 깎는 두께(px)


def curve(im, lo, hi):
    return im.point([round(255 * min(1, max(0, (v / 255 - lo) / (hi - lo)))) for v in range(256)])


def frame(src, hero, i):
    rgb = Image.open(src / f'out-{hero}-rgb-{i}.png').convert('RGB')
    a = curve(Image.open(src / f'out-{hero}-a-{i}.png').convert('L'), .35, .65)
    body = a.filter(ImageFilter.MinFilter(RIM[hero] * 2 + 1)).filter(ImageFilter.GaussianBlur(3.4))
    body = curve(body, .34, .56)
    # 속의 어두운 천과 팔이 테와 한 덩어리로 뭉치지 않게 중간 먹만 조금 밝힌다
    tone = rgb.point([round(255 * ((v / 255) ** .84)) for v in range(256)] * 3)
    tone = ImageEnhance.Contrast(tone).enhance(1.06).filter(ImageFilter.UnsharpMask(2.2, 70, 2))
    out = Image.new('RGBA', rgb.size)
    out.paste(tone, (0, 0))
    out.putalpha(body)
    cell = Image.new('RGBA', (CELL * 2, CELL * 2))
    cell.paste(out, (IN * X4, 0))
    # 곱한 알파로 줄여야 테 둘레에 밝은 실이 남지 않는다
    r, g, b, al = cell.split()
    pre = [ImageChops.multiply(c, al).resize((CELL, CELL), Image.LANCZOS) for c in (r, g, b)]
    al = al.resize((CELL, CELL), Image.LANCZOS)
    px = [p.load() for p in pre]
    ap = al.load()
    done = Image.new('RGBA', (CELL, CELL))
    d = done.load()
    for y in range(CELL):
        for x in range(CELL):
            v = ap[x, y]
            if v:
                d[x, y] = tuple(min(255, round(p[x, y] * 255 / v)) for p in px) + (v,)
    return done


def main():
    src = Path(sys.argv[1])
    for hero in RIM:
        sheet = Image.new('RGBA', (CELL * 8, CELL))
        for i in range(8):
            sheet.paste(frame(src, hero, i), (CELL * i, 0))
        path = OUT / f'hero-{hero}-sheet.webp'
        sheet.save(path, quality=90, method=6, alpha_quality=95)
        print(path.name, sheet.size, path.stat().st_size)


if __name__ == '__main__':
    main()
