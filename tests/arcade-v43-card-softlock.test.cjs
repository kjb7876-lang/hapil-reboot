'use strict';
/* 12-22 폰·헬 46·52스테이지에서 보스가 체력 1로 영영 안 쓰러지던 멈춤: 특수 구간이 '줄 선 탄'을 기다리며 보스 시계를 세우고,
   내려와 있는 보스(calm)는 그 탄을 못 내보내 서로 기다렸다. */
const test=require('node:test'),assert=require('node:assert/strict'),h=require('./helpers/arcade-v43.cjs'),A=h.need();
const live=(segment,difficulty,seed)=>A.createRun({difficulty,seed,segment,compact:true,entranceAll:true,growth:true,pacing:true,rhythm:true,bossV44:true,hero:'memory'});
function step(s){s.player.invulnerableUntil=s.tick+99;A.step(s,{dx:0,dy:0});h.clear(s);}
const cards=A.SEGMENTS.map((g,i)=>g.kind==='card'&&!g.mid&&!A.offRoute(i)?i:-1).filter(i=>i>=0); // 실제 여정에서 치르는 페이즈

test('a special phase that opens while the boss is low never waits forever for shots the low boss cannot fire',()=>{
 let tried=0;
 for(const difficulty of ['gentle','normal','hell'])for(const segment of cards.filter((_,n)=>n%5===0)){
  const s=live(segment,difficulty,7+segment);
  for(let t=0;t<2600&&!(s.stage==='card'&&s.seg===segment&&s.calm&&s.sp&&!s.sp.cur&&!s.cardEnding&&!s.bossVolley?.queue.length&&!s.formHold);t++){step(s);if(s.formHold&&s.formHold<=s.tick)s.formHold=0;}
  if(!s.calm||s.seg!==segment)continue;tried++;
  s.sp.start=s.segTick+1;s.n=0;s.bossVolley={due:s.tick+4,count:1,queue:[{due:s.tick+4,x:180,y:120,angle:1.5,speed:2,options:{}}]};
  let hold=0;for(let t=0;t<900;t++){step(s);hold=Math.max(hold,s.spHold||0);}
  assert(hold<600,`${difficulty} segment ${segment} ${s.boss.actor}: held ${hold} ticks`);
 }
 assert(tried>=6,'the low-boss moment was reached '+tried+' times');
});
test('every boss phase ends after its hearts run out, whenever that happens',()=>{
 for(let n=0;n<cards.length;n+=2)for(const difficulty of ['normal','hell']){
  const segment=cards[n],s=live(segment,difficulty,31+n),drop=120+(n*977)%1400;let since=0;
  while(s.seg<=segment&&s.stage!=='won'){step(s);
   if(s.stage==='card'&&!s.cardEnding&&(since||s.segTick>=drop)){s.boss.hp=Math.min(s.boss.hp,1);since++;}
   assert(since<4000,`${difficulty} segment ${segment} ${s.boss.actor} never falls: hold ${s.spHold} calm ${s.calm}`);}
 }
});
