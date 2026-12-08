'use strict';
// 12-08: 스테이지별 탄 몫(STAGE_PRESS)은 실플레이 봇(tools/playtest-bot-v43.cjs)이 잰 분당 탄 수를 오르막에 맞춘 값이다.
const test=require('node:test'),assert=require('node:assert/strict');
const A=require('../src/arcade-v43.js');
const P=A.STAGE_PRESS,N=A.STAGES.length;
const run=(difficulty,stage,extra)=>A.createRun(Object.assign({difficulty,stage,seed:3,entranceAll:true,compact:true,growth:true},extra));
test('one value per stage; stage 9 and the awakened finale stay at 1',()=>{
  assert.equal(P.length,N);assert.equal(P[8],1);assert.equal(P[N-1],1);
  for(const v of P)assert(v>=.4&&v<=3,'press '+v+' stays inside the measured range');
});
test('the campaign climbs: each third of the game presses harder than the one before',()=>{
  const mean=(a,b)=>{let s=0;for(let i=a;i<b;i++)s+=P[i];return s/(b-a);},k=Math.floor(N/3);
  const early=mean(0,k),mid=mean(k,2*k),late=mean(2*k,N-1);
  assert(early<1,'the first third is looser than the authored share: '+early.toFixed(2));
  assert(mid>early*1.15,'middle '+mid.toFixed(2)+' over early '+early.toFixed(2));
  assert(late>mid*1.15,'late '+late.toFixed(2)+' over middle '+mid.toFixed(2));
});
test('no part is looser than part 1, and part 4 is no longer the dip',()=>{
  const sum={},n={};A.STAGES.forEach((st,i)=>{if(i===N-1)return;sum[st.part]=(sum[st.part]||0)+P[i];n[st.part]=(n[st.part]||0)+1;});
  const avg=p=>sum[p]/n[p];
  for(let p=2;p<=8;p++)assert(avg(p)>avg(1),'part '+p+' '+avg(p).toFixed(2)+' over part 1 '+avg(1).toFixed(2));
  assert(avg(4)>avg(3),'part 4 presses harder than part 3');
});
test('normal and hell use the value as is, easy the loosening side in full and half of the rise, handicap none',()=>{
  const i=P.findIndex(v=>v>1.2),j=P.findIndex(v=>v<.9);
  assert.equal(run('normal',i).press,P[i]);assert.equal(run('hell',i).press,P[i]);assert.equal(run('gentle',i).press,1+(P[i]-1)*.5);
  assert.equal(run('gentle',j).press,P[j]);assert.equal(run('normal',j).press,P[j]);
  assert.equal(run('handicap',i).press,1);assert.equal(run('normal',i,{entranceAll:false}).press,1);
});
