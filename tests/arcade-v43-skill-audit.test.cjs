'use strict';
/* 사용자 12-31 "모든스킬및 코드 전수조사 스킬안나가는버그도 전수조사 개선및 디버깅".
 * 52스테이지를 난이도·영웅·기기별로 936판 재어 찾은 '안 나가는 스킬'이 다시 생기지 않게 지킨다(docs/v43/skill-audit.md). */
const test=require('node:test'),assert=require('node:assert/strict');
const {A,N,prepare,atlases}=require('./helpers/early-panels.cjs');
const V44=require('../src/arcade-boss-profiles-v44.js'),Sigs=require('../src/arcade-boss-sigs-v44.js'),Echo=require('../src/arcade-boss-echo-v44.js');
const make=(stage,difficulty,o={})=>{
  const s=A.createRun({ability:7,entranceAll:true,difficulty,seed:o.seed||7,stage:stage-1,stages:1,hero:o.hero||'memory',compact:!!o.compact,growth:true,pacing:true,rhythm:true,bossV44:true,distort:false,song:true,hue:!!o.hue});
  N.fixtureAtlas(s,t=>atlases.get(t)||null);return s;
};
const drive=(s,t,o={})=>{
  s.player.hp=99;s.player.invulnerableUntil=1e12;
  const p=s.player,tx=(s.boss.present?s.boss.x:180)+Math.sin(t/47)*66;
  A.step(s,{dx:Math.max(-3.4,Math.min(3.4,tx-p.x)),dy:Math.max(-3,Math.min(3,540-p.y)),focus:!!o.focus,bomb:!!o.bomb});
};
const calm=s=>{s.events.length=s.cancelled.length=s.pops.length=s.drifted.length=0;};
// 보스전 하나를 잘 맞히는 영웅으로 끝까지 싸우며, 본보스가 보인 것을 적는다
function fight(stage,difficulty,o={}){
  const s=make(stage,difficulty,o),seen=new Set();let t=0;
  for(;s.stage!=='won'&&t<60*60*14;t++){
    s.bombs=0;if(s.stage==='wave')for(const m of s.mobs)m.hp=Math.min(m.hp,2);
    drive(s,t,o);calm(s);
    if(s.stage==='card'&&s.boss.present&&!s.boss.mid){
      const g=s.v44;if(g&&g.sig&&g.sig.phase==='run')seen.add('고유');if(s.sp&&s.sp.cur)seen.add(s.sp.cur);if(s.weapons.length)seen.add('weapon');if(g&&g.blink)seen.add('blink');
    }
  }
  assert.equal(s.stage,'won',`${stage}스테이지 ${difficulty}: 끝까지 간다`);return seen;
}
test('체력이 빨리 다하는 보스전에서도 고유 공격은 한 번은 나온다',async()=>{
  await prepare();const none=[];
  // 고치기 전에는 이 스테이지들의 이지 판에서 한 번도 안 나왔다
  for(const stage of [30,31,34,36,41,43,44,45,46,47,50,51])if(!fight(stage,'gentle').has('고유'))none.push(stage+' 이지');
  for(const stage of [43,47,51])for(const d of ['normal','hell'])if(!fight(stage,d).has('고유'))none.push(stage+' '+d);
  assert.deepEqual(none,[]);
});
test('그림·조각·바위 구간을 맡은 보스는 그 구간을 한 번은 연다',()=>{
  const none=[],want=V44.PROFILES.map((p,i)=>({stage:i+1,kind:p.specials.find(k=>k!=='laser')})).filter(q=>q.kind);
  assert(want.length>=11,'맡은 보스 '+want.length);
  for(const q of want)if(!fight(q.stage,q.stage%2?'normal':'gentle').has(q.kind))none.push(q.stage+' '+q.kind);
  assert.deepEqual(none,[]);
});
test('큰 무기를 맡은 보스는 던지고, 순간이동하는 보스는 순간이동한다',()=>{
  const none=[];
  for(const stage of [13,14,27,28,50])if(!fight(stage,'normal').has('weapon'))none.push(stage+' 큰 무기');
  for(const stage of [36,44,51])if(!fight(stage,'normal').has('blink'))none.push(stage+' 순간이동');
  assert.deepEqual(none,[]);
});
test('밀린 고유 공격은 자리가 끝내 안 나도 싸움을 멈춰 세우지 않는다',t0=>{
  const s=make(44,'gentle');let t=0;for(;!(s.stage==='card'&&!s.boss.mid&&s.segTick>60)&&t<60*60*8;t++){s.bombs=0;if(s.stage==='wave')for(const m of s.mobs)m.hp=Math.min(m.hp,2);drive(s,t);calm(s);}
  assert.equal(V44.owes(s),true);t0.mock.method(Sigs,'admit',()=>false); // 자리가 영영 안 나는 판
  s.boss.hp=0;const seg=s.seg,from=s.tick;for(;s.seg===seg&&s.stage==='card'&&!s.cardEnding&&s.tick-from<3600;t++){s.bombs=0;drive(s,t);calm(s);}
  assert(s.cardEnding||s.seg!==seg,'카드가 끝난다');assert(s.owedWait>=60,'기다리긴 했다 '+s.owedWait);assert(s.tick-from<=1600,'기다린 틱 '+(s.tick-from));
});
test('서하: 7단계에서 초능력을 눌러도 쏜 시간탄은 모두 생긴다',()=>{
  for(const hero of ['seoha','seoha-b']){
    const s=make(1,'normal',{hero});let fired=0,made=0,top=0;
    for(let t=0;t<1500;t++){s.power=7;s.bombs=0;if(s.boss.present)s.boss.hp=s.boss.maxHp;s.mobs=s.mobs.filter(m=>m.y<380);drive(s,t,{focus:true});
      if(s.events.includes('tbFire')){fired++;for(let i=0;i<s.sn;i++)if(s.skind[i]===2&&s.sy[i]>s.player.y-45){made++;break;}}
      top=Math.max(top,s.sn);calm(s);}
    assert(fired>20,hero+' 시간탄 '+fired);assert.equal(made,fired,hero);assert(top>160&&top<s.sx.length,hero+' 떠 있는 탄 '+top+'/'+s.sx.length);
  }
});
test('필살 단추: 아무것도 없는 등장·격파 직후에는 쓰지 않고, 쓴 필살기의 피해는 모두 들어간다',()=>{
  const s=make(1,'normal');let t=0;
  for(;!(s.bossEntrance&&s.stage==='intro'&&s.bossEntrance.readyTick&&s.bossEntrance.readyTick-s.tick===8)&&t<60*60*6;t++){s.bombs=0;if(s.stage==='wave')for(const m of s.mobs)m.hp=Math.min(m.hp,2);drive(s,t);calm(s);}
  s.bombs=2;const used=s.bombsUsed;drive(s,t++,{bomb:true});for(let i=0;i<14;i++)drive(s,t++);assert.equal(s.bombsUsed,used,'등장 중에 누른 것은 쓰지도 모아 두지도 않는다');
  drive(s,t++,{bomb:true});assert.equal(s.bombsUsed,used+1,'전투가 시작되면 바로 쓰인다');assert(s.events.includes('bomb'));calm(s);
  // 카드가 끝나 화면이 다 비었을 때: 아낀다. 1-2 뒤로는 마지막 탄이 영웅을 지나가면 바로 쓰러져 빈 화면이 저절로는 거의 생기지 않는다 → 남은 탄을 걷어 그 순간을 만든다
  for(;!(s.cardEnding&&!s.n&&!s.lasers.length&&!s.figures.length&&!s.bombPulse)&&t<60*60*10;t++){s.bombs=0;drive(s,t);calm(s);if(s.cardEnding)s.n=0;}
  assert(s.cardEnding);s.bombs=2;const kept=s.bombsUsed;drive(s,t++,{bomb:true});assert.equal(s.bombsUsed,kept);assert(s.bombs>=2);
  // 남은 필살기가 없으면 알린다
  const e=make(1,'normal');for(let i=0;i<200;i++)drive(e,i);calm(e);e.bombs=0;drive(e,200,{bomb:true});assert(e.events.includes('bombEmpty'));
  // 잡몹 구간의 마지막 순간에 써도 다섯 번의 피해가 보스 등장에 지워지지 않는다
  const w=make(1,'normal');let k=0,pulses=0;for(;!(w.stage==='wave'&&!w.mobs.length&&w.segTick>600&&w.waveLinger>0)&&k<60*60*4;k++){w.bombs=0;for(const m of w.mobs)m.hp=Math.min(m.hp,2);drive(w,k);calm(w);}
  assert.equal(w.stage,'wave');w.bombs=1;drive(w,k++,{bomb:true});for(let i=0;i<160;i++){drive(w,k++);pulses+=w.events.filter(x=>x==='bombPulse').length;calm(w);}
  assert.equal(pulses,7);
});
test('간이 필살: 평균 횟수는 그대로이고, 운이 나빠도 1.5배 넘게 기다리지 않는다',()=>{
  for(const [power,p] of [[1,.010],[4,.014],[7,.021]]){
    const s=make(1,'normal');let last=0,longest=0,casts=0,ticks=0,t=0;for(;!(s.stage==='card'&&!s.boss.mid)&&t<60*60*6;t++){s.bombs=0;if(s.stage==='wave')for(const m of s.mobs)m.hp=Math.min(m.hp,2);drive(s,t);calm(s);}
    for(let i=0;i<30000;i++){s.power=power;s.bombs=0;s.boss.hp=s.boss.maxHp;const c=s.fsCasts;drive(s,t++,{focus:true});calm(s);
      ticks++;if(s.fsCasts>c){if(casts)longest=Math.max(longest,ticks-last);last=ticks;casts+=s.fsCasts-c;}}
    const mean=ticks/casts;assert(Math.abs(mean-(48+1/p))<(48+1/p)*.12,`단계 ${power}: 평균 ${mean.toFixed(0)}틱`);assert(longest<=48+1.5/p+3,`단계 ${power}: 가장 긴 ${longest}틱`);
  }
});
test('서하가 적의 시간을 붙들어도 광선은 한 번만 켜진다',()=>{
  const s=make(1,'normal',{hero:'seoha'});let t=0;for(;s.stage!=='wave'&&t<600;t++)drive(s,t);
  s.ability=7;for(let warn=20;warn<32;warn++){
    let fired=0;const mine={x:20,y:-12,angle:Math.PI/2,width:8,warn,active:20,age:0,color:0,onBeat:true};s.lasers=[mine];
    for(let i=0;i<120;i++){s.segTick=100;s.mobs.length=0;s.lasers=s.lasers.filter(l=>l===mine);drive(s,t++,{focus:true});fired+=s.events.filter(e=>e==='laserFire').length;calm(s);}
    assert.equal(fired,1,'예고 '+warn+'틱');
  }
});
test('떠난 몸의 잔상(5스테이지)은 자리가 안 비어도 예고를 다 보이고 쏜다',()=>{
  const s={stageIndex:4,compact:false,player:{x:180,y:560,r:3},n:1,bx:[180],by:[540],bs:[0],ba:[0],bexit:[0],lasers:[],figures:[],risers:[],floor:{warns:[],pieces:[]}},g={exclusive:''},notes=[];
  const c={lvl:1,special:false,closing:false,note:(q,n)=>notes.push(n)};
  Echo.start(s,g,{sx:90,sy:150},{act:1},c);assert.equal(g.echo.phase,'settle');
  let locked=0;for(let i=0;i<900&&g.echo;i++){Echo.step(s,g,c);if(g.echo&&g.echo.phase==='lock')locked++;}
  assert.deepEqual(notes,['v44Echo','v44EchoLock','v44EchoFire']);assert(locked>=58,'굳힌 예고 '+locked+'틱');assert.equal(g.echo,null);
});
test('앞 카드의 광선이 넘어와 여는 틈을 놓쳐도 그 카드의 큰 공격은 나온다',async()=>{
  await prepare();const none=[];
  // 고치기 전에는 이 판들에서 5초를 기다리다 광선이 끝나기 1초 전에 포기했다
  for(const [stage,hero,theme] of [[2,'memory','violet-eight-leg-silk'],[5,'seoha','grave-comrade-delayed-echo'],[21,'memory','legion-walking-barrage']]){
    const s=make(stage,'normal',{hero,seed:6+stage}),seen=new Set();s.player.focus=false;
    for(let t=0;s.stage!=='won'&&t<60*60*14;t++){s.bombs=0;if(s.stage==='wave')for(const m of s.mobs)m.hp=Math.min(m.hp,2);drive(s,t);calm(s);const i=N.inspect(s);if(i&&i.theme)seen.add(i.theme);}
    assert.equal(s.stage,'won');if(!seen.has(theme))none.push(stage+' '+theme);
  }
  assert.deepEqual(none,[]);
});
test('무자비 낙하: 다 자란 영웅이 가운데서 쏘아도 조각이 화면에 보인다',()=>{
  // 고치기 전 이지에서는 8초 내내 조각이 하나도 안 보였다(들어오기도 전에 부서졌다)
  const thin=[];
  for(const d of ['gentle','normal','hell'])for(const hero of ['memory','seoha']){
    const s=make(47,d,{hero,compact:true,seed:54});let on=0,seen=0;
    for(let t=0;s.stage!=='won'&&t<60*60*9;t++){s.bombs=0;s.player.hp=99;s.player.invulnerableUntil=1e12;A.step(s,{dx:0,dy:0});calm(s);
      if(s.sp&&s.sp.cur==='tetris'){on++;if(s.floor.pieces.some(p=>p.y>0))seen++;}}
    assert(on>400,d+' '+hero+' 구간이 열린다');if(seen/on<.6)thin.push(d+' '+hero+' '+Math.round(100*seen/on)+'%');
  }
  assert.deepEqual(thin,[]);
});
test('고유 공격 그림: 뒤차의 예고는 지금 달리는 차보다 먼저 깔린다',()=>{
  const def=Sigs.DEFS[42],art=def.art,order=[],c=new Proxy({},{get:(o,k)=>k in o?o[k]:()=>({addColorStop(){}}),set:(o,k,v)=>{o[k]=v;return true;}});
  def.art=(g,st,i)=>order.push(i.live);
  try{const q={stage:42,phase:'run',age:75,strokes:[{kind:'rect',t0:0,warn:60,active:90,x0:100,y0:0,x1:170,y1:100,vx:0,vy:4},{kind:'rect',t0:40,warn:60,active:90,x0:100,y0:0,x1:170,y1:100,vx:0,vy:4}]};
    Sigs.paint(c,q,{ink:'#000',paper:'#fff',red:'#a00',gray:'#888'});}finally{def.art=art;}
  assert.deepEqual(order,[false,true]);
});
test('첫 카드에서 고유 공격이 끝난 뒤 빈 화면으로 오래 쉬지 않는다',()=>{
  const long=[];
  for(const stage of [1,6,24])for(const hero of ['memory','seoha']){
    const s=make(stage,'normal',{hero,seed:6+stage});let quiet=0,worst=0;
    for(let t=0;s.stage!=='won'&&t<60*60*14;t++){s.bombs=0;if(s.stage==='wave')for(const m of s.mobs)m.hp=Math.min(m.hp,2);drive(s,t);calm(s);
      const i=N.inspect(s),busy=s.stage!=='card'||s.boss.mid||s.cardDown||s.cardEnding||s.n||s.lasers.length||s.figures.length||s.weapons.length||s.cannons.length||s.risers.some(r=>!r.fade)||s.floor.pieces.length||s.floor.warns.length||s.brood||i&&i.theme||V44.casting(s);
      quiet=busy?0:quiet+1;worst=Math.max(worst,quiet);}
    if(worst>170)long.push(stage+' '+hero+' '+(worst/60).toFixed(1)+'초');
  }
  assert.deepEqual(long,[]);
});
