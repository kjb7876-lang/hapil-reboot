#!/usr/bin/env python3
"""사진처럼 매끈한 보스 그림에 판화의 결을 새긴다(2027-01-01).

보스 대부분은 펜으로 새긴 듯한 결이 있는데 몇 장은 매끈한 사진·입체 그림이라 한 화풍으로 보이지 않았다(1-1 15차 심사 미술).
새 그림이 아니라 같은 그림을 다시 새긴다: 밝기의 흐름(구조 텐서)을 따라 붓털 결을 흘리고, 그 결로 어두운 곳을 갈라 긋고, 윤곽에 먹선을 얹는다. 칸·크기·움직임은 그대로다.
컴퓨터 안에서만 돈다(numpy·scipy·PIL, 비용 없음). 두 번 새기지 않도록 원본은 git 의 BASE 판에서 읽는다.

  python3 tools/engrave-boss-art-v43.py --out <작업 폴더> [--install] <키>[:세기[:밝힘[:곱]]] …     (밝힘이 1 보다 작으면 어둠에 뭉갠 그림의 중간 밝기를 끌어올린다. 곱은 새기기 전에 그림 전체를 그만큼 밝힌다: 너무 어두워 그림자처럼 보이던 그림에만 쓴다. 키 하나가 선 자세와 @attack @death @hit 를 모두 뜻한다)
"""
import io, json, os, subprocess, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G, map_coordinates as at

BASE = '59a5c32'  # 새기기 전 그림이 있는 판
LOW, LIMIT, BASE_LIMIT = 32, 200000, 89000

def flow(L, soft):
    """밝기가 가장 덜 변하는 쪽(선이 흘러야 할 방향)."""
    b = G(L, 1.1); gy, gx = np.gradient(b); J = []
    for a in (gx * gx, gy * gy, gx * gy): J.append(G(a, soft) + .5 * G(a, soft * 3) + .25 * G(a, soft * 8))
    xx, yy, xy = J; xx = xx + 2e-6; th = .5 * np.arctan2(2 * xy, xx - yy) + np.pi / 2
    return np.cos(th), np.sin(th)

def streaks(shape, vx, vy, seed, reach):
    """흰 잡티를 흐름을 따라 끌어 만든 붓털 결. 0~1 로 고르게 편다."""
    h, w = shape; n = G(np.random.default_rng(seed).random(shape), .55); yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); acc = n.copy(); cnt = 1
    for s in (1, -1):
        x, y = xx.copy(), yy.copy(); px, py = vx * s, vy * s
        for _ in range(reach):
            ux = at(vx, (y, x), order=1, mode='nearest'); uy = at(vy, (y, x), order=1, mode='nearest'); f = np.where(ux * px + uy * py < 0, -1, 1); px, py = ux * f, uy * f
            x = x + px; y = y + py; acc += at(n, (y, x), order=1, mode='reflect'); cnt += 1
    v = (acc / cnt).ravel(); r = np.empty(v.size, np.float32); r[v.argsort()] = np.linspace(0, 1, v.size, dtype=np.float32); return r.reshape(shape)

def engrave(cell, k, seed, lift=1.):
    a = np.asarray(cell.convert('RGBA')).astype(np.float32) / 255; al = a[..., 3]; rgb = a[..., :3]; m = al > .05
    if not m.any(): return cell
    w = G(al, 3) + 1e-4; L = rgb @ np.array([.3, .59, .11], np.float32); fill = G(L * al, 3) / w; L0 = np.where(m, L, fill)
    lo, hi = np.percentile(L0[al > .6], (2, 98)) if (al > .6).any() else (0, 1); T = np.clip((L0 - lo) / max(.15, hi - lo), 0, 1); T = (T * T * (3 - 2 * T) * .5 + T * .5) ** lift
    vx, vy = flow(L0, 2.2); S = streaks(L.shape, vx, vy, seed, 9)
    cut = 1 / (1 + np.exp(-(T - .12 - .7 * S) * 9))  # 결을 문턱으로 삼은 판화: 어두울수록 촘촘히, 밝을수록 성기게 긋는다
    fine = np.clip(T + min(1.1, 2 * k) * (G(T, .6) - G(T, 2.6)), 0, 1)  # 원화의 잔주름을 살린다
    e = G(L0, .8) - .985 * G(L0, 1.7); line = np.clip(1 + np.tanh((e - .002) * 60), 0, 1)  # 윤곽의 먹선
    out = ((1 - k) * fine + k * cut) * (1 - .55 * min(1, 1.8 * k) * (1 - line)); out = lo + out * max(.15, hi - lo) * 1.04
    g = np.clip(out / np.maximum(L0, .03), 0, 2.4)[..., None]; col = np.clip(rgb * g, 0, 1); col = np.clip(np.where(g > 1.6, col * .5 + out[..., None] * .5, col), 0, 1)
    return Image.fromarray((np.dstack([col, al]) * 255 + .5).astype(np.uint8), 'RGBA')

def brighten(im, gain):
    a = np.asarray(im).astype(np.float32); c = a[..., :3] * gain; over = c > 150; c = np.where(over, 150 + (c - 150) * .35, c); return Image.fromarray(np.dstack([np.clip(c, 0, 250), a[..., 3]]).astype(np.uint8), 'RGBA')  # 밝은 쪽 끝은 눌러 하얗게 타지 않게 한다

def main():
    av = sys.argv[1:]; work = av[av.index('--out') + 1]; os.makedirs(work, exist_ok=True); man = json.load(open('media/arcade-v43/manifest.json')); keys = [v for i, v in enumerate(av) if not v.startswith('--') and av[i - 1] != '--out']
    for q in keys:
        key, k, lift, gain = (q.split(':') + ['', '', ''])[:4]; k = float(k or .55); lift = float(lift or 1); gain = float(gain or 1)
        for m in ('', '@attack', '@death', '@hit'):
            name = key + m + '.webp'; e = man.get(name)
            if not e: continue
            im = Image.open(io.BytesIO(subprocess.check_output(['git', 'show', BASE + ':media/arcade-v43/' + name]))).convert('RGBA'); w, h = e['cell']; im = im if gain == 1 else brighten(im, gain); sheet = Image.new('RGBA', im.size, (0, 0, 0, 0))
            for i in range(e['frames']): sheet.paste(engrave(im.crop((i * w, 0, i * w + w, h)), k, 7, lift), (i * w, 0))
            out = os.path.join(work, name); limit = BASE_LIMIT if m in ('', '@attack') else LIMIT
            for quality in range(84, LOW - 1, -4):
                sheet.save(out, 'WEBP', quality=quality, method=6, alpha_quality=70)
                if os.path.getsize(out) < limit: break
            assert os.path.getsize(out) < limit, (name, os.path.getsize(out)); print(name, os.path.getsize(out), 'q', quality, flush=True)
            if '--install' in av:
                with open(out, 'rb') as f, open('media/arcade-v43/' + name, 'wb') as g: g.write(f.read())
                e['bytes'] = os.path.getsize(out)
    if '--install' in av: json.dump(man, open('media/arcade-v43/manifest.json', 'w'), indent=1, ensure_ascii=False, sort_keys=True)

if __name__ == '__main__': main()
