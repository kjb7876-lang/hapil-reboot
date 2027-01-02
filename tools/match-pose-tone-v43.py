#!/usr/bin/env python3
"""보스의 공격·피격 자세를 선 자세와 같은 먹 농도로 맞춘다(2027-01-02).

자세마다 다른 원화에서 온 그림이라 공격하는 순간에만 몸이 잿빛으로 바래거나 검게 뭉갰다(1-2 19차 심사 미술 "보스 먹 농도가 자세마다 다름").
새 그림이 아니라 밝기 분포만 옮긴다: 선 자세의 밝기 눈금(5~95%)에 자세의 눈금을 포개고, 그 차이의 STRENGTH 만큼 색을 곱한다. 칸·크기·윤곽(투명도)은 그대로다.
컴퓨터 안에서만 돈다(numpy·PIL, 비용 없음). 두 번 맞추지 않도록 원본은 git 의 BASE 판에서 읽는다. 시트를 새로 구우면 다시 돌린다.

  python3 tools/match-pose-tone-v43.py            (차이만 잰다)
  python3 tools/match-pose-tone-v43.py --install  (맞춰서 넣고 manifest 의 bytes 를 고친다)
"""
import io, json, os, subprocess, sys
import numpy as np
from PIL import Image

BASE, DIR, NEED, STRENGTH = 'ee29694', 'media/arcade-v43/', 9., .9
LIMIT = {'@attack': 89000, '@hit': 200000}
Q = np.linspace(.02, .98, 25)

def bosses():
    js = "global.window=global;const A=require('./src/arcade-v43.js'),X=A.SEGMENTS?A:global.HapilArcade;console.log(JSON.stringify([...new Set(X.SEGMENTS.filter(g=>g.kind==='card').map(g=>g.actor))]))"
    return json.loads(subprocess.check_output(['node', '-e', js]))

def source(name):
    return Image.open(io.BytesIO(subprocess.check_output(['git', 'show', BASE + ':' + DIR + name]))).convert('RGBA')

def light(a): return a[..., :3] @ np.array([.25, .625, .125], np.float32)

def marks(a): m = a[..., 3] > 170; return np.quantile(light(a)[m], Q)

def main():
    put = '--install' in sys.argv; man = json.load(open(DIR + 'manifest.json')); n = 0
    for key in bosses():
        if key + '.webp' not in man: continue
        stand = marks(np.asarray(source(key + '.webp')).astype(np.float32))
        for m in ('@attack', '@hit'):
            name = key + m + '.webp'
            if name not in man: continue
            a = np.asarray(source(name)).astype(np.float32); own = marks(a); gap = float(np.abs(own - stand).mean())
            if gap < NEED: continue
            n += 1; print(f'{name:36s} 차이 {gap:5.1f}  어두운 끝 {own[2]:.0f}→{stand[2]:.0f}  가운데 {own[12]:.0f}→{stand[12]:.0f}')
            if not put: continue
            L = light(a); want = np.interp(L, np.concatenate([[0], np.maximum.accumulate(own + np.arange(25) * 1e-3), [255]]), np.concatenate([[0], stand, [255]]))
            g = np.clip(1 + STRENGTH * (want / np.maximum(L, 4) - 1), .2, 2.2)[..., None]
            out = Image.fromarray(np.dstack([np.clip(a[..., :3] * g, 0, 255), a[..., 3]]).astype(np.uint8), 'RGBA')
            for q in range(90, 40, -4):
                buf = io.BytesIO(); out.save(buf, 'WEBP', quality=q, method=6, alpha_quality=90)
                if buf.tell() <= LIMIT[m]: break
            open(DIR + name, 'wb').write(buf.getvalue()); man[name]['bytes'] = buf.tell()
    print(n, '장')
    if put: json.dump(man, open(DIR + 'manifest.json', 'w'), indent=1, ensure_ascii=False, sort_keys=True)

if __name__ == '__main__': main()
