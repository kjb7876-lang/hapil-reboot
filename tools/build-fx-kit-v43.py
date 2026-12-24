#!/usr/bin/env python3
"""먹 효과 그림 한 벌(시계판·시곗바늘·톱니·먹 튐·번개·붓 화살·파편·연기)을 원화 시트에서 오려 한 장으로 굽는다.

윤서하의 시계 폭풍과 두 영웅의 탄, 맞는 순간의 튐이 코드로 그은 선과 삼각형이라 판화 같은 보스 그림 옆에서 도형으로 읽혔다.
원화는 바탕이 빈 먹 그림 시트(사용자 AI 생성, 저장소 밖 작업 폴더)이고 게임에는 구운 결과만 넣는다.

  python3 tools/build-fx-kit-v43.py <원화 폴더…>   # media/arcade-v43-ink/fx-kit.webp 와 src/ink-fx-v43.js 의 칸 표를 고친다
  python3 tools/build-fx-kit-v43.py --check        # 구운 그림의 칸마다 내용이 있고 칸 밖으로 넘치지 않았는지 본다

알파는 먹의 진하기, 밝기는 물건의 결(쇠의 광택)이다. 이름 뒤에 ~ 가 붙은 칸은 그 그림의 한지 테(어두운 배경에서 받쳐 준다).
"""
import importlib.util
import os
import re
import sys

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'media/arcade-v43-ink/fx-kit.webp')
TABLE = os.path.join(ROOT, 'src/ink-fx-v43.js')
INK, PAPER = (30, 26, 24), (246, 239, 222)
WIDE, PAD = 1024, 4

sys.dont_write_bytecode = True  # 오려 내는 함수는 솟는 그림 도구와 같은 것을 쓴다
spec = importlib.util.spec_from_file_location('riser_art', os.path.join(ROOT, 'tools/build-riser-art-v43.py'))
art = importlib.util.module_from_spec(spec)
spec.loader.exec_module(art)

# 이름: (행, 열, 높이(px), 축(가로·세로 비율), 옵션). solid=쇠붙이처럼 꽉 찬 물건(밝은 결도 불투명하게), rim=한지 테 칸을 함께 굽는다,
# point=잘린 윗머리를 뾰족하게, tail=(어디부터, 어디까지) 꼬리를 마르듯 지운다, slim=화살 미늘을 깎아 붓 창으로
CELLS = {
    'dial': (0, 0, 250, (.5, .5), {}),
    'gear': (0, 3, 236, (.5, .5), dict(solid=True)),
    'minute': (0, 1, 356, (.5, .925), dict(solid=True, rim=True)),
    'hour': (0, 2, 250, (.5, .915), dict(solid=True, rim=True)),
    'burst': (1, 0, 250, (.5, .5), {}),
    'slash': (1, 1, 250, (.5, .5), {}),
    'splat': (1, 2, 150, (.5, .5), dict(rim=True)),
    'bolt': (2, 0, 236, (.5, .5), dict(rim=True, point=True)),
    'needle': (0, 1, 356, (.5, .4), dict(solid=True, rim=True, tail=(.4, .8))),
    'lance': (2, 1, 260, (.5, .3), dict(rim=True, slim=True)),
    'smoke': (2, 3, 200, (.5, .5), {}),
}
SHARDS = 5  # 파편은 큰 것부터 하나씩 따로 오린다
SHARD_LONG = 84


def grab(gray, shape, opt):
    """(먹의 진하기, 결 밝기) 두 장."""
    alpha = art.ink(gray)
    if opt.get('solid'):
        body = shape.point(lambda v: 0 if v < 40 else min(255, round((v - 40) * 1.25)))
        alpha = Image.fromarray(np.maximum(np.asarray(alpha), np.asarray(body)))
    tone = np.asarray(gray, np.float32)
    return alpha, Image.fromarray(np.clip(tone * .9, 0, 200).astype(np.uint8))


def point(alpha):
    """붓이 처음 닿은 자리처럼 위쪽 잘린 끝을 비스듬히 뾰족하게 깎는다(앞머리)."""
    a = np.asarray(alpha, np.float32)
    h, w = a.shape
    top = np.nonzero(a[2] > 90)[0]
    if not len(top):
        return alpha
    x0, x1 = top.min(), top.max()
    yy, xx = np.mgrid[0:h, 0:w]
    u = np.clip((xx - x0) / max(1, x1 - x0), 0, 1)
    keep = np.clip((yy - (.17 * h) * (1 - u) ** 1.3 - 2) / 5, 0, 1)
    return Image.fromarray((a * keep).astype(np.uint8))


def slim(alpha):
    """화살촉 양옆 미늘을 깎는다. 기호 화살표가 아니라 앞이 뾰족한 붓 획으로 읽히게."""
    a = np.asarray(alpha, np.float32)
    h, w = a.shape
    yy, xx = np.mgrid[0:h, 0:w]
    y = yy / h
    room = w * (.02 + .17 * np.clip(y / .13, 0, 1) ** .8 + .33 * np.clip((y - .22) / .3, 0, 1))
    keep = np.clip((room - np.abs(xx - (w - 1) / 2)) / 2.5 + .5, 0, 1)
    return Image.fromarray((a * keep).astype(np.uint8))


def tail(alpha, start, stop):
    """날아가는 물건의 꼬리: 자루가 가늘어지며 마른 붓처럼 사라진다."""
    a = np.asarray(alpha, np.float32)
    h, w = a.shape
    yy, xx = np.mgrid[0:h, 0:w]
    u = np.clip((yy / h - start) / (stop - start), 0, 1)
    room = w * .5 * (1 - .82 * u)
    keep = np.clip((room - np.abs(xx - (w - 1) / 2)) / 2 + .5, 0, 1) * (1 - u ** 1.6)
    return Image.fromarray((a * keep).astype(np.uint8))


def scaled(layers, height):
    k = height / layers[0].height
    return [im.resize((max(1, round(im.width * k)), height), Image.LANCZOS) for im in layers]


def colour(alpha, tone, base):
    """먹빛 바탕에 결 밝기를 얹는다. 한지색으로 물들일 때도 결이 남도록 밝기를 그대로 둔다."""
    t = np.asarray(tone, np.float32)[..., None]
    rgb = np.array(base, np.float32) + t * np.array([.62, .6, .56], np.float32)
    out = np.dstack([np.clip(rgb, 0, 255), np.asarray(alpha, np.float32)[..., None]])
    return Image.fromarray(out.astype(np.uint8), 'RGBA')


def framed(im, pad):
    """테가 칸 밖으로 잘리지 않게 여백을 둘러 준다."""
    out = Image.new(im.mode, (im.width + pad * 2, im.height + pad * 2), 0)
    out.paste(im, (pad, pad))
    return out


def collect(folders):
    sheet = art.find(folders, 'time')
    items = []
    for name, (row, col, height, pivot, opt) in CELLS.items():
        gray, shape = art.cut(*sheet, row, col, (4, 3))
        alpha, tone = scaled(grab(gray, shape, opt), height)
        if opt.get('point'):
            alpha = point(alpha)
        if opt.get('slim'):
            alpha = slim(alpha)
        if opt.get('tail'):
            alpha = tail(alpha, *opt['tail'])
            box = (0, 0, alpha.width, round(alpha.height * opt['tail'][1]))
            alpha, tone = alpha.crop(box), tone.crop(box)
            pivot = (pivot[0], pivot[1] / opt['tail'][1])
        items.append((name, colour(alpha, tone, INK), pivot))
        if opt.get('rim'):
            body = framed(alpha.point(lambda v: min(255, max(0, v - 24) * 2)), 8)  # 꼬리가 옅어지는 만큼 테도 옅어진다
            wide = body.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MaxFilter(11)).filter(ImageFilter.GaussianBlur(1.8))
            rim = Image.new('RGBA', wide.size, PAPER + (0,))
            rim.putalpha(wide)
            half = rim.resize((rim.width // 2, rim.height // 2), Image.BOX)  # 부드러운 테라 반 크기면 충분하다
            w, h = alpha.size
            items.append((name + '~', half, ((pivot[0] * w + 8) / (w + 16), (pivot[1] * h + 8) / (h + 16))))
    gray, shape = art.cut(*sheet, 2, 2, (4, 3))
    lab, n = art.label(np.asarray(shape.resize((shape.width // 2, shape.height // 2), Image.BOX)) > 90)
    big = np.argsort(-np.bincount(lab.ravel())[1:])[:SHARDS] + 1
    for i, k in enumerate(big):
        ys, xs = np.nonzero(lab == k)
        box = (xs.min() * 2, ys.min() * 2, xs.max() * 2 + 2, ys.max() * 2 + 2)
        only = Image.fromarray(((lab == k) * 255).astype(np.uint8)).resize(gray.size, Image.NEAREST).filter(ImageFilter.MaxFilter(3))
        g = Image.composite(gray, Image.new('L', gray.size, 255), only).crop(box)
        s = Image.composite(shape, Image.new('L', shape.size, 0), only).crop(box)
        layers = grab(g, s, dict(solid=True))
        longest = max(layers[0].size)
        alpha, tone = scaled(layers, max(1, round(layers[0].height * SHARD_LONG / longest)))
        items.append(('shard%d' % i, colour(alpha, tone, INK), (.5, .5)))
    return items


def pack(items):
    """키 큰 것부터 줄 맞춰 채운다."""
    order = sorted(items, key=lambda it: (-it[1].height, -it[1].width))
    shelves, cells = [], {}
    for name, im, pivot in order:
        for s in shelves:
            if s['h'] >= im.height and s['x'] + im.width + PAD <= WIDE:
                break
        else:
            s = dict(x=PAD, y=(shelves[-1]['y'] + shelves[-1]['h'] + PAD) if shelves else PAD, h=im.height)
            shelves.append(s)
        cells[name] = (s['x'], s['y'], im.width, im.height, round(pivot[0] * im.width, 1), round(pivot[1] * im.height, 1))
        s['x'] += im.width + PAD
    high = shelves[-1]['y'] + shelves[-1]['h'] + PAD
    sheet = Image.new('RGBA', (WIDE, (high + 7) // 8 * 8), INK + (0,))
    for name, im, _ in items:
        sheet.paste(im, cells[name][:2])
    return sheet, cells


def table(cells, size):
    names = [n for n, _, _ in sorted(((n, 0, 0) for n in cells), key=lambda v: v[0])]
    row = lambda n: "%s:[%s]" % (n if re.fullmatch(r'\w+', n) else "'%s'" % n, ','.join(('%g' % v) for v in cells[n]))
    return '/* cells */{%s}/* end */,SIZE=[%d,%d]' % (','.join(row(n) for n in names), *size)


def main(argv):
    if '--check' in argv:
        text = open(TABLE, encoding='utf8').read()
        body = re.search(r'/\* cells \*/\{(.*?)\}/\* end \*/,SIZE=\[(\d+),(\d+)\]', text, re.S)
        im = Image.open(OUT).convert('RGBA')
        assert im.size == (int(body.group(2)), int(body.group(3))), '그림 크기가 표와 다르다: %s' % (im.size,)
        a = np.asarray(im.getchannel('A'))
        seen = np.zeros(a.shape, bool)
        for name, nums in re.findall(r"'?(\w+~?)'?:\[([^\]]*)\]", body.group(1)):
            x, y, w, h = [int(float(v)) for v in nums.split(',')[:4]]
            assert (a[y:y + h, x:x + w] > 60).mean() > .04, name + ' 칸이 비었다'
            seen[y:y + h, x:x + w] = True
        assert (a[~seen] > 24).sum() == 0, '칸 밖에 그림이 있다'
        print('fx-kit 이상 없음', im.size, '%d KB' % (os.path.getsize(OUT) // 1024))
        return 0
    sheet, cells = pack(collect([a for a in argv if not a.startswith('--')]))
    sheet.save(OUT, quality=84, alpha_quality=90, method=6)
    if os.path.exists(TABLE):
        text = open(TABLE, encoding='utf8').read()
        text = re.sub(r'/\* cells \*/\{.*?\}/\* end \*/,SIZE=\[\d+,\d+\]', lambda _: table(cells, sheet.size), text, flags=re.S)
        open(TABLE, 'w', encoding='utf8').write(text)
    print(sheet.size, '%d KB' % (os.path.getsize(OUT) // 1024))
    for n in sorted(cells):
        print('  %-9s %s' % (n, cells[n]))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
