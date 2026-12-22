#!/usr/bin/env python3
"""장구·가야금 소리 은행(src/janggu-bank-v43.js)을 만든다. 리듬 레이저의 덩·쿵·덕과 차오르는 박에 쓴다.
사용: build-janggu-bank-v43.py [FluidR3_GM.sf2] [출력.js]   (fluidsynth, numpy 필요: apt install fluidsynth fluid-soundfont-gm)
- 쿵(궁편): 낮은 톰·태고 원음에 둥근 막의 울림을 겹친다. 폰 스피커가 내는 300~900Hz 몸통을 두어 묻히지 않게 한다.
- 덕(채편): 콩가·림샷 원음에 짧은 막의 울림과 채 소리. 5.6kHz 위는 깎아 귀를 찌르지 않는다.
- 가야금: 고토 원음 두 음(64·70). 다른 음은 게임이 재생 속도로 맞춘다.
- 원음: Fluid R3 GM(Frank Wen). 22050Hz 모노 8비트 μ-law, 짧은 방 울림까지 담는다."""
import sys,os,struct,subprocess,tempfile,base64,numpy as np
SF=sys.argv[1] if len(sys.argv)>1 else '/usr/share/sounds/sf2/FluidR3_GM.sf2'
OUT=sys.argv[2] if len(sys.argv)>2 else 'src/janggu-bank-v43.js'
SR=44100;RATE=22050;rng=np.random.default_rng(11)

def varlen(n):
    o=[n&127];n>>=7
    while n:o.insert(0,(n&127)|128);n>>=7
    return bytes(o)
def note(prog,midi,vel,drums=False):  # 사운드폰트의 한 음을 잔향 없이 그린다
    ch=9 if drums else 0
    ev=varlen(0)+bytes([0xC0|ch,prog])+varlen(0)+bytes([0x90|ch,midi,vel])+varlen(1920)+bytes([0x80|ch,midi,0])+varlen(960)+bytes([0xFF,0x2F,0])
    with tempfile.TemporaryDirectory() as d:
        mid,raw=os.path.join(d,'n.mid'),os.path.join(d,'n.raw')
        with open(mid,'wb') as f:f.write(b'MThd'+struct.pack('>IHHH',6,0,1,480)+b'MTrk'+struct.pack('>I',len(ev))+ev)
        subprocess.run(['fluidsynth','-ni','-R','0','-C','0','-g','0.8','-r',str(SR),'-O','float','-T','raw','-F',raw,SF,mid],check=True,capture_output=True)
        a=np.fromfile(raw,'<f4').reshape(-1,2).mean(1).astype(float)
    a=a[max(0,int(np.argmax(np.abs(a)>.05*np.abs(a).max()))-30):];return a/np.abs(a).max()

def filt(x,fn):
    n=len(x);F=1<<(2*n-1).bit_length();return np.fft.irfft(np.fft.rfft(x,F)*fn(np.fft.rfftfreq(F,1/SR)),F)[:n]
def hp(fc,o):return lambda f:1/np.sqrt(1+(fc/np.maximum(f,1e-3))**(2*o))
def lp(fc,o):return lambda f:1/np.sqrt(1+(f/fc)**(2*o))
def bell(fc,db,octave):return lambda f:10**(db/20*np.exp(-.5*(np.log2(np.maximum(f,1)/fc)/(octave/2))**2))
def norm(x):return x/np.abs(x).max()
def noise(s,lo,hi,decay):
    n=int(s*SR);x=filt(rng.standard_normal(n+400),lambda f:hp(lo,3)(f)*lp(hi,3)(f))[200:200+n];return norm(x*np.exp(-np.arange(n)/SR/decay))
def rate(a,r,s):  # 재생 속도로 음높이를 옮긴다
    p=np.arange(0,min(len(a)-1,int(s*SR*r)),r);a=np.interp(p,np.arange(len(a)),a);f=int(.03*SR);a[-f:]*=np.linspace(1,0,f);return norm(a)
def skin(f0,parts,glide,s):  # 둥근 막의 부분음. 칠 때 살짝 높게 시작해 제 음으로 내려앉는다
    t=np.arange(int(s*SR))/SR;ph=2*np.pi*f0*np.cumsum(1+glide*np.exp(-t/.022))/SR
    x=sum(a*np.exp(-t/d)*np.sin(ph*r+r) for r,a,d in parts);x[:44]*=np.linspace(0,1,44);return norm(x)
def mix(*xs):
    o=np.zeros(max(len(a) for a,_ in xs))
    for a,g in xs:o[:len(a)]+=a*g
    return norm(o)
def room(x,s,g,total):  # 짧은 방 울림
    n=int(s*SR);ir=np.random.default_rng(3).standard_normal(n)*np.exp(-np.arange(n)/SR*6.9/s);ir[:int(.009*SR)]=0
    ir=filt(ir,lambda f:hp(250,1)(f)*lp(4500,1)(f));ir/=np.sqrt((ir**2).sum());o=np.zeros(int(total*SR));o[:min(len(x),len(o))]=x[:len(o)]
    o=o+g*np.convolve(o,ir)[:len(o)];f=int(.06*SR);o[-f:]*=np.linspace(1,0,f)**2;return o

conga=note(0,62,110,True)
def kung():
    x=mix((rate(note(117,55,110),.94,.6),.55),(rate(note(116,84,110),.98,.6),.35),
        (skin(158,((1,1,.17),(1.59,.62,.12),(2.14,.5,.10),(2.65,.4,.085),(3.16,.34,.07),(4.06,.22,.05)),.16,.55),.75),
        (noise(.09,380,1050,.022),.42),(rate(conga,.55,.2),.22))
    return norm(filt(np.tanh(1.7*x),lambda f:hp(85,2)(f)*lp(3800,1)(f)*bell(520,3,1.6)(f)))
def deok():
    x=mix((skin(372,((1,1,.055),(1.59,.75,.045),(2.14,.6,.036),(2.65,.45,.03),(3.5,.35,.022)),.07,.28),.7),
        (rate(conga,1.12,.2),.45),(rate(note(0,37,110,True),.92,.2),.34),(noise(.06,1300,4300,.010),.55),(noise(.12,700,1900,.026),.24))
    return norm(filt(np.tanh(1.5*x),lambda f:hp(230,2)(f)*lp(5600,2)(f)*bell(1900,2.5,1.4)(f)))
def gayageum(m):
    return norm(filt(mix((note(107,m,85)[:SR],1),(note(107,m+12,85)[:int(.6*SR)],.42),(noise(.03,1500,3800,.006),.16)),lp(6000,2)))
clips=[('kung',room(kung(),.45,.16,.52)),('deok',room(deok(),.45,.16,.30)),('string64',room(gayageum(64),.7,.2,.72)),('string70',room(gayageum(70),.7,.2,.72))]

parts=[]
for name,x in clips:
    x=norm(filt(x,lp(9500,6))[::SR//RATE])*.98
    y=np.sign(x)*np.log1p(255*np.abs(x))/np.log(256);q=np.round((y+1)/2*255).astype(np.uint8)
    parts.append('%s:"%s"'%(name,base64.b64encode(q.tobytes()).decode()));print(name,'%.2f초'%(len(q)/RATE),len(q),'바이트')
with open(OUT,'w') as f:
    f.write('/* 장구(쿵·덕)와 가야금 소리 은행(자동 생성: tools/build-janggu-bank-v43.py). 8비트 μ-law, %d Hz 모노. 원음: Fluid R3 GM(Frank Wen, CC BY 3.0) */\n'%RATE)
    f.write("(function(root){'use strict';var RATE=%d,BANK={%s};\n"%(RATE,','.join(parts)))
    f.write("  function decode(name){var b=BANK[name];if(!b)return null;var s=(typeof atob==='function'?atob(b):Buffer.from(b,'base64').toString('binary')),out=new Float32Array(s.length),i,y;for(i=0;i<s.length;i++){y=s.charCodeAt(i)/255*2-1;out[i]=(y<0?-1:1)*(Math.pow(256,Math.abs(y))-1)/255;}return {rate:RATE,samples:out};}\n")
    f.write("  var api={names:Object.keys(BANK),decode:decode};if(typeof module==='object'&&module.exports)module.exports=api;root.HapilJanggu=api;\n})(typeof window!=='undefined'?window:globalThis);\n")
