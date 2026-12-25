'use strict';
// S05 동료 잔상(v44 Echo): 잔상이 생긴 틱에 보스 막이 끝나면(cardEnding) fields·Echo.step 이 돌지 않는다.
// 예전에는 start 가 바로 예고 소리를 내고 렌더가 age 0 잔상을 그려 '번쩍이고 사라지는' 예고만 남았다(12-20, 닷츠 후보 B).
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const Echo=require('../src/arcade-boss-echo-v44.js');
const R=require('../src/arcade-boss-render-v44.js');
function sim(extra){return Object.assign({stageIndex:4,seg:3,n:0,bx:[],by:[],bs:[],ba:[],lasers:[],figures:[],risers:[],floor:null,compact:false,player:{x:180,y:560,r:2}},extra||{});}
function ctx(){const ev=[];return {ev,c:{lvl:1,special:false,note:(s,e)=>ev.push(e)}};}
const F={sx:180,sy:120};
function begin(track,s){const {ev,c}=ctx();s=s||sim();const g={exclusive:''};s.v44=g;g.seg=s.seg;Echo.start(s,g,F,{act:track?1:0},c);return {s,g,c,ev};}
function canvas(){const noop=()=>{};return new Proxy({},{get:(t,k)=>k in t?t[k]:(k==='createLinearGradient'||k==='createRadialGradient')?()=>({addColorStop:noop}):noop,set:(t,k,v)=>(t[k]=v,true)});}
function painted(s){const orig=Echo.paint;let n=0;Echo.paint=function(){n++;};try{R.field(canvas(),s);}finally{Echo.paint=orig;}return n;}

test('start 만으로는 예고 소리를 내지 않는다(같은 틱 막 종료 대비)',()=>{
  for(const track of [true,false]){const {g,ev}=begin(track);assert.ok(g.echo,'잔상 생성');assert.deepEqual(ev,[],'track='+track);}
});
test('첫 step 에서 예고가 한 번만 난다: 추적형 v44Echo, 고정형 v44Echo+Lock',()=>{
  let r=begin(true);Echo.step(r.s,r.g,r.c);assert.deepEqual(r.ev,['v44Echo']);
  Echo.step(r.s,r.g,r.c);assert.deepEqual(r.ev,['v44Echo'],'두 번째 step 에서 다시 나지 않는다');
  r=begin(false);Echo.step(r.s,r.g,r.c);assert.deepEqual(r.ev,['v44Echo','v44EchoLock']);
});
test('기존 탄을 기다리는 settle 은 기다림이 끝날 때 v44Echo 한 번만 낸다',()=>{
  const s=sim({n:1,bx:[180],by:[540],bs:[3],ba:[Math.PI/2],bexit:[0]});
  const r=begin(true,s);assert.equal(r.g.echo.phase,'settle');
  for(let i=0;i<5;i++)Echo.step(r.s,r.g,r.c);assert.deepEqual(r.ev,[]);
  s.n=0;Echo.step(r.s,r.g,r.c);Echo.step(r.s,r.g,r.c);assert.deepEqual(r.ev,['v44Echo']);
});
test('예고·잠금·발사 시점은 그대로다(노멀 추적형: 24번째 step 에 Lock, 86번째 step 에 Fire)',()=>{
  const r=begin(true);const at={};
  for(let t=1;t<=120&&r.g.echo;t++){const before=r.ev.length;Echo.step(r.s,r.g,r.c);for(const e of r.ev.slice(before))if(!(e in at))at[e]=t;}
  assert.equal(at.v44Echo,1);assert.equal(at.v44EchoLock,24);assert.equal(at.v44EchoFire,24+62);
});
test('렌더: age 0 잔상·막 종료(cardEnding) 중 잔상은 그리지 않고, 진행 중 잔상은 보스 체력이 다해도(cardDown) 끝까지 그린다',()=>{
  let r=begin(true);assert.equal(painted(r.s),0,'age 0');
  Echo.step(r.s,r.g,r.c);assert.equal(painted(r.s),1,'정상 진행');
  r.s.cardDown=1;assert.equal(painted(r.s),1,'cardDown: 시작한 공격은 끝까지(사용자 12-25)');r.s.cardDown=0;
  r.s.cardEnding={};assert.equal(painted(r.s),0,'cardEnding');
});
test('앱 소리 관문: 잔상 예고음은 살아 있는 잔상(age>0)·막 진행 중일 때만 울린다',()=>{
  const src=fs.readFileSync(path.join(__dirname,'../src/arcade-app-v43.js'),'utf8');
  assert.ok(src.includes("(e!=='v44Echo'&&e!=='v44EchoLock')||(!s.cardEnding&&s.v44&&s.v44.seg===s.seg&&s.v44.echo&&s.v44.echo.age>0)"),'v44Echo 소리 관문');
});
