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
test('한 보스전 안에서 같은 특수 구간·같은 문양을 되풀이하지 않는다',()=>{
  // 22스테이지: 낙하 조각이 페이즈마다 나오던 보스. 무적 영웅이 보스 아래에서 계속 쏜다
  for(const difficulty of ['normal','hell'])for(const stage of [21,12]){
    const first=route.find(i=>A.SEGMENTS[i].stage===stage&&A.SEGMENTS[i].kind==='card'&&!A.SEGMENTS[i].mid);
    const s=run(difficulty,{segment:first,compact:true,growth:true}),kinds={},sigils=new Set(),at=[];let was='';
    for(let t=0;t<60*240&&s.stageIndex===stage&&s.stage!=='won';t++){
      s.player.invulnerableUntil=1e12;s.bombs=0;const b=s.boss.present?s.boss.x:180;
      A.step(s,{dx:Math.max(-3.4,Math.min(3.4,b+Math.sin(t/47)*66-s.player.x)),dy:0});s.events.length=0;
      const cur=s.sp&&s.sp.cur||'';if(cur&&cur!==was)kinds[cur]=(kinds[cur]||0)+1;was=cur;
      for(const f of s.figures)if((f.sigil||f.kind==='runes')&&!sigils.has(f)){sigils.add(f);at.push([s.seg,s.tick,!!f.sigil]);}
    }
    for(const k in kinds)if(k!=='laser')assert.equal(kinds[k],1,difficulty+' '+(stage+1)+' '+k);
    for(let i=1;i<at.length;i++)assert(!(at[i][2]&&at[i-1][2]),'육망성 다음 문양은 한자 고리');
    for(let i=1;i<at.length;i++)assert(at[i][0]!==at[i-1][0]||at[i][1]-at[i-1][1]>=1500,'같은 페이즈의 문양 사이');
  }
});

test('체력이 다한 뒤의 막대는 멈추지 않고 줄며, 0은 정말 쓰러질 때만이고, 보스는 판 가장자리로 나가지 않는다(심사 12-31)',()=>{
  const s=A.createRun({ability:7,entranceAll:true,difficulty:'normal',seed:11,stage:3,stages:1,hero:'memory',compact:true,growth:true,pacing:true,rhythm:true,bossV44:true,distort:false});
  let last=1,seg=-1,falls=0,early=0,out=0,ticks=0;const finals=new Set();
  for(let i=0;i<60*240&&s.stage!=='won';i++){
    s.player.hp=99;s.bombs=0;s.player.invulnerableUntil=s.tick+999;s.events.length=s.cancelled.length=s.pops.length=0;
    A.step(s,{dx:Math.max(-3,Math.min(3,s.boss.x-s.player.x)),dy:Math.max(-3,Math.min(3,540-s.player.y))});
    const g=A.SEGMENTS[s.seg];if(s.stage!=='card'||g.mid||!s.boss.present||s.boss.leaving)continue;
    const v=A.holdLeft(s);if(s.seg!==seg){seg=s.seg;last=1;}
    assert(v<=last+1e-9,'막대가 도로 찼다');if(v<last)falls++;last=v;
    if(v===0&&!A.finalPhase(s))early++;if(A.finalPhase(s))finals.add(s.seg);
    if(s.segTick>120){ticks++;if(s.boss.x<60||s.boss.x>300)out++;}
  }
  assert.equal(s.stage,'won');assert(falls>60);assert.equal(early,0,'다음 페이즈가 남았는데 막대가 비었다');assert.equal(finals.size,1);
  assert(out<ticks*.02,'가장자리에 머문 틱 '+out+'/'+ticks);
});
