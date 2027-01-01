'use strict';
// 마지막 몰아치기(1-1): 정말 쓰러지는 보스는 느린 탄이 나가기를 몇 초씩 서서 기다리지 않는다. 탄은 지우지 않고 방향도 그대로이며, 다음 페이즈가 남은 때에는 건드리지 않는다.
const test=require('node:test'),assert=require('node:assert/strict');
const A=require('../src/arcade-v43.js');
function cards(stage){const S=A.SEGMENTS,out=[];for(let i=A.STAGES[stage-1].first;i<S.length&&S[i].stage===stage-1;i++)if(S[i].kind==='card'&&!S[i].mid&&!A.offRoute(i))out.push(i);return out;}
function run(stage,seg,difficulty='normal'){
 const s=A.createRun({ability:7,entranceAll:true,difficulty,seed:stage*977+5,segment:seg,hero:'seoha',compact:true,growth:true,pacing:true,rhythm:true,distort:false,bossV44:true,hue:true,glyph:true});
 return {s,step(t){s.power=Math.max(s.power||1,5);s.player.hp=Math.max(3,s.player.hp);s.player.invulnerableUntil=s.tick+99;s.bombs=0;const x=s.boss.x-s.player.x;A.step(s,{dx:Math.max(-3.4,Math.min(3.4,x+Math.sin(t/47)*50)),dy:Math.max(-3,Math.min(3,540-s.player.y)),focus:false});s.events.length=0;}};
}
test('a falling boss does not stand for more than six seconds waiting for slow bullets',()=>{
 for(const stage of [10,22,26,30,50]){const last=cards(stage).pop(),{s,step}=run(stage,last);let t=0,end=0;
  while(t<9000&&s.seg===last&&!(end&&s.stage!=='card')){step(t++);if(s.cardEnding&&!end)end=t;}
  assert.ok(end,'stage '+stage+' reaches its ending');assert.ok(t-end<=360,`stage ${stage}: ${t-end} ticks`);}
});
test('the last rush only speeds bullets up: same heading, none erased before the edge',()=>{
 const last=cards(10).pop(),{s,step}=run(10,last);let t=0;while(t<9000&&!s.cardEnding)step(t++);
 assert.ok(s.cardEnding&&!s.cardEnding.stays);const mark=[];for(let i=0;i<s.n;i++){const far=s.bx[i]+Math.cos(s.ba[i])*200;if(s.bage[i]>=60&&!s.bexit[i]&&!s.bturn[i]&&far>20&&far<340&&s.by[i]>40&&s.by[i]<420)mark.push({x:s.bx[i],y:s.by[i],a:s.ba[i],v:s.bs[i]});}
 assert.ok(mark.length>=5);for(let k=0;k<60;k++)step(t++);
 let found=0,faster=0;for(const m of mark)for(let i=0;i<s.n;i++){const dx=s.bx[i]-m.x,dy=s.by[i]-m.y,d=Math.hypot(dx,dy);if(Math.abs(s.ba[i]-m.a)<1e-4&&d>1&&Math.abs(dx*Math.sin(m.a)-dy*Math.cos(m.a))<.6&&dx*Math.cos(m.a)+dy*Math.sin(m.a)>0){found++;if(s.bs[i]>m.v+5)faster++;break;}}
 assert.ok(found>=mark.length*.9,`${found}/${mark.length} still flying straight`);assert.ok(faster>=found*.8,`${faster}/${found} faster`);
});
test('a phase with another phase after it keeps its own bullet speeds',()=>{
 const first=cards(10)[0],{s,step}=run(10,first);let t=0;while(t<9000&&!s.cardEnding)step(t++);
 assert.ok(s.cardEnding&&s.cardEnding.stays);for(let k=0;k<30&&s.cardEnding;k++)step(t++);
 for(let i=0;i<s.n;i++)assert.notEqual(s.bacc[i],75);
});
