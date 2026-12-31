'use strict';
/* 잡몹 구간의 박자(12-25). 사용자: "잡몹 구간이 보스전에 비해 지나치게 한가하지 않게", "일반몹 탄환이 보스보다 많이 나와 밸런스가 역전된 문제".
 * 한 스테이지를 처음부터 끝까지 실제 설정으로 돌려, 잡몹 구간의 화면 탄이 그 스테이지 보스전의 몇 할인지와 할 일 없이 비는 시간을 잰다.
 * 12-31: 보스 고유 공격까지 켠 실제 게임 판으로 잰다(그 전에는 꺼진 판이라 실제로는 잡몹이 더 붐비는 스테이지 72곳을 놓쳤다). 기준값은 그대로다.
 * 전 스테이지는 node tools/audit-wave-rhythm-v43.cjs --v44 --check 로 잰다(여기서는 시간이 덜 드는 표본만). */
const test=require('node:test'),assert=require('node:assert/strict');
const {measure}=require('../tools/audit-wave-rhythm-v43.cjs');
const SAMPLES=[[1,'normal','mobile','memory'],[8,'gentle','mobile','seoha-b'],[17,'normal','desktop','memory'],[28,'normal','mobile','memory'],[33,'hell','desktop','seoha-b'],[44,'hell','mobile','memory'],[52,'gentle','desktop','memory']];

for(const [stage,difficulty,device,hero] of SAMPLES)test(`${stage}스테이지 ${difficulty} ${device} ${hero}: 잡몹 구간이 비지도, 보스전보다 붐비지도 않는다`,()=>{
  const r=measure(stage-1,{difficulty,hero,device,v44:true}),say=`비율 ${r.ratio.toFixed(2)} · 할 일 없음 ${(r.idle*100).toFixed(0)}% · 가장 긴 빈틈 ${r.idleGap.toFixed(1)}초`;
  assert.equal(r.end,'won','끝까지 가지 못했다');
  assert(r.ratio>=.36,'보스전에 비해 너무 성기다: '+say);
  assert(r.ratio<=.9,'보스전보다 붐빌 위험: '+say);
  assert(r.idleGap<=3.2,'할 일 없는 시간이 길다: '+say);
  assert(r.idle<=.14,'빈 시간이 많다: '+say);
});

/* 한 마리가 제자리에서 여러 알을 잇달아 떨구면 함께 내려오는 몹과 탄의 빠르기가 비슷해 알들이 겹쳐 한 덩어리로 보였다(12-25: 떨군 탄의 25~52%).
 * 이웃이 차례로 이어 떨구고 총구 앞이 빌 때까지 기다리게 한 뒤로는 7~9%다. 한 알짜리 무늬('drop')에서 난 탄만 센다. */
const A=require('../src/arcade-v43.js');
function touching(stage,difficulty,hero){
  const s=A.createRun({ability:7,entranceAll:true,difficulty,seed:4300+stage,stage:stage-1,stages:1,hero,compact:true,growth:true,pacing:true,rhythm:true,distort:false}),drops=new Set();
  const span=8*s.sizeScale*1.15;let seen=0,hit=0,aim=180;
  for(let g=0;g<60*240&&s.stage!=='card'&&s.stage!=='won'&&s.stage!=='lost';g++){
    let by=-1;if(g%15===0){aim=180;for(const m of s.mobs)if(m.y>by&&m.y>30&&m.y<500&&m.x>-6&&m.x<A.WIDTH+6){by=m.y;aim=m.x;}}
    s.player.hp=99;s.bombs=0;s.player.invulnerableUntil=s.tick+999;
    const shots=s.mobs.filter(m=>m.fire==='drop').map(m=>[m,m.shots]),others=s.mobs.filter(m=>m.fire!=='drop').map(m=>[m,m.shots]);
    A.step(s,{dx:Math.max(-2.4,Math.min(2.4,aim-s.player.x)),dy:Math.max(-2,Math.min(2,524-s.player.y)),focus:false});s.events.length=s.cancelled.length=s.pops.length=0;
    if(shots.some(([m,n])=>m.shots>n)&&!others.some(([m,n])=>m.shots>n))drops.add(s.tick);
    if(g%10)continue;
    const list=[];for(let i=0;i<s.n;i++)if(s.bsize[i]===0&&s.by[i]>0&&[0,1,-1].some(d=>drops.has(s.tick-s.bage[i]+d)))list.push(i);
    for(const i of list){seen++;if(list.some(j=>j!==i&&Math.hypot(s.bx[i]-s.bx[j],s.by[i]-s.by[j])<span*.9))hit++;}
  }
  return {seen,share:hit/Math.max(1,seen)};
}
test('한 알씩 떨군 잡몹 탄은 서로 겹쳐 한 덩어리로 보이지 않는다(휴대폰 크기)',()=>{
  for(const [difficulty,hero] of [['gentle','seoha-b'],['normal','memory']]){
    let seen=0,hit=0;for(const stage of [12,15,31,43]){const r=touching(stage,difficulty,hero);seen+=r.seen;hit+=r.seen*r.share;}
    assert(seen>300,'떨군 탄이 너무 적다: '+seen);
    assert(hit/seen<.2,`${difficulty} ${hero}: 떨군 탄의 ${(hit/seen*100).toFixed(0)}%가 겹쳤다`);
  }
});

/* 떨구는 몹은 제 길로만 탄을 놓아서, 영웅이 그 사이에 가만히 서 있으면 노멀 52곳 중 42곳에서 30초 넘게 아무것도 맞지 않았다(12-25 심사 지적).
 * 한자리에 오래 서 있으면 가장 가까운 몹이 그 자리를 겨눠 한 번 쏜다. 움직이는 사람에게는 아무것도 더 나오지 않는다. */
function standing(stage,difficulty){
  const s=A.createRun({ability:7,entranceAll:true,difficulty,seed:5200+stage,stage:stage-1,stages:1,hero:'memory',compact:true,growth:true,pacing:true,rhythm:true,distort:false});
  let free=0,longest=0;
  for(let g=0;g<60*400&&s.stage!=='won'&&s.stage!=='lost';g++){
    const wave=s.stage==='wave';s.bombs=0;s.player.hp=9;
    if(!wave){free=0;s.player.invulnerableUntil=s.tick+2;if(s.boss&&s.stage==='card')s.boss.hp=1;}
    A.step(s,{dx:Math.max(-3,Math.min(3,180-s.player.x)),dy:Math.max(-3,Math.min(3,524-s.player.y)),focus:false});s.events.length=s.cancelled.length=s.pops.length=0;
    if(!wave)continue;
    if(s.player.hp<9)free=0;else longest=Math.max(longest,++free);
  }
  assert.equal(s.stage,'won',`${stage}스테이지 ${difficulty}: 끝까지 가지 못했다`);
  return longest/60;
}
test('잡몹 구간에서 한자리에 가만히 서 있는 것은 답이 아니다',()=>{
  for(const [difficulty,limit] of [['normal',30],['hell',22]])for(const stage of [4,13,19,28,45]){
    const longest=standing(stage,difficulty);
    assert(longest<=limit,`${stage}스테이지 ${difficulty}: 가만히 서서 ${longest.toFixed(1)}초를 버텼다(한도 ${limit}초)`);
  }
});
