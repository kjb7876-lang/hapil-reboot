#!/usr/bin/env python3
"""흐리거나 네모로 잘려 있던 무기 탄 그림 7종의 새 원화를 자른다(12-24 AAA 점검).

주사기·전극·탄피는 같은 73x19 깃털 조각을 나눠 쓰고 있었고, 승용차와 신호등은 배경이 붙은 네모 조각이었으며,
해골과 악마 손은 코드로 그린 도형이었다. 사용자의 다른 저장소(hapil1, m0)와 작업 폴더에 있는 원화에서
한 점씩 오려 media/weapon-v13/ 에 둔다. 게임용 그림은 tools/build-arcade-art-v43.py 가 이 원화로 다시 굽는다.
긴 무기는 끝이 오른쪽(+x, 날아가는 쪽)을 보게 돌려 둔다. 신호등만 똑바로 선다.

실행: python3 tools/cut-weapon-props-v43.py <hapil1 경로> <m0 경로> <keep2.png 경로>
"""
import os
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter

OUT = 'media/weapon-v13'


def polygon(size, points, soft=1.2):
    """points 안쪽만 남기는 마스크. 가장자리는 soft px 만큼 부드럽다."""
    mask = Image.new('L', size, 0)
    ImageDraw.Draw(mask).polygon(points, fill=255)
    return mask.filter(ImageFilter.GaussianBlur(soft)) if soft else mask


def keep(im, mask):
    im = im.copy()
    im.putalpha(ImageChops.multiply(im.getchannel('A'), mask))
    return im


def no_smoke(im):
    """주사기 둘레의 옅은 초록 연기를 걷는다(반투명하고 초록이 두드러진 점)."""
    r, g, b, a = im.split()
    green = ImageChops.subtract(g, ImageChops.lighter(r, b)).point(lambda v: 255 if v > 26 else 0)
    thin = a.point(lambda v: 255 if v < 232 else 0)
    im.putalpha(ImageChops.subtract(a, ImageChops.multiply(green, thin)))
    return im


def trim(im, long):
    box = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    im = im.crop(box)
    k = long / max(im.size)
    return im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS) if k < 1 else im


def syringe(hapil1):
    im = Image.open(hapil1 + '/assets/generated-v31342-rc39/poison_syringe_volley.png').convert('RGBA')
    # 가운데 주사기: 고리 (420,110) → 바늘 끝 (1268,818). 축을 눕힌 뒤 부품마다 너비를 달리해 오린다.
    im = no_smoke(im).rotate(39.86, resample=Image.BICUBIC, center=(420, 110), translate=(100, 200))
    y = 310
    line = [(415, 88), (610, 90), (612, 52), (740, 60), (775, 118), (890, 104), (940, 90), (1170, 88), (1290, 72),
            (1420, 46), (1640, 5)]
    points = [(x, y - w) for x, w in line] + [(x, y + w) for x, w in reversed(line)]
    return keep(im, polygon(im.size, points))


def casing(m0):
    return Image.open(m0 + '/r96/runtime-text/assets/r105/drive/prop-casing.webp').convert('RGBA').rotate(
        -36.5, resample=Image.BICUBIC, expand=True)


def hand(m0):
    im = Image.open(m0 + '/r96/runtime-text/assets/r105/props/dist02-hands.webp').convert('RGBA')
    im = keep(im, polygon(im.size, [(150, 40), (232, -4), (300, -4), (392, 70), (392, 128), (330, 172), (326, 232),
                                    (318, 262), (322, 420), (232, 420), (222, 300), (205, 262), (178, 262), (150, 190)]))
    return im.rotate(-90, expand=True)


def skull(hapil1):
    im = Image.open(hapil1 + '/assets/vfx/generated/v389/boss-demon-skull-projectile.webp').convert('RGBA')
    return im.rotate(24, resample=Image.BICUBIC, expand=True)  # 불꼬리가 뒤(왼쪽)로 곧게 눕게


def signal(hapil1):
    return Image.open(hapil1 + '/assets/props/v290/shattered_blue_signal.webp').convert('RGBA')


def sedan():
    sheet = Image.open('media/phase2-v43/executor-sedan-fall-r1.webp').convert('RGBA')
    w, h = sheet.width // 6, sheet.height // 4
    im = sheet.crop((3 * w, 2 * h, 4 * w, 3 * h)).rotate(90, expand=True)  # 앞머리(아래)가 오른쪽을 보게
    box = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    im = im.crop(box)
    im = im.resize((im.width * 2, im.height * 2), Image.LANCZOS)
    return im.filter(ImageFilter.UnsharpMask(2.2, 90, 2))


def electrode(keep2):
    """전극 원판 하나와 그 전선. 흰 종이 바탕은 어두운 만큼만 남겨 걷고, 원판 안은 통째로 남긴다."""
    sheet = Image.open(keep2).convert('RGB')
    w, h = sheet.width // 4, sheet.height // 3
    k = w / 320
    im = sheet.crop((w, 2 * h, 2 * w, 3 * h))
    dark = im.convert('L').point(lambda v: max(0, min(255, round((238 - v) * 4))))
    pad = Image.new('L', im.size, 0)
    ImageDraw.Draw(pad).ellipse([k * v for v in (170, 57, 275, 143)], fill=255)
    pad = pad.filter(ImageFilter.GaussianBlur(1.2))
    near = polygon(im.size, [(k * x, k * y) for x, y in [(160, 50), (285, 50), (285, 150), (200, 152), (152, 160), (152, 172),
                                                          (218, 210), (214, 226), (190, 216), (126, 180), (126, 140), (168, 112)]], 0)
    im = im.convert('RGBA')
    im.putalpha(ImageChops.multiply(ImageChops.lighter(dark, pad), near))
    return im.rotate(-32, resample=Image.BICUBIC, expand=True)


def main():
    hapil1, m0, keep2 = sys.argv[1:4]
    os.makedirs(OUT, exist_ok=True)
    made = {'syringe': (syringe(hapil1), 420), 'casing': (casing(m0), 260), 'hand': (hand(m0), 400),
            'skull': (skull(hapil1), 400), 'signal': (signal(hapil1), 400), 'sedan': (sedan(), 300),
            'electrode': (electrode(keep2), 300)}
    for name, (im, long) in made.items():
        im = trim(im, long)
        path = '%s/%s.webp' % (OUT, name)
        im.save(path, 'WEBP', quality=88, method=6)
        print(path, im.size, os.path.getsize(path))


if __name__ == '__main__':
    main()
