'use strict';
/* 사용자 12-31 "보스당 페이즈가 너무많은거 같아 중복패턴 줄여". 고른 까닭과 전후 표는 docs/v43/phase-route.md. */
const test=require('node:test'),assert=require('node:assert/strict');
const A=require('../src/arcade-v43.js'),N=require('../src/arcade-phase2-native-v43.js');
const route=A.plannedSegments('normal'),cards=route.map(i=>[i,A.SEGMENTS[i]]).filter(([,g])=>g.kind==='card');
const fights=new Map();for(const [i,g] of cards){const k=g.stage+'|'+g.actor+'|'+(g.mid?1:0);fights.set(k,(fights.get(k)||[]).concat(i));}
const run=(difficulty,o={})=>A.createRun({difficulty,entranceAll:true,pacing:true,rhythm:true,bossV44:true,distort:false,seed:5,...o});

test('보스 페이즈는 보통 둘셋, 가장 많아도 다섯이고 중간보스는 하나다',()=>{
  const main=[];
  for(let stage=0;stage<A.STAGES.length;stage++){
    const list=cards.filter(([,g])=>g.stage===stage&&!g.mid);main.push(list.length);
    assert(list.length>=2,(stage+1)+'스테이지 보스 페이즈 '+list.length);
    assert(list.length<=(stage===A.STAGES.length-1?5:4),(stage+1)+'스테이지 보스 페이즈 '+list.length);
    assert(cards.filter(([,g])=>g.stage===stage&&g.mid).length<=1,(stage+1)+'스테이지 중간보스');
  }
  const mean=main.reduce((a,b)=>a+b,0)/main.length;assert(mean<3,'평균 '+mean);
});
test('빠진 페이즈는 실제 여정에서만 빠지고 구간 번호·스펠 연습·보스의 모습은 그대로다',()=>{
  for(const name of A.PHASE_CUT)assert(A.SEGMENTS.some((g,i)=>g.name===name&&A.offRoute(i)),name);
  const forms=list=>new Set(list.map(g=>g.stage+'|'+g.actor+'|'+(g.mid?1:0)+'|'+(g.form||'')+'#'+(g.formNo||0)));
  const kept=forms(cards.map(([,g])=>g));for(const f of forms(A.SEGMENTS.filter(g=>g.kind==='card')))assert(kept.has(f),'사라진 모습 '+f);
  const cut=A.SEGMENTS.findIndex((g,i)=>g.spell&&A.offRoute(i)),s=A.createRun({segment:cut,spellOnly:true,entranceAll:true,difficulty:'normal'});
  assert.equal(s.seg,cut);assert.equal(A.phaseShare(s,A.SEGMENTS[cut],'hp'),1);
});
test('빠진 페이즈의 체력·경험치·필살 조각 몫은 남은 페이즈가 나눠 갖는다',()=>{
  for(const difficulty of ['gentle','normal','hell']){
    const s=run(difficulty),opened=new Set();const sum={};
    A.SEGMENTS.forEach((g,i)=>{
      if(g.kind!=='card')return;const k=g.stage+'|'+g.actor+'|'+(g.mid?1:0),q=sum[k]||(sum[k]={was:0,now:0,named:0,nowNamed:0});
      if(g.spell||difficulty==='hell'||!opened.has(k)){q.was+=g.spell?16:10;q.named+=g.spell?1:0;}if(!g.spell)opened.add(k);
      if(!A.offRoute(i)){q.now+=(g.spell?16:10)*A.phaseShare(s,g,'exp');if(g.spell)q.nowNamed+=A.phaseShare(s,g,'named');}
    });
    for(const [k,q] of Object.entries(sum)){assert(Math.abs(q.was-q.now)<1e-6,difficulty+' 경험치 '+k);assert(Math.abs(q.named-q.nowNamed)<1e-6,difficulty+' 이름 패턴 '+k);}
  }
  // 한 페이즈가 두꺼워지지만 보스전 전체 체력은 예전보다 적다
  const s=run('normal');for(const [,list] of fights){for(const i of list){const g=A.SEGMENTS[i],k=A.phaseShare(s,g,'hp');assert(k>=1&&k<4,g.name+' '+k);}}
});
test('같은 보스전에서 큰 공격이 되풀이되지 않고, 어느 큰 공격도 여정에서 사라지지 않는다',()=>{
  const all=new Set(),live=new Set();
  A.SEGMENTS.forEach((g,i)=>{const slot=N.slotFor(i);if(!slot)return;for(const t of slot.themes){all.add(t);if(A.offRoute(i))continue;const k=g.stage+'|'+g.actor+'|'+t;assert(!live.has(k),k);live.add(k);live.add(t);}});
  for(const t of all)assert(live.has(t),'사라진 큰 공격 '+t);
});
test('다음 구간은 빠진 페이즈를 건너뛰고, 예전 저장이 빠진 페이즈를 가리켜도 거기서 이어진다',()=>{
  for(const difficulty of ['gentle','normal','hell','handicap']){
    const s=run(difficulty,{stage:51});const seen=[];
    for(let at=A.nextSegmentIndex(s);at<A.SEGMENTS.length;){s.seg=at;if(A.SEGMENTS[at].kind==='card'&&!A.SEGMENTS[at].mid)seen.push(at);at=A.nextSegmentIndex(s);}
    assert.equal(seen.length,5,difficulty);assert(seen.every(i=>!A.offRoute(i)));
  }
  const cut=A.SEGMENTS.findIndex((g,i)=>g.spell&&!g.mid&&A.offRoute(i)),s=run('normal',{segment:cut});
  assert.equal(s.seg,cut);const next=A.nextSegmentIndex(s);assert(next>cut&&!A.offRoute(next));
  // 이어하기는 같은 보스의 남은 페이즈로 옮겨 준다(앱의 start → A.onRoute)
  A.SEGMENTS.forEach((g,i)=>{const to=A.onRoute(i),q=A.SEGMENTS[to];if(!A.offRoute(i))return assert.equal(to,i);assert(!A.offRoute(to));assert.deepEqual([q.stage,q.actor,!!q.mid,q.kind],[g.stage,g.actor,!!g.mid,'card']);});
  assert.match(require('node:fs').readFileSync('src/arcade-app-v43.js','utf8'),/run\.segment=Arcade\.onRoute\(run\.segment\)/);
});
