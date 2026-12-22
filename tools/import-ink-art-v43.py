#!/usr/bin/env python3
"""새로 그린 수묵 그림(12-22)을 게임 자산으로 자른다.
쓰기: python3 tools/import-ink-art-v43.py <원본 폴더>
자르기에 numpy·scipy 가 필요하다. 원본은 흰 바탕 PNG(ElevenLabs gpt-image-2.5-sunburst, 사용자 승인 12-22). 저장소에는 결과만 둔다.
 - 기념물 52개  → media/arcade-v43/reward-*.webp (manifest.json 갱신)
 - 성장나무      → media/arcade-v43-ink/grove/
 - 챕터 삽화 8장 → media/arcade-v43-ink/chapters/
 - 게임 오버     → media/arcade-v43-ink/over-ink.webp
"""
import hashlib, json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1]
ART = os.path.join(ROOT, 'media/arcade-v43')
INK = os.path.join(ROOT, 'media/arcade-v43-ink')
PAPER = np.array([250, 243, 228], np.float32) / 255  # 그림 속 흰 종이를 한지 쪽으로 데운다
TABLE = 'tools/import-ink-art-v43.py'

SHEETS = {  # 원본: (열, 행, 칸 순서)
    'keep1': (3, 3, 'p1_sap p1_portal p1_reedr p1_chainr p1_comrades p1_ember p1_vortexr p1_lamp p1_vialr'),
    'keep2': (4, 3, 'p1_sigil p2_k_device p2_k_tissue p2_k_glass p2_k_pan p2_k_heel p2_k_coin p2_k_cable p2_k_seal p2_k_electrode p2_k_core p3_casing'),
    'keep3': (4, 3, 'p3_wall p3_circuit p3_exorcism p3_body p3_memory p4_roseseal p4_sixcuts p4_core p5_core p5_clock p5_sand p5_gate'),
    'keep4': (4, 3, 'p5_furnace p5_edict p5_shard p5_ringkey p5_letter p5_secondhand p6_gate p6_seal p6_ego p7_r52 p7_r53 p7_r54'),
    'keep5': (4, 3, 'p7_r55 p8_egochip p8_trace p8_hando p8_goldhexagram p8_union p8_triplets +fruit +bloom +bud - -'),
}


def load(name):
    path = os.path.join(SRC, name + '.png')
    return Image.open(path).convert('RGB'), hashlib.sha256(open(path, 'rb').read()).hexdigest()


HOLES = {'p5_ringkey', 'p2_k_coin', 'p2_k_seal', 'p1_chainr', 'p4_sixcuts', 'p5_secondhand', 'p1_portal', 'p5_gate', 'p1_lamp'}  # 가운데가 뚫린 물건: 갇힌 흰 바탕도 비운다


def cut_object(im, holes=False):
    """바깥과 이어진 흰 바탕만 투명하게. 물건 안의 흰 면(종이·꽃잎)은 한지색으로 남긴다."""
    a = np.asarray(im, np.float32) / 255
    low = a.min(2)
    lab, _ = ndimage.label(low > .955)
    edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    keep = edge[edge > 0]
    if holes:
        size = np.bincount(lab.ravel())
        keep = np.union1d(keep, [k for k in range(1, len(size)) if size[k] > 60])
    out = np.isin(lab, keep)
    # 바탕에 닿은 번짐은 흰색이 섞인 만큼 투명하게 되돌린다(흰 테두리 방지)
    near = ndimage.distance_transform_edt(~out)
    soft = np.clip((1 - low) / .55, 0, 1)
    w = np.clip((near - 1) / 5, 0, 1)
    alpha = np.where(out, 0, soft * (1 - w) + w)
    rgb = np.clip((a - (1 - alpha[..., None])) / np.maximum(alpha[..., None], .04), 0, 1) * PAPER
    return np.dstack([rgb, alpha])


def cut_ink(im, ink=(30, 26, 24)):
    """먹만 있는 그림: 어두운 만큼 먹색을 칠한 투명 그림으로."""
    g = np.asarray(im.convert('L'), np.float32) / 255
    alpha = np.clip((.985 - g) / .93, 0, 1)
    rgb = np.broadcast_to(np.array(ink, np.float32) / 255, g.shape + (3,))
    return np.dstack([rgb, alpha])


def to_image(a):
    return Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA')


def trim(im, pad=2, floor=20):
    box = im.getchannel('A').point(lambda v: 255 if v > floor else 0).getbbox()
    return im.crop((max(0, box[0] - pad), max(0, box[1] - pad), min(im.width, box[2] + pad), min(im.height, box[3] + pad)))


def save(im, path, q, aq=100):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path, 'WEBP', quality=q, method=4, alpha_quality=aq)
    return os.path.getsize(path)


def rewards():
    mpath = os.path.join(ART, 'manifest.json')
    raw = open(mpath, encoding='utf-8').read()
    man = json.loads(raw)
    for sheet, (cols, rows, names) in SHEETS.items():
        im, sha = load(sheet)
        cw, ch = im.width / cols, im.height / rows
        cuts = [to_image(cut_object(im)), to_image(cut_object(im, True))]
        # 물건이 칸을 조금 넘기도 한다 → 이어진 덩어리마다 무게중심이 든 칸에 돌려준다
        lab, count = ndimage.label(ndimage.binary_dilation(np.asarray(cuts[0].getchannel('A')) > 20, iterations=3))
        mid = ndimage.center_of_mass(lab > 0, lab, range(1, count + 1))
        home = np.array([-1] + [min(rows - 1, int(my // ch)) * cols + min(cols - 1, int(mx // cw)) for my, mx in mid])
        for i, name in enumerate(names.split()):
            if name == '-':
                continue
            cell = np.array(cuts[name in HOLES])
            cell[home[lab] != i] = 0
            cell = trim(Image.fromarray(cell, 'RGBA'))
            cell.thumbnail((144, 144), Image.LANCZOS)
            if name == '+fruit':  # 작게 놓이면 검은 구슬로만 보여 쪽빛을 한 단계 밝힌다
                px = np.asarray(cell, np.float32) / 255
                px[..., :3] = px[..., :3] ** np.array([.8, .74, .6])
                cell = Image.fromarray((px * 255).round().astype(np.uint8), 'RGBA')
            if name[0] == '+':
                save(cell, os.path.join(INK, 'grove', name[1:] + '.webp'), 88)
                continue
            file = 'reward-%s.webp' % name
            size = save(cell, os.path.join(ART, file), 86)
            man[file] = {'bytes': size, 'group': 'rewards', 'size': list(cell.size),
                         'source': 'generated:ink-art-1222/%s#%d' % (sheet, i), 'sourceSha256': sha, 'table': TABLE}
    indent = len(raw.split('\n')[1]) - len(raw.split('\n')[1].lstrip())
    open(mpath, 'w', encoding='utf-8').write(json.dumps(man, ensure_ascii=False, indent=indent) + ('\n' if raw.endswith('\n') else ''))


def grove():
    for n in range(1, 6):
        im, _ = load('tree%d' % n)
        t = trim(to_image(cut_ink(im)), 0, 40)
        k = min(1, 720 / t.width, 520 / t.height)
        t = t.resize((round(t.width * k), round(t.height * k)), Image.LANCZOS)
        print('tree', n, t.size, save(t, os.path.join(INK, 'grove', 'tree-%d.webp' % n), 72, 40))
    im, _ = load('land')
    print('land', save(to_image(cut_ink(im)).resize((800, 450), Image.LANCZOS), os.path.join(INK, 'grove', 'land.webp'), 66, 40))


def chapters():
    im, _ = load('chap')
    full = to_image(cut_ink(im))
    cw, ch = im.width / 2, im.height / 4
    for i in range(8):
        x, y = i % 2, i // 2
        c = full.crop((round(x * cw) + 8, round(y * ch) + 6, round((x + 1) * cw) - 8, round((y + 1) * ch) - 6))
        print('ch', i + 1, c.size, save(c, os.path.join(INK, 'chapters', 'ch-%d.webp' % (i + 1)), 66, 40))


def over():
    im, _ = load('over')
    print('over', im.size, save(im.resize((720, round(im.height * 720 / im.width)), Image.LANCZOS), os.path.join(INK, 'over-ink.webp'), 74))


rewards(); grove(); chapters(); over()
