#!/usr/bin/env python3
"""솟는 먹 그림(src/arcade-v43.js 의 MOTIFS)을 원화 시트에서 오려 굽고, 판정 원을 그 그림에서 다시 뽑는다.

예전 그림은 코드로 그린 단순한 도형(src/ink-motifs-v43.js)이라 판화 같은 보스 그림 옆에서 아이콘처럼 보였다.
원화는 바탕이 비거나 흰 먹 그림 시트(사용자 AI 생성, 저장소 밖 작업 폴더)이고 게임에는 구운 결과만 넣는다.

  python3 tools/build-riser-art-v43.py <원화 폴더>            # 그림을 굽고 판정·폭 표를 고친다
  python3 tools/build-riser-art-v43.py <원화 폴더> --only 이름,이름
  python3 tools/build-riser-art-v43.py --check                # 구운 그림과 판정이 맞는지만 본다(원화 없이)

한 장 = 왼쪽 칸은 먹(알파가 먹의 진하기라 흰 데는 바탕이 비친다), 오른쪽 칸은 바깥 윤곽만 따라가는 한지 테.
칸 한 변은 그림 크기(size)의 2*SPAN 배이고 그림은 가운데 놓인다. 판정 원은 바깥 윤곽 안에만 놓는다.
던지는 큰 무기(ARMS)는 돌면서 날아오므로 도는 축을 칸 가운데 두고, 오른쪽 칸을 테가 아니라 꽉 찬 한지 몸으로 굽는다.
"""
import os
import re
import sys

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'media/arcade-v43-ink/risers')
ENGINE = os.path.join(ROOT, 'src/arcade-v43.js')
TABLE = os.path.join(ROOT, 'src/ink-risers-v43.js')
CELL, SPAN = 384, 1.15
INK, PAPER = (30, 26, 24), (246, 239, 222)
GRID = {'keep1': (3, 3)}  # 나머지 시트는 4x3

# 종류: (시트, 행, 열, 옵션). size=게임 크기, turn=세울 각도, hollow=속이 빈 그림(구멍을 판정에 넣지 않는다), reach=가장 긴 쪽의 반지름, fine=가는 그림(작은 원을 더 놓는다), below=칸 아래쪽을 여기까지만(아랫줄 물건이 올라온 칸)
KINDS = {
    'orchid': ('nature', 2, 1, dict(size=72, fine=True)),
    'plum': ('nature', 2, 0, dict(size=70, fine=True)),
    'bamboo': ('nature', 0, 0, dict(size=71)),
    'lotus': ('nature', 0, 1, dict(size=57)),
    'wave': ('nature', 0, 2, dict(size=62)),
    'cloud': ('nature', 0, 3, dict(size=62)),
    'mountain': ('nature', 1, 0, dict(size=83)),
    'sun': ('nature', 1, 1, dict(size=56)),
    'moon': ('nature', 1, 2, dict(size=62)),
    'flame': ('nature', 1, 3, dict(size=60)),
    'tree': ('nature', 2, 2, dict(size=88, fine=True)),
    'rose': ('nature', 2, 3, dict(size=71)),
    'skull': ('things', 0, 0, dict(size=55)),
    'crown': ('things', 0, 1, dict(size=62)),
    'key': ('things', 0, 2, dict(size=80, hollow=True, fine=True)),
    'bell': ('things', 0, 3, dict(size=60)),
    'mask': ('things', 1, 0, dict(size=52)),
    'chalice': ('things', 1, 1, dict(size=60)),
    'cauldron': ('things', 1, 2, dict(size=54)),
    'tomb': ('things', 1, 3, dict(size=74)),
    'glasses': ('things', 2, 0, dict(size=82)),
    'syringe': ('things', 2, 1, dict(size=88, hollow=True, fine=True)),
    'horn': ('things', 2, 2, dict(size=67)),
    'wing': ('things', 2, 3, dict(size=67)),
    'scythe': ('arms', 0, 0, dict(size=86, fine=True)),
    'sword': ('arms', 0, 3, dict(size=84, fine=True)),
    'spear': ('arms', 1, 0, dict(size=84, fine=True)),
    'candle': ('arms', 1, 1, dict(size=78, hollow=True, fine=True)),
    'tower': ('arms', 1, 2, dict(size=76)),
    'castle': ('arms', 1, 3, dict(size=86)),
    'lips': ('arms', 2, 0, dict(size=53)),
    'whirl': ('keep1', 2, 0, dict(size=64)),
    'web': ('keep1', 0, 1, dict(size=69)),
    'chain': ('keep1', 1, 0, dict(size=62, hollow=True, fine=True)),
    'vial': ('keep1', 2, 2, dict(size=52)),
    'heel': ('keep2', 1, 1, dict(size=68, hollow=True)),
    'coin': ('keep2', 1, 2, dict(size=46)),
    'book': ('keep3', 1, 0, dict(size=62)),
    'eye': ('keep3', 1, 3, dict(size=50, reach=.92, below=.95)),
    'hourglass': ('keep3', 2, 2, dict(size=60)),
    'gear': ('keep4', 2, 3, dict(size=54)),
    'mirror': ('keep5', 0, 0, dict(size=72)),
    'hexagram': ('keep5', 1, 0, dict(size=64)),
}
# 던지는 큰 무기: pivot=오려 낸 그림에서 도는 축의 자리(비율), long=무기 길이(엔진 WEAPON_LEN)에 맞출 변
ARMS = {
    'throw-scythe': ('arms', 0, 0, dict(pivot=(.355, .5), long='h', plate=True)),
    'throw-axe': ('arms', 0, 1, dict(pivot=(.387, .5), long='h', plate=True)),
    'throw-chakram': ('arms', 0, 2, dict(pivot=(.5, .5), long='h', plate=True, hollow=True)),
}


def label(mask):
    """이어진 덩어리에 번호를 매긴다(8방향, 작은 그림용)."""
    h, w = mask.shape
    out = np.zeros((h, w), np.int32)
    n = 0
    for y, x in zip(*np.nonzero(mask)):
        if out[y, x]:
            continue
        n += 1
        out[y, x] = n
        stack = [(y, x)]
        while stack:
            cy, cx = stack.pop()
            for ny in range(max(0, cy - 1), min(h, cy + 2)):
                for nx in range(max(0, cx - 1), min(w, cx + 2)):
                    if mask[ny, nx] and not out[ny, nx]:
                        out[ny, nx] = n
                        stack.append((ny, nx))
    return out, n


def find(folders, name):
    """시트의 밝기와 윤곽(바탕이 빈 시트만). 바탕이 빈 시트는 흰 종이에 얹어 본다."""
    path = next(p for p in (os.path.join(f, name + '.png') for f in folders) if os.path.exists(p))
    im = Image.open(path)
    if im.mode != 'RGBA':
        return im.convert('L'), None
    white = Image.new('RGBA', im.size, (255, 255, 255, 255))
    white.alpha_composite(im)
    return white.convert('L'), im.getchannel('A')


def cut(gray, shape, row, col, grid, below=1):
    """시트에서 한 칸의 물건만 남긴다. 이웃 칸에서 넘어온 조각은 무게중심으로 가른다."""
    q = 4
    small = lambda im: np.asarray(im.resize((im.width // q, im.height // q), Image.BOX))
    near = small(shape) > 60 if shape else small(gray) < 238
    near = Image.fromarray((near * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))
    lab, n = label(np.asarray(near) > 0)
    cols, rows = grid
    keep = np.zeros(lab.shape, bool)
    gy, gx = np.mgrid[0:lab.shape[0], 0:lab.shape[1]]
    here = (gy * rows // lab.shape[0] == row) & (gx * cols // lab.shape[1] == col) & (gy * rows / lab.shape[0] - row < below)
    for k in range(1, n + 1):
        ys, xs = np.nonzero(lab == k)
        if np.ptp(ys) > 1.15 * lab.shape[0] / rows or np.ptp(xs) > 1.15 * lab.shape[1] / cols:
            part, m = label((lab == k) & here)  # 이웃 물건과 먹 점으로 이어진 덩어리는 칸 경계에서 자르고 큰 몸만 남긴다
            sizes = np.bincount(part.ravel())
            keep |= part == 1 + int(sizes[1:].argmax()) if m else keep
        elif int(ys.mean() * rows / lab.shape[0]) == row and int(xs.mean() * cols / lab.shape[1]) == col:
            keep |= lab == k
    part, m = label(keep)
    sizes = np.bincount(part.ravel(), minlength=m + 1)
    for k in range(1, m + 1):  # 이웃 칸 물건의 끝이 넘어온 작은 조각은 버린다
        ys, xs = np.nonzero(part == k)
        edge = min(ys.min() - row * lab.shape[0] / rows, (row + 1) * lab.shape[0] / rows - ys.max(), xs.min() - col * lab.shape[1] / cols, (col + 1) * lab.shape[1] / cols - xs.max())
        if sizes[k] < .02 * sizes[1:].max() and edge < .1 * lab.shape[0] / rows:
            keep[part == k] = False
    mask = Image.fromarray((keep * 255).astype(np.uint8)).resize(gray.size, Image.NEAREST).filter(ImageFilter.MaxFilter(5))
    gray = Image.composite(gray, Image.new('L', gray.size, 255), mask)
    if shape:
        shape = ImageChops.multiply(shape, mask)
    box = (shape.point(lambda v: 255 if v > 90 else 0) if shape else gray.point(lambda v: 255 if v < 236 else 0)).getbbox()
    return gray.crop(box), shape.crop(box) if shape else None


def ink(gray):
    """밝기를 먹의 진하기로 바꾼다. 종이의 옅은 얼룩은 버리고 중간 먹은 조금 눌러 준다."""
    a = np.clip((247.0 - np.asarray(gray, np.float32)) / 215.0, 0, 1)
    a = np.clip((a - .03) / .97, 0, 1) ** .92
    return Image.fromarray((a * 255).round().astype(np.uint8))


def place(alpha, shape, opt):
    """그림을 칸에 맞춰 놓는다. 먹과 윤곽을 같은 자리에 같은 크기로."""
    layers = [im for im in (alpha, shape) if im]
    if opt.get('turn'):
        layers = [im.rotate(opt['turn'], resample=Image.BICUBIC, expand=True) for im in layers]
        box = layers[-1].point(lambda v: 255 if v > 26 else 0).getbbox()
        layers = [im.crop(box) for im in layers]
    w, h = layers[0].size
    unit = CELL / (2 * SPAN)
    k = 2 * unit * opt.get('reach', 1) / (h if opt.get('long') == 'h' else max(w, h))
    fx, fy = opt.get('pivot', (.5, .5))
    size = (max(1, round(w * k)), max(1, round(h * k)))
    at = (round(CELL / 2 - fx * size[0]), round(CELL / 2 - fy * size[1]))
    out = []
    for i, im in enumerate(layers):
        im = im.resize(size, Image.LANCZOS)
        if i == 0 and k > 1:
            im = im.filter(ImageFilter.UnsharpMask(1.6, 90, 2))
        elif i == 0:
            im = im.filter(ImageFilter.UnsharpMask(1.1, 70, 2))
        cell = Image.new('L', (CELL, CELL), 0)
        cell.paste(im, at)
        out.append(cell)
    return out[0], out[1] if len(out) > 1 else None


def solid(alpha, hollow, shape=None):
    """바깥에서 닿을 수 없는 자리까지 메운 몸. hollow 면 큰 구멍은 비워 둔다."""
    m = alpha.point(lambda v: 255 if v > 40 else 0)
    if shape:
        m = ImageChops.lighter(m, shape.point(lambda v: 255 if v > 120 else 0))
    m = m.filter(ImageFilter.MaxFilter(5))
    pad = Image.new('L', (m.width + 2, m.height + 2), 0)
    pad.paste(m, (1, 1))
    if hollow:
        return m.filter(ImageFilter.MinFilter(3))
    ImageDraw.floodfill(pad, (0, 0), 128)
    body = pad.crop((1, 1, m.width + 1, m.height + 1)).point(lambda v: 0 if v == 128 else 255)
    return body.filter(ImageFilter.MinFilter(5))


def rim(body):
    """바깥 윤곽만 따라가는 한지 테. 안쪽은 비워 바탕이 비치게 둔다."""
    wide = body.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(1.6))
    return ImageChops.multiply(wide, ImageChops.invert(body.filter(ImageFilter.GaussianBlur(.8))))


def plate(body):
    """꽉 찬 한지 몸과 그 테. 돌며 날아오는 무기는 바탕이 비치면 읽기 어렵다."""
    return body.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1.2))


def circles(body, limit=11, least=.022, small=.07, spill=.045):
    """몸을 채우는 원들. 새로 덮는 넓이가 가장 큰 원부터 고르고, 몸 밖으로는 거의 나가지 않는다."""
    n = 128
    inside = np.asarray(body.resize((n, n), Image.BOX), np.float64) / 255
    outside, left, total = 1 - inside, inside.copy(), inside.sum()
    unit = n / (2 * SPAN)
    yy, xx = np.mgrid[0:n, 0:n]
    yy, xx = np.minimum(yy, n - yy), np.minimum(xx, n - xx)
    discs = []
    for r in np.linspace(.9, small, 34):
        d = (np.hypot(yy, xx) <= r * unit).astype(np.float64)
        f = np.fft.rfft2(d)
        over = np.fft.irfft2(np.fft.rfft2(outside) * f, (n, n)) / d.sum()
        discs.append((r, f, over <= spill))
    gy, gx = np.mgrid[0:n, 0:n]
    out = []
    while len(out) < limit:
        best = None
        spec = np.fft.rfft2(left)
        for r, f, fits in discs:
            gain = np.where(fits, np.fft.irfft2(spec * f, (n, n)), 0)
            k = int(gain.argmax())
            if best is None or gain.flat[k] > best[0]:
                best = (gain.flat[k], r, k // n, k % n)
        if best[0] < total * least:
            break
        _, r, cy, cx = best
        left[np.hypot(gy - cy, gx - cx) <= r * unit] = 0
        out.append([round((cx + .5) / unit - SPAN, 2), round((cy + .5) / unit - SPAN, 2), round(r * .95, 2)])
    return out, 1 - left.sum() / total


def covered(hit, size):
    """판정 원들이 덮는 넓이(px^2, 겹침은 한 번만)."""
    n = 220
    yy, xx = np.mgrid[0:n, 0:n] / n * 3 - 1.5
    m = np.zeros((n, n), bool)
    for x, y, r in hit:
        m |= np.hypot(xx - x, yy - y) <= r
    return m.mean() * 9 * size * size


def motif_line(text, kind):
    return re.search(r'\n    ' + kind + r':\{size:(\d+),hit:(\[\[.*?\]\])\}', text)


def fmt(v):
    s = ('%.2f' % v).rstrip('0').rstrip('.')
    return re.sub(r'^(-?)0\.', r'\1.', s) if s not in ('-0', '') else '0'


def bake(kind, folders):
    name, row, col, opt = KINDS.get(kind) or ARMS[kind]
    gray, shape = cut(*find(folders, name), row, col, GRID.get(name, (4, 3)), opt.get('below', 1))
    alpha, shape = place(ink(gray), shape, opt)
    body = solid(alpha, opt.get('hollow'), shape)
    pic = Image.new('RGBA', (CELL * 2, CELL), PAPER + (0,))
    left = Image.new('RGBA', (CELL, CELL), INK + (0,))
    left.putalpha(alpha)
    right = Image.new('RGBA', (CELL, CELL), PAPER + (0,))
    right.putalpha(plate(body) if opt.get('plate') else rim(body))
    pic.paste(left, (0, 0))
    pic.paste(right, (CELL, 0))
    os.makedirs(OUT, exist_ok=True)
    pic.save(os.path.join(OUT, kind + '.webp'), quality=82, alpha_quality=88, method=6)
    return body, opt


def main(argv):
    only = None
    if '--only' in argv:
        k = argv.index('--only')
        only = argv[k + 1].split(',')
        del argv[k:k + 2]
    check = '--check' in argv
    args = [a for a in argv if not a.startswith('--')]
    text = open(ENGINE, encoding='utf8').read()
    if check:
        bad = 0
        for kind in KINDS:
            f = os.path.join(OUT, kind + '.webp')
            alpha = Image.open(f).convert('RGBA').crop((0, 0, CELL, CELL)).getchannel('A')
            body = np.asarray(solid(alpha, KINDS[kind][3].get('hollow'))) > 0
            m = motif_line(text, kind)
            yy, xx = np.mgrid[0:CELL, 0:CELL] * (2 * SPAN / CELL) - SPAN
            on = np.zeros((CELL, CELL), bool)
            for x, y, r in eval(m.group(2)):
                on |= np.hypot(xx - x, yy - y) <= r
            air = (on & ~body).sum() / on.sum()
            cover = (on & body).sum() / body.sum()
            flag = air > .1 or cover < (.5 if KINDS[kind][3].get('fine') else .6)  # 가는 가지 끝은 판정에 없어도 된다(피하는 쪽에 너그럽게)
            bad += flag
            print('%-10s 허공 %4.1f%%  덮음 %4.1f%%%s' % (kind, air * 100, cover * 100, '  <-- 어긋남' if flag else ''))
        return 1 if bad else 0
    sizes = {}
    for kind in only or list(KINDS) + list(ARMS):
        body, opt = bake(kind, args)
        if kind in ARMS:
            print('%-14s 무기  파일 %d KB' % (kind, os.path.getsize(os.path.join(OUT, kind + '.webp')) // 1024))
            continue
        hit, cover = circles(body, 18, .009, .045) if opt.get('fine') else circles(body)
        m = motif_line(text, kind)
        old = eval(m.group(2))
        size = opt['size']
        a, b = covered(old, int(m.group(1))), covered(hit, size)
        box = body.getbbox()
        unit = CELL / (2 * SPAN)
        ext = [box[0] / unit - SPAN, box[1] / unit - SPAN, box[2] / unit - SPAN, box[3] / unit - SPAN]
        sizes[kind] = ext
        line = '\n    %s:{size:%d,hit:[%s]}' % (kind, size, ','.join('[%s]' % ','.join(fmt(v) for v in c) for c in hit))
        text = text[:m.start()] + line + text[m.end():]
        print('%-10s 원 %2d개 덮음 %3d%%  판정 넓이 %5d -> %5d (%+.0f%%)  파일 %d KB' % (
            kind, len(hit), cover * 100, a, b, (b / a - 1) * 100, os.path.getsize(os.path.join(OUT, kind + '.webp')) // 1024))
    open(ENGINE, 'w', encoding='utf8').write(text)
    if os.path.exists(TABLE):
        t = open(TABLE, encoding='utf8').read()
        m = re.search(r'/\* boxes \*/\{(.*?)\}/\* end \*/', t, re.S)
        now = dict(re.findall(r'(\w+):(\[[^\]]*\])', m.group(1)))
        for kind, e in sizes.items():
            now[kind] = '[%s]' % ','.join(fmt(v) for v in e)
        body = ','.join('%s:%s' % (k, now[k]) for k in KINDS if k in now)
        open(TABLE, 'w', encoding='utf8').write(t[:m.start()] + '/* boxes */{' + body + '}/* end */' + t[m.end():])
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
