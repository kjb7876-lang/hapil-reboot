'use strict';
/* 잡몹이 터지는 순간(12-25, src/ink-pop-v43.js): 먹 그림자로 번쩍 → 붓 획으로 터짐 → 마른 결로 걷힘. 맞은 자리의 먹 튐(hero-memory drawHits). */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const SRC=read('src/ink-pop-v43.js'),APP=read('src/arcade-app-v43.js'),HERO=read('src/hero-memory-v43.js'),HTML=read('arcade.html');

function make(ready){
  const log=[],w={HapilInkFx:{finishReady:()=>ready,pop:(c,x,y,size,o)=>{log.push({k:'pop',x,y,size,o,a:c.globalAlpha});return true;},put:(c,name,x,y,h,o)=>{log.push({k:name,x,y,h,o});}}};
  w.window=w;w.globalThis=w;vm.runInNewContext(SRC,w);
  const c={globalAlpha:1,globalCompositeOperation:'',save(){this.s=(this.s||[]).concat(this.globalAlpha);},restore(){this.globalAlpha=this.s.pop();}};
  return {P:w.HapilPop,log,c};
}

test('붓 그림을 아직 못 받았으면 false 라서 앱이 예전 얼룩을 그린다',()=>{
  const {P}=make(false);assert.equal(P.add(100,100,50,false,null),false);assert.equal(P.count(),0);
  assert.equal(require('../src/ink-pop-v43.js').add(1,1,50,false,null),false,'Node 에서도 조용히 물러난다');
  assert.match(APP,/var inked=popMob\(s,s\.pops\[i\],s\.pops\[i\+1\],!!big\);if\(!inked\)addInkFx\('mobBurst'/);
});

test('세 박: 몸 그림자가 먼저 번쩍이고, 붓 획이 커지며 마르고, 0.6초 안에 다 걷힌다',()=>{
  for(const big of [false,true]){
    const {P,log,c}=make(true),bodies=[];assert.equal(P.add(100,120,50,big,(q,k)=>bodies.push([q.globalAlpha,k])),true);
    let t=0,first=null,rot=null;const sizes=[],dries=[];
    while(P.count()&&t<2){log.length=0;P.draw(c,1/60,false);t+=1/60;const p=log.find(e=>e.k==='pop'&&(rot===null||e.o.rot===rot));if(p){if(first===null){first=t;rot=p.o.rot;}sizes.push(p.size);dries.push(p.o.dry);assert(p.o.alpha>=0&&p.o.alpha<=1);}}
    assert(bodies.length>=3&&bodies.length<=10,'그림자는 몇 프레임만 '+bodies.length);assert.equal(bodies[0][0],1);assert(bodies.at(-1)[0]<.5,'옅어지며 물러난다');assert(bodies.every(b=>b[1]>=1&&b[1]<=1.14+1e-9));
    assert(first<.08,'획이 곧바로 터진다 '+first);assert(sizes.at(-1)>sizes[0]*1.5,'커진다');assert.equal(dries[0],0);assert(dries.at(-1)>.95,'마른 결로 끝난다');
    assert(t<(big?.75:.5),'오래 남지 않는다 '+t);assert.equal(c.globalAlpha,1);
  }
});

test('몸을 덮는 다발 뒤에 곁에서 한 번 더 터지고 몸 조각이 떨어진다. 큰 몹은 조각이 더 많고, 가벼운 그림에서는 다발 하나만',()=>{
  const run=(big,lite)=>{const {P,log,c}=make(true);P.add(100,120,50,big,null);for(let i=0;i<9;i++)P.draw(c,1/60,lite);log.length=0;P.draw(c,1/60,lite);return [log.filter(e=>e.k==='pop').length,log.filter(e=>/^shard/.test(e.k)).length];};
  assert.deepEqual(run(false,false),[2,3]);assert.deepEqual(run(true,false),[2,7]);assert.deepEqual(run(true,true),[1,0]);assert.deepEqual(run(false,true),[1,0]);
  // 조각은 몸 그림자가 서 있는 동안에는 나오지 않고, 몸 가장자리에서 떨어져 나간다
  const {P,log,c}=make(true);P.add(100,120,50,false,null);P.draw(c,1/60,false);assert.equal(log.filter(e=>/^shard/.test(e.k)).length,0);for(let i=0;i<3;i++)P.draw(c,1/60,false);const cut=log.filter(e=>/^shard/.test(e.k));assert(cut.length&&cut.every(e=>Math.hypot(e.x-100,e.y-120)>8),'가운데에 뭉친다');
});

test('한꺼번에 많이 터져도 수가 묶이고, 크기가 화면을 덮지 않는다',()=>{
  const {P,log,c}=make(true);for(let i=0;i<90;i++)P.add(i*4,100,400,i%2===0,null);assert.equal(P.count(),P.MAX);
  P.draw(c,.05,false);P.draw(c,.05,false);assert(log.filter(e=>e.k==='pop').every(e=>e.size<=98*3.1*1.1),'한 변 상한');P.reset();assert.equal(P.count(),0);
  log.length=0;P.add(0,0,400,false,null);P.draw(c,.05,false);P.draw(c,.05,false);assert(log.filter(e=>e.k==='pop').length&&log.filter(e=>e.k==='pop').every(e=>e.size<=70*2.85*1.1),'작은 몹의 한 변 상한');
});

test('앱 연결: 방금 그린 몹 가운데 사라진 것의 몸을 쓰고, 몹 바로 위·탄 아래 층에 그리며, 구간을 치울 때 비운다',()=>{
  assert.match(APP,/if\(d<near&&s\.mobs\.indexOf\(q\.m\)<0\)\{near=d;best=q;\}/,'살아 있는 몹의 그림자를 쓰지 않는다(깨진 큰 탄도 같은 목록으로 온다)');
  assert.match(APP,/drawMobs\(s\);if\(Pop&&Pop\.count\(\)\)\{[^\n]*Pop\.draw\(ctx,mode==='playing'\?Math\.min\(\.05,elapsed\):0,lite\)/);
  const order=APP.slice(APP.indexOf('drawnFor=elapsed'));assert(order.indexOf('Pop.draw(')<order.indexOf('drawBullets('),'탄이 위에 읽힌다');
  assert.match(APP,/if\(Pop\)Pop\.reset\(\);mobSeen\.length=0;/);assert.match(APP,/Pop\.add\(x,y,best\?Math\.max\(best\.tall,mobWide\(best\)\*\.82\):36/,'옆으로 넓은 몸도 다발이 덮는다');
  const at=['src/ink-fx-v43.js','src/ink-pop-v43.js','src/arcade-app-v43.js'].map(f=>HTML.indexOf(f));assert(at.every(i=>i>0)&&at[0]<at[1]&&at[1]<at[2]);
});

test('맞은 자리의 먹 튐은 탄이 가던 쪽으로 튀고, 받침 그림이 없으면 예전 그림으로',()=>{
  const at=HERO.indexOf("if(K.spray&&K.finishReady())");assert(at>0);const part=HERO.slice(at,at+900);
  assert.match(part,/rot:\(rnd\(p\.seed\)-\.5\)\*\(p\.big\?\.5:1\.1\)/,'위에서 30도 남짓만 기운다');assert.match(part,/else if\(p\.big\)\{K\.put\(g,'burst'/);
});

test('규칙: 감싸는 고리·한지 테·붉은색·십자가를 쓰지 않는다',()=>{
  const code=SRC.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/[^\n]*/g,'');
  assert.doesNotMatch(code,/\.arc\(|\.ellipse\(|rim|paper|#b8392d|VERMILION|cross/i);
  const tool=read('tools/build-finish-ink-v43.py');assert.equal((tool.match(/return s\.paint\(False\)/g)||[]).length,2,'pop 과 spray 는 테 없이 굽는다');
});
