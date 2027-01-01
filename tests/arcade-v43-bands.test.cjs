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
/* 11차 심사(1-1) 뒤의 규칙 */
function board(st,age,extra){ // 한 공격의 한 순간을 그려 붓 호출만 모은다
  const calls=[],brush=new Proxy({},{get:(o,k)=>k==='omen'?()=>'red':k==='ready'?()=>true:k==='pattern'?()=>null:(c,...a)=>{calls.push([k,...a]);return true;}});
  const K=Object.assign({ink:'#111',paper:'#eee',red:'#a33',brush,boss:{x:180,y:150}},extra);st.age=age;S.paint(pen().c,st,K);return calls;
}
test('jade lines mark only lanes the coming attack leaves open',()=>{
  const old=global.document;global.document={createElement:()=>{const p=pen();return {width:0,height:0,getContext:()=>p.c};}};let marked=0;
  try{for(const at of Object.keys(S.DEFS).map(Number))for(let act=0;act<3;act++)for(const x of [60,180,300]){const q=S.build(S.DEFS[at],{x,y:520},1,false,act,0);q.stage=at;q.phase='run';
    for(let t=4;t<q.total;t+=9){const jade=board(q,t).filter(c=>c[0]==='seg'&&c[6]&&c[6].tone==='jade'&&c[6].under===.5&&c[5]===3.6);if(!jade.length)continue;marked++;
      const warn=q.strokes.filter(z=>!z.fake&&t>=z.t0&&t<z.t0+z.warn),hit=Math.min(...warn.map(z=>z.t0+z.warn)),now=warn.filter(z=>z.t0+z.warn<=hit+5);
      for(const [,x0,y0,x1,y1] of jade)for(const z of now)for(const u of [.1,.5,.9]){const px=x0+(x1-x0)*u,py=y0+(y1-y0)*u;assert(!(px>z.x0+1&&px<z.x1-1&&py>z.y0+1&&py<z.y1-1),`${at+1}스테이지 ${act} ${t}: 맞는 자리에 안전 표시`);}}}
  }finally{if(old===undefined)delete global.document;else global.document=old;}
  assert(marked>10,'빈 길을 가리키는 공격이 있다 '+marked);
});
test('an attack dries away in pools, not in parallel stripes, and is gone before the next board',()=>{
  const old=global.document;global.document={createElement:()=>{const p=pen();return {width:0,height:0,getContext:()=>p.c};}};
  try{const at=Object.keys(S.DEFS).map(Number).find(k=>{const q=S.build(S.DEFS[k],{x:180,y:520},1,false,0,0);return !S.DEFS[k].trail&&q.strokes.some(z=>z.kind==='rect'&&!z.trail&&!z.fake&&z.x1-z.x0>60&&z.y1-z.y0>60);});
    const q=S.build(S.DEFS[at],{x:180,y:520},1,false,0,0),z=q.strokes.find(z=>z.kind==='rect'&&!z.trail&&!z.fake&&z.x1-z.x0>60&&z.y1-z.y0>60),end=z.t0+z.warn+z.active;q.stage=at;q.phase='run';q.strokes=[z];q.total=end+40;
    const calls=(n,name)=>board(q,end+n).filter(c=>c[0]===name),wet=n=>calls(n,'dry').map(c=>c[3]);assert.equal(wet(1).length,1);assert(wet(16)[0]>wet(1)[0]&&wet(16)[0]<1);assert.equal(wet(20).length,0);/* 15차 심사: 자국은 20틱 안에 걷힌다 */assert.equal(wet(26).length,0);assert.equal(calls(1,'put').filter(c=>c[2]==='flat').length,0);
  }finally{if(old===undefined)delete global.document;else global.document=old;}
});
test('every shelter attack has a brush path of its own boss',()=>{
  const sig=src('src/arcade-boss-sigs-v44.js'),table=new Function('return '+sig.match(/STORM_OF=(\{[^}]*\})/)[1])(),ways=new Set();
  for(const at of Object.keys(S.DEFS).map(Number))if([0,1,2].some(act=>S.build(S.DEFS[at],{x:180,y:520},1,false,act,0).strokes.some(z=>z.kind==='safe'&&!z.fake))){assert(table[at],(at+1)+'스테이지 대피 공격의 붓길');ways.add(table[at].join());}
  assert(ways.size>=5);
});
test('the boss body recoils from the ultimate and from a broken phase without moving the hit point',()=>{
  assert.doesNotMatch(app.slice(app.indexOf('var jolt=null'),app.indexOf('function inkBody(')),/\bb\.(x|y)\s*[+-]?=(?!=)/);
  assert.match(app,/function strikeHome\(s\)\{[^\n]*joltBoss\(/);assert.match(app,/shake=9;joltBoss\(/);assert(app.indexOf('function joltNow(')>0);
});
test('the light deepens toward the end of each part',()=>{
  const code=app.match(/var DEPTH=(\(function\(\)\{.*\}\)\(\));/)[1],depth=new Function('Arcade','return '+code)(A),last={};A.STAGES.forEach((g,i)=>{last[g.part]=i;});
  assert.equal(depth.length,A.STAGES.length);Object.values(last).forEach(i=>assert.equal(depth[i],1));assert(depth[0]<.1);A.STAGES.forEach((g,i)=>{if(i&&A.STAGES[i-1].part===g.part)assert(depth[i]>=depth[i-1]);});
});
