#!/usr/bin/env python3
"""docs/v43/r1395-picks.json 의 중간보스·보스 모습 교체를 그림 배정표(tools/arcade-art-v43/midboss.json·forms.json·p2.json)에 적는다.
몹 교체는 tools/assign-m0-mobs-v43.py 가 같은 표의 mobs 를 읽어 한다. 먼저 tools/import-r1395-v43.py 를 돌린다.
실행: python3 tools/apply-r1395-v43.py && python3 tools/assign-m0-mobs-v43.py && python3 tools/build-arcade-art-v43.py"""
import json

picks = json.load(open('docs/v43/r1395-picks.json'))
idx = json.load(open('media/m0-v43/r1395/index.json'))
D = 'media/m0-v43/r1395/'

def spec(tag, size=None):
    e = idx[tag]
    s = {'src': D + e['down']['file'], 'strip': e['down']['frames'], 'fps': 7,
         'note': '스토리월드 2D 재설계 ' + e['source'].split('assets/')[1] + ' (사용자 12-09 반복 그림 교체)'}
    if size: s['size'] = size
    if 'attack' in e:
        s['motions'] = {'attack': {'src': D + e['attack']['file'], 'strip': e['attack']['frames'], 'fps': 10}}
        if size: s['motions']['attack']['size'] = size
    return s

def edit(path, changes):
    t = json.load(open(path))
    for k, v in changes.items(): t['actors'][k] = v
    json.dump(t, open(path, 'w'), indent=1, ensure_ascii=False)
    print(path, sorted(changes))

edit('tools/arcade-art-v43/midboss.json', {'mb_' + sc.replace('-', '_'): spec(tag, 184) for sc, (tag, _name) in picks['midboss'].items()})
forms = {k: spec(t, 184 if k == 'p2_mammon' else None) for k, t in picks['forms'].items()}
edit('tools/arcade-art-v43/p2.json', {'p2_mammon': forms.pop('p2_mammon')})
edit('tools/arcade-art-v43/forms.json', forms)
