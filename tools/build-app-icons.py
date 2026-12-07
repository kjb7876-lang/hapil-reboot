#!/usr/bin/env python3
"""앱 아이콘 원본 한 장(media/icons/source/app-icon-1254.png)에서 게임 묶음이 쓰는 모든 크기를 만든다.

  웹     media/icons/  favicon.ico(16·32·48), icon-32/192/512.png, apple-touch-icon.png(180),
                       maskable-192/512.png(안전 영역 80% 안에 그림)
  안드로이드 app/android/.../mipmap-*/ic_launcher(.png|_round.png|_foreground.png)
  iOS    app/ios-icons/AppIcon.appiconset/ (Capacitor ios 폴더를 만들 때 그대로 옮긴다)
  스토어  media/icons/store-512.png(구글 플레이), AppIcon 1024(애플, 알파 없음)

하트의 인주색은 손대지 않는다(크기만 줄인다). 사용: python3 tools/build-app-icons.py
"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'media/icons/source/app-icon-1254.png')
WEB = os.path.join(ROOT, 'media/icons')
RES = os.path.join(ROOT, 'app/android/app/src/main/res')
IOS = os.path.join(ROOT, 'app/ios-icons/AppIcon.appiconset')
PAPER = (242, 213, 179)  # 원본 가장자리 한지 색의 가운데값. 안드로이드 배경색·웹 manifest 와 같다.


def paper_of(im):
    w, h = im.size
    px = []
    for x in range(0, w, 7):
        for y in (3, h - 4):
            px.append(im.getpixel((x, y)))
            px.append(im.getpixel((y, x)))
    px.sort(key=sum)
    return px[len(px) // 2]


def fit(im, size):
    return im.resize((size, size), Image.LANCZOS)


def small(im, size):
    """16~48px 는 바깥 붓 고리가 뭉개지므로 가운데만 써서 하트와 날개를 크게 보인다(16px 는 더 좁게)."""
    w = im.size[0]
    m = int(w * (.19 if size <= 16 else .07))
    return fit(im.crop((m, m, w - m, w - m)), size)


def padded(im, size, scale, paper):
    """잘려 나가는 가면(원·둥근 네모) 안에 그림 전체가 들어가게 한지색 바탕 가운데에 scale 배로 얹는다.
    그림 가장자리는 부드럽게 녹여 네모난 경계가 보이지 않게 한다."""
    big = 4
    S = size * big
    base = Image.new('RGB', (S, S), paper)
    art = fit(im, int(S * scale))
    a = art.size[0]
    mask = Image.new('L', (a, a), 0)
    ImageDraw.Draw(mask).ellipse((a * .02, a * .02, a * .98, a * .98), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(a * .03))
    base.paste(art, ((S - a) // 2, (S - a) // 2), mask)
    return base.resize((size, size), Image.LANCZOS)


def rounded(im, radius_ratio):
    s = im.size[0]
    big = 4
    mask = Image.new('L', (s * big, s * big), 0)
    r = int(s * big * radius_ratio)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, s * big - 1, s * big - 1), r, fill=255)
    out = im.convert('RGBA')
    out.putalpha(mask.resize((s, s), Image.LANCZOS))
    return out


def save(im, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path, optimize=True)
    return path


def main():
    src = Image.open(SRC).convert('RGB')
    paper = paper_of(src)
    if max(abs(a - b) for a, b in zip(paper, PAPER)) > 6:
        sys.exit('paper colour drifted: %r — PAPER 와 manifest·안드로이드 배경색을 함께 고친다' % (paper,))
    made = []
    # 웹
    for s in (192, 512):
        made.append(save(fit(src, s), os.path.join(WEB, 'icon-%d.png' % s)))
        made.append(save(padded(src, s, .80, PAPER), os.path.join(WEB, 'maskable-%d.png' % s)))
    made.append(save(small(src, 32), os.path.join(WEB, 'icon-32.png')))
    made.append(save(fit(src, 180), os.path.join(WEB, 'apple-touch-icon.png')))
    made.append(save(fit(src, 512), os.path.join(WEB, 'store-512.png')))
    ico = os.path.join(WEB, 'favicon.ico')
    small(src, 48).save(ico, sizes=[(16, 16), (32, 32), (48, 48)], append_images=[small(src, 16), small(src, 32)])
    made.append(ico)
    # 안드로이드: 옛 런처(네모 둥근 모서리·원)와 적응형 전경(108dp 중 가운데 66dp 가 안전 영역)
    for name, px in (('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)):
        d = os.path.join(RES, 'mipmap-' + name)
        made.append(save(rounded(fit(src, px), .18), os.path.join(d, 'ic_launcher.png')))
        made.append(save(rounded(padded(src, px, .88, PAPER), .5), os.path.join(d, 'ic_launcher_round.png')))
        made.append(save(padded(src, px * 108 // 48, .64, PAPER), os.path.join(d, 'ic_launcher_foreground.png')))
    # iOS: 알파 없는 네모(모서리는 기기가 깎는다)
    images = []
    for pt, scales, idiom in ((20, (2, 3), 'iphone'), (29, (2, 3), 'iphone'), (40, (2, 3), 'iphone'), (60, (2, 3), 'iphone'),
                              (20, (1, 2), 'ipad'), (29, (1, 2), 'ipad'), (40, (1, 2), 'ipad'), (76, (1, 2), 'ipad'), (83.5, (2,), 'ipad'),
                              (1024, (1,), 'ios-marketing')):
        for sc in scales:
            px = int(round(pt * sc))
            fn = 'AppIcon-%d.png' % px
            p = os.path.join(IOS, fn)
            if not os.path.exists(p) or p not in made:
                made.append(save(fit(src, px) if px > 48 else small(src, px), p))
            images.append({'size': '%gx%g' % (pt, pt), 'idiom': idiom, 'filename': fn, 'scale': '%dx' % sc})
    with open(os.path.join(IOS, 'Contents.json'), 'w') as f:
        json.dump({'images': images, 'info': {'version': 1, 'author': 'xcode'}}, f, indent=2)
        f.write('\n')
    print('icons: %d files, paper %r' % (len(set(made)), paper))


if __name__ == '__main__':
    main()
