'use strict';
// 느린 탄이 나가기를 기다리는 동안 보스가 가벼운 공격을 한다(사용자 12-22). 남은 탄은 그대로 두고, 기다림은 길어지지 않아야 한다.
const test=require('node:test'),assert=require('node:assert/strict');
const A=require('../src/arcade-v43.js');
const CARDS=A.SEGMENTS.map((g,i)=>g.kind==='card'?i:-1).filter(i=>i>=0);

// 카드 하나를 끝까지 돌린다. mute 면 예고를 지워 가벼운 공격만 막는다(그 밖은 같은 시드·같은 입력)
function run(i,difficulty,mute){
  const s=A.createRun({difficulty,seed:91+i,segment:i,compact:i%2===0,entranceAll:true,growth:true,pacing:true,rhythm:true,bossV44:true,hero:i%3?'memory':'seoha'});
  const drop=500+i*97%900;let t=0,jabs=0,gone=0,low=0,uncued=0,own=0,cue=null;
  while(t<9000){
    s.player.invulnerableUntil=s.tick+99;
    if(mute){s.jabCue=null;s.jabT=0;}
    A.step(s,{dx:Math.sin(t/60)*3,dy:0});s.events.length=0;s.cancelled.length=0;s.pops.length=0;t++;
    if(s.stage==='won'||s.seg>i)break;
    if(s.jabAt===s.tick){jabs++;for(let j=0;j<s.n;j++)if(s.bage[j]<=1&&s.bformation[j]===2)own++;if(s.calm)low++;if(!cue||s.tick-cue.from<30)uncued++;}
    cue=s.jabCue||(s.jabAt===s.tick?null:cue);
    if(s.stage==='card'&&s.segTick>=drop)s.boss.hp=Math.min(s.boss.hp,1);
  }
  return {t,jabs,low,uncued,own};
}

test('기다리는 동안의 가벼운 공격은 예고 뒤에만 나오고 한 판을 늘리지 않는다',()=>{
  let on=0,off=0,jabs=0,fired=0,n=0;const slow=[];
  for(const difficulty of ['gentle','normal','hell'])for(let k=0;k<CARDS.length;k+=13){
    const i=CARDS[k],a=run(i,difficulty,false),b=run(i,difficulty,true);n++;
    assert.ok(a.t<9000,`${i} ${difficulty} 끝나지 않음`);
    assert.equal(a.low,0,`${i} ${difficulty} 내려와 있는 보스가 쏨`);
    assert.equal(a.uncued,0,`${i} ${difficulty} 예고 없이 쏨`);
    assert.ok(a.own>=a.jabs,`${i} ${difficulty} 가벼운 공격이 보스 탄 그림(표시 2)을 쓰지 않음`);
    on+=a.t;off+=b.t;jabs+=a.jabs;if(a.jabs)fired++;slow.push(a.t-b.t);
  }
  slow.sort((x,y)=>x-y);
  assert.ok(fired>n*.6,`가벼운 공격이 나온 카드 ${fired}/${n}`);
  assert.ok(jabs>n*1.8,`가벼운 공격 ${jabs}번`); // 1-2: 마지막에 뱉은 그림이 빨라져 기다림이 짧아진 만큼 줄었다(219 → 210번, 카드 108장)
  assert.equal(slow[n>>1],0,'카드 길이 중앙값이 달라졌다');
  assert.ok(on<=off*1.01,`전체 길이 ${on} / ${off}`);
});
