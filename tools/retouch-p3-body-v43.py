#!/usr/bin/env python3
"""25스테이지 보스(p3_body) 머리판의 고리 넷을 한 줄 눈(슬릿)으로 고친다.

나란한 고리 넷은 실제 자동차 상표처럼 읽혔다(12-24 화면 심사). 같은 로봇의 가슴에 이미 있는 한 줄 빛과 같은 말로 바꾼다.
원본 그림은 그대로 두고 고친 사본(media/boss-art-v43/p3_body-slit-*.webp)을 새로 쓴다. 그 뒤
  python3 tools/build-arcade-art-v43.py --only p3_body
"""
import math
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'media/boss-art-v43'
# 원본, 칸 너비, (고리 넷의 가운데 x, y, 기울기°) × 프레임. 고리 묶음의 반너비·반높이는 칸 너비에 비례한다.
SHEETS = {
    'down': ('media/boss-art-v43/p3_body-down.webp', 256, [(128.4, 121.3, 0), (128.6, 119.2, 0), (128.4, 123.1, 0), (127.2, 119.6, 0)]),
    'attack': ('media/boss-art-v43/p3_body-attack.webp', 256, [(127.5, 115.7, 0), (130.4, 121.6, 0), (130.4, 124.5, 0), (126.9, 121.6, 0)]),
    'hit': ('media/drive-v43/cx0190/p3_body-hit.webp', 320, [(159.9, 88.0, 0), (164.2, 85.9, -14), (161.2, 89.2, 0), (158.2, 82.6, -4.7)]),
    'death': ('media/drive-v43/cx0190/p3_body-death.webp', 320, [(164.0, 83.6, 0), (183.4, 78.2, 15.3), (182.6, 125.5, 16.3)]),
}
SS = 4


def reach(cell):
    return (15.5, 4.6) if cell == 256 else (25.5, 6.9)


def bright(px):
    r, g, b, a = px
    return a > 160 and b - r > 60 and g > 110


def refine(im, cx, cy, ang, rx, ry):
    """눈으로 잡은 가운데를 밝은 고리 화소의 무게 중심으로 다듬는다."""
    c, s, x0, y0 = math.cos(math.radians(ang)), math.sin(math.radians(ang)), cx, cy
    for _ in range(3):
        sx = sy = n = 0
        for y in range(int(cy - rx), int(cy + rx) + 2):
            for x in range(int(cx - rx) - 2, int(cx + rx) + 3):
                u, v = (x + .5 - cx) * c + (y + .5 - cy) * s, -(x + .5 - cx) * s + (y + .5 - cy) * c
                if abs(u) <= rx and abs(v) <= ry and bright(im.getpixel((x, y))):
                    sx += x + .5
                    sy += y + .5
                    n += 1
        if n < 12:
            break
        cx, cy = sx / n, sy / n
    # 한쪽 고리가 바깥 테에 붙은 칸에서는 무게 중심이 쏠린다 → 눈으로 잡은 자리에서 멀리 가지 않는다
    return min(max(cx, x0 - 1.2), x0 + 1.2), min(max(cy, y0 - 1.2), y0 + 1.2)


def shape(size, cx, cy, ang, pts):
    m = Image.new('L', (size[0] * SS, size[1] * SS), 0)
    c, s = math.cos(math.radians(ang)), math.sin(math.radians(ang))
    ImageDraw.Draw(m).polygon([((cx + x * c - y * s) * SS, (cy + x * s + y * c) * SS) for x, y in pts], fill=255)
    return m.resize(size, Image.LANCZOS)


def oval(rx, ry, n=48):
    return [(rx * math.cos(i / n * math.tau), ry * math.sin(i / n * math.tau)) for i in range(n)]


def lens(rx, ry, n=24):
    up = [(-rx + 2 * rx * i / n, -ry * math.sin(math.pi * i / n) ** 1.25) for i in range(n + 1)]
    return up + [(x, -y) for x, y in reversed(up)]


def dark(im, cx, cy, ang, rx, ry):
    """고리 바로 바깥, 판 안쪽의 어두운 바탕색(중앙값)."""
    c, s, px = math.cos(math.radians(ang)), math.sin(math.radians(ang)), []
    for i in range(96):
        t = i / 96 * math.tau
        x, y = rx * math.cos(t), ry * math.sin(t)
        p = im.getpixel((round(cx + x * c - y * s), round(cy + x * s + y * c)))
        if p[3] > 200:
            px.append(p[:3])
    px.sort(key=sum)
    return px[len(px) // 4]


def retouch(frame, cx, cy, ang, rx, ry):
    cx, cy = refine(frame, cx, cy, ang, rx, ry)
    size, alpha = frame.size, frame.getchannel('A')
    base = Image.new('RGB', size, dark(frame, cx, cy, ang, rx + 1.2, ry + 1.4))
    rgb = frame.convert('RGB')
    cover = shape(size, cx, cy, ang, oval(rx + 1.4, ry + 1.2)).filter(ImageFilter.GaussianBlur(.7))
    rgb.paste(base, mask=cover)
    k = rx / 15.5
    glow = shape(size, cx, cy, ang, lens(rx * .98, ry * .62)).filter(ImageFilter.GaussianBlur(1.5 * k)).point(lambda v: int(v * .7))
    rgb.paste(Image.new('RGB', size, (18, 150, 152)), mask=glow)
    rgb.paste(Image.new('RGB', size, (44, 226, 222)), mask=shape(size, cx, cy, ang, lens(rx * .92, ry * .36)))
    rgb.paste(Image.new('RGB', size, (206, 255, 250)), mask=shape(size, cx, cy, ang, lens(rx * .6, ry * .15)))
    out = rgb.convert('RGBA')
    out.putalpha(alpha)
    # 고친 자리 밖은 원본 화소 그대로
    touched = ImageChops.lighter(cover, glow).point(lambda v: 255 if v else 0)
    return Image.composite(out, frame, touched), (cx, cy)


def main():
    for name, (src, cell, spots) in SHEETS.items():
        im = Image.open(ROOT / src).convert('RGBA')
        rx, ry = reach(cell)
        for i, (cx, cy, ang) in enumerate(spots):
            box = (i * cell, 0, (i + 1) * cell, im.height)
            fixed, at = retouch(im.crop(box), cx, cy, ang, rx, ry)
            im.paste(fixed, box)
            print(f'{name} #{i}: 가운데 {at[0]:.1f},{at[1]:.1f}')
        dest = OUT / f'p3_body-slit-{name}.webp'
        im.save(dest, 'WEBP', quality=92, method=6, exact=True)
        print(dest.relative_to(ROOT), dest.stat().st_size)
    return 0


if __name__ == '__main__':
    sys.exit(main())
