"""효과음 묶음 만들기.

받아 둔 원음(ElevenLabs 효과음, 4벌씩)에서 고른 것을 다듬고 겹쳐 한 파일로 붙인다.
  python3 tools/build-sfx-v43.py <원음 폴더> [--wav 확인용 폴더]
결과: media/sfx-v43/sfx.mp3 + src/sfx-bank-v43.js(자리표)

- 크기는 귀에 들리는 크기(K-가중, 50ms 최대)로 맞춘다. 자리표의 g 를 곱하면 모든 조각이 REF dB 가 된다.
  그래서 audio-v37.js 의 level 숫자가 곧 들리는 크기다.
- 폰 스피커는 300Hz 아래를 거의 못 낸다. 낮은 북소리는 sat(부드러운 찌그러뜨림)으로 배음을 만들어
  폰에서도 들리게 한다(phone: 350Hz 위만 남겼을 때의 크기).
- MP3 는 푸는 쪽마다 앞에 붙는 빈 시간이 다르다. 맨 앞의 똑 소리(MARK)를 찾아 자리를 맞춘다.
"""
import argparse, json, os, subprocess, sys
import numpy as np

SR = 44100
REF = -14.0          # 모든 조각의 기준 크기(dBFS, K-가중 50ms 최대)
GAP = .09            # 조각 사이 빈 시간(초)
MARK = .05           # 맞춤 표시(똑)의 자리
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


# ---- 신호 다루기 -----------------------------------------------------------
def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


def envelope(x, ms=5):
    n = max(1, int(SR * ms / 1000))
    return np.sqrt(np.convolve(x ** 2, np.ones(n) / n, 'same'))


def onset(x, below=-26):
    """가장 큰 곳보다 below dB 작은 크기를 처음 넘는 자리."""
    e = envelope(x)
    return int(np.argmax(e > e.max() * 10 ** (below / 20)))


def shape(x, *bands):
    """('hp',f) ('lp',f) ('peak',f,dB,옥타브폭) 를 주파수 쪽에서 한 번에 곱한다(짧은 소리라 울림 걱정이 없다)."""
    pad = np.concatenate([x, np.zeros(4096)])
    X = np.fft.rfft(pad)
    f = np.maximum(np.fft.rfftfreq(len(pad), 1 / SR), 1e-3)
    g = np.ones_like(f)
    for b in bands:
        if b[0] == 'hp':
            g *= (f / b[1]) ** 3 / np.sqrt(1 + (f / b[1]) ** 6)
        elif b[0] == 'lp':
            g /= np.sqrt(1 + (f / b[1]) ** 6)
        else:
            g *= 10 ** (b[2] / 20 * np.exp(-.5 * (np.log2(f / b[1]) / (b[3] / 2)) ** 2))
    return np.fft.irfft(X * g, len(pad))[:len(x)]


def rate(x, r):
    """빠르기와 높이를 함께 r 배로(테이프처럼). 네 배로 촘촘히 한 뒤 잇는다."""
    if r == 1:
        return x
    n = len(x)
    X = np.fft.rfft(x, n)
    up = np.fft.irfft(np.concatenate([X, np.zeros(2 * n + 1 - len(X))]), 4 * n) * 4
    at = np.arange(int(n / r)) * r * 4
    return np.interp(at, np.arange(len(up)), up)


def sat(x, drive):
    """낮은 소리에 배음을 얹는다."""
    p = np.abs(x).max() + 1e-9
    return np.tanh(x / p * drive) / np.tanh(drive) * p


def fade(x, head=.002, tail=.05):
    x = x.copy()
    a, b = min(len(x), int(head * SR)), min(len(x), int(tail * SR))
    if a:
        x[:a] *= .5 - .5 * np.cos(np.pi * np.arange(a) / a)
    if b:
        x[-b:] *= .5 + .5 * np.cos(np.pi * np.arange(b) / b)
    return x


def k_weight(x, phone=False):
    X = np.fft.rfft(x, len(x) + 4096)
    f = np.maximum(np.fft.rfftfreq(len(x) + 4096, 1 / SR), 1e-3)
    g = f ** 2 / (f ** 2 + 60 ** 2) * 10 ** (4 / 20 / (1 + (1500 / f) ** 2.2))
    if phone:
        g *= f ** 4 / (f ** 4 + 350 ** 4)
    return np.fft.irfft(X * g, len(x) + 4096)


def loud(x, phone=False):
    k = k_weight(x, phone)
    n = int(.05 * SR)
    return 20 * np.log10(np.sqrt(np.convolve(k ** 2, np.ones(n) / n, 'same').max()) + 1e-9)


def unit(x):
    """겹칠 때 층마다 같은 크기에서 시작하도록 들리는 크기를 REF 로 맞춘다."""
    return x * 10 ** ((REF - loud(x)) / 20)


class Take:
    """원음 한 벌. cut/eq/... 를 이어 쓰고 마지막에 .x 를 쓴다."""
    folder = ''

    def __init__(self, name, start=None, length=None, below=-26):
        x = load(os.path.join(self.folder, name + '.mp3'))
        a = onset(x, below) - int(.003 * SR) if start is None else int(start * SR)
        a = max(0, a)
        self.x = x[a:a + int(length * SR)] if length else x[a:]

    def do(self, fn, *a):
        self.x = fn(self.x, *a)
        return self


def layer(name, db=0, at=0, start=None, length=None, eq=(), r=1, drive=0, tail=.05, head=.002, below=-26):
    x = Take(name, start, length, below).x
    if r != 1:
        x = rate(x, r)
    if drive:
        x = sat(x, drive)
    if eq:
        x = shape(x, *eq)
    return at, unit(fade(x, head, tail)) * 10 ** (db / 20)


def mix(*layers, drive=0, eq=(), length=None, tail=.05):
    n = max(int(at * SR) + len(x) for at, x in layers)
    y = np.zeros(n)
    for at, x in layers:
        a = int(at * SR)
        y[a:a + len(x)] += x
    if drive:
        y = sat(y, drive)
    if eq:
        y = shape(y, *eq)
    if length:
        y = y[:int(length * SR)]
    return fade(y, .0015, tail)


def glide(f0, f1, length, attack=.004, shape_='tri'):
    """음이 미끄러지는 짧은 몸통. 폰에서 낮은 타격의 자리를 잡아 준다."""
    t = np.arange(int(length * SR)) / SR
    f = f0 * (f1 / f0) ** (t / length)
    p = 2 * np.pi * np.cumsum(f) / SR
    w = np.sin(p) + (np.sin(3 * p) / 9 if shape_ == 'tri' else 0)
    return unit(w * np.minimum(1, t / attack) * np.exp(-t / length * 4.5))


# ---- 소리 표 ---------------------------------------------------------------
# 음이 있는 소리는 배경음 음계(레·솔·라가 모든 곡에 들어 있다)에 맞춰 빠르기를 정한다. 괄호 안은 원음에서 잰 높이(Hz).
D4, A4, D5, G5, A5, D6 = 293.7, 440.0, 587.3, 784.0, 880.0, 1174.7


def recipes():
    R = {}
    # 작은 몹: 먹이 튀는 소리에 나무 두드림을 얇게. 세 벌을 번갈아 쓴다.
    for i, (ink, wood, r) in enumerate((('kill-ink-1', 'kill-wood-3', 1), ('kill-ink-2', 'kill-wood-2', .94), ('kill-ink-3', 'kill-wood-1', 1.06))):
        R[f'kill{i + 1}'] = mix(layer(ink, 0, .003, length=.2, eq=(('hp', 180), ('lp', 5200)), r=.86, tail=.12, below=-9),
                                layer(wood, 0, 0, length=.2, eq=(('hp', 160), ('peak', 420, 4, 1.4), ('lp', 6500)), r=r, tail=.12, below=-12))
    # 큰 몹·부서지는 덩어리: 묵직한 깨짐 뒤에 흩어지는 조각
    R['crush1'] = mix(layer('bigmob-2', 0, 0, length=.62, eq=(('hp', 70), ('peak', 480, 5, 1.6), ('lp', 5600)), drive=1.8, tail=.3, below=-14))
    R['crush2'] = mix(layer('bigmob-3', 0, 0, length=.6, eq=(('hp', 70), ('peak', 520, 6, 1.6), ('lp', 4600)), drive=1.8, tail=.3, below=-14))
    # 영웅이 맞음: 둔탁한 몸통(배음을 얹어 폰에서도 들림) + 낮게 찢기는 종이. 탄이 지워지는 맑은 소리와 반대로 어둡게.
    R['hurt'] = mix(layer('hurt-body-1', 0, 0, length=.42, drive=5, eq=(('hp', 70), ('peak', 520, 6, 1.6), ('lp', 2600)), tail=.25, below=-12),
                    layer('hurt-tear-3', -7, .012, length=.34, eq=(('hp', 200), ('lp', 1900)), r=.8, tail=.18, below=-14),
                    (0, glide(430, 150, .26) * 10 ** (-5 / 20)))
    # 쓰러짐: 큰북 한 번과 긴 어둠
    R['fallen'] = mix(layer('fallen-1', 0, 0, length=1.7, drive=2.2, eq=(('hp', 60), ('peak', 420, 4, 1.8), ('lp', 4200)), tail=1.0),
                      layer('hurt-tear-2', -9, .02, length=.5, eq=(('lp', 1500),), r=.7, tail=.25))
    # 보스가 무너짐: 큰 울림(349Hz·155Hz) + 터지는 먹
    R['bossDown'] = mix(layer('boss-down-2', 0, 0, length=2.4, drive=1.8, eq=(('hp', 55), ('peak', 640, 3, 2), ('lp', 6000)), r=D4 / 349, tail=1.5),
                        layer('boss-down-4', -5, .0, length=2.4, eq=(('hp', 55), ('lp', 3000)), r=D4 / 2 / 155, tail=1.4),
                        layer('boss-burst-1', -4, .0, length=.5, eq=(('hp', 90), ('lp', 5200)), tail=.3, below=-14))
    R['burst1'] = mix(layer('boss-burst-3', 0, 0, length=.42, eq=(('hp', 80), ('peak', 500, 3, 1.6), ('lp', 5000)), drive=1.5, tail=.25, below=-14))
    R['burst2'] = mix(layer('boss-burst-1', 0, 0, length=.46, eq=(('hp', 80), ('peak', 500, 3, 1.6), ('lp', 5000)), drive=1.5, r=.9, tail=.28, below=-14))
    # 패턴 격파(탄이 지워짐): 작은 징(436Hz)을 네 번 올려 치고 먹이 위로 쓸린다. 맑고 따뜻하게.
    run = [layer('phase-break-4', db, i * .062, length=1.3, eq=(('hp', 220), ('lp', 5600)), r=f / 436, tail=.7)
           for i, (f, db) in enumerate(((D5, -4), (G5, -3), (A5, -2), (D6, 0)))]
    R['phase'] = mix(*run, layer('laser-fire-2', -10, 0, length=.5, eq=(('hp', 900), ('lp', 5200)), r=1.25, tail=.25, below=-14), length=1.1, tail=.5)
    # 필살기: 넓은 폭발(기억사수)·시계탑 종(서하, 치는 음 506Hz)
    R['bomb'] = mix(layer('bomb-boom-4', 0, 0, length=1.5, drive=3.2, eq=(('hp', 55), ('peak', 460, 7, 2), ('lp', 5200)), tail=.9),
                    layer('laser-fire-4', -8, 0, length=.7, eq=(('hp', 300), ('lp', 3600)), r=.8, tail=.35, below=-14),
                    layer('boss-burst-2', -5, 0, length=.4, eq=(('hp', 90), ('lp', 4000)), tail=.25, below=-14))
    R['bombBell'] = mix(layer('bomb-bell-4', 0, 0, length=1.6, eq=(('hp', 150), ('lp', 5200)), r=A4 / 506, tail=1.0, below=-14),
                        layer('bomb-boom-4', -4, 0, length=.9, drive=3, eq=(('hp', 60), ('peak', 420, 6, 2), ('lp', 3600)), tail=.6))
    # 광선: 기 모으는 빨려듦 → 큰 붓이 종이를 가르는 쓸림
    R['laserWarn'] = mix(layer('charge-2', 0, 0, length=.72, eq=(('hp', 160), ('peak', 700, 4, 1.6), ('lp', 4200)), below=-22, tail=.03))
    R['laserFire'] = mix(layer('laser-fire-4', 0, 0, length=.62, eq=(('hp', 120), ('peak', 700, 8, 2), ('lp', 3400)), r=.82, tail=.3, below=-14),
                         layer('bomb-boom-4', 0, 0, length=.5, drive=4, eq=(('hp', 70), ('peak', 380, 6, 1.8), ('lp', 2600)), tail=.32))
    R['charge'] = mix(layer('charge-4', 0, 0, length=.62, eq=(('hp', 130), ('lp', 3600)), below=-24, tail=.05))
    # 보스 등장: 북과 바라 / 나팔(312Hz) / 대금(645Hz)
    R['reveal'] = mix(layer('boss-reveal-3', 0, 0, length=1.7, drive=1.8, eq=(('hp', 55), ('peak', 420, 4, 2), ('lp', 5200)), tail=1.0),
                      layer('boss-reveal-2', -5, .0, length=1.6, eq=(('hp', 200), ('lp', 5000)), tail=1.0))
    R['horn'] = mix(layer('warning-2', 0, 0, length=1.05, eq=(('hp', 180), ('lp', 3000)), r=D4 / 312, head=.03, tail=.28))
    R['summon'] = mix(layer('summon-2', 0, 0, length=.72, eq=(('hp', 250), ('lp', 4200)), r=D5 / 645, head=.02, tail=.12))
    # 도장·빗장·솟는 먹물
    R['stamp'] = mix(layer('seal-stamp-1', 0, 0, length=.4, drive=2, eq=(('hp', 75), ('peak', 420, 5, 1.5), ('lp', 4200)), tail=.25, below=-14),
                     layer('phase-break-4', -9, .03, length=.95, eq=(('hp', 200), ('lp', 3800)), r=A4 / 436, tail=.7))
    R['gate'] = mix(layer('gate-clang-1', 0, 0, length=.5, eq=(('hp', 90), ('lp', 4400)), drive=1.4, tail=.25, below=-12))
    R['swell1'] = mix(layer('riser-swell-4', 0, 0, length=.72, drive=2.2, eq=(('hp', 80), ('peak', 480, 7, 1.6), ('lp', 3200)), below=-16, tail=.12))
    R['swell2'] = mix(layer('riser-swell-1', 0, 0, length=.6, drive=2, eq=(('hp', 80), ('peak', 520, 5, 1.6), ('lp', 3200)), below=-14, tail=.12))
    # 큰 무기·대포
    R['throw1'] = mix(layer('weapon-throw-1', 0, 0, length=.62, eq=(('hp', 90), ('peak', 600, 3, 1.6), ('lp', 4200)), below=-14, tail=.2))
    R['throw2'] = mix(layer('weapon-throw-4', 0, 0, length=.5, eq=(('hp', 90), ('peak', 600, 3, 1.6), ('lp', 4200)), below=-14, tail=.2))
    R['cannon'] = mix(layer('bomb-boom-3', 0, 0, length=.75, drive=4.5, eq=(('hp', 65), ('peak', 420, 7, 1.8), ('lp', 3600)), tail=.5))
    # 끝(종 603Hz)
    R['win'] = mix(layer('win-4', 0, 0, length=2.8, eq=(('hp', 60), ('peak', 500, 2, 2), ('lp', 6200)), below=-14, tail=1.3))
    R['lose'] = mix(layer('lose-2', 0, 0, length=2.3, eq=(('hp', 180), ('lp', 3400)), r=A4 / 603, tail=1.5, below=-14))
    # 나무 박(여덟 박 장단), 심장, 스침, 화면 단추, 책장
    R['wood'] = mix(layer('kill-wood-3', 0, 0, length=.2, eq=(('hp', 200), ('lp', 4200)), tail=.12, below=-12))
    R['heart'] = mix(layer('hurt-body-2', 0, 0, length=.2, drive=4, eq=(('hp', 60), ('peak', 380, 6, 1.6), ('lp', 1500)), tail=.12, below=-12),
                     layer('hurt-body-2', -3, .19, length=.22, drive=4, eq=(('hp', 60), ('peak', 380, 6, 1.6), ('lp', 1500)), r=.92, tail=.14, below=-12))
    R['flick'] = mix(layer('kill-ink-4', 0, 0, length=.075, eq=(('hp', 900), ('lp', 5200)), r=1.15, tail=.05, below=-8))
    R['tap'] = mix(layer('kill-wood-1', 0, 0, length=.09, eq=(('hp', 260), ('lp', 3200)), r=.9, tail=.06, below=-10))
    R['page'] = mix(layer('laser-fire-3', 0, 0, start=.3, length=.26, eq=(('hp', 700), ('lp', 4200)), r=1.3, head=.03, tail=.12))
    # 보스의 마지막 큰 먹 불꽃: 두 겹 터짐 + 낮지 않은 울림 + 흩어지는 마른 먹(보스 무너짐보다 밝고 넓게, 저음은 걷어 낸다)
    R['bloom'] = mix(layer('boss-burst-4', 0, 0, length=.6, eq=(('hp', 110), ('peak', 620, 3, 1.8), ('lp', 5600)), drive=1.6, tail=.36, below=-14),
                     layer('boss-burst-2', -2, .012, length=.5, eq=(('hp', 110), ('lp', 4200)), r=.88, tail=.3, below=-14),
                     layer('boss-down-3', -3, 0, length=1.5, eq=(('hp', 140), ('peak', 640, 3, 2), ('lp', 4200)), r=D4 / 333, tail=1.0),
                     layer('bigmob-1', -10, .07, length=.6, eq=(('hp', 500), ('lp', 5200)), r=.9, tail=.45, below=-14))
    return R


# 자리표 뒤에 붙는 읽는 쪽. 받기에 실패하면 아무 일도 하지 않는다(부르는 쪽은 합성음으로 계속 간다).
LOADER = """  // MP3 는 푸는 쪽마다 앞에 붙는 빈 시간이 다르다 → 맨 앞 똑 소리가 문턱을 넘는 자리로 맞춘다.
  api.shift=function(buffer){var d=buffer.getChannelData(0),n=Math.min(d.length,Math.floor(buffer.sampleRate*.2)),i;for(i=0;i<n;i++)if(Math.abs(d[i])>.25)return i/buffer.sampleRate-api.mark;return 0;};
  api.load=function(ctx,done){
    if(!root.fetch)return;
    try{
      root.fetch(api.url).then(function(r){if(!r.ok)throw new Error('sfx '+r.status);return r.arrayBuffer();})
        .then(function(bytes){ctx.decodeAudioData(bytes,function(buffer){done(buffer,api.shift(buffer));},function(){});}).catch(function(){});
    }catch(e){}
  };
  if(typeof module==='object'&&module.exports)module.exports=api;root.HapilSfx=api;
})(typeof window!=='undefined'?window:globalThis);
"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('masters')
    ap.add_argument('--wav')
    ap.add_argument('--rate', default='80k')
    a = ap.parse_args()
    Take.folder = a.masters
    R = recipes()
    parts = [np.zeros(int(.2 * SR))]
    m = int(MARK * SR)
    parts[0][m:m + 44] = .9 * np.hanning(44) * np.sign(np.sin(np.arange(44) * .9))
    at, table = .2, {}
    print('%-10s %5s %6s %6s %6s' % ('조각', '길이', '꼭대기', '들림', '폰'))
    for name, x in R.items():
        x = x / (np.abs(x).max() + 1e-9) * .82
        lv, ph = loud(x), loud(x, True)
        table[name] = [round(at, 4), round(len(x) / SR, 3), round(10 ** ((REF - lv) / 20), 3)]
        print('%-10s %5.2f %6.1f %6.1f %6.1f' % (name, len(x) / SR, REF - lv - 1.7, REF, REF - lv + ph))
        parts += [x, np.zeros(int(round((at + len(x) / SR + GAP) * SR)) - int(round(at * SR)) - len(x))]
        at = sum(len(p) for p in parts) / SR
        if a.wav:
            os.makedirs(a.wav, exist_ok=True)
            (x * 10 ** ((REF - lv) / 20)).astype(np.float32).tofile(os.path.join(a.wav, name + '.f32'))
    y = np.concatenate(parts)
    out = os.path.join(ROOT, 'media/sfx-v43')
    os.makedirs(out, exist_ok=True)
    mp3 = os.path.join(out, 'sfx.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame',
                    '-b:a', a.rate, '-map_metadata', '-1', mp3], input=y.astype(np.float32).tobytes(), check=True)
    back = load(mp3)
    seen = int(np.argmax(np.abs(back[:int(.15 * SR)]) > .25)) / SR   # 읽는 쪽도 같은 문턱(.25)으로 찾는다
    if not .03 < seen < .09:
        sys.exit('맞춤 표시를 찾지 못했다: %.4f' % seen)
    with open(os.path.join(ROOT, 'src/sfx-bank-v43.js'), 'w', encoding='utf-8') as f:
        f.write('/* 효과음 묶음 자리표. tools/build-sfx-v43.py 가 만든다(손으로 고치지 않는다).\n'
                ' * 이름: [시작(초), 길이(초), 크기 배수]. 배수를 곱하면 모든 조각이 귀에 같은 크기(ref dB)로 들린다. mark = 맨 앞 똑 소리의 자리. */\n'
                "(function(root){\n  'use strict';\n  var api={url:'media/sfx-v43/sfx.mp3',ref:%s,mark:%s,length:%s,at:{\n" % (REF, round(seen, 4), round(len(y) / SR, 3)))
        f.write(',\n'.join('    %s:%s' % (k, json.dumps(v).replace(' ', '')) for k, v in table.items()))
        f.write("\n  }};\n" + LOADER)
    print(len(table), '조각', round(len(y) / SR, 1), '초', os.path.getsize(mp3) // 1024, 'KB')


if __name__ == '__main__':
    main()
