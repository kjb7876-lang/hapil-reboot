#!/usr/bin/env python3
"""스테이지마다 다른 '그 장소'의 먹 풍경을 굽는다 → media/arcade-v43-ink/land/01.webp … 52.webp

왜: 4차 심사(12-31)에서 "보스전이 되어도 장소가 바뀌지 않는다, 스테이지마다 공간의 틀이 같다"고 했다.
한 장(480×600 의 1.5배, 720×900)에 둘이 들어 있다. 아래 숫자는 모두 배수를 곱하기 전의 자리다.
  위 480×400  보스전에서 뒤에 멀리 서는 풍경. 판 위로 70px 올려 놓는다(휴대폰 위 여백까지 이어진다)
  아래 160×200 세 칸  잡몹 구간에서 벽이 빈 자리에 서는 그곳의 물건

재료는 모두 있던 그림이다: 스토리월드(m0 저장소 r96)의 구조물·나무·집, 이 저장소의 챕터 삽화와 솟는 먹 그림(risers).
산줄기·동굴 천장·물결·기둥은 여기서 그린다. 색은 담지 않고 먹의 짙기만 담는다(물감은 앱의 loadLand 가 입힌다).

사용: M0=../m0 python3 tools/build-landmarks-v43.py [--sheet 확인용그림.jpg] [--only 3,17]
"""
import argparse, importlib.util, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
M0 = os.environ.get('M0', os.path.join(ROOT, '..', 'm0'))
OUT = os.path.join(ROOT, 'media', 'arcade-v43-ink', 'land')
W, H, CW, CH = 480, 400, 160, 200
K = 1.5  # 적힌 자리와 높이에 곱하는 배수. 잡몹 구간에서 보스 앞까지 풍경이 1.5배쯤 다가오므로 그만큼 크게 굽는다(1-2 24차 심사 공간: 능선이 계단처럼 깨졌다)

DIRS = {'a': 'r96/runtime-text/assets/r1674', 'b': 'r96/runtime-text/assets/r1677', 'c': 'r96/runtime-text/assets/r299',
        'd': 'r96/runtime-text/assets/r810', 'e': 'r96/runtime-text/assets/r105/drive', 'f': 'r96/runtime-text/assets/r415/props',
        't': 'r96/runtime-text/assets/r99/outdoor'}
# 뒤 배경: m 산줄기, c 동굴 천장, w 물결, 실내 다섯(p 기둥, pw 높은 창, pb 배관, pc 휘장, ps 기계 선반), n 없음, ch-n 챕터 삽화
# 물건: 이름@가운데x,밑y,높이[,좌우뒤집기f][,짙기]. 앞의 것이 멀리 선다. 이름 r:… 는 risers
LAND = [
 'm t:tree-dead-04@118,318,190,f,.7 b:shrine-out@250,300,90,.5 a:tree-freed@352,352,318',            # 1 악마화 나무의 정원
 'c a:bones-fallen@118,340,230,.8 b:spool-cut@352,330,190,.7 a:root-cut@250,110,120,.6',              # 2 거미동굴
 'm c:tree@372,336,270,.75 d:boat@250,318,70,.6 a:water-hands@120,352,240',                           # 3 늪지대의 뿔악마
 'ch-1/c c:arch@96,350,170,.55',                                                                    # 4 무너진성
 'm r:moon@112,234,112,.6 c:statue@376,338,190,.8 a:coffin-shut@240,322,90,.6 a:tomb-broken@96,352,150', # 5 시체들이 되살아난 밤
 'ch-2',                                                                                            # 6 일곱 기둥
 'm c:obelisk@112,322,250,.7 a:circle-broken@250,130,120,.5 b:shrine-out@352,352,280',                # 7 추락
 'pw a:monitor-on@372,330,190,.75 b:locker-dent@250,300,150,.45 c:bed@122,350,210',                    # 8 피로 물든 병원
 'pw a:counter-dent@112,346,170,.8 b:monitor-flat@250,300,170,.5 r:syringe@368,330,300',              # 9 주사실
 'm c:arch@110,340,250,.7 a:mask-split@345,250,220',                                                 # 10 천사의 가면
 'p r:hexagram@240,210,230,.4 a:seal-pillar@108,344,270 a:reliquary-open@372,330,170,.75',            # 11 솔로몬의 봉인식
 'pw b:clock-stopped@112,342,290 e:prop-gothic-chair@250,300,130,.5 a:bed-out@368,344,190,.8',         # 12 나태의 집
 'pc a:mirror-empty@108,342,270,.8 r:glasses@330,220,170',                                           # 13 금이 간 안경
 'pb r:cauldron@112,344,190,.8 b:diner@252,300,150,.45 a:furnace-out@360,350,290',                    # 14 탐식의 주방
 'pc e:prop-manet-mirror@110,344,220,.8 r:heel@350,330,270',                                         # 15 붉은 하이힐
 'p b:gold-cut@112,344,200,.8 a:brazier-out@250,306,110,.5 r:coin@356,300,230',                     # 16 맘몬의 금고
 'm a:tree-bare@250,280,130,.4 t:tree-dead-07@112,320,220,.7 a:tree-bare@366,356,320,f a:snow-cable@230,350,80,.5', # 17 눈보라 속의 소년
 'm r:flame@116,320,200,.7 d:ruined-house@346,350,240',                                             # 18 불을 지른 남자
 'm r:cloud@330,330,150,.5 a:spire-cut@122,350,330 r:cloud@120,372,110,.7',                          # 19 하늘에 서려는 자
 'pb r:sun@330,190,190,.45 a:anchor-out@118,350,300 a:node-broken@366,346,150,.8',                    # 20 생체 부트로더
 'm b:pylon@250,290,180,.4 a:barricade-out@112,346,170 b:barricade@372,330,150,f,.75 r:spear@330,300,230,.6', # 21 방어의 군단
 'p b:pylon@112,330,290,.6 b:wall@350,352,300',                                                     # 22 잔인한 구원
 'ps b:beacon-lock@108,342,240,.8 a:gate-out@346,350,280',                                           # 23 시스템의 거부권
 'ps a:obelisk-out@118,350,320 a:console-out@362,346,200,.85',                                       # 24 관리자 권한
 'ps a:node-broken@112,344,150,.8 a:rings-out@350,350,290',                                         # 25 중앙 코어 이주실
 'm b:record-named@110,344,190,.8 c:arch@342,352,330',                                              # 26 기억의 문
 'm r:rose@346,220,200,.55 b:market@120,352,270 b:lamp-out@372,350,210,.8',                          # 27 고블린 두목과 장미 인장
 'm a:pillar-out@106,344,280,.8 r:sword@250,250,230,.4 c:statue@364,350,240',                       # 28 타락천사 기사
 'm d:lantern-post-off@106,344,240 d:herb-rack@244,310,110,.5 d:yakbang-house-a@358,350,220',        # 29 한약과 불면귀
 'm b:memorial-notice@112,344,210,.8 a:command-out@352,352,320',                                    # 30 최초명령의 세계
 'm b:gate@250,284,140,.4 c:chained-pillar@112,340,240,.75 b:gate-barred@366,356,290,f',         # 31 예순여섯 수문장
 'm t:tree-joseon-08@366,344,280,.75 r:hourglass@250,280,130,.4 b:clock-stopped@112,350,310',        # 32 빼앗긴 시간
 'ps b:beacon-lock@372,342,250,.8 a:slab-broken@128,346,240',                                        # 33 닫힌 층의 명령
 'pb b:gear-wedged@112,250,210,.8 b:wheel-cut@250,310,130,.4 a:hoses-cut@360,350,290',               # 34 검은 공방
 'n a:root-cut@110,330,140,.7 a:circuit-cut@300,350,330',                                          # 35 뉴런 게이트
 'm t:tree-joseon-10@250,290,140,.4 c:obelisk@110,344,300 a:tomb-broken@362,346,180,f,.85',          # 36 망각의 묘지
 'p r:candle@112,340,210,.8 a:seal-broken@250,300,90,.5 a:seal-cut@356,352,310',                    # 37 붕괴 의식장
 'm b:lamp-out@108,340,290,.8 b:chain-bound@350,352,300',                                          # 38 유예의 수문장
 'w r:moon@366,292,160,.7 d:boat@116,326,110',                                                    # 39 세이렌 모르
 'ch-6',                                                                                          # 40 성 안에 소환된 의목사
 'pc e:prop-gothic-chair@116,350,290 e:prop-gogh-chair@364,350,270,f',                             # 41 두 주인의 각성
 'pb b:lotus@112,344,200,.8 a:turret-asleep@350,350,310',                                           # 42 함께 되찾은 코어
 'ch-7/s a:signal-red@112,352,320 b:lamp-out@372,346,220,.8',                                       # 43 윤하람
 'ch-7/s f:mailbox@112,344,170,.8 f:display-window@354,352,310',                                    # 44 장민재와 새빛호텔
 'n b:locker-dent@110,344,260,.8 e:prop-window-1@352,340,280',                                     # 45 고서진과 청록빌라
 'ch-7/s b:pylon@110,350,330 a:vent-torn@362,350,190,.9',                                          # 46 옥상의 순환
 'n r:chain@112,320,290,.7 a:cable-cut@250,350,90,.6 r:mask@350,300,250',                           # 47 하나로 묶인 악몽
 'm r:spear@250,280,240,.4 b:wall-down@112,346,200 b:shrine@360,352,300',                           # 48 교주가 기다리는 전쟁
 'ch-7',                                                                                          # 49 돌아오는 현실의 기억
 'ch-8',                                                                                          # 50 사몽의 문턱
 'm t:tree-joseon-05@116,340,240,.8 a:sand-obelisk@352,354,340',                                    # 51 처음 세웠던 목표
 'n r:lotus@240,210,220,.45 c:arch@104,352,310 c:statue@376,352,260,f a:command-out@240,300,150,.5',    # 52 교주의 사몽
]
# 잡몹 구간의 물건 세 칸. 세 칸은 늘 서로 다르다: 같은 물건이 한 화면 양쪽에 서면 복사한 티가 난다(1-1 6차 심사). 풍경에 물건이 셋이 안 되는 곳은 여기에 따로 적는다
MORE = {4: 'c:arch c:statue c:obelisk', 6: 'c:chained-pillar a:pillar-out c:obelisk', 10: 'a:mask-split c:arch c:statue', 11: 'a:seal-pillar c:hexagram a:reliquary-open',
        13: 'r:glasses a:mirror-empty c:suitcase', 15: 'r:heel e:prop-manet-mirror e:prop-cloth', 17: 'a:tree-bare a:snow-cable t:tree-dead-07', 18: 'd:ruined-house r:flame d:talisman-post',
        19: 'a:spire-cut b:pylon-cut a:command-broken', 20: 'a:node-broken a:anchor-out a:circuit-cut', 21: 'r:spear a:barricade-out b:pylon', 22: 'b:wall b:pylon b:barricade',
        23: 'a:gate-out b:beacon-lock b:rail-red', 24: 'a:console-out a:obelisk-out a:wall-console', 25: 'a:rings-out a:node-broken a:circuit-cut', 26: 'c:arch b:record-named f:memory-rack',
        30: 'a:command-out b:memorial-notice b:wall-down', 33: 'a:slab-broken b:beacon-lock b:wall-down', 35: 'a:circuit-cut a:root-cut a:cable-cut', 38: 'b:chain-bound b:lamp-out b:link-cut',
        39: 'd:boat d:fish-rack d:seaweed-1', 40: 'b:lamp-out b:gate c:arch', 41: 'e:prop-gothic-chair e:prop-gogh-chair f:two-chair', 42: 'a:turret-asleep b:lotus a:reliquary-open',
        43: 'b:lamp-out a:signal-red f:waiting-bench', 44: 'f:display-window f:mailbox f:lobby-counter', 45: 'e:prop-window-1 b:locker-dent f:low-table', 46: 'a:vent-torn b:pylon f:waiting-bench',
        49: 'a:signal-red b:lamp f:mailbox', 50: 'r:hourglass b:shrine-out d:lantern-post-off', 51: 'a:sand-obelisk t:tree-joseon-05 r:hourglass', 52: 'c:arch a:command-out r:lotus'}


def blur(a, r):
    return np.asarray(Image.fromarray(np.uint8(np.clip(a * 255, 0, 255))).filter(ImageFilter.GaussianBlur(r)), float) / 255


def smooth(t):
    t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)


def path(name):
    k, n = name.split(':')
    if k == 'r': return os.path.join(ROOT, 'media/arcade-v43-ink/risers', n + '.webp')
    return next(f for f in (os.path.join(M0, DIRS[q], n + '.webp') for q in ((k, 'a', 'b') if k in 'ab' else k)) if os.path.exists(f))


spec = importlib.util.spec_from_file_location('engrave', os.path.join(ROOT, 'tools', 'engrave-boss-art-v43.py'))
burin = importlib.util.module_from_spec(spec); spec.loader.exec_module(burin)


def carve(d, a, k=.62):
    '''매끈한 입체 그림을 붓과 칼의 결로 다시 새긴다(1-2 23차 심사 미술: 톱니·신호등·배기통이 먹 그림 사이에서 회색 입체 모형으로 떴다).
    밝기가 흐르는 쪽을 따라 결을 흘리고, 어두울수록 촘촘히 밝을수록 성기게 긋는다. 윤곽에는 먹선이 선다. d 는 먹의 짙기, a 는 그림의 자리'''
    on = a > .5
    if on.sum() < 400: return d
    w = burin.G(a, 3) + 1e-4; L = np.where(a > .05, 1 - d / np.maximum(a, .05), burin.G((1 - d / np.maximum(a, .05)) * a, 3) / w).astype(np.float32)
    lo, hi = np.percentile(L[on], (3, 97)); T = np.clip((L - lo) / max(.12, hi - lo), 0, 1)
    vx, vy = burin.flow(L, 2.); S = burin.streaks(L.shape, vx, vy, 7, 8)
    cut = 1 / (1 + np.exp(-(T - .1 - .72 * S) * 8)); fine = np.clip(T + 1.1 * (burin.G(T, .6) - burin.G(T, 2.4)), 0, 1)
    edge = burin.G(a.astype(np.float32), .7) - burin.G(a.astype(np.float32), 1.9); crease = burin.G(L, .7) - burin.G(L, 1.7); line = np.clip(np.clip(edge * 5, 0, 1) * .75 + np.clip(-crease * 11, 0, .8), 0, 1)
    out = (1 - k) * fine + k * cut
    return a * np.clip((1 - .86 * out) * (1 - line) + line, 0, 1)


def moonlit(high):
    '''달은 칠하지 않고 둘레의 하늘을 적셔서 드러낸다(홍운탁월). 짙은 먹으로 칠한 달은 하늘보다 어두워 그믐의 구멍처럼 보였다(1-2 23차 심사 조명)'''
    im = Image.open(path('r:moon')).convert('RGBA'); im = im.crop((0, 0, im.width // 2, im.height)); im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox())
    k = high / im.height; pad = int(high * .75); im = im.resize((round(im.width * k), high), Image.LANCZOS); a = np.asarray(im, float) / 255
    h, w = high + pad * 2, im.width + pad * 2; A = np.zeros((h, w)); A[pad:pad + high, pad:pad + im.width] = a[..., 3]
    y, x = np.mgrid[0:h, 0:w].astype(float); x = (x - pad) / k; y = (y - pad) / k; far = np.hypot(x - 165, y - 107); disc = smooth((106.5 - far) * k / 1.6 + .5) * smooth((np.hypot(x - 232, y - 101) - 96) * k / 1.6 + .5)
    sky = .5 * np.exp(-(np.clip(far - 88, 0, None) / 62.) ** 2) * (.82 + .36 * blur(np.random.RandomState(5).rand(h, w), 5.)); fade = smooth(np.minimum(np.minimum(np.arange(w)[None, :], w - 1 - np.arange(w)[None, :]), np.minimum(np.arange(h)[:, None], h - 1 - np.arange(h)[:, None])) / (pad * .8))
    band = smooth((y - 62) / 8.) * smooth((190 - y) / 8.); cloud = A * np.where(disc > .2, band * smooth((blur(A * (a_dark(a, pad, h, w)), 1.2) - .5) * 5), 1)  # 달 위를 지나는 구름
    return np.maximum(sky * fade * (1 - disc), cloud * .9), disc * (1 - .55 * np.clip(cloud * 1.5, 0, 1)) * (.9 + .1 * blur(np.random.RandomState(9).rand(h, w), 3.))


def a_dark(a, pad, h, w):
    m = np.zeros((h, w)); m[pad:h - pad, pad:w - pad] = 1 - a[..., :3].mean(2); return np.clip((m - .5) * 2.2, 0, 1)


def ink(name, high, flip=False, wide=None):
    """그림 한 점을 먹의 짙기로: 어두운 곳이 짙고, 밝은 곳은 붓이 덜 닿은 자리"""
    im = Image.open(path(name)).convert('RGBA')
    if name[0] == 'r': im = im.crop((0, 0, im.width // 2, im.height))  # risers 는 두 칸이다(그림 | 번진 테)
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox())
    k = high / im.height
    if wide and im.width * k > wide: k = wide / im.width
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    a = np.asarray(im, float) / 255; A = a[..., 3]; L = a[..., :3].max(2) * .5 + a[..., :3].mean(2) * .5
    on = A > .5; lo, hi = np.percentile(L[on], (6, 94)); t = np.clip((L - lo) / max(.08, hi - lo), 0, 1)
    return carve(A * (1 - .74 * t), A)


def over(base, m, x, y):  # 앞의 것이 뒤의 것을 가린다: 겹친 자리가 뭉개지지 않게 뒤를 먼저 걷는다
    h, w = m.shape; x0, y0 = max(0, x), max(0, y); x1, y1 = min(base.shape[1], x + w), min(base.shape[0], y + h)
    if x1 <= x0 or y1 <= y0: return
    p = m[y0 - y:y1 - y, x0 - x:x1 - x]; q = base[y0:y1, x0:x1]; base[y0:y1, x0:x1] = np.maximum(p, q * (1 - np.clip(p * 1.6, 0, .85)))


def ridge(seed, y, amp, deep):
    r = np.random.RandomState(seed); x = np.arange(W); line = np.zeros(W)
    for i in range(1, 9): line += np.sin(x / W * np.pi * 2 * i * (.7 + .5 * r.rand()) + r.rand() * 9) / i ** .95
    line = y - amp * (line - line.min()) / (np.ptp(line) + 1e-6); d = np.arange(H)[:, None] - line[None, :]
    grain = blur(r.rand(H, W), 1.2); grain = np.clip((grain - .38) * 4, 0, 1)
    return np.where(d > 0, np.exp(-np.clip(d, 0, None) / deep) * (.62 + .38 * grain), 0)


def backdrop(kind, seed):
    m = np.zeros((H, W)); r = np.random.RandomState(seed)
    if kind.startswith('ch-'):
        name, *how = kind.split('/'); im = Image.open(os.path.join(ROOT, 'media/arcade-v43-ink/chapters', name + '.webp')).convert('RGBA')
        k = 2.5 if 'c' in how else 1.5; im = im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS)
        a = np.asarray(im, float) / 255; t = (1 - a[..., :3].mean(2)) * a[..., 3]
        x = t.shape[1] - W - 40 if 'c' in how else (t.shape[1] - W) // 2; t = t[:, x:x + W] * smooth((np.arange(t.shape[0]) + 6) / 76.)[:, None]
        y = 0 if 'c' in how else 60; t = t[:H - y]; m[y:y + t.shape[0]] = t * (.55 if 's' in how else 1.05); return m
    if kind == 'm':
        for y, a, d, k in ((190, 95, 34, .34), (250, 70, 46, .5)): m = np.maximum(m, ridge(seed * 7 + y, y, a, d) * k)
    elif kind == 'c':  # 동굴 천장: 위에서 내려온 돌고드름
        x = np.arange(W)
        for i in range(26):
            cx, w, h = r.rand() * W, 10 + r.rand() * 26, 50 + r.rand() ** 2 * 170; edge = abs(cx - W / 2) / (W / 2); h *= .45 + .75 * edge
            t = np.clip(1 - np.abs(x - cx - 3 * np.sin(np.arange(H)[:, None] / 13.)) / (w * np.clip(1 - np.arange(H)[:, None] / h, 0, 1) ** 1.4 + .01), 0, 1); m = np.maximum(m, np.clip(t * 2.2, 0, 1) * (.35 + .3 * r.rand()))
        m = np.maximum(m, ridge(seed, 330, 40, 30) * .35)
    elif kind == 'w':
        x = np.arange(W)
        for i in range(13):
            y = 232 + i * 11 + 5 * np.sin(x / (30. + 9 * r.rand()) + r.rand() * 9) + 3 * np.sin(x / 11. + r.rand() * 9); d = np.arange(H)[:, None] - y[None, :]
            m = np.maximum(m, np.exp(-(d / (1.3 + i * .12)) ** 2) * (.3 + .3 * smooth(np.sin(x / (60. + 40 * r.rand()) + r.rand() * 9) * 2)))
    elif kind == 'p':  # 늘어선 기둥: 가운데로 갈수록 멀어진다
        x = np.arange(W); y = np.arange(H)[:, None]
        for i, cx in enumerate((58, 142, 204, 276, 338, 422)):
            dist = abs(cx - 240) / 182.; w = 7 + 13 * dist; top = 128 - 105 * dist; low = 262 + 60 * dist; d = np.abs(x - cx) / w
            body = np.where(d < 1, .42 + .5 * d ** 3, 0); m = np.maximum(m, body * smooth((y - top) / 16.) * smooth((low - y) / 60.) * (.2 + .34 * dist))
            for q, (ww, hh) in enumerate(((1.25, 15), (1.55, 9), (1.8, 4))):  # 머리받침: 세 켜로 넓어진다
                m = np.maximum(m, np.where((np.abs(x - cx) < w * ww) & (y > top - 10 + q * -4) & (y < top - 10 + q * -4 + hh * (.5 + .6 * dist)), .3 + .12 * q, 0) * (.3 + .6 * dist))
    elif kind in ('pw', 'pb', 'pc', 'ps'): m = room(kind, r)
    return blur(m, .8) if kind[0] == 'p' else m


def room(kind, r):
    '''실내 넷. 기둥과 같은 원근(가운데로 갈수록 멀고 옅다)을 쓰되 사물이 다르다: 실내 스테이지의 뒷벽이 모두 같은 기둥이었다(1-1 7차 심사)'''
    m = np.zeros((H, W)); x = np.arange(W)[None, :].astype(float); y = np.arange(H)[:, None].astype(float)
    def put(t): np.maximum(m, t, out=m)
    def box(cx, w, top, low, k, e=1.6):  # 먹 획으로 두른 네모
        ax, ay = np.abs(x - cx) - w, np.maximum(top - y, y - low); d = np.maximum(ax, ay); put(np.exp(-(d / e) ** 2) * k * smooth((low + 30 - y) / 60.))
    if kind == 'pw':  # 높은 창: 위가 둥글고 창살이 있다. 유리에는 빛이 비어 있고 둘레 벽이 어둡다
        for cx in (52, 138, 204, 276, 342, 428):
            z = abs(cx - 240) / 188.; w = 12 + 22 * z; top = 132 - 92 * z; low = 250 + 54 * z; k = .22 + .4 * z
            arch = np.where(y < top + w, np.hypot(x - cx, (y - top - w)) - w, np.abs(x - cx) - w); ins = (arch < 0) & (y < low)
            put(np.exp(-(arch / (1.4 + 1.8 * z)) ** 2) * (y < low + 2) * k * 1.25); put(np.where((arch > 0) & (arch < 9 + 9 * z) & (y < low + 8), k * .42, 0))
            for q in (-.34, .34): put(np.exp(-((x - cx - q * w) / (.9 + .7 * z)) ** 2) * ins * k)
            for q in range(1, 6): put(np.exp(-((y - top - (low - top) * q / 5.6) / (.9 + .7 * z)) ** 2) * ins * k * .9)
            put(np.where((np.abs(x - cx) < w * 1.35) & (np.abs(y - low - 3) < 2 + 3 * z), k * 1.3, 0))
    elif kind == 'pb':  # 배관: 굵기가 다른 관이 천장에서 내려와 꺾이고, 이음매마다 테가 있다
        for cx, w0 in ((34, 15), (74, 7), (122, 10), (166, 5), (206, 6), (282, 6), (318, 5), (362, 11), (408, 7), (448, 14)):
            z = abs(cx - 240) / 208.; w = w0 * (.55 + .6 * z); d = np.abs(x - cx) / w; k = .2 + .42 * z; low = 236 + 84 * z + 20 * r.rand()
            put(np.where(d < 1, .34 + .66 * d ** 2.4, 0) * k * smooth((low - y) / 46.))
            for q in range(3): yy = 40 + q * 74 + r.rand() * 42; put(np.where((d < 1.42) & (np.abs(y - yy) < 2.6 + 3 * z) & (yy < low - 30), k * 1.35, 0))
        for yy, h, a, b in ((46, 9, 20, 200), (74, 6, 262, 470), (28, 6, 210, 400)):
            d = np.abs(y - yy - 3 * np.sin(x / 90.)) / h; put(np.where((d < 1) & (x > a) & (x < b), .3 + .6 * d ** 2, 0) * (.24 + .36 * np.abs(x - 240) / 240.))
    elif kind == 'pc':  # 휘장: 양옆에서 늘어져 가운데로 걷힌 천. 주름이 위에서 아래로 벌어진다
        for side in (-1, 1):
            u = (x - 240) * side / 240.; edge = .2 + .62 * smooth((y - 30) / 170.) - .16 * smooth((y - 205) / 90.); inn = u - edge
            fold = .5 + .5 * np.sin((u * (19 - 4 * y / H) + .35 * np.sin(y / 47. + side)) * np.pi); put(np.where(inn > 0, (.14 + .5 * fold ** 2.2) * (.32 + .55 * u), 0) * smooth(inn / .03) * smooth((330 - y) / 90.))
            put(np.exp(-(inn / .011) ** 2) * .5 * smooth((316 - y) / 70.))
            tie = np.exp(-((y - 204 - 18 * (u - .8)) / 5.) ** 2) * (u > edge - .01); put(tie * .6)
        sag = 34 + 20 * np.abs(np.sin(x / W * np.pi * 4)); put(np.where(y < sag, (.2 + .3 * (.5 + .5 * np.sin(x / 5.3))) * (.4 + .6 * y / sag), 0)); put(np.exp(-((y - sag) / 2.) ** 2) * .5)
    else:  # 기계 선반: 키 큰 함이 늘어서고 층마다 가는 줄과 작은 창이 있다
        for cx in (44, 122, 184, 296, 358, 436):
            z = abs(cx - 240) / 196.; w = 13 + 24 * z; top = 118 - 78 * z; low = 250 + 62 * z; k = .2 + .4 * z; ins = (np.abs(x - cx) < w) & (y > top) & (y < low)
            put(np.where(ins, k * (.36 + .3 * (np.abs(x - cx) / w) ** 3), 0) * smooth((low - y) / 50.)); box(cx, w, top, low, k * 1.3, 1.2 + z)
            n = 9
            for q in range(1, n):
                yy = top + (low - top) * q / n; put(np.exp(-((y - yy) / (.8 + .6 * z)) ** 2) * ins * k * 1.25)
                mid, off = yy + (low - top) / n * .5, (r.rand() - .5) * w * .5; put(np.where((np.abs(x - cx - off) < w * (.2 + .25 * r.rand())) & (np.abs(y - mid) < .9 + .9 * z), k * 1.7, 0))  # 얇은 틈: 네모 창을 내면 빌딩으로 읽힌다
                if r.rand() < .6: put(np.where(np.hypot(x - cx + off * .8 + w * .3, y - mid + 3 * z) < 1.1 + 1.2 * z, k * 1.9, 0))
            yy = top + 10 + 50 * np.abs(np.sin((x - cx) / (w * 2.4))); put(np.exp(-((y - yy - 26 * z) / 1.5) ** 2) * (np.abs(x - cx) < w * 1.9) * k * .9)  # 함과 함을 잇는 늘어진 전선
    return m * (.9 + .1 * r.rand(H, W))


def item(tok):
    n, _, rest = tok.partition('@'); p = rest.split(','); return n, int(p[0]), int(p[1]), int(p[2]), 'f' in p[3:], next((float(v) for v in p[3:] if v != 'f'), 1.)


def grow(m):
    '''뒤 배경은 적힌 크기로 그려 K 배로 늘린다: 산줄기와 안개는 부드러워서 늘려도 선이 깨지지 않는다'''
    return np.clip(np.asarray(Image.fromarray(m.astype(np.float32), 'F').resize((round(W * K), round(H * K)), Image.BICUBIC), float), 0, 1)


def bake(i):
    kind, *things = LAND[i].split(); m = grow(backdrop(kind, i + 11)); shine = np.zeros_like(m); w0, h0, cw, ch = round(W * K), round(H * K), round(CW * K), round(CH * K)
    for tok in things:
        n, x, y, high, flip, k = item(tok); x, y, high = round(x * K), round(y * K), round(high * K)
        if n == 'r:moon':  # 산 뒤에서 뜬다. 빛은 종이색으로 따로 얹는다
            t, lit = moonlit(high); h, w = t.shape; y += (h - high) // 2; back = m.copy(); over(m, t * k, x - w // 2, y - h); m = np.maximum(m * (1 - np.clip(back * 3, 0, 1)), back)
            over(shine, lit, x - w // 2, y - h); shine *= 1 - np.clip(back * 3.2, 0, 1); continue
        t = ink(n, high, flip, round(330 * K)); h, w = t.shape
        yy = np.arange(h) / h; t = t * (1 - .9 * smooth((yy - .62) / .38))[:, None] * (.5 + .5 * k)  # 발치는 안개에 잠긴다
        if k < .75: t = t * .35 + blur(t, 1.2 * K) * .65
        over(m, t * k, x - w // 2, y - h); cover = np.zeros_like(m); over(cover, t, x - w // 2, y - h); shine *= 1 - np.clip(cover * 2, 0, 1)
    ax, ay = np.arange(w0) / K, np.arange(h0) / K
    wob = 20 * np.sin(ax / 47. + i) + 11 * np.sin(ax / 19. + 1.3 * i); yy = ay[:, None] + wob[None, :]
    side = np.minimum(smooth((ax + 30) / 80.), smooth((W + 30 - ax) / 80.))
    m = m * (1 - smooth((yy - 262) / 100.)) * smooth((ay[:, None] + 4) / 46.) * side[None, :]; shine = np.vstack([shine * side[None, :], np.zeros((ch, w0))])
    cells = np.zeros((ch, w0)); names = (MORE[i + 1].split() if i + 1 in MORE else [t.split('@')[0] for t in things][::-1])
    names = [n for n in names if n not in ('r:cloud', 'r:sun', 'r:moon')] or names
    names = list(dict.fromkeys(names)); assert len(names) >= 3, (i + 1, names)
    for c in range(3):
        n = names[c % len(names)]; t = ink(n, round((178 if c < len(names) else 132) * K), c >= len(names), round(148 * K)); h, w = t.shape
        t = t * (1 - .8 * smooth((np.arange(h) / h - .74) / .26))[:, None]; over(cells, t, c * cw + (cw - w) // 2, ch - round(6 * K) - h)
    return np.vstack([np.clip(m, 0, 1) ** .82, np.clip(cells, 0, 1)]), shine  # 멀리 선 풍경은 화면에서 안개·빛에 한 번 더 묻힌다


def main():
    ap = argparse.ArgumentParser(description=__doc__); ap.add_argument('--sheet'); ap.add_argument('--only'); ap.add_argument('--out', default=OUT); o = ap.parse_args()
    assert len(LAND) == 52, len(LAND); os.makedirs(o.out, exist_ok=True); total = 0; seen = []
    for i in ([int(v) - 1 for v in o.only.split(',')] if o.only else range(52)):
        m, shine = bake(i); rgba = np.zeros(m.shape + (4,), np.uint8); z = shine[..., None]; rgba[..., :3] = np.uint8(np.array([34, 30, 31.]) * (1 - z) + np.array([255, 250, 234.]) * z); rgba[..., 3] = np.uint8(np.maximum(m * (1 - shine), shine) * 255)
        f = os.path.join(o.out, '%02d.webp' % (i + 1)); Image.fromarray(rgba, 'RGBA').save(f, 'WEBP', quality=50, alpha_quality=72, method=6); total += os.path.getsize(f); seen.append((i, m))
    print(len(seen), '장', total // 1024, 'KB')
    if o.sheet:
        c = 9; w, h = 210, 274; sh = Image.new('RGB', (c * w, (len(seen) + c - 1) // c * h), (238, 229, 210)); d = ImageDraw.Draw(sh)
        for q, (i, m) in enumerate(seen):
            p = np.array([238, 229, 210.]); k = np.array([34, 30, 31.]); im = Image.fromarray(np.uint8(p + (k - p) * (m * .62)[..., None])); im.thumbnail((w - 4, h - 12))
            sh.paste(im, ((q % c) * w, (q // c) * h + 11)); d.text(((q % c) * w, (q // c) * h), str(i + 1), fill=(160, 40, 30))
        sh.save(o.sheet, quality=90)


if __name__ == '__main__':
    main()
