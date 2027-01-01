'use strict';
/* 한 번에 하나만 시키기(1-1 9차 심사): 들어가서 멈춰야 하는 49스테이지 공격은 고리 밖에서는 '정지' 팻말을 걸지 않는다 */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const S=require('../src/arcade-boss-sigs-v44.js');
for(const n of ['p12','p35','p68'])require(`../src/arcade-boss-sigs-${n}-v44.js`);
global.HapilBossSigsV44=global.HapilBossSigsV44||S;
const R=require('../src/arcade-boss-render-v44.js');
const src=f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8');
function plate(q,x,y){
  const said=[],c=new Proxy({},{get:(o,k)=>k in o?o[k]:k==='measureText'?()=>({width:40}):k==='fillText'?t=>said.push(t):/^create/.test(k)?()=>({addColorStop(){}}):()=>{},set:(o,k,v)=>{o[k]=v;return true;}});
  R.overlay(c,{stage:'card',tick:1,v44:{sig:q,marks:[]},player:{x,y},boss:{x:180,y:150,present:true}});return said;
}
test('49스테이지: 안전한 고리 밖에서는 정지 팻말이 없고, 들어서면 선다',()=>{
  const q=S.build(S.DEFS[48],{x:180,y:520},1,false,0,0),safe=q.strokes.find(z=>z.kind==='safe'),hold=q.strokes.find(z=>z.kind==='hold');assert(safe&&hold);
  q.stage=48;q.phase='run';let seen=0;
  for(q.age=hold.t0+1;q.age<hold.t0+hold.warn+hold.active-1;q.age+=5){
    if(![1,2].includes(S.stateOf(safe,q.age)))continue;seen++;
    assert.equal(plate(q,safe.x+safe.r+30,safe.y).length,0,`${q.age}: 고리 밖`);
    assert.equal(plate(q,safe.x,safe.y).length,1,`${q.age}: 고리 안`);
  }
  assert(seen>5);
});
test('46스테이지처럼 고리가 없는 정지 명령은 늘 팻말이 선다',()=>{
  const q=S.build(S.DEFS[45],{x:180,y:520},1,false,0,0),hold=q.strokes.find(z=>z.kind==='hold');q.phase='run';q.stage=45;q.age=hold.t0+2;
  assert.equal(plate(q,180,520).length,1);
});
test('마지막 공격의 빛과 격파의 색은 그림일 뿐이다: 엔진 상태를 쓰지 않는다',()=>{
  const app=src('arcade-app-v43.js'),stand=app.slice(app.indexOf('function standRays('),app.indexOf('var ringPass=false;'));
  assert(stand.includes('function drawLastStand('));assert.doesNotMatch(stand,/\bs\.[a-zA-Z.]+\s*(=(?!=)|\+=|-=)/);
  assert.match(app,/drawLastStand\(s,elapsed\);drawCrack\(s,elapsed\)/);
  const hue=src('ink-hue-v43.js');assert.match(hue,/st\.wait=st\.wonAt>view\.now&&[^;]*!view\.lite/); // 절전 그래픽은 기다리지 않는다
});
