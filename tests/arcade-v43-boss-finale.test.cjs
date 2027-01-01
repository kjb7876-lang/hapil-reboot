'use strict';
/* 보스의 마지막 순간(12-25, src/ink-finale-v43.js): 멈춘 한 장 → 붓 한 획 → 먹 불꽃 → 큰 먹 불꽃과 하트.
 * 다음 스테이지가 시작되기 전에 끝나는지, 박이 점점 좁아지는지, 그림을 못 받았을 때 예전 길로 가는지, 감싸는 고리·핏빛이 없는지 본다. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const SRC=read('src/ink-finale-v43.js'),APP=read('src/arcade-app-v43.js'),HTML=read('arcade.html'),Impact=require('../src/arcade-impact-v43.js');
const DT=1/60,BOSS={x:180,y:150,tall:150,dir:1,mid:false},MID=Object.assign({},BOSS,{mid:true,tall:100});
/* 붓 그림을 받은 브라우저 흉내: 실제 finish-ink.webp 로 그린다 */
async function kit(ready){
  const img=await loadImage(path.join(root,'media/arcade-v43-ink/finish-ink.webp'));
  const real=c=>{const get=c.getContext.bind(c);let g=null;c.getContext=()=>{if(!g){g=get('2d');const draw=g.drawImage.bind(g);g.drawImage=(im,...a)=>draw(im.real||im,...a);}return g;};return c;};
  const w={document:{createElement:()=>real(createCanvas(8,8))}};w.window=w;
  w.Image=function(){Object.defineProperty(this,'src',{set(){}});this.complete=!!ready;this.naturalWidth=ready?img.width:0;this.naturalHeight=ready?img.height:0;this.real=img;};
  vm.runInNewContext(read('src/ink-fx-v43.js'),w);vm.runInNewContext(SRC,w);
  const canvas=(cw,ch)=>{const c=real(createCanvas(cw,ch));return {c,g:c.getContext('2d')};};
  return {F:w.HapilFinale,canvas};
}
const dark=(g,x,y,w,h)=>{const d=g.getImageData(x,y,w,h).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>150&&d[i]<90)n++;return n/(w*h);};

test('박: 작은 불꽃은 간격이 좁아지며 터지고, 큰 불꽃 하나로 끝난 뒤에야 하트와 결산이 나온다',async()=>{
  const {F}=await kit(true);
  for(const o of [BOSS,MID]){
    assert.equal(F.start(o),true);const K=F.KIND[o.mid?'mid':'boss'],hits=[];let t=0,pend=0,busy=0,q;
    for(let i=0;i<300&&F.on();i++){F.tick(DT);t+=DT;while((q=F.next()))hits.push({t,last:q.last,x:q.x,y:q.y});if(F.pending())pend=t;if(F.busy())busy=t;}
    assert.equal(hits.length,K.beats.length+1);assert.deepEqual(hits.map(h=>!!h.last),Array.from(K.beats,()=>false).concat(true));
    assert(hits[0].t>K.still,'멈춘 한 장이 끝난 뒤에 터진다');
    const small=hits.slice(0,-1).map(h=>h.t);for(let i=2;i<small.length;i++)assert(small[i]-small[i-1]<=small[i-1]-small[i-2]+1e-6,'간격이 넓어졌다');
    assert(pend-hits.at(-1).t>.1&&pend-hits.at(-1).t<=.3,'잭팟 하트는 큰 불꽃이 활짝 핀 모습을 한 번 보인 뒤에 그 불꽃에서 나온다 '+(pend-hits.at(-1).t));assert(busy>hits.at(-1).t+.3,'결산 쪽지가 큰 불꽃을 가린다');
    for(const h of hits)assert(Math.abs(h.x-o.x)<o.tall*.5&&Math.abs(h.y-o.y)<o.tall*.5,'불꽃이 몸 밖에서 터진다');
    assert(K.still<=.25,'한 장으로 멈추는 시간이 길다');
  }
});

test('시간: 다음 스테이지로 넘어가기 전에 마무리와 결산 쪽지가 들어간다',async()=>{
  const {F}=await kit(true),ticks=+/BOSS_CLEAR_TICKS=(\d+)/.exec(read('src/arcade-v43.js'))[1];
  Impact.reset();Impact.hit('boss',{});F.start(BOSS);let real=0,ran=0,gone=0,q;
  while(ran<ticks/60){ran+=Impact.time(DT);real+=DT;F.tick(DT);while((q=F.next()))if(q.last)Impact.hit('finish',{});if(!gone&&F.body()<=0)gone=real;assert(real<8);}
  Impact.reset();const K=F.KIND.boss;
  assert(gone>K.end&&gone<real,'몸이 지워지기 전에 다음 구간이 시작된다 '+gone+'/'+real);
  assert(real-K.clear>.7,'결산 쪽지를 읽을 틈이 없다 '+(real-K.clear));assert(K.end+1.05<real,'큰 불꽃이 다음 스테이지까지 남는다');
});

test('갈라진 몸: 획이 지나간 뒤에 두 쪽이 어긋나기 시작해 끝까지 벌어지고, 큰 불꽃이 덮는 사이에만 사라진다',async()=>{
  const {F}=await kit(true),K=F.KIND.boss,far=g=>Math.hypot(g.a.x-g.b.x,g.a.y-g.b.y);
  for(const o of [BOSS,Object.assign({from:{x:150,y:470}},BOSS)]){ // 비스듬히 벤 몸과 총구에서 꿰뚫은 몸
    F.start(o);assert.equal(F.cut(),null,'긋기도 전에 갈라졌다');let was=0,left=1,q;
    for(let t=0;t<K.gone+.05;t+=DT){
      F.tick(DT);while((q=F.next()));const g=F.cut(),b=F.body();
      if(g){assert(far(g)>=was-1e-9,'다시 붙었다');was=far(g);assert(Math.abs(Math.hypot(g.ux,g.uy)-1)<.01);assert(g.uy<0,'획은 영웅 쪽 아래에서 위로');for(const p of [g.a,g.b])assert(Math.abs(p.turn)<.4&&p.y>-BOSS.tall*.06,'몸이 떠오르거나 뒤집힌다');}
      assert(b<=left+1e-9);left=b;if(t<K.end-DT)assert.equal(b,1,'큰 불꽃 전에 몸이 옅어졌다(벤 몸은 끝까지 벤 채로 남는다)');
    }
    assert(was>BOSS.tall*(o.from?.1:.3)&&was<BOSS.tall*(o.from?.4:.55),'벌어진 거리 '+was);assert.equal(left,0);
  }
  F.start(Object.assign({},BOSS,{dir:-1}));for(let i=0;i<9;i++)F.tick(DT);assert(F.cut().ux<0,'반대로 넘어지면 획도 반대쪽');F.stop();assert.equal(F.on(),false);
});

test('꿰뚫는 획: 총구에서 시작해 몸을 지나 판 안에서 끝난다. 영웅이 보스 곁이나 위에 있으면 비스듬히 벤다',async()=>{
  const {F}=await kit(true);
  for(const at of [{x:180,y:470},{x:30,y:560},{x:330,y:400}]){F.start(Object.assign({from:at},BOSS));for(let i=0;i<9;i++)F.tick(DT);const g=F.cut();
    assert.equal(g.x0,at.x);assert.equal(g.y0,at.y);assert(Math.abs((g.cx-g.x0)*g.uy-(g.cy-g.y0)*g.ux)<.01,'몸 한가운데를 지난다');
    assert(g.x1>=0&&g.x1<=360&&g.y1>=0,'붓끝이 판 밖에서 잘린다 '+[g.x1,g.y1]);assert(Math.hypot(g.x1-g.cx,g.y1-g.cy)>BOSS.tall*.6,'몸을 뚫고 나간다');}
  for(const at of [{x:60,y:170},{x:180,y:60}]){F.start(Object.assign({from:at},BOSS));for(let i=0;i<9;i++)F.tick(DT);const g=F.cut();assert(g.x0!==at.x&&g.uy<0);}
  F.stop();
});

test('판 밖 여백과 하트: 한지 빛은 멈춘 한 장과 함께 켜졌다 꺼지고, 보스에게서 나온 하트는 큰 불꽃 뒤에 보인다',async()=>{
  const {F}=await kit(true),K=F.KIND.boss;let q;assert.equal(F.light(),0);assert.equal(F.loot(),1,'연출이 없을 때는 하트를 가리지 않는다');
  F.start(BOSS);let lit=0,seen=0;
  for(let t=DT;t<K.clear;t+=DT){F.tick(DT);while((q=F.next()));if(t<K.still-.01)assert(F.light()>.85);if(!F.stillOn())assert.equal(F.light(),0);if(F.pending())assert.equal(F.loot(),0);lit=Math.max(lit,F.light());assert(F.loot()>=seen-1e-9);seen=F.loot();assert(F.stain()>=0&&F.stain()<=1);}
  assert(lit<=.95);assert.equal(seen,1);
  F.start(Object.assign({calm:true},BOSS));F.tick(.1);assert.equal(F.light(),0,'화면 흔들림을 끈 사람에게는 여백도 번쩍이지 않는다');F.stop();
  assert.match(APP,/if\(s\.stage==='bossClear'&&fall&&fall\.finale\)return fresh<1\?Finale\.loot\(\):1;/);
  assert.match(HTML,/<div id="arcade-mood" aria-hidden="true"><\/div>/);assert.match(HTML,/#arcade-mood\{[^}]*pointer-events:none/,'여백 판이 터치를 막지 않는다');
});

test('그림: 멈춘 한 장은 판을 한지로 비우고, 큰 불꽃은 고리가 아니라 속이 찬 먹이다',async()=>{
  const {F,canvas}=await kit(true),{g}=canvas(360,640);let body=0,q;
  g.fillStyle='#223';g.fillRect(0,0,360,640);F.start(BOSS);F.tick(.1);
  assert.equal(F.still(g,360,640,'#f2e9d6',a=>{body=a;}),true);assert.equal(body,1);
  let d=g.getImageData(20,600,1,1).data;assert(d[0]>200&&d[1]>190,'판이 비지 않았다 '+d);
  // 화면 흔들림을 끈 사람에게는 판을 비우지 않는다
  g.fillStyle='#223';g.fillRect(0,0,360,640);F.start(Object.assign({calm:true},BOSS));F.tick(.1);F.still(g,360,640,'#f2e9d6',()=>{});d=g.getImageData(20,600,1,1).data;assert(d[0]<60,'섬광이 남았다 '+d);
  g.clearRect(0,0,360,640);F.start(BOSS);for(let t=0;t<F.KIND.boss.end+.15;t+=DT){F.tick(DT);while((q=F.next()));}F.draw(g);
  assert.equal(F.stillOn(),false);const y=Math.round(BOSS.y+BOSS.tall*.12);
  assert(dark(g,BOSS.x-14,y-14,28,28)>.5,'가운데가 비었다');for(const [sx,sy] of [[-1,-1],[1,-1],[-1,1],[1,1]])assert(dark(g,BOSS.x+sx*70-24,y+sy*70-24,48,48)>.05,'한쪽이 비었다 '+sx+sy);
  F.stop();
});

test('벤 보스는 한지가 걷히는 동안에도 옅어지지 않는다: 그림자는 뜯겨 나갈 때까지 온전한 먹이다',async()=>{
  // 12-25 심사: 7명 모두 "새까맣던 보스가 회색 유령이 됐다가 다시 까매진다"
  const {F,canvas}=await kit(true),{g}=canvas(360,640);
  for(const o of [BOSS,MID]){
    F.start(o);let n=0;
    while(n<60){F.tick(DT);while(F.next());if(!F.stillOn())break;n++;F.still(g,360,640,'#f2e9d6',a=>assert.equal(a,1,'멈춘 한 장 '+n+'번째 프레임에서 그림자가 옅어졌다'));}
    assert(n>12);assert.equal(F.body(),1,'멈춘 한 장에서 몸으로 넘어갈 때 진하기가 튄다');
  }
  F.stop();
});

test('그림을 못 받았으면 예전 번짐으로 간다: start 가 false 이고 아무것도 그리지 않는다',async()=>{
  const {F,canvas}=await kit(false),{g}=canvas(64,64);assert.equal(F.start(BOSS),false);assert.equal(F.on(),false);assert.equal(F.still(g,64,64,'#fff',()=>assert.fail()),false);F.draw(g);F.under(g);F.tick(DT);assert.equal(F.next(),null);assert.equal(F.fall(),1);
  assert.equal(require('../src/ink-finale-v43.js').start(BOSS),false);
  assert.match(APP,/if\(!finaleReady\(\)\)addInkFx\('bossBurst'/);assert.match(APP,/fall\.finale\?Finale\.fall\(\):\(s\.tick-fall\.tick\)\/FALL_TICKS/);
});

test('앱 연결: 멈춘 한 장 위에 영웅과 피격점을 다시 그리고, 불꽃마다 소리와 흔들림, 하트는 큰 불꽃 뒤',()=>{
  assert.match(APP,/Finale\.still\([^\n]*\)\)\{drawPlayer\(s\);drawHitbox\(s\);\}/);
  assert.match(APP,/beat=Finale\.next\(\)[^\n]*play\(beat\.last&&!Finale\.isMid\(\)\?'bossBloom':'bossBurst',beat\.x\)[^\n]*bump\(Finale\.isMid\(\)\?'piece':'finish'/);
  assert.match(APP,/hold:!!Finale&&Finale\.pending\(\)/);assert.match(read('src/arcade-spirit-v43.js'),/if\(jack&&opt\.hold\)jack\.t=JACK_START-3;else drawJackpot\(/);
  assert.match(APP,/if\(HeroFx\)HeroFx\.reset\(\);if\(Finale\)Finale\.stop\(\);[^\n]*if\(fx&&fx\.reset\)fx\.reset\(\);/,'구간을 치울 때 함께 멈춘다');
  const order=['src/ink-fx-v43.js','src/ink-finale-v43.js','src/arcade-app-v43.js'].map(f=>HTML.indexOf(f));assert(order.every(i=>i>0)&&order[0]<order[1]&&order[1]<order[2]);
});

test('규칙: 감싸는 고리와 붉은색, 십자가를 쓰지 않는다',()=>{
  const code=SRC.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/[^\n]*/g,'');
  assert.doesNotMatch(code,/\.arc\(|\.ellipse\(|#b8392d|#c2362a|#c9406e|VERMILION|cross/i);
});
