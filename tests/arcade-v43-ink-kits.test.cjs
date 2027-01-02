'use strict';
/* 12-24 AAA 점검: 붓 도구·먹 효과·솟는 그림·전투 표시·공격 판 굽기.
 * 자리 표(CELLS·BOXES)는 파이썬 도구가 구운 그림과 따로 놀기 쉽다 → 표와 그림을 맞춰 보고, 이름만 적고 파일이 없는 경우를 막는다. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const ROOT=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(ROOT,p),'utf8'),INK_DIR='media/arcade-v43-ink/';
async function pixels(file){const im=await loadImage(path.join(ROOT,file)),c=createCanvas(im.width,im.height),g=c.getContext('2d');g.drawImage(im,0,0);return {w:im.width,h:im.height,d:g.getImageData(0,0,im.width,im.height).data};}
function table(src,re){const m=re.exec(src);assert(m,'표를 찾지 못함 '+re);return vm.runInNewContext('('+m[1]+')');}
const plain=v=>JSON.parse(JSON.stringify(v));
const filled=(p,x,y,w,h)=>{let n=0;for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(p.d[(j*p.w+i)*4+3]>40)n++;return n/(w*h);};

test('붓 도구: 자리 표가 굽는 도구와 같고, 모든 칸에 획이 있다',async()=>{
  const js=read('src/ink-brush-v43.js'),py=read('tools/build-brush-kit-v43.py');
  const cells=plain(table(js,/var CELLS=(\{[\s\S]*?\n {2}\});/)),layout=plain(table(py,/\nLAYOUT = (\{[\s\S]*?\n\})/));
  assert.deepEqual(cells,layout);
  const kit=await pixels(INK_DIR+'brush-kit.webp'),size=plain(table(js,/SIZE=(\[\d+,\d+\])/));
  assert.deepEqual([kit.w,kit.h],size);
  for(const [name,list] of Object.entries(cells))for(const [x,y,w,h] of list){
    assert(x>=0&&y>=0&&x+w<=kit.w&&y+h<=kit.h,name+' 칸이 그림 밖');
    assert(filled(kit,x,y,w,h)>.08,name+' 칸이 비었다');
  }
});

test('붓·효과·위험물 도구는 그림이 없으면 조용히 물러난다(부르는 쪽이 예전 선 그림을 쓴다)',()=>{
  const B=require('../src/ink-brush-v43.js'),F=require('../src/ink-fx-v43.js'),R=require('../src/ink-risers-v43.js');
  B.load();F.load();R.keep(['rose']);
  assert.equal(B.ready(),false);assert.equal(F.ready(),false);assert.equal(R.sprite('rose',60),null);
  const boom=new Proxy({},{get(){throw Error('그림이 없는데 그렸다');}});
  F.put(boom,'burst',0,0,10,{});
});

test('먹 효과: 칸이 겹치지 않고 그림 안에 있으며 모두 채워져 있다',async()=>{
  const js=read('src/ink-fx-v43.js'),cells=plain(table(js,/CELLS=\/\* cells \*\/(\{[^}]*\})/)),kit=await pixels(INK_DIR+'fx-kit.webp');
  const list=Object.entries(cells);assert(list.length>=12);
  for(const [name,[x,y,w,h,ax,ay]] of list){
    assert(x>=0&&y>=0&&x+w<=kit.w&&y+h<=kit.h,name+' 칸이 그림 밖');assert(ax>=0&&ax<=w&&ay>=0&&ay<=h,name+' 축이 칸 밖');
    assert(filled(kit,x,y,w,h)>.04,name+' 칸이 비었다');
    for(const [other,[X,Y,W,H]] of list)if(other!==name)assert(x+w<=X||X+W<=x||y+h<=Y||Y+H<=y,name+' 와 '+other+' 칸이 겹친다');
  }
  for(const name of new Set([...js.matchAll(/put\(c,'([a-z~]+)'/g)].map(m=>m[1])))assert(cells[name],name+' 칸이 없다');
});

test('솟는 그림: 소재마다 그림 한 장(왼쪽 먹, 오른쪽 테)이 있고 엔진이 부르는 소재가 빠지지 않는다',async()=>{
  const js=read('src/ink-risers-v43.js'),boxes=plain(table(js,/BOXES=\/\* boxes \*\/(\{[^}]*\})/)),thrown=plain(table(js,/THROWN=(\[[^\]]*\])/)),cell=+/CELL=(\d+)/.exec(js)[1];
  const files=new Set(fs.readdirSync(path.join(ROOT,INK_DIR+'risers')).map(f=>f.replace('.webp','')));
  assert.deepEqual([...files].sort(),[...Object.keys(boxes),...thrown].sort(),'그림 파일과 표가 다르다');
  for(const kind of files){
    const p=await pixels(INK_DIR+'risers/'+kind+'.webp');
    assert.deepEqual([p.w,p.h],[cell*2,cell],kind);
    assert(filled(p,0,0,cell,cell)>.015,kind+' 먹 칸이 비었다');assert(filled(p,cell,0,cell,cell)>.01,kind+' 테 칸이 비었다');
  }
  const A=require('../src/arcade-v43.js');
  // glyph 는 글자라서 코드로 쓴다. 나머지는 모두 원화가 있어야 한다
  assert(Object.keys(A.MOTIFS).length>=40);
  for(const kind of Object.keys(A.MOTIFS))if(kind!=='glyph')assert(boxes[kind],'엔진 소재 '+kind+' 의 그림이 없다');
});

test('보스 고유 공격이 적어 둔 소재·무기 이름이 실제로 있다',()=>{
  const A=require('../src/arcade-v43.js'),boxes=plain(table(read('src/ink-risers-v43.js'),/BOXES=\/\* boxes \*\/(\{[^}]*\})/));
  const props=new Set(A.PROPS.map(p=>typeof p==='string'?p:p.key||p.id)),forms=new Set([...read('src/arcade-v43.js').match(/BOSS_FORMS=\{[^}]*\}/)[0].matchAll(/:'([^']+)'/g)].map(m=>m[1]));let named=0; // forms: 보스가 바꿔 입는 모습
  for(const f of fs.readdirSync(path.join(ROOT,'src')).filter(f=>/^arcade-boss-sigs-.*-v44\.js$/.test(f))){
    const s=read('src/'+f);
    for(const m of s.matchAll(/\brisers:\[([^\]]+)\]/g))for(const q of m[1].matchAll(/'([^']+)'/g)){named++;assert(boxes[q[1]],f+': 솟는 그림 '+q[1]);}
    for(const m of s.matchAll(/\bprops:\[([^\]]+)\]/g))for(const q of m[1].matchAll(/'([^']+)'/g)){named++;assert(props.has(q[1]),f+': 무기 '+q[1]);}
    for(const m of s.matchAll(/\bactors:\[([^\]]+)\]/g))for(const q of m[1].matchAll(/'([^']+)'/g)){named++;assert(forms.has(q[1]),f+': 보스 모습 '+q[1]);}
  }
  assert(named>=12,'이름을 '+named+'개밖에 못 찾았다');
});

test('전투 표시 그림이 모두 있고 비어 있지 않다',async()=>{
  const css=read('src/arcade-ui-hand-v43.css'),used=new Set([...css.matchAll(/arcade-v43-ink\/hud\/([a-z-]+\.webp)/g)].map(m=>m[1]));
  assert.deepEqual([...used].sort(),fs.readdirSync(path.join(ROOT,INK_DIR+'hud')).sort());
  for(const f of used){const p=await pixels(INK_DIR+'hud/'+f);assert(filled(p,0,0,p.w,p.h)>.1,f+' 가 비었다');}
});

/* 공격 판 굽기: ink-v43.js 의 함수 글을 그대로 꺼내 돌린다 */
const inkSrc=read('src/ink-v43.js');
function grab(name){const i=inkSrc.indexOf('function '+name+'(');assert(i>=0,name);let d=0;for(let k=inkSrc.indexOf('{',i);;k++){if(inkSrc[k]==='{')d++;else if(inkSrc[k]==='}'&&--d===0)return inkSrc.slice(i,k+1);}}
const INK=table(inkSrc,/INK=(\[[^\]]*\])/),PAPER=table(inkSrc,/PAPER=(\[[^\]]*\])/);
const bake=new Function('mono','INK','PAPER',['panelMap','panelGrain','panelFiber','panelInk','panelBake'].map(grab).join('\n')+'return panelBake;')(2,INK,PAPER);
function sheetOf(paint,cells=1){const c=createCanvas(192*cells,192),g=c.getContext('2d');for(let i=0;i<cells;i++){g.save();g.translate(192*i,0);paint(g,i);g.restore();}return c;}
function run(src,extra){const S=2,out=bake(src,Object.assign({w:src.width*S,h:src.height*S,sw:src.width,sh:src.height,scw:192,sch:192,lane:null},extra),createCanvas);return {w:out.width,h:out.height,d:out.getContext('2d').getImageData(0,0,out.width,out.height).data};}
const at=(p,x,y)=>{const o=(Math.round(y)*p.w+Math.round(x))*4;return {a:p.d[o+3],l:p.d[o]*.299+p.d[o+1]*.587+p.d[o+2]*.114};};

test('공격 판: 몸은 종이보다 짙고, 가는 실은 남고, 옅은 얼룩에는 종이 조각이 생기지 않는다',()=>{
  const p=run(sheetOf(g=>{
    g.fillStyle='#d8d8d8';g.fillRect(20,60,60,70);g.fillStyle='#555';g.fillRect(100,60,60,70);   // 밝은 원화도 먹이 된다
    g.strokeStyle='rgba(40,40,40,.9)';g.lineWidth=2;g.beginPath();g.moveTo(20,160);g.lineTo(170,160);g.stroke();
    g.fillStyle='rgba(90,90,90,.16)';g.fillRect(20,10,150,34);}));
  const paper=PAPER[0]*.299+PAPER[1]*.587+PAPER[2]*.114;
  for(const x of [50,130]){const q=at(p,x*2,95*2);assert(q.a>240,'몸이 비친다');assert(q.l<paper-55,'몸이 종이만큼 밝다 '+q.l);}
  let line=0;for(let x=40;x<330;x+=5)if(at(p,x,320).a>60)line++;assert(line>45,'가는 실이 끊겼다 '+line);
  let haze=0;for(let x=60;x<320;x+=10)for(let y=36;y<74;y+=6)if(at(p,x,y).a>24)haze++;assert.equal(haze,0,'옅은 얼룩이 종이 조각으로 남았다');
});

test('공격 판: 비워 둔 가운데 길은 비어 있고, 길 옆의 곧은 단면은 붓 끝처럼 들쭉날쭉하다',()=>{
  const lane=[108/256,148/256],x0=Math.floor(192*lane[0]),x1=Math.ceil(192*lane[1]);
  const p=run(sheetOf(g=>{g.fillStyle='#444';g.fillRect(8,40,x0-8,120);g.fillRect(x1,40,184-x1,120);}),{lane});
  let inside=0;for(let y=90;y<310;y+=4)for(let x=x0*2+4;x<x1*2-4;x+=2)if(at(p,x,y).a>200&&at(p,x,y).l<120)inside++;
  assert.equal(inside,0,'가운데 길에 먹이 묻었다');
  const edge=[];for(let y=100;y<300;y+=2){let x=x0*2;while(x>0&&!(at(p,x,y).a>200&&at(p,x,y).l<120))x--;edge.push(x);}
  assert(Math.max(...edge)-Math.min(...edge)>=4,'단면이 자로 자른 듯 곧다');
});

test('명찰 판: 새긴 글줄이 판에 붙어 함께 움직인다',()=>{
  const p=run(sheetOf((g,i)=>{g.fillStyle='#6b6b52';g.fillRect(40+i*7,30+i*23,70,44);},2),{calm:true});
  let same=0,lines=0;
  for(let y=6;y<82;y+=2)for(let x=10;x<130;x+=3){const a=at(p,80+x,60+y).l>90,b=at(p,384+80+14+x,60+46+y).l>90;if(a)lines++;if(a===b)same++;}
  assert(lines>40,'글줄이 없다 '+lines);assert(same/(38*40)>.85,'글줄이 판과 따로 논다 '+same/(38*40));
});

test('잡몹 구간에 나오는 무기 그림은 스테이지에 들어설 때 미리 받는다(처음 던질 때 임시 그림이 보이지 않게)',()=>{
  const A=require('../src/arcade-v43.js'),app=fs.readFileSync(path.join(ROOT,'src/arcade-app-v43.js'),'utf8');
  const listed=new Function('return '+/var WAVE_PROPS=(\{.*?\});/.exec(app)[1])(),seen={};
  A.SEGMENTS.forEach((g,i)=>{
    if(g.kind!=='wave')return;
    const s=A.createRun({segment:i,difficulty:'hell',entranceAll:true,bossV44:true,compact:true,seed:7,rhythm:true,pacing:true});
    for(let t=0;t<60*45&&(s.seg===i||s.stage==='break');t++){
      s.player.invulnerableUntil=1e12;s.player.x=180+Math.sin(t*.02)*120;A.step(s,{x:0,y:0,fire:t%3===0});
      if(t%6===0)for(let k=0;k<s.n;k++)if(s.bsize[k]===A.SHAPE_PROP)(seen[g.stage]=seen[g.stage]||new Set()).add(A.PROPS[s.bcolor[k]].key);
    }
  });
  for(const stage of Object.keys(seen))for(const key of seen[stage])assert((listed[stage]||[]).includes(key),`${+stage+1}스테이지 잡몹 구간의 ${key} 그림을 미리 받지 않는다`);
  assert(Object.keys(seen).length>=10,'잡몹 구간에 무기가 거의 나오지 않았다');
});

// 붓 그림을 받은 뒤에만 타는 길이라 다른 검사(그림 없는 Node)는 지나가지 않는다. 선언하지 않은 변수 하나로 21스테이지 포격 예고가 멈출 뻔했다.
test('붓 길: 모든 보스의 대응이 붓 도구로도 오류나 잘못된 좌표 없이 그려진다',()=>{
  const A=require('../src/arcade-v43.js'),B=require('../src/ink-brush-v43.js'),V44=require('../src/arcade-boss-profiles-v44.js');
  let bad='',saved=0;const calls={};
  const finite=(name,a)=>{for(const v of a)if(typeof v==='number'&&!Number.isFinite(v))bad=bad||name+' 좌표가 숫자가 아니다';};
  const kit=Object.fromEntries(Object.entries(B).map(([k,v])=>[k,typeof v==='function'?(...a)=>{calls[k]=(calls[k]||0)+1;finite(k,a.slice(1));}:v]));
  Object.assign(kit,{ready:()=>true,omen:()=>'red'});
  const c=new Proxy({},{get:(o,k)=>k in o?o[k]:(...a)=>{finite(String(k),a);if(k==='save')saved++;if(k==='restore')saved--;return /^create/.test(String(k))?{addColorStop(){}}:{width:40};},set:(o,k,v)=>{finite(String(k),[v]);o[k]=v;return true;}});
  const before=[globalThis.HapilInk,globalThis.HapilInkBrush];
  globalThis.HapilInk={on:true,mono:2,raw(){}};globalThis.HapilInkBrush=kit;
  try{
    const R=require('../src/arcade-boss-render-v44.js'),S=require('../src/arcade-boss-sigs-v44.js'),K=R.tools(()=>false);
    for(const part of ['p12','p35','p68'])require(`../src/arcade-boss-sigs-${part}-v44.js`);
    const trails=['violet-dash','swamp-hands','chaser-pursuit'].map(n=>require(`../src/arcade-${n}-v44.js`));
    assert.equal(K.brush,kit,'붓 길을 타지 않았다');
    for(const st of Object.keys(S.DEFS).map(Number))for(let act=0;act<V44.PROFILES[st].move.length;act++){
      const q=S.build(S.DEFS[st],{x:150,y:500},1,true,act,0);q.stage=st;
      for(q.age=0;q.age<q.total;q.age+=3){
        try{S.paint(c,q,K);}catch(e){bad=bad||e.message;}
        if(bad||saved)assert.fail(`S${st+1} act${act} ${q.age}틱: ${bad||'save/restore 짝이 안 맞는다'}`);
      }
    }
    // 고유 대응과 따로 도는 것들(잔상·이중창·톱니·포격·늪의 손·추격)은 엔진을 돌려 실제 순간을 그린다
    const seen=new Set(),own={2:1,3:1,4:1,10:1,20:1,31:1},first={};
    A.SEGMENTS.forEach((g,i)=>{
      if(g.kind!=='card'||g.mid||A.offRoute(i)||!own[g.stage]&&(first[g.stage]=(first[g.stage]||0)+1)>1)return;
      const s=A.createRun({segment:i,difficulty:'normal',entranceAll:true,bossV44:true,compact:true,seed:7,rhythm:true,pacing:true,growth:true,hero:'memory'});
      for(let t=0;t<900&&s.seg===i;t++){
        s.player.invulnerableUntil=1e12;s.boss.hp=s.boss.maxHp;A.step(s,{x:0,y:0,fire:false});
        const v=s.v44;if(!v)continue;
        for(const k of ['echo','duet','gear32','legion21','dash','blink','signal'])if(v[k])seen.add(k);
        if(t%3)continue;
        try{R.field(c,s,()=>false);R.overlay(c,s);R.dark(c,s);for(const o of trails)if(o.draw(c,s,globalThis.HapilInk,K))seen.add(o===trails[1]?'swamp':o===trails[2]?'chaser':'violet');}catch(e){bad=bad||e.message;}
        if(bad||saved)assert.fail(`S${g.stage+1} ${g.actor} 구간${i} ${t}틱: ${bad||'save/restore 짝이 안 맞는다'}`);
      }
    });
    for(const k of ['echo','duet','gear32','legion21','dash','blink','signal','swamp','chaser'])assert(seen.has(k),k+' 순간이 한 번도 나오지 않았다');
    for(const k of ['omenArea','omenBar','omenDisc','seg','area','tip'])assert(calls[k]>50,k+' 붓질이 거의 없다');
  }finally{[globalThis.HapilInk,globalThis.HapilInkBrush]=before;}
});

test('늪의 손: 자리 표가 구운 그림과 맞고, 셋 모두 칸을 채운다',async()=>{
  const cells=plain(table(read('src/ink-hazards-v43.js'),/var HANDS=(\[\[.*?\]\])/)),p=await pixels(INK_DIR+'swamp-hands.webp');
  assert.equal(cells.length,3);assert.equal(cells.reduce((n,b)=>n+b[2],0),p.w,'칸을 이은 너비가 그림과 다르다');
  for(const [x,y,w,h] of cells){assert(x+w<=p.w&&y+h<=p.h,'칸이 그림 밖');assert(filled(p,x,y,w,h)>.35,'칸이 비었다');}
  assert.equal(Math.max(...cells.map(b=>b[3])),p.h);
});

test('마지막 한 방의 붓 획: 자리 표가 굽는 도구와 같고, 마른 획이 더 성기며, 그은 만큼만 화면에 나온다',async()=>{
  const js=read('src/ink-fx-v43.js'),py=read('tools/build-finish-ink-v43.py'),file=INK_DIR+'finish-ink.webp';
  const cells=plain(table(js,/FINISH=\/\* finish \*\/(\{[^}]*\})/)),layout=plain(table(py,/\nCELLS = (\{[^\n]*\})/)),size=plain(table(js,/FINISH_SIZE=(\[\d+,\d+\])/)),p=await pixels(file);
  assert.deepEqual(cells,layout);assert.deepEqual([p.w,p.h],size);
  const dark=([x,y,w,h])=>{let n=0;for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){const k=(j*p.w+i)*4;if(p.d[k+3]>120&&p.d[k]<110)n++;}return n/(w*h);};
  for(const n of ['bolt','slash','bloom']){const wet=dark(cells[n]),dry=dark(cells[n+'-dry']);assert(wet>.12,n+' 획이 비었다 '+wet);assert(dry>.04&&dry<wet*.8,n+' 마른 획이 젖은 획만큼 짙다 '+dry+'/'+wet);}
  // 잡몹이 터지는 먹과 맞은 자리의 튐: 작은 자국이라 한지 테가 없어야 쌀알탄으로 읽히지 않는다
  const pale=([x,y,w,h])=>{let n=0;for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){const k=(j*p.w+i)*4;if(p.d[k+3]>60&&p.d[k]>200)n++;}return n/(w*h);};
  for(const n of ['pop','spray']){const wet=dark(cells[n]),dry=dark(cells[n+'-dry']);assert(wet>.05,n+' 획이 비었다 '+wet);assert(dry>.008&&dry<wet*.8,n+' '+dry+'/'+wet);assert(pale(cells[n])<.002&&pale(cells[n+'-dry'])<.002,n+' 에 밝은 테가 있다');}
  // 실제로 그려 본다: 절반만 그으면 뒤쪽 절반은 비어 있고, 다 그으면 끝점까지 닿는다. 그림이 없으면 false 라서 부르는 쪽이 예전 획을 쓴다
  const img=await loadImage(path.join(ROOT,file)),root={Image:function(){Object.defineProperty(this,'src',{set(){}});this.complete=true;this.naturalWidth=img.width;this.naturalHeight=img.height;},document:{}};
  const F=vm.runInNewContext('(function(window,module){'+js+';return window.HapilInkFx;})')(root,undefined);
  const c=createCanvas(640,300),g=c.getContext('2d'),draw=g.drawImage.bind(g);g.drawImage=(im,...a)=>draw(img,...a);
  const ink=(x0,x1)=>{const d=g.getImageData(x0,0,x1-x0,300).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>120)n++;return n;};
  for(const n of ['bolt','slash']){
    g.clearRect(0,0,640,300);assert.equal(F.finish(g,n,20,150,620,150,{head:.5}),true);assert(ink(20,280)>1500,n+' 앞쪽이 비었다');assert.equal(ink(345,640),0,n+' 아직 긋지 않은 쪽이 나왔다');
    g.clearRect(0,0,640,300);F.finish(g,n,20,150,620,150,{head:1,dry:.4});assert(ink(520,622)>120,n+' 끝까지 닿지 않는다');
  }
  assert.equal(require('../src/ink-fx-v43.js').finish(g,'bolt',0,0,100,100,{}),false);
});

test('보스 크기의 큰 불꽃: 자리 표가 굽는 도구와 같고, 마른 불꽃이 더 성기며, 큰 불꽃만 큰 판에서 찍는다',async()=>{
  const js=read('src/ink-fx-v43.js'),py=read('tools/build-big-burst-v43.py'),file=INK_DIR+'burst-ink.webp';
  const cells=plain(table(js,/BIG=\/\* big \*\/(\{[^}]*\})/)),layout=plain(table(py,/\nCELLS = (\{[^\n]*\})/)),size=plain(table(js,/BIG_SIZE=(\[\d+,\d+\])/)),p=await pixels(file);
  assert.deepEqual(cells,layout);assert.deepEqual([p.w,p.h],size);
  const dark=([x,y,w,h])=>{let n=0;for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){const k=(j*p.w+i)*4;if(p.d[k+3]>120&&p.d[k]<110)n++;}return n/(w*h);};
  for(const n of ['bloom','splash','clump']){const wet=dark(cells[n]),dry=dark(cells[n+'-dry']);assert(wet>.08,n+' 불꽃이 비었다 '+wet);assert(dry>.02&&dry<wet*.8,n+' 마른 불꽃이 젖은 불꽃만큼 짙다 '+dry+'/'+wet);}
  const srcs=[],root={Image:function(){let v='';Object.defineProperty(this,'src',{set(s){v=s;},get(){return v;}});this.complete=true;this.naturalWidth=this.naturalHeight=4096;},document:{}};
  const F=vm.runInNewContext('(function(window,module){'+js+';return window.HapilInkFx;})')(root,undefined),g={globalAlpha:1,save(){},restore(){this.globalAlpha=1;},translate(){},rotate(){},scale(){},drawImage(im){srcs.push(im.src.split('/').pop());}};
  F.load();F.bloom(g,0,0,300,{});F.bloom(g,0,0,60,{});F.pop(g,0,0,300,{});assert.deepEqual(srcs,['burst-ink.webp','finish-ink.webp','finish-ink.webp']);
});

test('화면을 가르는 큰 획: 배율이 굽는 도구와 같고, 받으면 작은 판 대신 쓰며, 그 자리에 작은 판과 같은 획이 있다',async()=>{
  const js=read('src/ink-fx-v43.js'),py=read('tools/build-stroke-ink-v43.py'),K=+/STROKE_K=([\d.]+)/.exec(js)[1],size=plain(table(js,/STROKE_SIZE=(\[\d+,\d+\])/)),cells=plain(table(js,/FINISH=\/\* finish \*\/(\{[^}]*\})/)),p=await pixels(INK_DIR+'stroke-ink.webp');
  assert.equal(K,+/\nK = ([\d.]+)/.exec(py)[1]);assert.deepEqual([p.w,p.h],size);assert.deepEqual(size,[1024*K,1000*K]);
  const dark=([x,y,w,h])=>{let n=0;for(let j=y*K;j<(y+h)*K;j++)for(let i=x*K;i<(x+w)*K;i++){const k=(j*p.w+i)*4;if(p.d[k+3]>120&&p.d[k+1]<110)n++;}return n/(w*h*K*K);};
  for(const n of ['bolt','slash']){const wet=dark(cells[n]),dry=dark(cells[n+'-dry']);assert(wet>.1,n+' 획이 비었다 '+wet);assert(dry>.015&&dry<wet*.8,n+' 마른 획이 젖은 획만큼 짙다 '+dry+'/'+wet);}
  const used=[],root={Image:function(){let v='';Object.defineProperty(this,'src',{set(s){v=s;},get(){return v;}});this.complete=true;this.naturalWidth=this.naturalHeight=4096;},document:{}};
  const F=vm.runInNewContext('(function(window,module){'+js+';return window.HapilInkFx;})')(root,undefined),g={globalAlpha:1,save(){},restore(){this.globalAlpha=1;},translate(){},rotate(){},scale(){},drawImage(im,...a){used.push([im.src.split('/').pop(),...a]);}};
  F.load();F.finish(g,'slash',0,0,900,0,{});assert.deepEqual(used,[['stroke-ink.webp',...cells.slash.map(v=>v*K),0,0,cells.slash[2],cells.slash[3]]]);
});

test('탄 그림판: 차례가 굽는 도구와 같고, 모든 문양 탄이 판정점에 짙은 몸을 둔다',async()=>{
  const A=require('../src/arcade-v43.js'),K=require('../src/ink-bullets-v43.js').ART,py=read('tools/build-shot-art-v43.py');
  const order=plain(table(py,/\nORDER = (\[[^\]]*\])/)),app=read('src/arcade-app-v43.js');
  assert.deepEqual(plain(K.order),order);assert.equal(new Set(order).size,order.length);
  assert.deepEqual([+/CELL, U, SS, COLS = (\d+)/.exec(py)[1],+/CELL, U, SS, COLS = \d+, (\d+)/.exec(py)[1],+/CELL, U, SS, COLS = \d+, \d+, \d+, (\d+)/.exec(py)[1]],[K.cell,K.unit,K.cols]);
  // 엔진이 부르는 문양과 앱의 스테이지 겉모양·되겨눔·꺾임·갈라짐 탄까지 하나도 빠지지 않는다(빠지면 납작한 도형으로 그려진다)
  const skins=vm.runInNewContext(/var STAGE_BULLET_SKINS=(\[[^\]]*\])/.exec(app)[1]);
  for(const kind of [...A.SHOT_KINDS,...skins.filter(Boolean),'nib','hook','split','facet'])assert(order.includes(kind),kind+' 그림이 없다');
  const kit=await pixels(INK_DIR+'shot-art.webp');assert.deepEqual([kit.w,kit.h],[K.cols*K.cell,Math.ceil(order.length/K.cols)*K.cell]);
  order.forEach((name,i)=>{
    const x0=i%K.cols*K.cell,y0=Math.floor(i/K.cols)*K.cell,mid=K.cell/2;let hit=0,seen=0,sum=0,n=0;
    for(let y=0;y<K.cell;y++)for(let x=0;x<K.cell;x++){const k=((y0+y)*kit.w+x0+x)*4,a=kit.d[k+3];
      if(a>127){sum+=kit.d[k]*.3+kit.d[k+1]*.59+kit.d[k+2]*.11;n++;}
      if(Math.hypot(x-mid,y-mid)<K.unit*.5){seen++;if(a>127)hit++;}
      if(a>90)assert(x>1&&y>1&&x<K.cell-2&&y<K.cell-2,name+' 그림이 칸 끝에서 잘렸다');}
    assert(hit/seen>(['sword','pennon','needle','key','dagger'].includes(name)?.22:.5),name+' 의 판정 자리가 비어 보인다 '+(hit/seen).toFixed(2));
    assert(sum/n/255<.42,name+' 이 옅다(가장 검은 것이 위험이다) '+(sum/n/255).toFixed(2));
  });
});

test('먹돌: 떨어지는 블록과 쌓인 더미는 판정 칸 안에서만 깎이고, 왼쪽 위가 밝으며, 더미는 모양이 바뀔 때만 다시 굽는다',async()=>{
  const js=read('src/ink-hazards-v43.js'),img=await loadImage(path.join(ROOT,INK_DIR+'stone.webp')),C=30,S=2,PAD=12;let made=0,ready=false;
  assert.equal(img.width,img.height);
  const root={Image:function(){Object.defineProperty(this,'src',{set(v){assert(v.startsWith(INK_DIR+'stone.webp'),v);}});this.stone=true;Object.defineProperty(this,'naturalWidth',{get:()=>ready?img.width:0});},document:{createElement(){made++;return wrap(createCanvas(8,8));}}};
  function wrap(c){const get=c.getContext.bind(c);c.getContext=()=>{const g=get('2d');if(!g.stoned){const draw=g.drawImage.bind(g);g.drawImage=(im,...a)=>draw(im.stone?img:im,...a);g.stoned=true;}return g;};return c;}
  const H=vm.runInNewContext('(function(window,module){'+js+';return window.HapilInkHazards;})')(root,undefined),B={put(){},stroke(){},pattern(){return null;},ready:()=>true};
  const pieces=vm.runInNewContext(/var FLOOR_PIECES=(\[[^;]*\]);/.exec(read('src/arcade-v43.js'))[1]);assert.equal(pieces.length,7);
  const has=(list,x,y)=>list.some(u=>u[0]===x&&u[1]===y),flags=(p,x,y)=>[has(p,x-1,y),has(p,x+1,y),has(p,x,y-1),has(p,x,y+1)];
  assert.equal(H.block(createCanvas(8,8).getContext('2d'),B,[[0,0,false,false,false,false]],C),false,'돌 겉면을 못 받았으면 false 라서 부르는 쪽이 그 그림을 남겨 두지 않는다');
  ready=true;
  for(const p of pieces){
    const c=wrap(createCanvas((4*C+PAD*2)*S,(4*C+PAD*2)*S)),g=c.getContext('2d');g.scale(S,S);g.translate(PAD,PAD);
    assert.equal(H.block(g,B,p.map(([x,y])=>[x*C,y*C,...flags(p,x,y)]),C),true);
    const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,lum=(x,y)=>{const k=(Math.round((y+PAD)*S)*c.width+Math.round((x+PAD)*S))*4;return d[k+3]<128?-1:d[k]*.3+d[k+1]*.59+d[k+2]*.11;};
    let out=0,full=0,all=0,sum=0,lit=0,shade=0,n=0;
    for(let y=-PAD+1;y<4*C+PAD-1;y+=.5)for(let x=-PAD+1;x<4*C+PAD-1;x+=.5){
      const v=lum(x,y),inside=has(p,Math.floor(x/C),Math.floor(y/C)),near=[-1.6,1.6].some(e=>has(p,Math.floor((x+e)/C),Math.floor(y/C))||has(p,Math.floor(x/C),Math.floor((y+e)/C)));
      if(inside){all++;if(v>=0&&v<200)full++;if(v>=0)sum+=v;}else if(!near&&v>=0&&v<120)out++;}
    for(const [x,y] of p){const f=flags(p,x,y);for(let t=6;t<C-6;t++){if(!f[2]&&!f[3]){lit+=lum(x*C+t,y*C+5);shade+=lum(x*C+t,y*C+C-5);n++;}}}
    assert.equal(out,0,'돌이 판정 칸 밖으로 나갔다');assert(full/all>.9,'돌이 판정 칸을 다 채우지 않는다 '+(full/all).toFixed(2));assert(sum/all<115,'떨어지는 돌이 옅다 '+(sum/all).toFixed(0));
    if(n)assert(lit/n>shade/n+12,'왼쪽 위에서 오는 빛이 없다 '+(lit/n).toFixed(0)+'/'+(shade/n).toFixed(0));
  }
  const heap=[[0,610,true,false,false,true],[30,610,false,false,false,true],[30,580,false,false,false,false]],o={scale:2,width:360,bottom:640},field=wrap(createCanvas(720,1280)).getContext('2d');
  made=0;H.stones(field,B,heap,C,o);H.stones(field,B,heap,C,o);assert.equal(made,1);
  let drawn=0;const spy=wrap(createCanvas(720,1280)).getContext('2d'),draw=spy.drawImage;spy.drawImage=(...a)=>{drawn++;return draw(...a);};
  H.stones(spy,B,heap,C,o);assert.equal(drawn,1,'모양이 그대로인데 다시 구웠다');
});
