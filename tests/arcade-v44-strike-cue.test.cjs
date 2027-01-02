'use strict';
/* 보스의 몸짓은 고유 공격이 맞는 박자를 따라간다(1-1 12차 심사). 그림만 움직이고 엔진 상태는 읽기만 한다 */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const S=require('../src/arcade-boss-sigs-v44.js');
for(const n of ['p12','p35','p68'])require(`../src/arcade-boss-sigs-${n}-v44.js`);
test('다음 한 방과 지난 한 방의 틱을 알려 준다',()=>{
  const q=S.build(S.DEFS[23],{x:180,y:520},0,false,0,0),hits=q.strokes.filter(z=>!z.fake&&z.kind!=='hold').map(z=>z.t0+z.warn),first=Math.min(...hits);q.stage=23;q.phase='run';
  q.age=first-10;assert.equal(S.cue(q).wait,10);assert.equal(S.cue(q).gone,Infinity);
  q.age=first;assert.equal(S.cue(q).gone,0);q.age=first+5;assert.equal(S.cue(q).gone,5);
  q.phase='drain';assert.equal(S.cue(q),null);assert.equal(S.cue(null),null);
});
test('모든 고유 공격이 한 번은 몸짓을 부르고, 상태를 바꾸지 않는다',()=>{
  for(const k of Object.keys(S.DEFS)){const q=S.build(S.DEFS[k],{x:150,y:500},1,false,0,0);q.stage=+k;q.phase='run';let hit=0;
    for(q.age=0;q.age<q.total;q.age++){const keep=JSON.stringify(q),c=S.cue(q);assert.equal(JSON.stringify(q),keep);if(c&&c.gone===0)hit++;}
    assert(hit>0,'스테이지 '+(+k+1));}
});
test('몸짓은 정한 폭 안에서 이어지고 움직임 줄이기에서는 쉰다',()=>{
  const src=fs.readFileSync(path.join(__dirname,'../src/arcade-app-v43.js'),'utf8'),at=src.indexOf('function sigCall('),body=src.slice(at,src.indexOf('\n  }\n',at)+4);
  const make=(calm,lite,c)=>Function('calmMotion','lite','global','CALL_RISE','return '+body.replace('function sigCall','function'))(calm,lite,{HapilBossSigsV44:{cue:()=>c}},40);
  const s={stage:'card',boss:{x:180,y:150},v44:{sig:{}}},keep=JSON.stringify(s),at5={wait:5,gone:Infinity,x:60,y:400};
  assert.equal(make(true,false,at5)(s),null);assert.equal(make(false,true,at5)(s),null);assert.equal(make(false,false,at5)({...s,v44:null}),null);
  let last=null;for(let t=-60;t<40;t++){const q=make(false,false,{x:60,y:400,...(t<0?{wait:-t,gone:Infinity}:{wait:Infinity,gone:t})})(s);
    assert(Math.abs(q.dy)<=34&&Math.abs(q.dx)<=20&&Math.abs(q.tilt)<.16&&Math.abs(q.sy-1)<.1);if(last!==null)assert(Math.abs(q.dy-last)<20,'튀지 않는다 '+t);last=q.dy;}
  assert(Math.abs(last)<1.2);assert.equal(JSON.stringify(s),keep);
});

test('체력 줄 밑의 한지는 켜진 먹이 바로 그 줄 뒤에 있을 때만',()=>{
  const room=[90,90],q=k=>{const g=S.build(S.DEFS[k],{x:150,y:500},1,false,0,0);g.stage=k;g.phase='run';return g;};let some=0,none=0;
  for(const k of Object.keys(S.DEFS)){const g=q(+k);let on=0;for(g.age=0;g.age<g.total;g.age++){const keep=JSON.stringify(g),r=S.roofed(g,room);assert.equal(JSON.stringify(g),keep);
      if(r){on++;assert(g.strokes.some(z=>{const l=g.age-z.t0;return !z.fake&&l>=z.warn&&l<z.warn+z.active;}),'예고만으로는 깔지 않는다');}}
    if(on)some++;else none++;}
  assert(some>3&&none>3,some+'/'+none);assert.equal(S.roofed(null,room),false);assert.equal(S.roofed(q(5),null),false);
});
