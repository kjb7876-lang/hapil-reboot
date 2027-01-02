#!/usr/bin/env python3
"""잡몹 그림을 먹판화로 옮긴다(2027-01-02, 26차 심사 미술 "잡몹이 입체 렌더 같다": 물감을 입히면 금속 모형처럼 번들거렸다).

새 그림이 아니라 같은 그림을 다시 새긴다: 밝기의 차례로 먹과 한지의 몫을 나누고(어두운 그림도 밝은 그림도 먹의 몫이 같다), 면의 흐름을 따라 붓털 결로 그 경계를 가르고, 둘레에 먹 테를 두른다.
칸·프레임·자리는 그대로다. 그 부의 물감은 화면에서 얹는다(앱의 wornArt). 컴퓨터 안에서만 돈다(비용 없음). 두 번 새기지 않도록 원본은 git 의 BASE 판에서 읽는다.

  python3 tools/ink-mob-art-v43.py --install <키> …     (예: m0_b02_m1 m0_b02_m1@attack)
  python3 tools/ink-mob-art-v43.py --prop <키> …        (큰 공격 소품 한 장짜리: p7_sedan. 두 배로 키워 새기고 제 크기로 줄인다)
"""
import importlib.util, io, json, multiprocessing, os, subprocess, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G

sys.dont_write_bytecode = True
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = 'd83b6fd'  # 새기기 전 그림이 있는 판
LIMIT = 76000
spec = importlib.util.spec_from_file_location('engrave', os.path.join(ROOT, 'tools', 'engrave-boss-art-v43.py'))
E = importlib.util.module_from_spec(spec); spec.loader.exec_module(E)


def carve(cell, order, seed=7):
    a = np.asarray(cell.convert('RGBA')).astype(np.float32) / 255; al = a[..., 3]; m = al > .05
    if not m.any(): return cell
    rgb = a[..., :3]; w = G(al, 3) + 1e-4; L = rgb @ np.array([.3, .59, .11], np.float32); L0 = np.where(m, L, G(L * al, 3) / w)
    lo, hi, r = order; T = np.clip((L0 - lo) / max(.12, hi - lo), 0, 1); R = np.searchsorted(r, T) / r.size
    vx, vy = E.flow(L0, 1.8); S = E.streaks(L.shape, vx, vy, seed, 6)
    form = G(R, 2.2); v = .55 * form + .45 * R + 1.5 * (G(T, .7) - G(T, 4.5))
    hatch = 1 / (1 + np.exp(-(v - .37 - .42 * (S - .5)) * 11))  # 어두울수록 먹이 촘촘하다
    e = G(L0, .7) - .985 * G(L0, 2.); line = np.clip(1 + np.tanh((e - .002) * 55), 0, 1)
    edge = np.clip((G(al, 1.6) - .62) / .3, 0, 1)
    lum = .07 + (.5 + .34 * form) * hatch * (.35 + .65 * line) * (.25 + .75 * edge)
    col = np.clip(lum[..., None] * (.55 + .45 * np.clip(rgb / np.maximum(L[..., None], .04), 0, 1.8)), 0, 1)
    return Image.fromarray((np.dstack([col, al]) * 255 + .5).astype(np.uint8), 'RGBA')


def sheet(job):
    key, cellw, cellh, frames = job; name = key + '.webp'
    im = Image.open(io.BytesIO(subprocess.check_output(['git', 'show', BASE + ':media/arcade-v43/' + name], cwd=ROOT))).convert('RGBA')
    a = np.asarray(im).astype(np.float32) / 255; L = (a[..., :3] @ np.array([.3, .59, .11], np.float32))[a[..., 3] > .6]
    lo, hi = np.percentile(L, (2, 97)); order = (lo, hi, np.sort(np.clip((L - lo) / max(.12, hi - lo), 0, 1)))  # 잣대는 한 장에 하나: 움직이는 동안 먹의 몫이 출렁이지 않는다
    out = Image.new('RGBA', im.size, (0, 0, 0, 0))
    for i in range(frames): out.paste(carve(im.crop((i * cellw, 0, (i + 1) * cellw, cellh)), order), (i * cellw, 0))
    path = os.path.join(ROOT, 'media/arcade-v43', name)
    for quality in range(80, 39, -5):
        buf = io.BytesIO(); out.save(buf, 'WEBP', quality=quality, method=6, alpha_quality=75)
        if buf.tell() < LIMIT: break
    assert buf.tell() < LIMIT, (name, buf.tell())
    with open(path, 'wb') as f: f.write(buf.getvalue())
    return name, buf.tell(), quality


def prop(key):
    name = key + '.webp'; im = Image.open(io.BytesIO(subprocess.check_output(['git', 'show', BASE + ':media/arcade-v43/' + name], cwd=ROOT))).convert('RGBA')
    big = im.resize((im.width * 2, im.height * 2), Image.LANCZOS); a = np.asarray(big).astype(np.float32) / 255; L = (a[..., :3] @ np.array([.3, .59, .11], np.float32))[a[..., 3] > .6]
    lo, hi = np.percentile(L, (2, 97)); cut = np.asarray(carve(big, (lo, hi, np.sort(np.clip((L - lo) / max(.12, hi - lo), 0, 1))))).astype(np.float32) / 255
    cut[..., :3] = cut[..., :3] * (.42 + .58 * np.clip(G(a[..., :3].mean(2), 3)[..., None] * 2.2, 0, 1))  # 본디 어두운 면(지붕, 보닛)은 먹 바탕에 결만 남긴다
    out = Image.fromarray((cut * 255 + .5).astype(np.uint8), 'RGBA').resize(im.size, Image.LANCZOS); buf = io.BytesIO(); out.save(buf, 'WEBP', quality=86, method=6, alpha_quality=90)
    with open(os.path.join(ROOT, 'media/arcade-v43', name), 'wb') as f: f.write(buf.getvalue())
    return name, buf.tell()


if __name__ == '__main__':
    path = os.path.join(ROOT, 'media/arcade-v43/manifest.json'); man = json.load(open(path)); keys = [v for v in sys.argv[1:] if not v.startswith('--')]
    if '--prop' in sys.argv:
        for name, size in map(prop, keys): man[name]['bytes'] = size; print(name, size)
        json.dump(man, open(path, 'w'), indent=1, ensure_ascii=False, sort_keys=True); sys.exit()
    if '--install' not in sys.argv: sys.exit(__doc__)
    jobs = [(k, *man[k + '.webp']['cell'], man[k + '.webp']['frames']) for k in keys]
    with multiprocessing.Pool(3) as pool:
        total = 0
        for name, size, q in pool.imap_unordered(sheet, jobs): man[name]['bytes'] = size; total += size
    json.dump(man, open(path, 'w'), indent=1, ensure_ascii=False, sort_keys=True); print(len(jobs), total // 1024, 'KB')
