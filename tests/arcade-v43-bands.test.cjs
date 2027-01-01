'use strict';
/* 10차 심사(1-1) 뒤에 정한 그리기 규칙: 보스마다 붓결, 네 마디 마지막 공격, 대피형 공격의 붓 폭풍, 갈라지는 몸 */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const A=require('../src/arcade-v43.js'),B=require('../src/ink-bands-v43.js'),S=require('../src/arcade-boss-sigs-v44.js');
['p12','p35','p68'].forEach(k=>require('../src/arcade-boss-sigs-'+k+'-v44.js'));
const src=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),app=src('src/arcade-app-v43.js');
test('every main boss on the route has its own brush grain for wide bands',()=>{
  const miss=new Set();let seen=0;
  A.SEGMENTS.forEach((g,i)=>{if(g.kind!=='card'||g.mid||A.onRoute(i)!==i)return;const art=A.segArt?A.segArt(g):g.actor,who=(A.FORM_BASE&&A.FORM_BASE[art])||(A.ACTORS[art]?art:g.actor);seen++;if(!B.THEMES[who])miss.add(who);});
  assert(seen>50);assert.deepEqual([...miss],[]);
  assert(src('arcade.html').indexOf('src/ink-bands-v43.js?v=')<src('arcade.html').indexOf('src/arcade-app-v43.js?v='));
});
test('the last attack tightens in four beats and never touches the engine',()=>{
  const part=app.slice(app.indexOf('function standRise('),app.indexOf('var ringPass=false;'));
  assert.match(part,/standBeat/);assert.match(part,/Math\.min\(3,Math\.floor\(standQ\*4\)\)/);
  assert.doesNotMatch(part,/\bs\.(?!boss\b)[a-zA-Z.]+\s*(=(?!=)|\+=|-=)/);
});
function pen(){const calls=[];return {calls,c:new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:k==='getContext'?()=>pen().c:/^create/.test(k)?()=>({addColorStop(){}}):(...a)=>{calls.push([k,...a]);},set:(o,k,v)=>{o[k]=v;return true;}})};}
test('a shelter attack sweeps the outside with the boss grain only while it hits, and lets go at the end',()=>{
  const old=global.document;global.document={createElement:()=>{const p=pen();return {width:0,height:0,getContext:()=>p.c};}};
  try{
    let i=-1,q=null,safe=null;
    for(const st of Object.keys(S.DEFS).map(Number)){for(let act=0;act<3&&!safe;act++){q=S.build(S.DEFS[st],{x:180,y:520},1,false,act,0);safe=q.strokes.find(z=>z.kind==='safe'&&!z.fake);i=st;}if(safe)break;}
    assert(safe,'대피형 공격이 하나는 있다');q.stage=i;q.phase='run';
    const brush=new Proxy({},{get:(o,k)=>k==='pattern'?()=>null:()=>true});let asked=0;
    const K={ink:'#111',paper:'#eee',red:'#a33',brush,boss:{x:180,y:150},storm(){asked++;return {width:1344,height:112};}};
    q.age=safe.t0+Math.floor(safe.warn*.5);S.paint(pen().c,q,K);assert.equal(asked,0,'예고 동안에는 쓸지 않는다');
    q.age=safe.t0+safe.warn+12;S.paint(pen().c,q,K);assert(asked>0,'맞는 동안에는 쓴다');
  }finally{if(old===undefined)delete global.document;else global.document=old;}
});
test('the next warning steps back while an attack is on the board but keeps its own timing',()=>{
  const sig=src('src/arcade-boss-sigs-v44.js');assert.match(sig,/K\.hot=Math\.max\(K\.hot,z\.t0\+z\.warn\+z\.active-q\.age\)/);assert.match(sig,/K\.hot>0&&st\.kind!=='safe'/);
});
