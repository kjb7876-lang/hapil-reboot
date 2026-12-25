#!/usr/bin/env python3
"""보스 도록(보스 체험 화면)의 초상 52장을 굽는다.

전투에 쓰는 보스 그림(media/arcade-v43/manifest.json 의 source) 첫 칸을 크게 늘려 먹 농담으로 바꾼다.
얼굴 칸의 자리(FACE)는 여기서 재어 src/arcade-bossbook-v43.js 의 표에 적는다. 새로 만든 원화는 없다.

  PYTHONDONTWRITEBYTECODE=1 python3 tools/build-boss-book-v43.py [--only 2,20] [--preview 미리보기.jpg]
"""
import argparse, json, os, re
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, 'media', 'arcade-v43')
OUT = os.path.join(ROOT, 'media', 'arcade-v43-ink', 'bosses')
MODULE = os.path.join(ROOT, 'src', 'arcade-bossbook-v43.js')
INK = np.array([26, 22, 20], np.float32) / 255
PAPER = np.array([244, 236, 218], np.float32) / 255
TALL, PAD, ASPECT = 440, 14, .9  # 초상 높이, 번짐이 놓일 둘레, 얼굴 칸의 너비/높이

# 스테이지 차례대로 그 스테이지의 본보스(엔진의 segArt 와 같아야 한다: tests/arcade-v43-bossbook.test.cjs)
BOSSES = '''p1_tree violet p1_horn p1_chaser p1_comrade p1_gate balrog mask p1_staff lucifer
p2_demons p2_belphegor p2_leviathan p2_beelzebub asmodeus p2_greed p2_mammon p2_wrath pride p2_core
p3_legion p3_rampart controller controller_alt27 p3_body p3_gate goblin p4_knight insomnia
p5_cult p5_archon p5_common p5_grand p5_furnace p5_neuron p5_keeper p5_rings arbelia siren
chief_swarm p6_demons chief_alt50 p7_car p7_shadow p7_alarm executor
p8_chip p8_collective p8_brainwashed_elder rian cultist cultist_awake'''.split()

# 처음 등장하는 모습이 도록의 초상과 다른 스테이지: 등장 컷인(src/arcade-bosscut-v43.js)만 쓴다. 다음 모습을 미리 보여 주지 않게
FIRST = {10: 'p1_seraph', 27: 'goblin_alt31', 29: 'insomnia_alt34'}

# 저절로 찾은 얼굴 자리가 어긋나는 보스: 스테이지 → (가운데 x, 위 y, 칸 높이) — 초상 크기에 대한 비율. None 은 저절로
FIX = {2: (.62, None, .52), 20: (.5, .0, 1.0), 22: (.60, .02, .60), 25: (.5, .05, .9), 34: (.5, .1, .86),
       41: (.5, .05, .74), 42: (.42, None, .60), 43: (.5, .0, 1.0), 45: (.5, .02, .74), 38: (.41, None, .56), 46: (.56, None, .60)}

# 맞는 동작의 첫 칸이 평소 모습과 다른 보스: 전투 그림을 그대로 쓴다
KEEP = {'p2_mammon', 'lucifer'}


def blur(a, s):
    im = Image.fromarray(np.clip(a * 255, 0, 255).astype('uint8'))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(s)), dtype=np.float32) / 255


def smooth(a, b, x):
    x = np.clip((x - a) / (b - a), 0, 1)
    return x * x * (3 - 2 * x)


def noise(h, w, seed, layers):
    r, out, total = np.random.default_rng(seed), np.zeros((h, w), np.float32), 0
    for cell, k in layers:
        g = r.random((max(2, h // cell + 2), max(2, w // cell + 2)), dtype=np.float32)
        im = Image.fromarray((g * 255).astype('uint8')).resize((w, h), Image.BICUBIC)
        out += np.asarray(im, dtype=np.float32) / 255 * k
        total += k
    return out / total


def first_cell(name, manifest):
    entry = manifest[name + '.webp']
    sheet = Image.open(os.path.join(ROOT, entry['source'])).convert('RGBA')
    if sheet.width != sheet.height * 4 and abs(sheet.width / 4 / sheet.height - entry['cell'][0] / entry['cell'][1]) > .45:
        sheet = Image.open(os.path.join(ART, name + '.webp')).convert('RGBA')  # 원본 시트의 칸 수가 넷이 아니면 전투 그림을 그대로
    best = trim(sheet.crop((0, 0, sheet.width // 4, sheet.height)))
    # 같은 보스의 더 큰 그림(맞는 동작 시트의 첫 칸)이 있으면 그것으로: 작은 전투 그림을 늘리면 결이 얼룩으로 뭉갠다(12-26 최종 심사, 6스테이지)
    big = os.path.join(ROOT, 'media', 'drive-v43', 'cx0190', name + '-hit.webp')
    if os.path.exists(big) and name not in KEEP:
        sheet = Image.open(big).convert('RGBA')
        cell = trim(sheet.crop((0, 0, sheet.width // 4, sheet.height)))
        if cell.height > best.height * 1.2:
            return cell
    return best


def trim(cell):
    ys, xs = np.where(np.asarray(cell)[..., 3] > 20)
    return cell.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))


def portrait(cell, seed):
    wide = round(cell.width * TALL / cell.height)
    px = np.asarray(cell, dtype=np.float32) / 255
    px = np.concatenate([px[..., :3] * px[..., 3:], px[..., 3:]], -1)
    ch = [np.asarray(Image.fromarray(np.clip(px[..., i] * 255, 0, 255).astype('uint8')).resize((wide, TALL), Image.BICUBIC),
                     dtype=np.float32) / 255 for i in range(4)]
    a = ch[3]
    lum = np.clip((ch[0] * .32 + ch[1] * .56 + ch[2] * .12) / np.maximum(a, .05), 0, 1)
    a, lum = np.pad(a, PAD), np.pad(lum, PAD, constant_values=.5)
    h, w = a.shape
    # 한두 점짜리 얼룩은 눌러 붓 면으로, 큰 명암은 그대로
    flat = np.asarray(Image.fromarray((lum * 255).astype('uint8')).filter(ImageFilter.MedianFilter(5)), dtype=np.float32) / 255
    lum = flat + (lum - flat) * np.clip(np.abs(lum - flat) * 3.6, 0, 1)
    body = lum[a > .7]
    lo, hi = np.percentile(body, 2), np.percentile(body, 98.5)
    tone = np.clip((lum - lo) / max(.12, hi - lo), 0, 1)
    med = float(np.clip(np.median(tone[a > .7]), .1, .92))
    goal = .40 + (med - .40) * (.75 if med > .4 else .25)  # 어두운 몸은 밝혀 결을 살리고, 흰 옷은 희게 둔다
    tone = tone ** (np.log(goal) / np.log(med))
    solid = (a > .3).astype(np.float32)
    base = blur(np.where(a > .3, tone, 0), 14) / np.maximum(blur(solid, 14), .08)
    fine = tone - blur(np.where(a > .5, tone, base), 1.6)
    tone = tone + .35 * (tone - base) + fine
    grain, cloud = noise(h, w, seed, [(3, .5), (9, .3), (40, .35)]), noise(h, w, seed + 9, [(60, 1), (25, .5)])
    v = .05 + .93 * smooth(.06, .92, tone + (grain - .5) * .10)
    v = v * (1 - .62 * smooth(.98, .62, blur(a, 1.8)) * smooth(.35, .7, a))  # 흰 옷도 한지와 갈라지게 안쪽 테를 먹으로
    y = np.linspace(0, 1, h)[:, None]
    shape = smooth(.35, .72, a) * smooth(1.0, .80, y + (cloud - .5) * .22)  # 발치는 안개로 풀린다
    bleed = np.clip(blur(a, 9) * 1.15, 0, 1) * (1 - shape) * smooth(.30, .75, cloud) * .20 * smooth(1.04, .7, y)
    alpha = shape + bleed
    color = INK * (1 - v[..., None]) + PAPER * v[..., None]
    color = (color * shape[..., None] + INK * bleed[..., None]) / np.maximum(alpha, 1e-3)[..., None]
    out = np.concatenate([np.clip(color, 0, 1), np.clip(alpha, 0, 1)[..., None]], -1)
    return Image.fromarray((out * 255).round().astype('uint8'), 'RGBA')


def face_box(im, stage):
    a = np.asarray(im)[..., 3] > 127
    h, w = a.shape
    rows = a.sum(1)
    top = int(np.argmax(rows > max(3, .02 * w)))
    band = a[top:top + int(.18 * h)].sum(0)
    cx, cy, tall = FIX.get(stage, (None, None, .56))
    cx = float((band * np.arange(w)).sum() / max(1, band.sum())) / w if cx is None else cx
    cy = top / h - .05 * tall if cy is None else cy
    if stage in FIX and tall >= .85:  # 얼굴이 따로 없는 보스는 온몸
        tall = max(tall, w / ASPECT / h)
        cy = (1 - tall) / 2 if tall > 1 else cy
    H = tall * h
    W = H * ASPECT
    return cx * w - W / 2, cy * h, W, H


def css(im, box):
    x, y, W, H = box
    w, h = im.size
    pos = lambda at, whole, part: 50 if abs(whole - part) < 1 else at / (whole - part) * 100
    return [round(w / W * 100, 1), round(pos(x, w, W), 1), round(pos(y, h, H), 1)]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--only', default='')
    ap.add_argument('--preview', default='')
    ap.add_argument('--first', action='store_true', help='첫 모습 초상(FIRST)만 굽는다')
    o = ap.parse_args()
    only = {int(v) for v in o.only.split(',') if v}
    manifest = json.load(open(os.path.join(ART, 'manifest.json')))
    os.makedirs(OUT, exist_ok=True)
    if o.first or not only:
        for n, name in FIRST.items():
            portrait(first_cell(name, manifest), 100 + n).save(os.path.join(OUT, '%02d-first.webp' % n), quality=76, alpha_quality=80, method=6)
        if o.first:
            return
    faces, tiles, total = [], [], 0
    for i, name in enumerate(BOSSES):
        path = os.path.join(OUT, '%02d.webp' % (i + 1))
        if not only or i + 1 in only:
            portrait(first_cell(name, manifest), i + 1).save(path, quality=76, alpha_quality=80, method=6)
        im = Image.open(path).convert('RGBA')
        box = face_box(im, i + 1)
        faces.append(css(im, box))
        tiles.append(im.crop(tuple(round(v) for v in (box[0], box[1], box[0] + box[2], box[1] + box[3]))))
        total += os.path.getsize(path)
    src = open(MODULE, encoding='utf-8').read()
    table = json.dumps(faces, separators=(',', ':'))
    new = re.sub(r'/\*FACE\*/.*?/\*END\*/', lambda m: '/*FACE*/' + table + '/*END*/', src, flags=re.S)
    if new != src:
        open(MODULE, 'w', encoding='utf-8').write(new)
    if o.preview:
        sheet = Image.new('RGB', (13 * 134, 4 * 150), (236, 226, 204))
        for i, t in enumerate(tiles):
            t = t.resize((128, 142), Image.LANCZOS)
            sheet.paste(t, (i % 13 * 134 + 3, i // 13 * 150 + 4), t)
        sheet.save(o.preview, quality=90)
    print(len(faces), 'portraits', total, 'bytes')


if __name__ == '__main__':
    main()
